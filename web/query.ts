import { QueryClient } from '@tanstack/react-query';
import type { TutorKind, WorkspaceScope } from '../shared/leetcode';
import { ApiError } from './api';

export function loginHref(pathname = location.pathname, search = location.search): string {
	return `/leetcode/login?return=${encodeURIComponent(pathname + search)}`;
}

export function isUnauthorized(error: unknown): boolean {
	return error instanceof ApiError && error.status === 401;
}

export const queryKeys = {
	game: ['game'] as const,
	today: {
		all: ['today'] as const,
		byDay: (day: string) => ['today', day] as const,
	},
	problems: {
		all: ['problems'] as const,
		list: (search: string) => ['problems', 'list', search] as const,
		detail: (id: string) => ['problems', id] as const,
		attempts: (id: string, offset = 0) => ['problems', id, 'attempts', offset] as const,
		attempt: (id: string, attemptId: string) => ['problems', id, 'attempt', attemptId] as const,
		tests: (id: string) => ['problems', id, 'tests'] as const,
		statement: (id: string) => ['problems', id, 'statement'] as const,
		runs: (id: string, attemptId: string) => ['problems', id, 'runs', attemptId] as const,
		sets: (id: string) => ['problems', id, 'sets'] as const,
		reviews: (id: string, offset = 0) => ['problems', id, 'reviews', offset] as const,
	},
	workspace: {
		all: ['workspace'] as const,
		target: (scope: WorkspaceScope, ref: string) => ['workspace', scope, ref] as const,
	},
	sets: {
		all: ['sets'] as const,
		detail: (slug: string) => ['sets', slug] as const,
		lesson: (slug: string, number: number) => ['sets', slug, 'lesson', number] as const,
	},
	quiz: {
		all: ['quiz'] as const,
		round: (slug: string) => ['quiz', slug] as const,
		cards: (slug: string) => ['quiz', slug, 'cards'] as const,
	},
	contests: {
		all: ['contests'] as const,
		active: ['contests', 'active'] as const,
		bank: ['contests', 'bank'] as const,
		detail: (id: string) => ['contests', id] as const,
		problem: (id: string, position: number) => ['contests', id, 'problem', position] as const,
	},
	poleno: {
		all: ['poleno'] as const,
		problem: (slug: string) => ['poleno', slug] as const,
	},
	tutor: {
		messages: (kind: TutorKind, id: string) => ['tutor', kind, id] as const,
	},
};

export function createQueryClient(): QueryClient {
	return new QueryClient({
		defaultOptions: {
			queries: {
				retry: false,
				refetchOnWindowFocus: false,
				staleTime: 0,
			},
			mutations: {
				retry: false,
			},
		},
	});
}

export const queryClient = createQueryClient();
