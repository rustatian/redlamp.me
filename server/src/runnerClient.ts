import { GoogleAuth, type IdTokenClient } from 'google-auth-library';
import { z } from 'zod';
import type { RunnerDiagnostic } from '../../shared/leetcode.ts';
import type {
	RunnerCheckRequest,
	RunnerCheckResult,
	RunnerClient,
	RunnerFormatResult,
	RunnerReferenceEvalItem,
	RunnerReferenceEvalRequest,
	RunnerReferenceGenerateRequest,
	RunnerRunItem,
	RunnerRunRequest,
} from './context.ts';
import { HttpError, invalidInput } from './errors.ts';

const RUN_TIMEOUT_MS = 65_000;
const CHECK_TIMEOUT_MS = 15_000;
const TOOL_TIMEOUT_MS = 8_000;

const RunnerErrorSchema = z.object({
	message: z.string(),
	line: z.number().int().nullable(),
});

const RunResponseSchema = z.object({
	results: z.array(
		z
			.object({
				output: z.string(),
				stdout: z.string(),
				error: RunnerErrorSchema.nullable(),
				ms: z.number(),
				timedOut: z.boolean().optional(),
			})
			.transform((item): RunnerRunItem => {
				const out: RunnerRunItem = {
					output: item.output,
					stdout: item.stdout,
					error: item.error,
					ms: item.ms,
				};
				if (item.timedOut !== undefined) out.timedOut = item.timedOut;
				return out;
			}),
	),
});

const ReferenceEvalResponseSchema = z.object({
	results: z.array(
		z
			.object({
				expected: z.string().nullable(),
				validationError: z.enum(['constraints', 'input', 'size', 'error']).nullable(),
				error: RunnerErrorSchema.nullable(),
				timedOut: z.boolean().optional(),
			})
			.transform((item): RunnerReferenceEvalItem => {
				const out: RunnerReferenceEvalItem = {
					expected: item.expected,
					validationError: item.validationError,
					error: item.error,
				};
				if (item.timedOut !== undefined) out.timedOut = item.timedOut;
				return out;
			}),
	),
});

const ReferenceGenerateResponseSchema = z.object({
	cases: z.array(
		z.object({
			input: z.string(),
			expected: z.string(),
		}),
	),
});

const CheckResponseSchema = z.object({
	results: z.array(
		z
			.object({
				ok: z.boolean(),
				error: z.string().optional(),
			})
			.transform((item): RunnerCheckResult => (item.error !== undefined ? { ok: item.ok, error: item.error } : { ok: item.ok })),
	),
});

const LintResponseSchema = z.object({
	diagnostics: z.array(
		z.object({
			line: z.number().int(),
			column: z.number().int(),
			code: z.string().nullable(),
			message: z.string(),
		}),
	),
});

const FormatResponseSchema = z.object({
	code: z.string().nullable(),
	line: z.number().int().nullable(),
});

const CompleteResponseSchema = z.object({
	names: z.array(z.string()),
});

export function runnerUnavailable(): HttpError {
	return new HttpError(503, 'runner_unavailable', 'Сервис запуска Python сейчас недоступен. Попробуй позже.');
}

/** Rethrow HttpError or caller aborts; convert unexpected runner failures into HTTP 503 runner_unavailable. */
export function wrapRunnerError(err: unknown, signal?: AbortSignal): never {
	if (err instanceof HttpError) throw err;
	if (signal?.aborted) throw err;
	throw runnerUnavailable();
}

interface CreateRunnerClientOptions {
	fetchImpl?: typeof fetch;
	getAuthHeaders?: (audience: string) => Promise<Record<string, string>>;
}

function createUnavailableRunnerClient(): RunnerClient {
	const fail = (): Promise<never> => Promise.reject(runnerUnavailable());
	return {
		run: fail,
		referenceEval: fail,
		referenceGenerate: fail,
		check: fail,
		lint: fail,
		format: fail,
		complete: fail,
	};
}

/**
 * Create an HTTP client for redlamp-runner.
 * Uses Google OIDC ID tokens on https:// endpoints and plain HTTP on local loopback URLs.
 */
