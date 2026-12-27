import crypto from 'node:crypto';
import type { Hono } from 'hono';
import { z } from 'zod';
import type {
	BankEntry,
	ContestClock,
	ContestDetail,
	ContestList,
	ContestProblemRow,
	ContestSummary,
	ContestVerdict,
	Difficulty,
	Editorial,
	SessionUser,
} from '../../../shared/leetcode.ts';
import type { AppContext, AppEnv, ContentBankProblem } from '../context.ts';
import { conflict, HttpError, invalidInput, notFound, requireRole } from '../errors.ts';
import { assertUuid, cutPreview, formatTs, readJsonBody } from '../http.ts';
import {
	bankDifficulty,
	bankPoints,
	CONTEST_GRACE_MS,
	CONTEST_LENGTH_MS,
	contestScore,
	ratingHistory,
	START_RATING,
	type ProblemResult,
} from './contest-score.ts';
import { judgeHiddenCases } from './judge-cases.ts';
import { problemCanonicalUrl } from './text-utils.ts';

export type ContestSubmissionItem = ContestVerdict & { createdAt: string; code: string };

export interface ContestProblemResponse {
	position: number;
	title: string;
	difficulty: Difficulty;
	points: number;
	topic: string;
	source?: string;
	statement: string | null;
	ignoreCase: boolean;
	examples: { input: string; output: string }[];
	code: string;
	solved: boolean;
	submissions: ContestSubmissionItem[];
	url: string | null;
	editorial: Editorial | null;
	endsAt: string;
	now: string;
}

const MAX_CODE_BODY_BYTES = 1_048_576;
const MAX_CODE_CHARS = 100_000;

const CodeBodySchema = z.strictObject({
	code: z.string().max(MAX_CODE_CHARS),
});

const StartContestSchema = z.strictObject({
	problems: z
		.array(
			z.strictObject({
				slug: z.string(),
				topic: z.string(),
			}),
		)
		.min(1)
		.max(4),
});

interface LoadedContest extends ContestDetail {
	startedMs: number;
	results: ProblemResult[];
}

function parsePosition(raw: string): number {
	if (raw !== '1' && raw !== '2' && raw !== '3' && raw !== '4') {
		throw notFound('Такого запроса к тетради нет.');
	}
	return Number(raw);
}

function toMs(value: Date | string): number {
	return (value instanceof Date ? value : new Date(value)).getTime();
}

