import type { AppContext, RunnerCheckItem, RunnerTestSpec } from '../context.ts';
import { HttpError } from '../errors.ts';
import { formatRunnerError } from './text-utils.ts';

export interface HiddenTestCase {
	input: string;
	expected: string;
}

export type HiddenJudgeOutcome =
	| { verdict: 'accepted' }
	| {
		verdict: 'wrong' | 'timeout' | 'error';
		index: number;
		input: string;
		expected: string;
		output: string;
	};

export interface JudgeHiddenInput {
	code: string;
	spec: RunnerTestSpec;
	cases: readonly HiddenTestCase[];
	checkerCode?: string;
	timeoutSec?: number;
}

/** Run code against hidden test cases server-side and return the first failure or accepted. */
export async function judgeHiddenCases(
	ctx: AppContext,
	params: JudgeHiddenInput,
	signal?: AbortSignal,
): Promise<HiddenJudgeOutcome> {
	if (params.cases.length === 0) {
		return { verdict: 'accepted' };
	}
	let runResp: Awaited<ReturnType<typeof ctx.runner.run>>;
	try {
		runResp = await ctx.runner.run(
			{
				code: params.code,
				spec: params.spec,
				inputs: params.cases.map(item => item.input),
				timeoutSec: params.timeoutSec ?? 3,
				stopOnError: true,
			},
			signal,
		);
	} catch (err) {
		if (err instanceof HttpError) throw err;
		if (signal?.aborted) throw err;
		throw new HttpError(503, 'runner_unavailable', 'Среда выполнения Python сейчас недоступна. Попробуйте позже.');
	}

	const checkIndices: number[] = [];
	const checkItems: RunnerCheckItem[] = [];
	for (let i = 0; i < runResp.results.length && i < params.cases.length; i++) {
		const entry = runResp.results[i];
		if (!entry.timedOut && entry.error === null) {
			checkIndices.push(i);
			checkItems.push({
				input: params.cases[i].input,
				expected: params.cases[i].expected,
				output: entry.output,
			});
		}
	}

	const checkedByIndex = new Map<number, { ok: boolean; error?: string }>();
	if (checkItems.length > 0) {
		let checkResp: Awaited<ReturnType<typeof ctx.runner.check>>;
		try {
			checkResp = await ctx.runner.check(
				params.checkerCode !== undefined
					? { spec: params.spec, items: checkItems, checkerCode: params.checkerCode }
					: { spec: params.spec, items: checkItems },
				signal,
			);
		} catch (err) {
			if (err instanceof HttpError) throw err;
			if (signal?.aborted) throw err;
			throw new HttpError(503, 'runner_unavailable', 'Среда выполнения Python сейчас недоступна. Попробуйте позже.');
		}
		for (let j = 0; j < checkIndices.length && j < checkResp.results.length; j++) {
			checkedByIndex.set(checkIndices[j], checkResp.results[j]);
		}
	}

	for (let i = 0; i < params.cases.length; i++) {
		const tc = params.cases[i];
		const entry = runResp.results[i];
		if (!entry || entry.timedOut) {
			return { verdict: 'timeout', index: i, input: tc.input, expected: tc.expected, output: '' };
		}
		if (entry.error !== null) {
			return {
				verdict: 'error',
				index: i,
				input: tc.input,
				expected: tc.expected,
				output: formatRunnerError(entry.error),
			};
		}
		const checkRes = checkedByIndex.get(i);
		if (!checkRes || !checkRes.ok) {
			if (checkRes?.error) {
				return { verdict: 'error', index: i, input: tc.input, expected: tc.expected, output: checkRes.error };
			}
			return { verdict: 'wrong', index: i, input: tc.input, expected: tc.expected, output: entry.output };
		}
	}

	return { verdict: 'accepted' };
}
