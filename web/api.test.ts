import { afterEach, expect, it, vi } from 'vitest';
import { ApiError, api, recordVisit } from './api';

afterEach(() => {
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
});

it('returns parsed JSON on HTTP 200', async () => {
	const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));
	await expect(api<{ ok: boolean }>('/session')).resolves.toEqual({ ok: true });
	expect(fetchMock).toHaveBeenCalledWith('/leetcode/api/session', expect.objectContaining({ cache: 'no-store' }));
});

it('returns undefined on HTTP 204', async () => {
	vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 204 }));
	await expect(api('/session', { method: 'DELETE' })).resolves.toBeUndefined();
});

it('throws on malformed non-JSON HTTP 200 response', async () => {
	vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('<html>bad</html>', { status: 200, headers: { 'Content-Type': 'text/html' } }));
	await expect(api('/problems')).rejects.toThrow(SyntaxError);
});

const errorResponses: { name: string; status: number; body: string; code: string; message: string; fields?: Record<string, string> }[] = [
	{
		name: 'structured JSON error response',
		status: 400,
		body: JSON.stringify({ error: { code: 'invalid_input', message: 'Bad topic', fields: { topic: 'Invalid' } } }),
		code: 'invalid_input',
		message: 'Bad topic',
		fields: { topic: 'Invalid' },
	},
	{
		name: 'non-JSON error response falls back to default ApiError',
		status: 502,
		body: 'Bad Gateway',
		code: 'request_failed',
		message: 'Запрос не выполнен. Попробуйте снова.',
	},
];
it.each(errorResponses)('throws ApiError on $name', async row => {
	vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(row.body, { status: row.status }));
	const caught = await api('/problems').catch(error => error);
	expect(caught).toBeInstanceOf(ApiError);
	expect(caught).toMatchObject({ status: row.status, code: row.code, message: row.message });
	expect((caught as ApiError).fields).toEqual(row.fields);
});

function memoryStorage() {
	const store = new Map<string, string>();
	return {
		getItem: (key: string) => store.get(key) ?? null,
		setItem: (key: string, value: string) => { store.set(key, value); },
		removeItem: (key: string) => { store.delete(key); },
	};
}

it('recordVisit posts once per UTC day per session and retries after a failure', async () => {
	const storage = memoryStorage();
	vi.stubGlobal('sessionStorage', storage);
	const fetchMock = vi.spyOn(globalThis, 'fetch')
		.mockResolvedValueOnce(new Response(null, { status: 500 }))
		.mockResolvedValueOnce(new Response(null, { status: 204 }))
		.mockResolvedValueOnce(new Response(null, { status: 204 }));

	await expect(recordVisit('student-test', '2026-12-26')).resolves.toBe(false);
	expect(storage.getItem('leetcode:visit:student-test')).toBeNull();

	await expect(recordVisit('student-test', '2026-12-26')).resolves.toBe(true);
	expect(storage.getItem('leetcode:visit:student-test')).toBe('2026-12-26');
	await expect(recordVisit('student-test', '2026-12-26')).resolves.toBe(false);
	expect(fetchMock).toHaveBeenCalledTimes(2);
	expect(fetchMock).toHaveBeenLastCalledWith('/leetcode/api/visit', expect.objectContaining({ method: 'POST', cache: 'no-store' }));

	await expect(recordVisit('student-test', '2026-12-27')).resolves.toBe(true);
	expect(storage.getItem('leetcode:visit:student-test')).toBe('2026-12-27');
	expect(fetchMock).toHaveBeenCalledTimes(3);
});

it('recordVisit deduplicates concurrent requests for the same UTC day', async () => {
	vi.stubGlobal('sessionStorage', memoryStorage());
	let finish!: (response: Response) => void;
	const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(() => new Promise(resolve => { finish = resolve; }));

	const first = recordVisit('student-test', '2026-12-28');
	const second = recordVisit('student-test', '2026-12-28');
	expect(fetchMock).toHaveBeenCalledTimes(1);
	finish(new Response(null, { status: 204 }));
	await expect(Promise.all([first, second])).resolves.toEqual([true, true]);
});
