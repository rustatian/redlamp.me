/* Windows 95 Minesweeper (winmine.exe): pure logic and DOM renderer. */

import type { GameHandle, GameMountApi } from './types';

export type DifficultyKey = 'beginner' | 'intermediate' | 'expert';
export type CellState = 'hidden' | 'revealed' | 'flagged' | 'question';
export type GameStatus = 'ready' | 'playing' | 'won' | 'lost';

export interface DifficultySpec {
	rows: number;
	cols: number;
	mines: number;
	label: string;
}

export interface MineCell {
	mine: boolean;
	adjacent: number;
	state: CellState;
}

export interface MineGameState {
	difficulty: DifficultyKey | 'custom';
	rows: number;
	cols: number;
	mines: number;
	cells: MineCell[];
	status: GameStatus;
	flags: number;
	revealed: number;
	firstClickDone: boolean;
	explodedIndex: number;
}

export interface MoveResult {
	changed: boolean;
	status: GameStatus;
}

export const DIFFICULTIES: Record<DifficultyKey, DifficultySpec> = {
	beginner: { rows: 9, cols: 9, mines: 10, label: 'Новичок' },
	intermediate: { rows: 16, cols: 16, mines: 40, label: 'Любитель' },
	expert: { rows: 16, cols: 30, mines: 99, label: 'Профи' },
};

function isDifficultyKey(value: string): value is DifficultyKey {
	return value === 'beginner' || value === 'intermediate' || value === 'expert';
}

function neighborsOf(index: number, rows: number, cols: number): number[] {
	const r = Math.floor(index / cols);
	const c = index % cols;
	const out: number[] = [];
	for (let dr = -1; dr <= 1; dr += 1) {
		for (let dc = -1; dc <= 1; dc += 1) {
			if (dr === 0 && dc === 0) continue;
			const nr = r + dr;
			const nc = c + dc;
			if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
				out.push(nr * cols + nc);
			}
		}
	}
	return out;
}

function recomputeAdjacency(state: MineGameState): void {
	const { rows, cols, cells } = state;
	for (let i = 0; i < cells.length; i += 1) {
		if (cells[i].mine) {
			cells[i].adjacent = -1;
			continue;
		}
		let count = 0;
		for (const n of neighborsOf(i, rows, cols)) {
			if (cells[n].mine) count += 1;
		}
		cells[i].adjacent = count;
	}
}

function createEmptyCells(count: number): MineCell[] {
	return Array.from({ length: count }, () => ({
		mine: false,
		adjacent: 0,
		state: 'hidden',
	}));
}

export function createGame(difficulty: string = 'beginner'): MineGameState {
	const key: DifficultyKey = isDifficultyKey(difficulty) ? difficulty : 'beginner';
	const spec = DIFFICULTIES[key];
	return {
		difficulty: key,
		rows: spec.rows,
		cols: spec.cols,
		mines: spec.mines,
		cells: createEmptyCells(spec.rows * spec.cols),
		status: 'ready',
		flags: 0,
		revealed: 0,
		firstClickDone: false,
		explodedIndex: -1,
	};
}

export function createCustomGame(rows: number, cols: number, mineIndices: readonly number[]): MineGameState {
	const cells = createEmptyCells(rows * cols);
	let placed = 0;
	for (const idx of mineIndices) {
		if (idx >= 0 && idx < cells.length && !cells[idx].mine) {
			cells[idx].mine = true;
			placed += 1;
		}
	}
	const state: MineGameState = {
		difficulty: 'custom',
		rows,
		cols,
		mines: placed,
		cells,
		status: 'playing',
		flags: 0,
		revealed: 0,
		firstClickDone: true,
		explodedIndex: -1,
	};
	recomputeAdjacency(state);
	return state;
}

