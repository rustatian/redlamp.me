import { Fragment, lazy, Suspense, useEffect, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Brain, CalendarCheck, CodeXml, FlameKindling, GraduationCap, LogOut, Moon, Search, Skull, Sun } from 'lucide-react';
import { Outlet, useLocation, useOutletContext, useParams } from 'react-router';
import {
	isLowerDashAlnum,
	isLowerUuidSegment,
	parseChapterIndex,
	parseContestPosition,
	type Game,
	type SessionUser,
	type TodayResponse,
} from '../shared/leetcode';
import { api, recordVisit } from './api';
import { clock } from './contestTime';
import { SidebarHoliday } from './Holiday';
import { queryKeys } from './query';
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
					{navigation.map(({ path, label, Icon }) => (
						<a key={path} href={`/leetcode${path}`} aria-current={pathname === `/leetcode${path}` ? 'page' : undefined}>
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
							className="icon-button"
							onClick={toggleTheme}
							aria-label={dark ? 'Светлая тема' : 'Тёмная тема'}
							data-tip={dark ? 'Включить светлую тему.' : 'Включить тёмную тему.'}
						>
							{dark ? <Sun size={18} /> : <Moon size={18} />}
						</button>
						<div className="user">
							<span className="avatar" aria-hidden="true">
								{user.username[0].toUpperCase()}
							</span>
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
	const gameQuery = useQuery({
		queryKey: queryKeys.game,
		queryFn: ({ signal }) => api<Game>('/game', { signal }),
		enabled: Boolean(user) && !isToday,
	});
	const game = gameQuery.data ?? null;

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
	}, [user?.role, user?.username, location.key, qc]);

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
				<Fragment key={location.key}>
					<Outlet context={{ user, game, registerLeaveGuard } satisfies NotebookOutletContext} />
				</Fragment>
			</Suspense>
		</Layout>
	);
}

export function TodayRoute() {
	const { user, game } = useNotebookContext();
	return <Today user={user} game={game} />;
}

export function ProblemsRoute() {
	const { user } = useNotebookContext();
	return <Problems user={user} />;
}

export function ProblemWorkspaceRoute() {
	const { id } = useParams();
	const { user, game, registerLeaveGuard } = useNotebookContext();
	if (!id || !isLowerUuidSegment(id)) return <Today user={user} game={game} />;
	return <PracticeWorkspace key={id} problemId={id} user={user} registerGuard={registerLeaveGuard} />;
}

export function ReviewRoute() {
	const { id } = useParams();
	const { user, game } = useNotebookContext();
	if (!id || !isLowerUuidSegment(id)) return <Today user={user} game={game} />;
	return <Review id={id} user={user} />;
}

export function ContestsRoute() {
	const { user } = useNotebookContext();
	return <Contests user={user} />;
}

export function ContestRoute() {
	const { id } = useParams();
	const { user, game } = useNotebookContext();
	if (!id || !isLowerUuidSegment(id)) return <Today user={user} game={game} />;
	return <ContestPage id={id} />;
}

export function ContestProblemRoute() {
	const { id, position } = useParams();
	const { user, game, registerLeaveGuard } = useNotebookContext();
	const parsedPosition = position ? parseContestPosition(position) : null;
	if (!id || !isLowerUuidSegment(id) || parsedPosition === null) return <Today user={user} game={game} />;
	return (
		<ContestProblemWorkspace
			key={`${id}:${parsedPosition}`}
			contestId={id}
			position={parsedPosition}
			user={user}
			registerGuard={registerLeaveGuard}
		/>
	);
}

export function PolenoRoute() {
	return <Poleno />;
}

export function PolenoProblemRoute() {
	const { slug } = useParams();
	const { user, game, registerLeaveGuard } = useNotebookContext();
	if (!slug || !isLowerDashAlnum(slug)) return <Today user={user} game={game} />;
	return <PolenoProblemWorkspace key={slug} slug={slug} user={user} registerGuard={registerLeaveGuard} />;
}

export function SetsRoute() {
	const { slug, chapter } = useParams();
	const { user, game } = useNotebookContext();
	if (slug !== undefined && !isLowerDashAlnum(slug)) return <Today user={user} game={game} />;
	let chapterNum: number | undefined;
	if (chapter !== undefined) {
		const parsedChapter = parseChapterIndex(chapter);
		if (parsedChapter === null) return <Today user={user} game={game} />;
		chapterNum = parsedChapter;
	}
	return <Sets slug={slug} chapter={chapterNum} user={user} />;
}

export function SetProblemRoute() {
	const { slug, taskSlug } = useParams();
	const { user, game } = useNotebookContext();
	if (!slug || !isLowerDashAlnum(slug) || !taskSlug || !isLowerDashAlnum(taskSlug)) {
		return <Today user={user} game={game} />;
	}
	return <SetProblem slug={slug} taskSlug={taskSlug} />;
}

export function QuizRoute() {
	const { slug } = useParams();
	const { user, game } = useNotebookContext();
	if (slug !== undefined && !isLowerDashAlnum(slug)) return <Today user={user} game={game} />;
	return <Quiz slug={slug} user={user} />;
}
