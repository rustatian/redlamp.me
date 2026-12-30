import { Hono } from 'hono';
import type { PoolClient, QueryResult, QueryResultRow } from 'pg';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Editorial, Role, SessionUser } from '../../../shared/leetcode.ts';
import type { AppContext, AppEnv, ContentPolenoTour, ContentStore, DbPool, RunnerClient } from '../context.ts';
import { HttpError } from '../errors.ts';
import { registerPolenoRoutes } from './poleno.ts';
import { createTestSchemaDb, TEST_DB_URL, type TestSchemaDb } from './test-helpers.ts';

const EDITORIAL: Editorial = { html: '<p>Разбор Полено.</p>', figures: [] };

const TOURS: ContentPolenoTour[] = [
	{
		slug: 'ro26-day1',
		order: 1,
		year: '2025/2026',
		title: 'Tour 1',
		source: 'Olympiad 2026 Day 1',
		problems: [
			{
				slug: 'ro26-1a',
				letter: 'A',
				title: 'Садовник с Марса',
				rating: 1500,
				difficulty: 'hard',
				topics: ['Matrix', 'Math'],
				source: 'Olympiad 2026 Day 1',
				statement: '<p>Сделайте таблицу стабильной.</p>',
				ignoreCase: false,
				checker: 'ro26-1a',
				checkerCode: 'def check(i, e, o): return o.strip().startswith("YES")',
				examples: [{ input: '1\n2 2\n1 2\n2 1\n', output: 'YES\n1 1\n1 1\n' }],
				tests: [
					{ input: '1\n2 2\n1 2\n2 1\n', output: 'YES\n1 1\n1 1\n' },
					{ input: '1\n2 2\n1 2\n2 2\n', output: 'NO\n' },
				],
				starterCode: '',
				spec: { mode: 'stdio', checker: 'ro26-1a' },
				editorial: EDITORIAL,
			},
			{
				slug: 'ro26-2a',
				letter: 'B',
				title: 'Начало конца',
				rating: 1200,
				difficulty: 'hard',
				topics: ['Greedy'],
				source: 'Olympiad 2026 Day 2',
				statement: '<p>Выведите число.</p>',
				ignoreCase: false,
				checkerCode: null,
				examples: [{ input: '1\n', output: '2\n' }],
				tests: [{ input: '1\n', output: '2\n' }],
				starterCode: '',
				spec: { mode: 'stdio' },
				editorial: EDITORIAL,
			},
		],
	},
];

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

