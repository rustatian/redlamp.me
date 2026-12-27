// Zero-regex HTML renderer over the shared remark + parse5 Markdown AST.
// Produces the exact HTML markup expected by web/Sets.tsx, web/Contest.tsx, and web/Poleno.tsx,
// preserving KaTeX \(...\) and \[...\] delimiters for client-side CSSOM rendering.

import * as parse5 from 'parse5';
import { splitTermsTyped, type GlossaryEntry } from './glossary-matcher.ts';
import { parseMarkdown, splitMathSegments, type MarkdownNode } from './markdown.ts';
import type { InlineExercise } from './schemas.ts';

const ALLOWED_RAW_HTML_TAGS = new Set([
	'table',
	'thead',
	'tbody',
	'tr',
	'th',
	'td',
	'caption',
	'details',
	'summary',
	'br',
	'strong',
	'em',
	'code',
	'pre',
	'sup',
	'sub',
]);

const ALLOWED_RAW_HTML_ATTRS = new Set(['scope', 'colspan', 'rowspan']);

const VOID_HTML_TAGS = new Set([
	'area',
	'base',
	'br',
	'col',
	'embed',
	'hr',
	'img',
	'input',
	'link',
	'meta',
	'param',
	'source',
	'track',
	'wbr',
]);

const GLOSSARY_SKIP_TAGS = new Set(['pre', 'code', 'a', 'summary', 'dfn']);

export const GLOSSARY_MARKED_COMMENT = '<!--glossary-marked-->';

interface Parse5HtmlNode {
	nodeName?: string;
	tagName?: string;
	value?: string;
	data?: string;
	attrs?: { name: string; value: string }[];
	childNodes?: Parse5HtmlNode[];
}

/** Return true when url uses https:, http:, a root-relative path (/), or a fragment (#). */
export function isSafeHref(url: string): boolean {
	const trimmed = url.trim();
	if (trimmed.length === 0) return false;
	for (let i = 0; i < trimmed.length; i++) {
		const code = trimmed.charCodeAt(i);
		if (code <= 0x1f || code === 0x7f) return false;
	}
	if (trimmed.startsWith('#')) return true;
	if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
	const colon = trimmed.indexOf(':');
	if (colon <= 0) return false;
	const scheme = trimmed.slice(0, colon).toLowerCase();
	return scheme === 'https' || scheme === 'http';
}

function collectRawHtmlViolations(node: Parse5HtmlNode, label: string, out: string[]): void {
	if (node.tagName) {
		const tag = node.tagName.toLowerCase();
		if (!ALLOWED_RAW_HTML_TAGS.has(tag)) {
			out.push(`${label}: disallowed raw HTML tag <${tag}>`);
		}
		for (const attr of node.attrs ?? []) {
			const name = attr.name.toLowerCase();
			if (!ALLOWED_RAW_HTML_ATTRS.has(name)) {
				out.push(`${label}: disallowed raw HTML attribute "${name}" on <${tag}>`);
			}
		}
	}
	for (const child of node.childNodes ?? []) {
		collectRawHtmlViolations(child, label, out);
	}
}

/** Validate that a Markdown AST contains only safe link URLs and allowlisted raw HTML tags. */
export function validateMarkdownHtmlSafety(tree: MarkdownNode, label: string): string[] {
	const errors: string[] = [];
	const walk = (node: MarkdownRenderNode): void => {
		if (node.type === 'link') {
			const url = node.url ?? '';
			if (!isSafeHref(url)) {
				errors.push(`${label}: disallowed link URL ${JSON.stringify(url)}`);
			}
		} else if (node.type === 'html' && node.value) {
			const fragment = parse5.parseFragment(node.value) as unknown as Parse5HtmlNode;
			collectRawHtmlViolations(fragment, label, errors);
		}
		for (const child of (node.children ?? []) as MarkdownRenderNode[]) {
			walk(child);
		}
	};
	walk(tree as MarkdownRenderNode);
	return errors;
}

export interface RenderMarkdownOptions {
	exercises?: readonly InlineExercise[];
	glossary?: readonly GlossaryEntry[];
}

interface MarkdownRenderNode extends MarkdownNode {
	ordered?: boolean | null;
	start?: number | null;
	spread?: boolean | null;
	url?: string | null;
	title?: string | null;
	align?: (('left' | 'right' | 'center' | null)[] | null);
}

