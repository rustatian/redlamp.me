import { Hono } from 'hono';
import type { PoolClient, QueryResult, QueryResultRow } from 'pg';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Role, SessionUser } from '../../../shared/leetcode.ts';
import type { AppContext, AppEnv, ContentProblem, ContentStore, DbPool, RunnerClient } from '../context.ts';
import { HttpError } from '../errors.ts';

vi.mock('./reviews.ts', () => ({
	refreshBadges: vi.fn(async () => {}),
}));

import { refreshBadges } from './reviews.ts';
import { registerSubmissionRoutes } from './submissions.ts';

const PROBLEM_ID = '11111111-1111-4111-8111-111111111111';
const ATTEMPT_ID = '22222222-2222-4222-8222-222222222222';
const APPROACH_ID = '33333333-3333-4333-8333-333333333333';

const SAMPLE_DOC = JSON.stringify({
	notes: 'Two pointers',
	approaches: [
		{
			id: APPROACH_ID,
			label: 'Main',
			idea: 'Shrink window',
			correctness: '',
			timeComplexity: 'O(n)',
			spaceComplexity: 'O(1)',
			edgeCases: '',
			mistakes: '',
			language: 'python3',
			code: 'class Solution:\n    def maxArea(self, h): return 1',
		},
	],
});

const EMPTY_DOC = JSON.stringify({
	notes: '   ',
	approaches: [
		{
			id: APPROACH_ID,
			label: '',
			idea: '',
			correctness: '',
			timeComplexity: '',
			spaceComplexity: '',
			edgeCases: '',
			mistakes: '',
			language: 'python3',
			code: '   ',
		},
	],
});

function makeAttemptRow(overrides: Record<string, unknown> = {}) {
	return {
		id: ATTEMPT_ID,
		problem_id: PROBLEM_ID,
		state: 'draft',
		acceptance: 'not_submitted',
		understanding: 'needs_practice',
		version: 1,
		created_at: '2026-10-12T10:00:00.000Z',
		updated_at: '2026-10-12T10:00:00.000Z',
		saved_at: null,
		document: SAMPLE_DOC,
		...overrides,
	};
}

function makeDb(handler: (sql: string, values?: unknown[]) => { rows: unknown[]; rowCount?: number }): DbPool {
	const query: DbPool['query'] = async <T extends QueryResultRow = QueryResultRow>(
		sql: string,
		values?: unknown[],
	): Promise<QueryResult<T>> => {
		const res = handler(sql, values);
		return {
			rows: res.rows as T[],
			rowCount: res.rowCount ?? res.rows.length,
		} as QueryResult<T>;
	};
	const client = { query } as unknown as PoolClient;
	return {
		query,
		tx: async fn => fn(client),
		txReadOnly: async fn => fn(client),
		ping: async () => {},
		close: async () => {},
	};
}

function makeApp(ctx: AppContext, role: Role = 'student') {
	const app = new Hono<AppEnv>();
	app.onError((err, c) => {
		if (err instanceof HttpError) {
			return c.json({ error: { code: err.code, message: err.message } }, err.status as 400);
		}
		return c.json({ error: { code: 'unavailable', message: 'error' } }, 503);
	});
	const user: SessionUser = { role, username: role === 'parent' ? 'dad' : 'kid' };
	app.use('*', async (c, next) => {
		c.set('ctx', ctx);
		c.set('user', user);
		await next();
	});
	registerSubmissionRoutes(app);
	return app;
}

