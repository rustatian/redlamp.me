import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Brain, CalendarCheck, ClipboardCheck, CodeXml, GraduationCap, LogOut, Moon, Search, Skull, Sun } from 'lucide-react';
import { NOTEBOOK_PAGE, type ContestClock, type Game, type SessionUser } from '../shared/leetcode';
import { api, ApiError, message } from './api';
import { clock, remaining } from './contestTime';
import { Login } from './Login';
import { go } from './navigate';
import { Problems } from './Problems';
import { Workspace } from './Workspace';
import type { LeaveGuard } from './useDraft';
import { Homework } from './Homework';
import { Contests } from './Contests';
import { ContestPage, ContestProblemPage } from './Contest';
import { SetProblem, Sets } from './Sets';
import { Quiz } from './Quiz';
import { Today } from './Today';
import { Review } from './Review';
import { useResource } from './useResource';
import { TermTips } from './Terms';
import { SidebarHoliday, useHolidaySync } from './Holiday';

export function Layout({ user, visit, children, logout }: { user: SessionUser; visit: number; children: ReactNode; logout: () => void }) {
	const [dark, setDark] = useState(() => {
		try {
			const stored = localStorage.getItem('leetcode:appearance');
			if (stored === 'light' || stored === 'dark') return stored !== 'light';
			if (window.parent !== window) {
				const parentTheme = window.parent.document.documentElement.dataset.theme;
				if (parentTheme === 'light' || parentTheme === 'dark') return parentTheme !== 'light';
			}
		} catch { /* Fall back to dark. */ }
		return true;
	});
	const { data: game } = useResource<Game>('/game', visit);
	const { data: contest } = useResource<ContestClock | null>('/contests/active', visit);
	const [left, setLeft] = useState(0);
	useEffect(() => {
		if (!contest) return;
		const { endsAt, now } = contest, fetchedAt = Date.now(), page = `/leetcode/contests/${contest.id}`;
		function tick() {
			const seconds = remaining(endsAt, now, fetchedAt, Date.now());
			setLeft(seconds);
			if (seconds > 0) return;
			clearInterval(timer);
			// At the end the contest page and the contests page load again. A remount of the problem page drops the verdict of a running check and the local own tests from the page.
			if (location.pathname === page || location.pathname === '/leetcode/contests') go(location.pathname, true);
		}
		const timer = setInterval(tick, 1000);
		tick();
		return () => clearInterval(timer);
	}, [contest]);
	document.documentElement.dataset.appearance = dark ? 'dark' : 'light';
	useHolidaySync();
	useEffect(() => {
		function synced(event: StorageEvent) {
			if (event.key === 'leetcode:appearance' && (event.newValue === 'light' || event.newValue === 'dark')) {
				setDark(event.newValue !== 'light');
			}
		}
		window.addEventListener('storage', synced);
		return () => window.removeEventListener('storage', synced);
	}, []);
	function appearance() {
		const next = dark ? 'light' : 'dark';
		setDark(!dark);
		try { localStorage.setItem('leetcode:appearance', next); } catch { /* Appearance remains available in this page. */ }
		try { if (window.parent !== window) window.parent.document.documentElement.dataset.theme = next; } catch { /* Ignore cross-origin parent. */ }
	}
	const navigation = [{ path: '', label: 'Сегодня', Icon: CalendarCheck }, { path: '/problems', label: 'Задачи', Icon: CodeXml }, { path: '/homework', label: 'Домашняя работа', Icon: ClipboardCheck }, { path: '/sets', label: 'Лекции', Icon: GraduationCap }, { path: '/contests', label: 'Мясорубка', Icon: Skull }, { path: '/quiz', label: 'Квиз', Icon: Brain }];
	return <div className="app">
		<a className="skip-link" href="#main">К содержимому</a>
		<aside className="sidebar">
			<a className="logo" href="/leetcode"><span className="logo-mark" aria-hidden="true">r.</span><span><strong>redlamp <span className="version">{__APP_VERSION__}</span></strong><small>Тетрадь LeetCode</small></span></a>
			<nav aria-label="Тетрадь">{navigation.map(({ path, label, Icon }) => <a key={path} href={`/leetcode${path}`} aria-current={location.pathname === `/leetcode${path}` ? 'page' : undefined}><Icon size={18} />{label}</a>)}</nav>
			<SidebarHoliday />
		</aside>
		<div className="workspace"><header className="topbar"><a className="search" href="/leetcode/problems"><Search size={16} /><span>Поиск по задачам и заметкам</span></a>
			<div className="account">{contest && left ? <a className="contest-clock" href={`/leetcode/contests/${contest.id}`}><Skull size={14} aria-hidden="true" /><span role="timer" aria-label="До конца контеста">{clock(left)}</span></a> : null}{game && <div className="xp-chip"><strong>Уровень {game.level}</strong><progress className="xp" aria-label={`Прогресс до уровня ${game.level + 1}`} value={game.xp - game.levelXp} max={game.nextLevelXp - game.levelXp} /></div>}<button className="icon-button" onClick={appearance} aria-label={dark ? 'Светлая тема' : 'Тёмная тема'} data-tip={dark ? 'Включить светлую тему.' : 'Включить тёмную тему.'}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button><div className="user"><span className="avatar" aria-hidden="true">{user.username[0].toUpperCase()}</span><span><strong>{user.username}</strong><small>{user.role === 'parent' ? 'Родитель' : 'Ученик'}</small></span></div><button className="icon-button" onClick={logout} aria-label="Выйти" data-tip="Выйти из аккаунта."><LogOut size={18} /></button></div></header><main id="main">{children}</main></div>
		<TermTips />
	</div>;
}