export function createRunnerClient(runnerUrl: string | undefined, opts: CreateRunnerClientOptions = {}): RunnerClient {
	const raw = runnerUrl?.trim() ?? '';
	if (raw.length === 0) {
		return createUnavailableRunnerClient();
	}
	let parsedUrl: URL;
	try {
		parsedUrl = new URL(raw);
	} catch {
		throw new Error(`invalid RUNNER_URL ${JSON.stringify(raw)}`);
	}
	if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
		throw new Error(`RUNNER_URL must use http or https: ${JSON.stringify(raw)}`);
	}
	const baseUrl = raw.endsWith('/') ? raw.slice(0, -1) : raw;
	const audience = parsedUrl.origin;
	const needsOidc = parsedUrl.protocol === 'https:';
	const fetchFn = opts.fetchImpl ?? fetch;

	let idTokenClientPromise: Promise<IdTokenClient> | null = null;
	const getAuthHeaders = opts.getAuthHeaders ?? (async (targetAudience: string): Promise<Record<string, string>> => {
		if (!needsOidc) return {};
		if (!idTokenClientPromise) {
			const auth = new GoogleAuth();
			idTokenClientPromise = auth.getIdTokenClient(targetAudience).catch(err => {
				idTokenClientPromise = null;
				throw err;
			});
		}
		const client = await idTokenClientPromise;
		const headers = await client.getRequestHeaders(targetAudience);
		const out: Record<string, string> = {};
		if (headers instanceof Headers) {
			headers.forEach((value, key) => {
				out[key] = value;
			});
		} else {
			for (const [key, value] of Object.entries(headers)) {
				if (typeof value === 'string') out[key] = value;
			}
		}
		return out;
	});

	async function postJson<T>(
		route: string,
		payload: unknown,
		timeoutMs: number,
		schema: z.ZodType<T>,
		signal?: AbortSignal,
		mapTooLargeToUnavailable = false,
	): Promise<T> {
		let authHeaders: Record<string, string> = {};
		if (needsOidc) {
			try {
				authHeaders = await getAuthHeaders(audience);
			} catch {
				throw runnerUnavailable();
			}
		}
		const timeoutSig = AbortSignal.timeout(timeoutMs);
		const combinedSignal = signal ? AbortSignal.any([timeoutSig, signal]) : timeoutSig;
		let response: Response;
		try {
			response = await fetchFn(`${baseUrl}${route}`, {
				method: 'POST',
				headers: {
					...authHeaders,
					'Content-Type': 'application/json',
				},
				body: JSON.stringify(payload),
				signal: combinedSignal,
			});
		} catch (err) {
			if (signal?.aborted) throw err;
			throw runnerUnavailable();
		}
		let json: unknown;
		try {
			json = await response.json();
		} catch (err) {
			if (signal?.aborted) throw err;
			throw runnerUnavailable();
		}
		const detail =
			json !== null && typeof json === 'object' && 'error' in json && typeof json.error === 'string'
				? json.error
				: '';
		if (response.status === 422) {
			console.error(
				JSON.stringify({
					severity: 'ERROR',
					message: 'runner rejected internal content request',
					route,
					status: response.status,
					err: detail,
				}),
			);
			throw runnerUnavailable();
		}
		if (response.status === 413) {
			if (mapTooLargeToUnavailable) {
				console.error(
					JSON.stringify({
						severity: 'ERROR',
						message: 'runner check payload exceeded size limit',
						route,
						status: response.status,
						err: detail,
					}),
				);
				throw runnerUnavailable();
			}
			throw new HttpError(413, 'too_large', 'Файл или запрос слишком большой.');
		}
		if (response.status === 400) {
			console.error(
				JSON.stringify({
					severity: 'WARNING',
					message: 'runner rejected request',
					route,
					status: response.status,
					err: detail,
				}),
			);
			throw invalidInput('Ошибка проверки запроса в сервисе Python.');
		}
		if (!response.ok) {
			throw runnerUnavailable();
		}
		const parsed = schema.safeParse(json);
		if (!parsed.success) {
			throw runnerUnavailable();
		}
		return parsed.data;
	}

	return {
		run(req: RunnerRunRequest, signal?: AbortSignal): Promise<{ results: RunnerRunItem[] }> {
			return postJson('/run', req, RUN_TIMEOUT_MS, RunResponseSchema, signal);
		},
		referenceEval(
			req: RunnerReferenceEvalRequest,
			signal?: AbortSignal,
		): Promise<{ results: RunnerReferenceEvalItem[] }> {
			return postJson('/reference', req, RUN_TIMEOUT_MS, ReferenceEvalResponseSchema, signal);
		},
		referenceGenerate(
			req: RunnerReferenceGenerateRequest,
			signal?: AbortSignal,
		): Promise<{ cases: { input: string; expected: string }[] }> {
			return postJson('/reference', req, RUN_TIMEOUT_MS, ReferenceGenerateResponseSchema, signal);
		},
		check(req: RunnerCheckRequest, signal?: AbortSignal): Promise<{ results: RunnerCheckResult[] }> {
			return postJson('/check', req, CHECK_TIMEOUT_MS, CheckResponseSchema, signal, true);
		},
		lint(req: { code: string; mode: 'call' | 'stdio' }, signal?: AbortSignal): Promise<{ diagnostics: RunnerDiagnostic[] }> {
			return postJson('/lint', req, TOOL_TIMEOUT_MS, LintResponseSchema, signal);
		},
		format(req: { code: string }, signal?: AbortSignal): Promise<RunnerFormatResult> {
			return postJson('/format', req, TOOL_TIMEOUT_MS, FormatResponseSchema, signal);
		},
		complete(
			req: { code: string; line: number; column: number; mode?: 'call' | 'stdio' },
			signal?: AbortSignal,
		): Promise<{ names: string[] }> {
			return postJson('/complete', req, TOOL_TIMEOUT_MS, CompleteResponseSchema, signal);
		},
	};
}
