import { describe, expect, it } from 'vitest';
import { validateKatexCsp, validateKatexInMarkdown } from './katex-validate.ts';
import {
	extractDirectiveIds,
	extractHeadings,
	extractProseSegments,
	extractPythonCodeBlocks,
	parseMarkdown,
	plainTextUtf16Length,
	startsWithLeadDirective,
} from './markdown.ts';
import { splitMathSegments, stripMathFromText } from './math-segments.ts';

describe('parseMarkdown AST queries', () => {
	it('preserves multi-line prose between unescaped < comparisons and HTML tags (regression #1)', () => {
		const md = [
			':::lead',
			'Два указателя идут навстречу, пока l < r.',
			':::',
			'',
			'Когда l < r, меняйте границы и двигайте указатель.',
			'',
			'<table><tr><td>ячейка</td></tr></table>',
			'',
			'Если i < j, то:',
			'',
			'скажите, пишите, открывайте и читайте условие.',
			'',
			'<details>',
			'<summary>Подсказка</summary>',
			'',
			'Внутри details тоже есть текст.',
			'',
			'</details>',
		].join('\n');

		const tree = parseMarkdown(md);
		expect(startsWithLeadDirective(tree)).toBe(true);
		const prose = extractProseSegments(tree)
			.map(s => s.text)
			.join('\n');
		expect(prose).toContain('меняйте');
		expect(prose).toContain('двигайте');
		expect(prose).toContain('скажите');
		expect(prose).toContain('пишите');
		expect(prose).toContain('открывайте');
		expect(prose).toContain('читайте');
		expect(prose).toContain('ячейка');
		expect(prose).toContain('Внутри details тоже есть текст.');
	});

	it('preserves allow-plural: dialogue comment exemption on the exact line (regression #2)', () => {
		const md = [
			'Вы можете проверить первую строку. <!-- allow-plural: dialogue -->',
			'Вы не должны пропустить вторую строку.',
		].join('\n');
		const tree = parseMarkdown(md);
		const segs = extractProseSegments(tree);
		expect(segs.some(s => s.text.includes('первую строку') && s.allowPluralDialogue)).toBe(true);
		expect(segs.some(s => s.text.includes('вторую строку') && !s.allowPluralDialogue)).toBe(true);
	});

	it('preserves line numbers after inline math and multiline display math before allow-plural: dialogue (regression #22)', () => {
		const inlineMathMd = [
			'Первая строка абзаца без формулы.',
			'Вторая строка с формулой \\(x + 1\\) и Вы спросите ответ. <!-- allow-plural: dialogue -->',
			'Третья строка без пометки Вы спросите.',
		].join('\n');
		const inlineSegs = extractProseSegments(parseMarkdown(inlineMathMd));
		expect(inlineSegs.some(s => s.text.includes('Вы спросите ответ') && s.line === 2 && s.allowPluralDialogue)).toBe(true);
		expect(inlineSegs.some(s => s.text.includes('Третья строка') && s.line === 3 && !s.allowPluralDialogue)).toBe(true);

		const multiMathMd = [
			'Начало абзаца.',
			'\\[',
			'a + b',
			'\\]',
			'Вы проверьте после формулы. <!-- allow-plural: dialogue -->',
		].join('\n');
		const multiSegs = extractProseSegments(parseMarkdown(multiMathMd));
		expect(multiSegs.some(s => s.text.includes('Вы проверьте после формулы') && s.line === 5 && s.allowPluralDialogue)).toBe(true);

		const sameLineAfterMultiMd = [
			'\\[',
			'a + b',
			'\\] Вы проверьте на той же строке. <!-- allow-plural: dialogue -->',
		].join('\n');
		const sameLineSegs = extractProseSegments(parseMarkdown(sameLineAfterMultiMd));
		expect(sameLineSegs.some(s => s.text.includes('Вы проверьте на той же строке') && s.line === 3 && s.allowPluralDialogue)).toBe(true);

		// Decoded HTML entities (&lt; &gt; &amp;) shorten child.value before multiline math (regression #36).
		const entityBeforeMultiMd = [
			'Сравнение a &lt; b &amp; c &gt; d и \\(x\\):',
			'\\[',
			'a + b',
			'\\]',
			'Вы проверьте после сущностей. <!-- allow-plural: dialogue -->',
		].join('\n');
		const entitySegs = extractProseSegments(parseMarkdown(entityBeforeMultiMd));
		expect(entitySegs.some(s => s.text.includes('Вы проверьте после сущностей') && s.line === 5 && s.allowPluralDialogue)).toBe(true);

		// Indented list continuation strips leading spaces before multiline math (regression #36).
		const listBeforeMultiMd = [
			'- Элемент списка с \\(k\\)',
			'    продолжение строки',
			'    \\[',
			'    a + b',
			'    \\]',
			'    Вы проверьте внутри списка. <!-- allow-plural: dialogue -->',
		].join('\n');
		const listSegs = extractProseSegments(parseMarkdown(listBeforeMultiMd));
		expect(listSegs.some(s => s.text.includes('Вы проверьте внутри списка') && s.line === 6 && s.allowPluralDialogue)).toBe(true);
	});

	it('extracts remark-directive figure/exercise IDs, headings with {#sN}, and python code blocks', () => {
		const md = [
			':::lead',
			'Введение.',
			':::',
			'',
			'## 1. Первый шаг {#s1}',
			'',
			'::figure{id="fig-alpha"}',
			'',
			':::rule',
			'Правило проверки.',
			':::',
			'',
			'::exercise{id="ex-1"}',
			'',
			'### Решение',
			'',
			'```python no-run',
			'def f(x: int) -> int:',
			'    return x + 1',
			'```',
			'',
			'```text',
			'not python',
			'```',
		].join('\n');

		const tree = parseMarkdown(md);
		expect(startsWithLeadDirective(tree)).toBe(true);
		expect(extractDirectiveIds(tree, 'figure')).toEqual(['fig-alpha']);
		expect(extractDirectiveIds(tree, 'exercise')).toEqual(['ex-1']);
		expect(extractHeadings(tree)).toEqual([
			{ depth: 2, text: '1. Первый шаг', id: 's1' },
			{ depth: 3, text: 'Решение' },
		]);
		expect(extractPythonCodeBlocks(tree)).toEqual(['def f(x: int) -> int:\n    return x + 1']);
		expect(plainTextUtf16Length(tree)).toBeGreaterThan(20);
	});

	it('skips inline HTML code spans while keeping surrounding prose', () => {
		const md = 'Дано <code>1 <= n <= 10<sup>9</sup></code> и вывод.';
		const tree = parseMarkdown(md);
		const prose = extractProseSegments(tree)
			.map(s => s.text)
			.join(' ');
		expect(prose).toContain('Дано');
		expect(prose).toContain('и вывод.');
		expect(prose).not.toContain('<=');
	});
});

