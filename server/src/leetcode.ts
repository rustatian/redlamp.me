import { z } from 'zod';
import type { LeetCodeClient } from './context.ts';
import { readLimitedBytes } from './http.ts';

const LEETCODE_TIMEOUT_MS = 5_000;
const LEETCODE_MAX_RESPONSE_BYTES = 1024 * 1024;

interface CreateLeetCodeClientOptions {
	url?: string;
	fetchImpl?: typeof fetch;
}

const LeetCodeGraphqlEnvelopeSchema = z.object({
	data: z.object({ question: z.unknown() }).nullable().optional(),
	errors: z.array(z.object({ message: z.string().optional() })).optional(),
});

export function createLeetCodeClient(opts: CreateLeetCodeClientOptions = {}): LeetCodeClient {
	const endpoint = opts.url ?? 'https://leetcode.com/graphql';
	const fetchFn = opts.fetchImpl ?? fetch;
	const inFlight = new Map<string, Promise<unknown>>();

	return {
		async question(titleSlug: string, fields: string, signal?: AbortSignal): Promise<unknown | null> {
			const timeoutSignal = AbortSignal.timeout(LEETCODE_TIMEOUT_MS);
			const combinedSignal = signal ? AbortSignal.any([timeoutSignal, signal]) : timeoutSignal;
			const response = await fetchFn(endpoint, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					Referer: `https://leetcode.com/problems/${titleSlug}/`,
				},
				body: JSON.stringify({
					query: `query question($titleSlug: String!) { question(titleSlug: $titleSlug) { ${fields} } }`,
					variables: { titleSlug },
				}),
				signal: combinedSignal,
			});
			if (response.status < 200 || response.status > 299) {
				throw new Error(`LeetCode returned ${response.status}`);
			}
			const rawBytes = await readLimitedBytes(
				response.body,
				LEETCODE_MAX_RESPONSE_BYTES,
				() => new Error('LeetCode response exceeded 1 MiB limit'),
			);
			const rawText = new TextDecoder('utf-8').decode(rawBytes);
			const parsed = LeetCodeGraphqlEnvelopeSchema.safeParse(JSON.parse(rawText));
			if (!parsed.success) {
				throw new Error('LeetCode returned invalid GraphQL envelope');
			}
			const decoded = parsed.data;
			if (decoded.errors && decoded.errors.length > 0) {
				throw new Error(`LeetCode returned GraphQL error: ${decoded.errors[0]?.message ?? 'unknown'}`);
			}
			if (!decoded.data || decoded.data.question === undefined) {
				throw new Error('LeetCode returned no data');
			}
			if (decoded.data.question === null) {
				return null;
			}
			return decoded.data.question;
		},

		singleflight<T>(key: string, fn: () => Promise<T>, signal?: AbortSignal): Promise<T> {
			if (signal?.aborted) {
				return Promise.reject(signal.reason ?? new Error('aborted'));
			}
			let shared = inFlight.get(key) as Promise<T> | undefined;
			if (!shared) {
				shared = Promise.resolve().then(fn).finally(() => {
					if (inFlight.get(key) === shared) {
						inFlight.delete(key);
					}
				});
				// Prevent an unhandled rejection if all awaiting callers abort before fn settles.
				shared.catch(() => {});
				inFlight.set(key, shared);
			}
			if (!signal) return shared;
			return new Promise<T>((resolve, reject) => {
				const onAbort = () => reject(signal.reason ?? new Error('aborted'));
				signal.addEventListener('abort', onAbort, { once: true });
				shared.then(
					value => {
						signal.removeEventListener('abort', onAbort);
						resolve(value);
					},
					err => {
						signal.removeEventListener('abort', onAbort);
						reject(err);
					},
				);
			});
		},
	};
}