export function escapeHtml(value: string): string {
	let out = '';
	for (let i = 0; i < value.length; i++) {
		const ch = value[i];
		if (ch === '&') out += '&amp;';
		else if (ch === '<') out += '&lt;';
		else if (ch === '>') out += '&gt;';
		else out += ch;
	}
	return out;
}

function escapeAttr(value: string): string {
	let out = '';
	for (let i = 0; i < value.length; i++) {
		const ch = value[i];
		if (ch === '&') out += '&amp;';
		else if (ch === '<') out += '&lt;';
		else if (ch === '>') out += '&gt;';
		else if (ch === '"') out += '&quot;';
		else out += ch;
	}
	return out;
}

function isSimpleId(value: string): boolean {
	if (value.length === 0) return false;
	for (let i = 0; i < value.length; i++) {
		const code = value.charCodeAt(i);
		const lower = code >= 97 && code <= 122;
		const digit = code >= 48 && code <= 57;
		if (!lower && !digit && code !== 45) return false;
	}
	return true;
}

function extractHeadingAnchor(children: MarkdownRenderNode[]): { children: MarkdownRenderNode[]; id?: string } {
	if (children.length === 0) return { children };
	const last = children[children.length - 1];
	if (last.type !== 'text' || typeof last.value !== 'string' || !last.value.endsWith('}')) {
		return { children };
	}
	const open = last.value.lastIndexOf(' {#');
	if (open < 0) return { children };
	const id = last.value.slice(open + 3, last.value.length - 1);
	if (!isSimpleId(id)) return { children };
	const trimmedText = last.value.slice(0, open).trimEnd();
	const next = children.slice(0, -1);
	if (trimmedText.length > 0) {
		next.push({ ...last, value: trimmedText });
	}
	return { children: next, id };
}

function hasNoRunMeta(meta: string | null | undefined): boolean {
	if (!meta) return false;
	return meta.split(' ').some(token => token.trim() === 'no-run');
}

function renderInlineChildren(nodes: readonly MarkdownRenderNode[] | undefined, exercisesById: Map<string, InlineExercise>): string {
	if (!nodes || nodes.length === 0) return '';
	let out = '';
	for (const node of nodes) {
		out += renderInline(node, exercisesById);
	}
	return out;
}

function renderInline(node: MarkdownRenderNode, exercisesById: Map<string, InlineExercise>): string {
	switch (node.type) {
		case 'text':
			return escapeHtml(node.value ?? '');
		case 'inlineCode':
			return `<code>${escapeHtml(node.value ?? '')}</code>`;
		case 'inlineMath':
			return `\\(${escapeHtml(node.value ?? '')}\\)`;
		case 'math':
			return `\\[${escapeHtml(node.value ?? '')}\\]`;
		case 'strong':
			return `<strong>${renderInlineChildren(node.children as MarkdownRenderNode[] | undefined, exercisesById)}</strong>`;
		case 'emphasis':
			return `<em>${renderInlineChildren(node.children as MarkdownRenderNode[] | undefined, exercisesById)}</em>`;
		case 'delete':
			return `<del>${renderInlineChildren(node.children as MarkdownRenderNode[] | undefined, exercisesById)}</del>`;
		case 'break':
			return '<br>';
		case 'html':
			return node.value ?? '';
		case 'link': {
			const rawUrl = node.url ?? '';
			const inner = renderInlineChildren(node.children as MarkdownRenderNode[] | undefined, exercisesById);
			if (!isSafeHref(rawUrl)) {
				return inner;
			}
			const href = escapeAttr(rawUrl.trim());
			const titleAttr = node.title ? ` title="${escapeAttr(node.title)}"` : '';
			return `<a href="${href}"${titleAttr}>${inner}</a>`;
		}
		case 'textDirective': {
			// Preserve colon-prefixed literals such as "20:00" that remark-directive parses as textDirective.
			const body = renderInlineChildren(node.children as MarkdownRenderNode[] | undefined, exercisesById);
			return `:${escapeHtml(node.name ?? '')}${body}`;
		}
		default:
			return renderInlineChildren(node.children as MarkdownRenderNode[] | undefined, exercisesById);
	}
}

function renderListItem(item: MarkdownRenderNode, exercisesById: Map<string, InlineExercise>): string {
	const children = (item.children ?? []) as MarkdownRenderNode[];
	if (children.length === 1 && children[0].type === 'paragraph') {
		return `<li>${renderInlineChildren(children[0].children as MarkdownRenderNode[] | undefined, exercisesById)}</li>`;
	}
	return `<li>${renderBlocks(children, exercisesById)}</li>`;
}

