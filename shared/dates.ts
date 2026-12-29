function isAsciiDigit(code: number): boolean {
	return code >= 48 && code <= 57;
}

/** Return true when value is a valid YYYY-MM-DD calendar date. */
export function isCalendarDate(value: unknown): value is string {
	if (typeof value !== 'string' || value.length !== 10 || value.charCodeAt(4) !== 45 || value.charCodeAt(7) !== 45) {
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
	const date = new Date(Date.UTC(year, month - 1, day));
	return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function addCalendarDays(date: string, days: number): string {
	if (!isCalendarDate(date)) throw new RangeError('Invalid calendar date.');
	const year = Number(date.slice(0, 4));
	const month = Number(date.slice(5, 7));
	const day = Number(date.slice(8, 10));
	const value = new Date(Date.UTC(year, month - 1, day + days));
	return value.toISOString().slice(0, 10);
}

export function localDate(): string {
	const now = new Date();
	return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

/** Format a YYYY-MM-DD calendar date as DD.MM. */
export function formatDayMonth(date: string): string {
	return `${date.slice(8, 10)}.${date.slice(5, 7)}`;
}
