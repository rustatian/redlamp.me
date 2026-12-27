import type { Role, SessionUser } from '../../shared/leetcode.ts';

export class HttpError extends Error {
	readonly status: number;
	readonly code: string;
	readonly fields?: Record<string, string>;
	readonly allow?: string;

	constructor(
		status: number,
		code: string,
		message: string,
		fields?: Record<string, string>,
		allow?: string,
	) {
		super(message);
		this.name = 'HttpError';
		this.status = status;
		this.code = code;
		if (fields && Object.keys(fields).length > 0) {
			this.fields = fields;
		}
		if (allow) {
			this.allow = allow;
		}
	}
}

export function methodNotAllowedError(allowed: readonly string[]): HttpError {
	return new HttpError(405, 'method_not_allowed', 'Этот метод недоступен.', undefined, allowed.join(', '));
}

export function invalidInput(message = 'Проверьте поля запроса.', fields?: Record<string, string>): HttpError {
	return new HttpError(400, 'invalid_input', message, fields);
}

export function notFound(message = 'Запись не найдена.'): HttpError {
	return new HttpError(404, 'not_found', message);
}

export function conflict(code = 'conflict', message = 'Эта запись изменилась. Обновите страницу и повторите.'): HttpError {
	return new HttpError(409, code, message);
}

export function requireRole(user: SessionUser, role: Role): void {
	if (user.role !== role) {
		throw new HttpError(403, 'forbidden', 'Это действие недоступно для этого аккаунта.');
	}
}
