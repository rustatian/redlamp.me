import type { LearningSetSummary, Problem, QuizDeck, SetTask } from '../shared/leetcode';
import { api } from './api';

export const addProblem = (task: SetTask) => api<Problem>('/problems', {
	method: 'POST',
	body: JSON.stringify({ url: task.url, number: task.number ?? null, title: task.title, difficulty: task.difficulty, topics: task.topics, summary: task.note }),
});

export function lectureProgress(sets: LearningSetSummary[] | null, decks: QuizDeck[] | null) {
	const passed = new Map<string, number>();
	if (decks) {
		for (const deck of decks) {
			if (deck.best !== null) passed.set(deck.chapter.set, (passed.get(deck.chapter.set) ?? 0) + 1);
		}
	}
	const done = sets && decks ? sets.map(s => s.acceptedCount === s.taskCount && (passed.get(s.slug) ?? 0) === s.chapterCount) : [];
	return { passed, done, current: done.indexOf(false) };
}
