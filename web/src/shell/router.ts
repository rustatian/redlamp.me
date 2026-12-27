export type OsRoute =
	| { kind: 'desktop' }
	| { kind: 'word-ladder' }
	| { kind: 'prime-factorization' }
	| { kind: 'notebook-login' }
	| { kind: 'notebook' }
	| { kind: 'not-found' };

export type NotebookRoute =
	| { screen: 'today' }
	| { screen: 'problems' }
	| { screen: 'workspace'; id: string }
	| { screen: 'review'; id: string }
	| { screen: 'contests' }
	| { screen: 'contest'; id: string }
	| { screen: 'contest-problem'; id: string; position: number }
	| { screen: 'poleno' }
	| { screen: 'poleno-problem'; slug: string }
	| { screen: 'sets'; slug?: string; chapter?: number }
	| { screen: 'set-problem'; slug: string; taskSlug: string }
	| { screen: 'quiz'; slug?: string };

export interface RouteTaskInfo {
	label: string;
	href: string;
	icon: 'notebook' | 'word-ladder' | 'prime' | 'error';
}

function isLowerHexUuid(value: string): boolean {
	if (value.length !== 36) return false;
	for (let i = 0; i < 36; i++) {
		const c = value.charCodeAt(i);
		const ok = (c >= 97 && c <= 102) || (c >= 48 && c <= 57) || c === 45;
		if (!ok) return false;
	}
	return true;
}

function isLowerSlug(value: string): boolean {
	if (value.length === 0) return false;
	for (let i = 0; i < value.length; i++) {
		const c = value.charCodeAt(i);
		const ok = (c >= 97 && c <= 122) || (c >= 48 && c <= 57) || c === 45;
		if (!ok) return false;
	}
	return true;
}

function parseChapterNumber(value: string): number | null {
	if (value.length !== 1 && value.length !== 2) return null;
	const first = value.charCodeAt(0);
	if (first < 49 || first > 57) return null;
	if (value.length === 2) {
		const second = value.charCodeAt(1);
		if (second < 48 || second > 57) return null;
	}
	return Number(value);
}

function parseContestPosition(value: string): number | null {
	if (value.length !== 1) return null;
	const c = value.charCodeAt(0);
	if (c < 49 || c > 52) return null;
	return c - 48;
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
	if (pathname === '/leetcode' || !pathname.startsWith('/leetcode/')) {
		return { screen: 'today' };
	}
	const parts = pathname.slice('/leetcode/'.length).split('/');
	const section = parts[0];

	if (section === 'problems') {
		if (parts.length === 1) return { screen: 'problems' };
		if (parts.length === 2 && isLowerHexUuid(parts[1])) {
			return { screen: 'workspace', id: parts[1] };
		}
		if (parts.length === 3 && isLowerHexUuid(parts[1]) && parts[2] === 'review') {
			return { screen: 'review', id: parts[1] };
		}
		return { screen: 'today' };
	}

	if (section === 'contests') {
		if (parts.length === 1) return { screen: 'contests' };
		if (parts.length === 2 && isLowerHexUuid(parts[1])) {
			return { screen: 'contest', id: parts[1] };
		}
		if (parts.length === 3 && isLowerHexUuid(parts[1])) {
			const position = parseContestPosition(parts[2]);
			if (position !== null) {
				return { screen: 'contest-problem', id: parts[1], position };
			}
		}
		return { screen: 'today' };
	}

	if (section === 'poleno') {
		if (parts.length === 1) return { screen: 'poleno' };
		if (parts.length === 2 && isLowerSlug(parts[1])) {
			return { screen: 'poleno-problem', slug: parts[1] };
		}
		return { screen: 'today' };
	}

	if (section === 'sets') {
		if (parts.length === 1) return { screen: 'sets' };
		if (parts.length === 2 && isLowerSlug(parts[1])) {
			return { screen: 'sets', slug: parts[1] };
		}
		if (parts.length === 3 && isLowerSlug(parts[1])) {
			const chapter = parseChapterNumber(parts[2]);
			if (chapter !== null) {
				return { screen: 'sets', slug: parts[1], chapter };
			}
		}
		if (parts.length === 4 && isLowerSlug(parts[1]) && parts[2] === 'problems' && isLowerSlug(parts[3])) {
			return { screen: 'set-problem', slug: parts[1], taskSlug: parts[3] };
		}
		return { screen: 'today' };
	}

	if (section === 'quiz') {
		if (parts.length === 1) return { screen: 'quiz' };
		if (parts.length === 2 && isLowerSlug(parts[1])) {
			return { screen: 'quiz', slug: parts[1] };
		}
		return { screen: 'today' };
	}

	return { screen: 'today' };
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
			return 'redlamp.me - REDLAMP 95';
		case 'word-ladder':
			return 'Word Ladder: Graph и BFS';
		case 'prime-factorization':
			return 'Prime Factorization: Trial Division';
		case 'notebook-login':
		case 'notebook':
			return 'Тетрадь LeetCode';
		case 'not-found':
			return '404 - Страница не найдена | redlamp.me';
	}
}

export function routeTaskInfo(route: OsRoute): RouteTaskInfo | null {
	switch (route.kind) {
		case 'desktop':
			return null;
		case 'word-ladder':
			return { label: 'Word Ladder', href: '/tools/word-ladder', icon: 'word-ladder' };
		case 'prime-factorization':
			return { label: 'Простые множители', href: '/tools/prime-factorization', icon: 'prime' };
		case 'notebook-login':
		case 'notebook':
			return { label: 'Тетрадь LeetCode', href: '/leetcode', icon: 'notebook' };
		case 'not-found':
			return { label: 'Ошибка 404', href: '/404', icon: 'error' };
	}
}
