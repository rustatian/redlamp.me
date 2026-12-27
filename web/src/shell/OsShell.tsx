import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { App as NotebookApp } from '../../App';
import { go } from '../../navigate';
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

function OsShellContent({
	route,
	pathname,
}: {
	route: OsRoute;
	pathname: string;
}) {
	const { liveStatus } = useOsAppearance();
	const { confirmLeave, clearLeaveGuard } = useSession();
	const { deactivateFloatingWindows, openWindow } = useWindowManager();
	const [startOpen, setStartOpen] = useState(false);
	const startBtnRef = useRef<HTMLButtonElement | null>(null);

	useEffect(() => {
		document.title = routeTitle(route);
	}, [route]);

	const navigateSpa = useCallback(async (href: string) => {
		const url = new URL(href, location.origin);
		if (url.origin !== location.origin) return;
		if (url.pathname === '/leetcode/login') {
			clearLeaveGuard();
		} else {
			const allowed = await confirmLeave();
			if (!allowed) return;
		}
		setStartOpen(false);
		deactivateFloatingWindows();
		go(url.pathname + url.search);
	}, [clearLeaveGuard, confirmLeave, deactivateFloatingWindows]);

	const openFloatingWindow = useCallback((id: FloatingWindowId) => {
		setStartOpen(false);
		openWindow(id);
	}, [openWindow]);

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
			if (url.origin !== location.origin || !isSpaRoutePath(url.pathname)) return;
			event.preventDefault();
			void navigateSpa(url.pathname + url.search);
		};
		document.addEventListener('click', onDocumentClick);
		return () => document.removeEventListener('click', onDocumentClick);
	}, [navigateSpa]);

	const closeStart = useCallback(() => setStartOpen(false), []);
	const toggleStart = useCallback(() => setStartOpen(prev => !prev), []);

	return (
		<div className="os-root" data-route={routeAttr(route)}>
			{route.kind === 'desktop' && (
				<DesktopHome
					onNavigate={href => { void navigateSpa(href); }}
					onOpenWindow={openFloatingWindow}
				/>
			)}

			{route.kind === 'word-ladder' && (
				<Suspense fallback={null}>
					<WordLadderTool />
				</Suspense>
			)}

			{route.kind === 'prime-factorization' && (
				<Suspense fallback={null}>
					<PrimeFactorizationTool />
				</Suspense>
			)}

			{(route.kind === 'notebook' || route.kind === 'notebook-login') && (
				<div className="notebook-root">
					<NotebookApp pathname={pathname} />
				</div>
			)}

			{route.kind === 'not-found' && <NotFoundPage />}

			<WindowOverlay />

			<StartMenu
				open={startOpen}
				onClose={closeStart}
				onNavigate={href => { void navigateSpa(href); }}
				onOpenWindow={openFloatingWindow}
				startBtnRef={startBtnRef}
			/>

			<Taskbar
				route={route}
				startOpen={startOpen}
				onToggleStart={toggleStart}
				startBtnRef={startBtnRef}
			/>

			<span className="sr-only" id="live-status" aria-live="polite">
				{liveStatus}
			</span>
		</div>
	);
}

function PopstateBridge({
	onPop,
}: {
	onPop: () => void;
}) {
	const { flushLeaveGuard } = useSession();

	useEffect(() => {
		const popped = () => {
			flushLeaveGuard();
			onPop();
		};
		window.addEventListener('popstate', popped);
		return () => window.removeEventListener('popstate', popped);
	}, [flushLeaveGuard, onPop]);

	return null;
}

export function OsShell() {
	const [pathname, setPathname] = useState(() => location.pathname);
	const [visit, setVisit] = useState(0);

	const bumpVisit = useCallback(() => {
		setPathname(location.pathname);
		setVisit(v => v + 1);
	}, []);

	const route = parseOsRoute(pathname);

	return (
		<WinampProvider>
			<OsAppearanceProvider>
				<SessionProvider
					routeKind={route.kind}
					pathname={pathname}
					visit={visit}
				>
					<PopstateBridge onPop={bumpVisit} />
					<WindowManagerProvider>
						<OsShellContent route={route} pathname={pathname} />
					</WindowManagerProvider>
				</SessionProvider>
			</OsAppearanceProvider>
		</WinampProvider>
	);
}
