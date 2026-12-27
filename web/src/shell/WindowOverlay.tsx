import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { GameHandle, GameMountApi } from '../apps/games/types';
import { WinampWindow } from '../apps/winamp/WinampWindow';
import {
	BreadRunIcon,
	GamesFolderIcon,
	MinesweeperIcon,
	SkiFreeIcon,
	SolitaireIcon,
	WinampIcon,
} from './Icons';
import { useOsAppearance } from './OsAppearanceContext';
import { useWinamp } from './WinampContext';
import { FLOATING_WINDOWS, useWindowManager, type FloatingWindowId } from './WindowManagerContext';

type GameWindowId = 'win-minesweeper' | 'win-solitaire' | 'win-skifree' | 'win-breadrun';

interface GameModule {
	mount: (container: HTMLElement, api: GameMountApi) => GameHandle;
}

function loadGameModule(id: GameWindowId): Promise<GameModule> {
	switch (id) {
		case 'win-minesweeper':
			return import('../apps/games/minesweeper');
		case 'win-solitaire':
			return import('../apps/games/solitaire');
		case 'win-skifree':
			return import('../apps/games/skifree');
		case 'win-breadrun':
			return import('../apps/games/breadrun');
	}
}

const GAME_INITIAL_STATUS: Record<GameWindowId, string> = {
	'win-minesweeper': 'ЛКМ - открыть · ПКМ - флаг',
	'win-solitaire': 'Перетаскивайте карты · Двойной клик отправляет в дом',
	'win-skifree': 'Стрелки или мышь - ехать · F - ускорение · Пробел - прыжок',
	'win-breadrun': 'Победи босса и доставь хлеб домой.',
};

const GAME_CLASS: Record<GameWindowId, string> = {
	'win-minesweeper': 'win-game win-minesweeper',
	'win-solitaire': 'win-game win-solitaire',
	'win-skifree': 'win-game win-skifree',
	'win-breadrun': 'win-game win-breadrun',
};

const GAMES_FOLDER_ITEMS: readonly {
	id: GameWindowId;
	label: string;
	exe: string;
	desc: string;
	icon: () => ReactNode;
}[] = [
	{
		id: 'win-minesweeper',
		label: 'Сапёр',
		exe: 'winmine.exe',
		desc: 'Классический Сапёр: Новичок, Любитель и Профи',
		icon: () => <MinesweeperIcon size={32} />,
	},
	{
		id: 'win-solitaire',
		label: 'Косынка',
		exe: 'sol.exe',
		desc: 'Пасьянс Косынка: по 1 или 3 карты, отмена хода и автосбор',
		icon: () => <SolitaireIcon size={32} />,
	},
	{
		id: 'win-skifree',
		label: 'SkiFree',
		exe: 'ski32.exe',
		desc: 'Горнолыжная аркада с трамплинами и Йети на отметке 2000 м',
		icon: () => <SkiFreeIcon size={32} />,
	},
	{
		id: 'win-breadrun',
		label: 'Поход за хлебом',
		exe: 'breadrun.exe',
		desc: 'Пробейся с папой через двор, метро и хлебзавод. Доставь хлеб домой!',
		icon: () => <BreadRunIcon size={32} />,
	},
];

function WindowTitleIcon({ id }: { id: FloatingWindowId }) {
	switch (id) {
		case 'win-games':
			return <GamesFolderIcon size={16} />;
		case 'win-minesweeper':
			return <MinesweeperIcon size={16} />;
		case 'win-solitaire':
			return <SolitaireIcon size={16} />;
		case 'win-skifree':
			return <SkiFreeIcon size={16} />;
		case 'win-breadrun':
			return <BreadRunIcon size={16} />;
		case 'win-winamp':
			return <WinampIcon size={14} />;
		case 'win-about':
			return <img src="/favicon.svg" width={16} height={16} alt="" aria-hidden="true" />;
	}
}

