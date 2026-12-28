import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useRef,
	useState,
	type MutableRefObject,
	type ReactNode,
} from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router';
import type { ContestClock, SessionUser } from '../../../shared/leetcode';
import { api, ApiError, message } from '../../api';
import { remaining } from '../../contestTime';
import { loginHref, queryKeys } from '../../query';
import type { LeaveGuard } from '../../useCodeDraft';
import { parseNotebookRoute } from './router';

export interface SessionContextValue {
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
	popFlushRef: MutableRefObject<(() => void) | null>;
	children: ReactNode;
}) {
	const location = useLocation();
	const navigate = useNavigate();
	const qc = useQueryClient();

	const [user, setUser] = useState<SessionUser | null>(readEmbeddedSession);
	const userRef = useRef<SessionUser | null>(user);
	userRef.current = user;
	const lastUserRef = useRef<SessionUser | null>(user);
	const [sessionError, setSessionError] = useState('');
	const [contestLeft, setContestLeft] = useState(0);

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
			const prev = lastUserRef.current;
			const accountChanged =
				!next || (prev !== null && (prev.username !== next.username || prev.role !== next.role));
			userRef.current = next;
			lastUserRef.current = next;
			setSessionError('');
			setUser(next);
			if (accountChanged) {
				qc.clear();
			}
			if (!next) {
				setContestLeft(0);
			}
		},
		[qc],
	);

	const ensureSession = useCallback(async (): Promise<SessionUser | null> => {
		const seq = ++sessionSeqRef.current;
		setSessionError('');
		try {
			const loaded = await api<SessionUser>('/session');
			if (seq !== sessionSeqRef.current) return null;
			const prev = lastUserRef.current;
			if (prev !== null && (prev.username !== loaded.username || prev.role !== loaded.role)) {
				qc.clear();
			}
			userRef.current = loaded;
			lastUserRef.current = loaded;
			setUser(loaded);
			return loaded;
		} catch (err) {
			if (seq !== sessionSeqRef.current) return null;
			userRef.current = null;
			lastUserRef.current = null;
			setUser(null);
			qc.clear();
			setContestLeft(0);
			if (err instanceof ApiError && err.status === 401) {
				if (window.location.pathname !== '/leetcode/login') {
					void navigate(loginHref(window.location.pathname, window.location.search), { replace: true });
					window.scrollTo(0, 0);
				}
				return null;
			}
			setSessionError(message(err));
			return null;
		}
	}, [navigate, qc]);

	// When navigating into /leetcode/* client-side without an active user, check /leetcode/api/session once.
	useEffect(() => {
		if (routeKind !== 'notebook') return;
		if (user !== null) return;
		void ensureSession();
	}, [routeKind, location.pathname, location.key, user, ensureSession]);

	// Revalidate session on bfcache restore while inside Notebook.
	useEffect(() => {
		if (routeKind !== 'notebook') return;
		const onPageShow = (event: PageTransitionEvent) => {
			if (!event.persisted) return;
			if (userRef.current !== null) {
				setAuthenticatedUser(null);
			} else {
				qc.clear();
				void ensureSession();
			}
		};
		window.addEventListener('pageshow', onPageShow);
		return () => window.removeEventListener('pageshow', onPageShow);
	}, [routeKind, ensureSession, qc, setAuthenticatedUser]);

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

	useEffect(() => {
		if (!contest) {
			setContestLeft(0);
			return;
		}
		const { endsAt, now } = contest;
		const fetchedAt = Date.now();
		let timer = 0;

		const tick = () => {
			const seconds = remaining(endsAt, now, fetchedAt, Date.now());
			setContestLeft(seconds);
			if (seconds > 0) return;
			window.clearInterval(timer);
			qc.setQueryData(queryKeys.contests.active, null);
			void qc.invalidateQueries({ queryKey: queryKeys.contests.all });
			void qc.invalidateQueries({ queryKey: queryKeys.today.all });
		};

		timer = window.setInterval(tick, 1000);
		tick();
		return () => window.clearInterval(timer);
	}, [contest, qc]);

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
			void navigate('/leetcode/login', { replace: true });
			window.scrollTo(0, 0);
		} catch (err) {
			setSessionError(message(err));
		}
	}, [confirmLeave, navigate, setAuthenticatedUser, user?.username]);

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

	return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
	const ctx = useContext(SessionContext);
	if (!ctx) throw new Error('useSession requires SessionProvider');
	return ctx;
}
