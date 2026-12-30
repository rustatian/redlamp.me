import { Hono } from 'hono';
import type { PoolClient, QueryResult, QueryResultRow } from 'pg';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Role, SessionUser } from '../../../shared/leetcode.ts';
import type { AppContext, AppEnv, ContentProblem, ContentStore, DbPool, RunnerClient } from '../context.ts';
import { HttpError } from '../errors.ts';
import type * as GameModule from './game.ts';
import { refreshGame } from './game.ts';
import { registerSubmissionRoutes } from './submissions.ts';
import { createTestSchemaDb, TEST_DB_URL, type TestSchemaDb } from './test-helpers.ts';

const { realRefreshGame } = vi.hoisted(() => ({
	realRefreshGame: { fn: null as null | typeof GameModule.refreshGame },
}));

vi.mock('./game.ts', async importOriginal => {
	const actual = await importOriginal<typeof GameModule>();
	realRefreshGame.fn = actual.refreshGame;
	return {
		...actual,
		refreshGame: vi.fn(async (...args: Parameters<typeof actual.refreshGame>) => actual.refreshGame(...args)),
	};
});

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
			if (err.allow) c.header('Allow', err.allow);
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
					difficulty: 'hard' as const,
					topics: p.topics,
					source: 'Olympiad',
					statement: '',
					ignoreCase: false,
					...(p.spec.checker !== undefined ? { checker: p.spec.checker } : {}),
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
		sets: [],
		topkaSets: [],
		decks: [],
		decksBySlug: new Map(),
		topkaDecks: [],
		topkaProblemSlugs: [],
		topkaDeckSlugs: [],
		bank: [],
		bankBySlug: new Map(),
		poleno: [],
		polenoBySlug,
		topics: { topics: [], contextualAliases: [] },
		dictationVocabulary: [],
		getProblem: slug => bySlug.get(slug),
		getSet: () => undefined,
		getTopkaSet: () => undefined,
		getTopkaChapter: () => undefined,
		getAnySet: () => undefined,
		getChapter: () => undefined,
		getAnyChapter: () => undefined,
		getDeck: () => undefined,
		getSetTask: () => undefined,
		getChaptersOf: () => [],
		getEditorial: () => undefined,
		isTopkaProblem: () => false,
		isTopkaDeck: () => false,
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
		vi.mocked(refreshGame).mockClear();
		vi.mocked(refreshGame).mockResolvedValue({
			xp: 0,
			level: 1,
			levelXp: 0,
			nextLevelXp: 100,
			badges: [],
		});
	});

	it('accepts passing solution, persists attempt + problem, refreshes game badges, and returns attempt', async () => {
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

		const referenceGenerate = vi.fn(async () => ({
			cases: [
				{ input: '[[1,1]]', expected: '1' },
				{ input: '[[1,2,3,4,5]]', expected: '6' },
			],
		}));
		const run = vi.fn(async () => ({
			results: [
				{ output: '1', stdout: '', error: null, ms: 2 },
				{ output: '6', stdout: '', error: null, ms: 3 },
			],
		}));
		const check = vi.fn(async () => ({ results: [{ ok: true }, { ok: true }] }));

		const app = makeApp(
			makeCtx(db, makeContent([SET_PROBLEM]), { referenceGenerate, run, check } as unknown as RunnerClient),
		);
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
		expect(referenceGenerate).toHaveBeenCalledWith(
			{ referenceCode: SET_PROBLEM.referenceCode, spec: SET_PROBLEM.spec, generateSeed: 42 },
			expect.any(AbortSignal),
		);
		expect(run).toHaveBeenCalledWith(
			{ code: 'pass', spec: SET_PROBLEM.spec, inputs: ['[[1,1]]', '[[1,2,3,4,5]]'], timeoutSec: 3, stopOnError: true },
			expect.any(AbortSignal),
		);
		expect(queries.some(q => q.includes('UPDATE problems SET understanding'))).toBe(true);
		expect(refreshGame).toHaveBeenCalledTimes(1);
	});

	it('forwards checkerCode during POST /problems/:id/judge for call-mode set problem with custom checker', async () => {
		const courseProblem = {
			slug: 'course-schedule-ii',
			title: 'Course Schedule II',
			pools: ['set'] as const,
			topics: ['Graph Theory'],
			spec: { mode: 'call' as const, method: 'findOrder', checker: 'course-schedule-ii' },
			referenceCode: 'class Solution:\n    def findOrder(self, n, p): return [0, 1, 2, 3]',
			hasGenerator: true,
			checkerCode: 'def check(i, e, o): return o == "[0, 2, 1, 3]"',
			tests: { examples: [], standard: [], hidden: [] },
		} as unknown as ContentProblem;

		const db = makeDb(sql => {
			if (sql.includes('SELECT id, slug FROM problems')) return { rows: [{ id: PROBLEM_ID, slug: courseProblem.slug }] };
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

		const referenceGenerate = vi.fn(async () => ({
			cases: [{ input: '[4,[[1,0],[2,0],[3,1],[3,2]]]', expected: '[0, 1, 2, 3]' }],
		}));
		const run = vi.fn(async () => ({
			results: [{ output: '[0, 2, 1, 3]', stdout: '', error: null, ms: 3 }],
		}));
		const check = vi.fn(async () => ({ results: [{ ok: true }] }));

		const app = makeApp(
			makeCtx(db, makeContent([courseProblem]), { referenceGenerate, run, check } as unknown as RunnerClient),
		);
		const res = await app.request(`/problems/${PROBLEM_ID}/judge`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ attemptId: ATTEMPT_ID, version: 1, code: 'pass' }),
		});

		expect(res.status).toBe(200);
		expect(await res.json()).toMatchObject({ verdict: 'accepted', failed: null });
		expect(check).toHaveBeenCalledWith(
			{
				spec: courseProblem.spec,
				items: [
					{
						input: '[4,[[1,0],[2,0],[3,1],[3,2]]]',
						expected: '[0, 1, 2, 3]',
						output: '[0, 2, 1, 3]',
					},
				],
				checkerCode: courseProblem.checkerCode,
			},
			expect.any(AbortSignal),
		);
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
		const referenceGenerate = vi.fn(async () => ({
			cases: [
				{ input: '[[1,1]]', expected: '1' },
				{ input: '[[1,2,3,4,5]]', expected: '6' },
			],
		}));
		const run = vi.fn(async () => ({ results: runResults }));
		const check = vi.fn(async () => ({ results: checkResults }));

		const app = makeApp(
			makeCtx(db, makeContent([SET_PROBLEM]), { referenceGenerate, run, check } as unknown as RunnerClient),
		);
		const res = await app.request(`/problems/${PROBLEM_ID}/judge`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ attemptId: ATTEMPT_ID, version: 1, code: 'bad' }),
		});

		expect(res.status).toBe(200);
		expect(await res.json()).toEqual(want);
		expect(queries.some(q => q.includes('UPDATE attempts'))).toBe(false);
		expect(refreshGame).not.toHaveBeenCalled();
	});

	it('rejects parent role, stale version, non-judged problem, and disallowed methods on /judge', async () => {
		const db = makeDb(sql => {
			if (sql.includes('SELECT id, slug FROM problems')) return { rows: [{ id: PROBLEM_ID, slug: SET_PROBLEM.slug }] };
			if (sql.includes('SELECT id, problem_id, state')) return { rows: [makeAttemptRow({ version: 2 })] };
			return { rows: [] };
		});
		const runner = { referenceGenerate: vi.fn(), run: vi.fn(), check: vi.fn() } as unknown as RunnerClient;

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
		expect(runner.referenceGenerate).not.toHaveBeenCalled();

		const noJudgeApp = makeApp(makeCtx(db, makeContent([]), runner), 'student');
		const noJudgeRes = await noJudgeApp.request(`/problems/${PROBLEM_ID}/judge`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ attemptId: ATTEMPT_ID, version: 1, code: 'pass' }),
		});
		expect(noJudgeRes.status).toBe(404);
		expect(await noJudgeRes.json()).toMatchObject({ error: { code: 'no_judge' } });

		const getJudge = await studentApp.request(`/problems/${PROBLEM_ID}/judge`, { method: 'GET' });
		expect(getJudge.status).toBe(405);
		expect(getJudge.headers.get('allow')).toBe('POST');

		const getSolved = await studentApp.request(`/problems/${PROBLEM_ID}/solved`, { method: 'GET' });
		expect(getSolved.status).toBe(405);
		expect(getSolved.headers.get('allow')).toBe('POST');

		expect((await studentApp.request('/submissions', { method: 'POST' })).status).toBe(404);
	});

	it('handles /solved for non-judged problems and rejects saved or empty attempts', async () => {
		let doc = EMPTY_DOC;
		let state: 'draft' | 'saved' = 'saved';
		const db = makeDb(sql => {
			if (sql.includes('SELECT id, slug FROM problems')) return { rows: [{ id: PROBLEM_ID, slug: 'custom-task' }] };
			if (sql.includes('SELECT id, problem_id, state')) return { rows: [makeAttemptRow({ state, document: doc })] };
			if (sql.includes('UPDATE attempts')) {
				return { rows: [makeAttemptRow({ state: 'saved', acceptance: 'accepted', understanding: 'independent', version: 2, document: doc })] };
			}
			return { rows: [], rowCount: 1 };
		});
		const runner = {} as unknown as RunnerClient;
		const app = makeApp(makeCtx(db, makeContent([]), runner), 'student');

		// Saved attempt returns 409 conflict before checking hasWork.
		const savedRes = await app.request(`/problems/${PROBLEM_ID}/solved`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ attemptId: ATTEMPT_ID }),
		});
		expect(savedRes.status).toBe(409);
		expect(await savedRes.json()).toMatchObject({ error: { code: 'conflict' } });

		state = 'draft';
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
		expect(refreshGame).toHaveBeenCalledTimes(1);
	});
});

