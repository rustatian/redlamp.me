import { AudioTranscriptionConfigMode, type GoogleGenAI } from '@google/genai';
import type { Hono } from 'hono';
import type { AppEnv } from '../context.ts';
import { HttpError, invalidInput, requireRole } from '../errors.ts';
import { parseMediaType, readBodyBytes } from '../http.ts';
import { methodNotAllowed } from '../routes/problems.ts';

export const MAX_DICTATION_BYTES = 2 * 1024 * 1024;
export const DICTATION_MODEL = 'gemini-3.5-transcribe';
const DICTATION_TIMEOUT_MS = 30_000;

function dictationUnavailable(): HttpError {
	return new HttpError(
		503,
		'dictation_unavailable',
		'Распознавание речи сейчас недоступно. Попробуй позже.',
	);
}

/** Transcribe audio/webm speech via Vertex AI gemini-3.5-transcribe with Russian hints and custom vocabulary. */
async function transcribeAudio(
	ai: GoogleGenAI,
	mimeType: string,
	audio: Uint8Array,
	vocabulary: readonly string[],
	requestSignal?: AbortSignal,
): Promise<string> {
	const timeoutSignal = AbortSignal.timeout(DICTATION_TIMEOUT_MS);
	const abortSignal = requestSignal ? AbortSignal.any([requestSignal, timeoutSignal]) : timeoutSignal;
	const base64Audio = Buffer.from(audio.buffer, audio.byteOffset, audio.byteLength).toString('base64');

	const response = await ai.models.generateContent({
		model: DICTATION_MODEL,
		contents: [
			{
				role: 'user',
				parts: [
					{
						inlineData: {
							mimeType,
							data: base64Audio,
						},
					},
				],
			},
		],
		config: {
			abortSignal,
			audioTranscriptionConfig: {
				mode: AudioTranscriptionConfigMode.SMART,
				languageCodes: ['ru-RU'],
				customVocabulary: [...vocabulary],
			},
		},
	});
	return (response.text ?? '').trim();
}

/** Register student-only speech dictation endpoint accepting audio/webm up to 2 MiB. */
export function registerDictationRoutes(api: Hono<AppEnv>): void {
	api.post('/dictation', async c => {
		const ctx = c.get('ctx');
		const user = c.get('user');
		requireRole(user, 'student');

		const mediaType = parseMediaType(c.req.header('content-type') ?? null);
		if (mediaType !== 'audio/webm') {
			throw invalidInput('Проверь поля запроса.');
		}
		const audio = await readBodyBytes(c.req.raw, MAX_DICTATION_BYTES);
		if (audio.byteLength === 0) {
			throw invalidInput('Проверь поля запроса.');
		}
		if (!ctx.ai) {
			throw dictationUnavailable();
		}

		try {
			const text = await transcribeAudio(
				ctx.ai,
				mediaType,
				audio,
				ctx.content.dictationVocabulary,
				c.req.raw.signal,
			);
			return c.json({ text }, 200);
		} catch (err) {
			if (c.req.raw.signal.aborted) {
				throw err;
			}
			console.error(
				JSON.stringify({
					severity: 'ERROR',
					message: 'dictation failed',
					err: err instanceof Error ? err.message : String(err),
				}),
			);
			throw dictationUnavailable();
		}
	});
	api.all('/dictation', methodNotAllowed(['POST']));
}
