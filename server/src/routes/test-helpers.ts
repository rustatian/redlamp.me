import crypto from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { Hono } from 'hono';
import { escapeIdentifier, Pool, type PoolClient } from 'pg';
import type {
	Card,
	ChapterRef,
	Editorial,
	Figure,
	Role,
	SessionUser,
} from '../../../shared/leetcode.ts';
import type { TopicsFile } from '../../../shared/schemas.ts';
import { createTopicsNormalizer } from '../content.ts';
import type {
	AppContext,
	AppEnv,
	ContentChapter,
	ContentDeck,
	ContentProblem,
	ContentSet,
	ContentSetTask,
	ContentStore,
	DbPool,
	LeetCodeClient,
	RunnerClient,
} from '../context.ts';
import { HttpError } from '../errors.ts';
import { registerAttemptsRoutes } from './attempts.ts';
import { registerGameRoutes } from './game.ts';
import { registerProblemsRoutes } from './problems.ts';
import { registerQuizRoutes } from './quiz.ts';
import { registerReviewsRoutes } from './reviews.ts';
import { registerSetsRoutes } from './sets.ts';
import { problemCanonicalUrl, taskLabel } from './text-utils.ts';
import { registerTodayRoutes } from './today.ts';

export interface ErrorResponseBody {
	error: {
		code: string;
		message: string;
		fields?: Record<string, string>;
	};
}

export async function readError(res: Response): Promise<ErrorResponseBody['error']> {
	const body = (await res.json()) as ErrorResponseBody;
	return body.error;
}

export const TEST_DB_URL = process.env.TEST_DATABASE_URL ?? '';

function repoRoot(): string {
	return path.resolve(import.meta.dirname, '../../..');
}

function migrationsDir(): string {
	return path.resolve(import.meta.dirname, '../../migrations');
}

function loadTopicsFile(): TopicsFile {
	const raw = readFileSync(path.join(repoRoot(), 'content/topics.json'), 'utf8');
	return JSON.parse(raw) as TopicsFile;
}

export interface TestTaskInput {
	slug: string;
	number?: number;
	title: string;
	difficulty: 'easy' | 'medium' | 'hard';
	topics: string[];
	note: string;
	statement?: string;
	custom?: boolean;
}

export interface TestChapterInput {
	title: string;
	summary: string;
	prerequisites?: { set: string; chapter: number }[];
	lessonHtml?: string;
	figures?: Figure[];
	links?: { title: string; url: string; source: string }[];
	tasks?: TestTaskInput[];
	cards?: Card[];
}

export interface TestSetInput {
	slug: string;
	order?: number;
	group?: string;
	title: string;
	summary?: string;
	topics?: string[];
	chapters: TestChapterInput[];
}