export function placeMines(state: MineGameState, safeIndex: number, rng: () => number = Math.random): void {
	const pool: number[] = [];
	for (let i = 0; i < state.cells.length; i += 1) {
		if (i !== safeIndex) pool.push(i);
	}
	const count = Math.min(state.mines, pool.length);
	for (let i = 0; i < count; i += 1) {
		const pick = i + Math.floor(rng() * (pool.length - i));
		const chosen = pool[pick];
		pool[pick] = pool[i];
		state.cells[chosen].mine = true;
	}
	recomputeAdjacency(state);
	state.firstClickDone = true;
	state.status = 'playing';
}

function checkWin(state: MineGameState): boolean {
	const safeTotal = state.rows * state.cols - state.mines;
	if (state.revealed < safeTotal) return false;
	state.status = 'won';
	let flags = 0;
	for (const cell of state.cells) {
		if (cell.mine) {
			cell.state = 'flagged';
			flags += 1;
		}
	}
	state.flags = flags;
	return true;
}

export function revealCell(state: MineGameState, index: number, rng: () => number = Math.random): MoveResult {
	if (state.status === 'won' || state.status === 'lost') {
		return { changed: false, status: state.status };
	}
	const cell = state.cells[index];
	if (!cell || cell.state === 'flagged' || cell.state === 'revealed') {
		return { changed: false, status: state.status };
	}

	if (!state.firstClickDone) {
		placeMines(state, index, rng);
	}

	if (cell.mine) {
		state.status = 'lost';
		state.explodedIndex = index;
		cell.state = 'revealed';
		return { changed: true, status: state.status };
	}

	const queue = [index];
	let head = 0;
	while (head < queue.length) {
		const curIdx = queue[head];
		head += 1;
		const cur = state.cells[curIdx];
		if (!cur || cur.state === 'revealed' || cur.state === 'flagged' || cur.mine) {
			continue;
		}
		cur.state = 'revealed';
		state.revealed += 1;
		if (cur.adjacent === 0) {
			for (const n of neighborsOf(curIdx, state.rows, state.cols)) {
				const nc = state.cells[n];
				if (nc.state === 'hidden' || nc.state === 'question') {
					queue.push(n);
				}
			}
		}
	}

	checkWin(state);
	return { changed: true, status: state.status };
}

export function toggleFlag(state: MineGameState, index: number): MoveResult {
	if (state.status === 'won' || state.status === 'lost') {
		return { changed: false, status: state.status };
	}
	const cell = state.cells[index];
	if (!cell || cell.state === 'revealed') {
		return { changed: false, status: state.status };
	}
	if (cell.state === 'hidden') {
		cell.state = 'flagged';
		state.flags += 1;
	} else if (cell.state === 'flagged') {
		cell.state = 'question';
		state.flags -= 1;
	} else {
		cell.state = 'hidden';
	}
	return { changed: true, status: state.status };
}

export function chordCell(state: MineGameState, index: number): MoveResult {
	if (state.status !== 'playing') {
		return { changed: false, status: state.status };
	}
	const cell = state.cells[index];
	if (!cell || cell.state !== 'revealed' || cell.adjacent <= 0) {
		return { changed: false, status: state.status };
	}
	const neighbors = neighborsOf(index, state.rows, state.cols);
	let flaggedCount = 0;
	for (const n of neighbors) {
		if (state.cells[n].state === 'flagged') flaggedCount += 1;
	}
	if (flaggedCount !== cell.adjacent) {
		return { changed: false, status: state.status };
	}

	let changed = false;
	for (const n of neighbors) {
		const nc = state.cells[n];
		if (nc.state === 'hidden' || nc.state === 'question') {
			const res = revealCell(state, n);
			if (res.changed) changed = true;
			if (res.status === 'lost' || res.status === 'won') break;
		}
	}
	return { changed, status: state.status };
}

export function formatCounter(n: number): string {
	const clamped = Math.max(-99, Math.min(999, Math.trunc(n)));
	if (clamped < 0) {
		return `-${String(Math.abs(clamped)).padStart(2, '0')}`;
	}
	return String(clamped).padStart(3, '0');
}

