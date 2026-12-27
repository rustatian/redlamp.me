import crypto from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Figure, LearningSetDetails, LearningSetSummary } from '../../../shared/leetcode.ts';
import { createTestHarness, createTestSchemaDb, readError, TEST_DB_URL } from './test-helpers.ts';
import type { TestSchemaDb } from './test-helpers.ts';

describe('sets lesson and error checks without DB', () => {
	it('returns lesson HTML and figures and rejects missing sets or invalid chapter numbers', async () => {
		const h = createTestHarness();

		const lessonRes = await h.req('/sets/permutations-and-combinations/lesson/2');
		expect(lessonRes.status).toBe(200);
		const lesson = (await lessonRes.json()) as { html: string; figures: Figure[] };
		expect(lesson.html).toContain('Lesson 2');
		expect(lesson.figures).toHaveLength(1);
		expect(lesson.figures[0].id).toBe('fig-1');

		for (const badPath of [
			'/sets/missing-set/lesson/1',
			'/sets/permutations-and-combinations/lesson/0',
			'/sets/permutations-and-combinations/lesson/5',
			'/sets/permutations-and-combinations/lesson/x',
			'/sets/permutations-and-combinations/lesson',
		]) {
			const res = await h.req(badPath);
			expect(res.status).toBe(404);
			expect((await readError(res)).code).toBe('not_found');
		}

		const badMethod = await h.req('/sets', { method: 'POST', body: {} });
		expect(badMethod.status).toBe(405);
		expect(badMethod.headers.get('allow')).toBe('GET');
	});
});

describe.skipIf(!TEST_DB_URL)('sets Postgres integration', () => {
	let schemaDb: TestSchemaDb;

	beforeEach(async () => {
		schemaDb = await createTestSchemaDb();
	});

	afterEach(async () => {
		await schemaDb.cleanup();
	});

	it('returns set summaries with accepted counts and set details with chapter quizzes and task library state', async () => {
		const fixedNow = new Date('2026-10-10T12:00:00.000Z');
		const h = createTestHarness({ db: schemaDb.db, now: () => fixedNow });

		const subsetsId = crypto.randomUUID();
		await schemaDb.db.query(
			"INSERT INTO problems (id, slug, title, difficulty, topics, summary, search_text, created_at, updated_at) VALUES ($1, 'subsets', 'Subsets', 'medium', '{}', '', '', 'now', 'now')",
			[subsetsId],
		);
		await schemaDb.db.query(
			"INSERT INTO attempts (id, problem_id, state, document, search_text, acceptance, understanding, created_at, updated_at) VALUES ($1, $2, 'saved', '{}', '', 'accepted', 'independent', 'now', 'now')",
			[crypto.randomUUID(), subsetsId],
		);
		await schemaDb.db.query(
			"INSERT INTO quiz_attempts (id, deck, correct, total, passed, created_at) VALUES ($1, 'permutations-and-combinations-1', 3, 3, true, '2026-10-10T11:30:00.000Z')",
			[crypto.randomUUID()],
		);

		const listRes = await h.req('/sets');
		expect(listRes.status).toBe(200);
		const summaries = (await listRes.json()) as LearningSetSummary[];
		const perm = summaries.find(s => s.slug === 'permutations-and-combinations');
		expect(perm).toMatchObject({
			slug: 'permutations-and-combinations',
			chapterCount: 2,
			taskCount: 2,
			acceptedCount: 1,
		});

		const detailsRes = await h.req('/sets/permutations-and-combinations');
		expect(detailsRes.status).toBe(200);
		const details = (await detailsRes.json()) as LearningSetDetails;
		expect(details.chapters[0].prerequisites).toEqual([
			{
				set: 'complexity',
				setTitle: 'Как понять O(n): время и память',
				number: 1,
				title: 'Как понять O(n): время и память',
			},
		]);
		expect(details.chapters[0].quiz).toMatchObject({
			slug: 'permutations-and-combinations-1',
			best: 3,
			bestTotal: 3,
			nextAt: '2026-10-10T12:30:00.000Z',
		});
		expect(details.chapters[1].tasks[0]).toMatchObject({
			slug: 'subsets',
			label: 'LeetCode 78',
			problemId: subsetsId,
			accepted: true,
		});
	});

	it('manages problem set links for parent only and reports containing chapters', async () => {
		const h = createTestHarness({ db: schemaDb.db });
		const subsetsId = crypto.randomUUID();
		await schemaDb.db.query(
			"INSERT INTO problems (id, slug, title, difficulty, topics, summary, search_text, created_at, updated_at) VALUES ($1, 'subsets', 'Subsets', 'medium', '{}', '', '', 'now', 'now')",
			[subsetsId],
		);

		// Student cannot link a set (403).
		const studentPut = await h.req(`/problems/${subsetsId}/sets/two-pointers`, {
			method: 'PUT',
			role: 'student',
		});
		expect(studentPut.status).toBe(403);

		// Parent linking unknown set gets 404.
		const unknownSet = await h.req(`/problems/${subsetsId}/sets/missing-set`, {
			method: 'PUT',
			role: 'parent',
		});
		expect(unknownSet.status).toBe(404);

		// Parent links and unlinks set cleanly (204).
		const putOk = await h.req(`/problems/${subsetsId}/sets/two-pointers`, {
			method: 'PUT',
			role: 'parent',
		});
		expect(putOk.status).toBe(204);

		const readRes = await h.req(`/problems/${subsetsId}/sets`);
		expect(readRes.status).toBe(200);
		expect(await readRes.json()).toEqual({
			chapters: [
				{
					set: 'permutations-and-combinations',
					setTitle: 'Permutations и Combinations',
					number: 2,
					title: 'Backtracking',
				},
			],
			sets: [{ slug: 'two-pointers', title: 'Two Pointers' }],
		});

		const delOk = await h.req(`/problems/${subsetsId}/sets/two-pointers`, {
			method: 'DELETE',
			role: 'parent',
		});
		expect(delOk.status).toBe(204);

		const readAfter = (await (await h.req(`/problems/${subsetsId}/sets`)).json()) as { sets: unknown[] };
		expect(readAfter.sets).toEqual([]);
	});
});
