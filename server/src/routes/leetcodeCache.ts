import { parseFragment } from 'parse5';
import { z } from 'zod';
import type { TestCase, TestSpec } from '../../../shared/leetcode.ts';
import type { AppContext, QueryExecutor } from '../context.ts';

export const LEETCODE_CACHE_FIELDS = 'metaData exampleTestcaseList content codeSnippets { langSlug code }';

export interface CachedLeetCodeTests {
	spec: TestSpec;
	cases: TestCase[];
}

export interface LeetCodeCacheEntry {
	statementText: string;
	starterCode: string;
	tests: CachedLeetCodeTests | null;
	fetchedAt: Date;
}

const CachedTestCaseSchema = z.object({
	input: z.string(),
	expected: z.string().nullable(),
});

const CachedCallSpecSchema = z.object({
	mode: z.literal('call'),
	method: z.string().min(1),
	check: z.enum(['return', 'arg0', 'prefix']).optional(),
	order: z.enum(['exact', 'any', 'any-nested']).optional(),
});

const CachedTestsSchema = z.object({
	spec: CachedCallSpecSchema,
	cases: z.array(CachedTestCaseSchema),
});

const LeetCodeQuestionMetaSchema = z.object({
	metaData: z.string().nullable().optional().transform(v => v ?? ''),
	exampleTestcaseList: z.array(z.string()).nullable().optional().transform(v => v ?? []),
	content: z.string().nullable().optional().transform(v => v ?? null),
	codeSnippets: z
		.array(
			z.object({
				langSlug: z.string(),
				code: z.string(),
			}),
		)
		.nullable()
		.optional()
		.transform(v => v ?? []),
});

const LeetCodeMetaDataSchema = z.object({
	name: z.string().nullable().optional().transform(v => v ?? ''),
	manual: z.boolean().nullable().optional().transform(v => v ?? false),
	params: z.array(z.object({ type: z.string() })).nullable().optional(),
	return: z.object({ type: z.string() }).nullable().optional(),
	output: z
		.object({
			paramindex: z.number().nullable().optional(),
		})
		.nullable()
		.optional(),
});

const PYTHON_KEYWORDS: Readonly<Record<string, string>> = {
	true: 'True',
	false: 'False',
	null: 'None',
};

const HIDDEN_TAGS = new Set(['script', 'style', 'template', 'svg']);
const BLOCK_TAGS = new Set([
	'address',
	'article',
	'aside',
	'blockquote',
	'br',
	'dd',
	'details',
	'div',
	'dl',
	'dt',
	'figcaption',
	'figure',
	'footer',
	'h1',
	'h2',
	'h3',
	'h4',
	'h5',
	'h6',
	'header',
	'hr',
	'li',
	'main',
	'nav',
	'ol',
	'p',
	'pre',
	'section',
	'summary',
	'table',
	'td',
	'th',
	'tr',
	'ul',
]);

function isWordChar(code: number): boolean {
	return (
		(code >= 48 && code <= 57) ||
		(code >= 65 && code <= 90) ||
		(code >= 97 && code <= 122) ||
		code === 95
	);
}

function hasUpperAscii(value: string): boolean {
	for (let i = 0; i < value.length; i++) {
		const code = value.charCodeAt(i);
		if (code >= 65 && code <= 90) return true;
	}
	return false;
}

/** Convert JSON literals to Python literals while keeping string tokens unchanged. */
export function jsonToPythonLiteral(value: string): string {
	let out = '';
	let i = 0;
	while (i < value.length) {
		const ch = value[i];
		if (ch === '"') {
			const start = i;
			i++;
			while (i < value.length) {
				if (value[i] === '\\' && i + 1 < value.length) {
					i += 2;
					continue;
				}
				if (value[i] === '"') {
					i++;
					break;
				}
				i++;
			}
			out += value.slice(start, i);
			continue;
		}
		if (isWordChar(value.charCodeAt(i))) {
			const start = i;
			while (i < value.length && isWordChar(value.charCodeAt(i))) {
				i++;
			}
			const token = value.slice(start, i);
			out += PYTHON_KEYWORDS[token] ?? token;
			continue;
		}
		out += ch;
		i++;
	}
	return out;
}

interface Parse5Node {
	nodeName: string;
	value?: string;
	childNodes?: Parse5Node[];
}

