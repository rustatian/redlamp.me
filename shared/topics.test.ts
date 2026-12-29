import { describe, expect, it } from 'vitest';
import { createTopicNormalizer, normalizeTopic } from './topics.ts';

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

describe('createTopicNormalizer', () => {
	const normalizeCustom = createTopicNormalizer({
		topics: [
			{ name: 'Custom Graph', aliases: ['cg', 'Хеш-таблица'] },
		],
		contextualAliases: [],
	});

	it.each([
		{ name: 'custom alias overrides bundled topic', input: '  Хеш-таблица ', want: 'Custom Graph' },
		{ name: 'custom short alias matches case-insensitively', input: 'CG', want: 'Custom Graph' },
		{ name: 'bundled alias is not applied when absent from custom file', input: 'BFS', want: 'BFS' },
	])('$name', ({ input, want }) => {
		expect(normalizeCustom(input)).toBe(want);
	});
});