function renderTable(node: MarkdownRenderNode, exercisesById: Map<string, InlineExercise>): string {
	const rows = (node.children ?? []) as MarkdownRenderNode[];
	if (rows.length === 0) return '<table></table>';
	const renderRow = (row: MarkdownRenderNode, cellTag: 'th' | 'td'): string => {
		const cells = (row.children ?? []) as MarkdownRenderNode[];
		const inner = cells
			.map(cell => `<${cellTag}>${renderInlineChildren(cell.children as MarkdownRenderNode[] | undefined, exercisesById)}</${cellTag}>`)
			.join('');
		return `<tr>${inner}</tr>`;
	};
	const head = `<thead>${renderRow(rows[0], 'th')}</thead>`;
	const bodyRows = rows.slice(1).map(row => renderRow(row, 'td')).join('');
	const body = bodyRows.length > 0 ? `<tbody>${bodyRows}</tbody>` : '';
	return `<table>${head}${body}</table>`;
}

function renderCodeBlock(node: MarkdownRenderNode): string {
	const value = escapeHtml(node.value ?? '');
	const lang = (node.lang ?? '').trim();
	const preClass = hasNoRunMeta(node.meta) ? ' class="no-run"' : '';
	if (lang.length === 0 || lang === 'text') {
		return `<pre${preClass}>${value}</pre>`;
	}
	return `<pre${preClass}><code class="language-${escapeAttr(lang)}">${value}</code></pre>`;
}

function renderBlock(node: MarkdownRenderNode, exercisesById: Map<string, InlineExercise>): string {
	switch (node.type) {
		case 'paragraph':
			return `<p>${renderInlineChildren(node.children as MarkdownRenderNode[] | undefined, exercisesById)}</p>`;
		case 'heading': {
			const depth = Math.min(6, Math.max(1, node.depth ?? 2));
			const { children, id } = extractHeadingAnchor((node.children ?? []) as MarkdownRenderNode[]);
			const idAttr = id ? ` id="${escapeAttr(id)}"` : '';
			return `<h${depth}${idAttr}>${renderInlineChildren(children, exercisesById)}</h${depth}>`;
		}
		case 'code':
			return renderCodeBlock(node);
		case 'list': {
			const tag = node.ordered ? 'ol' : 'ul';
			const startAttr = node.ordered && typeof node.start === 'number' && node.start !== 1 ? ` start="${node.start}"` : '';
			const items = ((node.children ?? []) as MarkdownRenderNode[])
				.map(item => renderListItem(item, exercisesById))
				.join('\n');
			return `<${tag}${startAttr}>\n${items}\n</${tag}>`;
		}
		case 'blockquote':
			return `<blockquote>${renderBlocks((node.children ?? []) as MarkdownRenderNode[], exercisesById)}</blockquote>`;
		case 'table':
			return renderTable(node, exercisesById);
		case 'thematicBreak':
			return '<hr>';
		case 'html':
			return node.value ?? '';
		case 'containerDirective': {
			const children = (node.children ?? []) as MarkdownRenderNode[];
			if (node.name === 'lead') {
				if (children.length === 1 && children[0].type === 'paragraph') {
					return `<p class="lead">${renderInlineChildren(children[0].children as MarkdownRenderNode[] | undefined, exercisesById)}</p>`;
				}
				return `<div class="lead">${renderBlocks(children, exercisesById)}</div>`;
			}
			if (node.name === 'rule') {
				return `<div class="rule">${renderBlocks(children, exercisesById)}</div>`;
			}
			return `<div>${renderBlocks(children, exercisesById)}</div>`;
		}
		case 'leafDirective': {
			const id = node.attributes?.id ?? '';
			if (node.name === 'figure' && id) {
				return `<figure data-figure="${escapeAttr(id)}"></figure>`;
			}
			if (node.name === 'exercise' && id) {
				const ex = exercisesById.get(id);
				if (!ex) {
					throw new Error(`unknown inline exercise "${id}"`);
				}
				return `<div class="rule" data-exercise="${escapeAttr(ex.id)}" data-question="${escapeAttr(ex.question)}" data-answer="${escapeAttr(ex.answer)}" data-hint="${escapeAttr(ex.hint)}" data-explanation="${escapeAttr(ex.explanation)}"></div>`;
			}
			return '';
		}
		default:
			return renderBlocks((node.children ?? []) as MarkdownRenderNode[], exercisesById);
	}
}

