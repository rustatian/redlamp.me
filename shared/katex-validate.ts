// CI-only KaTeX CSP validator using parse5 DOM traversal.
// Kept separate from shared/markdown.ts so production server bundles do not ship katex.

import katex from 'katex';
import * as parse5 from 'parse5';
import type { DefaultTreeAdapterTypes } from 'parse5';
import type { MarkdownNode } from './markdown.ts';
import { splitMathSegments } from './math-segments.ts';

/**
 * Render one KaTeX formula with strict CSP settings and verify via `parse5` DOM traversal
 * that no `<svg>` or MathML `<m*>` element carries an inline `style` attribute or trust fallback.
 */
export function validateKatexCsp(
	tex: string,
	displayMode: boolean,
	macros: Record<string, string>,
): string | null {
	let rendered: string;
	try {
		rendered = katex.renderToString(tex, {
			displayMode,
			throwOnError: true,
			strict: 'error',
			trust: false,
			macros,
		});
	} catch (err) {
		return err instanceof Error ? err.message : String(err);
	}
	const fragment = parse5.parseFragment(rendered);
	const checkNode = (node: DefaultTreeAdapterTypes.Node): string | null => {
		if ('tagName' in node) {
			const tag = node.tagName.toLowerCase();
			for (const attr of node.attrs) {
				if (attr.name === 'style') {
					if (tag === 'svg' || (tag.length >= 2 && tag.startsWith('m'))) {
						return 'a style attribute';
					}
					if (attr.value.toLowerCase().includes('color:#cc0000')) {
						return 'a command that needs the trust option';
					}
				}
			}
		}
		if ('childNodes' in node) {
			for (const child of node.childNodes) {
				const err = checkNode(child);
				if (err !== null) return err;
			}
		}
		return null;
	};
	return checkNode(fragment);
}

/** Validate all KaTeX formulas in a plain text string (e.g., quiz card fields) using `parse5` CSP checks. */
export function validateKatexInText(
	text: string,
	where: string,
	macros: Record<string, string> = {},
): string[] {
	const errors: string[] = [];
	for (const seg of splitMathSegments(text)) {
		if (seg.kind === 'error') {
			errors.push(`${where}: ${seg.message}`);
		} else if (seg.kind === 'math') {
			const problem = validateKatexCsp(seg.tex, seg.displayMode, macros);
			if (problem !== null) {
				errors.push(`${where}: KaTeX error in ${JSON.stringify(seg.tex.slice(0, 60))}: ${problem}`);
			}
		}
	}
	return errors;
}

/** Validate all KaTeX formulas across a parsed Markdown AST (including HTML tables) using `parse5`. */
export function validateKatexInMarkdown(tree: MarkdownNode, where: string): string[] {
	const macros: Record<string, string> = {};
	const errors: string[] = [];
	for (const err of tree.mathErrors ?? []) {
		errors.push(`${where}: ${err}`);
	}

	const checkHtmlNode = (html: string): void => {
		const fragment = parse5.parseFragment(html);
		const walkHtml = (node: DefaultTreeAdapterTypes.Node): void => {
			if (node.nodeName === '#comment') return;
			if ('tagName' in node && (node.tagName === 'code' || node.tagName === 'pre')) return;
			if (node.nodeName === '#text' && 'value' in node) {
				errors.push(...validateKatexInText(node.value, where, macros));
				return;
			}
			if ('childNodes' in node) {
				for (const child of node.childNodes) walkHtml(child);
			}
		};
		walkHtml(fragment);
	};

	const visit = (node: MarkdownNode): void => {
		if (node.type === 'code' || node.type === 'inlineCode' || node.type === 'leafDirective') return;
		if ((node.type === 'inlineMath' || node.type === 'math') && typeof node.value === 'string') {
			const problem = validateKatexCsp(node.value, node.type === 'math', macros);
			if (problem !== null) {
				errors.push(`${where}: KaTeX error in ${JSON.stringify(node.value.slice(0, 60))}: ${problem}`);
			}
			return;
		}
		if (node.type === 'html' && typeof node.value === 'string') {
			checkHtmlNode(node.value);
			return;
		}
		for (const child of node.children ?? []) visit(child);
	};
	visit(tree);
	return errors;
}
