export interface GameMountApi {
	setStatus: (text: string) => void;
	setTitle: (text: string) => void;
	fitWindow: () => void;
	onVisibilityChange: (cb: (visible: boolean) => void) => () => void;
	windowEl: HTMLElement;
	isVisible: () => boolean;
	isActive: () => boolean;
	announce: (msg: string) => void;
	signal?: AbortSignal;
}

export interface GameHandle {
	dispose: () => void;
}
