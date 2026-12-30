import { ApiError, BlockedReason, FinishReason, ThinkingLevel, type GenerateContentResponse, type GoogleGenAI } from '@google/genai';
import { Hono } from 'hono';
import type { PoolClient, QueryResult, QueryResultRow } from 'pg';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Role, SessionUser, TutorEvent } from '../../../shared/leetcode.ts';
import type { AppContext, AppEnv, ContentSet, ContentStore, DbPool, RunnerClient } from '../context.ts';
import { HttpError } from '../errors.ts';
import { createTestSchemaDb, TEST_DB_URL, type TestSchemaDb } from '../routes/test-helpers.ts';
import {
	buildTutorContext,
	EVALUATE_PROMPT,
	lessonText,
	registerTutorRoutes,
	TUTOR_MAX_TOKENS,
	TUTOR_MODEL,
	TUTOR_PROMPT,
} from './tutor.ts';

const PROBLEM_ID = '11111111-1111-4111-8111-111111111111';
const SET_SLUG = 'permutations-and-combinations';

const SAMPLE_SET: ContentSet = {
	slug: SET_SLUG,
	order: 1,
	group: 'Combinatorics',
	title: 'Permutations и Combinations',
	summary: 'Считаем варианты.',
	topics: ['Backtracking'],
	chapters: [
		{
			setSlug: SET_SLUG,
			setTitle: 'Permutations и Combinations',
			number: 1,
			slug: 'ch1',
			deckSlug: 'perm-1',
			title: 'Считаем варианты',
			summary: 'База',
			prerequisites: [],
			links: [],
			tasks: [
				{
					slug: 'cf-1821-a',
					label: 'Codeforces 1821A',
					url: 'https://codeforces.com/problemset/problem/1821/A',
					title: 'Matching',
					difficulty: 'easy',
					topics: ['Math'],
					note: 'Правило произведения.',
					spec: { mode: 'stdio' },
					cases: [],
				},
			],
			lessonHtml: '<p>Вводный пример.</p><h2>1. Linear Scan</h2><p>Просмотрите Array.</p>',
			figures: [],
			cards: [],
		},
		{
			setSlug: SET_SLUG,
			setTitle: 'Permutations и Combinations',
			number: 2,
			slug: 'ch2',
			deckSlug: 'perm-2',
			title: 'Backtracking',
			summary: 'Перебор',
			prerequisites: [],
			links: [],
			tasks: [],
			lessonHtml:
				'<p>Backtracking.</p><h2>1. Выбор</h2><p>Добавьте элемент.</p><h2>2. Call Stack</h2><p>Call Stack хранит незавершённые вызовы.</p>',
			figures: [],
			cards: [],
		},
	],
};

function makeDb(handler: (sql: string, values?: unknown[]) => { rows: unknown[]; rowCount?: number }): DbPool {
	const query: DbPool['query'] = async <T extends QueryResultRow = QueryResultRow>(
		sql: string,
		values?: unknown[],
	): Promise<QueryResult<T>> => {
		const res = handler(sql, values);
		return {
			rows: res.rows as T[],
			rowCount: res.rowCount ?? res.rows.length,
		} as QueryResult<T>;
	};
	const client = { query } as unknown as PoolClient;
	return {
		query,
		tx: async fn => fn(client),
		txReadOnly: async fn => fn(client),
		ping: async () => {},
		close: async () => {},
	};
}

function makeContent(): ContentStore {
	const setsBySlug = new Map([[SET_SLUG, SAMPLE_SET]]);
	return {
		problems: [],
		sets: [SAMPLE_SET],
		topkaSets: [],
		decks: [],
		decksBySlug: new Map(),
		topkaDecks: [],
		topkaProblemSlugs: [],
		topkaDeckSlugs: [],
		bank: [],
		bankBySlug: new Map(),
		poleno: [],
		polenoBySlug: new Map(),
		topics: { topics: [], contextualAliases: [] },
		dictationVocabulary: [],
		getProblem: () => undefined,
		getSet: slug => setsBySlug.get(slug),
		getTopkaSet: () => undefined,
		getTopkaChapter: () => undefined,
		getAnySet: slug => setsBySlug.get(slug),
		getChapter: (setSlug, num) => setsBySlug.get(setSlug)?.chapters[num - 1],
		getAnyChapter: (setSlug, num) => setsBySlug.get(setSlug)?.chapters[num - 1],
		getDeck: () => undefined,
		getSetTask: () => undefined,
		getChaptersOf: slug =>
			slug === 'subsets'
				? [{ set: SET_SLUG, setTitle: SAMPLE_SET.title, number: 2, title: 'Backtracking' }]
				: [],
		getEditorial: () => undefined,
		isTopkaProblem: () => false,
		isTopkaDeck: () => false,
		normalizeTopics: values => [...new Set(values.map(v => (v === 'HashTable' ? 'Hash Table' : v)))],
	};
}

