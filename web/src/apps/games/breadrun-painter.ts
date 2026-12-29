/* Поход за хлебом: pixel-art sprite sheet renderer. Preserves all cast frames and atlas coordinates. */

import {
	arrived,
	BLOCK,
	clamp,
	driving,
	H,
	helpKey,
	KICK_COOLDOWN,
	KICK_FRAME,
	kicking,
	kits,
	menuCard,
	ROAD_SPEED,
	ROOF,
	routes,
	SCALE,
	SIZE,
	sockets,
	SPIT_RELEASE,
	SPIT_WINDUP,
	STREET,
	targetY,
	ventPhase,
	W,
	type BreadMode,
	type BreadScores,
	type DadState,
	type EffectName,
	type FoeState,
	type GoalState,
	type HeroState,
	type RunState,
} from './breadrun-sim';

// Sheet strips: source X/Y, frame size, frame count, and pivot.
const strips: Record<Exclude<EffectName, 'arc' | 'points'>, readonly [number, number, number, number, number, number, number]> = {
	blast: [0, 2400, 192, 192, 16, 96, 123],
	gas: [0, 2592, 192, 192, 16, 96, 123],
	shatter: [3072, 2592, 128, 128, 8, 64, 64],
	slash: [0, 2912, 128, 128, 8, 64, 64],
	blood: [1024, 2912, 128, 128, 8, 54, 64],
	dust: [2048, 2912, 128, 128, 8, 20, 120],
	spark: [3072, 2912, 128, 128, 8, 64, 64],
	rise: [0, 3040, 128, 128, 8, 64, 115],
	echo: [2816, 2048, 128, 128, 3, 64, 120],
	heart: [3840, 1500, 48, 48, 4, 24, 24],
	claw: [3072, 3456, 80, 80, 5, 40, 40],
};

const letters = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-+!?*:/.,%()[]<>·';
const handBob = [0, 3, -1, -5, 0, 3, -1, -5, 0, -1, -2, -1, -1, 0, 13, 1];
const foreground = new Set<EffectName>(['slash', 'shatter', 'spark', 'arc', 'claw', 'heart']);

const spriteFrame = (t: number, rate: number, count: number): number => Math.floor(t / rate) % count;
// Match each planted foot to the ground, including when the boy runs backwards.
const strideFrame = (a: { dir?: number; x: number }, step: number): number => Math.floor(((a.dir ?? 1) * a.x) / step) & 7;
const idleFrame = (t: number): number => (t % 168 >= 163 ? 11 : [8, 9, 10, 9][spriteFrame(t, 14, 4)]);

const dadFrame = (d: DadState, t: number): number => {
	if (kicking(d)) return 12 + Math.floor((KICK_COOLDOWN - d.kick) / KICK_FRAME);
	return d.moving ? strideFrame(d, 14) : idleFrame(t);
};

const boyFrame = (p: HeroState, t: number): number => {
	if (p.dash) return 14;
	if (p.dive) return 15;
	if (!p.grounded) return p.vy < 0 ? 12 : 13;
	return Math.abs(p.vx) > 0.3 ? strideFrame(p, 12) : idleFrame(t + 47);
};

const leapFrame = (z: FoeState, ride: boolean): number => {
	if (ride) {
		if (z.age < 23) return 0;
		if (z.age < 37) return 1;
		if (z.age < 51) return 2;
		return z.age < 57 ? 3 : -1;
	}
	if (z.y === STREET) return z.action > 45 ? 3 : -1;
	if (z.vy < -4) return 0;
	return z.vy < 4 ? 1 : 2;
};

export type BreadPainter = (mode: BreadMode, s: RunState | null, level: number, scores: BreadScores) => void;

