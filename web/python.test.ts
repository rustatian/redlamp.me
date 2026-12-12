import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { TestSpec } from '../shared/leetcode';
import { diagnosticText } from './python';

it.each([
	{ name: 'undefined name', line: 3, code: 'F821', message: 'Undefined name `nums2`', text: 'Строка 3: неизвестное имя `nums2`.' },
	{ name: 'unused variable', line: 5, code: 'F841', message: 'Local variable `x` is assigned to but never used', text: 'Строка 5: переменная `x` не используется.' },
	{ name: 'unused import', line: 1, code: 'F401', message: '`typing.Dict` imported but unused', text: 'Строка 1: импорт `typing.Dict` не используется.' },
	{ name: 'redefinition', line: 7, code: 'F811', message: 'Redefinition of unused `f` from line 4: `f` redefined here', text: 'Строка 7: имя `f` определено повторно.' },
	{ name: 'unknown code', line: 2, code: 'F706', message: '`return` statement outside of a function/method', text: 'Строка 2: замечание Ruff F706. `return` statement outside of a function/method' },
	{ name: 'syntax error', line: 2, code: null, message: "expected ':'", text: "Строка 2: ошибка синтаксиса. expected ':'" },
])('$name', ({ line, code, message, text }) => {
	expect(diagnosticText(line, code, message)).toBe(text);
});

interface PostedMessage {
	id: number;
	type: string;
	[key: string]: unknown;
}

class MockWorker {
	onmessage: ((event: MessageEvent) => void) | null = null;
	onerror: ((event: ErrorEvent) => void) | null = null;
	posted: PostedMessage[] = [];
	terminate = vi.fn();

	postMessage = vi.fn((message: PostedMessage) => {
		this.posted.push(message);
	});

	reply(data: Record<string, unknown>) {
		this.onmessage?.({ data } as MessageEvent);
	}
}

describe('python worker', () => {
	const spec: TestSpec = { mode: 'stdio' };
	let workers: MockWorker[];
	let mod: typeof import('./python');

	beforeEach(async () => {
		workers = [];
		vi.resetModules();
		vi.stubGlobal('Worker', class extends MockWorker {
			constructor() {
				super();
				workers.push(this);
			}
		});
		mod = await import('./python');
	});

	afterEach(() => {
		vi.useRealTimers();
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
	});

	it.each([
		{ name: 'formatCode rejects with generic message when line is null', reply: { line: null }, error: 'Не удалось отформатировать код.' },
		{ name: 'formatCode rejects with line number when line is present', reply: { line: 4 }, error: 'Не удалось отформатировать: ошибка в строке 4.' },
	])('$name', async row => {
		const promise = mod.formatCode('def f(');
		expect(workers).toHaveLength(1);
		const request = workers[0].posted[0];
		expect(request).toMatchObject({ type: 'format', code: 'def f(' });
		workers[0].reply({ id: request.id, ...row.reply });
		await expect(promise).rejects.toStrictEqual(new Error(row.error));
	});

	it('terminates broken worker on initFailed and spawns a fresh worker on next checkCode', async () => {
		const first = mod.checkCode('x = 1');
		expect(workers).toHaveLength(1);
		workers[0].reply({ id: workers[0].posted[0].id, failed: true, initFailed: true });
		await expect(first).rejects.toStrictEqual(new Error('Не удалось запустить Python. Обновите страницу и попробуйте снова.'));
		expect(workers[0].terminate).toHaveBeenCalledTimes(1);

		const diagnostics = [{ line: 1, column: 1, message: 'Строка 1: неизвестное имя `y`.' }];
		const second = mod.checkCode('y');
		expect(workers).toHaveLength(2);
		expect(workers[1].posted[0]).toMatchObject({ type: 'check', code: 'y' });
		workers[1].reply({ id: workers[1].posted[0].id, diagnostics });
		await expect(second).resolves.toEqual(diagnostics);
	});

	it('uses ping rather than check as readiness barrier before timing a run', async () => {
		vi.useFakeTimers();
		const onResult = vi.fn();
		const promise = mod.runTests('print(1)', spec, [{ input: '', expected: '1' }], onResult, 2);
		expect(workers).toHaveLength(1);
		expect(workers[0].posted.map(m => m.type)).toEqual(['ping', 'run']);

		await vi.advanceTimersByTimeAsync(5000);
		expect(onResult).not.toHaveBeenCalled();

		const [ping, run] = workers[0].posted;
		workers[0].reply({ id: ping.id, ok: true });
		await Promise.resolve();
		workers[0].reply({ id: run.id, ok: true, output: '1', stdout: '', error: null, ms: 4 });
		await promise;
		expect(onResult).toHaveBeenCalledWith({ id: run.id, ok: true, output: '1', stdout: '', error: null, ms: 4 });
	});

	it('aborts promptly on AbortSignal, terminates the worker, and skips onResult', async () => {
		const controller = new AbortController();
		const onResult = vi.fn();
		const promise = mod.runTests('while True: pass', spec, [{ input: '', expected: '1' }], onResult, 2, controller.signal);
		expect(workers).toHaveLength(1);
		expect(workers[0].posted.map(m => m.type)).toEqual(['ping', 'run']);

		controller.abort();
		await promise;
		expect(workers[0].terminate).toHaveBeenCalledTimes(1);
		expect(onResult).not.toHaveBeenCalled();
	});

	it('on timeout drops queued complete calls and re-queues format and words onto a fresh worker', async () => {
		vi.useFakeTimers();
		const onResult = vi.fn();
		const runPromise = mod.runTests('while True: pass', spec, [{ input: '', expected: '1' }], onResult, 2);
		const [ping] = workers[0].posted;
		workers[0].reply({ id: ping.id, ok: true });
		await Promise.resolve();

		const completePromise = mod.completeCode('x.', 1, 2);
		const formatPromise = mod.formatCode('x=1');
		const wordsPromise = mod.pythonWords();
		const completeRejection = expect(completePromise).rejects.toStrictEqual(new Error('Превышено время (2 с)'));

		await vi.advanceTimersByTimeAsync(2000);
		await runPromise;
		await completeRejection;

		expect(workers[0].terminate).toHaveBeenCalledTimes(1);
		expect(onResult).toHaveBeenCalledWith({
			ok: false,
			output: '',
			stdout: '',
			error: { message: 'Превышено время (2 с)', line: null },
			ms: 2000,
			timeout: true,
		});
		expect(workers).toHaveLength(2);
		expect(workers[1].posted.map(m => m.type)).toEqual(['format', 'words']);

		const [requeuedFormat, requeuedWords] = workers[1].posted;
		workers[1].reply({ id: requeuedFormat.id, code: 'x = 1\n' });
		workers[1].reply({ id: requeuedWords.id, words: ['abs', 'len'] });
		await expect(formatPromise).resolves.toBe('x = 1\n');
		await expect(wordsPromise).resolves.toEqual(['abs', 'len']);
	});
});
