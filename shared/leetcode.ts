export type Role = 'parent' | 'student';
export interface SessionUser { role: Role; username: string }
export interface Page<T> { items: T[]; nextOffset: number | null }
export type LectureTrack = 'set' | 'topka';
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
	| { screen: 'topka'; slug?: string; chapter?: number }
	| { screen: 'topka-problem'; slug: string; taskSlug: string }
	| { screen: 'sets'; slug?: string; chapter?: number }
	| { screen: 'set-problem'; slug: string; taskSlug: string }
	| { screen: 'quiz'; slug?: string };

export function isLowerDashAlnum(value: string): boolean {
	if (value.length === 0) return false;
	for (let i = 0; i < value.length; i++) {
		const c = value.charCodeAt(i);
		const ok = (c >= 97 && c <= 122) || (c >= 48 && c <= 57) || c === 45;
		if (!ok) return false;
	}
	return true;
}

export function isLowerUuidSegment(value: string): boolean {
	if (value.length !== 36) return false;
	for (let i = 0; i < 36; i++) {
		const c = value.charCodeAt(i);
		const ok = (c >= 97 && c <= 102) || (c >= 48 && c <= 57) || c === 45;
		if (!ok) return false;
	}
	return true;
}

export function parseChapterIndex(value: string): number | null {
	if (value.length !== 1 && value.length !== 2) return null;
	const first = value.charCodeAt(0);
	if (first < 49 || first > 57) return null;
	if (value.length === 2) {
		const second = value.charCodeAt(1);
		if (second < 48 || second > 57) return null;
	}
	return Number(value);
}

export function parseContestPosition(value: string): number | null {
	if (value.length !== 1) return null;
	const c = value.charCodeAt(0);
	if (c < 49 || c > 52) return null;
	return c - 48;
}

/** Parse a notebook pathname into a typed route, or null when invalid. */
export function parseNotebookRouteStrict(pathname: string): NotebookRoute | null {
	if (pathname === '/leetcode') return { screen: 'today' };
	if (!pathname.startsWith('/leetcode/')) return null;
	const parts = pathname.slice('/leetcode/'.length).split('/');
	const section = parts[0];

	if (section === 'problems') {
		if (parts.length === 1) return { screen: 'problems' };
		if (parts.length === 2 && isLowerUuidSegment(parts[1])) {
			return { screen: 'workspace', id: parts[1] };
		}
		if (parts.length === 3 && isLowerUuidSegment(parts[1]) && parts[2] === 'review') {
			return { screen: 'review', id: parts[1] };
		}
		return null;
	}

	if (section === 'sets') {
		if (parts.length === 1) return { screen: 'sets' };
		if (parts.length === 2 && isLowerDashAlnum(parts[1])) {
			return { screen: 'sets', slug: parts[1] };
		}
		if (parts.length === 3 && isLowerDashAlnum(parts[1])) {
			const chapter = parseChapterIndex(parts[2]);
			if (chapter !== null) return { screen: 'sets', slug: parts[1], chapter };
		}
		if (parts.length === 4 && isLowerDashAlnum(parts[1]) && parts[2] === 'problems' && isLowerDashAlnum(parts[3])) {
			return { screen: 'set-problem', slug: parts[1], taskSlug: parts[3] };
		}
		return null;
	}

	if (section === 'quiz') {
		if (parts.length === 1) return { screen: 'quiz' };
		if (parts.length === 2 && isLowerDashAlnum(parts[1])) {
			return { screen: 'quiz', slug: parts[1] };
		}
		return null;
	}

	if (section === 'contests') {
		if (parts.length === 1) return { screen: 'contests' };
		if (parts.length === 2 && isLowerUuidSegment(parts[1])) {
			return { screen: 'contest', id: parts[1] };
		}
		if (parts.length === 3 && isLowerUuidSegment(parts[1])) {
			const position = parseContestPosition(parts[2]);
			if (position !== null) return { screen: 'contest-problem', id: parts[1], position };
		}
		return null;
	}

	if (section === 'poleno') {
		if (parts.length === 1) return { screen: 'poleno' };
		if (parts[1] === 'topka') {
			if (parts.length === 2) return { screen: 'topka' };
			if (parts.length === 3 && isLowerDashAlnum(parts[2])) {
				return { screen: 'topka', slug: parts[2] };
			}
			if (parts.length === 4 && isLowerDashAlnum(parts[2])) {
				const chapter = parseChapterIndex(parts[3]);
				if (chapter !== null) return { screen: 'topka', slug: parts[2], chapter };
			}
			if (parts.length === 5 && isLowerDashAlnum(parts[2]) && parts[3] === 'problems' && isLowerDashAlnum(parts[4])) {
				return { screen: 'topka-problem', slug: parts[2], taskSlug: parts[4] };
			}
			return null;
		}
		if (parts.length === 2 && isLowerDashAlnum(parts[1])) {
			return { screen: 'poleno-problem', slug: parts[1] };
		}
		return null;
	}

	return null;
}

