import type { Context, Hono } from 'hono';
import { z } from 'zod';
import type { PythonRunResult, TestSpec } from '../../../shared/leetcode.ts';
import { toTestSpec } from '../content.ts';
import type { AppEnv, ContentStore } from '../context.ts';
import { invalidInput } from '../errors.ts';
import { readJsonBody } from '../http.ts';
import { wrapRunnerError } from '../runnerClient.ts';
import { checkRunOutputs } from './judge-cases.ts';
import { methodNotAllowed } from './problems.ts';

const MAX_RUN_BODY_BYTES = 2 * 1024 * 1024;
const MAX_TOOL_BODY_BYTES = 262_144;
const MAX_CODE_CHARS = 100_000;
const MAX_CASE_TEXT_CHARS = 200_000;
const MAX_RUN_INPUTS = 100;
const DEFAULT_RUN_TIMEOUT_SEC = 2;

const RunnerSpecSchema = z.discriminatedUnion('mode', [
	z.strictObject({
		mode: z.literal('call'),
		method: z.string().min(1).max(128),
		check: z.enum(['return', 'arg0', 'prefix']).optional(),
		order: z.enum(['exact', 'any', 'any-nested']).optional(),
		checker: z.string().min(1).max(128).optional(),
	}),
	z.strictObject({
		mode: z.literal('stdio'),
		ignoreCase: z.boolean().optional(),
		checker: z.string().min(1).max(128).optional(),
	}),
]);

const RunRequestSchema = z.strictObject({
	code: z.string().max(MAX_CODE_CHARS),
	spec: RunnerSpecSchema,
	inputs: z
		.array(
			z.strictObject({
				input: z.string().max(MAX_CASE_TEXT_CHARS),
				expected: z.string().max(MAX_CASE_TEXT_CHARS).nullable(),
			}),
		)
		.max(MAX_RUN_INPUTS),
	timeoutSec: z.number().finite().gt(0).lte(30).optional(),
});

const LintRequestSchema = z.strictObject({
	code: z.string().max(MAX_CODE_CHARS),
	mode: z.enum(['call', 'stdio']).optional(),
});

const FormatRequestSchema = z.strictObject({
	code: z.string().max(MAX_CODE_CHARS),
});

const CompleteRequestSchema = z.strictObject({
	code: z.string().max(MAX_CODE_CHARS),
	line: z.number().int().min(1).max(100_000),
	column: z.number().int().min(0).max(100_000),
	mode: z.enum(['call', 'stdio']).optional(),
});

async function parseBody<T extends z.ZodType>(c: Context, schema: T, maxBytes: number): Promise<z.infer<T>> {
	const raw = await readJsonBody(c, maxBytes);
	const parsed = schema.safeParse(raw);
	if (!parsed.success) {
		throw invalidInput('Проверь поля запроса.');
	}
	return parsed.data;
}

/** Resolve a trusted checker Python source by checker slug from the server content store. */
function resolveCheckerCode(content: ContentStore, checkerName: string | undefined): string | undefined {
	if (checkerName === undefined) return undefined;
	const direct = content.getProblem(checkerName);
	if (direct?.checkerCode) return direct.checkerCode;
	for (const problem of content.problems) {
		if (problem.spec.checker === checkerName && problem.checkerCode) {
			return problem.checkerCode;
		}
	}
	throw invalidInput('Проверь поля запроса.');
}

/** Register Python runner proxy routes accessible to both student and parent sessions. */
export function registerPythonRoutes(api: Hono<AppEnv>): void {
	api.post('/python/run', async c => {
		const ctx = c.get('ctx');
		const body = await parseBody(c, RunRequestSchema, MAX_RUN_BODY_BYTES);
		const spec: TestSpec = toTestSpec(body.spec);
		const checkerCode = resolveCheckerCode(ctx.content, spec.checker);
		if (body.inputs.length === 0) {
			return c.json({ results: [] as PythonRunResult[] }, 200);
		}
		const signal = c.req.raw.signal;
		let runResp: Awaited<ReturnType<typeof ctx.runner.run>>;
		try {
			runResp = await ctx.runner.run(
				{
					code: body.code,
					spec,
					inputs: body.inputs.map(item => item.input),
					timeoutSec: body.timeoutSec ?? DEFAULT_RUN_TIMEOUT_SEC,
					stopOnError: false,
				},
				signal,
			);
		} catch (err) {
			wrapRunnerError(err, signal);
		}

		const checkedByIndex = await checkRunOutputs(ctx, spec, body.inputs, runResp.results, checkerCode, signal);

		const results: PythonRunResult[] = [];
		for (let i = 0; i < runResp.results.length && i < body.inputs.length; i++) {
			const entry = runResp.results[i];
			const expected = body.inputs[i].expected;
			let ok: boolean | null;
			let error = entry.error;
			if (expected === null) {
				ok = null;
			} else if (entry.timedOut || entry.error !== null) {
				ok = false;
			} else {
				const checkRes = checkedByIndex.get(i);
				ok = checkRes ? checkRes.ok : false;
				if (checkRes?.error) {
					error = { message: checkRes.error, line: null };
				}
			}
			const result: PythonRunResult = {
				ok,
				output: entry.output,
				stdout: entry.stdout,
				error,
				ms: entry.ms,
			};
			if (entry.timedOut) {
				result.timeout = true;
			}
			results.push(result);
		}
		return c.json({ results }, 200);
	});
	api.all('/python/run', methodNotAllowed(['POST']));

	api.post('/python/lint', async c => {
		const ctx = c.get('ctx');
		const body = await parseBody(c, LintRequestSchema, MAX_TOOL_BODY_BYTES);
		const signal = c.req.raw.signal;
		try {
			const res = await ctx.runner.lint({ code: body.code, mode: body.mode ?? 'call' }, signal);
			return c.json({ diagnostics: res.diagnostics }, 200);
		} catch (err) {
			wrapRunnerError(err, signal);
		}
	});
	api.all('/python/lint', methodNotAllowed(['POST']));

	api.post('/python/format', async c => {
		const ctx = c.get('ctx');
		const body = await parseBody(c, FormatRequestSchema, MAX_TOOL_BODY_BYTES);
		const signal = c.req.raw.signal;
		try {
			const res = await ctx.runner.format({ code: body.code }, signal);
			return c.json({ code: res.code, line: res.line }, 200);
		} catch (err) {
			wrapRunnerError(err, signal);
		}
	});
	api.all('/python/format', methodNotAllowed(['POST']));

	api.post('/python/complete', async c => {
		const ctx = c.get('ctx');
		const body = await parseBody(c, CompleteRequestSchema, MAX_TOOL_BODY_BYTES);
		const signal = c.req.raw.signal;
		try {
			const res = await ctx.runner.complete(
				{ code: body.code, line: body.line, column: body.column, mode: body.mode ?? 'call' },
				signal,
			);
			return c.json({ names: res.names }, 200);
		} catch (err) {
			wrapRunnerError(err, signal);
		}
	});
	api.all('/python/complete', methodNotAllowed(['POST']));
}
