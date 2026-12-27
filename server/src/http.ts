import type { Context } from 'hono';
import type { Page } from '../../shared/leetcode.ts';
import { conflict, HttpError, invalidInput } from './errors.ts';

export const MAX_SAFE_INTEGER = Number.MAX_SAFE_INTEGER;
export const DEFAULT_MAX_JSON_BYTES = 32_768;

function isHexChar(code: number): boolean {
	return (code >= 48 && code <= 57) || (code >= 97 && code <= 102) || (code >= 65 && code <= 70);
}

function isLowerHexChar(code: number): boolean {
	return (code >= 48 && code <= 57) || (code >= 97 && code <= 102);
}

function isAsciiDigit(code: number): boolean {
	return code >= 48 && code <= 57;
}

/** Return true when value is a 36-character hyphenated UUID (case-insensitive hex). */
export function isUuid(value: string): boolean {
	if (value.length !== 36) return false;
	for (let i = 0; i < 36; i++) {
		const code = value.charCodeAt(i);
		if (i === 8 || i === 13 || i === 18 || i === 23) {
			if (code !== 45) return false;
		} else if (!isHexChar(code)) {
			return false;
		}
	}
	return true;
}

/** Return true when value is a 64-character lowercase hexadecimal digest. */
export function isHex64(value: string): boolean {
	if (value.length !== 64) return false;
	for (let i = 0; i < 64; i++) {
		if (!isLowerHexChar(value.charCodeAt(i))) return false;
	}
	return true;
}

export function assertUuid(value: string): string {
	if (!isUuid(value)) {
		throw invalidInput('Неверный идентификатор записи.');
	}
	return value;
}

/** Return true when value is a valid YYYY-MM-DD calendar date. */
export function isCalendarDate(value: string): boolean {
	if (value.length !== 10 || value.charCodeAt(4) !== 45 || value.charCodeAt(7) !== 45) {
		return false;
	}
	for (let i = 0; i < 10; i++) {
		if (i === 4 || i === 7) continue;
		if (!isAsciiDigit(value.charCodeAt(i))) return false;
	}
	const year = Number(value.slice(0, 4));
	const month = Number(value.slice(5, 7));
	const day = Number(value.slice(8, 10));
	if (month < 1 || month > 12 || day < 1 || day > 31) return false;
	const dt = new Date(Date.UTC(year, month - 1, day));
	return dt.getUTCFullYear() === year && dt.getUTCMonth() === month - 1 && dt.getUTCDate() === day;
}

export function assertCalendarDate(value: string | null): string | null {
	if (value === null) return null;
	if (!isCalendarDate(value)) {
		throw invalidInput('Укажите правильную дату.');
	}
	return value;
}

/** Return value formatted as UTC ISO-8601 with milliseconds (`2026-10-07T12:34:56.789Z`). */
export function formatTs(value: Date | string): string {
	const d = typeof value === 'string' ? new Date(value) : value;
	return d.toISOString();
}

/** Return value formatted as `YYYY-MM-DD` in UTC. */
export function formatDate(value: Date | string): string {
	if (typeof value === 'string') {
		if (value.length >= 10 && isCalendarDate(value.slice(0, 10))) {
			return value.slice(0, 10);
		}
		return new Date(value).toISOString().slice(0, 10);
	}
	return value.toISOString().slice(0, 10);
}

export function formatDatePtr(value: Date | string | null | undefined): string | null {
	if (value === null || value === undefined) return null;
	return formatDate(value);
}

/** Truncate a UTF-16 string to at most max code units, matching Go head(). */
export function truncateUtf16(value: string, max: number): { text: string; truncated: boolean } {
	if (value.length <= max) {
		return { text: value, truncated: false };
	}
	const slice = value.slice(0, max);
	const lastCode = slice.charCodeAt(slice.length - 1);
	if (lastCode >= 0xd800 && lastCode <= 0xdbff) {
		return { text: `${slice.slice(0, -1)}\uFFFD`, truncated: true };
	}
	return { text: slice, truncated: true };
}

export function cutPreview(value: string, max = 2000): string {
	const { text, truncated } = truncateUtf16(value, max);
	return truncated ? `${text}…` : text;
}

