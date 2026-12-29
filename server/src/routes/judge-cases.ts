import { z } from 'zod';
import type { ContestVerdict, TestSpec } from '../../../shared/leetcode.ts';
import type { AppContext, RunnerCheckItem, RunnerRunItem } from '../context.ts';
import { cutPreview } from '../http.ts';
import { wrapRunnerError } from '../runnerClient.ts';
import { formatRunnerError } from './text-utils.ts';

const MAX_CHECK_CHUNK_BYTES = 1_500_000;

interface CheckableInput {
	input: string;
	expected: string | null;
}

/** Check non-errored, non-timed-out runner outputs that have expected answers in UTF-8 bounded /check batches. */
export async function checkRunOutputs(
	ctx: AppContext,
	spec: TestSpec,
	inputs: readonly CheckableInput[],
	runResults: readonly RunnerRunItem[],
	checkerCode?: string,
	signal?: AbortSignal,
): Promise<Map<number, { ok: boolean; error?: string }>> {
	const checkIndices: number[] = [];
	const checkItems: RunnerCheckItem[] = [];
	for (let i = 0; i < runResults.length && i < inputs.length; i++) {
		const entry = runResults[i];
		const expected = inputs[i].expected;
		if (expected !== null && !entry.timedOut && entry.error === null) {
			checkIndices.push(i);
			checkItems.push({ input: inputs[i].input, expected, output: entry.output });
		}
	}

	const checkedByIndex = new Map<number, { ok: boolean; error?: string }>();
	if (checkItems.length === 0) return checkedByIndex;

	const baseBytes = Buffer.byteLength(
		JSON.stringify(checkerCode !== undefined ? { spec, items: [], checkerCode } : { spec, items: [] }),
		'utf8',
	);
	const batches: { indices: number[]; items: RunnerCheckItem[] }[] = [];
	let batchIndices: number[] = [];
	let batchItems: RunnerCheckItem[] = [];
	let batchBytes = baseBytes;

	for (let i = 0; i < checkItems.length; i++) {
		const item = checkItems[i];
		const itemBytes = Buffer.byteLength(JSON.stringify(item), 'utf8') + 1;
		if (batchItems.length > 0 && batchBytes + itemBytes > MAX_CHECK_CHUNK_BYTES) {
			batches.push({ indices: batchIndices, items: batchItems });
			batchIndices = [];
			batchItems = [];
			batchBytes = baseBytes;
		}
		batchIndices.push(checkIndices[i]);
		batchItems.push(item);
		batchBytes += itemBytes;
	}
	if (batchItems.length > 0) {
		batches.push({ indices: batchIndices, items: batchItems });
	}

	for (const batch of batches) {
		let checkResp: Awaited<ReturnType<typeof ctx.runner.check>>;
		try {
			checkResp = await ctx.runner.check(
				checkerCode !== undefined ? { spec, items: batch.items, checkerCode } : { spec, items: batch.items },
				signal,
			);
		} catch (err) {
			wrapRunnerError(err, signal);
		}
		for (let j = 0; j < batch.indices.length && j < checkResp.results.length; j++) {
			checkedByIndex.set(batch.indices[j], checkResp.results[j]);
		}
	}
	return checkedByIndex;
}

export const MAX_CODE_BODY_BYTES = 1_048_576;
export const MAX_CODE_CHARS = 100_000;

export const CodeBodySchema = z.strictObject({
	code: z.string().max(MAX_CODE_CHARS),
});

/** Map a HiddenJudgeOutcome into the 1-based ContestVerdict returned by contest and Poleno routes. */
export function outcomeToContestVerdict(outcome: HiddenJudgeOutcome): ContestVerdict {
	if (outcome.verdict === 'accepted') {
		return { verdict: 'accepted', test: null, error: null };
	}
	if (outcome.verdict === 'error') {
		return { verdict: 'error', test: outcome.index + 1, error: cutPreview(outcome.output) };
	}
	return { verdict: outcome.verdict, test: outcome.index + 1, error: null };
}

interface HiddenTestCase {
	input: string;
	expected: string;
}

type HiddenJudgeOutcome =
	| { verdict: 'accepted' }
	| {
		verdict: 'wrong' | 'timeout' | 'error';
		index: number;
		input: string;
		expected: string;
		output: string;
	};

interface JudgeHiddenInput {
	code: string;
	spec: TestSpec;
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
		wrapRunnerError(err, signal);
	}

	const checkedByIndex = await checkRunOutputs(
		ctx,
		params.spec,
		params.cases,
		runResp.results,
		params.checkerCode,
		signal,
	);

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