function makeContent(problems: ContentProblem[]): ContentStore {
	const bySlug = new Map(problems.map(p => [p.slug, p]));
	const polenoBySlug = new Map(
		problems
			.filter(p => p.pools.includes('poleno'))
			.map(p => [
				p.slug,
				{
					slug: p.slug,
					letter: 'A',
					title: p.title,
					rating: 1500,
					ratingBand: 'hard' as const,
					difficulty: 'hard' as const,
					topics: p.topics,
					source: 'Olympiad',
					statement: '',
					ignoreCase: false,
					checker: p.spec.checker,
					checkerCode: p.checkerCode,
					examples: [],
					tests: p.tests.hidden.map(h => ({ input: h.input, output: h.expected })),
					starterCode: '',
					spec: p.spec,
					editorial: { html: '', figures: [] },
				},
			]),
	);
	return {
		problems,
		problemsBySlug: bySlug,
		sets: [],
		setsBySlug: new Map(),
		decks: [],
		decksBySlug: new Map(),
		bank: [],
		bankBySlug: new Map(),
		poleno: [],
		polenoBySlug,
		topics: { topics: [], contextualAliases: [] },
		glossary: { entries: [], auditTerms: [] },
		dictationVocabulary: [],
		getProblem: slug => bySlug.get(slug),
		getSet: () => undefined,
		getChapter: () => undefined,
		getSetTask: () => undefined,
		getChaptersOf: () => [],
		getEditorial: () => undefined,
		normalizeTopic: v => v,
		normalizeTopics: v => [...v],
	};
}

function makeCtx(db: DbPool, content: ContentStore, runner: RunnerClient): AppContext {
	return {
		db,
		content,
		runner,
		origin: 'http://localhost',
		cookieName: 'sid',
		accounts: null,
		logins: { allow: () => true },
		leetcode: null,
		ai: null,
		activeTutorTasks: new Set(),
		tutorLocks: new Set(),
		thinkingEveryMs: 10_000,
		now: () => new Date('2026-10-12T12:00:00.000Z'),
		randomInt: () => 41,
	};
}

const SET_PROBLEM = {
	slug: 'container-with-most-water',
	title: 'Container With Most Water',
	pools: ['set'] as const,
	topics: ['Two Pointers'],
	spec: { mode: 'call' as const, method: 'maxArea' },
	referenceCode: 'class Solution:\n    def maxArea(self, h): return 6',
	hasGenerator: true,
	checkerCode: null,
	tests: { examples: [], standard: [], hidden: [] },
} as unknown as ContentProblem;

