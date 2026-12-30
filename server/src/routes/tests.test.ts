import { Hono } from 'hono';
import type { PoolClient, QueryResult, QueryResultRow } from 'pg';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Editorial, Role, SessionUser } from '../../../shared/leetcode.ts';
import type {
	AppContext,
	AppEnv,
	ContentBankProblem,
	ContentProblem,
	ContentSetTask,
	ContentStore,
	DbPool,
	RunnerClient,
} from '../context.ts';
import { HttpError } from '../errors.ts';
import { computeGame } from './game.ts';
import { extractExampleOutputs, jsonToPythonLiteral } from './leetcodeCache.ts';
import { createTestSchemaDb, TEST_DB_URL, type TestSchemaDb } from './test-helpers.ts';
import { registerTestRoutes, STDIN_SKELETON } from './tests.ts';
import { htmlText, problemCanonicalUrl } from './text-utils.ts';

const PROBLEM_ID = '11111111-1111-4111-8111-111111111111';
const ATTEMPT_ID = '22222222-2222-4222-8222-222222222222';
const APPROACH_ID = '33333333-3333-4333-8333-333333333333';
const TEST_ID = '44444444-4444-4444-8444-444444444444';
const CONTEST_ID = '55555555-5555-4555-8555-555555555555';

type QueryHandler = (sql: string, values?: unknown[]) => { rows: unknown[]; rowCount?: number };

function makeDb(handler: QueryHandler): DbPool {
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
	registerTestRoutes(app);
	return app;
}

function makeContent(opts: {
	problems?: ContentProblem[];
	bank?: ContentBankProblem[];
	setTasks?: Map<string, ContentSetTask>;
	editorials?: Map<string, Editorial>;
} = {}): ContentStore {
	const problems = opts.problems ?? [];
	const bySlug = new Map(problems.map(p => [p.slug, p]));
	const bank = opts.bank ?? [];
	const bankBySlug = new Map(bank.map(p => [p.slug, p]));
	const setTasks = opts.setTasks ?? new Map<string, ContentSetTask>();
	const editorials = opts.editorials ?? new Map<string, Editorial>();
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
					statement: p.statementHtml,
					ignoreCase: false,
					...(p.spec.checker !== undefined ? { checker: p.spec.checker } : {}),
					checkerCode: p.checkerCode,
					examples: p.tests.examples.map(e => ({ input: e.input, output: e.expected })),
					tests: p.tests.hidden.map(h => ({ input: h.input, output: h.expected })),
					starterCode: p.starterCode,
					spec: p.spec,
					editorial: p.editorial,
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
		bank,
		bankBySlug,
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
		getSetTask: slug => setTasks.get(slug),
		getChaptersOf: () => [],
		getEditorial: slug => editorials.get(slug),
		isTopkaProblem: () => false,
		isTopkaDeck: () => false,
		normalizeTopics: v => [...v],
	};
}

function makeCtx(db: DbPool, content: ContentStore, runner?: RunnerClient, leetcode?: AppContext['leetcode']): AppContext {
	return {
		db,
		content,
		runner:
			runner ??
			({
				run: vi.fn(),
				referenceEval: vi.fn(),
				referenceGenerate: vi.fn(),
				check: vi.fn(),
				lint: vi.fn(),
				format: vi.fn(),
				complete: vi.fn(),
			} as unknown as RunnerClient),
		origin: 'http://localhost',
		cookieName: 'sid',
		accounts: null,
		logins: { allow: () => true },
		leetcode: leetcode ?? null,
		ai: null,
		activeTutorTasks: new Set(),
		tutorLocks: new Set(),
		thinkingEveryMs: 10_000,
		now: () => new Date('2026-10-12T10:00:00.000Z'),
		randomInt: () => 0,
	};
}