describe('splitMathSegments and validateKatexCsp', () => {
	it('parses inline and display KaTeX math and strips math from prose', () => {
		const input = 'Сумма \\(a + b\\) и \\[\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}\\] готова.';
		const segs = splitMathSegments(input);
		expect(segs).toEqual([
			{ kind: 'text', value: 'Сумма ' },
			{ kind: 'math', tex: 'a + b', displayMode: false },
			{ kind: 'text', value: ' и ' },
			{ kind: 'math', tex: '\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}', displayMode: true },
			{ kind: 'text', value: ' готова.' },
		]);
		expect(stripMathFromText(input)).toBe('Сумма   и   готова.');
	});

	it('reports unpaired opening and stray closing KaTeX delimiters', () => {
		const openOnly = splitMathSegments('broken \\(a + b');
		expect(openOnly.some(s => s.kind === 'error')).toBe(true);

		const strayClose = splitMathSegments('broken a + b\\) tail');
		expect(strayClose.some(s => s.kind === 'error')).toBe(true);
	});

	it('passes valid CSP-safe KaTeX and rejects style attributes and untrusted commands via parse5', () => {
		expect(validateKatexCsp('O(n \\log n)', false, {})).toBeNull();
		expect(validateKatexCsp('\\begin{aligned} a &= 1 \\\\[2pt] b &= 2 \\end{aligned}', true, {})).toBeNull();
		expect(validateKatexCsp('\\vec{v}', false, {})).toBe('a style attribute');
		expect(validateKatexCsp('\\pmb{x}', false, {})).toBe('a style attribute');
		expect(validateKatexCsp('\\fcolorbox{red}{white}{x}', false, {})).toBe('a style attribute');
		expect(validateKatexCsp('\\href{https://example.com}{x}', false, {})).toBe('a command that needs the trust option');
		const tree = parseMarkdown('Формула \\(a_1 + b_2 \\lt c\\) и \\[\\begin{aligned} a &= 1 \\\\[2pt] b &= 2 \\end{aligned}\\].');
		expect(validateKatexInMarkdown(tree, 'test.md')).toEqual([]);
		const splitTag = parseMarkdown('Плохо: \\(a + <strong>b</strong>\\)');
		expect(validateKatexInMarkdown(splitTag, 'split.md').length).toBeGreaterThan(0);
	});
});
