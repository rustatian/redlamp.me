import { describe, expect, it } from 'vitest';
import { advance, createRun, retry, type BreadInput, type RunState } from './breadrun-sim';

const frames = (run: RunState, count: number, input: BreadInput = {}) => {
	for (let i = 0; i < count; i++) advance(run, 1 / 60, input);
};

const until = (run: RunState, condition: () => boolean, input: (r: RunState) => BreadInput, limit = 3600) => {
	for (let i = 0; i < limit; i++) {
		if (condition()) return;
		advance(run, 1 / 60, input(run));
	}
	throw new Error(`Timed out in ${run.phase} at x=${Math.floor(run.hero.x)}, hp=${run.hp}`);
};

const forward = (): BreadInput => ({ axis: 1, fire: true });

const playRoute = (run: RunState): BreadInput => {
	const { hero, phase, goals, hazards } = run;
	const above = goals.some(g => !g.done && g.y < hero.y && g.x > hero.x && g.x - hero.x < 150);
	const wave = hazards.some(
		h => (h.kind === 'ice' || h.kind === 'rail' || h.kind === 'fire') && !h.delay && Math.abs(h.x - hero.x) < 162,
	);
	const vent = run.vents.some(v => v.x > hero.x && v.x - hero.x < 87 && (v.offset + run.time + 19) % 144 < 62);
	const charge = run.foes.some(z => z.jumpCue && z.action < 85);
	const landing = run.foes.some(
		z => z.attack === 'pounce' && z.y < hero.y - 90 && Math.abs((z.landing ?? 0) - hero.x) < 110,
	);
	const overhead = hazards.some(
		h =>
			Math.abs(h.x - hero.x) < 85 &&
			(h.kind === 'bolt' ? (h.delay ?? 0) < 17 : (h.kind === 'bomb' || h.kind === 'icicle') && h.y > 200),
	);
	return {
		axis:
			phase === 'boss' && (overhead || landing)
				? hero.x > run.shop + 320
					? -1
					: 1
				: phase === 'street' && !run.carrying
					? 1
					: 0,
		fire: true,
		jump: hero.grounded && (above || wave || charge || vent),
		down: Boolean(run.carrying),
		dash: !above && !run.carrying && (overhead || landing),
		special: run.charge === 100 && run.foes.length > 0,
	};
};

