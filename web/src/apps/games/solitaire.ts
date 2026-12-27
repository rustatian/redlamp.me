/* Windows 95 Klondike Solitaire (sol.exe): pure logic and DOM/Canvas renderer. */

import type { GameHandle, GameMountApi } from './types';

export type Suit = 'spades' | 'hearts' | 'clubs' | 'diamonds';
export type SuitColor = 'red' | 'black';

export interface Card {
	suit: Suit;
	rank: number;
	faceUp: boolean;
	id: string;
}

export interface PileSnapshot {
	stock: Card[];
	waste: Card[];
	foundations: Card[][];
	tableau: Card[][];
	score: number;
	moves: number;
}

export interface SolitaireState extends PileSnapshot {
	drawCount: 1 | 3;
	history: PileSnapshot[];
}

export interface CardSource {
	zone: 'waste' | 'foundation' | 'tableau';
	pile?: number;
	index?: number;
}

export interface CardTarget {
	zone: 'foundation' | 'tableau';
	pile: number;
}

export const SUITS: readonly Suit[] = ['spades', 'hearts', 'clubs', 'diamonds'];

const SUIT_SYMBOLS: Record<Suit, string> = {
	spades: '♠',
	hearts: '♥',
	clubs: '♣',
	diamonds: '♦',
};

const RANK_LABELS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export function suitColor(suit: Suit): SuitColor {
	return suit === 'hearts' || suit === 'diamonds' ? 'red' : 'black';
}

export function rankLabel(rank: number): string {
	return RANK_LABELS[rank] || String(rank);
}

export function suitSymbol(suit: Suit): string {
	return SUIT_SYMBOLS[suit] || '';
}

export function createDeck(): Card[] {
	const deck: Card[] = [];
	for (const suit of SUITS) {
		for (let rank = 1; rank <= 13; rank += 1) {
			deck.push({ suit, rank, faceUp: false, id: `${suit}-${rank}` });
		}
	}
	return deck;
}

export function shuffleDeck(deck: readonly Card[], rng: () => number = Math.random): Card[] {
	const out = deck.map(c => ({ ...c }));
	for (let i = out.length - 1; i > 0; i -= 1) {
		const j = Math.floor(rng() * (i + 1));
		const tmp = out[i];
		out[i] = out[j];
		out[j] = tmp;
	}
	return out;
}

function clonePiles(state: SolitaireState): PileSnapshot {
	return {
		stock: state.stock.map(c => ({ ...c })),
		waste: state.waste.map(c => ({ ...c })),
		foundations: state.foundations.map(p => p.map(c => ({ ...c }))),
		tableau: state.tableau.map(p => p.map(c => ({ ...c }))),
		score: state.score,
		moves: state.moves,
	};
}

function pushHistory(state: SolitaireState): void {
	state.history.push(clonePiles(state));
	if (state.history.length > 200) {
		state.history.shift();
	}
}

export function dealGame({
	drawCount = 1,
	deck = null,
	rng = Math.random,
}: {
	drawCount?: 1 | 3;
	deck?: readonly Card[] | null;
	rng?: () => number;
} = {}): SolitaireState {
	const cards = deck ? deck.map(c => ({ ...c, faceUp: false })) : shuffleDeck(createDeck(), rng);
	const tableau: Card[][] = Array.from({ length: 7 }, () => []);
	let cursor = 0;
	for (let col = 0; col < 7; col += 1) {
		for (let row = 0; row <= col; row += 1) {
			const card = cards[cursor];
			cursor += 1;
			card.faceUp = row === col;
			tableau[col].push(card);
		}
	}
	const stock = cards.slice(cursor).map(c => ({ ...c, faceUp: false }));
	return {
		drawCount: drawCount === 3 ? 3 : 1,
		stock,
		waste: [],
		foundations: [[], [], [], []],
		tableau,
		score: 0,
		moves: 0,
		history: [],
	};
}

export function canPlaceOnFoundation(card: Pick<Card, 'suit' | 'rank' | 'faceUp'> | null | undefined, pile: readonly Pick<Card, 'suit' | 'rank' | 'faceUp'>[]): boolean {
	if (!card || !card.faceUp) return false;
	if (pile.length === 0) return card.rank === 1;
	const top = pile[pile.length - 1];
	return top.suit === card.suit && card.rank === top.rank + 1;
}