function collectPlainText(node: Parse5Node, out: string[], preserveHeadings: boolean): void {
	const name = node.nodeName.toLowerCase();
	if (name === '#text') {
		out.push((node.value ?? '').replaceAll('\u00a0', ' '));
		return;
	}
	if (HIDDEN_TAGS.has(name) || name === '#comment') {
		return;
	}
	if (preserveHeadings && name === 'sup') {
		const inner: string[] = [];
		for (const child of node.childNodes ?? []) {
			collectPlainText(child, inner, preserveHeadings);
		}
		out.push(`^(${inner.join('')})`);
		return;
	}
	if (preserveHeadings && (name === 'h1' || name === 'h2' || name === 'h3' || name === 'h4')) {
		const level = Number(name.slice(1));
		out.push(`\n${'#'.repeat(level)} `);
		for (const child of node.childNodes ?? []) {
			collectPlainText(child, out, preserveHeadings);
		}
		out.push('\n');
		return;
	}
	const isBlock = BLOCK_TAGS.has(name);
	if (isBlock && preserveHeadings) out.push('\n');
	for (const child of node.childNodes ?? []) {
		collectPlainText(child, out, preserveHeadings);
	}
	if (isBlock && preserveHeadings) out.push('\n');
}

function normalizeStatementLines(raw: string): string {
	const lines = raw.replaceAll('\r\n', '\n').replaceAll('\r', '\n').split('\n');
	const kept: string[] = [];
	for (const line of lines) {
		let collapsed = '';
		let seenNonSpace = false;
		let pendingSpace = false;
		for (let i = 0; i < line.length; i++) {
			const ch = line[i];
			if (ch === ' ' || ch === '\t') {
				if (seenNonSpace) {
					pendingSpace = true;
				} else {
					collapsed += ch;
				}
			} else {
				if (pendingSpace) {
					collapsed += ' ';
					pendingSpace = false;
				}
				seenNonSpace = true;
				collapsed += ch;
			}
		}
		let end = collapsed.length;
		while (end > 0 && (collapsed[end - 1] === ' ' || collapsed[end - 1] === '\t')) {
			end--;
		}
		const trimmedLine = collapsed.slice(0, end);
		if (trimmedLine.length > 0) {
			kept.push(trimmedLine);
		}
	}
	return kept.join('\n').trim();
}

/** Convert LeetCode HTML statement into plain text with Markdown headings and superscripts. */
export function htmlToPlainText(html: string): string {
	const root = parseFragment(html) as unknown as Parse5Node;
	const parts: string[] = [];
	collectPlainText(root, parts, true);
	return normalizeStatementLines(parts.join(''));
}

function collectRawText(node: Parse5Node, out: string[]): void {
	const name = node.nodeName.toLowerCase();
	if (name === '#text') {
		out.push((node.value ?? '').replaceAll('\u00a0', ' '));
		return;
	}
	if (name === '#comment' || HIDDEN_TAGS.has(name)) return;
	const isBlock = BLOCK_TAGS.has(name);
	if (isBlock) out.push('\n');
	for (const child of node.childNodes ?? []) {
		collectRawText(child, out);
	}
	if (isBlock) out.push('\n');
}

export function extractExampleOutputs(html: string): string[] {
	const root = parseFragment(html) as unknown as Parse5Node;
	const parts: string[] = [];
	collectRawText(root, parts);
	const plain = parts.join('').replaceAll('\r\n', '\n').replaceAll('\r', '\n');
	const outputs: string[] = [];
	for (const line of plain.split('\n')) {
		const trimmedStart = line.trimStart();
		if (!trimmedStart.startsWith('Output:')) continue;
		const rest = trimmedStart.slice('Output:'.length).trim();
		if (rest.length > 0) {
			outputs.push(jsonToPythonLiteral(rest));
		}
	}
	return outputs;
}

interface CacheRow {
	statement_text: string;
	starter_code: string;
	tests_json: unknown;
	fetched_at: Date | string;
}

/** Read a cached LeetCode metadata row from Postgres. Throws on corrupt tests_json. */
export async function readLeetCodeCache(db: QueryExecutor, slug: string): Promise<LeetCodeCacheEntry | null> {
	const res = await db.query<CacheRow>(
		'SELECT statement_text, starter_code, tests_json, fetched_at FROM problem_leetcode_cache WHERE slug = $1',
		[slug],
	);
	if (res.rows.length === 0) return null;
	const row = res.rows[0];
	let tests: CachedLeetCodeTests | null = null;
	if (row.tests_json !== null && row.tests_json !== undefined) {
		const parsed = CachedTestsSchema.safeParse(row.tests_json);
		if (!parsed.success) {
			throw new Error('invalid cached tests_json');
		}
		tests = parsed.data;
	}
	const fetchedAt = row.fetched_at instanceof Date ? row.fetched_at : new Date(row.fetched_at);
	return {
		statementText: row.statement_text,
		starterCode: row.starter_code,
		tests,
		fetchedAt,
	};
}