/** Return true when pathname matches a valid notebook client route. */
export function isNotebookPagePath(pathname: string): boolean {
	return parseNotebookRouteStrict(pathname) !== null;
}
export type Acceptance = 'not_submitted' | 'not_accepted' | 'accepted';
export type Understanding = 'needs_practice' | 'with_help' | 'independent';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type ContestDifficulty = Difficulty | 'olympiad';
export function contestPlaces(olympiad = false): Record<ContestDifficulty, number> {
	return olympiad
		? { easy: 1, medium: 2, hard: 0, olympiad: 1 }
		: { easy: 1, medium: 2, hard: 1, olympiad: 0 };
}
interface ProblemInput {
	url: string | null;
	number: number | null;
	title: string;
	difficulty: Difficulty;
	topics: string[];
	summary: string;
}
export type ProblemDetails = Pick<ProblemInput, 'number' | 'title' | 'difficulty' | 'topics'>;
export interface Problem extends ProblemInput {
	id: string;
	slug: string;
	version: number;
	progressVersion: number;
	solved: boolean;
	understanding: Understanding;
	nextReviewDate: string | null;
	archivedAt: string | null;
	createdAt: string;
	updatedAt: string;
}
export interface Approach {
	id: string;
	label: string;
	idea: string;
	correctness: string;
	timeComplexity: string;
	spaceComplexity: string;
	edgeCases: string;
	mistakes: string;
	language: string;
	code: string;
}
export interface AttemptDocument { notes: string; approaches: Approach[] }
export interface DraftValue { document: AttemptDocument }
export interface Attempt extends DraftValue {
	id: string;
	problemId: string;
	state: 'draft' | 'saved';
	acceptance: Acceptance;
	understanding: Understanding;
	version: number;
	createdAt: string;
	updatedAt: string;
	savedAt: string | null;
}
export type AttemptSummary = Omit<Attempt, 'document'>;
export interface TestCase { input: string; expected: string | null }
// call: LeetCode style. input is a Python literal list of the arguments, expected a Python literal.
// check: 'return' compares the return value, 'arg0' the first argument after the call (in-place tasks), 'prefix' the first argument cut to the returned length (Remove Duplicates).
// order: 'exact', 'any' (sort the top-level list), 'any-nested' (sort each inner list, then the outer list).
// stdio: Codeforces style. input is the stdin text, expected the stdout text; compared token by token. ignoreCase follows the task output rule.
export type TestSpec = { mode: 'call'; method: string; check?: 'return' | 'arg0' | 'prefix'; order?: 'exact' | 'any' | 'any-nested'; checker?: string } | { mode: 'stdio'; ignoreCase?: boolean; checker?: string };
type TaskTests = TestSpec & { cases: TestCase[] };
export interface OwnTest { id: string; input: string; createdAt: string }
// The answer of the reference solution to an own test: null when the task has no reference.
export type Expected = { value: string } | { error: 'constraints' | 'input' | 'size' } | null;
export interface ProblemTests { spec: TestSpec | null; source: 'set' | 'leetcode' | 'none'; standard: TestCase[]; own: OwnTest[]; skeleton: string }
export type WorkspaceScope = 'problem' | 'contest' | 'poleno';
export interface WorkspaceTests extends ProblemTests { scope: WorkspaceScope; ref: string }
export interface ProblemStatement { html: string | null; text: string | null; editorial: Editorial | null; hints?: string[] }
export type Judgement = { verdict: 'accepted'; failed: null } | { verdict: 'wrong' | 'timeout' | 'error'; failed: { index: number; input: string; expected: string; output: string } };
export interface TestRun { approachId: string; passed: number; total: number; codeHash: string; createdAt: string }
export interface SetTask { url: string | null; number?: number; title: string; difficulty: Difficulty; topics: string[]; note: string; statement?: string; tests?: TaskTests }
// A lesson figure. The site draws each frame as SVG: rows of cells, with indexes from 0. A tree row draws its cells as a binary tree in heapq order. A placeholder <figure data-figure="id"></figure> in the lesson HTML shows it.
export interface FigureRow { label?: string; cells: (number | string)[]; marked?: number[]; dimmed?: number[]; pointers?: Partial<Record<string, number>>; window?: [number, number]; tree?: true }
interface FigureFrame { caption: string; rows: FigureRow[] }
export interface Figure { id: string; title: string; frames: FigureFrame[] }
// The solutions of one problem with their explanations: HTML in the lesson format and its figures in the order of the placeholders.
export interface Editorial { html: string; figures: Figure[] }
interface Chapter { title: string; summary: string; prerequisites?: { set: string; chapter: number }[]; tasks: SetTask[]; cards: Card[]; links: { title: string; url: string; source: string }[]; figures?: Figure[] }
export interface LearningSet { slug: string; title: string; group: string; summary: string; topics: string[]; chapters: Chapter[] }
export interface ChapterRef { set: string; setTitle: string; number: number; title: string; track?: LectureTrack }
export function chapterHref(ref: Pick<ChapterRef, 'set' | 'number' | 'track'>): string {
	return ref.track === 'topka'
		? `/leetcode/poleno/topka/${ref.set}/${ref.number}`
		: `/leetcode/sets/${ref.set}/${ref.number}`;
}
export interface ProblemSets { chapters: ChapterRef[]; sets: Pick<LearningSet, 'slug' | 'title'>[] }
export interface PythonRunResult { ok: boolean | null; output: string; stdout: string; error: { message: string; line: number | null } | null; ms: number; timeout?: true }
export interface RunnerDiagnostic { line: number; column: number; code: string | null; message: string }
export interface LearningSetSummary extends Omit<LearningSet, 'chapters'> { chapterCount: number; taskCount: number; acceptedCount: number }
export type SetTaskRow = SetTask & { slug: string; label: string; problemId: string | null; accepted: boolean };
export interface LearningSetDetails extends Omit<LearningSet, 'chapters'> { chapters: { number: number; title: string; summary: string; prerequisites: ChapterRef[]; links: Chapter['links']; tasks: SetTaskRow[]; quiz: QuizDeck }[] }
export type Card = { id: string; prompt: string; explain: string } & (
	{ type: 'choice'; options: string[]; answer: number; optionExplains?: string[] }
	| { type: 'short'; answer: string; commonMistakes?: Record<string, string>; wrongHint?: string }
	| { type: 'code'; language: string; code: string; options: string[]; answer: number; optionExplains?: string[] });
