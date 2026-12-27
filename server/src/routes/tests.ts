import crypto from 'node:crypto';
import type { Context, Hono } from 'hono';
import { z } from 'zod';
import type { Editorial, Expected, OwnTest, ProblemTests, TestCase, TestRun, TestSpec } from '../../../shared/leetcode.ts';
import type { AppContext, AppEnv, ContentSetTask, RunnerReferenceEvalItem, RunnerTestSpec } from '../context.ts';
import { conflict, HttpError, invalidInput, notFound, requireRole } from '../errors.ts';
import {
	assertCalendarDate,
	assertUuid,
	formatTs,
	isHex64,
	isUuid,
	readJsonBody,
} from '../http.ts';
import { getLeetCodeMeta, type CachedLeetCodeTests, type LeetCodeCacheEntry } from './leetcodeCache.ts';

export type { CachedLeetCodeTests, LeetCodeCacheEntry };
export { getLeetCodeMeta };

export const STDIN_SKELETON =
	'def ans():\n    N = int(input())\n    a = list(map(int, input().split()))\n    # Посчитайте ответ и верните его.\n    return 0\n\nt = int(input())\na = [ans() for _ in range(t)]\nfor res in a:\n    print(res)\n';
export const SOLUTION_SKELETON = 'class Solution:\n    pass';

const MAX_OWN_TESTS = 20;
const MAX_OWN_INPUT_CHARS = 10_000;
const MAX_EXPECTED_BODY_BYTES = 409_600;
const MAX_EXPECTED_VALUE_CHARS = 100_000;

const OwnTestBodySchema = z.strictObject({
	input: z
		.string()
		.max(MAX_OWN_INPUT_CHARS)
		.refine(value => value.trim().length > 0),
});

const ExpectedInputsSchema = z.strictObject({
	inputs: z
		.array(
			z
				.string()
				.max(MAX_OWN_INPUT_CHARS)
				.refine(value => value.trim().length > 0),
		)
		.max(MAX_OWN_TESTS),
});

const TestRunBodySchema = z
	.strictObject({
		attemptId: z.string().refine(isUuid),
		approachId: z.string().refine(isUuid),
		codeHash: z.string().refine(isHex64),
		passed: z.number().int().min(0).max(100),
		total: z.number().int().min(0).max(100),
		runOn: z.string().max(10),
	})
	.refine(data => data.passed <= data.total);

const WorkspaceScopeSchema = z.enum(['problem', 'contest', 'poleno']);

function stripSpec(tests: ContentSetTask['tests']): TestSpec {
	if (tests.mode === 'call') {
		const spec: TestSpec = { mode: 'call', method: tests.method };
		if (tests.check !== undefined) spec.check = tests.check;
		if (tests.order !== undefined) spec.order = tests.order;
		return spec;
	}
	const spec: TestSpec = { mode: 'stdio' };
	if (tests.ignoreCase !== undefined) spec.ignoreCase = tests.ignoreCase;
	return spec;
}

async function findProblemSlug(ctx: AppContext, problemId: string): Promise<{ id: string; slug: string }> {
	assertUuid(problemId);
	const { rows } = await ctx.db.query<{ id: string; slug: string }>('SELECT id, slug FROM problems WHERE id = $1', [
		problemId,
	]);
	if (rows.length === 0) {
		throw notFound('Такой задачи нет.');
	}
	return rows[0];
}

async function listProblemOwnTests(ctx: AppContext, problemId: string): Promise<OwnTest[]> {
	const { rows } = await ctx.db.query<{ id: string; input: string; created_at: Date | string }>(
		`SELECT id, input, created_at
		 FROM (
			SELECT id, input, created_at FROM scoped_own_tests WHERE scope = 'problem' AND ref = $1
			UNION
			SELECT id, input, created_at FROM problem_tests WHERE problem_id = $2
		 ) own_tests
		 ORDER BY created_at, id`,
		[problemId, problemId],
	);
	return rows.map(row => ({
		id: row.id,
		input: row.input,
		createdAt: formatTs(row.created_at),
	}));
}

async function listScopedOwnTests(ctx: AppContext, scope: 'contest' | 'poleno', ref: string): Promise<OwnTest[]> {
	const { rows } = await ctx.db.query<{ id: string; input: string; created_at: Date | string }>(
		'SELECT id, input, created_at FROM scoped_own_tests WHERE scope = $1 AND ref = $2 ORDER BY created_at, id',
		[scope, ref],
	);
	return rows.map(row => ({
		id: row.id,
		input: row.input,
		createdAt: formatTs(row.created_at),
	}));
}

