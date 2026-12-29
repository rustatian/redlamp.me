import { useEffect, useRef, useState, type RefObject } from 'react';
import { useOsAppearance } from './OsAppearanceContext';
import type { FloatingWindowId } from './WindowManagerContext';

function ProgramsSubmenu({
	open,
	onLaunchRoute,
	onLaunchWindow,
}: {
	open: boolean;
	onLaunchRoute: (href: string) => void;
	onLaunchWindow: (id: FloatingWindowId) => void;
}) {
	const [programsOpen, setProgramsOpen] = useState(false);
	const [hoverOpened, setHoverOpened] = useState(false);
	const showPrograms = open && programsOpen;

	return (
		<div
			className="start-submenu-wrap"
			onMouseEnter={() => {
				if (!showPrograms) {
					setProgramsOpen(true);
					setHoverOpened(true);
				}
			}}
			onMouseLeave={() => {
				setProgramsOpen(false);
				setHoverOpened(false);
			}}
		>
			<button
				type="button"
				className="start-item start-has-sub"
				data-submenu-toggle="programs-sub"
				aria-expanded={showPrograms ? 'true' : 'false'}
				onClick={event => {
					event.stopPropagation();
					if (!showPrograms || hoverOpened) {
						setProgramsOpen(true);
						setHoverOpened(false);
					} else {
						setProgramsOpen(false);
					}
				}}
			>
				<span>Программы</span>
				<span aria-hidden="true">▸</span>
			</button>
			<div className="start-submenu" id="programs-sub" hidden={!showPrograms}>
				<button type="button" className="start-item" onClick={() => onLaunchRoute('/')}>
					Рабочий стол
				</button>
				<button type="button" className="start-item" onClick={() => onLaunchRoute('/leetcode')}>
					Тетрадь LeetCode
				</button>
				<button type="button" className="start-item" onClick={() => onLaunchRoute('/tools/word-ladder')}>
					Word Ladder: Graph и BFS
				</button>
				<button type="button" className="start-item" onClick={() => onLaunchRoute('/tools/prime-factorization')}>
					Простые множители
				</button>
				<button type="button" className="start-item" onClick={() => onLaunchWindow('win-winamp')}>
					Winamp
				</button>
				<hr className="start-sep" />
				<button type="button" className="start-item" onClick={() => onLaunchWindow('win-games')}>
					Папка «Игры»
				</button>
				<button type="button" className="start-item" onClick={() => onLaunchWindow('win-minesweeper')}>
					Сапёр
				</button>
				<button type="button" className="start-item" onClick={() => onLaunchWindow('win-solitaire')}>
					Косынка
				</button>
				<button type="button" className="start-item" onClick={() => onLaunchWindow('win-skifree')}>
					SkiFree
				</button>
				<button type="button" className="start-item" onClick={() => onLaunchWindow('win-breadrun')}>
					Поход за хлебом
				</button>
			</div>
		</div>
	);
}

export function StartMenu({
	open,
	onClose,
	onNavigate,
	onOpenWindow,
	startBtnRef,
}: {
	open: boolean;
	onClose: () => void;
	onNavigate: (href: string) => void;
	onOpenWindow: (id: FloatingWindowId) => void;
	startBtnRef: RefObject<HTMLButtonElement | null>;
}) {
	const { theme, holiday, toggleTheme, toggleHoliday } = useOsAppearance();
	const menuRef = useRef<HTMLDivElement | null>(null);

	useEffect(() => {
		if (!open) return;
		const onDocClick = (event: MouseEvent) => {
			if (!(event.target instanceof Node)) return;
			if (menuRef.current?.contains(event.target)) return;
			if (startBtnRef.current?.contains(event.target)) return;
			onClose();
		};
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === 'Escape') {
				onClose();
				startBtnRef.current?.focus();
			}
		};
		document.addEventListener('click', onDocClick);
		document.addEventListener('keydown', onKeyDown);
		return () => {
			document.removeEventListener('click', onDocClick);
			document.removeEventListener('keydown', onKeyDown);
		};
	}, [open, onClose, startBtnRef]);

	const launchRoute = (href: string) => {
		onClose();
		onNavigate(href);
	};

	const launchWindow = (id: FloatingWindowId) => {
		onClose();
		onOpenWindow(id);
	};

	return (
		<div ref={menuRef} id="start-menu" className="start-menu" hidden={!open}>
			<div className="start-banner" aria-hidden="true">
				<span>REDLAMP 95</span>
			</div>
			<div className="start-items">
				<ProgramsSubmenu
					key={open ? 'open' : 'closed'}
					open={open}
					onLaunchRoute={launchRoute}
					onLaunchWindow={launchWindow}
				/>

				<button type="button" className="start-item" onClick={() => launchRoute('/')}>
					Рабочий стол
				</button>
				<button type="button" className="start-item" onClick={() => launchRoute('/leetcode')}>
					Тетрадь LeetCode
				</button>
				<button type="button" className="start-item" onClick={() => launchRoute('/tools/word-ladder')}>
					Word Ladder
				</button>
				<button type="button" className="start-item" onClick={() => launchRoute('/tools/prime-factorization')}>
					Простые множители
				</button>
				<button type="button" className="start-item" onClick={() => launchWindow('win-winamp')}>
					Winamp
				</button>
				<button type="button" className="start-item" onClick={() => launchWindow('win-games')}>
					Игры
				</button>

				<hr className="start-sep" />

				<button
					type="button"
					className="start-item"
					onClick={() => {
						onClose();
						toggleTheme();
					}}
				>
					{theme === 'dark' ? 'Тема: Классика 95' : 'Тема: Тёмная 95'}
				</button>
				<button
					type="button"
					className="start-item"
					onClick={() => {
						onClose();
						toggleHoliday();
					}}
				>
					{holiday === 'on' ? 'Новогодний декор: вкл' : 'Новогодний декор: выкл'}
				</button>

				<hr className="start-sep" />

				<button type="button" className="start-item" onClick={() => launchWindow('win-about')}>
					О системе REDLAMP 95...
				</button>
			</div>
		</div>
	);
}
