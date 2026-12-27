/// <reference types="vite/client" />
import { expect, it } from 'vitest';
import { renderMarkdownToHtml } from '../shared/markdown-html';
import type { QuizJson, SetJson } from '../shared/schemas';
import { MATH_PATTERN, formulaProblem, prepareSafeMath } from './math';

const unpaired = 'a delimiter without its pair', styled = 'a style attribute', untrusted = 'a command that needs the trust option';
// The problems of the formulas in a lesson or an Editorial, as pairs of the TeX and the error. web/math.ts renders \( \) and \[ \] in one text node outside pre and code.
// KaTeX in the browser sets the styles of an svg or MathML element with setAttribute. The CSP blocks such a style attribute, so a formula must not need it.
function mathProblems(html: string): [string, string][] {
	// auto-render gives one macros object to all formulas of a page, so a \gdef changes the next formulas.
	const problems: [string, string][] = [], macros: Record<string, string> = {};
	for (const part of html.replace(/<(pre|code)\b[\s\S]*?<\/\1>/g, '<>').split(/<[^>]*>/)) {
		const text = part.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
		const rest = text.replace(MATH_PATTERN, (_, inline: string | undefined, display: string | undefined) => {
			const tex = inline ?? display!;
			const problem = formulaProblem(tex, display !== undefined, macros);
			if (problem !== null) problems.push([tex, problem]);
			return ' ';
		});
		if (/\\[()[\]]/.test(rest)) problems.push([rest.trim(), unpaired]);
	}
	return problems;
}

it.each([
	{ name: 'inline formula', html: '<p>Всего \\(C_n^k = \\frac{n!}{k!\\,(n-k)!}\\) способов.</p>', expected: [] },
	{ name: 'display formula', html: '<p>\\[\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}\\]</p>', expected: [] },
	{ name: 'Cyrillic inside text', html: '<p>\\(\\text{число способов} = 2^n\\)</p>', expected: [] },
	{ name: 'escaped less-than sign', html: '<p>\\(0 &lt; k \\le n\\)</p>', expected: [] },
	{ name: 'line break with a gap in a display formula', html: '<p>\\[\\begin{aligned} a &amp;= 1 \\\\[2pt] b &amp;= 2 \\end{aligned}\\]</p>', expected: [] },
	{ name: 'delimiters in code are not math', html: '<pre><code class="language-python">print("\\(")</code></pre>\n<p><code>\\[</code></p>', expected: [] },
	{ name: 'Cyrillic outside text', html: '<p>\\(n = число\\)</p>', expected: [['n = число', expect.stringContaining('unicodeTextInMathMode')]] },
	{ name: 'parse error', html: '<p>\\(\\frac{1}{2\\)</p>', expected: [['\\frac{1}{2', expect.stringContaining('KaTeX parse error')]] },
	{ name: 'formula without its closing delimiter', html: '<p>Всего \\(n + 1 способов.</p>', expected: [['Всего \\(n + 1 способов.', unpaired]] },
	{ name: 'formula split by a tag', html: '<p>\\(a + <strong>b</strong>\\)</p>', expected: [['\\(a +', unpaired], ['\\)', unpaired]] },
	{ name: 'vec needs a style attribute', html: '<p>\\(\\vec{v}\\)</p>', expected: [['\\vec{v}', styled]] },
	{ name: 'pmb needs a style attribute', html: '<p>\\(\\pmb{x}\\)</p>', expected: [['\\pmb{x}', styled]] },
	{ name: 'fcolorbox needs a style attribute', html: '<p>\\(\\fcolorbox{red}{white}{x}\\)</p>', expected: [['\\fcolorbox{red}{white}{x}', styled]] },
	{ name: 'href needs the trust option', html: '<p>\\(\\href{https://example.com}{x}\\)</p>', expected: [['\\href{https://example.com}{x}', untrusted]] },
	{ name: 'gdef changes the next formulas of the page', html: '<p>\\(\\gdef\\arrow#1{\\vec{#1}}\\) и \\(\\arrow{v}\\)</p>', expected: [['\\arrow{v}', styled]] },
	{ name: 'tall left brace needs a style attribute', html: '<p>\\[\\left\\{\\begin{array}{l} 1 \\\\ 2 \\\\ 3 \\\\ 4 \\\\ 5 \\\\ 6 \\\\ 7 \\\\ 8 \\end{array}\\right.\\]</p>', expected: [['\\left\\{\\begin{array}{l} 1 \\\\ 2 \\\\ 3 \\\\ 4 \\\\ 5 \\\\ 6 \\\\ 7 \\\\ 8 \\end{array}\\right.', styled]] },
])('$name', ({ html, expected }) => {
	expect(mathProblems(html)).toEqual(expected);
});

const setFiles = import.meta.glob<SetJson>('../content/sets/*/set.json', { import: 'default', eager: true });
const lessonFiles = import.meta.glob<string>('../content/sets/*/chapters/*.md', { query: '?raw', import: 'default', eager: true });
const quizFiles = import.meta.glob<QuizJson>('../content/sets/*/chapters/*-quiz.json', { import: 'default', eager: true });
const editorialFiles = import.meta.glob<string>('../content/problems/*/editorial.md', { query: '?raw', import: 'default', eager: true });

