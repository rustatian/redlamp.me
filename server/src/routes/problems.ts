import crypto from 'node:crypto';
import type { Context, Hono } from 'hono';
import { z } from 'zod';
import type { Difficulty, Problem, ProblemDetails, Understanding } from '../../../shared/leetcode.ts';
import { isSlug } from '../../../shared/schemas.ts';
import type { AppContext, AppEnv, ContentStore, QueryExecutor } from '../context.ts';
import { conflict, HttpError, invalidInput, methodNotAllowedError, notFound } from '../errors.ts';
import {
	assertCalendarDate,
	assertRowChanged,
	assertUuid,
	formatDate,
	formatTs,
	makePage,
	MAX_SAFE_INTEGER,
	normalizeSearchText,
	parseJsonBody,
	parsePagination,
} from '../http.ts';
import { problemCanonicalUrl } from './text-utils.ts';

export const SOLVED_SQL =
	"EXISTS(SELECT 1 FROM attempts a WHERE a.problem_id=p.id AND a.state='saved' AND a.acceptance='accepted')";

export const PROBLEM_COLUMNS =
	'p.id, p.slug, p.number, p.title, p.difficulty, p.topics, p.summary, p.version, p.progress_version, p.understanding, p.next_review_date::text AS next_review_date, p.archived_at, p.created_at, p.updated_at, ' +
	SOLVED_SQL +
	' AS solved';

export interface ProblemRow {
	id: string;
	slug: string;
	number: string | number | null;
	title: string;
	difficulty: Difficulty;
	topics: string[] | null;
	summary: string;
	version: string | number;
	progress_version: string | number;
	understanding: Understanding;
	next_review_date: string | Date | null;
	archived_at: Date | string | null;
	created_at: Date | string;
	updated_at: Date | string;
	solved: boolean;
}

interface ProblemListRow extends ProblemRow {
	search_match: boolean;
}

const INVALID_URL_MESSAGE = 'Укажи ссылку на задачу LeetCode или Codeforces.';
const DUPLICATE_PROBLEM_MESSAGE = 'Эта задача уже есть в тетради.';
const LOOKUP_FAILED_MESSAGE = 'Данные с LeetCode недоступны. Заполни их сам.';

function isAsciiDigit(code: number): boolean {
	return code >= 48 && code <= 57;
}

function isAsciiLetter(code: number): boolean {
	return (code >= 65 && code <= 90) || (code >= 97 && code <= 122);
}

function isAllAsciiDigits(value: string): boolean {
	if (value.length === 0) return false;
	for (let i = 0; i < value.length; i++) {
		if (!isAsciiDigit(value.charCodeAt(i))) return false;
	}
	return true;
}

function isCodeforcesIndex(value: string): boolean {
	if (value.length !== 1 && value.length !== 2) return false;
	if (!isAsciiLetter(value.charCodeAt(0))) return false;
	if (value.length === 2 && !isAsciiDigit(value.charCodeAt(1))) return false;
	return true;
}

function hasAuthorityAtSign(rawUrl: string): boolean {
	const schemeEnd = rawUrl.indexOf('://');
	if (schemeEnd < 0) return false;
	const afterScheme = rawUrl.slice(schemeEnd + 3);
	let end = afterScheme.length;
	for (const delim of ['/', '?', '#']) {
		const idx = afterScheme.indexOf(delim);
		if (idx >= 0 && idx < end) end = idx;
	}
	return afterScheme.slice(0, end).includes('@');
}

