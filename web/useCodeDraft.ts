import { useEffect, useRef, useState } from 'react';
import type { Attempt, DraftValue, SessionUser } from '../shared/leetcode';
import { api, ApiError, message } from './api';

export interface LeaveGuard {
	flush(): Promise<unknown>;
	discard(): void;
}
export type RegisterGuard = (guard: LeaveGuard | null) => void;

type CodeRecoveryEntry = { code: string; base: string; token: string };
export type CodeRecoveryState = { kind: 'restored' | 'stale'; code: string };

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

export interface UseCodeDraftOptions {
	initialCode: string;
	savePath: string;
	editable: boolean;
	recoveryKey?: string;
	registerGuard: RegisterGuard;
	onConflictCode?: (code: string) => void;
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
	const editorToken = useRef(crypto.randomUUID());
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
	const saveController = useRef(new AbortController());
	const flushing = useRef(0);
	const editableRef = useRef(editable);
	editableRef.current = editable;
	const conflictHandlerRef = useRef(onConflictCode);
	conflictHandlerRef.current = onConflictCode;

	const dirty = () => editableRef.current && latest.current !== stored.current;
	const superseded = () =>
		recoveryKey ? isCodeEditorSuperseded(recoveryKey, editorToken.current, saveController.current.signal) : false;