function problemSlugFromEditorialPath(filePath: string): string {
	const parts = filePath.split('/');
	return parts[parts.length - 2];
}

const sets = Object.values(setFiles).sort((a, b) => a.order - b.order);

// The title holds the whole name: vitest cuts a long $name.
it.each([
	...sets.flatMap(set => set.chapters.map(chapter => {
		const md = lessonFiles[`../content/sets/${set.slug}/${chapter.file}`];
		const quiz = quizFiles[`../content/sets/${set.slug}/${chapter.quiz}`];
		return [`${set.slug} chapter ${chapter.number} formulas render`, md, quiz?.exercises ?? []] as const;
	})),
	...Object.entries(editorialFiles).map(([file, md]) => [`${problemSlugFromEditorialPath(file)} formulas render`, md, []] as const),
])('%s', (_label, md, exercises) => {
	expect(md).toBeDefined();
	expect(mathProblems(renderMarkdownToHtml(md, { exercises }))).toEqual([]);
});

it.each([
	{
		name: 'renders valid inline lesson quote formula',
		quote: 'Всего \\(C_n^k\\) способов.',
		expected: [
			{ kind: 'text', text: 'Всего ' },
			{ kind: 'math', tex: 'C_n^k', display: false, raw: '\\(C_n^k\\)' },
			{ kind: 'text', text: ' способов.' },
		],
	},
	{
		name: 'renders valid display lesson quote formula',
		quote: '\\[C_n^k = \\frac{n!}{k!\\,(n-k)!}\\]',
		expected: [
			{ kind: 'math', tex: 'C_n^k = \\frac{n!}{k!\\,(n-k)!}', display: true, raw: '\\[C_n^k = \\frac{n!}{k!\\,(n-k)!}\\]' },
		],
	},
	{
		name: 'falls back to plain text on CSP-unsafe vec macro while keeping safe formulas',
		quote: 'Вектор \\(\\vec{v}\\) и \\(C_n^k\\).',
		expected: [
			{ kind: 'text', text: 'Вектор ' },
			{ kind: 'text', text: '\\(\\vec{v}\\)' },
			{ kind: 'text', text: ' и ' },
			{ kind: 'math', tex: 'C_n^k', display: false, raw: '\\(C_n^k\\)' },
			{ kind: 'text', text: '.' },
		],
	},
	{
		name: 'falls back to plain text on pmb macro',
		quote: '\\(\\pmb{x}\\)',
		expected: [{ kind: 'text', text: '\\(\\pmb{x}\\)' }],
	},
	{
		name: 'falls back to plain text on tall cases/brace needing SVG style attribute',
		quote: '\\[\\left\\{\\begin{array}{l} 1 \\\\ 2 \\\\ 3 \\\\ 4 \\\\ 5 \\\\ 6 \\\\ 7 \\\\ 8 \\end{array}\\right.\\]',
		expected: [{ kind: 'text', text: '\\[\\left\\{\\begin{array}{l} 1 \\\\ 2 \\\\ 3 \\\\ 4 \\\\ 5 \\\\ 6 \\\\ 7 \\\\ 8 \\end{array}\\right.\\]' }],
	},
	{
		name: 'falls back to plain text on untrusted href macro',
		quote: '\\(\\href{https://example.com}{x}\\)',
		expected: [{ kind: 'text', text: '\\(\\href{https://example.com}{x}\\)' }],
	},
	{
		name: 'falls back to plain text on invalid syntax and unpaired delimiter',
		quote: 'Сломано \\(\\frac{1}{2\\) и \\(x',
		expected: [
			{ kind: 'text', text: 'Сломано ' },
			{ kind: 'text', text: '\\(\\frac{1}{2\\)' },
			{ kind: 'text', text: ' и \\(x' },
		],
	},
	{
		name: 'blocks gdef macro leakage into later formulas',
		quote: '\\(\\gdef\\arrow#1{\\vec{#1}}\\) и \\(\\arrow{v}\\)',
		expected: [
			{ kind: 'math', tex: '\\gdef\\arrow#1{\\vec{#1}}', display: false, raw: '\\(\\gdef\\arrow#1{\\vec{#1}}\\)' },
			{ kind: 'text', text: ' и ' },
			{ kind: 'text', text: '\\(\\arrow{v}\\)' },
		],
	},
])('prepareSafeMath: $name', ({ quote, expected }) => {
	expect(prepareSafeMath(quote)).toEqual(expected);
});

it('keeps tutor-prompt.txt configured for plain-text math in live AI replies', async () => {
	const prompt = (await import('../server/src/ai/prompts/tutor-prompt.txt?raw')).default;
	expect(prompt).toContain('Do not use headings, tables, links, images, HTML, or LaTeX. Write math as plain text');
});