export function createPainter(
	canvas: HTMLCanvasElement,
	atlas: CanvasImageSource,
	photo: CanvasImageSource | null,
	reduced: boolean,
): BreadPainter {
	const ctx = canvas.getContext('2d', { alpha: false });
	if (!ctx) return () => {};
	ctx.imageSmoothingEnabled = false;
	ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);

	const tile = (u: number, v: number, w: number, h: number, x: number, y: number, width = w, height = h): void => {
		ctx.drawImage(atlas, u, v, w, h, Math.round(x), Math.round(y), Math.round(width), Math.round(height));
	};

	const box = (x: number, y: number, w: number, h: number, color: string): void => {
		ctx.fillStyle = color;
		ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
	};

	const sprite = (x: number, y: number, dir: number, angle: number, draw: () => void): void => {
		ctx.save();
		ctx.translate(Math.round(x), Math.round(y));
		if (angle) ctx.rotate(angle);
		if (dir < 0) ctx.scale(-1, 1);
		draw();
		ctx.restore();
	};

	const text = (value: string | number, x: number, y: number, color = 0, step = 12, anchor = 0): void => {
		const line = String(value).toUpperCase();
		// The 12 x 21 cells include space for accents and descenders.
		const height = (step * 7) / 4;
		const startX = x - line.length * step * anchor;
		for (let j = 0; j < line.length; j++) {
			const index = letters.indexOf(line[j]);
			if (index < 0) continue;
			const px = startX + j * step;
			const u = 2176 + index * 12;
			if (color !== 6) tile(u, 3040 + 6 * 21, 12, 21, px + 1, y + 2, step, height);
			tile(u, 3040 + color * 21, 12, 21, px, y, step, height);
		}
	};

	const number = (value: number, x: number, y: number, size: number, pad = 0): void => {
		let curX = x;
		for (const digit of String(value).padStart(pad, '0')) {
			tile(3700 + 32 * Number(digit), 1344, 32, 40, curX, y, 32 * size, 40 * size);
			curX += 26 * size;
		}
	};

	const item = (id: number, x: number, y: number, size = 1): void =>
		tile(3072 + id * 80, 880, 80, 80, x - 40 * size, y - 74 * size, 80 * size, 80 * size);
	const glow = (id: number, x: number, y: number, w: number, h = w): void =>
		tile(3072 + id * 132, 1680, 132, 108, x - w / 2, y - h / 2, w, h);
	const gear = (id: number, x: number, y: number): void =>
		tile(680 + id * 80, 1696, 80, 48, x, y);

	const wrap = (u: number, v: number, w: number, h: number, scrollPos: number, y = 0): void => {
		const x = Math.round(scrollPos) % w;
		const first = Math.min(w - x, W);
		tile(u + x, v, first, h, 0, y);
		if (first < W) tile(u, v, W - first, h, first, y);
	};

	const weather = (t: number, sparks = false, bottom = H): void => {
		for (let j = 0; j < 104; j++) {
			const depth = 1 + (j % 3);
			const x = (((j * 171.77 + 27 * Math.sin(j * 7.6 + t * 0.013) + t * 0.23 * depth) % W) + W) % W;
			let y = (j * j * 7.013 + t * depth * 0.49) % bottom;
			if (sparks) y = bottom - y;
			box(x, y, depth, depth === 3 ? 3 : 1, sparks ? '#ff8b38b8' : '#c9e6ff99');
		}
	};

	const scroll = (s: RunState): number => (driving(s) ? s.shop - s.phaseTime * ROAD_SPEED : s.camera);
	const bounce = (s: RunState): number => (reduced || !driving(s) || s.level === 3 ? 0 : Math.round(Math.sin(s.time * 0.4) * 1.5));

	const backdrop = (s: RunState): void => {
		const road = scroll(s);
		const t = reduced ? 0 : s.time;
		if (driving(s) && s.level === 3) {
			const offset = reduced ? 0 : (s.phaseTime * 5) % 384;
			for (let y = offset - 384; y < H; y += 384) tile(816, 3456, W, 384, 0, y);
			if (!reduced) weather(t, true);
			return;
		}
		const id = arrived(s) || (driving(s) && road < 680) ? 0 : s.level - 1;
		tile(id * 1024 + Math.round((road / s.shop) * 256), 0, W, 400, 0, 0);
		wrap(0, 400 + id * 400, 1536, 400, road * 0.39);
		wrap(1536, 400 + id * 400, 1536, 400, road * 0.82);
		if (!id) {
			for (const pos of [528, 1341]) {
				const x = pos - (Math.round(road * 0.82) % 1536);
				if (x < -65 || x > W + 65) continue;
				tile(2048 + spriteFrame(t + pos, 5, 6) * 112, 2048, 112, 114, x - 56, 254);
				glow(0, x, 323, 188 + 24 * Math.sin(t * 0.17));
			}
		}
		if (road > s.shop + 68 - W) {
			const x = s.shop + 68 - road;
			if (id) tile(1600 + (id - 1) * 512, 3456, 512, 384, x, 16);
			else tile(3072, 480, 512, 400, x, 0);
		}
		if (s.phase === 'home' && !reduced) {
			for (let j = 0; j < 5; j++) {
				const age = s.phaseTime - j * 21 - 5;
				if (age < 0 || age >= 48) continue;
				const x = [460, 53, 601, 310, 523][j];
				tile(3072 + spriteFrame(age, 6, 8) * 128, 2176 + (j % 2) * 128, 128, 128, x - 50, 23 + (j % 3) * 20, 198, 198);
			}
		}
		if ((driving(s) || arrived(s)) && road < 524) tile(3584, 664, 480, 216, 43 - road, 181);
		wrap(id * 1024, 1600, 1024, 96, road, 384);
		box(0, 0, W, H, '#0b0c241f');
		if (!reduced && id !== 1) weather(s.time, id === 2);
		for (const roof of s.platforms) {
			const x = roof.x - s.camera;
			if (x + roof.w < 0 || x >= W) continue;
			tile(id * 226, 1696, 226, 96, x, roof.y - 7, roof.w, STREET - roof.y + 5);
			if (roof.belt) {
				for (let j = 0; j < roof.w - 24; j += 30) {
					const dx = (j + t * 1.65) % (roof.w - 20);
					const left = x + (roof.belt > 0 ? 10 + dx : roof.w - 10 - dx);
					box(left - 5, roof.y + 4, 10, 9, '#1d1329');
					for (let k = -3; k <= 3; k++) box(left - roof.belt * Math.abs(k) - 1, roof.y + 8 + k, 3, 1, '#ffe06b');
				}
			}
		}
		for (const vent of s.vents) {
			const x = vent.x - s.camera;
			if (x < -48 || x > W + 48) continue;
			const age = ventPhase(s, vent);
			tile(3072, 3540, 80, 25, x - 40, STREET - 7);
			if (age >= 108 || age < 46) glow(0, x, STREET, 124, age < 46 ? 130 : 42);
			if (age < 46) tile(3584 + spriteFrame(t, 4, 6) * 64, 3456, 64, 96, x - 32, STREET - 91);
		}
	};

	const cat = (g: GoalState, t: number, x: number, y: number, dir: number, running = false): void => {
		const clock = t + g.index * 47;
		const idle = clock % 153 >= 148 ? 3 : [0, 1, 2, 1][spriteFrame(clock, 13, 4)];
		const frame = running ? strideFrame(g, 9) : idle;
		const u = running ? 1728 + (g.index * 8 + frame) * 80 : 3072 + (g.index * 4 + frame) * 80;
		sprite(x, y, dir, 0, () => tile(u, running ? 3240 : 960, 80, 80, -30, -51, 60, 60));
	};

	const kittens = (s: RunState): void => {
		if (s.level !== 1) return;
		const t = reduced ? 0 : s.time;
		s.goals.forEach((g, j) => {
			if (!g.done) return;
			const x = g.x - s.camera;
			const seat = 160 + j * 51;
			const roof = ROOF + (j === 2 ? 0 : 10);
			if (driving(s)) {
				cat(g, t, seat, roof + bounce(s), -1);
			} else if (arrived(s)) {
				const jump = s.phase === 'won' ? 1 : clamp((s.phaseTime - 10 - (2 - j) * 9) / 42, 0, 1);
				cat(g, t, seat + jump * 250, roof + (STREET - roof) * jump - 86 * Math.sin(jump * Math.PI), -1);
			} else if (s.phase === 'boarding') {
				const jump = clamp((s.phaseTime - 78 - j * 3) / 34, 0, 1);
				cat(g, t, x + (seat - x) * jump, STREET - (STREET - roof) * jump - 62 * Math.sin(jump * Math.PI), 1);
			} else cat(g, t, x, g.y, g.dir ?? 1, Boolean(g.running));
		});
	};

	const objects = (s: RunState): void => {
		const t = reduced ? 0 : s.time;
		for (const b of s.barrels) if (Math.abs(b.x - s.camera - W / 2) < W / 2 + 40) item(7, b.x - s.camera, b.y);
		for (const o of s.items) {
			const x = o.x - s.camera;
			const y = o.y + 4 * Math.sin(t * 0.09 + o.x);
			if (x < -56 || x > W + 56) continue;
			glow(0, x, y - 33, 95);
			if (o.kind === 'tea' || o.kind === 'shield') item(o.kind === 'tea' ? 8 : 9, x, y, 0.83);
			else gear(o.kind, x - 40, y - 50);
		}
		s.goals.forEach(g => {
			const x = g.x - s.camera;
			if (x < -70 || x > W + 70 || (g.done && s.level !== 2) || s.carrying === g) return;
			if (s.level === 2) {
				if (g.done) glow(0, x, g.y - 56, 211, 210);
				item(g.done ? 5 : 4, x, g.y, 1.26);
			} else if (s.level === 1) {
				cat(g, t, g.open ? x : x - 4, g.y - (g.open ? 0 : 6), 1);
				if (!g.open) item(3, x, g.y);
			} else item(6, x, g.y);
			if (!g.done) tile(3700, 1500, 64, 64, x - 17, g.y - (s.level === 2 ? 126 : 100) + Math.sin(t * 0.14) * 5, 34, 34);
		});
	};

	const remains = (s: RunState): void => {
		for (const c of s.debris) {
			const x = c.x - s.camera;
			if (x < -60 || x > W + 60) continue;
			if (c.part === 7) {
				tile(336, 3168, 48, 48, x - 59, c.y - 31, 118, 62);
			} else if (c.part >= 15) {
				sprite(x, c.y, 1, c.angle, () => tile(1328 + (c.part - 15) * 48, 3168, 48, 48, -26, -26, 52, 52));
			} else {
				if (reduced && !c.bounced) continue;
				const unique = c.part < 6;
				const col = unique ? c.variant * 6 + c.part : c.part;
				sprite(x, c.y - (c.bounced ? 5 : 0), 1, c.angle, () => tile(col * 48, unique ? 3264 : 3168, 48, 48, -18, -18, 36, 36));
			}
		}
	};

	const actor = (x: number, y: number, id: number, dir: number): void => {
		sprite(x, y, dir, 0, () => tile(id * 128, 1792, 128, 128, -48, -90, 96, 96));
	};

	const vehicle = (s: RunState): void => {
		const boarding = s.phase === 'boarding';
		const offset = boarding ? Math.max(0, 665 - 7 * s.phaseTime) : 0;
		const lift = s.level === 3;
		const travel = arrived(s) ? -7 * s.phaseTime : offset;
		const x = 97 + (lift ? 0 : travel);
		const y = ROOF - 15 + bounce(s) + (lift ? Math.abs(travel) : 0);
		if (lift && driving(s)) {
			for (const dx of [45, 376]) tile(2650, 3456, 40, 384, x + dx, y - 360);
		}
		if (s.level === 1) tile(3584, 480, 404, 184, x, y);
		else tile((s.level - 2) * 404, 3456, 404, 184, x, y);
		if (driving(s) || (boarding && !offset)) {
			const blink = !reduced && s.time % 156 < 5;
			tile(blink ? 2474 : 2416, 1696, 58, 52, x + 72, y + 31);
		}
		if (s.level !== 1) {
			glow(lift ? 0 : 1, x + 26, y + 82, 129, 83);
			return;
		}
		glow(0, x + 19, y + 115, 116, 65);
		const rolling = !reduced && (driving(s) || offset || (arrived(s) && s.phaseTime < 58));
		for (const wheel of [73, 277, 345]) {
			sprite(x + wheel, y + 148, 1, rolling ? -s.time * 0.21 : 0, () => tile(2532, 1696, 48, 48, -24, -24));
		}
		if (rolling) {
			for (let j = 0; j < 3; j++) {
				const k = spriteFrame(s.time + j * 8, 3, 8);
				tile(2048 + 128 * k, 2912, 128, 128, x + 350 + 16 * k, y + 103, 78, 78);
			}
		}
	};

	const heldGear = (p: HeroState): void => {
		const direction = p.dir < 0 ? Math.PI - p.angle : p.angle;
		const angle = p.firing && !p.dash ? direction : 0;
		const sin = Math.sin(angle);
		const cos = Math.cos(angle);
		const reach = Math.round(35 * Math.max(0, -sin) ** 2);
		sprite(reach, 0, 1, angle, () => {
			tile(1920 + p.gear * 80, 1696, 80, 48, -16 - p.flash, -22);
			if (p.flash && !reduced) {
				tile(1024 + (kits[p.gear].flash * 4 + 4 - p.flash) * 96, 3040, 96, 64, 48 - p.flash, -32);
				glow(kits[p.gear].flash ? 1 : 0, 68, 0, 126);
			}
		});
		const dx = 14 + reach + (8 - p.flash) * cos - 5 * sin;
		const dy = -5 + (8 - p.flash) * sin + 5 * cos;
		sprite(-14, 5, 1, Math.atan2(dy, dx), () => tile(2344, 1696, 48, 18, 0, -9, Math.hypot(dx, dy), 18));
		tile(2392, 1696, 20, 18, dx - 24, dy - 4);
	};

	const family = (s: RunState): void => {
		const p = s.hero;
		const d = s.dad;
		const x = p.x - s.camera;
		const t = s.time;
		if (!driving(s) && (s.phase !== 'boarding' || s.phaseTime < 95)) {
			tile(3900, 1570, 128, 26, d.x - s.camera - 36, d.y - 5, 72, 13);
			actor(d.x - s.camera, d.y, 16 + dadFrame(d, t), d.dir);
			if (s.phase === 'boarding') item(10, d.x - s.camera + 17, d.y - 18, 0.52);
		}
		kittens(s);
		if (p.grounded) tile(3900, 1570, 128, 26, x - 31, p.y - 4, 62, 12);
		const id = boyFrame(p, t);
		if (s.hurt && !reduced && s.hurt % 8 > 4) ctx.globalAlpha = 0.6;
		actor(x, p.y, id, p.dir);
		sprite(x, p.y, p.dir, 0, () => {
			ctx.scale(SIZE, SIZE);
			ctx.translate(0, -44 + handBob[id]);
			if (arrived(s)) tile(3610, 1680, 88, 56, -18, -22);
			else heldGear(p);
			if (s.carrying) item(6, -38, 4, 0.5);
			tile(2320, 1696, 24, 28, -25, -14);
		});
		ctx.globalAlpha = 1;
		if (arrived(s)) return;
		for (let i = 0; i < s.plates; i++) {
			const age = reduced ? 36 : t - s.forged - i * 5;
			if (age < 0) continue;
			const gap = Math.max(0, 15 - age);
			const v = reduced ? 0 : spriteFrame(t, 5, 8);
			const [dx, dy] = sockets[i];
			const xx = x + p.dir * (dx * SIZE + gap * 2);
			const yy = p.y - dy * SIZE + (i - 1) * gap * 2;
			sprite(xx, yy, p.dir, gap * 0.054 * p.dir, () => tile(i * 1024 + v * 128, 2784, 128, 128, -44, -44, 87, 87));
		}
	};

	const enemyPose = (z: FoeState, ride: boolean): void => {
		if (z.bite) {
			const t = z.bite - z.windup;
			const pose = t < 0 ? (z.bite <= z.windup / 3 ? 0 : 1) : t < 5 ? 2 : t < 12 ? 3 : 4;
			const reach = pose === 2 || pose === 3 ? (z.lunge ?? 0) / SIZE : 0;
			tile((z.sprite * 5 + pose) * 128, 3328, 128, 128, reach - 64, -120);
			return;
		}
		if (z.kind === 'leaper') {
			const jump = leapFrame(z, ride);
			if (jump >= 0) {
				tile(3200 + jump * 128, 2048, 128, 128, -64, -120);
				return;
			}
		}
		if (z.kind === 'spitter' && (z.standing || z.action >= SPIT_WINDUP)) {
			const pose = z.action < SPIT_WINDUP
				? spriteFrame(z.age, 8, 4)
				: 4 + Math.floor((3 * (z.action - SPIT_WINDUP)) / (SPIT_RELEASE - SPIT_WINDUP));
			tile(3072 + pose * 128, 2432, 128, 128, -64, -120);
			return;
		}
		const pose = z.kind === 'bat' ? spriteFrame(z.age, 3, 8) : strideFrame(z, z.stride);
		const col = (z.sprite % 4) * 8 + pose;
		const row = 1920 + Math.floor(z.sprite / 4) * 128;
		tile(col * 128, row, 128, 128, -64, -120);
	};

	const warning = (message: string, x: number, color: number): void => {
		const width = message.length * 16 + 20;
		box(x - width / 2, 143, width, 31, '#160f23ed');
		box(x - width / 2, 173, width, 2, '#c33c34');
		text(message, x, 144, color, 16, 0.5);
	};

	const enemies = (s: RunState, attacking: boolean): void => {
		for (const z of s.foes) {
			if (Boolean(z.bite) !== attacking) continue;
			const x = z.x - s.camera;
			if (x < -148 || x > W + 148) continue;
			if (z.wait) {
				if (z.kind === 'bat') tile(3764, 1500, 64, 64, x - 16, z.y - 25, 32, 32);
				continue;
			}
			if (z.kind === 'boss') {
				const n = reduced ? 0 : spriteFrame(z.age, z.hp > z.max / 2 ? 8 : 5, 4);
				if (s.level === 2) {
					glow(1, x, z.y - 23, 178, 98);
					if (z.attack === 'volley') glow(1, x - 30, targetY(z), 105);
				} else if (!reduced) {
					for (let j = 0; j < 3; j++) {
						const k = spriteFrame(z.age + j * 10, 4, 8);
						ctx.globalAlpha = 0.32;
						tile(2048 + k * 128, 2912, 128, 128, x + 40 + 4 * k, z.y - 211 - 6 * k, 64, 64);
					}
					ctx.globalAlpha = 1;
				}
				const jump = z.attack === 'pounce' ? ((z.action - 1) % 95) + 1 : 0;
				if (jump && jump < 78) {
					const mark = (z.landing ?? z.x) - s.camera;
					glow(2, mark, STREET, 235, 52);
					for (let j = -95; j <= 95; j += 19) box(mark + j, STREET + 4, 10, 3, '#ff9c48');
				}
				const height = jump && jump <= 36 ? 182 - jump * 0.8 : 182;
				tile(((s.level - 1) * 4 + n) * 256, 2176, 256, 224, x - 104, z.y - height + 5, 208, height);
				if (z.hit && !reduced) glow(2, x - z.w, targetY(z), 88, 55);
				if (z.attack === 'ram' && z.action < 53) {
					for (let j = 0; j < 8; j++) {
						const left = x - 118 - j * 76 - (reduced ? 0 : (z.action * 2) % 72);
						sprite(left, STREET + 14, 1, Math.PI / 2, () => tile(3700, 1500, 64, 64, -15, -15, 30, 30));
					}
					if (!z.jumpCue) warning('ТАРАН!', x - 96, 3);
				}
				if (z.jumpCue && z.action < 84) warning('ПРЫГАЙ!', W / 2, 1);
				if (z.attack === 'frost' && z.action % 62 < 35) glow(1, x - 85, STREET - 42, 144);
				continue;
			}
			if (z.y === STREET || (driving(s) && z.y === ROOF)) tile(3900, 1570, 128, 26, x - 33, z.y - 5, 64, 13);
			sprite(x, z.y, z.dir, z.hit * z.dir * -0.036, () => {
				ctx.scale(SIZE, SIZE);
				enemyPose(z, driving(s));
				if (z.hit && !reduced) glow(2, 4, -z.h / (2 * SIZE), 98);
				if (z.bite && z.bite < z.windup) glow(2, 15, -z.h, 68);
				else if (z.kind === 'spitter' && z.action >= SPIT_WINDUP) glow(3, 26, -56, 86);
			});
			if (z.ice) {
				ctx.globalAlpha = 0.85;
				tile(3072 + spriteFrame(s.time, 3, 8) * 128, 2784, 128, 128, x - 46, z.y - 86, 92, 92);
				ctx.globalAlpha = 1;
			}
		}
	};

	const trails = (s: RunState): void => {
		for (const b of s.shots) {
			if (b.age * kits[b.gear].speed < 60 * SIZE) continue;
			sprite(b.x - s.camera, b.y, 1, Math.atan2(b.vy, b.vx), () => tile(768 + b.gear * 80, 3168, 80, 40, -70, -20));
		}
		for (const h of s.hazards) {
			const x = h.x - s.camera;
			if (h.kind === 'rail') {
				const age = reduced ? 0 : s.time;
				if (h.delay) {
					const floor = driving(s) ? ROOF : STREET;
					for (let j = 0; j < 4; j++) glow(1, j * 192 + 96, floor + 5, 320, 38 + 18 * Math.sin(age / 4));
					tile(1024 + spriteFrame(age, 3, 6) * 192, 3104, 192, 48, x - 68, floor - 37, 135, 38);
				} else {
					tile(1024 + spriteFrame(age, 2, 6) * 192, 3104, 192, 48, x - 30, h.y - 24, 127, 48);
					glow(1, x, h.y, 153, 85);
				}
			} else if (h.kind === 'bolt') {
				glow(1, x, STREET, 110, 50);
				box(x - 30, 82, 60, STREET - 82, h.delay ? '#38eaff32' : '#97fdff91');
				if (h.age) {
					sprite(x, 82, 1, Math.PI / 2, () => tile(1024 + (h.age % 6) * 192, 3104, 192, 48, 0, -32, STREET - 82, 64));
				}
			} else if (h.delay) {
				const floor = driving(s) ? ROOF : STREET;
				if (h.kind === 'icicle') tile(3472, 3456, 48, 80, x - 14, 80, 28, 54);
				else tile(3764, 1500, 64, 64, x - 18, floor - 47, 36, 36);
				glow(h.kind === 'icicle' ? 1 : 2, x, floor, 130, 34);
			} else if (h.kind === 'icicle') {
				tile(3472, 3456, 48, 80, x - 14, h.y - 48, 28, 54);
			} else if (h.kind === 'orb') {
				tile(3520, 3456, 64, 64, x - 23, h.y - 23, 46, 46);
			} else if (h.kind === 'fire') {
				tile(3584 + spriteFrame(h.age, 3, 6) * 64, 3456, 64, 96, x - 20, h.y - 42, 40, 60);
			} else if (h.kind === 'ice') {
				tile(3072 + spriteFrame(h.age, 3, 8) * 128, 2784, 128, 128, x - 47, h.y - 61, 94, 88);
			} else if (h.kind === 'bomb') {
				sprite(x, h.y, 1, Math.PI / 2, () => tile(1248, 3168, 80, 40, -56, -20));
			} else {
				sprite(x, h.y, 1, Math.atan2(h.vy, h.vx), () => tile(1168, 3168, 80, 40, -62, -20));
			}
		}
	};

	const effects = (s: RunState, front: boolean): void => {
		for (const e of s.effects) {
			if (e.age < 0 || e.name === 'points') continue;
			if (front !== foreground.has(e.name)) continue;
			const x = e.x - s.camera;
			const y = e.y;
			const f = e.age / e.life;
			if (e.name === 'arc') {
				if (!e.to) continue;
				const dx = e.to.x - e.x;
				const dy = e.to.y - e.y;
				sprite(x, y, 1, Math.atan2(dy, dx), () => tile(1024 + (e.age % 6) * 192, 3104, 192, 48, 0, -24, Math.hypot(dx, dy), 48));
			} else {
				if (reduced && (e.name === 'echo' || e.name === 'dust')) continue;
				const [u, v, w, h, n, px, py] = strips[e.name];
				const frame = Math.floor(f * n);
				if (!reduced && (e.name === 'blast' || e.name === 'gas') && f < 0.62) {
					glow(e.name === 'gas' ? 3 : 0, x, y - 34, (1 - f) * e.size * 374, 265);
				}
				const scale = e.size * (reduced && e.name !== 'rise' ? 0.74 : 1);
				sprite(x, e.name === 'heart' ? y - f * 47 : y, e.dir, 0, () => {
					if (e.name === 'echo') ctx.globalAlpha = (1 - f) * 0.66;
					tile(u + w * frame, v, w, h, -px * scale, -py * scale, w * scale, h * scale);
				});
			}
		}
	};

	const bar = (x: number, y: number, w: number, h: number, value: number, col: string): void => {
		box(x - 2, y - 2, w + 4, h + 4, '#0b0a1a');
		box(x, y, w, h, '#4d3448');
		box(x, y, w * value, h, col);
		box(x, y, w * value, 2, '#fff5c88c');
		for (let j = 1; j < 10; j++) box(x + (w * j) / 10, y, 1, h, '#160e2666');
	};

	const speech = (s: RunState): { x: number; y: number; width: number; height: number } => {
		const d = s.dad;
		const width = d.text.length * 12 + 24;
		const center = d.x - s.camera;
		const hero = s.hero.x - s.camera;
		const right = driving(s) ? hero - 42 : W - 10;
		const x = Math.max(10, Math.min(center - width / 2, right - width));
		const above = hero + 38 >= x && hero - 38 <= x + width;
		let y = driving(s) ? 177 : arrived(s) ? 158 : 232;
		if (above && s.hero.y > 228) y = Math.min(y, Math.max(86, s.hero.y - 152));
		const tail = clamp(center, x + 17, x + width - 18);
		const ink = '#160f23';
		const paper = '#fff5d5';
		box(x + 2, y + 3, width + 3, 37, '#09071b88');
		box(x + 2, y - 3, width - 4, 38, ink);
		box(x - 3, y + 2, width + 6, 28, ink);
		box(x, y, width, 32, ink);
		box(x + 4, y, width - 8, 32, paper);
		box(x, y + 4, width, 24, paper);
		box(x + 2, y + 2, width - 4, 28, paper);
		for (let i = 0; i < 10; i++) {
			box(tail - 8 + i, y + 32 + i, 17 - i, 3, ink);
			box(tail - 5 + i, y + 32 + i, 11 - i, 1, paper);
		}
		text(d.text, x + 12, y + 5, 6);
		return { x: x - 4, y: y - 4, width: width + 8, height: 48 };
	};

	const rewards = (s: RunState, banner: boolean): void => {
		const face = (a: { x: number; y: number }) => ({ x: a.x - s.camera - 32, y: a.y - 108, width: 64, height: 62 });
		const occupied = [face(s.hero)];
		if (!driving(s)) occupied.push(face(s.dad));
		if (s.dad.chat) occupied.push(speech(s));
		if (banner) occupied.push({ x: 198, y: 88, width: 372, height: 52 });
		for (const e of s.effects) {
			if (e.name !== 'points' || !e.text) continue;
			const width = e.text.length * 12;
			const x = clamp(e.x - s.camera - width / 2, 8, W - width - 8);
			const top = Math.max(84, Math.round(e.y - (e.age * 38) / e.life));
			const blocked = (y: number): boolean =>
				occupied.some(r => x < r.x + r.width && x + width > r.x && y < r.y + r.height && y + 21 > r.y);
			let y = top;
			while (y >= 84 && blocked(y)) y -= 21;
			if (y < 84) {
				y = top + 21;
				while (blocked(y)) y += 21;
			}
			occupied.push({ x, y, width, height: 21 });
			text(e.text, x, y, 1);
		}
	};

	const hud = (s: RunState): void => {
		const p = s.hero;
		const d = s.dad;
		tile(3072, 1040, 286, 78, 4, 4);
		if (photo) ctx.drawImage(photo, 17, 17, 49, 49);
		text('ПАПА', 77, 14, 1);
		bar(137, 19, 129, 12, s.hp / 100, s.hp > 30 ? '#47cb81' : '#fb3933');
		text('ПУК', 77, 39, 5);
		bar(123, 44, 99, 9, s.charge / 100, '#c6e73c');
		text('[F]', 229, 38, s.charge === 100 ? 5 : 4);
		tile(3360, 1040, 214, 78, 294, 4);
		gear(p.gear, 305, 13);
		text(kits[p.gear].title, 388, 14);
		text('РЫВОК', 387, 38, p.rest ? 4 : 2);
		bar(449, 44, 36, 9, 1 - p.rest / 66, '#23cbea');
		if (p.power) bar(315, 58, 60, 4, p.power / 335, '#ffc548');
		tile(3584, 1040, 222, 78, 538, 4);
		number(s.score, 555, 10, 0.87, 7);
		if (s.phase === 'ride') {
			text('ДО ДОМА', 561, 45);
			text(`${Math.ceil((s.shop / ROAD_SPEED - s.phaseTime) / 60)}С`, 724, 44, 1, 12, 1);
		} else {
			item([0, 5, 6][s.level - 1], 572, 70, 0.4);
			text(s.route.goal, 590, 45);
			text(`${s.rescued}/3`, 730, 44, 1, 12, 1);
		}
		if (s.comboTime && s.combo >= 2) {
			text('СЕРИЯ', 748, 90, 0, 12, 1);
			number(s.combo, 743 - String(s.combo).length * 29, 109, 1.12);
		}
		const banner = Boolean(s.bannerTime && p.y >= 240 && (!d.chat || p.y >= 298 || driving(s)));
		rewards(s, banner);
		if (banner) {
			tile(3696, 1280, 372, 52, 198, 88);
			text(s.banner, W / 2, s.banner.length > 21 ? 103 : 99, 1, s.banner.length > 21 ? 12 : 16, 0.5);
		}
		const boss = s.foes.find(z => z.kind === 'boss');
		if (boss) {
			tile(3072, 1632, 528, 46, 120, 429);
			text(s.route.boss, 140, 442, 1);
			bar(323, 445, 295, 12, boss.hp / boss.max, '#e63736');
		} else if (s.phase === 'street') {
			let message = `${s.route.section} ${Math.floor(p.x / BLOCK) + 1}/${s.route.blocks.length}`;
			if (s.carrying) message = 'ПОДОЙДИ К ПАПЕ!';
			else if (p.x >= s.shop) message = s.route.boss;
			else if (s.time < 235) message = s.route.hint;
			text(message, W / 2, 443, 0, 12, 0.5);
		}
	};

	const menu = (level: number, scores: BreadScores): void => {
		tile(3072, 0, W, H, 0, 0);
		routes.forEach((route, i) => {
			const { x, y } = menuCard(i);
			const on = level === i + 1;
			tile(3072 + i * 240, 1184, 240, 86, x, y);
			if (on) tile(3792, 1184, 240, 86, x, y);
			item([0, 5, 6][i], x + 39, y + 69, 0.78);
			text(`${i + 1} ${route.title}`, x + 69, y + 17, on ? 1 : 0);
			for (let j = 0; j < 3; j++) {
				ctx.globalAlpha = scores.stars[i] > j ? 1 : 0.24;
				item(11, x + 86 + j * 36, y + 71, 0.47);
			}
			ctx.globalAlpha = 1;
		});
		text(routes[level - 1].hint, W / 2, 377, 0, 12, 0.5);
		text('РЕКОРД', 129, 406, 4, 12, 0.5);
		number(scores.best, 58, 427, 0.76, 7);
		tile(3072, 1120, 258, 62, 255, 405);
		tile(3344, 1120, 178, 52, helpKey.x, helpKey.y);
	};

	const overlay = (mode: Exclude<BreadMode, 'menu' | 'playing'>, s: RunState | null, level: number, scores: BreadScores): void => {
		box(0, 0, W, H, '#070417aa');
		tile(3072, 1280, 624, 350, 72, 64);
		const end = mode === 'won' || mode === 'lost';
		const titles: Record<Exclude<BreadMode, 'menu' | 'playing'>, string> = {
			paused: 'ПАУЗА',
			help: 'КАК ИГРАТЬ',
			lost: 'ЗОМБИ ПОБЕДИЛИ',
			won: 'ХЛЕБ ДОСТАВЛЕН!',
		};
		text(titles[mode], 384, 87, mode === 'lost' ? 3 : 1, 24, 0.5);
		if (end && s) {
			for (let j = 0; j < 3; j++) {
				ctx.globalAlpha = j < s.stars ? 1 : 0.23;
				item(11, 287 + j * 97, 206, 1.05);
			}
			ctx.globalAlpha = 1;
			text(`СЧЁТ ${s.score}    РЕКОРД ${scores.best}`, 384, 220, 0, 16, 0.5);
			text(`ЗОМБИ: ${s.kills}    СЕРИЯ: ${s.bestCombo}    ${s.route.goal}: ${s.rescued}/3`, 384, 262, 2, 12, 0.5);
			text('ЗВЁЗДЫ: ХЛЕБ · ВСЕ ЦЕЛИ · СЕРИЯ Х8', 384, 299, 4, 12, 0.5);
		} else {
			const lines = [
				routes[level - 1].hint,
				'Победи босса и доставь хлеб домой!',
				'A/D: бег    W: прыжок    S: удар вниз',
				'Пробел: автоогонь    Мышь: прицел',
				'Shift: рывок    F: мега-пук при 100%',
				'Веди пальцем. Второй палец: рывок',
			];
			lines.forEach((line, i) => text(line, 384, 141 + i * 26, i ? 0 : 2, 12, 0.5));
			kits.forEach((kit, i) => {
				const x = 164 + i * 110;
				gear(i, x - 40, 295);
				text(kit.title, x, 338, s?.hero.gear === i ? 1 : 4, 12, 0.5);
			});
		}
		const action: Record<Exclude<BreadMode, 'menu' | 'playing'>, string> = {
			paused: 'ПРОДОЛЖИТЬ',
			help: 'НАЗАД',
			lost: 'ЕЩЁ РАЗ',
			won: level === 3 ? 'В МЕНЮ' : 'СЛЕДУЮЩИЙ УРОВЕНЬ',
		};
		const resume = mode === 'lost' && s && s.checkpoint.phase !== 'street' ? 'С КОНТРОЛЬНОЙ ТОЧКИ' : action[mode];
		text(`${resume}  [ENTER]`, W / 2, 361, 1, 12, 0.5);
	};

	return (mode, s, level, scores) => {
		if (!s) {
			menu(level, scores);
		} else {
			ctx.save();
			if (!reduced && s.shake) {
				const amount = s.shake * 0.53;
				ctx.translate(Math.round(amount * Math.sin(s.time * 2.5)), Math.round(amount * Math.cos(s.time * 2.1)));
				ctx.scale(1.02, 1.02);
				ctx.translate(-7, -5);
			}
			backdrop(s);
			remains(s);
			effects(s, false);
			if (driving(s) || s.phase === 'boarding' || s.phase === 'home') vehicle(s);
			objects(s);
			enemies(s, false);
			family(s);
			trails(s);
			enemies(s, true);
			effects(s, true);
			if (s.level === 1 || arrived(s)) wrap(1100, 1696, W, 58, scroll(s) * 1.27, H - 58);
			ctx.restore();
			hud(s);
		}
		if (mode !== 'menu' && mode !== 'playing') overlay(mode, s, level, scores);
	};
}
