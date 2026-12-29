import crypto from 'node:crypto';
import type { Context, Hono } from 'hono';
import { z } from 'zod';
import type {
	Card,
	QuizAnswerResponse,
	QuizAttempt,
	QuizCard,
	QuizCardResult,
	QuizDeck,
	QuizRound,
} from '../../../shared/leetcode.ts';
import type { AppContext, AppEnv, ContentDeck, QueryExecutor } from '../context.ts';
import { conflict, HttpError, invalidInput, notFound, requireRole } from '../errors.ts';
import { formatTs, readJsonBody } from '../http.ts';
import { refreshGame } from './game.ts';
import { methodNotAllowed } from './problems.ts';
import { squashSpaces } from './text-utils.ts';

const COOLDOWN_MS = 3_600_000;

const QuizAnswerBodySchema = z.strictObject({
	cardId: z.string().max(200).refine(value => value.trim().length > 0),
	answer: z.unknown(),
});

const ShortAnswerSchema = z.string().max(200).refine(value => value.trim().length > 0);
const StoredRoundAnswersSchema = z.record(z.string(), z.unknown());

interface DeckStateRow {
	deck: string;
	last: Date | string;
	correct: string | number | null;
	total: string | number | null;
}

/** Load all quiz decks with their best passed attempt and active 1-hour pause end time. */
export async function loadQuizDecks(ctx: AppContext, q: QueryExecutor): Promise<QuizDeck[]> {
	const res = await q.query<DeckStateRow>(`
		WITH latest AS (
			SELECT deck, max(created_at) AS last
			FROM quiz_attempts
			GROUP BY deck
		),
		best AS (
			SELECT DISTINCT ON (deck) deck, correct, total
			FROM quiz_attempts
			WHERE passed
			ORDER BY deck, correct DESC, (correct::double precision / total) DESC, created_at DESC
		)
		SELECT l.deck, l.last, b.correct, b.total
		FROM latest l
		LEFT JOIN best b ON b.deck = l.deck
	`);
	const states = new Map<string, DeckStateRow>();
	for (const row of res.rows) {
		states.set(row.deck, row);
	}
	const nowMs = ctx.now().getTime();
	return ctx.content.decks.map(deck => {
		const row = states.get(deck.slug);
		let best: number | null = null;
		let bestTotal: number | null = null;
		let nextAt: string | null = null;
		if (row) {
			best = row.correct === null ? null : Number(row.correct);
			bestTotal = row.total === null ? null : Number(row.total);
			const endMs = new Date(row.last).getTime() + COOLDOWN_MS;
			if (endMs > nowMs) {
				nextAt = formatTs(new Date(endMs));
			}
		}
		return {
			slug: deck.slug,
			title: deck.title,
			chapter: deck.chapter,
			cardCount: deck.cards.length,
			best,
			bestTotal,
			nextAt,
		};
	});
}

function normalizeShortAnswer(value: string): string {
	return squashSpaces(value.toLowerCase());
}

function gradeCard(card: Card, raw: unknown): QuizCardResult {
	if (card.type === 'short') {
		const parsed = ShortAnswerSchema.safeParse(raw);
		if (!parsed.success) {
			throw invalidInput('Проверь текстовые поля.');
		}
		const given = parsed.data;
		const norm = normalizeShortAnswer(given);
		const correct = norm === normalizeShortAnswer(card.answer);
		const mistake = !correct ? (card.commonMistakes?.[norm] || card.wrongHint || '') : '';
		return {
			cardId: card.id,
			given: given.trim(),
			correct,
			answer: card.answer,
			explain: card.explain,
			...(mistake ? { mistake } : {}),
		};
	}
	const parsed = z.number().int().min(0).max(card.options.length - 1).safeParse(raw);
	if (!parsed.success) {
		throw invalidInput('Проверь числовые поля.');
	}
	const given = parsed.data;
	const correct = given === card.answer;
	const mistake = !correct && card.optionExplains && given < card.optionExplains.length
		? card.optionExplains[given]
		: '';
	return {
		cardId: card.id,
		given,
		correct,
		answer: card.options[card.answer],
		explain: card.explain,
		...(mistake ? { mistake } : {}),
	};
}