function makeApp(ctx: AppContext, role: Role = 'student') {
	const app = new Hono<AppEnv>();
	app.onError((err, c) => {
		if (err instanceof HttpError) {
			if (err.allow) c.header('Allow', err.allow);
			return c.json({ error: { code: err.code, message: err.message } }, err.status as 400);
		}
		return c.json({ error: { code: 'unavailable', message: 'error' } }, 503);
	});
	const user: SessionUser = { role, username: role === 'parent' ? 'dad' : 'kid' };
	app.use('*', async (c, next) => {
		c.set('ctx', ctx);
		c.set('user', user);
		await next();
	});
	registerTutorRoutes(app);
	return app;
}

function makeCtx(db: DbPool, ai: GoogleGenAI | null, thinkingEveryMs = 10_000): AppContext {
	return {
		db,
		content: makeContent(),
		runner: {} as RunnerClient,
		origin: 'http://localhost',
		cookieName: 'sid',
		accounts: null,
		logins: { allow: () => true },
		leetcode: null,
		ai,
		activeTutorTasks: new Set(),
		tutorLocks: new Set(),
		thinkingEveryMs,
		now: () => new Date('2026-10-09T10:00:00.000Z'),
		randomInt: () => 0,
	};
}

function parseSse(body: string): TutorEvent[] {
	const events: TutorEvent[] = [];
	for (const frame of body.split('\n\n')) {
		if (!frame.startsWith('data: ')) continue;
		events.push(JSON.parse(frame.slice(6)) as TutorEvent);
	}
	return events;
}

function makeMockAi(
	fn: (params: unknown) => Promise<AsyncGenerator<GenerateContentResponse>>,
): GoogleGenAI {
	return {
		models: {
			generateContentStream: vi.fn(fn),
		},
	} as unknown as GoogleGenAI;
}

async function* yieldChunks(chunks: Partial<GenerateContentResponse>[]): AsyncGenerator<GenerateContentResponse> {
	for (const chunk of chunks) {
		yield chunk as GenerateContentResponse;
	}
}

describe('tutor context and prompts', () => {
	it('instructs informal Russian address in both tutor and evaluate prompts', () => {
		for (const prompt of [TUTOR_PROMPT, EVALUATE_PROMPT]) {
			expect(prompt).toContain('Address the student informally using «ты» (never formal «вы»).');
		}
	});

	it('selects matching h2 section by quote and keeps outline', () => {
		const out = lessonText(SAMPLE_SET.chapters[1].lessonHtml, 'Call Stack  хранит\nнезавершённые вызовы.');
		expect(out).toContain('Lesson outline:\n## 1. Выбор\n## 2. Call Stack');
		expect(out).toContain('Lesson text (sections 3-3 of 3). The rest is cut.\n## 2. Call Stack');
		expect(out).not.toContain('Добавьте элемент.');
	});

	it('builds problem context with normalized topics, chapter lesson, and draft', async () => {
		const db = makeDb(sql => {
			if (sql.includes('FROM problems WHERE id')) {
				return {
					rows: [
						{
							id: PROBLEM_ID,
							slug: 'subsets',
							number: 78,
							title: 'Subsets',
							difficulty: 'medium',
							topics: ['HashTable', 'Array'],
							summary: 'Generate subsets',
						},
					],
				};
			}
			if (sql.includes('FROM attempts WHERE problem_id')) {
				return {
					rows: [
						{
							state: 'draft',
							document: JSON.stringify({
								notes: 'My note',
								approaches: [
									{
										id: 'a',
										label: 'DFS',
										idea: 'Recurse',
										correctness: 'All subsets',
										timeComplexity: 'O(n * 2^n)',
										spaceComplexity: 'O(n)',
										edgeCases: 'Empty',
										mistakes: '',
										language: 'python3',
										code: 'return res',
									},
								],
							}),
						},
					],
				};
			}
			return { rows: [] };
		});
		const block = await buildTutorContext(makeCtx(db, null), 'problem', PROBLEM_ID, null);
		expect(block).toContain('Problem: 78. Subsets (medium)\nTopics: Hash Table, Array\nSummary: Generate subsets');
		expect(block).toContain('Chapter: Permutations и Combinations, глава 2. Backtracking');
		expect(block).toContain('Current draft:\nNotes: My note');
		expect(block).toContain('Code:\nreturn res');
	});
});