function makeContent(): ContentStore {
	const polenoBySlug = new Map(TOURS.flatMap(t => t.problems.map(p => [p.slug, p] as const)));
	return {
		problems: [],
		sets: [],
		topkaSets: [],
		decks: [],
		decksBySlug: new Map(),
		topkaDecks: [],
		topkaProblemSlugs: [],
		topkaDeckSlugs: [],
		bank: [],
		bankBySlug: new Map(),
		poleno: TOURS,
		polenoBySlug,
		topics: { topics: [], contextualAliases: [] },
		dictationVocabulary: [],
		getProblem: () => undefined,
		getSet: () => undefined,
		getTopkaSet: () => undefined,
		getTopkaChapter: () => undefined,
		getAnySet: () => undefined,
		getChapter: () => undefined,
		getAnyChapter: () => undefined,
		getDeck: () => undefined,
		getSetTask: () => undefined,
		getChaptersOf: () => [],
		getEditorial: slug => (slug === 'ro26-1a' ? EDITORIAL : undefined),
		isTopkaProblem: () => false,
		isTopkaDeck: () => false,
		normalizeTopics: v => [...v],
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
	registerPolenoRoutes(app);
	return app;
}

function makeCtx(
	db: DbPool,
	runner?: RunnerClient,
	now: () => Date = () => new Date('2026-11-20T12:00:00.000Z'),
): AppContext {
	return {
		db,
		content: makeContent(),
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
		leetcode: null,
		ai: null,
		activeTutorTasks: new Set(),
		tutorLocks: new Set(),
		thinkingEveryMs: 10_000,
		now,
		randomInt: () => 0,
	};
}

describe('poleno routes', () => {
	it('lists tours with year and source while omitting problem rating, and exposes editorial + submission code on GET', async () => {
		const db = makeDb(sql => {
			if (sql.includes('GROUP BY slug')) return { rows: [{ slug: 'ro26-1a', solved: true, wrong: 2 }] };
			if (sql.includes('FROM poleno_code')) return { rows: [{ code: 'print("YES")' }] };
			if (sql.includes('FROM poleno_submissions')) {
				return {
					rows: [
						{
							verdict: 'accepted',
							failed_test: null,
							error: null,
							code: 'print("YES")',
							created_at: '2026-11-20T12:00:00.000Z',
						},
					],
				};
			}
			return { rows: [] };
		});

		const parentApp = makeApp(makeCtx(db), 'parent');
		const listRes = await parentApp.request('/poleno');
		expect(listRes.status).toBe(200);
		const listBody = (await listRes.json()) as { tours: Record<string, unknown>[] };
		expect(listBody.tours[0]).toMatchObject({
			slug: 'ro26-day1',
			year: '2025/2026',
			title: 'Tour 1',
			source: 'Olympiad 2026 Day 1',
		});
		const problems = listBody.tours[0].problems as Record<string, unknown>[];
		expect('rating' in problems[0]).toBe(false);
		expect(problems[0]).toMatchObject({ slug: 'ro26-1a', solved: true, wrong: 2, difficulty: 'hard' });

		const view1a = await parentApp.request('/poleno/ro26-1a');
		expect(view1a.status).toBe(200);
		expect(await view1a.json()).toMatchObject({
			slug: 'ro26-1a',
			checker: 'ro26-1a',
			editorial: EDITORIAL,
			code: 'print("YES")',
			solved: true,
			submissions: [{ verdict: 'accepted', code: 'print("YES")' }],
		});

		const view2a = await parentApp.request('/poleno/ro26-2a');
		expect(view2a.status).toBe(200);
		const body2a = (await view2a.json()) as Record<string, unknown>;
		expect('checker' in body2a).toBe(false);
		expect(body2a.editorial).toBeNull();
	});

	it('delegates ro26-1a custom checker on 1-step POST /submit and rejects parent writes', async () => {
		const db = makeDb(() => ({ rows: [], rowCount: 1 }));
		const run = vi.fn(async () => ({
			results: [
				{ output: 'YES\n2 2\n2 2\n', stdout: '', error: null, ms: 4 },
				{ output: 'NO\n', stdout: '', error: null, ms: 3 },
			],
		}));
		const check = vi.fn(async () => ({ results: [{ ok: true }, { ok: true }] }));

		const parentApp = makeApp(makeCtx(db, { run, check } as unknown as RunnerClient), 'parent');
		expect(
			(
				await parentApp.request('/poleno/ro26-1a/code', {
					method: 'PUT',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ code: 'x' }),
				})
			).status,
		).toBe(403);
		expect(
			(
				await parentApp.request('/poleno/ro26-1a/submit', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ code: 'x' }),
				})
			).status,
		).toBe(403);

		const studentApp = makeApp(makeCtx(db, { run, check } as unknown as RunnerClient), 'student');
		const res = await studentApp.request('/poleno/ro26-1a/submit', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ code: 'good_swap()' }),
		});
		expect(res.status).toBe(201);
		expect(await res.json()).toEqual({
			verdict: 'accepted',
			test: null,
			error: null,
			createdAt: '2026-11-20T12:00:00.000Z',
			code: 'good_swap()',
		});
		expect(check).toHaveBeenCalledWith(
			{
				spec: { mode: 'stdio', checker: 'ro26-1a' },
				items: [
					{ input: '1\n2 2\n1 2\n2 1\n', expected: 'YES\n1 1\n1 1\n', output: 'YES\n2 2\n2 2\n' },
					{ input: '1\n2 2\n1 2\n2 2\n', expected: 'NO\n', output: 'NO\n' },
				],
				checkerCode: TOURS[0].problems[0].checkerCode,
			},
			expect.any(AbortSignal),
		);
	});

	it('returns 1-based test index on timeout and error verdicts', async () => {
		const db = makeDb(() => ({ rows: [], rowCount: 1 }));
		const run = vi.fn(async () => ({
			results: [
				{ output: 'YES\n1 1\n1 1\n', stdout: '', error: null, ms: 2 },
				{ output: '', stdout: '', error: { message: 'ZeroDivisionError', line: 7 }, ms: 1 },
			],
		}));
		const check = vi.fn(async () => ({ results: [{ ok: true }] }));
		const app = makeApp(makeCtx(db, { run, check } as unknown as RunnerClient));

		const res = await app.request('/poleno/ro26-1a/submit', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ code: '1/0' }),
		});
		expect(res.status).toBe(201);
		expect(await res.json()).toEqual({
			verdict: 'error',
			test: 2,
			error: 'Строка 7: ZeroDivisionError',
			createdAt: '2026-11-20T12:00:00.000Z',
			code: '1/0',
		});
	});

	it('enforces 405 method allowlists across poleno routes', async () => {
		const app = makeApp(makeCtx(makeDb(() => ({ rows: [] }))));
		const checks: [string, string, string][] = [
			['POST', '/poleno', 'GET'],
			['POST', '/poleno/ro26-1a', 'GET'],
			['GET', '/poleno/ro26-1a/code', 'PUT'],
			['GET', '/poleno/ro26-1a/submit', 'POST'],
		];
		for (const [method, url, allow] of checks) {
			const res = await app.request(url, { method });
			expect(res.status, `${method} ${url}`).toBe(405);
			expect(res.headers.get('allow'), `${method} ${url}`).toBe(allow);
		}
	});
});

