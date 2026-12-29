import { describe, expect, it } from 'vitest';
import { normalizeTopic } from './topics.ts';

describe('normalizeTopic', () => {
	it.each([
		{ input: 'BFS', want: 'Breadth-First Search' },
		{ input: 'Поиск в ширину', want: 'Breadth-First Search' },
		{ input: '  Хеш-таблица  ', want: 'Hash Table' },
		{ input: 'Hash\t  Table', want: 'Hash Table' },
		{ input: 'Двоичный   поиск', want: 'Binary Search' },
		{ input: 'DSU', want: 'Union Find' },
		{ input: '  Custom\u00a0  Topic\n', want: 'Custom Topic' },
		{ input: '   ', want: '' },
	])('normalizes $input to $want', ({ input, want }) => {
		expect(normalizeTopic(input)).toBe(want);
	});
});
