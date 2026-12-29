import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import { api, ApiError, message } from './api';
import { useBeforeUnload } from './useBeforeUnload';

export interface LeaveGuard {
	flush(): Promise<unknown>;
	discard(): void;
}
export type RegisterGuard = (guard: LeaveGuard | null) => void;

type CodeRecoveryEntry = { code: string; base: string; token: string };
type CodeRecoveryState = { kind: 'restored' | 'stale'; code: string };

function parseCodeRecovery(raw: string | null): CodeRecoveryEntry | null {
	if (!raw) return null;
	try {
		const parsed: unknown = JSON.parse(raw);
		if (
			parsed !== null &&
			typeof parsed === 'object' &&
			!Array.isArray(parsed) &&
			'code' in parsed &&
			typeof parsed.code === 'string' &&
			'base' in parsed &&
			typeof parsed.base === 'string' &&
			'token' in parsed &&
			typeof parsed.token === 'string'
		) {
			return { code: parsed.code, base: parsed.base, token: parsed.token };
		}
	} catch {
		/* Ignore malformed recovery data. */
	}
	return null;
}

export const codeRecoveryKey = (username: string, scope: string, refId: string) =>
	`leetcode:draft:${username}:${scope}:${refId}`;

export function readCodeRecovery(key: string, serverCode: string): CodeRecoveryState | null {
	try {
		const entry = parseCodeRecovery(sessionStorage.getItem(key));
		if (!entry) return null;
		if (entry.code === serverCode) {
			sessionStorage.removeItem(key);
			return null;
		}
		return { kind: entry.base === serverCode ? 'restored' : 'stale', code: entry.code };
	} catch {
		/* Recovery storage is unavailable. */
	}
	return null;
}

export function writeCodeRecovery(key: string, code: string, base: string, token: string): void {
	try {
		sessionStorage.setItem(key, JSON.stringify({ code, base, token }));
	} catch {
		/* Recovery storage is unavailable. */
	}
}

export function clearCodeRecoveryIfOwned(key: string, token: string): void {
	try {
		const entry = parseCodeRecovery(sessionStorage.getItem(key));
		if (entry?.token === token) sessionStorage.removeItem(key);
	} catch {
		/* Recovery storage is unavailable. */
	}
}

function clearCodeRecovery(key: string): void {
	try {
		sessionStorage.removeItem(key);
	} catch {
		/* Recovery storage is unavailable. */
	}
}

const activeCodeEditors = new Map<string, { token: string; abort: () => void }>();

export function claimCodeEditor(key: string, token: string, abort: () => void): void {
	const previous = activeCodeEditors.get(key);
	if (previous && previous.token !== token) previous.abort();
	activeCodeEditors.set(key, { token, abort });
}

export function isCodeEditorSuperseded(key: string, token: string, signal: AbortSignal): boolean {
	if (signal.aborted) return true;
	const active = activeCodeEditors.get(key);
	return active !== undefined && active.token !== token;
}

export function releaseCodeEditor(key: string, token: string): void {
	if (activeCodeEditors.get(key)?.token === token) activeCodeEditors.delete(key);
}

interface UseCodeDraftOptions {
	initialCode: string;
	savePath: string;
	editable: boolean;
	recoveryKey?: string | undefined;
	registerGuard: RegisterGuard;
	onConflictCode?: ((code: string) => void) | undefined;
}

