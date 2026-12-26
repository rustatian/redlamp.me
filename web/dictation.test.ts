import { afterEach, expect, it, vi } from 'vitest';
import { audioContentType, recordingMime } from './Dictation';

afterEach(() => {
	vi.unstubAllGlobals();
});

it.each([
	{ name: 'prefers webm opus when all are supported', supported: ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/aac'], expected: 'audio/webm;codecs=opus' },
	{ name: 'falls back to plain webm', supported: ['audio/webm', 'audio/mp4', 'audio/aac'], expected: 'audio/webm' },
	{ name: 'selects mp4 on Safari without webm', supported: ['audio/mp4', 'audio/aac'], expected: 'audio/mp4' },
	{ name: 'selects aac when only aac is supported', supported: ['audio/aac'], expected: 'audio/aac' },
	{ name: 'returns null when no supported MIME matches', supported: ['audio/ogg'], expected: null },
])('recordingMime: $name', ({ supported, expected }) => {
	const probed: string[] = [];
	vi.stubGlobal('MediaRecorder', {
		isTypeSupported(type: string) {
			probed.push(type);
			return supported.includes(type);
		},
	});
	expect(recordingMime()).toBe(expected);
	if (expected === null) {
		expect(probed).toEqual(['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/aac']);
	}
});

it('recordingMime returns null when MediaRecorder is absent', () => {
	vi.stubGlobal('MediaRecorder', undefined);
	expect(recordingMime()).toBeNull();
});

it.each([
	{ name: 'strips opus codec from webm', mime: 'audio/webm;codecs=opus', fallback: 'audio/webm;codecs=opus', expected: 'audio/webm' },
	{ name: 'strips codec parameters with spaces and quotes from mp4', mime: 'audio/mp4; codecs="mp4a.40.2"', fallback: 'audio/mp4', expected: 'audio/mp4' },
	{ name: 'lowercases aac media type', mime: 'AUDIO/AAC;codecs=mp4a.40.2', fallback: 'audio/aac', expected: 'audio/aac' },
	{ name: 'uses fallback MIME when blob type is empty', mime: '', fallback: 'audio/mp4;codecs=mp4a.40.2', expected: 'audio/mp4' },
	{ name: 'defaults to audio/webm when both inputs are empty', mime: '', fallback: '', expected: 'audio/webm' },
])('audioContentType: $name', ({ mime, fallback, expected }) => {
	expect(audioContentType(mime, fallback)).toBe(expected);
});
