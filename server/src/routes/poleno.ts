import crypto from 'node:crypto';
import type { Hono } from 'hono';
import {
	parseChapterIndex,
	type ContestVerdict,
	type PolenoList,
	type PolenoProblem,
	type PolenoProblemRow,
	type PolenoTour,
	type SubmissionItem,
	type TopkaList,
	type TopkaSetDetails,
} from '../../../shared/leetcode.ts';
import type { AppContext, AppEnv, QueryExecutor } from '../context.ts';
import { notFound, requireRole } from '../errors.ts';
import { formatTs, parseJsonBody } from '../http.ts';
import {
	CodeBodySchema,
	judgeHiddenCases,
	MAX_CODE_BODY_BYTES,
	outcomeToContestVerdict,
} from './judge-cases.ts';
import { methodNotAllowed, SOLVED_SQL } from './problems.ts';
import { loadQuizDecks } from './quiz.ts';
import { loadTrackSetDetails, loadTrackSetSummaries } from './sets.ts';

async function loadPolenoStats(q: QueryExecutor): Promise<Map<string, { solved: boolean; wrong: number }>> {
	const { rows } = await q.query<{ slug: string; solved: boolean; wrong: string | number }>(
		"SELECT slug, bool_or(verdict = 'accepted') AS solved, count(*) FILTER (WHERE verdict <> 'accepted') AS wrong FROM poleno_submissions GROUP BY slug",
	);
	const statsBySlug = new Map<string, { solved: boolean; wrong: number }>();
	for (const row of rows) {
		statsBySlug.set(row.slug, { solved: Boolean(row.solved), wrong: Number(row.wrong) });
	}
	return statsBySlug;
}

async function acceptedTopkaSlugs(ctx: AppContext, q: QueryExecutor): Promise<Set<string>> {
	const allSlugs = ctx.content.topkaSets.flatMap(set => set.chapters.flatMap(ch => ch.tasks.map(t => t.slug)));
	if (allSlugs.length === 0) return new Set();
	const res = await q.query<{ slug: string }>(
		`SELECT p.slug FROM problems p WHERE p.slug = ANY($1::text[]) AND ${SOLVED_SQL}`,
		[allSlugs],
	);
	return new Set(res.rows.map(r => r.slug));
}

/** Run 1-step server-side judging and persist a Poleno submission (supports repeat accepts). */
async function submitPolenoSolution(
	ctx: AppContext,
	slug: string,
	code: string,
	signal?: AbortSignal,
): Promise<SubmissionItem> {
	const problem = ctx.content.polenoBySlug.get(slug);
	if (!problem) {
		throw notFound('Такой задачи нет.');
	}

	const nowText = formatTs(ctx.now());
	const outcome = await judgeHiddenCases(
		ctx,
		{
			code,
			spec: problem.spec,
			cases: problem.tests.map(t => ({ input: t.input, expected: t.output })),
			...(problem.checkerCode !== null ? { checkerCode: problem.checkerCode } : {}),
			timeoutSec: 3,
		},
		signal,
	);

	const verdict: ContestVerdict = outcomeToContestVerdict(outcome);

	await ctx.db.tx(async tx => {
		await tx.query(
			`INSERT INTO poleno_code (slug, code, updated_at)
			 VALUES ($1, $2, $3)
			 ON CONFLICT (slug) DO UPDATE SET code = EXCLUDED.code, updated_at = EXCLUDED.updated_at`,
			[slug, code, nowText],
		);
		await tx.query(
			`INSERT INTO poleno_submissions (id, slug, verdict, failed_test, error, code, created_at)
			 VALUES ($1, $2, $3, $4, $5, $6, $7)`,
			[crypto.randomUUID(), slug, verdict.verdict, verdict.test, verdict.error, code, nowText],
		);
	});

	return { ...verdict, createdAt: nowText, code };
}

