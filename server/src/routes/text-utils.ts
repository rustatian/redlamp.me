import * as parse5 from 'parse5';
import { truncateUtf16 } from '../http.ts';

export const HIDDEN_TAGS = new Set(['script', 'style', 'template', 'svg']);
export const HEADING_DEPTHS: Readonly<Record<string, number>> = { h1: 1, h2: 2, h3: 3, h4: 4 };
export const BLOCK_TAGS = new Set([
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

interface AstNode {
	nodeName: string;
	tagName?: string;
	value?: string;
	childNodes?: AstNode[];
}

function isAsciiDigit(code: number): boolean {
	return code >= 48 && code <= 57;
}

function isAsciiLower(code: number): boolean {
	return code >= 97 && code <= 122;
}

/** Return true when code is ECMAScript white space. */
export function isJsSpace(code: number): boolean {
	if (code === 0x20 || (code >= 0x09 && code <= 0x0d) || code === 0xa0) return true;
	if (code < 0x1680) return false;
	return (
		code === 0x1680 ||
		(code >= 0x2000 && code <= 0x200a) ||
		code === 0x2028 ||
		code === 0x2029 ||
		code === 0x202f ||
		code === 0x205f ||
		code === 0x3000 ||
		code === 0xfeff
	);
}

/** Trim ECMAScript whitespace from both ends of value. */
export function trimJsSpaces(value: string): string {
	let start = 0;
	let end = value.length;
	while (start < end && isJsSpace(value.charCodeAt(start))) start++;
	while (end > start && isJsSpace(value.charCodeAt(end - 1))) end--;
	return value.slice(start, end);
}

/** Collapse runs of ECMAScript whitespace to one ASCII space and trim ends. */
export function squashSpaces(value: string): string {
	let out = '';
	let inSpace = false;
	for (let i = 0; i < value.length; i++) {
		if (isJsSpace(value.charCodeAt(i))) {
			if (out.length > 0) inSpace = true;
		} else {
			if (inSpace) {
				out += ' ';
				inSpace = false;
			}
			out += value[i];
		}
	}
	return out;
}

/** Truncate text to at most max UTF-16 code units and append " [cut]" when cut. */
export function clipText(value: string, max: number): string {
	const { text, truncated } = truncateUtf16(value, max);
	return truncated ? `${text} [cut]` : text;
}

/** Format a runner execution error with an optional 1-based line prefix. */
export function formatRunnerError(error: { message: string; line: number | null }): string {
	return error.line != null && error.line > 0 ? `Строка ${error.line}: ${error.message}` : error.message;
}

/** Parse a Codeforces slug (cf-<contest>-<index>) into its contest ID and lowercase problem index. */
export function parseCodeforcesSlug(slug: string): { contest: string; index: string } | null {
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

/** Return the short display label for a problem slug and optional LeetCode number. */
export function taskLabel(slug: string, number: number | null | undefined): string {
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
	return value.includes('\u00a0') ? value.split('\u00a0').join(' ') : value;
}

function walkHtmlText(node: AstNode, parts: string[]): void {
	if (node.nodeName === '#text') {
		if (node.value) parts.push(replaceNbsp(node.value));
		return;
	}
	const tag = node.tagName;
	if (tag) {
		if (HIDDEN_TAGS.has(tag)) return;
		if (tag === 'sup') {
			parts.push('^(');
			for (const child of node.childNodes ?? []) walkHtmlText(child, parts);
			parts.push(')');
			return;
		}
		const headingDepth = HEADING_DEPTHS[tag];
		if (headingDepth !== undefined) {
			parts.push(`\n${'#'.repeat(headingDepth)} `);
			for (const child of node.childNodes ?? []) walkHtmlText(child, parts);
			parts.push('\n');
			return;
		}
		if (BLOCK_TAGS.has(tag)) {
			parts.push('\n');
			for (const child of node.childNodes ?? []) walkHtmlText(child, parts);
			parts.push('\n');
			return;
		}
	}
	for (const child of node.childNodes ?? []) walkHtmlText(child, parts);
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

/** Convert HTML to plain text: drop hidden tags, preserve block line breaks, and mark h1-h4 headings. */
export function htmlText(html: string): string {
	const fragment = parse5.parseFragment(html) as unknown as AstNode;
	const parts: string[] = [];
	walkHtmlText(fragment, parts);
	const raw = parts.join('').split('\r\n').join('\n').split('\r').join('\n');
	const lines: string[] = [];
	for (const rawLine of raw.split('\n')) {
		const normalized = normalizePlainLine(rawLine);
		if (normalized.length > 0) lines.push(normalized);
	}
	return trimJsSpaces(lines.join('\n'));
}
