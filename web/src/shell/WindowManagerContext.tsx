import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useWinamp } from './WinampContext';

export const TASKBAR_HEIGHT = 38;

export type FloatingWindowId =
	| 'win-winamp'
	| 'win-games'
	| 'win-about'
	| 'win-minesweeper'
	| 'win-solitaire'
	| 'win-skifree'
	| 'win-breadrun';

interface FloatingWindowSpec {
	id: FloatingWindowId;
	taskTitle: string;
	titleText: string;
	ariaLabel: string;
	resizable: boolean;
	minW: number;
	minH: number;
	defaultW: number;
	defaultH: number;
}

export const FLOATING_WINDOWS: Record<FloatingWindowId, FloatingWindowSpec> = {
	'win-winamp': {
		id: 'win-winamp',
		taskTitle: 'Winamp',
		titleText: 'WINAMP',
		ariaLabel: 'Winamp',
		resizable: false,
		minW: 260,
		minH: 100,
		defaultW: 0,
		defaultH: 0,
	},
	'win-games': {
		id: 'win-games',
		taskTitle: 'Игры',
		titleText: 'C:\\REDLAMP\\ИГРЫ',
		ariaLabel: 'Папка Игры',
		resizable: true,
		minW: 340,
		minH: 240,
		defaultW: 520,
		defaultH: 360,
	},
	'win-about': {
		id: 'win-about',
		taskTitle: 'О системе',
		titleText: 'О системе REDLAMP 95',
		ariaLabel: 'О системе REDLAMP 95',
		resizable: false,
		minW: 300,
		minH: 200,
		defaultW: 0,
		defaultH: 0,
	},
	'win-minesweeper': {
		id: 'win-minesweeper',
		taskTitle: 'Сапёр',
		titleText: 'Сапёр',
		ariaLabel: 'Сапёр',
		resizable: false,
		minW: 260,
		minH: 180,
		defaultW: 0,
		defaultH: 0,
	},
	'win-solitaire': {
		id: 'win-solitaire',
		taskTitle: 'Косынка',
		titleText: 'Косынка',
		ariaLabel: 'Косынка',
		resizable: true,
		minW: 340,
		minH: 320,
		defaultW: 700,
		defaultH: 540,
	},
	'win-skifree': {
		id: 'win-skifree',
		taskTitle: 'SkiFree',
		titleText: 'SkiFree',
		ariaLabel: 'SkiFree',
		resizable: true,
		minW: 340,
		minH: 300,
		defaultW: 600,
		defaultH: 515,
	},
	'win-breadrun': {
		id: 'win-breadrun',
		taskTitle: 'Поход за хлебом',
		titleText: 'Поход за хлебом',
		ariaLabel: 'Поход за хлебом',
		resizable: true,
		minW: 360,
		minH: 300,
		defaultW: 1042,
		defaultH: 726,
	},
};

const FLOATING_WINDOW_IDS: readonly FloatingWindowId[] = [
	'win-games',
	'win-minesweeper',
	'win-solitaire',
	'win-skifree',
	'win-breadrun',
	'win-winamp',
	'win-about',
];

interface WindowState {
	open: boolean;
	minimized: boolean;
	maximized: boolean;
	active: boolean;
	zIndex: number;
	positioned: boolean;
	openSeq: number;
}

interface WindowManagerContextValue {
	windows: Record<FloatingWindowId, WindowState>;
	openOrder: FloatingWindowId[];
	activeId: FloatingWindowId | null;
	openWindow: (id: FloatingWindowId) => void;
	focusWindow: (id: FloatingWindowId) => void;
	minimizeWindow: (id: FloatingWindowId) => void;
	closeWindow: (id: FloatingWindowId) => void;
	toggleMaximize: (id: FloatingWindowId) => void;
	toggleTaskWindow: (id: FloatingWindowId) => void;
	deactivateFloatingWindows: () => void;
	registerLayerEl: (el: HTMLDivElement | null) => void;
	registerWindowEl: (id: FloatingWindowId, el: HTMLElement | null) => void;
	clampWindow: (id: FloatingWindowId) => void;
	getBounds: () => { width: number; height: number };
}

function initialWindowState(): WindowState {
	return {
		open: false,
		minimized: false,
		maximized: false,
		active: false,
		zIndex: 10,
		positioned: false,
		openSeq: 0,
	};
}

function createInitialState(): Record<FloatingWindowId, WindowState> {
	return {
		'win-winamp': initialWindowState(),
		'win-games': initialWindowState(),
		'win-about': initialWindowState(),
		'win-minesweeper': initialWindowState(),
		'win-solitaire': initialWindowState(),
		'win-skifree': initialWindowState(),
		'win-breadrun': initialWindowState(),
	};
}

const WindowManagerContext = createContext<WindowManagerContextValue | null>(null);