function FloatingWindowFrame({
	id,
	className,
	extraDataAttrs,
	renderTitlebar,
	children,
}: {
	id: FloatingWindowId;
	className: string;
	extraDataAttrs?: Record<string, string>;
	renderTitlebar?: (dragHandlers: {
		onPointerDown: (event: React.PointerEvent<HTMLDivElement>) => void;
		onPointerMove: (event: React.PointerEvent<HTMLDivElement>) => void;
		onPointerUp: (event: React.PointerEvent<HTMLDivElement>) => void;
		onPointerCancel: (event: React.PointerEvent<HTMLDivElement>) => void;
		onLostPointerCapture: (event: React.PointerEvent<HTMLDivElement>) => void;
		onDoubleClick: (event: React.MouseEvent<HTMLDivElement>) => void;
	}) => ReactNode;
	children: ReactNode;
}) {
	const wm = useWindowManager();
	const spec = FLOATING_WINDOWS[id];
	const state = wm.windows[id];
	const sectionRef = useRef<HTMLElement | null>(null);
	const dragRef = useRef<{
		pointerId: number;
		startX: number;
		startY: number;
		origLeft: number;
		origTop: number;
		width: number;
	} | null>(null);
	const resizeRef = useRef<{
		pointerId: number;
		startX: number;
		startY: number;
		origW: number;
		origH: number;
		left: number;
		top: number;
	} | null>(null);

	const clearPointerInteraction = useCallback(() => {
		if (!dragRef.current && !resizeRef.current) return;
		dragRef.current = null;
		resizeRef.current = null;
		delete document.body.dataset.dragging;
	}, []);

	useEffect(() => {
		window.addEventListener('blur', clearPointerInteraction);
		return () => {
			window.removeEventListener('blur', clearPointerInteraction);
			clearPointerInteraction();
		};
	}, [clearPointerInteraction]);

	const setRef = useCallback((el: HTMLElement | null) => {
		sectionRef.current = el;
		wm.registerWindowEl(id, el);
	}, [id, wm]);

	const onDragStart = (event: React.PointerEvent<HTMLDivElement>) => {
		if (event.button !== 0) return;
		if ((event.target as Element).closest('.w95-win-controls')) return;
		if (state.maximized) return;
		const winEl = sectionRef.current;
		const layerEl = winEl?.parentElement;
		if (!winEl || !layerEl) return;

		wm.focusWindow(id);
		document.body.dataset.dragging = 'true';
		window.getSelection?.()?.removeAllRanges();
		const rect = winEl.getBoundingClientRect();
		const layerRect = layerEl.getBoundingClientRect();
		dragRef.current = {
			pointerId: event.pointerId,
			startX: event.clientX,
			startY: event.clientY,
			origLeft: rect.left - layerRect.left,
			origTop: rect.top - layerRect.top,
			width: rect.width,
		};
		try {
			event.currentTarget.setPointerCapture(event.pointerId);
		} catch {
			/* Synthetic pointer events may have no active pointer id. */
		}
	};

	const onDragMove = (event: React.PointerEvent<HTMLDivElement>) => {
		const drag = dragRef.current;
		const winEl = sectionRef.current;
		if (!drag || !winEl || event.pointerId !== drag.pointerId) return;
		const { width: dw, height: dh } = wm.getBounds();
		const rawLeft = drag.origLeft + (event.clientX - drag.startX);
		const rawTop = drag.origTop + (event.clientY - drag.startY);
		const minVisible = Math.min(drag.width, 96);
		const clampedLeft = Math.min(Math.max(rawLeft, -(drag.width - minVisible)), dw - minVisible);
		const clampedTop = Math.min(Math.max(rawTop, 0), dh - 32);
		winEl.style.left = `${Math.round(clampedLeft)}px`;
		winEl.style.top = `${Math.round(clampedTop)}px`;
	};

	const onDragEnd = (event: React.PointerEvent<HTMLDivElement>) => {
		const drag = dragRef.current;
		if (!drag || event.pointerId !== drag.pointerId) return;
		if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
			try {
				event.currentTarget.releasePointerCapture(event.pointerId);
			} catch {
				/* Capture may already have been released. */
			}
		}
		delete document.body.dataset.dragging;
		dragRef.current = null;
	};

	const onTitleDoubleClick = (event: React.MouseEvent<HTMLDivElement>) => {
		if ((event.target as Element).closest('.w95-win-controls')) return;
		wm.toggleMaximize(id);
	};

	const onResizeStart = (event: React.PointerEvent<HTMLDivElement>) => {
		if (event.button !== 0 || state.maximized || !spec.resizable) return;
		event.stopPropagation();
		const winEl = sectionRef.current;
		const layerEl = winEl?.parentElement;
		if (!winEl || !layerEl) return;

		wm.focusWindow(id);
		document.body.dataset.dragging = 'true';
		window.getSelection?.()?.removeAllRanges();
		const rect = winEl.getBoundingClientRect();
		const layerRect = layerEl.getBoundingClientRect();
		resizeRef.current = {
			pointerId: event.pointerId,
			startX: event.clientX,
			startY: event.clientY,
			origW: rect.width,
			origH: rect.height,
			left: rect.left - layerRect.left,
			top: rect.top - layerRect.top,
		};
		try {
			event.currentTarget.setPointerCapture(event.pointerId);
		} catch {
			/* Synthetic pointer events may have no active pointer id. */
		}
	};

	const onResizeMove = (event: React.PointerEvent<HTMLDivElement>) => {
		const resize = resizeRef.current;
		const winEl = sectionRef.current;
		if (!resize || !winEl || event.pointerId !== resize.pointerId) return;
		const { width: dw, height: dh } = wm.getBounds();
		const maxW = Math.max(spec.minW, dw - resize.left);
		const maxH = Math.max(spec.minH, dh - resize.top);
		const nextW = Math.min(Math.max(spec.minW, resize.origW + (event.clientX - resize.startX)), maxW);
		const nextH = Math.min(Math.max(spec.minH, resize.origH + (event.clientY - resize.startY)), maxH);
		winEl.style.width = `${Math.round(nextW)}px`;
		winEl.style.height = `${Math.round(nextH)}px`;
	};

	const onResizeEnd = (event: React.PointerEvent<HTMLDivElement>) => {
		const resize = resizeRef.current;
		if (!resize || event.pointerId !== resize.pointerId) return;
		if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
			try {
				event.currentTarget.releasePointerCapture(event.pointerId);
			} catch {
				/* Capture may already have been released. */
			}
		}
		delete document.body.dataset.dragging;
		resizeRef.current = null;
	};

	const dragHandlers = {
		onPointerDown: onDragStart,
		onPointerMove: onDragMove,
		onPointerUp: onDragEnd,
		onPointerCancel: onDragEnd,
		onLostPointerCapture: onDragEnd,
		onDoubleClick: onTitleDoubleClick,
	};

	return (
		<section
			ref={setRef}
			id={id}
			className={`w95-window ${className}`}
			aria-label={spec.ariaLabel}
			data-open={state.open ? 'true' : 'false'}
			data-active={state.active ? 'true' : 'false'}
			data-minimized={state.minimized ? 'true' : 'false'}
			data-maximized={state.maximized ? 'true' : 'false'}
			data-resizable={spec.resizable ? 'true' : 'false'}
			data-task-title={spec.taskTitle}
			style={{ zIndex: state.zIndex }}
			onPointerDown={() => {
				if (!state.active) wm.focusWindow(id);
			}}
			{...extraDataAttrs}
		>
			{renderTitlebar ? (
				renderTitlebar(dragHandlers)
			) : (
				<div className="w95-titlebar" data-drag-handle {...dragHandlers}>
					<div className="w95-title-left">
						<WindowTitleIcon id={id} />
						<span className="w95-title-text">{spec.titleText}</span>
					</div>
					<div className="w95-win-controls">
						{id !== 'win-about' && (
							<button
								type="button"
								className="w95-ctrl-btn"
								data-win-action="minimize"
								aria-label={`Свернуть ${spec.ariaLabel}`}
								title="Свернуть"
								onClick={() => wm.minimizeWindow(id)}
							>
								_
							</button>
						)}
						{spec.resizable && (
							<button
								type="button"
								className="w95-ctrl-btn"
								data-win-action="maximize"
								aria-label={`Развернуть или восстановить ${spec.ariaLabel}`}
								title="Развернуть"
								onClick={() => wm.toggleMaximize(id)}
							>
								□
							</button>
						)}
						<button
							type="button"
							className="w95-ctrl-btn"
							data-win-action="close"
							aria-label={`Закрыть ${spec.ariaLabel}`}
							title="Закрыть"
							onClick={() => wm.closeWindow(id)}
						>
							×
						</button>
					</div>
				</div>
			)}

			{children}

			{spec.resizable && (
				<div
					className="w95-resize-handle"
					data-resize-handle
					aria-hidden="true"
					onPointerDown={onResizeStart}
					onPointerMove={onResizeMove}
					onPointerUp={onResizeEnd}
					onPointerCancel={onResizeEnd}
					onLostPointerCapture={onResizeEnd}
				/>
			)}
		</section>
	);
}

