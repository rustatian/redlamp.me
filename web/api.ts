import type { Game } from '../shared/leetcode';

export class ApiError extends Error {
	status: number;
	code: string;
	fields: Record<string, string> | undefined;

	constructor(status: number, code: string, message: string, fields?: Record<string, string>) {
		super(message);
		this.status = status;
		this.code = code;
		this.fields = fields;
	}
}

type Init = Omit<RequestInit, 'body'> & { body?: string | Blob };

// Sends a request to the notebook API. A text body is JSON.
export async function send(path: string, init: Init = {}): Promise<Response> {
	const headers = new Headers(init.headers);
	if (typeof init.body === 'string') headers.set('Content-Type', 'application/json');
	return fetch(`/leetcode/api${path}`, { ...init, headers, cache: 'no-store' });
}

export async function api<T>(path: string, init: Init = {}): Promise<T> {
	const response = await send(path, init);
	if (response.status === 204) return undefined as T;
	if (!response.ok) throw await apiError(response);
	return response.json();
}

export async function apiError(response: Response): Promise<ApiError> {
	const value = await response.json().catch(() => null);
	return new ApiError(response.status, value?.error?.code ?? 'request_failed', value?.error?.message ?? 'Запрос не выполнен. Попробуй снова.', value?.error?.fields);
}

export function message(error: unknown): string { return error instanceof Error ? error.message : 'Запрос не выполнен. Попробуй снова.'; }

const VISIT_PREFIX = 'leetcode:visit:';
const pendingVisits = new Map<string, Promise<Game | null>>();
const recordedVisitsFallback = new Set<string>();

// Records the student's daily UTC visit at most once per day per browser session.
// Returns the updated Game payload when the server records a new day, or null otherwise.
export function recordVisit(username: string, day = new Date().toISOString().slice(0, 10)): Promise<Game | null> {
	const key = `${VISIT_PREFIX}${username}`;
	const dedupe = `${key}:${day}`;
	if (recordedVisitsFallback.has(dedupe)) return Promise.resolve(null);
	try {
		if (sessionStorage.getItem(key) === day) return Promise.resolve(null);
	} catch {
		/* Fall back to in-memory deduplication. */
	}
	const active = pendingVisits.get(dedupe);
	if (active) return active;
	const request = api<Game | undefined>('/visit', { method: 'POST' })
		.then(game => {
			try { sessionStorage.setItem(key, day); } catch { recordedVisitsFallback.add(dedupe); }
			return game ?? null;
		})
		.catch(() => null)
		.finally(() => { pendingVisits.delete(dedupe); });
	pendingVisits.set(dedupe, request);
	return request;
}
