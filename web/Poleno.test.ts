import { expect, it } from 'vitest';
import type { PolenoProblemRow, PolenoTour } from '../shared/leetcode';
import { groupPolenoToursByYear } from './Poleno';

const makeProblem = (slug: string, solved: boolean): PolenoProblemRow => ({
	slug,
	letter: 'A',
	title: slug,
	difficulty: 'hard',
	topics: ['Math'],
	solved,
	wrong: 0,
});

const makeTour = (slug: string, year: string, problems: PolenoProblemRow[]): PolenoTour => ({
	slug,
	year,
	title: `${slug} title`,
	source: `${slug} source`,
	problems,
});

const cases: {
	name: string;
	tours: PolenoTour[];
	expected: { year: string; slugs: string[]; solved: number; total: number }[];
}[] = [
	{ name: 'empty tour list returns empty groups', tours: [], expected: [] },
	{
		name: 'single year groups day 1 and day 2 in order and sums solved counts',
		tours: [
			makeTour('ro26-day1', '2025/2026', [makeProblem('ro26-1a', true), makeProblem('ro26-1b', false)]),
			makeTour('ro26-day2', '2025/2026', [makeProblem('ro26-2a', true), makeProblem('ro26-2b', true)]),
		],
		expected: [{ year: '2025/2026', slugs: ['ro26-day1', 'ro26-day2'], solved: 3, total: 4 }],
	},
	{
		name: 'multiple years preserve newest-first backend order and per-year progress',
		tours: [
			makeTour('ro26-day1', '2025/2026', [makeProblem('ro26-1a', true)]),
			makeTour('ro26-day2', '2025/2026', [makeProblem('ro26-2a', false)]),
			makeTour('ro25-day1', '2024/2025', [makeProblem('ro25-1a', false), makeProblem('ro25-1b', false)]),
			makeTour('ro25-day2', '2024/2025', [makeProblem('ro25-2a', true)]),
			makeTour('ro24-day1', '2023/2024', [makeProblem('ro24-1a', true)]),
		],
		expected: [
			{ year: '2025/2026', slugs: ['ro26-day1', 'ro26-day2'], solved: 1, total: 2 },
			{ year: '2024/2025', slugs: ['ro25-day1', 'ro25-day2'], solved: 1, total: 3 },
			{ year: '2023/2024', slugs: ['ro24-day1'], solved: 1, total: 1 },
		],
	},
	{
		name: 'merges repeated year entries into first occurrence without duplicating year sections',
		tours: [
			makeTour('ro26-day1', '2025/2026', [makeProblem('ro26-1a', true)]),
			makeTour('ro25-day1', '2024/2025', [makeProblem('ro25-1a', false)]),
			makeTour('ro26-day2', '2025/2026', [makeProblem('ro26-2a', false)]),
		],
		expected: [
			{ year: '2025/2026', slugs: ['ro26-day1', 'ro26-day2'], solved: 1, total: 2 },
			{ year: '2024/2025', slugs: ['ro25-day1'], solved: 0, total: 1 },
		],
	},
];

it.each(cases)('$name', row => {
	const groups = groupPolenoToursByYear(row.tours).map(group => ({
		year: group.year,
		slugs: group.tours.map(tour => tour.slug),
		solved: group.solved,
		total: group.total,
	}));
	expect(groups).toEqual(row.expected);
});