function GameWindow({ id }: { id: GameWindowId }) {
	const { windows, clampWindow } = useWindowManager();
	const { announce } = useOsAppearance();
	const state = windows[id];
	const stateRef = useRef(state);
	stateRef.current = state;

	const mountRef = useRef<HTMLDivElement | null>(null);
	const handleRef = useRef<GameHandle | null>(null);
	const visListenersRef = useRef(new Set<(visible: boolean) => void>());
	const [status, setStatus] = useState(GAME_INITIAL_STATUS[id]);

	const visible = state.open && !state.minimized;

	// Lazy-load and mount ES-module game when opened; dispose cleanly on close.
	useEffect(() => {
		if (!state.open) {
			visListenersRef.current.clear();
			handleRef.current?.dispose();
			handleRef.current = null;
			if (mountRef.current) mountRef.current.textContent = '';
			setStatus(GAME_INITIAL_STATUS[id]);
			return;
		}

		let cancelled = false;
		const mountEl = mountRef.current;
		if (!mountEl) return;
		setStatus('Загрузка игры...');

		void loadGameModule(id)
			.then(mod => {
				if (cancelled || !mountRef.current) return;
				const winEl = mountRef.current.closest<HTMLElement>('.w95-window');
				if (!winEl) return;

				const api: GameMountApi = {
					setStatus: text => setStatus(text),
					fitWindow: () => {
						window.requestAnimationFrame(() => clampWindow(id));
					},
					onVisibilityChange: cb => {
						visListenersRef.current.add(cb);
						return () => {
							visListenersRef.current.delete(cb);
						};
					},
					windowEl: winEl,
					isVisible: () => {
						const cur = stateRef.current;
						return cur.open && !cur.minimized;
					},
					isActive: () => {
						const cur = stateRef.current;
						return cur.open && !cur.minimized && cur.active;
					},
					announce,
				};

				mountRef.current.textContent = '';
				handleRef.current = mod.mount(mountRef.current, api);
				clampWindow(id);
				const nowVisible = stateRef.current.open && !stateRef.current.minimized;
				for (const cb of visListenersRef.current) {
					try { cb(nowVisible); } catch { /* Ignore visibility listener error. */ }
				}
			})
			.catch(() => {
				if (cancelled) return;
				if (mountRef.current) mountRef.current.textContent = 'Не удалось загрузить игру.';
				setStatus('Ошибка загрузки');
				announce('Не удалось загрузить игру');
			});

		return () => {
			cancelled = true;
			handleRef.current?.dispose();
			handleRef.current = null;
			visListenersRef.current.clear();
		};
	}, [announce, clampWindow, id, state.open]);

	// Notify game when minimized or restored while open.
	useEffect(() => {
		if (!state.open) return;
		for (const cb of visListenersRef.current) {
			try { cb(visible); } catch { /* Ignore visibility listener error. */ }
		}
	}, [state.open, visible]);

	return (
		<FloatingWindowFrame id={id} className={GAME_CLASS[id]}>
			<div ref={mountRef} className="game-host" data-game-mount />
			<div className="w95-statusbar tabular">
				<span className="status-cell status-grow" data-game-status>
					{status}
				</span>
			</div>
		</FloatingWindowFrame>
	);
}

