import type { Hono } from 'hono';
import { z } from 'zod';
import type { Attempt, AttemptDocument, Judgement, SessionUser } from '../../../shared/leetcode.ts';
import type { AppContext, AppEnv, QueryExecutor, RunnerTestSpec } from '../context.ts';
import { conflict, HttpError, invalidInput, notFound, requireRole } from '../errors.ts';
import { assertUuid, cutPreview, formatTs, isUuid, MAX_SAFE_INTEGER, readJsonBody } from '../http.ts';
import { submitContestSolution } from './contests.ts';
import { judgeHiddenCases } from './judge-cases.ts';
import { submitPolenoSolution } from './poleno.ts';
import { refreshBadges } from './reviews.ts';

export type ProblemJudgeResponse =
	| { verdict: 'accepted'; failed: null; attempt: Attempt }
	| Exclude<Judgement, { failed: null }>;

const MAX_JUDGE_BODY_BYTES = 1_048_576;
const MAX_CODE_CHARS = 100_000;
const MAX_SEED = 0xffffffff;

const ProblemJudgeSchema = z.strictObject({
	attemptId: z.string().refine(isUuid),
	version: z.number().int().min(1).max(MAX_SAFE_INTEGER),
	code: z.string().max(MAX_CODE_CHARS),
});

const ProblemSolvedSchema = z.strictObject({
	attemptId: z.string().refine(isUuid),
});

const UnifiedSubmissionSchema = z.discriminatedUnion('scope', [
	z.strictObject({
		scope: z.literal('problem'),
		problemId: z.string().refine(isUuid),
		attemptId: z.string().refine(isUuid),
		version: z.number().int().min(1).max(MAX_SAFE_INTEGER),
		code: z.string().max(MAX_CODE_CHARS),
	}),
	z.strictObject({
		scope: z.literal('contest'),
		contestId: z.string().refine(isUuid),
		position: z.number().int().min(1).max(4),
		code: z.string().max(MAX_CODE_CHARS),
	}),
	z.strictObject({
		scope: z.literal('poleno'),
		slug: z.string().min(1).max(128),
		code: z.string().max(MAX_CODE_CHARS),
	}),
]);

interface AttemptRow {
	id: string;
	problem_id: string;
	state: 'draft' | 'saved';
	acceptance: 'not_submitted' | 'not_accepted' | 'accepted';
	understanding: 'needs_practice' | 'with_help' | 'independent';
	version: string | number;
	created_at: Date | string;
	updated_at: Date | string;
	saved_at: Date | string | null;
	document: string;
}

const ATTEMPT_SELECT_COLS =
	'id, problem_id, state, acceptance, understanding, version, created_at, updated_at, saved_at, document';

function mapAttemptRow(row: AttemptRow): Attempt {
	return {
		id: row.id,
		problemId: row.problem_id,
		state: row.state,
		acceptance: row.acceptance,
		understanding: row.understanding,
		version: Number(row.version),
		createdAt: formatTs(row.created_at),
		updatedAt: formatTs(row.updated_at),
		savedAt: row.saved_at === null ? null : formatTs(row.saved_at),
		document: JSON.parse(row.document) as AttemptDocument,
	};
}

async function getAttempt(q: QueryExecutor, problemId: string, attemptId: string): Promise<Attempt> {
	const { rows } = await q.query<AttemptRow>(
		`SELECT ${ATTEMPT_SELECT_COLS} FROM attempts WHERE id = $1 AND problem_id = $2`,
		[attemptId, problemId],
	);
	if (rows.length === 0) {
		throw notFound('Такой попытки нет.');
	}
	return mapAttemptRow(rows[0]);
}

function hasAttemptWork(doc: AttemptDocument): boolean {
	if (doc.notes.trim().length > 0) return true;
	for (const a of doc.approaches) {
		if (
			a.idea.trim().length > 0 ||
			a.correctness.trim().length > 0 ||
			a.mistakes.trim().length > 0 ||
			a.code.trim().length > 0
		) {
			return true;
		}
	}
	return false;
}

async function acceptAttempt(
	ctx: AppContext,
	problemId: string,
	attemptId: string,
	version: number,
	nowText: string,
): Promise<Attempt> {
	return ctx.db.tx(async tx => {
		const updated = await tx.query<AttemptRow>(
			`UPDATE attempts
			 SET state = 'saved',
				 acceptance = 'accepted',
				 understanding = CASE
					WHEN EXISTS (
						SELECT 1 FROM tutor_messages
						WHERE context_kind = 'problem' AND context_ref = $2::text AND author = 'student'
					) THEN 'with_help'
					ELSE 'independent'
				 END,
				 version = version + 1,
				 saved_at = $3,
				 updated_at = $3
			 WHERE id = $1 AND problem_id = $2 AND state = 'draft' AND version = $4
			 RETURNING ${ATTEMPT_SELECT_COLS}`,
			[attemptId, problemId, nowText, version],
		);
		if (updated.rows.length === 0) {
			await getAttempt(tx, problemId, attemptId);
			throw conflict();
		}
		const attempt = mapAttemptRow(updated.rows[0]);
		await tx.query(
			'UPDATE problems SET understanding = $1, progress_version = progress_version + 1, updated_at = $2 WHERE id = $3',
			[attempt.understanding, nowText, problemId],
		);
		await refreshBadges(ctx, tx);
		return attempt;
	});
}