export function createTestContentStore(setInputs: readonly TestSetInput[] = defaultTestSets()): ContentStore {
	const topicsFile = loadTopicsFile();
	const normalizeTopics = createTopicsNormalizer(topicsFile);

	const sets: ContentSet[] = [];
	const setsBySlug = new Map<string, ContentSet>();
	const decks: ContentDeck[] = [];
	const decksBySlug = new Map<string, ContentDeck>();
	const setTasksBySlug = new Map<string, ContentSetTask>();
	const problems: ContentProblem[] = [];
	const problemsBySlug = new Map<string, ContentProblem>();

	for (let sIdx = 0; sIdx < setInputs.length; sIdx++) {
		const sIn = setInputs[sIdx];
		const chapters: ContentChapter[] = sIn.chapters.map((cIn, cIdx) => {
			const number = cIdx + 1;
			const deckSlug = `${sIn.slug}-${String(number)}`;
			const tasks: ContentSetTask[] = (cIn.tasks ?? []).map(t => {
				const isCustom = Boolean(t.custom);
				const canonicalUrl = problemCanonicalUrl(t.slug);
				const url = isCustom ? null : canonicalUrl;
				const label = taskLabel(t.slug, t.number ?? null, isCustom ? 'custom' : undefined);
				const spec = t.slug.startsWith('cf-') ? ({ mode: 'stdio' } as const) : ({ mode: 'call', method: 'solve' } as const);
				const cases = t.slug.startsWith('cf-')
					? [{ input: '1\n', expected: '1\n' }]
					: [{ input: '[1]', expected: '1' }];
				const task: ContentSetTask = {
					slug: t.slug,
					url,
					title: t.title,
					difficulty: t.difficulty,
					topics: t.topics,
					note: t.note,
					label,
					spec,
					cases,
				};
				if (t.number !== undefined) task.number = t.number;
				if (t.statement !== undefined) task.statement = t.statement;
				if (!setTasksBySlug.has(t.slug)) {
					setTasksBySlug.set(t.slug, task);
				}
				if (!problemsBySlug.has(t.slug)) {
					const source = isCustom
						? ({ kind: 'custom', attribution: 'Test custom task' } as const)
						: t.slug.startsWith('cf-')
							? ({ kind: 'codeforces', url: canonicalUrl } as const)
							: ({ kind: 'leetcode', url: canonicalUrl, ...(t.number !== undefined ? { number: t.number } : {}) } as const);
					const cp: ContentProblem = {
						slug: t.slug,
						title: t.title,
						source,
						url,
						number: t.number ?? null,
						label,
						pools: ['set'],
						difficulty: t.difficulty,
						rating: null,
						topics: t.topics,
						teaser: t.note,
						hints: [],
						complexityNote: t.note,
						spec,
						statementHtml: t.statement ?? '<p>Statement.</p>',
						editorial: { html: '', figures: [] },
						tests: { examples: cases, standard: cases, hidden: [] },
						starterCode: 'class Solution:\n    def solve(self, x):\n        pass\n',
						referenceCode: '',
						hasGenerator: false,
						checkerCode: null,
					};
					problems.push(cp);
					problemsBySlug.set(cp.slug, cp);
				}
				return task;
			});
			const cards: Card[] = cIn.cards ?? [
				{
					id: `${deckSlug}-c1`,
					type: 'choice',
					prompt: 'Pick 20',
					options: ['10', '20', '30'],
					answer: 1,
					explain: 'Step by step to 20.',
					optionExplains: ['10 is half.', '', '30 is too high.'],
				},
			];
			const chapterRef: ChapterRef = {
				set: sIn.slug,
				setTitle: sIn.title,
				number,
				title: cIn.title,
			};
			const deck: ContentDeck = {
				slug: deckSlug,
				title: `${sIn.title}, глава ${String(number)}`,
				chapter: chapterRef,
				cards,
			};
			decks.push(deck);
			decksBySlug.set(deck.slug, deck);

			return {
				setSlug: sIn.slug,
				setTitle: sIn.title,
				number,
				slug: `ch-${String(number)}`,
				deckSlug,
				title: cIn.title,
				summary: cIn.summary,
				prerequisites: cIn.prerequisites ?? [],
				links: cIn.links ?? [],
				tasks,
				lessonHtml: cIn.lessonHtml ?? `<p class="lead">Lesson ${deckSlug}</p>`,
				figures: cIn.figures ?? [],
				cards,
			};
		});

		const set: ContentSet = {
			slug: sIn.slug,
			order: sIn.order ?? sIdx + 1,
			group: sIn.group ?? 'Основа',
			title: sIn.title,
			summary: sIn.summary ?? 'Summary',
			topics: sIn.topics ?? ['Array'],
			chapters,
		};
		sets.push(set);
		setsBySlug.set(set.slug, set);
	}

	return {
		problems,
		sets,
		topkaSets: [],
		decks,
		topkaDecks: [],
		topkaProblemSlugs: [],
		topkaDeckSlugs: [],
		bank: [],
		bankBySlug: new Map(),
		poleno: [],
		polenoBySlug: new Map(),
		topics: topicsFile,
		dictationVocabulary: [],
		getProblem: slug => problemsBySlug.get(slug),
		getSet: slug => setsBySlug.get(slug),
		getTopkaSet: () => undefined,
		getTopkaChapter: () => undefined,
		getAnySet: slug => setsBySlug.get(slug),
		getChapter: (setSlug, number) => {
			const set = setsBySlug.get(setSlug);
			if (!set || number < 1 || number > set.chapters.length) return undefined;
			return set.chapters[number - 1];
		},
		getAnyChapter: (setSlug, number) => {
			const set = setsBySlug.get(setSlug);
			if (!set || number < 1 || number > set.chapters.length) return undefined;
			return set.chapters[number - 1];
		},
		getDeck: slug => decksBySlug.get(slug),
		getSetTask: slug => setTasksBySlug.get(slug),
		isTopkaProblem: () => false,
		isTopkaDeck: () => false,
		getChaptersOf: problemSlug => {
			const out: ChapterRef[] = [];
			for (const set of sets) {
				for (const ch of set.chapters) {
					if (ch.tasks.some(t => t.slug === problemSlug)) {
						out.push({
							set: set.slug,
							setTitle: set.title,
							number: ch.number,
							title: ch.title,
						});
					}
				}
			}
			return out;
		},
		getEditorial: (): Editorial | undefined => undefined,
		normalizeTopics,
	};
}

