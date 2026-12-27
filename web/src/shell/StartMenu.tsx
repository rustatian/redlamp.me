import { useEffect, useRef, useState } from 'react';
import { useOsAppearance } from './OsAppearanceContext';
import type { FloatingWindowId } from './WindowManagerContext';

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
	startBtnRef: React.RefObject<HTMLButtonElement | null>;
}) {
	const { theme, holiday, toggleTheme, toggleHoliday } = useOsAppearance();
	const menuRef = useRef<HTMLDivElement | null>(null);
	const [programsOpen, setProgramsOpen] = useState(false);
	const [hoverOpened, setHoverOpened] = useState(false);

	useEffect(() => {
		if (!open) {
			setProgramsOpen(false);
			setHoverOpened(false);
			return;
		}
		const onDocClick = (event: MouseEvent) => {
			const target = event.target as Node | null;
			if (!target) return;
			if (menuRef.current?.contains(target)) return;
			if (startBtnRef.current?.contains(target)) return;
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
				<div
					className="start-submenu-wrap"
					onMouseEnter={() => {
						if (!programsOpen) {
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
						aria-expanded={programsOpen ? 'true' : 'false'}
						onClick={event => {
							event.stopPropagation();
							if (!programsOpen || hoverOpened) {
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
					<div className="start-submenu" id="programs-sub" hidden={!programsOpen}>
						<button type="button" className="start-item" onClick={() => launchRoute('/')}>
							Рабочий стол
						</button>
						<button type="button" className="start-item" onClick={() => launchRoute('/leetcode')}>
							Тетрадь LeetCode
						</button>
						<button type="button" className="start-item" onClick={() => launchRoute('/tools/word-ladder')}>
							Word Ladder: Graph и BFS
						</button>
						<button type="button" className="start-item" onClick={() => launchRoute('/tools/prime-factorization')}>
							Простые множители
						</button>
						<button type="button" className="start-item" onClick={() => launchWindow('win-winamp')}>
							Winamp
						</button>
						<hr className="start-sep" />
						<button type="button" className="start-item" onClick={() => launchWindow('win-games')}>
							Папка «Игры»
						</button>
						<button type="button" className="start-item" onClick={() => launchWindow('win-minesweeper')}>
							Сапёр
						</button>
						<button type="button" className="start-item" onClick={() => launchWindow('win-solitaire')}>
							Косынка
						</button>
						<button type="button" className="start-item" onClick={() => launchWindow('win-skifree')}>
							SkiFree
						</button>
						<button type="button" className="start-item" onClick={() => launchWindow('win-breadrun')}>
							Поход за хлебом
						</button>
					</div>
				</div>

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
					data-theme-label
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
					data-holiday-label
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