/** Run 1-step server-side hidden test judging for a learning-set library problem. */
export async function judgeProblemAttempt(
	ctx: AppContext,
	user: SessionUser,
	problemId: string,
	attemptId: string,
	version: number,
	code: string,
	signal?: AbortSignal,
): Promise<ProblemJudgeResponse> {
	requireRole(user, 'student');
	assertUuid(problemId);
	assertUuid(attemptId);

	const probRes = await ctx.db.query<{ id: string; slug: string }>('SELECT id, slug FROM problems WHERE id = $1', [
		problemId,
	]);
	if (probRes.rows.length === 0) {
		throw notFound('Такой задачи нет.');
	}
	const slug = probRes.rows[0].slug;
	const contentProblem = ctx.content.getProblem(slug);
	if (!contentProblem || !contentProblem.pools.includes('set') || !contentProblem.hasGenerator) {
		throw new HttpError(404, 'no_judge', 'У этой задачи нет скрытых тестов.');
	}

	const existing = await getAttempt(ctx.db, problemId, attemptId);
	if (existing.state !== 'draft' || existing.version !== version) {
		throw conflict();
	}

	const seed = (ctx.randomInt(MAX_SEED) + 1) >>> 0;
	let genResp: Awaited<ReturnType<typeof ctx.runner.reference>>;
	try {
		genResp = await ctx.runner.reference(
			{
				referenceCode: contentProblem.referenceCode,
				spec: contentProblem.spec as RunnerTestSpec,
				generateSeed: seed,
			},
			signal,
		);
	} catch (err) {
		if (err instanceof HttpError) throw err;
		if (signal?.aborted) throw err;
		throw new HttpError(503, 'runner_unavailable', 'Среда выполнения Python сейчас недоступна. Попробуйте позже.');
	}
	if (!('cases' in genResp) || genResp.cases.length === 0) {
		throw new HttpError(503, 'runner_unavailable', 'Среда выполнения Python сейчас недоступна. Попробуйте позже.');
	}

	const outcome = await judgeHiddenCases(
		ctx,
		{
			code,
			spec: contentProblem.spec as RunnerTestSpec,
			cases: genResp.cases,
			checkerCode: contentProblem.checkerCode ?? undefined,
			timeoutSec: 3,
		},
		signal,
	);

	if (outcome.verdict !== 'accepted') {
		return {
			verdict: outcome.verdict,
			failed: {
				index: outcome.index,
				input: cutPreview(outcome.input),
				expected: cutPreview(outcome.expected),
				output: cutPreview(outcome.output),
			},
		};
	}

	const nowText = formatTs(ctx.now());
	const attempt = await acceptAttempt(ctx, problemId, attemptId, version, nowText);
	return { verdict: 'accepted', failed: null, attempt };
}

/** Register 1-step server-side judging routes and unified submission endpoint. */
export function registerSubmissionRoutes(api: Hono<AppEnv>): void {
	api.post('/problems/:id/judge', async c => {
		const ctx = c.get('ctx');
		const user = c.get('user');
		requireRole(user, 'student');
		const problemId = assertUuid(c.req.param('id'));
		const raw = await readJsonBody(c, MAX_JUDGE_BODY_BYTES);
		const parsed = ProblemJudgeSchema.safeParse(raw);
		if (!parsed.success) {
			throw invalidInput('Проверьте поля запроса.');
		}
		const result = await judgeProblemAttempt(
			ctx,
			user,
			problemId,
			parsed.data.attemptId,
			parsed.data.version,
			parsed.data.code,
			c.req.raw.signal,
		);
		return c.json(result, 200);
	});

	api.post('/problems/:id/solved', async c => {
		const ctx = c.get('ctx');
		const user = c.get('user');
		requireRole(user, 'student');
		const problemId = assertUuid(c.req.param('id'));

		const probRes = await ctx.db.query<{ id: string; slug: string }>('SELECT id, slug FROM problems WHERE id = $1', [
			problemId,
		]);
		if (probRes.rows.length === 0) {
			throw notFound('Такой задачи нет.');
		}
		const contentProblem = ctx.content.getProblem(probRes.rows[0].slug);
		if (contentProblem && contentProblem.pools.includes('set') && contentProblem.hasGenerator) {
			throw conflict('judged', 'Эту задачу проверяют скрытые тесты. Нажмите «Отправить».');
		}

		const raw = await readJsonBody(c);
		const parsed = ProblemSolvedSchema.safeParse(raw);
		if (!parsed.success) {
			throw invalidInput('Проверьте поля запроса.');
		}
		const draft = await getAttempt(ctx.db, problemId, parsed.data.attemptId);
		if (!hasAttemptWork(draft.document)) {
			throw new HttpError(400, 'empty_attempt', 'Добавьте объяснение, заметки или код перед отправкой.');
		}
		const attempt = await acceptAttempt(ctx, problemId, draft.id, draft.version, formatTs(ctx.now()));
		return c.json(attempt, 200);
	});

	api.post('/submissions', async c => {
		const ctx = c.get('ctx');
		const user = c.get('user');
		requireRole(user, 'student');
		const raw = await readJsonBody(c, MAX_JUDGE_BODY_BYTES);
		const parsed = UnifiedSubmissionSchema.safeParse(raw);
		if (!parsed.success) {
			throw invalidInput('Проверьте поля запроса.');
		}
		const data = parsed.data;
		if (data.scope === 'problem') {
			const res = await judgeProblemAttempt(
				ctx,
				user,
				data.problemId,
				data.attemptId,
				data.version,
				data.code,
				c.req.raw.signal,
			);
			return c.json(res, 200);
		}
		if (data.scope === 'contest') {
			const res = await submitContestSolution(
				ctx,
				user,
				data.contestId,
				data.position,
				data.code,
				c.req.raw.signal,
			);
			return c.json(res, 201);
		}
		const res = await submitPolenoSolution(ctx, user, data.slug, data.code, c.req.raw.signal);
		return c.json(res, 201);
	});
}
