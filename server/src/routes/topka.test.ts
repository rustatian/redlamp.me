import { Hono } from 'hono';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Role, SessionUser } from '../../../shared/leetcode.ts';
import { registerTutorRoutes } from '../ai/tutor.ts';
import { loadContentStore, resolveContentDir } from '../content.ts';
import type { AppContext, AppEnv, ContentStore, RunnerClient } from '../context.ts';
import { HttpError } from '../errors.ts';
import { registerAttemptsRoutes } from './attempts.ts';
import { registerGameRoutes } from './game.ts';
import { registerPolenoRoutes } from './poleno.ts';
import { registerProblemsRoutes } from './problems.ts';
import { registerQuizRoutes } from './quiz.ts';
import { registerSetsRoutes } from './sets.ts';
import { registerSubmissionRoutes } from './submissions.ts';
import { registerTestRoutes } from './tests.ts';
import { registerTodayRoutes } from './today.ts';
import { createTestSchemaDb, TEST_DB_URL, type TestSchemaDb } from './test-helpers.ts';

let sharedContent: ContentStore | undefined;
function getContent(): ContentStore {
	sharedContent ??= loadContentStore(resolveContentDir());
	return sharedContent;
}

function makeRunner(): RunnerClient {
	return {
		run: vi.fn(async req => ({
			results: req.inputs.map(() => ({ output: '[6, 36, 3, 3]', stdout: '', error: null, ms: 2 })),
		})),
		referenceEval: vi.fn(async req => ({
			results: req.inputs.map(() => ({ expected: '[6, 36, 3, 3]', validationError: null, error: null })),
		})),
		referenceGenerate: vi.fn(async () => ({
			cases: [{ input: '[12, 18]', expected: '[6, 36, 3, 3]' }],
		})),
		check: vi.fn(async req => ({
			results: req.items.map(() => ({ ok: true })),
		})),
		lint: vi.fn(async () => ({ diagnostics: [] })),
		format: vi.fn(async req => ({ code: req.code, line: null })),
		complete: vi.fn(async () => ({ names: [] })),
	};
}

function makeApp(ctx: AppContext, role: Role = 'student') {
	const app = new Hono<AppEnv>();
	app.onError((err, c) => {
		if (err instanceof HttpError) {
			if (err.allow) c.header('Allow', err.allow);
			return c.json({ error: { code: err.code, message: err.message } }, err.status as 400);
		}
		return c.json({ error: { code: 'unavailable', message: String(err) } }, 503);
	});
	const user: SessionUser = { role, username: role === 'parent' ? 'dad' : 'kid' };
	app.use('*', async (c, next) => {
		c.set('ctx', ctx);
		c.set('user', user);
		await next();
	});
	registerPolenoRoutes(app);
	registerSetsRoutes(app);
	registerQuizRoutes(app);
	registerProblemsRoutes(app);
	registerAttemptsRoutes(app);
	registerSubmissionRoutes(app);
	registerTestRoutes(app);
	registerGameRoutes(app);
	registerTodayRoutes(app);
	registerTutorRoutes(app);
	return app;
}

describe('topka content store', () => {
	it('keeps topka sets, decks, and problems disjoint from main learning sets', () => {
		const content = getContent();
		expect(content.topkaSets.length).toBeGreaterThanOrEqual(1);
		const setSlugs = new Set(content.sets.map(s => s.slug));
		const deckSlugs = new Set(content.decks.map(d => d.slug));
		for (const ts of content.topkaSets) {
			expect(setSlugs.has(ts.slug)).toBe(false);
		}
		for (const td of content.topkaDecks) {
			expect(deckSlugs.has(td.slug)).toBe(false);
			expect(td.chapter.track).toBe('topka');
		}
		expect(content.getTopkaSet('olympiad-number-theory')?.chapters.length).toBe(3);
		expect(content.getSet('olympiad-number-theory')).toBeUndefined();
		expect(content.isTopkaProblem('topka-gcd-factor-practice')).toBe(true);
		expect(content.isTopkaProblem('dsu-basics-practice')).toBe(false);
		expect(content.getChaptersOf('topka-gcd-factor-practice')[0]).toMatchObject({
			set: 'olympiad-number-theory',
			number: 1,
			track: 'topka',
		});
	});
});

