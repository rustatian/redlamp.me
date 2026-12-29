import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useRef,
	useState,
	type ReactNode,
	type RefObject,
} from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router';
import type { ContestClock, SessionUser } from '../../../shared/leetcode';
import { api, ApiError, message } from '../../api';
import { remaining } from '../../contestTime';
import { loginHref, queryKeys } from '../../query';
import type { LeaveGuard } from '../../useCodeDraft';
import { parseNotebookRoute } from './router';

interface SessionContextValue {
	user: SessionUser | null;
	sessionError: string;
	contest: ContestClock | null;
	contestLeft: number;
	isToday: boolean;
	setAuthenticatedUser: (next: SessionUser | null) => void;
	logout: () => Promise<void>;
	registerLeaveGuard: (guard: LeaveGuard | null) => void;
	confirmLeave: (promptMessage?: string) => Promise<boolean>;
	clearLeaveGuard: () => void;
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
	popFlushRef,
	children,
}: {
	routeKind: string;
	popFlushRef: RefObject<(() => void) | null>;
	children: ReactNode;
}) {
	const location = useLocation();
	const navigate = useNavigate();
	const qc = useQueryClient();

	const [user, setUser] = useState<SessionUser | null>(readEmbeddedSession);
	const userRef = useRef<SessionUser | null>(user);
	const [sessionError, setSessionError] = useState('');
	const [contestTick, setContestTick] = useState<{ id: string; seconds: number } | null>(null);

	const leaveGuardRef = useRef<LeaveGuard | null>(null);
	const navSeqRef = useRef(0);
	const sessionSeqRef = useRef(0);

	const registerLeaveGuard = useCallback((guard: LeaveGuard | null) => {
		leaveGuardRef.current = guard;
	}, []);

	const clearLeaveGuard = useCallback(() => {
		navSeqRef.current += 1;
		leaveGuardRef.current = null;
	}, []);

	const flushLeaveGuard = useCallback(() => {
		navSeqRef.current += 1;
		void leaveGuardRef.current?.flush();
	}, []);

	useEffect(() => {
		popFlushRef.current = flushLeaveGuard;
		return () => {
			if (popFlushRef.current === flushLeaveGuard) {
				popFlushRef.current = null;
			}
		};
	}, [popFlushRef, flushLeaveGuard]);

	const confirmLeave = useCallback(
		async (promptMessage = 'Удалить несохранённую работу и уйти с этой страницы?'): Promise<boolean> => {
			const seq = ++navSeqRef.current;
			const guard = leaveGuardRef.current;
			if (!guard) return true;
			const saved = await guard.flush();
			if (seq !== navSeqRef.current) return false;
			if (saved) return true;
			if (!confirm(promptMessage)) return false;
			if (seq !== navSeqRef.current) return false;
			leaveGuardRef.current?.discard();
			leaveGuardRef.current = null;
			return true;
		},
		[],
	);

	const setAuthenticatedUser = useCallback(
		(next: SessionUser | null) => {
			sessionSeqRef.current += 1;
			const prev = userRef.current;
			const accountChanged =
				!next || (prev !== null && (prev.username !== next.username || prev.role !== next.role));
			userRef.current = next;
			setSessionError('');
			setUser(next);
			if (accountChanged) {
				qc.clear();
			}
		},
		[qc],
	);

	const loadSession = useCallback(async (seq: number): Promise<void> => {
		try {
			const loaded = await api<SessionUser>('/session');
			if (seq !== sessionSeqRef.current) return;
			const prev = userRef.current;
			if (prev !== null && (prev.username !== loaded.username || prev.role !== loaded.role)) {
				qc.clear();
			}
			userRef.current = loaded;
			setSessionError('');
			setUser(loaded);
		} catch (err) {
			if (seq !== sessionSeqRef.current) return;
			userRef.current = null;
			setUser(null);
			qc.clear();
			if (err instanceof ApiError && err.status === 401) {
				setSessionError('');
				if (window.location.pathname !== '/leetcode/login') {
					void navigate(loginHref(window.location.pathname, window.location.search), { replace: true });
				}
				return;
			}
			setSessionError(message(err));
		}
	}, [navigate, qc]);

	// When navigating into /leetcode/* client-side without an active user, check /leetcode/api/session once.
	useEffect(() => {
		if (routeKind !== 'notebook') return;
		if (user !== null) return;
		const seq = ++sessionSeqRef.current;
		async function check() {
			await loadSession(seq);
		}
		void check();
	}, [routeKind, location.pathname, location.key, user, loadSession]);

	// Revalidate session on bfcache restore while inside Notebook.
	useEffect(() => {
		if (routeKind !== 'notebook') return;
		const onPageShow = (event: PageTransitionEvent) => {
			if (!event.persisted) return;
			if (userRef.current !== null) {
				setAuthenticatedUser(null);
			} else {
				qc.clear();
				void loadSession(++sessionSeqRef.current);
			}
		};
		window.addEventListener('pageshow', onPageShow);
		return () => window.removeEventListener('pageshow', onPageShow);
	}, [routeKind, loadSession, qc, setAuthenticatedUser]);

	// Today populates activeContest via GET /today; other signed-in routes query /contests/active directly.
	const isToday = routeKind === 'notebook' && parseNotebookRoute(location.pathname).screen === 'today';
	const activeContestQuery = useQuery({
		queryKey: queryKeys.contests.active,
		queryFn: ({ signal }) => api<ContestClock | null>('/contests/active', { signal }).catch(() => null),
		enabled: Boolean(user) && !isToday,
	});
	const contest = user ? (activeContestQuery.data ?? null) : null;

	// Refresh active contest on route transitions outside Today while signed in.
	useEffect(() => {
		if (!user || isToday) return;
		void qc.invalidateQueries({ queryKey: queryKeys.contests.active });
	}, [user, isToday, location.key, qc]);

	const contestLeft = !contest
		? 0
		: contestTick?.id === contest.id
			? contestTick.seconds
			: remaining(contest.endsAt, contest.now, 0, 0);

	useEffect(() => {
		if (!contest) return;
		const { id, endsAt, now } = contest;
		const fetchedAt = Date.now();
		let timer = 0;

		const tick = () => {
			const seconds = remaining(endsAt, now, fetchedAt, Date.now());
			setContestTick({ id, seconds });
			if (seconds > 0) return;
			window.clearInterval(timer);
			qc.setQueryData(queryKeys.contests.active, null);
			void qc.invalidateQueries({ queryKey: queryKeys.contests.all });
			void qc.invalidateQueries({ queryKey: queryKeys.today.all });
		};

		const initial = remaining(endsAt, now, fetchedAt, fetchedAt);
		if (initial <= 0) {
			const expiredTimer = window.setTimeout(tick, 0);
			return () => window.clearTimeout(expiredTimer);
		}
		timer = window.setInterval(tick, 1000);
		return () => window.clearInterval(timer);
	}, [contest, qc]);

	const logout = useCallback(async () => {
		try {
			const allowed = await confirmLeave('Удалить несохранённую работу и выйти?');
			if (!allowed) return;
			const username = userRef.current?.username;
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
			void navigate('/leetcode/login', { replace: true });
		} catch (err) {
			setSessionError(message(err));
		}
	}, [confirmLeave, navigate, setAuthenticatedUser]);

	const value = useMemo<SessionContextValue>(
		() => ({
			user,
			sessionError,
			contest,
			contestLeft,
			isToday,
			setAuthenticatedUser,
			logout,
			registerLeaveGuard,
			confirmLeave,
			clearLeaveGuard,
		}),
		[
			user,
			sessionError,
			contest,
			contestLeft,
			isToday,
			setAuthenticatedUser,
			logout,
			registerLeaveGuard,
			confirmLeave,
			clearLeaveGuard,
		],
	);

	return <SessionContext value={value}>{children}</SessionContext>;
}

export function useSession(): SessionContextValue {
	const ctx = useContext(SessionContext);
	if (!ctx) throw new Error('useSession requires SessionProvider');
	return ctx;
}