export function WindowManagerProvider({ children }: { children: ReactNode }) {
	const { stop: stopWinamp, setWindowVisible } = useWinamp();
	const [windows, setWindows] = useState<Record<FloatingWindowId, WindowState>>(createInitialState);
	const [openOrder, setOpenOrder] = useState<FloatingWindowId[]>([]);
	const [windowEls] = useState(() => new Map<FloatingWindowId, HTMLElement>());

	const layerElRef = useRef<HTMLDivElement | null>(null);
	const topZRef = useRef(10);
	const cascadeRef = useRef(0);
	const windowsRef = useRef(windows);

	useLayoutEffect(() => {
		windowsRef.current = windows;
	}, [windows]);

	const getBounds = useCallback(() => {
		const rect = layerElRef.current?.getBoundingClientRect();
		const width = rect ? Math.floor(rect.width) : window.innerWidth;
		const height = rect ? Math.floor(rect.height) : window.innerHeight - TASKBAR_HEIGHT;
		return {
			width: Math.max(320, width),
			height: Math.max(240, height),
		};
	}, []);

	const clampWindow = useCallback((id: FloatingWindowId) => {
		const el = windowEls.get(id);
		const st = windowsRef.current[id];
		if (!el || !st || !st.open || st.maximized) return;
		const spec = FLOATING_WINDOWS[id];
		if (!spec.resizable) {
			el.style.width = '';
			el.style.height = '';
		}
		const { width: dw, height: dh } = getBounds();
		let w = el.offsetWidth || spec.minW;
		let h = el.offsetHeight || spec.minH;
		if (w > dw - 8) {
			w = Math.max(240, dw - 8);
			el.style.width = `${w}px`;
		}
		if (h > dh - 8) {
			h = Math.max(180, dh - 8);
			el.style.height = `${h}px`;
		}

		let left = Number.parseInt(el.style.left, 10);
		let top = Number.parseInt(el.style.top, 10);
		if (Number.isNaN(left)) left = Math.max(4, Math.floor((dw - w) / 2));
		if (Number.isNaN(top)) top = Math.max(4, Math.floor((dh - h) / 2));

		const maxLeft = Math.max(4, dw - Math.min(w, 120));
		const maxTop = Math.max(4, dh - 36);
		left = Math.min(Math.max(0, left), maxLeft);
		top = Math.min(Math.max(0, top), maxTop);

		el.style.left = `${left}px`;
		el.style.top = `${top}px`;
	}, [getBounds, windowEls]);

	const positionInitial = useCallback((id: FloatingWindowId) => {
		const el = windowEls.get(id);
		if (!el) return;
		const spec = FLOATING_WINDOWS[id];
		const { width: dw, height: dh } = getBounds();

		if (spec.defaultW > 0) {
			el.style.width = `${Math.min(spec.defaultW, dw - 20)}px`;
		}
		if (spec.defaultH > 0) {
			el.style.height = `${Math.min(spec.defaultH, dh - 20)}px`;
		}

		const rectW = el.offsetWidth || spec.defaultW || 440;
		const rectH = el.offsetHeight || spec.defaultH || 320;
		const step = (cascadeRef.current % 6) * 26;
		cascadeRef.current += 1;

		const baseLeft = dw > 900 ? 140 : 16;
		const left = Math.min(baseLeft + step, Math.max(8, dw - rectW - 8));
		const top = Math.min(20 + step, Math.max(8, dh - rectH - 8));
		el.style.left = `${Math.max(4, left)}px`;
		el.style.top = `${Math.max(4, top)}px`;
	}, [getBounds, windowEls]);

	const focusWindow = useCallback((id: FloatingWindowId) => {
		const needsPosition = !windowsRef.current[id].positioned;

		topZRef.current += 1;
		const nextZ = topZRef.current;

		setOpenOrder(prev => (prev.includes(id) ? prev : [...prev, id]));
		setWindows(prev => {
			const next = { ...prev };
			for (const otherId of FLOATING_WINDOW_IDS) {
				const st = prev[otherId];
				if (otherId === id) {
					next[otherId] = {
						...st,
						open: true,
						minimized: false,
						active: true,
						zIndex: nextZ,
						positioned: true,
						openSeq: st.open ? st.openSeq : st.openSeq + 1,
					};
				} else if (st.active) {
					next[otherId] = { ...st, active: false };
				}
			}
			return next;
		});

		window.requestAnimationFrame(() => {
			if (needsPosition) {
				positionInitial(id);
			} else {
				clampWindow(id);
			}
		});
	}, [clampWindow, positionInitial]);

	const openWindow = focusWindow;

	const findTopVisible = (map: Record<FloatingWindowId, WindowState>): FloatingWindowId | null => {
		let best: FloatingWindowId | null = null;
		let bestZ = -1;
		for (const id of FLOATING_WINDOW_IDS) {
			const st = map[id];
			if (!st.open || st.minimized) continue;
			if (st.zIndex > bestZ) {
				bestZ = st.zIndex;
				best = id;
			}
		}
		return best;
	};

	const minimizeWindow = useCallback((id: FloatingWindowId) => {
		setWindows(prev => {
			const next = { ...prev, [id]: { ...prev[id], minimized: true, active: false } };
			const top = findTopVisible(next);
			for (const otherId of FLOATING_WINDOW_IDS) {
				const shouldActive = otherId === top;
				if (next[otherId].active !== shouldActive) {
					next[otherId] = { ...next[otherId], active: shouldActive };
				}
			}
			return next;
		});
	}, []);

	const closeWindow = useCallback((id: FloatingWindowId) => {
		if (id === 'win-winamp') {
			stopWinamp();
		}
		setOpenOrder(prev => prev.filter(item => item !== id));
		setWindows(prev => {
			const next = {
				...prev,
				[id]: { ...prev[id], open: false, minimized: false, active: false },
			};
			const top = findTopVisible(next);
			for (const otherId of FLOATING_WINDOW_IDS) {
				const shouldActive = otherId === top;
				if (next[otherId].active !== shouldActive) {
					next[otherId] = { ...next[otherId], active: shouldActive };
				}
			}
			return next;
		});
	}, [stopWinamp]);

	const toggleMaximize = useCallback((id: FloatingWindowId) => {
		const spec = FLOATING_WINDOWS[id];
		if (!spec.resizable) return;
		topZRef.current += 1;
		const nextZ = topZRef.current;
		const becomingRestored = windowsRef.current[id].maximized;

		setWindows(prev => {
			const current = prev[id];
			const nextMax = !current.maximized;
			const next = { ...prev };
			for (const otherId of FLOATING_WINDOW_IDS) {
				const st = prev[otherId];
				if (otherId === id) {
					next[otherId] = {
						...st,
						open: true,
						minimized: false,
						maximized: nextMax,
						active: true,
						zIndex: nextZ,
						positioned: true,
					};
				} else if (st.active) {
					next[otherId] = { ...st, active: false };
				}
			}
			return next;
		});

		if (becomingRestored) {
			window.requestAnimationFrame(() => clampWindow(id));
		}
	}, [clampWindow]);

	const toggleTaskWindow = useCallback((id: FloatingWindowId) => {
		const st = windowsRef.current[id];
		if (!st) return;
		if (st.minimized || !st.active) {
			focusWindow(id);
		} else {
			minimizeWindow(id);
		}
	}, [focusWindow, minimizeWindow]);

	const deactivateFloatingWindows = useCallback(() => {
		setWindows(prev => {
			let changed = false;
			const next = { ...prev };
			for (const id of FLOATING_WINDOW_IDS) {
				if (prev[id].active) {
					next[id] = { ...prev[id], active: false };
					changed = true;
				}
			}
			return changed ? next : prev;
		});
	}, []);

	const registerLayerEl = useCallback((el: HTMLDivElement | null) => {
		layerElRef.current = el;
	}, []);

	const registerWindowEl = useCallback((id: FloatingWindowId, el: HTMLElement | null) => {
		if (el) windowEls.set(id, el);
		else windowEls.delete(id);
	}, [windowEls]);

	// Sync Winamp canvas loop visibility whenever win-winamp opens, minimizes, or closes.
	const winampVisible = windows['win-winamp'].open && !windows['win-winamp'].minimized;
	useEffect(() => {
		setWindowVisible(winampVisible);
	}, [setWindowVisible, winampVisible]);

	// Re-clamp non-maximized floating windows on viewport resize.
	useEffect(() => {
		const onResize = () => {
			for (const id of FLOATING_WINDOW_IDS) {
				clampWindow(id);
			}
		};
		window.addEventListener('resize', onResize);
		return () => window.removeEventListener('resize', onResize);
	}, [clampWindow]);

	const activeId = useMemo<FloatingWindowId | null>(() => {
		for (const id of FLOATING_WINDOW_IDS) {
			if (windows[id].open && !windows[id].minimized && windows[id].active) {
				return id;
			}
		}
		return null;
	}, [windows]);

	const value = useMemo<WindowManagerContextValue>(() => ({
		windows,
		openOrder,
		activeId,
		openWindow,
		focusWindow,
		minimizeWindow,
		closeWindow,
		toggleMaximize,
		toggleTaskWindow,
		deactivateFloatingWindows,
		registerLayerEl,
		registerWindowEl,
		clampWindow,
		getBounds,
	}), [
		windows,
		openOrder,
		activeId,
		openWindow,
		focusWindow,
		minimizeWindow,
		closeWindow,
		toggleMaximize,
		toggleTaskWindow,
		deactivateFloatingWindows,
		registerLayerEl,
		registerWindowEl,
		clampWindow,
		getBounds,
	]);

	return <WindowManagerContext value={value}>{children}</WindowManagerContext>;
}

export function useWindowManager(): WindowManagerContextValue {
	const ctx = useContext(WindowManagerContext);
	if (!ctx) throw new Error('useWindowManager requires WindowManagerProvider');
	return ctx;
}
