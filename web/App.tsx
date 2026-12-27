import { Fragment, lazy, Suspense, useEffect, type ReactNode } from 'react';
import { Brain, CalendarCheck, CodeXml, FlameKindling, GraduationCap, LogOut, Moon, Search, Skull, Sun } from 'lucide-react';
import type { Game, SessionUser } from '../shared/leetcode';
import { recordVisit } from './api';
import { clock } from './contestTime';
import { SidebarHoliday } from './Holiday';
import { useResource } from './useResource';
import { useOsAppearance } from './src/shell/OsAppearanceContext';
import { parseNotebookRoute } from './src/shell/router';
import { useSession } from './src/shell/SessionContext';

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

export function Layout({
	user,
	pathname,
	game,
	children,
	logout,
}: {
	user: SessionUser;
	pathname: string;
	game: Game | null;
	children: ReactNode;
	logout: () => void;
}) {
	const { theme, toggleTheme } = useOsAppearance();
	const dark = theme === 'dark';
	const { contest, contestLeft } = useSession();

	const navigation = [
		{ path: '', label: 'Сегодня', Icon: CalendarCheck },
		{ path: '/problems', label: 'Задачи', Icon: CodeXml },
		{ path: '/sets', label: 'Лекции', Icon: GraduationCap },
		{ path: '/contests', label: 'Мясорубка', Icon: Skull },
		{ path: '/poleno', label: 'Полено', Icon: FlameKindling },
		{ path: '/quiz', label: 'Квиз', Icon: Brain },
	];

	return (
		<div className="app">
			<a className="skip-link" href="#main">К содержимому</a>
			<aside className="sidebar">
				<a className="logo" href="/leetcode">
					<span className="logo-mark" aria-hidden="true">r.</span>
					<span>
						<strong>redlamp <span className="version">{__APP_VERSION__}</span></strong>
						<small>Тетрадь LeetCode</small>
					</span>
				</a>
				<nav aria-label="Тетрадь">
					{navigation.map(({ path, label, Icon }) => (
						<a
							key={path}
							href={`/leetcode${path}`}
							aria-current={pathname === `/leetcode${path}` ? 'page' : undefined}
						>
							<Icon size={18} />
							{label}
						</a>
					))}
				</nav>
				<SidebarHoliday />
			</aside>
			<div className="workspace">
				<header className="topbar">
					<a className="search" href="/leetcode/problems">
						<Search size={16} />
						<span>Поиск по задачам и заметкам</span>
					</a>
					<div className="account">
						{contest && contestLeft > 0 ? (
							<a className="contest-clock" href={`/leetcode/contests/${contest.id}`}>
								<Skull size={14} aria-hidden="true" />
								<span role="timer" aria-label="До конца контеста">{clock(contestLeft)}</span>
							</a>
						) : null}
						{game && (
							<div className="xp-chip">
								<strong>Уровень {game.level}</strong>
								<progress
									className="xp"
									aria-label={`Прогресс до уровня ${game.level + 1}`}
									value={game.xp - game.levelXp}
									max={game.nextLevelXp - game.levelXp}
								/>
							</div>
						)}
						<button
							className="icon-button"
							onClick={toggleTheme}
							aria-label={dark ? 'Светлая тема' : 'Тёмная тема'}
							data-tip={dark ? 'Включить светлую тему.' : 'Включить тёмную тему.'}
						>
							{dark ? <Sun size={18} /> : <Moon size={18} />}
						</button>
						<div className="user">
							<span className="avatar" aria-hidden="true">{user.username[0].toUpperCase()}</span>
							<span>
								<strong>{user.username}</strong>
								<small>{user.role === 'parent' ? 'Родитель' : 'Ученик'}</small>
							</span>
						</div>
						<button className="icon-button" onClick={logout} aria-label="Выйти" data-tip="Выйти из аккаунта.">
							<LogOut size={18} />
						</button>
					</div>
				</header>
				<main id="main">{children}</main>
			</div>
			<Suspense fallback={null}>
				<TermTips />
			</Suspense>
		</div>
	);
}

export function App({ pathname = location.pathname }: { pathname?: string }) {
	const { user, sessionError, visit, logout, registerLeaveGuard } = useSession();
	const activeNotebook = Boolean(user) && pathname !== '/leetcode/login';
	const { data: game, setData: setGame } = useResource<Game>(activeNotebook ? '/game' : null, visit);

	useEffect(() => {
		if (!activeNotebook || user?.role !== 'student') return;
		let active = true;
		void recordVisit(user.username).then(updated => {
			if (active && updated) setGame(updated);
		});
		return () => { active = false; };
	}, [activeNotebook, user?.role, user?.username, visit, setGame]);

	if (pathname === '/leetcode/login') {
		return (
			<Suspense fallback={<main><p role="status">Открываем тетрадь...</p></main>}>
				<Login />
			</Suspense>
		);
	}
	if (!user) {
		return (
			<main>
				{sessionError ? <p role="alert">{sessionError}</p> : <p role="status">Открываем тетрадь...</p>}
			</main>
		);
	}

	const parsed = parseNotebookRoute(pathname);
	let screen: ReactNode;
	switch (parsed.screen) {
		case 'problems':
			screen = <Problems user={user} />;
			break;
		case 'contests':
			screen = <Contests user={user} />;
			break;
		case 'contest':
			screen = <ContestPage id={parsed.id} />;
			break;
		case 'contest-problem':
			screen = <ContestProblemPage id={parsed.id} position={parsed.position} user={user} registerGuard={registerLeaveGuard} />;
			break;
		case 'poleno':
			screen = <Poleno />;
			break;
		case 'poleno-problem':
			screen = <PolenoProblemPage slug={parsed.slug} user={user} registerGuard={registerLeaveGuard} />;
			break;
		case 'workspace':
			screen = <Workspace problemId={parsed.id} user={user} registerGuard={registerLeaveGuard} />;
			break;
		case 'sets':
			screen = <Sets slug={parsed.slug} chapter={parsed.chapter} user={user} />;
			break;
		case 'set-problem':
			screen = <SetProblem slug={parsed.slug} taskSlug={parsed.taskSlug} />;
			break;
		case 'quiz':
			screen = <Quiz slug={parsed.slug} user={user} />;
			break;
		case 'review':
			screen = <Review id={parsed.id} user={user} />;
			break;
		case 'today':
			screen = <Today user={user} game={game} />;
			break;
	}

	return (
		<Layout user={user} pathname={pathname} game={game} logout={() => { void logout(); }}>
			{sessionError && <p className="error" role="alert">{sessionError}</p>}
			<Suspense fallback={<p role="status">Открываем...</p>}>
				<Fragment key={visit}>{screen}</Fragment>
			</Suspense>
		</Layout>
	);
}
