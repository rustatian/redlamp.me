import katex from 'katex';
import renderMathInElement from 'katex/contrib/auto-render';
import { splitMathSegments } from '../shared/math-segments';

// The lesson loads this entry only when its HTML has a formula. katex.render sets styles through the CSSOM, so the page CSP allows them.
// When the styles do not load, formulas stay as TeX until a later call loads them.
let css: Promise<unknown> | null = null;

function loadCss() {
	return (css ??= new Promise((resolve, reject) => {
		const link = document.createElement('link');
		link.rel = 'stylesheet';
		link.href = '/assets/katex/katex.min.css';
		link.onload = resolve;
		link.onerror = error => {
			css = null;
			link.remove();
			reject(error);
		};
		document.head.append(link);
	}));
}

const STYLED = 'a style attribute';
const UNTRUSTED = 'a command that needs the trust option';

type SafeMathPart =
	| { kind: 'text'; text: string }
	| { kind: 'math'; tex: string; display: boolean; raw: string };

type FormulaValidator = (tex: string, displayMode: boolean, macros: Record<string, string>) => string | null;

// Validates one formula against the page CSP rules before rendering to the DOM.
// KaTeX calls setAttribute("style", ...) on SVG and MathML nodes, which strict style-src blocks.
export function formulaProblem(tex: string, displayMode: boolean, macros: Record<string, string> = {}): string | null {
	let output: string;
	try {
		output = katex.renderToString(tex, { displayMode, throwOnError: true, strict: 'error', trust: false, macros });
	} catch (error) {
		return error instanceof Error ? error.message : String(error);
	}
	const doc = new DOMParser().parseFromString(output, 'text/html');
	for (const el of doc.body.querySelectorAll('[style]')) {
		const tag = el.localName.toLowerCase();
		if (tag === 'svg' || (tag.length >= 2 && tag.startsWith('m'))) return STYLED;
		const style = el.getAttribute('style') ?? '';
		if (style.toLowerCase().includes('color:#cc0000')) return UNTRUSTED;
	}
	return null;
}

// Splits quote text into plain text and CSP-safe math segments. Any invalid or unsafe formula stays plain text.
export function prepareSafeMath(text: string, checkFormula: FormulaValidator = formulaProblem): SafeMathPart[] {
	const parts: SafeMathPart[] = [];
	let cursor = 0;
	for (const seg of splitMathSegments(text)) {
		if (seg.kind === 'text') {
			parts.push({ kind: 'text', text: seg.value });
			cursor += seg.value.length;
		} else if (seg.kind === 'math') {
			const raw = seg.displayMode ? `\\[${seg.tex}\\]` : `\\(${seg.tex}\\)`;
			// Use a fresh macros object per formula so a macro definition cannot leak into later formulas.
			if (checkFormula(seg.tex, seg.displayMode, {}) === null) {
				parts.push({ kind: 'math', tex: seg.tex, display: seg.displayMode, raw });
			} else {
				parts.push({ kind: 'text', text: raw });
			}
			cursor += raw.length;
		} else if (seg.message.startsWith('unpaired closing ')) {
			const raw = text.slice(cursor, cursor + 2);
			parts.push({ kind: 'text', text: raw });
			cursor += raw.length;
		} else {
			parts.push({ kind: 'text', text: text.slice(cursor) });
			cursor = text.length;
		}
	}
	return parts;
}

// A formula that does not parse stays as its TeX source, and the console shows the error. web/math.test.ts finds these errors before a merge.
export async function renderMath(root: HTMLElement) {
	await loadCss();
	renderMathInElement(root, { delimiters: [{ left: '\\(', right: '\\)', display: false }, { left: '\\[', right: '\\]', display: true }] });
}

// Renders only CSP-validated formulas inside a lesson quote with CSSOM katex.render. Unsafe formulas stay plain text.
export async function renderSafeMath(root: HTMLElement, text: string, current?: () => boolean) {
	const parts = prepareSafeMath(text);
	if (!parts.some(part => part.kind === 'math')) {
		if (!current || current()) root.textContent = text;
		return;
	}
	await loadCss();
	if (current && !current()) return;
	const fragment = document.createDocumentFragment();
	for (const part of parts) {
		if (part.kind === 'text') {
			fragment.append(document.createTextNode(part.text));
			continue;
		}
		const span = document.createElement('span');
		try {
			katex.render(part.tex, span, { displayMode: part.display, throwOnError: true, strict: 'error', trust: false, macros: {} });
			fragment.append(span);
		} catch {
			fragment.append(document.createTextNode(part.raw));
		}
	}
	if (!current || current()) root.replaceChildren(fragment);
}
