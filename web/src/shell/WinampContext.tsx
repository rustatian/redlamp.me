import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import {
	createDeck,
	formatClock,
	formatPlaylistDuration,
	SPECTRUM_BANDS,
	TRACKS,
	type WinampDeck,
	type WinampStatus,
	type WinampTrack,
} from '../apps/winamp/engine';

interface AudioGraph {
	context: AudioContext;
	analyser: AnalyserNode;
	gain: GainNode;
	panner: StereoPannerNode | null;
	freqData: Float32Array<ArrayBuffer>;
}

export interface WinampSnapshot {
	tracks: readonly WinampTrack[];
	index: number;
	currentTrack: WinampTrack;
	status: WinampStatus;
	volume: number;
	balance: number;
	muted: boolean;
	repeat: boolean;
	shuffle: boolean;
	remainingTime: boolean;
	playlistOpen: boolean;
	shade: boolean;
	loadError: boolean;
	marquee: string;
	timeLabel: string;
	playlistClock: string;
	playlistMeta: string;
	seekValue: number;
}

export interface WinampContextValue extends WinampSnapshot {
	audioRef: RefObject<HTMLAudioElement | null>;
	visCanvasRef: RefObject<HTMLCanvasElement | null>;
	play: () => void;
	playTrack: (index: number, resumeOnly?: boolean) => Promise<void>;
	pause: () => void;
	stop: () => void;
	next: () => void;
	prev: () => void;
	setVolume: (value: number) => void;
	setBalance: (value: number) => void;
	toggleMute: () => void;
	toggleRepeat: () => void;
	toggleShuffle: () => void;
	toggleRemainingTime: () => void;
	togglePlaylist: () => void;
	toggleShade: () => void;
	beginSeek: () => void;
	endSeek: () => void;
	seekTo: (sliderValue: number) => void;
	setWindowVisible: (visible: boolean) => void;
}

const WinampContext = createContext<WinampContextValue | null>(null);