export function createStubContentStore(overrides: Partial<ContentStore> = {}): ContentStore {
	const problems = overrides.problems ?? [];
	const sets = overrides.sets ?? [];
	const topkaSets = overrides.topkaSets ?? [];
	const decks = overrides.decks ?? [];
	const topkaDecks = overrides.topkaDecks ?? [];
	const bank = overrides.bank ?? [];
	const poleno = overrides.poleno ?? [];

	const problemsBySlug = new Map(problems.map(p => [p.slug, p]));
	const setsBySlug = new Map(sets.map(s => [s.slug, s]));
	const topkaSetsBySlug = new Map(topkaSets.map(s => [s.slug, s]));
	const decksBySlug = new Map(decks.map(d => [d.slug, d]));
	const topkaDecksBySlug = new Map(topkaDecks.map(d => [d.slug, d]));
	const bankBySlug = overrides.bankBySlug ?? new Map(bank.map(b => [b.slug, b]));
	const polenoBySlug = overrides.polenoBySlug ?? new Map(poleno.flatMap(t => t.problems.map(p => [p.slug, p] as const)));
	const topkaProblemSlugs =
		overrides.topkaProblemSlugs ?? problems.filter(p => p.pools?.includes('topka')).map(p => p.slug);
	const topkaProblemSlugSet = new Set(topkaProblemSlugs);
	const topkaDeckSlugs = overrides.topkaDeckSlugs ?? topkaDecks.map(d => d.slug);

	const chapterAt = <T extends ContentSet>(set: T | undefined, number: number): T['chapters'][number] | undefined => {
		if (!set || !Number.isInteger(number) || number < 1 || number > set.chapters.length) {
			return undefined;
		}
		return set.chapters[number - 1];
	};

	return {
		problems,
		sets,
		topkaSets,
		decks,
		topkaDecks,
		topkaProblemSlugs,
		topkaDeckSlugs,
		bank,
		bankBySlug,
		poleno,
		polenoBySlug,
		topics: overrides.topics ?? { topics: [], contextualAliases: [] },
		dictationVocabulary: overrides.dictationVocabulary ?? [],
		getProblem: overrides.getProblem ?? (slug => problemsBySlug.get(slug)),
		getSet: overrides.getSet ?? (slug => setsBySlug.get(slug)),
		getTopkaSet: overrides.getTopkaSet ?? (slug => topkaSetsBySlug.get(slug)),
		getTopkaChapter: overrides.getTopkaChapter ?? ((setSlug, number) => chapterAt(topkaSetsBySlug.get(setSlug), number)),
		getAnySet: overrides.getAnySet ?? (slug => setsBySlug.get(slug) ?? topkaSetsBySlug.get(slug)),
		getChapter: overrides.getChapter ?? ((setSlug, number) => chapterAt(setsBySlug.get(setSlug), number)),
		getAnyChapter:
			overrides.getAnyChapter ?? ((setSlug, number) => chapterAt(setsBySlug.get(setSlug) ?? topkaSetsBySlug.get(setSlug), number)),
		getDeck: overrides.getDeck ?? (slug => decksBySlug.get(slug) ?? topkaDecksBySlug.get(slug)),
		getSetTask: overrides.getSetTask ?? (() => undefined),
		getChaptersOf: overrides.getChaptersOf ?? (() => []),
		getEditorial: overrides.getEditorial ?? (() => undefined),
		isTopkaProblem: overrides.isTopkaProblem ?? (slug => topkaProblemSlugSet.has(slug)),
		isTopkaDeck: overrides.isTopkaDeck ?? (slug => topkaDecksBySlug.has(slug)),
		normalizeTopics: overrides.normalizeTopics ?? (values => [...values]),
	};
}

