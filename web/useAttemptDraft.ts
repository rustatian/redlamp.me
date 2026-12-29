import { useEffect, useRef, useState } from 'react';
import type { Attempt, DraftValue, SessionUser } from '../shared/leetcode';
import { api, ApiError, message } from './api';
import { loginHref } from './query';
import { useBeforeUnload } from './useBeforeUnload';

type AttemptRecovery = { attemptId: string; baseVersion: number; value: DraftValue; editedAt: string };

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

	const [initialState] = useState(() => {
		const content = attemptContent(initial);
		const json = JSON.stringify(content);
		const rec = readAttemptRecovery(user.role === 'student', key, initial.id, json);
		return { content, json, rec };
	});

	const [value, setValue] = useState(initialState.content);
	const [status, setStatus] = useState<'saved' | 'saving' | 'unsaved' | 'conflict' | 'login_required'>('saved');
	const [error, setError] = useState('');
	const [storageError, setStorageError] = useState(initialState.rec.storageError);
	const [recovery, setRecovery] = useState<AttemptRecovery | null>(initialState.rec.recovery);
	const [conflict, setConflict] = useState<Attempt | null>(null);

	const latest = useRef(initialState.content);
	const confirmed = useRef(initial);
	const acknowledged = useRef(initialState.json);
	const pending = useRef<Promise<Attempt | null> | null>(null);
	const blocked = useRef('');
	const lost = useRef<string | null>(null);
	const alive = useRef(true);
	const leaving = useRef(false);
	const recovering = useRef(Boolean(initialState.rec.recovery));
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

	async function reload(): Promise<Attempt | null> {
		if (!confirm('Отказаться от несохранённой копии и использовать копию с сервера?')) return null;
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
			return null;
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
		location.assign(loginHref());
	}

	useBeforeUnload(() => !leaving.current && (dirty() || recovering.current));

	useEffect(() => {
		alive.current = true;
		return () => {
			alive.current = false;
			clearTimers();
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
	};
}
