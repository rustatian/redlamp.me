import crypto from 'node:crypto';
import type { Context, Hono } from 'hono';
import type {
	Acceptance,
	Approach,
	Attempt,
	AttemptDocument,
	AttemptSummary,
	Understanding,
} from '../../../shared/leetcode.ts';
import type { AppEnv, QueryExecutor } from '../context.ts';
import { conflict, HttpError, invalidInput, notFound, requireRole } from '../errors.ts';
import {
	assertUuid,
	formatTs,
	makePage,
	MAX_SAFE_INTEGER,
	normalizeSearchText,
	parsePagination,
	readJsonBody,
} from '../http.ts';
import {
	getProblem,
	methodNotAllowed,
	parseSafeInteger,
	parseStrictObject,
	parseText,
} from './problems.ts';
import { refreshBadges } from './reviews.ts';

export const MAX_DOCUMENT_BYTES = 256_000;
const MAX_DRAFT_BODY_BYTES = 272_384;

export const ATTEMPT_COLUMNS =
	'id, problem_id, state, acceptance, understanding, version, created_at, updated_at, saved_at';

const APPROACH_KEYS = [
	'id',
	'label',
	'idea',
	'correctness',
	'timeComplexity',
	'spaceComplexity',
	'edgeCases',
	'mistakes',
	'language',
	'code',
] as const;

export interface AttemptRow {
	id: string;
	problem_id: string;
	state: 'draft' | 'saved';
	acceptance: Acceptance;
	understanding: Understanding;
	version: string | number;
	created_at: Date | string;
	updated_at: Date | string;
	saved_at: Date | string | null;
	document?: string;
}

function mapAttemptSummary(row: AttemptRow): AttemptSummary {
	return {
		id: row.id,
		problemId: row.problem_id,
		state: row.state,
		acceptance: row.acceptance,
		understanding: row.understanding,
		version: Number(row.version),
		createdAt: formatTs(row.created_at),
		updatedAt: formatTs(row.updated_at),
		savedAt: row.saved_at === null ? null : formatTs(row.saved_at),
	};
}

export function mapAttemptFull(row: AttemptRow): Attempt {
	const summary = mapAttemptSummary(row);
	const doc = JSON.parse(row.document ?? '{}') as AttemptDocument;
	return { ...summary, document: doc };
}

export async function getAttempt(q: QueryExecutor, problemId: string, attemptId: string): Promise<Attempt> {
	assertUuid(attemptId);
	assertUuid(problemId);
	const res = await q.query<AttemptRow>(
		`SELECT ${ATTEMPT_COLUMNS}, document FROM attempts WHERE id = $1 AND problem_id = $2`,
		[attemptId, problemId],
	);
	if (res.rows.length === 0) {
		throw notFound('Такой попытки нет.');
	}
	return mapAttemptFull(res.rows[0]);
}

function validateDocument(value: unknown): AttemptDocument {
	const fields = parseStrictObject(value, ['notes', 'approaches']);
	const notes = parseText(fields.notes, MAX_DOCUMENT_BYTES, false);
	if (!Array.isArray(fields.approaches) || fields.approaches.length < 1 || fields.approaches.length > 8) {
		throw invalidInput('Укажите от одного до восьми подходов.');
	}
	const seenIds = new Set<string>();
	const approaches: Approach[] = [];
	for (const item of fields.approaches) {
		const entry = parseStrictObject(item, APPROACH_KEYS);
		if (typeof entry.id !== 'string') {
			throw invalidInput('Неверный идентификатор записи.');
		}
		const id = assertUuid(entry.id);
		if (seenIds.has(id)) {
			throw invalidInput('У каждого подхода должен быть свой идентификатор.');
		}
		seenIds.add(id);
		approaches.push({
			id,
			label: parseText(entry.label, 200, false),
			idea: parseText(entry.idea, MAX_DOCUMENT_BYTES, false),
			correctness: parseText(entry.correctness, MAX_DOCUMENT_BYTES, false),
			timeComplexity: parseText(entry.timeComplexity, MAX_DOCUMENT_BYTES, false),
			spaceComplexity: parseText(entry.spaceComplexity, MAX_DOCUMENT_BYTES, false),
			edgeCases: parseText(entry.edgeCases, MAX_DOCUMENT_BYTES, false),
			mistakes: parseText(entry.mistakes, MAX_DOCUMENT_BYTES, false),
			language: parseText(entry.language, 40, false),
			code: parseText(entry.code, MAX_DOCUMENT_BYTES, false),
		});
	}
	return { notes, approaches };
}