async function readContests(
	ctx: AppContext,
	now: Date,
): Promise<{ contests: LoadedContest[]; rating: number; bestRating: number }> {
	const nowMs = now.getTime();
	const nowText = formatTs(now);

	const loaded = await ctx.db.txReadOnly(async tx => {
		const contests: LoadedContest[] = [];
		const indexById = new Map<string, number>();

		const contestRows = await tx.query<{ id: string; started_at: Date | string; ends_at: Date | string }>(
			'SELECT id, started_at, ends_at FROM contests ORDER BY started_at, id',
		);
		for (const row of contestRows.rows) {
			const startedMs = toMs(row.started_at);
			const endsMs = toMs(row.ends_at);
			indexById.set(row.id, contests.length);
			contests.push({
				id: row.id,
				startedAt: formatTs(row.started_at),
				endsAt: formatTs(row.ends_at),
				now: nowText,
				active: nowMs < endsMs,
				solved: 0,
				total: 0,
				score: 0,
				finishSeconds: 0,
				ratingChange: null,
				ratingAfter: null,
				best: false,
				problems: [],
				startedMs,
				results: [],
			});
		}

		const problemRows = await tx.query<{
			contest_id: string;
			position: string | number;
			title: string;
			rating: string | number;
			topic: string;
			difficulty: Difficulty;
			points: string | number;
		}>(
			'SELECT contest_id, position, title, rating, topic, difficulty, points FROM contest_problems ORDER BY contest_id, position',
		);
		for (const row of problemRows.rows) {
			const idx = indexById.get(row.contest_id);
			if (idx === undefined) continue;
			const c = contests[idx];
			const points = Number(row.points);
			const rating = Number(row.rating);
			const p: ContestProblemRow = {
				position: Number(row.position),
				title: row.title,
				difficulty: row.difficulty,
				points,
				topic: row.topic,
				rating: null,
				solved: false,
				wrong: 0,
				acceptedSeconds: null,
			};
			c.problems.push(p);
			c.results.push({ rating, points, solved: false, acceptedMs: 0, wrong: 0 });
		}

		const subRows = await tx.query<{
			contest_id: string;
			position: string | number;
			verdict: string;
			created_at: Date | string;
		}>(
			'SELECT contest_id, position, verdict, created_at FROM contest_submissions ORDER BY created_at, id',
		);
		for (const row of subRows.rows) {
			const idx = indexById.get(row.contest_id);
			if (idx === undefined) continue;
			const c = contests[idx];
			const pos = Number(row.position);
			const resIdx = c.problems.findIndex(p => p.position === pos);
			if (resIdx < 0) continue;
			const res = c.results[resIdx];
			if (res.solved) continue;
			if (row.verdict !== 'accepted') {
				res.wrong++;
			} else {
				res.solved = true;
				res.acceptedMs = toMs(row.created_at) - c.startedMs;
			}
		}

		return contests;
	});

	const finishedResults: ProblemResult[][] = [];
	for (const c of loaded) {
		const { score, finishMs } = contestScore(c.results);
		c.total = c.results.length;
		c.score = score;
		c.finishSeconds = Math.trunc(finishMs / 1000);
		for (let j = 0; j < c.results.length; j++) {
			const res = c.results[j];
			const p = c.problems[j];
			p.solved = res.solved;
			p.wrong = res.wrong;
			if (res.solved) {
				c.solved++;
				p.acceptedSeconds = Math.trunc(res.acceptedMs / 1000);
			}
			if (!c.active) {
				p.rating = res.rating;
			}
		}
		if (!c.active) {
			finishedResults.push(c.results);
		}
	}

	const history = ratingHistory(finishedResults);
	let rating = START_RATING;
	let bestRating = START_RATING;
	let bestIdx = -1;
	let histPos = 0;
	for (let i = 0; i < loaded.length; i++) {
		const c = loaded[i];
		if (c.active) continue;
		const after = history[histPos++];
		const change = after - rating;
		c.ratingChange = change;
		c.ratingAfter = after;
		rating = after;
		if (after > bestRating) bestRating = after;
		if (
			bestIdx < 0 ||
			c.score > loaded[bestIdx].score ||
			(c.score === loaded[bestIdx].score && c.finishSeconds < loaded[bestIdx].finishSeconds)
		) {
			bestIdx = i;
		}
	}
	if (bestIdx >= 0) {
		loaded[bestIdx].best = true;
	}

	return { contests: loaded, rating, bestRating };
}

function toSummary(c: LoadedContest): ContestSummary {
	return {
		id: c.id,
		startedAt: c.startedAt,
		endsAt: c.endsAt,
		active: c.active,
		solved: c.solved,
		total: c.total,
		score: c.score,
		finishSeconds: c.finishSeconds,
		ratingChange: c.ratingChange,
		ratingAfter: c.ratingAfter,
		best: c.best,
	};
}

function toDetail(c: LoadedContest): ContestDetail {
	return {
		...toSummary(c),
		now: c.now,
		problems: c.problems,
	};
}

async function contestById(ctx: AppContext, id: string, now: Date): Promise<ContestDetail> {
	const { contests } = await readContests(ctx, now);
	const found = contests.find(c => c.id === id);
	if (!found) {
		throw notFound('Такого контеста нет.');
	}
	return toDetail(found);
}