async function addProblemOwnTest(ctx: AppContext, problemId: string, input: string): Promise<OwnTest> {
	const created: OwnTest = {
		id: crypto.randomUUID(),
		input,
		createdAt: formatTs(ctx.now()),
	};
	await ctx.db.tx(async tx => {
		await tx.query('SELECT 1 FROM problems WHERE id = $1 FOR NO KEY UPDATE', [problemId]);
		const countRes = await tx.query<{ cnt: number }>(
			`SELECT count(*)::int AS cnt FROM (
				SELECT id FROM scoped_own_tests WHERE scope = 'problem' AND ref = $1
				UNION
				SELECT id FROM problem_tests WHERE problem_id = $2
			) own_tests`,
			[problemId, problemId],
		);
		if ((countRes.rows[0]?.cnt ?? 0) >= MAX_OWN_TESTS) {
			throw conflict('too_many_tests', 'У задачи уже 20 своих тестов. Удалите лишний тест.');
		}
		await tx.query(
			"INSERT INTO scoped_own_tests (id, scope, ref, input, created_at) VALUES ($1, 'problem', $2, $3, $4)",
			[created.id, problemId, created.input, created.createdAt],
		);
		await tx.query(
			'INSERT INTO problem_tests (id, problem_id, input, created_at) VALUES ($1, $2, $3, $4)',
			[created.id, problemId, created.input, created.createdAt],
		);
	});
	return created;
}

async function deleteProblemOwnTest(ctx: AppContext, problemId: string, testId: string): Promise<void> {
	assertUuid(testId);
	await ctx.db.tx(async tx => {
		const r1 = await tx.query(
			"DELETE FROM scoped_own_tests WHERE id = $1 AND scope = 'problem' AND ref = $2",
			[testId, problemId],
		);
		const r2 = await tx.query('DELETE FROM problem_tests WHERE id = $1 AND problem_id = $2', [
			testId,
			problemId,
		]);
		if ((r1.rowCount ?? 0) === 0 && (r2.rowCount ?? 0) === 0) {
			throw notFound('Такого теста нет.');
		}
	});
}

function parseContestWorkspaceRef(ref: string): { contestId: string; position: number; canonical: string } {
	const colon = ref.indexOf(':');
	if (colon < 0 || ref.indexOf(':', colon + 1) >= 0) {
		throw invalidInput('Неверный идентификатор записи.');
	}
	const contestId = assertUuid(ref.slice(0, colon));
	const posRaw = ref.slice(colon + 1);
	if (posRaw !== '1' && posRaw !== '2' && posRaw !== '3' && posRaw !== '4') {
		throw invalidInput('Неверный идентификатор записи.');
	}
	const position = Number(posRaw);
	return { contestId, position, canonical: `${contestId}:${position}` };
}

async function resolveWorkspaceTarget(
	ctx: AppContext,
	scopeRaw: string,
	refRaw: string,
): Promise<
	| { scope: 'problem'; ref: string; slug: string }
	| { scope: 'contest'; ref: string; contestId: string; position: number; slug: string }
	| { scope: 'poleno'; ref: string; slug: string }
> {
	const parsedScope = WorkspaceScopeSchema.safeParse(scopeRaw);
	if (!parsedScope.success) {
		throw invalidInput('Выберите допустимое значение.');
	}
	const scope = parsedScope.data;
	if (scope === 'problem') {
		const problem = await findProblemSlug(ctx, refRaw);
		return { scope: 'problem', ref: problem.id, slug: problem.slug };
	}
	if (scope === 'contest') {
		const { contestId, position, canonical } = parseContestWorkspaceRef(refRaw);
		const { rows } = await ctx.db.query<{ slug: string }>(
			'SELECT slug FROM contest_problems WHERE contest_id = $1 AND position = $2',
			[contestId, position],
		);
		if (rows.length === 0) {
			throw notFound('Такой задачи нет.');
		}
		return { scope: 'contest', ref: canonical, contestId, position, slug: rows[0].slug };
	}
	const problem = ctx.content.polenoBySlug.get(refRaw);
	if (!problem) {
		throw notFound('Такой задачи нет.');
	}
	return { scope: 'poleno', ref: problem.slug, slug: problem.slug };
}