function GamesFolderWindow() {
	const wm = useWindowManager();
	const [selectedId, setSelectedId] = useState<GameWindowId | null>(null);
	const [statusText, setStatusText] = useState('Выберите игру и нажмите Enter или дважды кликните');

	return (
		<FloatingWindowFrame id="win-games" className="win-games">
			<div className="w95-menubar" role="toolbar" aria-label="Меню папки Игры">
				<button type="button" className="w95-menu-btn" onClick={() => wm.closeWindow('win-games')}>
					Файл: Закрыть
				</button>
				<button type="button" className="w95-menu-btn" onClick={() => wm.openWindow('win-about')}>
					Справка: О системе
				</button>
			</div>

			<div className="w95-pane explorer-view" tabIndex={0}>
				<div className="explorer-grid" id="games-folder-grid">
					{GAMES_FOLDER_ITEMS.map(item => (
						<button
							key={item.id}
							type="button"
							className="folder-item"
							data-folder-icon
							data-selected={selectedId === item.id ? 'true' : 'false'}
							onClick={() => {
								setSelectedId(item.id);
								setStatusText(item.desc);
								if (window.matchMedia?.('(pointer: coarse)').matches) {
									wm.openWindow(item.id);
								}
							}}
							onDoubleClick={() => wm.openWindow(item.id)}
							onKeyDown={event => {
								if (event.key === 'Enter' || event.key === ' ') {
									event.preventDefault();
									wm.openWindow(item.id);
								}
							}}
						>
							{item.icon()}
							<span className="folder-label">{item.label}</span>
							<span className="folder-exe">{item.exe}</span>
						</button>
					))}
				</div>
			</div>

			<div className="w95-statusbar tabular">
				<span className="status-cell status-grow" id="games-status">
					{statusText}
				</span>
				<span className="status-cell" id="games-count">
					Объектов: {GAMES_FOLDER_ITEMS.length}
				</span>
			</div>
		</FloatingWindowFrame>
	);
}

