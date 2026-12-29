import crypto from 'node:crypto';
import type { Context, Hono } from 'hono';
import { z } from 'zod';
import { addCalendarDays, isCalendarDate } from '../../../shared/dates.ts';
import type { Distribution, Revision, Understanding } from '../../../shared/leetcode.ts';
import type { AppEnv } from '../context.ts';
import { invalidInput, requireRole } from '../errors.ts';
import {
	assertRowChanged,
	assertUuid,
	formatDate,
	formatTs,
	makePage,
	MAX_SAFE_INTEGER,
	parsePagination,
	readJsonBody,
} from '../http.ts';
import { refreshGame } from './game.ts';
import { getProblem, methodNotAllowed, SOLVED_SQL } from './problems.ts';

const REVIEW_COLUMNS =
	'id, problem_id, result, note, reviewed_on::text AS reviewed_on, next_review_date::text AS next_review_date, created_at';

const CalendarDateSchema = z.string().refine(isCalendarDate);
const UnderstandingSchema = z.enum(['needs_practice', 'with_help', 'independent']);

const TodayBodySchema = z.strictObject({
	today: CalendarDateSchema,
});

const CreateReviewSchema = z.strictObject({
	version: z.number().int().min(1).max(MAX_SAFE_INTEGER),
	result: UnderstandingSchema,
	note: z.string().max(8000),
	reviewedOn: CalendarDateSchema,
	nextReviewDate: CalendarDateSchema.nullable(),
});

interface SpreadProblem {
	id: string;
	nextReviewDate: string | null;
	progressVersion: number;
}

interface ReviewRow {
	id: string;
	problem_id: string;
	result: Understanding;
	note: string;
	reviewed_on: string | Date;
	next_review_date: string | Date | null;
	created_at: Date | string;
}

function mapReviewRow(row: ReviewRow): Revision {
	return {
		id: row.id,
		problemId: row.problem_id,
		result: row.result,
		note: row.note,
		reviewedOn: formatDate(row.reviewed_on),
		nextReviewDate: row.next_review_date === null ? null : formatDate(row.next_review_date),
		createdAt: formatTs(row.created_at),
	};
}

async function readTodayBody(c: Context<AppEnv>): Promise<string> {
	const raw = await readJsonBody(c);
	const parsed = TodayBodySchema.safeParse(raw);
	if (!parsed.success) {
		throw invalidInput('Укажи правильную дату.');
	}
	return parsed.data.today;
}

/** Assign review dates in [today + 1, today + 30] to problems without a date in that window. */
export function spreadDays(
	today: string,
	problems: readonly SpreadProblem[],
	randomInt: (max: number) => number,
): Map<string, string> {
	const windowDays: string[] = [];
	const uses = new Map<string, number>();
	for (let i = 0; i < 30; i++) {
		const day = addCalendarDays(today, i + 1);
		windowDays.push(day);
		uses.set(day, 0);
	}
	for (const p of problems) {
		if (p.nextReviewDate !== null && uses.has(p.nextReviewDate)) {
			uses.set(p.nextReviewDate, (uses.get(p.nextReviewDate) ?? 0) + 1);
		}
	}
	const result = new Map<string, string>();
	for (const p of problems) {
		if (p.nextReviewDate !== null && uses.has(p.nextReviewDate)) {
			continue;
		}
		let least = uses.get(windowDays[0]) ?? 0;
		for (const day of windowDays) {
			const count = uses.get(day) ?? 0;
			if (count < least) least = count;
		}
		const free: string[] = [];
		for (const day of windowDays) {
			if ((uses.get(day) ?? 0) === least) {
				free.push(day);
			}
		}
		const chosen = free[randomInt(free.length)];
		uses.set(chosen, least + 1);
		result.set(p.id, chosen);
	}
	return result;
}

