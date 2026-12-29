import { describe, expect, it } from 'vitest';
import { isJsSpace, squashSpaces } from './whitespace.ts';

describe('isJsSpace', () => {
	it.each([
		{ name: 'ASCII space', code: 0x20, want: true },
		{ name: 'horizontal tab', code: 0x09, want: true },
		{ name: 'line feed', code: 0x0a, want: true },
		{ name: 'carriage return', code: 0x0d, want: true },
		{ name: 'no-break space', code: 0xa0, want: true },
		{ name: 'ogham space mark', code: 0x1680, want: true },
		{ name: 'en quad', code: 0x2000, want: true },
		{ name: 'hair space', code: 0x200a, want: true },
		{ name: 'line separator', code: 0x2028, want: true },
		{ name: 'paragraph separator', code: 0x2029, want: true },
		{ name: 'narrow no-break space', code: 0x202f, want: true },
		{ name: 'medium mathematical space', code: 0x205f, want: true },
		{ name: 'ideographic space', code: 0x3000, want: true },
		{ name: 'byte order mark', code: 0xfeff, want: true },
		{ name: 'zero-width space', code: 0x200b, want: false },
		{ name: 'ASCII letter', code: 0x61, want: false },
		{ name: 'NaN', code: Number.NaN, want: false },
	])('classifies $name', ({ code, want }) => {
		expect(isJsSpace(code)).toBe(want);
	});
});

describe('squashSpaces', () => {
	it.each([
		{ name: 'empty string', input: '', want: '' },
		{ name: 'only spaces', input: ' \t\n\u00a0\u3000 ', want: '' },
		{ name: 'leading and trailing spaces', input: '  Hash Table  ', want: 'Hash Table' },
		{ name: 'mixed unicode whitespace runs', input: 'Binary\t\u00a0\n\u2003Search', want: 'Binary Search' },
		{ name: 'already normalized text', input: 'Two Pointers', want: 'Two Pointers' },
	])('squashes $name', ({ input, want }) => {
		expect(squashSpaces(input)).toBe(want);
	});
});
