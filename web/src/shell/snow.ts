/* REDLAMP OS pixel-art snow simulation and canvas renderer. */

const MAX_DT = 0.05;
const MIN_FLAKES = 55;
const MAX_FLAKES = 140;
const MAX_BURST = 48;

export interface SnowLayerSpec {
	size: number;
	speedMin: number;
	speedMax: number;
	swayAmp: number;
	swayFreq: number;
	alpha: number;
	crystal: boolean;
}

export interface SnowFlake {
	x: number;
	y: number;
	layer: number;
	size: number;
	vy: number;
	vx: number;
	swayAmp: number;
	swayFreq: number;
	phase: number;
	alpha: number;
	crystal: boolean;
}

export interface SnowBurstParticle {
	x: number;
	y: number;
	vx: number;
	vy: number;
	size: number;
	crystal: boolean;
	life: number;
	ttl: number;
}

export interface SnowField {
	width: number;
	height: number;
	elapsed: number;
	flakes: SnowFlake[];
	bursts: SnowBurstParticle[];
}

export const LAYERS: readonly SnowLayerSpec[] = [
	{ size: 2, speedMin: 18, speedMax: 30, swayAmp: 8, swayFreq: 0.55, alpha: 0.62, crystal: false },
	{ size: 4, speedMin: 32, speedMax: 52, swayAmp: 14, swayFreq: 0.85, alpha: 0.86, crystal: false },
	{ size: 7, speedMin: 48, speedMax: 72, swayAmp: 20, swayFreq: 1.1, alpha: 0.96, crystal: true },
];

function pickLayer(r: number): number {
	if (r < 0.42) return 0;
	if (r < 0.8) return 1;
	return 2;
}

export function flakeCountForArea(width: number, height: number): number {
	const safeW = Number.isFinite(width) && width > 0 ? width : 0;
	const safeH = Number.isFinite(height) && height > 0 ? height : 0;
	if (safeW === 0 || safeH === 0) return 0;
	const raw = Math.round((safeW * safeH) / 11_000);
	return Math.min(MAX_FLAKES, Math.max(MIN_FLAKES, raw));
}

function makeFlake(width: number, height: number, rng: () => number, initial: boolean): SnowFlake {
	const layerIndex = pickLayer(rng());
	const spec = LAYERS[layerIndex];
	return {
		x: rng() * width,
		y: initial ? rng() * height : -spec.size - rng() * 16,
		layer: layerIndex,
		size: spec.size,
		vy: spec.speedMin + rng() * (spec.speedMax - spec.speedMin),
		vx: (rng() - 0.5) * 10,
		swayAmp: spec.swayAmp * (0.7 + rng() * 0.6),
		swayFreq: spec.swayFreq * (0.8 + rng() * 0.4),
		phase: rng() * Math.PI * 2,
		alpha: spec.alpha,
		crystal: spec.crystal,
	};
}

export function createField(width: number, height: number, rng: () => number = Math.random): SnowField {
	const w = Math.max(1, Math.floor(width || 0));
	const h = Math.max(1, Math.floor(height || 0));
	const count = flakeCountForArea(w, h);
	const flakes: SnowFlake[] = [];
	for (let i = 0; i < count; i += 1) {
		flakes.push(makeFlake(w, h, rng, true));
	}
	return {
		width: w,
		height: h,
		elapsed: 0,
		flakes,
		bursts: [],
	};
}

export function resizeField(field: SnowField, width: number, height: number, rng: () => number = Math.random): SnowField {
	const w = Math.max(1, Math.floor(width || 0));
	const h = Math.max(1, Math.floor(height || 0));
	const scaleX = field.width > 0 ? w / field.width : 1;
	const scaleY = field.height > 0 ? h / field.height : 1;
	field.width = w;
	field.height = h;
	for (const f of field.flakes) {
		f.x = Math.min(w, Math.max(0, f.x * scaleX));
		f.y = Math.min(h, Math.max(0, f.y * scaleY));
	}
	const target = flakeCountForArea(w, h);
	while (field.flakes.length < target) {
		field.flakes.push(makeFlake(w, h, rng, true));
	}
	if (field.flakes.length > target) {
		field.flakes.length = target;
	}
	return field;
}

export function spawnBurst(
	field: SnowField,
	x: number,
	y: number,
	count = 18,
	rng: () => number = Math.random,
): number {
	const safeCount = Math.max(0, Math.min(count, MAX_BURST));
	for (let i = 0; i < safeCount; i += 1) {
		const angle = -Math.PI * 0.1 - rng() * Math.PI * 0.8;
		const speed = 55 + rng() * 115;
		const ttl = 0.85 + rng() * 0.65;
		field.bursts.push({
			x,
			y,
			vx: Math.cos(angle) * speed,
			vy: Math.sin(angle) * speed - 25,
			size: rng() < 0.35 ? 5 : 3,
			crystal: rng() < 0.35,
			life: ttl,
			ttl,
		});
	}
	if (field.bursts.length > MAX_BURST) {
		field.bursts.splice(0, field.bursts.length - MAX_BURST);
	}
	return field.bursts.length;
}