async function addScopedOwnTest(
	ctx: AppContext,
	scope: 'contest' | 'poleno',
	ref: string,
	input: string,
): Promise<OwnTest> {
	const created: OwnTest = {
		id: crypto.randomUUID(),
		input,
		createdAt: formatTs(ctx.now()),
	};
	await ctx.db.tx(async tx => {
		await tx.query(
			"SELECT pg_advisory_xact_lock(hashtextextended(current_schema() || ':own-tests:' || $1 || ':' || $2, 0))",
			[scope, ref],
		);
		const res = await tx.query(
			`INSERT INTO scoped_own_tests (id, scope, ref, input, created_at)
			 SELECT $1, $2, $3, $4, $5
			 WHERE (SELECT count(*) FROM scoped_own_tests WHERE scope = $2 AND ref = $3) < $6`,
			[created.id, scope, ref, created.input, created.createdAt, MAX_OWN_TESTS],
		);
		if ((res.rowCount ?? 0) === 0) {
			throw conflict('too_many_tests', 'У задачи уже 20 своих тестов. Удалите лишний тест.');
		}
	});
	return created;
}

async function deleteScopedOwnTest(
	ctx: AppContext,
	scope: 'contest' | 'poleno',
	ref: string,
	testId: string,
): Promise<void> {
	assertUuid(testId);
	const res = await ctx.db.query(
		'DELETE FROM scoped_own_tests WHERE id = $1 AND scope = $2 AND ref = $3',
		[testId, scope, ref],
	);
	if ((res.rowCount ?? 0) === 0) {
		throw notFound('Такого теста нет.');
	}
}

async function buildProblemTests(ctx: AppContext, problemId: string, slug: string, signal?: AbortSignal): Promise<ProblemTests> {
	const codeforces = slug.startsWith('cf-');
	const cached = codeforces ? null : await getLeetCodeMeta(ctx, slug, signal);
	const setTask = ctx.content.getSetTask(slug);
	const contentProblem = ctx.content.getProblem(slug);

	let spec: TestSpec | null = null;
	let source: ProblemTests['source'] = 'none';
	let standard: TestCase[] = [];

	if (setTask?.tests) {
		spec = stripSpec(setTask.tests);
		source = 'set';
		standard = setTask.tests.cases.map(tc => ({ input: tc.input, expected: tc.expected }));
	} else if (cached?.tests) {
		spec = cached.tests.spec;
		source = 'leetcode';
		standard = cached.tests.cases;
	} else if (codeforces) {
		spec = { mode: 'stdio' };
	}

	const own = await listProblemOwnTests(ctx, problemId);

	let skeleton = '';
	if (codeforces) {
		skeleton = STDIN_SKELETON;
	} else if (cached && cached.starterCode !== '') {
		skeleton = cached.starterCode;
	} else if (setTask && contentProblem && contentProblem.starterCode !== '') {
		skeleton = contentProblem.starterCode;
	} else if (spec && spec.mode === 'call' && spec.method !== '') {
		skeleton = SOLUTION_SKELETON;
	}

	return { spec, source, standard, own, skeleton };
}

/** Compute reference expected answers for a set problem slug via redlamp-runner. */
export async function computeExpectedAnswers(
	ctx: AppContext,
	slug: string,
	inputs: string[],
	signal?: AbortSignal,
): Promise<Expected[]> {
	if (inputs.length === 0) return [];
	const contentProblem = ctx.content.getProblem(slug);
	if (!contentProblem || !contentProblem.pools.includes('set') || contentProblem.referenceCode.trim() === '') {
		return inputs.map(() => null);
	}
	let refResp: { results: RunnerReferenceEvalItem[] };
	try {
		refResp = await ctx.runner.reference(
			{
				referenceCode: contentProblem.referenceCode,
				spec: contentProblem.spec as RunnerTestSpec,
				inputs,
				validate: true,
			},
			signal,
		);
	} catch (err) {
		if (err instanceof HttpError) throw err;
		if (signal?.aborted) throw err;
		throw new HttpError(503, 'runner_unavailable', 'Среда выполнения Python сейчас недоступна. Попробуйте позже.');
	}
	return inputs.map((_, idx): Expected => {
		const item = refResp.results[idx];
		if (!item) return { error: 'input' };
		if (item.validationError === 'constraints') return { error: 'constraints' };
		if (item.validationError === 'size') return { error: 'size' };
		if (
			item.validationError === 'input' ||
			item.validationError === 'error' ||
			item.error !== null ||
			item.timedOut ||
			item.expected === null
		) {
			return { error: 'input' };
		}
		if (item.expected.length > MAX_EXPECTED_VALUE_CHARS) {
			return { error: 'size' };
		}
		return { value: item.expected };
	});
}