export function canPlaceOnTableau(card: Pick<Card, 'suit' | 'rank' | 'faceUp'> | null | undefined, pile: readonly Pick<Card, 'suit' | 'rank' | 'faceUp'>[]): boolean {
	if (!card || !card.faceUp) return false;
	if (pile.length === 0) return card.rank === 13;
	const top = pile[pile.length - 1];
	return top.faceUp && suitColor(top.suit) !== suitColor(card.suit) && card.rank === top.rank - 1;
}

export function drawFromStock(state: SolitaireState): boolean {
	if (state.stock.length === 0 && state.waste.length === 0) {
		return false;
	}
	pushHistory(state);
	if (state.stock.length > 0) {
		const count = Math.min(state.drawCount, state.stock.length);
		for (let i = 0; i < count; i += 1) {
			const card = state.stock.pop()!;
			card.faceUp = true;
			state.waste.push(card);
		}
	} else {
		while (state.waste.length > 0) {
			const card = state.waste.pop()!;
			card.faceUp = false;
			state.stock.push(card);
		}
		if (state.drawCount === 1) {
			state.score = Math.max(0, state.score - 20);
		}
	}
	state.moves += 1;
	return true;
}

function peekSourceCards(state: SolitaireState, from: CardSource | null | undefined): Card[] | null {
	if (!from) return null;
	if (from.zone === 'waste') {
		if (state.waste.length === 0) return null;
		return [state.waste[state.waste.length - 1]];
	}
	if (from.zone === 'foundation') {
		const pile = state.foundations[from.pile ?? -1];
		if (!pile || pile.length === 0) return null;
		return [pile[pile.length - 1]];
	}
	if (from.zone === 'tableau') {
		const pile = state.tableau[from.pile ?? -1];
		if (!pile || pile.length === 0) return null;
		const idx = typeof from.index === 'number' ? from.index : pile.length - 1;
		if (idx < 0 || idx >= pile.length || !pile[idx].faceUp) return null;
		return pile.slice(idx);
	}
	return null;
}

export function moveCards(state: SolitaireState, from: CardSource, to: CardTarget): boolean {
	if (from.zone === to.zone && from.pile === to.pile) return false;

	const moving = peekSourceCards(state, from);
	if (!moving || moving.length === 0) return false;

	const lead = moving[0];
	if (to.zone === 'foundation') {
		if (moving.length !== 1) return false;
		const target = state.foundations[to.pile];
		if (!target || !canPlaceOnFoundation(lead, target)) return false;
	} else {
		const target = state.tableau[to.pile];
		if (!target || !canPlaceOnTableau(lead, target)) return false;
	}

	pushHistory(state);

	let extracted: Card[];
	let flippedTableauCard = false;
	if (from.zone === 'waste') {
		extracted = [state.waste.pop()!];
	} else if (from.zone === 'foundation') {
		extracted = [state.foundations[from.pile!].pop()!];
	} else {
		const srcPile = state.tableau[from.pile!];
		const idx = typeof from.index === 'number' ? from.index : srcPile.length - 1;
		extracted = srcPile.splice(idx);
		if (srcPile.length > 0 && !srcPile[srcPile.length - 1].faceUp) {
			srcPile[srcPile.length - 1].faceUp = true;
			flippedTableauCard = true;
		}
	}

	if (to.zone === 'foundation') {
		state.foundations[to.pile].push(extracted[0]);
		if (from.zone === 'waste' || from.zone === 'tableau') {
			state.score += 10;
		}
	} else {
		state.tableau[to.pile].push(...extracted);
		if (from.zone === 'waste') {
			state.score += 5;
		} else if (from.zone === 'foundation') {
			state.score = Math.max(0, state.score - 15);
		}
	}

	if (flippedTableauCard) {
		state.score += 5;
	}
	state.moves += 1;
	return true;
}