function attemptSearch(doc: AttemptDocument): string {
	const parts: string[] = [doc.notes];
	for (const a of doc.approaches) {
		parts.push(
			a.label,
			a.idea,
			a.correctness,
			a.timeComplexity,
			a.spaceComplexity,
			a.edgeCases,
			a.mistakes,
		);
	}
	return normalizeSearchText(parts.join(' '));
}

function emptyApproach(): Approach {
	return {
		id: crypto.randomUUID(),
		label: '',
		idea: '',
		correctness: '',
		timeComplexity: '',
		spaceComplexity: '',
		edgeCases: '',
		mistakes: '',
		language: '',
		code: '',
	};
}

async function listAttempts(c: Context<AppEnv>): Promise<Response> {
	const ctx = c.get('ctx');
	const problemId = assertUuid(c.req.param('id') ?? '');
	await getProblem(ctx.db, ctx.content, problemId);
	const { limit, offset } = parsePagination(new URL(c.req.url).searchParams);
	const res = await ctx.db.query<AttemptRow>(
		`SELECT ${ATTEMPT_COLUMNS}
		 FROM attempts
		 WHERE problem_id = $1
		 ORDER BY state ASC, created_at DESC, id
		 LIMIT $2 OFFSET $3`,
		[problemId, limit + 1, offset],
	);
	const items = res.rows.map(mapAttemptSummary);
	return c.json(makePage(items, limit, offset), 200);
}

async function readAttempt(c: Context<AppEnv>): Promise<Response> {
	const ctx = c.get('ctx');
	const problemId = assertUuid(c.req.param('id') ?? '');
	const attemptId = assertUuid(c.req.param('attemptId') ?? '');
	await getProblem(ctx.db, ctx.content, problemId);
	const attempt = await getAttempt(ctx.db, problemId, attemptId);
	return c.json(attempt, 200);
}

async function startAttempt(c: Context<AppEnv>): Promise<Response> {
	const ctx = c.get('ctx');
	const problemId = assertUuid(c.req.param('id') ?? '');
	await getProblem(ctx.db, ctx.content, problemId);
	requireRole(c.get('user'), 'student');

	const body = await readJsonBody(c);
	const data = parseStrictObject(body, ['copyAttemptId']);
	let doc: AttemptDocument = { notes: '', approaches: [emptyApproach()] };
	let acceptance: Acceptance = 'not_submitted';
	let understanding: Understanding = 'needs_practice';

	const copyRaw = data.copyAttemptId;
	if (copyRaw !== undefined && copyRaw !== null && copyRaw !== '') {
		if (typeof copyRaw !== 'string') {
			throw invalidInput('Неверный идентификатор записи.');
		}
		const sourceId = assertUuid(copyRaw);
		const source = await getAttempt(ctx.db, problemId, sourceId);
		if (source.state !== 'saved') {
			throw conflict('conflict', 'Копировать можно только сохранённую попытку.');
		}
		doc = {
			notes: source.document.notes,
			approaches: source.document.approaches.map(a => ({ ...a, id: crypto.randomUUID() })),
		};
		acceptance = source.acceptance;
		understanding = source.understanding;
	}

	const stored = JSON.stringify(doc);
	const search = attemptSearch(doc);
	const now = formatTs(ctx.now());
	const id = crypto.randomUUID();

	const created = await ctx.db.tx(async tx => {
		for (let tries = 0; tries < 3; tries++) {
			const inserted = await tx.query<AttemptRow>(
				`INSERT INTO attempts (id, problem_id, state, document, search_text, acceptance, understanding, created_at, updated_at)
				 VALUES ($1, $2, 'draft', $3, $4, $5, $6, $7, $7)
				 ON CONFLICT (problem_id) WHERE state = 'draft' DO NOTHING
				 RETURNING ${ATTEMPT_COLUMNS}, document`,
				[id, problemId, stored, search, acceptance, understanding, now],
			);
			if (inserted.rows.length > 0) {
				return mapAttemptFull(inserted.rows[0]);
			}
			const existing = await tx.query<{ id: string }>(
				"SELECT id FROM attempts WHERE problem_id = $1 AND state = 'draft'",
				[problemId],
			);
			if (existing.rows.length === 0) {
				continue;
			}
			throw new HttpError(
				409,
				'draft_exists',
				'Откройте текущий черновик, прежде чем начинать новую попытку.',
				{ attemptId: existing.rows[0].id },
			);
		}
		throw new HttpError(
			409,
			'draft_exists',
			'Откройте текущий черновик, прежде чем начинать новую попытку.',
		);
	});
	return c.json(created, 201);
}

