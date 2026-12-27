import type { GoogleGenAI } from '@google/genai';
import type { PoolClient, QueryResult, QueryResultRow } from 'pg';
import type {
	Card,
	ChapterRef,
	Difficulty,
	Editorial,
	Figure,
	Role,
	SessionUser,
	SetTask,
	TestSpec as WebTestSpec,
} from '../../shared/leetcode.ts';
import type {
	GlossaryFile,
	InlineExercise,
	ProblemSource,
	TestSpec as SchemaTestSpec,
	TestsFile,
	TopicsFile,
} from '../../shared/schemas.ts';

export interface QueryExecutor {
	query<T extends QueryResultRow = QueryResultRow>(text: string, values?: unknown[]): Promise<QueryResult<T>>;
}

export interface DbPool extends QueryExecutor {
	tx<T>(fn: (client: PoolClient) => Promise<T>): Promise<T>;
	txReadOnly<T>(fn: (client: PoolClient) => Promise<T>): Promise<T>;
	ping(): Promise<void>;
	close(): Promise<void>;
}

export interface AccountEntry {
	username: string;
	passwordHash: string;
	fingerprint: string;
}

export interface LoginLimiter {
	allow(key: string, now?: Date): boolean;
}

export interface LeetCodeClient {
	/** Query one question from LeetCode GraphQL. Returns null when LeetCode returns question: null. */
	question(titleSlug: string, fields: string, signal?: AbortSignal): Promise<unknown | null>;
	/** Coalesce concurrent lookups for the same key into one in-flight call. */
	singleflight<T>(key: string, fn: () => Promise<T>, signal?: AbortSignal): Promise<T>;
}

export type RunnerTestSpec =
	| {
		mode: 'call';
		method: string;
		check?: 'return' | 'arg0' | 'prefix';
		order?: 'exact' | 'any' | 'any-nested';
		checker?: string;
	}
	| {
		mode: 'stdio';
		ignoreCase?: boolean;
		checker?: string;
	};

export interface RunnerRunError {
	message: string;
	line: number | null;
}

export interface RunnerRunItem {
	output: string;
	stdout: string;
	error: RunnerRunError | null;
	ms: number;
	timedOut?: boolean;
}

export interface RunnerReferenceEvalItem {
	expected: string | null;
	validationError: 'constraints' | 'input' | 'size' | 'error' | null;
	error: RunnerRunError | null;
	timedOut?: boolean;
}

export interface RunnerCheckItem {
	input: string;
	expected: string;
	output: string;
}

export interface RunnerCheckResult {
	ok: boolean;
	error?: string;
}

export interface RunnerDiagnostic {
	line: number;
	column: number;
	code: string | null;
	message: string;
}

export interface RunnerFormatResult {
	code: string | null;
	line: number | null;
}

export interface RunnerRunRequest {
	code: string;
	spec: RunnerTestSpec;
	inputs: string[];
	timeoutSec?: number;
	stopOnError?: boolean;
}

export interface RunnerReferenceEvalRequest {
	referenceCode: string;
	spec: RunnerTestSpec;
	inputs: string[];
	validate?: boolean;
	timeoutSec?: number;
}

export interface RunnerReferenceGenerateRequest {
	referenceCode: string;
	spec: RunnerTestSpec;
	generateSeed: number;
	timeoutSec?: number;
}

export interface RunnerCheckRequest {
	spec: RunnerTestSpec;
	items: RunnerCheckItem[];
	checkerCode?: string;
}

export interface RunnerClient {
	run(req: RunnerRunRequest, signal?: AbortSignal): Promise<{ results: RunnerRunItem[] }>;
	reference(req: RunnerReferenceEvalRequest, signal?: AbortSignal): Promise<{ results: RunnerReferenceEvalItem[] }>;
	reference(req: RunnerReferenceGenerateRequest, signal?: AbortSignal): Promise<{ cases: { input: string; expected: string }[] }>;
	check(req: RunnerCheckRequest, signal?: AbortSignal): Promise<{ results: RunnerCheckResult[] }>;
	lint(req: { code: string; mode: 'call' | 'stdio' }, signal?: AbortSignal): Promise<{ diagnostics: RunnerDiagnostic[] }>;
	format(req: { code: string }, signal?: AbortSignal): Promise<RunnerFormatResult>;
	complete(req: { code: string; line: number; column: number; mode?: 'call' | 'stdio' }, signal?: AbortSignal): Promise<{ names: string[] }>;
}

export type RatingBand = 'easy' | 'medium' | 'hard' | 'olympiad';