describe.skipIf(!TEST_DB_URL)('poleno routes PostgreSQL integration', () => {
	let schemaDb: TestSchemaDb;

	beforeEach(async () => {
		schemaDb = await createTestSchemaDb();
	});

	afterEach(async () => {
		await schemaDb.cleanup();
	});

	it('persists poleno_code upserts and repeat accepted poleno_submissions on real PostgreSQL', async () => {
		let ok = false;
		let now = new Date('2026-11-20T12:00:00.000Z');
		const runner = {
			run: vi.fn(async () => ({
				results: [
					{ output: ok ? 'YES\n2 2\n2 2\n' : 'NO\n', stdout: '', error: null, ms: 2 },
					{ output: 'NO\n', stdout: '', error: null, ms: 2 },
				],
			})),
			check: vi.fn(async () => ({ results: [{ ok }, { ok: true }] })),
		} as unknown as RunnerClient;
		const app = makeApp(makeCtx(schemaDb.db, runner, () => now), 'student');

		// Upsert code twice in poleno_code.
		expect(
			(
				await app.request('/poleno/ro26-1a/code', {
					method: 'PUT',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ code: 'draft_v1()' }),
				})
			).status,
		).toBe(204);
		now = new Date('2026-11-20T12:00:10.000Z');
		expect(
			(
				await app.request('/poleno/ro26-1a/code', {
					method: 'PUT',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ code: 'draft_v2()' }),
				})
			).status,
		).toBe(204);

		// Wrong submission, then accepted submission, then repeat accepted submission all persist in timestamp order.
		now = new Date('2026-11-20T12:01:00.000Z');
		const wrongRes = await app.request('/poleno/ro26-1a/submit', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ code: 'bad()' }),
		});
		expect(wrongRes.status).toBe(201);
		expect(await wrongRes.json()).toMatchObject({ verdict: 'wrong', test: 1 });

		ok = true;
		now = new Date('2026-11-20T12:02:00.000Z');
		const acc1 = await app.request('/poleno/ro26-1a/submit', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ code: 'good_v1()' }),
		});
		expect(acc1.status).toBe(201);
		expect(await acc1.json()).toMatchObject({ verdict: 'accepted', test: null });

		now = new Date('2026-11-20T12:03:00.000Z');
		const acc2 = await app.request('/poleno/ro26-1a/submit', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ code: 'good_v2()' }),
		});
		expect(acc2.status).toBe(201);
		expect(await acc2.json()).toMatchObject({ verdict: 'accepted', test: null });

		const listRes = await app.request('/poleno');
		expect(listRes.status).toBe(200);
		expect(await listRes.json()).toMatchObject({
			tours: [
				{
					slug: 'ro26-day1',
					year: '2025/2026',
					source: 'Olympiad 2026 Day 1',
					problems: [
						{ slug: 'ro26-1a', solved: true, wrong: 1 },
						{ slug: 'ro26-2a', solved: false, wrong: 0 },
					],
				},
			],
		});

		const detailRes = await app.request('/poleno/ro26-1a');
		expect(detailRes.status).toBe(200);
		const detail = (await detailRes.json()) as { code: string; solved: boolean; submissions: { verdict: string }[] };
		expect(detail.code).toBe('good_v2()');
		expect(detail.solved).toBe(true);
		expect(detail.submissions.map(s => s.verdict)).toEqual(['wrong', 'accepted', 'accepted']);
	});
});
