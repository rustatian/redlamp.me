import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Brain, CalendarCheck, CodeXml, FlameKindling, GraduationCap, LogOut, Moon, Search, Skull, Sun } from 'lucide-react';
import { Outlet, useLocation, useOutletContext } from 'react-router';
import {
	parseNotebookRouteStrict,
	type Game,
	type SessionUser,
	type TodayResponse,
} from '../shared/leetcode';
import { recordVisit } from './api';
import { clock } from './contestTime';
import { SidebarHoliday } from './Holiday';
import { gameQuery, queryKeys } from './query';
import { useOsAppearance } from './src/shell/OsAppearanceContext';
import { useSession } from './src/shell/SessionContext';
import type { LeaveGuard } from './useCodeDraft';

const Login = lazy(() => import('./Login').then(m => ({ default: m.Login })));
const Today = lazy(() => import('./Today').then(m => ({ default: m.Today })));
const Problems = lazy(() => import('./Problems').then(m => ({ default: m.Problems })));
const PracticeWorkspace = lazy(() =>
	import('./workspace/PracticeWorkspace').then(m => ({ default: m.PracticeWorkspace })),
);
const ContestProblemWorkspace = lazy(() =>
	import('./workspace/StdioWorkspace').then(m => ({ default: m.ContestProblemWorkspace })),
);
const PolenoProblemWorkspace = lazy(() =>
	import('./workspace/StdioWorkspace').then(m => ({ default: m.PolenoProblemWorkspace })),
);
const Contests = lazy(() => import('./Contests').then(m => ({ default: m.Contests })));
const ContestPage = lazy(() => import('./Contest').then(m => ({ default: m.ContestPage })));
const Poleno = lazy(() => import('./Poleno').then(m => ({ default: m.Poleno })));
const Topka = lazy(() => import('./Topka').then(m => ({ default: m.Topka })));
const TopkaProblem = lazy(() => import('./Topka').then(m => ({ default: m.TopkaProblem })));
const Sets = lazy(() => import('./Sets').then(m => ({ default: m.Sets })));
const SetProblem = lazy(() => import('./Sets').then(m => ({ default: m.SetProblem })));
const Quiz = lazy(() => import('./Quiz').then(m => ({ default: m.Quiz })));
const Review = lazy(() => import('./Review').then(m => ({ default: m.Review })));
const TermTips = lazy(() => import('./Terms').then(m => ({ default: m.TermTips })));

interface NotebookOutletContext {
	user: SessionUser;
	game: Game | null;
	registerLeaveGuard: (guard: LeaveGuard | null) => void;
}

function useNotebookContext(): NotebookOutletContext {
	return useOutletContext<NotebookOutletContext>();
}

