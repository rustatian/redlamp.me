import { expect, it } from 'vitest';
import { previewText } from './text';

const cases: { name: string; value: string; limit?: number; expected: string }[] = [
	{ name: 'empty string', value: '', limit: 5, expected: '' },
	{ name: 'below explicit limit', value: 'abc', limit: 5, expected: 'abc' },
	{ name: 'exactly at explicit limit', value: 'abcde', limit: 5, expected: 'abcde' },
	{ name: 'above explicit limit truncates with ellipsis', value: 'abcdef', limit: 5, expected: 'abcde…' },
	{ name: 'zero limit truncates non-empty string', value: 'ab', limit: 0, expected: '…' },
	{ name: 'exactly at default 4000 limit', value: 'a'.repeat(4000), expected: 'a'.repeat(4000) },
	{ name: 'above default 4000 limit truncates with ellipsis', value: `${'a'.repeat(4000)}z`, expected: `${'a'.repeat(4000)}…` },
];

it.each(cases)('$name', row => {
	expect(row.limit === undefined ? previewText(row.value) : previewText(row.value, row.limit)).toBe(row.expected);
});
