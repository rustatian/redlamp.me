import { Hono } from 'hono';
import type { PoolClient, QueryResult, QueryResultRow } from 'pg';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Editorial, Role, SessionUser } from '../../../shared/leetcode.ts';
import type { AppContext, AppEnv, ContentBankProblem, ContentStore, DbPool, RunnerClient } from '../context.ts';
import { HttpError } from '../errors.ts';
import {
	bankPoints,
	contestScore,
	ratingChange,
	ratingHistory,
	type ProblemResult,
} from './contest-score.ts';
import { registerContestRoutes } from './contests.ts';
import { createTestSchemaDb, TEST_DB_URL, type TestSchemaDb } from './test-helpers.ts';

const CONTEST_ID = '00000000-0000-4000-8000-000000000001';
const MINUTE = 60_000;
const BASE_NOW = new Date('2026-11-20T12:00:00.000Z');
const EDITORIAL: Editorial = { html: '<p>Разбор задачи.</p>', figures: [] };

const BANK: ContentBankProblem[] = [
	{
		slug: 'cf-101-a',
		title: 'Easy One',
		rating: 800,
		difficulty: 'easy',
		points: 3,
		topics: ['Math', 'Brute Force'],
		statement: '<p>Выведите ответ.</p>',
		ignoreCase: true,
		examples: [{ input: '1\n', output: '1\n' }],
		tests: [
			{ input: 'hidden-input-7731\n', output: 'hidden-answer-5519' },
			{ input: '2\n', output: '4' },
		],
		starterCode: '',
		spec: { mode: 'stdio', ignoreCase: true },
		checkerCode: null,
		editorial: EDITORIAL,
	},
	{
		slug: 'cf-102-a',
		title: 'Easy Two',
		rating: 800,
		difficulty: 'easy',
		points: 3,
		topics: ['String'],
		statement: '<p>Two</p>',
		ignoreCase: false,
		examples: [],
		tests: [],
		starterCode: '',
		spec: { mode: 'stdio' },
		checkerCode: null,
		editorial: EDITORIAL,
	},
	{
		slug: 'cf-103-b',
		title: 'Medium One',
		rating: 1000,
		difficulty: 'medium',
		points: 4,
		topics: ['Greedy'],
		statement: '<p>Med</p>',
		ignoreCase: false,
		examples: [],
		tests: [],
		starterCode: '',
		spec: { mode: 'stdio' },
		checkerCode: null,
		editorial: EDITORIAL,
	},
	{
		slug: 'cf-104-c',
		title: 'Hard One',
		rating: 1500,
		difficulty: 'hard',
		points: 6,
		topics: ['Math'],
		statement: '<p>Hard</p>',
		ignoreCase: false,
		examples: [],
		tests: [],
		starterCode: '',
		spec: { mode: 'stdio' },
		checkerCode: null,
		editorial: EDITORIAL,
	},
	{
		slug: 'cf-105-d',
		title: 'Olympiad One',
		rating: 1600,
		difficulty: 'olympiad',
		points: 8,
		topics: ['Meet-in-the-Middle', 'Math'],
		statement: '<p>Olympiad</p>',
		ignoreCase: false,
		examples: [],
		tests: [{ input: '1\n', output: '1' }],
		starterCode: '',
		spec: { mode: 'stdio' },
		checkerCode: null,
		editorial: EDITORIAL,
	},
	{
		slug: 'cf-106-e',
		title: 'Olympiad Two',
		rating: 2500,
		difficulty: 'olympiad',
		points: 8,
		topics: ['Meet-in-the-Middle'],
		statement: '<p>Olympiad 2</p>',
		ignoreCase: false,
		examples: [],
		tests: [],
		starterCode: '',
		spec: { mode: 'stdio' },
		checkerCode: null,
		editorial: EDITORIAL,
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

function makeContent(bank: ContentBankProblem[] = BANK): ContentStore {
	const bankBySlug = new Map(bank.map(p => [p.slug, p]));
	return {
		problems: [],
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
		polenoBySlug: new Map(),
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
		getEditorial: slug => (slug === 'cf-101-a' ? EDITORIAL : undefined),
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
	registerContestRoutes(app);
	return app;
}

function makeCtx(db: DbPool, runner?: RunnerClient, now = () => BASE_NOW, bank: ContentBankProblem[] = BANK): AppContext {
	return {
		db,
		content: makeContent(bank),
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

describe('contest Elo rating and score math', () => {
	it.each([
		{
			name: 'two solved with penalty',
			problems: [
				{ rating: 800, points: 3, solved: true, acceptedMs: 12 * MINUTE, wrong: 1 },
				{ rating: 1000, points: 4, solved: true, acceptedMs: 40 * MINUTE, wrong: 0 },
				{ rating: 1000, points: 4, solved: false, acceptedMs: 0, wrong: 3 },
				{ rating: 1200, points: 6, solved: false, acceptedMs: 0, wrong: 0 },
			],
			wantScore: 7,
			wantFinishMs: 45 * MINUTE,
		},
		{
			name: 'nothing solved',
			problems: [
				{ rating: 800, points: 3, solved: false, acceptedMs: 0, wrong: 2 },
				{ rating: 1000, points: 4, solved: false, acceptedMs: 0, wrong: 0 },
			],
			wantScore: 0,
			wantFinishMs: 0,
		},
		{
			name: 'hard solved first',
			problems: [
				{ rating: 1200, points: 6, solved: true, acceptedMs: 30 * MINUTE, wrong: 2 },
				{ rating: 800, points: 3, solved: true, acceptedMs: 10 * MINUTE, wrong: 0 },
			],
			wantScore: 9,
			wantFinishMs: 40 * MINUTE,
		},
	])('contestScore: $name', ({ problems, wantScore, wantFinishMs }) => {
		expect(contestScore(problems)).toEqual({ score: wantScore, finishMs: wantFinishMs });
	});

	const ratingProblems = (...solved: boolean[]): ProblemResult[] =>
		[800, 1000, 1000, 1200].slice(0, solved.length).map((rating, i) => ({
			rating,
			points: 0,
			solved: solved[i],
			acceptedMs: 0,
			wrong: 0,
		}));

	it.each([
		{ name: 'easy and medium solved at 800', before: 800, problems: ratingProblems(true, true, false, false), want: 30 },
		{ name: 'nothing solved at 800', before: 800, problems: ratingProblems(false, false, false, false), want: -34 },
		{ name: 'one easy solved at 800', before: 800, problems: ratingProblems(true), want: 16 },
		{ name: 'one easy unsolved at 800', before: 800, problems: ratingProblems(false), want: -16 },
		{ name: 'one hard solved at 900', before: 900, problems: [{ rating: 1200, points: 0, solved: true, acceptedMs: 0, wrong: 0 }], want: 27 },
		{ name: 'one 2500 unsolved at 800', before: 800, problems: [{ rating: 2500, points: 0, solved: false, acceptedMs: 0, wrong: 0 }], want: 0 },
	])('ratingChange: $name', ({ before, problems, want }) => {
		expect(ratingChange(before, problems)).toBe(want);
	});

	it('computes ratingHistory and calibrated points bands', () => {
		expect(ratingHistory([ratingProblems(true, true, false, false), ratingProblems(false)])).toEqual([830, 813]);
		expect(bankPoints('easy')).toBe(3);
		expect(bankPoints('medium')).toBe(4);
		expect(bankPoints('hard')).toBe(6);
		expect(bankPoints('olympiad')).toBe(8);
		expect(bankPoints('unknown')).toBe(0);
	});
});

describe('contest routes', () => {
	it('hides url and editorial while active and reveals them with read-only submission code after end', async () => {
		const endsAt = new Date('2026-11-20T12:00:00.000Z');
		const db = makeDb(sql => {
			if (sql.includes('FROM contest_problems p')) {
				return {
					rows: [
						{
							ends_at: endsAt,
							slug: 'cf-101-a',
							title: 'Easy One',
							difficulty: 'easy',
							points: 3,
							topic: 'Math',
							code: 'print(4)',
						},
					],
				};
			}
			if (sql.includes('FROM contest_submissions')) {
				return {
					rows: [
						{
							verdict: 'accepted',
							failed_test: null,
							error: null,
							code: 'print(4)',
							created_at: '2026-11-20T11:10:00.000Z',
						},
					],
				};
			}
			return { rows: [] };
		});

		const activeApp = makeApp(makeCtx(db, undefined, () => new Date(endsAt.getTime() - 1)), 'parent');
		const activeRes = await activeApp.request(`/contests/${CONTEST_ID}/problems/1`);
		expect(activeRes.status).toBe(200);
		expect(await activeRes.json()).toMatchObject({
			url: null,
			editorial: null,
			solved: true,
			submissions: [{ verdict: 'accepted', test: null, error: null, code: 'print(4)' }],
		});

		const endedApp = makeApp(makeCtx(db, undefined, () => endsAt), 'parent');
		const endedRes = await endedApp.request(`/contests/${CONTEST_ID}/problems/1`);
		expect(endedRes.status).toBe(200);
		expect(await endedRes.json()).toMatchObject({
			url: 'https://codeforces.com/problemset/problem/101/A',
			editorial: EDITORIAL,
			submissions: [{ verdict: 'accepted', code: 'print(4)' }],
		});
	});

	it('validates contest start slot limits across standard and olympiad modes, bank metadata, and parent role guard', async () => {
		const db = makeDb(() => ({ rows: [], rowCount: 1 }));
		const parentApp = makeApp(makeCtx(db), 'parent');
		for (const olympiad of [false, true]) {
			const parentRes = await parentApp.request('/contests', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					problems: [{ slug: olympiad ? 'cf-105-d' : 'cf-101-a', topic: 'Math' }],
					olympiad,
				}),
			});
			expect(parentRes.status).toBe(403);
		}

		const studentApp = makeApp(makeCtx(db), 'student');
		const bankRes = await studentApp.request('/contests/bank');
		expect(bankRes.status).toBe(200);
		const bankBody = (await bankRes.json()) as { problems: { slug: string; difficulty: string; points: number }[] };
		expect(bankBody.problems.find(p => p.slug === 'cf-104-c')).toMatchObject({ difficulty: 'hard', points: 6 });
		expect(bankBody.problems.find(p => p.slug === 'cf-105-d')).toMatchObject({ difficulty: 'olympiad', points: 8 });
		expect(bankBody.problems.find(p => p.slug === 'cf-106-e')).toMatchObject({ difficulty: 'olympiad', points: 8 });

		const invalidSlots: { name: string; body: Record<string, unknown> }[] = [
			{
				name: 'two easy in standard mode',
				body: {
					problems: [
						{ slug: 'cf-101-a', topic: 'Math' },
						{ slug: 'cf-102-a', topic: 'String' },
					],
				},
			},
			{
				name: 'olympiad problem rejected when olympiad flag is omitted',
				body: {
					problems: [{ slug: 'cf-105-d', topic: 'Meet-in-the-Middle' }],
				},
			},
			{
				name: 'olympiad problem rejected when olympiad is false',
				body: {
					problems: [{ slug: 'cf-105-d', topic: 'Meet-in-the-Middle' }],
					olympiad: false,
				},
			},
			{
				name: 'hard problem rejected when olympiad is true',
				body: {
					problems: [{ slug: 'cf-104-c', topic: 'Math' }],
					olympiad: true,
				},
			},
			{
				name: 'two olympiad problems rejected when olympiad is true',
				body: {
					problems: [
						{ slug: 'cf-105-d', topic: 'Meet-in-the-Middle' },
						{ slug: 'cf-106-e', topic: 'Meet-in-the-Middle' },
					],
					olympiad: true,
				},
			},
		];
		for (const row of invalidSlots) {
			const res = await studentApp.request('/contests', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(row.body),
			});
			expect({ case: row.name, status: res.status }).toEqual({ case: row.name, status: 400 });
			expect({ case: row.name, body: await res.json() }).toMatchObject({
				case: row.name,
				body: { error: { code: 'contest_slots' } },
			});
		}
	});

	it('performs 1-step server-side judging on POST /submit, respects grace window, and hides test data', async () => {
		const endsAt = new Date('2026-11-20T12:00:00.000Z');
		const db = makeDb(sql => {
			if (sql.includes('SELECT c.ends_at, p.slug')) return { rows: [{ ends_at: endsAt, slug: 'cf-101-a' }] };
			if (sql.includes('SELECT EXISTS')) return { rows: [{ solved: false }] };
			return { rows: [], rowCount: 1 };
		});
		const run = vi.fn(async () => ({
			results: [
				{ output: 'wrong-val', stdout: '', error: null, ms: 2 },
				{ output: '4', stdout: '', error: null, ms: 2 },
			],
		}));
		const check = vi.fn(async () => ({ results: [{ ok: false }, { ok: true }] }));

		const graceApp = makeApp(
			makeCtx(db, { run, check } as unknown as RunnerClient, () => new Date(endsAt.getTime() + 59_000)),
		);
		const wrongRes = await graceApp.request(`/contests/${CONTEST_ID}/problems/1/submit`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ code: 'print(0)' }),
		});
		expect(wrongRes.status).toBe(201);
		const rawText = await wrongRes.text();
		expect(rawText.includes('hidden-input-7731')).toBe(false);
		expect(rawText.includes('hidden-answer-5519')).toBe(false);
		expect(JSON.parse(rawText)).toEqual({
			verdict: 'wrong',
			test: 1,
			error: null,
			createdAt: '2026-11-20T12:00:59.000Z',
			code: 'print(0)',
		});

		const expiredApp = makeApp(
			makeCtx(db, { run, check } as unknown as RunnerClient, () => new Date(endsAt.getTime() + 61_000)),
		);
		const expiredRes = await expiredApp.request(`/contests/${CONTEST_ID}/problems/1/submit`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ code: 'print(0)' }),
		});
		expect(expiredRes.status).toBe(409);
		expect(await expiredRes.json()).toMatchObject({ error: { code: 'contest_over' } });
	});

	it('forwards bankProblem.spec.checker on submit and enforces 405 method allowlists', async () => {
		const endsAt = new Date('2026-11-20T12:00:00.000Z');
		const checkerBank: ContentBankProblem[] = [
			{
				...BANK[0],
				spec: { mode: 'stdio', ignoreCase: true, checker: 'cf-101-a' },
				checkerCode: 'def check(i, e, o): return True',
			},
		];
		const db = makeDb(sql => {
			if (sql.includes('SELECT c.ends_at, p.slug')) return { rows: [{ ends_at: endsAt, slug: 'cf-101-a' }] };
			if (sql.includes('SELECT EXISTS')) return { rows: [{ solved: false }] };
			return { rows: [], rowCount: 1 };
		});
		const run = vi.fn(async () => ({
			results: [
				{ output: 'ok', stdout: '', error: null, ms: 2 },
				{ output: '4', stdout: '', error: null, ms: 2 },
			],
		}));
		const check = vi.fn(async () => ({ results: [{ ok: true }, { ok: true }] }));
		const app = makeApp(
			makeCtx(db, { run, check } as unknown as RunnerClient, () => new Date(endsAt.getTime() - 10_000), checkerBank),
		);

		const res = await app.request(`/contests/${CONTEST_ID}/problems/1/submit`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ code: 'print("ok")' }),
		});
		expect(res.status).toBe(201);
		expect(check).toHaveBeenCalledWith(
			expect.objectContaining({
				spec: { mode: 'stdio', ignoreCase: true, checker: 'cf-101-a' },
				checkerCode: 'def check(i, e, o): return True',
			}),
			expect.any(AbortSignal),
		);

		const methodChecks: [string, string, string][] = [
			['DELETE', '/contests', 'GET, POST'],
			['POST', '/contests/active', 'GET'],
			['POST', '/contests/bank', 'GET'],
			['POST', `/contests/${CONTEST_ID}`, 'GET'],
			['POST', `/contests/${CONTEST_ID}/problems/1`, 'GET'],
			['GET', `/contests/${CONTEST_ID}/problems/1/code`, 'PUT'],
			['GET', `/contests/${CONTEST_ID}/problems/1/submit`, 'POST'],
		];
		for (const [method, url, allow] of methodChecks) {
			const mRes = await app.request(url, { method });
			expect(mRes.status, `${method} ${url}`).toBe(405);
			expect(mRes.headers.get('allow'), `${method} ${url}`).toBe(allow);
		}
	});
});

