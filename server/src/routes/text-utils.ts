import * as parse5 from 'parse5';
import type { DefaultTreeAdapterTypes } from 'parse5';
import { isJsSpace } from '../../../shared/whitespace.ts';
import type { ContentStore } from '../context.ts';
import { truncateUtf16 } from '../http.ts';

const HIDDEN_TAGS = new Set(['script', 'style', 'template', 'svg']);
const HEADING_DEPTHS: Readonly<Record<string, number>> = { h1: 1, h2: 2, h3: 3, h4: 4 };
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

function isAsciiDigit(code: number): boolean {
	return code >= 48 && code <= 57;
}

function isAsciiLower(code: number): boolean {
	return code >= 97 && code <= 122;
}

function trimJsSpaces(value: string): string {
	let start = 0;
	let end = value.length;
	while (start < end && isJsSpace(value.charCodeAt(start))) start++;
	while (end > start && isJsSpace(value.charCodeAt(end - 1))) end--;
	return value.slice(start, end);
}

/** Truncate text to at most max UTF-16 code units and append " [cut]" when cut. */
export function clipText(value: string, max: number): string {
	const { text, truncated } = truncateUtf16(value, max);
	return truncated ? `${text} [cut]` : text;
}

/** Format a runner execution error with an optional 1-based line prefix. */
export function formatRunnerError(error: { message: string; line: number | null }): string {
	return error.line !== null && error.line > 0 ? `Строка ${error.line}: ${error.message}` : error.message;
}

function parseCodeforcesSlug(slug: string): { contest: string; index: string } | null {
	if (!slug.startsWith('cf-')) return null;
	const rest = slug.slice(3);
	const dash = rest.indexOf('-');
	if (dash <= 0) return null;
	const contest = rest.slice(0, dash);
	const index = rest.slice(dash + 1);
	for (let i = 0; i < contest.length; i++) {
		if (!isAsciiDigit(contest.charCodeAt(i))) return null;
	}
	const validIndex =
		(index.length === 1 && isAsciiLower(index.charCodeAt(0))) ||
		(index.length === 2 && isAsciiLower(index.charCodeAt(0)) && isAsciiDigit(index.charCodeAt(1)));
	if (!validIndex) return null;
	return { contest, index };
}

/** Return the canonical LeetCode or Codeforces URL for a problem slug. */
export function problemCanonicalUrl(slug: string): string {
	const cf = parseCodeforcesSlug(slug);
	if (cf) {
		return `https://codeforces.com/problemset/problem/${cf.contest}/${cf.index.toUpperCase()}`;
	}
	return `https://leetcode.com/problems/${slug}/`;
}

/** Return true when slug identifies a built-in custom practice problem. */
export function isCustomProblem(content: ContentStore, slug: string): boolean {
	return content.getProblem(slug)?.source.kind === 'custom';
}

/** Return the problem URL from content (preserving null for custom tasks), else the canonical external URL. */
export function resolveProblemUrl(content: ContentStore, slug: string): string | null {
	const contentProblem = content.getProblem(slug);
	return contentProblem ? contentProblem.url : problemCanonicalUrl(slug);
}

/** Return the short display label for a problem slug, optional LeetCode number, and optional source kind. */
export function taskLabel(
	slug: string,
	number: number | null | undefined,
	sourceKind?: 'leetcode' | 'codeforces' | 'olympiad' | 'custom',
): string {
	if (sourceKind === 'custom') {
		return 'Тренажёр';
	}
	const cf = parseCodeforcesSlug(slug);
	if (cf) {
		return `Codeforces ${cf.contest}${cf.index.toUpperCase()}`;
	}
	if (number !== null && number !== undefined && number !== 0) {
		return `LeetCode ${String(number)}`;
	}
	return 'LeetCode';
}

function replaceNbsp(value: string): string {
	return value.includes('\u00a0') ? value.replaceAll('\u00a0', ' ') : value;
}

function walkHtmlNodes(
	nodes: readonly DefaultTreeAdapterTypes.ChildNode[],
	parts: string[],
	formatMarkdownHeadings: boolean,
): void {
	for (const node of nodes) {
		if (parse5.defaultTreeAdapter.isTextNode(node)) {
			if (node.value) parts.push(replaceNbsp(node.value));
			continue;
		}
		if (!parse5.defaultTreeAdapter.isElementNode(node)) continue;
		const tag = node.tagName.toLowerCase();
		if (HIDDEN_TAGS.has(tag)) continue;
		if (formatMarkdownHeadings && tag === 'sup') {
			parts.push('^(');
			walkHtmlNodes(node.childNodes, parts, true);
			parts.push(')');
			continue;
		}
		const headingDepth = HEADING_DEPTHS[tag];
		if (headingDepth !== undefined) {
			parts.push(formatMarkdownHeadings ? `\n${'#'.repeat(headingDepth)} ` : '\n');
			walkHtmlNodes(node.childNodes, parts, formatMarkdownHeadings);
			parts.push('\n');
			continue;
		}
		if (BLOCK_TAGS.has(tag)) {
			parts.push('\n');
			walkHtmlNodes(node.childNodes, parts, formatMarkdownHeadings);
			parts.push('\n');
			continue;
		}
		walkHtmlNodes(node.childNodes, parts, formatMarkdownHeadings);
	}
}

function normalizePlainLine(line: string): string {
	let leadEnd = 0;
	while (leadEnd < line.length && (line[leadEnd] === ' ' || line[leadEnd] === '\t')) {
		leadEnd++;
	}
	if (leadEnd === line.length) return '';
	let out = line.slice(0, leadEnd);
	let pendingSpace = false;
	for (let i = leadEnd; i < line.length; i++) {
		const ch = line[i];
		if (ch === ' ' || ch === '\t') {
			pendingSpace = true;
		} else {
			if (pendingSpace) {
				out += ' ';
				pendingSpace = false;
			}
			out += ch;
		}
	}
	return out;
}

/** Extract raw text from HTML with block line breaks, skipping hidden tags and without heading prefixes. */
export function htmlRawText(html: string): string {
	const fragment = parse5.parseFragment(html);
	const parts: string[] = [];
	walkHtmlNodes(fragment.childNodes, parts, false);
	return parts.join('').replaceAll('\r\n', '\n').replaceAll('\r', '\n');
}

/** Convert HTML to plain text: drop hidden tags, preserve block line breaks, and mark h1-h4 headings. */
export function htmlText(html: string): string {
	const fragment = parse5.parseFragment(html);
	const parts: string[] = [];
	walkHtmlNodes(fragment.childNodes, parts, true);
	const raw = parts.join('').replaceAll('\r\n', '\n').replaceAll('\r', '\n');
	const lines: string[] = [];
	for (const rawLine of raw.split('\n')) {
		const normalized = normalizePlainLine(rawLine);
		if (normalized.length > 0) lines.push(normalized);
	}
	return trimJsSpaces(lines.join('\n'));
}
