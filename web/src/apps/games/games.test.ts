import { describe, expect, it } from 'vitest';
import * as mine from './minesweeper';
import * as sol from './solitaire';
import * as ski from './skifree';

function createCustomMineBoard(rows: number, cols: number, mineIndices: readonly number[]): ReturnType<typeof mine.createGame> {
	const cells = Array.from({ length: rows * cols }, () => ({
		mine: false,
		adjacent: 0,
		state: 'hidden' as const,
	}));
	let placed = 0;
	for (const idx of mineIndices) {
		if (idx >= 0 && idx < cells.length && !cells[idx].mine) {
			cells[idx].mine = true;
			placed += 1;
		}
	}
	for (let i = 0; i < cells.length; i += 1) {
		if (cells[i].mine) {
			cells[i].adjacent = -1;
			continue;
		}
		const r = Math.floor(i / cols);
		const c = i % cols;
		let count = 0;
		for (let dr = -1; dr <= 1; dr += 1) {
			for (let dc = -1; dc <= 1; dc += 1) {
				if (dr === 0 && dc === 0) continue;
				const nr = r + dr;
				const nc = c + dc;
				if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && cells[nr * cols + nc].mine) {
					count += 1;
				}
			}
		}
		cells[i].adjacent = count;
	}
	return {
		difficulty: 'beginner',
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
}

describe('Minesweeper engine', () => {
	const difficultyCases: { name: string; key: mine.DifficultyKey; rows: number; cols: number; mines: number }[] = [
		{ name: 'beginner board is 9x9 with 10 mines', key: 'beginner', rows: 9, cols: 9, mines: 10 },
		{ name: 'intermediate board is 16x16 with 40 mines', key: 'intermediate', rows: 16, cols: 16, mines: 40 },
		{ name: 'expert board is 16x30 with 99 mines', key: 'expert', rows: 16, cols: 30, mines: 99 },
	];

	for (const tc of difficultyCases) {
		it(tc.name, () => {
			const state = mine.createGame(tc.key);
			expect(state.rows).toBe(tc.rows);
			expect(state.cols).toBe(tc.cols);
			expect(state.mines).toBe(tc.mines);
			expect(state.cells.length).toBe(tc.rows * tc.cols);
			expect(state.status).toBe('ready');
		});
	}

	const counterCases = [
		{ name: 'zero pads to 000', value: 0, want: '000' },
		{ name: 'ten pads to 010', value: 10, want: '010' },
		{ name: 'max three-digit value stays 999', value: 999, want: '999' },
		{ name: 'values above 999 clamp to 999', value: 1450, want: '999' },
		{ name: 'negative one formats as -01', value: -1, want: '-01' },
		{ name: 'negative twelve formats as -12', value: -12, want: '-12' },
		{ name: 'values below -99 clamp to -99', value: -250, want: '-99' },
	];

	for (const tc of counterCases) {
		it(tc.name, () => {
			expect(mine.formatCounter(tc.value)).toBe(tc.want);
		});
	}

	const firstClickCases = [
		{ name: 'top-left first click is always safe', safeIndex: 0 },
		{ name: 'center first click is always safe', safeIndex: 40 },
		{ name: 'bottom-right first click is always safe', safeIndex: 80 },
	];

	for (const tc of firstClickCases) {
		it(tc.name, () => {
			const state = mine.createGame('beginner');
			mine.revealCell(state, tc.safeIndex, () => 0.17);
			const mineCount = state.cells.filter(c => c.mine).length;
			expect(mineCount).toBe(10);
			expect(state.cells[tc.safeIndex].mine).toBe(false);
			expect(state.cells[tc.safeIndex].state).toBe('revealed');
			expect(state.status).toBe('playing');
		});
	}

	it('flood-fills zero region and wins when only mine remains', () => {
		const state = createCustomMineBoard(3, 3, [8]);
		mine.revealCell(state, 0);
		expect(state.status).toBe('won');
		expect(state.revealed).toBe(8);
		expect(state.cells[8].state).toBe('flagged');
		expect(state.flags).toBe(1);
	});

	it('revealing numbered cell stops flood-fill at that cell', () => {
		const state = createCustomMineBoard(3, 3, [8]);
		mine.revealCell(state, 4);
		expect(state.status).toBe('playing');
		expect(state.revealed).toBe(1);
		expect(state.cells[4].adjacent).toBe(1);
	});

	it('cycles flags hidden -> flagged -> question -> hidden and blocks reveal while flagged', () => {
		const state = createCustomMineBoard(3, 3, [8]);
		mine.toggleFlag(state, 4);
		expect(state.cells[4].state).toBe('flagged');
		expect(state.flags).toBe(1);

		const res = mine.revealCell(state, 4);
		expect(res.changed).toBe(false);
		expect(state.cells[4].state).toBe('flagged');

		mine.toggleFlag(state, 4);
		expect(state.cells[4].state).toBe('question');
		expect(state.flags).toBe(0);

		mine.toggleFlag(state, 4);
		expect(state.cells[4].state).toBe('hidden');
		expect(state.flags).toBe(0);
	});

	it('chord reveals safe neighbors when adjacent flags match count', () => {
		const state = createCustomMineBoard(3, 3, [8]);
		mine.revealCell(state, 4);
		mine.toggleFlag(state, 8);
		mine.chordCell(state, 4);
		expect(state.status).toBe('won');
		expect(state.revealed).toBe(8);
	});

	it('chord with misplaced flag detonates adjacent mine', () => {
		const state = createCustomMineBoard(3, 3, [8]);
		mine.revealCell(state, 4);
		mine.toggleFlag(state, 7);
		mine.chordCell(state, 4);
		expect(state.status).toBe('lost');
		expect(state.explodedIndex).toBe(8);
	});

	it('clicking mine ends game and locks board', () => {
		const state = createCustomMineBoard(3, 3, [8]);
		mine.revealCell(state, 8);
		expect(state.status).toBe('lost');
		expect(state.explodedIndex).toBe(8);
		const after = mine.revealCell(state, 0);
		expect(after.changed).toBe(false);
	});
});