describe('Поход за хлебом: arcade', () => {
	it('lets the player set the pace and leaves Dad beside him at the start', () => {
		const run = createRun();
		const x = run.hero.x;
		frames(run, 30);
		expect(run.hero.x).toBe(x);
		expect(run.dad.x).toBeLessThan(x);
		expect(run.camera).toBe(0);
		frames(run, 40, { axis: 1 });
		expect(run.hero.x).toBeGreaterThan(x + 120);
		expect(run.dad.x).toBeGreaterThan(x);
		expect(run.camera).toBeGreaterThan(0);
	});

	it('lands on a roof from underneath, then drops through it', () => {
		const run = createRun();
		const roof = run.platforms[0];
		run.hero.x = roof.x + roof.w / 2;
		const floor = run.hero.y;
		frames(run, 1, { jump: true });
		frames(run, 23);
		expect(run.hero.y).toBeLessThan(roof.y);
		frames(run, 25);
		expect(run.hero.y).toBe(roof.y);
		frames(run, 1, { down: true });
		frames(run, 32);
		expect(run.hero.y).toBe(floor);
	});

	it('buffers taps between display frames and never repeats a dash on a long frame', () => {
		const run = createRun();
		const x = run.hero.x;
		advance(run, 1 / 240, { dash: true });
		advance(run, 1 / 240, {});
		advance(run, 1 / 120, {});
		expect(run.hero.x).toBeGreaterThan(x);
		advance(run, 0.1, { dash: true });
		frames(run, 18);
		const end = run.hero.x;
		frames(run, 1, { dash: true });
		expect(run.hero.x).toBe(end);
		expect(end - x).toBeGreaterThan(120);
		expect(end - x).toBeLessThan(220);
	});

	it('keeps the direction of a mouse click that ends before the next tick', () => {
		const run = createRun();
		advance(run, 1 / 120, { fire: true, aim: { x: 30, y: 198 } });
		advance(run, 1 / 120);
		expect(run.shots.length).toBe(1);
		expect(run.shots[0].vx).toBeLessThan(0);
		expect(run.shots[0].vy).toBeLessThan(0);
		frames(run, 10);
		expect(run.shots.length).toBe(1);
	});

	it('keeps combat and travel in sync at different display rates', () => {
		const travel = (fps: number) => {
			const run = createRun();
			for (let i = 0; i < fps * 5; i++) advance(run, 1 / fps, { axis: 1, fire: true });
			return [run.hero.x, run.hero.y, run.hp, run.score, run.kills, run.camera];
		};
		expect(travel(10)).toEqual(travel(60));
		expect(travel(144)).toEqual(travel(60));
	});

	it('keeps the attacker outside the boy, then spends one plate on the strike', () => {
		const run = createRun();
		const first = run.foes[0];
		run.foes.splice(1);
		first.x = run.hero.x + 90;
		until(run, () => Boolean(first.bite), () => ({}), 60);
		frames(run, 10);
		expect(first.x - run.hero.x).toBeGreaterThan(65);
		expect(run.plates).toBe(3);
		expect(run.effects.some(e => e.name === 'claw')).toBe(false);
		until(run, () => run.effects.some(e => e.name === 'claw'), () => ({}), 30);
		const claw = run.effects.find(e => e.name === 'claw');
		if (!claw) throw new Error('expected claw effect');
		expect(claw.x).toBeGreaterThan(run.hero.x + 30);
		expect(claw.x).toBeLessThan(first.x);
		expect(run.plates).toBe(2);
		expect(run.hp).toBe(100);
		expect(run.effects.some(fx => fx.name === 'shatter')).toBe(true);
		frames(run, 30);
		expect(run.plates).toBe(2);
		frames(run, 300);
		expect(run.hp).toBeLessThan(100);
	});

	it('lets the player jump away after a runner starts a bite', () => {
		const run = createRun();
		const runner = run.foes[1];
		until(run, () => Boolean(runner.bite), () => ({}), 160);
		frames(run, 1, { jump: true });
		until(run, () => run.effects.some(e => e.name === 'claw'), () => ({}), 30);
		expect(run.plates).toBe(3);
		expect(run.hero.y).toBeLessThan(runner.y - runner.h);
	});

	it('lets an enemy step back into view after the player lands on it', () => {
		const run = createRun();
		const walker = run.foes[0];
		walker.x = run.hero.x + 6;
		frames(run, 1);
		expect(walker.x).toBeLessThan(run.hero.x + 25);
		expect(walker.bite).toBe(0);
		until(run, () => Boolean(walker.bite), () => ({}), 20);
		expect(walker.x).toBeGreaterThan(run.hero.x + 65);
		expect(run.plates).toBe(3);
	});

	it('keeps the second attacker behind the first during a bite', () => {
		const run = createRun();
		const [walker, runner] = run.foes;
		walker.x = run.hero.x + 90;
		runner.x = walker.x + 40;
		until(run, () => run.plates < 3, () => ({}), 90);
		expect(Math.abs(walker.x - runner.x)).toBeGreaterThan(walker.w + runner.w);
		expect(Boolean(walker.bite)).not.toBe(Boolean(runner.bite));
	});

	it('releases the first kitten once and keeps the rescued cat when the player turns around', () => {
		const run = createRun();
		frames(run, 58, { axis: 1, fire: true });
		expect(run.rescued).toBe(1);
		frames(run, 30, { axis: -1 });
		frames(run, 30, { axis: 1 });
		expect(run.rescued).toBe(1);
	});

	it('lets the player pass two encounters with enemies still alive and never repeats them on retreat', () => {
		const run = createRun();
		frames(run, 400, { axis: 1 });
		expect(run.phase).toBe('street');
		expect(run.hero.x).toBeGreaterThan(1750);
		expect(run.foes.length).toBeGreaterThan(0);
		const { pack } = run;
		frames(run, 55, { axis: -1 });
		frames(run, 50, { axis: 1 });
		expect(run.pack).toBe(pack);
	});

	it('only closes the circuit on landing and discharges the active rail', () => {
		const run = createRun(2);
		until(run, () => run.hazards.some(h => h.kind === 'rail' && (h.delay ?? 0) > 0), forward, 300);
		const lamp = run.goals[0];
		Object.assign(run.hero, { x: lamp.x, y: lamp.y - 23, grounded: false, vy: 1, vx: 0 });
		frames(run, 1);
		expect(run.rescued).toBe(0);
		until(run, () => run.hero.grounded, forward, 30);
		expect(run.rescued).toBe(1);
		expect(run.hazards.some(h => h.kind === 'rail')).toBe(false);
	});

	it('shocks an emerging enemy when the player lights a lamp', () => {
		const run = createRun(2);
		until(run, () => run.rescued === 1, playRoute);
		const target = run.foes.find(z => z.wait > 0);
		if (!target) throw new Error('expected emerging foe');
		const hp = target.hp;
		until(run, () => target.wait === 0, () => ({}), 60);
		expect(target.hp).toBeLessThan(hp);
		expect(run.effects.some(e => e.name === 'arc' && e.age === 0)).toBe(true);
	});

	it('requires a handoff for a rooftop present and warns before debris falls in the bakery', () => {
		const run = createRun(3);
		until(run, () => run.hero.x >= 270, forward, 90);
		frames(run, 1, { ...forward(), jump: true });
		until(run, () => Boolean(run.carrying), forward, 90);
		expect(run.rescued).toBe(0);
		expect(run.hazards.some(h => h.kind === 'bomb' && (h.delay ?? 0) > 0)).toBe(true);
		until(run, () => run.rescued === 1, () => ({ fire: true, down: true }), 40);
		expect(run.carrying).toBeNull();
		expect(Math.abs(run.dad.x - run.hero.x)).toBeLessThan(40);
	});

	it('moves a stationary player on a conveyor and lets them jump clear of a hot vent', () => {
		const run = createRun(3);
		const roof = run.platforms[0];
		const vent = run.vents[0];
		Object.assign(run.hero, { x: vent.x, y: roof.y });
		frames(run, 10);
		expect(run.hero.x).toBeGreaterThan(vent.x + 10);
		expect(run.hero.y).toBe(roof.y);
		run.hero.x = vent.x;
		run.hero.y = run.dad.y;
		run.time = 132 - vent.offset;
		const still = structuredClone(run);
		frames(still, 15);
		expect(still.plates).toBe(2);
		frames(run, 1, { jump: true });
		frames(run, 14);
		expect(run.plates).toBe(3);
	});

	it('shatters barrels in a chain reaction without awarding the same kill twice', () => {
		const run = createRun();
		const barrel = run.barrels[0];
		const count = run.barrels.length;
		run.barrels[1].x = barrel.x + 82;
		run.foes.splice(1);
		run.foes[0].x = barrel.x + 185;
		run.shots.push({ x: barrel.x - 35, y: barrel.y - 22, vx: 80, vy: 0, age: 2, gear: 0 });
		frames(run, 1);
		expect(run.kills).toBe(1);
		expect(run.barrels.length).toBe(count - 2);
		expect(run.effects.filter(fx => fx.name === 'blast').length).toBe(2);
		expect(run.debris.some(c => c.part === 0)).toBe(true);
		frames(run, 90);
		expect(run.kills).toBe(1);
	});

	it('bursts АКУЛА at the street contact point and catches a nearby enemy once', () => {
		const run = createRun();
		const x = run.hero.x + 100;
		const y = run.hero.y;
		run.hero.gear = 4;
		run.foes[0].x = x + 70;
		frames(run, 1, { fire: true, aim: { x, y } });
		until(run, () => run.shots.length === 0, () => ({}), 15);
		const blasts = run.effects.filter(e => e.name === 'blast');
		expect(blasts.length).toBe(1);
		expect(blasts[0].y).toBe(y);
		expect(Math.abs(blasts[0].x - x)).toBeLessThan(0.01);
		expect(run.events.filter(e => e === 'boom').length).toBe(1);
		expect(run.kills).toBe(1);
	});

	it('lets АКУЛА cross a platform from below but bursts on its top', () => {
		const run = createRun();
		const roof = run.platforms[0];
		const shot = { x: roof.x + 100, y: roof.y + 4, vx: 3, vy: -11, gear: 4, age: 5 };
		run.shots.push(shot);
		frames(run, 1);
		expect(run.shots.length).toBe(1);
		shot.vy = 11;
		frames(run, 1);
		expect(run.shots.length).toBe(0);
		expect(run.effects.find(e => e.name === 'blast')?.y).toBe(roof.y);
	});

	it('allows one slash through multiple enemies and rejects a second hit on the same target', () => {
		const run = createRun();
		const [target, other] = run.foes;
		target.hp = 150;
		target.x = run.hero.x + 90;
		other.x = run.hero.x + 136;
		frames(run, 1, { dash: true });
		frames(run, 15);
		expect(run.kills).toBe(1);
		expect(target.hp).toBe(54);
		expect(run.plates).toBe(3);
	});

	it('lands the diving attack on the street below a roof', () => {
		const run = createRun();
		const roof = run.platforms[0];
		Object.assign(run.hero, { x: roof.x + 20, y: roof.y });
		run.foes[0].x = run.hero.x + 83;
		frames(run, 1, { down: true });
		expect(run.kills).toBe(0);
		frames(run, 12);
		expect(run.kills).toBe(1);
		expect(run.effects.some(e => e.name === 'shatter')).toBe(true);
	});

	it('leaves a frozen final score when the family falls', () => {
		const run = createRun();
		until(run, () => run.phase === 'lost', () => ({}), 1200);
		const { score, time } = run;
		frames(run, 120, forward());
		expect(run.hp).toBe(0);
		expect(run.score).toBe(score);
		expect(run.time).toBe(time);
		expect(run.stars).toBe(0);
	});

	it('restarts at the bakery after defeat and removes points from the failed attempt', () => {
		const run = createRun();
		until(run, () => run.phase === 'boss', forward);
		const { score, rescued } = run;
		run.score += 999;
		run.hp = 1;
		run.plates = 0;
		until(run, () => run.phase === 'lost', () => ({}), 600);
		const retried = retry(run);
		expect(retried.phase).toBe('boss');
		expect(retried.score).toBe(score);
		expect(retried.rescued).toBe(rescued);
		expect(retried.hp).toBe(100);
		expect(retried.foes.length).toBe(1);
		expect(retried.foes[0].kind).toBe('boss');
		expect(retried.hazards.length).toBe(0);
	});

	it('keeps the whole player below the HUD on a rooftop jump', () => {
		const run = createRun(2);
		until(run, () => run.rescued === 1, playRoute);
		const roof = run.hero.y;
		frames(run, 1, { jump: true });
		until(run, () => run.hero.vy >= 0, () => ({}), 30);
		expect(roof - run.hero.y).toBeGreaterThan(55);
		expect(run.hero.y - 100).toBeGreaterThanOrEqual(82);
	});

	it('gives time to react to the jump signal and clear the first charge', () => {
		const run = createRun();
		until(run, () => run.phase === 'boss', playRoute);
		const start = () => ({});
		until(run, () => run.events.some(e => typeof e !== 'string' && e.text === 'Прыгай!'), start, 180);
		const standing = structuredClone(run);
		frames(standing, 65);
		expect(standing.plates).toBe(2);
		frames(run, 10);
		frames(run, 1, { jump: true });
		frames(run, 54);
		expect(run.plates).toBe(3);
		expect(run.hero.grounded).toBe(true);
	});

	it('restarts the truck ride with full armor and the rescued kittens', () => {
		const run = createRun();
		until(run, () => run.phase === 'ride', playRoute);
		const { score, kills } = run;
		until(run, () => run.phase === 'lost', () => ({}), 1000);
		const retried = retry(run);
		expect(retried.phase).toBe('ride');
		expect(retried.rescued).toBe(3);
		expect(retried.plates).toBe(3);
		expect(retried.kills).toBe(kills);
		expect(retried.score).toBe(score);
		expect(retried.foes.length).toBe(0);
		expect(retried.hazards.length).toBe(0);
		until(retried, () => retried.phase === 'won', playRoute, 1800);
		expect(retried.stars).toBe(3);
	});

	it('distinguishes the cargo roof, cab, and road behind the truck', () => {
		const run = createRun();
		const road = run.hero.y;
		until(run, () => run.phase === 'ride', playRoute);
		const roof = run.hero.y;
		for (const x of [run.hero.x, run.dad.x, 620]) {
			run.shots.push({ x, y: roof - 5, vx: 0, vy: 14, age: 5, gear: 4 });
		}
		frames(run, 10);
		expect(run.effects.filter(e => e.name === 'blast').map(e => e.y)).toEqual([roof, roof + 10, road]);
	});

	it('drops remains to the road behind the truck and scrolls them out of view', () => {
		const run = createRun();
		const road = run.hero.y;
		until(run, () => run.phase === 'ride', playRoute);
		const roof = run.hero.y;
		const onRoof = (c: RunState['debris'][number]) =>
			c.part < 7 && !c.vx && !c.vy && c.x > 240 && c.x < 490 && c.y === roof;
		until(run, () => run.debris.some(onRoof), playRoute, 800);
		const piece = run.debris.find(onRoof);
		if (!piece) throw new Error('expected roof debris piece');
		until(run, () => piece.x > 520 && !piece.vy, playRoute, 120);
		expect(piece.y).toBeGreaterThanOrEqual(road);
		expect(run.debris.every(c => c.part !== 7 || c.y >= road)).toBe(true);
		const x = piece.x;
		frames(run, 4);
		expect(piece.x).toBeGreaterThan(x);
		until(run, () => !run.debris.includes(piece), playRoute, 90);
		expect(run.phase).toBe('ride');
	});

	it('lets a missed shot fall past the lift without an impact in midair', () => {
		const run = createRun(3);
		until(run, () => run.phase === 'ride', playRoute, 6000);
		run.shots.push({ x: 620, y: run.hero.y - 5, vx: 0, vy: 14, age: 5, gear: 4 });
		frames(run, 16);
		expect(run.shots.length).toBe(0);
		expect(run.effects.some(e => e.name === 'blast')).toBe(false);
	});

	it('gives time to escape the marked landing before the bakery boss hits the ground', () => {
		const run = createRun(3);
		until(run, () => run.phase === 'boss', playRoute);
		const retried = retry(run);
		const boss = retried.foes[0];
		until(retried, () => boss.y < retried.hero.y - 90, () => ({}), 180);
		const standing = structuredClone(retried);
		expect(boss.landing).toBe(retried.hero.x);
		frames(retried, 1, { dash: true, axis: 1 });
		frames(retried, 34);
		frames(standing, 35);
		expect(standing.plates).toBe(2);
		expect(retried.plates).toBe(3);
		expect(retried.hazards.some(h => h.kind === 'fire')).toBe(true);
	});

	const routes: [number, string, string[]][] = [
		[1, 'СНЕЖНЫЙ БАРОН', ['ram', 'frost', 'avalanche']],
		[2, 'ТОКАРЬ', ['current', 'coils', 'volley']],
		[3, 'ХЛЕБОЕД', ['pounce', 'oven', 'swarm']],
	];

	for (const [level, boss, attacks] of routes) {
		it(`completes route ${level} with three objectives, a combo and the bread delivery`, () => {
			const run = createRun(level, 1000);
			until(run, () => run.phase === 'boss', playRoute, 4500);
			expect(run.hero.x).toBeGreaterThan(10000);
			expect(run.rescued).toBe(3);
			expect(run.banner).toBe(boss);
			for (const attack of attacks) until(run, () => run.foes[0]?.attack === attack, playRoute, 250);
			until(run, () => run.phase === 'boarding', playRoute);
			expect(run.foes).toEqual([]);
			expect(run.hazards).toEqual([]);
			until(run, () => run.phase === 'ride', playRoute, 180);
			expect(run.plates).toBe(3);
			const kills = run.kills;
			until(run, () => run.phase === 'home', playRoute, 2300);
			expect(run.kills).toBeGreaterThan(kills);
			const score = run.score;
			until(run, () => run.phase === 'won', playRoute, 180);
			expect(run.stars).toBe(3);
			expect(run.bestCombo).toBeGreaterThanOrEqual(8);
			expect(run.score).toBeGreaterThan(score);
			expect(run.hp).toBeGreaterThan(0);
			expect(run.foes).toEqual([]);
		});
	}
});
