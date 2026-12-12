import type { Attempt, JudgeOutput, Judgement, TestSpec } from '../shared/leetcode';
import { api } from './api';
import { runTests, type RunResult } from './python';

const abortError = () => new DOMException('Aborted', 'AbortError');

// The outputs of the code on the hidden inputs, 3 seconds for each. The run stops at the first timeout or error.
export async function hiddenOutputs(code: string, spec: TestSpec, inputs: string[], progress: (done: number, total: number) => void, signal?: AbortSignal): Promise<JudgeOutput[]> {
	const outputs: JudgeOutput[] = [];
	progress(0, inputs.length);
	const cases = inputs.map(input => ({ input, expected: null }));
	const onResult = (result: RunResult) => {
		outputs.push(result.timeout ? { timeout: true } : result.error ? { error: `${result.error.line ? `Строка ${result.error.line}: ` : ''}${result.error.message}`.slice(0, 1_000_000) } : { value: result.output.slice(0, 1_000_000) });
		progress(outputs.length, inputs.length);
		return Boolean(result.timeout || result.error);
	};
	await (signal ? runTests(code, spec, cases, onResult, 3, signal) : runTests(code, spec, cases, onResult, 3));
	if (signal?.aborted) throw abortError();
	// The server requires one output for each input.
	while (outputs.length < inputs.length) outputs.push({ timeout: true });
	return outputs;
}

export async function checkAcceptance(attempt: Attempt, spec: TestSpec, progress: (done: number, total: number) => void, signal?: AbortSignal): Promise<Attempt | Exclude<Judgement, { failed: null }>> {
	const path = `/problems/${attempt.problemId}`;
	const opt = signal ? { signal } : {};
	const { seed, inputs } = await api<{ seed: number; inputs: string[] }>(`${path}/judge/start`, { method: 'POST', ...opt });
	const outputs = await hiddenOutputs(attempt.document.approaches[0].code, spec, inputs, progress, signal);
	const judgement = await api<Judgement>(`${path}/judge`, { method: 'POST', body: JSON.stringify({ seed, attemptId: attempt.id, version: attempt.version, outputs }), ...opt });
	if (judgement.failed) return judgement;
	return signal ? api<Attempt>(`${path}/attempts/${attempt.id}`, { signal }) : api<Attempt>(`${path}/attempts/${attempt.id}`);
}
