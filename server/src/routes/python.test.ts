import { Hono } from 'hono';
import { describe, expect, it, vi } from 'vitest';
import type { PythonRunResult, Role, SessionUser } from '../../../shared/leetcode.ts';
import type { AppContext, AppEnv, ContentProblem, ContentStore, RunnerClient } from '../context.ts';
import { HttpError } from '../errors.ts';
import { registerPythonRoutes } from './python.ts';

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
	registerPythonRoutes(app);
	return app;
}

function makeRunner(overrides: Partial<RunnerClient> = {}): RunnerClient {
	return {
		run: vi.fn(async () => ({ results: [] })),
		referenceEval: vi.fn(async () => ({ results: [] })),
		referenceGenerate: vi.fn(async () => ({ cases: [] })),
		check: vi.fn(async () => ({ results: [] })),
		lint: vi.fn(async () => ({ diagnostics: [] })),
		format: vi.fn(async () => ({ code: '', line: null })),
		complete: vi.fn(async () => ({ names: [] })),
		...overrides,
	};
}

function makeContent(problems: ContentProblem[] = []): ContentStore {
	const bySlug = new Map(problems.map(p => [p.slug, p]));
	return {
		problems,
		sets: [],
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
		getProblem: slug => bySlug.get(slug),
		getSet: () => undefined,
		getTopkaSet: () => undefined,
		getTopkaChapter: () => undefined,
		getAnySet: () => undefined,
		getChapter: () => undefined,
		getAnyChapter: () => undefined,
		getDeck: () => undefined,
		getSetTask: () => undefined,
		getChaptersOf: () => [],
		getEditorial: () => undefined,
		isTopkaProblem: () => false,
		isTopkaDeck: () => false,
		normalizeTopics: v => [...v],
	};
}

function makeCtx(runner: RunnerClient, content = makeContent()): AppContext {
	return {
		db: {} as AppContext['db'],
		content,
		runner,
		origin: 'http://localhost',
		cookieName: 'sid',
		accounts: null,
		logins: { allow: () => true },
		leetcode: null,
		ai: null,
		activeTutorTasks: new Set(),
		tutorLocks: new Set(),
		thinkingEveryMs: 10_000,
		now: () => new Date('2026-11-20T12:00:00.000Z'),
		randomInt: () => 0,
	};
}

function postJson(app: Hono<AppEnv>, path: string, body: unknown) {
	return app.request(path, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(body),
	});
}

