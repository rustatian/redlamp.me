// Zero-regex HTML renderer over the shared remark + parse5 Markdown AST.
// Produces the exact HTML markup expected by web/Sets.tsx, web/Contest.tsx, and web/Poleno.tsx,
// preserving KaTeX \(...\) and \[...\] delimiters for client-side CSSOM rendering.

import { parseMarkdown, type MarkdownNode } from './markdown.ts';
import type { InlineExercise } from './schemas.ts';

export interface RenderMarkdownOptions {
	exercises?: readonly InlineExercise[];
}

interface MarkdownRenderNode extends MarkdownNode {
	ordered?: boolean | null;
	start?: number | null;
	spread?: boolean | null;
	url?: string | null;
	title?: string | null;
	align?: (('left' | 'right' | 'center' | null)[] | null);
}

function escapeHtml(value: string): string {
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
			const href = escapeAttr(node.url ?? '');
			const titleAttr = node.title ? ` title="${escapeAttr(node.title)}"` : '';
			return `<a href="${href}"${titleAttr}>${renderInlineChildren(node.children as MarkdownRenderNode[] | undefined, exercisesById)}</a>`;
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

/** Render repository Markdown AST to HTML with directives, exercises, figures, and KaTeX delimiters intact. */
export function renderMarkdownTreeToHtml(tree: MarkdownNode, options: RenderMarkdownOptions = {}): string {
	const exercisesById = new Map<string, InlineExercise>();
	for (const ex of options.exercises ?? []) {
		exercisesById.set(ex.id, ex);
	}
	return renderBlocks((tree.children ?? []) as MarkdownRenderNode[], exercisesById);
}

/** Parse and render repository Markdown source to HTML. */
export function renderMarkdownToHtml(source: string, options: RenderMarkdownOptions = {}): string {
	return renderMarkdownTreeToHtml(parseMarkdown(source), options);
}