async function changeDraft(
	c: Context<AppEnv>,
	problemId: string,
	attemptId: string,
	conflictMessage: string,
	shouldRefreshBadges: boolean,
	sql: string,
	args: unknown[],
): Promise<Response> {
	const ctx = c.get('ctx');
	const updated = await ctx.db.tx(async tx => {
		const res = await tx.query<AttemptRow>(`${sql} RETURNING ${ATTEMPT_COLUMNS}, document`, args);
		if (res.rows.length === 0) {
			await getAttempt(tx, problemId, attemptId);
			throw conflict('conflict', conflictMessage);
		}
		if (shouldRefreshBadges) {
			await refreshBadges(ctx, tx);
		}
		return mapAttemptFull(res.rows[0]);
	});
	return c.json(updated, 200);
}

async function updateDraft(c: Context<AppEnv>): Promise<Response> {
	const problemId = assertUuid(c.req.param('id') ?? '');
	const attemptId = assertUuid(c.req.param('attemptId') ?? '');
	requireRole(c.get('user'), 'student');

	const body = await readJsonBody(c, MAX_DRAFT_BODY_BYTES);
	const data = parseStrictObject(body, ['version', 'document']);
	const doc = validateDocument(data.document);
	const stored = JSON.stringify(doc);
	if (Buffer.byteLength(stored, 'utf8') > MAX_DOCUMENT_BYTES) {
		throw new HttpError(413, 'too_large', 'Размер попытки не должен превышать 256 000 байт.');
	}
	const version = parseSafeInteger(data.version, 1, MAX_SAFE_INTEGER);
	const now = formatTs(c.get('ctx').now());

	return changeDraft(
		c,
		problemId,
		attemptId,
		'Этот черновик изменился. Сравните свою работу с сохранённой копией.',
		false,
		"UPDATE attempts SET document = $1, search_text = $2, version = version + 1, updated_at = $3 WHERE id = $4 AND problem_id = $5 AND state = 'draft' AND version = $6",
		[stored, attemptSearch(doc), now, attemptId, problemId, version],
	);
}

async function saveDraft(c: Context<AppEnv>): Promise<Response> {
	const problemId = assertUuid(c.req.param('id') ?? '');
	const attemptId = assertUuid(c.req.param('attemptId') ?? '');
	requireRole(c.get('user'), 'student');

	const body = await readJsonBody(c);
	const data = parseStrictObject(body, ['version']);
	const version = parseSafeInteger(data.version, 1, MAX_SAFE_INTEGER);
	const now = formatTs(c.get('ctx').now());

	return changeDraft(
		c,
		problemId,
		attemptId,
		'Эта запись изменилась. Обновите страницу и повторите.',
		true,
		"UPDATE attempts SET state = 'saved', version = version + 1, saved_at = $1, updated_at = $1 WHERE id = $2 AND problem_id = $3 AND state = 'draft' AND version = $4",
		[now, attemptId, problemId, version],
	);
}

export function registerAttemptsRoutes(api: Hono<AppEnv>): void {
	api.get('/problems/:id/attempts', listAttempts);
	api.post('/problems/:id/attempts', startAttempt);
	api.all('/problems/:id/attempts', methodNotAllowed(['GET', 'POST']));

	api.get('/problems/:id/attempts/:attemptId', readAttempt);
	api.put('/problems/:id/attempts/:attemptId', updateDraft);
	api.all('/problems/:id/attempts/:attemptId', methodNotAllowed(['GET', 'PUT']));

	api.post('/problems/:id/attempts/:attemptId/save', saveDraft);
	api.all('/problems/:id/attempts/:attemptId/save', methodNotAllowed(['POST']));
}
