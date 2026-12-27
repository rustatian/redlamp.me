export interface GameMountApi {
	setStatus: (text: string) => void;
	fitWindow: () => void;
	onVisibilityChange: (cb: (visible: boolean) => void) => () => void;
	windowEl: HTMLElement;
	isVisible: () => boolean;
	isActive: () => boolean;
	announce: (msg: string) => void;
}

export interface GameHandle {
	dispose: () => void;
}
