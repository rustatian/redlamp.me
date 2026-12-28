import { describe, expect, it } from 'vitest';
import rawGlossary from '../content/glossary.json';
import type { GlossaryData } from './glossary-matcher.ts';
import { isNotebookPagePath } from './leetcode.ts';
import { parseMarkdown } from './markdown.ts';
import { GLOSSARY_MARKED_COMMENT, isSafeHref, markGlossaryInHtml, renderMarkdownToHtml, validateMarkdownHtmlSafety } from './markdown-html.ts';

const glossaryEntries = (rawGlossary as unknown as GlossaryData).entries;

describe('renderMarkdownToHtml', () => {
	it('renders lead, rule, headings with ids, figures, exercises, and math delimiters', () => {
		const md = [
			':::lead',
			'Краткое введение с \\(n \\le 10^5\\).',
			':::',
			'',
			'## 1. Раздел {#s1}',
			'',
			':::rule',
			'**Правило.** Если `a < b`, сдвигаем.',
			':::',
			'',
			'::figure{id="fig-1"}',
			'',
			'::exercise{id="ex-1"}',
			'',
			'```python',
			'print(1 < 2)',
			'```',
			'',
			'```python no-run',
			'class Solution:',
			'    pass',
			'```',
			'',
			'```text',
			'5 3',
			'```',
			'',
			'Старт в 20:00, финиш в 20:57.',
			'',
			'\\[\\begin{aligned} S &= 1 \\\\ 2S &= 2 \\end{aligned}\\]',
		].join('\n');

		const html = renderMarkdownToHtml(md, {
			exercises: [
				{
					id: 'ex-1',
					question: 'Сколько "шагов" при a < b?',
					answer: 'O(n)',
					hint: 'Посчитай.',
					explanation: 'Всего n.',
				},
			],
		});

		expect(html).toContain('<p class="lead">Краткое введение с \\(n \\le 10^5\\).</p>');
		expect(html).toContain('<h2 id="s1">1. Раздел</h2>');
		expect(html).toContain('<div class="rule"><p><strong>Правило.</strong> Если <code>a &lt; b</code>, сдвигаем.</p></div>');
		expect(html).toContain('<figure data-figure="fig-1"></figure>');
		expect(html).toContain(
			'<div class="rule" data-exercise="ex-1" data-question="Сколько &quot;шагов&quot; при a &lt; b?" data-answer="O(n)" data-hint="Посчитай." data-explanation="Всего n."></div>',
		);
		expect(html).toContain('<pre><code class="language-python">print(1 &lt; 2)</code></pre>');
		expect(html).toContain('<pre class="no-run"><code class="language-python">class Solution:\n    pass</code></pre>');
		expect(html).toContain('<pre>5 3</pre>');
		expect(html).toContain('Старт в 20:00, финиш в 20:57.');
		expect(html).toContain('\\[\\begin{aligned} S &amp;= 1 \\\\ 2S &amp;= 2 \\end{aligned}\\]');
	});

	it('throws on unknown inline exercise id', () => {
		expect(() => renderMarkdownToHtml('::exercise{id="missing"}')).toThrow('unknown inline exercise "missing"');
	});

	it('renders tables, ordered and unordered lists, blockquotes, safe links, and raw HTML', () => {
		const md = [
			'| Шаг | Значение |',
			'| --- | --- |',
			'| 1 | \\(a + b\\) |',
			'',
			'- Первый пункт',
			'- Второй пункт',
			'',
			'3. Третий шаг',
			'4. Четвёртый шаг',
			'',
			'> Цитата с *курсивом* и ~~зачёркиванием~~.',
			'',
			'Ссылки: [Wiki](https://en.wikipedia.org/wiki/Tree), [Anchor](#s1), [Bad](javascript:alert(1)), [Data](data:text/html,hi).',
			'',
			'<details><summary>Подсказка</summary><p>Текст</p></details>',
		].join('\n');

		const html = renderMarkdownToHtml(md);
		expect(html).toContain('<table><thead><tr><th>Шаг</th><th>Значение</th></tr></thead><tbody><tr><td>1</td><td>\\(a + b\\)</td></tr></tbody></table>');
		expect(html).toContain('<ul>\n<li>Первый пункт</li>\n<li>Второй пункт</li>\n</ul>');
		expect(html).toContain('<ol start="3">\n<li>Третий шаг</li>\n<li>Четвёртый шаг</li>\n</ol>');
		expect(html).toContain('<blockquote><p>Цитата с <em>курсивом</em> и <del>зачёркиванием</del>.</p></blockquote>');
		expect(html).toContain('<a href="https://en.wikipedia.org/wiki/Tree">Wiki</a>');
		expect(html).toContain('<a href="#s1">Anchor</a>');
		expect(html).not.toContain('javascript:');
		expect(html).not.toContain('data:text/html');
		expect(html).toContain('Bad, Data.');
		expect(html).toContain('<details><summary>Подсказка</summary>');
	});

	it('throws on malformed unpaired KaTeX delimiters', () => {
		expect(() => renderMarkdownToHtml('Незакрытая формула \\(x + 1 без пары.')).toThrow('malformed KaTeX delimiter');
		expect(() => renderMarkdownToHtml('Лишний закрывающий разделитель \\]')).toThrow('malformed KaTeX delimiter');
	});

	it.each([
		{ url: 'https://example.com/a', safe: true },
		{ url: 'http://example.com', safe: true },
		{ url: '/leetcode/sets', safe: true },
		{ url: '#section-1', safe: true },
		{ url: '//evil.example/x', safe: false },
		{ url: 'javascript:alert(1)', safe: false },
		{ url: 'JAVASCRIPT:alert(1)', safe: false },
		{ url: 'data:text/html,<script>', safe: false },
		{ url: 'https://example.com/\nfoo', safe: false },
		{ url: '', safe: false },
	])('isSafeHref($url) === $safe', ({ url, safe }) => {
		expect(isSafeHref(url)).toBe(safe);
	});

	it('validates raw HTML allowlist and link schemes without regex', () => {
		const ok = parseMarkdown('<table><thead><tr><th scope="col">A</th></tr></thead></table>\n\n[OK](https://example.com)');
		expect(validateMarkdownHtmlSafety(ok, 'ok.md')).toEqual([]);

		const badScript = parseMarkdown('<script>alert(1)</script>');
		expect(validateMarkdownHtmlSafety(badScript, 'bad.md').some(e => e.includes('<script>'))).toBe(true);

		const badAttr = parseMarkdown('<details onclick="x()"><summary>Hi</summary></details>');
		expect(validateMarkdownHtmlSafety(badAttr, 'bad.md').some(e => e.includes('onclick'))).toBe(true);

		const badLink = parseMarkdown('[click](javascript:alert(1))');
		expect(validateMarkdownHtmlSafety(badLink, 'bad.md').some(e => e.includes('disallowed link URL'))).toBe(true);
	});

	it('pre-marks glossary terms at compile time while skipping code, links, summaries, and KaTeX math', () => {
		const md = [
			'```python',
			't = (1, 2) # tuple',
			'```',
			'',
			'<details><summary>Подсказка: tuple</summary><p>Сравните tuple и второй tuple.</p></details>',
			'',
			'[tuple в Python](https://docs.python.org/3/)',
			'',
			'Сначала \\(\\log_2 8 = 3\\), потом слово log и снова log.',
		].join('\n');

		const html = renderMarkdownToHtml(md, { glossary: glossaryEntries });
		expect(html.endsWith(GLOSSARY_MARKED_COMMENT)).toBe(true);
		expect(html).toContain('<pre><code class="language-python">t = (1, 2) # tuple</code></pre>');
		expect(html).toContain('<summary>Подсказка: tuple</summary>');
		expect(html).toContain('<a href="https://docs.python.org/3/">tuple в Python</a>');
		expect(html).toContain('<p>Сравните <dfn class="term" tabindex="0"');
		expect(html).toContain('>tuple</dfn> и второй tuple.</p>');
		expect(html).toContain('Сначала \\(\\log_2 8 = 3\\), потом слово <dfn class="term" tabindex="0"');
		expect(html).toContain('>log</dfn> и снова log.');

		const direct = markGlossaryInHtml('<p>Инвариант и инвариант.</p>', glossaryEntries);
		expect(direct).toContain('<dfn class="term" tabindex="0"');
		expect(direct).toContain('>Инвариант</dfn> и инвариант.');

		const malformed = markGlossaryInHtml('<p>Слово log и \\(unclosed</p><p>Ещё раз log.</p>', glossaryEntries);
		expect(malformed).toContain('<p>Слово log и \\(unclosed</p>');
		expect(malformed).not.toContain('Слово <dfn');
		expect(malformed).toContain('<p>Ещё раз <dfn class="term" tabindex="0"');
		expect(malformed).toContain('>log</dfn>.</p>');
	});
});

