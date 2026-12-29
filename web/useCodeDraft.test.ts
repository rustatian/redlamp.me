import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { readAttemptRecovery } from './useAttemptDraft';
import {
	claimCodeEditor,
	clearCodeRecoveryIfOwned,
	codeRecoveryKey,
	isCodeEditorSuperseded,
	readCodeRecovery,
	releaseCodeEditor,
	writeCodeRecovery,
} from './useCodeDraft';

function createStorage() {
	const store = new Map<string, string>();
	return {
		getItem: (key: string) => store.get(key) ?? null,
		setItem: (key: string, value: string) => {
			store.set(key, value);
		},
		removeItem: (key: string) => {
			store.delete(key);
		},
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
	const key = codeRecoveryKey('student-1', 'poleno', 'ro26-1a');
	expect(key).toBe('leetcode:draft:student-1:poleno:ro26-1a');
	expect(key.startsWith('leetcode:draft:student-1:')).toBe(true);
	expect(codeRecoveryKey('student-2', 'poleno', 'ro26-1a')).not.toBe(key);
	expect(codeRecoveryKey('student-1', 'poleno', 'ro26-1b')).not.toBe(key);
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
])('readCodeRecovery: $name', ({ raw, serverCode, want, keep }) => {
	const key = codeRecoveryKey('alice', 'poleno', 'ro26-1a');
	if (raw !== null) storage.setItem(key, raw);
	expect(readCodeRecovery(key, serverCode)).toEqual(want);
	expect(storage.getItem(key) !== null).toBe(keep);
});

it('readCodeRecovery returns null when storage throws', () => {
	vi.stubGlobal('sessionStorage', {
		getItem: () => {
			throw new Error('denied');
		},
		setItem: () => {},
		removeItem: () => {},
	});
	expect(readCodeRecovery(codeRecoveryKey('alice', 'poleno', 'ro26-1a'), 'server')).toBeNull();
});

it('writeCodeRecovery stores code, base, and token as JSON', () => {
	const key = codeRecoveryKey('alice', 'poleno', 'ro26-1a');
	writeCodeRecovery(key, 'draft', 'server', 'tok-1');
	const raw = storage.getItem(key);
	if (raw === null) throw new Error('expected recovery item');
	expect(JSON.parse(raw)).toEqual({ code: 'draft', base: 'server', token: 'tok-1' });
});

it('writeCodeRecovery ignores storage write errors', () => {
	vi.stubGlobal('sessionStorage', {
		getItem: () => null,
		setItem: () => {
			throw new Error('quota');
		},
		removeItem: () => {},
	});
	expect(() => writeCodeRecovery(codeRecoveryKey('alice', 'poleno', 'ro26-1a'), 'draft', 'server', 'tok-1')).not.toThrow();
});

it.each([
	{ name: 'matching token clears entry', raw: JSON.stringify({ code: 'draft', base: 'server', token: 'tok-1' }), token: 'tok-1', keep: false },
	{ name: 'foreign token preserves entry', raw: JSON.stringify({ code: 'draft', base: 'server', token: 'tok-2' }), token: 'tok-1', keep: true },
	{ name: 'corrupt entry is preserved', raw: '{bad', token: 'tok-1', keep: true },
	{ name: 'missing entry is a no-op', raw: null, token: 'tok-1', keep: false },
])('clearCodeRecoveryIfOwned: $name', ({ raw, token, keep }) => {
	const key = codeRecoveryKey('alice', 'poleno', 'ro26-1a');
	if (raw !== null) storage.setItem(key, raw);
	clearCodeRecoveryIfOwned(key, token);
	expect(storage.getItem(key) !== null).toBe(keep);
	if (keep) expect(storage.getItem(key)).toBe(raw);
});