/** Run 1-step server-side judging and persist a contest submission. */
export async function submitContestSolution(
	ctx: AppContext,
	user: SessionUser,
	contestId: string,
	position: number,
	code: string,
	signal?: AbortSignal,
): Promise<ContestSubmissionItem> {
	requireRole(user, 'student');
	assertUuid(contestId);
	if (!Number.isInteger(position) || position < 1 || position > 4) {
		throw notFound('Такого запроса к тетради нет.');
	}
	const now = ctx.now();
	const nowText = formatTs(now);

	const { rows } = await ctx.db.query<{ ends_at: Date | string; slug: string }>(
		'SELECT c.ends_at, p.slug FROM contest_problems p JOIN contests c ON c.id = p.contest_id WHERE p.contest_id = $1 AND p.position = $2',
		[contestId, position],
	);
	if (rows.length === 0) {
		throw notFound('Такой задачи нет.');
	}
	const endsMs = toMs(rows[0].ends_at);
	const slug = rows[0].slug;

	const solvedRes = await ctx.db.query<{ solved: boolean }>(
		"SELECT EXISTS (SELECT 1 FROM contest_submissions WHERE contest_id = $1 AND position = $2 AND verdict = 'accepted') AS solved",
		[contestId, position],
	);
	const alreadySolved = Boolean(solvedRes.rows[0]?.solved);

	if (endsMs <= now.getTime() - CONTEST_GRACE_MS) {
		throw conflict('contest_over', 'Контест закончился.');
	}
	const bankProblem = ctx.content.bankBySlug.get(slug);
	if (!bankProblem) {
		throw new HttpError(404, 'problem_removed', 'Задача убрана из банка.');
	}
	if (alreadySolved) {
		throw conflict('solved', 'Эта задача уже решена.');
	}

	const outcome = await judgeHiddenCases(
		ctx,
		{
			code,
			spec: { mode: 'stdio', ignoreCase: bankProblem.ignoreCase },
			cases: bankProblem.tests.map(t => ({ input: t.input, expected: t.output })),
			checkerCode: bankProblem.checkerCode ?? undefined,
			timeoutSec: 3,
		},
		signal,
	);

	const verdict: ContestVerdict =
		outcome.verdict === 'accepted'
			? { verdict: 'accepted', test: null, error: null }
			: outcome.verdict === 'error'
				? { verdict: 'error', test: outcome.index + 1, error: cutPreview(outcome.output) }
				: { verdict: outcome.verdict, test: outcome.index + 1, error: null };

	await ctx.db.tx(async tx => {
		await tx.query('UPDATE contest_problems SET code = $1 WHERE contest_id = $2 AND position = $3', [
			code,
			contestId,
			position,
		]);
		const inserted = await tx.query(
			`INSERT INTO contest_submissions (id, contest_id, position, verdict, failed_test, error, code, created_at)
			 SELECT $1, $2, $3, $4, $5, $6, $7, $8
			 WHERE NOT EXISTS (
				SELECT 1 FROM contest_submissions
				WHERE contest_id = $2 AND position = $3 AND verdict = 'accepted'
			 )`,
			[crypto.randomUUID(), contestId, position, verdict.verdict, verdict.test, verdict.error, code, nowText],
		);
		if ((inserted.rowCount ?? 0) === 0) {
			throw conflict('solved', 'Эта задача уже решена.');
		}
	});

	return { ...verdict, createdAt: nowText, code };
}

