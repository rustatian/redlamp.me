import crypto from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Card, QuizAnswerResponse, QuizDeck, QuizRound } from '../../../shared/leetcode.ts';
import { createTestHarness, createTestSchemaDb, readError, TEST_DB_URL } from './test-helpers.ts';
import type { TestSchemaDb } from './test-helpers.ts';

describe('quiz role guards and routing without DB', () => {
	it('allows parent to read full cards, blocks student from /cards and parent from /answer', async () => {
		const h = createTestHarness();

		const parentCards = await h.req('/quiz/permutations-and-combinations-1/cards', { role: 'parent' });
		expect(parentCards.status).toBe(200);
		const cards = (await parentCards.json()) as Card[];
		expect(cards).toHaveLength(3);
		expect(cards[0].answer).toBe(1);

		const studentCards = await h.req('/quiz/permutations-and-combinations-1/cards', { role: 'student' });
		expect(studentCards.status).toBe(403);

		const parentAnswer = await h.req('/quiz/permutations-and-combinations-1/answer', {
			method: 'POST',
			role: 'parent',
			body: { cardId: 'pc1-choice', answer: 1 },
		});
		expect(parentAnswer.status).toBe(403);

		const unknownDeck = await h.req('/quiz/permutations-and-combinations');
		expect(unknownDeck.status).toBe(404);
		expect((await readError(unknownDeck)).code).toBe('not_found');

		const legacyBatch = await h.req('/quiz/permutations-and-combinations-1/attempts', {
			method: 'POST',
			body: { answers: {} },
		});
		expect(legacyBatch.status).toBe(404);
	});
});

