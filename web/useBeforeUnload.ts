import { useEffect, useEffectEvent } from 'react';

/** Prompts before tab close or reload while `shouldWarn()` returns true. */
export function useBeforeUnload(shouldWarn: () => boolean): void {
	const check = useEffectEvent(shouldWarn);
	useEffect(() => {
		const onBeforeUnload = (event: BeforeUnloadEvent) => {
			if (check()) event.preventDefault();
		};
		window.addEventListener('beforeunload', onBeforeUnload);
		return () => window.removeEventListener('beforeunload', onBeforeUnload);
	}, []);
}
