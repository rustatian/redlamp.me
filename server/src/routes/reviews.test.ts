import crypto from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { QueryResult, QueryResultRow } from 'pg';
import type { Dashboard, Distribution, Game, Page, Problem, Revision } from '../../../shared/leetcode.ts';
import type { QueryExecutor } from '../context.ts';
import { loadContentStore, resolveContentDir } from '../content.ts';
import { addCalendarDays, BADGE_IDS, recallPicks, spreadDays } from './reviews.ts';
import type { TodayResponse } from './reviews.ts';
import { createTestContentStore, createTestHarness, createTestSchemaDb, readError, TEST_DB_URL } from './test-helpers.ts';
import type { TestSchemaDb, TestSetInput } from './test-helpers.ts';

let cachedRealStore: ReturnType<typeof loadContentStore> | null = null;
function getRealContentStore() {
	cachedRealStore ??= loadContentStore(resolveContentDir());
	return cachedRealStore;
}

describe('reviews pure date and spread helpers', () => {
	it('adds calendar days across month, leap-day, and year boundaries', () => {
		expect(addCalendarDays('2026-01-31', 1)).toBe('2026-02-01');
		expect(addCalendarDays('2028-02-28', 1)).toBe('2028-02-29');
		expect(addCalendarDays('2026-12-29', 7)).toBe('2027-01-05');
		expect(addCalendarDays('2026-03-07', 3)).toBe('2026-03-10');
	});

	it('spreads problems across [today+1, today+30] while keeping in-window dates', () => {
		const first = () => 0;
		const last = (count: number) => count - 1;
		expect(
			Object.fromEntries(spreadDays('2026-10-07', [{ id: 'p0', nextReviewDate: null, progressVersion: 1 }], first)),
		).toEqual({ p0: '2026-10-08' });
		expect(
			Object.fromEntries(spreadDays('2026-10-07', [{ id: 'p0', nextReviewDate: null, progressVersion: 1 }], last)),
		).toEqual({ p0: '2026-11-06' });
		expect(
			Object.fromEntries(
				spreadDays(
					'2026-10-07',
					[
						{ id: 'kept', nextReviewDate: '2026-10-08', progressVersion: 1 },
						{ id: 'new', nextReviewDate: null, progressVersion: 1 },
					],
					first,
				),
			),
		).toEqual({ new: '2026-10-09' });
		expect(
			Object.fromEntries(
				spreadDays('2026-10-07', [{ id: 'today', nextReviewDate: '2026-10-07', progressVersion: 1 }], first),
			),
		).toEqual({ today: '2026-10-08' });
	});

	it('enforces method allowlists and student-only access on POST /visit', async () => {
		const h = createTestHarness();
		const parentVisit = await h.req('/visit', { method: 'POST', role: 'parent' });
		expect(parentVisit.status).toBe(403);
		expect((await readError(parentVisit)).code).toBe('forbidden');

		const getVisit = await h.req('/visit', { method: 'GET' });
		expect(getVisit.status).toBe(405);
		expect(getVisit.headers.get('allow')).toBe('POST');

		const badDashboard = await h.req('/dashboard?today=2026-02-30');
		expect(badDashboard.status).toBe(400);

		const badToday = await h.req('/today?today=');
		expect(badToday.status).toBe(400);
	});

	it('derives dynamic set-diverse recallPicks without statement or tests leakage across in-memory sets', async () => {
		const mkSet = (slug: string, taskSlugs: string[]): TestSetInput => ({
			slug,
			title: slug,
			chapters: [
				{
					title: 'Ch 1',
					summary: 'Summary',
					tasks: taskSlugs.map((taskSlug, idx) => ({
						slug: taskSlug,
						number: idx + 1,
						title: taskSlug,
						difficulty: 'medium',
						topics: ['Array'],
						note: 'Note.',
						statement: '<p>Full statement.</p>',
					})),
				},
			],
		});
		const store = createTestContentStore([
			mkSet('complexity', []),
			mkSet('two-pointers', ['tp-1', 'tp-2']),
			mkSet('binary-search', ['bs-1']),
			mkSet('trees', ['tr-1']),
			mkSet('range-queries', ['rq-1']),
			mkSet('graphs', ['gr-1', 'gr-2']),
		]);
		const slugToSet = new Map<string, string>();
		for (const set of store.sets) {
			for (const ch of set.chapters) {
				for (const task of ch.tasks) slugToSet.set(task.slug, set.slug);
			}
		}
		const emptyExecutor: QueryExecutor = {
			query: async <T extends QueryResultRow = QueryResultRow>() => ({ rows: [], rowCount: 0 } as unknown as QueryResult<T>),
		};
		const h = createTestHarness({ content: store });
		const picks = await recallPicks(h.ctx, emptyExecutor, '2026-10-11');
		expect(picks).toHaveLength(5);
		expect([...new Set(picks.map(p => slugToSet.get(p.slug)))].sort()).toEqual([
			'binary-search',
			'graphs',
			'range-queries',
			'trees',
			'two-pointers',
		]);
		for (const pick of picks) {
			expect('statement' in pick).toBe(false);
			expect('tests' in pick).toBe(false);
		}

		// Two-set store fills all 5 slots via multi-pass round-robin.
		const twoSetStore = createTestContentStore([
			mkSet('two-pointers', ['tp-1', 'tp-2']),
			mkSet('graphs', ['gr-1', 'gr-2', 'gr-3', 'gr-4']),
		]);
		const twoSetHarness = createTestHarness({ content: twoSetStore });
		const rrPicks = await recallPicks(twoSetHarness.ctx, emptyExecutor, '2026-10-11');
		expect(rrPicks).toHaveLength(5);
		expect(rrPicks.filter(p => p.slug.startsWith('tp-'))).toHaveLength(2);
		expect(rrPicks.filter(p => p.slug.startsWith('gr-'))).toHaveLength(3);
	});

	it('ranks library recallPicks by priority, same-date independent tie-breaking, and truncates at 5', async () => {
		const rows = [
			{ id: '00000000-0000-4000-8000-000000000001', slug: 'p-skip', understanding: 'needs_practice', last_activity: null, skip: true },
			{ id: '00000000-0000-4000-8000-000000000002', slug: 'p-ind-b', understanding: 'independent', last_activity: '2026-09-01', skip: false },
			{ id: '00000000-0000-4000-8000-000000000003', slug: 'p-ind-a', understanding: 'independent', last_activity: '2026-09-01', skip: false },
			{ id: '00000000-0000-4000-8000-000000000004', slug: 'p-ind-old', understanding: 'independent', last_activity: '2026-08-01', skip: false },
			{ id: '00000000-0000-4000-8000-000000000005', slug: 'p-help', understanding: 'with_help', last_activity: null, skip: false },
			{ id: '00000000-0000-4000-8000-000000000006', slug: 'p-practice', understanding: 'needs_practice', last_activity: null, skip: false },
			{ id: '00000000-0000-4000-8000-000000000007', slug: 'p-ind-new', understanding: 'independent', last_activity: '2026-10-05', skip: false },
		];
		let detailLookupIds: string[] = [];
		const stubExecutor: QueryExecutor = {
			query: async <T extends QueryResultRow = QueryResultRow>(sql: string, values?: unknown[]) => {
				if (sql.includes('WHERE id = ANY')) {
					const ids = (values?.[0] as string[]) ?? [];
					detailLookupIds = ids;
					const details = rows
						.filter(r => ids.includes(r.id))
						.map(r => ({
							id: r.id,
							slug: r.slug,
							number: null,
							title: r.slug,
							difficulty: 'medium',
							topics: ['HashTable'],
							summary: 'Note.',
						}));
					return { rows: details, rowCount: details.length } as unknown as QueryResult<T>;
				}
				return { rows, rowCount: rows.length } as unknown as QueryResult<T>;
			},
		};
		const h = createTestHarness();
		const day1 = await recallPicks(h.ctx, stubExecutor, '2026-10-11');
		const day1Again = await recallPicks(h.ctx, stubExecutor, '2026-10-11');
		expect(day1.map(p => p.slug)).toEqual(day1Again.map(p => p.slug));
		expect(day1).toHaveLength(5);
		expect(detailLookupIds).toHaveLength(5);
		expect(day1.slice(0, 3).map(p => p.slug)).toEqual(['p-practice', 'p-help', 'p-ind-old']);
		expect([...day1.slice(3).map(p => p.slug)].sort()).toEqual(['p-ind-a', 'p-ind-b']);
		expect(day1.every(p => p.problemId !== null)).toBe(true);
		expect(day1[0].topics).toEqual(['Hash Table']);

		// Same-date independent tie-breaking changes deterministically across days.
		const tieOrders = new Set<string>();
		for (let d = 1; d <= 10; d++) {
			const res = await recallPicks(h.ctx, stubExecutor, addCalendarDays('2026-10-01', d));
			tieOrders.add(res.slice(3).map(p => p.slug).join(','));
		}
		expect(tieOrders.size).toBe(2);
	});

	it('covers every task-bearing set in the live content store including graphs without hardcoded slugs', async () => {
		const realStore = getRealContentStore();
		const slugToSet = new Map<string, string>();
		const setsWithTasks = new Set<string>();
		for (const set of realStore.sets) {
			for (const ch of set.chapters) {
				for (const task of ch.tasks) {
					slugToSet.set(task.slug, set.slug);
					setsWithTasks.add(set.slug);
				}
			}
		}
		expect(setsWithTasks.size).toBeGreaterThanOrEqual(5);
		expect(setsWithTasks.has('graphs')).toBe(true);

		const emptyExecutor: QueryExecutor = {
			query: async <T extends QueryResultRow = QueryResultRow>() => ({ rows: [], rowCount: 0 } as unknown as QueryResult<T>),
		};
		const h = createTestHarness({ content: realStore });
		const singleDay = await recallPicks(h.ctx, emptyExecutor, '2026-10-11');
		expect(singleDay).toHaveLength(5);
		expect(new Set(singleDay.map(p => slugToSet.get(p.slug))).size).toBe(5);
		for (const pick of singleDay) {
			expect('statement' in pick).toBe(false);
			expect('tests' in pick).toBe(false);
		}

		// Deterministically verify every task-bearing set (including graphs) is reachable when other sets are skipped.
		const allSlugs = [...slugToSet.keys()];
		for (const targetSet of setsWithTasks) {
			const skippedRows = allSlugs
				.filter(slug => slugToSet.get(slug) !== targetSet)
				.map((slug, idx) => ({
					id: `00000000-0000-4000-8000-${String(idx).padStart(12, '0')}`,
					slug,
					understanding: 'independent',
					last_activity: null,
					skip: true,
				}));
			const filteredExecutor: QueryExecutor = {
				query: async <T extends QueryResultRow = QueryResultRow>() =>
					({ rows: skippedRows, rowCount: skippedRows.length } as unknown as QueryResult<T>),
			};
			const picks = await recallPicks(h.ctx, filteredExecutor, '2026-10-11');
			expect(picks.length, `set ${targetSet}`).toBeGreaterThan(0);
			expect(picks.every(p => slugToSet.get(p.slug) === targetSet), `set ${targetSet}`).toBe(true);
		}
	});
});