describe('isNotebookPagePath', () => {
	const uuid = '12345678-1234-4234-8234-123456789abc';
	const cases: { path: string; valid: boolean }[] = [
		{ path: '/leetcode', valid: true },
		{ path: '/leetcode/problems', valid: true },
		{ path: `/leetcode/problems/${uuid}`, valid: true },
		{ path: `/leetcode/problems/${uuid}/review`, valid: true },
		{ path: `/leetcode/problems/${uuid}/extra`, valid: false },
		{ path: '/leetcode/problems/not-a-uuid', valid: false },
		{ path: '/leetcode/sets', valid: true },
		{ path: '/leetcode/sets/two-pointers', valid: true },
		{ path: '/leetcode/sets/two-pointers/1', valid: true },
		{ path: '/leetcode/sets/two-pointers/99', valid: true },
		{ path: '/leetcode/sets/two-pointers/0', valid: false },
		{ path: '/leetcode/sets/two-pointers/100', valid: false },
		{ path: '/leetcode/sets/two-pointers/problems/3sum', valid: true },
		{ path: '/leetcode/quiz', valid: true },
		{ path: '/leetcode/quiz/two-pointers-1', valid: true },
		{ path: '/leetcode/contests', valid: true },
		{ path: `/leetcode/contests/${uuid}`, valid: true },
		{ path: `/leetcode/contests/${uuid}/1`, valid: true },
		{ path: `/leetcode/contests/${uuid}/4`, valid: true },
		{ path: `/leetcode/contests/${uuid}/5`, valid: false },
		{ path: '/leetcode/poleno', valid: true },
		{ path: '/leetcode/poleno/ro26-1a', valid: true },
		{ path: '/leetcode/poleno/RO26', valid: false },
		{ path: '/leetcode/unknown', valid: false },
		{ path: '/leetcode/', valid: false },
		{ path: '/other', valid: false },
	];

	for (const tc of cases) {
		it(`${tc.valid ? 'accepts' : 'rejects'} ${tc.path}`, () => {
			expect(isNotebookPagePath(tc.path)).toBe(tc.valid);
		});
	}
});