describe('python routes', () => {
	it.each<Role>(['student', 'parent'])('allows %s role to run code and evaluate expected outputs', async role => {
		const run = vi.fn(async () => ({
			results: [
				{ output: '[0, 1]', stdout: 'dbg\n', error: null, ms: 4 },
				{ output: '[1, 0]', stdout: '', error: null, ms: 3 },
				{ output: '', stdout: '', error: { message: 'Превышено время (2 с)', line: null }, ms: 2000, timedOut: true },
				{ output: '', stdout: '', error: { message: 'ZeroDivisionError', line: 3 }, ms: 1 },
				{ output: '[0, 1]', stdout: '', error: null, ms: 2 },
			],
		}));
		const check = vi.fn(async () => ({
			results: [{ ok: true }, { ok: false }],
		}));
		const app = makeApp(makeCtx(makeRunner({ run, check })), role);
		const res = await postJson(app, '/python/run', {
			code: 'class Solution:\n    def twoSum(self, a, t): return [0, 1]',
			spec: { mode: 'call', method: 'twoSum' },
			inputs: [
				{ input: '[[2,7], 9]', expected: '[0, 1]' },
				{ input: '[[3,3], 6]', expected: '[0, 1]' },
				{ input: '[[1,2], 3]', expected: '[0, 1]' },
				{ input: '[[1,2], 3]', expected: null },
				{ input: '[[1,2], 3]', expected: null },
			],
		});

		expect(res.status).toBe(200);
		const data = (await res.json()) as { results: PythonRunResult[] };
		expect(data.results).toEqual([
			{ ok: true, output: '[0, 1]', stdout: 'dbg\n', error: null, ms: 4 },
			{ ok: false, output: '[1, 0]', stdout: '', error: null, ms: 3 },
			{ ok: false, output: '', stdout: '', error: { message: 'Превышено время (2 с)', line: null }, ms: 2000, timeout: true },
			{ ok: null, output: '', stdout: '', error: { message: 'ZeroDivisionError', line: 3 }, ms: 1 },
			{ ok: null, output: '[0, 1]', stdout: '', error: null, ms: 2 },
		]);
		expect(check).toHaveBeenCalledTimes(1);
		expect(check).toHaveBeenCalledWith(
			{
				spec: { mode: 'call', method: 'twoSum' },
				items: [
					{ input: '[[2,7], 9]', expected: '[0, 1]', output: '[0, 1]' },
					{ input: '[[3,3], 6]', expected: '[0, 1]', output: '[1, 0]' },
				],
			},
			expect.any(AbortSignal),
		);
	});

	it('resolves trusted checkerCode server-side for spec.checker and rejects unknown checkers', async () => {
		const checkerProblem = {
			slug: 'ro26-1a',
			spec: { mode: 'stdio' as const, checker: 'ro26-1a' },
			checkerCode: 'def check(i, e, o): return True',
		} as unknown as ContentProblem;
		const run = vi.fn(async () => ({
			results: [{ output: 'YES\n2 2\n2 2\n', stdout: '', error: null, ms: 5 }],
		}));
		const check = vi.fn(async () => ({ results: [{ ok: true }] }));
		const app = makeApp(makeCtx(makeRunner({ run, check }), makeContent([checkerProblem])));

		const okRes = await postJson(app, '/python/run', {
			code: 'print("YES")',
			spec: { mode: 'stdio', checker: 'ro26-1a' },
			inputs: [{ input: '1\n2 2\n1 2\n2 1\n', expected: 'YES\n1 1\n1 1\n' }],
		});
		expect(okRes.status).toBe(200);
		expect(check).toHaveBeenCalledWith(
			{
				spec: { mode: 'stdio', checker: 'ro26-1a' },
				items: [{ input: '1\n2 2\n1 2\n2 1\n', expected: 'YES\n1 1\n1 1\n', output: 'YES\n2 2\n2 2\n' }],
				checkerCode: 'def check(i, e, o): return True',
			},
			expect.any(AbortSignal),
		);

		const badRes = await postJson(app, '/python/run', {
			code: 'print(1)',
			spec: { mode: 'stdio', checker: 'unknown-checker' },
			inputs: [{ input: '1', expected: '1' }],
		});
		expect(badRes.status).toBe(400);
		expect(await badRes.json()).toMatchObject({ error: { code: 'invalid_input' } });
	});

	it('resolves trusted checkerCode server-side for call-mode set problem spec.checker', async () => {
		const courseProblem = {
			slug: 'course-schedule-ii',
			spec: { mode: 'call' as const, method: 'findOrder', checker: 'course-schedule-ii' },
			checkerCode: 'def check(i, e, o): return o == "[0, 2, 1, 3]"',
		} as unknown as ContentProblem;
		const run = vi.fn(async () => ({
			results: [{ output: '[0, 2, 1, 3]', stdout: '', error: null, ms: 4 }],
		}));
		const check = vi.fn(async () => ({ results: [{ ok: true }] }));
		const app = makeApp(makeCtx(makeRunner({ run, check }), makeContent([courseProblem])));

		const res = await postJson(app, '/python/run', {
			code: 'class Solution:\n    def findOrder(self, n, p): return [0, 2, 1, 3]\n',
			spec: { mode: 'call', method: 'findOrder', checker: 'course-schedule-ii' },
			inputs: [{ input: '[4,[[1,0],[2,0],[3,1],[3,2]]]', expected: '[0, 1, 2, 3]' }],
		});
		expect(res.status).toBe(200);
		expect(await res.json()).toEqual({
			results: [{ ok: true, output: '[0, 2, 1, 3]', stdout: '', error: null, ms: 4 }],
		});
		expect(check).toHaveBeenCalledWith(
			{
				spec: { mode: 'call', method: 'findOrder', checker: 'course-schedule-ii' },
				items: [
					{
						input: '[4,[[1,0],[2,0],[3,1],[3,2]]]',
						expected: '[0, 1, 2, 3]',
						output: '[0, 2, 1, 3]',
					},
				],
				checkerCode: 'def check(i, e, o): return o == "[0, 2, 1, 3]"',
			},
			expect.any(AbortSignal),
		);
	});

	it('short-circuits empty inputs without calling runner', async () => {
		const run = vi.fn();
		const app = makeApp(makeCtx(makeRunner({ run })));
		const res = await postJson(app, '/python/run', {
			code: 'print(1)',
			spec: { mode: 'stdio' },
			inputs: [],
		});
		expect(res.status).toBe(200);
		expect(await res.json()).toEqual({ results: [] });
		expect(run).not.toHaveBeenCalled();
	});

	it('proxies lint, format, and complete for both student and parent roles', async () => {
		const lint = vi.fn(async () => ({
			diagnostics: [{ line: 2, column: 9, code: 'F821', message: 'Undefined name `x`' }],
		}));
		const format = vi.fn(async () => ({ code: 'x = 1\n', line: null }));
		const complete = vi.fn(async () => ({ names: ['append', 'clear'] }));
		const app = makeApp(makeCtx(makeRunner({ lint, format, complete })), 'parent');

		const lintRes = await postJson(app, '/python/lint', { code: 'print(x)', mode: 'stdio' });
		expect(lintRes.status).toBe(200);
		expect(await lintRes.json()).toEqual({
			diagnostics: [{ line: 2, column: 9, code: 'F821', message: 'Undefined name `x`' }],
		});
		expect(lint).toHaveBeenCalledWith({ code: 'print(x)', mode: 'stdio' }, expect.any(AbortSignal));

		const fmtRes = await postJson(app, '/python/format', { code: 'x=1' });
		expect(fmtRes.status).toBe(200);
		expect(await fmtRes.json()).toEqual({ code: 'x = 1\n', line: null });

		const cmpRes = await postJson(app, '/python/complete', { code: '[].', line: 1, column: 3 });
		expect(cmpRes.status).toBe(200);
		expect(await cmpRes.json()).toEqual({ names: ['append', 'clear'] });
		expect(complete).toHaveBeenCalledWith(
			{ code: '[].', line: 1, column: 3, mode: 'call' },
			expect.any(AbortSignal),
		);
	});

	it.each([
		{ name: 'oversized code', path: '/python/lint', body: { code: 'a'.repeat(100_001), mode: 'call' } },
		{ name: 'too many inputs', path: '/python/run', body: { code: 'pass', spec: { mode: 'stdio' }, inputs: Array.from({ length: 101 }, () => ({ input: '1', expected: '1' })) } },
		{ name: 'invalid timeout', path: '/python/run', body: { code: 'pass', spec: { mode: 'stdio' }, inputs: [], timeoutSec: 31 } },
		{ name: 'extra field on format', path: '/python/format', body: { code: 'x=1', extra: true } },
		{ name: 'line 0 on complete', path: '/python/complete', body: { code: 'x', line: 0, column: 0 } },
	])('rejects invalid payload: $name', async ({ path, body }) => {
		const app = makeApp(makeCtx(makeRunner()));
		const res = await postJson(app, path, body);
		expect(res.status).toBe(400);
		expect(await res.json()).toMatchObject({ error: { code: 'invalid_input' } });
	});

	it('surfaces custom checker execution errors in /python/run results', async () => {
		const checkerProblem = {
			slug: 'ro26-1a',
			spec: { mode: 'stdio' as const, checker: 'ro26-1a' },
			checkerCode: 'def check(i, e, o): return True',
		} as unknown as ContentProblem;
		const run = vi.fn(async () => ({
			results: [{ output: 'YES\n1 1\n1 1\n', stdout: '', error: null, ms: 3 }],
		}));
		const check = vi.fn(async () => ({
			results: [{ ok: false, error: 'checker load error' }],
		}));
		const app = makeApp(makeCtx(makeRunner({ run, check }), makeContent([checkerProblem])));
		const res = await postJson(app, '/python/run', {
			code: 'print("YES")',
			spec: { mode: 'stdio', checker: 'ro26-1a' },
			inputs: [{ input: '1\n1 1\n0\n', expected: 'YES\n1 1\n1 1\n' }],
		});
		expect(res.status).toBe(200);
		expect(await res.json()).toEqual({
			results: [
				{
					output: 'YES\n1 1\n1 1\n',
					stdout: '',
					error: { message: 'checker load error', line: null },
					ms: 3,
					ok: false,
				},
			],
		});
	});

	it('maps runner network errors to 503 runner_unavailable', async () => {
		const run = vi.fn(async () => {
			throw new Error('connect ECONNREFUSED');
		});
		const app = makeApp(makeCtx(makeRunner({ run })));
		const res = await postJson(app, '/python/run', {
			code: 'print(1)',
			spec: { mode: 'stdio' },
			inputs: [{ input: '1', expected: '1' }],
		});
		expect(res.status).toBe(503);
		expect(await res.json()).toMatchObject({ error: { code: 'runner_unavailable' } });
	});

	it('chunks large /check payloads under 1.5 MiB and preserves per-item result indices', async () => {
		const bigOutput = 'a'.repeat(550_000);
		const run = vi.fn(async () => ({
			results: [
				{ output: bigOutput, stdout: '', error: null, ms: 1 },
				{ output: bigOutput, stdout: '', error: null, ms: 1 },
				{ output: bigOutput, stdout: '', error: null, ms: 1 },
			],
		}));
		const batchSizes: number[] = [];
		const check = vi.fn(async (req: { items: { input: string }[] }) => {
			batchSizes.push(req.items.length);
			return { results: req.items.map(item => ({ ok: item.input !== '2' })) };
		});
		const app = makeApp(makeCtx(makeRunner({ run, check })));
		const res = await postJson(app, '/python/run', {
			code: 'print("a")',
			spec: { mode: 'stdio' },
			inputs: [
				{ input: '1', expected: 'ok' },
				{ input: '2', expected: 'ok' },
				{ input: '3', expected: 'ok' },
			],
		});
		expect(res.status).toBe(200);
		expect(batchSizes).toEqual([2, 1]);
		const body = (await res.json()) as { results: PythonRunResult[] };
		expect(body.results.map(r => r.ok)).toEqual([true, false, true]);
	});

	it.each(['/python/run', '/python/lint', '/python/format', '/python/complete'])(
		'enforces 405 method allowlist on %s',
		async url => {
			const app = makeApp(makeCtx(makeRunner()));
			const res = await app.request(url, { method: 'GET' });
			expect(res.status).toBe(405);
			expect(res.headers.get('allow')).toBe('POST');
		},
	);
});