describe('1-step server-side judging routes', () => {
	beforeEach(() => {
		vi.mocked(refreshBadges).mockClear();
	});

	it('accepts passing solution, persists attempt + problem, refreshes badges, and returns attempt', async () => {
		const queries: string[] = [];
		const db = makeDb(sql => {
			queries.push(sql);
			if (sql.includes('SELECT id, slug FROM problems')) return { rows: [{ id: PROBLEM_ID, slug: SET_PROBLEM.slug }] };
			if (sql.includes('SELECT id, problem_id, state')) return { rows: [makeAttemptRow()] };
			if (sql.includes('UPDATE attempts')) {
				return {
					rows: [
						makeAttemptRow({
							state: 'saved',
							acceptance: 'accepted',
							understanding: 'independent',
							version: 2,
							saved_at: '2026-10-12T12:00:00.000Z',
						}),
					],
				};
			}
			return { rows: [], rowCount: 1 };
		});

		const reference = vi.fn(async () => ({
			cases: [
				{ input: '[[1,1]]', expected: '1' },
				{ input: '[[1,2,3,4,5]]', expected: '6' },
			],
		})) as unknown as RunnerClient['reference'];
		const run = vi.fn(async () => ({
			results: [
				{ output: '1', stdout: '', error: null, ms: 2 },
				{ output: '6', stdout: '', error: null, ms: 3 },
			],
		}));
		const check = vi.fn(async () => ({ results: [{ ok: true }, { ok: true }] }));

		const app = makeApp(makeCtx(db, makeContent([SET_PROBLEM]), { reference, run, check } as unknown as RunnerClient));
		const res = await app.request(`/problems/${PROBLEM_ID}/judge`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ attemptId: ATTEMPT_ID, version: 1, code: 'pass' }),
		});

		expect(res.status).toBe(200);
		const body = await res.json();
		expect(body).toMatchObject({
			verdict: 'accepted',
			failed: null,
			attempt: { id: ATTEMPT_ID, state: 'saved', acceptance: 'accepted', understanding: 'independent', version: 2 },
		});
		expect(reference).toHaveBeenCalledWith(
			{ referenceCode: SET_PROBLEM.referenceCode, spec: SET_PROBLEM.spec, generateSeed: 42 },
			expect.any(AbortSignal),
		);
		expect(run).toHaveBeenCalledWith(
			{ code: 'pass', spec: SET_PROBLEM.spec, inputs: ['[[1,1]]', '[[1,2,3,4,5]]'], timeoutSec: 3, stopOnError: true },
			expect.any(AbortSignal),
		);
		expect(queries.some(q => q.includes('UPDATE problems SET understanding'))).toBe(true);
		expect(refreshBadges).toHaveBeenCalledTimes(1);
	});

	it.each([
		{
			name: 'wrong answer on second test',
			runResults: [
				{ output: '1', stdout: '', error: null, ms: 1 },
				{ output: '4', stdout: '', error: null, ms: 2 },
			],
			checkResults: [{ ok: true }, { ok: false }],
			want: { verdict: 'wrong', failed: { index: 1, input: '[[1,2,3,4,5]]', expected: '6', output: '4' } },
		},
		{
			name: 'runtime error with line number',
			runResults: [{ output: '', stdout: '', error: { message: 'ValueError: bad', line: 4 }, ms: 1 }],
			checkResults: [],
			want: { verdict: 'error', failed: { index: 0, input: '[[1,1]]', expected: '1', output: 'Строка 4: ValueError: bad' } },
		},
		{
			name: 'timeout on second test',
			runResults: [
				{ output: '1', stdout: '', error: null, ms: 1 },
				{ output: '', stdout: '', error: { message: 'Превышено время (3 с)', line: null }, ms: 3000, timedOut: true },
			],
			checkResults: [{ ok: true }],
			want: { verdict: 'timeout', failed: { index: 1, input: '[[1,2,3,4,5]]', expected: '6', output: '' } },
		},
	])('returns failure verdict without persisting acceptance: $name', async ({ runResults, checkResults, want }) => {
		const queries: string[] = [];
		const db = makeDb(sql => {
			queries.push(sql);
			if (sql.includes('SELECT id, slug FROM problems')) return { rows: [{ id: PROBLEM_ID, slug: SET_PROBLEM.slug }] };
			if (sql.includes('SELECT id, problem_id, state')) return { rows: [makeAttemptRow()] };
			return { rows: [] };
		});
		const reference = vi.fn(async () => ({
			cases: [
				{ input: '[[1,1]]', expected: '1' },
				{ input: '[[1,2,3,4,5]]', expected: '6' },
			],
		})) as unknown as RunnerClient['reference'];
		const run = vi.fn(async () => ({ results: runResults }));
		const check = vi.fn(async () => ({ results: checkResults }));

		const app = makeApp(makeCtx(db, makeContent([SET_PROBLEM]), { reference, run, check } as unknown as RunnerClient));
		const res = await app.request(`/problems/${PROBLEM_ID}/judge`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ attemptId: ATTEMPT_ID, version: 1, code: 'bad' }),
		});

		expect(res.status).toBe(200);
		expect(await res.json()).toEqual(want);
		expect(queries.some(q => q.includes('UPDATE attempts'))).toBe(false);
		expect(refreshBadges).not.toHaveBeenCalled();
	});

	it('rejects parent role, stale version, and non-judged problem on /judge', async () => {
		const db = makeDb(sql => {
			if (sql.includes('SELECT id, slug FROM problems')) return { rows: [{ id: PROBLEM_ID, slug: SET_PROBLEM.slug }] };
			if (sql.includes('SELECT id, problem_id, state')) return { rows: [makeAttemptRow({ version: 2 })] };
			return { rows: [] };
		});
		const runner = { reference: vi.fn(), run: vi.fn(), check: vi.fn() } as unknown as RunnerClient;

		const parentApp = makeApp(makeCtx(db, makeContent([SET_PROBLEM]), runner), 'parent');
		const parentRes = await parentApp.request(`/problems/${PROBLEM_ID}/judge`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ attemptId: ATTEMPT_ID, version: 1, code: 'pass' }),
		});
		expect(parentRes.status).toBe(403);

		const studentApp = makeApp(makeCtx(db, makeContent([SET_PROBLEM]), runner), 'student');
		const staleRes = await studentApp.request(`/problems/${PROBLEM_ID}/judge`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ attemptId: ATTEMPT_ID, version: 1, code: 'pass' }),
		});
		expect(staleRes.status).toBe(409);
		expect(await staleRes.json()).toMatchObject({ error: { code: 'conflict' } });
		expect(runner.reference).not.toHaveBeenCalled();

		const noJudgeApp = makeApp(makeCtx(db, makeContent([]), runner), 'student');
		const noJudgeRes = await noJudgeApp.request(`/problems/${PROBLEM_ID}/judge`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ attemptId: ATTEMPT_ID, version: 1, code: 'pass' }),
		});
		expect(noJudgeRes.status).toBe(404);
		expect(await noJudgeRes.json()).toMatchObject({ error: { code: 'no_judge' } });
	});

	it('handles /solved for non-judged problems and rejects judged or empty drafts', async () => {
		let doc = EMPTY_DOC;
		const db = makeDb(sql => {
			if (sql.includes('SELECT id, slug FROM problems')) return { rows: [{ id: PROBLEM_ID, slug: 'custom-task' }] };
			if (sql.includes('SELECT id, problem_id, state')) return { rows: [makeAttemptRow({ document: doc })] };
			if (sql.includes('UPDATE attempts')) {
				return { rows: [makeAttemptRow({ state: 'saved', acceptance: 'accepted', understanding: 'independent', version: 2, document: doc })] };
			}
			return { rows: [], rowCount: 1 };
		});
		const runner = {} as unknown as RunnerClient;
		const app = makeApp(makeCtx(db, makeContent([]), runner), 'student');

		const emptyRes = await app.request(`/problems/${PROBLEM_ID}/solved`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ attemptId: ATTEMPT_ID }),
		});
		expect(emptyRes.status).toBe(400);
		expect(await emptyRes.json()).toMatchObject({ error: { code: 'empty_attempt' } });

		doc = SAMPLE_DOC;
		const okRes = await app.request(`/problems/${PROBLEM_ID}/solved`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ attemptId: ATTEMPT_ID }),
		});
		expect(okRes.status).toBe(200);
		expect(await okRes.json()).toMatchObject({ id: ATTEMPT_ID, state: 'saved', acceptance: 'accepted', version: 2 });
		expect(refreshBadges).toHaveBeenCalledTimes(1);
	});

	it('routes unified POST /submissions for poleno with custom checker delegation', async () => {
		const ro26 = {
			slug: 'ro26-1a',
			title: 'Садовник с Марса',
			pools: ['poleno'] as const,
			topics: ['Matrix'],
			spec: { mode: 'stdio' as const, checker: 'ro26-1a' },
			checkerCode: 'def check(i, e, o): return o.startswith("YES")',
			tests: { examples: [], standard: [], hidden: [{ input: '1\n2 2\n1 2\n2 1\n', expected: 'YES\n1 1\n1 1\n' }] },
		} as unknown as ContentProblem;
		const db = makeDb(() => ({ rows: [], rowCount: 1 }));
		const run = vi.fn(async () => ({ results: [{ output: 'YES\n2 2\n2 2\n', stdout: '', error: null, ms: 5 }] }));
		const check = vi.fn(async () => ({ results: [{ ok: true }] }));
		const app = makeApp(makeCtx(db, makeContent([ro26]), { run, check } as unknown as RunnerClient));

		const res = await app.request('/submissions', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ scope: 'poleno', slug: 'ro26-1a', code: 'print("YES\\n2 2\\n2 2")' }),
		});
		expect(res.status).toBe(201);
		expect(await res.json()).toEqual({
			verdict: 'accepted',
			test: null,
			error: null,
			createdAt: '2026-10-12T12:00:00.000Z',
			code: 'print("YES\\n2 2\\n2 2")',
		});
		expect(check).toHaveBeenCalledWith(
			{
				spec: { mode: 'stdio', checker: 'ro26-1a' },
				items: [{ input: '1\n2 2\n1 2\n2 1\n', expected: 'YES\n1 1\n1 1\n', output: 'YES\n2 2\n2 2\n' }],
				checkerCode: 'def check(i, e, o): return o.startswith("YES")',
			},
			expect.any(AbortSignal),
		);
	});
});
