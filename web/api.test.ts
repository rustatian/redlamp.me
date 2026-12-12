import { afterEach, expect, it, vi } from 'vitest';
import { ApiError, api } from './api';

afterEach(() => { vi.restoreAllMocks(); });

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