export function autoMoveToFoundation(state: SolitaireState, from: CardSource): boolean {
	const moving = peekSourceCards(state, from);
	if (!moving || moving.length !== 1) return false;
	const card = moving[0];
	for (let f = 0; f < 4; f += 1) {
		if (canPlaceOnFoundation(card, state.foundations[f])) {
			return moveCards(state, from, { zone: 'foundation', pile: f });
		}
	}
	return false;
}

export function isWon(state: SolitaireState): boolean {
	return state.foundations.every(f => f.length === 13);
}

export function canAutoComplete(state: SolitaireState): boolean {
	if (isWon(state)) return false;
	if (state.stock.length > 0 || state.waste.length > 0) return false;
	return state.tableau.every(pile => pile.every(card => card.faceUp));
}

export function stepAutoComplete(state: SolitaireState): boolean {
	let bestPile = -1;
	let bestRank = 99;
	let bestFoundation = -1;

	for (let p = 0; p < 7; p += 1) {
		const pile = state.tableau[p];
		if (pile.length === 0) continue;
		const top = pile[pile.length - 1];
		if (!top.faceUp) continue;
		for (let f = 0; f < 4; f += 1) {
			if (canPlaceOnFoundation(top, state.foundations[f]) && top.rank < bestRank) {
				bestRank = top.rank;
				bestPile = p;
				bestFoundation = f;
			}
		}
	}

	if (bestPile === -1) return false;
	return moveCards(
		state,
		{ zone: 'tableau', pile: bestPile, index: state.tableau[bestPile].length - 1 },
		{ zone: 'foundation', pile: bestFoundation },
	);
}

export function undoMove(state: SolitaireState): boolean {
	if (state.history.length === 0) return false;
	const prev = state.history.pop()!;
	state.stock = prev.stock;
	state.waste = prev.waste;
	state.foundations = prev.foundations;
	state.tableau = prev.tableau;
	state.score = prev.score;
	state.moves = prev.moves;
	return true;
}

