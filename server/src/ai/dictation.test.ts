import { AudioTranscriptionConfigMode, type GoogleGenAI } from '@google/genai';
import { Hono } from 'hono';
import { describe, expect, it, vi } from 'vitest';
import type { Role, SessionUser } from '../../../shared/leetcode.ts';
import type { AppContext, AppEnv, ContentStore, DbPool, RunnerClient } from '../context.ts';
import { HttpError } from '../errors.ts';
import { DICTATION_MODEL, MAX_DICTATION_BYTES, registerDictationRoutes } from './dictation.ts';

function makeApp(ctx: AppContext, role: Role = 'student') {
	const app = new Hono<AppEnv>();
	app.onError((err, c) => {
		if (err instanceof HttpError) {
			if (err.allow) c.header('Allow', err.allow);
			return c.json({ error: { code: err.code, message: err.message } }, err.status as 400);
		}
		return c.json({ error: { code: 'unavailable', message: 'error' } }, 503);
	});
	const user: SessionUser = { role, username: role === 'parent' ? 'dad' : 'kid' };
	app.use('*', async (c, next) => {
		c.set('ctx', ctx);
		c.set('user', user);
		await next();
	});
	registerDictationRoutes(app);
	return app;
}

function makeCtx(ai: GoogleGenAI | null): AppContext {
	const content = {
		dictationVocabulary: ['LeetCode', 'heapq', 'Two Pointers'],
	} as unknown as ContentStore;
	return {
		db: {} as DbPool,
		content,
		runner: {} as RunnerClient,
		origin: 'http://localhost',
		cookieName: 'sid',
		accounts: null,
		logins: { allow: () => true },
		leetcode: null,
		ai,
		activeTutorTasks: new Set(),
		tutorLocks: new Set(),
		thinkingEveryMs: 10_000,
		now: () => new Date('2026-10-09T10:00:00.000Z'),
		randomInt: () => 0,
	};
}

describe('dictation route', () => {
	it.each([
		{ name: 'parent role rejected', role: 'parent' as const, contentType: 'audio/webm', body: new Uint8Array([1, 2, 3]), wantStatus: 403, wantCode: 'forbidden' },
		{ name: 'empty audio rejected', role: 'student' as const, contentType: 'audio/webm', body: new Uint8Array(0), wantStatus: 400, wantCode: 'invalid_input' },
		{ name: 'audio/mp4 rejected', role: 'student' as const, contentType: 'audio/mp4', body: new Uint8Array([1, 2, 3]), wantStatus: 400, wantCode: 'invalid_input' },
		{ name: 'application/json rejected', role: 'student' as const, contentType: 'application/json', body: new TextEncoder().encode('{}'), wantStatus: 400, wantCode: 'invalid_input' },
		{ name: 'above 2 MiB rejected', role: 'student' as const, contentType: 'audio/webm', body: new Uint8Array(MAX_DICTATION_BYTES + 1), wantStatus: 413, wantCode: 'too_large' },
	])('rejects invalid request: $name', async ({ role, contentType, body, wantStatus, wantCode }) => {
		const generateContent = vi.fn();
		const ai = { models: { generateContent } } as unknown as GoogleGenAI;
		const app = makeApp(makeCtx(ai), role);
		const res = await app.request('/dictation', {
			method: 'POST',
			headers: { 'Content-Type': contentType },
			body,
		});
		expect(res.status).toBe(wantStatus);
		expect(await res.json()).toMatchObject({ error: { code: wantCode } });
		expect(generateContent).not.toHaveBeenCalled();
	});

	it('transcribes audio/webm;codecs=opus via gemini-3.5-transcribe with SMART mode and customVocabulary', async () => {
		const generateContent = vi.fn(async () => ({ text: '  Используем Two Pointers.  ' }));
		const ai = { models: { generateContent } } as unknown as GoogleGenAI;
		const app = makeApp(makeCtx(ai), 'student');
		const sample = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 1, 2, 3]);

		const res = await app.request('/dictation', {
			method: 'POST',
			headers: { 'Content-Type': 'audio/webm;codecs=opus' },
			body: sample,
		});
		expect(res.status).toBe(200);
		expect(await res.json()).toEqual({ text: 'Используем Two Pointers.' });
		expect(generateContent).toHaveBeenCalledWith({
			model: DICTATION_MODEL,
			contents: [
				{
					role: 'user',
					parts: [{ inlineData: { mimeType: 'audio/webm', data: Buffer.from(sample).toString('base64') } }],
				},
			],
			config: {
				abortSignal: expect.any(AbortSignal),
				audioTranscriptionConfig: {
					mode: AudioTranscriptionConfigMode.SMART,
					languageCodes: ['ru-RU'],
					customVocabulary: ['LeetCode', 'heapq', 'Two Pointers'],
				},
			},
		});
	});

	it('returns 503 dictation_unavailable when AI client is null or upstream fails', async () => {
		const missingApp = makeApp(makeCtx(null), 'student');
		const missingRes = await missingApp.request('/dictation', {
			method: 'POST',
			headers: { 'Content-Type': 'audio/webm' },
			body: new Uint8Array([1, 2, 3]),
		});
		expect(missingRes.status).toBe(503);
		expect(await missingRes.json()).toEqual({
			error: {
				code: 'dictation_unavailable',
				message: 'Распознавание речи сейчас недоступно. Попробуй позже.',
			},
		});

		const failingAi = {
			models: {
				generateContent: vi.fn(async () => {
					throw new Error('upstream 503');
				}),
			},
		} as unknown as GoogleGenAI;
		const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
		try {
			const failApp = makeApp(makeCtx(failingAi), 'student');
			const failRes = await failApp.request('/dictation', {
				method: 'POST',
				headers: { 'Content-Type': 'audio/webm' },
				body: new Uint8Array([1, 2, 3]),
			});
			expect(failRes.status).toBe(503);
			expect(await failRes.json()).toMatchObject({ error: { code: 'dictation_unavailable' } });
			expect(errSpy).toHaveBeenCalledTimes(1);
			expect(errSpy.mock.calls[0]).toHaveLength(1);
			const line = String(errSpy.mock.calls[0][0]);
			expect(line).not.toContain('\n');
			expect(JSON.parse(line)).toEqual({
				severity: 'ERROR',
				message: 'dictation failed',
				err: 'upstream 503',
			});
		} finally {
			errSpy.mockRestore();
		}
	});

	it('enforces 405 method allowlist on /dictation and propagates caller aborts', async () => {
		const ac = new AbortController();
		const abortErr = new Error('client closed');
		const abortAi = {
			models: {
				generateContent: vi.fn(async () => {
					ac.abort(abortErr);
					throw abortErr;
				}),
			},
		} as unknown as GoogleGenAI;
		const app = makeApp(makeCtx(abortAi), 'student');

		const getRes = await app.request('/dictation', { method: 'GET' });
		expect(getRes.status).toBe(405);
		expect(getRes.headers.get('allow')).toBe('POST');

		const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
		try {
			const abortReq = new Request('http://localhost/dictation', {
				method: 'POST',
				headers: { 'Content-Type': 'audio/webm' },
				body: new Uint8Array([1, 2, 3]),
				signal: ac.signal,
			});
			const res = await app.fetch(abortReq);
			expect(res.status).toBe(503);
			expect(errSpy).not.toHaveBeenCalled();
		} finally {
			errSpy.mockRestore();
		}
	});
});