/** Register problem test, own-test, statement, run-history, and unified workspace routes. */
export function registerTestRoutes(api: Hono<AppEnv>): void {
	api.get('/problems/:id/tests', async c => {
		const ctx = c.get('ctx');
		const problem = await findProblemSlug(ctx, c.req.param('id'));
		const result = await buildProblemTests(ctx, problem.id, problem.slug, c.req.raw.signal);
		return c.json(result, 200);
	});

	const handleAddProblemOwnTest = async (c: Context<AppEnv>) => {
		const ctx = c.get('ctx');
		const problem = await findProblemSlug(ctx, c.req.param('id') ?? '');
		const raw = await readJsonBody(c);
		const parsed = OwnTestBodySchema.safeParse(raw);
		if (!parsed.success) {
			throw invalidInput('Проверьте текстовые поля.');
		}
		const created = await addProblemOwnTest(ctx, problem.id, parsed.data.input);
		return c.json(created, 201);
	};

	const handleDeleteProblemOwnTest = async (c: Context<AppEnv>) => {
		const ctx = c.get('ctx');
		const problem = await findProblemSlug(ctx, c.req.param('id') ?? '');
		await deleteProblemOwnTest(ctx, problem.id, c.req.param('testId') ?? '');
		return c.body(null, 204);
	};

	api.post('/problems/:id/tests', handleAddProblemOwnTest);
	api.post('/problems/:id/own-tests', handleAddProblemOwnTest);
	api.delete('/problems/:id/tests/:testId', handleDeleteProblemOwnTest);
	api.delete('/problems/:id/own-tests/:testId', handleDeleteProblemOwnTest);

	api.post('/problems/:id/tests/expected', async c => {
		const ctx = c.get('ctx');
		const problem = await findProblemSlug(ctx, c.req.param('id'));
		const raw = await readJsonBody(c, MAX_EXPECTED_BODY_BYTES);
		const parsed = ExpectedInputsSchema.safeParse(raw);
		if (!parsed.success) {
			throw invalidInput('Проверьте поля запроса.');
		}
		const expected = await computeExpectedAnswers(ctx, problem.slug, parsed.data.inputs, c.req.raw.signal);
		return c.json({ expected }, 200);
	});

	api.get('/problems/:id/statement', async c => {
		const ctx = c.get('ctx');
		const problem = await findProblemSlug(ctx, c.req.param('id'));
		let html: string | null = null;
		let text: string | null = null;
		let editorial: Editorial | null = null;

		const setTask = ctx.content.getSetTask(problem.slug);
		if (setTask && setTask.statement) {
			html = setTask.statement;
			editorial = ctx.content.getEditorial(problem.slug) ?? null;
		} else if (!problem.slug.startsWith('cf-')) {
			const cached = await getLeetCodeMeta(ctx, problem.slug, c.req.raw.signal);
			if (cached && cached.statementText !== '') {
				text = cached.statementText;
			}
		}
		return c.json({ html, text, editorial }, 200);
	});

	api.get('/problems/:id/runs', async c => {
		const ctx = c.get('ctx');
		const problemId = assertUuid(c.req.param('id'));
		const attemptId = assertUuid(c.req.query('attemptId') ?? '');
		const { rows } = await ctx.db.query<{
			approach_id: string;
			passed: string | number;
			total: string | number;
			code_hash: string;
			created_at: Date | string;
		}>(
			`SELECT DISTINCT ON (approach_id) approach_id, passed, total, code_hash, created_at
			 FROM test_runs
			 WHERE problem_id = $1 AND attempt_id = $2
			 ORDER BY approach_id, created_at DESC, id DESC`,
			[problemId, attemptId],
		);
		const runs: TestRun[] = rows.map(row => ({
			approachId: row.approach_id,
			passed: Number(row.passed),
			total: Number(row.total),
			codeHash: row.code_hash,
			createdAt: formatTs(row.created_at),
		}));
		return c.json(runs, 200);
	});

	api.post('/problems/:id/runs', async c => {
		const ctx = c.get('ctx');
		const user = c.get('user');
		const problemId = assertUuid(c.req.param('id'));
		requireRole(user, 'student');
		const raw = await readJsonBody(c);
		const parsed = TestRunBodySchema.safeParse(raw);
		if (!parsed.success) {
			throw invalidInput('Проверьте поля запроса.');
		}
		const runOn = assertCalendarDate(parsed.data.runOn);
		if (runOn === null) {
			throw invalidInput('Укажите правильную дату.');
		}
		const createdAt = formatTs(ctx.now());
		const runValue: TestRun = {
			approachId: parsed.data.approachId,
			passed: parsed.data.passed,
			total: parsed.data.total,
			codeHash: parsed.data.codeHash,
			createdAt,
		};
		const insertRunSql = `INSERT INTO test_runs (id, problem_id, attempt_id, approach_id, code_hash, passed, total, run_on, created_at)
			SELECT $1, problem_id, id, $2, $3, $4, $5, $6, $7
			FROM attempts
			WHERE id = $8 AND problem_id = $9`;
		const args = [
			crypto.randomUUID(),
			runValue.approachId,
			runValue.codeHash,
			runValue.passed,
			runValue.total,
			runOn,
			createdAt,
			parsed.data.attemptId,
			problemId,
		];

		if (runValue.passed !== runValue.total || runValue.total === 0) {
			const res = await ctx.db.query(insertRunSql, args);
			if ((res.rowCount ?? 0) === 0) {
				throw notFound('Такой попытки нет.');
			}
			return c.json(runValue, 201);
		}

		await ctx.db.tx(async tx => {
			const res = await tx.query(insertRunSql, args);
			if ((res.rowCount ?? 0) === 0) {
				throw notFound('Такой попытки нет.');
			}
			await tx.query(
				`INSERT INTO earned_badges (id)
				 SELECT 'first-try'
				 WHERE NOT EXISTS (SELECT 1 FROM earned_badges WHERE id = 'first-try')
				   AND NOT EXISTS (SELECT 1 FROM test_runs WHERE problem_id = $1 AND created_at < $2)
				 ON CONFLICT DO NOTHING`,
				[problemId, createdAt],
			);
		});
		return c.json(runValue, 201);
	});

	api.get('/workspace/:scope/:ref', async c => {
		const ctx = c.get('ctx');
		const target = await resolveWorkspaceTarget(ctx, c.req.param('scope'), c.req.param('ref'));
		if (target.scope === 'problem') {
			const tests = await buildProblemTests(ctx, target.ref, target.slug, c.req.raw.signal);
			return c.json({ scope: 'problem', ref: target.ref, ...tests }, 200);
		}
		if (target.scope === 'contest') {
			const bankProblem = ctx.content.bankBySlug.get(target.slug);
			const own = await listScopedOwnTests(ctx, 'contest', target.ref);
			const spec: RunnerTestSpec | null = bankProblem ? { mode: 'stdio', ignoreCase: bankProblem.ignoreCase } : null;
			const standard: TestCase[] = bankProblem
				? bankProblem.examples.map(e => ({ input: e.input, expected: e.output }))
				: [];
			return c.json(
				{
					scope: 'contest',
					ref: target.ref,
					spec,
					source: bankProblem ? 'set' : 'none',
					standard,
					own,
					skeleton: bankProblem?.starterCode ?? '',
				},
				200,
			);
		}
		const polenoProblem = ctx.content.polenoBySlug.get(target.slug);
		if (!polenoProblem) {
			throw notFound('Такой задачи нет.');
		}
		const own = await listScopedOwnTests(ctx, 'poleno', target.ref);
		return c.json(
			{
				scope: 'poleno',
				ref: target.ref,
				spec: polenoProblem.spec,
				source: 'set',
				standard: polenoProblem.examples.map(e => ({ input: e.input, expected: e.output })),
				own,
				skeleton: polenoProblem.starterCode,
			},
			200,
		);
	});

	api.post('/workspace/:scope/:ref/own-tests', async c => {
		const ctx = c.get('ctx');
		const target = await resolveWorkspaceTarget(ctx, c.req.param('scope'), c.req.param('ref'));
		if (target.scope !== 'problem') {
			requireRole(c.get('user'), 'student');
		}
		const raw = await readJsonBody(c);
		const parsed = OwnTestBodySchema.safeParse(raw);
		if (!parsed.success) {
			throw invalidInput('Проверьте текстовые поля.');
		}
		const created =
			target.scope === 'problem'
				? await addProblemOwnTest(ctx, target.ref, parsed.data.input)
				: await addScopedOwnTest(ctx, target.scope, target.ref, parsed.data.input);
		return c.json(created, 201);
	});

	api.delete('/workspace/:scope/:ref/own-tests/:testId', async c => {
		const ctx = c.get('ctx');
		const target = await resolveWorkspaceTarget(ctx, c.req.param('scope'), c.req.param('ref'));
		if (target.scope !== 'problem') {
			requireRole(c.get('user'), 'student');
		}
		const testId = c.req.param('testId');
		if (target.scope === 'problem') {
			await deleteProblemOwnTest(ctx, target.ref, testId);
		} else {
			await deleteScopedOwnTest(ctx, target.scope, target.ref, testId);
		}
		return c.body(null, 204);
	});
}
