import crypto from 'node:crypto';
import type { Hono } from 'hono';
import type {
	ContestVerdict,
	PolenoList,
	PolenoProblem,
	PolenoProblemRow,
	PolenoTour,
	SubmissionItem,
	TopkaChapterDetails,
	TopkaList,
	TopkaSetDetails,
} from '../../../shared/leetcode.ts';
import type { AppContext, AppEnv, ContentPolenoProblem, QueryExecutor } from '../context.ts';
import { notFound, requireRole } from '../errors.ts';
import { formatTs, parseJsonBody } from '../http.ts';
import { acceptedTrackSlugs } from './game.ts';
import {
	CodeBodySchema,
	judgeHiddenCases,
	MAX_CODE_BODY_BYTES,
	outcomeToContestVerdict,
} from './judge-cases.ts';
import { methodNotAllowed } from './problems.ts';
import { loadQuizDecks } from './quiz.ts';
import { loadTrackSetDetails, loadTrackSetSummaries, serveTrackLesson } from './sets.ts';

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

function toPolenoProblemRow(
	p: ContentPolenoProblem,
	statsBySlug: ReadonlyMap<string, { solved: boolean; wrong: number }>,
): PolenoProblemRow {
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
			problems: tour.problems.map(p => toPolenoProblemRow(p, statsBySlug)),
		}));
		const payload: PolenoList = { tours };
		return c.json(payload, 200);
	});
	api.all('/poleno', methodNotAllowed(['GET']));

	api.get('/poleno/topka', async c => {
		const ctx = c.get('ctx');
		const accepted = await acceptedTrackSlugs(ctx.content.topkaSets, ctx.db);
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
		const chapters: TopkaChapterDetails[] = [];
		for (let idx = 0; idx < base.chapters.length; idx++) {
			const polenoTasks: PolenoProblemRow[] = [];
			for (const slug of set.chapters[idx].polenoTaskSlugs) {
				const p = ctx.content.polenoBySlug.get(slug);
				if (p) polenoTasks.push(toPolenoProblemRow(p, statsBySlug));
			}
			chapters.push({ ...base.chapters[idx], polenoTasks });
		}
		const details: TopkaSetDetails = { ...base, chapters };
		return c.json(details, 200);
	});
	api.all('/poleno/topka/:slug', methodNotAllowed(['GET']));

	api.get('/poleno/topka/:slug/lesson/:number', c => serveTrackLesson(c, 'topka'));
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
