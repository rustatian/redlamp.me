import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { createBrowserRouter, Outlet, RouterProvider, useLocation, useNavigate, useOutletContext } from 'react-router';
import {
	AuthenticatedNotebookLayout,
	ContestProblemRoute,
	ContestRoute,
	ContestsRoute,
	LoginRoute,
	NotebookShellRoute,
	PolenoProblemRoute,
	PolenoRoute,
	ProblemsRoute,
	ProblemWorkspaceRoute,
	QuizRoute,
	ReviewRoute,
	SetProblemRoute,
	SetsRoute,
	TodayRoute,
} from '../../App';
import { queryClient } from '../../query';
import { DesktopHome } from '../apps/DesktopHome';
import { NotFoundPage } from '../apps/NotFoundPage';
import { OsAppearanceProvider, useOsAppearance } from './OsAppearanceContext';
import { isSpaRoutePath, parseOsRoute, routeTitle, type OsRoute } from './router';
import { SessionProvider, useSession } from './SessionContext';
import { StartMenu } from './StartMenu';
import { Taskbar } from './Taskbar';
import { WinampProvider } from './WinampContext';
import { WindowManagerProvider, useWindowManager, type FloatingWindowId } from './WindowManagerContext';
import { WindowOverlay } from './WindowOverlay';

const WordLadderTool = lazy(() => import('../apps/tools/WordLadderTool'));
const PrimeFactorizationTool = lazy(() => import('../apps/tools/PrimeFactorizationTool'));

interface ShellOutletContext {
	navigateSpa: (href: string) => void;
	openFloatingWindow: (id: FloatingWindowId) => void;
}

const popLeaveGuardRef: { current: (() => void) | null } = { current: null };

function routeAttr(route: OsRoute): string {
	switch (route.kind) {
		case 'desktop':
			return 'desktop';
		case 'not-found':
			return 'not-found';
		case 'word-ladder':
		case 'prime-factorization':
			return 'tool';
		case 'notebook-login':
		case 'notebook':
			return 'notebook';
	}
}

function DesktopRoute() {
	const { navigateSpa, openFloatingWindow } = useOutletContext<ShellOutletContext>();
	return <DesktopHome onNavigate={navigateSpa} onOpenWindow={openFloatingWindow} />;
}

function WordLadderRoute() {
	return (
		<Suspense fallback={null}>
			<WordLadderTool />
		</Suspense>
	);
}

function PrimeFactorizationRoute() {
	return (
		<Suspense fallback={null}>
			<PrimeFactorizationTool />
		</Suspense>
	);
}

