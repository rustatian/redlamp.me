import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import './assets/games/breadrun.js';

const game = globalThis.RedlampGames.breadrun;
const frames = (run, count, input = {}) => {
  for (let i = 0; i < count; i++) game.advance(run, 1 / 60, input);
};
const until = (run, condition, input, limit = 3600) => {
  for (let i = 0; i < limit; i++) {
    if (condition()) return;
    game.advance(run, 1 / 60, input(run));
  }
  assert.fail(`Timed out in ${run.phase} at x=${Math.floor(run.hero.x)}, hp=${run.hp}`);
};
const forward = () => ({ axis: 1, fire: true });
const playRoute = run => {
  const { hero, phase, goals, hazards } = run;
  const above = goals.some(g => !g.done && g.y < hero.y && g.x > hero.x && g.x - hero.x < 150);
  const wave = hazards.some(h => ['ice', 'rail', 'fire'].includes(h.kind) && !h.delay && Math.abs(h.x - hero.x) < 162);
  const vent = run.vents.some(v => v.x > hero.x && v.x - hero.x < 87 && (v.offset + run.time + 19) % 144 < 62);
  const charge = run.foes.some(z => z.jumpCue && z.action < 85);
  const landing = run.foes.some(z => z.attack === 'pounce' && z.y < hero.y - 90 && Math.abs(z.landing - hero.x) < 110);
  const overhead = hazards.some(h => Math.abs(h.x - hero.x) < 85 &&
    (h.kind === 'bolt' ? h.delay < 17 : (h.kind === 'bomb' || h.kind === 'icicle') && h.y > 200));
  return {
    axis: phase === 'boss' && (overhead || landing) ? (hero.x > run.shop + 320 ? -1 : 1)
      : phase === 'street' && !run.carrying ? 1 : 0,
    fire: true,
    jump: hero.grounded && (above || wave || charge || vent),
    down: !!run.carrying,
    dash: !above && !run.carrying && (overhead || landing),
    special: run.charge === 100 && run.foes.length > 0,
  };
};