it.each([
	{
		name: 'active owner is not superseded',
		run: (key: string) => {
			const c1 = new AbortController();
			claimCodeEditor(key, 'tok-1', () => c1.abort());
			return { firstAborted: c1.signal.aborted, firstSuperseded: isCodeEditorSuperseded(key, 'tok-1', c1.signal) };
		},
		want: { firstAborted: false, firstSuperseded: false },
	},
	{
		name: 'newer editor aborts and supersedes previous editor',
		run: (key: string) => {
			const c1 = new AbortController();
			const c2 = new AbortController();
			claimCodeEditor(key, 'tok-1', () => c1.abort());
			claimCodeEditor(key, 'tok-2', () => c2.abort());
			return {
				firstAborted: c1.signal.aborted,
				firstSuperseded: isCodeEditorSuperseded(key, 'tok-1', c1.signal),
				secondSuperseded: isCodeEditorSuperseded(key, 'tok-2', c2.signal),
			};
		},
		want: { firstAborted: true, firstSuperseded: true, secondSuperseded: false },
	},
	{
		name: 'superseded persists after newer editor releases cleanly',
		run: (key: string) => {
			const c1 = new AbortController();
			const c2 = new AbortController();
			claimCodeEditor(key, 'tok-1', () => c1.abort());
			claimCodeEditor(key, 'tok-2', () => c2.abort());
			releaseCodeEditor(key, 'tok-2');
			return {
				firstAborted: c1.signal.aborted,
				firstSuperseded: isCodeEditorSuperseded(key, 'tok-1', c1.signal),
				secondSuperseded: isCodeEditorSuperseded(key, 'tok-2', c2.signal),
			};
		},
		want: { firstAborted: true, firstSuperseded: true, secondSuperseded: false },
	},
	{
		name: 'own release unregisters editor so later claim does not abort it',
		run: (key: string) => {
			const c1 = new AbortController();
			const c3 = new AbortController();
			claimCodeEditor(key, 'tok-1', () => c1.abort());
			releaseCodeEditor(key, 'tok-1');
			claimCodeEditor(key, 'tok-3', () => c3.abort());
			return {
				firstAborted: c1.signal.aborted,
				firstSuperseded: isCodeEditorSuperseded(key, 'tok-1', c1.signal),
				thirdAborted: c3.signal.aborted,
				thirdSuperseded: isCodeEditorSuperseded(key, 'tok-3', c3.signal),
			};
		},
		want: { firstAborted: false, firstSuperseded: true, thirdAborted: false, thirdSuperseded: false },
	},
	{
		name: 'foreign release keeps active owner registered for later abort',
		run: (key: string) => {
			const c1 = new AbortController();
			const c2 = new AbortController();
			const c3 = new AbortController();
			claimCodeEditor(key, 'tok-1', () => c1.abort());
			claimCodeEditor(key, 'tok-2', () => c2.abort());
			releaseCodeEditor(key, 'tok-1');
			claimCodeEditor(key, 'tok-3', () => c3.abort());
			return {
				firstAborted: c1.signal.aborted,
				secondAborted: c2.signal.aborted,
				secondSuperseded: isCodeEditorSuperseded(key, 'tok-2', c2.signal),
				thirdAborted: c3.signal.aborted,
				thirdSuperseded: isCodeEditorSuperseded(key, 'tok-3', c3.signal),
			};
		},
		want: { firstAborted: true, secondAborted: true, secondSuperseded: true, thirdAborted: false, thirdSuperseded: false },
	},
])('editor ownership: $name', ({ name, run, want }) => {
	const key = codeRecoveryKey('alice', 'poleno', `ownership-${name}`);
	try {
		expect(run(key)).toEqual(want);
	} finally {
		releaseCodeEditor(key, 'tok-1');
		releaseCodeEditor(key, 'tok-2');
		releaseCodeEditor(key, 'tok-3');
	}
});

const emptyAttemptDoc = {
	document: {
		notes: '',
		approaches: [
			{
				id: 'a1',
				label: 'Main',
				idea: '',
				correctness: '',
				timeComplexity: '',
				spaceComplexity: '',
				edgeCases: '',
				mistakes: '',
				language: 'python3',
				code: '',
			},
		],
	},
};

const unsavedAttemptDoc = {
	document: {
		notes: 'unsaved note',
		approaches: [{ ...emptyAttemptDoc.document.approaches[0], code: 'return 42\n' }],
	},
};

it.each([
	{
		name: 'returns stored unsaved attempt synchronously for student',
		enabled: true,
		raw: JSON.stringify({ attemptId: 'att-1', baseVersion: 1, value: unsavedAttemptDoc, editedAt: '2026-01-01T00:00:00Z' }),
		wantRecovered: true,
		wantError: false,
		keep: true,
	},
	{
		name: 'returns stored recovery from a previous attempt id',
		enabled: true,
		raw: JSON.stringify({ attemptId: 'att-old', baseVersion: 1, value: emptyAttemptDoc, editedAt: '2026-01-01T00:00:00Z' }),
		wantRecovered: true,
		wantError: false,
		keep: true,
	},
	{
		name: 'clears identical stored attempt',
		enabled: true,
		raw: JSON.stringify({ attemptId: 'att-1', baseVersion: 1, value: emptyAttemptDoc, editedAt: '2026-01-01T00:00:00Z' }),
		wantRecovered: false,
		wantError: false,
		keep: false,
	},
	{
		name: 'ignores recovery when disabled for parent role',
		enabled: false,
		raw: JSON.stringify({ attemptId: 'att-1', baseVersion: 1, value: unsavedAttemptDoc, editedAt: '2026-01-01T00:00:00Z' }),
		wantRecovered: false,
		wantError: false,
		keep: true,
	},
	{
		name: 'reports storageError on corrupt JSON without throwing',
		enabled: true,
		raw: '{corrupt',
		wantRecovered: false,
		wantError: true,
		keep: true,
	},
])('readAttemptRecovery: $name', ({ enabled, raw, wantRecovered, wantError, keep }) => {
	const key = 'leetcode:draft:alice:prob-1';
	storage.setItem(key, raw);
	const result = readAttemptRecovery(enabled, key, 'att-1', JSON.stringify(emptyAttemptDoc));
	expect(result.recovery !== null).toBe(wantRecovered);
	expect(result.storageError.length > 0).toBe(wantError);
	expect(storage.getItem(key) !== null).toBe(keep);
});
