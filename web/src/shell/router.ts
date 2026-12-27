import { parseNotebookRouteStrict, type NotebookRoute } from '../../../shared/leetcode';
import { ROUTE_TITLES } from '../../../shared/routes';

export type { NotebookRoute };

export type OsRoute =
	| { kind: 'desktop' }
	| { kind: 'word-ladder' }
	| { kind: 'prime-factorization' }
	| { kind: 'notebook-login' }
	| { kind: 'notebook' }
	| { kind: 'not-found' };

export interface RouteTaskInfo {
	label: string;
	icon: 'notebook' | 'word-ladder' | 'prime' | 'error';
}

export function parseOsRoute(pathname: string): OsRoute {
	if (pathname === '/') return { kind: 'desktop' };
	if (pathname === '/tools/word-ladder') return { kind: 'word-ladder' };
	if (pathname === '/tools/prime-factorization') return { kind: 'prime-factorization' };
	if (pathname === '/leetcode/login') return { kind: 'notebook-login' };
	if (pathname === '/leetcode' || pathname.startsWith('/leetcode/')) return { kind: 'notebook' };
	return { kind: 'not-found' };
}

export function parseNotebookRoute(pathname: string): NotebookRoute {
	return parseNotebookRouteStrict(pathname) ?? { screen: 'today' };
}

export function isSpaRoutePath(pathname: string): boolean {
	if (
		pathname === '/' ||
		pathname === '/404' ||
		pathname === '/tools/word-ladder' ||
		pathname === '/tools/prime-factorization'
	) {
		return true;
	}
	if (pathname === '/leetcode') return true;
	if (pathname.startsWith('/leetcode/') && !pathname.startsWith('/leetcode/api/')) {
		return true;
	}
	return false;
}

export function routeTitle(route: OsRoute): string {
	switch (route.kind) {
		case 'desktop':
			return ROUTE_TITLES.desktop;
		case 'word-ladder':
			return ROUTE_TITLES.wordLadder;
		case 'prime-factorization':
			return ROUTE_TITLES.primeFactorization;
		case 'notebook-login':
		case 'notebook':
			return ROUTE_TITLES.notebook;
		case 'not-found':
			return ROUTE_TITLES.notFound;
	}
}

export function routeTaskInfo(route: OsRoute): RouteTaskInfo | null {
	switch (route.kind) {
		case 'desktop':
			return null;
		case 'word-ladder':
			return { label: 'Word Ladder', icon: 'word-ladder' };
		case 'prime-factorization':
			return { label: 'Простые множители', icon: 'prime' };
		case 'notebook-login':
		case 'notebook':
			return { label: 'Тетрадь LeetCode', icon: 'notebook' };
		case 'not-found':
			return { label: 'Ошибка 404', icon: 'error' };
	}
}
