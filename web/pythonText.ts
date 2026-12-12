export interface Diagnostic { line: number; column: number; message: string }
export interface RunResult { ok: boolean | null; output: string; stdout: string; error: { message: string; line: number | null } | null; ms: number; timeout?: true }

const ruffTexts: Record<string, string> = { F821: 'неизвестное имя {}', F841: 'переменная {} не используется', F401: 'импорт {} не используется', F811: 'имя {} определено повторно' };

// A null code is a syntax error from compile().
export function diagnosticText(line: number, code: string | null, message: string): string {
	const name = /`[^`]+`/.exec(message)?.[0], text = code && ruffTexts[code];
	return `Строка ${line}: ${text && name ? `${text.replace('{}', name)}.` : code ? `замечание Ruff ${code}. ${message}` : `ошибка синтаксиса. ${message}`}`;
}
