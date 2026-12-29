import { useEffect, useRef, type RefObject } from 'react';

/** Opens a modal dialog on mount and restores previous focus on unmount. */
export function useModalDialog(): RefObject<HTMLDialogElement | null> {
	const dialog = useRef<HTMLDialogElement>(null);

	useEffect(() => {
		const previous = document.activeElement;
		const element = dialog.current;
		element?.showModal();
		return () => {
			element?.close();
			if (previous instanceof HTMLElement) previous.focus();
		};
	}, []);

	return dialog;
}