export function WinampProvider({ children }: { children: ReactNode }) {
	const deckRef = useRef<WinampDeck | null>(null);
	if (!deckRef.current) deckRef.current = createDeck(TRACKS);
	const deck = deckRef.current;

	const totalDuration = useMemo(
		() => deck.tracks.reduce((sum, track) => sum + track.durationSec, 0),
		[deck.tracks],
	);

	const audioRef = useRef<HTMLAudioElement | null>(null);
	const visCanvasRef = useRef<HTMLCanvasElement | null>(null);

	const blobCacheRef = useRef(new Map<string, string>());
	const pendingLoadsRef = useRef(new Map<string, Promise<string>>());
	const audioGraphRef = useRef<AudioGraph | null>(null);
	const requestSeqRef = useRef(0);
	const seekingRef = useRef(false);
	const loadErrorRef = useRef(false);
	const visibleRef = useRef(false);
	const rafIdRef = useRef(0);

	const barLevelsRef = useRef(new Array<number>(SPECTRUM_BANDS.length).fill(0));
	const barPeaksRef = useRef(new Array<number>(SPECTRUM_BANDS.length).fill(0));
	const barFloorsRef = useRef(new Array<number>(SPECTRUM_BANDS.length).fill(1));
	const barCeilingsRef = useRef(new Array<number>(SPECTRUM_BANDS.length).fill(0));

	const isCurrentTrackLoaded = useCallback((): boolean => {
		const audio = audioRef.current;
		return Boolean(audio && audio.dataset.loadedSrc === deck.current().src);
	}, [deck]);

	const effectiveDuration = useCallback((): number => {
		const audio = audioRef.current;
		if (audio && isCurrentTrackLoaded() && Number.isFinite(audio.duration) && audio.duration > 0) {
			return audio.duration;
		}
		return deck.current().durationSec;
	}, [deck, isCurrentTrackLoaded]);

	const buildSnapshot = useCallback((overrideSeek?: number): WinampSnapshot => {
		const audio = audioRef.current;
		const loaded = isCurrentTrackLoaded();
		const dur = effectiveDuration();
		const cur = audio && loaded && Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
		const seekVal = overrideSeek !== undefined
			? overrideSeek
			: loaded && audio && Number.isFinite(audio.duration) && audio.duration > 0
				? Math.round((cur / audio.duration) * 1000)
				: 0;
		return {
			tracks: deck.tracks,
			index: deck.state.index,
			currentTrack: deck.current(),
			status: deck.state.status,
			volume: deck.state.volume,
			balance: deck.state.balance,
			muted: deck.state.muted,
			repeat: deck.state.repeat,
			shuffle: deck.state.shuffle,
			remainingTime: deck.state.remainingTime,
			playlistOpen: deck.state.playlistOpen,
			shade: deck.state.shade,
			loadError: loadErrorRef.current,
			marquee: loadErrorRef.current ? 'Мелодия не включилась' : deck.marqueeText(),
			timeLabel: formatClock(cur, deck.state.remainingTime, dur),
			playlistClock: `${formatPlaylistDuration(cur)} / ${formatPlaylistDuration(dur)}`,
			playlistMeta: `${deck.tracks.length} трека · ${formatPlaylistDuration(totalDuration)}`,
			seekValue: seekVal,
		};
	}, [deck, effectiveDuration, isCurrentTrackLoaded, totalDuration]);

	const [snapshot, setSnapshot] = useState<WinampSnapshot>(() => buildSnapshot(0));

	const syncSnapshot = useCallback((overrideSeek?: number) => {
		setSnapshot(buildSnapshot(overrideSeek));
	}, [buildSnapshot]);

	const drawSpectrum = useCallback((active: boolean) => {
		const canvas = visCanvasRef.current;
		if (!canvas) return;
		const visCtx = canvas.getContext('2d');
		if (!visCtx) return;

		const w = canvas.width;
		const h = canvas.height;
		visCtx.fillStyle = '#000000';
		visCtx.fillRect(0, 0, w, h);

		const barW = 5;
		const gap = 2;
		const brickH = 2;
		const brickStep = 3;
		const maxBricks = Math.floor((h - 2) / brickStep);
		const barLevels = barLevelsRef.current;
		const barPeaks = barPeaksRef.current;

		for (let i = 0; i < SPECTRUM_BANDS.length; i++) {
			const x = 1 + i * (barW + gap);
			const level = active ? barLevels[i] : 0;
			const bricks = Math.max(0, Math.round(level * maxBricks));

			if (bricks === 0) {
				visCtx.fillStyle = '#0b3818';
				visCtx.fillRect(x, h - brickH - 1, barW, brickH);
			} else {
				for (let b = 0; b < bricks; b++) {
					const ratio = (b + 1) / maxBricks;
					if (ratio > 0.8) visCtx.fillStyle = '#e83824';
					else if (ratio > 0.55) visCtx.fillStyle = '#f2dc24';
					else visCtx.fillStyle = '#00e846';
					const y = h - 1 - (b + 1) * brickStep + 1;
					visCtx.fillRect(x, y, barW, brickH);
				}
			}

			if (active && barPeaks[i] > 0.05) {
				const peakBrick = Math.min(maxBricks - 1, Math.floor(barPeaks[i] * maxBricks));
				const py = h - 1 - (peakBrick + 1) * brickStep + 1;
				visCtx.fillStyle = '#d8ffd8';
				visCtx.fillRect(x, py, barW, brickH);
			}
		}
	}, []);

	const stopLoop = useCallback(() => {
		if (rafIdRef.current) {
			window.cancelAnimationFrame(rafIdRef.current);
			rafIdRef.current = 0;
		}
		barLevelsRef.current.fill(0);
		barPeaksRef.current.fill(0);
		drawSpectrum(false);
	}, [drawSpectrum]);

	const startLoop = useCallback(() => {
		if (rafIdRef.current || !visibleRef.current) return;
		const audio = audioRef.current;
		if (!audio || audio.paused) return;
		const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
		let lastUiUpdate = 0;

		const tick = (now: number) => {
			const el = audioRef.current;
			if (!el || el.paused || !visibleRef.current) {
				stopLoop();
				return;
			}
			rafIdRef.current = window.requestAnimationFrame(tick);
			if (now - lastUiUpdate >= 120) {
				lastUiUpdate = now;
				if (!seekingRef.current) syncSnapshot();
			}
			const graph = audioGraphRef.current;
			if (reducedMotion || !graph) {
				drawSpectrum(false);
				return;
			}
			const { analyser, freqData } = graph;
			analyser.getFloatFrequencyData(freqData);
			const barLevels = barLevelsRef.current;
			const barPeaks = barPeaksRef.current;
			const barFloors = barFloorsRef.current;
			const barCeilings = barCeilingsRef.current;

			for (let i = 0; i < SPECTRUM_BANDS.length; i++) {
				const [from, to] = SPECTRUM_BANDS[i];
				let power = 0;
				for (let bin = from; bin < to; bin++) {
					power += 10 ** (freqData[bin] / 10);
				}
				const raw = Math.max(0, Math.min(1, (10 * Math.log10(power / (to - from)) + 90) / 90));
				barCeilings[i] = Math.max(barCeilings[i] * 0.9993, raw);
				barFloors[i] = Math.min(raw, barFloors[i] + (barCeilings[i] - barFloors[i]) * 0.003);
				const norm = Math.max(0, Math.min(1, (raw - barFloors[i]) / Math.max(0.08, barCeilings[i] - barFloors[i])));
				barLevels[i] += (norm - barLevels[i]) * (norm > barLevels[i] ? 0.65 : 0.22);
				barPeaks[i] = Math.max(barLevels[i], barPeaks[i] - 0.015);
			}
			drawSpectrum(true);
		};
		rafIdRef.current = window.requestAnimationFrame(tick);
	}, [drawSpectrum, stopLoop, syncSnapshot]);

	const ensureAudioGraph = useCallback((): AudioGraph | null => {
		if (audioGraphRef.current) return audioGraphRef.current;
		const audio = audioRef.current;
		if (!audio) return null;
		const win = window as Window & { webkitAudioContext?: typeof AudioContext };
		const AudioCtx = window.AudioContext || win.webkitAudioContext;
		if (!AudioCtx) return null;
		const context = new AudioCtx();
		const source = context.createMediaElementSource(audio);
		const analyser = context.createAnalyser();
		analyser.fftSize = 256;
		analyser.smoothingTimeConstant = 0;
		const gain = context.createGain();
		gain.gain.value = deck.effectiveGain();
		let panner: StereoPannerNode | null = null;
		if (typeof context.createStereoPanner === 'function') {
			panner = context.createStereoPanner();
			panner.pan.value = deck.state.balance;
			source.connect(analyser).connect(panner).connect(gain).connect(context.destination);
		} else {
			source.connect(analyser).connect(gain).connect(context.destination);
		}
		const graph: AudioGraph = {
			context,
			analyser,
			gain,
			panner,
			freqData: new Float32Array(new ArrayBuffer(analyser.frequencyBinCount * 4)),
		};
		audioGraphRef.current = graph;
		return graph;
	}, [deck]);

	const syncAudioNodes = useCallback(() => {
		const audio = audioRef.current;
		if (!audio) return;
		const gainVal = deck.effectiveGain();
		audio.muted = deck.state.muted;
		const graph = audioGraphRef.current;
		if (graph) {
			graph.gain.gain.value = gainVal;
			if (graph.panner) graph.panner.pan.value = deck.state.balance;
		} else {
			audio.volume = gainVal;
		}
	}, [deck]);

	const loadBlobUrl = useCallback((src: string): Promise<string> => {
		const cached = blobCacheRef.current.get(src);
		if (cached) return Promise.resolve(cached);
		const pending = pendingLoadsRef.current.get(src);
		if (pending) return pending;
		const promise = (async () => {
			// A Blob URL guarantees exact seeking across browsers regardless of range buffering.
			const response = await fetch(src);
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			const blobUrl = URL.createObjectURL(await response.blob());
			blobCacheRef.current.set(src, blobUrl);
			return blobUrl;
		})().finally(() => {
			pendingLoadsRef.current.delete(src);
		});
		pendingLoadsRef.current.set(src, promise);
		return promise;
	}, []);

	const playTrack = useCallback(async (index?: number, resumeOnly = false) => {
		const audio = audioRef.current;
		if (!audio) return;
		const targetIndex = index === undefined ? deck.state.index : index;
		const switching = targetIndex !== deck.state.index;
		deck.select(targetIndex);
		loadErrorRef.current = false;
		const track = deck.current();
		const seq = ++requestSeqRef.current;
		syncSnapshot();

		try {
			const blobUrl = await loadBlobUrl(track.src);
			if (seq !== requestSeqRef.current) return;

			if (audio.dataset.loadedSrc !== track.src) {
				audio.pause();
				audio.src = blobUrl;
				audio.dataset.loadedSrc = track.src;
				audio.currentTime = 0;
			} else if (!resumeOnly && switching) {
				audio.currentTime = 0;
			}

			const graph = ensureAudioGraph();
			syncAudioNodes();
			if (graph && graph.context.state === 'suspended') {
				await graph.context.resume();
			}
			if (seq !== requestSeqRef.current) return;

			await audio.play();
			if (seq !== requestSeqRef.current) {
				audio.pause();
				return;
			}
			deck.state.status = 'playing';
			loadErrorRef.current = false;
			syncSnapshot();
			startLoop();
		} catch {
			if (seq !== requestSeqRef.current) return;
			audio.pause();
			deck.state.status = 'stopped';
			loadErrorRef.current = true;
			stopLoop();
			syncSnapshot();
		}
	}, [deck, ensureAudioGraph, loadBlobUrl, startLoop, stopLoop, syncAudioNodes, syncSnapshot]);

	const play = useCallback(() => {
		void playTrack(deck.state.index, deck.state.status === 'paused');
	}, [deck, playTrack]);

	const pause = useCallback(() => {
		const audio = audioRef.current;
		if (!audio) return;
		requestSeqRef.current += 1;
		if (deck.state.status === 'playing') {
			audio.pause();
			deck.state.status = 'paused';
			stopLoop();
			syncSnapshot();
		} else if (deck.state.status === 'paused') {
			void playTrack(deck.state.index, true);
		}
	}, [deck, playTrack, stopLoop, syncSnapshot]);

	const stop = useCallback(() => {
		const audio = audioRef.current;
		requestSeqRef.current += 1;
		if (audio) {
			audio.pause();
			if (audio.readyState >= 1) {
				audio.currentTime = 0;
			}
		}
		deck.state.status = 'stopped';
		loadErrorRef.current = false;
		stopLoop();
		syncSnapshot(0);
	}, [deck, stopLoop, syncSnapshot]);

	const next = useCallback(() => {
		const nextTrack = deck.next();
		if (!nextTrack) {
			stop();
			return;
		}
		if (deck.state.status === 'playing' || deck.state.status === 'paused') {
			void playTrack(deck.state.index);
		} else {
			loadErrorRef.current = false;
			syncSnapshot(0);
		}
	}, [deck, playTrack, stop, syncSnapshot]);

	const prev = useCallback(() => {
		deck.prev();
		if (deck.state.status === 'playing' || deck.state.status === 'paused') {
			void playTrack(deck.state.index);
		} else {
			loadErrorRef.current = false;
			syncSnapshot(0);
		}
	}, [deck, playTrack, syncSnapshot]);

	const setVolume = useCallback((value: number) => {
		deck.setVolume(value);
		syncAudioNodes();
		syncSnapshot();
	}, [deck, syncAudioNodes, syncSnapshot]);

	const setBalance = useCallback((value: number) => {
		deck.setBalance(value);
		syncAudioNodes();
		syncSnapshot();
	}, [deck, syncAudioNodes, syncSnapshot]);

	const toggleMute = useCallback(() => {
		deck.toggleMute();
		syncAudioNodes();
		syncSnapshot();
	}, [deck, syncAudioNodes, syncSnapshot]);

	const toggleRepeat = useCallback(() => {
		deck.toggleRepeat();
		syncSnapshot();
	}, [deck, syncSnapshot]);

	const toggleShuffle = useCallback(() => {
		deck.toggleShuffle();
		syncSnapshot();
	}, [deck, syncSnapshot]);

	const toggleRemainingTime = useCallback(() => {
		deck.toggleRemainingTime();
		syncSnapshot();
	}, [deck, syncSnapshot]);

	const togglePlaylist = useCallback(() => {
		deck.togglePlaylist();
		syncSnapshot();
	}, [deck, syncSnapshot]);

	const toggleShade = useCallback(() => {
		deck.toggleShade();
		syncSnapshot();
	}, [deck, syncSnapshot]);

	const beginSeek = useCallback(() => {
		seekingRef.current = true;
	}, []);

	const endSeek = useCallback(() => {
		seekingRef.current = false;
	}, []);

	const seekTo = useCallback((sliderValue: number) => {
		const audio = audioRef.current;
		if (!audio || !isCurrentTrackLoaded() || !Number.isFinite(audio.duration) || audio.duration <= 0) {
			return;
		}
		audio.currentTime = (sliderValue / 1000) * audio.duration;
		syncSnapshot(sliderValue);
	}, [isCurrentTrackLoaded, syncSnapshot]);

	const setWindowVisible = useCallback((visible: boolean) => {
		visibleRef.current = visible;
		if (!visible) {
			stopLoop();
			return;
		}
		drawSpectrum(false);
		syncSnapshot();
		const audio = audioRef.current;
		if (audio && !audio.paused) {
			startLoop();
		}
	}, [drawSpectrum, startLoop, stopLoop, syncSnapshot]);

	// Attach persistent audio element listeners once mounted.
	useEffect(() => {
		const audio = audioRef.current;
		if (!audio) return;
		const onLoadedMetadata = () => syncSnapshot();
		const onEnded = () => {
			const nextTrack = deck.next();
			if (!nextTrack) {
				stop();
				return;
			}
			void playTrack(deck.state.index);
		};
		audio.addEventListener('loadedmetadata', onLoadedMetadata);
		audio.addEventListener('ended', onEnded);
		drawSpectrum(false);
		return () => {
			audio.removeEventListener('loadedmetadata', onLoadedMetadata);
			audio.removeEventListener('ended', onEnded);
		};
	}, [deck, drawSpectrum, playTrack, stop, syncSnapshot]);

	// Clean up Blob URLs and AudioContext only if root provider unmounts.
	useEffect(() => {
		const blobs = blobCacheRef.current;
		return () => {
			stopLoop();
			for (const url of blobs.values()) {
				URL.revokeObjectURL(url);
			}
			blobs.clear();
			const graph = audioGraphRef.current;
			if (graph) {
				void graph.context.close().catch(() => {});
				audioGraphRef.current = null;
			}
		};
	}, [stopLoop]);

	const value = useMemo<WinampContextValue>(() => ({
		...snapshot,
		audioRef,
		visCanvasRef,
		play,
		playTrack,
		pause,
		stop,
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
		beginSeek,
		endSeek,
		seekTo,
		setWindowVisible,
	}), [
		snapshot,
		play,
		playTrack,
		pause,
		stop,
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
		beginSeek,
		endSeek,
		seekTo,
		setWindowVisible,
	]);

	return <WinampContext.Provider value={value}>{children}</WinampContext.Provider>;
}

export function useWinamp(): WinampContextValue {
	const ctx = useContext(WinampContext);
	if (!ctx) throw new Error('useWinamp requires WinampProvider');
	return ctx;
}