function Layout({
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
			<a className="skip-link" href="#main">
				К содержимому
			</a>
			<aside className="sidebar">
				<a className="logo" href="/leetcode">
					<span className="logo-mark" aria-hidden="true">
						r.
					</span>
					<span>
						<strong>
							redlamp <span className="version">{__APP_VERSION__}</span>
						</strong>
						<small>Тетрадь LeetCode</small>
					</span>
				</a>
				<nav aria-label="Тетрадь">
					{navigation.map(({ path, label, Icon }) => {
						const active =
							pathname === `/leetcode${path}` ||
							(path === '/poleno' && pathname.startsWith('/leetcode/poleno/topka'));
						return (
							<a key={path} href={`/leetcode${path}`} aria-current={active ? 'page' : undefined}>
								<Icon size={18} />
								{label}
							</a>
						);
					})}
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
								<span role="timer" aria-label="До конца контеста">
									{clock(contestLeft)}
								</span>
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
							type="button"
							className="icon-button"
							onClick={toggleTheme}
							aria-label={dark ? 'Светлая тема' : 'Тёмная тема'}
							data-tip={dark ? 'Включить светлую тему.' : 'Включить тёмную тему.'}
						>
							{dark ? <Sun size={18} /> : <Moon size={18} />}
						</button>
						<div className="user">
							<span className="avatar" aria-hidden="true">
								{(user.username[0] ?? '?').toUpperCase()}
							</span>
							<span>
								<strong>{user.username}</strong>
								<small>{user.role === 'parent' ? 'Родитель' : 'Ученик'}</small>
							</span>
						</div>
						<button type="button" className="icon-button" onClick={logout} aria-label="Выйти" data-tip="Выйти из аккаунта.">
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

export function NotebookShellRoute() {
	return (
		<div className="notebook-root">
			<Outlet />
		</div>
	);
}

export function LoginRoute() {
	return (
		<Suspense
			fallback={
				<main>
					<p role="status">Открываем тетрадь...</p>
				</main>
			}
		>
			<Login />
		</Suspense>
	);
}

export function AuthenticatedNotebookLayout() {
	const location = useLocation();
	const qc = useQueryClient();
	const { user, sessionError, isToday, logout, registerLeaveGuard } = useSession();

	// Today populates queryKeys.game in a single GET /today round-trip; other screens fetch /game directly.
	const gameQueryResult = useQuery({
		...gameQuery(),
		enabled: Boolean(user) && !isToday,
	});
	const game = gameQueryResult.data ?? null;

	useEffect(() => {
		if (!user || user.role !== 'student') return;
		let active = true;
		void recordVisit(user.username).then(updated => {
			if (!active || !updated) return;
			qc.setQueryData(queryKeys.game, updated);
			qc.setQueriesData<TodayResponse>({ queryKey: queryKeys.today.all }, prev =>
				prev ? { ...prev, game: updated } : prev,
			);
		});
		return () => {
			active = false;
		};
	}, [user, location.key, qc]);

	if (!user) {
		return (
			<main>
				{sessionError ? <p role="alert">{sessionError}</p> : <p role="status">Открываем тетрадь...</p>}
			</main>
		);
	}

	return (
		<Layout user={user} pathname={location.pathname} game={game} logout={() => void logout()}>
			{sessionError && (
				<p className="error" role="alert">
					{sessionError}
				</p>
			)}
			<Suspense fallback={<p role="status">Открываем...</p>}>
				<Outlet context={{ user, game, registerLeaveGuard } satisfies NotebookOutletContext} />
			</Suspense>
		</Layout>
	);
}

export function NotebookRouteView() {
	const location = useLocation();
	const { user, game, registerLeaveGuard } = useNotebookContext();
	const route = parseNotebookRouteStrict(location.pathname) ?? { screen: 'today' as const };
	switch (route.screen) {
		case 'today':
			return <Today user={user} game={game} />;
		case 'problems':
			return <Problems user={user} />;
		case 'workspace':
			return <PracticeWorkspace key={route.id} problemId={route.id} user={user} registerGuard={registerLeaveGuard} />;
		case 'review':
			return <Review key={`${route.id}:${location.search}`} id={route.id} user={user} />;
		case 'contests':
			return <Contests user={user} />;
		case 'contest':
			return <ContestPage id={route.id} />;
		case 'contest-problem':
			return (
				<ContestProblemWorkspace
					key={`${route.id}:${route.position}`}
					contestId={route.id}
					position={route.position}
					user={user}
					registerGuard={registerLeaveGuard}
				/>
			);
		case 'poleno':
			return <Poleno />;
		case 'poleno-problem':
			return <PolenoProblemWorkspace key={route.slug} slug={route.slug} user={user} registerGuard={registerLeaveGuard} />;
		case 'topka':
			return (
				<Topka
					user={user}
					{...(route.slug !== undefined ? { slug: route.slug } : {})}
					{...(route.chapter !== undefined ? { chapter: route.chapter } : {})}
				/>
			);
		case 'topka-problem':
			return <TopkaProblem key={`${route.slug}/${route.taskSlug}`} slug={route.slug} taskSlug={route.taskSlug} />;
		case 'sets':
			return (
				<Sets
					user={user}
					{...(route.slug !== undefined ? { slug: route.slug } : {})}
					{...(route.chapter !== undefined ? { chapter: route.chapter } : {})}
				/>
			);
		case 'set-problem':
			return <SetProblem key={`${route.slug}/${route.taskSlug}`} slug={route.slug} taskSlug={route.taskSlug} />;
		case 'quiz':
			return <Quiz user={user} {...(route.slug !== undefined ? { slug: route.slug } : {})} />;
	}
}