function formatClock(sec: number): string {
	const m = Math.floor(sec / 60);
	const s = sec % 60;
	return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function createCardElement(card: Pick<Card, 'faceUp'> & Partial<Pick<Card, 'suit' | 'rank'>>, isSelected: boolean): HTMLDivElement {
	const el = document.createElement('div');
	el.className = 'sol-card';
	el.dataset.face = card.faceUp ? 'up' : 'down';
	if (card.faceUp && card.suit && card.rank) {
		el.dataset.color = suitColor(card.suit);
		if (isSelected) el.dataset.selected = 'true';

		const top = document.createElement('div');
		top.className = 'sol-corner sol-corner-top';
		top.textContent = `${rankLabel(card.rank)}${suitSymbol(card.suit)}`;

		const center = document.createElement('div');
		center.className = 'sol-center';
		center.textContent = card.rank >= 11 ? rankLabel(card.rank) : suitSymbol(card.suit);

		const bot = document.createElement('div');
		bot.className = 'sol-corner sol-corner-bot';
		bot.textContent = `${rankLabel(card.rank)}${suitSymbol(card.suit)}`;

		el.append(top, center, bot);
	}
	return el;
}

interface Selection {
	zone: 'waste' | 'foundation' | 'tableau';
	pile: number;
	index: number;
}

export function mount(container: HTMLElement, api: GameMountApi): GameHandle {
	const ac = new AbortController();
	const signal = api.signal ? AbortSignal.any([ac.signal, api.signal]) : ac.signal;

	let drawCount: 1 | 3 = 1;
	let state = dealGame({ drawCount });
	let selected: Selection | null = null;
	let elapsed = 0;
	let timerId = 0;
	let autoTimer = 0;
	let cascadeRaf = 0;
	let cascadeActive = false;
	let suppressClickUntil = 0;
	let cascadeTick: (() => void) | null = null;
	let activeDragCleanup: (() => void) | null = null;
	let renderAc = new AbortController();

	const menubar = document.createElement('div');
	menubar.className = 'w95-menubar';
	menubar.setAttribute('role', 'toolbar');
	menubar.setAttribute('aria-label', 'Управление Косынкой');

	const dealBtn = document.createElement('button');
	dealBtn.type = 'button';
	dealBtn.className = 'w95-menu-btn';
	dealBtn.textContent = 'Новая раздача';

	const undoBtn = document.createElement('button');
	undoBtn.type = 'button';
	undoBtn.className = 'w95-menu-btn';
	undoBtn.textContent = 'Отмена';

	const draw1Btn = document.createElement('button');
	draw1Btn.type = 'button';
	draw1Btn.className = 'w95-menu-btn';
	draw1Btn.textContent = 'По 1';
	draw1Btn.setAttribute('aria-pressed', 'true');

	const draw3Btn = document.createElement('button');
	draw3Btn.type = 'button';
	draw3Btn.className = 'w95-menu-btn';
	draw3Btn.textContent = 'По 3';
	draw3Btn.setAttribute('aria-pressed', 'false');

	const autoBtn = document.createElement('button');
	autoBtn.type = 'button';
	autoBtn.className = 'w95-menu-btn';
	autoBtn.textContent = 'Автосбор';
	autoBtn.hidden = true;

	menubar.append(dealBtn, undoBtn, draw1Btn, draw3Btn, autoBtn);

	const tableWrap = document.createElement('div');
	tableWrap.className = 'w95-pane sol-table-wrap';
	tableWrap.addEventListener('selectstart', event => event.preventDefault(), { signal });
	tableWrap.addEventListener('dragstart', event => event.preventDefault(), { signal });

	const tableEl = document.createElement('div');
	tableEl.className = 'sol-table';

	const topRow = document.createElement('div');
	topRow.className = 'sol-top-row';

	const stockSlot = document.createElement('button');
	stockSlot.type = 'button';
	stockSlot.className = 'sol-slot sol-stock';
	stockSlot.setAttribute('aria-label', 'Взять из колоды');

	const wasteSlot = document.createElement('div');
	wasteSlot.className = 'sol-slot sol-waste';

	const spacer = document.createElement('div');
	spacer.className = 'sol-spacer';

	const foundationSlots = Array.from({ length: 4 }, (_, idx) => {
		const slot = document.createElement('div');
		slot.className = 'sol-slot sol-foundation';
		slot.dataset.dropZone = 'foundation';
		slot.dataset.pile = String(idx);
		slot.setAttribute('aria-label', `Дом ${idx + 1}`);
		return slot;
	});

	topRow.append(stockSlot, wasteSlot, spacer, ...foundationSlots);

	const tableauRow = document.createElement('div');
	tableauRow.className = 'sol-tableau-row';
	const tableauSlots = Array.from({ length: 7 }, (_, idx) => {
		const col = document.createElement('div');
		col.className = 'sol-tableau-col';
		col.dataset.dropZone = 'tableau';
		col.dataset.pile = String(idx);
		col.setAttribute('aria-label', `Столбец ${idx + 1}`);
		return col;
	});
	tableauRow.append(...tableauSlots);

	const winCanvas = document.createElement('canvas');
	winCanvas.className = 'sol-win-canvas';
	winCanvas.hidden = true;

	const winBanner = document.createElement('div');
	winBanner.className = 'sol-win-banner';
	winBanner.hidden = true;
	const winMsg = document.createElement('p');
	winMsg.textContent = 'Пасьянс собран!';
	const winAgainBtn = document.createElement('button');
	winAgainBtn.type = 'button';
	winAgainBtn.className = 'w95-btn w95-btn-primary';
	winAgainBtn.textContent = 'Раздать заново';
	winBanner.append(winMsg, winAgainBtn);

	tableEl.append(topRow, tableauRow);
	tableWrap.append(tableEl, winCanvas, winBanner);
	container.append(menubar, tableWrap);

	const stopTimers = (): void => {
		if (timerId) {
			window.clearInterval(timerId);
			timerId = 0;
		}
		if (autoTimer) {
			window.clearInterval(autoTimer);
			autoTimer = 0;
		}
	};

	const stopCascade = (): void => {
		cascadeActive = false;
		cascadeTick = null;
		if (cascadeRaf) {
			window.cancelAnimationFrame(cascadeRaf);
			cascadeRaf = 0;
		}
		winCanvas.hidden = true;
		winBanner.hidden = true;
	};

	const updateStatus = (): void => {
		const modeLabel = drawCount === 3 ? 'По 3' : 'По 1';
		api.setStatus(`Очки: ${state.score} · Ходы: ${state.moves} · Время: ${formatClock(elapsed)} · ${modeLabel}`);
	};

	const ensureTimer = (): void => {
		if (timerId || isWon(state) || !api.isVisible() || state.moves === 0) return;
		timerId = window.setInterval(() => {
			if (!api.isVisible() || isWon(state)) {
				if (timerId) {
					window.clearInterval(timerId);
					timerId = 0;
				}
				return;
			}
			elapsed += 1;
			updateStatus();
		}, 1000);
	};

	const startVictoryCascade = (): void => {
		stopTimers();
		winBanner.hidden = false;
		api.announce(`Косынка собрана! Очки: ${state.score}`);

		if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
			return;
		}

		const rect = tableWrap.getBoundingClientRect();
		const cw = Math.max(320, Math.floor(rect.width));
		const ch = Math.max(240, Math.floor(rect.height));
		winCanvas.width = cw;
		winCanvas.height = ch;
		winCanvas.hidden = false;
		const ctx = winCanvas.getContext('2d');
		if (!ctx) return;

		const queue: { suit: Suit; rank: number; slot: number }[] = [];
		for (let rank = 13; rank >= 1; rank -= 1) {
			for (let f = 0; f < 4; f += 1) {
				const suit = state.foundations[f][0]?.suit ?? SUITS[f];
				queue.push({ suit, rank, slot: f });
			}
		}

		const cardW = 66;
		const cardH = 92;
		type FlyingCard = { suit: Suit; rank: number; slot: number; x: number; y: number; vx: number; vy: number };
		let activeCard: FlyingCard | null = null;
		cascadeActive = true;

		const spawnNext = (): FlyingCard | null => {
			const item = queue.shift();
			if (!item) return null;
			const startX = Math.max(20, cw - (4 - item.slot) * (cardW + 14));
			return {
				...item,
				x: startX,
				y: 14,
				vx: (Math.random() > 0.5 ? 1 : -1) * (2.6 + Math.random() * 3.2),
				vy: -(1.5 + Math.random() * 3.5),
			};
		};

		const drawStamp = (c: FlyingCard): void => {
			ctx.fillStyle = '#ffffff';
			ctx.strokeStyle = '#0a0a0a';
			ctx.lineWidth = 1.5;
			ctx.fillRect(c.x, c.y, cardW, cardH);
			ctx.strokeRect(c.x, c.y, cardW, cardH);
			ctx.fillStyle = suitColor(c.suit) === 'red' ? '#c81414' : '#0a0a0a';
			ctx.font = 'bold 14px monospace';
			ctx.fillText(`${rankLabel(c.rank)}${suitSymbol(c.suit)}`, c.x + 6, c.y + 18);
			ctx.font = '26px serif';
			ctx.fillText(suitSymbol(c.suit), c.x + 22, c.y + 58);
		};

		const tick = (): void => {
			if (!cascadeActive || !api.isVisible()) {
				cascadeRaf = 0;
				return;
			}
			if (!activeCard) {
				activeCard = spawnNext();
				if (!activeCard) {
					cascadeActive = false;
					cascadeTick = null;
					cascadeRaf = 0;
					return;
				}
			}
			activeCard.x += activeCard.vx;
			activeCard.vy += 0.55;
			activeCard.y += activeCard.vy;
			if (activeCard.y + cardH >= ch) {
				activeCard.y = ch - cardH;
				activeCard.vy = -Math.abs(activeCard.vy) * 0.82;
			}
			drawStamp(activeCard);
			if (activeCard.x + cardW < 0 || activeCard.x > cw) {
				activeCard = null;
			}
			cascadeRaf = window.requestAnimationFrame(tick);
		};

		cascadeTick = tick;
		cascadeRaf = window.requestAnimationFrame(tick);
	};

	const isSameSelection = (a: Selection | null, b: Selection | null): boolean =>
		Boolean(a && b && a.zone === b.zone && a.pile === b.pile && a.index === b.index);

	const syncSelection = (): void => {
		for (const el of tableEl.querySelectorAll<HTMLElement>('.sol-card[data-face="up"]')) {
			const z = el.dataset.zone;
			const p = Number(el.dataset.pile);
			const i = Number(el.dataset.index);
			const active =
				selected !== null &&
				selected.zone === z &&
				selected.pile === p &&
				(z === 'tableau' ? i >= selected.index : i === selected.index);
			if (active) el.dataset.selected = 'true';
			else delete el.dataset.selected;
		}
	};

	const afterStateChange = (): void => {
		ensureTimer();
		render();
		if (isWon(state) && !cascadeActive) {
			startVictoryCascade();
		}
	};

	const attachDragHandlers = (cardEl: HTMLDivElement, from: Selection, cardSignal: AbortSignal): void => {
		cardEl.addEventListener('mousedown', event => {
			if (event.button === 0) event.preventDefault();
		}, { signal: cardSignal });

		cardEl.addEventListener('pointerdown', event => {
			if (event.button !== 0 || isWon(state)) return;
			const moving = peekSourceCards(state, from);
			if (!moving || moving.length === 0) return;

			activeDragCleanup?.();

			const dragAc = new AbortController();
			const dragSignal = AbortSignal.any([dragAc.signal, signal]);
			const startX = event.clientX;
			const startY = event.clientY;
			const pointerId = event.pointerId;
			const cardRect = cardEl.getBoundingClientRect();
			const offsetX = startX - cardRect.left;
			const offsetY = startY - cardRect.top;
			let ghost: HTMLDivElement | null = null;
			let dragging = false;

			try {
				cardEl.setPointerCapture?.(pointerId);
			} catch {
				/* Synthetic pointer events may have no active pointer id. */
			}

			const onMove = (moveEvent: PointerEvent): void => {
				const dx = moveEvent.clientX - startX;
				const dy = moveEvent.clientY - startY;
				if (!dragging && Math.hypot(dx, dy) < 6) return;

				if (!dragging) {
					dragging = true;
					selected = null;
					document.body.dataset.dragging = 'true';
					window.addEventListener('selectstart', e => e.preventDefault(), { signal: dragSignal });
					window.getSelection?.()?.removeAllRanges();
					cardEl.dataset.dragging = 'true';
					ghost = document.createElement('div');
					ghost.className = 'sol-drag-ghost';
					moving.forEach((c, idx) => {
						const clone = createCardElement(c, false);
						clone.style.top = `${idx * 22}px`;
						ghost!.appendChild(clone);
					});
					document.body.appendChild(ghost);
				}

				if (ghost) {
					ghost.style.left = `${Math.round(moveEvent.clientX - offsetX)}px`;
					ghost.style.top = `${Math.round(moveEvent.clientY - offsetY)}px`;
				}
			};

			const cleanup = (): void => {
				if (activeDragCleanup === cleanup) activeDragCleanup = null;
				dragAc.abort();
				if (cardEl.hasPointerCapture?.(pointerId)) {
					try {
						cardEl.releasePointerCapture(pointerId);
					} catch {
						/* Capture may already have been released. */
					}
				}
				delete document.body.dataset.dragging;
				delete cardEl.dataset.dragging;
				if (ghost) {
					ghost.remove();
					ghost = null;
				}
			};

			const onUp = (upEvent: PointerEvent): void => {
				cleanup();
				if (!dragging) return;
				suppressClickUntil = performance.now() + 80;
				const hits = document.elementsFromPoint(upEvent.clientX, upEvent.clientY);
				const targetEl = hits.find((el): el is HTMLElement => el instanceof HTMLElement && Boolean(el.dataset.dropZone));
				if (targetEl) {
					const zone = targetEl.dataset.dropZone === 'foundation' ? 'foundation' : 'tableau';
					const to: CardTarget = { zone, pile: Number(targetEl.dataset.pile) };
					if (moveCards(state, from, to)) {
						afterStateChange();
					}
				}
			};

			activeDragCleanup = cleanup;
			window.addEventListener('pointermove', onMove, { signal: dragSignal });
			window.addEventListener('pointerup', onUp, { signal: dragSignal });
			window.addEventListener('pointercancel', cleanup, { signal: dragSignal });
			window.addEventListener('blur', cleanup, { signal: dragSignal });
		}, { signal: cardSignal });
	};

	const render = (): void => {
		renderAc.abort();
		renderAc = new AbortController();
		const renderSignal = AbortSignal.any([renderAc.signal, signal]);

		undoBtn.disabled = state.history.length === 0;
		autoBtn.hidden = !canAutoComplete(state);

		stockSlot.textContent = '';
		if (state.stock.length > 0) {
			const back = createCardElement({ faceUp: false }, false);
			stockSlot.appendChild(back);
			stockSlot.title = `В колоде: ${state.stock.length}`;
		} else {
			const recycle = document.createElement('span');
			recycle.className = 'sol-empty-glyph';
			recycle.textContent = '↻';
			stockSlot.appendChild(recycle);
			stockSlot.title = 'Вернуть сброс в колоду';
		}

		wasteSlot.textContent = '';
		const visibleWaste = state.waste.slice(-Math.min(drawCount, state.waste.length));
		visibleWaste.forEach((card, idx) => {
			const isTop = idx === visibleWaste.length - 1;
			const from: Selection = { zone: 'waste', pile: 0, index: state.waste.length - 1 };
			const cardEl = createCardElement(card, isTop && isSameSelection(selected, from));
			cardEl.classList.add('sol-waste-card');
			cardEl.style.left = `${idx * 16}px`;
			if (isTop) {
				cardEl.dataset.zone = 'waste';
				cardEl.dataset.pile = '0';
				cardEl.dataset.index = String(from.index);
				cardEl.addEventListener('click', event => {
					event.stopPropagation();
					if (performance.now() < suppressClickUntil) return;
					selected = isSameSelection(selected, from) ? null : from;
					syncSelection();
				}, { signal: renderSignal });
				cardEl.addEventListener('dblclick', event => {
					event.stopPropagation();
					selected = null;
					if (autoMoveToFoundation(state, from)) afterStateChange();
					else syncSelection();
				}, { signal: renderSignal });
				attachDragHandlers(cardEl, from, renderSignal);
			}
			wasteSlot.appendChild(cardEl);
		});

		foundationSlots.forEach((slot, fIdx) => {
			slot.textContent = '';
			const pile = state.foundations[fIdx];
			if (pile.length === 0) {
				const hint = document.createElement('span');
				hint.className = 'sol-empty-glyph';
				hint.textContent = 'A';
				slot.appendChild(hint);
			} else {
				const top = pile[pile.length - 1];
				const from: Selection = { zone: 'foundation', pile: fIdx, index: pile.length - 1 };
				const cardEl = createCardElement(top, isSameSelection(selected, from));
				cardEl.dataset.zone = 'foundation';
				cardEl.dataset.pile = String(fIdx);
				cardEl.dataset.index = String(from.index);
				attachDragHandlers(cardEl, from, renderSignal);
				slot.appendChild(cardEl);
			}
		});

		tableauSlots.forEach((colEl, pIdx) => {
			colEl.textContent = '';
			const pile = state.tableau[pIdx];
			let y = 0;
			if (pile.length === 0) {
				const slotMark = document.createElement('div');
				slotMark.className = 'sol-slot sol-tableau-empty';
				slotMark.textContent = 'K';
				colEl.appendChild(slotMark);
				colEl.style.minHeight = '104px';
				return;
			}
			pile.forEach((card, cIdx) => {
				const from: Selection = { zone: 'tableau', pile: pIdx, index: cIdx };
				const selActive =
					selected !== null &&
					selected.zone === 'tableau' &&
					selected.pile === pIdx &&
					cIdx >= selected.index;
				const cardEl = createCardElement(card, selActive);
				cardEl.classList.add('sol-tableau-card');
				cardEl.style.top = `${y}px`;

				if (card.faceUp) {
					cardEl.dataset.zone = 'tableau';
					cardEl.dataset.pile = String(pIdx);
					cardEl.dataset.index = String(cIdx);
					cardEl.addEventListener('click', event => {
						event.stopPropagation();
						if (performance.now() < suppressClickUntil) return;
						if (selected) {
							if (isSameSelection(selected, from)) {
								selected = null;
								syncSelection();
								return;
							}
							if (moveCards(state, selected, { zone: 'tableau', pile: pIdx })) {
								selected = null;
								afterStateChange();
								return;
							}
						}
						selected = from;
						syncSelection();
					}, { signal: renderSignal });
					if (cIdx === pile.length - 1) {
						cardEl.addEventListener('dblclick', event => {
							event.stopPropagation();
							selected = null;
							if (autoMoveToFoundation(state, from)) afterStateChange();
							else syncSelection();
						}, { signal: renderSignal });
					}
					attachDragHandlers(cardEl, from, renderSignal);
				}

				colEl.appendChild(cardEl);
				y += card.faceUp ? 22 : 11;
			});
			colEl.style.minHeight = `${y + 84}px`;
		});

		updateStatus();
	};

	const startNewDeal = (nextDrawCount?: 1 | 3): void => {
		stopTimers();
		stopCascade();
		drawCount = nextDrawCount ?? drawCount;
		draw1Btn.setAttribute('aria-pressed', drawCount === 1 ? 'true' : 'false');
		draw3Btn.setAttribute('aria-pressed', drawCount === 3 ? 'true' : 'false');
		state = dealGame({ drawCount });
		selected = null;
		elapsed = 0;
		render();
	};

	stockSlot.addEventListener('click', () => {
		if (isWon(state)) return;
		selected = null;
		if (drawFromStock(state)) {
			afterStateChange();
		}
	}, { signal });

	foundationSlots.forEach((slot, fIdx) => {
		slot.addEventListener('click', () => {
			if (selected && moveCards(state, selected, { zone: 'foundation', pile: fIdx })) {
				selected = null;
				afterStateChange();
				return;
			}
			const pile = state.foundations[fIdx];
			if (pile.length > 0) {
				const from: Selection = { zone: 'foundation', pile: fIdx, index: pile.length - 1 };
				selected = isSameSelection(selected, from) ? null : from;
				syncSelection();
			}
		}, { signal });
	});

	tableauSlots.forEach((colEl, pIdx) => {
		colEl.addEventListener('click', () => {
			if (!selected) return;
			if (moveCards(state, selected, { zone: 'tableau', pile: pIdx })) {
				selected = null;
				afterStateChange();
			} else {
				selected = null;
				syncSelection();
			}
		}, { signal });
	});

	dealBtn.addEventListener('click', () => startNewDeal(drawCount), { signal });
	winAgainBtn.addEventListener('click', () => startNewDeal(drawCount), { signal });
	winCanvas.addEventListener('click', () => stopCascade(), { signal });
	draw1Btn.addEventListener('click', () => startNewDeal(1), { signal });
	draw3Btn.addEventListener('click', () => startNewDeal(3), { signal });

	undoBtn.addEventListener('click', () => {
		if (undoMove(state)) {
			selected = null;
			render();
		}
	}, { signal });

	autoBtn.addEventListener('click', () => {
		if (autoTimer || !canAutoComplete(state)) return;
		selected = null;
		autoTimer = window.setInterval(() => {
			if (!stepAutoComplete(state)) {
				window.clearInterval(autoTimer);
				autoTimer = 0;
			}
			afterStateChange();
		}, 70);
	}, { signal });

	const unsubVisibility = api.onVisibilityChange(visible => {
		if (!visible) {
			activeDragCleanup?.();
			stopTimers();
			if (cascadeRaf) {
				window.cancelAnimationFrame(cascadeRaf);
				cascadeRaf = 0;
			}
		} else if (cascadeActive && cascadeTick && !cascadeRaf) {
			cascadeRaf = window.requestAnimationFrame(cascadeTick);
		} else if (state.moves > 0 && !isWon(state)) {
			ensureTimer();
		}
	});

	const dispose = (): void => {
		activeDragCleanup?.();
		renderAc.abort();
		stopTimers();
		stopCascade();
		unsubVisibility();
		ac.abort();
		container.textContent = '';
	};

	signal.addEventListener('abort', () => {
		activeDragCleanup?.();
		renderAc.abort();
		stopTimers();
		stopCascade();
		unsubVisibility();
	}, { once: true });

	render();
	return { dispose };
}