describe.skipIf(!TEST_DB_URL)('contests routes PostgreSQL integration', () => {
	let schemaDb: TestSchemaDb;

	beforeEach(async () => {
		schemaDb = await createTestSchemaDb();
	});

	afterEach(async () => {
		await schemaDb.cleanup();
	});

	it('starts contest with active-contest lock, saves code, enforces single accepted submission, and finishes on real PostgreSQL', async () => {
		let now = new Date('2026-11-20T12:00:00.000Z');
		let passCheck = false;
		const runner = {
			run: vi.fn(async () => ({
				results: [
					{ output: passCheck ? 'hidden-answer-5519' : 'wrong', stdout: '', error: null, ms: 2 },
					{ output: '4', stdout: '', error: null, ms: 2 },
				],
			})),
			check: vi.fn(async () => ({ results: [{ ok: passCheck }, { ok: true }] })),
		} as unknown as RunnerClient;
		const app = makeApp(makeCtx(schemaDb.db, runner, () => now), 'student');

		// Start contest.
		const startRes = await app.request('/contests', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				problems: [
					{ slug: 'cf-101-a', topic: 'Math' },
					{ slug: 'cf-103-b', topic: 'Greedy' },
				],
			}),
		});
		expect(startRes.status).toBe(201);
		const started = (await startRes.json()) as { id: string; problems: { title: string }[] };
		expect(started.problems.map(p => p.title)).toEqual(['Easy One', 'Medium One']);

		// Second concurrent start fails 409 contest_active against real contests table + advisory lock.
		const dupStart = await app.request('/contests', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ problems: [{ slug: 'cf-102-a', topic: 'String' }] }),
		});
		expect(dupStart.status).toBe(409);
		expect(await dupStart.json()).toMatchObject({ error: { code: 'contest_active' } });

		// Save code and read it back via GET /contests/:id/problems/1.
		const saveRes = await app.request(`/contests/${started.id}/problems/1/code`, {
			method: 'PUT',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ code: 'print(1)' }),
		});
		expect(saveRes.status).toBe(204);
		const probView = await app.request(`/contests/${started.id}/problems/1`);
		expect(probView.status).toBe(200);
		expect(await probView.json()).toMatchObject({ code: 'print(1)', solved: false, editorial: null });

		// Wrong submission persists; accepted submission solves; repeat submission hits 409 solved.
		now = new Date('2026-11-20T12:10:00.000Z');
		const wrongSub = await app.request(`/contests/${started.id}/problems/1/submit`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ code: 'print(0)' }),
		});
		expect(wrongSub.status).toBe(201);
		expect(await wrongSub.json()).toMatchObject({ verdict: 'wrong', test: 1 });

		passCheck = true;
		now = new Date('2026-11-20T12:15:00.000Z');
		const okSub = await app.request(`/contests/${started.id}/problems/1/submit`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ code: 'print(42)' }),
		});
		expect(okSub.status).toBe(201);
		expect(await okSub.json()).toMatchObject({ verdict: 'accepted', test: null });

		const repeatSub = await app.request(`/contests/${started.id}/problems/1/submit`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ code: 'print(42)' }),
		});
		expect(repeatSub.status).toBe(409);
		expect(await repeatSub.json()).toMatchObject({ error: { code: 'solved' } });

		// Advance clock past the 90-minute contest end and verify GET /contests reflects score and exposes editorial afterward.
		now = new Date('2026-11-20T13:31:00.000Z');
		const listRes = await app.request('/contests');
		expect(listRes.status).toBe(200);
		expect(await listRes.json()).toMatchObject({
			active: null,
			items: [{ id: started.id, score: 3, solved: 1, total: 2 }],
		});
		const afterEnd = await app.request(`/contests/${started.id}/problems/1`);
		expect(await afterEnd.json()).toMatchObject({ solved: true, editorial: EDITORIAL });
	});

	it('persists opt-in olympiad contests with difficulty olympiad and 8 points and exposes them read-only to parent', async () => {
		let now = new Date('2026-11-21T12:00:00.000Z');
		const runner = {
			run: vi.fn(async () => ({
				results: [{ output: '1', stdout: '', error: null, ms: 2 }],
			})),
			check: vi.fn(async () => ({ results: [{ ok: true }] })),
		} as unknown as RunnerClient;
		const studentApp = makeApp(makeCtx(schemaDb.db, runner, () => now), 'student');
		const parentApp = makeApp(makeCtx(schemaDb.db, runner, () => now), 'parent');

		const startRes = await studentApp.request('/contests', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				problems: [
					{ slug: 'cf-101-a', topic: 'Math' },
					{ slug: 'cf-105-d', topic: 'Meet-in-the-Middle' },
				],
				olympiad: true,
			}),
		});
		expect(startRes.status).toBe(201);
		const started = (await startRes.json()) as {
			id: string;
			problems: { position: number; difficulty: string; points: number }[];
		};
		expect(started.problems).toMatchObject([
			{ position: 1, difficulty: 'easy', points: 3 },
			{ position: 2, difficulty: 'olympiad', points: 8 },
		]);

		now = new Date('2026-11-21T12:20:00.000Z');
		const subRes = await studentApp.request(`/contests/${started.id}/problems/2/submit`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ code: 'print(1)' }),
		});
		expect(subRes.status).toBe(201);
		expect(await subRes.json()).toMatchObject({ verdict: 'accepted' });

		now = new Date('2026-11-21T13:31:00.000Z');
		const parentDetail = await parentApp.request(`/contests/${started.id}`);
		expect(parentDetail.status).toBe(200);
		expect(await parentDetail.json()).toMatchObject({
			score: 8,
			solved: 1,
			total: 2,
			problems: [
				{ position: 1, difficulty: 'easy', points: 3, solved: false },
				{ position: 2, difficulty: 'olympiad', points: 8, solved: true, rating: 1600 },
			],
		});
	});
});
