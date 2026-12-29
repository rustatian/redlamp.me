import { describe, expect, it } from 'vitest';
import { addCalendarDays, formatDayMonth, isCalendarDate, localDate } from './dates.ts';

describe('shared/dates', () => {
	it.each([
		{ input: '2026-01-01', valid: true },
		{ input: '2028-02-29', valid: true },
		{ input: '2026-02-29', valid: false },
		{ input: '2026-04-31', valid: false },
		{ input: '2026-13-01', valid: false },
		{ input: '2026-00-10', valid: false },
		{ input: '2026-1-01', valid: false },
		{ input: '2026/01/01', valid: false },
		{ input: '2026-01-01T00:00:00Z', valid: false },
		{ input: '', valid: false },
		{ input: null, valid: false },
		{ input: 20260101, valid: false },
	])('isCalendarDate($input) === $valid', ({ input, valid }) => {
		expect(isCalendarDate(input)).toBe(valid);
	});

	it.each([
		{ date: '2026-01-31', days: 1, want: '2026-02-01' },
		{ date: '2028-02-28', days: 1, want: '2028-02-29' },
		{ date: '2026-12-29', days: 7, want: '2027-01-05' },
		{ date: '2026-03-01', days: -1, want: '2026-02-28' },
	])('addCalendarDays($date, $days) === $want', ({ date, days, want }) => {
		expect(addCalendarDays(date, days)).toBe(want);
	});

	it('throws RangeError on invalid date in addCalendarDays', () => {
		expect(() => addCalendarDays('2026-02-29', 1)).toThrow(RangeError);
	});

	it('formats DD.MM with formatDayMonth and produces a valid calendar date from localDate', () => {
		expect(formatDayMonth('2026-10-05')).toBe('05.10');
		expect(formatDayMonth('2026-01-31')).toBe('31.01');
		expect(isCalendarDate(localDate())).toBe(true);
	});
});
