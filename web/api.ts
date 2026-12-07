export class ApiError extends Error {
	constructor(public status: number, public code: string, message: string, public fields?: Record<string, string>) { super(message); }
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
	return response.json().catch(() => null);
}

export async function apiError(response: Response): Promise<ApiError> {
	const value = await response.json().catch(() => null);
	return new ApiError(response.status, value?.error?.code ?? 'request_failed', value?.error?.message ?? 'Запрос не выполнен. Попробуйте снова.', value?.error?.fields);
}

export function message(error: unknown): string { return error instanceof Error ? error.message : 'Запрос не выполнен. Попробуйте снова.'; }
