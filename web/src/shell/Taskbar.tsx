import { useEffect, useState } from 'react';
import { Skull } from 'lucide-react';
import { clock } from '../../contestTime';
import {
	BreadRunIcon,
	ErrorIcon,
	GamesFolderIcon,
	LeetCodeIcon,
	MinesweeperIcon,
	PrimeIcon,
	SkiFreeIcon,
	SnowflakeIcon,
	SolitaireIcon,
	StartFlagIcon,
	ThemeToggleIcon,
	WinampIcon,
	WordLadderIcon,
} from './Icons';
import { useOsAppearance } from './OsAppearanceContext';
import { routeTaskInfo, type OsRoute } from './router';
import { useSession } from './SessionContext';
import { useWinamp } from './WinampContext';
import { FLOATING_WINDOWS, useWindowManager, type FloatingWindowId } from './WindowManagerContext';

const timeFormatter = new Intl.DateTimeFormat('ru-RU', {
	hour: '2-digit',
	minute: '2-digit',
});

function TaskWindowIcon({ id }: { id: FloatingWindowId }) {
	switch (id) {
		case 'win-games':
			return <GamesFolderIcon size={14} />;
		case 'win-minesweeper':
			return <MinesweeperIcon size={14} />;
		case 'win-solitaire':
			return <SolitaireIcon size={14} />;
		case 'win-skifree':
			return <SkiFreeIcon size={14} />;
		case 'win-breadrun':
			return <BreadRunIcon size={14} />;
		case 'win-winamp':
			return <WinampIcon size={14} />;
		case 'win-about':
			return <img src="/favicon.svg" width={14} height={14} alt="" aria-hidden="true" />;
	}
}

function RouteTaskIcon({ kind }: { kind: 'notebook' | 'word-ladder' | 'prime' | 'error' }) {
	switch (kind) {
		case 'notebook':
			return <LeetCodeIcon size={14} />;
		case 'word-ladder':
			return <WordLadderIcon size={14} />;
		case 'prime':
			return <PrimeIcon size={14} />;
		case 'error':
			return <ErrorIcon size={14} />;
	}
}

export function Taskbar({
	route,
	startOpen,
	onToggleStart,
	startBtnRef,
}: {
	route: OsRoute;
	startOpen: boolean;
	onToggleStart: () => void;
	startBtnRef: React.RefObject<HTMLButtonElement | null>;
}) {
	const { holiday, toggleTheme, toggleHoliday } = useOsAppearance();
	const { user, contest, contestLeft } = useSession();
	const wm = useWindowManager();
	const wa = useWinamp();

	const [clockText, setClockText] = useState(() => timeFormatter.format(new Date()));

	useEffect(() => {
		const update = () => setClockText(timeFormatter.format(new Date()));
		update();
		const timer = window.setInterval(update, 30_000);
		return () => window.clearInterval(timer);
	}, []);

	const routeTask = routeTaskInfo(route);
	const isNotebookRoute = route.kind === 'notebook' || route.kind === 'notebook-login';
	const winampWindow = wm.windows['win-winamp'];
	const winampVisible = winampWindow.open && !winampWindow.minimized;
	const showWinampPill = wa.status !== 'stopped' && !winampVisible;

	return (
		<footer className="taskbar">
			<button
				ref={startBtnRef}
				type="button"
				className="w95-btn start-btn"
				id="start-btn"
				aria-expanded={startOpen ? 'true' : 'false'}
				aria-controls="start-menu"
				data-active={startOpen ? 'true' : 'false'}
				onClick={event => {
					event.stopPropagation();
					onToggleStart();
				}}
			>
				<StartFlagIcon />
				<span>Пуск</span>
			</button>

			<span className="taskbar-divider" aria-hidden="true" />

			<div className="taskbar-tasks" id="taskbar-tasks" role="toolbar" aria-label="Открытые окна">
				{routeTask && (
					routeTask.icon === 'error' ? (
						<span className="w95-btn task-btn" data-active={wm.activeId === null ? 'true' : 'false'}>
							<RouteTaskIcon kind="error" />
							<span className="task-label">{routeTask.label}</span>
						</span>
					) : (
						<button
							type="button"
							className="w95-btn task-btn"
							data-active={wm.activeId === null ? 'true' : 'false'}
							aria-pressed={wm.activeId === null ? 'true' : 'false'}
							onClick={() => wm.deactivateFloatingWindows()}
						>
							<RouteTaskIcon kind={routeTask.icon} />
							<span className="task-label">{routeTask.label}</span>
						</button>
					)
				)}

				{wm.openOrder.map(id => {
					const st = wm.windows[id];
					if (!st.open) return null;
					const active = st.active && !st.minimized;
					return (
						<button
							key={id}
							type="button"
							className="w95-btn task-btn"
							data-task-window={id}
							data-active={active ? 'true' : 'false'}
							aria-pressed={active ? 'true' : 'false'}
							onClick={() => wm.toggleTaskWindow(id)}
						>
							<TaskWindowIcon id={id} />
							<span className="task-label">{FLOATING_WINDOWS[id].taskTitle}</span>
						</button>
					);
				})}
			</div>

			{user && contest && contestLeft > 0 && (
				<a
					className="taskbar-contest-pill tabular"
					href={`/leetcode/contests/${contest.id}`}
					title="Открыть активный контест Мясорубка"
				>
					<Skull size={14} aria-hidden="true" />
					{isNotebookRoute ? (
						<span>{clock(contestLeft)}</span>
					) : (
						<span role="timer" aria-label="До конца контеста">
							{clock(contestLeft)}
						</span>
					)}
				</a>
			)}

			{showWinampPill && (
				<button
					type="button"
					className="taskbar-winamp-pill"
					aria-label={`Показать Winamp: ${wa.currentTrack.title}`}
					title={`Winamp: ${wa.currentTrack.artist} - ${wa.currentTrack.title}`}
					onClick={() => wm.openWindow('win-winamp')}
				>
					<span aria-hidden="true">{wa.status === 'playing' ? '▶' : '❚❚'}</span>
					<span className="taskbar-winamp-label">{wa.currentTrack.title}</span>
				</button>
			)}

			<div className="taskbar-tray">
				<button
					type="button"
					className="tray-holiday-btn"
					id="tray-holiday-btn"
					aria-pressed={holiday === 'on' ? 'true' : 'false'}
					aria-label="Переключить новогоднее оформление"
					title={holiday === 'on' ? 'Новогоднее оформление: вкл' : 'Новогоднее оформление: выкл'}
					onClick={toggleHoliday}
				>
					<SnowflakeIcon />
				</button>
				<button
					type="button"
					className="tray-theme-btn"
					aria-label="Переключить тему Классика 95 / Тёмная 95"
					title="Переключить тему Классика 95 / Тёмная 95"
					onClick={toggleTheme}
				>
					<ThemeToggleIcon />
				</button>
				<span className="tray-clock tabular" data-clock>
					{clockText}
				</span>
			</div>
		</footer>
	);
}
