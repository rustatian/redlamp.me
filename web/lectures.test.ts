import { expect, it } from 'vitest';
import type { LearningSetSummary, QuizDeck } from '../shared/leetcode';
import { lectureProgress } from './lectures';

const makeSet = (slug: string, chapterCount: number, taskCount: number, acceptedCount: number): LearningSetSummary => ({
	slug,
	title: slug,
	group: 'basics',
	summary: '',
	topics: [],
	chapterCount,
	taskCount,
	acceptedCount,
});

const makeDeck = (set: string, number: number, best: number | null): QuizDeck => ({
	slug: `${set}-${number}`,
	title: `Chapter ${number}`,
	chapter: { set, setTitle: set, number, title: `Chapter ${number}` },
	cardCount: 5,
	best,
	bestTotal: best === null ? null : 5,
	nextAt: null,
});

const cases: {
	name: string;
	sets: LearningSetSummary[] | null;
	decks: QuizDeck[] | null;
	passed: Record<string, number>;
	done: boolean[];
	current: number;
}[] = [
	{ name: 'null sets and null decks', sets: null, decks: null, passed: {}, done: [], current: -1 },
	{ name: 'loaded sets with null decks', sets: [makeSet('arrays', 1, 2, 2)], decks: null, passed: {}, done: [], current: -1 },
	{ name: 'null sets with loaded decks still counts passed quizzes', sets: null, decks: [makeDeck('arrays', 1, 5), makeDeck('arrays', 2, null)], passed: { arrays: 1 }, done: [], current: -1 },
	{ name: '0-task set with passed quiz is done', sets: [makeSet('intro', 1, 0, 0)], decks: [makeDeck('intro', 1, 3)], passed: { intro: 1 }, done: [true], current: -1 },
	{ name: '0-task set with unpassed quiz is not done', sets: [makeSet('intro', 1, 0, 0)], decks: [makeDeck('intro', 1, null)], passed: {}, done: [false], current: 0 },
	{ name: '0-task 0-chapter set with no decks is done', sets: [makeSet('empty', 0, 0, 0)], decks: [], passed: {}, done: [true], current: -1 },
	{
		name: 'multi-chapter set with partial quizzes is not done',
		sets: [makeSet('graphs', 2, 3, 3)],
		decks: [makeDeck('graphs', 1, 5), makeDeck('graphs', 2, null)],
		passed: { graphs: 1 },
		done: [false],
		current: 0,
	},
	{
		name: 'multi-chapter set sequence sets current to first incomplete set',
		sets: [makeSet('arrays', 2, 2, 2), makeSet('dp', 2, 3, 2), makeSet('trees', 1, 1, 1)],
		decks: [makeDeck('arrays', 1, 4), makeDeck('arrays', 2, 5), makeDeck('dp', 1, 5), makeDeck('dp', 2, 5), makeDeck('trees', 1, 3)],
		passed: { arrays: 2, dp: 2, trees: 1 },
		done: [true, false, true],
		current: 1,
	},
	{
		name: 'all multi-chapter sets completed returns current -1',
		sets: [makeSet('arrays', 2, 2, 2), makeSet('trees', 2, 1, 1)],
		decks: [makeDeck('arrays', 1, 0), makeDeck('arrays', 2, 5), makeDeck('trees', 1, 4), makeDeck('trees', 2, 5)],
		passed: { arrays: 2, trees: 2 },
		done: [true, true],
		current: -1,
	},
];

it.each(cases)('$name', row => {
	const result = lectureProgress(row.sets, row.decks);
	expect(Object.fromEntries(result.passed)).toEqual(row.passed);
	expect(result.done).toEqual(row.done);
	expect(result.current).toBe(row.current);
});