export function defaultTestSets(): TestSetInput[] {
	return [
		{
			slug: 'complexity',
			order: 1,
			group: 'Основа',
			title: 'Как понять O(n): время и память',
			summary: 'Считаем операции.',
			topics: ['Math'],
			chapters: [
				{
					title: 'Как понять O(n): время и память',
					summary: 'Глава 1.',
					tasks: [],
				},
			],
		},
		{
			slug: 'permutations-and-combinations',
			order: 2,
			group: 'Комбинаторика',
			title: 'Permutations и Combinations',
			summary: 'Комбинаторика.',
			topics: ['Combinatorics', 'Backtracking'],
			chapters: [
				{
					title: 'Считаем варианты',
					summary: 'Глава 1.',
					prerequisites: [{ set: 'complexity', chapter: 1 }],
					links: [{ title: 'Link 1', url: 'https://example.com/1', source: 'Test' }],
					tasks: [
						{
							slug: 'cf-1821-a',
							title: 'Matching',
							difficulty: 'easy',
							topics: ['Combinatorics', 'Product Rule'],
							note: 'Codeforces matching.',
							statement: '<p>Matching statement.</p>',
						},
					],
					cards: [
						{
							id: 'pc1-choice',
							type: 'choice',
							prompt: 'Pick 20',
							options: ['10', '20', '30'],
							answer: 1,
							explain: 'Step by step to 20.',
							optionExplains: ['10 is half.', '', '30 is too high.'],
						},
						{
							id: 'pc1-code',
							type: 'code',
							prompt: 'Fill blank',
							language: 'python',
							code: 'x = ___',
							options: ['1', '2'],
							answer: 0,
							explain: 'Step by step to 1.',
							optionExplains: ['', '2 overflows.'],
						},
						{
							id: 'pc1-short',
							type: 'short',
							prompt: 'Count items',
							answer: '42',
							explain: 'Step by step to 42.',
							commonMistakes: { '41': 'Forgot +1.' },
							wrongHint: 'Recount all items.',
						},
					],
				},
				{
					title: 'Backtracking',
					summary: 'Глава 2.',
					prerequisites: [{ set: 'complexity', chapter: 1 }],
					figures: [
						{
							id: 'fig-1',
							title: 'Figure 1',
							frames: [{ caption: 'Step 1', rows: [{ cells: [1, 2, 3], pointers: { l: 0, r: 2 } }] }],
						},
					],
					lessonHtml: '<p class="lead">Lesson 2</p><figure data-figure="fig-1"></figure>',
					tasks: [
						{
							slug: 'subsets',
							number: 78,
							title: 'Subsets',
							difficulty: 'medium',
							topics: ['Array', 'Backtracking'],
							note: 'Backtracking subsets.',
							statement: '<p>Subsets statement.</p>',
						},
					],
				},
			],
		},
		{
			slug: 'two-pointers',
			order: 3,
			group: 'Указатели',
			title: 'Two Pointers',
			summary: 'Два указателя.',
			topics: ['Two Pointers', 'Array'],
			chapters: [
				{
					title: 'Навстречу',
					summary: 'Глава 1.',
					tasks: [
						{
							slug: 'two-sum-ii-input-array-is-sorted',
							number: 167,
							title: 'Two Sum II',
							difficulty: 'medium',
							topics: ['Array', 'Two Pointers'],
							note: 'Sorted array.',
							statement: '<p>Two Sum II statement.</p>',
						},
						{
							slug: 'valid-palindrome',
							number: 125,
							title: 'Valid Palindrome',
							difficulty: 'easy',
							topics: ['String', 'Two Pointers'],
							note: 'Palindrome.',
							statement: '<p>Valid Palindrome statement.</p>',
						},
						{
							slug: 'max-number-of-k-sum-pairs',
							number: 1679,
							title: 'Max Number of K-Sum Pairs',
							difficulty: 'medium',
							topics: ['Array', 'Two Pointers', 'Sorting'],
							note: 'K-sum pairs.',
							statement: '<p>K-Sum statement.</p>',
						},
						{
							slug: 'container-with-most-water',
							number: 11,
							title: 'Container With Most Water',
							difficulty: 'medium',
							topics: ['Array', 'Two Pointers'],
							note: 'Water.',
							statement: '<p>Water statement.</p>',
						},
					],
				},
			],
		},
	];
}

