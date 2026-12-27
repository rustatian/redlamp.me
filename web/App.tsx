import { Fragment, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Brain, CalendarCheck, CodeXml, FlameKindling, GraduationCap, LogOut, Moon, Search, Skull, Sun } from 'lucide-react';
import { isNotebookPagePath, type ContestClock, type Game, type SessionUser } from '../shared/leetcode';
import { api, ApiError, message, recordVisit } from './api';
import { clock, remaining } from './contestTime';
import { go } from './navigate';
import type { LeaveGuard } from './useDraft';
import { useAppearance } from './useAppearance';
import { loginHref, useResource } from './useResource';
import { SidebarHoliday, useHolidaySync } from './Holiday';

const Login = lazy(() => import('./Login').then(m => ({ default: m.Login })));
const Today = lazy(() => import('./Today').then(m => ({ default: m.Today })));
const Problems = lazy(() => import('./Problems').then(m => ({ default: m.Problems })));
const Workspace = lazy(() => import('./Workspace').then(m => ({ default: m.Workspace })));
const Contests = lazy(() => import('./Contests').then(m => ({ default: m.Contests })));
const ContestPage = lazy(() => import('./Contest').then(m => ({ default: m.ContestPage })));
const ContestProblemPage = lazy(() => import('./Contest').then(m => ({ default: m.ContestProblemPage })));
const Poleno = lazy(() => import('./Poleno').then(m => ({ default: m.Poleno })));
const PolenoProblemPage = lazy(() => import('./Poleno').then(m => ({ default: m.PolenoProblemPage })));
const Sets = lazy(() => import('./Sets').then(m => ({ default: m.Sets })));
const SetProblem = lazy(() => import('./Sets').then(m => ({ default: m.SetProblem })));
const Quiz = lazy(() => import('./Quiz').then(m => ({ default: m.Quiz })));
const Review = lazy(() => import('./Review').then(m => ({ default: m.Review })));
const TermTips = lazy(() => import('./Terms').then(m => ({ default: m.TermTips })));

export function Layout({ user, visit, game, children, logout }: { user: SessionUser; visit: number; game: Game | null; children: ReactNode; logout: () => void }) {
	const [dark, appearance] = useAppearance();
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
	useHolidaySync();
	const navigation = [{ path: '', label: 'Сегодня', Icon: CalendarCheck }, { path: '/problems', label: 'Задачи', Icon: CodeXml }, { path: '/sets', label: 'Лекции', Icon: GraduationCap }, { path: '/contests', label: 'Мясорубка', Icon: Skull }, { path: '/poleno', label: 'Полено', Icon: FlameKindling }, { path: '/quiz', label: 'Квиз', Icon: Brain }];
	return <div className="app">
		<a className="skip-link" href="#main">К содержимому</a>
		<aside className="sidebar">
			<a className="logo" href="/leetcode"><span className="logo-mark" aria-hidden="true">r.</span><span><strong>redlamp <span className="version">{__APP_VERSION__}</span></strong><small>Тетрадь LeetCode</small></span></a>
			<nav aria-label="Тетрадь">{navigation.map(({ path, label, Icon }) => <a key={path} href={`/leetcode${path}`} aria-current={location.pathname === `/leetcode${path}` ? 'page' : undefined}><Icon size={18} />{label}</a>)}</nav>
			<SidebarHoliday />
		</aside>
		<div className="workspace"><header className="topbar"><a className="search" href="/leetcode/problems"><Search size={16} /><span>Поиск по задачам и заметкам</span></a>
			<div className="account">{contest && left ? <a className="contest-clock" href={`/leetcode/contests/${contest.id}`}><Skull size={14} aria-hidden="true" /><span role="timer" aria-label="До конца контеста">{clock(left)}</span></a> : null}{game && <div className="xp-chip"><strong>Уровень {game.level}</strong><progress className="xp" aria-label={`Прогресс до уровня ${game.level + 1}`} value={game.xp - game.levelXp} max={game.nextLevelXp - game.levelXp} /></div>}<button className="icon-button" onClick={appearance} aria-label={dark ? 'Светлая тема' : 'Тёмная тема'} data-tip={dark ? 'Включить светлую тему.' : 'Включить тёмную тему.'}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button><div className="user"><span className="avatar" aria-hidden="true">{user.username[0].toUpperCase()}</span><span><strong>{user.username}</strong><small>{user.role === 'parent' ? 'Родитель' : 'Ученик'}</small></span></div><button className="icon-button" onClick={logout} aria-label="Выйти" data-tip="Выйти из аккаунта."><LogOut size={18} /></button></div></header><main id="main">{children}</main></div>
		<Suspense fallback={null}><TermTips /></Suspense>
	</div>;
}

