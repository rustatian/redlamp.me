import { Hono } from 'hono';
import type { PoolClient, QueryResult, QueryResultRow } from 'pg';
import { describe, expect, it, vi } from 'vitest';
import type { Editorial, Role, SessionUser } from '../../../shared/leetcode.ts';
import type { AppContext, AppEnv, ContentProblem, ContentSetTask, ContentStore, DbPool, RunnerClient } from '../context.ts';
import { HttpError } from '../errors.ts';
import { registerTestRoutes, STDIN_SKELETON } from './tests.ts';
import { extractExampleOutputs, jsonToPythonLiteral } from './leetcodeCache.ts';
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
	setTasks?: Map<string, ContentSetTask>;
	editorials?: Map<string, Editorial>;
} = {}): ContentStore {
	const problems = opts.problems ?? [];
	const bySlug = new Map(problems.map(p => [p.slug, p]));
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
					ratingBand: 'hard' as const,
					difficulty: 'hard' as const,
					topics: p.topics,
					source: 'Olympiad',
					statement: p.statementHtml,
					ignoreCase: false,
					checker: p.spec.checker,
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
		getSetTask: slug => setTasks.get(slug),
		getChaptersOf: () => [],
		getEditorial: slug => editorials.get(slug),
		normalizeTopic: v => v,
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
				reference: vi.fn(),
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

		const reference = vi.fn(async () => ({
			results: [
				{ expected: '[1, 2]', validationError: null, error: null },
				{ expected: null, validationError: 'constraints' as const, error: { message: 'bad', line: null } },
				{ expected: null, validationError: 'input' as const, error: { message: 'bad', line: null } },
				{ expected: 'x'.repeat(100_001), validationError: null, error: null },
			],
		})) as unknown as RunnerClient['reference'];

		let activeSlug = 'two-sum-ii';
		const db = makeDb(sql => {
			if (sql.includes('FROM problems WHERE id')) return { rows: [{ id: PROBLEM_ID, slug: activeSlug }] };
			return { rows: [] };
		});
		const app = makeApp(
			makeCtx(db, makeContent({ problems: [setProblem, contestProblem] }), { reference } as unknown as RunnerClient),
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
		expect(reference).toHaveBeenCalledTimes(1);
	});

	it('dual-writes own tests to scoped_own_tests and problem_tests and enforces 20-test cap', async () => {
		const executedSql: string[] = [];
		let currentCount = 0;
		const db = makeDb(sql => {
			executedSql.push(sql);
			if (sql.includes('FROM problems WHERE id')) return { rows: [{ id: PROBLEM_ID, slug: 'cf-1-a' }] };
			if (sql.includes('SELECT count(*)::int AS cnt')) return { rows: [{ cnt: currentCount }] };
			if (sql.includes('DELETE FROM')) return { rows: [], rowCount: 1 };
			return { rows: [], rowCount: 1 };
		});
		const app = makeApp(makeCtx(db, makeContent()), 'parent');

		const created = await app.request(`/problems/${PROBLEM_ID}/own-tests`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ input: '2 3' }),
		});
		expect(created.status).toBe(201);
		expect(executedSql.some(s => s.includes('INSERT INTO scoped_own_tests'))).toBe(true);
		expect(executedSql.some(s => s.includes('INSERT INTO problem_tests'))).toBe(true);

		currentCount = 20;
		const capped = await app.request(`/problems/${PROBLEM_ID}/tests`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ input: '4 5' }),
		});
		expect(capped.status).toBe(409);
		expect(await capped.json()).toMatchObject({ error: { code: 'too_many_tests' } });

		const deleted = await app.request(`/problems/${PROBLEM_ID}/own-tests/${TEST_ID}`, { method: 'DELETE' });
		expect(deleted.status).toBe(204);
	});

	it('serves GET /statement with editorial only for set tasks', async () => {
		const editorial: Editorial = { html: '<p>Разбор</p>', figures: [] };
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
					tests: { mode: 'call', method: 'twoSum', cases: [] },
				},
			],
		]);
		let slug = 'two-sum-ii';
		const db = makeDb(sql => {
			if (sql.includes('FROM problems WHERE id')) return { rows: [{ id: PROBLEM_ID, slug }] };
			return { rows: [] };
		});
		const app = makeApp(
			makeCtx(db, makeContent({ setTasks, editorials: new Map([['two-sum-ii', editorial], ['cf-1-a', editorial]]) })),
		);

		const setRes = await app.request(`/problems/${PROBLEM_ID}/statement`);
		expect(setRes.status).toBe(200);
		expect(await setRes.json()).toEqual({ html: '<p>Set statement</p>', text: null, editorial });

		slug = 'cf-1-a';
		const cfRes = await app.request(`/problems/${PROBLEM_ID}/statement`);
		expect(cfRes.status).toBe(200);
		expect(await cfRes.json()).toEqual({ html: null, text: null, editorial: null });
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

	it('serves unified workspace GET and scoped own tests for contest and poleno scopes', async () => {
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

		const db = makeDb(sql => {
			if (sql.includes('FROM contest_problems')) return { rows: [{ slug: 'cf-101-a' }] };
			if (sql.includes('FROM scoped_own_tests WHERE scope')) {
				return { rows: [{ id: TEST_ID, input: 'custom', created_at: '2026-10-12T10:00:00.000Z' }] };
			}
			return { rows: [], rowCount: 1 };
		});
		const app = makeApp(makeCtx(db, makeContent({ problems: [polenoProblem] })));

		const polenoRes = await app.request('/workspace/poleno/ro26-1a');
		expect(polenoRes.status).toBe(200);
		expect(await polenoRes.json()).toMatchObject({
			scope: 'poleno',
			ref: 'ro26-1a',
			spec: { mode: 'stdio', checker: 'ro26-1a' },
			own: [{ id: TEST_ID, input: 'custom', createdAt: '2026-10-12T10:00:00.000Z' }],
		});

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
			if (sql.includes('SELECT id FROM problems WHERE id')) return { rows: [{ id: PROBLEM_ID }] };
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
