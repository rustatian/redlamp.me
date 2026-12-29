import { expect, it } from 'vitest';
import type { BankEntry, ContestDifficulty } from '../shared/leetcode';
import { draw, freeDifficulties, type Picked } from './contestDraw';

// Math and Greedy have easy/medium/hard/olympiad problems, Geometry only hard (1200), Meet-in-the-Middle only olympiad (1800).
// Difficulty and points follow calibrated bands: 800 easy 3, 900-1100 medium 4, 1200-1500 hard 6, 1600-2500 olympiad 8.
const bank: BankEntry[] = [
	{ slug: 'cf-1-a', rating: 800, topics: ['Math'], difficulty: 'easy', points: 3, used: false },
	{ slug: 'cf-2-a', rating: 800, topics: ['Greedy'], difficulty: 'easy', points: 3, used: false },
	{ slug: 'cf-3-b', rating: 900, topics: ['Math'], difficulty: 'medium', points: 4, used: false },
	{ slug: 'cf-4-b', rating: 1100, topics: ['Math', 'Greedy'], difficulty: 'medium', points: 4, used: false },
	{ slug: 'cf-5-c', rating: 1000, topics: ['Greedy'], difficulty: 'medium', points: 4, used: false },
	{ slug: 'cf-6-d', rating: 1200, topics: ['Math'], difficulty: 'hard', points: 6, used: false },
	{ slug: 'cf-7-d', rating: 1500, topics: ['Greedy', 'Geometry'], difficulty: 'hard', points: 6, used: false },
	{ slug: 'cf-8-e', rating: 1600, topics: ['Math'], difficulty: 'olympiad', points: 8, used: false },
	{ slug: 'cf-9-e', rating: 1800, topics: ['Greedy', 'Meet-in-the-Middle'], difficulty: 'olympiad', points: 8, used: false },
];
// The picks of the bank problems with these slugs, each from its first topic.
const picks = (...slugs: string[]): Picked[] => slugs.map(slug => {
	const found = bank.find(entry => entry.slug === slug);
	if (!found) throw new Error(`Missing test bank entry: ${slug}`);
	const { topics, difficulty, rating, points } = found;
	return { slug, topic: topics[0], difficulty, rating, points };
});

const frees: { name: string; picked: Picked[]; topic: string; olympiad?: boolean; free: ContestDifficulty[] }[] = [
	{ name: 'hard place taken leaves easy and medium in standard mode', picked: picks('cf-6-d'), topic: 'Math', free: ['easy', 'medium'] },
	{ name: 'two medium picks close medium in standard mode', picked: picks('cf-3-b', 'cf-5-c'), topic: 'Math', free: ['easy', 'hard'] },
	{ name: 'topic with problems only in taken places', picked: picks('cf-6-d'), topic: 'Geometry', free: [] },
	{ name: 'olympiad-only topic is disabled in standard mode', picked: [], topic: 'Meet-in-the-Middle', olympiad: false, free: [] },
	{ name: 'olympiad-only topic is enabled in olympiad mode', picked: [], topic: 'Meet-in-the-Middle', olympiad: true, free: ['olympiad'] },
	{ name: 'hard-only topic is disabled in olympiad mode', picked: [], topic: 'Geometry', olympiad: true, free: [] },
	{ name: 'olympiad mode replaces hard slot with olympiad', picked: [], topic: 'Math', olympiad: true, free: ['easy', 'medium', 'olympiad'] },
	{ name: 'taken olympiad slot closes olympiad in olympiad mode', picked: picks('cf-8-e'), topic: 'Math', olympiad: true, free: ['easy', 'medium'] },
];
it.each(frees)('$name', row => { expect(freeDifficulties(bank, row.picked, row.topic, row.olympiad)).toEqual(row.free); });

const draws: { name: string; picked: Picked[]; topic: string; olympiad?: boolean; random: number; drawn: Picked | null }[] = [
	{ name: 'topic with problems only in taken places draws nothing', picked: picks('cf-6-d'), topic: 'Geometry', random: 0, drawn: null },
	// Greedy still has cf-2-a, cf-4-b and cf-7-d, but the 4 places are full.
	{ name: 'four picks in standard mode', picked: picks('cf-1-a', 'cf-3-b', 'cf-5-c', 'cf-6-d'), topic: 'Greedy', random: 0, drawn: null },
	// 0.4 selects medium of the 3 free difficulties, then the first of the medium Math problems: cf-3-b, if it were not picked.
	{ name: 'picked slug is not drawn again', picked: picks('cf-3-b'), topic: 'Math', random: 0.4, drawn: { slug: 'cf-4-b', topic: 'Math', difficulty: 'medium', rating: 1100, points: 4 } },
	{ name: 'random 0.99 picks hard (1200-1500) in standard mode', picked: [], topic: 'Math', random: 0.99, drawn: { slug: 'cf-6-d', topic: 'Math', difficulty: 'hard', rating: 1200, points: 6 } },
	{ name: 'olympiad-only topic draws nothing in standard mode', picked: [], topic: 'Meet-in-the-Middle', olympiad: false, random: 0, drawn: null },
	{ name: 'olympiad-only topic draws 1600-2500 olympiad problem in olympiad mode', picked: [], topic: 'Meet-in-the-Middle', olympiad: true, random: 0, drawn: { slug: 'cf-9-e', topic: 'Meet-in-the-Middle', difficulty: 'olympiad', rating: 1800, points: 8 } },
	{ name: 'random 0.99 picks olympiad (1600-2500) in olympiad mode', picked: [], topic: 'Math', olympiad: true, random: 0.99, drawn: { slug: 'cf-8-e', topic: 'Math', difficulty: 'olympiad', rating: 1600, points: 8 } },
	{ name: 'four picks in olympiad mode close all slots', picked: picks('cf-1-a', 'cf-3-b', 'cf-5-c', 'cf-8-e'), topic: 'Greedy', olympiad: true, random: 0, drawn: null },
];
it.each(draws)('$name', row => { expect(draw(bank, row.picked, row.topic, () => row.random, row.olympiad)).toEqual(row.drawn); });