describe('text-utils zero-regex helpers', () => {
	it.each([
		{ name: 'script removed', html: '<p>a</p><script>x()</script>', want: 'a' },
		{ name: 'sup becomes grouped power', html: '10<sup>4</sup>', want: '10^(4)' },
		{ name: 'sum in exponent stays grouped', html: '2<sup>n + 1</sup> − 1', want: '2^(n + 1) − 1' },
		{ name: 'entities decoded', html: 'a &lt; b &amp;&amp; c', want: 'a < b && c' },
		{ name: 'heading marked', html: '<h2>Base case</h2>', want: '## Base case' },
		{ name: 'code indentation kept', html: '<pre>if x:\n    y</pre>', want: 'if x:\n    y' },
		{
			name: 'leetcode statement text',
			html: '<p>Find <code>nums[i] + nums[j] == target</code>.</p>\n<pre>\n<strong>Input:</strong> nums = [3,3], target = 6\n</pre>\n<ul><li><code>2 &lt;= nums.length</code></li></ul>',
			want: 'Find nums[i] + nums[j] == target.\nInput: nums = [3,3], target = 6\n2 <= nums.length',
		},
	])('htmlText: $name', ({ html, want }) => {
		expect(htmlText(html)).toBe(want);
	});

	it('converts JSON literals outside strings and extracts LeetCode outputs', () => {
		expect(jsonToPythonLiteral('["true", true, false, null]')).toBe('["true", True, False, None]');
		const html =
			'<pre>\n<strong>Input:</strong> x\n<strong>Output:</strong> [true,false]\n<strong>Explanation:</strong> Output: ignored.\n</pre>\n' +
			'<p><strong>Output: </strong><span class="example-io">&quot;ok&quot;</span></p>';
		expect(extractExampleOutputs(html)).toEqual(['[True,False]', '"ok"']);
		expect(problemCanonicalUrl('cf-101-a')).toBe('https://codeforces.com/problemset/problem/101/A');
		expect(problemCanonicalUrl('two-sum')).toBe('https://leetcode.com/problems/two-sum/');
	});
});