async function handleDistribute(c: Context<AppEnv>): Promise<Response> {
	const ctx = c.get('ctx');
	const today = await readTodayBody(c);
	const acceptedCond = `archived_at IS NULL AND ${SOLVED_SQL}`;
	const rows = await ctx.db.query<{ id: string; next_review_date: string | null; progress_version: string | number }>(
		`SELECT id, next_review_date::text AS next_review_date, progress_version
		 FROM problems p
		 WHERE ${acceptedCond}
		 ORDER BY p.id`,
	);
	const problems: SpreadProblem[] = rows.rows.map(r => ({
		id: r.id,
		nextReviewDate: r.next_review_date === null ? null : formatDate(r.next_review_date),
		progressVersion: Number(r.progress_version),
	}));
	const days = spreadDays(today, problems, ctx.randomInt);
	const now = formatTs(ctx.now());

	const ids: string[] = [];
	const dayVals: string[] = [];
	const versions: number[] = [];
	for (const p of problems) {
		const assigned = days.get(p.id);
		if (assigned !== undefined) {
			ids.push(p.id);
			dayVals.push(assigned);
			versions.push(p.progressVersion);
		}
	}

	let dates: string[] = [];
	if (ids.length > 0) {
		dates = await ctx.db.tx(async tx => {
			await tx.query('SELECT 1 FROM problems WHERE id = ANY($1::uuid[]) ORDER BY id FOR NO KEY UPDATE', [ids]);
			const updated = await tx.query<{ next_review_date: string }>(
				`UPDATE problems p
				 SET next_review_date = u.day, progress_version = p.progress_version + 1, updated_at = $1
				 FROM unnest($2::uuid[], $3::date[], $4::bigint[]) AS u(id, day, ver)
				 WHERE p.id = u.id AND p.progress_version = u.ver AND ${acceptedCond}
				 RETURNING p.next_review_date::text AS next_review_date`,
				[now, ids, dayVals, versions],
			);
			return updated.rows.map(r => r.next_review_date);
		});
	}

	dates.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
	const response: Distribution = {
		count: dates.length,
		from: dates.length > 0 ? dates[0] : null,
		to: dates.length > 0 ? dates[dates.length - 1] : null,
	};
	return c.json(response, 200);
}

async function handleListReviews(c: Context<AppEnv>): Promise<Response> {
	const ctx = c.get('ctx');
	const problemId = assertUuid(c.req.param('id') ?? '');
	await getProblem(ctx.db, ctx.content, problemId);
	const { limit, offset } = parsePagination(new URL(c.req.url).searchParams);
	const res = await ctx.db.query<ReviewRow>(
		`SELECT ${REVIEW_COLUMNS}
		 FROM reviews
		 WHERE problem_id = $1
		 ORDER BY created_at DESC, id DESC
		 LIMIT $2 OFFSET $3`,
		[problemId, limit + 1, offset],
	);
	const items = res.rows.map(mapReviewRow);
	return c.json(makePage(items, limit, offset), 200);
}

async function handleCreateReview(c: Context<AppEnv>): Promise<Response> {
	const ctx = c.get('ctx');
	const problemId = assertUuid(c.req.param('id') ?? '');
	await getProblem(ctx.db, ctx.content, problemId);
	requireRole(c.get('user'), 'student');

	const raw = await readJsonBody(c);
	const parsed = CreateReviewSchema.safeParse(raw);
	if (!parsed.success) {
		throw invalidInput('Проверь поля запроса.');
	}
	const { version, result, reviewedOn, nextReviewDate } = parsed.data;
	const note = parsed.data.note.trim();
	const id = crypto.randomUUID();
	const now = formatTs(ctx.now());

	const created = await ctx.db.tx(async tx => {
		const updated = await tx.query(
			`UPDATE problems
			 SET understanding = $1, next_review_date = $2, progress_version = progress_version + 1, updated_at = $3
			 WHERE id = $4 AND progress_version = $5`,
			[result, nextReviewDate, now, problemId, version],
		);
		assertRowChanged(updated.rowCount);
		const inserted = await tx.query<ReviewRow>(
			`INSERT INTO reviews (id, problem_id, result, note, reviewed_on, next_review_date, created_at)
			 VALUES ($1, $2, $3, $4, $5, $6, $7)
			 RETURNING ${REVIEW_COLUMNS}`,
			[id, problemId, result, note, reviewedOn, nextReviewDate, now],
		);
		await refreshGame(ctx, tx);
		return mapReviewRow(inserted.rows[0]);
	});
	return c.json(created, 201);
}

async function handlePractice(c: Context<AppEnv>): Promise<Response> {
	const ctx = c.get('ctx');
	const problemId = assertUuid(c.req.param('id') ?? '');
	await getProblem(ctx.db, ctx.content, problemId);
	const today = await readTodayBody(c);
	const next = addCalendarDays(today, 15 + ctx.randomInt(31));
	const now = formatTs(ctx.now());
	await ctx.db.query(
		`UPDATE problems
		 SET understanding = 'needs_practice', next_review_date = $1, progress_version = progress_version + 1, updated_at = $2
		 WHERE id = $3`,
		[next, now, problemId],
	);
	return c.json({ nextReviewDate: next }, 200);
}

export function registerReviewsRoutes(api: Hono<AppEnv>): void {
	api.post('/reviews/distribute', handleDistribute);
	api.all('/reviews/distribute', methodNotAllowed(['POST']));

	api.get('/problems/:id/reviews', handleListReviews);
	api.post('/problems/:id/reviews', handleCreateReview);
	api.all('/problems/:id/reviews', methodNotAllowed(['GET', 'POST']));

	api.post('/problems/:id/practice', handlePractice);
	api.all('/problems/:id/practice', methodNotAllowed(['POST']));
}