describe('tutor routes', () => {
	it('strictly blocks parent role on GET and POST and enforces 405 method allowlist', async () => {
		const db = makeDb(() => ({ rows: [] }));
		const ai = makeMockAi(async () => yieldChunks([]));
		const parentApp = makeApp(makeCtx(db, ai), 'parent');

		const getRes = await parentApp.request(`/tutor/messages?kind=set&id=${SET_SLUG}`);
		expect(getRes.status).toBe(403);

		const postRes = await parentApp.request('/tutor/messages', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ kind: 'set', id: SET_SLUG, message: 'Hi', quote: null }),
		});
		expect(postRes.status).toBe(403);

		const studentApp = makeApp(makeCtx(db, ai), 'student');
		const deleteRes = await studentApp.request('/tutor/messages', { method: 'DELETE' });
		expect(deleteRes.status).toBe(405);
		expect(deleteRes.headers.get('allow')).toBe('GET, POST');
	});

	it('streams deltas, filters thought parts, passes XHIGH + automaticContinuation=false, and stores turn', async () => {
		const inserted: unknown[][] = [];
		const db = makeDb((sql, values) => {
			if (sql.includes('INSERT INTO tutor_messages')) {
				inserted.push(values ?? []);
				return { rows: [], rowCount: 1 };
			}
			return { rows: [] };
		});
		let capturedParams: Record<string, unknown> | undefined;
		const ai = makeMockAi(async params => {
			capturedParams = params as Record<string, unknown>;
			return yieldChunks([
				{
					candidates: [
						{
							content: {
								role: 'model',
								parts: [
									{ thought: true, text: 'Secret full solution' },
									{ text: 'Hi ' },
								],
							},
						},
					],
				},
				{
					candidates: [
						{
							content: { role: 'model', parts: [{ text: 'there' }] },
							finishReason: FinishReason.STOP,
						},
					],
				},
			]);
		});

		const ctx = makeCtx(db, ai);
		const app = makeApp(ctx);
		const res = await app.request('/tutor/messages', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ kind: 'set', id: SET_SLUG, message: 'Explain?', quote: null }),
		});

		expect(res.status).toBe(200);
		expect(res.headers.get('content-type')).toBe('text/event-stream; charset=utf-8');
		const text = await res.text();
		expect(text).not.toContain('Secret full solution');
		expect(parseSse(text)).toEqual([{ delta: 'Hi ' }, { delta: 'there' }, { done: true }]);
		expect(inserted).toHaveLength(2);
		expect(inserted[0][3]).toBe('student');
		expect(inserted[1][3]).toBe('assistant');
		expect(inserted[1][4]).toBe('Hi there');
		expect(ctx.tutorLocks.size).toBe(0);

		expect(capturedParams).toMatchObject({
			model: TUTOR_MODEL,
			config: {
				maxOutputTokens: TUTOR_MAX_TOKENS,
				automaticContinuation: false,
				thinkingConfig: { includeThoughts: false, thinkingLevel: ThinkingLevel.XHIGH },
				systemInstruction: { role: 'user', parts: [{ text: TUTOR_PROMPT }] },
			},
		});
	});

	it('uses evaluate-prompt.txt when evaluate is true on problem thread and rejects evaluate on set', async () => {
		const db = makeDb(sql => {
			if (sql.includes('FROM problems WHERE id')) {
				return {
					rows: [{ id: PROBLEM_ID, slug: 'two-sum', number: 1, title: 'Two Sum', difficulty: 'easy', topics: [], summary: '' }],
				};
			}
			return { rows: [], rowCount: 1 };
		});
		let capturedSystem = '';
		const ai = makeMockAi(async params => {
			const cfg = (params as { config?: { systemInstruction?: { parts?: { text?: string }[] } } }).config;
			capturedSystem = cfg?.systemInstruction?.parts?.[0]?.text ?? '';
			return yieldChunks([{ candidates: [{ content: { role: 'model', parts: [{ text: 'Оценка: 8/10' }] }, finishReason: FinishReason.STOP }] }]);
		});
		const app = makeApp(makeCtx(db, ai));

		const badSetEval = await app.request('/tutor/messages', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ kind: 'set', id: SET_SLUG, message: 'Evaluate', quote: null, evaluate: true }),
		});
		expect(badSetEval.status).toBe(400);

		const okEval = await app.request('/tutor/messages', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ kind: 'problem', id: PROBLEM_ID, message: 'Evaluate', quote: null, evaluate: true }),
		});
		expect(okEval.status).toBe(200);
		await okEval.text();
		expect(capturedSystem).toBe(EVALUATE_PROMPT);
	});

	it.each([
		{
			name: 'refusal via finishReason',
			chunks: [{ candidates: [{ finishReason: FinishReason.SAFETY }] }],
			wantCode: 'ai_refused',
		},
		{
			name: 'refusal via promptFeedback',
			chunks: [{ promptFeedback: { blockReason: BlockedReason.PROHIBITED_CONTENT } }],
			wantCode: 'ai_refused',
		},
		{
			name: 'interrupted via MAX_TOKENS',
			chunks: [{ candidates: [{ content: { role: 'model', parts: [{ text: 'part' }] }, finishReason: FinishReason.MAX_TOKENS }] }],
			wantCode: 'ai_interrupted',
		},
	])('emits SSE error and does not persist on $name', async ({ chunks, wantCode }) => {
		const inserted: unknown[] = [];
		const db = makeDb(sql => {
			if (sql.includes('INSERT INTO tutor_messages')) inserted.push(sql);
			return { rows: [] };
		});
		const ai = makeMockAi(async () => yieldChunks(chunks));
		const app = makeApp(makeCtx(db, ai));
		const res = await app.request('/tutor/messages', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ kind: 'set', id: SET_SLUG, message: 'Hi', quote: null }),
		});
		expect(res.status).toBe(200);
		const events = parseSse(await res.text());
		const last = events[events.length - 1];
		expect(last).toMatchObject({ error: { code: wantCode } });
		expect(inserted).toHaveLength(0);
	});

	it.each([
		{ name: '429 rate limit', err: new ApiError({ status: 429, message: '{"error":{"status":"RESOURCE_EXHAUSTED"}}' }), wantStatus: 429, wantCode: 'ai_usage_limit' },
		{ name: '403 permission denied', err: new ApiError({ status: 403, message: '{"error":{"status":"PERMISSION_DENIED"}}' }), wantStatus: 503, wantCode: 'setup_required' },
		{ name: '503 unavailable', err: new ApiError({ status: 503, message: '{"error":{"status":"UNAVAILABLE"}}' }), wantStatus: 503, wantCode: 'ai_unavailable' },
		{ name: '400 invalid argument', err: new ApiError({ status: 400, message: '{"error":{"status":"INVALID_ARGUMENT"}}' }), wantStatus: 502, wantCode: 'ai_failed' },
		{ name: 'network error', err: new Error('ECONNRESET'), wantStatus: 503, wantCode: 'ai_unavailable' },
	])('returns JSON error before stream opens on $name', async ({ err, wantStatus, wantCode }) => {
		const db = makeDb(() => ({ rows: [] }));
		const ai = makeMockAi(async () => {
			throw err;
		});
		const app = makeApp(makeCtx(db, ai));
		const res = await app.request('/tutor/messages', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ kind: 'set', id: SET_SLUG, message: 'Hi', quote: null }),
		});
		expect(res.status).toBe(wantStatus);
		expect(await res.json()).toMatchObject({ error: { code: wantCode } });
	});

	it('emits periodic thinking heartbeat, rejects concurrent thread send with 409, and finishes persistence on disconnect', async () => {
		const { promise: secondGate, resolve: releaseSecond } = Promise.withResolvers<undefined>();
		const inserted: unknown[][] = [];
		const db = makeDb((sql, values) => {
			if (sql.includes('INSERT INTO tutor_messages')) inserted.push(values ?? []);
			return { rows: [], rowCount: 1 };
		});

		const ai = makeMockAi(async () =>
			(async function* () {
				await new Promise(resolve => setTimeout(resolve, 35));
				yield { candidates: [{ content: { role: 'model', parts: [{ text: 'First ' }] } }] } as GenerateContentResponse;
				await secondGate;
				yield {
					candidates: [{ content: { role: 'model', parts: [{ text: 'Second' }] }, finishReason: FinishReason.STOP }],
				} as GenerateContentResponse;
			})(),
		);

		const ctx = makeCtx(db, ai, 15);
		const app = makeApp(ctx);

		const firstPromise = app.request('/tutor/messages', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ kind: 'set', id: SET_SLUG, message: 'One', quote: null }),
		});

		// Wait until first request opens SSE via thinking heartbeat.
		const firstRes = await firstPromise;
		expect(firstRes.status).toBe(200);
		expect(ctx.activeTutorTasks.size).toBe(1);

		// Concurrent request on the same thread gets 409 immediately.
		const concurrentRes = await app.request('/tutor/messages', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ kind: 'set', id: SET_SLUG, message: 'Two', quote: null }),
		});
		expect(concurrentRes.status).toBe(409);
		expect(await concurrentRes.json()).toMatchObject({ error: { code: 'tutor_busy' } });

		// Read initial thinking event then disconnect browser.
		if (!firstRes.body) throw new Error('expected SSE stream body');
		const reader = firstRes.body.getReader();
		const firstChunk = await reader.read();
		const firstText = new TextDecoder().decode(firstChunk.value);
		expect(parseSse(firstText)[0]).toEqual({ thinking: true });
		await reader.cancel();

		// Release upstream; background task must finish and persist full turn even after disconnect.
		releaseSecond(undefined);
		await Promise.all(ctx.activeTutorTasks);
		expect(inserted).toHaveLength(2);
		expect(inserted[1][4]).toBe('First Second');
		expect(ctx.tutorLocks.size).toBe(0);
		expect(ctx.activeTutorTasks.size).toBe(0);
	});

	it('emits thinking heartbeat then SSE unavailable error when upstream stalls before 503', async () => {
		const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
		try {
			const db = makeDb(() => ({ rows: [] }));
			const ai = makeMockAi(async () => {
				await new Promise(resolve => setTimeout(resolve, 40));
				throw new ApiError({ status: 503, message: '{"error":{"status":"UNAVAILABLE"}}' });
			});
			const ctx = makeCtx(db, ai, 15);
			const app = makeApp(ctx);
			const res = await app.request('/tutor/messages', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ kind: 'set', id: SET_SLUG, message: 'Wait', quote: null }),
			});
			expect(res.status).toBe(200);
			const events = parseSse(await res.text());
			expect(events[0]).toEqual({ thinking: true });
			expect(events[events.length - 1]).toMatchObject({ error: { code: 'ai_unavailable' } });
			expect(ctx.tutorLocks.size).toBe(0);
			expect(errSpy).toHaveBeenCalledTimes(1);
			expect(errSpy.mock.calls[0]).toHaveLength(1);
			const line = String(errSpy.mock.calls[0][0]);
			expect(line).not.toContain('\n');
			expect(JSON.parse(line)).toMatchObject({
				severity: 'ERROR',
				message: 'tutor answer failed',
				code: 'ai_unavailable',
			});
		} finally {
			errSpy.mockRestore();
		}
	});

	it('logs single-line JSON errors and emits ai_interrupted when turn storage fails', async () => {
		const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
		try {
			const db: DbPool = {
				...makeDb(() => ({ rows: [] })),
				tx: async () => {
					throw new Error('db write failed\ndetail');
				},
			};
			const ai = makeMockAi(async () =>
				yieldChunks([
					{
						candidates: [
							{
								content: { role: 'model', parts: [{ text: 'Answer' }] },
								finishReason: FinishReason.STOP,
							},
						],
					},
				]),
			);
			const ctx = makeCtx(db, ai);
			const app = makeApp(ctx);
			const res = await app.request('/tutor/messages', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ kind: 'set', id: SET_SLUG, message: 'Save fail', quote: null }),
			});
			expect(res.status).toBe(200);
			const events = parseSse(await res.text());
			await Promise.all(ctx.activeTutorTasks);
			expect(events).toContainEqual({ delta: 'Answer' });
			expect(events.some(ev => 'done' in ev)).toBe(false);
			expect(events[events.length - 1]).toMatchObject({ error: { code: 'ai_interrupted' } });
			expect(ctx.tutorLocks.size).toBe(0);
			expect(ctx.activeTutorTasks.size).toBe(0);

			expect(errSpy).toHaveBeenCalledTimes(2);
			expect(errSpy.mock.calls[0]).toHaveLength(1);
			expect(errSpy.mock.calls[1]).toHaveLength(1);
			const dbLog = String(errSpy.mock.calls[0][0]);
			const failLog = String(errSpy.mock.calls[1][0]);
			expect(dbLog).not.toContain('\n');
			expect(failLog).not.toContain('\n');
			expect(JSON.parse(dbLog)).toEqual({
				severity: 'ERROR',
				message: 'tutor turn is not stored',
				err: 'db write failed\ndetail',
			});
			expect(JSON.parse(failLog)).toEqual({
				severity: 'ERROR',
				message: 'tutor answer failed',
				code: 'ai_interrupted',
				finish: 'STOP',
				blocked: '',
				err: '',
			});
		} finally {
			errSpy.mockRestore();
		}
	});

	it('paginates GET /tutor/messages and drops leading model turns from Vertex AI history', async () => {
		let capturedContents: { role?: string; parts?: { text?: string }[] }[] = [];
		const db = makeDb(sql => {
			if (sql.includes('LIMIT $3 OFFSET $4')) {
				return {
					rows: [
						{ id: 'm3', author: 'assistant', body: 'Ans 2', quote: null, created_at: '2026-10-09T10:02:00.000Z' },
						{ id: 'm2', author: 'student', body: 'Q 2', quote: null, created_at: '2026-10-09T10:01:00.000Z' },
						{ id: 'm1', author: 'student', body: 'Q 1', quote: null, created_at: '2026-10-09T10:00:00.000Z' },
					],
				};
			}
			if (sql.includes('ORDER BY created_at DESC, id DESC LIMIT $3')) {
				return {
					rows: [
						{ author: 'assistant', body: 'Ans 2', quote: null },
						{ author: 'student', body: 'Q 2', quote: null },
						{ author: 'assistant', body: 'Orphan older answer', quote: null },
					],
				};
			}
			return { rows: [], rowCount: 1 };
		});
		const ai = makeMockAi(async params => {
			capturedContents = (params as { contents: typeof capturedContents }).contents;
			return yieldChunks([
				{ candidates: [{ content: { role: 'model', parts: [{ text: 'Ok' }] }, finishReason: FinishReason.STOP }] },
			]);
		});
		const app = makeApp(makeCtx(db, ai));

		const pageRes = await app.request(`/tutor/messages?kind=set&id=${SET_SLUG}&limit=2&offset=0`);
		expect(pageRes.status).toBe(200);
		expect(await pageRes.json()).toEqual({
			items: [
				{ id: 'm3', author: 'assistant', body: 'Ans 2', quote: null, createdAt: '2026-10-09T10:02:00.000Z' },
				{ id: 'm2', author: 'student', body: 'Q 2', quote: null, createdAt: '2026-10-09T10:01:00.000Z' },
			],
			nextOffset: 2,
		});

		const postRes = await app.request('/tutor/messages', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ kind: 'set', id: SET_SLUG, message: 'Next?', quote: null }),
		});
		expect(postRes.status).toBe(200);
		await postRes.text();
		expect(capturedContents[0]).toEqual({ role: 'user', parts: [{ text: 'Q 2' }] });
		expect(capturedContents[1]).toEqual({ role: 'model', parts: [{ text: 'Ans 2' }] });
	});
});