describe('tests, own-tests, expected, statement, runs, and workspace routes', () => {
	it('computes expected answers server-side for set problems and returns nulls for non-set problems', async () => {
		const setProblem = {
			slug: 'two-sum-ii',
			pools: ['set'] as const,
			spec: { mode: 'call' as const, method: 'twoSum' },
			referenceCode: 'class Solution:\n    def twoSum(self, a, t): return [1, 2]',
			starterCode: 'class Solution:\n    pass',
			tests: { examples: [], standard: [], hidden: [] },
		} as unknown as ContentProblem;
		const contestProblem = {
			slug: 'cf-1-a',
			pools: ['contest'] as const,
			spec: { mode: 'stdio' as const },
			referenceCode: 'print(4)',
			starterCode: '',
			tests: { examples: [], standard: [], hidden: [] },
		} as unknown as ContentProblem;

		const referenceEval = vi.fn(async () => ({
			results: [
				{ expected: '[1, 2]', validationError: null, error: null },
				{ expected: null, validationError: 'constraints' as const, error: { message: 'bad', line: null } },
				{ expected: null, validationError: 'input' as const, error: { message: 'bad', line: null } },
				{ expected: 'x'.repeat(100_001), validationError: null, error: null },
			],
		}));

		let activeSlug = 'two-sum-ii';
		const db = makeDb(sql => {
			if (sql.includes('FROM problems WHERE id')) return { rows: [{ id: PROBLEM_ID, slug: activeSlug }] };
			return { rows: [] };
		});
		const app = makeApp(
			makeCtx(db, makeContent({ problems: [setProblem, contestProblem] }), { referenceEval } as unknown as RunnerClient),
			'parent',
		);

		const resSet = await app.request(`/problems/${PROBLEM_ID}/tests/expected`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ inputs: ['[[2,7],9]', '[[3,1],4]', '[[1]]', '[[0],0]'] }),
		});
		expect(resSet.status).toBe(200);
		expect(await resSet.json()).toEqual({
			expected: [{ value: '[1, 2]' }, { error: 'constraints' }, { error: 'input' }, { error: 'size' }],
		});

		activeSlug = 'cf-1-a';
		const resBank = await app.request(`/problems/${PROBLEM_ID}/tests/expected`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ inputs: ['2 3'] }),
		});
		expect(resBank.status).toBe(200);
		expect(await resBank.json()).toEqual({ expected: [null] });
		expect(referenceEval).toHaveBeenCalledTimes(1);
	});

	it('forwards spec.checker, prefers content starterCode, and skips LeetCode metadata for set tasks', async () => {
		const setProblem = {
			slug: 'course-schedule-ii',
			source: { kind: 'leetcode' as const, url: 'https://leetcode.com/problems/course-schedule-ii/', number: 210 },
			pools: ['set'] as const,
			spec: { mode: 'call' as const, method: 'findOrder', checker: 'course-schedule-ii' },
			referenceCode: 'class Solution:\n    def findOrder(self, n, p): return []',
			starterCode: 'class Solution:\n    def findOrder(self, numCourses: int, prerequisites: list[list[int]]) -> list[int]:\n        pass\n',
			checkerCode: 'def check(i, e, o): return True',
			tests: { examples: [], standard: [{ input: '[2,[[1,0]]]', expected: '[0, 1]' }], hidden: [] },
		} as unknown as ContentProblem;
		const setTask: ContentSetTask = {
			slug: 'course-schedule-ii',
			label: 'LeetCode 210',
			url: 'https://leetcode.com/problems/course-schedule-ii/',
			number: 210,
			title: 'Course Schedule II',
			difficulty: 'medium',
			topics: ['Graph Theory'],
			note: 'Kahn',
			statement: '<p>stmt</p>',
			spec: { mode: 'call', method: 'findOrder', checker: 'course-schedule-ii' },
			cases: [{ input: '[2,[[1,0]]]', expected: '[0, 1]' }],
		};

		const lcQuestion = vi.fn(async () => null);
		const db = makeDb(sql => {
			if (sql.includes('FROM problems WHERE id')) return { rows: [{ id: PROBLEM_ID, slug: 'course-schedule-ii' }] };
			return { rows: [] };
		});
		const app = makeApp(
			makeCtx(
				db,
				makeContent({ problems: [setProblem], setTasks: new Map([['course-schedule-ii', setTask]]) }),
				undefined,
				{ question: lcQuestion, singleflight: async (_k, fn) => fn() },
			),
			'student',
		);

		const res = await app.request(`/problems/${PROBLEM_ID}/tests`);
		expect(res.status).toBe(200);
		const body = (await res.json()) as {
			spec: { mode: string; method: string; checker?: string };
			source: string;
			skeleton: string;
		};
		expect(body.source).toBe('set');
		expect(body.spec).toEqual({ mode: 'call', method: 'findOrder', checker: 'course-schedule-ii' });
		expect(body.skeleton).toBe(setProblem.starterCode);
		expect(lcQuestion).not.toHaveBeenCalled();
	});

	it('reads, writes, and deletes problem own tests via unified workspace routes and rejects removed legacy aliases', async () => {
		const executedQueries: { sql: string; values: unknown[] | undefined }[] = [];
		let cappedInsert = false;
		const db = makeDb((sql, values) => {
			executedQueries.push({ sql, values });
			if (sql.includes('FROM problems WHERE id')) return { rows: [{ id: PROBLEM_ID, slug: 'cf-1-a' }] };
			if (sql.includes('SELECT id, input, created_at FROM scoped_own_tests')) {
				return { rows: [{ id: TEST_ID, input: '2 3', created_at: '2026-10-12T10:00:00.000Z' }] };
			}
			if (sql.includes('INSERT INTO scoped_own_tests')) return { rows: [], rowCount: cappedInsert ? 0 : 1 };
			if (sql.includes('DELETE FROM scoped_own_tests')) return { rows: [], rowCount: 1 };
			return { rows: [], rowCount: 0 };
		});
		const app = makeApp(makeCtx(db, makeContent()), 'parent');

		const listed = await app.request(`/problems/${PROBLEM_ID}/tests`);
		expect(listed.status).toBe(200);
		expect(await listed.json()).toMatchObject({
			own: [{ id: TEST_ID, input: '2 3', createdAt: '2026-10-12T10:00:00.000Z' }],
		});
		const selectQuery = executedQueries.find(q => q.sql.includes('SELECT id, input, created_at FROM scoped_own_tests'));
		expect(selectQuery?.values).toEqual(['problem', PROBLEM_ID]);

		const created = await app.request(`/workspace/problem/${PROBLEM_ID}/own-tests`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ input: '2 3' }),
		});
		expect(created.status).toBe(201);
		const insertQueries = () => executedQueries.filter(q => q.sql.includes('INSERT INTO scoped_own_tests'));
		expect(insertQueries()).toHaveLength(1);
		expect(insertQueries()[0].sql).toContain('WHERE (SELECT count(*) FROM scoped_own_tests WHERE scope = $2 AND ref = $3) < $6');
		expect(insertQueries()[0].values?.[1]).toBe('problem');
		expect(insertQueries()[0].values?.[2]).toBe(PROBLEM_ID);
		expect(insertQueries()[0].values?.[3]).toBe('2 3');
		expect(insertQueries()[0].values?.[5]).toBe(20);

		cappedInsert = true;
		const capped = await app.request(`/workspace/problem/${PROBLEM_ID}/own-tests`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ input: '4 5' }),
		});
		expect(capped.status).toBe(409);
		expect(await capped.json()).toMatchObject({ error: { code: 'too_many_tests' } });
		expect(insertQueries()).toHaveLength(2);
		expect(insertQueries()[1].values?.[1]).toBe('problem');
		expect(insertQueries()[1].values?.[2]).toBe(PROBLEM_ID);
		expect(insertQueries()[1].values?.[5]).toBe(20);

		const deleted = await app.request(`/workspace/problem/${PROBLEM_ID}/own-tests/${TEST_ID}`, { method: 'DELETE' });
		expect(deleted.status).toBe(204);
		const deleteQueries = executedQueries.filter(q => q.sql.includes('DELETE FROM scoped_own_tests'));
		expect(deleteQueries).toHaveLength(1);
		expect(deleteQueries[0].values).toEqual([TEST_ID, 'problem', PROBLEM_ID]);
		expect(executedQueries.some(q => q.sql.includes('problem_tests'))).toBe(false);

		// Legacy own-test aliases are removed.
		const legacyPostTests = await app.request(`/problems/${PROBLEM_ID}/tests`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ input: '1' }),
		});
		expect(legacyPostTests.status).toBe(405);
		expect(legacyPostTests.headers.get('allow')).toBe('GET');
		expect((await app.request(`/problems/${PROBLEM_ID}/tests/${TEST_ID}`, { method: 'DELETE' })).status).toBe(404);
		expect((await app.request(`/problems/${PROBLEM_ID}/own-tests`, { method: 'POST' })).status).toBe(404);
		expect((await app.request(`/problems/${PROBLEM_ID}/own-tests/${TEST_ID}`, { method: 'DELETE' })).status).toBe(404);
	});

	it('serves GET /statement with editorial and hints only for set tasks', async () => {
		const editorial: Editorial = { html: '<p>Разбор</p>', figures: [] };
		const setHints = ['Сдвинь левый или правый указатель.', 'Сумма слишком большая: уменьши правый указатель.'];
		const problems = [
			{ slug: 'two-sum-ii', source: { kind: 'leetcode', url: 'https://leetcode.com/problems/two-sum-ii/', number: 167 }, pools: ['set'], hints: setHints },
			{ slug: 'cf-1-a', source: { kind: 'codeforces', url: 'https://codeforces.com/problemset/problem/1/A' }, pools: ['contest'], hints: ['Не показывать для внешней задачи.'] },
		] as unknown as ContentProblem[];
		const setTasks = new Map<string, ContentSetTask>([
			[
				'two-sum-ii',
				{
					slug: 'two-sum-ii',
					label: 'LeetCode 167',
					url: 'https://leetcode.com/problems/two-sum-ii/',
					title: 'Two Sum II',
					difficulty: 'medium',
					topics: ['Two Pointers'],
					note: '',
					statement: '<p>Set statement</p>',
					spec: { mode: 'call', method: 'twoSum' },
					cases: [],
				},
			],
		]);
		let slug = 'two-sum-ii';
		const db = makeDb(sql => {
			if (sql.includes('FROM problems WHERE id')) return { rows: [{ id: PROBLEM_ID, slug }] };
			return { rows: [] };
		});
		const app = makeApp(
			makeCtx(
				db,
				makeContent({
					problems,
					setTasks,
					editorials: new Map([
						['two-sum-ii', editorial],
						['cf-1-a', editorial],
					]),
				}),
			),
		);

		const setRes = await app.request(`/problems/${PROBLEM_ID}/statement`);
		expect(setRes.status).toBe(200);
		expect(await setRes.json()).toEqual({ html: '<p>Set statement</p>', text: null, editorial, hints: setHints });

		slug = 'cf-1-a';
		const cfRes = await app.request(`/problems/${PROBLEM_ID}/statement`);
		expect(cfRes.status).toBe(200);
		expect(await cfRes.json()).toEqual({ html: null, text: null, editorial: null, hints: [] });
	});

	it('enforces student role on POST /runs and inserts first-try badge on clean pass', async () => {
		const queries: string[] = [];
		const db = makeDb(sql => {
			queries.push(sql);
			return { rows: [], rowCount: 1 };
		});
		const body = {
			attemptId: ATTEMPT_ID,
			approachId: APPROACH_ID,
			codeHash: 'a'.repeat(64),
			passed: 3,
			total: 3,
			runOn: '2026-10-12',
		};

		const parentApp = makeApp(makeCtx(db, makeContent()), 'parent');
		const parentRes = await parentApp.request(`/problems/${PROBLEM_ID}/runs`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(body),
		});
		expect(parentRes.status).toBe(403);

		const studentApp = makeApp(makeCtx(db, makeContent()), 'student');
		const okRes = await studentApp.request(`/problems/${PROBLEM_ID}/runs`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(body),
		});
		expect(okRes.status).toBe(201);
		expect(queries.some(s => s.includes("SELECT 'first-try'"))).toBe(true);
	});

	it('serves unified workspace GET with contest spec.checker, scoped own tests, and 405 method allowlists', async () => {
		const polenoProblem = {
			slug: 'ro26-1a',
			title: 'Садовник',
			pools: ['poleno'] as const,
			topics: ['Matrix'],
			spec: { mode: 'stdio' as const, checker: 'ro26-1a' },
			statementHtml: '<p>stmt</p>',
			editorial: { html: '<p>ed</p>', figures: [] },
			starterCode: STDIN_SKELETON,
			referenceCode: '',
			checkerCode: 'def check(i, e, o): return True',
			tests: { examples: [{ input: '1\n', expected: 'YES\n' }], standard: [], hidden: [] },
		} as unknown as ContentProblem;
		const bankProblem: ContentBankProblem = {
			slug: 'cf-101-a',
			title: 'Bank Checker Task',
			rating: 1200,
			difficulty: 'hard',
			points: 6,
			topics: ['Math'],
			statement: '<p>stmt</p>',
			ignoreCase: true,
			examples: [{ input: '1\n', output: 'YES\n' }],
			tests: [],
			starterCode: '',
			spec: { mode: 'stdio', ignoreCase: true, checker: 'cf-101-a' },
			checkerCode: 'def check(i, e, o): return True',
			editorial: { html: '', figures: [] },
		};

		const db = makeDb(sql => {
			if (sql.includes('FROM contest_problems')) return { rows: [{ slug: 'cf-101-a' }] };
			if (sql.includes('FROM scoped_own_tests WHERE scope')) {
				return { rows: [{ id: TEST_ID, input: 'custom', created_at: '2026-10-12T10:00:00.000Z' }] };
			}
			return { rows: [], rowCount: 1 };
		});
		const app = makeApp(makeCtx(db, makeContent({ problems: [polenoProblem], bank: [bankProblem] })));

		const contestWsRes = await app.request(`/workspace/contest/${CONTEST_ID}:1`);
		expect(contestWsRes.status).toBe(200);
		expect(await contestWsRes.json()).toMatchObject({
			scope: 'contest',
			ref: `${CONTEST_ID}:1`,
			spec: { mode: 'stdio', ignoreCase: true, checker: 'cf-101-a' },
		});

		const polenoRes = await app.request('/workspace/poleno/ro26-1a');
		expect(polenoRes.status).toBe(200);
		expect(await polenoRes.json()).toMatchObject({
			scope: 'poleno',
			ref: 'ro26-1a',
			spec: { mode: 'stdio', checker: 'ro26-1a' },
			own: [{ id: TEST_ID, input: 'custom', createdAt: '2026-10-12T10:00:00.000Z' }],
		});

		const methodChecks: [string, string, string][] = [
			['GET', `/problems/${PROBLEM_ID}/tests/expected`, 'POST'],
			['POST', `/problems/${PROBLEM_ID}/statement`, 'GET'],
			['DELETE', `/problems/${PROBLEM_ID}/runs`, 'GET, POST'],
			['POST', '/workspace/poleno/ro26-1a', 'GET'],
			['GET', '/workspace/poleno/ro26-1a/own-tests', 'POST'],
			['GET', `/workspace/poleno/ro26-1a/own-tests/${TEST_ID}`, 'DELETE'],
		];
		for (const [method, url, allow] of methodChecks) {
			const res = await app.request(url, { method });
			expect(res.status, `${method} ${url}`).toBe(405);
			expect(res.headers.get('allow'), `${method} ${url}`).toBe(allow);
		}

		const contestAdd = await app.request(`/workspace/contest/${CONTEST_ID}:1/own-tests`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ input: '10 4' }),
		});
		expect(contestAdd.status).toBe(201);

		const contestDel = await app.request(`/workspace/contest/${CONTEST_ID}:1/own-tests/${TEST_ID}`, {
			method: 'DELETE',
		});
		expect(contestDel.status).toBe(204);

		// Parent cannot mutate contest or poleno workspace own tests, while problem own tests stay allowed.
		const parentDb = makeDb(sql => {
			if (sql.includes('FROM contest_problems')) return { rows: [{ slug: 'cf-101-a' }] };
			if (sql.includes('FROM problems WHERE id')) return { rows: [{ id: PROBLEM_ID, slug: 'two-sum' }] };
			return { rows: [], rowCount: 1 };
		});
		const parentApp = makeApp(makeCtx(parentDb, makeContent({ problems: [polenoProblem] })), 'parent');

		const parentContestPost = await parentApp.request(`/workspace/contest/${CONTEST_ID}:1/own-tests`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ input: '10 4' }),
		});
		expect(parentContestPost.status).toBe(403);

		const parentContestDel = await parentApp.request(`/workspace/contest/${CONTEST_ID}:1/own-tests/${TEST_ID}`, {
			method: 'DELETE',
		});
		expect(parentContestDel.status).toBe(403);

		const parentPolenoPost = await parentApp.request('/workspace/poleno/ro26-1a/own-tests', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ input: '1\n1 1\n0\n' }),
		});
		expect(parentPolenoPost.status).toBe(403);

		const parentPolenoDel = await parentApp.request(`/workspace/poleno/ro26-1a/own-tests/${TEST_ID}`, {
			method: 'DELETE',
		});
		expect(parentPolenoDel.status).toBe(403);

		const parentProblemPost = await parentApp.request(`/workspace/problem/${PROBLEM_ID}/own-tests`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ input: '[[1,2], 3]' }),
		});
		expect(parentProblemPost.status).toBe(201);

		const parentProblemDel = await parentApp.request(`/workspace/problem/${PROBLEM_ID}/own-tests/${TEST_ID}`, {
			method: 'DELETE',
		});
		expect(parentProblemDel.status).toBe(204);
	});
});

