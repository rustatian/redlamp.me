import { afterEach, describe, expect, it, vi } from 'vitest';
import type { TestSpec } from '../shared/leetcode';
import * as transport from './api';
import { checkCode, completeCode, formatCode, pythonWords, runTests, type RunResult } from './python';
import { diagnosticText } from './pythonText';

it.each([
	{ name: 'undefined name', line: 3, code: 'F821', message: 'Undefined name `nums2`', text: 'Строка 3: неизвестное имя `nums2`.' },
	{ name: 'unused variable', line: 5, code: 'F841', message: 'Local variable `x` is assigned to but never used', text: 'Строка 5: переменная `x` не используется.' },
	{ name: 'unused import', line: 1, code: 'F401', message: '`typing.Dict` imported but unused', text: 'Строка 1: импорт `typing.Dict` не используется.' },
	{ name: 'redefinition', line: 7, code: 'F811', message: 'Redefinition of unused `f` from line 4: `f` redefined here', text: 'Строка 7: имя `f` определено повторно.' },
	{ name: 'backtick after empty pair', line: 4, code: 'F821', message: 'Empty ``foo`', text: 'Строка 4: неизвестное имя `foo`.' },
	{ name: 'empty backtick pair falls back to raw Ruff message', line: 4, code: 'F821', message: 'Empty `` name', text: 'Строка 4: замечание Ruff F821. Empty `` name' },
	{ name: 'unknown code', line: 2, code: 'F706', message: '`return` statement outside of a function/method', text: 'Строка 2: замечание Ruff F706. `return` statement outside of a function/method' },
	{ name: 'syntax error', line: 2, code: null, message: "expected ':'", text: "Строка 2: ошибка синтаксиса. expected ':'" },
])('$name', ({ line, code, message, text }) => {
	expect(diagnosticText(line, code, message)).toBe(text);
});

