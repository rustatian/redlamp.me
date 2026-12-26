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

const sampleGame = { xp: 10, level: 1, levelXp: 0, nextLevelXp: 100, badges: [{ id: 'week-no-miss', earned: true }] };

it('recordVisit posts once per UTC day per session, returns updated game on 200, null on 204, and retries after failure', async () => {
	const storage = memoryStorage();
	vi.stubGlobal('sessionStorage', storage);
	const fetchMock = vi.spyOn(globalThis, 'fetch')
		.mockResolvedValueOnce(new Response(null, { status: 500 }))
		.mockResolvedValueOnce(new Response(JSON.stringify(sampleGame), { status: 200 }))
		.mockResolvedValueOnce(new Response(null, { status: 204 }));

	await expect(recordVisit('student-test', '2026-12-26')).resolves.toBeNull();
	expect(storage.getItem('leetcode:visit:student-test')).toBeNull();

	await expect(recordVisit('student-test', '2026-12-26')).resolves.toEqual(sampleGame);
	expect(storage.getItem('leetcode:visit:student-test')).toBe('2026-12-26');
	await expect(recordVisit('student-test', '2026-12-26')).resolves.toBeNull();
	expect(fetchMock).toHaveBeenCalledTimes(2);
	expect(fetchMock).toHaveBeenLastCalledWith('/leetcode/api/visit', expect.objectContaining({ method: 'POST', cache: 'no-store' }));

	await expect(recordVisit('student-test', '2026-12-27')).resolves.toBeNull();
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
	finish(new Response(JSON.stringify(sampleGame), { status: 200 }));
	await expect(Promise.all([first, second])).resolves.toEqual([sampleGame, sampleGame]);
});

it('recordVisit falls back to in-memory deduplication when sessionStorage.getItem or setItem throws', async () => {
	const cases = [
		{
			name: 'getItem throws SecurityError',
			day: '2026-12-29',
			storage: {
				getItem: () => { throw new Error('SecurityError'); },
				setItem: () => { throw new Error('SecurityError'); },
			},
		},
		{
			name: 'getItem returns null and setItem throws QuotaExceededError',
			day: '2026-12-30',
			storage: {
				getItem: () => null,
				setItem: () => { throw new Error('QuotaExceededError'); },
			},
		},
	];
	for (const tc of cases) {
		vi.stubGlobal('sessionStorage', tc.storage);
		const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 204 }));
		await expect(recordVisit('student-test', tc.day), tc.name).resolves.toBeNull();
		await expect(recordVisit('student-test', tc.day), tc.name).resolves.toBeNull();
		expect(fetchMock, tc.name).toHaveBeenCalledTimes(1);
		fetchMock.mockRestore();
	}
});
