import renderMathInElement from 'katex/contrib/auto-render';

// The lesson loads this entry only when its HTML has a formula. katex.render sets the styles through the CSSOM, so the CSP of the page allows them.
// When the styles do not load, the formulas stay as TeX until a later call loads them.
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

// A formula that does not parse stays as its TeX source, and the console shows the error. web/math.test.ts finds these errors before a merge.
export async function renderMath(root: HTMLElement) {
	await loadCss();
	renderMathInElement(root, { delimiters: [{ left: '\\(', right: '\\)', display: false }, { left: '\\[', right: '\\]', display: true }] });
}