function AboutWindow() {
	const wm = useWindowManager();
	const year = new Date().getFullYear();

	return (
		<FloatingWindowFrame id="win-about" className="win-about">
			<div className="dialog-body">
				<div className="about-head">
					<img src="/favicon.svg" width={40} height={40} alt="" aria-hidden="true" />
					<div>
						<p className="about-name">
							REDLAMP 95{__APP_VERSION__ ? ` · v${__APP_VERSION__}` : ''}
						</p>
						<p className="about-sub">© {year} redlamp.me</p>
					</div>
				</div>
				<div className="about-specs">
					<p>Рабочий стол redlamp.me с Тетрадью LeetCode, визуализаторами алгоритмов и классическими играми.</p>
					<p>Оболочка работает как единое SPA на Vite и React. Серверная часть работает на Node.js и PostgreSQL.</p>
				</div>
				<div className="dialog-actions">
					<button
						type="button"
						className="w95-btn w95-btn-primary"
						data-win-action="close"
						onClick={() => wm.closeWindow('win-about')}
					>
						ОК
					</button>
				</div>
			</div>
		</FloatingWindowFrame>
	);
}

export function WindowOverlay() {
	const { windows, registerLayerEl, clampWindow, minimizeWindow, closeWindow } = useWindowManager();
	const wa = useWinamp();

	const fitWinamp = useCallback(() => {
		window.requestAnimationFrame(() => clampWindow('win-winamp'));
	}, [clampWindow]);

	return (
		<div ref={registerLayerEl} className="window-layer" id="window-layer">
			<GamesFolderWindow />
			<GameWindow id="win-minesweeper" />
			<GameWindow id="win-solitaire" />
			<GameWindow id="win-skifree" />
			<GameWindow id="win-breadrun" />

			<FloatingWindowFrame
				id="win-winamp"
				className="win-winamp"
				extraDataAttrs={{ 'data-shade': wa.shade ? 'true' : 'false' }}
				renderTitlebar={dragHandlers => (
					<div className="w95-titlebar wa-titlebar" data-drag-handle {...dragHandlers}>
						<div className="w95-title-left wa-title-left">
							<WinampIcon size={14} />
							<span className="wa-gold-bar" aria-hidden="true" />
							<span className="w95-title-text wa-title-word">WINAMP</span>
							<span className="wa-gold-bar" aria-hidden="true" />
						</div>
						<div className="w95-win-controls">
							<button
								type="button"
								className="w95-ctrl-btn wa-ctrl-btn"
								data-win-action="minimize"
								aria-label="Свернуть Winamp"
								title="Свернуть"
								onClick={() => minimizeWindow('win-winamp')}
							>
								_
							</button>
							<button
								type="button"
								className="w95-ctrl-btn wa-ctrl-btn"
								data-winamp-shade
								aria-label="Компактный режим Winamp"
								aria-pressed={wa.shade ? 'true' : 'false'}
								title="Компактный режим"
								onClick={() => {
									wa.toggleShade();
									fitWinamp();
								}}
							>
								▬
							</button>
							<button
								type="button"
								className="w95-ctrl-btn wa-ctrl-btn"
								data-win-action="close"
								aria-label="Закрыть Winamp"
								title="Закрыть"
								onClick={() => closeWindow('win-winamp')}
							>
								×
							</button>
						</div>
					</div>
				)}
			>
				<div className="wa-host" data-game-mount>
					<WinampWindow open={windows['win-winamp'].open} onFitWindow={fitWinamp} />
				</div>
			</FloatingWindowFrame>

			<AboutWindow />
		</div>
	);
}