describe('Solitaire engine', () => {
	it('creates a 52-card unique deck and deals standard Klondike layout', () => {
		const deck = sol.createDeck();
		expect(deck.length).toBe(52);
		expect(new Set(deck.map(c => c.id)).size).toBe(52);

		const state = sol.dealGame({ drawCount: 1, deck });
		expect(state.tableau.map(p => p.length)).toEqual([1, 2, 3, 4, 5, 6, 7]);
		expect(state.stock.length).toBe(24);
		expect(state.waste.length).toBe(0);
		expect(state.foundations.length).toBe(4);
		for (const pile of state.tableau) {
			expect(pile[pile.length - 1].faceUp).toBe(true);
			for (let i = 0; i < pile.length - 1; i += 1) {
				expect(pile[i].faceUp).toBe(false);
			}
		}
	});

	const foundationCases: { name: string; card: sol.Card; pile: sol.Card[]; want: boolean }[] = [
		{ name: 'Ace fits empty foundation', card: { suit: 'spades', rank: 1, faceUp: true, id: 'spades-1' }, pile: [], want: true },
		{ name: 'Two does not fit empty foundation', card: { suit: 'spades', rank: 2, faceUp: true, id: 'spades-2' }, pile: [], want: false },
		{ name: 'Two of same suit fits on Ace', card: { suit: 'spades', rank: 2, faceUp: true, id: 'spades-2' }, pile: [{ suit: 'spades', rank: 1, faceUp: true, id: 'spades-1' }], want: true },
		{ name: 'Two of different suit is rejected', card: { suit: 'hearts', rank: 2, faceUp: true, id: 'hearts-2' }, pile: [{ suit: 'spades', rank: 1, faceUp: true, id: 'spades-1' }], want: false },
		{ name: 'Three skips rank on Ace and is rejected', card: { suit: 'spades', rank: 3, faceUp: true, id: 'spades-3' }, pile: [{ suit: 'spades', rank: 1, faceUp: true, id: 'spades-1' }], want: false },
	];

	for (const tc of foundationCases) {
		it(tc.name, () => {
			expect(sol.canPlaceOnFoundation(tc.card, tc.pile)).toBe(tc.want);
		});
	}

	const tableauCases: { name: string; card: sol.Card; pile: sol.Card[]; want: boolean }[] = [
		{ name: 'King fits empty tableau column', card: { suit: 'hearts', rank: 13, faceUp: true, id: 'hearts-13' }, pile: [], want: true },
		{ name: 'Queen does not fit empty tableau column', card: { suit: 'hearts', rank: 12, faceUp: true, id: 'hearts-12' }, pile: [], want: false },
		{ name: 'Red 6 fits on face-up Black 7', card: { suit: 'hearts', rank: 6, faceUp: true, id: 'hearts-6' }, pile: [{ suit: 'spades', rank: 7, faceUp: true, id: 'spades-7' }], want: true },
		{ name: 'Black 6 is rejected on Black 7', card: { suit: 'clubs', rank: 6, faceUp: true, id: 'clubs-6' }, pile: [{ suit: 'spades', rank: 7, faceUp: true, id: 'spades-7' }], want: false },
		{ name: 'Red 8 is rejected on Black 7', card: { suit: 'diamonds', rank: 8, faceUp: true, id: 'diamonds-8' }, pile: [{ suit: 'spades', rank: 7, faceUp: true, id: 'spades-7' }], want: false },
		{ name: 'Red 6 is rejected on face-down Black 7', card: { suit: 'hearts', rank: 6, faceUp: true, id: 'hearts-6' }, pile: [{ suit: 'spades', rank: 7, faceUp: false, id: 'spades-7' }], want: false },
	];

	for (const tc of tableauCases) {
		it(tc.name, () => {
			expect(sol.canPlaceOnTableau(tc.card, tc.pile)).toBe(tc.want);
		});
	}

	it('draws 3 cards at a time and recycles waste back to stock', () => {
		const state = sol.dealGame({ drawCount: 3, deck: sol.createDeck() });
		expect(sol.drawFromStock(state)).toBe(true);
		expect(state.waste.length).toBe(3);
		expect(state.stock.length).toBe(21);
		while (state.stock.length > 0) {
			sol.drawFromStock(state);
		}
		expect(state.stock.length).toBe(0);
		expect(state.waste.length).toBe(24);
		expect(sol.drawFromStock(state)).toBe(true);
		expect(state.stock.length).toBe(24);
		expect(state.waste.length).toBe(0);
		expect(state.stock.every(c => !c.faceUp)).toBe(true);
	});

	it('moves stacks, scores foundation moves, flips exposed cards, and supports undo', () => {
		const state: sol.SolitaireState = {
			drawCount: 1,
			stock: [],
			waste: [{ suit: 'spades', rank: 1, faceUp: true, id: 'spades-1' }],
			foundations: [[], [], [], []],
			tableau: [
				[
					{ suit: 'clubs', rank: 9, faceUp: false, id: 'clubs-9' },
					{ suit: 'hearts', rank: 6, faceUp: true, id: 'hearts-6' },
					{ suit: 'spades', rank: 5, faceUp: true, id: 'spades-5' },
				],
				[{ suit: 'clubs', rank: 7, faceUp: true, id: 'clubs-7' }],
				[], [], [], [], [],
			],
			score: 0,
			moves: 0,
			history: [],
		};

		expect(sol.moveCards(state, { zone: 'tableau', pile: 0, index: 1 }, { zone: 'tableau', pile: 1 })).toBe(true);
		expect(state.tableau[1].length).toBe(3);
		expect(state.tableau[0][0].faceUp).toBe(true);
		expect(state.score).toBe(5);

		expect(sol.moveCards(state, { zone: 'waste' }, { zone: 'foundation', pile: 0 })).toBe(true);
		expect(state.foundations[0].length).toBe(1);
		expect(state.score).toBe(15);

		expect(sol.undoMove(state)).toBe(true);
		expect(state.foundations[0].length).toBe(0);
		expect(state.waste.length).toBe(1);
		expect(state.score).toBe(5);
	});

	it('auto-completes an all-face-up board to victory', () => {
		const state: sol.SolitaireState = {
			drawCount: 1,
			stock: [],
			waste: [],
			foundations: [[], [], [], []],
			tableau: [
				[{ suit: 'spades', rank: 2, faceUp: true, id: 'spades-2' }, { suit: 'spades', rank: 1, faceUp: true, id: 'spades-1' }],
				[], [], [], [], [], [],
			],
			score: 0,
			moves: 0,
			history: [],
		};
		for (let f = 1; f < 4; f += 1) {
			const suit = sol.SUITS[f];
			for (let r = 1; r <= 13; r += 1) {
				state.foundations[f].push({ suit, rank: r, faceUp: true, id: `${suit}-${r}` });
			}
		}
		for (let r = 13; r >= 3; r -= 1) {
			state.tableau[2].push({ suit: 'spades', rank: r, faceUp: true, id: `spades-${r}` });
		}

		expect(sol.canAutoComplete(state)).toBe(true);
		while (sol.stepAutoComplete(state)) {
			/* Advance until all spades reach foundation. */
		}
		expect(sol.isWon(state)).toBe(true);
	});
});

