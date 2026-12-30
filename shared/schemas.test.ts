import { describe, expect, it } from 'vitest';
import {
	expectedRatingBand,
	FigureSchema,
	isLearningPool,
	ProblemSchema,
	QuizCardSchema,
	TopkaSetSchema,
	TourSchema,
	isAsciiPrintable,
	isHttpsUrl,
	isIntegerString,
	isMethodName,
	isSchoolYear,
	isSlug,
} from './schemas.ts';

describe('schema string predicates', () => {
	it('validates slugs without regexes', () => {
		expect(isSlug('two-sum')).toBe(true);
		expect(isSlug('cf-1843-c')).toBe(true);
		expect(isSlug('ro26-1a')).toBe(true);
		expect(isSlug('')).toBe(false);
		expect(isSlug('-leading')).toBe(false);
		expect(isSlug('trailing-')).toBe(false);
		expect(isSlug('double--dash')).toBe(false);
		expect(isSlug('UpperCase')).toBe(false);
		expect(isSlug('under_score')).toBe(false);
	});

	it('validates method names, integers, ASCII printable, and https URLs', () => {
		expect(isMethodName('twoSum')).toBe(true);
		expect(isMethodName('findKthLargest2')).toBe(true);
		expect(isMethodName('TwoSum')).toBe(false);
		expect(isMethodName('two_sum')).toBe(false);

		expect(isIntegerString('0')).toBe(true);
		expect(isIntegerString('-42')).toBe(true);
		expect(isIntegerString('-')).toBe(false);
		expect(isIntegerString('+5')).toBe(false);
		expect(isIntegerString('1.5')).toBe(false);

		expect(isAsciiPrintable('Binary Search')).toBe(true);
		expect(isAsciiPrintable('   ')).toBe(false);
		expect(isAsciiPrintable('Дерево')).toBe(false);

		expect(isHttpsUrl('https://leetcode.com/problems/two-sum/')).toBe(true);
		expect(isHttpsUrl('http://leetcode.com/problems/two-sum/')).toBe(false);
		expect(isHttpsUrl('not a url')).toBe(false);

		expect(expectedRatingBand(800)).toBe('easy');
		expect(expectedRatingBand(900)).toBe('medium');
		expect(expectedRatingBand(1100)).toBe('medium');
		expect(expectedRatingBand(1200)).toBe('hard');
		expect(expectedRatingBand(1500)).toBe('hard');
		expect(expectedRatingBand(1600)).toBe('olympiad');
		expect(expectedRatingBand(2500)).toBe('olympiad');
	});

	it.each([
		{ value: '2025/2026', ok: true },
		{ value: '2024/2025', ok: true },
		{ value: '2022/2023', ok: true },
		{ value: '1999/2000', ok: true },
		{ value: '2025/2025', ok: false },
		{ value: '2025/2027', ok: false },
		{ value: '2026/2025', ok: false },
		{ value: '2025-2026', ok: false },
		{ value: '25/26', ok: false },
		{ value: '0000/0001', ok: false },
		{ value: '0999/1000', ok: false },
		{ value: '2025/2026 ', ok: false },
		{ value: 'abcd/efgh', ok: false },
		{ value: '', ok: false },
	])('validates school year "$value" -> $ok', ({ value, ok }) => {
		expect(isSchoolYear(value)).toBe(ok);
	});
});

describe('ProblemSchema', () => {
	const baseProblem = {
		slug: 'two-sum',
		title: 'Two Sum',
		source: { kind: 'leetcode' as const, url: 'https://leetcode.com/problems/two-sum/', number: 1 },
		pools: ['set' as const],
		difficulty: 'easy' as const,
		topics: ['Hash Table', 'Array'],
		teaser: 'Find two indices with target sum.',
		hints: [],
		spec: { mode: 'call' as const, method: 'twoSum' },
	};

	it('accepts valid call and stdio problems', () => {
		expect(ProblemSchema.safeParse(baseProblem).success).toBe(true);
		expect(
			ProblemSchema.safeParse({
				slug: 'cf-862-b',
				title: 'Mahmoud and Ehab',
				source: { kind: 'codeforces', url: 'https://codeforces.com/problemset/problem/862/B' },
				pools: ['contest'],
				difficulty: 'medium',
				rating: 1100,
				ratingBand: 'medium',
				topics: ['Tree'],
				teaser: 'Count edges that keep the graph bipartite.',
				hints: [],
				spec: { mode: 'stdio', ignoreCase: false },
			}).success,
		).toBe(true);
	});

	it('rejects cross-mode spec fields, disjoint pool violations, and mismatched ratingBand', () => {
		expect(
			ProblemSchema.safeParse({
				...baseProblem,
				spec: { mode: 'call', method: 'twoSum', ignoreCase: true },
			}).success,
		).toBe(false);
		expect(
			ProblemSchema.safeParse({
				...baseProblem,
				pools: ['set', 'contest'],
				rating: 800,
				ratingBand: 'easy',
			}).success,
		).toBe(false);
		expect(
			ProblemSchema.safeParse({
				...baseProblem,
				pools: ['contest'],
				rating: 1200,
				ratingBand: 'easy',
			}).success,
		).toBe(false);
	});

	it('accepts disjoint topka pool and rejects mixing topka with other pools', () => {
		expect(
			ProblemSchema.safeParse({
				...baseProblem,
				slug: 'topka-gcd-factor-practice',
				source: { kind: 'custom', attribution: 'Авторская задача тренажёра redlamp.me' },
				pools: ['topka'],
			}).success,
		).toBe(true);
		expect(ProblemSchema.safeParse({ ...baseProblem, pools: ['topka', 'set'] }).success).toBe(false);
		expect(ProblemSchema.safeParse({ ...baseProblem, pools: ['topka', 'contest'], rating: 1000, ratingBand: 'medium' }).success).toBe(false);
		expect(ProblemSchema.safeParse({ ...baseProblem, pools: ['topka', 'poleno'], rating: 1000, ratingBand: 'medium' }).success).toBe(false);
		expect(isLearningPool(['set'])).toBe(true);
		expect(isLearningPool(['topka'])).toBe(true);
		expect(isLearningPool(['contest'])).toBe(false);
		expect(isLearningPool(['poleno'])).toBe(false);
	});
});

