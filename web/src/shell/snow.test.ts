import { afterEach, describe, expect, it, vi } from 'vitest';
import { INLINE_THEME_SCRIPT } from '../../../shared/theme-bootstrap';
import { createField, flakeCountForArea, mountSnowCanvas, resizeField, spawnBurst, stepField } from './snow';

function sequenceRng(values: number[]): () => number {
	let idx = 0;
	return () => {
		const val = values[idx % values.length];
		idx += 1;
		return val;
	};
}

describe('Snow engine', () => {
	const areaCases = [
		{ name: 'returns zero for zero width', width: 0, height: 900, want: 0 },
		{ name: 'returns zero for NaN height', width: 1280, height: Number.NaN, want: 0 },
		{ name: 'clamps tiny desktop area to minimum 55 flakes', width: 320, height: 240, want: 55 },
		{ name: 'scales standard 1440x960 desktop to 126 flakes', width: 1440, height: 960, want: 126 },
		{ name: 'clamps ultra-wide 4K viewport to maximum 140 flakes', width: 3840, height: 2160, want: 140 },
	];

	for (const tc of areaCases) {
		it(`flakeCountForArea: ${tc.name}`, () => {
			expect(flakeCountForArea(tc.width, tc.height)).toBe(tc.want);
		});
	}

	it('stepField ignores negative or NaN dt and clamps large frame jumps to 50ms', () => {
		const field = createField(800, 600, sequenceRng([0.5]));
		const first = field.flakes[0];
		const startY = first.y;

		stepField(field, -0.5);
		stepField(field, Number.NaN);
		expect(field.elapsed).toBe(0);
		expect(first.y).toBe(startY);

		stepField(field, 5.0);
		expect(field.elapsed).toBe(0.05);
		expect(first.y).toBe(startY + first.vy * 0.05);
	});

	it('wraps snowflakes horizontally and respawns flakes passing the bottom edge', () => {
		const field = createField(400, 300, sequenceRng([0.2, 0.5, 0.8]));
		field.flakes = [
			{ x: 200, y: 304, layer: 1, size: 3, vy: 40, vx: 0, swayAmp: 0, swayFreq: 0, phase: 0, alpha: 0.8, crystal: false },
			{ x: -10, y: 120, layer: 0, size: 2, vy: 20, vx: -5, swayAmp: 0, swayFreq: 0, phase: 0, alpha: 0.55, crystal: false },
			{ x: 410, y: 120, layer: 0, size: 2, vy: 20, vx: 5, swayAmp: 0, swayFreq: 0, phase: 0, alpha: 0.55, crystal: false },
		];

		stepField(field, 0.05, sequenceRng([0.5, 0.25, 0.5, 0.5, 0.5, 0.5, 0.5]));

		expect(field.flakes[0].y).toBeLessThan(0);
		expect(field.flakes[1].x).toBe(402);
		expect(field.flakes[2].x).toBe(-2);
	});

	it('resizeField scales positions proportionally and adjusts flake count', () => {
		const field = createField(400, 300, sequenceRng([0.5]));
		expect(field.flakes.length).toBe(55);
		field.flakes[0].x = 200;
		field.flakes[0].y = 150;

		resizeField(field, 1600, 1200, sequenceRng([0.5]));
		expect(field.flakes.length).toBe(140);
		expect(field.flakes[0].x).toBe(800);
		expect(field.flakes[0].y).toBe(600);

		resizeField(field, 400, 300, sequenceRng([0.5]));
		expect(field.flakes.length).toBe(55);
		expect(field.flakes[0].x).toBe(200);
		expect(field.flakes[0].y).toBe(150);
	});

	it('spawnBurst caps particle count and expires particles over time', () => {
		const field = createField(800, 600, sequenceRng([0.5]));
		spawnBurst(field, 500, 400, 30, sequenceRng([0.5]));
		spawnBurst(field, 500, 400, 30, sequenceRng([0.5]));
		expect(field.bursts.length).toBe(48);

		const initialY = field.bursts[0].y;
		stepField(field, 0.05);
		expect(field.bursts[0].y).toBeLessThan(initialY);

		for (let i = 0; i < 40; i += 1) {
			stepField(field, 0.05);
		}
		expect(field.bursts.length).toBe(0);
	});
});

describe('mountSnowCanvas', () => {
	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it('runs animation loop when visible, supports burst, and cleans up on dispose', () => {
		let nextRaf = 1;
		const scheduled = new Map<number, FrameRequestCallback>();
		const canceled: number[] = [];
		const signals: AbortSignal[] = [];
		let reduced = false;
		let visibility: DocumentVisibilityState = 'visible';
		let onVisibility: (() => void) | undefined;

		vi.stubGlobal('window', {
			innerWidth: 800,
			innerHeight: 600,
			devicePixelRatio: 1,
			matchMedia: () => ({
				get matches() {
					return reduced;
				},
				addEventListener: (_type: string, _fn: EventListener, opts?: AddEventListenerOptions) => {
					if (opts?.signal) signals.push(opts.signal);
				},
			}),
			requestAnimationFrame: (cb: FrameRequestCallback) => {
				const id = nextRaf++;
				scheduled.set(id, cb);
				return id;
			},
			cancelAnimationFrame: (id: number) => {
				canceled.push(id);
				scheduled.delete(id);
			},
			addEventListener: (_type: string, _fn: EventListener, opts?: AddEventListenerOptions) => {
				if (opts?.signal) signals.push(opts.signal);
			},
		});
		vi.stubGlobal('document', {
			get visibilityState() {
				return visibility;
			},
			addEventListener: (type: string, fn: () => void, opts?: AddEventListenerOptions) => {
				if (type === 'visibilitychange') onVisibility = fn;
				if (opts?.signal) signals.push(opts.signal);
			},
		});

		const fillRect = vi.fn();
		const clearRect = vi.fn();
		const setTransform = vi.fn();
		const canvas = {
			width: 0,
			height: 0,
			getContext: () => ({ fillStyle: '', fillRect, clearRect, setTransform }),
			getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }),
		} as unknown as HTMLCanvasElement;

		const controller = mountSnowCanvas(canvas);
		expect(scheduled.size).toBe(1);
		expect(clearRect).toHaveBeenCalledTimes(1);
		expect(controller.burst(100, 120)).toBe(18);

		const firstTick = scheduled.get(1);
		scheduled.delete(1);
		firstTick?.(16);
		expect(clearRect).toHaveBeenCalledTimes(2);
		expect(scheduled.has(2)).toBe(true);

		visibility = 'hidden';
		onVisibility?.();
		expect(canceled).toContain(2);
		expect(scheduled.size).toBe(0);

		visibility = 'visible';
		onVisibility?.();
		expect(scheduled.has(3)).toBe(true);

		reduced = true;
		expect(controller.burst(100, 120)).toBe(0);

		controller.dispose();
		expect(canceled).toContain(3);
		expect(signals.length).toBe(3);
		expect(signals.every(signal => signal.aborted)).toBe(true);
	});
});