type Strip<T> = T extends unknown ? Omit<T, 'answer' | 'explain' | 'optionExplains' | 'commonMistakes' | 'wrongHint'> : never;
export type QuizCard = Strip<Card>;
export interface QuizCardResult { cardId: string; given: string | number; correct: boolean; answer: string; explain: string; mistake?: string }
// best is the most correct answers of a passed attempt, and bestTotal the most cards of a passed attempt: a deck can change its size after a pass.
// nextAt is the end of the 1 hour pause after the last attempt.
export interface QuizDeck { slug: string; title: string; chapter: ChapterRef; cardCount: number; best: number | null; bestTotal: number | null; nextAt: string | null }
export interface QuizRound { title: string; chapter: ChapterRef; cards: QuizCard[]; nextAt: string | null; results: QuizCardResult[] }
export interface QuizAttempt { correct: number; total: number; passed: boolean; nextAt: string; results: QuizCardResult[] }
export interface QuizAnswerResponse { result: QuizCardResult; attempt: QuizAttempt | null }
export interface Distribution { count: number; from: string | null; to: string | null }
export interface Revision { id: string; problemId: string; result: Understanding; note: string; reviewedOn: string; nextReviewDate: string | null; createdAt: string }
export interface Dashboard {
	counts: { recorded: number; solved: number; independent: number; dueReviews: number };
	topics: { topic: string; solved: number; independent: number }[];
	drafts: (Omit<Attempt, 'document'> & { problemTitle: string })[];
	dueReviews: Problem[];
	recallPicks: Omit<SetTaskRow, 'accepted'>[];
}
export interface TodayResponse {
	dashboard: Dashboard;
	game: Game;
	activeContest: ContestClock | null;
	sets: LearningSetSummary[];
	decks: QuizDeck[];
}
export type TutorKind = 'problem' | 'set';
export interface TutorMessage { id: string; author: 'student' | 'assistant'; body: string; quote: string | null; createdAt: string }
// thinking is the sign that the model works and has no new text yet.
export type TutorEvent = { delta: string } | { done: true } | { error: { code: string; message: string } } | { thinking: true };
export type BadgeId = 'first-accept' | 'three-day-streak' | 'first-hard' | 'ten-accepted' | 'independent-five' | 'set-cleared' | 'week-no-miss' | 'month-no-miss' | 'twenty-five-accepted' | 'fifty-accepted' | 'fifty-cards' | 'ten-recalls' | 'first-codeforces' | 'first-try' | 'two-sets' | 'level-five';
export interface Game { xp: number; level: number; levelXp: number; nextLevelXp: number; badges: { id: BadgeId; earned: boolean }[] }
// ratingChange and ratingAfter are null while the contest is active. best marks the best finished result: the higher score, then the shorter finish.
export interface ContestSummary { id: string; startedAt: string; endsAt: string; active: boolean; solved: number; total: number; score: number; finishSeconds: number; ratingChange: number | null; ratingAfter: number | null; best: boolean }
// The active contest for the topbar clock. now is the server time.
export interface ContestClock { id: string; endsAt: string; now: string }
export interface ContestList { rating: number; bestRating: number; best: ContestSummary | null; active: ContestClock | null; items: ContestSummary[] }
// rating is null while the contest is active. wrong counts the wrong submissions before the first accepted one, acceptedSeconds is the time from the start to it.
export interface ContestProblemRow { position: number; title: string; difficulty: ContestDifficulty; points: number; topic: string; rating: number | null; solved: boolean; wrong: number; acceptedSeconds: number | null }
export interface ContestDetail extends ContestSummary { now: string; problems: ContestProblemRow[] }
// test is the 1-based number of the failed test. error is the message of an error verdict, else null.
export interface ContestVerdict { verdict: 'accepted' | 'wrong' | 'timeout' | 'error'; test: number | null; error: string | null }
export type SubmissionItem = ContestVerdict & { createdAt: string; code: string };
// statement is null for a problem that is not in the bank. url and editorial are null while the contest is active.
export interface ContestProblem { position: number; title: string; difficulty: ContestDifficulty; points: number; topic: string; source?: string; statement: string | null; ignoreCase: boolean; examples: { input: string; output: string }[]; code: string; solved: boolean; submissions: SubmissionItem[]; url: string | null; editorial: Editorial | null; endsAt: string; now: string }
// used is true when an earlier contest included the problem. /contests/bank omits library problems.
export interface BankEntry { slug: string; rating: number; topics: string[]; difficulty: ContestDifficulty; points: number; used: boolean }
export interface PolenoProblemRow { slug: string; letter: string; title: string; difficulty: ContestDifficulty; topics: string[]; solved: boolean; wrong: number }
export interface PolenoTour { slug: string; year: string; title: string; source: string; problems: PolenoProblemRow[] }
export interface PolenoList { tours: PolenoTour[] }
export interface TopkaList { sets: LearningSetSummary[]; decks: QuizDeck[] }
export type TopkaChapterDetails = LearningSetDetails['chapters'][number] & { polenoTasks: PolenoProblemRow[] };
export interface TopkaSetDetails extends Omit<LearningSet, 'chapters'> { chapters: TopkaChapterDetails[] }
export interface PolenoProblem { slug: string; letter: string; title: string; difficulty: ContestDifficulty; topics: string[]; source: string; statement: string; ignoreCase: boolean; checker?: string; examples: { input: string; output: string }[]; code: string; solved: boolean; submissions: SubmissionItem[]; editorial: Editorial | null }
export function newApproach(): Approach {
	return { id: crypto.randomUUID(), label: '', idea: '', correctness: '', timeComplexity: '', spaceComplexity: '', edgeCases: '', mistakes: '', language: '', code: '' };
}
// The notes, an explanation or code are work. The starter code without a change is not work.
export function hasWork(document: AttemptDocument, starter = ''): boolean {
	return [document.notes, ...document.approaches.flatMap(a => [a.idea, a.correctness, a.mistakes, a.code.trim() === starter.trim() ? '' : a.code])].some(value => value.trim());
}
export async function sha256(value: string): Promise<string> {
	return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))), byte => byte.toString(16).padStart(2, '0')).join('');
}
