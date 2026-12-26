import { afterEach, expect, it, vi } from 'vitest';
import { isHolidaySeason, readHolidayMode } from './Holiday';

afterEach(() => {
	vi.unstubAllGlobals();
});

it.each([
	{ name: 'December 14 is outside holiday season', date: new Date(2026, 11, 14, 23, 59), expected: false },
	{ name: 'December 15 starts holiday season', date: new Date(2026, 11, 15, 0, 0), expected: true },
	{ name: 'December 26 is inside holiday season', date: new Date(2026, 11, 26, 12, 0), expected: true },
	{ name: 'December 31 is inside holiday season', date: new Date(2026, 11, 31, 23, 59), expected: true },
	{ name: 'January 1 is inside holiday season', date: new Date(2027, 0, 1, 0, 0), expected: true },
	{ name: 'January 15 ends holiday season', date: new Date(2027, 0, 15, 23, 59), expected: true },
	{ name: 'January 16 is outside holiday season', date: new Date(2027, 0, 16, 0, 0), expected: false },
	{ name: 'July 1 is outside holiday season', date: new Date(2026, 6, 1, 12, 0), expected: false },
])('isHolidaySeason: $name', ({ date, expected }) => {
	expect(isHolidaySeason(date)).toBe(expected);
});

it.each([
	{ name: 'defaults to on during holiday season when storage is unset', stored: null, parentMode: undefined, date: new Date(2026, 11, 26), expected: 'on' },
	{ name: 'defaults to off outside holiday season when storage is unset', stored: null, parentMode: undefined, date: new Date(2026, 6, 1), expected: 'off' },
	{ name: 'honors explicit on outside holiday season', stored: 'on', parentMode: 'off', date: new Date(2026, 6, 1), expected: 'on' },
	{ name: 'honors explicit off inside holiday season', stored: 'off', parentMode: 'on', date: new Date(2026, 11, 26), expected: 'off' },
	{ name: 'inherits parent frame holiday dataset when storage is unset', stored: null, parentMode: 'on', date: new Date(2026, 6, 1), expected: 'on' },
	{ name: 'falls back to seasonal default when storage has an invalid value', stored: 'invalid', parentMode: undefined, date: new Date(2026, 6, 1), expected: 'off' },
])('readHolidayMode: $name', ({ stored, parentMode, date, expected }) => {
	vi.stubGlobal('localStorage', { getItem: () => stored });
	const win = {} as { parent: unknown };
	win.parent = parentMode === undefined ? win : { document: { documentElement: { dataset: { holiday: parentMode } } } };
	vi.stubGlobal('window', win);
	expect(readHolidayMode(date)).toBe(expected);
});
