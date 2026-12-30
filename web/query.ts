import { QueryClient, queryOptions } from '@tanstack/react-query';
import type {
	Attempt,
	AttemptSummary,
	BankEntry,
	Card,
	ContestClock,
	ContestDetail,
	ContestList,
	ContestProblem,
	Figure,
	Game,
	LearningSetDetails,
	LearningSetSummary,
	Page,
	PolenoList,
	PolenoProblem,
	Problem,
	ProblemSets,
	ProblemStatement,
	ProblemTests,
	QuizDeck,
	QuizRound,
	Revision,
	TestRun,
	TodayResponse,
	TopkaList,
	TopkaSetDetails,
	TutorKind,
	TutorMessage,
	WorkspaceScope,
	WorkspaceTests,
} from '../shared/leetcode';
import { api, ApiError } from './api';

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
		lists: ['problems', 'list'] as const,
		list: (search: string) => ['problems', 'list', search] as const,
		detail: (id: string) => ['problems', id, 'detail'] as const,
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
	topka: {
		all: ['topka'] as const,
		detail: (slug: string) => ['topka', slug] as const,
		lesson: (slug: string, number: number) => ['topka', slug, 'lesson', number] as const,
	},
	tutor: {
		messages: (kind: TutorKind, id: string) => ['tutor', kind, id] as const,
	},
};

export const gameQuery = () =>
	queryOptions({
		queryKey: queryKeys.game,
		queryFn: ({ signal }) => api<Game>('/game', { signal }),
	});

export const todayQuery = (day: string, qc: QueryClient) =>
	queryOptions({
		queryKey: queryKeys.today.byDay(day),
		queryFn: async ({ signal }) => {
			const payload = await api<TodayResponse>(`/today?today=${day}`, { signal });
			qc.setQueryData(queryKeys.game, payload.game);
			qc.setQueryData(queryKeys.contests.active, payload.activeContest);
			qc.setQueryData(queryKeys.sets.all, payload.sets);
			qc.setQueryData(queryKeys.quiz.all, payload.decks);
			return payload;
		},
	});

export const problemQueries = {
	list: (search: string) =>
		queryOptions({
			queryKey: queryKeys.problems.list(search),
			queryFn: ({ signal }) => api<Page<Problem>>(`/problems${search}`, { signal }),
		}),
	detail: (id: string) =>
		queryOptions({
			queryKey: queryKeys.problems.detail(id),
			queryFn: ({ signal }) => api<Problem>(`/problems/${id}`, { signal }),
		}),
	attempts: (id: string, offset = 0) =>
		queryOptions({
			queryKey: queryKeys.problems.attempts(id, offset),
			queryFn: ({ signal }) =>
				api<Page<AttemptSummary>>(offset ? `/problems/${id}/attempts?offset=${offset}` : `/problems/${id}/attempts`, {
					signal,
				}),
		}),
	attempt: (id: string, attemptId: string) =>
		queryOptions({
			queryKey: queryKeys.problems.attempt(id, attemptId),
			queryFn: ({ signal }) => api<Attempt>(`/problems/${id}/attempts/${attemptId}`, { signal }),
		}),
	tests: (id: string) =>
		queryOptions({
			queryKey: queryKeys.problems.tests(id),
			queryFn: ({ signal }) => api<ProblemTests>(`/problems/${id}/tests`, { signal }),
		}),
	statement: (id: string) =>
		queryOptions({
			queryKey: queryKeys.problems.statement(id),
			queryFn: ({ signal }) => api<ProblemStatement>(`/problems/${id}/statement`, { signal }),
		}),
	runs: (id: string, attemptId: string) =>
		queryOptions({
			queryKey: queryKeys.problems.runs(id, attemptId),
			queryFn: ({ signal }) => api<TestRun[]>(`/problems/${id}/runs?attemptId=${attemptId}`, { signal }),
		}),
	sets: (id: string) =>
		queryOptions({
			queryKey: queryKeys.problems.sets(id),
			queryFn: ({ signal }) => api<ProblemSets>(`/problems/${id}/sets`, { signal }),
		}),
	reviews: (id: string, offset = 0) =>
		queryOptions({
			queryKey: queryKeys.problems.reviews(id, offset),
			queryFn: ({ signal }) => api<Page<Revision>>(`/problems/${id}/reviews?offset=${offset}`, { signal }),
		}),
};