export function stepField(field: SnowField, dt: number, rng: () => number = Math.random): SnowField {
	const clamped = Math.min(Math.max(Number(dt) || 0, 0), MAX_DT);
	if (clamped === 0) return field;
	field.elapsed += clamped;
	const wind = Math.sin(field.elapsed * 0.35) * 12;

	for (let i = 0; i < field.flakes.length; i += 1) {
		const f = field.flakes[i];
		const sway = Math.cos(field.elapsed * f.swayFreq + f.phase) * f.swayAmp;
		f.x += (f.vx + sway + wind) * clamped;
		f.y += f.vy * clamped;

		if (f.y > field.height + f.size + 2) {
			field.flakes[i] = makeFlake(field.width, field.height, rng, false);
			continue;
		}
		if (f.x < -f.size - 4) {
			f.x = field.width + f.size;
		} else if (f.x > field.width + f.size + 4) {
			f.x = -f.size;
		}
	}

	for (let i = field.bursts.length - 1; i >= 0; i -= 1) {
		const b = field.bursts[i];
		b.life -= clamped;
		if (b.life <= 0) {
			field.bursts.splice(i, 1);
			continue;
		}
		b.vy += 170 * clamped;
		b.x += b.vx * clamped;
		b.y += b.vy * clamped;
	}

	return field;
}

function drawCrystal(ctx: CanvasRenderingContext2D, x: number, y: number, alpha: number): void {
	ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
	ctx.fillRect(x, y - 3, 1, 7);
	ctx.fillRect(x - 3, y, 7, 1);
	ctx.fillRect(x - 2, y - 2, 1, 1);
	ctx.fillRect(x + 2, y - 2, 1, 1);
	ctx.fillRect(x - 2, y + 2, 1, 1);
	ctx.fillRect(x + 2, y + 2, 1, 1);
	ctx.fillStyle = `rgba(196, 238, 255, ${alpha})`;
	ctx.fillRect(x, y, 1, 1);
}

export function renderField(ctx: CanvasRenderingContext2D, field: SnowField): void {
	ctx.clearRect(0, 0, field.width, field.height);

	for (const f of field.flakes) {
		const x = Math.round(f.x);
		const y = Math.round(f.y);
		if (f.crystal) {
			drawCrystal(ctx, x, y, f.alpha);
		} else {
			ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`;
			ctx.fillRect(x, y, f.size, f.size);
		}
	}

	for (const b of field.bursts) {
		const alpha = Math.max(0, Math.min(1, b.life / b.ttl));
		const x = Math.round(b.x);
		const y = Math.round(b.y);
		if (b.crystal) {
			drawCrystal(ctx, x, y, alpha);
		} else {
			ctx.fillStyle = `rgba(232, 248, 255, ${alpha})`;
			ctx.fillRect(x, y, b.size, b.size);
		}
	}
}

export interface SnowController {
	burst: (clientX: number, clientY: number) => number;
	syncRunState: () => void;
	dispose: () => void;
}

export function mountSnowCanvas(canvas: HTMLCanvasElement): SnowController {
	const ctx = canvas.getContext('2d');
	if (!ctx) {
		return { burst: () => 0, syncRunState: () => {}, dispose: () => {} };
	}

	const ac = new AbortController();
	const { signal } = ac;
	const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)') ?? null;
	let field: SnowField | null = null;
	let rafId = 0;
	let lastTs = 0;

	const isEnabled = (): boolean => document.documentElement.dataset.holiday !== 'off';
	const isReducedMotion = (): boolean => Boolean(motionQuery?.matches);

	const syncSize = (): void => {
		const rect = canvas.getBoundingClientRect();
		const w = Math.max(1, Math.floor(rect.width || window.innerWidth));
		const h = Math.max(1, Math.floor(rect.height || window.innerHeight));
		const dpr = Math.min(window.devicePixelRatio || 1, 2);
		const targetW = Math.floor(w * dpr);
		const targetH = Math.floor(h * dpr);
		if (canvas.width !== targetW || canvas.height !== targetH) {
			canvas.width = targetW;
			canvas.height = targetH;
		}
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		if (!field) {
			field = createField(w, h);
		} else {
			resizeField(field, w, h);
		}
	};

	const stopLoop = (): void => {
		if (rafId) {
			window.cancelAnimationFrame(rafId);
			rafId = 0;
		}
		lastTs = 0;
	};

	const tick = (ts: number): void => {
		rafId = 0;
		if (!field || !isEnabled() || document.visibilityState !== 'visible' || isReducedMotion()) {
			return;
		}
		if (!lastTs) lastTs = ts;
		const dt = (ts - lastTs) / 1000;
		lastTs = ts;
		stepField(field, dt);
		renderField(ctx, field);
		rafId = window.requestAnimationFrame(tick);
	};

	const syncRunState = (): void => {
		if (!isEnabled()) {
			stopLoop();
			if (field) ctx.clearRect(0, 0, field.width, field.height);
			return;
		}
		syncSize();
		if (field) renderField(ctx, field);
		if (isReducedMotion() || document.visibilityState !== 'visible') {
			stopLoop();
			return;
		}
		if (!rafId) {
			lastTs = 0;
			rafId = window.requestAnimationFrame(tick);
		}
	};

	const burst = (clientX: number, clientY: number): number => {
		if (!field || !isEnabled() || isReducedMotion()) return 0;
		const rect = canvas.getBoundingClientRect();
		const x = Math.min(field.width, Math.max(0, clientX - rect.left));
		const y = Math.min(field.height, Math.max(0, clientY - rect.top));
		const total = spawnBurst(field, x, y);
		if (!rafId && document.visibilityState === 'visible') {
			lastTs = 0;
			rafId = window.requestAnimationFrame(tick);
		}
		return total;
	};

	window.addEventListener('resize', syncRunState, { signal });
	window.addEventListener('redlamp:holiday-change', syncRunState, { signal });
	document.addEventListener('visibilitychange', syncRunState, { signal });
	motionQuery?.addEventListener?.('change', syncRunState, { signal });

	syncRunState();

	return {
		burst,
		syncRunState,
		dispose: () => {
			stopLoop();
			ac.abort();
		},
	};
}