	const releaseEditor = () => {
		if (recoveryKey && !alive.current && inFlight.current === null && flushing.current === 0) {
			releaseCodeEditor(recoveryKey, editorToken.current);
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
				await api(savePath, {
					method: 'PUT',
					body: JSON.stringify({ code: sent }),
					signal: saveController.current.signal,
				});
				if (superseded()) return true;
				stored.current = sent;
				if (recoveryKey) {
					if (latest.current === sent) {
						clearCodeRecoveryIfOwned(recoveryKey, editorToken.current);
					} else if (alive.current) {
						writeCodeRecovery(recoveryKey, latest.current, stored.current, editorToken.current);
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
					if (recoveryKey) clearCodeRecoveryIfOwned(recoveryKey, editorToken.current);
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
		if (recoveryKey) clearCodeRecoveryIfOwned(recoveryKey, editorToken.current);
	}

	function applyChange(value: string) {
		latest.current = value;
		setCode(value);
		if (recoveryKey) {
			if (value !== stored.current || inFlight.current !== null) {
				writeCodeRecovery(recoveryKey, value, stored.current, editorToken.current);
			} else {
				clearCodeRecoveryIfOwned(recoveryKey, editorToken.current);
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
			clearCodeRecoveryIfOwned(recoveryKey, editorToken.current);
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

	const guardActions = useRef<LeaveGuard>({ flush, discard });
	guardActions.current = { flush, discard };
	useEffect(() => {
		registerGuard({
			flush: () => guardActions.current.flush(),
			discard: () => guardActions.current.discard(),
		});
		return () => registerGuard(null);
	}, [registerGuard]);

	useEffect(() => {
		alive.current = true;
		const ctrl = new AbortController();
		saveController.current = ctrl;
		if (recoveryKey) {
			claimCodeEditor(recoveryKey, editorToken.current, () => ctrl.abort());
			if (
				editable &&
				initialRecovery?.kind === 'restored' &&
				latest.current === initialRecovery.code &&
				latest.current !== stored.current
			) {
				writeCodeRecovery(recoveryKey, initialRecovery.code, stored.current, editorToken.current);
			}
		}
		function beforeUnload(event: BeforeUnloadEvent) {
			if (!leaving.current && (dirty() || inFlight.current !== null)) event.preventDefault();
		}
		window.addEventListener('beforeunload', beforeUnload);
		return () => {
			alive.current = false;
			clearTimeout(timer.current);
			releaseEditor();
			window.removeEventListener('beforeunload', beforeUnload);
		};
	}, []);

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

export type AttemptRecovery = { attemptId: string; baseVersion: number; value: DraftValue; editedAt: string };
function attemptContent(attempt: DraftValue): DraftValue {
	return { document: attempt.document };
}

/** Reads and validates any pending sessionStorage recovery synchronously before first render. */
export function readAttemptRecovery(
	enabledForStudent: boolean,
	key: string,
	initialId: string,
	acknowledgedJson: string,
): { recovery: AttemptRecovery | null; storageError: string } {
	if (!enabledForStudent) return { recovery: null, storageError: '' };
	try {
		const raw = sessionStorage.getItem(key);
		if (!raw) return { recovery: null, storageError: '' };
		const saved = JSON.parse(raw) as AttemptRecovery | null;
		if (
			saved?.value?.document?.approaches &&
			(saved.attemptId !== initialId || JSON.stringify(saved.value) !== acknowledgedJson)
		) {
			return { recovery: saved, storageError: '' };
		}
		if (saved) {
			sessionStorage.removeItem(key);
		}
		return { recovery: null, storageError: '' };
	} catch {
		return {
			recovery: null,
			storageError: 'Не удалось прочитать копию для восстановления. Не закрывай эту страницу или скопируй работу.',
		};
	}
}

/** Structured attempt autosave with versioned 409 conflict handling, max-wait timer, and session recovery for Practice mode. */
export function useAttemptDraft(initial: Attempt, user: SessionUser) {
	const enabled = user.role === 'student' && initial.state === 'draft';
	const key = `leetcode:draft:${user.username}:${initial.problemId}`;
	const path = `/problems/${initial.problemId}/attempts/${initial.id}`;

	const [value, setValue] = useState(() => attemptContent(initial));
	const initialJson = useRef<string | null>(null);
	initialJson.current ??= JSON.stringify(value);
	const [initialRecovery] = useState(() =>
		readAttemptRecovery(user.role === 'student', key, initial.id, initialJson.current!),
	);
	const [status, setStatus] = useState<'saved' | 'saving' | 'unsaved' | 'conflict' | 'login_required'>('saved');
	const [error, setError] = useState('');
	const [storageError, setStorageError] = useState(initialRecovery.storageError);
	const [recovery, setRecovery] = useState<AttemptRecovery | null>(initialRecovery.recovery);
	const [conflict, setConflict] = useState<Attempt | null>(null);

	const latest = useRef(value);
	const confirmed = useRef(initial);
	const acknowledged = useRef(initialJson.current);
	const pending = useRef<Promise<Attempt | null> | null>(null);
	const blocked = useRef('');
	const lost = useRef<string | null>(null);
	const alive = useRef(true);
	const leaving = useRef(false);
	const recovering = useRef(Boolean(initialRecovery.recovery));
	const idle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
	const maximum = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

	function dirty() {
		return JSON.stringify(latest.current) !== acknowledged.current;
	}

	function clearTimers() {
		clearTimeout(idle.current);
		clearTimeout(maximum.current);
		idle.current = undefined;
		maximum.current = undefined;
	}

	function store() {
		try {
			if (dirty()) {
				sessionStorage.setItem(
					key,
					JSON.stringify({
						attemptId: initial.id,
						baseVersion: confirmed.current.version,
						value: latest.current,
						editedAt: new Date().toISOString(),
					}),
				);
			} else {
				sessionStorage.removeItem(key);
			}
			return true;
		} catch {
			setStorageError('Восстановление после перезагрузки недоступно. Не закрывай эту страницу или скопируй работу.');
			return false;
		}
	}

	function removeRecovery() {
		try {
			sessionStorage.removeItem(key);
		} catch {
			setStorageError('Восстановление после перезагрузки недоступно.');
		}
	}

	function schedule() {
		if (!dirty()) {
			clearTimers();
			return;
		}
		if (!enabled || pending.current || blocked.current || recovering.current || !alive.current) return;
		clearTimeout(idle.current);
		idle.current = setTimeout(() => {
			void save();
		}, 1500);
		maximum.current ??= setTimeout(() => {
			void save();
		}, 10_000);
	}

	function accept(saved: Attempt, sentText: string) {
		confirmed.current = saved;
		acknowledged.current = sentText;
		lost.current = null;
		store();
		setStatus(dirty() ? 'unsaved' : 'saved');
		setError('');
	}

	function conflicted(server: Attempt) {
		setConflict(server);
		blocked.current = 'conflict';
		setStatus('conflict');
	}

	function save(): Promise<Attempt | null> {
		if (pending.current) return pending.current;
		if (!enabled || recovering.current || blocked.current) return Promise.resolve(null);
		clearTimers();
		setStatus('saving');
		const sent = latest.current;
		const sentText = JSON.stringify(sent);
		pending.current = (async () => {
			try {
				const saved = await api<Attempt>(path, {
					method: 'PUT',
					body: JSON.stringify({ ...sent, version: confirmed.current.version }),
				});
				if (!alive.current) return null;
				accept(saved, sentText);
				return saved;
			} catch (err) {
				if (!alive.current) return null;
				if (err instanceof ApiError && err.status === 409) {
					try {
						const server = await api<Attempt>(path);
						const serverText = JSON.stringify(attemptContent(server));
						if (server.state === 'draft' && (serverText === sentText || serverText === lost.current)) {
							accept(server, serverText);
							return server;
						}
						conflicted(server);
					} catch (readErr) {
						blocked.current = 'failed';
						setError(message(readErr));
						setStatus('unsaved');
					}
				} else {
					blocked.current = err instanceof ApiError && err.status === 401 ? 'login' : 'failed';
					lost.current = sentText;
					setStatus(blocked.current === 'login' ? 'login_required' : 'unsaved');
				}
				setError(message(err));
				return null;
			} finally {
				pending.current = null;
				schedule();
			}
		})();
		return pending.current;
	}

	async function flush(): Promise<Attempt | null> {
		if (recovering.current || blocked.current === 'conflict' || blocked.current === 'login') return null;
		if (!enabled) return confirmed.current;
		blocked.current = '';
		if (pending.current && !(await pending.current)) return null;
		while (dirty()) {
			if (!(await save())) return null;
		}
		return confirmed.current;
	}

	function change(next: DraftValue) {
		latest.current = next;
		setValue(next);
		store();
		if (!pending.current) {
			setStatus(
				blocked.current === 'login'
					? 'login_required'
					: blocked.current === 'conflict'
						? 'conflict'
						: dirty()
							? 'unsaved'
							: 'saved',
			);
		}
		schedule();
	}

	function discard() {
		leaving.current = true;
		clearTimers();
		removeRecovery();
	}

	async function reload() {
		if (!confirm('Отказаться от несохранённой копии и использовать копию с сервера?')) return;
		try {
			const server = await api<Attempt>(path);
			confirmed.current = server;
			latest.current = attemptContent(server);
			acknowledged.current = JSON.stringify(latest.current);
			setValue(latest.current);
			setConflict(null);
			blocked.current = '';
			recovering.current = false;
			setRecovery(null);
			removeRecovery();
			setError('');
			setStatus('saved');
			return server;
		} catch (err) {
			setError(message(err));
		}
	}

	function recover() {
		if (!recovery) return;
		recovering.current = false;
		setRecovery(null);
		if (recovery.baseVersion !== confirmed.current.version || initial.state !== 'draft') {
			conflicted(confirmed.current);
			confirmed.current = { ...confirmed.current, version: recovery.baseVersion };
		}
		change(attemptContent(recovery.value));
	}

	function signIn() {
		if (!store()) return;
		leaving.current = true;
		location.assign(`/leetcode/login?return=${encodeURIComponent(location.pathname + location.search)}`);
	}

	useEffect(() => {
		alive.current = true;
		function beforeUnload(event: BeforeUnloadEvent) {
			if (!leaving.current && (dirty() || recovering.current)) event.preventDefault();
		}
		window.addEventListener('beforeunload', beforeUnload);
		return () => {
			alive.current = false;
			clearTimers();
			window.removeEventListener('beforeunload', beforeUnload);
		};
	}, []);

	return {
		value,
		change,
		status,
		error,
		storageError,
		recovery,
		conflict,
		flush,
		recover,
		reload,
		signIn,
		discard,
		conflicted,
	};
}