describe('python HTTP client', () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it('returns static sorted Python 3.14 keywords, builtins, and prelude names without network calls', () => {
		const request = vi.spyOn(transport, 'api');
		const words = pythonWords();
		expect(request).not.toHaveBeenCalled();
		expect(words).toEqual([...words].sort());
		expect(words.every(word => !word.startsWith('_'))).toBe(true);
		expect(words).toEqual(expect.arrayContaining([
			'match', 'case', 'return', 'yield',
			'print', 'len', 'aiter', 'anext',
			'List', 'Optional', 'collections', 'heapq', 'math', 'itertools', 'functools', 'bisect', 'string',
		]));
	});

	it.each([
		{ name: 'defaults mode to call', mode: undefined, expectedMode: 'call' },
		{ name: 'passes explicit stdio mode', mode: 'stdio' as const, expectedMode: 'stdio' },
	])('checkCode: $name', async row => {
		const controller = new AbortController();
		const request = vi.spyOn(transport, 'api').mockResolvedValue({
			diagnostics: [
				{ line: 2, column: 9, code: 'F821', message: 'Undefined name `nums2`' },
				{ line: 3, column: 1, code: null, message: "expected ':'" },
			],
		});
		const diagnostics = await checkCode('x = nums2\n', row.mode, controller.signal);
		expect(request).toHaveBeenCalledWith('/python/lint', {
			method: 'POST',
			body: JSON.stringify({ code: 'x = nums2\n', mode: row.expectedMode }),
			signal: controller.signal,
		});
		expect(diagnostics).toEqual([
			{ line: 2, column: 9, code: 'F821', message: 'Строка 2: неизвестное имя `nums2`.' },
			{ line: 3, column: 1, code: null, message: "Строка 3: ошибка синтаксиса. expected ':'" },
		]);
	});

	it('formatCode returns formatted source and forwards AbortSignal', async () => {
		const controller = new AbortController();
		const request = vi.spyOn(transport, 'api').mockResolvedValue({ code: 'x = 1\n', line: null });
		await expect(formatCode('x=1', controller.signal)).resolves.toBe('x = 1\n');
		expect(request).toHaveBeenCalledWith('/python/format', {
			method: 'POST',
			body: JSON.stringify({ code: 'x=1' }),
			signal: controller.signal,
		});
	});

	it.each([
		{ name: 'generic error when line is null', reply: { code: null, line: null }, error: 'Не удалось отформатировать код.' },
		{ name: 'line error when line is present', reply: { code: null, line: 4 }, error: 'Не удалось отформатировать: ошибка в строке 4.' },
	])('formatCode rejects with $name', async row => {
		vi.spyOn(transport, 'api').mockResolvedValue(row.reply);
		await expect(formatCode('def f(')).rejects.toStrictEqual(new Error(row.error));
	});

	it.each([
		{ name: 'defaults mode to call', mode: undefined, expectedMode: 'call' },
		{ name: 'passes explicit stdio mode', mode: 'stdio' as const, expectedMode: 'stdio' },
	])('completeCode: $name', async row => {
		const controller = new AbortController();
		const request = vi.spyOn(transport, 'api').mockResolvedValue({ names: ['heappop', 'heappush'] });
		await expect(completeCode('heapq.heap', 1, 10, row.mode, controller.signal)).resolves.toEqual(['heappop', 'heappush']);
		expect(request).toHaveBeenCalledWith('/python/complete', {
			method: 'POST',
			body: JSON.stringify({ code: 'heapq.heap', line: 1, column: 10, mode: row.expectedMode }),
			signal: controller.signal,
		});
	});

	it('runTests posts cases with spec, checker, timeoutSec, and stops when onResult returns true', async () => {
		const spec: TestSpec = { mode: 'stdio', ignoreCase: false, checker: 'ro26-1a' };
		const first: RunResult = { ok: true, output: 'YES\n1 1\n1 1\n', stdout: '', error: null, ms: 12 };
		const second: RunResult = { ok: false, output: 'NO\n', stdout: '', error: null, ms: 9 };
		const request = vi.spyOn(transport, 'api').mockResolvedValue({ results: [first, second] });
		const seen: RunResult[] = [];
		const controller = new AbortController();

		await runTests(
			'print("YES")',
			spec,
			[{ input: '1', expected: 'YES' }, { input: '2', expected: 'YES' }],
			result => {
				seen.push(result);
				return true;
			},
			3,
			controller.signal,
		);

		expect(request).toHaveBeenCalledWith('/python/run', {
			method: 'POST',
			body: JSON.stringify({
				code: 'print("YES")',
				spec,
				inputs: [{ input: '1', expected: 'YES' }, { input: '2', expected: 'YES' }],
				timeoutSec: 3,
			}),
			signal: controller.signal,
		});
		expect(seen).toEqual([first]);
	});

	it('runTests skips network call for empty tests or already-aborted signal', async () => {
		const request = vi.spyOn(transport, 'api');
		const onResult = vi.fn();
		const controller = new AbortController();
		controller.abort();

		await runTests('print(1)', { mode: 'stdio' }, [], onResult);
		await runTests('print(1)', { mode: 'stdio' }, [{ input: '', expected: '1' }], onResult, 2, controller.signal);

		expect(request).not.toHaveBeenCalled();
		expect(onResult).not.toHaveBeenCalled();
	});

	it('runTests ignores abort rejection mid-flight and propagates non-abort errors', async () => {
		const controller = new AbortController();
		const onResult = vi.fn();
		vi.spyOn(transport, 'api').mockImplementationOnce(() => {
			controller.abort();
			return Promise.reject(new DOMException('Aborted', 'AbortError'));
		});
		await expect(runTests('while True: pass', { mode: 'stdio' }, [{ input: '', expected: '1' }], onResult, 2, controller.signal)).resolves.toBeUndefined();
		expect(onResult).not.toHaveBeenCalled();

		const failure = new Error('Runner unavailable');
		vi.spyOn(transport, 'api').mockRejectedValueOnce(failure);
		await expect(runTests('print(1)', { mode: 'stdio' }, [{ input: '', expected: '1' }], onResult)).rejects.toBe(failure);
	});
});