const SVG_NS = 'http://www.w3.org/2000/svg';
type SvgShape = [string, Record<string, string | number>];

function makeSvg(w: number, h: number, shapes: SvgShape[]): SVGSVGElement {
	const svg = document.createElementNS(SVG_NS, 'svg');
	svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
	svg.setAttribute('width', String(w));
	svg.setAttribute('height', String(h));
	svg.setAttribute('aria-hidden', 'true');
	for (const [tag, attrs] of shapes) {
		const el = document.createElementNS(SVG_NS, tag);
		for (const [k, v] of Object.entries(attrs)) {
			el.setAttribute(k, String(v));
		}
		svg.appendChild(el);
	}
	return svg;
}

function makeFaceIcon(mood: 'smile' | 'gasp' | 'won' | 'lost'): SVGSVGElement {
	const base: SvgShape[] = [
		['circle', { cx: 10, cy: 10, r: 8.5, fill: '#FFE600', stroke: '#000000', 'stroke-width': 1.4 }],
	];
	if (mood === 'gasp') {
		return makeSvg(20, 20, [
			...base,
			['circle', { cx: 7, cy: 7.5, r: 1.4, fill: '#000000' }],
			['circle', { cx: 13, cy: 7.5, r: 1.4, fill: '#000000' }],
			['circle', { cx: 10, cy: 13.5, r: 2.2, fill: 'none', stroke: '#000000', 'stroke-width': 1.4 }],
		]);
	}
	if (mood === 'won') {
		return makeSvg(20, 20, [
			...base,
			['rect', { x: 4, y: 6, width: 5, height: 3.5, fill: '#000000' }],
			['rect', { x: 11, y: 6, width: 5, height: 3.5, fill: '#000000' }],
			['line', { x1: 9, y1: 7.5, x2: 11, y2: 7.5, stroke: '#000000', 'stroke-width': 1.4 }],
			['path', { d: 'M6.5 12.5Q10 16 13.5 12.5', fill: 'none', stroke: '#000000', 'stroke-width': 1.4 }],
		]);
	}
	if (mood === 'lost') {
		return makeSvg(20, 20, [
			...base,
			['path', { d: 'M5.5 6L8.5 9M8.5 6L5.5 9', stroke: '#000000', 'stroke-width': 1.4 }],
			['path', { d: 'M11.5 6L14.5 9M14.5 6L11.5 9', stroke: '#000000', 'stroke-width': 1.4 }],
			['path', { d: 'M6.5 15Q10 11.5 13.5 15', fill: 'none', stroke: '#000000', 'stroke-width': 1.4 }],
		]);
	}
	return makeSvg(20, 20, [
		...base,
		['circle', { cx: 7, cy: 7.5, r: 1.2, fill: '#000000' }],
		['circle', { cx: 13, cy: 7.5, r: 1.2, fill: '#000000' }],
		['path', { d: 'M6.5 12.5Q10 15.8 13.5 12.5', fill: 'none', stroke: '#000000', 'stroke-width': 1.4 }],
	]);
}

function makeFlagIcon(): SVGSVGElement {
	return makeSvg(14, 14, [
		['rect', { x: 6, y: 2, width: 1.6, height: 8, fill: '#000000' }],
		['path', { d: 'M7.5 2L12 4.5L7.5 7Z', fill: '#E00000' }],
		['rect', { x: 4, y: 10, width: 6, height: 1.6, fill: '#000000' }],
		['rect', { x: 3, y: 11.4, width: 8, height: 1.4, fill: '#000000' }],
	]);
}

