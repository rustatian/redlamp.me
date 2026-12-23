import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { clearPolenoRecoveryIfOwned, polenoRecoveryKey, readPolenoRecovery, writePolenoRecovery } from './Poleno';

function createStorage() {
	const store = new Map<string, string>();
	return {
		getItem: (key: string) => store.get(key) ?? null,
		setItem: (key: string, value: string) => { store.set(key, value); },
		removeItem: (key: string) => { store.delete(key); },
	};
}

let storage: ReturnType<typeof createStorage>;

beforeEach(() => {
	storage = createStorage();
	vi.stubGlobal('sessionStorage', storage);
});

afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

it('builds user-scoped recovery keys under leetcode:draft:<username>:', () => {
	const key = polenoRecoveryKey('student-1', 'ro26-1a');
	expect(key).toBe('leetcode:draft:student-1:poleno:ro26-1a');
	expect(key.startsWith('leetcode:draft:student-1:')).toBe(true);
	expect(polenoRecoveryKey('student-2', 'ro26-1a')).not.toBe(key);
	expect(polenoRecoveryKey('student-1', 'ro26-1b')).not.toBe(key);
});

it.each([
	{ name: 'missing entry', raw: null, serverCode: 'server', want: null, keep: false },
	{ name: 'corrupt JSON', raw: '{not-json', serverCode: 'server', want: null, keep: true },
	{ name: 'missing base field', raw: JSON.stringify({ code: 'draft', token: 't1' }), serverCode: 'server', want: null, keep: true },
	{ name: 'missing token field', raw: JSON.stringify({ code: 'draft', base: 'server' }), serverCode: 'server', want: null, keep: true },
	{ name: 'non-string code field', raw: JSON.stringify({ code: 123, base: 'server', token: 't1' }), serverCode: 'server', want: null, keep: true },
	{ name: 'array payload', raw: JSON.stringify(['draft', 'server', 't1']), serverCode: 'server', want: null, keep: true },
	{ name: 'equal code clears storage', raw: JSON.stringify({ code: 'server', base: 'old', token: 't1' }), serverCode: 'server', want: null, keep: false },
	{ name: 'matching base restores draft', raw: JSON.stringify({ code: 'draft', base: 'server', token: 't1' }), serverCode: 'server', want: { kind: 'restored', code: 'draft' }, keep: true },
	{ name: 'mismatched base marks draft stale', raw: JSON.stringify({ code: 'draft', base: 'old', token: 't1' }), serverCode: 'server', want: { kind: 'stale', code: 'draft' }, keep: true },
])('readPolenoRecovery: $name', ({ raw, serverCode, want, keep }) => {
	const key = polenoRecoveryKey('alice', 'ro26-1a');
	if (raw !== null) storage.setItem(key, raw);
	expect(readPolenoRecovery(key, serverCode)).toEqual(want);
	expect(storage.getItem(key) !== null).toBe(keep);
});

it('readPolenoRecovery returns null when storage throws', () => {
	vi.stubGlobal('sessionStorage', {
		getItem: () => { throw new Error('denied'); },
		setItem: () => {},
		removeItem: () => {},
	});
	expect(readPolenoRecovery(polenoRecoveryKey('alice', 'ro26-1a'), 'server')).toBeNull();
});

it('writePolenoRecovery stores code, base, and token as JSON', () => {
	const key = polenoRecoveryKey('alice', 'ro26-1a');
	writePolenoRecovery(key, 'draft', 'server', 'tok-1');
	expect(JSON.parse(storage.getItem(key)!)).toEqual({ code: 'draft', base: 'server', token: 'tok-1' });
});

it('writePolenoRecovery ignores storage write errors', () => {
	vi.stubGlobal('sessionStorage', {
		getItem: () => null,
		setItem: () => { throw new Error('quota'); },
		removeItem: () => {},
	});
	expect(() => writePolenoRecovery(polenoRecoveryKey('alice', 'ro26-1a'), 'draft', 'server', 'tok-1')).not.toThrow();
});

it.each([
	{ name: 'matching token clears entry', raw: JSON.stringify({ code: 'draft', base: 'server', token: 'tok-1' }), token: 'tok-1', keep: false },
	{ name: 'foreign token preserves entry', raw: JSON.stringify({ code: 'draft', base: 'server', token: 'tok-2' }), token: 'tok-1', keep: true },
	{ name: 'corrupt entry is preserved', raw: '{bad', token: 'tok-1', keep: true },
	{ name: 'missing entry is a no-op', raw: null, token: 'tok-1', keep: false },
])('clearPolenoRecoveryIfOwned: $name', ({ raw, token, keep }) => {
	const key = polenoRecoveryKey('alice', 'ro26-1a');
	if (raw !== null) storage.setItem(key, raw);
	clearPolenoRecoveryIfOwned(key, token);
	expect(storage.getItem(key) !== null).toBe(keep);
	if (keep) expect(storage.getItem(key)).toBe(raw);
});