describe('Поход за хлебом: arcade', () => {
  it('lets the player set the pace and leaves Dad beside him at the start', () => {
    const run = game.createRun();
    const x = run.hero.x;
    frames(run, 30);
    assert.equal(run.hero.x, x);
    assert.ok(run.dad.x < x);
    assert.equal(run.camera, 0);
    frames(run, 40, { axis: 1 });
    assert.ok(run.hero.x > x + 120);
    assert.ok(run.dad.x > x);
    assert.ok(run.camera > 0);
  });

  it('lands on a roof from underneath, then drops through it', () => {
    const run = game.createRun();
    const roof = run.platforms[0];
    run.hero.x = roof.x + roof.w / 2;
    const floor = run.hero.y;
    frames(run, 1, { jump: true });
    frames(run, 23);
    assert.ok(run.hero.y < roof.y);
    frames(run, 25);
    assert.equal(run.hero.y, roof.y);
    frames(run, 1, { down: true });
    frames(run, 32);
    assert.equal(run.hero.y, floor);
  });

  it('buffers taps between display frames and never repeats a dash on a long frame', () => {
    const run = game.createRun();
    const x = run.hero.x;
    game.advance(run, 1 / 240, { dash: true });
    game.advance(run, 1 / 240, {});
    game.advance(run, 1 / 120, {});
    assert.ok(run.hero.x > x);
    game.advance(run, 0.1, { dash: true });
    frames(run, 18);
    const end = run.hero.x;
    frames(run, 1, { dash: true });
    assert.equal(run.hero.x, end);
    assert.ok(end - x > 120 && end - x < 220);
  });

  it('keeps the direction of a mouse click that ends before the next tick', () => {
    const run = game.createRun();
    game.advance(run, 1 / 120, { fire: true, aim: { x: 30, y: 198 } });
    game.advance(run, 1 / 120);
    assert.equal(run.shots.length, 1);
    assert.ok(run.shots[0].vx < 0 && run.shots[0].vy < 0);
    frames(run, 10);
    assert.equal(run.shots.length, 1);
  });

  it('keeps combat and travel in sync at different display rates', () => {
    const travel = fps => {
      const run = game.createRun();
      for (let i = 0; i < fps * 5; i++) game.advance(run, 1 / fps, { axis: 1, fire: true });
      return [run.hero.x, run.hero.y, run.hp, run.score, run.kills, run.camera];
    };
    assert.deepEqual(travel(10), travel(60));
    assert.deepEqual(travel(144), travel(60));
  });

  it('keeps the attacker outside the boy, then spends one plate on the strike', () => {
    const run = game.createRun();
    const first = run.foes[0];
    run.foes.splice(1);
    first.x = run.hero.x + 90;
    until(run, () => first.bite, () => ({}), 60);
    frames(run, 10);
    // The armor extends past the boy's hand. Keep the attacker's head beyond it.
    assert.ok(first.x - run.hero.x > 65);
    assert.equal(run.plates, 3);
    assert.ok(!run.effects.some(e => e.name === 'claw'));
    until(run, () => run.effects.some(e => e.name === 'claw'), () => ({}), 30);
    const claw = run.effects.find(e => e.name === 'claw');
    assert.ok(claw.x > run.hero.x + 30 && claw.x < first.x);
    assert.equal(run.plates, 2);
    assert.equal(run.hp, 100);
    assert.ok(run.effects.some(fx => fx.name === 'shatter'));
    frames(run, 30);
    assert.equal(run.plates, 2);
    frames(run, 300);
    assert.ok(run.hp < 100);
  });

  it('lets the player jump away after a runner starts a bite', () => {
    const run = game.createRun();
    const runner = run.foes[1];
    until(run, () => runner.bite, () => ({}), 160);
    frames(run, 1, { jump: true });
    until(run, () => run.effects.some(e => e.name === 'claw'), () => ({}), 30);
    assert.equal(run.plates, 3);
    assert.ok(run.hero.y < runner.y - runner.h);
  });

  it('lets an enemy step back into view after the player lands on it', () => {
    const run = game.createRun();
    const walker = run.foes[0];
    walker.x = run.hero.x + 6;
    frames(run, 1);
    assert.ok(walker.x < run.hero.x + 25);
    assert.equal(walker.bite, 0);
    until(run, () => walker.bite, () => ({}), 20);
    assert.ok(walker.x > run.hero.x + 65);
    assert.equal(run.plates, 3);
  });

  it('keeps the second attacker behind the first during a bite', () => {
    const run = game.createRun();
    const [walker, runner] = run.foes;
    walker.x = run.hero.x + 90;
    runner.x = walker.x + 40;
    until(run, () => run.plates < 3, () => ({}), 90);
    assert.ok(Math.abs(walker.x - runner.x) > walker.w + runner.w);
    assert.notEqual(!!walker.bite, !!runner.bite);
  });

  it('releases the first kitten once and keeps the rescued cat when the player turns around', () => {
    const run = game.createRun();
    frames(run, 58, { axis: 1, fire: true });
    assert.equal(run.rescued, 1);
    frames(run, 30, { axis: -1 });
    frames(run, 30, { axis: 1 });
    assert.equal(run.rescued, 1);
  });

  it('lets the player pass two encounters with enemies still alive and never repeats them on retreat', () => {
    const run = game.createRun();
    frames(run, 400, { axis: 1 });
    assert.equal(run.phase, 'street');
    assert.ok(run.hero.x > 1750);
    assert.ok(run.foes.length > 0);
    const { pack } = run;
    frames(run, 55, { axis: -1 });
    frames(run, 50, { axis: 1 });
    assert.equal(run.pack, pack);
  });

  it('only closes the circuit on landing and discharges the active rail', () => {
    const run = game.createRun(2);
    until(run, () => run.hazards.some(h => h.kind === 'rail' && h.delay > 0), forward, 300);
    const lamp = run.goals[0];
    Object.assign(run.hero, { x: lamp.x, y: lamp.y - 23, grounded: false, vy: 1, vx: 0 });
    frames(run, 1);
    assert.equal(run.rescued, 0);
    until(run, () => run.hero.grounded, forward, 30);
    assert.equal(run.rescued, 1);
    assert.equal(run.hazards.some(h => h.kind === 'rail'), false);
  });

  it('shocks an emerging enemy when the player lights a lamp', () => {
    const run = game.createRun(2);
    until(run, () => run.rescued === 1, playRoute);
    const target = run.foes.find(z => z.wait > 0);
    assert.ok(target);
    const hp = target.hp;
    until(run, () => target.wait === 0, () => ({}), 60);
    assert.ok(target.hp < hp);
    assert.ok(run.effects.some(e => e.name === 'arc' && e.age === 0));
  });

  it('requires a handoff for a rooftop present and warns before debris falls in the bakery', () => {
    const run = game.createRun(3);
    until(run, () => run.hero.x >= 270, forward, 90);
    frames(run, 1, { ...forward(), jump: true });
    until(run, () => run.carrying, forward, 90);
    assert.equal(run.rescued, 0);
    assert.ok(run.hazards.some(h => h.kind === 'bomb' && h.delay > 0));
    until(run, () => run.rescued === 1, () => ({ fire: true, down: true }), 40);
    assert.equal(run.carrying, null);
    assert.ok(Math.abs(run.dad.x - run.hero.x) < 40);
  });

  it('moves a stationary player on a conveyor and lets them jump clear of a hot vent', () => {
    const run = game.createRun(3);
    const roof = run.platforms[0], vent = run.vents[0];
    Object.assign(run.hero, { x: vent.x, y: roof.y });
    frames(run, 10);
    assert.ok(run.hero.x > vent.x + 10);
    assert.equal(run.hero.y, roof.y);
    run.hero.x = vent.x;
    run.hero.y = run.dad.y;
    run.time = 132 - vent.offset;
    const still = structuredClone(run);
    frames(still, 15);
    assert.equal(still.plates, 2);
    frames(run, 1, { jump: true });
    frames(run, 14);
    assert.equal(run.plates, 3);
  });

  it('shatters barrels in a chain reaction without awarding the same kill twice', () => {
    const run = game.createRun();
    const barrel = run.barrels[0];
    const count = run.barrels.length;
    run.barrels[1].x = barrel.x + 82;
    run.foes.splice(1);
    run.foes[0].x = barrel.x + 185;
    run.shots.push({ x: barrel.x - 35, y: barrel.y - 22, vx: 80, vy: 0, age: 2, gear: 0 });
    frames(run, 1);
    assert.equal(run.kills, 1);
    assert.equal(run.barrels.length, count - 2);
    assert.equal(run.effects.filter(fx => fx.name === 'blast').length, 2);
    assert.ok(run.debris.some(c => c.part === 0));
    frames(run, 90);
    assert.equal(run.kills, 1);
  });

  it('bursts АКУЛА at the street contact point and catches a nearby enemy once', () => {
    const run = game.createRun();
    const x = run.hero.x + 100, y = run.hero.y;
    run.hero.gear = 4;
    run.foes[0].x = x + 70;
    frames(run, 1, { fire: true, aim: { x, y } });
    until(run, () => !run.shots.length, () => ({}), 15);
    const blasts = run.effects.filter(e => e.name === 'blast');
    assert.equal(blasts.length, 1);
    assert.equal(blasts[0].y, y);
    assert.ok(Math.abs(blasts[0].x - x) < .01);
    assert.equal(run.events.filter(e => e === 'boom').length, 1);
    assert.equal(run.kills, 1);
  });

  it('lets АКУЛА cross a platform from below but bursts on its top', () => {
    const run = game.createRun();
    const roof = run.platforms[0];
    const shot = { x: roof.x + 100, y: roof.y + 4, vx: 3, vy: -11, gear: 4, age: 5 };
    run.shots.push(shot);
    frames(run, 1);
    assert.equal(run.shots.length, 1);
    shot.vy = 11;
    frames(run, 1);
    assert.equal(run.shots.length, 0);
    assert.equal(run.effects.find(e => e.name === 'blast')?.y, roof.y);
  });

  it('allows one slash through multiple enemies and rejects a second hit on the same target', () => {
    const run = game.createRun();
    const [target, other] = run.foes;
    target.hp = 150;
    target.x = run.hero.x + 90;
    other.x = run.hero.x + 136;
    frames(run, 1, { dash: true });
    frames(run, 15);
    assert.equal(run.kills, 1);
    assert.equal(target.hp, 54);
    assert.equal(run.plates, 3);
  });

  it('lands the diving attack on the street below a roof', () => {
    const run = game.createRun();
    const roof = run.platforms[0];
    Object.assign(run.hero, { x: roof.x + 20, y: roof.y });
    run.foes[0].x = run.hero.x + 83;
    frames(run, 1, { down: true });
    assert.equal(run.kills, 0);
    frames(run, 12);
    assert.equal(run.kills, 1);
    assert.ok(run.effects.some(e => e.name === 'shatter'));
  });

  it('leaves a frozen final score when the family falls', () => {
    const run = game.createRun();
    until(run, () => run.phase === 'lost', () => ({}), 1200);
    const { score, time } = run;
    frames(run, 120, forward());
    assert.equal(run.hp, 0);
    assert.equal(run.score, score);
    assert.equal(run.time, time);
    assert.equal(run.stars, 0);
  });

  it('restarts at the bakery after defeat and removes points from the failed attempt', () => {
    const run = game.createRun();
    until(run, () => run.phase === 'boss', forward);
    const { score, rescued } = run;
    run.score += 999;
    run.hp = 1;
    run.plates = 0;
    until(run, () => run.phase === 'lost', () => ({}), 600);
    const retry = game.retry(run);
    assert.equal(retry.phase, 'boss');
    assert.equal(retry.score, score);
    assert.equal(retry.rescued, rescued);
    assert.equal(retry.hp, 100);
    assert.equal(retry.foes.length, 1);
    assert.equal(retry.foes[0].kind, 'boss');
    assert.equal(retry.hazards.length, 0);
  });

  it('keeps the whole player below the HUD on a rooftop jump', () => {
    const run = game.createRun(2);
    until(run, () => run.rescued === 1, playRoute);
    const roof = run.hero.y;
    frames(run, 1, { jump: true });
    until(run, () => run.hero.vy >= 0, () => ({}), 30);
    assert.ok(roof - run.hero.y > 55);
    assert.ok(run.hero.y - 100 >= 82);
  });

  it('gives time to react to the jump signal and clear the first charge', () => {
    const run = game.createRun();
    until(run, () => run.phase === 'boss', playRoute);
    const start = () => ({});
    until(run, () => run.events.some(e => e.text === 'Прыгай!'), start, 180);
    const standing = structuredClone(run);
    frames(standing, 65);
    assert.equal(standing.plates, 2);
    frames(run, 10);
    frames(run, 1, { jump: true });
    frames(run, 54);
    assert.equal(run.plates, 3);
    assert.equal(run.hero.grounded, true);
  });

  it('restarts the truck ride with full armor and the rescued kittens', () => {
    const run = game.createRun();
    until(run, () => run.phase === 'ride', playRoute);
    const { score, kills } = run;
    until(run, () => run.phase === 'lost', () => ({}), 1000);
    const retry = game.retry(run);
    assert.equal(retry.phase, 'ride');
    assert.equal(retry.rescued, 3);
    assert.equal(retry.plates, 3);
    assert.equal(retry.kills, kills);
    assert.equal(retry.score, score);
    assert.equal(retry.foes.length, 0);
    assert.equal(retry.hazards.length, 0);
    until(retry, () => retry.phase === 'won', playRoute, 1800);
    assert.equal(retry.stars, 3);
  });

  it('distinguishes the cargo roof, cab, and road behind the truck', () => {
    const run = game.createRun();
    const road = run.hero.y;
    until(run, () => run.phase === 'ride', playRoute);
    const roof = run.hero.y;
    for (const x of [run.hero.x, run.dad.x, 620]) {
      run.shots.push({ x, y: roof - 5, vx: 0, vy: 14, age: 5, gear: 4 });
    }
    frames(run, 10);
    assert.deepEqual(run.effects.filter(e => e.name === 'blast').map(e => e.y), [roof, roof + 10, road]);
  });

  it('drops remains to the road behind the truck and scrolls them out of view', () => {
    const run = game.createRun();
    const road = run.hero.y;
    until(run, () => run.phase === 'ride', playRoute);
    const roof = run.hero.y;
    const onRoof = c => c.part < 7 && !c.vx && !c.vy && c.x > 240 && c.x < 490 && c.y === roof;
    until(run, () => run.debris.some(onRoof), playRoute, 800);
    const piece = run.debris.find(onRoof);
    until(run, () => piece.x > 520 && !piece.vy, playRoute, 120);
    assert.ok(piece.y >= road);
    assert.ok(run.debris.every(c => c.part !== 7 || c.y >= road));
    const x = piece.x;
    frames(run, 4);
    assert.ok(piece.x > x);
    until(run, () => !run.debris.includes(piece), playRoute, 90);
    assert.equal(run.phase, 'ride');
  });

  it('lets a missed shot fall past the lift without an impact in midair', () => {
    const run = game.createRun(3);
    until(run, () => run.phase === 'ride', playRoute, 6000);
    run.shots.push({ x: 620, y: run.hero.y - 5, vx: 0, vy: 14, age: 5, gear: 4 });
    frames(run, 16);
    assert.equal(run.shots.length, 0);
    assert.ok(!run.effects.some(e => e.name === 'blast'));
  });

  it('gives time to escape the marked landing before the bakery boss hits the ground', () => {
    const run = game.createRun(3);
    until(run, () => run.phase === 'boss', playRoute);
    const retry = game.retry(run);
    const boss = retry.foes[0];
    until(retry, () => boss.y < retry.hero.y - 90, () => ({}), 180);
    const standing = structuredClone(retry);
    assert.equal(boss.landing, retry.hero.x);
    frames(retry, 1, { dash: true, axis: 1 });
    frames(retry, 34);
    frames(standing, 35);
    assert.equal(standing.plates, 2);
    assert.equal(retry.plates, 3);
    assert.ok(retry.hazards.some(h => h.kind === 'fire'));
  });

  for (const [level, boss, attacks] of [
    [1, 'СНЕЖНЫЙ БАРОН', ['ram', 'frost', 'avalanche']],
    [2, 'ТОКАРЬ', ['current', 'coils', 'volley']],
    [3, 'ХЛЕБОЕД', ['pounce', 'oven', 'swarm']],
  ]) {
    it(`completes route ${level} with three objectives, a combo and the bread delivery`, () => {
      const run = game.createRun(level, 1000);
      until(run, () => run.phase === 'boss', playRoute, 4500);
      assert.ok(run.hero.x > 10000);
      assert.equal(run.rescued, 3);
      assert.equal(run.banner, boss);
      for (const attack of attacks) until(run, () => run.foes[0]?.attack === attack, playRoute, 250);
      until(run, () => run.phase === 'boarding', playRoute);
      assert.deepEqual(run.foes, []);
      assert.deepEqual(run.hazards, []);
      until(run, () => run.phase === 'ride', playRoute, 180);
      assert.equal(run.plates, 3);
      const kills = run.kills;
      until(run, () => run.phase === 'home', playRoute, 2300);
      assert.ok(run.kills > kills);
      const score = run.score;
      until(run, () => run.phase === 'won', playRoute, 180);
      assert.equal(run.stars, 3);
      assert.ok(run.bestCombo >= 8);
      assert.ok(run.score > score);
      assert.ok(run.hp > 0);
      assert.deepEqual(run.foes, []);
    });
  }
});
