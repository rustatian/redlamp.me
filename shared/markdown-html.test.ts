import { describe, expect, it } from 'vitest';
import { isNotebookPagePath } from './leetcode.ts';
import { renderMarkdownToHtml } from './markdown-html.ts';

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
