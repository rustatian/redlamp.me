// Поход за хлебом. Simulation coordinates are pixels in the sprite sheet.
(() => {
  'use strict';
  const W = 768, H = 480, SCALE = 3;
  const STREET = 396, ROOF = 282, BLOCK = 1600, ROAD_SPEED = 8;
  const SIZE = .75, HAND = 44 * SIZE, HEIGHT = 84 * SIZE;
  const vehicleRoofs = [{ x: 161, y: ROOF + 10, w: 78 }, { x: 239, y: ROOF, w: 253 }];
  const KICK_COOLDOWN = 61, KICK_FRAME = 5;
  const SPIT_WINDUP = 42, SPIT_RELEASE = 68;
  const DAD_FART_LINE = 'Я ПОМОЙМУ УСРАЛСЯ!';
  const kicking = d => KICK_COOLDOWN - d.kick < 4 * KICK_FRAME;
  const sockets = [[50, 78], [60, 44], [53, 11]];
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const approach = (x, target, step) => x + clamp(target - x, -step, step);
  // Roofs are [left, height above ground, width]. Each pack enters once as the
  // player passes its position. A minus sign sends the enemy in from the rear.
  const routes = [
    {
      title: 'ДВОР', section: 'КВАРТАЛ', goal: 'Котята', hint: 'Разбей клетки и подбеги к котятам',
      boss: 'СНЕЖНЫЙ БАРОН', pattern: ['ram', 'frost', 'avalanche'],
      board: 'В ФУРГОН!', ride: 'ПРИКРОЙ ФУРГОН!', line: 'НА БАААЗУ!',
      entrances: [355, 715, 1080, 1390],
      blocks: [
        { roofs: [[475, 110, 226], [930, 78, 186]], goal: 346, packs: ['walker runner', 'spitter walker', '-runner leaper', 'brute'] },
        { roofs: [[135, 72, 196], [445, 134, 262], [1050, 110, 276]], packs: ['runner bat bat', '-walker spitter', 'leaper runner -bat', 'brute walker'] },
        { roofs: [[378, 128, 300], [798, 92, 162], [1340, 110, 210]], packs: ['bat leaper', 'brute runner', '-runner spitter', 'walker walker leaper'] },
        { roofs: [[114, 88, 192], [561, 132, 254], [920, 94, 224]], goal: 688, packs: ['walker -bat runner', 'brute bat', '-leaper spitter', 'runner runner'] },
        { roofs: [[248, 96, 266], [1210, 88, 224]], packs: ['leaper brute', 'spitter -runner bat', '-leaper walker spitter', 'brute bat runner'] },
        { roofs: [[68, 84, 210], [360, 134, 158], [670, 104, 196], [1130, 131, 322]], packs: ['bat bat leaper', '-runner brute', 'walker spitter bat', '-bat leaper runner'] },
        { roofs: [[302, 119, 251], [860, 86, 223]], goal: 1200, packs: ['brute runner', 'bat -runner walker', 'brute leaper', '-leaper spitter bat'] },
      ],
    },
    {
      title: 'МЕТРО', section: 'ПЕРЕГОН', goal: 'Фонари', hint: 'Зажги фонари, чтобы обесточить рельсы',
      boss: 'ТОКАРЬ', pattern: ['current', 'coils', 'volley'],
      board: 'В ПОЕЗД!', ride: 'НА КРЫШУ ПОЕЗДА!', line: 'ДВЕРИ ЗАКРЫВАЮТСЯ!',
      entrances: [355, 612, 1070, 1320],
      blocks: [
        { roofs: [[302, 110, 226], [655, 143, 254], [1042, 98, 388]], goal: 420, packs: ['runner bat', 'spitter walker', 'leaper -bat', 'brute runner'] },
        { roofs: [[61, 93, 412], [665, 80, 204], [1000, 129, 263], [1380, 96, 210]], packs: ['bat bat spitter', 'runner -leaper', 'spitter brute', '-runner bat walker'] },
        { roofs: [[164, 128, 310], [612, 107, 332], [1200, 90, 237]], packs: ['leaper bat -bat', 'walker spitter runner', '-runner brute', 'bat leaper leaper'] },
        { roofs: [[55, 84, 180], [347, 131, 209], [711, 109, 266], [1100, 142, 288]], goal: 844, packs: ['brute bat', 'runner bat bat', 'spitter -leaper', '-runner brute walker'] },
        { roofs: [[27, 122, 386], [555, 77, 146], [826, 119, 231], [1221, 142, 315]], packs: ['-bat bat leaper', 'runner spitter', 'brute leaper runner', '-runner -bat spitter'] },
        { roofs: [[154, 87, 292], [613, 141, 409], [1196, 100, 292]], packs: ['bat brute', 'walker spitter -bat', 'leaper runner leaper', 'brute -bat runner'] },
        { roofs: [[55, 97, 247], [437, 146, 185], [740, 112, 262], [1130, 131, 296]], goal: 1278, packs: ['runner -bat spitter', 'brute leaper bat', '-runner leaper bat', 'brute runner -bat'] },
        { roofs: [[11, 84, 350], [534, 106, 192], [859, 148, 180], [1160, 109, 242]], packs: ['leaper brute runner', 'bat bat -leaper', 'spitter runner bat', 'brute -runner spitter'] },
      ],
    },
    {
      title: 'ХЛЕБЗАВОД', section: 'ЦЕХ', goal: 'Подарки', hint: 'Найди подарки и отнеси их папе',
      boss: 'ХЛЕБОЕД', pattern: ['pounce', 'oven', 'swarm'],
      board: 'В ЛИФТ!', ride: 'ДЕРЖИСЬ НА ЛИФТЕ!', line: 'А ЛИФТ ТОЧНО ВЫДЕРЖИТ?',
      entrances: [355, 811, 1060, 1305],
      blocks: [
        { roofs: [[302, 110, 226], [820, 86, 354], [1310, 127, 196]], goal: 420, packs: ['leaper brute', 'spitter -bat runner', '-leaper walker spitter', 'brute bat runner'] },
        { roofs: [[81, 132, 286], [662, 79, 345], [1170, 121, 332]], packs: ['brute runner bat', 'spitter leaper', '-leaper bat runner', 'brute spitter'] },
        { roofs: [[53, 89, 403], [665, 133, 216], [1081, 92, 427]], packs: ['bat bat -runner', 'leaper brute bat', 'runner -bat spitter', 'brute runner leaper'] },
        { roofs: [[188, 107, 242], [793, 113, 407], [1323, 74, 182]], goal: 576, packs: ['walker brute -runner', 'bat leaper spitter', 'brute bat -bat', 'runner leaper -runner'] },
        { roofs: [[34, 128, 358], [546, 79, 283], [979, 128, 244], [1398, 102, 166]], packs: ['runner spitter bat', 'brute -leaper runner', 'leaper runner -bat', 'brute spitter bat'] },
        { roofs: [[153, 79, 321], [722, 111, 369], [1235, 147, 272]], packs: ['brute brute', 'leaper bat -runner', 'spitter leaper runner', 'bat brute -leaper'] },
        { roofs: [[72, 83, 192], [460, 131, 425], [1189, 108, 346]], packs: ['leaper runner -leaper', 'spitter brute bat', 'brute runner -runner', 'bat bat leaper spitter'] },
        { roofs: [[102, 119, 235], [476, 76, 182], [904, 129, 361], [1382, 98, 187]], goal: 1084, packs: ['spitter leaper runner', 'brute runner bat', 'runner bat -runner', 'leaper brute -bat'] },
        { roofs: [[146, 78, 196], [539, 121, 371], [1084, 88, 343]], packs: ['brute walker bat', 'bat -bat runner spitter', 'runner brute leaper', 'brute -leaper spitter'] },
      ],
    },
  ];
  const kits = [
    { title: 'ИСКРА', delay: 7, speed: 22, damage: 13, flash: 0 },
    { title: 'МОЛНИЯ', delay: 9, speed: 27, damage: 24, flash: 1 },
    { title: 'ДРАКОН', delay: 8, speed: 18, damage: 17, flash: 0 },
    { title: 'МОЛОКО', delay: 4, speed: 22, damage: 11, flash: 2 },
    { title: 'АКУЛА', delay: 23, speed: 14, damage: 78, flash: 0 },
  ];
  const cast = {
    walker: { hp: 39, speed: 1.55, w: 17, h: 59, sprite: 0, stride: 7, windup: 20 },
    runner: { hp: 39, speed: 4.6, w: 17, h: 45, sprite: 1, stride: 11, windup: 16 },
    spitter: { hp: 52, speed: 1.8, w: 17, h: 64, sprite: 2, stride: 7, windup: 19 },
    leaper: { hp: 44, speed: 2.8, w: 16, h: 53, sprite: 3, stride: 10, windup: 17 },
    brute: { hp: 142, speed: 1.65, w: 27, h: 82, sprite: 4, stride: 8, windup: 25 },
    bat: { hp: 26, speed: 3.3, w: 18, h: 32, sprite: 5, windup: 16 },
    boss: { w: 80, h: 151 },
  };
  const foe = (kind, x, y = STREET) => ({
    ...cast[kind], kind, x, y, dir: -1, age: 0, vy: 0, hit: 0, ice: 0,
    action: 0, bite: 0, push: 0, wait: 0, cut: false,
  });
  const createRun = (level = 1, score = 0) => {
    const route = routes[level - 1], shop = route.blocks.length * BLOCK;
    const platforms = [], goals = [], items = [], barrels = [], vents = [];
    route.blocks.forEach(({ roofs, goal }, i) => {
      const base = i * BLOCK;
      for (const [j, [left, height, w]] of roofs.entries()) {
        const x = base + left, y = STREET - height;
        const belt = level === 3 ? ((i + j) % 2 ? -1 : 1) : 0;
        platforms.push({ x, y, w, belt });
        if (j === roofs.length - 1 && !(goal >= left && goal <= left + w)) {
          items.push({ x: x + w / 2, y, kind: ['shield', 3, 2, 'tea'][i % 4] });
        }
      }
      if (goal) {
        const x = base + goal;
        const y = platforms.find(r => x >= r.x && x <= r.x + r.w)?.y ?? STREET;
        goals.push({ x, y, open: level !== 1, done: false, index: goals.length, block: i });
      }
      items.push({ x: base + (i % 2 ? 981 : 616), y: STREET, kind: [4, 1, 2, 3][i % 4] });
      barrels.push({ x: base + 754, y: STREET }, { x: base + (i % 2 ? 890 : 1350), y: STREET });
      if (level === 3) {
        for (const left of [roofs[0][0] + 74, roofs[1][0] + 96, 1450]) vents.push({ x: base + left, offset: left % 120 });
      }
    });
    return {
      level, route, shop, phase: 'street', time: 0, phaseTime: 0, clock: 0,
      hero: { x: 162, y: STREET, dir: 1, vx: 0, vy: 0, grounded: true, grace: 6, buffer: 0,
        dash: 0, rest: 0, dive: false, cooldown: 0, angle: 0, gear: 0, power: 0, firing: 0, flash: 0 },
      dad: { x: 64, y: STREET, dir: 1, moving: false, kick: 0, text: 'ПОГНАЛИ ЗА БУЛКАМИ!', chat: 106 },
      camera: 0, pack: 0, vents, hp: 100, plates: 3, forged: 0, hurt: 0,
      score, checkpoint: { phase: 'street', score }, kills: 0, combo: 0, comboTime: 0, bestCombo: 0, charge: 35,
      rescued: 0, carrying: null, stars: 0, goals, platforms, items, barrels,
      foes: [foe('walker', 534), foe('runner', 697)], shots: [], hazards: [],
      effects: [], debris: [], events: [], pending: {}, shake: 0, stop: 0,
      banner: '', bannerTime: 0, seed: 1217 + level,
    };
  };

  // The simulation never samples the renderer's clock or random state.
  const random = s => (s.seed = s.seed * 16807 % 2147483647) / 2147483647;
  const pick = (s, list) => list[Math.floor(random(s) * list.length)];
  const talk = (s, text) => {
    s.dad.text = text;
    s.dad.chat = 82;
  };
  const announce = (s, text) => {
    s.banner = text;
    s.bannerTime = 87;
    s.events.push({ text });
  };
  const fx = (s, name, x, y, life, dir = 1, size = 1) => {
    const effect = { name, x, y, life, dir, size, age: 0 };
    s.effects.push(effect);
    return effect;
  };
  const points = (s, text, target = s.hero) => {
    const height = target === s.hero ? 110 : target.h + 30;
    fx(s, 'points', target.x, target.y - height, 44).text = text;
  };
  const chip = (s, part, x, y, vx, vy, floor, life, variant = 0) => {
    s.debris.push({ part, variant, x, y, vx, vy, floor, spin: random(s) - 0.5, angle: 0, life, bounced: false });
  };
  const burst = (s, x, y, kind, n) => {
    for (let i = 0; i < n; i++) {
      chip(s, kind + i % 3, x, y, (random(s) - .5) * 15, -3 - random(s) * 10, STREET, 25 + i * 2);
    }
  };
  const explode = (s, x, y, scale = 1) => {
    fx(s, 'blast', x, y, 39, pick(s, [1, -1]), scale);
    burst(s, x, y, 12, 9);
    s.shake = Math.max(s.shake, 8);
    s.events.push('boom');
  };
  const hit = (s, z, damage, dir, force = 1) => {
    if (z.hp <= 0 || z.wait > 0) return;
    z.hp -= damage;
    z.hit = 5;
    const machine = z.kind === 'boss';
    const y = z.y - z.h * .57;
    if (!machine) z.push = dir * (z.kind === 'brute' ? 1 : 3.5) * force;
    if (machine) fx(s, 'spark', z.x - dir * z.w, y, 8, dir, .62);
    else fx(s, 'blood', z.x - dir * 9, y, 13, dir, .68);
    if (z.hp > 0) return;
    s.combo = s.comboTime ? s.combo + 1 : 1;
    s.bestCombo = Math.max(s.bestCombo, s.combo);
    s.comboTime = 125;
    s.charge = Math.min(100, s.charge + 8);
    s.kills++;
    const reward = machine ? 5000 : (z.kind === 'brute' ? 300 : 100) * Math.min(8, s.combo);
    s.score += reward;
    points(s, `+${reward}`, z);
    s.stop = Math.max(s.stop, machine ? 9 : force > 1 ? 4 : 2);
    s.events.push('crunch');
    if (machine) {
      s.wreck = z.x;
      return;
    }
    const scale = z.kind === 'brute' ? 1.4 : 1;
    fx(s, 'blood', z.x, y, 21, dir, scale * 1.35);
    chip(s, 7, z.x, STREET, 0, 0, STREET, 1800);
    for (let i = 0; i < 11; i++) {
      const part = Math.min(i, 6);
      chip(s, part, z.x, y, (random(s) - .42) * 12 + dir * 2, -2 - random(s) * 10, STREET + random(s) * 12, 1350, z.sprite);
    }
    if (z.ice) burst(s, z.x, y, 9, 10);
    if (s.phase !== 'street') return;
    if (s.kills % 12 === 0) s.items.push({ x: z.x, y: STREET, kind: 'tea' });
    else if (s.kills % 9 === 0) s.items.push({ x: z.x, y: STREET, kind: pick(s, [1, 2, 3, 4]) });
  };
  const shock = (s, x, y, reach, strength) => {
    for (const z of s.foes) {
      if (Math.abs(z.x - x) <= reach + z.w && Math.abs(z.y - z.h / 2 - y) < reach + z.h / 2) {
        hit(s, z, strength, z.x > x ? 1 : -1, 2);
      }
    }
  };
  const detonate = (s, drum) => {
    s.barrels.splice(s.barrels.indexOf(drum), 1);
    explode(s, drum.x, drum.y - 38, 1.18);
    shock(s, drum.x, drum.y - 40, 165, 115);
    const next = s.barrels.find(b => Math.abs(b.x - drum.x) <= 165);
    if (next) detonate(s, next);
  };
  const hurt = (s, victim, dir, damage) => {
    if (s.hurt || s.hero.dash || s.hp <= 0) return;
    s.hurt = 56;
    s.shake = 7;
    s.stop = 4;
    if (s.plates > 0) {
      s.plates--;
      const [dx, dy] = sockets[s.plates];
      const x = s.hero.x + s.hero.dir * dx * SIZE, y = s.hero.y - dy * SIZE;
      fx(s, 'shatter', x, y, 22, s.hero.dir, .38);
      burst(s, x, y, 9, 12);
      s.events.push('glass');
    } else {
      s.hp = Math.max(0, s.hp - damage);
      fx(s, 'blood', victim.x - dir * 9, victim.y - HAND, 13, dir, .54);
      s.events.push('hurt');
      talk(s, pick(s, ['СРАЩО!', 'УКУСИЛИ ЗА ЯЙЦО!', DAD_FART_LINE]));
    }
  };
  const targetY = z => z.y - z.h * .52;
  const aim = (s, input) => {
    const p = s.hero;
    let best = Infinity;
    let angle = p.dir === 1 ? 0 : Math.PI;
    const consider = (x, y, cost) => {
      if (x < s.camera - 4 || x > s.camera + W + 4) return;
      const dx = x - p.x, dy = y - p.y + HAND;
      const rank = Math.hypot(dx, dy) + cost;
      if (rank >= best) return;
      angle = Math.atan2(dy, dx);
      best = rank;
    };
    if (input.aim) return Math.atan2(input.aim.y - p.y + HAND, input.aim.x + s.camera - p.x);
    for (const z of s.foes) {
      if (z.hp > 0 && !z.wait) consider(z.x, targetY(z), 0);
    }
    for (const g of s.goals) if (!g.open) consider(g.x, g.y - 25, -50);
    for (const b of s.barrels) consider(b.x, b.y - 26, 80);
    return angle;
  };
  const fire = (s, input) => {
    const p = s.hero, gear = p.gear, kit = kits[gear];
    p.angle = aim(s, input);
    p.dir = Math.cos(p.angle) < 0 ? -1 : 1;
    p.cooldown = kit.delay;
    p.firing = Math.max(kit.delay, 6);
    for (const offset of gear === 2 ? [-.19, 0, .19] : [0]) {
      const a = p.angle + offset;
      s.shots.push({ x: p.x, y: p.y - HAND, vx: Math.cos(a) * kit.speed, vy: Math.sin(a) * kit.speed, gear, age: 0 });
    }
    chip(s, 8, p.x + 8 * p.dir, p.y - HAND, -p.dir * (2 + random(s) * 3), -4, p.grounded && s.phase !== 'ride' ? p.y : STREET, 36);
    s.events.push(gear === 4 ? 'launch' : gear === 1 ? 'zap' : 'shot');
  };

  // Intersect the actual path during the tick. Objects may overlap or be thinner than one step.
  const crossing = (b, x, y, w, h) => {
    let enter = 0, exit = 1;
    for (const [pos, delta, low, high] of [[b.x, b.vx, x - w, x + w], [b.y, b.vy, y - h, y]]) {
      if (delta === 0) {
        if (pos < low || pos > high) return Infinity;
        continue;
      }
      const a = (low - pos) / delta, c = (high - pos) / delta;
      enter = Math.max(enter, Math.min(a, c));
      exit = Math.min(exit, Math.max(a, c));
    }
    return enter <= exit ? enter : Infinity;
  };
  const stepShots = s => {
    const shaft = s.phase === 'ride' && s.level === 3;
    s.shots = s.shots.filter(b => {
      let first = Infinity, object;
      if (b.gear === 4 && b.vy > 0) {
        if (!shaft && b.y <= STREET && b.y + b.vy >= STREET) first = (STREET - b.y) / b.vy;
        for (const { x, y, w } of s.phase === 'ride' ? vehicleRoofs : s.platforms) {
          first = Math.min(first, crossing(b, x + w / 2, y, w / 2, 0));
        }
      }
      const check = (o, w, h) => {
        const t = crossing(b, o.x, o.y, w, h);
        if (t < first) {
          first = t;
          object = o;
        }
      };
      for (const z of s.foes) if (z.hp > 0 && !z.wait) check(z, z.w, z.h);
      for (const drum of s.barrels) check(drum, 20, 54);
      for (const cage of s.goals) if (!cage.open) check(cage, 28, 54);
      b.x += b.vx * Math.min(1, first);
      b.y += b.vy * Math.min(1, first);
      b.age++;
      if (b.gear === 4 && b.age % 2 === 0) fx(s, 'dust', b.x, b.y, 16, -1, .53);
      if (first === Infinity) return b.age < 66 && b.x > s.camera - 80 && b.x < s.camera + W + 80 && b.y > 0 && b.y < (shaft ? H : STREET + 8);
      if (object?.kind) {
        if (b.gear === 3 && object.kind !== 'boss') object.ice = 95;
        if (b.gear === 1) {
          let from = object;
          for (const z of s.foes) {
            if (z === object || z.wait || z.hp <= 0 || Math.abs(z.x - from.x) > 205) continue;
            const arc = fx(s, 'arc', from.x, targetY(from), 10);
            arc.to = { x: z.x, y: targetY(z) };
            hit(s, z, 17, 1);
            from = z;
          }
        }
        if (b.gear !== 4) hit(s, object, kits[b.gear].damage, Math.sign(b.vx));
      } else if (object?.open === false) {
        object.open = true;
        burst(s, object.x, object.y - 20, 12, 10);
        s.events.push('glass');
      } else if (object) {
        detonate(s, object);
      }
      if (b.gear === 4) {
        explode(s, b.x, b.y);
        shock(s, b.x, b.y, 112, kits[4].damage);
      }
      return false;
    });
  };

  const moveHero = (s, input) => {
    const p = s.hero;
    const ride = s.phase === 'ride';
    const floor = ride ? ROOF : STREET;
    const axis = input.axis || 0;
    if (p.power) {
      p.power--;
      if (!p.power) p.gear = 0;
    }
    if (p.cooldown) p.cooldown--;
    if (p.firing) p.firing--;
    if (p.flash) p.flash--;
    if (p.rest) p.rest--;
    if (input.jump) p.buffer = 7;
    if (p.grounded) p.grace = 6;
    else if (p.grace) p.grace--;
    if (input.dash && !p.rest) {
      p.dash = 11;
      p.rest = 66;
      p.dir = axis || p.dir;
      p.vy = 0;
      p.dive = false;
      for (const z of s.foes) z.cut = false;
      fx(s, 'slash', p.x + p.dir * 47, p.y - HAND, 16, p.dir, .9);
      s.events.push('dash');
    }
    if (p.dash) {
      p.vx = 0;
      p.x += 15 * p.dir;
      if (p.dash % 2) fx(s, 'echo', p.x - p.dir * 17, p.y, 9, p.dir, SIZE);
      for (const z of s.foes) {
        if (z.cut || z.wait || Math.abs(z.x - p.x) > HAND + z.w || p.y < z.y - z.h || p.y - HEIGHT > z.y) continue;
        z.cut = true;
        hit(s, z, 96, p.dir, 2);
      }
      for (const g of s.goals) if (!g.open && Math.abs(g.x - p.x) < 49 && Math.abs(g.y - p.y) < 64) {
        g.open = true;
        burst(s, g.x, g.y - 25, 12, 8);
      }
      p.dash--;
    } else {
      p.vx = approach(p.vx, axis * 4.65, axis ? 1.36 : 1.9);
      p.x += p.vx;
      if (s.level === 3 && p.grounded && p.y < floor) {
        const belt = s.platforms.find(r => r.y === p.y && p.x >= r.x && p.x <= r.x + r.w);
        if (belt) p.x += belt.belt * 1.65;
      }
      if (axis && (!p.firing || !input.fire)) {
        p.firing = 0;
        p.dir = axis;
      }
      if (p.buffer && p.grace) {
        // A shorter leap from a rooftop keeps the character below the HUD.
        p.vy = p.y < STREET ? -10.3 : -14.65;
        p.buffer = p.grace = 0;
        fx(s, 'dust', p.x, p.y, 18, -p.dir);
        s.events.push('jump');
      } else if (p.buffer) p.buffer--;
      if (input.down && p.y < floor) {
        p.dive = true;
        p.vy = 15;
      }
      const last = p.y;
      p.vy += .63;
      p.y += p.vy;
      let landing = floor;
      if (!p.dive) {
        for (const roof of s.platforms) {
          if (p.x >= roof.x && p.x <= roof.x + roof.w && last <= roof.y && p.y >= roof.y) landing = Math.min(landing, roof.y);
        }
      }
      if (p.y >= landing) {
        if (!p.grounded || p.dive) fx(s, 'dust', p.x, landing, 19, -p.dir);
        p.y = landing;
        p.vy = 0;
        if (p.dive) {
          shock(s, p.x, landing - 30, 106, 56);
          fx(s, 'shatter', p.x, landing - 40, 19, p.dir, 1.55);
          s.events.push('slam');
          s.shake = 7;
          p.dive = false;
        }
        p.grounded = true;
        if (p.vx && s.time % 12 === 0) fx(s, 'dust', p.x, p.y, 13, -Math.sign(p.vx), .45);
      } else p.grounded = false;
    }
    p.x = ride ? clamp(p.x, 266, 473) : clamp(p.x, s.phase === 'boss' ? s.shop + 25 : 26, s.shop + W - 44);
    if (input.fire && !p.cooldown && !p.dash) {
      fire(s, input);
      p.flash = 4;
    }
    if (input.special && s.charge >= 100) {
      s.charge = 0;
      talk(s, DAD_FART_LINE);
      s.events.push('special');
      s.shake = 10;
      for (let i = -2; i <= 2; i++) {
        const cloud = fx(s, 'gas', p.x + i * 122, floor - 72, 50, i < 0 ? -1 : 1, 1.35);
        cloud.age = -Math.abs(i) * 4;
      }
      shock(s, p.x, p.y - 30, 420, 160);
      s.hazards.length = 0;
    }
  };
  const companion = s => {
    const d = s.dad, p = s.hero;
    if (d.kick) d.kick--;
    if (s.phase === 'ride') return;
    const offset = s.carrying ? 0 : 84;
    const x = Math.max(42, p.x - offset);
    d.moving = Math.abs(x - d.x) > 3 && !kicking(d);
    if (d.moving) {
      d.dir = Math.sign(x - d.x);
      d.x = approach(d.x, x, Math.abs(x - d.x) > 140 ? 7 : 4.4);
    } else if (!kicking(d)) d.dir = 1;
    if (!d.kick) {
      const near = s.foes.find(z => !z.wait && z.hp > 0 && z.y > STREET - 54 && Math.abs(z.x - d.x) < z.w + 43);
      if (near) {
        d.dir = Math.sign(near.x - d.x) || 1;
        d.kick = KICK_COOLDOWN;
        fx(s, 'slash', d.x + 30 * d.dir, STREET - HAND, 15, d.dir, .65);
        hit(s, near, 38, d.dir, 2.1);
        s.events.push('kick');
        if (!d.chat) talk(s, pick(s, ['СРАЩО!', 'МАЙВЕЙ!', 'ПШЕНИЦА!']));
      }
    }
  };
  const armor = s => {
    s.plates = 3;
    s.forged = s.time;
    s.events.push('forge');
  };
  const lampShock = (s, lamp, z) => {
    fx(s, 'arc', lamp.x, lamp.y - 70, 18).to = { x: z.x, y: targetY(z) };
    hit(s, z, 75, 1);
  };
  const collect = s => {
    const p = s.hero;
    const near = o => Math.abs(o.x - p.x) < 37 && Math.abs(o.y - p.y) < 49;
    s.items = s.items.filter(o => {
      if (!near(o)) return true;
      if (o.kind === 'tea') {
        s.hp = Math.min(100, s.hp + 16);
        points(s, 'ЧАЙ +16');
      } else if (o.kind === 'shield') {
        armor(s);
        points(s, 'БРОНЯ');
      } else {
        p.gear = o.kind;
        p.power = 335;
        p.cooldown = 0;
        points(s, kits[o.kind].title);
      }
      s.score += 200;
      s.events.push('pick');
      fx(s, 'spark', o.x, o.y - 20, 14);
      return false;
    });
    let following = 0;
    for (const g of s.goals) {
      if (s.level === 1 && g.done && s.phase !== 'ride') {
        const spacing = 57 + 53 * following++;
        const target = clamp(p.x + (p.vx < 0 ? spacing : -spacing), s.camera + 32, s.camera + W - 32);
        g.running = target !== g.x;
        g.dir = Math.sign(target - g.x) || g.dir;
        g.x = approach(g.x, target, 6);
        g.y = approach(g.y, STREET, 7);
      }
      if (g.done || !g.open) continue;
      if (s.level === 3) {
        if (!s.carrying && near(g)) {
          s.carrying = g;
          talk(s, 'СЮДА, СЫНЧЕЗ!');
          s.events.push('pick');
        }
        if (s.carrying !== g || !near(s.dad)) continue;
        s.carrying = null;
      } else if (!near(g) || (s.level === 2 && (!p.grounded || p.y !== g.y))) continue;
      g.done = true;
      s.rescued++;
      s.score += 750;
      s.events.push('goal');
      s.events.push({ text: `${s.route.goal}: ${s.rescued} из 3` });
      if (s.level !== 1) fx(s, 'spark', g.x, g.y - 63, 23);
      points(s, '+750');
      if (s.level === 1) {
        g.dir = 1;
        s.charge = Math.min(100, s.charge + 20);
        fx(s, 'heart', g.x - 86, g.y - 82, 46, 1, .74);
        talk(s, 'ПОГЛАДИЛ! ПУК +20%');
        s.events.push('meow');
      } else if (s.level === 2) {
        s.hazards = s.hazards.filter(h => h.kind !== 'rail');
        for (const z of s.foes) {
          if (z.wait) z.lamp = g;
          else lampShock(s, g, z);
        }
      }
      if (s.rescued === 3) {
        armor(s);
        announce(s, 'ЗАДАНИЕ ВЫПОЛНЕНО! БРОНЯ +3');
      }
    }
  };

  const enter = (s, name, delay = 26) => {
    const back = name.startsWith('-');
    const kind = back ? name.slice(1) : name;
    let x = s.camera + (back ? 40 : W - 46);
    if (s.phase === 'street') {
      // Allow for camera travel while the enemy climbs out of the ground.
      if (back) x += delay * 4;
      else if (kind === 'brute' || kind === 'runner') x = s.hero.x + 128 + delay * 4;
    }
    x += (random(s) - .5) * 55;
    const z = foe(kind, x, kind === 'bat' ? 166 + random(s) * 86 : STREET);
    z.wait = delay;
    z.dir = back ? 1 : -1;
    s.foes.push(z);
    if (kind !== 'bat') fx(s, 'rise', x, STREET, delay, z.dir);
  };
  const changePhase = (s, phase) => {
    s.phase = phase;
    s.phaseTime = 0;
  };
  const checkpoint = s => {
    const { phase, score, rescued, kills, bestCombo } = s;
    s.checkpoint = { phase, score, rescued, kills, bestCombo, goals: s.goals.map(g => ({ ...g })) };
  };
  const bossFight = s => {
    changePhase(s, 'boss');
    s.camera = s.shop;
    s.items.length = s.platforms.length = s.barrels.length = s.hazards.length = s.vents.length = 0;
    const boss = foe('boss', s.shop + W + 88);
    boss.max = boss.hp = 1570 + 365 * s.level;
    if (s.level === 2) Object.assign(boss, { y: 284, h: 132, w: 70 });
    boss.turn = 0;
    boss.attack = 'arrive';
    s.foes = [boss];
    s.items.push({ x: s.shop + 296, y: STREET, kind: 'tea' });
    checkpoint(s);
    announce(s, s.route.boss);
    s.events.push('boss');
  };
  const drive = s => {
    changePhase(s, 'ride');
    s.camera = 0;
    s.effects.length = s.debris.length = 0;
    s.goals = s.goals.filter(g => s.level === 1 && g.done);
    s.items.length = s.platforms.length = s.barrels.length = s.foes.length = s.vents.length = 0;
    Object.assign(s.hero, { x: 385, y: ROOF, vy: 0, vx: 0, dir: -1, gear: 4, power: 285, grounded: true, cooldown: 0, rest: 0 });
    Object.assign(s.dad, { x: 195, moving: false, kick: 0 });
    s.hp = Math.min(100, s.hp + 30);
    armor(s);
    checkpoint(s);
    talk(s, s.route.line);
    announce(s, s.route.ride);
  };
  const retry = previous => {
    const saved = previous.checkpoint;
    const s = createRun(previous.level, saved.score);
    if (saved.phase === 'street') return s;
    s.kills = saved.kills;
    s.bestCombo = saved.bestCombo;
    s.rescued = saved.rescued;
    s.goals = saved.goals;
    if (saved.phase === 'boss') {
      s.hero.x += s.shop;
      s.dad.x += s.shop;
      s.dad.chat = 0;
      bossFight(s);
    } else drive(s);
    return s;
  };
  const ventPhase = (s, vent) => (s.time + vent.offset) % 144;
  const street = s => {
    const p = s.hero;
    s.camera = approach(s.camera, clamp(p.x - 246, 0, s.shop), 12);
    const { entrances } = s.route;
    const block = Math.floor(s.pack / entrances.length), group = s.pack % entrances.length;
    if (block < s.route.blocks.length && p.x >= block * BLOCK + entrances[group]) {
      const pack = s.route.blocks[block].packs[group];
      pack.split(' ').forEach((name, i) => enter(s, name, 21 + i * 12));
      s.pack++;
      if (s.level === 1 && block && group === 1) {
        for (let i = 0; i < 3; i++) danger(s, 'icicle', p.x + 190 + block % 3 * 49 + i * 85, 92, 0, 11, 26 + i * 14);
      }
      if (s.level === 2 && group % 2 === 0 && !s.goals.some(g => g.block === block && g.done)) {
        danger(s, 'rail', s.camera + W - 42, STREET - 19, -7, 0, 40);
        s.events.push('warn');
      }
      if (s.level === 3 && group === (block % 2 ? 2 : 0)) {
        danger(s, 'bomb', p.x + 304, 8, 0, 10, 31);
        danger(s, 'bomb', p.x + 428, 8, 0, 10, 57);
      }
    }
    if (p.x < s.shop + 176 || s.carrying) return;
    bossFight(s);
  };
  const danger = (s, kind, x, y, vx, vy, delay = 0) => {
    s.hazards.push({ kind, x, y, vx, vy, delay, age: 0 });
  };
  const bossAI = (s, z) => {
    const t = ++z.action;
    const rage = z.hp <= z.max / 2;
    const anchor = s.shop + W - 122;
    const next = () => {
      z.action = 0;
      const sequence = s.route.pattern;
      z.attack = sequence[z.turn++ % sequence.length];
      s.events.push('warn');
    };
    switch (z.attack) {
      case 'arrive':
        z.x = approach(z.x, anchor, 3.5);
        if (t === 86) next();
        break;
      case 'ram': {
        // Signal a jump about 0.4 seconds before contact, including the windup.
        const speed = rage ? 17 : 14;
        const impact = Math.max(0, 52 - t) + (z.x - s.hero.x - 88) / speed;
        if (!z.jumpCue && t < 90 && impact <= 25) {
          z.jumpCue = true;
          s.events.push({ text: 'Прыгай!' });
        }
        if (t <= 52) z.x = approach(z.x, anchor + 32, 1.4);
        else if (t < 91) {
          z.x = Math.max(s.shop + 124, z.x - speed);
          if (t % 4 === 0) fx(s, 'dust', z.x + 80, STREET, 16, 1, 1.5);
          if (t === 89) {
            explode(s, z.x - 96, STREET - 26, .76);
            s.items.push({ x: s.shop + 358, y: STREET, kind: 2 });
          }
        } else z.x = approach(z.x, anchor, 6);
        if (t >= 186) {
          z.jumpCue = false;
          next();
        }
        if (t > 90) return;
        break;
      }
      case 'avalanche':
        if (t <= 110 && t % 32 === 1) {
          danger(s, 'icicle', s.hero.x, 85, 0, 10, 27);
          if (rage) danger(s, 'icicle', s.shop + 80 + random(s) * 470, 85, 0, 11, 29);
        }
        if (t >= 165) next();
        break;
      case 'frost':
        if (t === 35 || t === 99 || (rage && t === 159)) {
          s.shake = 6;
          s.events.push('slam');
          fx(s, 'shatter', z.x - 84, STREET - 36, 20, -1, 1.6);
          danger(s, 'ice', z.x - 88, STREET - 18, -8, 0);
        }
        if (t >= (rage ? 206 : 146)) next();
        break;
      case 'current':
        z.x = approach(z.x, anchor, 5);
        z.y = 284 + 37 * Math.sin(t * .038);
        if (t === 1 || t === 77) danger(s, 'rail', anchor, STREET - 16, -9, 0, 32);
        if (t === 86) enter(s, '-bat');
        if (t === 164) next();
        break;
      case 'coils':
        // The lens marks the floor before it discharges. Move out of the column.
        z.x = anchor - 454 * Math.sin(t * Math.PI / 192);
        z.y = 284 - 42 * Math.sin(t * Math.PI / 192);
        if (t % 43 === 1 && t < 156) danger(s, 'bolt', s.hero.x, STREET, 0, 0, rage ? 26 : 36);
        if (t === 192) next();
        break;
      case 'volley':
        z.y = 284 + 45 * Math.sin(t * Math.PI / 80);
        if (t === 27 || t === 93 || (rage && t === 139)) {
          const angle = Math.atan2(s.hero.y - HAND - targetY(z), s.hero.x - z.x);
          for (const spread of [-.32, 0, .32]) {
            danger(s, 'orb', z.x, targetY(z), Math.cos(angle + spread) * 6, Math.sin(angle + spread) * 6);
          }
          s.events.push('zap');
        }
        if (t === 160) next();
        break;
      case 'pounce': {
        // Commit to the landing spot during the crouch. The return leap goes home.
        const jump = t > 95 ? t - 95 : t;
        if (jump === 1) {
          z.from = z.x;
          z.landing = t > 95 ? anchor : clamp(s.hero.x, s.shop + 95, anchor);
        }
        const fraction = clamp((jump - 36) / 42, 0, 1);
        z.x = z.from + (z.landing - z.from) * fraction;
        z.y = STREET - Math.sin(Math.PI * fraction) * 122;
        if (jump === 78) {
          explode(s, z.x, STREET - 15);
          if (Math.abs(s.hero.x - z.x) < 104 && s.hero.y > STREET - 78) hurt(s, s.hero, -1, 24);
          for (const dir of [-1, 1]) danger(s, 'fire', z.x + dir * 65, STREET - 15, dir * (rage ? 9 : 6), 0);
        }
        if (t === 190) next();
        return;
      }
      case 'oven':
        if (t % 38 === 1 && t < 148) {
          danger(s, 'bomb', s.hero.x, 32, 0, 11, 23);
          danger(s, 'bomb', s.shop + 72 + random(s) * 523, 32, 0, 10, 32);
          if (rage) danger(s, 'fire', z.x - 90, STREET - 17, -8, 0);
        }
        if (t === 172) next();
        break;
      case 'swarm':
        if (t === 12 || t === 76) {
          enter(s, '-runner');
          enter(s, rage ? 'leaper' : 'bat');
        }
        if (t >= 152) next();
        break;
    }
    if (Math.abs(z.x - s.hero.x) < z.w + 8 && s.hero.y > z.y - 100 && s.hero.y - HEIGHT < z.y) hurt(s, s.hero, -1, 18);
  };
  const melee = (s, z, speed) => {
    const p = s.hero, d = s.dad;
    if (!z.bite) {
      z.x += z.dir * Math.min(Math.abs(p.x - z.x), speed);
      z.atDad = s.phase === 'street' && z.x < d.x && d.x < p.x;
    }
    z.x += z.push;
    z.push = approach(z.push, 0, .85);
    const target = z.atDad ? d : p;
    const gap = z.w + (z.atDad ? 40 : 59);
    const mouth = targetY(z);
    const aligned = mouth >= target.y - HEIGHT && mouth <= target.y + 3;
    const distance = (target.x - z.x) * z.dir;
    const facing = aligned && !p.dash && distance >= 0;
    if (!z.bite) {
      if (!facing || distance > gap + 72) return;
      // Leave room for the first attacker's backswing.
      const front = s.foes.find(f => f.bite && f.dir === z.dir && f.atDad === z.atDad && Math.abs(f.y - z.y) < HEIGHT);
      if (front) {
        const space = z.w + front.w + 18;
        if ((front.x - z.x) * z.dir < space) z.x = approach(z.x, front.x - z.dir * space, 14);
        return;
      }
      if (distance > gap + 5) return;
    }
    if (facing && distance < gap && z.bite < z.windup + 5) {
      z.x = approach(z.x, target.x - z.dir * gap, 14);
      if (!z.bite && distance < gap - 14) return;
    }
    z.bite++;
    if (z.bite === z.windup) {
      // Strike the shield on the protected side and the jacket on the other side.
      const contact = target === p && s.plates && p.dir === -z.dir ? 40 : 17;
      const reach = gap - contact;
      z.lunge = reach - (z.kind === 'bat' ? 13 : 38);
      fx(s, 'claw', z.x + z.dir * (reach + 9), mouth + 9, 13, z.dir, z.kind === 'brute' ? .59 : .48);
      const inReach = Math.abs((target.x - z.x) * z.dir - gap) < 10;
      if (facing && inReach && z.x >= s.camera && z.x <= s.camera + W) {
        hurt(s, target, z.dir, z.kind === 'brute' ? 24 : 14);
      }
    }
    if (z.bite === z.windup + 24) z.bite = 0;
  };
  const stepEnemies = s => {
    for (const z of s.foes) {
      if (z.hp <= 0) continue;
      if (z.wait) {
        z.wait--;
        if (!z.wait && z.lamp) lampShock(s, z.lamp, z);
        continue;
      }
      if (z.hit) z.hit--;
      if (z.ice) {
        z.ice--;
        continue;
      }
      z.age++;
      if (z.kind === 'boss') {
        bossAI(s, z);
        continue;
      }
      const p = s.hero;
      const dx = p.x - z.x;
      if (!z.bite) z.dir = Math.sign(dx) || z.dir;
      let speed = z.speed + .14 * (s.level - 1);
      if (s.phase === 'ride') speed += 1.8;
      if (z.kind === 'runner' && dx > 0) speed += 1.7;
      if (Math.abs(dx) > 485) speed = Math.max(6, speed);
      if (z.kind === 'bat') {
        if (!z.bite) z.y = approach(z.y, p.y - 14 + Math.sin(z.age * .09) * 17, 2.15);
      } else if (s.phase === 'ride') {
        const t = Math.min(z.age / 51, 1);
        z.y = ROOF + (1 - t) * (STREET - ROOF - 595 * t);
        speed = 5;
      } else if (z.kind === 'leaper') {
        if (z.y === STREET && Math.abs(dx) < 250 && !z.action && !z.bite) {
          z.action = 96;
          z.vy = -12.4;
        }
        if (z.action) z.action--;
        z.vy += .54;
        z.y = Math.min(STREET, z.y + z.vy);
        if (z.y < STREET) speed = 5.3;
        else z.vy = 0;
      } else if (z.kind === 'spitter' && Math.abs(dx) < 405 && !z.push && !z.bite) {
        speed = Math.abs(dx) < 155 ? -1.2 : 0;
        if (++z.action === SPIT_RELEASE) {
          const a = Math.atan2(p.y - HAND - (z.y - 45), dx);
          danger(s, 'acid', z.x, z.y - 45, 6 * Math.cos(a), 6 * Math.sin(a));
          z.action = 0;
          s.events.push('spit');
        }
      }
      z.standing = speed === 0;
      melee(s, z, speed);
    }
    s.foes = s.foes.filter(z => z.hp > 0 && (s.phase !== 'street' || z.x > s.camera - 230));
  };
  const stepHazards = s => {
    const floor = s.phase === 'ride' ? ROOF : STREET;
    for (const vent of s.vents) {
      if (Math.abs(s.hero.x - vent.x) < 34 && s.hero.y > STREET - 73 && ventPhase(s, vent) < 46) hurt(s, s.hero, -1, 16);
    }
    s.hazards = s.hazards.filter(h => {
      if (h.delay) {
        h.delay--;
        return true;
      }
      h.x += h.vx;
      h.y += h.vy;
      h.age++;
      if (h.kind === 'bolt') {
        if (h.age === 1) s.events.push('zap');
        if (Math.abs(s.hero.x - h.x) < 30) hurt(s, s.hero, -1, 18);
        return h.age < 10;
      }
      if (h.kind === 'bomb' && h.y >= floor - 18) {
        explode(s, h.x, floor - 25, .75);
        if (Math.abs(h.x - s.hero.x) < 70 && s.hero.y > floor - 68) hurt(s, s.hero, 1, 15);
        return false;
      }
      if (h.kind === 'icicle' && h.y >= STREET) {
        fx(s, 'shatter', h.x, STREET - 15, 17, 1, .6);
        return false;
      }
      if (Math.abs(s.hero.x - h.x) < 23 && h.y > s.hero.y - HEIGHT && h.y < s.hero.y + 9) {
        hurt(s, s.hero, Math.sign(h.vx), 14);
        return false;
      }
      return h.age < 180 && h.y < STREET && h.x > s.camera - 80 && h.x < s.camera + W + 80;
    });
  };
  const board = s => {
    const p = s.hero, d = s.dad, t = s.phaseTime;
    if (t % 13 === 0 && t < 70) explode(s, s.wreck - 88 + random(s) * 170, 265 + random(s) * 106, 1.34);
    const target = s.shop + (t < 73 ? 267 : 385);
    p.vx = clamp(target - p.x, -7, 5);
    p.x += p.vx;
    p.dir = Math.sign(p.vx) || 1;
    d.moving = d.x !== s.shop + 195;
    d.dir = Math.sign(s.shop + 195 - d.x) || 1;
    d.x = approach(d.x, s.shop + 195, 6);
    if (t >= 73) {
      const jump = Math.min(1, (t - 73) / 40);
      p.y = STREET - (STREET - ROOF) * jump - 83 * Math.sin(jump * Math.PI);
      p.grounded = jump === 1;
      p.vy = jump < .65 ? -1 : 1;
    }
    if (t === 122) drive(s);
  };
  const homecoming = s => {
    const t = s.phaseTime, p = s.hero;
    const jump = Math.min(1, t / 41);
    p.x = approach(p.x, 331, 4);
    p.y = ROOF + (STREET - ROOF) * jump - 71 * Math.sin(jump * Math.PI);
    p.vy = jump < .32 ? -1 : 1;
    p.grounded = jump === 1;
    s.dad.x = approach(s.dad.x, 231, 2);
    s.dad.moving = s.dad.x < 231;
    if (t === 41) {
      fx(s, 'dust', p.x, STREET, 18);
      talk(s, s.goals.length ? 'МЫ ЕЩЁ И КОТОВ ПРИНЕСЛИ!' : 'МАМА, МЫ ЗА ХЛЕБОМ СХОДИЛИ!');
      s.events.push('clear');
    }
    if (t < 130) return;
    changePhase(s, 'won');
    s.stars = 1 + Number(s.rescued === 3) + Number(s.bestCombo >= 8);
    s.score += 1000 * s.stars + s.hp * 10;
    s.events.push('win');
  };
  const escape = s => {
    if (s.phase === 'boss') {
      const boss = s.foes.find(z => z.kind === 'boss');
      if (boss) return;
      changePhase(s, 'boarding');
      Object.assign(s.hero, { y: STREET, grounded: true, vx: 0, firing: 0, flash: 0, dir: 1, dash: 0, dive: false, buffer: 0 });
      s.dad.kick = 0;
      s.foes.length = s.shots.length = s.hazards.length = s.items.length = 0;
      talk(s, 'ОПА, ХЛЕБУШЕК!');
      announce(s, `ХЛЕБ У НАС! ${s.route.board}`);
      chip(s, 17 + s.level, s.wreck, 202, -4, -10, STREET, 180);
      for (let i = 0; i < 6; i++) chip(s, 15 + i % 3, s.wreck, 314, -7 + i * 3, -9 - random(s) * 5, STREET, 123);
      s.events.push('clear');
    }
    if (s.phase === 'boarding') return board(s);
    if (s.phase === 'home') return homecoming(s);
    if (s.phase !== 'ride') return;
    const ride = s.shop / ROAD_SPEED;
    if (s.phaseTime < ride - 65 && s.phaseTime % (59 - s.level * 6) === 8) {
      const left = random(s) > .5;
      const jump = s.phaseTime % 5 < 2;
      const z = foe(jump ? 'leaper' : 'bat', left ? -24 : W + 24, jump ? STREET : 132 + random(s) * 112);
      s.foes.push(z);
      if (s.level === 2 && !jump) danger(s, 'rail', W, ROOF - 16, -8, 0, 27);
      if (s.level === 3) {
        s.foes.push(foe('bat', left ? W + 24 : -24, 135));
        if (!jump) danger(s, 'bomb', s.hero.x, 34, 0, 9, 26);
      }
    }
    if (s.phaseTime === 408) {
      s.hero.gear = 1;
      s.hero.power = 300;
      s.events.push('pick');
      talk(s, 'СЫНЧЕЗ, ПРИКРЫВАЙ!');
    }
    if (s.phaseTime >= ride) {
      changePhase(s, 'home');
      s.foes.length = s.hazards.length = s.shots.length = s.effects.length = s.debris.length = 0;
      s.plates = s.comboTime = s.dad.chat = s.shake = s.hurt = 0;
      Object.assign(s.hero, { vx: 0, dir: -1, dash: 0, dive: false, firing: 0, flash: 0 });
      announce(s, 'МЫ ДОМА!');
      homecoming(s);
    }
  };
  const stepEffects = s => {
    if (s.dad.chat) s.dad.chat--;
    if (s.shake) s.shake--;
    if (s.hurt) s.hurt--;
    if (s.bannerTime) s.bannerTime--;
    if (s.comboTime) s.comboTime--;
    s.effects = s.effects.filter(e => ++e.age < e.life);
    const ride = s.phase === 'ride';
    s.debris = s.debris.filter(c => {
      c.x += c.vx + (ride && s.level !== 3 ? ROAD_SPEED : 0);
      const roof = ride && vehicleRoofs.find(r => c.y <= r.y && c.x >= r.x && c.x <= r.x + r.w);
      if (ride && s.level === 3 && !roof) {
        c.floor = H + 40;
        if (c.y > H + 24 || c.part === 7) return false;
      }
      const floor = roof ? roof.y : c.floor;
      if (c.vx || c.vy || c.y < floor) {
        c.y += c.vy;
        c.vy += .54;
        c.angle += c.spin;
        if (c.y >= floor && c.vy > 0) {
          c.y = floor;
          c.vy = c.bounced ? 0 : -c.vy * .26;
          c.vx = c.bounced ? 0 : c.vx * .5;
          c.bounced = true;
        }
      }
      return --c.life > 0 && c.x >= -40 && c.x <= (ride ? W : s.shop + W) + 64;
    });
  };
  const tick = (s, input) => {
    s.time++;
    s.phaseTime++;
    stepEffects(s);
    if (s.phase !== 'boarding' && s.phase !== 'home') {
      moveHero(s, input);
      companion(s);
      collect(s);
      stepShots(s);
      stepEnemies(s);
      stepHazards(s);
      if (!s.hp) {
        s.phase = 'lost';
        s.events.push('lost');
        return;
      }
    }
    if (s.phase === 'street') street(s);
    else escape(s);
  };
  const advance = (s, seconds, input = {}) => {
    s.events.length = 0;
    if (s.phase === 'won' || s.phase === 'lost') return;
    for (const key of ['jump', 'down', 'dash', 'special']) if (input[key]) s.pending[key] = true;
    if (input.fire) {
      s.pending.fire = true;
      s.pending.aim = input.aim;
    }
    s.clock += Math.min(.25, seconds) * 60;
    while (s.clock >= 1 - 1e-8) {
      s.clock--;
      if (s.stop) {
        s.stop--;
        continue;
      }
      tick(s, { axis: input.axis, aim: input.aim, fire: input.fire, ...s.pending });
      s.pending = {};
      if (s.phase === 'won' || s.phase === 'lost') return;
    }
  };

  // Sheet strips: source X/Y, frame size, frame count and pivot.
  const strips = {
    blast:   [0, 2400, 192, 192, 16, 96, 123],
    gas:     [0, 2592, 192, 192, 16, 96, 123],
    shatter: [3072, 2592, 128, 128, 8, 64, 64],
    slash:   [0, 2912, 128, 128, 8, 64, 64],
    blood:   [1024, 2912, 128, 128, 8, 54, 64],
    dust:    [2048, 2912, 128, 128, 8, 20, 120],
    spark:   [3072, 2912, 128, 128, 8, 64, 64],
    rise:    [0, 3040, 128, 128, 8, 64, 115],
    echo:    [2816, 2048, 128, 128, 3, 64, 120],
    heart:   [3840, 1500, 48, 48, 4, 24, 24],
    claw:    [3072, 3456, 80, 80, 5, 40, 40],
  };
  const letters = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-+!?*:/.,%()[]<>·';
  const menuCard = i => ({ x: 14 + i * 250, y: 284, w: 240, h: 86 });
  const helpKey = { x: 552, y: 409, w: 178, h: 52 };
  const spriteFrame = (t, rate, count) => Math.floor(t / rate) % count;
  // Match each planted foot to the ground, including when the boy runs backwards.
  const strideFrame = (a, step) => Math.floor(a.dir * a.x / step) & 7;
  const idleFrame = t => t % 168 >= 163 ? 11 : [8, 9, 10, 9][spriteFrame(t, 14, 4)];
  const dadFrame = (d, t) => {
    if (kicking(d)) return 12 + Math.floor((KICK_COOLDOWN - d.kick) / KICK_FRAME);
    return d.moving ? strideFrame(d, 14) : idleFrame(t);
  };
  const boyFrame = (p, t) => {
    if (p.dash) return 14;
    if (p.dive) return 15;
    if (!p.grounded) return p.vy < 0 ? 12 : 13;
    return Math.abs(p.vx) > .3 ? strideFrame(p, 12) : idleFrame(t + 47);
  };
  const handBob = [0, 3, -1, -5, 0, 3, -1, -5, 0, -1, -2, -1, -1, 0, 13, 1];
  const leapFrame = (z, ride) => {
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
  const arrived = s => s.phase === 'home' || s.phase === 'won';
  const driving = s => s.phase === 'ride' || (s.phase === 'lost' && s.checkpoint.phase === 'ride');

  const createPainter = (canvas, atlas, photo, reduced) => {
    const ctx = canvas.getContext('2d', { alpha: false });
    ctx.imageSmoothingEnabled = false;
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    const tile = (u, v, w, h, x, y, width = w, height = h) => {
      ctx.drawImage(atlas, u, v, w, h, Math.round(x), Math.round(y), Math.round(width), Math.round(height));
    };
    const box = (x, y, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    };
    const sprite = (x, y, dir, angle, draw) => {
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y));
      if (angle) ctx.rotate(angle);
      if (dir < 0) ctx.scale(-1, 1);
      draw();
      ctx.restore();
    };
    const text = (value, x, y, color = 0, step = 12, anchor = 0) => {
      const line = String(value).toUpperCase();
      // The 12 x 21 cells include space for accents and descenders.
      const height = step * 7 / 4;
      x -= line.length * step * anchor;
      for (let j = 0; j < line.length; j++) {
        const index = letters.indexOf(line[j]);
        if (index < 0) continue;
        const px = x + j * step, u = 2176 + index * 12;
        if (color !== 6) tile(u, 3040 + 6 * 21, 12, 21, px + 1, y + 2, step, height);
        tile(u, 3040 + color * 21, 12, 21, px, y, step, height);
      }
    };
    const number = (value, x, y, size, pad = 0) => {
      for (const digit of String(value).padStart(pad, '0')) {
        tile(3700 + 32 * Number(digit), 1344, 32, 40, x, y, 32 * size, 40 * size);
        x += 26 * size;
      }
    };
    const item = (id, x, y, size = 1) => tile(3072 + id * 80, 880, 80, 80, x - 40 * size, y - 74 * size, 80 * size, 80 * size);
    const glow = (id, x, y, w, h = w) => tile(3072 + id * 132, 1680, 132, 108, x - w / 2, y - h / 2, w, h);
    const gear = (id, x, y) => tile(680 + id * 80, 1696, 80, 48, x, y);
    const wrap = (u, v, w, h, scroll, y = 0) => {
      const x = Math.round(scroll) % w;
      const first = Math.min(w - x, W);
      tile(u + x, v, first, h, 0, y);
      if (first < W) tile(u, v, W - first, h, first, y);
    };
    const weather = (t, sparks = false, bottom = H) => {
      for (let j = 0; j < 104; j++) {
        const depth = 1 + j % 3;
        const x = ((j * 171.77 + 27 * Math.sin(j * 7.6 + t * .013) + t * .23 * depth) % W + W) % W;
        let y = (j * j * 7.013 + t * depth * .49) % bottom;
        if (sparks) y = bottom - y;
        box(x, y, depth, depth === 3 ? 3 : 1, sparks ? '#ff8b38b8' : '#c9e6ff99');
      }
    };
    const scroll = s => driving(s) ? s.shop - s.phaseTime * ROAD_SPEED : s.camera;
    const backdrop = s => {
      const road = scroll(s);
      const t = reduced ? 0 : s.time;
      if (driving(s) && s.level === 3) {
        const offset = reduced ? 0 : s.phaseTime * 5 % 384;
        for (let y = offset - 384; y < H; y += 384) tile(816, 3456, W, 384, 0, y);
        if (!reduced) weather(t, true);
        return;
      }
      const id = arrived(s) || (driving(s) && road < 680) ? 0 : s.level - 1;
      tile(id * 1024 + Math.round(road / s.shop * 256), 0, W, 400, 0, 0);
      wrap(0, 400 + id * 400, 1536, 400, road * .39);
      wrap(1536, 400 + id * 400, 1536, 400, road * .82);
      if (!id) {
        for (const pos of [528, 1341]) {
          const x = pos - Math.round(road * .82) % 1536;
          if (x < -65 || x > W + 65) continue;
          tile(2048 + spriteFrame(t + pos, 5, 6) * 112, 2048, 112, 114, x - 56, 254);
          glow(0, x, 323, 188 + 24 * Math.sin(t * .17));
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
          tile(3072 + spriteFrame(age, 6, 8) * 128, 2176 + j % 2 * 128, 128, 128, x - 50, 23 + j % 3 * 20, 198, 198);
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
    const cat = (g, t, x, y, dir, running = false) => {
      const clock = t + g.index * 47;
      const idle = clock % 153 >= 148 ? 3 : [0, 1, 2, 1][spriteFrame(clock, 13, 4)];
      const frame = running ? strideFrame(g, 9) : idle;
      const u = running ? 1728 + (g.index * 8 + frame) * 80 : 3072 + (g.index * 4 + frame) * 80;
      sprite(x, y, dir, 0, () => tile(u, running ? 3240 : 960, 80, 80, -30, -51, 60, 60));
    };
    const kittens = s => {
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
        } else cat(g, t, x, g.y, g.dir, g.running);
      });
    };
    const objects = s => {
      const t = reduced ? 0 : s.time;
      for (const b of s.barrels) if (Math.abs(b.x - s.camera - W / 2) < W / 2 + 40) item(7, b.x - s.camera, b.y);
      for (const o of s.items) {
        const x = o.x - s.camera, y = o.y + 4 * Math.sin(t * .09 + o.x);
        if (x < -56 || x > W + 56) continue;
        glow(0, x, y - 33, 95);
        if (o.kind === 'tea' || o.kind === 'shield') item(o.kind === 'tea' ? 8 : 9, x, y, .83);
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
        if (!g.done) tile(3700, 1500, 64, 64, x - 17, g.y - (s.level === 2 ? 126 : 100) + Math.sin(t * .14) * 5, 34, 34);
      });
    };
    const remains = s => {
      for (const c of s.debris) {
        const x = c.x - s.camera;
        if (x < -60 || x > W + 60) continue;
        if (c.part === 7) {
          tile(336, 3168, 48, 48, x - 59, c.y - 31, 118, 62);
        } else if (c.part >= 15) {
          sprite(x, c.y, 1, c.angle, () => tile(1328 + (c.part - 15) * 48, 3168, 48, 48, -26, -26, 52, 52));
        } else {
          if (reduced && !c.bounced) continue;
          // Each enemy has its own six pieces. Other fragments share a strip.
          const unique = c.part < 6;
          const col = unique ? c.variant * 6 + c.part : c.part;
          sprite(x, c.y - (c.bounced ? 5 : 0), 1, c.angle, () => tile(col * 48, unique ? 3264 : 3168, 48, 48, -18, -18, 36, 36));
        }
      }
    };
    const actor = (x, y, id, dir) => {
      sprite(x, y, dir, 0, () => tile(id * 128, 1792, 128, 128, -48, -90, 96, 96));
    };
    const bounce = s => reduced || !driving(s) || s.level === 3 ? 0 : Math.round(Math.sin(s.time * .4) * 1.5);
    const vehicle = s => {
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
        sprite(x + wheel, y + 148, 1, rolling ? -s.time * .21 : 0, () => tile(2532, 1696, 48, 48, -24, -24));
      }
      if (rolling) {
        for (let j = 0; j < 3; j++) {
          const k = spriteFrame(s.time + j * 8, 3, 8);
          tile(2048 + 128 * k, 2912, 128, 128, x + 350 + 16 * k, y + 103, 78, 78);
        }
      }
    };
    const heldGear = p => {
      const direction = p.dir < 0 ? Math.PI - p.angle : p.angle;
      const angle = p.firing && !p.dash ? direction : 0;
      const sin = Math.sin(angle), cos = Math.cos(angle);
      // Move the hands forward to keep the boy's face visible when he looks up.
      const reach = Math.round(35 * Math.max(0, -sin) ** 2);
      sprite(reach, 0, 1, angle, () => {
        tile(1920 + p.gear * 80, 1696, 80, 48, -16 - p.flash, -22);
        if (p.flash && !reduced) {
          tile(1024 + (kits[p.gear].flash * 4 + 4 - p.flash) * 96, 3040, 96, 64, 48 - p.flash, -32);
          glow(kits[p.gear].flash ? 1 : 0, 68, 0, 126);
        }
      });
      // The wrist follows the grip. The elbow stays by the jacket.
      const dx = 14 + reach + (8 - p.flash) * cos - 5 * sin;
      const dy = -5 + (8 - p.flash) * sin + 5 * cos;
      sprite(-14, 5, 1, Math.atan2(dy, dx), () => tile(2344, 1696, 48, 18, 0, -9, Math.hypot(dx, dy), 18));
      tile(2392, 1696, 20, 18, dx - 24, dy - 4);
    };
    const family = s => {
      const p = s.hero, d = s.dad, x = p.x - s.camera;
      const t = s.time;
      if (!driving(s) && (s.phase !== 'boarding' || s.phaseTime < 95)) {
        tile(3900, 1570, 128, 26, d.x - s.camera - 36, d.y - 5, 72, 13);
        actor(d.x - s.camera, d.y, 16 + dadFrame(d, t), d.dir);
        if (s.phase === 'boarding') item(10, d.x - s.camera + 17, d.y - 18, .52);
      }
      kittens(s);
      if (p.grounded) tile(3900, 1570, 128, 26, x - 31, p.y - 4, 62, 12);
      const id = boyFrame(p, t);
      if (s.hurt && !reduced && s.hurt % 8 > 4) ctx.globalAlpha = .6;
      actor(x, p.y, id, p.dir);
      sprite(x, p.y, p.dir, 0, () => {
        ctx.scale(SIZE, SIZE);
        ctx.translate(0, -44 + handBob[id]);
        if (arrived(s)) tile(3610, 1680, 88, 56, -18, -22);
        else heldGear(p);
        if (s.carrying) item(6, -38, 4, .5);
        tile(2320, 1696, 24, 28, -25, -14);
      });
      ctx.globalAlpha = 1;
      if (arrived(s)) return;
      // The three plates slide into different sockets. A hit removes the bottom one first.
      for (let i = 0; i < s.plates; i++) {
        const age = reduced ? 36 : t - s.forged - i * 5;
        if (age < 0) continue;
        const gap = Math.max(0, 15 - age);
        const v = reduced ? 0 : spriteFrame(t, 5, 8);
        const [dx, dy] = sockets[i];
        const xx = x + p.dir * (dx * SIZE + gap * 2);
        const yy = p.y - dy * SIZE + (i - 1) * gap * 2;
        sprite(xx, yy, p.dir, gap * .054 * p.dir, () => tile(i * 1024 + v * 128, 2784, 128, 128, -44, -44, 87, 87));
      }
    };
    const enemyPose = (z, ride) => {
      if (z.bite) {
        const t = z.bite - z.windup;
        const pose = t < 0 ? (z.bite <= z.windup / 3 ? 0 : 1) : t < 5 ? 2 : t < 12 ? 3 : 4;
        const reach = pose === 2 || pose === 3 ? z.lunge / SIZE : 0;
        return tile((z.sprite * 5 + pose) * 128, 3328, 128, 128, reach - 64, -120);
      }
      if (z.kind === 'leaper') {
        const jump = leapFrame(z, ride);
        if (jump >= 0) return tile(3200 + jump * 128, 2048, 128, 128, -64, -120);
      }
      if (z.kind === 'spitter' && (z.standing || z.action >= SPIT_WINDUP)) {
        const pose = z.action < SPIT_WINDUP ? spriteFrame(z.age, 8, 4)
          : 4 + Math.floor(3 * (z.action - SPIT_WINDUP) / (SPIT_RELEASE - SPIT_WINDUP));
        return tile(3072 + pose * 128, 2432, 128, 128, -64, -120);
      }
      const pose = z.kind === 'bat' ? spriteFrame(z.age, 3, 8) : strideFrame(z, z.stride);
      const col = z.sprite % 4 * 8 + pose;
      const row = 1920 + Math.floor(z.sprite / 4) * 128;
      tile(col * 128, row, 128, 128, -64, -120);
    };
    const enemies = (s, attacking) => {
      for (const z of s.foes) {
        if (!!z.bite !== attacking) continue;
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
              ctx.globalAlpha = .32;
              tile(2048 + k * 128, 2912, 128, 128, x + 40 + 4 * k, z.y - 211 - 6 * k, 64, 64);
            }
            ctx.globalAlpha = 1;
          }
          const jump = z.attack === 'pounce' ? (z.action - 1) % 95 + 1 : 0;
          if (jump && jump < 78) {
            const mark = z.landing - s.camera;
            glow(2, mark, STREET, 235, 52);
            for (let j = -95; j <= 95; j += 19) box(mark + j, STREET + 4, 10, 3, '#ff9c48');
          }
          const height = jump && jump <= 36 ? 182 - jump * .8 : 182;
          tile(((s.level - 1) * 4 + n) * 256, 2176, 256, 224, x - 104, z.y - height + 5, 208, height);
          if (z.hit && !reduced) glow(2, x - z.w, targetY(z), 88, 55);
          if (z.attack === 'ram' && z.action < 53) {
            for (let j = 0; j < 8; j++) {
              const left = x - 118 - j * 76 - (reduced ? 0 : z.action * 2 % 72);
              sprite(left, STREET + 14, 1, Math.PI / 2, () => tile(3700, 1500, 64, 64, -15, -15, 30, 30));
            }
            if (!z.jumpCue) warning('ТАРАН!', x - 96, 3);
          }
          if (z.jumpCue && z.action < 84) warning('ПРЫГАЙ!', W / 2, 1);
          if (z.attack === 'frost' && z.action % 62 < 35) glow(1, x - 85, STREET - 42, 144);
          continue;
        }
        if (z.y === STREET || (driving(s) && z.y === ROOF)) tile(3900, 1570, 128, 26, x - 33, z.y - 5, 64, 13);
        sprite(x, z.y, z.dir, z.hit * z.dir * -.036, () => {
          ctx.scale(SIZE, SIZE);
          enemyPose(z, driving(s));
          if (z.hit && !reduced) glow(2, 4, -z.h / (2 * SIZE), 98);
          if (z.bite && z.bite < z.windup) glow(2, 15, -z.h, 68);
          else if (z.kind === 'spitter' && z.action >= SPIT_WINDUP) glow(3, 26, -56, 86);
        });
        if (z.ice) {
          ctx.globalAlpha = .85;
          tile(3072 + spriteFrame(s.time, 3, 8) * 128, 2784, 128, 128, x - 46, z.y - 86, 92, 92);
          ctx.globalAlpha = 1;
        }
      }
    };
    const warning = (message, x, color) => {
      const width = message.length * 16 + 20;
      box(x - width / 2, 143, width, 31, '#160f23ed');
      box(x - width / 2, 173, width, 2, '#c33c34');
      text(message, x, 144, color, 16, .5);
    };
    const trails = s => {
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
    const foreground = new Set(['slash', 'shatter', 'spark', 'arc', 'claw', 'heart']);
    const effects = (s, front) => {
      for (const e of s.effects) {
        if (e.age < 0 || e.name === 'points') continue;
        if (front !== foreground.has(e.name)) continue;
        const x = e.x - s.camera, y = e.y, f = e.age / e.life;
        if (e.name === 'arc') {
          const dx = e.to.x - e.x, dy = e.to.y - e.y;
          sprite(x, y, 1, Math.atan2(dy, dx), () => tile(1024 + (e.age % 6) * 192, 3104, 192, 48, 0, -24, Math.hypot(dx, dy), 48));
        } else {
          if (reduced && (e.name === 'echo' || e.name === 'dust')) continue;
          const [u, v, w, h, n, px, py] = strips[e.name];
          const frame = Math.floor(f * n);
          if (!reduced && (e.name === 'blast' || e.name === 'gas') && f < .62) {
            glow(e.name === 'gas' ? 3 : 0, x, y - 34, (1 - f) * e.size * 374, 265);
          }
          const scale = e.size * (reduced && e.name !== 'rise' ? .74 : 1);
          sprite(x, e.name === 'heart' ? y - f * 47 : y, e.dir, 0, () => {
            if (e.name === 'echo') ctx.globalAlpha = (1 - f) * .66;
            tile(u + w * frame, v, w, h, -px * scale, -py * scale, w * scale, h * scale);
          });
        }
      }
    };
    const bar = (x, y, w, h, value, col) => {
      box(x - 2, y - 2, w + 4, h + 4, '#0b0a1a');
      box(x, y, w, h, '#4d3448');
      box(x, y, w * value, h, col);
      box(x, y, w * value, 2, '#fff5c88c');
      for (let j = 1; j < 10; j++) box(x + w * j / 10, y, 1, h, '#160e2666');
    };
    const speech = s => {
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
      const ink = '#160f23', paper = '#fff5d5';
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
    const rewards = (s, banner) => {
      // Reserve space for faces and messages before stacking simultaneous rewards.
      const face = actor => ({ x: actor.x - s.camera - 32, y: actor.y - 108, width: 64, height: 62 });
      const occupied = [face(s.hero)];
      if (!driving(s)) occupied.push(face(s.dad));
      if (s.dad.chat) occupied.push(speech(s));
      if (banner) occupied.push({ x: 198, y: 88, width: 372, height: 52 });
      for (const e of s.effects) {
        if (e.name !== 'points') continue;
        const width = e.text.length * 12;
        const x = clamp(e.x - s.camera - width / 2, 8, W - width - 8);
        const top = Math.max(84, Math.round(e.y - e.age * 38 / e.life));
        const blocked = y => occupied.some(r => x < r.x + r.width && x + width > r.x && y < r.y + r.height && y + 21 > r.y);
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
    const hud = s => {
      const p = s.hero, d = s.dad;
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
      number(s.score, 555, 10, .87, 7);
      if (s.phase === 'ride') {
        text('ДО ДОМА', 561, 45);
        text(`${Math.ceil((s.shop / ROAD_SPEED - s.phaseTime) / 60)}С`, 724, 44, 1, 12, 1);
      } else {
        item([0, 5, 6][s.level - 1], 572, 70, .4);
        text(s.route.goal, 590, 45);
        text(`${s.rescued}/3`, 730, 44, 1, 12, 1);
      }
      if (s.comboTime && s.combo >= 2) {
        text('СЕРИЯ', 748, 90, 0, 12, 1);
        number(s.combo, 743 - String(s.combo).length * 29, 109, 1.12);
      }
      const banner = s.bannerTime && p.y >= 240 && (!d.chat || p.y >= 298 || driving(s));
      rewards(s, banner);
      if (banner) {
        tile(3696, 1280, 372, 52, 198, 88);
        text(s.banner, W / 2, s.banner.length > 21 ? 103 : 99, 1, s.banner.length > 21 ? 12 : 16, .5);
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
        text(message, W / 2, 443, 0, 12, .5);
      }
    };
    const menu = (level, scores) => {
      tile(3072, 0, W, H, 0, 0);
      routes.forEach((route, i) => {
        const { x, y } = menuCard(i);
        const on = level === i + 1;
        tile(3072 + i * 240, 1184, 240, 86, x, y);
        if (on) tile(3792, 1184, 240, 86, x, y);
        item([0, 5, 6][i], x + 39, y + 69, .78);
        text(`${i + 1} ${route.title}`, x + 69, y + 17, on ? 1 : 0);
        for (let j = 0; j < 3; j++) {
          ctx.globalAlpha = scores.stars[i] > j ? 1 : .24;
          item(11, x + 86 + j * 36, y + 71, .47);
        }
        ctx.globalAlpha = 1;
      });
      text(routes[level - 1].hint, W / 2, 377, 0, 12, .5);
      text('РЕКОРД', 129, 406, 4, 12, .5);
      number(scores.best, 58, 427, .76, 7);
      tile(3072, 1120, 258, 62, 255, 405);
      tile(3344, 1120, 178, 52, helpKey.x, helpKey.y);
    };
    const overlay = (mode, s, level, scores) => {
      box(0, 0, W, H, '#070417aa');
      tile(3072, 1280, 624, 350, 72, 64);
      const end = mode === 'won' || mode === 'lost';
      const titles = { paused: 'ПАУЗА', help: 'КАК ИГРАТЬ', lost: 'ЗОМБИ ПОБЕДИЛИ', won: 'ХЛЕБ ДОСТАВЛЕН!' };
      text(titles[mode], 384, 87, mode === 'lost' ? 3 : 1, 24, .5);
      if (end) {
        for (let j = 0; j < 3; j++) {
          ctx.globalAlpha = j < s.stars ? 1 : .23;
          item(11, 287 + j * 97, 206, 1.05);
        }
        ctx.globalAlpha = 1;
        text(`СЧЁТ ${s.score}    РЕКОРД ${scores.best}`, 384, 220, 0, 16, .5);
        text(`ЗОМБИ: ${s.kills}    СЕРИЯ: ${s.bestCombo}    ${s.route.goal}: ${s.rescued}/3`, 384, 262, 2, 12, .5);
        text('ЗВЁЗДЫ: ХЛЕБ · ВСЕ ЦЕЛИ · СЕРИЯ Х8', 384, 299, 4, 12, .5);
      } else {
        const lines = [
          routes[level - 1].hint,
          'Победи босса и доставь хлеб домой!',
          'A/D: бег    W: прыжок    S: удар вниз',
          'Пробел: автоогонь    Мышь: прицел',
          'Shift: рывок    F: мега-пук при 100%',
          'Веди пальцем. Второй палец: рывок',
        ];
        lines.forEach((line, i) => text(line, 384, 141 + i * 26, i ? 0 : 2, 12, .5));
        kits.forEach((kit, i) => {
          const x = 164 + i * 110;
          gear(i, x - 40, 295);
          text(kit.title, x, 338, s?.hero.gear === i ? 1 : 4, 12, .5);
        });
      }
      const action = { paused: 'ПРОДОЛЖИТЬ', help: 'НАЗАД', lost: 'ЕЩЁ РАЗ', won: level === 3 ? 'В МЕНЮ' : 'СЛЕДУЮЩИЙ УРОВЕНЬ' };
      const resume = mode === 'lost' && s.checkpoint.phase !== 'street' ? 'С КОНТРОЛЬНОЙ ТОЧКИ' : action[mode];
      text(`${resume}  [ENTER]`, W / 2, 361, 1, 12, .5);
    };
    return (mode, s, level, scores) => {
      if (!s) menu(level, scores);
      else {
        ctx.save();
        if (!reduced && s.shake) {
          const amount = s.shake * .53;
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
  };

  const soundtrack = () => {
    let audio, noise, output, track, requested, paused;
    const activate = () => {
      if (!window.AudioContext) return;
      if (!audio) {
        audio = new AudioContext();
        output = audio.createGain();
        output.gain.value = .42;
        const limiter = audio.createDynamicsCompressor();
        limiter.threshold.value = -6;
        limiter.knee.value = 6;
        limiter.ratio.value = 12;
        limiter.attack.value = .002;
        output.connect(limiter).connect(audio.destination);
        noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
        const samples = noise.getChannelData(0);
        for (let j = 0; j < samples.length; j++) samples[j] = Math.random() * 2 - 1;
      }
      if (audio.state === 'suspended' || audio.state === 'interrupted') void audio.resume();
    };
    const synth = destination => (type, from, to, length, volume, delay = 0, sustain = 0) => {
      const ctx = destination.context;
      const start = ctx.currentTime + delay;
      const gate = ctx.createGain();
      gate.gain.setValueAtTime(0, start);
      gate.gain.linearRampToValueAtTime(volume, start + .004);
      if (sustain) gate.gain.linearRampToValueAtTime(volume * .6, start + sustain);
      gate.gain.exponentialRampToValueAtTime(.0001, start + length);
      gate.connect(destination);
      const hiss = type === 'noise' || type === 'hat';
      const source = hiss ? ctx.createBufferSource() : ctx.createOscillator();
      let pitch;
      if (hiss) {
        source.buffer = noise;
        const filter = ctx.createBiquadFilter();
        filter.type = type === 'hat' ? 'highpass' : 'lowpass';
        source.connect(filter).connect(gate);
        pitch = filter.frequency;
      } else {
        source.type = type;
        source.connect(gate);
        pitch = source.frequency;
      }
      pitch.setValueAtTime(from, start);
      pitch.exponentialRampToValueAtTime(to, start + length);
      source.start(start);
      source.stop(start + length + .01);
    };
    const play = event => {
      if (!audio || !output.gain.value) return;
      const tone = synth(output);
      switch (event) {
        case 'shot':
          tone('noise', 5100, 620, .105, .31);
          tone('triangle', 351, 53, .099, .27);
          break;
        case 'zap': tone('sawtooth', 991, 132, .15, .12); break;
        case 'launch': tone('noise', 260, 4400, .35, .39); break;
        case 'boom':
          tone('noise', 3700, 110, .82, .64);
          tone('sine', 166, 25, .65, .71);
          tone('noise', 680, 88, .61, .48, .13);
          break;
        case 'kick':
        case 'slam':
        case 'crunch':
          tone('noise', 1800, 388, .26, .38);
          tone('triangle', 186, 27, .23, .42);
          break;
        case 'dash': tone('noise', 5300, 260, .32, .55); break;
        case 'jump': tone('triangle', 230, 565, .21, .19); break;
        case 'meow':
          tone('triangle', 560, 1130, .17, .35);
          tone('triangle', 1130, 628, .29, .33, .11);
          break;
        case 'spit': tone('sawtooth', 451, 61, .19, .13); break;
        case 'special':
          for (let j = 0; j < 5; j++) tone('sawtooth', 115 - 9 * j, 36, .34, .27, .09 * j);
          break;
        case 'glass':
          for (let j = 0; j < 6; j++) tone('triangle', 2800 - 306 * j, 522, .22, .17, j * .018);
          break;
        case 'warn':
        case 'hurt':
        case 'boss':
          tone('square', 233, 81, .46, .16);
          tone('square', 175, 55, .4, .11, .13);
          break;
        case 'pick':
        case 'forge':
        case 'goal':
        case 'clear':
        case 'win':
        case 'lost': {
          const notes = event === 'lost' ? [392, 330, 294, 196, 98] : event === 'win' ? [392, 494, 587, 784, 988, 1175, 1568] : [659, 988, 1318];
          notes.forEach((v, j) => tone('triangle', v, v, .29, .41, j * .087));
          break;
        }
      }
    };
    // Each pattern is one bar of sixteenths. Uppercase notes mark chord accents.
    const street = {
      bpm: 162, kicks: 'x--x--x-x-x----x', riff: 'X-xx--X-x-x-X-xx',
      roots: [0, 0, 8, 10, 0, 3, 10, 7],
      lead: [12, null, 12, 15, 19, null, 17, 15, 12, null, 7, 10, 12, null, null, 7],
    };
    const boss = {
      bpm: 180, kicks: 'x-xx--xxx-xx--xx', riff: 'X-xxX-xxX-xX--xx',
      roots: [0, 1, 0, 6, 0, 1, 3, 1],
      lead: [19, 18, 19, null, 13, null, 12, null, 19, 18, 19, 24, 22, 18, 13, 12],
    };
    const chase = {
      bpm: 174, kicks: 'x-x---xx-x-x--x-', riff: 'X-x-X-xx-Xx-X-x-',
      roots: [0, 3, 5, 7, 8, 10, 12, 7],
      lead: [12, 15, 19, 24, null, 22, 19, 17, 15, 17, 19, 22, 24, null, 19, null],
    };
    const playBar = (tone, song, bar, key, tick) => {
      const bass = key * 2 ** (song.roots[bar] / 12);
      for (let n = 0; n < 16; n++) {
        const delay = n * tick;
        const fill = bar % 4 === 3 && n >= 12;
        if (song.kicks[n] === 'x') {
          tone('sine', 148, 42, .23, .62, delay, .054);
          tone('noise', 4600, 220, .047, .2, delay);
        }
        if (n === 4 || n === 12 || fill) {
          tone('triangle', 232, 117, .15, .26, delay, .028);
          tone('noise', 7800, 1750, .21, .29, delay, .035);
        }
        if (n % 2 === 0) {
          const crash = n === 0 && bar % 4 === 0;
          tone('hat', 6400, 9400, crash ? .55 : n % 4 ? .12 : .07, crash ? .16 : .085, delay);
        }
        const note = song.riff[n];
        if (note !== '-' && !fill) {
          const length = tick * (note === 'X' ? 1.8 : .88);
          tone('triangle', bass, bass, length, .32, delay, length * .76);
          tone('sawtooth', bass * 2, bass * 2, length, .115, delay, length * .68);
          if (note === 'X') {
            tone('sawtooth', bass * 3, bass * 3, length, .072, delay, length * .7);
            tone('square', bass * 4, bass * 4, length, .048, delay, length * .6);
          }
        }
        if (n % 2 === 0 && !fill) {
          const index = bar % 2 * 8 + n / 2;
          const pitch = song.lead[index];
          if (pitch !== null) {
            const hz = key * 4 * 2 ** ((pitch + (bar % 4 < 2 ? 0 : 7)) / 12);
            const length = tick * (song.lead[index + 1] === null ? 3.6 : 1.55);
            tone('square', hz, hz, length, .066, delay, length * .74);
            tone('triangle', hz * 2.01, hz * 2, length, .052, delay, length * .65);
          }
        }
      }
    };
    const renderLoop = async (song, level) => {
      const tick = 15 / song.bpm;
      const key = [41.2, 49, 36.71][level - 1];
      const rate = audio.sampleRate, frames = Math.round(16 * tick * rate);
      const buffer = audio.createBuffer(1, frames * song.roots.length, rate);
      const samples = buffer.getChannelData(0);
      // Render one bar at a time. Mix the last beat's decay into the next bar, including the loop boundary.
      for (let bar = 0; bar < song.roots.length; bar++) {
        const offline = new OfflineAudioContext(1, frames + Math.ceil(4 * tick * rate), rate);
        playBar(synth(offline.destination), song, bar, key, tick);
        const data = (await offline.startRendering()).getChannelData(0);
        const offset = bar * frames;
        for (let i = 0; i < data.length; i++) samples[(offset + i) % samples.length] += data[i];
      }
      return buffer;
    };
    const sync = (mode, run, muted) => {
      if (!audio) return;
      paused = mode === 'paused';
      output.gain.value = muted || !run || paused ? 0 : .42;
      if (track) track.playbackRate.value = paused ? 0 : 1;
      if (paused) return;
      if (mode !== 'playing') {
        requested = null;
        track?.stop();
        track = null;
        return;
      }
      const song = run.phase === 'street' ? street : run.phase === 'boss' ? boss : chase;
      if (song.level !== run.level) {
        song.level = run.level;
        song.loop = renderLoop(song, run.level);
      }
      const loop = song.loop;
      if (requested === loop) return;
      requested = loop;
      loop.then(buffer => {
        // Keep the previous track playing until its replacement is ready.
        if (requested !== loop) return;
        track?.stop();
        track = audio.createBufferSource();
        track.buffer = buffer;
        track.loop = true;
        track.playbackRate.value = paused ? 0 : 1;
        track.connect(output);
        track.start();
      });
    };
    return { activate, play, sync };
  };

  const readScore = key => {
    try {
      const value = Number(localStorage.getItem(key));
      if (Number.isSafeInteger(value) && value > 0) return value;
    } catch { /* Storage is optional. */ }
    return 0;
  };
  const saveScore = (key, value) => {
    try { localStorage.setItem(key, String(value)); } catch { /* Keep the score for this session. */ }
  };
  const bestKey = 'redlamp-breadrun-best';
  const starsKey = level => `redlamp-breadrun-stars-${level}`;

  const mount = (container, api) => {
    const node = (tag, className, parent) => {
      const el = document.createElement(tag);
      el.className = className;
      parent.append(el);
      return el;
    };
    const toolbar = node('div', 'w95-menubar', container);
    toolbar.setAttribute('role', 'toolbar');
    toolbar.setAttribute('aria-label', 'Управление Походом за хлебом');
    const button = label => {
      const el = node('button', 'w95-menu-btn', toolbar);
      el.type = 'button';
      el.textContent = label;
      return el;
    };
    const reset = button('Новая игра'), pause = button('Пауза (P)'), sound = button('Без звука (M)'), full = button('На весь экран');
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
    const keys = new Set();
    let level = 1, mode = 'menu', run = null;
    let raf = 0, last = null, painter, status = '';
    let muted = false, touch = false, pointer = null, taps = {};

    const draw = () => painter?.(mode, run, level, scores);
    const syncSound = () => audio.sync(mode, run, muted);
    const setStatus = next => {
      if (next !== status) api.setStatus(next);
      status = next;
    };
    const playingStatus = () => {
      let objective = run.banner;
      if (run.phase === 'street') objective = run.carrying ? 'Отнеси подарок папе' : run.route.hint;
      if (brief.textContent !== objective) {
        brief.textContent = objective;
        pad.hidden = run.phase === 'boarding' || arrived(run);
      }
      const help = touch ? 'Веди пальцем · Второй палец: рывок' : 'A/D: бег · W: прыжок · S: вниз · Пробел: огонь · Shift: рывок · F: мега-пук';
      setStatus(`Ур.${level} · Папа ХП: ${run.hp} · ${run.phase === 'street' ? help : objective}`);
    };
    const change = next => {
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
        case 'help': setStatus('Как играть · Enter или клик: назад'); break;
        case 'paused': setStatus('Пауза · P или клик: продолжить'); break;
        case 'playing':
          playingStatus();
          raf = requestAnimationFrame(frame);
          break;
        case 'won':
          setStatus(`Победа! Счёт: ${run.score} · Звёзд: ${run.stars} · Enter: ${level < 3 ? 'следующий уровень' : 'в меню'}`);
          break;
        case 'lost': setStatus(`Игра окончена · Счёт: ${run.score} · Enter: ${run.checkpoint.phase === 'street' ? 'ещё раз' : 'с контрольной точки'}`); break;
      }
      syncSound();
      draw();
    };
    const finish = () => {
      if (run.phase === 'won' && run.stars > scores.stars[level - 1]) {
        scores.stars[level - 1] = run.stars;
        saveScore(starsKey(level), run.stars);
      }
      if (run.score > scores.best) {
        scores.best = run.score;
        saveScore(bestKey, run.score);
      }
      change(run.phase);
      api.announce(status);
    };
    const frame = timestamp => {
      if (!api.isActive()) return change('paused');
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
        ...taps, axis, fire: taps.fire || keys.has('Space') || autoFire || !!pointer,
        aim: touch ? null : pointer ?? taps.aim,
      });
      taps = {};
      for (const event of run.events) {
        if (event.text) api.announce(event.text);
        else {
          audio.play(event);
          if (event === 'dash') api.announce('Рывок!');
        }
      }
      if (run.phase === 'won' || run.phase === 'lost') return finish();
      if (run.phase !== phase) syncSound();
      playingStatus();
      draw();
      raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (!painter) return;
      audio.activate();
      if (mode === 'help') return change('menu');
      if (mode === 'paused') return change('playing');
      if (mode === 'won' && level === routes.length) {
        level = 1;
        return change('menu');
      }
      const carry = mode === 'won' ? run.score : 0;
      if (mode === 'won') level++;
      run = mode === 'lost' ? retry(run) : createRun(level, carry);
      change('playing');
      api.announce(run.phase === 'street' ? `${run.route.title}. ${run.route.hint}` : run.banner);
    };
    const togglePause = () => {
      if (mode === 'playing') change('paused');
      else if (mode === 'paused') start();
    };
    const toggleSound = () => {
      muted = !muted;
      audio.activate();
      syncSound();
      sound.textContent = muted ? 'Со звуком (M)' : 'Без звука (M)';
      sound.setAttribute('aria-pressed', String(muted));
    };
    const actions = { KeyW: 'jump', ArrowUp: 'jump', KeyS: 'down', ArrowDown: 'down', ShiftLeft: 'dash', ShiftRight: 'dash', KeyF: 'special' };
    window.addEventListener('keydown', event => {
      if (!api.isActive() || !painter || event.ctrlKey || event.metaKey || event.altKey) return;
      const code = event.code;
      if (event.target instanceof HTMLButtonElement && (code === 'Enter' || code === 'Space')) return;
      if (code.startsWith('Arrow') || code === 'Space' || code === 'Enter') event.preventDefault();
      if (event.repeat) return;
      if (code === 'KeyM') return toggleSound();
      if (code === 'Enter' && mode !== 'playing') return start();
      if (mode === 'help' && (code === 'KeyH' || code === 'Escape')) return change('menu');
      if (mode === 'menu') {
        if (code === 'KeyH') return change('help');
        if (/^Digit[123]$/.test(code)) level = Number(code.at(-1));
        else if (code === 'ArrowRight') level = level % 3 + 1;
        else if (code === 'ArrowLeft') level = (level + 1) % 3 + 1;
        else return;
        return change('menu');
      }
      if (code === 'KeyP' || code === 'Escape') return togglePause();
      if (mode !== 'playing') return;
      if (Object.hasOwn(actions, code)) taps[actions[code]] = true;
      if (code === 'Space') taps.fire = true;
      keys.add(code);
    });
    window.addEventListener('keyup', e => keys.delete(e.code));
    const controls = [
      ['left', '←', 'Влево'], ['right', '→', 'Вправо'], ['fire', 'Огонь'], ['jump', 'Прыжок'],
      ['special', 'Мега-пук'], ['down', 'Вниз'], ['dash', 'Рывок'],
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
        } else taps[action] = true;
      });
      key.addEventListener('lostpointercapture', () => {
        keys.delete(action);
        key.removeAttribute('data-held');
      });
    }
    const position = e => {
      const rect = canvas.getBoundingClientRect();
      return { x: (e.clientX - rect.left) * W / rect.width, y: (e.clientY - rect.top) * H / rect.height };
    };
    canvas.addEventListener('pointerdown', e => {
      if (!painter || e.button !== 0) return;
      canvas.focus();
      const { x, y } = position(e);
      if (mode === 'menu') {
        const inside = r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
        if (inside(helpKey)) return change('help');
        const i = routes.findIndex((_, n) => inside(menuCard(n)));
        if (i !== -1) {
          level = i + 1;
          return change('menu');
        }
      }
      touch = e.pointerType === 'touch';
      stage.toggleAttribute('data-touch', touch);
      if (mode !== 'playing') return start();
      if (pointer && touch) taps.dash = true;
      else {
        pointer = { x, y, id: e.pointerId, origin: y };
        taps.fire = true;
        taps.aim = pointer;
        if (touch && y < run.hero.y - 115) taps.jump = true;
        canvas.setPointerCapture(e.pointerId);
      }
    });
    canvas.addEventListener('pointermove', e => {
      if (e.pointerId !== pointer?.id) return;
      Object.assign(pointer, position(e));
      if (touch && Math.abs(pointer.y - pointer.origin) > 58) {
        taps[pointer.y < pointer.origin ? 'jump' : 'down'] = true;
        pointer.origin = pointer.y;
      }
    });
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      canvas.addEventListener(name, e => {
        if (e.pointerId === pointer?.id) pointer = null;
      });
    }
    reset.addEventListener('click', () => {
      level = 1;
      change('menu');
      canvas.focus();
    });
    pause.addEventListener('click', () => { togglePause(); canvas.focus(); });
    sound.addEventListener('click', () => { toggleSound(); canvas.focus(); });
    full.addEventListener('click', async () => {
      try {
        if (document.fullscreenElement === stage) await document.exitFullscreen();
        else await stage.requestFullscreen();
      } catch {
        api.announce('Браузер не разрешил полноэкранный режим.');
      }
    });
    stage.addEventListener('fullscreenchange', () => {
      const active = document.fullscreenElement === stage;
      full.textContent = active ? 'Выйти из полноэкранного режима' : 'На весь экран';
      if (active) floating.append(pause, full);
      else toolbar.append(pause, sound, full);
      canvas.focus();
    });
    const suspend = () => {
      if (mode === 'playing') change('paused');
    };
    window.addEventListener('blur', suspend);
    document.addEventListener('visibilitychange', () => { if (document.hidden) suspend(); });
    api.onVisibilityChange(visible => visible ? draw() : suspend());
    api.onClose(suspend);

    const { winterArt, fatherPhoto } = api.windowEl.dataset;
    const atlas = new Image(), photo = new Image();
    atlas.src = winterArt;
    photo.src = fatherPhoto;
    canvas.focus();
    reset.disabled = pause.disabled = true;
    Promise.all([atlas.decode(), photo.decode().catch(() => null)]).then(() => {
      painter = createPainter(canvas, atlas, photo.naturalWidth ? photo : null, reduced);
      reset.disabled = false;
      change('menu');
    }).catch(() => setStatus('Не удалось загрузить графику. Обнови страницу.'));
  };

  globalThis.RedlampGames ??= {};
  globalThis.RedlampGames.breadrun = { createRun, advance, retry, createPainter, mount };
})();