describe('TopkaSetSchema', () => {
	const baseTopkaSet = {
		slug: 'olympiad-number-theory',
		order: 1,
		group: 'Теория чисел',
		title: 'Теория чисел для олимпиад',
		summary: 'Разбираем теорию чисел с нуля.',
		topics: ['Number Theory'],
		chapters: [
			{
				number: 1,
				slug: 'gcd-and-factorization',
				title: 'GCD и разложение',
				summary: 'Алгоритм Евклида и делители.',
				file: 'chapters/01-gcd.md',
				figures: 'chapters/01-figures.json',
				quiz: 'chapters/01-quiz.json',
				prerequisites: [],
				tasks: ['topka-gcd-factor-practice'],
				polenoTasks: ['ro25-2a', 'ro23-2a'],
				links: [
					{ title: 'A', url: 'https://example.com/a', source: 'Example' },
					{ title: 'B', url: 'https://example.com/b', source: 'Example' },
					{ title: 'C', url: 'https://example.com/c', source: 'Example' },
				],
			},
		],
	};

	it('accepts a valid Topka set and rejects duplicate polenoTasks', () => {
		expect(TopkaSetSchema.safeParse(baseTopkaSet).success).toBe(true);
		expect(
			TopkaSetSchema.safeParse({
				...baseTopkaSet,
				chapters: [{ ...baseTopkaSet.chapters[0], polenoTasks: ['ro25-2a', 'ro25-2a'] }],
			}).success,
		).toBe(false);
	});
});

describe('FigureSchema and QuizCardSchema', () => {
	it('enforces figure row bounds and tree exclusivity', () => {
		expect(
			FigureSchema.safeParse({
				id: 'fig-1',
				title: 'Array trace',
				frames: [{ caption: 'Step 1', rows: [{ cells: [1, 2, 3], pointers: [['l', 0], ['r', 2]], window: [0, 2] }] }],
			}).success,
		).toBe(true);
		expect(
			FigureSchema.safeParse({
				id: 'fig-1',
				title: 'Bad pointer',
				frames: [{ caption: 'Step 1', rows: [{ cells: [1, 2], pointers: [['r', 2]] }] }],
			}).success,
		).toBe(false);
		expect(
			FigureSchema.safeParse({
				id: 'fig-1',
				title: 'Tree with window',
				frames: [{ caption: 'Step 1', rows: [{ cells: [1, 2], tree: true, window: [0, 1] }] }],
			}).success,
		).toBe(false);
	});

	it('validates quiz card discriminated union invariants', () => {
		expect(
			QuizCardSchema.safeParse({
				type: 'choice',
				id: 'c1',
				prompt: 'Pick one',
				options: ['A', 'B'],
				answer: 0,
				explain: 'A is right.',
				optionExplains: ['', 'B is wrong.'],
			}).success,
		).toBe(true);
		expect(
			QuizCardSchema.safeParse({
				type: 'code',
				id: 'c2',
				prompt: 'Fill blank',
				language: 'python',
				code: 'x = ___ + ___',
				options: ['1', '2'],
				answer: 0,
				explain: 'Too many blanks.',
				optionExplains: ['', 'Wrong'],
			}).success,
		).toBe(false);
		expect(
			QuizCardSchema.safeParse({
				type: 'short',
				id: 'c3',
				prompt: 'Count?',
				answer: '4',
				explain: 'Four items.',
				wrongHint: 'Recount.',
				commonMistakes: { '4': 'Cannot equal answer' },
			}).success,
		).toBe(false);
	});
});

describe('TourSchema', () => {
	const baseTour = {
		slug: 'ro26-day1',
		order: 1,
		year: '2025/2026',
		title: 'Третий этап республиканской олимпиады, 2025/2026 - 1 тур',
		source: 'Третий этап республиканской олимпиады по информатике, 1 тур, 2025/2026 учебный год',
		problems: [{ letter: 'A', slug: 'ro26-1a' }],
	};

	it('accepts a valid tour with a consecutive school year', () => {
		expect(TourSchema.safeParse(baseTour).success).toBe(true);
	});

	it.each([
		{ name: 'missing year', input: { slug: baseTour.slug, order: baseTour.order, title: baseTour.title, source: baseTour.source, problems: baseTour.problems } },
		{ name: 'non-consecutive year', input: { ...baseTour, year: '2025/2027' } },
		{ name: 'dash separator year', input: { ...baseTour, year: '2025-2026' } },
		{ name: 'empty year', input: { ...baseTour, year: '' } },
	])('rejects invalid tour: $name', ({ input }) => {
		expect(TourSchema.safeParse(input).success).toBe(false);
	});
});
