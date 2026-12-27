import crypto from 'node:crypto';
import type { Hono } from 'hono';
import { z } from 'zod';
import type {
	ContestVerdict,
	Difficulty,
	Editorial,
	PolenoList,
	PolenoProblemRow,
	PolenoTour,
	SessionUser,
} from '../../../shared/leetcode.ts';
import type { AppContext, AppEnv, RunnerTestSpec } from '../context.ts';
import { invalidInput, notFound, requireRole } from '../errors.ts';
import { cutPreview, formatTs, readJsonBody } from '../http.ts';
import { bankDifficulty } from './contest-score.ts';
import type { ContestSubmissionItem } from './contests.ts';
import { judgeHiddenCases } from './judge-cases.ts';

export interface PolenoProblemResponse {
	slug: string;
	letter: string;
	title: string;
	difficulty: Difficulty;
	topics: string[];
	source: string;
	statement: string;
	ignoreCase: boolean;
	checker?: string;
	examples: { input: string; output: string }[];
	code: string;
	solved: boolean;
	submissions: ContestSubmissionItem[];
	editorial: Editorial | null;
}

const MAX_CODE_BODY_BYTES = 1_048_576;
const MAX_CODE_CHARS = 100_000;

const CodeBodySchema = z.strictObject({
	code: z.string().max(MAX_CODE_CHARS),
});

/** Run 1-step server-side judging and persist a Poleno submission (supports repeat accepts). */
export async function submitPolenoSolution(
	ctx: AppContext,
	user: SessionUser,
	slug: string,
	code: string,
	signal?: AbortSignal,
): Promise<ContestSubmissionItem> {
	requireRole(user, 'student');
	const problem = ctx.content.polenoBySlug.get(slug);
	if (!problem) {
		throw notFound('Такой задачи нет.');
	}

	const nowText = formatTs(ctx.now());
	const outcome = await judgeHiddenCases(
		ctx,
		{
			code,
			spec: problem.spec as RunnerTestSpec,
			cases: problem.tests.map(t => ({ input: t.input, expected: t.output })),
			checkerCode: problem.checkerCode ?? undefined,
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

/** Register Poleno Olympiad tour list, problem view, code autosave, and 1-step submit routes. */
export function registerPolenoRoutes(api: Hono<AppEnv>): void {
	api.get('/poleno', async c => {
		const ctx = c.get('ctx');
		const { rows } = await ctx.db.query<{ slug: string; solved: boolean; wrong: string | number }>(
			"SELECT slug, bool_or(verdict = 'accepted') AS solved, count(*) FILTER (WHERE verdict <> 'accepted') AS wrong FROM poleno_submissions GROUP BY slug",
		);
		const statsBySlug = new Map<string, { solved: boolean; wrong: number }>();
		for (const row of rows) {
			statsBySlug.set(row.slug, { solved: Boolean(row.solved), wrong: Number(row.wrong) });
		}
		const tours: PolenoTour[] = ctx.content.poleno.map(tour => ({
			slug: tour.slug,
			title: tour.title,
			problems: tour.problems.map((p): PolenoProblemRow => {
				const stats = statsBySlug.get(p.slug);
				const difficulty = bankDifficulty(p.rating) || p.difficulty;
				return {
					slug: p.slug,
					letter: p.letter,
					title: p.title,
					difficulty,
					topics: [...p.topics],
					solved: stats?.solved ?? false,
					wrong: stats?.wrong ?? 0,
				};
			}),
		}));
		const payload: PolenoList = { tours };
		return c.json(payload, 200);
	});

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
		const submissions: ContestSubmissionItem[] = subRes.rows.map(sub => {
			if (sub.verdict === 'accepted') solved = true;
			return {
				verdict: sub.verdict,
				test: sub.failed_test === null ? null : Number(sub.failed_test),
				error: sub.error,
				code: sub.code,
				createdAt: formatTs(sub.created_at),
			};
		});

		const difficulty = bankDifficulty(problem.rating) || problem.difficulty;
		const view: PolenoProblemResponse = {
			slug: problem.slug,
			letter: problem.letter,
			title: problem.title,
			difficulty,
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

	api.put('/poleno/:slug/code', async c => {
		const ctx = c.get('ctx');
		const user = c.get('user');
		requireRole(user, 'student');
		const slug = c.req.param('slug');
		if (!ctx.content.polenoBySlug.has(slug)) {
			throw notFound('Такой задачи нет.');
		}
		const raw = await readJsonBody(c, MAX_CODE_BODY_BYTES);
		const parsed = CodeBodySchema.safeParse(raw);
		if (!parsed.success) {
			throw invalidInput('Проверьте текстовые поля.');
		}
		const nowText = formatTs(ctx.now());
		await ctx.db.query(
			`INSERT INTO poleno_code (slug, code, updated_at)
			 VALUES ($1, $2, $3)
			 ON CONFLICT (slug) DO UPDATE SET code = EXCLUDED.code, updated_at = EXCLUDED.updated_at`,
			[slug, parsed.data.code, nowText],
		);
		return c.body(null, 204);
	});

	api.post('/poleno/:slug/submit', async c => {
		const ctx = c.get('ctx');
		const user = c.get('user');
		requireRole(user, 'student');
		const slug = c.req.param('slug');
		const raw = await readJsonBody(c, MAX_CODE_BODY_BYTES);
		const parsed = CodeBodySchema.safeParse(raw);
		if (!parsed.success) {
			throw invalidInput('Проверьте текстовые поля.');
		}
		const result = await submitPolenoSolution(ctx, user, slug, parsed.data.code, c.req.raw.signal);
		return c.json(result, 201);
	});
}