export function createInProcessSingleflight(): LeetCodeClient['singleflight'] {
	const inflight = new Map<string, Promise<unknown>>();
	return async function singleflight<T>(
		key: string,
		fn: () => Promise<T>,
		signal?: AbortSignal,
	): Promise<T> {
		if (signal?.aborted) {
			throw signal.reason ?? new DOMException('Aborted', 'AbortError');
		}
		let promise = inflight.get(key) as Promise<T> | undefined;
		if (!promise) {
			promise = fn().finally(() => {
				inflight.delete(key);
			});
			inflight.set(key, promise);
		}
		if (!signal) return promise;
		return new Promise<T>((resolve, reject) => {
			const onAbort = () => {
				reject(signal.reason ?? new DOMException('Aborted', 'AbortError'));
			};
			if (signal.aborted) {
				onAbort();
				return;
			}
			signal.addEventListener('abort', onAbort, { once: true });
			promise.then(
				val => {
					signal.removeEventListener('abort', onAbort);
					resolve(val);
				},
				err => {
					signal.removeEventListener('abort', onAbort);
					reject(err);
				},
			);
		});
	};
}

export function createMockLeetCode(
	reply: (slug: string, fields: string, signal?: AbortSignal) => Promise<unknown | null>,
): LeetCodeClient & { calls: { slug: string; fields: string }[] } {
	const calls: { slug: string; fields: string }[] = [];
	const singleflight = createInProcessSingleflight();
	return {
		calls,
		async question(titleSlug, fields, signal) {
			calls.push({ slug: titleSlug, fields });
			return reply(titleSlug, fields, signal);
		},
		singleflight,
	};
}

export function createStubDb(): DbPool {
	const unsupported = () => Promise.reject(new Error('Stub DB cannot run SQL queries'));
	return {
		query: unsupported,
		tx: unsupported,
		txReadOnly: unsupported,
		ping: () => Promise.resolve(),
		close: () => Promise.resolve(),
	};
}

function createStubRunner(): RunnerClient {
	const unsupported = () => Promise.reject(new Error('Stub runner unused in routes-a tests'));
	return {
		run: unsupported,
		referenceEval: unsupported,
		referenceGenerate: unsupported,
		check: unsupported,
		lint: unsupported,
		format: unsupported,
		complete: unsupported,
	};
}

export interface TestSchemaDb {
	db: DbPool;
	schema: string;
	cleanup: () => Promise<void>;
}

export async function createTestSchemaDb(): Promise<TestSchemaDb> {
	if (!TEST_DB_URL) {
		throw new Error('TEST_DATABASE_URL is required for Postgres integration tests');
	}
	const schema = `t_${crypto.randomBytes(8).toString('hex')}`;
	const adminPool = new Pool({ connectionString: TEST_DB_URL, max: 1 });
	await adminPool.query(`CREATE SCHEMA ${escapeIdentifier(schema)}`);

	const sep = TEST_DB_URL.includes('?') ? '&' : '?';
	const schemaUrl = `${TEST_DB_URL}${sep}options=${encodeURIComponent(`-c search_path=${schema} -c TimeZone=UTC`)}`;
	const pool = new Pool({ connectionString: schemaUrl, max: 5 });

	const dir = migrationsDir();
	const files = readdirSync(dir)
		.filter(name => name.endsWith('.sql'))
		.sort();
	for (const file of files) {
		const sql = readFileSync(path.join(dir, file), 'utf8');
		await pool.query(sql);
	}

	const db: DbPool = {
		query: (text, values) => pool.query(text, values),
		async tx<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
			const client = await pool.connect();
			try {
				await client.query('BEGIN');
				const res = await fn(client);
				await client.query('COMMIT');
				return res;
			} catch (err) {
				await client.query('ROLLBACK').catch(() => {});
				throw err;
			} finally {
				client.release();
			}
		},
		async txReadOnly<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
			const client = await pool.connect();
			try {
				await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
				const res = await fn(client);
				await client.query('COMMIT');
				return res;
			} catch (err) {
				await client.query('ROLLBACK').catch(() => {});
				throw err;
			} finally {
				client.release();
			}
		},
		async ping() {
			await pool.query('SELECT 1');
		},
		async close() {
			await pool.end();
		},
	};

	return {
		db,
		schema,
		async cleanup() {
			await pool.end();
			await adminPool.query(`DROP SCHEMA IF EXISTS ${escapeIdentifier(schema)} CASCADE`);
			await adminPool.end();
		},
	};
}