function makeMineIcon(crossed: boolean): SVGSVGElement {
	const shapes: SvgShape[] = [
		['line', { x1: 7, y1: 1, x2: 7, y2: 13, stroke: '#000000', 'stroke-width': 1.5 }],
		['line', { x1: 1, y1: 7, x2: 13, y2: 7, stroke: '#000000', 'stroke-width': 1.5 }],
		['line', { x1: 2.5, y1: 2.5, x2: 11.5, y2: 11.5, stroke: '#000000', 'stroke-width': 1.3 }],
		['line', { x1: 11.5, y1: 2.5, x2: 2.5, y2: 11.5, stroke: '#000000', 'stroke-width': 1.3 }],
		['circle', { cx: 7, cy: 7, r: 4, fill: '#000000' }],
		['rect', { x: 5, y: 5, width: 1.8, height: 1.8, fill: '#FFFFFF' }],
	];
	if (crossed) {
		shapes.push(
			['line', { x1: 1.5, y1: 1.5, x2: 12.5, y2: 12.5, stroke: '#E00000', 'stroke-width': 1.8 }],
			['line', { x1: 12.5, y1: 1.5, x2: 1.5, y2: 12.5, stroke: '#E00000', 'stroke-width': 1.8 }],
		);
	}
	return makeSvg(14, 14, shapes);
}

const BEST_PREFIX = 'redlamp-winmine-best-';

function readBest(diff: string): number | null {
	try {
		const v = Number(localStorage.getItem(BEST_PREFIX + diff));
		return Number.isFinite(v) && v > 0 ? v : null;
	} catch {
		return null;
	}
}

function writeBest(diff: string, seconds: number): void {
	try {
		localStorage.setItem(BEST_PREFIX + diff, String(seconds));
	} catch {
		/* Ignore storage restrictions. */
	}
}