/** Extract a LeetCode or Codeforces problem slug from an HTTPS URL. */
export function problemSlug(value: unknown): string {
	const invalidUrl = () => new HttpError(400, 'invalid_url', INVALID_URL_MESSAGE);
	if (typeof value !== 'string' || value.length > 2000 || value.trim().length === 0) {
		throw invalidUrl();
	}
	const trimmed = value.trim();
	if (hasAuthorityAtSign(trimmed)) {
		throw invalidUrl();
	}
	let parsed: URL;
	try {
		parsed = new URL(trimmed);
	} catch {
		throw invalidUrl();
	}
	if (
		parsed.protocol !== 'https:' ||
		parsed.username !== '' ||
		parsed.password !== '' ||
		(parsed.port !== '' && parsed.port !== '443')
	) {
		throw invalidUrl();
	}
	const host = parsed.hostname.toLowerCase();
	const pathname = parsed.pathname;
	if (host === 'leetcode.com') {
		if (!pathname.startsWith('/problems/')) throw invalidUrl();
		const rest = pathname.slice('/problems/'.length);
		const slash = rest.indexOf('/');
		const slug = slash >= 0 ? rest.slice(0, slash) : rest;
		if (!isSlug(slug)) throw invalidUrl();
		return slug;
	}
	if (host === 'codeforces.com') {
		if (!pathname.startsWith('/')) throw invalidUrl();
		const segs = pathname.slice(1).split('/');
		let contest: string;
		let index: string;
		if (segs[0] === 'problemset' && segs[1] === 'problem' && segs.length >= 4) {
			contest = segs[2];
			index = segs[3];
		} else if (segs[0] === 'contest' && segs[2] === 'problem' && segs.length >= 4) {
			contest = segs[1];
			index = segs[3];
		} else {
			throw invalidUrl();
		}
		if (contest.length < 1 || contest.length > 6 || !isAllAsciiDigits(contest)) {
			throw invalidUrl();
		}
		if (!isCodeforcesIndex(index)) {
			throw invalidUrl();
		}
		return `cf-${contest}-${index.toLowerCase()}`;
	}
	throw invalidUrl();
}

/** Return a 405 Method Not Allowed handler with the Allow header set. */
export function methodNotAllowed(allowed: readonly string[]): () => never {
	return () => {
		throw methodNotAllowedError(allowed);
	};
}

const PositiveSafeIntSchema = z.number().int().min(1).max(MAX_SAFE_INTEGER);
const DifficultySchema = z.enum(['easy', 'medium', 'hard']);
const UnderstandingSchema = z.enum(['needs_practice', 'with_help', 'independent']);
const SolvedFlagSchema = z.enum(['0', '1']);
const SearchQuerySchema = z.string().max(100);
const TopicItemSchema = z.string().max(40).refine(value => value.trim().length > 0);
const VersionBodySchema = z.strictObject({
	version: PositiveSafeIntSchema,
});

const BaseProblemFields = {
	url: z.unknown(),
	slug: z.string().refine(isSlug).optional(),
	number: PositiveSafeIntSchema.nullable(),
	title: z.string().max(200).refine(value => value.trim().length > 0),
	difficulty: DifficultySchema,
	topics: z.unknown(),
	summary: z.string().max(8000),
};

const CreateProblemSchema = z.strictObject(BaseProblemFields);
const UpdateProblemSchema = z.strictObject({
	...BaseProblemFields,
	version: PositiveSafeIntSchema,
});

/** Validate up to 12 topic names and normalize them to printable ASCII English topics. */
export function validateTopics(value: unknown, slug: string, content: ContentStore): string[] {
	if (!Array.isArray(value) || value.length > 12) {
		throw invalidInput('Укажи не больше 12 тем.');
	}
	const rawValues: string[] = [];
	for (const item of value) {
		const parsed = TopicItemSchema.safeParse(item);
		if (!parsed.success) {
			throw invalidInput('Проверь текстовые поля.');
		}
		rawValues.push(parsed.data);
	}
	const normalized = content.normalizeTopics(rawValues, slug);
	for (const topic of normalized) {
		for (let i = 0; i < topic.length; i++) {
			const code = topic.charCodeAt(i);
			if (code < 0x20 || code > 0x7e) {
				throw invalidInput('Укажи название темы на английском языке.');
			}
		}
	}
	return normalized;
}

export function mapProblemRow(row: ProblemRow, content: ContentStore): Problem {
	const contentProblem = content.getProblem(row.slug);
	return {
		id: row.id,
		slug: row.slug,
		number: row.number === null ? null : Number(row.number),
		title: row.title,
		difficulty: row.difficulty,
		topics: content.normalizeTopics(row.topics ?? [], row.slug),
		summary: row.summary,
		version: Number(row.version),
		progressVersion: Number(row.progress_version),
		understanding: row.understanding,
		nextReviewDate: row.next_review_date === null ? null : formatDate(row.next_review_date),
		archivedAt: row.archived_at === null ? null : formatTs(row.archived_at),
		createdAt: formatTs(row.created_at),
		updatedAt: formatTs(row.updated_at),
		solved: Boolean(row.solved),
		url: contentProblem ? contentProblem.url : problemCanonicalUrl(row.slug),
	};
}

