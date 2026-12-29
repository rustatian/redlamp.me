import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { plural } from '../../text';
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
	panner: StereoPannerNode;
	freqData: Float32Array<ArrayBuffer>;
}

interface WinampSnapshot {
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

interface WinampContextValue extends WinampSnapshot {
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
const TOTAL_DURATION = TRACKS.reduce((sum, track) => sum + track.durationSec, 0);

interface WinampRuntime {
	deck: WinampDeck;
	blobCache: Map<string, string>;
	pendingLoads: Map<string, Promise<string>>;
	barLevels: number[];
	barPeaks: number[];
	barFloors: number[];
	barCeilings: number[];
}

function createRuntime(): WinampRuntime {
	return {
		deck: createDeck(TRACKS),
		blobCache: new Map<string, string>(),
		pendingLoads: new Map<string, Promise<string>>(),
		barLevels: Array.from({ length: SPECTRUM_BANDS.length }, () => 0),
		barPeaks: Array.from({ length: SPECTRUM_BANDS.length }, () => 0),
		barFloors: Array.from({ length: SPECTRUM_BANDS.length }, () => 1),
		barCeilings: Array.from({ length: SPECTRUM_BANDS.length }, () => 0),
	};
}

function createSnapshot(
	deck: WinampDeck,
	currentTime: number,
	duration: number,
	seekValue: number,
	loadError: boolean,
): WinampSnapshot {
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
		loadError,
		marquee: loadError ? 'Мелодия не включилась' : deck.marqueeText(),
		timeLabel: formatClock(currentTime, deck.state.remainingTime, duration),
		playlistClock: `${formatPlaylistDuration(currentTime)} / ${formatPlaylistDuration(duration)}`,
		playlistMeta: `${plural(deck.tracks.length, ['трек', 'трека', 'треков'])} · ${formatPlaylistDuration(TOTAL_DURATION)}`,
		seekValue,
	};
}

export function WinampProvider({ children }: { children: ReactNode }) {
	const runtimeRef = useRef<WinampRuntime | null>(null);
	const getRuntime = useCallback((): WinampRuntime => {
		runtimeRef.current ??= createRuntime();
		return runtimeRef.current;
	}, []);

	const audioRef = useRef<HTMLAudioElement | null>(null);
	const visCanvasRef = useRef<HTMLCanvasElement | null>(null);

	const audioGraphRef = useRef<AudioGraph | null>(null);
	const requestSeqRef = useRef(0);
	const seekingRef = useRef(false);
	const loadErrorRef = useRef(false);
	const visibleRef = useRef(false);
	const rafIdRef = useRef(0);

	const isCurrentTrackLoaded = useCallback((): boolean => {
		const { deck } = getRuntime();
		const audio = audioRef.current;
		return Boolean(audio && audio.dataset.loadedSrc === deck.current().src);
	}, [getRuntime]);

	const effectiveDuration = useCallback((): number => {
		const { deck } = getRuntime();
		const audio = audioRef.current;
		if (audio && isCurrentTrackLoaded() && Number.isFinite(audio.duration) && audio.duration > 0) {
			return audio.duration;
		}
		return deck.current().durationSec;
	}, [getRuntime, isCurrentTrackLoaded]);

	const buildSnapshot = useCallback((overrideSeek?: number): WinampSnapshot => {
		const { deck } = getRuntime();
		const audio = audioRef.current;
		const loaded = isCurrentTrackLoaded();
		const dur = effectiveDuration();
		const cur = audio && loaded && Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
		const seekVal = overrideSeek !== undefined
			? overrideSeek
			: loaded && audio && Number.isFinite(audio.duration) && audio.duration > 0
				? Math.round((cur / audio.duration) * 1000)
				: 0;
		return createSnapshot(deck, cur, dur, seekVal, loadErrorRef.current);
	}, [effectiveDuration, getRuntime, isCurrentTrackLoaded]);

	const [snapshot, setSnapshot] = useState<WinampSnapshot>(() => {
		const initialDeck = createDeck(TRACKS);
		return createSnapshot(initialDeck, 0, initialDeck.current().durationSec, 0, false);
	});

	const syncSnapshot = useCallback((overrideSeek?: number) => {
		setSnapshot(buildSnapshot(overrideSeek));
	}, [buildSnapshot]);

	const drawSpectrum = useCallback((active: boolean) => {
		const canvas = visCanvasRef.current;
		if (!canvas) return;
		const visCtx = canvas.getContext('2d');
		if (!visCtx) return;

		const { barLevels, barPeaks } = getRuntime();
		const w = canvas.width;
		const h = canvas.height;
		visCtx.fillStyle = '#000000';
		visCtx.fillRect(0, 0, w, h);

		const barW = 5;
		const gap = 2;
		const brickH = 2;
		const brickStep = 3;
		const maxBricks = Math.floor((h - 2) / brickStep);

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
	}, [getRuntime]);

	const stopLoop = useCallback(() => {
		if (rafIdRef.current) {
			window.cancelAnimationFrame(rafIdRef.current);
			rafIdRef.current = 0;
		}
		const { barLevels, barPeaks } = getRuntime();
		barLevels.fill(0);
		barPeaks.fill(0);
		drawSpectrum(false);
	}, [drawSpectrum, getRuntime]);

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
			const { barLevels, barPeaks, barFloors, barCeilings } = getRuntime();
			const { analyser, freqData } = graph;
			analyser.getFloatFrequencyData(freqData);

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
	}, [drawSpectrum, getRuntime, stopLoop, syncSnapshot]);

	const ensureAudioGraph = useCallback((): AudioGraph | null => {
		if (audioGraphRef.current) return audioGraphRef.current;
		const audio = audioRef.current;
		if (!audio || typeof window.AudioContext !== 'function') return null;
		const { deck } = getRuntime();
		const context = new AudioContext();
		const source = context.createMediaElementSource(audio);
		const analyser = context.createAnalyser();
		analyser.fftSize = 256;
		analyser.smoothingTimeConstant = 0;
		const panner = context.createStereoPanner();
		panner.pan.value = deck.state.balance;
		const gain = context.createGain();
		gain.gain.value = deck.effectiveGain();
		source.connect(analyser).connect(panner).connect(gain).connect(context.destination);
		const graph: AudioGraph = {
			context,
			analyser,
			gain,
			panner,
			freqData: new Float32Array(new ArrayBuffer(analyser.frequencyBinCount * 4)),
		};
		audioGraphRef.current = graph;
		return graph;
	}, [getRuntime]);

	const syncAudioNodes = useCallback(() => {
		const audio = audioRef.current;
		if (!audio) return;
		const { deck } = getRuntime();
		const gainVal = deck.effectiveGain();
		audio.muted = deck.state.muted;
		const graph = audioGraphRef.current;
		if (graph) {
			graph.gain.gain.value = gainVal;
			graph.panner.pan.value = deck.state.balance;
		} else {
			audio.volume = gainVal;
		}
	}, [getRuntime]);

	const loadBlobUrl = useCallback((src: string): Promise<string> => {
		const { blobCache, pendingLoads } = getRuntime();
		const cached = blobCache.get(src);
		if (cached) return Promise.resolve(cached);
		const pending = pendingLoads.get(src);
		if (pending) return pending;
		const promise = (async () => {
			// A Blob URL guarantees exact seeking across browsers regardless of range buffering.
			const response = await fetch(src);
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			const blobUrl = URL.createObjectURL(await response.blob());
			blobCache.set(src, blobUrl);
			return blobUrl;
		})().finally(() => {
			pendingLoads.delete(src);
		});
		pendingLoads.set(src, promise);
		return promise;
	}, [getRuntime]);

	const playTrack = useCallback(async (index?: number, resumeOnly = false) => {
		const audio = audioRef.current;
		if (!audio) return;
		const { deck } = getRuntime();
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
	}, [ensureAudioGraph, getRuntime, loadBlobUrl, startLoop, stopLoop, syncAudioNodes, syncSnapshot]);

	const play = useCallback(() => {
		const { deck } = getRuntime();
		void playTrack(deck.state.index, deck.state.status === 'paused');
	}, [getRuntime, playTrack]);

	const pause = useCallback(() => {
		const audio = audioRef.current;
		if (!audio) return;
		const { deck } = getRuntime();
		requestSeqRef.current += 1;
		if (deck.state.status === 'playing') {
			audio.pause();
			deck.state.status = 'paused';
			stopLoop();
			syncSnapshot();
		} else if (deck.state.status === 'paused') {
			void playTrack(deck.state.index, true);
		}
	}, [getRuntime, playTrack, stopLoop, syncSnapshot]);

	const stop = useCallback(() => {
		const audio = audioRef.current;
		const { deck } = getRuntime();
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
	}, [getRuntime, stopLoop, syncSnapshot]);

	const next = useCallback(() => {
		const { deck } = getRuntime();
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
	}, [getRuntime, playTrack, stop, syncSnapshot]);

	const prev = useCallback(() => {
		const { deck } = getRuntime();
		deck.prev();
		if (deck.state.status === 'playing' || deck.state.status === 'paused') {
			void playTrack(deck.state.index);
		} else {
			loadErrorRef.current = false;
			syncSnapshot(0);
		}
	}, [getRuntime, playTrack, syncSnapshot]);

	const setVolume = useCallback((value: number) => {
		getRuntime().deck.setVolume(value);
		syncAudioNodes();
		syncSnapshot();
	}, [getRuntime, syncAudioNodes, syncSnapshot]);

	const setBalance = useCallback((value: number) => {
		getRuntime().deck.setBalance(value);
		syncAudioNodes();
		syncSnapshot();
	}, [getRuntime, syncAudioNodes, syncSnapshot]);

	const toggleMute = useCallback(() => {
		getRuntime().deck.toggleMute();
		syncAudioNodes();
		syncSnapshot();
	}, [getRuntime, syncAudioNodes, syncSnapshot]);

	const toggleRepeat = useCallback(() => {
		getRuntime().deck.toggleRepeat();
		syncSnapshot();
	}, [getRuntime, syncSnapshot]);

	const toggleShuffle = useCallback(() => {
		getRuntime().deck.toggleShuffle();
		syncSnapshot();
	}, [getRuntime, syncSnapshot]);

	const toggleRemainingTime = useCallback(() => {
		getRuntime().deck.toggleRemainingTime();
		syncSnapshot();
	}, [getRuntime, syncSnapshot]);

	const togglePlaylist = useCallback(() => {
		getRuntime().deck.togglePlaylist();
		syncSnapshot();
	}, [getRuntime, syncSnapshot]);

	const toggleShade = useCallback(() => {
		getRuntime().deck.toggleShade();
		syncSnapshot();
	}, [getRuntime, syncSnapshot]);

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
			const { deck } = getRuntime();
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
	}, [drawSpectrum, getRuntime, playTrack, stop, syncSnapshot]);

	// Clean up Blob URLs and AudioContext only if root provider unmounts.
	useEffect(() => {
		return () => {
			stopLoop();
			const runtime = runtimeRef.current;
			if (runtime) {
				for (const url of runtime.blobCache.values()) {
					URL.revokeObjectURL(url);
				}
				runtime.blobCache.clear();
			}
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

	return <WinampContext value={value}>{children}</WinampContext>;
}

export function useWinamp(): WinampContextValue {
	const ctx = useContext(WinampContext);
	if (!ctx) throw new Error('useWinamp requires WinampProvider');
	return ctx;
}