export function mount(container: HTMLElement, api: GameMountApi): GameHandle {
	const ac = new AbortController();
	const signal = api.signal ? AbortSignal.any([ac.signal, api.signal]) : ac.signal;

	let state = createGame('beginner');
	let elapsed = 0;
	let timerId = 0;
	let flagMode = false;
	let pressingBoard = false;
	let cellButtons: HTMLButtonElement[] = [];

	const menubar = document.createElement('div');
	menubar.className = 'w95-menubar';
	menubar.setAttribute('role', 'toolbar');
	menubar.setAttribute('aria-label', 'Управление Сапёром');

	const newBtn = document.createElement('button');
	newBtn.type = 'button';
	newBtn.className = 'w95-menu-btn';
	newBtn.textContent = 'Новая';

	const diffButtons = new Map<DifficultyKey, HTMLButtonElement>();
	for (const key of ['beginner', 'intermediate', 'expert'] as const) {
		const spec = DIFFICULTIES[key];
		const btn = document.createElement('button');
		btn.type = 'button';
		btn.className = 'w95-menu-btn';
		btn.textContent = spec.label;
		btn.setAttribute('aria-pressed', key === state.difficulty ? 'true' : 'false');
		diffButtons.set(key, btn);
	}

	const flagBtn = document.createElement('button');
	flagBtn.type = 'button';
	flagBtn.className = 'w95-menu-btn';
	flagBtn.textContent = 'Флаг';
	flagBtn.title = 'Режим установки флага по клику';
	flagBtn.setAttribute('aria-pressed', 'false');

	menubar.append(newBtn, ...diffButtons.values(), flagBtn);

	const scrollWrap = document.createElement('div');
	scrollWrap.className = 'mine-scroll';

	const shell = document.createElement('div');
	shell.className = 'mine-shell';

	const header = document.createElement('div');
	header.className = 'mine-header';

	const mineCounter = document.createElement('div');
	mineCounter.className = 'mine-led tabular';
	mineCounter.setAttribute('aria-label', 'Осталось мин');

	const faceBtn = document.createElement('button');
	faceBtn.type = 'button';
	faceBtn.className = 'w95-btn mine-face-btn';
	faceBtn.setAttribute('aria-label', 'Начать Сапёр заново');
	faceBtn.title = 'Новая игра';

	const timeCounter = document.createElement('div');
	timeCounter.className = 'mine-led tabular';
	timeCounter.setAttribute('aria-label', 'Прошло секунд');

	header.append(mineCounter, faceBtn, timeCounter);

	const boardEl = document.createElement('div');
	boardEl.className = 'mine-board';
	boardEl.setAttribute('role', 'grid');
	boardEl.setAttribute('aria-label', 'Поле Сапёра');

	shell.append(header, boardEl);
	scrollWrap.appendChild(shell);
	container.append(menubar, scrollWrap);

	const stopTimer = (): void => {
		if (timerId) {
			window.clearInterval(timerId);
			timerId = 0;
		}
	};

	const ensureTimerRunning = (): void => {
		if (timerId || state.status !== 'playing' || !api.isVisible()) return;
		timerId = window.setInterval(() => {
			if (state.status !== 'playing' || !api.isVisible()) {
				stopTimer();
				return;
			}
			elapsed = Math.min(999, elapsed + 1);
			timeCounter.textContent = formatCounter(elapsed);
		}, 1000);
	};

	const setFace = (mood: 'smile' | 'gasp' | 'won' | 'lost'): void => {
		faceBtn.textContent = '';
		faceBtn.appendChild(makeFaceIcon(mood));
	};

	const updateStatusBar = (): void => {
		const diffKey: DifficultyKey = isDifficultyKey(state.difficulty) ? state.difficulty : 'beginner';
		const spec = DIFFICULTIES[diffKey];
		const best = readBest(state.difficulty);
		const bestText = best ? ` · Рекорд: ${best} с` : '';
		if (state.status === 'won') {
			api.setStatus(`Победа (${spec.label}) за ${elapsed} с!${bestText}`);
		} else if (state.status === 'lost') {
			api.setStatus(`Мина! Нажмите на смайлик, чтобы начать заново.${bestText}`);
		} else {
			api.setStatus(`${spec.label} (${spec.cols}×${spec.rows}, мин: ${spec.mines})${bestText}`);
		}
	};

	const renderBoard = (): void => {
		mineCounter.textContent = formatCounter(state.mines - state.flags);
		timeCounter.textContent = formatCounter(elapsed);

		if (state.status === 'won') setFace('won');
		else if (state.status === 'lost') setFace('lost');
		else if (pressingBoard) setFace('gasp');
		else setFace('smile');

		for (let i = 0; i < state.cells.length; i += 1) {
			const cell = state.cells[i];
			const btn = cellButtons[i];
			if (!btn) continue;

			btn.textContent = '';
			btn.removeAttribute('data-adj');

			if (state.status === 'lost' && cell.mine && cell.state !== 'flagged') {
				btn.dataset.state = i === state.explodedIndex ? 'exploded' : 'mine';
				btn.appendChild(makeMineIcon(false));
			} else if (state.status === 'lost' && !cell.mine && cell.state === 'flagged') {
				btn.dataset.state = 'wrong-flag';
				btn.appendChild(makeMineIcon(true));
			} else if (cell.state === 'revealed') {
				btn.dataset.state = 'revealed';
				if (cell.adjacent > 0) {
					btn.dataset.adj = String(cell.adjacent);
					btn.textContent = String(cell.adjacent);
				}
			} else if (cell.state === 'flagged') {
				btn.dataset.state = 'flagged';
				btn.appendChild(makeFlagIcon());
			} else if (cell.state === 'question') {
				btn.dataset.state = 'question';
				btn.textContent = '?';
			} else {
				btn.dataset.state = 'hidden';
			}
		}

		updateStatusBar();
	};

	const rebuildGrid = (): void => {
		boardEl.textContent = '';
		boardEl.dataset.difficulty = state.difficulty;
		cellButtons = [];

		const frag = document.createDocumentFragment();
		for (let i = 0; i < state.cells.length; i += 1) {
			const btn = document.createElement('button');
			btn.type = 'button';
			btn.className = 'mine-cell';
			btn.dataset.idx = String(i);
			btn.dataset.state = 'hidden';
			const r = Math.floor(i / state.cols) + 1;
			const c = (i % state.cols) + 1;
			btn.setAttribute('aria-label', `Строка ${r}, столбец ${c}`);
			cellButtons.push(btn);
			frag.appendChild(btn);
		}
		boardEl.appendChild(frag);
		renderBoard();
		api.fitWindow();
	};

	const startNew = (difficulty?: string): void => {
		stopTimer();
		elapsed = 0;
		pressingBoard = false;
		state = createGame(difficulty ?? state.difficulty);
		for (const [key, btn] of diffButtons.entries()) {
			btn.setAttribute('aria-pressed', key === state.difficulty ? 'true' : 'false');
		}
		rebuildGrid();
	};

	const afterMove = (prevStatus: GameStatus): void => {
		if (prevStatus === 'ready' && state.status === 'playing') {
			elapsed = 1;
			ensureTimerRunning();
		}
		if (state.status === 'won') {
			stopTimer();
			const prevBest = readBest(state.difficulty);
			if (prevBest === null || elapsed < prevBest) {
				writeBest(state.difficulty, elapsed);
			}
			api.announce(`Сапёр пройден за ${elapsed} секунд`);
		} else if (state.status === 'lost') {
			stopTimer();
			api.announce('Игра Сапёр окончена');
		}
		renderBoard();
	};

	boardEl.addEventListener('contextmenu', event => {
		event.preventDefault();
		const target = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('.mine-cell') : null;
		if (!target) return;
		const idx = Number(target.dataset.idx);
		const prev = state.status;
		if (toggleFlag(state, idx).changed) {
			afterMove(prev);
		}
	}, { signal });

	boardEl.addEventListener('pointerdown', event => {
		const target = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('.mine-cell') : null;
		if (!target || event.button !== 0 || state.status === 'won' || state.status === 'lost') return;
		pressingBoard = true;
		setFace('gasp');
	}, { signal });

	const clearPress = (): void => {
		if (!pressingBoard) return;
		pressingBoard = false;
		if (state.status === 'ready' || state.status === 'playing') {
			setFace('smile');
		}
	};
	window.addEventListener('pointerup', clearPress, { signal });
	boardEl.addEventListener('pointerleave', clearPress, { signal });

	boardEl.addEventListener('auxclick', event => {
		if (event.button !== 1) return;
		const target = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('.mine-cell') : null;
		if (!target) return;
		event.preventDefault();
		const idx = Number(target.dataset.idx);
		const prev = state.status;
		if (chordCell(state, idx).changed) {
			afterMove(prev);
		}
	}, { signal });

	boardEl.addEventListener('click', event => {
		const target = event.target instanceof Element ? event.target.closest<HTMLButtonElement>('.mine-cell') : null;
		if (!target) return;
		const idx = Number(target.dataset.idx);
		const prev = state.status;
		const cell = state.cells[idx];
		let res: MoveResult;
		if (cell.state === 'revealed') {
			res = chordCell(state, idx);
		} else if (flagMode || event.shiftKey) {
			res = toggleFlag(state, idx);
		} else {
			res = revealCell(state, idx);
		}
		if (res.changed) {
			afterMove(prev);
		}
	}, { signal });

	faceBtn.addEventListener('click', () => startNew(state.difficulty), { signal });
	newBtn.addEventListener('click', () => startNew(state.difficulty), { signal });
	for (const [key, btn] of diffButtons.entries()) {
		btn.addEventListener('click', () => startNew(key), { signal });
	}
	flagBtn.addEventListener('click', () => {
		flagMode = !flagMode;
		flagBtn.setAttribute('aria-pressed', flagMode ? 'true' : 'false');
	}, { signal });

	const unsubVisibility = api.onVisibilityChange(visible => {
		if (!visible) stopTimer();
		else if (state.status === 'playing') ensureTimerRunning();
	});

	const dispose = (): void => {
		stopTimer();
		unsubVisibility();
		ac.abort();
		container.textContent = '';
	};

	signal.addEventListener('abort', () => {
		stopTimer();
		unsubVisibility();
	}, { once: true });

	rebuildGrid();
	return { dispose };
}