export async function getProblem(q: QueryExecutor, content: ContentStore, id: string): Promise<Problem> {
	assertUuid(id);
	const res = await q.query<ProblemRow>(
		`SELECT ${PROBLEM_COLUMNS} FROM problems p WHERE p.id = $1`,
		[id],
	);
	if (res.rows.length === 0) {
		throw notFound('Такой задачи нет.');
	}
	return mapProblemRow(res.rows[0], content);
}

async function lockProblem(q: QueryExecutor, id: string): Promise<void> {
	await q.query('SELECT 1 FROM problems WHERE id = $1 FOR NO KEY UPDATE', [id]);
}

function searchOf(title: string, number: number | null, topics: readonly string[], summary: string): string {
	const parts = [title, number === null ? '' : String(number), ...topics, summary];
	return normalizeSearchText(parts.join(' '));
}

function hasTopic(values: readonly string[], target: string): boolean {
	const needle = normalizeSearchText(target);
	for (const value of values) {
		if (normalizeSearchText(value) === needle) return true;
	}
	return false;
}

interface ProblemMetadata {
	slug: string;
	number: number | null;
	title: string;
	difficulty: Difficulty;
	topics: string[];
	summary: string;
}

function buildProblemMetadata(
	data: z.infer<typeof CreateProblemSchema>,
	content: ContentStore,
	existingSlug?: string,
): ProblemMetadata {
	let slug: string;
	if (data.url === null) {
		const candidateSlug = data.slug ?? existingSlug;
		const cp = candidateSlug ? content.getProblem(candidateSlug) : undefined;
		if (!cp || !cp.pools.includes('set') || cp.source.kind !== 'custom' || cp.url !== null) {
			throw new HttpError(400, 'invalid_url', INVALID_URL_MESSAGE);
		}
		slug = cp.slug;
	} else {
		slug = problemSlug(data.url);
	}
	const topics = validateTopics(data.topics, slug, content);
	return {
		slug,
		number: data.number,
		title: data.title.trim(),
		difficulty: data.difficulty,
		topics,
		summary: data.summary.trim(),
	};
}

function isPgUniqueViolation(err: unknown): boolean {
	return typeof err === 'object' && err !== null && 'code' in err && (err as { code?: unknown }).code === '23505';
}

const LeetCodeDetailsPayloadSchema = z.object({
	questionFrontendId: z.string().optional().default(''),
	title: z.string().optional().default(''),
	difficulty: z.string().optional().default(''),
	topicTags: z
		.array(z.object({ name: z.unknown() }))
		.optional()
		.default([]),
});

function lookupFailed(): HttpError {
	return new HttpError(502, 'lookup_failed', LOOKUP_FAILED_MESSAGE);
}

async function fetchProblemDetails(
	ctx: AppContext,
	slug: string,
	signal: AbortSignal,
): Promise<ProblemDetails> {
	const leetcode = ctx.leetcode;
	if (!leetcode) {
		throw lookupFailed();
	}
	let raw: unknown | null;
	try {
		raw = await leetcode.singleflight(
			`details:${slug}`,
			() => leetcode.question(slug, 'questionFrontendId title difficulty topicTags { name }'),
			signal,
		);
	} catch (err) {
		if (signal.aborted) throw err;
		throw lookupFailed();
	}
	if (raw === null) {
		throw notFound('На LeetCode нет задачи по этой ссылке.');
	}
	const parsed = LeetCodeDetailsPayloadSchema.safeParse(raw);
	if (!parsed.success) {
		throw lookupFailed();
	}
	const question = parsed.data;
	let number: number | null = null;
	if (isAllAsciiDigits(question.questionFrontendId)) {
		const candidate = Number(question.questionFrontendId);
		if (Number.isSafeInteger(candidate)) {
			number = candidate;
		}
	}
	const difficultyParsed = DifficultySchema.safeParse(question.difficulty.toLowerCase());
	if (!difficultyParsed.success) {
		throw lookupFailed();
	}
	const rawTags = question.topicTags.slice(0, 12).map(tag => tag.name);
	let topics: string[];
	try {
		topics = validateTopics(rawTags, slug, ctx.content);
	} catch {
		throw lookupFailed();
	}
	return {
		number,
		title: question.title,
		difficulty: difficultyParsed.data,
		topics,
	};
}