export function App() {
	const [user, setUser] = useState(() => JSON.parse(document.getElementById('session')?.textContent ?? 'null') as SessionUser | null);
	const [error, setError] = useState('');
	const guard = useRef<LeaveGuard | null>(null);
	const registerGuard = useCallback((value: LeaveGuard | null) => { guard.current = value; }, []);
	const [visit, setVisit] = useState(0);
	const activeNotebook = Boolean(user) && location.pathname !== '/leetcode/login';
	const { data: game, setData: setGame } = useResource<Game>(activeNotebook ? '/game' : null, visit);
	useEffect(() => {
		if (!activeNotebook || user?.role !== 'student') return;
		let active = true;
		void recordVisit(user.username).then(updated => { if (active && updated) setGame(updated); });
		return () => { active = false; };
	}, [activeNotebook, user?.role, user?.username, visit, setGame]);
	useEffect(() => {
		let navSeq = 0;
		async function navigate(event: MouseEvent) {
			if (!(event.target instanceof Element)) return;
			const anchor = event.target.closest('a');
			if (!(anchor instanceof HTMLAnchorElement) || !anchor.hasAttribute('href') || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || anchor.target || anchor.hasAttribute('download') || anchor.hash) return;
			const url = new URL(anchor.href);
			if (url.origin !== location.origin || !isNotebookPagePath(url.pathname)) return;
			event.preventDefault();
			const seq = ++navSeq;
			if (guard.current && !(await guard.current.flush())) {
				if (seq !== navSeq) return;
				if (!confirm('Удалить несохранённую работу и уйти с этой страницы?')) return;
				if (seq !== navSeq) return;
				guard.current?.discard();
			}
			if (seq !== navSeq) return;
			go(url.pathname + url.search);
		}
		// Back and forward do not wait for the save. The draft keeps its recovery copy until the save succeeds.
		function popped() { ++navSeq; void guard.current?.flush(); setVisit(value => value + 1); }
		document.addEventListener('click', navigate);
		window.addEventListener('popstate', popped);
		return () => { document.removeEventListener('click', navigate); window.removeEventListener('popstate', popped); };
	}, []);
	useEffect(() => {
		if (location.pathname === '/leetcode/login') return;
		function check() {
			setUser(null);
			api<SessionUser>('/session').then(setUser).catch(error => {
				if (error instanceof ApiError && error.status === 401) location.replace(loginHref());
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
	if (location.pathname === '/leetcode/login') return <Suspense fallback={<main><p role="status">Открываем тетрадь...</p></main>}><Login /></Suspense>;
	if (!user) return <main>{error ? <p role="alert">{error}</p> : <p role="status">Открываем тетрадь...</p>}</main>;
	const path = location.pathname;
	const match = /^\/leetcode\/problems\/([a-f0-9-]{36})$/.exec(path);
	const sets = /^\/leetcode\/sets(?:\/([a-z0-9-]+)(?:\/([1-9][0-9]?))?)?$/.exec(path);
	const setProblem = /^\/leetcode\/sets\/([a-z0-9-]+)\/problems\/([a-z0-9-]+)$/.exec(path);
	const quiz = /^\/leetcode\/quiz(?:\/([a-z0-9-]+))?$/.exec(path);
	const review = /^\/leetcode\/problems\/([a-f0-9-]{36})\/review$/.exec(path);
	const contest = /^\/leetcode\/contests\/([a-f0-9-]{36})(?:\/([1-4]))?$/.exec(path);
	const poleno = /^\/leetcode\/poleno\/([a-z0-9-]+)$/.exec(path);
	const screen = path === '/leetcode/problems' ? <Problems user={user} /> : path === '/leetcode/contests' ? <Contests user={user} /> : contest ? contest[2] ? <ContestProblemPage id={contest[1]} position={Number(contest[2])} user={user} registerGuard={registerGuard} /> : <ContestPage id={contest[1]} /> : path === '/leetcode/poleno' ? <Poleno /> : poleno ? <PolenoProblemPage slug={poleno[1]} user={user} registerGuard={registerGuard} /> : match ? <Workspace problemId={match[1]} user={user} registerGuard={registerGuard} /> : sets ? <Sets slug={sets[1]} chapter={sets[2] ? Number(sets[2]) : undefined} user={user} /> : setProblem ? <SetProblem slug={setProblem[1]} taskSlug={setProblem[2]} /> : quiz ? <Quiz slug={quiz[1]} user={user} /> : review ? <Review id={review[1]} user={user} /> : <Today user={user} game={game} />;
	return <Layout user={user} visit={visit} game={game} logout={logout}>{error && <p className="error" role="alert">{error}</p>}<Suspense fallback={<p role="status">Открываем...</p>}><Fragment key={visit}>{screen}</Fragment></Suspense></Layout>;
}