describe.skipIf(!TEST_DB_URL)('quiz Postgres integration', () => {
	let schemaDb: TestSchemaDb;

	beforeEach(async () => {
		schemaDb = await createTestSchemaDb();
	});

	afterEach(async () => {
		await schemaDb.cleanup();
	});

	it('strips secrets on GET /quiz/:slug, persists quiz_rounds, returns immediate mistake catches, and enforces 1-hour cooldown', async () => {
		let currentTime = new Date('2026-10-10T12:00:00.000Z');
		const h = createTestHarness({ db: schemaDb.db, now: () => currentTime });

		// Initial GET strips answer/explain/mistake fields.
		const roundRes = await h.req('/quiz/permutations-and-combinations-1');
		expect(roundRes.status).toBe(200);
		const round = (await roundRes.json()) as QuizRound;
		expect(round.nextAt).toBeNull();
		expect(round.results).toEqual([]);
		for (const card of round.cards) {
			expect('answer' in card).toBe(false);
			expect('explain' in card).toBe(false);
			expect('optionExplains' in card).toBe(false);
			expect('commonMistakes' in card).toBe(false);
			expect('wrongHint' in card).toBe(false);
		}

		// Card 1: wrong choice returns mistake catch and 200 with attempt: null.
		const a1 = await h.req('/quiz/permutations-and-combinations-1/answer', {
			method: 'POST',
			body: { cardId: 'pc1-choice', answer: 0 },
		});
		expect(a1.status).toBe(200);
		expect((await a1.json()) as QuizAnswerResponse).toEqual({
			result: {
				cardId: 'pc1-choice',
				given: 0,
				correct: false,
				answer: '20',
				explain: 'Step by step to 20.',
				mistake: '10 is half.',
			},
			attempt: null,
		});

		// Duplicate answer to card 1 returns 409 conflict.
		const dup = await h.req('/quiz/permutations-and-combinations-1/answer', {
			method: 'POST',
			body: { cardId: 'pc1-choice', answer: 1 },
		});
		expect(dup.status).toBe(409);

		// Invalid answer types (string option index, unknown card, extra field) return 400.
		for (const badBody of [
			{ cardId: 'pc1-code', answer: '0' },
			{ cardId: 'pc1-code', answer: 5 },
			{ cardId: 'missing-card', answer: 0 },
			{ cardId: 'pc1-short', answer: '  ' },
			{ cardId: 'pc1-code', answer: 0, extra: true },
		]) {
			const bad = await h.req('/quiz/permutations-and-combinations-1/answer', {
				method: 'POST',
				body: badBody,
			});
			expect(bad.status).toBe(400);
		}

		// Inject stale entry in quiz_rounds and confirm GET resumes cleanly with only valid cards.
		await schemaDb.db.query(
			`UPDATE quiz_rounds SET answers = answers || '{"stale-card": 0}'::jsonb WHERE deck = 'permutations-and-combinations-1'`,
		);
		const resumed = (await (await h.req('/quiz/permutations-and-combinations-1')).json()) as QuizRound;
		expect(resumed.results).toHaveLength(1);
		expect(resumed.results[0].cardId).toBe('pc1-choice');

		// Card 2: right code answer omits mistake key.
		const a2 = await h.req('/quiz/permutations-and-combinations-1/answer', {
			method: 'POST',
			body: { cardId: 'pc1-code', answer: 0 },
		});
		expect(a2.status).toBe(200);
		const a2Body = (await a2.json()) as QuizAnswerResponse;
		expect(a2Body.result.correct).toBe(true);
		expect('mistake' in a2Body.result).toBe(false);

		// Card 3: wrong short answer matching commonMistakes completes attempt (1/3 -> failed, 201).
		const a3 = await h.req('/quiz/permutations-and-combinations-1/answer', {
			method: 'POST',
			body: { cardId: 'pc1-short', answer: ' 41 ' },
		});
		expect(a3.status).toBe(201);
		const a3Body = (await a3.json()) as QuizAnswerResponse;
		expect(a3Body.result).toEqual({
			cardId: 'pc1-short',
			given: '41',
			correct: false,
			answer: '42',
			explain: 'Step by step to 42.',
			mistake: 'Forgot +1.',
		});
		expect(a3Body.attempt).toMatchObject({
			correct: 1,
			total: 3,
			passed: false,
			nextAt: '2026-10-10T13:00:00.000Z',
		});
		expect(a3Body.attempt?.results).toHaveLength(3);
		expect((await schemaDb.db.query('SELECT deck FROM quiz_rounds')).rows).toHaveLength(0);

		// 59 minutes later: deck is still paused -> 429 quiz_paused with fields.nextAt.
		currentTime = new Date('2026-10-10T12:59:00.000Z');
		const paused = await h.req('/quiz/permutations-and-combinations-1/answer', {
			method: 'POST',
			body: { cardId: 'pc1-choice', answer: 1 },
		});
		expect(paused.status).toBe(429);
		const pausedErr = await readError(paused);
		expect(pausedErr.code).toBe('quiz_paused');
		expect(pausedErr.fields?.nextAt).toBe('2026-10-10T13:00:00.000Z');

		// 61 minutes later: cooldown expired; passing attempt (3/3) records pass and refreshes fifty-cards badge.
		for (let i = 0; i < 47; i++) {
			const day = `2026-01-${String((i % 28) + 1).padStart(2, '0')}`;
			const cardId = `old-card-${String(i)}`;
			await schemaDb.db.query(
				"INSERT INTO card_answers (id, card_id, correct, interval_days, answered_on, next_date, created_at) VALUES ($1, $2, true, 3, $3, $3, 'now')",
				[crypto.randomUUID(), cardId, day],
			);
		}
		currentTime = new Date('2026-10-10T13:01:00.000Z');
		expect((await h.req('/quiz/permutations-and-combinations-1/answer', { method: 'POST', body: { cardId: 'pc1-choice', answer: 1 } })).status).toBe(200);
		expect((await h.req('/quiz/permutations-and-combinations-1/answer', { method: 'POST', body: { cardId: 'pc1-code', answer: 0 } })).status).toBe(200);
		const passRes = await h.req('/quiz/permutations-and-combinations-1/answer', {
			method: 'POST',
			body: { cardId: 'pc1-short', answer: ' 42 ' },
		});
		expect(passRes.status).toBe(201);
		expect(((await passRes.json()) as QuizAnswerResponse).attempt?.passed).toBe(true);

		const badges = (await schemaDb.db.query<{ id: string }>('SELECT id FROM earned_badges')).rows.map(r => r.id);
		expect(badges).toEqual(['fifty-cards']);
	});

	it('breaks ties on best passed attempt by higher pass ratio', async () => {
		const h = createTestHarness({ db: schemaDb.db, now: () => new Date('2026-10-10T18:00:00.000Z') });
		await schemaDb.db.query(
			"INSERT INTO quiz_attempts (id, deck, correct, total, passed, created_at) VALUES ($1, 'permutations-and-combinations-1', 7, 8, true, '2026-10-10T10:00:00.000Z')",
			[crypto.randomUUID()],
		);
		await schemaDb.db.query(
			"INSERT INTO quiz_attempts (id, deck, correct, total, passed, created_at) VALUES ($1, 'permutations-and-combinations-1', 7, 7, true, '2026-10-10T11:00:00.000Z')",
			[crypto.randomUUID()],
		);
		const decks = (await (await h.req('/quiz')).json()) as QuizDeck[];
		const deck = decks.find(d => d.slug === 'permutations-and-combinations-1');
		expect(deck?.best).toBe(7);
		expect(deck?.bestTotal).toBe(7);
		expect(deck?.nextAt).toBeNull();
	});

	it('serializes concurrent submissions on the same card with advisory lock and falls back to wrongHint', async () => {
		const h = createTestHarness({ db: schemaDb.db, now: () => new Date('2026-10-10T12:00:00.000Z') });
		const [r1, r2] = await Promise.all([
			h.req('/quiz/permutations-and-combinations-1/answer', {
				method: 'POST',
				body: { cardId: 'pc1-choice', answer: 1 },
			}),
			h.req('/quiz/permutations-and-combinations-1/answer', {
				method: 'POST',
				body: { cardId: 'pc1-choice', answer: 1 },
			}),
		]);
		const statuses = [r1.status, r2.status].sort((a, b) => a - b);
		expect(statuses).toEqual([200, 409]);

		// Unpredictable short answer falls back to wrongHint.
		const shortRes = await h.req('/quiz/permutations-and-combinations-1/answer', {
			method: 'POST',
			body: { cardId: 'pc1-short', answer: '999' },
		});
		expect(shortRes.status).toBe(200);
		const body = (await shortRes.json()) as QuizAnswerResponse;
		expect(body.result.correct).toBe(false);
		expect(body.result.mistake).toBe('Recount all items.');
	});
});