function stripCard(card: Card): QuizCard {
	if (card.type === 'short') {
		return { id: card.id, type: 'short', prompt: card.prompt };
	}
	if (card.type === 'code') {
		return {
			id: card.id,
			type: 'code',
			prompt: card.prompt,
			language: card.language,
			code: card.code,
			options: [...card.options],
		};
	}
	return {
		id: card.id,
		type: 'choice',
		prompt: card.prompt,
		options: [...card.options],
	};
}

function roundResults(
	cards: readonly Card[],
	stored: Record<string, unknown>,
): { results: QuizCardResult[]; cleaned: Record<string, string | number> } {
	const results: QuizCardResult[] = [];
	const cleaned: Record<string, string | number> = {};
	for (const card of cards) {
		if (!Object.hasOwn(stored, card.id)) continue;
		try {
			const res = gradeCard(card, stored[card.id]);
			results.push(res);
			cleaned[card.id] = res.given;
		} catch {
			// Drop stale stored answers that no longer match the deck definition.
		}
	}
	return { results, cleaned };
}

async function loadRound(
	q: QueryExecutor,
	deck: ContentDeck,
): Promise<{ results: QuizCardResult[]; cleaned: Record<string, string | number> }> {
	const res = await q.query<{ answers: unknown }>('SELECT answers FROM quiz_rounds WHERE deck = $1', [deck.slug]);
	if (res.rows.length === 0) {
		return { results: [], cleaned: {} };
	}
	const raw = res.rows[0].answers;
	const decoded: unknown = typeof raw === 'string' ? JSON.parse(raw) : raw;
	const parsed = StoredRoundAnswersSchema.safeParse(decoded);
	if (!parsed.success) {
		return { results: [], cleaned: {} };
	}
	const { results, cleaned } = roundResults(deck.cards, parsed.data);
	if (results.length >= deck.cards.length) {
		return { results: [], cleaned: {} };
	}
	return { results, cleaned };
}

function getDeckOrThrow(ctx: AppContext, slug: string): ContentDeck {
	const deck = ctx.content.decksBySlug.get(slug);
	if (!deck) {
		throw notFound('Такой колоды нет.');
	}
	return deck;
}

async function handleGetDeck(c: Context<AppEnv>): Promise<Response> {
	const ctx = c.get('ctx');
	const user = c.get('user');
	const deck = getDeckOrThrow(ctx, c.req.param('slug') ?? '');
	const summaries = await loadQuizDecks(ctx, ctx.db);
	const summary = summaries.find(item => item.slug === deck.slug);
	const nextAt = summary?.nextAt ?? null;
	let results: QuizCardResult[] = [];
	if (user.role === 'student' && nextAt === null) {
		const loaded = await loadRound(ctx.db, deck);
		results = loaded.results;
	}
	const round: QuizRound = {
		title: deck.title,
		chapter: deck.chapter,
		cards: deck.cards.map(stripCard),
		nextAt,
		results,
	};
	return c.json(round, 200);
}

async function handleGetCards(c: Context<AppEnv>): Promise<Response> {
	const ctx = c.get('ctx');
	const deck = getDeckOrThrow(ctx, c.req.param('slug') ?? '');
	requireRole(c.get('user'), 'parent');
	return c.json([...deck.cards], 200);
}

