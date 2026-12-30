import { describe, expect, it } from 'vitest';
import { chapterHref, parseNotebookRouteStrict } from './leetcode.ts';

describe('parseNotebookRouteStrict topka and poleno routes', () => {
	it.each([
		{ path: '/leetcode/poleno', expected: { screen: 'poleno' } },
		{ path: '/leetcode/poleno/ro26-1a', expected: { screen: 'poleno-problem', slug: 'ro26-1a' } },
		{ path: '/leetcode/poleno/topka', expected: { screen: 'topka' } },
		{ path: '/leetcode/poleno/topka/olympiad-number-theory', expected: { screen: 'topka', slug: 'olympiad-number-theory' } },
		{ path: '/leetcode/poleno/topka/olympiad-number-theory/1', expected: { screen: 'topka', slug: 'olympiad-number-theory', chapter: 1 } },
		{ path: '/leetcode/poleno/topka/olympiad-number-theory/12', expected: { screen: 'topka', slug: 'olympiad-number-theory', chapter: 12 } },
		{
			path: '/leetcode/poleno/topka/olympiad-number-theory/problems/topka-gcd-factor-practice',
			expected: { screen: 'topka-problem', slug: 'olympiad-number-theory', taskSlug: 'topka-gcd-factor-practice' },
		},
		{ path: '/leetcode/poleno/topka/BadSlug', expected: null },
		{ path: '/leetcode/poleno/topka/olympiad-number-theory/0', expected: null },
		{ path: '/leetcode/poleno/topka/olympiad-number-theory/100', expected: null },
		{ path: '/leetcode/poleno/topka/olympiad-number-theory/other/task', expected: null },
		{ path: '/leetcode/poleno/topka/olympiad-number-theory/problems', expected: null },
		{ path: '/leetcode/poleno/topka/olympiad-number-theory/problems/BAD', expected: null },
		{ path: '/leetcode/poleno/topka/olympiad-number-theory/1/extra', expected: null },
	])('parses "$path"', ({ path, expected }) => {
		expect(parseNotebookRouteStrict(path)).toEqual(expected);
	});
});

describe('chapterHref', () => {
	it('builds URLs for sets and topka tracks', () => {
		expect(chapterHref({ set: 'kruskal-mst', number: 2 })).toBe('/leetcode/sets/kruskal-mst/2');
		expect(chapterHref({ set: 'kruskal-mst', number: 2, track: 'set' })).toBe('/leetcode/sets/kruskal-mst/2');
		expect(chapterHref({ set: 'olympiad-number-theory', number: 3, track: 'topka' })).toBe(
			'/leetcode/poleno/topka/olympiad-number-theory/3',
		);
	});
});
