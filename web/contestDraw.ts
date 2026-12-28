import type { BankEntry, ContestDifficulty } from '../shared/leetcode';

export type Picked = { slug: string; topic: string; difficulty: ContestDifficulty; rating: number; points: number };

// The places of a contest for each difficulty, matching the server validation.
const standardPlaces: Record<ContestDifficulty, number> = { easy: 1, medium: 2, hard: 1, olympiad: 0 };
const olympiadPlaces: Record<ContestDifficulty, number> = { easy: 1, medium: 2, hard: 0, olympiad: 1 };

export function contestPlaces(olympiad = false): Record<ContestDifficulty, number> {
	return olympiad ? olympiadPlaces : standardPlaces;
}

const freeGroups = (bank: BankEntry[], picked: Picked[], topic: string, olympiad = false) => {
	const places = contestPlaces(olympiad);
	return (Object.keys(places) as ContestDifficulty[])
		.filter(difficulty => places[difficulty] > 0 && picked.filter(p => p.difficulty === difficulty).length < places[difficulty])
		.map(difficulty => ({
			difficulty,
			entries: bank.filter(entry => entry.difficulty === difficulty && entry.topics.includes(topic) && !picked.some(p => p.slug === entry.slug)),
		}))
		.filter(group => group.entries.length > 0);
};

// The difficulties with a free place and an unpicked bank problem of the topic. 4 picks fill all places.
export function freeDifficulties(bank: BankEntry[], picked: Picked[], topic: string, olympiad = false): ContestDifficulty[] {
	return freeGroups(bank, picked, topic, olympiad).map(group => group.difficulty);
}

// Select an unseen problem first: pick a random free difficulty with an unseen unpicked problem of the topic,
// then a random unseen unpicked problem of that difficulty. When no free difficulty has an unseen problem,
// select from previously used unpicked problems. Return null when no difficulty is free.
export function draw(bank: BankEntry[], picked: Picked[], topic: string, random: () => number, olympiad = false): Picked | null {
	const free = freeGroups(bank, picked, topic, olympiad);
	if (!free.length) return null;
	const unseen = free.map(group => ({ difficulty: group.difficulty, entries: group.entries.filter(entry => !entry.used) })).filter(group => group.entries.length > 0);
	const pool = unseen.length ? unseen : free;
	const { difficulty, entries } = pool[Math.floor(random() * pool.length)];
	const { slug, rating, points } = entries[Math.floor(random() * entries.length)];
	return { slug, topic, difficulty, rating, points };
}
