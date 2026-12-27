import { expect, it } from 'vitest';
import { highlight } from './highlight';

it.each([
	{ name: 'python keyword', language: 'python', code: 'def f():\n    return 1', expected: 'python', html: expect.stringContaining('<span class="tok-keyword">def</span>') },
	{ name: 'python alias with spaces and upper case', language: ' Py ', code: 'def f(): pass', expected: 'python', html: expect.stringContaining('<span class="tok-keyword">def</span>') },
	{ name: 'python3 tag', language: 'python3', code: 'def f(): pass', expected: 'python', html: expect.stringContaining('<span class="tok-keyword">def</span>') },
	{ name: 'empty language defaults to python', language: '', code: 'def f(x):\n    return [i for i in range(x) if i % 2 == 0]', expected: 'python', html: expect.stringContaining('<span class="tok-keyword">def</span>') },
	{ name: 'unknown language defaults to python', language: 'brainfuck', code: 'def f(x):\n    return [i for i in range(x) if i % 2 == 0]', expected: 'python', html: expect.stringContaining('<span class="tok-keyword">def</span>') },
	{ name: 'plaintext escapes markup without highlighting', language: 'plaintext', code: 'def f(): return 1 < 2 & 3', expected: 'plaintext', html: 'def f(): return 1 &lt; 2 &amp; 3' },
	{ name: 'text alias stays plaintext with spaces and upper case', language: ' Text ', code: '123 132 213', expected: 'plaintext', html: '123 132 213' },
	{ name: 'txt alias stays plaintext', language: 'TXT', code: 'return 0', expected: 'plaintext', html: 'return 0' },
	{ name: 'markup in python code is escaped', language: 'python', code: 'x = "<b>&</b>"', expected: 'python', html: expect.stringContaining('&quot;&lt;b&gt;&amp;&lt;/b&gt;&quot;') },
	{ name: 'quiz blank placeholder stays intact for mark substitution', language: 'python', code: 'x = ___', expected: 'python', html: expect.stringContaining('___') },
	{ name: 'empty python code', language: 'python', code: '', expected: 'python', html: '' },
	{ name: 'empty plaintext code', language: 'plaintext', code: '', expected: 'plaintext', html: '' },
])('$name', ({ language, code, expected, html }) => {
	const result = highlight(language, code);
	expect(result.language).toEqual(expected);
	expect(result.html).toEqual(html);
});
