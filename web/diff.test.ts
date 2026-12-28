import { describe, expect, it } from 'vitest';
import { diffInline, diffLines } from './diff';

describe('diffLines', () => {
	it.each([
		{
			name: 'both empty strings produce empty diff',
			before: '',
			after: '',
			want: [],
		},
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
			name: 'multi-line LCS preserves unchanged inner lines across interleaved edits',
			before: 'head\nold1\nkeep1\nold2\nkeep2\nold3\ntail',
			after: 'head\nnew1\nkeep1\nnew2a\nnew2b\nkeep2\ntail',
			want: [
				{ kind: 'same', text: 'head', oldLine: 1, newLine: 1 },
				{ kind: 'del', text: 'old1', oldLine: 2, newLine: null },
				{ kind: 'add', text: 'new1', oldLine: null, newLine: 2 },
				{ kind: 'same', text: 'keep1', oldLine: 3, newLine: 3 },
				{ kind: 'del', text: 'old2', oldLine: 4, newLine: null },
				{ kind: 'add', text: 'new2a', oldLine: null, newLine: 4 },
				{ kind: 'add', text: 'new2b', oldLine: null, newLine: 5 },
				{ kind: 'same', text: 'keep2', oldLine: 5, newLine: 6 },
				{ kind: 'del', text: 'old3', oldLine: 6, newLine: null },
				{ kind: 'same', text: 'tail', oldLine: 7, newLine: 7 },
			],
		},
		{
			name: 'multi-line LCS exercises both DP backtrack branches',
			before: 'x\na\nb\nc\ny',
			after: 'x\nb\nd\ny',
			want: [
				{ kind: 'same', text: 'x', oldLine: 1, newLine: 1 },
				{ kind: 'del', text: 'a', oldLine: 2, newLine: null },
				{ kind: 'same', text: 'b', oldLine: 3, newLine: 2 },
				{ kind: 'del', text: 'c', oldLine: 4, newLine: null },
				{ kind: 'add', text: 'd', oldLine: null, newLine: 3 },
				{ kind: 'same', text: 'y', oldLine: 5, newLine: 4 },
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

	it('aligns a shared inner anchor at the 400-line LCS boundary', () => {
		const midCount = 400;
		const beforeLines = ['prefix', ...Array.from({ length: midCount }, (_, i) => (i === 200 ? 'shared_anchor' : `old_${i}`)), 'suffix'];
		const afterLines = ['prefix', ...Array.from({ length: midCount }, (_, i) => (i === 200 ? 'shared_anchor' : `new_${i}`)), 'suffix'];
		const result = diffLines(beforeLines.join('\n'), afterLines.join('\n'));

		const sameLines = result.filter(line => line.kind === 'same');
		expect(sameLines).toEqual([
			{ kind: 'same', text: 'prefix', oldLine: 1, newLine: 1 },
			{ kind: 'same', text: 'shared_anchor', oldLine: 202, newLine: 202 },
			{ kind: 'same', text: 'suffix', oldLine: midCount + 2, newLine: midCount + 2 },
		]);
	});

	it('falls back to block del-then-add above 400 changed middle lines without aligning inner shared lines', () => {
		const midCount = 401;
		const beforeLines = ['prefix', ...Array.from({ length: midCount }, (_, i) => (i === 200 ? 'shared_anchor' : `old_${i}`)), 'suffix'];
		const afterLines = ['prefix', ...Array.from({ length: midCount }, (_, i) => (i === 200 ? 'shared_anchor' : `new_${i}`)), 'suffix'];
		const result = diffLines(beforeLines.join('\n'), afterLines.join('\n'));

		expect(result.length).toBe(1 + midCount + midCount + 1);
		expect(result.filter(line => line.kind === 'same')).toEqual([
			{ kind: 'same', text: 'prefix', oldLine: 1, newLine: 1 },
			{ kind: 'same', text: 'suffix', oldLine: midCount + 2, newLine: midCount + 2 },
		]);
		expect(result[1]).toEqual({ kind: 'del', text: 'old_0', oldLine: 2, newLine: null });
		expect(result[1 + 200]).toEqual({ kind: 'del', text: 'shared_anchor', oldLine: 202, newLine: null });
		expect(result[midCount]).toEqual({ kind: 'del', text: `old_${midCount - 1}`, oldLine: midCount + 1, newLine: null });
		expect(result[midCount + 1]).toEqual({ kind: 'add', text: 'new_0', oldLine: null, newLine: 2 });
		expect(result[midCount + 1 + 200]).toEqual({ kind: 'add', text: 'shared_anchor', oldLine: null, newLine: 202 });
		expect(result[2 * midCount]).toEqual({ kind: 'add', text: `new_${midCount - 1}`, oldLine: null, newLine: midCount + 1 });
	});
});

describe('diffInline', () => {
	it.each([
		{
			name: 'single-line mismatch splits prefix, changed middle, and suffix',
			expected: '[1, 0]',
			actual: '[0, 1]',
			want: { mode: 'inline', prefix: '[', expectedMid: '1, 0', actualMid: '0, 1', suffix: ']' },
		},
		{
			name: 'single-line insertion',
			expected: 'abc',
			actual: 'abXc',
			want: { mode: 'inline', prefix: 'ab', expectedMid: '', actualMid: 'X', suffix: 'c' },
		},
		{
			name: 'identical single-line strings',
			expected: 'exact',
			actual: 'exact',
			want: { mode: 'inline', prefix: 'exact', expectedMid: '', actualMid: '', suffix: '' },
		},
		{
			name: 'both empty strings',
			expected: '',
			actual: '',
			want: { mode: 'inline', prefix: '', expectedMid: '', actualMid: '', suffix: '' },
		},
		{
			name: 'multi-line on both sides uses line mode',
			expected: 'YES\n1 2',
			actual: 'YES\n2 1',
			want: {
				mode: 'lines',
				lines: [
					{ kind: 'same', text: 'YES', oldLine: 1, newLine: 1 },
					{ kind: 'del', text: '1 2', oldLine: 2, newLine: null },
					{ kind: 'add', text: '2 1', oldLine: null, newLine: 2 },
				],
			},
		},
		{
			name: 'newline only in expected switches to line mode',
			expected: 'a\nb',
			actual: 'a',
			want: {
				mode: 'lines',
				lines: [
					{ kind: 'same', text: 'a', oldLine: 1, newLine: 1 },
					{ kind: 'del', text: 'b', oldLine: 2, newLine: null },
				],
			},
		},
		{
			name: 'newline only in actual switches to line mode',
			expected: 'a',
			actual: 'a\nb',
			want: {
				mode: 'lines',
				lines: [
					{ kind: 'same', text: 'a', oldLine: 1, newLine: 1 },
					{ kind: 'add', text: 'b', oldLine: null, newLine: 2 },
				],
			},
		},
	])('$name', ({ expected, actual, want }) => {
		expect(diffInline(expected, actual)).toEqual(want);
	});
});