const reuseCases: { name: string; used: string[]; picked: Picked[]; topic: string; olympiad?: boolean; random: number; free: ContestDifficulty[]; drawn: Picked | null }[] = [
	{ name: 'unseen problem is preferred over used problem in the same difficulty', used: ['cf-3-b'], picked: picks('cf-1-a', 'cf-6-d'), topic: 'Math', random: 0, free: ['medium'], drawn: { slug: 'cf-4-b', topic: 'Math', difficulty: 'medium', rating: 1100, points: 4 } },
	{ name: 'unseen problem is preferred over trailing used problem in the same difficulty', used: ['cf-4-b'], picked: picks('cf-1-a', 'cf-6-d'), topic: 'Math', random: 0.99, free: ['medium'], drawn: { slug: 'cf-3-b', topic: 'Math', difficulty: 'medium', rating: 900, points: 4 } },
	{ name: 'difficulty with unseen problems is preferred over difficulty with only used problems', used: ['cf-1-a'], picked: [], topic: 'Math', random: 0, free: ['easy', 'medium', 'hard'], drawn: { slug: 'cf-3-b', topic: 'Math', difficulty: 'medium', rating: 900, points: 4 } },
	{ name: 'unseen difficulties have equal chance regardless of problem count', used: ['cf-1-a'], picked: [], topic: 'Math', random: 0.6, free: ['easy', 'medium', 'hard'], drawn: { slug: 'cf-6-d', topic: 'Math', difficulty: 'hard', rating: 1200, points: 6 } },
	{ name: 'trailing difficulty with only used problems is skipped when unseen difficulties exist', used: ['cf-6-d'], picked: [], topic: 'Math', random: 0.99, free: ['easy', 'medium', 'hard'], drawn: { slug: 'cf-4-b', topic: 'Math', difficulty: 'medium', rating: 1100, points: 4 } },
	{ name: 'falls back to first free difficulty when all problems of topic are used', used: ['cf-1-a', 'cf-3-b', 'cf-4-b', 'cf-6-d'], picked: [], topic: 'Math', random: 0, free: ['easy', 'medium', 'hard'], drawn: { slug: 'cf-1-a', topic: 'Math', difficulty: 'easy', rating: 800, points: 3 } },
	{ name: 'falls back to last free difficulty when all problems of topic are used', used: ['cf-1-a', 'cf-3-b', 'cf-4-b', 'cf-6-d'], picked: [], topic: 'Math', random: 0.99, free: ['easy', 'medium', 'hard'], drawn: { slug: 'cf-6-d', topic: 'Math', difficulty: 'hard', rating: 1200, points: 6 } },
	{ name: 'falls back to used problem when all unseen problems are picked', used: ['cf-3-b'], picked: picks('cf-1-a', 'cf-4-b', 'cf-6-d'), topic: 'Math', random: 0, free: ['medium'], drawn: { slug: 'cf-3-b', topic: 'Math', difficulty: 'medium', rating: 900, points: 4 } },
	{ name: 'used problem already picked in the same contest is not drawn again', used: ['cf-3-b', 'cf-4-b'], picked: picks('cf-1-a', 'cf-3-b', 'cf-6-d'), topic: 'Math', random: 0, free: ['medium'], drawn: { slug: 'cf-4-b', topic: 'Math', difficulty: 'medium', rating: 1100, points: 4 } },
	{ name: 'falls back to used olympiad problem when all olympiad problems of topic are used', used: ['cf-9-e'], picked: [], topic: 'Meet-in-the-Middle', olympiad: true, random: 0, free: ['olympiad'], drawn: { slug: 'cf-9-e', topic: 'Meet-in-the-Middle', difficulty: 'olympiad', rating: 1800, points: 8 } },
];
it.each(reuseCases)('$name', row => {
	const entries = bank.map(entry => ({
		slug: entry.slug,
		rating: entry.rating,
		topics: entry.topics,
		difficulty: entry.difficulty,
		points: entry.points,
		used: row.used.includes(entry.slug),
	}));
	expect(freeDifficulties(entries, row.picked, row.topic, row.olympiad)).toEqual(row.free);
	expect(draw(entries, row.picked, row.topic, () => row.random, row.olympiad)).toEqual(row.drawn);
});
