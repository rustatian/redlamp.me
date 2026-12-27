import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { readHolidayMode } from '../../Holiday';

export type OsTheme = 'light' | 'dark';
export type HolidayMode = 'on' | 'off';

const THEME_KEY = 'leetcode:appearance';
const HOLIDAY_KEY = 'redlamp:holiday';
const LIGHT_QUERY = '(prefers-color-scheme: light)';

export interface OsAppearanceContextValue {
	theme: OsTheme;
	holiday: HolidayMode;
	liveStatus: string;
	toggleTheme: () => void;
	toggleHoliday: () => void;
	announce: (message: string) => void;
}

const OsAppearanceContext = createContext<OsAppearanceContextValue | null>(null);

function readStoredTheme(): OsTheme | null {
	try {
		const value = localStorage.getItem(THEME_KEY);
		return value === 'light' || value === 'dark' ? value : null;
	} catch {
		return null;
	}
}

function readInitialTheme(): OsTheme {
	const domTheme = document.documentElement.dataset.theme;
	if (domTheme === 'light' || domTheme === 'dark') return domTheme;
	const domAppearance = document.documentElement.dataset.appearance;
	if (domAppearance === 'light' || domAppearance === 'dark') return domAppearance;
	const stored = readStoredTheme();
	if (stored) return stored;
	if (location.pathname === '/leetcode' || location.pathname.startsWith('/leetcode/')) return 'dark';
	return window.matchMedia?.(LIGHT_QUERY).matches ? 'light' : 'dark';
}

function readInitialHoliday(): HolidayMode {
	const domHoliday = document.documentElement.dataset.holiday;
	if (domHoliday === 'on' || domHoliday === 'off') return domHoliday;
	return readHolidayMode();
}

export function OsAppearanceProvider({ children }: { children: ReactNode }) {
	const [theme, setThemeState] = useState<OsTheme>(readInitialTheme);
	const [holiday, setHolidayState] = useState<HolidayMode>(readInitialHoliday);
	const [liveStatus, setLiveStatus] = useState('');

	const announce = useCallback((message: string) => {
		setLiveStatus(message);
	}, []);

	useLayoutEffect(() => {
		document.documentElement.dataset.theme = theme;
		document.documentElement.dataset.appearance = theme;
	}, [theme]);

	useLayoutEffect(() => {
		document.documentElement.dataset.holiday = holiday;
		window.dispatchEvent(new CustomEvent('redlamp:holiday-change', { detail: holiday }));
	}, [holiday]);

	useEffect(() => {
		const onStorage = (event: StorageEvent) => {
			if (event.key === THEME_KEY && (event.newValue === 'light' || event.newValue === 'dark')) {
				setThemeState(event.newValue);
			}
			if (event.key === HOLIDAY_KEY && (event.newValue === 'on' || event.newValue === 'off')) {
				setHolidayState(event.newValue);
			}
		};
		window.addEventListener('storage', onStorage);
		return () => window.removeEventListener('storage', onStorage);
	}, []);

	useEffect(() => {
		if (!window.matchMedia) return;
		const mq = window.matchMedia(LIGHT_QUERY);
		const onChange = (event: MediaQueryListEvent) => {
			if (readStoredTheme() !== null) return;
			setThemeState(event.matches ? 'light' : 'dark');
		};
		mq.addEventListener('change', onChange);
		return () => mq.removeEventListener('change', onChange);
	}, []);

	const toggleTheme = useCallback(() => {
		setThemeState(prev => {
			const next: OsTheme = prev === 'dark' ? 'light' : 'dark';
			try {
				localStorage.setItem(THEME_KEY, next);
			} catch {
				/* Ignore storage restrictions in private mode. */
			}
			setLiveStatus(next === 'dark' ? 'Включена тёмная тема' : 'Включена светлая тема');
			return next;
		});
	}, []);

	const toggleHoliday = useCallback(() => {
		setHolidayState(prev => {
			const next: HolidayMode = prev === 'off' ? 'on' : 'off';
			try {
				localStorage.setItem(HOLIDAY_KEY, next);
			} catch {
				/* Ignore storage restrictions in private mode. */
			}
			setLiveStatus(next === 'on' ? 'Новогоднее оформление включено' : 'Новогоднее оформление выключено');
			return next;
		});
	}, []);

	const value = useMemo<OsAppearanceContextValue>(() => ({
		theme,
		holiday,
		liveStatus,
		toggleTheme,
		toggleHoliday,
		announce,
	}), [theme, holiday, liveStatus, toggleTheme, toggleHoliday, announce]);

	return <OsAppearanceContext.Provider value={value}>{children}</OsAppearanceContext.Provider>;
}

export function useOsAppearance(): OsAppearanceContextValue {
	const ctx = useContext(OsAppearanceContext);
	if (!ctx) throw new Error('useOsAppearance requires OsAppearanceProvider');
	return ctx;
}

export function useOptionalOsAppearance(): OsAppearanceContextValue | null {
	return useContext(OsAppearanceContext);
}
