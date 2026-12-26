import katex from 'katex';
import renderMathInElement from 'katex/contrib/auto-render';

// The lesson loads this entry only when its HTML has a formula. katex.render sets styles through the CSSOM, so the page CSP allows them.
// When the styles do not load, formulas stay as TeX until a later call loads them.
let css: Promise<unknown> | null = null;

function loadCss() {
	return (css ??= new Promise((resolve, reject) => {
		const link = document.createElement('link');
		link.rel = 'stylesheet';
		link.href = '/leetcode/assets/katex/katex.min.css';
		link.onload = resolve;
		link.onerror = error => {
			css = null;
			link.remove();
			reject(error);
		};
		document.head.append(link);
	}));
}

export const MATH_PATTERN = /\\\(((?:\\[\s\S]|[^\\])*?)\\\)|\\\[((?:\\[\s\S]|[^\\])*?)\\\]/g;
const STYLED = 'a style attribute';
const UNTRUSTED = 'a command that needs the trust option';

export type SafeMathPart =
	| { kind: 'text'; text: string }
	| { kind: 'math'; tex: string; display: boolean; raw: string };

// Validates one formula against the page CSP rules before rendering to the DOM.
// KaTeX calls setAttribute("style", ...) on SVG and MathML nodes, which strict style-src blocks.
export function formulaProblem(tex: string, displayMode: boolean, macros: Record<string, string> = {}): string | null {
	try {
		const output = katex.renderToString(tex, { displayMode, throwOnError: true, strict: 'error', trust: false, macros });
		if (/<(?:svg|m[a-z]+)\b[^>]*\sstyle="/.test(output)) return STYLED;
		if (output.includes('color:#cc0000')) return UNTRUSTED;
		return null;
	} catch (error) {
		return (error as Error).message;
	}
}

// Splits quote text into plain text and CSP-safe math segments. Any invalid or unsafe formula stays plain text.
export function prepareSafeMath(text: string): SafeMathPart[] {
	const parts: SafeMathPart[] = [];
	let at = 0;
	for (const match of text.matchAll(MATH_PATTERN)) {
		if (match.index > at) parts.push({ kind: 'text', text: text.slice(at, match.index) });
		const raw = match[0];
		const display = match[2] !== undefined;
		const tex = (display ? match[2] : match[1])!;
		// Use a fresh macros object per formula so a macro definition cannot leak into later formulas.
		if (formulaProblem(tex, display, {}) === null) parts.push({ kind: 'math', tex, display, raw });
		else parts.push({ kind: 'text', text: raw });
		at = match.index + raw.length;
	}
	if (at < text.length) parts.push({ kind: 'text', text: text.slice(at) });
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