export function App() {
	const [user, setUser] = useState(() => JSON.parse(document.getElementById('session')?.textContent ?? 'null') as SessionUser | null);
	const [error, setError] = useState('');
	const guard = useRef<LeaveGuard | null>(null);
	const registerGuard = useCallback((value: LeaveGuard | null) => { guard.current = value; }, []);
	const [visit, setVisit] = useState(0);
	useEffect(() => {
		async function navigate(event: MouseEvent) {
			const anchor = (event.target as Element).closest('a');
			if (!anchor || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || anchor.target || anchor.hasAttribute('download') || anchor.hash) return;
			const url = new URL(anchor.href);
			if (url.origin !== location.origin || !NOTEBOOK_PAGE.test(url.pathname)) return;
			event.preventDefault();
			if (guard.current && !(await guard.current.flush())) { if (!confirm('Удалить несохранённую работу и уйти с этой страницы?')) return; guard.current.discard(); }
			go(url.pathname + url.search);
		}
		// Back and forward do not wait for the save. The draft keeps its recovery copy until the save succeeds.
		function popped() { void guard.current?.flush(); setVisit(value => value + 1); }
		document.addEventListener('click', navigate);
		window.addEventListener('popstate', popped);
		return () => { document.removeEventListener('click', navigate); window.removeEventListener('popstate', popped); };
	}, []);
	useEffect(() => {
		if (location.pathname === '/leetcode/login') return;
		function check() {
			setUser(null);
			api<SessionUser>('/session').then(setUser).catch(error => {
				if (error instanceof ApiError && error.status === 401) location.replace(`/leetcode/login?return=${encodeURIComponent(location.pathname + location.search)}`);
				else setError(message(error));
			});
		}
		function restored(event: PageTransitionEvent) { if (event.persisted) check(); }
		window.addEventListener('pageshow', restored);
		return () => window.removeEventListener('pageshow', restored);
	}, []);
	async function logout() {
		try {
			if (guard.current && !(await guard.current.flush())) { if (!confirm('Удалить несохранённую работу и выйти?')) return; guard.current.discard(); }
			await api('/session', { method: 'DELETE' });
			try { for (const key of Object.keys(sessionStorage)) if (key.startsWith(`leetcode:draft:${user!.username}:`)) sessionStorage.removeItem(key); } catch { /* No recovery storage is available. */ }
			setUser(null); location.replace('/leetcode/login');
		} catch (error) { setError(message(error)); }
	}
	if (location.pathname === '/leetcode/login') return <Login />;
	if (!user) return <main>{error ? <p role="alert">{error}</p> : <p role="status">Открываем тетрадь...</p>}</main>;
	const path = location.pathname;
	const match = /^\/leetcode\/problems\/([a-f0-9-]{36})$/.exec(path);
	const homework = /^\/leetcode\/homework(?:\/([a-f0-9-]{36}))?$/.exec(path);
	const sets = /^\/leetcode\/sets(?:\/([a-z0-9-]+)(?:\/([1-9][0-9]?))?)?$/.exec(path);
	const setProblem = /^\/leetcode\/sets\/([a-z0-9-]+)\/problems\/([a-z0-9-]+)$/.exec(path);
	const quiz = /^\/leetcode\/quiz(?:\/([a-z0-9-]+))?$/.exec(path);
	const review = /^\/leetcode\/problems\/([a-f0-9-]{36})\/review$/.exec(path);
	const contest = /^\/leetcode\/contests\/([a-f0-9-]{36})(?:\/([1-4]))?$/.exec(path);
	const screen = path === '/leetcode/problems' ? <Problems user={user} /> : path === '/leetcode/contests' ? <Contests user={user} /> : contest ? contest[2] ? <ContestProblemPage id={contest[1]} position={Number(contest[2])} user={user} /> : <ContestPage id={contest[1]} /> : match ? <Workspace problemId={match[1]} user={user} registerGuard={registerGuard} /> : homework ? <Homework id={homework[1]} user={user} /> : sets ? <Sets slug={sets[1]} chapter={sets[2] ? Number(sets[2]) : undefined} user={user} /> : setProblem ? <SetProblem slug={setProblem[1]} taskSlug={setProblem[2]} /> : quiz ? <Quiz slug={quiz[1]} user={user} /> : review ? <Review id={review[1]} user={user} /> : <Today user={user} />;
	return <Layout user={user} visit={visit} logout={logout}>{error && <p className="error" role="alert">{error}</p>}<Fragment key={visit}>{screen}</Fragment></Layout>;
}
