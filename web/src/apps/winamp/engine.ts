/* Pure Winamp 2.x playback deck engine for REDLAMP OS. */

export interface WinampTrack {
	id: string;
	title: string;
	artist: string;
	durationSec: number;
	durationLabel: string;
	src: string;
	cover: string;
	bitrate: string;
	sampleRate: string;
}

export type WinampStatus = 'stopped' | 'playing' | 'paused';

export interface WinampDeckState {
	index: number;
	status: WinampStatus;
	volume: number;
	balance: number;
	muted: boolean;
	repeat: boolean;
	shuffle: boolean;
	remainingTime: boolean;
	playlistOpen: boolean;
	shade: boolean;
}

export interface WinampDeck {
	tracks: readonly WinampTrack[];
	state: WinampDeckState;
	current: () => WinampTrack;
	select: (idx: number) => WinampTrack | null;
	next: (randomFn?: () => number) => WinampTrack | null;
	prev: () => WinampTrack | null;
	setVolume: (value: number) => number;
	setBalance: (value: number) => number;
	toggleMute: () => boolean;
	toggleRepeat: () => boolean;
	toggleShuffle: () => boolean;
	toggleRemainingTime: () => boolean;
	togglePlaylist: () => boolean;
	toggleShade: () => boolean;
	effectiveGain: () => number;
	marqueeText: () => string;
}

export const TRACKS: readonly WinampTrack[] = [
	{
		id: 'zhirchevnya',
		title: 'Жирчевня',
		artist: 'Bibik',
		durationSec: 184,
		durationLabel: '3:04',
		src: '/music/zhirchevnya.mp3',
		cover: '/music/zhirchevnya-cover.svg',
		bitrate: '128',
		sampleRate: '44',
	},
	{
		id: 'melody',
		title: 'Бомжарня',
		artist: 'Bibik',
		durationSec: 23,
		durationLabel: '0:23',
		src: '/music/melody.mp3',
		cover: '/music/melody-cover.svg',
		bitrate: '128',
		sampleRate: '44',
	},
];

// 16 logarithmically spaced FFT bin spans for fftSize = 256 (128 frequency bins).
export const SPECTRUM_BANDS: readonly [number, number][] = [
	[0, 1], [1, 2], [2, 3], [3, 4],
	[4, 6], [6, 8], [8, 11], [11, 14],
	[14, 18], [18, 23], [23, 29], [29, 36],
	[36, 45], [45, 56], [56, 70], [70, 88],
];

export function formatClock(seconds: number, remainingMode = false, duration = 0): string {
	const safeSec = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
	const safeDur = Number.isFinite(duration) && duration > 0 ? Math.floor(duration) : 0;
	if (remainingMode) {
		if (safeDur <= 0) return '00:00';
		const rem = Math.max(0, safeDur - safeSec);
		const mins = String(Math.floor(rem / 60)).padStart(2, '0');
		const secs = String(rem % 60).padStart(2, '0');
		return `-${mins}:${secs}`;
	}
	const mins = String(Math.floor(safeSec / 60)).padStart(2, '0');
	const secs = String(safeSec % 60).padStart(2, '0');
	return `${mins}:${secs}`;
}

export function formatPlaylistDuration(seconds: number): string {
	const safe = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
	const mins = Math.floor(safe / 60);
	const secs = String(safe % 60).padStart(2, '0');
	return `${mins}:${secs}`;
}

export function createDeck(tracks: readonly WinampTrack[] = TRACKS): WinampDeck {
	const list = tracks.length ? tracks : TRACKS;
	const state: WinampDeckState = {
		index: 0,
		status: 'stopped',
		volume: 0.6,
		balance: 0,
		muted: false,
		repeat: true,
		shuffle: false,
		remainingTime: false,
		playlistOpen: true,
		shade: false,
	};

	const current = (): WinampTrack => list[state.index];

	const select = (idx: number): WinampTrack | null => {
		const n = list.length;
		if (n === 0) return null;
		const clamped = ((idx % n) + n) % n;
		state.index = clamped;
		return current();
	};

	const next = (randomFn: () => number = Math.random): WinampTrack | null => {
		const n = list.length;
		if (n === 0) return null;
		if (state.shuffle && n > 1) {
			const offset = 1 + Math.floor(Math.max(0, Math.min(0.999999, randomFn())) * (n - 1));
			state.index = (state.index + offset) % n;
			return current();
		}
		if (state.index + 1 < n) {
			state.index += 1;
			return current();
		}
		if (state.repeat) {
			state.index = 0;
			return current();
		}
		return null;
	};

	const prev = (): WinampTrack | null => {
		const n = list.length;
		if (n === 0) return null;
		if (state.index > 0) {
			state.index -= 1;
			return current();
		}
		if (state.repeat) {
			state.index = n - 1;
			return current();
		}
		return current();
	};

	const setVolume = (value: number): number => {
		const v = Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
		state.volume = v;
		if (v > 0) state.muted = false;
		return state.volume;
	};

	const setBalance = (value: number): number => {
		const b = Number.isFinite(value) ? Math.max(-1, Math.min(1, value)) : 0;
		state.balance = Math.abs(b) < 0.06 ? 0 : b;
		return state.balance;
	};

	const toggleMute = (): boolean => {
		state.muted = !state.muted;
		return state.muted;
	};

	const toggleRepeat = (): boolean => {
		state.repeat = !state.repeat;
		return state.repeat;
	};

	const toggleShuffle = (): boolean => {
		state.shuffle = !state.shuffle;
		return state.shuffle;
	};

	const toggleRemainingTime = (): boolean => {
		state.remainingTime = !state.remainingTime;
		return state.remainingTime;
	};

	const togglePlaylist = (): boolean => {
		state.playlistOpen = !state.playlistOpen;
		return state.playlistOpen;
	};

	const toggleShade = (): boolean => {
		state.shade = !state.shade;
		return state.shade;
	};

	const effectiveGain = (): number => (state.muted ? 0 : state.volume);

	const marqueeText = (): string => {
		const t = current();
		return `${state.index + 1}. ${t.artist} - ${t.title} (${t.durationLabel})`;
	};

	return {
		tracks: list,
		state,
		current,
		select,
		next,
		prev,
		setVolume,
		setBalance,
		toggleMute,
		toggleRepeat,
		toggleShuffle,
		toggleRemainingTime,
		togglePlaylist,
		toggleShade,
		effectiveGain,
		marqueeText,
	};
}
