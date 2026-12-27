import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { ContestClock, SessionUser } from '../../../shared/leetcode';
import { api, ApiError, message } from '../../api';
import { remaining } from '../../contestTime';
import { go } from '../../navigate';
import type { LeaveGuard } from '../../useDraft';
import { loginHref } from '../../useResource';

export interface SessionContextValue {
	user: SessionUser | null;
	sessionError: string;
	visit: number;
	contest: ContestClock | null;
	contestLeft: number;
	setAuthenticatedUser: (next: SessionUser | null) => void;
	ensureSession: (redirectOn401?: boolean) => Promise<SessionUser | null>;
	logout: () => Promise<void>;
	registerLeaveGuard: (guard: LeaveGuard | null) => void;
	confirmLeave: (promptMessage?: string) => Promise<boolean>;
	flushLeaveGuard: () => void;
	bumpVisit: () => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

function readEmbeddedSession(): SessionUser | null {
	try {
		const el = document.getElementById('session');
		if (!el?.textContent) return null;
		return JSON.parse(el.textContent) as SessionUser | null;
	} catch {
		return null;
	}
}

export function SessionProvider({
	routeKind,
	pathname,
	visit,
	bumpVisit,
	children,
}: {
	routeKind: string;
	pathname: string;
	visit: number;
	bumpVisit: () => void;
	children: ReactNode;
}) {
	const [user, setUser] = useState<SessionUser | null>(readEmbeddedSession);
	const [sessionError, setSessionError] = useState('');
	const [contest, setContest] = useState<ContestClock | null>(null);
	const [contestLeft, setContestLeft] = useState(0);

	const leaveGuardRef = useRef<LeaveGuard | null>(null);
	const navSeqRef = useRef(0);
	const sessionSeqRef = useRef(0);

	const registerLeaveGuard = useCallback((guard: LeaveGuard | null) => {
		leaveGuardRef.current = guard;
	}, []);

	const flushLeaveGuard = useCallback(() => {
		navSeqRef.current += 1;
		void leaveGuardRef.current?.flush();
	}, []);

	const confirmLeave = useCallback(async (promptMessage = 'Удалить несохранённую работу и уйти с этой страницы?'): Promise<boolean> => {
		const seq = ++navSeqRef.current;
		const guard = leaveGuardRef.current;
		if (!guard) return true;
		const saved = await guard.flush();
		if (seq !== navSeqRef.current) return false;
		if (saved) return true;
		if (!confirm(promptMessage)) return false;
		if (seq !== navSeqRef.current) return false;
		leaveGuardRef.current?.discard();
		return true;
	}, []);

	const setAuthenticatedUser = useCallback((next: SessionUser | null) => {
		sessionSeqRef.current += 1;
		setSessionError('');
		setUser(next);
		if (!next) {
			setContest(null);
			setContestLeft(0);
		}
	}, []);

	const ensureSession = useCallback(async (redirectOn401 = true): Promise<SessionUser | null> => {
		const seq = ++sessionSeqRef.current;
		setSessionError('');
		try {
			const loaded = await api<SessionUser>('/session');
			if (seq !== sessionSeqRef.current) return null;
			setUser(loaded);
			return loaded;
		} catch (err) {
			if (seq !== sessionSeqRef.current) return null;
			setUser(null);
			if (err instanceof ApiError && err.status === 401) {
				if (redirectOn401 && location.pathname !== '/leetcode/login') {
					go(loginHref(), true);
				}
				return null;
			}
			setSessionError(message(err));
			return null;
		}
	}, []);

	// When navigating into /leetcode/* client-side without an active user, check /leetcode/api/session once.
	useEffect(() => {
		if (routeKind !== 'notebook') return;
		if (user !== null) return;
		void ensureSession(true);
	}, [routeKind, pathname, visit, user, ensureSession]);

	// Revalidate session on bfcache restore while inside Notebook.
	useEffect(() => {
		if (routeKind !== 'notebook') return;
		const onPageShow = (event: PageTransitionEvent) => {
			if (!event.persisted) return;
			setUser(null);
			void ensureSession(true);
		};
		window.addEventListener('pageshow', onPageShow);
		return () => window.removeEventListener('pageshow', onPageShow);
	}, [routeKind, ensureSession]);

	// Poll active contest only while signed in (zero 401 calls on public Desktop or Tools).
	useEffect(() => {
		if (!user) {
			setContest(null);
			setContestLeft(0);
			return;
		}
		const controller = new AbortController();
		api<ContestClock | null>('/contests/active', { signal: controller.signal })
			.then(data => {
				if (!controller.signal.aborted) setContest(data);
			})
			.catch(() => {
				if (!controller.signal.aborted) setContest(null);
			});
		return () => controller.abort();
	}, [user, visit]);

	useEffect(() => {
		if (!contest) {
			setContestLeft(0);
			return;
		}
		const { endsAt, now, id } = contest;
		const fetchedAt = Date.now();
		const contestPage = `/leetcode/contests/${id}`;
		let timer = 0;

		const tick = () => {
			const seconds = remaining(endsAt, now, fetchedAt, Date.now());
			setContestLeft(seconds);
			if (seconds > 0) return;
			window.clearInterval(timer);
			setContest(null);
			if (location.pathname === contestPage || location.pathname === '/leetcode/contests') {
				go(location.pathname, true);
			}
		};

		timer = window.setInterval(tick, 1000);
		tick();
		return () => window.clearInterval(timer);
	}, [contest]);

	const logout = useCallback(async () => {
		try {
			const allowed = await confirmLeave('Удалить несохранённую работу и выйти?');
			if (!allowed) return;
			const username = user?.username;
			await api('/session', { method: 'DELETE' });
			document.getElementById('session')?.remove();
			if (username) {
				try {
					for (const key of Object.keys(sessionStorage)) {
						if (key.startsWith(`leetcode:draft:${username}:`)) {
							sessionStorage.removeItem(key);
						}
					}
				} catch {
					/* Recovery storage is not available. */
				}
			}
			leaveGuardRef.current = null;
			setAuthenticatedUser(null);
			go('/leetcode/login', true);
		} catch (err) {
			setSessionError(message(err));
		}
	}, [confirmLeave, setAuthenticatedUser, user?.username]);

	const value = useMemo<SessionContextValue>(() => ({
		user,
		sessionError,
		visit,
		contest,
		contestLeft,
		setAuthenticatedUser,
		ensureSession,
		logout,
		registerLeaveGuard,
		confirmLeave,
		flushLeaveGuard,
		bumpVisit,
	}), [
		user,
		sessionError,
		visit,
		contest,
		contestLeft,
		setAuthenticatedUser,
		ensureSession,
		logout,
		registerLeaveGuard,
		confirmLeave,
		flushLeaveGuard,
		bumpVisit,
	]);

	return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
	const ctx = useContext(SessionContext);
	if (!ctx) throw new Error('useSession requires SessionProvider');
	return ctx;
}