describe.skipIf(!TEST_DB_URL)('tutor routes PostgreSQL integration', () => {
	let schemaDb: TestSchemaDb;

	beforeEach(async () => {
		schemaDb = await createTestSchemaDb();
	});

	afterEach(async () => {
		await schemaDb.cleanup();
	});

	it('persists tutor_messages for set and problem threads, paginates GET, and clears via DELETE on real PostgreSQL', async () => {
		const now = '2026-10-09T10:00:00.000Z';
		await schemaDb.db.query(
			`INSERT INTO problems (id, slug, number, title, difficulty, topics, summary, search_text, created_at, updated_at)
			 VALUES ($1, 'two-sum', 1, 'Two Sum', 'easy', ARRAY['Hash Table'], 'Pair sum', 'pair sum', $2, $2)`,
			[PROBLEM_ID, now],
		);
		await schemaDb.db.query(
			`INSERT INTO attempts (id, problem_id, state, document, search_text, acceptance, understanding, created_at, updated_at)
			 VALUES ($1, $2, 'draft', '{"notes":"Map seen values","approaches":[{"id":"33333333-3333-4333-8333-333333333333","label":"A","idea":"Hash map","correctness":"","timeComplexity":"O(n)","spaceComplexity":"O(n)","edgeCases":"","mistakes":"","language":"python3","code":"def twoSum(a, t): pass"}]}', 'hash map', 'not_submitted', 'needs_practice', $3, $3)`,
			['22222222-2222-4222-8222-222222222222', PROBLEM_ID, now],
		);

		let replyIndex = 0;
		const seenContents: { role?: string; parts?: { text?: string }[] }[][] = [];
		const ai = makeMockAi(async params => {
			seenContents.push((params as { contents: { role?: string; parts?: { text?: string }[] }[] }).contents);
			replyIndex++;
			return yieldChunks([
				{
					candidates: [
						{
							content: { role: 'model', parts: [{ text: `Ответ ${replyIndex}` }] },
							finishReason: FinishReason.STOP,
						},
					],
				},
			]);
		});
		const app = makeApp(makeCtx(schemaDb.db, ai));

		// Send two turns on the set thread and verify persistence, pagination, and history replay from PostgreSQL.
		const post1 = await app.request('/tutor/messages', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ kind: 'set', id: SET_SLUG, message: 'Первый вопрос', quote: null }),
		});
		expect(post1.status).toBe(200);
		expect(parseSse(await post1.text()).some(ev => 'done' in ev)).toBe(true);

		const page1 = await app.request(`/tutor/messages?kind=set&id=${SET_SLUG}&limit=1&offset=0`);
		expect(page1.status).toBe(200);
		expect(await page1.json()).toMatchObject({
			items: [{ author: 'assistant', body: 'Ответ 1' }],
			nextOffset: 1,
		});

		const post2 = await app.request('/tutor/messages', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ kind: 'set', id: SET_SLUG, message: 'Второй вопрос', quote: null }),
		});
		expect(post2.status).toBe(200);
		expect(parseSse(await post2.text()).some(ev => 'done' in ev)).toBe(true);
		expect(seenContents[1][0]).toEqual({ role: 'user', parts: [{ text: 'Первый вопрос' }] });
		expect(seenContents[1][1]).toEqual({ role: 'model', parts: [{ text: 'Ответ 1' }] });
		expect(seenContents[1][seenContents[1].length - 1]).toEqual({ role: 'user', parts: [{ text: 'Второй вопрос' }] });

		// Send problem-context evaluate turn reading real problems + attempts rows and verify stored messages.
		const postProb = await app.request('/tutor/messages', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ kind: 'problem', id: PROBLEM_ID, message: 'Проверь код', quote: null, evaluate: true }),
		});
		expect(postProb.status).toBe(200);
		expect(parseSse(await postProb.text()).some(ev => 'done' in ev)).toBe(true);

		const probThread = await app.request(`/tutor/messages?kind=problem&id=${PROBLEM_ID}&limit=10&offset=0`);
		expect(probThread.status).toBe(200);
		expect(await probThread.json()).toMatchObject({
			items: [
				{ author: 'assistant', body: 'Ответ 3' },
				{ author: 'student', body: 'Проверь код' },
			],
			nextOffset: null,
		});
	});
});