export interface TestAppOptions {
	db?: DbPool;
	content?: ContentStore;
	leetcode?: LeetCodeClient | null;
	now?: () => Date;
	randomInt?: (max: number) => number;
}

export interface TestHarness {
	app: Hono<AppEnv>;
	ctx: AppContext;
	req: (
		pathSuffix: string,
		options?: {
			method?: string;
			role?: Role;
			body?: unknown;
			rawBody?: string;
			contentType?: string | null;
		},
	) => Promise<Response>;
}

export function createTestHarness(opts: TestAppOptions = {}): TestHarness {
	const ctx: AppContext = {
		db: opts.db ?? createStubDb(),
		content: opts.content ?? createTestContentStore(),
		runner: createStubRunner(),
		origin: 'https://redlamp.me',
		cookieName: '__Host-redlamp-leetcode',
		accounts: null,
		logins: { allow: () => true },
		leetcode: opts.leetcode === undefined ? null : opts.leetcode,
		ai: null,
		activeTutorTasks: new Set(),
		tutorLocks: new Set(),
		thinkingEveryMs: 10_000,
		now: opts.now ?? (() => new Date()),
		randomInt: opts.randomInt ?? (max => Math.floor(Math.random() * max)),
	};

	const app = new Hono<AppEnv>();
	app.onError((err, c) => {
		if (err instanceof HttpError) {
			if (err.allow) c.header('Allow', err.allow);
			const errorBody: { code: string; message: string; fields?: Record<string, string> } = {
				code: err.code,
				message: err.message,
			};
			if (err.fields) errorBody.fields = err.fields;
			return c.json({ error: errorBody }, err.status as 400);
		}
		return c.json(
			{
				error: {
					code: 'unavailable',
					message: 'Тетрадь недоступна. Сохрани работу и попробуй снова.',
				},
			},
			503,
		);
	});
	app.notFound(c =>
		c.json({ error: { code: 'not_found', message: 'Такого запроса к тетради нет.' } }, 404),
	);

	app.use('*', async (c, next) => {
		const roleHeader = c.req.header('x-test-role');
		const role: Role = roleHeader === 'parent' ? 'parent' : 'student';
		const user: SessionUser = { role, username: role === 'parent' ? 'parent-test' : 'student-test' };
		c.set('ctx', ctx);
		c.set('user', user);
		await next();
	});

	registerProblemsRoutes(app);
	registerAttemptsRoutes(app);
	registerGameRoutes(app);
	registerReviewsRoutes(app);
	registerTodayRoutes(app);
	registerSetsRoutes(app);
	registerQuizRoutes(app);

	const req: TestHarness['req'] = async (pathSuffix, options = {}) => {
		const method = options.method ?? 'GET';
		const headers = new Headers();
		headers.set('x-test-role', options.role ?? 'student');
		let body: string | undefined;
		if (options.rawBody !== undefined) {
			body = options.rawBody;
			if (options.contentType !== null) {
				headers.set('content-type', options.contentType ?? 'application/json');
			}
		} else if (options.body !== undefined) {
			body = JSON.stringify(options.body);
			if (options.contentType !== null) {
				headers.set('content-type', options.contentType ?? 'application/json');
			}
		}
		return app.request(`https://redlamp.me${pathSuffix}`, {
			method,
			headers,
			...(body !== undefined ? { body } : {}),
		});
	};

	return { app, ctx, req };
}