async function listProblems(c: Context<AppEnv>): Promise<Response> {
	const ctx = c.get('ctx');
	const query = new URL(c.req.url).searchParams;
	const { limit, offset } = parsePagination(query);
	const rawQ = SearchQuerySchema.safeParse(query.get('q') ?? '');
	if (!rawQ.success) {
		throw invalidInput('Проверь текстовые поля.');
	}
	const q = normalizeSearchText(rawQ.data);
	let topic = '';
	if (query.has('topic')) {
		topic = validateTopics([query.get('topic') ?? ''], '', ctx.content)[0];
	}

	const args: unknown[] = [];
	const arg = (val: unknown): string => {
		args.push(val);
		return `$${String(args.length)}`;
	};

	const where: string[] = [query.get('archived') === '1' ? 'p.archived_at IS NOT NULL' : 'p.archived_at IS NULL'];
	if (query.has('difficulty')) {
		const diff = DifficultySchema.safeParse(query.get('difficulty'));
		if (!diff.success) throw invalidInput('Выбери допустимое значение.');
		where.push(`p.difficulty = ${arg(diff.data)}`);
	}
	if (query.has('understanding')) {
		const und = UnderstandingSchema.safeParse(query.get('understanding'));
		if (!und.success) throw invalidInput('Выбери допустимое значение.');
		where.push(`p.understanding = ${arg(und.data)}`);
	}
	if (query.has('solved')) {
		const solved = SolvedFlagSchema.safeParse(query.get('solved'));
		if (!solved.success) throw invalidInput('Выбери допустимое значение.');
		where.push(`${SOLVED_SQL} = ${arg(solved.data === '1')}`);
	}
	if (query.has('due')) {
		const due = assertCalendarDate(query.get('due') ?? '');
		where.push(`p.next_review_date <= ${arg(due)}`);
	}

	const filtered = q !== '' || topic !== '';
	let columns = `${PROBLEM_COLUMNS}, false AS search_match`;
	if (q !== '') {
		const n = arg(q);
		columns = `${PROBLEM_COLUMNS}, (strpos(p.search_text, ${n}) > 0 OR EXISTS(SELECT 1 FROM attempts a WHERE a.problem_id = p.id AND strpos(a.search_text, ${n}) > 0)) AS search_match`;
	}
	let sql = `SELECT ${columns} FROM problems p WHERE ${where.join(' AND ')} ORDER BY p.updated_at DESC, p.id`;
	if (!filtered) {
		sql += ` LIMIT ${arg(limit + 1)} OFFSET ${arg(offset)}`;
	}

	const res = await ctx.db.query<ProblemListRow>(sql, args);
	const items: Problem[] = [];
	for (const row of res.rows) {
		const problem = mapProblemRow(row, ctx.content);
		if (topic !== '' && !hasTopic(problem.topics, topic)) continue;
		if (q !== '' && !row.search_match && !searchOf(problem.title, problem.number, problem.topics, problem.summary).includes(q)) {
			continue;
		}
		items.push(problem);
		if (filtered && items.length > offset + limit) {
			break;
		}
	}
	const pageItems = filtered ? items.slice(offset, offset + limit + 1) : items;
	return c.json(makePage(pageItems, limit, offset), 200);
}

async function createProblem(c: Context<AppEnv>): Promise<Response> {
	const ctx = c.get('ctx');
	const data = await parseJsonBody(c, CreateProblemSchema);
	const value = buildProblemMetadata(data, ctx.content);
	const search = searchOf(value.title, value.number, value.topics, value.summary);
	const now = formatTs(ctx.now());

	let status: 200 | 201 = 200;
	let targetId = '';
	await ctx.db.tx(async tx => {
		const inserted = await tx.query(
			`INSERT INTO problems (id, slug, number, title, difficulty, topics, summary, search_text, created_at, updated_at)
			 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $9)
			 ON CONFLICT (slug) DO NOTHING`,
			[crypto.randomUUID(), value.slug, value.number, value.title, value.difficulty, value.topics, value.summary, search, now],
		);
		if (inserted.rowCount === 1) {
			status = 201;
		}
		const found = await tx.query<{ id: string }>('SELECT id FROM problems WHERE slug = $1', [value.slug]);
		targetId = found.rows[0].id;
	});

	const problem = await getProblem(ctx.db, ctx.content, targetId);
	return c.json(problem, status);
}

