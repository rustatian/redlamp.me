/* Поход за хлебом (breadrun.exe): lazy ES module mount, soundtrack synthesis, and AbortController cleanup. */

import fatherPhotoUrl from './assets/breadrun-father.jpg';
import winterArtUrl from './assets/breadrun-winter.png';
import { createPainter, type BreadPainter } from './breadrun-painter';
import {
	advance,
	arrived,
	createRun,
	H,
	helpKey,
	menuCard,
	retry,
	routes,
	SCALE,
	W,
	type BreadAudioEvent,
	type BreadInput,
	type BreadMode,
	type RunState,
} from './breadrun-sim';
import type { GameHandle, GameMountApi } from './types';

export { advance, createPainter, createRun, retry };

interface SongPattern {
	bpm: number;
	kicks: string;
	riff: string;
	roots: readonly number[];
	lead: readonly (number | null)[];
	level?: number;
	loop?: Promise<AudioBuffer>;
}

function soundtrack() {
	let audio: AudioContext | null = null;
	let noise: AudioBuffer | null = null;
	let output: GainNode | null = null;
	let track: AudioBufferSourceNode | null = null;
	let requested: Promise<AudioBuffer> | null = null;
	let paused = false;
	let disposed = false;

	const activate = (): void => {
		if (disposed || !window.AudioContext) return;
		if (!audio) {
			audio = new AudioContext();
			output = audio.createGain();
			output.gain.value = 0.42;
			const limiter = audio.createDynamicsCompressor();
			limiter.threshold.value = -6;
			limiter.knee.value = 6;
			limiter.ratio.value = 12;
			limiter.attack.value = 0.002;
			output.connect(limiter).connect(audio.destination);
			noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
			const samples = noise.getChannelData(0);
			for (let j = 0; j < samples.length; j++) samples[j] = Math.random() * 2 - 1;
		}
		if (audio.state === 'suspended' || (audio.state as string) === 'interrupted') {
			void audio.resume();
		}
	};

	const synth = (destination: AudioNode) => (
		type: OscillatorType | 'noise' | 'hat',
		from: number,
		to: number,
		length: number,
		volume: number,
		delay = 0,
		sustain = 0,
	): void => {
		const ctx = destination.context;
		const start = ctx.currentTime + delay;
		const gate = ctx.createGain();
		gate.gain.setValueAtTime(0, start);
		gate.gain.linearRampToValueAtTime(volume, start + 0.004);
		if (sustain) gate.gain.linearRampToValueAtTime(volume * 0.6, start + sustain);
		gate.gain.exponentialRampToValueAtTime(0.0001, start + length);
		gate.connect(destination);
		if (type === 'noise' || type === 'hat') {
			const source = ctx.createBufferSource();
			source.buffer = noise;
			const filter = ctx.createBiquadFilter();
			filter.type = type === 'hat' ? 'highpass' : 'lowpass';
			source.connect(filter).connect(gate);
			filter.frequency.setValueAtTime(from, start);
			filter.frequency.exponentialRampToValueAtTime(to, start + length);
			source.start(start);
			source.stop(start + length + 0.01);
		} else {
			const source = ctx.createOscillator();
			source.type = type;
			source.connect(gate);
			source.frequency.setValueAtTime(from, start);
			source.frequency.exponentialRampToValueAtTime(to, start + length);
			source.start(start);
			source.stop(start + length + 0.01);
		}
	};

	const play = (event: BreadAudioEvent): void => {
		if (!audio || !output || !output.gain.value || disposed) return;
		const tone = synth(output);
		switch (event) {
			case 'shot':
				tone('noise', 5100, 620, 0.105, 0.31);
				tone('triangle', 351, 53, 0.099, 0.27);
				break;
			case 'zap': tone('sawtooth', 991, 132, 0.15, 0.12); break;
			case 'launch': tone('noise', 260, 4400, 0.35, 0.39); break;
			case 'boom':
				tone('noise', 3700, 110, 0.82, 0.64);
				tone('sine', 166, 25, 0.65, 0.71);
				tone('noise', 680, 88, 0.61, 0.48, 0.13);
				break;
			case 'kick':
			case 'slam':
			case 'crunch':
				tone('noise', 1800, 388, 0.26, 0.38);
				tone('triangle', 186, 27, 0.23, 0.42);
				break;
			case 'dash': tone('noise', 5300, 260, 0.32, 0.55); break;
			case 'jump': tone('triangle', 230, 565, 0.21, 0.19); break;
			case 'meow':
				tone('triangle', 560, 1130, 0.17, 0.35);
				tone('triangle', 1130, 628, 0.29, 0.33, 0.11);
				break;
			case 'spit': tone('sawtooth', 451, 61, 0.19, 0.13); break;
			case 'special':
				for (let j = 0; j < 5; j++) tone('sawtooth', 115 - 9 * j, 36, 0.34, 0.27, 0.09 * j);
				break;
			case 'glass':
				for (let j = 0; j < 6; j++) tone('triangle', 2800 - 306 * j, 522, 0.22, 0.17, j * 0.018);
				break;
			case 'warn':
			case 'hurt':
			case 'boss':
				tone('square', 233, 81, 0.46, 0.16);
				tone('square', 175, 55, 0.4, 0.11, 0.13);
				break;
			case 'pick':
			case 'forge':
			case 'goal':
			case 'clear':
			case 'win':
			case 'lost': {
				const notes = event === 'lost'
					? [392, 330, 294, 196, 98]
					: event === 'win'
						? [392, 494, 587, 784, 988, 1175, 1568]
						: [659, 988, 1318];
				notes.forEach((v, j) => tone('triangle', v, v, 0.29, 0.41, j * 0.087));
				break;
			}
		}
	};

	const street: SongPattern = {
		bpm: 162, kicks: 'x--x--x-x-x----x', riff: 'X-xx--X-x-x-X-xx',
		roots: [0, 0, 8, 10, 0, 3, 10, 7],
		lead: [12, null, 12, 15, 19, null, 17, 15, 12, null, 7, 10, 12, null, null, 7],
	};
	const boss: SongPattern = {
		bpm: 180, kicks: 'x-xx--xxx-xx--xx', riff: 'X-xxX-xxX-xX--xx',
		roots: [0, 1, 0, 6, 0, 1, 3, 1],
		lead: [19, 18, 19, null, 13, null, 12, null, 19, 18, 19, 24, 22, 18, 13, 12],
	};
	const chase: SongPattern = {
		bpm: 174, kicks: 'x-x---xx-x-x--x-', riff: 'X-x-X-xx-Xx-X-x-',
		roots: [0, 3, 5, 7, 8, 10, 12, 7],
		lead: [12, 15, 19, 24, null, 22, 19, 17, 15, 17, 19, 22, 24, null, 19, null],
	};

	const playBar = (
		tone: ReturnType<typeof synth>,
		song: SongPattern,
		bar: number,
		key: number,
		tick: number,
	): void => {
		const bass = key * 2 ** (song.roots[bar] / 12);
		for (let n = 0; n < 16; n++) {
			const delay = n * tick;
			const fill = bar % 4 === 3 && n >= 12;
			if (song.kicks[n] === 'x') {
				tone('sine', 148, 42, 0.23, 0.62, delay, 0.054);
				tone('noise', 4600, 220, 0.047, 0.2, delay);
			}
			if (n === 4 || n === 12 || fill) {
				tone('triangle', 232, 117, 0.15, 0.26, delay, 0.028);
				tone('noise', 7800, 1750, 0.21, 0.29, delay, 0.035);
			}
			if (n % 2 === 0) {
				const crash = n === 0 && bar % 4 === 0;
				tone('hat', 6400, 9400, crash ? 0.55 : n % 4 ? 0.12 : 0.07, crash ? 0.16 : 0.085, delay);
			}
			const note = song.riff[n];
			if (note !== '-' && !fill) {
				const length = tick * (note === 'X' ? 1.8 : 0.88);
				tone('triangle', bass, bass, length, 0.32, delay, length * 0.76);
				tone('sawtooth', bass * 2, bass * 2, length, 0.115, delay, length * 0.68);
				if (note === 'X') {
					tone('sawtooth', bass * 3, bass * 3, length, 0.072, delay, length * 0.7);
					tone('square', bass * 4, bass * 4, length, 0.048, delay, length * 0.6);
				}
			}
			if (n % 2 === 0 && !fill) {
				const index = (bar % 2) * 8 + n / 2;
				const pitch = song.lead[index];
				if (pitch !== null) {
					const hz = key * 4 * 2 ** ((pitch + (bar % 4 < 2 ? 0 : 7)) / 12);
					const length = tick * (song.lead[index + 1] === null ? 3.6 : 1.55);
					tone('square', hz, hz, length, 0.066, delay, length * 0.74);
					tone('triangle', hz * 2.01, hz * 2, length, 0.052, delay, length * 0.65);
				}
			}
		}
	};

	const renderLoop = async (song: SongPattern, level: number): Promise<AudioBuffer> => {
		const ctx = audio!;
		const tick = 15 / song.bpm;
		const key = [41.2, 49, 36.71][level - 1];
		const rate = ctx.sampleRate;
		const frames = Math.round(16 * tick * rate);
		const buffer = ctx.createBuffer(1, frames * song.roots.length, rate);
		const samples = buffer.getChannelData(0);
		for (let bar = 0; bar < song.roots.length; bar++) {
			const offline = new OfflineAudioContext(1, frames + Math.ceil(4 * tick * rate), rate);
			playBar(synth(offline.destination), song, bar, key, tick);
			const data = (await offline.startRendering()).getChannelData(0);
			const offset = bar * frames;
			for (let i = 0; i < data.length; i++) samples[(offset + i) % samples.length] += data[i];
		}
		return buffer;
	};

	const sync = (mode: BreadMode, run: RunState | null, muted: boolean): void => {
		if (!audio || !output || disposed) return;
		paused = mode === 'paused';
		output.gain.value = muted || !run || paused ? 0 : 0.42;
		if (track) track.playbackRate.value = paused ? 0 : 1;
		if (paused) return;
		if (mode !== 'playing') {
			requested = null;
			track?.stop();
			track = null;
			return;
		}
		const song = run!.phase === 'street' ? street : run!.phase === 'boss' ? boss : chase;
		if (song.level !== run!.level) {
			song.level = run!.level;
			song.loop = renderLoop(song, run!.level);
		}
		const loop = song.loop!;
		if (requested === loop) return;
		requested = loop;
		void loop.then(buffer => {
			if (disposed || requested !== loop || !audio || !output) return;
			track?.stop();
			track = audio.createBufferSource();
			track.buffer = buffer;
			track.loop = true;
			track.playbackRate.value = paused ? 0 : 1;
			track.connect(output);
			track.start();
		});
	};

	const dispose = (): void => {
		disposed = true;
		requested = null;
		try {
			track?.stop();
		} catch {
			/* Ignore already stopped buffer source. */
		}
		track = null;
		if (audio) {
			const current = audio;
			audio = null;
			output = null;
			void current.close().catch(() => {});
		}
	};

	return { activate, play, sync, dispose };
}

