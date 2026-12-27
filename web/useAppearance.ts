import { useCallback, useEffect, useState } from 'react';
import { useOptionalOsAppearance } from './src/shell/OsAppearanceContext';

function readDark(): boolean {
	try {
		const stored = localStorage.getItem('leetcode:appearance');
		if (stored === 'light' || stored === 'dark') return stored !== 'light';
	} catch {
		/* Fall back to dark. */
	}
	return true;
}

export function useAppearance(): [boolean, () => void] {
	const os = useOptionalOsAppearance();
	const [standaloneDark, setStandaloneDark] = useState(readDark);

	useEffect(() => {
		if (os) return;
		const next = standaloneDark ? 'dark' : 'light';
		document.documentElement.dataset.appearance = next;
		document.documentElement.dataset.theme = next;
	}, [os, standaloneDark]);

	useEffect(() => {
		if (os) return;
		const synced = (event: StorageEvent) => {
			if (event.key === 'leetcode:appearance' && (event.newValue === 'light' || event.newValue === 'dark')) {
				setStandaloneDark(event.newValue !== 'light');
			}
		};
		window.addEventListener('storage', synced);
		return () => window.removeEventListener('storage', synced);
	}, [os]);

	const toggleStandalone = useCallback(() => {
		setStandaloneDark(prev => {
			const next = prev ? 'light' : 'dark';
			try {
				localStorage.setItem('leetcode:appearance', next);
			} catch {
				/* Appearance remains available in this page. */
			}
			return !prev;
		});
	}, []);

	if (os) {
		return [os.theme === 'dark', os.toggleTheme];
	}
	return [standaloneDark, toggleStandalone];
}