describe.skipIf(!TEST_DB_URL)('tests routes PostgreSQL integration', () => {
	let schemaDb: TestSchemaDb;

	beforeEach(async () => {
		schemaDb = await createTestSchemaDb();
	});

	afterEach(async () => {
		await schemaDb.cleanup();
	});

	it('exercises scoped_own_tests across problem/contest/poleno workspaces, 20-test cap, and first-try badge on real PostgreSQL', async () => {
		const now = '2026-10-12T12:00:00.000Z';
		const prob1 = '11111111-1111-4111-8111-111111111101';
		const prob2 = '11111111-1111-4111-8111-111111111102';
		const prob3 = '11111111-1111-4111-8111-111111111103';
		const attempt1 = '22222222-2222-4222-8222-222222222201';
		const attempt2 = '22222222-2222-4222-8222-222222222202';
		const attempt3 = '22222222-2222-4222-8222-222222222203';
		const existingTestId = '44444444-4444-4444-8444-444444444401';
		const contestId = '55555555-5555-4555-8555-555555555501';

		for (const [id, slug, title] of [
			[prob1, 'two-sum', 'Two Sum'],
			[prob2, 'three-sum', '3Sum'],
			[prob3, 'four-sum', '4Sum'],
		] as const) {
			await schemaDb.db.query(
				`INSERT INTO problems (id, slug, number, title, difficulty, topics, summary, search_text, created_at, updated_at)
				 VALUES ($1, $2, 1, $3, 'easy', ARRAY['Arrays'], 'Sum', 'sum', $4, $4)`,
				[id, slug, title, now],
			);
		}
		for (const [aid, pid] of [
			[attempt1, prob1],
			[attempt2, prob2],
			[attempt3, prob3],
		] as const) {
			await schemaDb.db.query(
				`INSERT INTO attempts (id, problem_id, state, document, search_text, acceptance, understanding, created_at, updated_at)
				 VALUES ($1, $2, 'draft', '{"notes":"","approaches":[]}', '', 'not_submitted', 'needs_practice', $3, $3)`,
				[aid, pid, now],
			);
		}
		// Seed a backfilled problem row directly in scoped_own_tests.
		await schemaDb.db.query(
			`INSERT INTO scoped_own_tests (id, scope, ref, input, created_at) VALUES ($1, 'problem', $2, '[1,2]\n3', $3)`,
			[existingTestId, prob1, '2026-10-12T09:00:00.000Z'],
		);
		await schemaDb.db.query('INSERT INTO contests (id, started_at, ends_at) VALUES ($1, $2, $3)', [
			contestId,
			'2026-10-12T11:00:00.000Z',
			'2026-10-12T12:30:00.000Z',
		]);
		await schemaDb.db.query(
			`INSERT INTO contest_problems (contest_id, position, slug, title, rating, topic, difficulty, points)
			 VALUES ($1, 1, 'cf-101-a', 'CF 101A', 800, 'Math', 'easy', 3)`,
			[contestId],
		);

		const polenoProblem = {
			slug: 'ro26-1a',
			title: 'Садовник с Марса',
			pools: ['poleno'] as const,
			topics: ['Matrix'],
			spec: { mode: 'stdio' as const, checker: 'ro26-1a' },
			statementHtml: '<p>Условие</p>',
			starterCode: 'print("YES")\n',
			referenceCode: '',
			checkerCode: 'def check(i, e, o): return True',
			tests: { examples: [{ input: '1\n1 1\n0\n', expected: 'YES\n1 1\n1 1\n' }], standard: [], hidden: [] },
			editorial: { html: '<p>Разбор</p>', figures: [] } as Editorial,
		} as unknown as ContentProblem;

		const ctx = makeCtx(schemaDb.db, makeContent({ problems: [polenoProblem] }));
		const app = makeApp(ctx, 'student');

		// Problem own-tests: POST -> GET returns seeded + new tests from scoped_own_tests -> DELETE removes them.
		const addProb = await app.request(`/workspace/problem/${prob1}/own-tests`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ input: '[2,7]\n9' }),
		});
		expect(addProb.status).toBe(201);
		const createdProbTest = (await addProb.json()) as { id: string; input: string };
		const addProbWs = await app.request(`/workspace/problem/${prob1}/own-tests`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ input: '[3,3]\n6' }),
		});
		expect(addProbWs.status).toBe(201);
		const createdProbWsTest = (await addProbWs.json()) as { id: string; input: string };
		const listProb = await app.request(`/problems/${prob1}/tests`);
		expect(listProb.status).toBe(200);
		const probBody = (await listProb.json()) as { own: { id: string; input: string }[] };
		expect(probBody.own.map(t => t.id)).toEqual([existingTestId, createdProbTest.id, createdProbWsTest.id].sort((a, b) => {
			if (a === existingTestId) return -1;
			if (b === existingTestId) return 1;
			return a < b ? -1 : a > b ? 1 : 0;
		}));

		expect((await app.request(`/workspace/problem/${prob1}/own-tests/${createdProbTest.id}`, { method: 'DELETE' })).status).toBe(204);
		expect((await app.request(`/workspace/problem/${prob1}/own-tests/${createdProbWsTest.id}`, { method: 'DELETE' })).status).toBe(204);
		const listAfterDel = (await (await app.request(`/problems/${prob1}/tests`)).json()) as { own: { id: string }[] };
		expect(listAfterDel.own.map(t => t.id)).toEqual([existingTestId]);

		// Verify 20-test cap on problem scope in real PostgreSQL.
		for (let i = 0; i < 19; i++) {
			const res = await app.request(`/workspace/problem/${prob1}/own-tests`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ input: `case-${i}` }),
			});
			expect(res.status).toBe(201);
		}
		const overCap = await app.request(`/workspace/problem/${prob1}/own-tests`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ input: 'case-overflow' }),
		});
		expect(overCap.status).toBe(409);
		expect(await overCap.json()).toMatchObject({ error: { code: 'too_many_tests' } });

		// Contest workspace own-tests persisted in scoped_own_tests.
		const addContest = await app.request(`/workspace/contest/${contestId}:1/own-tests`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ input: '10 4\n' }),
		});
		expect(addContest.status).toBe(201);
		const createdContestTest = (await addContest.json()) as { id: string };
		const getContestWs = await app.request(`/workspace/contest/${contestId}:1`);
		expect(getContestWs.status).toBe(200);
		expect(await getContestWs.json()).toMatchObject({
			scope: 'contest',
			own: [{ id: createdContestTest.id, input: '10 4\n' }],
		});
		expect(
			(await app.request(`/workspace/contest/${contestId}:1/own-tests/${createdContestTest.id}`, { method: 'DELETE' })).status,
		).toBe(204);

		// Poleno workspace own-tests persisted in scoped_own_tests.
		const addPoleno = await app.request('/workspace/poleno/ro26-1a/own-tests', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ input: '1\n2 2\n0 0\n0 0\n' }),
		});
		expect(addPoleno.status).toBe(201);
		const createdPolenoTest = (await addPoleno.json()) as { id: string };
		const getPolenoWs = await app.request('/workspace/poleno/ro26-1a');
		expect(getPolenoWs.status).toBe(200);
		expect(await getPolenoWs.json()).toMatchObject({
			scope: 'poleno',
			own: [{ id: createdPolenoTest.id, input: '1\n2 2\n0 0\n0 0\n' }],
		});
		expect(
			(await app.request(`/workspace/poleno/ro26-1a/own-tests/${createdPolenoTest.id}`, { method: 'DELETE' })).status,
		).toBe(204);

		// Test-runs: failed run or zero-total run first does NOT award first-try; clean full pass on prob1 DOES award first-try.
		const codeHash = 'a'.repeat(64);
		const failRun = await app.request(`/problems/${prob2}/runs`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ attemptId: attempt2, approachId: APPROACH_ID, codeHash, passed: 1, total: 3, runOn: '2026-10-12' }),
		});
		expect(failRun.status).toBe(201);
		const secondPass = await app.request(`/problems/${prob2}/runs`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ attemptId: attempt2, approachId: APPROACH_ID, codeHash, passed: 3, total: 3, runOn: '2026-10-12' }),
		});
		expect(secondPass.status).toBe(201);

		const zeroTotalRun = await app.request(`/problems/${prob3}/runs`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ attemptId: attempt3, approachId: APPROACH_ID, codeHash, passed: 0, total: 0, runOn: '2026-10-12' }),
		});
		expect(zeroTotalRun.status).toBe(201);
		const passAfterZero = await app.request(`/problems/${prob3}/runs`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ attemptId: attempt3, approachId: APPROACH_ID, codeHash, passed: 2, total: 2, runOn: '2026-10-12' }),
		});
		expect(passAfterZero.status).toBe(201);

		expect((await schemaDb.db.query("SELECT id FROM earned_badges WHERE id = 'first-try'")).rows).toEqual([]);
		const beforeCleanPass = await computeGame(ctx, schemaDb.db);
		expect(beforeCleanPass.game.badges.find(b => b.id === 'first-try')?.earned).toBe(false);
		expect(beforeCleanPass.missing).not.toContain('first-try');

		const firstTryPass = await app.request(`/problems/${prob1}/runs`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ attemptId: attempt1, approachId: APPROACH_ID, codeHash, passed: 4, total: 4, runOn: '2026-10-12' }),
		});
		expect(firstTryPass.status).toBe(201);
		expect((await schemaDb.db.query("SELECT id FROM earned_badges WHERE id = 'first-try'")).rows).toEqual([{ id: 'first-try' }]);
		// Clear earned_badges so computeGame must derive first-try from test_runs rather than stored rows.
		await schemaDb.db.query("DELETE FROM earned_badges WHERE id = 'first-try'");
		const afterCleanPass = await computeGame(ctx, schemaDb.db);
		expect(afterCleanPass.game.badges.find(b => b.id === 'first-try')?.earned).toBe(true);
		expect(afterCleanPass.missing).toContain('first-try');

		// GET /problems/:id/runs returns the persisted latest run.
		const getRuns = await app.request(`/problems/${prob1}/runs?attemptId=${attempt1}`);
		expect(getRuns.status).toBe(200);
		expect(await getRuns.json()).toEqual([{ approachId: APPROACH_ID, passed: 4, total: 4, codeHash, createdAt: '2026-10-12T10:00:00.000Z' }]);
	});
});