export interface ContentProblem {
	slug: string;
	title: string;
	source: ProblemSource;
	url: string;
	number: number | null;
	label: string;
	pools: readonly ('set' | 'contest' | 'poleno')[];
	difficulty: Difficulty;
	rating: number | null;
	ratingBand: RatingBand | null;
	topics: readonly string[];
	teaser: string;
	hints: readonly string[];
	complexityNote: string;
	spec: SchemaTestSpec;
	statementMd: string;
	statementHtml: string;
	editorialMd: string;
	editorial: Editorial;
	tests: TestsFile;
	starterCode: string;
	referenceCode: string;
	hasGenerator: boolean;
	checkerCode: string | null;
}

export interface ContentSetTask extends SetTask {
	slug: string;
	label: string;
	tests: WebTestSpec & { cases: { input: string; expected: string | null }[] };
}

export interface ContentChapter {
	setSlug: string;
	setTitle: string;
	number: number;
	slug: string;
	deckSlug: string;
	title: string;
	summary: string;
	prerequisites: readonly { set: string; chapter: number }[];
	links: readonly { title: string; url: string; source: string }[];
	taskSlugs: readonly string[];
	tasks: readonly ContentSetTask[];
	lessonMd: string;
	lessonHtml: string;
	figures: readonly Figure[];
	cards: readonly Card[];
	exercises: readonly InlineExercise[];
}

export interface ContentSet {
	slug: string;
	order: number;
	group: string;
	title: string;
	summary: string;
	topics: readonly string[];
	chapters: readonly ContentChapter[];
}

export interface ContentDeck {
	slug: string;
	title: string;
	chapter: ChapterRef;
	cards: readonly Card[];
}

export interface ContentStdioCase {
	input: string;
	output: string;
}

export interface ContentBankProblem {
	slug: string;
	title: string;
	rating: number;
	ratingBand: RatingBand;
	difficulty: Difficulty;
	points: number;
	topics: readonly string[];
	source?: string;
	statement: string;
	ignoreCase: boolean;
	examples: readonly ContentStdioCase[];
	tests: readonly ContentStdioCase[];
	starterCode: string;
	spec: SchemaTestSpec;
	checkerCode: string | null;
	editorial: Editorial;
}

export interface ContentPolenoProblem {
	slug: string;
	letter: string;
	title: string;
	rating: number;
	ratingBand: RatingBand;
	difficulty: Difficulty;
	topics: readonly string[];
	source: string;
	statement: string;
	ignoreCase: boolean;
	checker?: string;
	checkerCode: string | null;
	examples: readonly ContentStdioCase[];
	tests: readonly ContentStdioCase[];
	starterCode: string;
	spec: SchemaTestSpec;
	editorial: Editorial;
}

export interface ContentPolenoTour {
	slug: string;
	order: number;
	title: string;
	source: string;
	problems: readonly ContentPolenoProblem[];
}

export interface ContentStore {
	problems: readonly ContentProblem[];
	problemsBySlug: ReadonlyMap<string, ContentProblem>;
	sets: readonly ContentSet[];
	setsBySlug: ReadonlyMap<string, ContentSet>;
	decks: readonly ContentDeck[];
	decksBySlug: ReadonlyMap<string, ContentDeck>;
	bank: readonly ContentBankProblem[];
	bankBySlug: ReadonlyMap<string, ContentBankProblem>;
	poleno: readonly ContentPolenoTour[];
	polenoBySlug: ReadonlyMap<string, ContentPolenoProblem>;
	topics: TopicsFile;
	glossary: GlossaryFile;
	dictationVocabulary: readonly string[];
	getProblem(slug: string): ContentProblem | undefined;
	getSet(slug: string): ContentSet | undefined;
	getChapter(setSlug: string, number: number): ContentChapter | undefined;
	getSetTask(problemSlug: string): ContentSetTask | undefined;
	getChaptersOf(problemSlug: string): ChapterRef[];
	getEditorial(slug: string): Editorial | undefined;
	normalizeTopic(value: string, slug?: string): string;
	normalizeTopics(values: readonly string[], slug?: string): string[];
}

export interface AppContext {
	db: DbPool;
	content: ContentStore;
	runner: RunnerClient;
	origin: string;
	cookieName: string;
	accounts: Record<Role, AccountEntry> | null;
	logins: LoginLimiter;
	leetcode: LeetCodeClient | null;
	ai: GoogleGenAI | null;
	activeTutorTasks: Set<Promise<unknown>>;
	tutorLocks: Set<string>;
	thinkingEveryMs: number;
	now: () => Date;
	randomInt: (max: number) => number;
}

export interface AppEnv {
	Variables: {
		ctx: AppContext;
		user: SessionUser;
	};
}