async function updateProblem(c: Context<AppEnv>): Promise<Response> {
	const ctx = c.get('ctx');
	const id = assertUuid(c.req.param('id') ?? '');
	const data = await parseJsonBody(c, UpdateProblemSchema);
	const prebuilt = data.url !== null ? buildProblemMetadata(data, ctx.content) : null;
	const version = data.version;
	const now = formatTs(ctx.now());

	await ctx.db.tx(async tx => {
		await lockProblem(tx, id);
		const existing = await getProblem(tx, ctx.content, id);
		const value = prebuilt ?? buildProblemMetadata(data, ctx.content, existing.slug);
		const search = searchOf(value.title, value.number, value.topics, value.summary);

		const otherRes = await tx.query<{ exists: boolean }>(
			'SELECT EXISTS(SELECT 1 FROM problems WHERE slug = $1 AND id <> $2) AS exists',
			[value.slug, id],
		);
		if (otherRes.rows[0].exists) {
			throw conflict('duplicate_problem', DUPLICATE_PROBLEM_MESSAGE);
		}
		if (existing.slug !== value.slug && existing.solved) {
			throw conflict('slug_locked', 'Ссылку принятой задачи изменить нельзя.');
		}

		let updatedRowCount: number | null;
		try {
			const updated = await tx.query(
				`UPDATE problems
				 SET slug = $1, number = $2, title = $3, difficulty = $4, topics = $5, summary = $6,
				     search_text = $7, version = version + 1, updated_at = $8
				 WHERE id = $9 AND version = $10`,
				[value.slug, value.number, value.title, value.difficulty, value.topics, value.summary, search, now, id, version],
			);
			updatedRowCount = updated.rowCount;
		} catch (err) {
			if (isPgUniqueViolation(err)) {
				throw conflict('duplicate_problem', DUPLICATE_PROBLEM_MESSAGE);
			}
			throw err;
		}
		assertRowChanged(updatedRowCount);

		if (existing.solved && (existing.difficulty === 'hard' || value.difficulty === 'hard')) {
			await tx.query("INSERT INTO earned_badges (id) VALUES ('first-hard') ON CONFLICT DO NOTHING");
		}
	});

	const problem = await getProblem(ctx.db, ctx.content, id);
	return c.json(problem, 200);
}

async function archiveOrRestoreProblem(c: Context<AppEnv>, archive: boolean): Promise<Response> {
	const ctx = c.get('ctx');
	const id = assertUuid(c.req.param('id') ?? '');
	const { version } = await parseJsonBody(c, VersionBodySchema);
	const now = formatTs(ctx.now());

	await ctx.db.tx(async tx => {
		await lockProblem(tx, id);
		await getProblem(tx, ctx.content, id);
		const sql = archive
			? 'UPDATE problems SET archived_at = $1, version = version + 1, updated_at = $1 WHERE id = $2 AND version = $3'
			: 'UPDATE problems SET archived_at = NULL, version = version + 1, updated_at = $1 WHERE id = $2 AND version = $3';
		const updated = await tx.query(sql, [now, id, version]);
		assertRowChanged(updated.rowCount);
	});

	const problem = await getProblem(ctx.db, ctx.content, id);
	return c.json(problem, 200);
}

export function registerProblemsRoutes(api: Hono<AppEnv>): void {
	api.get('/problem-details', async c => {
		const query = new URL(c.req.url).searchParams;
		const slug = problemSlug(query.has('url') ? query.get('url') : undefined);
		if (slug.startsWith('cf-')) {
			throw new HttpError(400, 'lookup_unavailable', 'Автозаполнение есть только для задач LeetCode.');
		}
		const details = await fetchProblemDetails(c.get('ctx'), slug, c.req.raw.signal);
		return c.json(details, 200);
	});
	api.all('/problem-details', methodNotAllowed(['GET']));

	api.get('/problems', listProblems);
	api.post('/problems', createProblem);
	api.all('/problems', methodNotAllowed(['GET', 'POST']));

	api.get('/problems/:id', async c => {
		const ctx = c.get('ctx');
		const problem = await getProblem(ctx.db, ctx.content, c.req.param('id'));
		return c.json(problem, 200);
	});
	api.patch('/problems/:id', updateProblem);
	api.all('/problems/:id', methodNotAllowed(['GET', 'PATCH']));

	api.post('/problems/:id/archive', c => archiveOrRestoreProblem(c, true));
	api.all('/problems/:id/archive', methodNotAllowed(['POST']));

	api.post('/problems/:id/restore', c => archiveOrRestoreProblem(c, false));
	api.all('/problems/:id/restore', methodNotAllowed(['POST']));
}