/** Unified debounced code autosave, recovery, supersede protection, and leave guard for Contest and Poleno workspaces. */
export function useCodeDraft({
	initialCode,
	savePath,
	editable,
	recoveryKey,
	registerGuard,
	onConflictCode,
}: UseCodeDraftOptions) {
	const [editorToken] = useState(() => crypto.randomUUID());
	const [initialRecovery] = useState(() =>
		editable && recoveryKey ? readCodeRecovery(recoveryKey, initialCode) : null,
	);
	const startCode = initialRecovery?.kind === 'restored' ? initialRecovery.code : initialCode;

	const [code, setCode] = useState(startCode);
	const [status, setStatus] = useState<'saved' | 'saving' | 'unsaved'>(
		initialRecovery?.kind === 'restored' ? 'unsaved' : 'saved',
	);
	const [saveError, setSaveError] = useState('');
	const [saveAuth, setSaveAuth] = useState(false);
	const [recovered, setRecovered] = useState(initialRecovery?.kind === 'restored');
	const [staleRecovery, setStaleRecovery] = useState<string | null>(
		initialRecovery?.kind === 'stale' ? initialRecovery.code : null,
	);

	const latest = useRef(startCode);
	const stored = useRef(initialCode);
	const inFlight = useRef<Promise<boolean> | null>(null);
	const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
	const alive = useRef(true);
	const leaving = useRef(false);
	const saveController = useRef<AbortController | null>(null);
	const flushing = useRef(0);
	const editableRef = useRef(editable);
	const conflictHandlerRef = useRef(onConflictCode);

	useLayoutEffect(() => {
		editableRef.current = editable;
		conflictHandlerRef.current = onConflictCode;
	}, [editable, onConflictCode]);

	const dirty = () => editableRef.current && latest.current !== stored.current;
	const superseded = () => {
		if (!recoveryKey) return false;
		const signal = saveController.current?.signal;
		return signal ? isCodeEditorSuperseded(recoveryKey, editorToken, signal) : false;
	};

	const releaseEditor = () => {
		if (recoveryKey && !alive.current && inFlight.current === null && flushing.current === 0) {
			releaseCodeEditor(recoveryKey, editorToken);
		}
	};

	function scheduleSave() {
		clearTimeout(timer.current);
		timer.current = setTimeout(() => {
			void save();
		}, 1500);
	}

	function save(): Promise<boolean> {
		clearTimeout(timer.current);
		const prev = inFlight.current ?? Promise.resolve(true);
		const next: Promise<boolean> = prev.then(async () => {
			try {
				const sent = latest.current;
				if (!editableRef.current || sent === stored.current || superseded()) return true;
				clearTimeout(timer.current);
				if (alive.current) setStatus('saving');
				const signal = saveController.current?.signal;
				await api(savePath, {
					method: 'PUT',
					body: JSON.stringify({ code: sent }),
					...(signal ? { signal } : {}),
				});
				if (superseded()) return true;
				stored.current = sent;
				if (recoveryKey) {
					if (latest.current === sent) {
						clearCodeRecoveryIfOwned(recoveryKey, editorToken);
					} else if (alive.current) {
						writeCodeRecovery(recoveryKey, latest.current, stored.current, editorToken);
						if (inFlight.current === next) scheduleSave();
					}
				} else if (alive.current && latest.current !== sent && inFlight.current === next) {
					scheduleSave();
				}
				if (alive.current) {
					setSaveError('');
					setSaveAuth(false);
					if (latest.current === sent) setRecovered(false);
				}
				return true;
			} catch (err) {
				if (superseded()) return true;
				if (err instanceof ApiError && (err.code === 'contest_over' || err.code === 'solved')) {
					stored.current = latest.current;
					if (recoveryKey) clearCodeRecoveryIfOwned(recoveryKey, editorToken);
					if (alive.current) {
						conflictHandlerRef.current?.(err.code);
						setSaveError('');
						setSaveAuth(false);
					}
					return true;
				}
				if (alive.current) {
					setSaveError(message(err));
					setSaveAuth(err instanceof ApiError && err.status === 401);
				}
				return false;
			} finally {
				if (inFlight.current === next) inFlight.current = null;
				releaseEditor();
				if (alive.current) {
					setStatus(inFlight.current !== null ? 'saving' : latest.current === stored.current ? 'saved' : 'unsaved');
				}
			}
		});
		inFlight.current = next;
		return next;
	}

	async function flush(): Promise<boolean> {
		flushing.current++;
		try {
			if (inFlight.current) await inFlight.current;
			while (dirty() && !superseded()) {
				if (!(await save())) return false;
			}
			return true;
		} finally {
			flushing.current--;
			releaseEditor();
		}
	}

	function discard() {
		leaving.current = true;
		clearTimeout(timer.current);
		if (recoveryKey) clearCodeRecoveryIfOwned(recoveryKey, editorToken);
	}

	function applyChange(value: string) {
		latest.current = value;
		setCode(value);
		if (recoveryKey) {
			if (value !== stored.current || inFlight.current !== null) {
				writeCodeRecovery(recoveryKey, value, stored.current, editorToken);
			} else {
				clearCodeRecoveryIfOwned(recoveryKey, editorToken);
			}
		}
		if (value === stored.current && inFlight.current === null) setRecovered(false);
		setStatus(inFlight.current !== null ? 'saving' : value === stored.current ? 'saved' : 'unsaved');
		scheduleSave();
	}

	function change(value: string) {
		if (staleRecovery !== null) return;
		applyChange(value);
	}

	function markSaved(sent: string) {
		stored.current = sent;
		if (recoveryKey && latest.current === sent) {
			clearCodeRecoveryIfOwned(recoveryKey, editorToken);
		}
		setSaveError('');
		setSaveAuth(false);
		setStatus(latest.current === sent ? 'saved' : 'unsaved');
		if (latest.current === sent) setRecovered(false);
	}

	function restoreStale() {
		if (staleRecovery === null) return;
		const value = staleRecovery;
		setStaleRecovery(null);
		applyChange(value);
		if (value !== stored.current) setRecovered(true);
	}

	function resetRecovery() {
		clearTimeout(timer.current);
		if (recoveryKey) clearCodeRecovery(recoveryKey);
		latest.current = stored.current;
		setCode(stored.current);
		setRecovered(false);
		setStaleRecovery(null);
		setStatus('saved');
		setSaveError('');
		setSaveAuth(false);
	}

	const flushEvent = useEffectEvent(() => flush());
	const discardEvent = useEffectEvent(() => discard());
	useEffect(() => {
		registerGuard({
			flush: () => flushEvent(),
			discard: () => discardEvent(),
		});
		return () => registerGuard(null);
	}, [registerGuard]);

	useBeforeUnload(() => !leaving.current && (dirty() || inFlight.current !== null));

	const writeRestored = useEffectEvent(() => {
		if (
			recoveryKey &&
			editable &&
			initialRecovery?.kind === 'restored' &&
			latest.current === initialRecovery.code &&
			latest.current !== stored.current
		) {
			writeCodeRecovery(recoveryKey, initialRecovery.code, stored.current, editorToken);
		}
	});
	const releaseOnUnmount = useEffectEvent(() => releaseEditor());

	useEffect(() => {
		alive.current = true;
		const ctrl = new AbortController();
		saveController.current = ctrl;
		if (recoveryKey) {
			claimCodeEditor(recoveryKey, editorToken, () => ctrl.abort());
			writeRestored();
		}
		return () => {
			alive.current = false;
			clearTimeout(timer.current);
			releaseOnUnmount();
		};
	}, [editorToken, recoveryKey]);

	return {
		code,
		latestRef: latest,
		status,
		saveError,
		saveAuth,
		recovered,
		staleRecovery,
		change,
		save,
		flush,
		discard,
		markSaved,
		restoreStale,
		resetRecovery,
	};
}