describe('Inline theme and holiday first-paint bootstrap', () => {
	const cases = [
		{ name: 'December 14 defaults to off', pathname: '/', storedTheme: null, storedHoliday: null, date: new Date(2026, 11, 14, 23, 59), wantTheme: 'light', wantHoliday: 'off' },
		{ name: 'December 15 defaults to on', pathname: '/', storedTheme: null, storedHoliday: null, date: new Date(2026, 11, 15, 0, 0), wantTheme: 'light', wantHoliday: 'on' },
		{ name: 'December 26 defaults to on', pathname: '/', storedTheme: null, storedHoliday: null, date: new Date(2026, 11, 26, 12, 0), wantTheme: 'light', wantHoliday: 'on' },
		{ name: 'December 31 defaults to on', pathname: '/', storedTheme: null, storedHoliday: null, date: new Date(2026, 11, 31, 23, 59), wantTheme: 'light', wantHoliday: 'on' },
		{ name: 'January 1 defaults to on', pathname: '/', storedTheme: null, storedHoliday: null, date: new Date(2027, 0, 1, 0, 0), wantTheme: 'light', wantHoliday: 'on' },
		{ name: 'January 15 defaults to on', pathname: '/', storedTheme: null, storedHoliday: null, date: new Date(2027, 0, 15, 23, 59), wantTheme: 'light', wantHoliday: 'on' },
		{ name: 'January 16 defaults to off', pathname: '/', storedTheme: null, storedHoliday: null, date: new Date(2027, 0, 16, 0, 0), wantTheme: 'light', wantHoliday: 'off' },
		{ name: 'July 1 defaults to off', pathname: '/', storedTheme: null, storedHoliday: null, date: new Date(2026, 6, 1, 12, 0), wantTheme: 'light', wantHoliday: 'off' },
		{ name: 'honors explicit on outside season', pathname: '/', storedTheme: null, storedHoliday: 'on', date: new Date(2026, 6, 1, 12, 0), wantTheme: 'light', wantHoliday: 'on' },
		{ name: 'honors explicit off inside season', pathname: '/', storedTheme: null, storedHoliday: 'off', date: new Date(2026, 11, 26, 12, 0), wantTheme: 'light', wantHoliday: 'off' },
		{ name: 'invalid stored value falls back to seasonal default', pathname: '/', storedTheme: null, storedHoliday: 'maybe', date: new Date(2026, 6, 1, 12, 0), wantTheme: 'light', wantHoliday: 'off' },
		{ name: 'falls back to seasonal default when localStorage throws', pathname: '/', storedTheme: null, storedHoliday: null, throws: true, date: new Date(2026, 6, 1, 12, 0), wantTheme: 'light', wantHoliday: 'off' },
		{ name: 'direct /leetcode defaults to dark when preference unset', pathname: '/leetcode/login', storedTheme: null, storedHoliday: null, date: new Date(2026, 6, 1, 12, 0), wantTheme: 'dark', wantHoliday: 'off' },
		{ name: 'direct /leetcode honors stored light preference', pathname: '/leetcode', storedTheme: 'light', storedHoliday: null, date: new Date(2026, 6, 1, 12, 0), wantTheme: 'light', wantHoliday: 'off' },
	];

	for (const tc of cases) {
		it(`INLINE_THEME_SCRIPT: ${tc.name}`, () => {
			const dataset: Record<string, string> = {};
			class FixedDate extends Date {
				constructor(...args: unknown[]) {
					if (args.length === 0) super(tc.date.getTime());
					else super(...(args as [number]));
				}
			}
			const runner = new Function('Date', 'location', 'document', 'matchMedia', 'localStorage', INLINE_THEME_SCRIPT) as (
				DateCtor: new () => Date,
				loc: { pathname: string },
				doc: { documentElement: { dataset: Record<string, string> } },
				mm: () => { matches: boolean },
				ls: { getItem: (key: string) => string | null },
			) => void;
			runner(
				FixedDate,
				{ pathname: tc.pathname },
				{ documentElement: { dataset } },
				() => ({ matches: true }),
				{
					getItem(key: string) {
						if (tc.throws) throw new Error('blocked');
						if (key === 'redlamp:holiday') return tc.storedHoliday;
						if (key === 'leetcode:appearance') return tc.storedTheme;
						return null;
					},
				},
			);
			expect(dataset.theme).toBe(tc.wantTheme);
			expect(dataset.appearance).toBeUndefined();
			expect(dataset.holiday).toBe(tc.wantHoliday);
		});
	}
});