function renderBlocks(nodes: readonly MarkdownRenderNode[], exercisesById: Map<string, InlineExercise>): string {
	const parts: string[] = [];
	for (const node of nodes) {
		const rendered = renderBlock(node, exercisesById);
		if (rendered.length > 0) parts.push(rendered);
	}
	return parts.join('\n');
}

function hasSkipClass(attrs: readonly { name: string; value: string }[] | undefined): boolean {
	if (!attrs) return false;
	for (const attr of attrs) {
		if (attr.name !== 'class') continue;
		for (const token of attr.value.split(' ')) {
			if (token === 'term' || token === 'katex') return true;
		}
	}
	return false;
}

function renderGlossaryText(text: string, entries: readonly GlossaryEntry[], seen: Set<number>): string {
	const segments = splitMathSegments(text);
	if (segments.some(seg => seg.kind === 'error')) {
		return escapeHtml(text);
	}
	let out = '';
	for (const seg of segments) {
		if (seg.kind === 'math') {
			out += seg.displayMode ? `\\[${escapeHtml(seg.tex)}\\]` : `\\(${escapeHtml(seg.tex)}\\)`;
			continue;
		}
		if (seg.kind !== 'text') continue;
		for (const part of splitTermsTyped(seg.value, entries, seen)) {
			if (typeof part === 'string') {
				out += escapeHtml(part);
			} else {
				out += `<dfn class="term" tabindex="0" data-tip="${escapeAttr(part.tip)}" aria-describedby="term-tip-${part.index}">${escapeHtml(part.term)}</dfn>`;
			}
		}
	}
	return out;
}

function serializeWithGlossary(
	node: Parse5HtmlNode,
	entries: readonly GlossaryEntry[],
	seen: Set<number>,
	skip: boolean,
): string {
	if (node.nodeName === '#text') {
		const raw = node.value ?? '';
		return skip ? escapeHtml(raw) : renderGlossaryText(raw, entries, seen);
	}
	if (node.nodeName === '#comment') {
		return `<!--${node.data ?? ''}-->`;
	}
	if (node.tagName) {
		const tag = node.tagName.toLowerCase();
		let attrs = '';
		for (const attr of node.attrs ?? []) {
			attrs += ` ${attr.name}="${escapeAttr(attr.value)}"`;
		}
		if (VOID_HTML_TAGS.has(tag)) {
			return `<${tag}${attrs}>`;
		}
		const childSkip = skip || GLOSSARY_SKIP_TAGS.has(tag) || hasSkipClass(node.attrs);
		let inner = '';
		for (const child of node.childNodes ?? []) {
			inner += serializeWithGlossary(child, entries, seen, childSkip);
		}
		return `<${tag}${attrs}>${inner}</${tag}>`;
	}
	let inner = '';
	for (const child of node.childNodes ?? []) {
		inner += serializeWithGlossary(child, entries, seen, skip);
	}
	return inner;
}

/** Pre-mark the first prose use of each glossary entry in rendered HTML without touching code, links, summaries, or KaTeX math. */
export function markGlossaryInHtml(html: string, entries: readonly GlossaryEntry[]): string {
	if (html.length === 0 || entries.length === 0) return html;
	const fragment = parse5.parseFragment(html) as unknown as Parse5HtmlNode;
	const seen = new Set<number>();
	return `${serializeWithGlossary(fragment, entries, seen, false)}${GLOSSARY_MARKED_COMMENT}`;
}

/** Render repository Markdown AST to HTML with directives, exercises, figures, and KaTeX delimiters intact. */
export function renderMarkdownTreeToHtml(tree: MarkdownNode, options: RenderMarkdownOptions = {}): string {
	if (tree.mathErrors && tree.mathErrors.length > 0) {
		throw new Error(`malformed KaTeX delimiter: ${tree.mathErrors[0]}`);
	}
	const exercisesById = new Map<string, InlineExercise>();
	for (const ex of options.exercises ?? []) {
		exercisesById.set(ex.id, ex);
	}
	const html = renderBlocks((tree.children ?? []) as MarkdownRenderNode[], exercisesById);
	return options.glossary && options.glossary.length > 0 ? markGlossaryInHtml(html, options.glossary) : html;
}

/** Parse and render repository Markdown source to HTML. */
export function renderMarkdownToHtml(source: string, options: RenderMarkdownOptions = {}): string {
	return renderMarkdownTreeToHtml(parseMarkdown(source), options);
}
