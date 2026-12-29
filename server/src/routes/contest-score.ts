export const START_RATING = 800;
const WRONG_PENALTY_MS = 5 * 60 * 1000;
export const CONTEST_LENGTH_MS = 90 * 60 * 1000;
export const CONTEST_GRACE_MS = 60 * 1000;

export interface ProblemResult {
	rating: number;
	points: number;
	solved: boolean;
	acceptedMs: number;
	wrong: number;
}

/** Return the points for a solved contest problem difficulty. */
export function bankPoints(difficulty: string): number {
	switch (difficulty) {
		case 'easy':
			return 3;
		case 'medium':
			return 4;
		case 'hard':
			return 6;
		case 'olympiad':
			return 8;
		default:
			return 0;
	}
}

/** Round half-integer values away from zero and normalize negative zero to zero. */
function roundHalfAwayFromZero(value: number): number {
	const rounded = value < 0 ? -Math.floor(-value + 0.5) : Math.floor(value + 0.5);
	return rounded === 0 ? 0 : rounded;
}

/** Return the total points and finish time in milliseconds for one contest. */
export function contestScore(problems: readonly ProblemResult[]): { score: number; finishMs: number } {
	let score = 0;
	let latest = 0;
	let wrong = 0;
	for (const p of problems) {
		if (!p.solved) continue;
		score += p.points;
		if (p.acceptedMs > latest) latest = p.acceptedMs;
		wrong += p.wrong;
	}
	return { score, finishMs: latest + wrong * WRONG_PENALTY_MS };
}

/** Return round(32 * sum(S - E)) for one finished contest at the given prior rating. */
export function ratingChange(before: number, problems: readonly ProblemResult[]): number {
	let sum = 0;
	for (const p of problems) {
		const expected = 1 / (1 + Math.pow(10, (p.rating - before) / 400));
		sum += p.solved ? 1 - expected : -expected;
	}
	return roundHalfAwayFromZero(32 * sum);
}

/** Return the rating after each finished contest in start order. */
export function ratingHistory(contests: readonly (readonly ProblemResult[])[]): number[] {
	const history: number[] = [];
	let rating = START_RATING;
	for (const problems of contests) {
		rating += ratingChange(rating, problems);
		history.push(rating);
	}
	return history;
}