/** Register Poleno Olympiad tour list, Topka learning sets, problem view, code autosave, and 1-step submit routes. */
export function registerPolenoRoutes(api: Hono<AppEnv>): void {
	api.get('/poleno', async c => {
		const ctx = c.get('ctx');
		const statsBySlug = await loadPolenoStats(ctx.db);
		const tours: PolenoTour[] = ctx.content.poleno.map(tour => ({
			slug: tour.slug,
			year: tour.year,
			title: tour.title,
			source: tour.source,
			problems: tour.problems.map((p): PolenoProblemRow => {
				const stats = statsBySlug.get(p.slug);
				return {
					slug: p.slug,
					letter: p.letter,
					title: p.title,
					difficulty: p.difficulty,
					topics: [...p.topics],
					solved: stats?.solved ?? false,
					wrong: stats?.wrong ?? 0,
				};
			}),
		}));
		const payload: PolenoList = { tours };
		return c.json(payload, 200);
	});
	api.all('/poleno', methodNotAllowed(['GET']));

	api.get('/poleno/topka', async c => {
		const ctx = c.get('ctx');
		const accepted = await acceptedTopkaSlugs(ctx, ctx.db);
		const sets = loadTrackSetSummaries(ctx.content.topkaSets, accepted);
		const decks = await loadQuizDecks(ctx, ctx.db, ctx.content.topkaDecks);
		const payload: TopkaList = { sets, decks };
		return c.json(payload, 200);
	});
	api.all('/poleno/topka', methodNotAllowed(['GET']));

	api.get('/poleno/topka/:slug', async c => {
		const ctx = c.get('ctx');
		const set = ctx.content.getTopkaSet(c.req.param('slug') ?? '');
		if (!set) {
			throw notFound('Такого набора нет.');
		}
		const decks = await loadQuizDecks(ctx, ctx.db, ctx.content.topkaDecks);
		const base = await loadTrackSetDetails(ctx, set, decks, 'topka');
		const statsBySlug = await loadPolenoStats(ctx.db);
		const details: TopkaSetDetails = {
			...base,
			chapters: base.chapters.map((chapter, idx) => {
				const polenoTasks: PolenoProblemRow[] = [];
				for (const slug of set.chapters[idx].polenoTaskSlugs) {
					const p = ctx.content.polenoBySlug.get(slug);
					if (!p) continue;
					const stats = statsBySlug.get(slug);
					polenoTasks.push({
						slug: p.slug,
						letter: p.letter,
						title: p.title,
						difficulty: p.difficulty,
						topics: [...p.topics],
						solved: stats?.solved ?? false,
						wrong: stats?.wrong ?? 0,
					});
				}
				return {
					number: chapter.number,
					title: chapter.title,
					summary: chapter.summary,
					prerequisites: chapter.prerequisites,
					links: chapter.links,
					tasks: chapter.tasks,
					quiz: chapter.quiz,
					polenoTasks,
				};
			}),
		};
		return c.json(details, 200);
	});
	api.all('/poleno/topka/:slug', methodNotAllowed(['GET']));

	api.get('/poleno/topka/:slug/lesson/:number', c => {
		const ctx = c.get('ctx');
		const set = ctx.content.getTopkaSet(c.req.param('slug') ?? '');
		if (!set) {
			throw notFound('Такого набора нет.');
		}
		const num = parseChapterIndex(c.req.param('number') ?? '');
		if (num === null) {
			throw notFound('Такой главы нет.');
		}
		const chapter = ctx.content.getTopkaChapter(set.slug, num);
		if (!chapter) {
			throw notFound('Такой главы нет.');
		}
		return c.json({ html: chapter.lessonHtml, figures: [...chapter.figures] }, 200);
	});
	api.all('/poleno/topka/:slug/lesson/:number', methodNotAllowed(['GET']));

	api.get('/poleno/:slug', async c => {
		const ctx = c.get('ctx');
		const slug = c.req.param('slug');
		const problem = ctx.content.polenoBySlug.get(slug);
		if (!problem) {
			throw notFound('Такой задачи нет.');
		}

		const codeRes = await ctx.db.query<{ code: string }>('SELECT code FROM poleno_code WHERE slug = $1', [slug]);
		const code = codeRes.rows[0]?.code ?? '';

		const subRes = await ctx.db.query<{
			verdict: ContestVerdict['verdict'];
			failed_test: string | number | null;
			error: string | null;
			code: string;
			created_at: Date | string;
		}>(
			'SELECT verdict, failed_test, error, code, created_at FROM poleno_submissions WHERE slug = $1 ORDER BY created_at, id',
			[slug],
		);

		let solved = false;
		const submissions: SubmissionItem[] = subRes.rows.map(sub => {
			if (sub.verdict === 'accepted') solved = true;
			return {
				verdict: sub.verdict,
				test: sub.failed_test === null ? null : Number(sub.failed_test),
				error: sub.error,
				code: sub.code,
				createdAt: formatTs(sub.created_at),
			};
		});

		const view: PolenoProblem = {
			slug: problem.slug,
			letter: problem.letter,
			title: problem.title,
			difficulty: problem.difficulty,
			topics: [...problem.topics],
			source: problem.source,
			statement: problem.statement,
			ignoreCase: problem.ignoreCase,
			examples: problem.examples.map(e => ({ input: e.input, output: e.output })),
			code,
			solved,
			submissions,
			editorial: ctx.content.getEditorial(slug) ?? null,
		};
		if (problem.checker) {
			view.checker = problem.checker;
		}
		return c.json(view, 200);
	});
	api.all('/poleno/:slug', methodNotAllowed(['GET']));

	api.put('/poleno/:slug/code', async c => {
		const ctx = c.get('ctx');
		const user = c.get('user');
		requireRole(user, 'student');
		const slug = c.req.param('slug');
		if (!ctx.content.polenoBySlug.has(slug)) {
			throw notFound('Такой задачи нет.');
		}
		const { code } = await parseJsonBody(c, CodeBodySchema, {
			maxBytes: MAX_CODE_BODY_BYTES,
			message: 'Проверь текстовые поля.',
		});
		const nowText = formatTs(ctx.now());
		await ctx.db.query(
			`INSERT INTO poleno_code (slug, code, updated_at)
			 VALUES ($1, $2, $3)
			 ON CONFLICT (slug) DO UPDATE SET code = EXCLUDED.code, updated_at = EXCLUDED.updated_at`,
			[slug, code, nowText],
		);
		return c.body(null, 204);
	});
	api.all('/poleno/:slug/code', methodNotAllowed(['PUT']));

	api.post('/poleno/:slug/submit', async c => {
		const ctx = c.get('ctx');
		const user = c.get('user');
		requireRole(user, 'student');
		const slug = c.req.param('slug');
		const { code } = await parseJsonBody(c, CodeBodySchema, {
			maxBytes: MAX_CODE_BODY_BYTES,
			message: 'Проверь текстовые поля.',
		});
		const result = await submitPolenoSolution(ctx, slug, code, c.req.raw.signal);
		return c.json(result, 201);
	});
	api.all('/poleno/:slug/submit', methodNotAllowed(['POST']));
}