function readScore(key: string): number {
	try {
		const value = Number(localStorage.getItem(key));
		if (Number.isSafeInteger(value) && value > 0) return value;
	} catch {
		/* Storage is optional. */
	}
	return 0;
}

function saveScore(key: string, value: number): void {
	try {
		localStorage.setItem(key, String(value));
	} catch {
		/* Keep the score for this session. */
	}
}

const bestKey = 'redlamp-breadrun-best';
const starsKey = (level: number): string => `redlamp-breadrun-stars-${level}`;

type TapAction = 'jump' | 'down' | 'dash' | 'special';
const keyActions: Record<string, TapAction> = {
	KeyW: 'jump',
	ArrowUp: 'jump',
	KeyS: 'down',
	ArrowDown: 'down',
	ShiftLeft: 'dash',
	ShiftRight: 'dash',
	KeyF: 'special',
};

export function mount(container: HTMLElement, api: GameMountApi): GameHandle {
	const ac = new AbortController();
	const signal = api.signal ? AbortSignal.any([ac.signal, api.signal]) : ac.signal;
	let disposed = false;

	api.windowEl.dataset.winterArt = winterArtUrl;
	api.windowEl.dataset.fatherPhoto = fatherPhotoUrl;

	const node = <K extends keyof HTMLElementTagNameMap>(
		tag: K,
		className: string,
		parent: HTMLElement,
	): HTMLElementTagNameMap[K] => {
		const el = document.createElement(tag);
		el.className = className;
		parent.append(el);
		return el;
	};

	const toolbar = node('div', 'w95-menubar', container);
	toolbar.setAttribute('role', 'toolbar');
	toolbar.setAttribute('aria-label', 'Управление Походом за хлебом');
	const button = (label: string): HTMLButtonElement => {
		const el = node('button', 'w95-menu-btn', toolbar);
		el.type = 'button';
		el.textContent = label;
		return el;
	};
	const reset = button('Новая игра');
	const pause = button('Пауза (P)');
	const sound = button('Без звука (M)');
	const full = button('На весь экран');
	full.hidden = !document.fullscreenEnabled;

	const stage = node('div', 'w95-pane bread-stage', container);
	const canvas = node('canvas', 'bread-canvas', stage);
	canvas.width = W * SCALE;
	canvas.height = H * SCALE;
	canvas.tabIndex = 0;
	canvas.setAttribute('aria-label', 'Поход за хлебом - игровое поле');

	const floating = node('div', 'bread-full-controls', stage);
	const brief = node('div', 'bread-brief', stage);
	const pad = node('div', 'bread-pad', stage);
	pad.setAttribute('role', 'group');
	pad.setAttribute('aria-label', 'Сенсорное управление');

	const scores = { best: readScore(bestKey), stars: routes.map((_, i) => readScore(starsKey(i + 1))) };
	const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	const audio = soundtrack();
	const keys = new Set<string>();
	let level = 1;
	let mode: BreadMode = 'menu';
	let run: RunState | null = null;
	let raf = 0;
	let last: number | null = null;
	let painter: BreadPainter | null = null;
	let status = '';
	let muted = false;
	let touch = false;
	let pointer: { x: number; y: number; id: number; origin: number } | null = null;
	let taps: BreadInput = {};

	const draw = (): void => {
		painter?.(mode, run, level, scores);
	};
	const syncSound = (): void => {
		audio.sync(mode, run, muted);
	};
	const setStatus = (next: string): void => {
		if (next !== status) api.setStatus(next);
		status = next;
	};

	const playingStatus = (): void => {
		if (!run) return;
		let objective = run.banner;
		if (run.phase === 'street') objective = run.carrying ? 'Отнеси подарок папе' : run.route.hint;
		if (brief.textContent !== objective) {
			brief.textContent = objective;
			pad.hidden = run.phase === 'boarding' || arrived(run);
		}
		const help = touch ? 'Веди пальцем · Второй палец: рывок' : 'A/D: бег · W: прыжок · S: вниз · Пробел: огонь · Shift: рывок · F: мега-пук';
		setStatus(`Ур.${level} · Папа ХП: ${run.hp} · ${run.phase === 'street' ? help : objective}`);
	};

	const change = (next: BreadMode): void => {
		mode = next;
		keys.clear();
		for (const key of pad.children) key.removeAttribute('data-held');
		pointer = null;
		taps = {};
		if (run) run.pending = {};
		last = null;
		cancelAnimationFrame(raf);
		raf = 0;
		pause.disabled = mode !== 'playing' && mode !== 'paused';
		pause.textContent = mode === 'paused' ? 'Продолжить (P)' : 'Пауза (P)';
		pause.setAttribute('aria-pressed', String(mode === 'paused'));
		canvas.toggleAttribute('data-playing', mode === 'playing');
		switch (mode) {
			case 'menu':
				run = null;
				setStatus(`Уровень ${level} (${routes[level - 1].title}) · 1/2/3: выбор · Enter: играть · H: помощь`);
				break;
			case 'help':
				setStatus('Как играть · Enter или клик: назад');
				break;
			case 'paused':
				setStatus('Пауза · P или клик: продолжить');
				break;
			case 'playing':
				playingStatus();
				raf = requestAnimationFrame(frame);
				break;
			case 'won':
				setStatus(`Победа! Счёт: ${run!.score} · Звёзд: ${run!.stars} · Enter: ${level < 3 ? 'следующий уровень' : 'в меню'}`);
				break;
			case 'lost':
				setStatus(`Игра окончена · Счёт: ${run!.score} · Enter: ${run!.checkpoint.phase === 'street' ? 'ещё раз' : 'с контрольной точки'}`);
				break;
		}
		syncSound();
		draw();
	};

	const finish = (): void => {
		if (!run) return;
		if (run.phase === 'won' && run.stars > scores.stars[level - 1]) {
			scores.stars[level - 1] = run.stars;
			saveScore(starsKey(level), run.stars);
		}
		if (run.score > scores.best) {
			scores.best = run.score;
			saveScore(bestKey, run.score);
		}
		change(run.phase === 'won' ? 'won' : 'lost');
		api.announce(status);
	};

	const frame = (timestamp: number): void => {
		if (disposed || !run) return;
		if (!api.isActive()) {
			change('paused');
			return;
		}
		const dt = last === null ? 1 / 60 : (timestamp - last) / 1000;
		last = timestamp;
		const right = keys.has('KeyD') || keys.has('ArrowRight') || keys.has('right');
		const left = keys.has('KeyA') || keys.has('ArrowLeft') || keys.has('left');
		const autoFire = keys.has('fire') || keys.has('left') || keys.has('right');
		let axis = Number(right) - Number(left);
		if (pointer && touch) {
			const delta = pointer.x + run.camera - run.hero.x;
			axis = Math.abs(delta) > 16 ? Math.sign(delta) : 0;
		}
		const phase = run.phase;
		advance(run, dt, {
			...taps,
			axis,
			fire: taps.fire || keys.has('Space') || autoFire || Boolean(pointer),
			aim: touch ? null : pointer ?? taps.aim,
		});
		taps = {};
		for (const event of run.events) {
			if (typeof event === 'object') api.announce(event.text);
			else {
				audio.play(event);
				if (event === 'dash') api.announce('Рывок!');
			}
		}
		if (run.phase === 'won' || run.phase === 'lost') {
			finish();
			return;
		}
		if (run.phase !== phase) syncSound();
		playingStatus();
		draw();
		raf = requestAnimationFrame(frame);
	};

	const start = (): void => {
		if (!painter) return;
		audio.activate();
		if (mode === 'help') return change('menu');
		if (mode === 'paused') return change('playing');
		if (mode === 'won' && level === routes.length) {
			level = 1;
			return change('menu');
		}
		const carry = mode === 'won' && run ? run.score : 0;
		if (mode === 'won') level++;
		run = mode === 'lost' && run ? retry(run) : createRun(level, carry);
		change('playing');
		api.announce(run.phase === 'street' ? `${run.route.title}. ${run.route.hint}` : run.banner);
	};

	const togglePause = (): void => {
		if (mode === 'playing') change('paused');
		else if (mode === 'paused') start();
	};

	const toggleSound = (): void => {
		muted = !muted;
		audio.activate();
		syncSound();
		sound.textContent = muted ? 'Со звуком (M)' : 'Без звука (M)';
		sound.setAttribute('aria-pressed', String(muted));
	};

	window.addEventListener('keydown', event => {
		if (!api.isActive() || !painter || event.ctrlKey || event.metaKey || event.altKey) return;
		const code = event.code;
		if (event.target instanceof HTMLButtonElement && (code === 'Enter' || code === 'Space')) return;
		if (code.startsWith('Arrow') || code === 'Space' || code === 'Enter') event.preventDefault();
		if (event.repeat) return;
		if (code === 'KeyM') {
			toggleSound();
			return;
		}
		if (code === 'Enter' && mode !== 'playing') {
			start();
			return;
		}
		if (mode === 'help' && (code === 'KeyH' || code === 'Escape')) {
			change('menu');
			return;
		}
		if (mode === 'menu') {
			if (code === 'KeyH') {
				change('help');
				return;
			}
			if (code === 'Digit1' || code === 'Digit2' || code === 'Digit3') {
				level = Number(code.charAt(code.length - 1));
			} else if (code === 'ArrowRight') {
				level = (level % 3) + 1;
			} else if (code === 'ArrowLeft') {
				level = ((level + 1) % 3) + 1;
			} else {
				return;
			}
			change('menu');
			return;
		}
		if (code === 'KeyP' || code === 'Escape') {
			togglePause();
			return;
		}
		if (mode !== 'playing') return;
		if (Object.hasOwn(keyActions, code)) {
			taps[keyActions[code]] = true;
		}
		if (code === 'Space') taps.fire = true;
		keys.add(code);
	}, { signal });

	window.addEventListener('keyup', e => keys.delete(e.code), { signal });

	const controls: readonly [string, string, string?][] = [
		['left', '←', 'Влево'],
		['right', '→', 'Вправо'],
		['fire', 'Огонь'],
		['jump', 'Прыжок'],
		['special', 'Мега-пук'],
		['down', 'Вниз'],
		['dash', 'Рывок'],
	];
	for (const [action, label, name] of controls) {
		const key = node('button', 'bread-key', pad);
		key.type = 'button';
		key.textContent = label;
		key.dataset.action = action;
		if (name) key.setAttribute('aria-label', name);
		key.addEventListener('pointerdown', e => {
			if (e.button !== 0 || mode !== 'playing') return;
			e.preventDefault();
			key.setPointerCapture(e.pointerId);
			key.setAttribute('data-held', '');
			if (action === 'left' || action === 'right' || action === 'fire') {
				keys.add(action);
				taps.fire = true;
			} else if (action === 'jump' || action === 'down' || action === 'dash' || action === 'special') {
				taps[action] = true;
			}
		}, { signal });
		key.addEventListener('lostpointercapture', () => {
			keys.delete(action);
			key.removeAttribute('data-held');
		}, { signal });
	}

	const position = (e: PointerEvent): { x: number; y: number } => {
		const rect = canvas.getBoundingClientRect();
		return { x: ((e.clientX - rect.left) * W) / rect.width, y: ((e.clientY - rect.top) * H) / rect.height };
	};

	canvas.addEventListener('pointerdown', e => {
		if (!painter || e.button !== 0) return;
		canvas.focus();
		const { x, y } = position(e);
		if (mode === 'menu') {
			const inside = (r: { x: number; y: number; w: number; h: number }): boolean =>
				x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
			if (inside(helpKey)) {
				change('help');
				return;
			}
			const i = routes.findIndex((_, n) => inside(menuCard(n)));
			if (i !== -1) {
				level = i + 1;
				change('menu');
				return;
			}
		}
		touch = e.pointerType === 'touch';
		stage.toggleAttribute('data-touch', touch);
		if (mode !== 'playing') {
			start();
			return;
		}
		if (pointer && touch) {
			taps.dash = true;
		} else {
			pointer = { x, y, id: e.pointerId, origin: y };
			taps.fire = true;
			taps.aim = pointer;
			if (touch && run && y < run.hero.y - 115) taps.jump = true;
			canvas.setPointerCapture(e.pointerId);
		}
	}, { signal });

	canvas.addEventListener('pointermove', e => {
		if (e.pointerId !== pointer?.id) return;
		Object.assign(pointer, position(e));
		if (touch && Math.abs(pointer.y - pointer.origin) > 58) {
			taps[pointer.y < pointer.origin ? 'jump' : 'down'] = true;
			pointer.origin = pointer.y;
		}
	}, { signal });

	for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
		canvas.addEventListener(name, e => {
			if (e.pointerId === pointer?.id) pointer = null;
		}, { signal });
	}

	reset.addEventListener('click', () => {
		level = 1;
		change('menu');
		canvas.focus();
	}, { signal });

	pause.addEventListener('click', () => {
		togglePause();
		canvas.focus();
	}, { signal });

	sound.addEventListener('click', () => {
		toggleSound();
		canvas.focus();
	}, { signal });

	full.addEventListener('click', async () => {
		try {
			if (document.fullscreenElement === stage) await document.exitFullscreen();
			else await stage.requestFullscreen();
		} catch {
			api.announce('Браузер не разрешил полноэкранный режим.');
		}
	}, { signal });

	stage.addEventListener('fullscreenchange', () => {
		const active = document.fullscreenElement === stage;
		full.textContent = active ? 'Выйти из полноэкранного режима' : 'На весь экран';
		if (active) floating.append(pause, full);
		else toolbar.append(pause, sound, full);
		canvas.focus();
	}, { signal });

	const suspend = (): void => {
		if (!disposed && mode === 'playing') change('paused');
	};

	window.addEventListener('blur', suspend, { signal });
	document.addEventListener('visibilitychange', () => {
		if (document.hidden) suspend();
	}, { signal });

	const unsubVisibility = api.onVisibilityChange(visible => {
		if (disposed) return;
		if (visible) draw();
		else suspend();
	});

	const dispose = (): void => {
		if (disposed) return;
		disposed = true;
		cancelAnimationFrame(raf);
		raf = 0;
		unsubVisibility();
		audio.dispose();
		if (document.fullscreenElement === stage) {
			void document.exitFullscreen().catch(() => {});
		}
		ac.abort();
		container.textContent = '';
	};

	signal.addEventListener('abort', () => {
		if (!disposed) {
			disposed = true;
			cancelAnimationFrame(raf);
			raf = 0;
			unsubVisibility();
			audio.dispose();
		}
	}, { once: true });

	const atlas = new Image();
	const photo = new Image();
	atlas.src = winterArtUrl;
	photo.src = fatherPhotoUrl;
	canvas.focus();
	reset.disabled = pause.disabled = true;

	void Promise.all([atlas.decode(), photo.decode().catch(() => null)])
		.then(() => {
			if (disposed) return;
			painter = createPainter(canvas, atlas, photo.naturalWidth ? photo : null, reduced);
			reset.disabled = false;
			change('menu');
		})
		.catch(() => {
			if (!disposed) setStatus('Не удалось загрузить графику. Обнови страницу.');
		});

	return { dispose };
}