describe('SkiFree engine', () => {
	const velocityCases: { name: string; dir: ski.SkiDirection; fast: boolean; wantVx: number; wantVy: number }[] = [
		{ name: 'stopped skier has zero velocity', dir: 'stop', fast: false, wantVx: 0, wantVy: 0 },
		{ name: 'straight downhill moves at base speed', dir: 0, fast: false, wantVx: 0, wantVy: 260 },
		{ name: 'diagonal left moves left and down', dir: -1, fast: false, wantVx: -95, wantVy: 210 },
		{ name: 'hard right moves mostly right', dir: 2, fast: false, wantVx: 150, wantVy: 110 },
		{ name: 'fast mode outruns Yeti chase speed', dir: 0, fast: true, wantVx: 0, wantVy: 429 },
	];

	for (const tc of velocityCases) {
		it(tc.name, () => {
			const v = ski.directionVelocity(tc.dir, tc.fast);
			expect(Math.round(v.vx)).toBe(tc.wantVx);
			expect(Math.round(v.vy)).toBe(tc.wantVy);
		});
	}

	it('fast downhill speed exceeds Yeti chase speed while normal speed is slower', () => {
		const normal = ski.directionVelocity(0, false).vy;
		const fast = ski.directionVelocity(0, true).vy;
		expect(normal).toBeLessThan(ski.YETI_SPEED);
		expect(fast).toBeGreaterThan(ski.YETI_SPEED);
	});

	it('launches off ramp for air time and +50 style points', () => {
		const state = ski.createState();
		state.status = 'playing';
		state.dir = 0;
		state.obstacles = [{ kind: 'ramp', x: state.skierX, y: state.skierY + 8, hit: false }];
		ski.stepGame(state, 0.05, () => 0.5);
		expect(state.airTime).toBeGreaterThan(0.5);
		expect(state.style).toBe(50);
	});

	it('crashes into tree on ground but jumps safely over rocks while airborne', () => {
		const ground = ski.createState();
		ground.status = 'playing';
		ground.dir = 0;
		ground.obstacles = [{ kind: 'tree', x: ground.skierX, y: ground.skierY + 6, hit: false }];
		ski.stepGame(ground, 0.05, () => 0.5);
		expect(ground.crashTimer).toBeGreaterThan(0);

		const airborne = ski.createState();
		airborne.status = 'playing';
		airborne.dir = 0;
		airborne.airTime = 0.6;
		airborne.obstacles = [{ kind: 'rock', x: airborne.skierX, y: airborne.skierY + 6, hit: false }];
		ski.stepGame(airborne, 0.05, () => 0.5);
		expect(airborne.crashTimer).toBe(0);
	});

	it('spawns Yeti at 2000m and eats a normal-speed skier', () => {
		const state = ski.createState();
		state.status = 'playing';
		state.dir = 0;
		state.skierY = ski.YETI_TRIGGER_METERS * ski.PIXELS_PER_METER;
		state.obstacles = [];
		ski.stepGame(state, 0.05, () => 0.5);
		expect(state.yeti.active).toBe(true);

		for (let i = 0; i < 120 && state.status === 'playing'; i += 1) {
			state.obstacles = [];
			ski.stepGame(state, 0.05, () => 0.5);
		}
		expect(state.status).toBe('eaten');
	});
});
