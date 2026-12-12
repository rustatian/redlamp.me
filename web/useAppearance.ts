import { useCallback, useEffect, useState } from 'react';

function readDark(): boolean {
	try {
		const stored = localStorage.getItem('leetcode:appearance');
		if (stored === 'light' || stored === 'dark') return stored !== 'light';
		if (window.parent !== window) {
			const parentTheme = window.parent.document.documentElement.dataset.theme;
			if (parentTheme === 'light' || parentTheme === 'dark') return parentTheme !== 'light';
		}
	} catch { /* Fall back to dark. */ }
	return true;
}

export function useAppearance(): [boolean, () => void] {
	const [dark, setDark] = useState(readDark);
	useEffect(() => {
		document.documentElement.dataset.appearance = dark ? 'dark' : 'light';
	}, [dark]);
	useEffect(() => {
		function synced(event: StorageEvent) {
			if (event.key === 'leetcode:appearance' && (event.newValue === 'light' || event.newValue === 'dark')) {
				setDark(event.newValue !== 'light');
			}
		}
		window.addEventListener('storage', synced);
		return () => window.removeEventListener('storage', synced);
	}, []);
	const toggle = useCallback(() => {
		setDark(prev => {
			const next = prev ? 'light' : 'dark';
			try { localStorage.setItem('leetcode:appearance', next); } catch { /* Appearance remains available in this page. */ }
			try { if (window.parent !== window) window.parent.document.documentElement.dataset.theme = next; } catch { /* Ignore cross-origin parent. */ }
			return !prev;
		});
	}, []);
	return [dark, toggle];
}
