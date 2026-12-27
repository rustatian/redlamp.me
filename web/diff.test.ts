import { describe, expect, it } from 'vitest';
import { diffInline, diffLines } from './diff';

describe('diffLines', () => {
	it.each([
		{
			name: 'identical multi-line code',
			before: 'a = 1\nb = 2',
			after: 'a = 1\nb = 2',
			want: [
				{ kind: 'same', text: 'a = 1', oldLine: 1, newLine: 1 },
				{ kind: 'same', text: 'b = 2', oldLine: 2, newLine: 2 },
			],
		},
		{
			name: 'modified middle line preserves prefix and suffix',
			before: 'a = 1\nreturn a\n# end',
			after: 'a = 1\nreturn a + 1\n# end',
			want: [
				{ kind: 'same', text: 'a = 1', oldLine: 1, newLine: 1 },
				{ kind: 'del', text: 'return a', oldLine: 2, newLine: null },
				{ kind: 'add', text: 'return a + 1', oldLine: null, newLine: 2 },
				{ kind: 'same', text: '# end', oldLine: 3, newLine: 3 },
			],
		},
		{
			name: 'empty before adds all lines',
			before: '',
			after: 'x = 1\ny = 2',
			want: [
				{ kind: 'add', text: 'x = 1', oldLine: null, newLine: 1 },
				{ kind: 'add', text: 'y = 2', oldLine: null, newLine: 2 },
			],
		},
		{
			name: 'empty after deletes all lines',
			before: 'x = 1',
			after: '',
			want: [{ kind: 'del', text: 'x = 1', oldLine: 1, newLine: null }],
		},
		{
			name: 'normalizes CRLF line endings',
			before: 'a\r\nb',
			after: 'a\nc',
			want: [
				{ kind: 'same', text: 'a', oldLine: 1, newLine: 1 },
				{ kind: 'del', text: 'b', oldLine: 2, newLine: null },
				{ kind: 'add', text: 'c', oldLine: null, newLine: 2 },
			],
		},
	])('$name', ({ before, after, want }) => {
		expect(diffLines(before, after)).toEqual(want);
	});
});

describe('diffInline', () => {
	it('splits single-line values into common prefix, changed middle, and common suffix', () => {
		expect(diffInline('[1, 0]', '[0, 1]')).toEqual({
			mode: 'inline',
			prefix: '[',
			expectedMid: '1, 0',
			actualMid: '0, 1',
			suffix: ']',
		});
		expect(diffInline('abc', 'abXc')).toEqual({
			mode: 'inline',
			prefix: 'ab',
			expectedMid: '',
			actualMid: 'X',
			suffix: 'c',
		});
	});

	it('switches to line mode for multi-line expected or actual outputs', () => {
		expect(diffInline('YES\n1 2', 'YES\n2 1')).toEqual({
			mode: 'lines',
			lines: [
				{ kind: 'same', text: 'YES', oldLine: 1, newLine: 1 },
				{ kind: 'del', text: '1 2', oldLine: 2, newLine: null },
				{ kind: 'add', text: '2 1', oldLine: null, newLine: 2 },
			],
		});
	});
});