function OsShellChrome({ route }: { route: OsRoute }) {
	const navigate = useNavigate();
	const { liveStatus } = useOsAppearance();
	const { confirmLeave, clearLeaveGuard, setAuthenticatedUser } = useSession();
	const { deactivateFloatingWindows, openWindow } = useWindowManager();
	const [startOpen, setStartOpen] = useState(false);
	const startBtnRef = useRef<HTMLButtonElement | null>(null);

	useEffect(() => {
		document.title = routeTitle(route);
	}, [route]);

	const navigateSpa = useCallback(
		async (href: string) => {
			const url = new URL(href, window.location.origin);
			if (url.origin !== window.location.origin) return;
			if (url.pathname === '/leetcode/login') {
				clearLeaveGuard();
				setAuthenticatedUser(null);
			} else {
				const allowed = await confirmLeave();
				if (!allowed) return;
			}
			setStartOpen(false);
			deactivateFloatingWindows();
			void navigate(url.pathname + url.search);
			window.scrollTo(0, 0);
		},
		[clearLeaveGuard, confirmLeave, deactivateFloatingWindows, navigate, setAuthenticatedUser],
	);

	const openFloatingWindow = useCallback(
		(id: FloatingWindowId) => {
			setStartOpen(false);
			openWindow(id);
		},
		[openWindow],
	);

	// Single SPA click interceptor for internal links across Desktop, Tools, 404, Taskbar, and Notebook.
	useEffect(() => {
		const onDocumentClick = (event: MouseEvent) => {
			if (!(event.target instanceof Element)) return;
			const anchor = event.target.closest('a');
			if (
				!(anchor instanceof HTMLAnchorElement) ||
				!anchor.hasAttribute('href') ||
				event.button !== 0 ||
				event.metaKey ||
				event.ctrlKey ||
				event.shiftKey ||
				event.altKey ||
				anchor.target ||
				anchor.hasAttribute('download') ||
				anchor.hash
			) {
				return;
			}
			const url = new URL(anchor.href);
			if (url.origin !== window.location.origin || !isSpaRoutePath(url.pathname)) return;
			event.preventDefault();
			void navigateSpa(url.pathname + url.search);
		};
		document.addEventListener('click', onDocumentClick);
		return () => document.removeEventListener('click', onDocumentClick);
	}, [navigateSpa]);

	const closeStart = useCallback(() => setStartOpen(false), []);
	const toggleStart = useCallback(() => setStartOpen(prev => !prev), []);
	const triggerNavigate = useCallback(
		(href: string) => {
			void navigateSpa(href);
		},
		[navigateSpa],
	);

	return (
		<div className="os-root" data-route={routeAttr(route)}>
			<Outlet context={{ navigateSpa: triggerNavigate, openFloatingWindow } satisfies ShellOutletContext} />

			<StartMenu
				open={startOpen}
				onClose={closeStart}
				onNavigate={triggerNavigate}
				onOpenWindow={openFloatingWindow}
				startBtnRef={startBtnRef}
			/>

			<Taskbar route={route} startOpen={startOpen} onToggleStart={toggleStart} startBtnRef={startBtnRef} />

			<span className="sr-only" id="live-status" aria-live="polite">
				{liveStatus}
			</span>
		</div>
	);
}

function OsShellLayout() {
	const location = useLocation();
	const route = parseOsRoute(location.pathname);

	return (
		<SessionProvider routeKind={route.kind} popFlushRef={popLeaveGuardRef}>
			<OsShellChrome route={route} />
		</SessionProvider>
	);
}

const router = createBrowserRouter([
	{
		path: '/',
		Component: OsShellLayout,
		children: [
			{ index: true, Component: DesktopRoute },
			{ path: 'tools/word-ladder', Component: WordLadderRoute },
			{ path: 'tools/prime-factorization', Component: PrimeFactorizationRoute },
			{
				path: 'leetcode',
				Component: NotebookShellRoute,
				children: [
					{ path: 'login', Component: LoginRoute },
					{
						Component: AuthenticatedNotebookLayout,
						children: [
							{ index: true, Component: TodayRoute },
							{ path: 'problems', Component: ProblemsRoute },
							{ path: 'problems/:id', Component: ProblemWorkspaceRoute },
							{ path: 'problems/:id/review', Component: ReviewRoute },
							{ path: 'contests', Component: ContestsRoute },
							{ path: 'contests/:id', Component: ContestRoute },
							{ path: 'contests/:id/:position', Component: ContestProblemRoute },
							{ path: 'poleno', Component: PolenoRoute },
							{ path: 'poleno/:slug', Component: PolenoProblemRoute },
							{ path: 'sets', Component: SetsRoute },
							{ path: 'sets/:slug', Component: SetsRoute },
							{ path: 'sets/:slug/:chapter', Component: SetsRoute },
							{ path: 'sets/:slug/problems/:taskSlug', Component: SetProblemRoute },
							{ path: 'quiz', Component: QuizRoute },
							{ path: 'quiz/:slug', Component: QuizRoute },
							{ path: '*', Component: TodayRoute },
						],
					},
				],
			},
			{ path: '*', Component: NotFoundPage },
		],
	},
]);

// Flush active editor leave guard synchronously on browser Back/Forward before leaving route unmounts.
router.subscribe(state => {
	if (state.historyAction === 'POP') {
		popLeaveGuardRef.current?.();
	}
});

export function OsShell() {
	return (
		<QueryClientProvider client={queryClient}>
			<WinampProvider>
				<OsAppearanceProvider>
					<WindowManagerProvider>
						<RouterProvider router={router} />
						<WindowOverlay />
					</WindowManagerProvider>
				</OsAppearanceProvider>
			</WinampProvider>
		</QueryClientProvider>
	);
}