/** Register contest list, start, bank, detail, code autosave, and 1-step submit routes. */
export function registerContestRoutes(api: Hono<AppEnv>): void {
	api.get('/contests', async c => {
		const ctx = c.get('ctx');
		const now = ctx.now();
		const nowText = formatTs(now);
		const { contests, rating, bestRating } = await readContests(ctx, now);
		const items: ContestSummary[] = new Array(contests.length);
		let best: ContestSummary | null = null;
		let active: ContestClock | null = null;
		for (let i = 0; i < contests.length; i++) {
			const summary = toSummary(contests[i]);
			items[contests.length - 1 - i] = summary;
			if (summary.best) best = summary;
			if (summary.active) active = { id: summary.id, endsAt: summary.endsAt, now: nowText };
		}
		const payload: ContestList = { rating, bestRating, best, active, items };
		return c.json(payload, 200);
	});

	api.post('/contests', async c => {
		const ctx = c.get('ctx');
		const user = c.get('user');
		requireRole(user, 'student');
		const now = ctx.now();
		const raw = await readJsonBody(c);
		const parsed = StartContestSchema.safeParse(raw);
		if (!parsed.success) {
			throw invalidInput('Выберите от 1 до 4 задач.');
		}
		const free: Record<Difficulty, number> = { easy: 1, medium: 2, hard: 1 };
		const picks: { problem: ContentBankProblem; topic: string; difficulty: Difficulty }[] = [];
		const seenSlugs = new Set<string>();
		for (const item of parsed.data.problems) {
			const bankProblem = ctx.content.bankBySlug.get(item.slug);
			if (!bankProblem || !bankProblem.topics.includes(item.topic) || seenSlugs.has(item.slug)) {
				throw invalidInput('Выберите каждую задачу из банка один раз и с её темой.');
			}
			const difficulty = bankDifficulty(bankProblem.rating);
			if (difficulty === '') {
				throw invalidInput('Выберите каждую задачу из банка один раз и с её темой.');
			}
			free[difficulty]--;
			if (free[difficulty] < 0) {
				throw new HttpError(
					400,
					'contest_slots',
					'В контесте не больше 1 лёгкой, 2 средних и 1 сложной задачи.',
				);
			}
			seenSlugs.add(item.slug);
			picks.push({ problem: bankProblem, topic: item.topic, difficulty });
		}

		const id = crypto.randomUUID();
		const startsAt = formatTs(now);
		const endsAt = formatTs(new Date(now.getTime() + CONTEST_LENGTH_MS));

		await ctx.db.tx(async tx => {
			await tx.query("SELECT pg_advisory_xact_lock(hashtextextended(current_schema() || ':contest:start', 0))");
			const insertedContest = await tx.query(
				'INSERT INTO contests (id, started_at, ends_at) SELECT $1, $2, $3 WHERE NOT EXISTS (SELECT 1 FROM contests WHERE ends_at > $2)',
				[id, startsAt, endsAt],
			);
			if ((insertedContest.rowCount ?? 0) === 0) {
				throw conflict('contest_active', 'Контест уже идёт.');
			}
			for (let i = 0; i < picks.length; i++) {
				const p = picks[i];
				const insertedProblem = await tx.query(
					`INSERT INTO contest_problems (contest_id, position, slug, title, rating, topic, difficulty, points)
					 SELECT $1, $2, $3, $4, $5, $6, $7, $8
					 WHERE NOT EXISTS (SELECT 1 FROM problems WHERE slug = $3)`,
					[
						id,
						i + 1,
						p.problem.slug,
						p.problem.title,
						p.problem.rating,
						p.topic,
						p.difficulty,
						bankPoints(p.difficulty),
					],
				);
				if ((insertedProblem.rowCount ?? 0) === 0) {
					throw conflict('problem_used', 'Эта задача уже есть в тетради.');
				}
			}
		});

		const detail = await contestById(ctx, id, now);
		return c.json(detail, 201);
	});

	api.get('/contests/active', async c => {
		const ctx = c.get('ctx');
		const now = ctx.now();
		const nowText = formatTs(now);
		const { rows } = await ctx.db.query<{ id: string; ends_at: Date | string }>(
			'SELECT id, ends_at FROM contests WHERE ends_at > $1 LIMIT 1',
			[nowText],
		);
		if (rows.length === 0) {
			return c.json(null, 200);
		}
		const clock: ContestClock = {
			id: rows[0].id,
			endsAt: formatTs(rows[0].ends_at),
			now: nowText,
		};
		return c.json(clock, 200);
	});

	api.get('/contests/bank', async c => {
		const ctx = c.get('ctx');
		const { rows } = await ctx.db.query<{ slug: string; in_library: boolean }>(
			'SELECT slug, false AS in_library FROM contest_problems UNION SELECT slug, true AS in_library FROM problems',
		);
		const seen = new Map<string, boolean>();
		for (const row of rows) {
			seen.set(row.slug, (seen.get(row.slug) ?? false) || row.in_library);
		}
		const topicSet = new Set<string>();
		const problems: BankEntry[] = [];
		for (const p of ctx.content.bank) {
			for (const topic of p.topics) topicSet.add(topic);
			const inLibrary = seen.get(p.slug);
			if (inLibrary === true) continue;
			const difficulty = bankDifficulty(p.rating);
			if (difficulty === '') continue;
			problems.push({
				slug: p.slug,
				rating: p.rating,
				topics: [...p.topics],
				difficulty,
				points: bankPoints(difficulty),
				used: inLibrary === false,
			});
		}
		const topics = [...topicSet].sort();
		return c.json({ topics, problems }, 200);
	});

	api.get('/contests/:id', async c => {
		const ctx = c.get('ctx');
		const id = assertUuid(c.req.param('id'));
		const detail = await contestById(ctx, id, ctx.now());
		return c.json(detail, 200);
	});

	api.get('/contests/:id/problems/:pos', async c => {
		const ctx = c.get('ctx');
		const id = assertUuid(c.req.param('id'));
		const position = parsePosition(c.req.param('pos'));
		const now = ctx.now();
		const { rows } = await ctx.db.query<{
			ends_at: Date | string;
			slug: string;
			title: string;
			difficulty: Difficulty;
			points: string | number;
			topic: string;
			code: string;
		}>(
			`SELECT c.ends_at, p.slug, p.title, p.difficulty, p.points, p.topic, p.code
			 FROM contest_problems p
			 JOIN contests c ON c.id = p.contest_id
			 WHERE p.contest_id = $1 AND p.position = $2`,
			[id, position],
		);
		if (rows.length === 0) {
			throw notFound('Такой задачи нет.');
		}
		const row = rows[0];
		const endsMs = toMs(row.ends_at);
		const active = now.getTime() < endsMs;

		const subRows = await ctx.db.query<{
			verdict: ContestVerdict['verdict'];
			failed_test: string | number | null;
			error: string | null;
			code: string;
			created_at: Date | string;
		}>(
			`SELECT verdict, failed_test, error, code, created_at
			 FROM contest_submissions
			 WHERE contest_id = $1 AND position = $2
			 ORDER BY created_at, id`,
			[id, position],
		);

		let solved = false;
		const submissions: ContestSubmissionItem[] = subRows.rows.map(sub => {
			if (sub.verdict === 'accepted') solved = true;
			return {
				verdict: sub.verdict,
				test: sub.failed_test === null ? null : Number(sub.failed_test),
				error: sub.error,
				code: sub.code,
				createdAt: formatTs(sub.created_at),
			};
		});

		const bankProblem = ctx.content.bankBySlug.get(row.slug);
		const view: ContestProblemResponse = {
			position,
			title: row.title,
			difficulty: row.difficulty,
			points: Number(row.points),
			topic: row.topic,
			statement: bankProblem ? bankProblem.statement : null,
			ignoreCase: bankProblem ? bankProblem.ignoreCase : false,
			examples: bankProblem ? bankProblem.examples.map(e => ({ input: e.input, output: e.output })) : [],
			code: row.code,
			solved,
			submissions,
			url: !active && row.slug.startsWith('cf-') ? problemCanonicalUrl(row.slug) : null,
			editorial: !active ? (ctx.content.getEditorial(row.slug) ?? null) : null,
			endsAt: formatTs(row.ends_at),
			now: formatTs(now),
		};
		if (bankProblem?.source) {
			view.source = bankProblem.source;
		}
		return c.json(view, 200);
	});

	api.put('/contests/:id/problems/:pos/code', async c => {
		const ctx = c.get('ctx');
		const user = c.get('user');
		const id = assertUuid(c.req.param('id'));
		const position = parsePosition(c.req.param('pos'));
		requireRole(user, 'student');
		const now = ctx.now();

		const { rows } = await ctx.db.query<{ ends_at: Date | string }>(
			'SELECT c.ends_at FROM contest_problems p JOIN contests c ON c.id = p.contest_id WHERE p.contest_id = $1 AND p.position = $2',
			[id, position],
		);
		if (rows.length === 0) {
			throw notFound('Такой задачи нет.');
		}
		if (now.getTime() >= toMs(rows[0].ends_at)) {
			throw conflict('contest_over', 'Контест закончился.');
		}
		const solvedRes = await ctx.db.query<{ solved: boolean }>(
			"SELECT EXISTS (SELECT 1 FROM contest_submissions WHERE contest_id = $1 AND position = $2 AND verdict = 'accepted') AS solved",
			[id, position],
		);
		if (solvedRes.rows[0]?.solved) {
			throw conflict('solved', 'Эта задача уже решена.');
		}

		const raw = await readJsonBody(c, MAX_CODE_BODY_BYTES);
		const parsed = CodeBodySchema.safeParse(raw);
		if (!parsed.success) {
			throw invalidInput('Проверьте текстовые поля.');
		}

		await ctx.db.tx(async tx => {
			await tx.query('UPDATE contest_problems SET code = $1 WHERE contest_id = $2 AND position = $3', [
				parsed.data.code,
				id,
				position,
			]);
			const check = await tx.query<{ solved: boolean }>(
				"SELECT EXISTS (SELECT 1 FROM contest_submissions WHERE contest_id = $1 AND position = $2 AND verdict = 'accepted') AS solved",
				[id, position],
			);
			if (check.rows[0]?.solved) {
				throw conflict('solved', 'Эта задача уже решена.');
			}
		});
		return c.body(null, 204);
	});

	api.post('/contests/:id/problems/:pos/submit', async c => {
		const ctx = c.get('ctx');
		const user = c.get('user');
		const id = assertUuid(c.req.param('id'));
		const position = parsePosition(c.req.param('pos'));
		requireRole(user, 'student');
		const raw = await readJsonBody(c, MAX_CODE_BODY_BYTES);
		const parsed = CodeBodySchema.safeParse(raw);
		if (!parsed.success) {
			throw invalidInput('Проверьте текстовые поля.');
		}
		const result = await submitContestSolution(ctx, user, id, position, parsed.data.code, c.req.raw.signal);
		return c.json(result, 201);
	});
}