describe.skipIf(!TEST_DB_URL)('topka routes and strict XP/Today isolation', () => {
	let schemaDb: TestSchemaDb;

	beforeEach(async () => {
		schemaDb = await createTestSchemaDb();
	});

	afterEach(async () => {
		await schemaDb.cleanup();
	});

	it('serves topka list, detail with live polenoTasks status, lessons, and tutor threads', async () => {
		const content = getContent();
		const runner = makeRunner();
		const ctx: AppContext = {
			db: schemaDb.db,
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
			now: () => new Date('2026-12-30T10:00:00.000Z'),
			randomInt: () => 0,
		};
		const app = makeApp(ctx, 'student');

		// 405 allowlists.
		for (const url of ['/poleno/topka', '/poleno/topka/olympiad-number-theory', '/poleno/topka/olympiad-number-theory/lesson/1']) {
			const res = await app.request(url, { method: 'POST' });
			expect({ url, status: res.status, allow: res.headers.get('allow') }).toEqual({
				url,
				status: 405,
				allow: 'GET',
			});
		}

		// Record a Poleno submission for ro25-2a and verify Topka detail reflects solved status.
		const subRes = await app.request('/poleno/ro25-2a/submit', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ code: 'print(1)' }),
		});
		expect(subRes.status).toBe(201);

		const listRes = await app.request('/poleno/topka');
		expect(listRes.status).toBe(200);
		const listBody = (await listRes.json()) as { sets: { slug: string }[]; decks: { slug: string }[] };
		expect(listBody.sets.map(s => s.slug)).toContain('olympiad-number-theory');
		expect(listBody.decks.map(d => d.slug)).toContain('olympiad-number-theory-1');

		const detailRes = await app.request('/poleno/topka/olympiad-number-theory');
		expect(detailRes.status).toBe(200);
		const detail = (await detailRes.json()) as {
			chapters: { number: number; prerequisites: { track?: string }[]; polenoTasks: { slug: string; solved: boolean }[] }[];
		};
		expect(detail.chapters[0].polenoTasks.find(p => p.slug === 'ro25-2a')?.solved).toBe(true);
		expect(detail.chapters[2].prerequisites[0]).toMatchObject({ set: 'olympiad-number-theory', number: 1, track: 'topka' });

		const lessonRes = await app.request('/poleno/topka/olympiad-number-theory/lesson/1');
		expect(lessonRes.status).toBe(200);
		expect((await lessonRes.json()) as { html: string; figures: unknown[] }).toMatchObject({
			html: expect.stringContaining('GCD'),
			figures: expect.any(Array),
		});

		// Main /sets must not expose topka sets.
		expect((await app.request('/sets/olympiad-number-theory')).status).toBe(404);
		expect((await app.request('/sets/olympiad-number-theory/lesson/1')).status).toBe(404);

		// Tutor thread resolves topka set id through kind='set'.
		const tutorRes = await app.request('/tutor/messages?kind=set&id=olympiad-number-theory');
		expect(tutorRes.status).toBe(200);
	});

	it('judges topka trainer, passes topka quiz, and guarantees zero XP, badge, /quiz, and /today leakage', async () => {
		const content = getContent();
		const runner = makeRunner();
		const ctx: AppContext = {
			db: schemaDb.db,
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
			now: () => new Date('2026-12-30T10:00:00.000Z'),
			randomInt: () => 0,
		};
		const app = makeApp(ctx, 'student');

		// 1. Add topka custom trainer problem with url=null.
		const createRes = await app.request('/problems', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				url: null,
				slug: 'topka-gcd-factor-practice',
				number: null,
				title: 'Тренажёр: допиши GCD и разложение на простые',
				difficulty: 'easy',
				topics: ['Number Theory', 'Math'],
				summary: 'Практика GCD',
			}),
		});
		expect(createRes.status).toBe(201);
		const problem = (await createRes.json()) as { id: string; slug: string; version: number };

		// Verify statement, tests, expected answers, and chapter link work for Topka problems.
		expect((await app.request(`/problems/${problem.id}/statement`)).status).toBe(200);
		const expectedRes = await app.request(`/problems/${problem.id}/tests/expected`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ inputs: ['[12, 18]'] }),
		});
		expect(expectedRes.status).toBe(200);
		expect(await expectedRes.json()).toEqual({ expected: [{ value: '[6, 36, 3, 3]' }] });
		const setsLinkRes = await app.request(`/problems/${problem.id}/sets`);
		expect(setsLinkRes.status).toBe(200);
		expect((await setsLinkRes.json()) as { chapters: { track?: string }[] }).toMatchObject({
			chapters: [{ set: 'olympiad-number-theory', number: 1, track: 'topka' }],
		});

		// Verify Topka tutor thread works on problem.
		expect((await app.request(`/tutor/messages?kind=problem&id=${problem.id}`)).status).toBe(200);

		// Create draft attempt, record a passing first-try run, then judge.
		const attRes = await app.request(`/problems/${problem.id}/attempts`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({}),
		});
		expect(attRes.status).toBe(201);
		const attempt = (await attRes.json()) as { id: string; version: number };

		const runRes = await app.request(`/problems/${problem.id}/runs`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				attemptId: attempt.id,
				approachId: crypto.randomUUID(),
				codeHash: 'a'.repeat(64),
				passed: 5,
				total: 5,
				runOn: '2026-12-30',
			}),
		});
		expect(runRes.status).toBe(201);

		const judgeRes = await app.request(`/problems/${problem.id}/judge`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ attemptId: attempt.id, version: attempt.version, code: 'ok()' }),
		});
		expect(judgeRes.status).toBe(200);
		expect(await judgeRes.json()).toMatchObject({ verdict: 'accepted' });

		// Upgrade accepted Topka problem to hard to verify first-hard badge guard.
		const patchRes = await app.request(`/problems/${problem.id}`, {
			method: 'PATCH',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				version: problem.version,
				url: null,
				number: null,
				title: 'Тренажёр: допиши GCD и разложение на простые',
				difficulty: 'hard',
				topics: ['Number Theory', 'Math'],
				summary: 'Практика GCD',
			}),
		});
		expect(patchRes.status).toBe(200);

		// 2. Complete Topka chapter 1 quiz with all right answers.
		const deck = content.getDeck('olympiad-number-theory-1');
		if (!deck) throw new Error('expected topka deck olympiad-number-theory-1');
		const quizListRes = await app.request('/quiz');
		expect(quizListRes.status).toBe(200);
		const mainDecks = (await quizListRes.json()) as { slug: string }[];
		expect(mainDecks.some(d => d.slug === deck.slug)).toBe(false);

		const roundRes = await app.request(`/quiz/${deck.slug}`);
		expect(roundRes.status).toBe(200);
		expect((await roundRes.json()) as { chapter: { track?: string } }).toMatchObject({
			chapter: { set: 'olympiad-number-theory', number: 1, track: 'topka' },
		});

		for (const card of deck.cards) {
			const ansRes = await app.request(`/quiz/${deck.slug}/answer`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ cardId: card.id, answer: card.answer }),
			});
			expect([200, 201]).toContain(ansRes.status);
		}

		// 3. Assert strict isolation across /game and /today.
		const gameRes = await app.request('/game');
		expect(gameRes.status).toBe(200);
		const game = (await gameRes.json()) as { xp: number; level: number; badges: { id: string; earned: boolean }[] };
		expect(game.xp).toBe(0);
		expect(game.level).toBe(1);
		expect(game.badges.filter(b => b.earned)).toEqual([]);

		const badgesDb = await schemaDb.db.query<{ id: string }>('SELECT id FROM earned_badges');
		expect(badgesDb.rows).toEqual([]);

		const todayRes = await app.request('/today?today=2026-12-30');
		expect(todayRes.status).toBe(200);
		const today = (await todayRes.json()) as {
			dashboard: { counts: { recorded: number; solved: number }; recallPicks: { slug: string }[] };
			sets: { slug: string }[];
			decks: { slug: string }[];
			game: { xp: number };
		};
		expect(today.game.xp).toBe(0);
		expect(today.dashboard.counts.recorded).toBe(0);
		expect(today.dashboard.counts.solved).toBe(0);
		expect(today.dashboard.recallPicks.some(p => p.slug.startsWith('topka-'))).toBe(false);
		expect(today.sets.some(s => s.slug === 'olympiad-number-theory')).toBe(false);
		expect(today.decks.some(d => d.slug.startsWith('olympiad-number-theory-'))).toBe(false);
	});
});
