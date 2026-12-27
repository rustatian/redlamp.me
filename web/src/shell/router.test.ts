import { describe, expect, it } from 'vitest';
import { isNotebookPagePath, parseNotebookRouteStrict } from '../../../shared/leetcode';
import { ROUTE_TITLES } from '../../../shared/routes';
import { isSpaRoutePath, parseNotebookRoute, parseOsRoute, routeTaskInfo, routeTitle } from './router';

describe('OS and Notebook route parsing', () => {
	const osCases = [
		{ path: '/', want: 'desktop' },
		{ path: '/tools/word-ladder', want: 'word-ladder' },
		{ path: '/tools/prime-factorization', want: 'prime-factorization' },
		{ path: '/leetcode/login', want: 'notebook-login' },
		{ path: '/leetcode', want: 'notebook' },
		{ path: '/leetcode/problems', want: 'notebook' },
		{ path: '/404', want: 'not-found' },
		{ path: '/unknown-path', want: 'not-found' },
	] as const;

	for (const tc of osCases) {
		it(`parseOsRoute(${tc.path}) -> ${tc.want}`, () => {
			const parsed = parseOsRoute(tc.path);
			expect(parsed.kind).toBe(tc.want);
			expect(routeTitle(parsed).length).toBeGreaterThan(0);
		});
	}

	const uuid = '12345678-1234-4123-8123-1234567890ab';
	const notebookCases = [
		{ path: '/leetcode', want: { screen: 'today' } },
		{ path: '/leetcode/problems', want: { screen: 'problems' } },
		{ path: `/leetcode/problems/${uuid}`, want: { screen: 'workspace', id: uuid } },
		{ path: `/leetcode/problems/${uuid}/review`, want: { screen: 'review', id: uuid } },
		{ path: '/leetcode/problems/not-a-uuid', want: { screen: 'today' } },
		{ path: '/leetcode/contests', want: { screen: 'contests' } },
		{ path: `/leetcode/contests/${uuid}`, want: { screen: 'contest', id: uuid } },
		{ path: `/leetcode/contests/${uuid}/3`, want: { screen: 'contest-problem', id: uuid, position: 3 } },
		{ path: `/leetcode/contests/${uuid}/5`, want: { screen: 'today' } },
		{ path: '/leetcode/poleno', want: { screen: 'poleno' } },
		{ path: '/leetcode/poleno/ro26-1a', want: { screen: 'poleno-problem', slug: 'ro26-1a' } },
		{ path: '/leetcode/sets', want: { screen: 'sets' } },
		{ path: '/leetcode/sets/two-pointers', want: { screen: 'sets', slug: 'two-pointers' } },
		{ path: '/leetcode/sets/two-pointers/2', want: { screen: 'sets', slug: 'two-pointers', chapter: 2 } },
		{ path: '/leetcode/sets/two-pointers/0', want: { screen: 'today' } },
		{ path: '/leetcode/sets/two-pointers/problems/valid-palindrome', want: { screen: 'set-problem', slug: 'two-pointers', taskSlug: 'valid-palindrome' } },
		{ path: '/leetcode/quiz', want: { screen: 'quiz' } },
		{ path: '/leetcode/quiz/two-pointers-1', want: { screen: 'quiz', slug: 'two-pointers-1' } },
		{ path: '/leetcode/missing', want: { screen: 'today' } },
	];

	for (const tc of notebookCases) {
		it(`parseNotebookRoute(${tc.path})`, () => {
			expect(parseNotebookRoute(tc.path)).toEqual(tc.want);
		});
	}

	it('shares route titles and strict notebook path validation across server and client', () => {
		expect(routeTitle({ kind: 'notebook' })).toBe(ROUTE_TITLES.notebook);
		expect(routeTitle({ kind: 'notebook-login' })).toBe(ROUTE_TITLES.notebook);
		expect(isNotebookPagePath('/leetcode/problems')).toBe(true);
		expect(isNotebookPagePath('/leetcode/missing')).toBe(false);
		expect(parseNotebookRouteStrict('/leetcode/missing')).toBeNull();
		expect(parseNotebookRouteStrict(`/leetcode/contests/${uuid}/3`)).toEqual({
			screen: 'contest-problem',
			id: uuid,
			position: 3,
		});
	});

	it('classifies SPA navigation paths and taskbar route info cleanly', () => {
		expect(isSpaRoutePath('/')).toBe(true);
		expect(isSpaRoutePath('/tools/word-ladder')).toBe(true);
		expect(isSpaRoutePath('/leetcode/problems')).toBe(true);
		expect(isSpaRoutePath('/leetcode/api/session')).toBe(false);
		expect(isSpaRoutePath('/assets/index.js')).toBe(false);
		expect(isSpaRoutePath('/music/melody.mp3')).toBe(false);
		expect(routeTaskInfo({ kind: 'desktop' })).toBeNull();
		expect(routeTaskInfo({ kind: 'notebook' })?.label).toBe('Тетрадь LeetCode');
		expect(routeTaskInfo({ kind: 'not-found' })?.label).toBe('Ошибка 404');
	});
});
