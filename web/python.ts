import type { TestCase, TestSpec } from '../shared/leetcode';
import type { Diagnostic, RunResult } from './pythonText';

export { diagnosticText, type Diagnostic, type RunResult } from './pythonText';

type WorkerMessage = { type: string; [key: string]: unknown };
interface PendingCall {
	message: WorkerMessage;
	resolve: (value: never) => void;
	reject: (error: Error) => void;
}

let worker: Worker | null = null, next = 0;
const calls = new Map<number, PendingCall>();
const failed = () => new Error('Не удалось запустить Python. Обновите страницу и попробуйте снова.');

function ensureWorker(): Worker {
	if (!worker) {
		const target = new Worker('/leetcode/assets/python.worker.js', { type: 'module' });
		target.onmessage = ({ data }) => {
			if (worker !== target) return;
			if (data.initFailed) return stop(failed());
			const call = calls.get(data.id);
			calls.delete(data.id);
			if (data.failed) call?.reject(failed());
			else call?.resolve(data as never);
		};
		target.onerror = () => { if (worker === target) stop(failed()); };
		worker = target;
	}
	return worker;
}

function stop(error: Error, requeueSafe = false) {
	worker?.terminate();
	worker = null;
	const preserved: PendingCall[] = [];
	for (const call of calls.values()) {
		if (requeueSafe && (call.message.type === 'format' || call.message.type === 'words')) preserved.push(call);
		else call.reject(error);
	}
	calls.clear();
	for (const call of preserved) {
		const id = ++next, target = ensureWorker();
		calls.set(id, call);
		target.postMessage({ id, ...call.message });
	}
}

function post<T>(message: WorkerMessage): Promise<T> {
	const id = ++next, target = ensureWorker();
	return new Promise<T>((resolve, reject) => {
		calls.set(id, { message, resolve, reject });
		target.postMessage({ id, ...message });
	});
}

export const checkCode = (code: string) => post<{ diagnostics: Diagnostic[] }>({ type: 'check', code }).then(value => value.diagnostics);
export const formatCode = (code: string) => post<{ code?: string; line?: number | null }>({ type: 'format', code }).then(value => {
	if (value.code === undefined) throw new Error(value.line != null ? `Не удалось отформатировать: ошибка в строке ${value.line}.` : 'Не удалось отформатировать код.');
	return value.code;
});
export const pythonWords = () => post<{ words: string[] }>({ type: 'words' }).then(value => value.words);
// The line is 1-based and the column is 0-based, as in jedi.
export const completeCode = (code: string, line: number, column: number) => post<{ names: string[] }>({ type: 'complete', code, line, column }).then(value => value.names);

// The run stops when onResult returns true or the signal aborts.
export async function runTests(code: string, spec: TestSpec, tests: TestCase[], onResult: (result: RunResult) => boolean | void, seconds = 2, signal?: AbortSignal): Promise<void> {
	const limit = `Превышено время (${seconds} с)`;
	for (const test of tests) {
		if (signal?.aborted) return;
		// A new worker answers the ping only after Python loads, so the time limit counts only the run. The run goes right after the ping, so a completion cannot come between them.
		let timer = 0;
		let onAbort: (() => void) | undefined;
		const aborted = signal ? new Promise<'aborted'>(resolve => {
			onAbort = () => resolve('aborted');
			signal.addEventListener('abort', onAbort, { once: true });
		}) : null;
		const ready = post<{ ok: true }>({ type: 'ping' });
		const run = post<RunResult>({ type: 'run', code, spec, test });
		const timeout = ready.then(() => new Promise<null>(resolve => { timer = setTimeout(resolve, seconds * 1000, null); }), () => new Promise<null>(() => {}));
		let result: RunResult | null | 'aborted';
		try {
			result = await Promise.race(aborted ? [run, timeout, aborted] : [run, timeout]);
		} finally {
			clearTimeout(timer);
			if (signal && onAbort) signal.removeEventListener('abort', onAbort);
		}
		if (result === 'aborted') {
			stop(new Error('Запуск отменён.'), true);
			return;
		}
		if (!result) stop(new Error(limit), true);
		if (signal?.aborted) return;
		if (onResult(result ?? { ok: test.expected === null ? null : false, output: '', stdout: '', error: { message: limit, line: null }, ms: seconds * 1000, timeout: true })) return;
	}
}
