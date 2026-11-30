import renderMathInElement from 'katex/contrib/auto-render';

// The lesson loads this entry only when its HTML has a formula. katex.render sets the styles through the CSSOM, so the CSP of the page allows them.
// When the styles do not load, the formulas stay as TeX until the next page load.
const css = new Promise((resolve, reject) => { document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: '/leetcode/assets/katex/katex.min.css', onload: resolve, onerror: reject })); });

// A formula that does not parse stays as its TeX source, and the console shows the error. web/math.test.ts finds these errors before a merge.
export async function renderMath(root: HTMLElement) {
	await css;
	renderMathInElement(root, { delimiters: [{ left: '\\(', right: '\\)', display: false }, { left: '\\[', right: '\\]', display: true }] });
}