describe.skipIf(!TEST_DB_URL)('reviews, dashboard, today, game, visit, and recallPicks Postgres integration', () => {
	let schemaDb: TestSchemaDb;

	beforeEach(async () => {
		schemaDb = await createTestSchemaDb();
	});

	afterEach(async () => {
		await schemaDb.cleanup();
	});

	async function seedProblem(
		slug: string,
		opts: {
			title?: string;
			difficulty?: string;
			topics?: string[];
			understanding?: string;
			due?: string | null;
			archived?: boolean;
			updatedAt?: string;
			attempt?: { state: string; acceptance: string; understanding: string; savedAt?: string | null };
		} = {},
	): Promise<string> {
		const id = crypto.randomUUID();
		await schemaDb.db.query(
			`INSERT INTO problems (id, slug, title, difficulty, topics, summary, search_text, understanding, next_review_date, archived_at, created_at, updated_at)
			 VALUES ($1, $2, $3, $4, $5, 'Summary', '', $6, $7, $8, 'now', $9)`,
			[
				id,
				slug,
				opts.title ?? slug,
				opts.difficulty ?? 'medium',
				opts.topics ?? [],
				opts.understanding ?? 'needs_practice',
				opts.due ?? null,
				opts.archived ? 'now' : null,
				opts.updatedAt ?? 'now',
			],
		);
		if (opts.attempt) {
			await schemaDb.db.query(
				`INSERT INTO attempts (id, problem_id, state, document, search_text, acceptance, understanding, saved_at, created_at, updated_at)
				 VALUES ($1, $2, $3, '{}', '', $4, $5, $6, 'now', 'now')`,
				[
					crypto.randomUUID(),
					id,
					opts.attempt.state,
					opts.attempt.acceptance,
					opts.attempt.understanding,
					opts.attempt.savedAt ?? null,
				],
			);
		}
		return id;
	}

	it('keeps GET /game strictly read-only, counts legacy card_answers XP, and records visits only via POST /visit', async () => {
		const fixedNow = new Date('2026-10-10T12:00:00.000Z');
		const h = createTestHarness({ db: schemaDb.db, now: () => fixedNow });

		// Seed 6 prior visit days (2026-10-04 .. 2026-10-09), 50 legacy card_answers, and 1 accepted hard CF problem.
		for (let d = 4; d <= 9; d++) {
			await schemaDb.db.query('INSERT INTO visits (day) VALUES ($1)', [`2026-10-0${String(d)}`]);
		}
		for (let i = 0; i < 50; i++) {
			const day = addCalendarDays('2026-01-01', i);
			await schemaDb.db.query(
				"INSERT INTO card_answers (id, card_id, correct, interval_days, answered_on, next_date, created_at) VALUES ($1, 'pc1-c1', true, 3, $2, $2, 'now')",
				[crypto.randomUUID(), day],
			);
		}
		await seedProblem('cf-1538-c', {
			difficulty: 'hard',
			attempt: { state: 'saved', acceptance: 'accepted', understanding: 'independent', savedAt: '2026-10-10T10:00:00.000Z' },
		});

		// GET /game returns computed XP (40 hard + 10 independent + 100 cards = 150) and earned badges WITHOUT writing DB!
		const gameRes = await h.req('/game');
		expect(gameRes.status).toBe(200);
		const game = (await gameRes.json()) as Game;
		expect(game.xp).toBe(150);
		expect(game.level).toBe(2);
		expect(game.levelXp).toBe(100);
		expect(game.nextLevelXp).toBe(300);
		expect(game.badges.map(b => b.id)).toEqual([...BADGE_IDS]);
		const earnedIds = game.badges.filter(b => b.earned).map(b => b.id);
		expect(earnedIds).toEqual(['first-accept', 'first-hard', 'fifty-cards', 'first-codeforces']);

		// Verify strictly zero DB writes from GET /game.
		expect((await schemaDb.db.query('SELECT id FROM earned_badges')).rows).toHaveLength(0);
		expect((await schemaDb.db.query('SELECT day FROM visits')).rows).toHaveLength(6);

		// Student POST /visit records today (7th consecutive day), unlocks week-no-miss, and persists earned_badges.
		const visit1 = await h.req('/visit', { method: 'POST' });
		expect(visit1.status).toBe(200);
		const visitedGame = (await visit1.json()) as Game;
		expect(visitedGame.badges.find(b => b.id === 'week-no-miss')?.earned).toBe(true);
		const persistedBadges = (await schemaDb.db.query<{ id: string }>('SELECT id FROM earned_badges ORDER BY id')).rows.map(
			r => r.id,
		);
		expect(persistedBadges).toContain('week-no-miss');
		expect(persistedBadges).toContain('fifty-cards');
		expect(persistedBadges).not.toContain('level-five');

		// Repeat POST /visit on same UTC day returns 204 No Content.
		const visit2 = await h.req('/visit', { method: 'POST' });
		expect(visit2.status).toBe(204);
	});

	it('serves unified GET /today combining dashboard, game, and active contest clock without writing DB', async () => {
		const fixedNow = new Date('2026-10-11T10:00:00.000Z');
		const h = createTestHarness({ db: schemaDb.db, now: () => fixedNow });
		await seedProblem('one', {
			topics: ['HashTable', 'Хеш-таблица'],
			understanding: 'independent',
			due: '2026-10-11',
			attempt: { state: 'saved', acceptance: 'accepted', understanding: 'independent' },
		});

		// Without active contest -> activeContest is null.
		const res1 = await h.req('/today?today=2026-10-11');
		expect(res1.status).toBe(200);
		const today1 = (await res1.json()) as TodayResponse;
		expect(today1.dashboard.counts).toEqual({ recorded: 1, solved: 1, independent: 1, dueReviews: 1 });
		expect(today1.dashboard.topics).toEqual([{ topic: 'Hash Table', solved: 1, independent: 1 }]);
		expect(today1.game.xp).toBe(30);
		expect(today1.activeContest).toBeNull();
		expect(today1.sets.map(s => s.slug)).toEqual(['complexity', 'permutations-and-combinations', 'two-pointers']);
		expect(today1.decks.map(d => d.slug)).toEqual([
			'complexity-1',
			'permutations-and-combinations-1',
			'permutations-and-combinations-2',
			'two-pointers-1',
		]);
		expect((await schemaDb.db.query('SELECT id FROM earned_badges')).rows).toHaveLength(0);

		// With active contest -> activeContest carries id, endsAt, and server now.
		const contestId = crypto.randomUUID();
		await schemaDb.db.query(
			"INSERT INTO contests (id, started_at, ends_at) VALUES ($1, '2026-10-11T09:30:00.000Z', '2026-10-11T11:00:00.000Z')",
			[contestId],
		);
		const res2 = await h.req('/today?today=2026-10-11');
		expect(res2.status).toBe(200);
		const today2 = (await res2.json()) as TodayResponse;
		expect(today2.activeContest).toEqual({
			id: contestId,
			endsAt: '2026-10-11T11:00:00.000Z',
			now: '2026-10-11T10:00:00.000Z',
		});
	});

	it('produces deterministic daily recallPicks and excludes due, archived, and reviewed-today problems', async () => {
		const h = createTestHarness({ db: schemaDb.db });
		const xorId = await seedProblem('sum-of-all-subset-xor-totals', { topics: ['Хеш-таблица', 'HashTable'] });
		await seedProblem('letter-case-permutation', { due: '2026-10-11' });
		await seedProblem('valid-palindrome', { archived: true });
		const phoneId = await seedProblem('letter-combinations-of-a-phone-number', {});
		await schemaDb.db.query(
			"INSERT INTO reviews (id, problem_id, result, note, reviewed_on, created_at) VALUES ($1, $2, 'with_help', '', '2026-10-11', 'now')",
			[crypto.randomUUID(), phoneId],
		);

		const d1 = (await (await h.req('/dashboard?today=2026-10-11')).json()) as Dashboard;
		const d2 = (await (await h.req('/dashboard?today=2026-10-11')).json()) as Dashboard;
		expect(d1.recallPicks.map(p => p.slug)).toEqual(d2.recallPicks.map(p => p.slug));
		// 1 eligible library problem (xorId) + 4 remaining unseen set tasks = 5 picks; due, archived set task, and reviewed-today are excluded.
		expect(d1.recallPicks).toHaveLength(5);
		expect(d1.recallPicks.map(p => p.slug)).not.toContain('letter-case-permutation');
		expect(d1.recallPicks.map(p => p.slug)).not.toContain('valid-palindrome');
		expect(d1.recallPicks.map(p => p.slug)).not.toContain('letter-combinations-of-a-phone-number');
		const xorPick = d1.recallPicks.find(p => p.slug === 'sum-of-all-subset-xor-totals');
		expect(xorPick?.problemId).toBe(xorId);
		expect(xorPick?.topics).toEqual(['Hash Table']);
	});

	it('prioritizes recallPicks with SQL greatest(review, attempt) last_activity, updated_at fallback, and 5-pick truncation', async () => {
		const h = createTestHarness({ db: schemaDb.db });
		await seedProblem('ind-newest', {
			understanding: 'independent',
			attempt: { state: 'saved', acceptance: 'accepted', understanding: 'independent', savedAt: '2026-10-10T12:00:00.000Z' },
		});
		const reviewedId = await seedProblem('ind-reviewed-newer', {
			understanding: 'independent',
			attempt: { state: 'saved', acceptance: 'accepted', understanding: 'independent', savedAt: '2026-07-01T12:00:00.000Z' },
		});
		await schemaDb.db.query(
			"INSERT INTO reviews (id, problem_id, result, note, reviewed_on, created_at) VALUES ($1, $2, 'independent', '', '2026-10-05', 'now')",
			[crypto.randomUUID(), reviewedId],
		);
		await seedProblem('ind-updated-fallback', {
			understanding: 'independent',
			updatedAt: '2026-09-01T12:00:00.000Z',
		});
		await seedProblem('ind-old-attempt', {
			understanding: 'independent',
			attempt: { state: 'saved', acceptance: 'accepted', understanding: 'independent', savedAt: '2026-08-01T12:00:00.000Z' },
		});
		await seedProblem('help-one', { understanding: 'with_help' });
		await seedProblem('practice-one', { understanding: 'needs_practice' });

		const d = (await (await h.req('/dashboard?today=2026-10-11')).json()) as Dashboard;
		expect(d.recallPicks).toHaveLength(5);
		expect(d.recallPicks.map(p => p.slug)).toEqual([
			'practice-one',
			'help-one',
			'ind-old-attempt',
			'ind-updated-fallback',
			'ind-reviewed-newer',
		]);
		expect(d.recallPicks.every(p => p.problemId !== null)).toBe(true);
	});

	it('records reviews with progressVersion locking, practice scheduling, and 30-day distribution', async () => {
		const h = createTestHarness({ db: schemaDb.db, randomInt: () => 0 });
		const id = await seedProblem('two-sum', {
			understanding: 'independent',
			due: '2026-10-07',
			attempt: { state: 'saved', acceptance: 'accepted', understanding: 'independent' },
		});

		// Parent cannot create a review (403).
		const parentRev = await h.req(`/problems/${id}/reviews`, {
			method: 'POST',
			role: 'parent',
			body: { version: 1, result: 'with_help', note: '', reviewedOn: '2026-10-07', nextReviewDate: '2026-10-10' },
		});
		expect(parentRev.status).toBe(403);

		// Student review succeeds (201) and increments progressVersion.
		const rev1 = await h.req(`/problems/${id}/reviews`, {
			method: 'POST',
			body: { version: 1, result: 'needs_practice', note: '  Missed invariant  ', reviewedOn: '2026-10-07', nextReviewDate: '2026-10-08' },
		});
		expect(rev1.status).toBe(201);
		const createdRev = (await rev1.json()) as Revision;
		expect(createdRev.note).toBe('Missed invariant');
		expect(createdRev.nextReviewDate).toBe('2026-10-08');

		// Stale progressVersion fails with 409 conflict.
		const revStale = await h.req(`/problems/${id}/reviews`, {
			method: 'POST',
			body: { version: 1, result: 'with_help', note: '', reviewedOn: '2026-10-07', nextReviewDate: null },
		});
		expect(revStale.status).toBe(409);
		expect((await readError(revStale)).code).toBe('conflict');

		// GET reviews returns paginated history.
		const revList = (await (await h.req(`/problems/${id}/reviews`)).json()) as Page<Revision>;
		expect(revList.items).toHaveLength(1);

		// Both roles can schedule practice in [today + 15, today + 45].
		const practice = await h.req(`/problems/${id}/practice`, {
			method: 'POST',
			role: 'parent',
			body: { today: '2026-10-07' },
		});
		expect(practice.status).toBe(200);
		expect(await practice.json()).toEqual({ nextReviewDate: '2026-10-22' });

		// Distribute moves out-of-window accepted problem into [today + 1, today + 30].
		await schemaDb.db.query("UPDATE problems SET next_review_date = '2026-10-07' WHERE id = $1", [id]);
		const distRes = await h.req('/reviews/distribute', {
			method: 'POST',
			role: 'parent',
			body: { today: '2026-10-07' },
		});
		expect(distRes.status).toBe(200);
		expect((await distRes.json()) as Distribution).toEqual({
			count: 1,
			from: '2026-10-08',
			to: '2026-10-08',
		});

		const updatedProb = (await (await h.req(`/problems/${id}`)).json()) as Problem;
		expect(updatedProb.nextReviewDate).toBe('2026-10-08');
	});

	it('persists ten-recalls and independent-five badges on review and computes failed-run cap and level-five cleanly', async () => {
		const h = createTestHarness({ db: schemaDb.db });
		for (let i = 0; i < 4; i++) {
			await seedProblem(`ind-${String(i)}`, {
				difficulty: 'easy',
				attempt: { state: 'saved', acceptance: 'accepted', understanding: 'independent' },
			});
		}
		const targetId = await seedProblem('target-recall', {
			difficulty: 'easy',
			attempt: { state: 'saved', acceptance: 'accepted', understanding: 'with_help' },
		});
		for (let d = 1; d <= 9; d++) {
			await schemaDb.db.query(
				"INSERT INTO reviews (id, problem_id, result, note, reviewed_on, created_at) VALUES ($1, $2, 'with_help', '', $3, 'now')",
				[crypto.randomUUID(), targetId, `2026-09-0${String(d)}`],
			);
		}
		const revRes = await h.req(`/problems/${targetId}/reviews`, {
			method: 'POST',
			body: { version: 1, result: 'independent', note: '', reviewedOn: '2026-09-10', nextReviewDate: null },
		});
		expect(revRes.status).toBe(201);
		const stored = (await schemaDb.db.query<{ id: string }>('SELECT id FROM earned_badges ORDER BY id')).rows.map(
			r => r.id,
		);
		expect(stored).toEqual(['first-accept', 'independent-five', 'ten-recalls']);

		// Four failed test runs on the same day cap XP deduction at 3 (-6 XP).
		const attemptId = crypto.randomUUID();
		await schemaDb.db.query(
			"INSERT INTO attempts (id, problem_id, state, document, search_text, acceptance, understanding, created_at, updated_at) VALUES ($1,$2,'draft','{}','','not_submitted','needs_practice','now','now')",
			[attemptId, targetId],
		);
		for (let i = 0; i < 4; i++) {
			await schemaDb.db.query(
				"INSERT INTO test_runs (id, problem_id, attempt_id, approach_id, code_hash, passed, total, run_on, created_at) VALUES ($1,$2,$3,'00000000-0000-4000-8000-000000000001','hash',4,5,'2026-10-01',$4)",
				[crypto.randomUUID(), targetId, attemptId, `2026-10-01T12:00:00.00${String(i)}Z`],
			);
		}
		const game = (await (await h.req('/game')).json()) as Game;
		// 5 easy accepted (50) + 5 independent (50) + 10 recalls (50) - 6 failed runs cap = 144 XP.
		expect(game.xp).toBe(144);
	});
});
