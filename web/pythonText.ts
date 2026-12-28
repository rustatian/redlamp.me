export interface Diagnostic { line: number; column: number; code?: string | null; message: string }
export interface RunResult { ok: boolean | null; output: string; stdout: string; error: { message: string; line: number | null } | null; ms: number; timeout?: true }

const ruffTexts: Record<string, string> = { F821: 'неизвестное имя {}', F841: 'переменная {} не используется', F401: 'импорт {} не используется', F811: 'имя {} определено повторно' };

function extractBackticked(message: string): string | null {
	let pos = 0;
	while (pos < message.length) {
		const start = message.indexOf('`', pos);
		if (start < 0) return null;
		const end = message.indexOf('`', start + 1);
		if (end < 0) return null;
		if (end > start + 1) return message.slice(start, end + 1);
		pos = end;
	}
	return null;
}

// A null code is a syntax error from compile().
export function diagnosticText(line: number, code: string | null, message: string): string {
	const name = extractBackticked(message), text = code && ruffTexts[code];
	return `Строка ${line}: ${text && name ? `${text.replace('{}', name)}.` : code ? `замечание Ruff ${code}. ${message}` : `ошибка синтаксиса. ${message}`}`;
}