/** Upsert LeetCode metadata into problem_leetcode_cache. */
export async function writeLeetCodeCache(
	db: QueryExecutor,
	slug: string,
	entry: LeetCodeCacheEntry,
): Promise<void> {
	const testsArg = entry.tests ? JSON.stringify(entry.tests) : null;
	await db.query(
		`INSERT INTO problem_leetcode_cache (slug, statement_text, starter_code, tests_json, fetched_at)
		 VALUES ($1, $2, $3, $4::jsonb, $5)
		 ON CONFLICT (slug) DO UPDATE SET
		   statement_text = EXCLUDED.statement_text,
		   starter_code = EXCLUDED.starter_code,
		   tests_json = EXCLUDED.tests_json,
		   fetched_at = EXCLUDED.fetched_at`,
		[slug, entry.statementText, entry.starterCode, testsArg, entry.fetchedAt.toISOString()],
	);
}

/** Query LeetCode GraphQL once for statement text, Python 3 starter code, and example tests. */
export async function fetchLeetCodeMeta(
	ctx: AppContext,
	titleSlug: string,
	signal?: AbortSignal,
): Promise<LeetCodeCacheEntry | null> {
	if (!ctx.leetcode) return null;
	const raw = await ctx.leetcode.question(titleSlug, LEETCODE_CACHE_FIELDS, signal);
	if (raw === null) return null;
	const parsedQuestion = LeetCodeQuestionMetaSchema.safeParse(raw);
	if (!parsedQuestion.success) {
		throw new Error('invalid LeetCode question payload');
	}
	const question = parsedQuestion.data;
	const entry: LeetCodeCacheEntry = {
		statementText: '',
		starterCode: '',
		tests: null,
		fetchedAt: new Date(ctx.now().getTime()),
	};
	for (const snippet of question.codeSnippets) {
		if (snippet.langSlug === 'python3') {
			entry.starterCode = snippet.code;
			break;
		}
	}
	const content = question.content ?? '';
	if (question.content !== null) {
		entry.statementText = htmlToPlainText(content);
	}
	if (question.metaData.trim().length === 0) {
		return entry;
	}
	let rawMeta: unknown;
	try {
		rawMeta = JSON.parse(question.metaData);
	} catch {
		throw new Error('malformed LeetCode metaData JSON');
	}
	const parsedMeta = LeetCodeMetaDataSchema.safeParse(rawMeta);
	if (!parsedMeta.success) {
		throw new Error('invalid LeetCode metaData structure');
	}
	const meta = parsedMeta.data;
	if (!meta.name || meta.manual || !meta.params || !meta.return) {
		return entry;
	}
	for (const item of [...meta.params, meta.return]) {
		if (hasUpperAscii(item.type)) {
			return entry;
		}
	}
	const outputs = extractExampleOutputs(content);
	const spec: TestSpec =
		meta.output?.paramindex === 0
			? { mode: 'call', method: meta.name, check: 'arg0' }
			: { mode: 'call', method: meta.name };
	const cases: TestCase[] = question.exampleTestcaseList.map((input, idx) => ({
		input: jsonToPythonLiteral(`[${input.replaceAll('\n', ',')}]`),
		expected: outputs.length === question.exampleTestcaseList.length ? outputs[idx] : null,
	}));
	entry.tests = { spec, cases };
	return entry;
}

/**
 * Return cached LeetCode metadata from Postgres.
 * Populates problem_leetcode_cache on miss with per-slug singleflight deduplication.
 */
export async function getLeetCodeMeta(
	ctx: AppContext,
	slug: string,
	signal?: AbortSignal,
): Promise<LeetCodeCacheEntry | null> {
	try {
		const cached = await readLeetCodeCache(ctx.db, slug);
		if (cached !== null) return cached;
	} catch {
		// Treat corrupt cache entries as misses so a live fetch can repair them.
	}
	if (signal?.aborted || !ctx.leetcode) {
		return null;
	}
	try {
		return await ctx.leetcode.singleflight(
			`meta:${slug}`,
			async () => {
				try {
					const cached = await readLeetCodeCache(ctx.db, slug);
					if (cached !== null) return cached;
				} catch {
					// Proceed to live fetch to repair corrupt cache row.
				}
				const fetchSignal = AbortSignal.timeout(6_000);
				const entry = await fetchLeetCodeMeta(ctx, slug, fetchSignal);
				if (entry === null) return null;
				if (entry.statementText !== '' || entry.starterCode !== '' || entry.tests !== null) {
					try {
						await writeLeetCodeCache(ctx.db, slug, entry);
					} catch {
						// Return fetched metadata even when cache persistence fails.
					}
				}
				return entry;
			},
			signal,
		);
	} catch {
		return null;
	}
}