/** Read raw request bytes up to maxBytes, throwing 413 too_large when exceeded. */
export async function readBodyBytes(req: Request, maxBytes: number): Promise<Uint8Array> {
	const tooLarge = () => new HttpError(413, 'too_large', 'Файл или запрос слишком большой.');
	const rawLen = req.headers.get('content-length');
	if (rawLen !== null) {
		const trimmed = rawLen.trim();
		if (trimmed.length > 0 && isAllDigits(trimmed)) {
			const parsed = Number(trimmed);
			if (parsed > maxBytes) throw tooLarge();
		}
	}
	const body = req.body;
	if (!body) return new Uint8Array(0);
	const reader = body.getReader();
	const chunks: Uint8Array[] = [];
	let total = 0;
	try {
		while (true) {
			const { done, value } = await reader.read();
			if (done) break;
			total += value.byteLength;
			if (total > maxBytes) {
				await reader.cancel();
				throw tooLarge();
			}
			chunks.push(value);
		}
	} finally {
		reader.releaseLock();
	}
	const out = new Uint8Array(total);
	let offset = 0;
	for (const chunk of chunks) {
		out.set(chunk, offset);
		offset += chunk.byteLength;
	}
	return out;
}

function isAllDigits(value: string): boolean {
	for (let i = 0; i < value.length; i++) {
		if (!isAsciiDigit(value.charCodeAt(i))) return false;
	}
	return value.length > 0;
}

/** Parse media type before `;`, lowercased and trimmed. */
export function parseMediaType(header: string | null): string {
	if (!header) return '';
	const semi = header.indexOf(';');
	const media = semi >= 0 ? header.slice(0, semi) : header;
	return media.trim().toLowerCase();
}

/** Read and decode a JSON request body with strict Content-Type and byte cap checks. */
export async function readJsonBody(c: Context, maxBytes = DEFAULT_MAX_JSON_BYTES): Promise<unknown> {
	if (parseMediaType(c.req.header('content-type') ?? null) !== 'application/json') {
		throw invalidInput('Отправьте запрос в формате JSON.');
	}
	const raw = await readBodyBytes(c.req.raw, maxBytes);
	let decodedText: string;
	try {
		decodedText = new TextDecoder('utf-8', { fatal: true }).decode(raw);
	} catch {
		throw invalidInput('Неверный JSON в запросе.');
	}
	try {
		return JSON.parse(decodedText) as unknown;
	} catch {
		throw invalidInput('Неверный JSON в запросе.');
	}
}

export function parseQueryInteger(
	query: URLSearchParams,
	name: string,
	fallback: number,
	min: number,
	max: number,
): number {
	const raw = query.get(name);
	if (raw === null) return fallback;
	if (raw.length === 0) throw invalidInput('Проверьте числовые поля.');
	const start = raw.charCodeAt(0) === 45 ? 1 : 0;
	if (start >= raw.length) throw invalidInput('Проверьте числовые поля.');
	for (let i = start; i < raw.length; i++) {
		if (!isAsciiDigit(raw.charCodeAt(i))) {
			throw invalidInput('Проверьте числовые поля.');
		}
	}
	const n = Number(raw);
	if (!Number.isSafeInteger(n) || n < min || n > max) {
		throw invalidInput('Проверьте числовые поля.');
	}
	return n;
}

export function parsePagination(query: URLSearchParams): { limit: number; offset: number } {
	const limit = parseQueryInteger(query, 'limit', 50, 1, 50);
	const offset = parseQueryInteger(query, 'offset', 0, 0, MAX_SAFE_INTEGER);
	return { limit, offset };
}

export function makePage<T>(items: T[], limit: number, offset: number): Page<T> {
	if (items.length > limit) {
		return { items: items.slice(0, limit), nextOffset: offset + limit };
	}
	return { items, nextOffset: null };
}

export function assertRowChanged(rowCount: number | null): void {
	if (!rowCount || rowCount === 0) {
		throw conflict();
	}
}

/** Normalize text for case-insensitive search (Unicode NFC + lowercase). */
export function normalizeSearchText(value: string): string {
	return value.normalize('NFC').toLowerCase();
}