async function handleAnswer(c: Context<AppEnv>): Promise<Response> {
	const ctx = c.get('ctx');
	const deck = getDeckOrThrow(ctx, c.req.param('slug') ?? '');
	requireRole(c.get('user'), 'student');

	const body = await readJsonBody(c);
	const parsed = QuizAnswerBodySchema.safeParse(body);
	if (!parsed.success) {
		throw invalidInput('Проверь поля запроса.');
	}
	const card = deck.cards.find(item => item.id === parsed.data.cardId);
	if (!card) {
		throw invalidInput('Такой карточки нет в колоде.');
	}
	const res = gradeCard(card, parsed.data.answer);
	const nowMs = Math.trunc(ctx.now().getTime());
	const nowIso = formatTs(new Date(nowMs));

	let status: 200 | 201 = 200;
	let attempt: QuizAttempt | null = null;

	await ctx.db.tx(async tx => {
		await tx.query(
			"SELECT pg_advisory_xact_lock(hashtextextended(current_schema() || ':quiz:' || $1::text, 0))",
			[deck.slug],
		);
		const lastRes = await tx.query<{ last: Date | string | null }>(
			'SELECT max(created_at) AS last FROM quiz_attempts WHERE deck = $1',
			[deck.slug],
		);
		const last = lastRes.rows[0]?.last ?? null;
		if (last !== null) {
			const endMs = new Date(last).getTime() + COOLDOWN_MS;
			if (endMs > nowMs) {
				throw new HttpError(429, 'quiz_paused', 'После попытки квиз закрыт на час.', {
					nextAt: formatTs(new Date(endMs)),
				});
			}
		}

		const { results: prevResults, cleaned } = await loadRound(tx, deck);
		if (Object.hasOwn(cleaned, res.cardId)) {
			throw conflict('conflict', 'На эту карточку уже есть ответ.');
		}
		cleaned[res.cardId] = res.given;

		if (Object.keys(cleaned).length < deck.cards.length) {
			await tx.query(
				`INSERT INTO quiz_rounds (deck, answers, created_at, updated_at)
				 VALUES ($1, $2::jsonb, $3, $3)
				 ON CONFLICT (deck) DO UPDATE
				 SET answers = EXCLUDED.answers, updated_at = EXCLUDED.updated_at`,
				[deck.slug, JSON.stringify(cleaned), nowIso],
			);
			status = 200;
			return;
		}

		const prevById = new Map<string, QuizCardResult>();
		for (const item of prevResults) {
			prevById.set(item.cardId, item);
		}
		const allResults: QuizCardResult[] = [];
		for (const item of deck.cards) {
			if (item.id === res.cardId) {
				allResults.push(res);
			} else {
				const prev = prevById.get(item.id);
				if (prev) allResults.push(prev);
			}
		}

		const correct = allResults.filter(item => item.correct).length;
		const total = deck.cards.length;
		const passed = correct * 5 >= total * 4;

		await tx.query(
			'INSERT INTO quiz_attempts (id, deck, correct, total, passed, created_at) VALUES ($1, $2, $3, $4, $5, $6)',
			[crypto.randomUUID(), deck.slug, correct, total, passed, nowIso],
		);
		await tx.query('DELETE FROM quiz_rounds WHERE deck = $1', [deck.slug]);
		if (passed) {
			await refreshGame(ctx, tx);
		}
		status = 201;
		attempt = {
			correct,
			total,
			passed,
			nextAt: formatTs(new Date(nowMs + COOLDOWN_MS)),
			results: allResults,
		};
	});

	const payload: QuizAnswerResponse = { result: res, attempt };
	return c.json(payload, status);
}

export function registerQuizRoutes(api: Hono<AppEnv>): void {
	api.get('/quiz', async c => {
		const ctx = c.get('ctx');
		const decks = await loadQuizDecks(ctx, ctx.db);
		return c.json(decks, 200);
	});
	api.all('/quiz', methodNotAllowed(['GET']));

	api.get('/quiz/:slug', handleGetDeck);
	api.all('/quiz/:slug', methodNotAllowed(['GET']));

	api.get('/quiz/:slug/cards', handleGetCards);
	api.all('/quiz/:slug/cards', methodNotAllowed(['GET']));

	api.post('/quiz/:slug/answer', handleAnswer);
	api.all('/quiz/:slug/answer', methodNotAllowed(['POST']));
}