export const workspaceQueries = {
	target: (scope: WorkspaceScope, ref: string) =>
		queryOptions({
			queryKey: queryKeys.workspace.target(scope, ref),
			queryFn: ({ signal }) => api<WorkspaceTests>(`/workspace/${scope}/${encodeURIComponent(ref)}`, { signal }),
		}),
};

export const setQueries = {
	all: () =>
		queryOptions({
			queryKey: queryKeys.sets.all,
			queryFn: ({ signal }) => api<LearningSetSummary[]>('/sets', { signal }),
		}),
	detail: (slug: string) =>
		queryOptions({
			queryKey: queryKeys.sets.detail(slug),
			queryFn: ({ signal }) => api<LearningSetDetails>(`/sets/${slug}`, { signal }),
		}),
	lesson: (slug: string, number: number) =>
		queryOptions({
			queryKey: queryKeys.sets.lesson(slug, number),
			queryFn: ({ signal }) => api<{ html: string; figures: Figure[] }>(`/sets/${slug}/lesson/${number}`, { signal }),
		}),
};

export const quizQueries = {
	all: () =>
		queryOptions({
			queryKey: queryKeys.quiz.all,
			queryFn: ({ signal }) => api<QuizDeck[]>('/quiz', { signal }),
		}),
	round: (slug: string) =>
		queryOptions({
			queryKey: queryKeys.quiz.round(slug),
			queryFn: ({ signal }) => api<QuizRound>(`/quiz/${slug}`, { signal }),
			gcTime: 0,
		}),
	cards: (slug: string) =>
		queryOptions({
			queryKey: queryKeys.quiz.cards(slug),
			queryFn: ({ signal }) => api<Card[]>(`/quiz/${slug}/cards`, { signal }),
		}),
};

export const contestQueries = {
	all: () =>
		queryOptions({
			queryKey: queryKeys.contests.all,
			queryFn: ({ signal }) => api<ContestList>('/contests', { signal }),
		}),
	active: () =>
		queryOptions({
			queryKey: queryKeys.contests.active,
			queryFn: ({ signal }) => api<ContestClock | null>('/contests/active', { signal }).catch(() => null),
		}),
	bank: () =>
		queryOptions({
			queryKey: queryKeys.contests.bank,
			queryFn: ({ signal }) => api<{ topics: string[]; problems: BankEntry[] }>('/contests/bank', { signal }),
		}),
	detail: (id: string) =>
		queryOptions({
			queryKey: queryKeys.contests.detail(id),
			queryFn: ({ signal }) => api<ContestDetail>(`/contests/${id}`, { signal }),
		}),
	problem: (id: string, position: number) =>
		queryOptions({
			queryKey: queryKeys.contests.problem(id, position),
			queryFn: ({ signal }) => api<ContestProblem>(`/contests/${id}/problems/${position}`, { signal }),
			gcTime: 0,
		}),
};

export const polenoQueries = {
	all: () =>
		queryOptions({
			queryKey: queryKeys.poleno.all,
			queryFn: ({ signal }) => api<PolenoList>('/poleno', { signal }),
		}),
	problem: (slug: string) =>
		queryOptions({
			queryKey: queryKeys.poleno.problem(slug),
			queryFn: ({ signal }) => api<PolenoProblem>(`/poleno/${slug}`, { signal }),
			gcTime: 0,
		}),
};

export const topkaQueries = {
	all: () =>
		queryOptions({
			queryKey: queryKeys.topka.all,
			queryFn: ({ signal }) => api<TopkaList>('/poleno/topka', { signal }),
		}),
	detail: (slug: string) =>
		queryOptions({
			queryKey: queryKeys.topka.detail(slug),
			queryFn: ({ signal }) => api<TopkaSetDetails>(`/poleno/topka/${slug}`, { signal }),
		}),
	lesson: (slug: string, number: number) =>
		queryOptions({
			queryKey: queryKeys.topka.lesson(slug, number),
			queryFn: ({ signal }) => api<{ html: string; figures: Figure[] }>(`/poleno/topka/${slug}/lesson/${number}`, { signal }),
		}),
};

export const tutorQueries = {
	messages: (kind: TutorKind, id: string) =>
		queryOptions({
			queryKey: queryKeys.tutor.messages(kind, id),
			queryFn: ({ signal }) =>
				api<Page<TutorMessage>>(`/tutor/messages?kind=${kind}&id=${encodeURIComponent(id)}`, { signal }),
		}),
};

export const queryClient = new QueryClient({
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