describe.skipIf(!TEST_DB_URL)('submission routes PostgreSQL integration', () => {
	let schemaDb: TestSchemaDb;

	beforeEach(async () => {
		vi.mocked(refreshGame).mockClear();
		vi.mocked(refreshGame).mockImplementation((...args) => {
			if (!realRefreshGame.fn) throw new Error('realRefreshGame missing');
			return realRefreshGame.fn(...args);
		});
		schemaDb = await createTestSchemaDb();
	});

	afterEach(async () => {
		await schemaDb.cleanup();
	});

	it('judges set problems, executes real refreshGame into earned_badges, and accepts /solved', async () => {
		const now = '2026-10-12T12:00:00.000Z';
		const judgedProbId = '11111111-1111-4111-8111-111111111111';
		const judgedAttemptId = '22222222-2222-4222-8222-222222222221';
		const freeProbId = '11111111-1111-4111-8111-111111111112';
		const freeAttemptId = '22222222-2222-4222-8222-222222222222';

		await schemaDb.db.query(
			`INSERT INTO problems (id, slug, number, title, difficulty, topics, summary, search_text, created_at, updated_at)
			 VALUES ($1, 'container-with-most-water', 11, 'Container', 'medium', ARRAY['Two Pointers'], 'Area', 'area', $2, $2),
			        ($3, 'custom-task', 999, 'Custom', 'hard', ARRAY['Math'], 'Hard', 'hard', $2, $2)`,
			[judgedProbId, now, freeProbId],
		);
		await schemaDb.db.query(
			`INSERT INTO attempts (id, problem_id, state, document, search_text, acceptance, understanding, created_at, updated_at)
			 VALUES ($1, $2, 'draft', $3, 'area', 'not_submitted', 'needs_practice', $4, $4),
			        ($5, $6, 'draft', $3, 'hard', 'not_submitted', 'needs_practice', $4, $4)`,
			[judgedAttemptId, judgedProbId, SAMPLE_DOC, now, freeAttemptId, freeProbId],
		);

		const setProblem = {
			slug: 'container-with-most-water',
			title: 'Container',
			pools: ['set'] as const,
			topics: ['Two Pointers'],
			spec: { mode: 'call' as const, method: 'maxArea' },
			referenceCode: 'def generate_hidden(seed): return []',
			hasGenerator: true,
			checkerCode: null,
			tests: { examples: [], standard: [], hidden: [] },
		} as unknown as ContentProblem;

		let acceptPass = false;
		const runner = {
			referenceGenerate: vi.fn(async () => ({ cases: [{ input: '[1,8,6,2,5,4,8,3,7]', expected: '49' }] })),
			run: vi.fn(async () => ({ results: [{ output: acceptPass ? '49' : '0', stdout: '', error: null, ms: 3 }] })),
			check: vi.fn(async () => ({ results: [{ ok: acceptPass }] })),
		} as unknown as RunnerClient;

		const app = makeApp(makeCtx(schemaDb.db, makeContent([setProblem]), runner), 'student');

		// Failing judge leaves draft untouched and awards no badges.
		const wrongRes = await app.request(`/problems/${judgedProbId}/judge`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ attemptId: judgedAttemptId, version: 1, code: 'bad()' }),
		});
		expect(wrongRes.status).toBe(200);
		expect(await wrongRes.json()).toMatchObject({ verdict: 'wrong', failed: { index: 0 } });
		expect((await schemaDb.db.query<{ state: string }>('SELECT state FROM attempts WHERE id = $1', [judgedAttemptId])).rows[0].state).toBe('draft');

		// Passing judge saves attempt, updates problems.understanding, and runs real refreshGame inserting first-accept.
		acceptPass = true;
		const okRes = await app.request(`/problems/${judgedProbId}/judge`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ attemptId: judgedAttemptId, version: 1, code: 'good()' }),
		});
		expect(okRes.status).toBe(200);
		expect(await okRes.json()).toMatchObject({
			verdict: 'accepted',
			failed: null,
			attempt: { id: judgedAttemptId, state: 'saved', acceptance: 'accepted', understanding: 'independent', version: 2 },
		});
		const badgesAfterJudge = (await schemaDb.db.query<{ id: string }>('SELECT id FROM earned_badges ORDER BY id')).rows.map(r => r.id);
		expect(badgesAfterJudge).toContain('first-accept');

		// Non-judged hard problem accepted via /solved awards first-hard via real refreshGame.
		const solvedRes = await app.request(`/problems/${freeProbId}/solved`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ attemptId: freeAttemptId }),
		});
		expect(solvedRes.status).toBe(200);
		const badgesAfterHard = (await schemaDb.db.query<{ id: string }>('SELECT id FROM earned_badges ORDER BY id')).rows.map(r => r.id);
		expect(badgesAfterHard).toContain('first-hard');
	});
});
