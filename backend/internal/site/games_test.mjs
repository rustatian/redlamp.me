import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

await import('./assets/games/minesweeper.js');
await import('./assets/games/solitaire.js');
await import('./assets/games/skifree.js');
await import('./assets/games/breadrun.js');

describe('Minesweeper engine', () => {
  const mine = globalThis.RedlampGames.minesweeper;

  const difficultyCases = [
    { name: 'beginner board is 9x9 with 10 mines', key: 'beginner', rows: 9, cols: 9, mines: 10 },
    { name: 'intermediate board is 16x16 with 40 mines', key: 'intermediate', rows: 16, cols: 16, mines: 40 },
    { name: 'expert board is 16x30 with 99 mines', key: 'expert', rows: 16, cols: 30, mines: 99 },
  ];

  for (const tc of difficultyCases) {
    it(tc.name, () => {
      const state = mine.createGame(tc.key);
      assert.equal(state.rows, tc.rows);
      assert.equal(state.cols, tc.cols);
      assert.equal(state.mines, tc.mines);
      assert.equal(state.cells.length, tc.rows * tc.cols);
      assert.equal(state.status, 'ready');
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
      assert.equal(mine.formatCounter(tc.value), tc.want);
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
      assert.equal(mineCount, 10);
      assert.equal(state.cells[tc.safeIndex].mine, false);
      assert.equal(state.cells[tc.safeIndex].state, 'revealed');
      assert.equal(state.status, 'playing');
    });
  }

  it('flood-fills zero region and wins when only mine remains', () => {
    const state = mine.createCustomGame(3, 3, [8]);
    mine.revealCell(state, 0);
    assert.equal(state.status, 'won');
    assert.equal(state.revealed, 8);
    assert.equal(state.cells[8].state, 'flagged');
    assert.equal(state.flags, 1);
  });

  it('revealing numbered cell stops flood-fill at that cell', () => {
    const state = mine.createCustomGame(3, 3, [8]);
    mine.revealCell(state, 4);
    assert.equal(state.status, 'playing');
    assert.equal(state.revealed, 1);
    assert.equal(state.cells[4].adjacent, 1);
  });

  it('cycles flags hidden -> flagged -> question -> hidden and blocks reveal while flagged', () => {
    const state = mine.createCustomGame(3, 3, [8]);
    mine.toggleFlag(state, 4);
    assert.equal(state.cells[4].state, 'flagged');
    assert.equal(state.flags, 1);

    const res = mine.revealCell(state, 4);
    assert.equal(res.changed, false);
    assert.equal(state.cells[4].state, 'flagged');

    mine.toggleFlag(state, 4);
    assert.equal(state.cells[4].state, 'question');
    assert.equal(state.flags, 0);

    mine.toggleFlag(state, 4);
    assert.equal(state.cells[4].state, 'hidden');
    assert.equal(state.flags, 0);
  });

  it('chord reveals safe neighbors when adjacent flags match count', () => {
    const state = mine.createCustomGame(3, 3, [8]);
    mine.revealCell(state, 4);
    mine.toggleFlag(state, 8);
    mine.chordCell(state, 4);
    assert.equal(state.status, 'won');
    assert.equal(state.revealed, 8);
  });

  it('chord with misplaced flag detonates adjacent mine', () => {
    const state = mine.createCustomGame(3, 3, [8]);
    mine.revealCell(state, 4);
    mine.toggleFlag(state, 7);
    mine.chordCell(state, 4);
    assert.equal(state.status, 'lost');
    assert.equal(state.explodedIndex, 8);
  });

  it('clicking mine ends game and locks board', () => {
    const state = mine.createCustomGame(3, 3, [8]);
    mine.revealCell(state, 8);
    assert.equal(state.status, 'lost');
    assert.equal(state.explodedIndex, 8);
    const after = mine.revealCell(state, 0);
    assert.equal(after.changed, false);
  });
});

describe('Solitaire engine', () => {
  const sol = globalThis.RedlampGames.solitaire;

  it('creates a 52-card unique deck and deals standard Klondike layout', () => {
    const deck = sol.createDeck();
    assert.equal(deck.length, 52);
    assert.equal(new Set(deck.map(c => c.id)).size, 52);

    const state = sol.dealGame({ drawCount: 1, deck });
    assert.deepEqual(state.tableau.map(p => p.length), [1, 2, 3, 4, 5, 6, 7]);
    assert.equal(state.stock.length, 24);
    assert.equal(state.waste.length, 0);
    assert.equal(state.foundations.length, 4);
    for (const pile of state.tableau) {
      assert.equal(pile[pile.length - 1].faceUp, true);
      for (let i = 0; i < pile.length - 1; i += 1) {
        assert.equal(pile[i].faceUp, false);
      }
    }
  });

  const foundationCases = [
    { name: 'Ace fits empty foundation', card: { suit: 'spades', rank: 1, faceUp: true }, pile: [], want: true },
    { name: 'Two does not fit empty foundation', card: { suit: 'spades', rank: 2, faceUp: true }, pile: [], want: false },
    { name: 'Two of same suit fits on Ace', card: { suit: 'spades', rank: 2, faceUp: true }, pile: [{ suit: 'spades', rank: 1, faceUp: true }], want: true },
    { name: 'Two of different suit is rejected', card: { suit: 'hearts', rank: 2, faceUp: true }, pile: [{ suit: 'spades', rank: 1, faceUp: true }], want: false },
    { name: 'Three skips rank on Ace and is rejected', card: { suit: 'spades', rank: 3, faceUp: true }, pile: [{ suit: 'spades', rank: 1, faceUp: true }], want: false },
  ];

  for (const tc of foundationCases) {
    it(tc.name, () => {
      assert.equal(sol.canPlaceOnFoundation(tc.card, tc.pile), tc.want);
    });
  }

  const tableauCases = [
    { name: 'King fits empty tableau column', card: { suit: 'hearts', rank: 13, faceUp: true }, pile: [], want: true },
    { name: 'Queen does not fit empty tableau column', card: { suit: 'hearts', rank: 12, faceUp: true }, pile: [], want: false },
    { name: 'Red 6 fits on face-up Black 7', card: { suit: 'hearts', rank: 6, faceUp: true }, pile: [{ suit: 'spades', rank: 7, faceUp: true }], want: true },
    { name: 'Black 6 is rejected on Black 7', card: { suit: 'clubs', rank: 6, faceUp: true }, pile: [{ suit: 'spades', rank: 7, faceUp: true }], want: false },
    { name: 'Red 8 is rejected on Black 7', card: { suit: 'diamonds', rank: 8, faceUp: true }, pile: [{ suit: 'spades', rank: 7, faceUp: true }], want: false },
    { name: 'Red 6 is rejected on face-down Black 7', card: { suit: 'hearts', rank: 6, faceUp: true }, pile: [{ suit: 'spades', rank: 7, faceUp: false }], want: false },
  ];

  for (const tc of tableauCases) {
    it(tc.name, () => {
      assert.equal(sol.canPlaceOnTableau(tc.card, tc.pile), tc.want);
    });
  }

  it('draws 3 cards at a time and recycles waste back to stock', () => {
    const state = sol.dealGame({ drawCount: 3, deck: sol.createDeck() });
    assert.equal(sol.drawFromStock(state), true);
    assert.equal(state.waste.length, 3);
    assert.equal(state.stock.length, 21);
    while (state.stock.length > 0) {
      sol.drawFromStock(state);
    }
    assert.equal(state.stock.length, 0);
    assert.equal(state.waste.length, 24);
    assert.equal(sol.drawFromStock(state), true);
    assert.equal(state.stock.length, 24);
    assert.equal(state.waste.length, 0);
    assert.equal(state.stock.every(c => !c.faceUp), true);
  });

  it('moves stacks, scores foundation moves, flips exposed cards, and supports undo', () => {
    const state = {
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

    assert.equal(sol.moveCards(state, { zone: 'tableau', pile: 0, index: 1 }, { zone: 'tableau', pile: 1 }), true);
    assert.equal(state.tableau[1].length, 3);
    assert.equal(state.tableau[0][0].faceUp, true);
    assert.equal(state.score, 5);

    assert.equal(sol.moveCards(state, { zone: 'waste' }, { zone: 'foundation', pile: 0 }), true);
    assert.equal(state.foundations[0].length, 1);
    assert.equal(state.score, 15);

    assert.equal(sol.undoMove(state), true);
    assert.equal(state.foundations[0].length, 0);
    assert.equal(state.waste.length, 1);
    assert.equal(state.score, 5);
  });

  it('auto-completes an all-face-up board to victory', () => {
    const state = {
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

    assert.equal(sol.canAutoComplete(state), true);
    while (sol.stepAutoComplete(state)) {
      /* Advance until all spades reach foundation. */
    }
    assert.equal(sol.isWon(state), true);
  });
});

describe('SkiFree engine', () => {
  const ski = globalThis.RedlampGames.skifree;

  const velocityCases = [
    { name: 'stopped skier has zero velocity', dir: 'stop', fast: false, wantVx: 0, wantVy: 0 },
    { name: 'straight downhill moves at base speed', dir: 0, fast: false, wantVx: 0, wantVy: 260 },
    { name: 'diagonal left moves left and down', dir: -1, fast: false, wantVx: -95, wantVy: 210 },
    { name: 'hard right moves mostly right', dir: 2, fast: false, wantVx: 150, wantVy: 110 },
    { name: 'fast mode outruns Yeti chase speed', dir: 0, fast: true, wantVx: 0, wantVy: 429 },
  ];

  for (const tc of velocityCases) {
    it(tc.name, () => {
      const v = ski.directionVelocity(tc.dir, tc.fast);
      assert.equal(Math.round(v.vx), tc.wantVx);
      assert.equal(Math.round(v.vy), tc.wantVy);
    });
  }

  it('fast downhill speed exceeds Yeti chase speed while normal speed is slower', () => {
    const normal = ski.directionVelocity(0, false).vy;
    const fast = ski.directionVelocity(0, true).vy;
    assert.ok(normal < ski.YETI_SPEED);
    assert.ok(fast > ski.YETI_SPEED);
  });

  it('launches off ramp for air time and +50 style points', () => {
    const state = ski.createState();
    state.status = 'playing';
    state.dir = 0;
    state.obstacles = [{ kind: 'ramp', x: state.skierX, y: state.skierY + 8, hit: false }];
    ski.stepGame(state, 0.05, () => 0.5);
    assert.ok(state.airTime > 0.5);
    assert.equal(state.style, 50);
  });

  it('crashes into tree on ground but jumps safely over rocks while airborne', () => {
    const ground = ski.createState();
    ground.status = 'playing';
    ground.dir = 0;
    ground.obstacles = [{ kind: 'tree', x: ground.skierX, y: ground.skierY + 6, hit: false }];
    ski.stepGame(ground, 0.05, () => 0.5);
    assert.ok(ground.crashTimer > 0);

    const airborne = ski.createState();
    airborne.status = 'playing';
    airborne.dir = 0;
    airborne.airTime = 0.6;
    airborne.obstacles = [{ kind: 'rock', x: airborne.skierX, y: airborne.skierY + 6, hit: false }];
    ski.stepGame(airborne, 0.05, () => 0.5);
    assert.equal(airborne.crashTimer, 0);
  });

  it('spawns Yeti at 2000m and eats a normal-speed skier', () => {
    const state = ski.createState();
    state.status = 'playing';
    state.dir = 0;
    state.skierY = ski.YETI_TRIGGER_METERS * ski.PIXELS_PER_METER;
    state.obstacles = [];
    ski.stepGame(state, 0.05, () => 0.5);
    assert.equal(state.yeti.active, true);

    for (let i = 0; i < 120 && state.status === 'playing'; i += 1) {
      state.obstacles = [];
      ski.stepGame(state, 0.05, () => 0.5);
    }
    assert.equal(state.status, 'eaten');
  });
});

describe('BreadRun (Поход за хлебом) engine', () => {
  const bread = globalThis.RedlampGames.breadrun;

  it('initializes at Home with full Father HP, 30-round AK-47, and escort leash', () => {
    const state = bread.createState({ rng: () => 0.5 });
    assert.equal(state.status, 'ready');
    assert.equal(state.phase, 'to_bakery');
    assert.equal(state.hasBread, false);
    assert.equal(state.father.x, bread.HOME_X);
    assert.equal(state.father.hp, bread.FATHER_MAX_HP);
    assert.equal(state.son.ammo, bread.AK_MAG_SIZE);
    assert.equal(state.son.nearFather, true);
    assert.equal(state.score, 0);
  });

  it('completes round trip to bakery, buys bread, and wins upon returning home', () => {
    const state = bread.createState({ rng: () => 0.5 });
    state.status = 'playing';
    state.father.hp = 70;
    state.father.x = bread.BAKERY_X - 2;
    state.zombies = [];

    bread.stepGame(state, 0.1, {}, () => 0.5);
    assert.equal(state.phase, 'at_bakery');
    assert.equal(state.hasBread, false);

    for (let i = 0; i < 30 && state.phase === 'at_bakery'; i += 1) {
      state.zombies = [];
      bread.stepGame(state, 0.1, {}, () => 0.5);
    }
    assert.equal(state.phase, 'return_home');
    assert.equal(state.hasBread, true);
    assert.equal(state.score, 500);
    assert.equal(state.father.hp, 85);

    state.father.x = bread.HOME_X + 8;
    state.zombies = [];
    bread.stepGame(state, 0.1, {}, () => 0.5);
    assert.equal(state.status, 'won');
    assert.equal(state.victorySummary.deliveryBonus, 1000);
    assert.equal(state.victorySummary.hpBonus, 85 * 15);
    assert.equal(state.score, 500 + 1000 + 85 * 15);

    const next = bread.startNextTrip(state, () => 0.5);
    assert.equal(next.status, 'playing');
    assert.equal(next.level, 2);
    assert.equal(next.score, state.score);
    assert.equal(next.father.hp, bread.FATHER_MAX_HP);
    assert.equal(next.father.x, bread.HOME_X);
  });

  it('fires AK-47, depletes magazine, reloads faster near Father, and supports rapid x3 spread', () => {
    const state = bread.createState({ rng: () => 0.5 });
    state.status = 'playing';

    assert.equal(bread.fireWeapon(state, 0), true);
    assert.equal(state.son.ammo, bread.AK_MAG_SIZE - 1);
    assert.equal(state.bullets.length, 1);

    state.son.nearFather = true;
    assert.equal(bread.reloadWeapon(state), true);
    assert.equal(state.son.reloadTimer, bread.AK_CLOSE_RELOAD_TIME);

    state.son.reloadTimer = 0;
    state.son.nearFather = false;
    assert.equal(bread.reloadWeapon(state), true);
    assert.equal(state.son.reloadTimer, bread.AK_RELOAD_TIME);

    state.son.reloadTimer = 0;
    state.son.fireCooldown = 0;
    state.son.ammo = 1;
    assert.equal(bread.fireWeapon(state, 0), true);
    assert.equal(state.son.ammo, 0);
    assert.ok(state.son.reloadTimer > 0);

    state.son.reloadTimer = 0;
    state.son.fireCooldown = 0;
    state.son.ammo = 12;
    state.son.rapidTimer = 5;
    state.bullets = [];
    assert.equal(bread.fireWeapon(state, 0), true);
    assert.equal(state.bullets.length, 3);
    assert.equal(state.son.ammo, 12);
  });

  it('damages and kills zombies with bullets, applies knockback, and multiplies score by combo', () => {
    const state = bread.createState({ rng: () => 0.99 });
    state.status = 'playing';
    state.combo = 2;
    state.zombies = [
      {
        kind: 'walker',
        x: 200,
        y: bread.FATHER_LANE_Y,
        hp: 10,
        maxHp: 30,
        speed: 34,
        damage: 12,
        score: 100,
        radius: 10,
        knockback: 18,
        guaranteedDrop: false,
        facing: -1,
        anim: 0,
        hitFlash: 0,
        freezeTimer: 0,
      },
    ];
    state.bullets = [{ x: 196, y: bread.FATHER_LANE_Y - 10, vx: 320, vy: 0, life: 1 }];
    state.spawnTimer = 99;

    bread.stepGame(state, 0.02, {}, () => 0.99);
    assert.equal(state.zombies.length, 0);
    assert.equal(state.corpses.length, 1);
    assert.equal(state.kills, 1);
    assert.equal(state.score, 200);
    assert.equal(state.combo, 3);
  });

  const bonusCases = [
    {
      name: 'tea heals wounded Father by 25 HP and awards 50 score',
      kind: 'tea',
      initialHp: 60,
      wantHp: 85,
      wantScore: 50,
    },
    {
      name: 'tea at full Father HP converts to +250 score',
      kind: 'tea',
      initialHp: 100,
      wantHp: 100,
      wantScore: 250,
    },
    {
      name: 'rapid bonus enables x3 fire, refills mag, and adds 75 score',
      kind: 'rapid',
      initialHp: 100,
      wantHp: 100,
      wantScore: 75,
      check: s => assert.equal(s.son.rapidTimer, bread.RAPID_FIRE_DURATION),
    },
    {
      name: 'shield bonus grants 3 shield charges to Father',
      kind: 'shield',
      initialHp: 100,
      wantHp: 100,
      wantScore: 75,
      check: s => assert.equal(s.father.shieldHits, bread.SHIELD_MAX_HITS),
    },
    {
      name: 'freeze bonus freezes zombies and deals 15 frost damage',
      kind: 'freeze',
      initialHp: 100,
      wantHp: 100,
      wantScore: 100,
      withZombie: true,
      check: s => {
        assert.equal(s.zombies[0].freezeTimer, bread.FREEZE_DURATION);
        assert.equal(s.zombies[0].hp, 15);
      },
    },
    {
      name: 'bagel bonus adds 300 score and increases combo',
      kind: 'bagel',
      initialHp: 100,
      wantHp: 100,
      wantScore: 300,
      check: s => assert.equal(s.combo, 2),
    },
    {
      name: 'milk bonus boosts fire rate and refills magazine',
      kind: 'milk',
      initialHp: 100,
      wantHp: 100,
      wantScore: 75,
      check: s => {
        assert.equal(s.son.milkTimer, bread.MILK_DURATION);
        assert.equal(s.son.ammo, bread.AK_MAG_SIZE);
      },
    },
    {
      name: 'turkey bonus activates insane mode and adds 150 score',
      kind: 'turkey',
      initialHp: 100,
      wantHp: 100,
      wantScore: 150,
      check: s => assert.equal(s.son.insaneTimer, bread.TURKEY_INSANE_DURATION),
    },
  ];

  for (const tc of bonusCases) {
    it(tc.name, () => {
      const state = bread.createState({ rng: () => 0.5 });
      state.status = 'playing';
      state.father.hp = tc.initialHp;
      state.son.ammo = 5;
      if (tc.withZombie) {
        state.zombies = [{ x: 300, y: 160, hp: 30, maxHp: 30, freezeTimer: 0, hitFlash: 0 }];
      }
      bread.collectBonus(state, { kind: tc.kind, x: 100, y: 160 }, () => 0.5);
      assert.equal(state.father.hp, tc.wantHp);
      assert.equal(state.score, tc.wantScore);
      if (tc.check) tc.check(state);
    });
  }

  it('shield absorbs zombie bite, while unshielded bite drops HP to 0 and ends game', () => {
    const state = bread.createState({ rng: () => 0.5 });
    state.status = 'playing';
    state.father.shieldHits = 1;
    state.father.shieldTimer = 10;
    state.spawnTimer = 99;
    const makeZombie = () => ({
      kind: 'brute',
      x: state.father.x + 2,
      y: state.father.y,
      hp: 80,
      maxHp: 80,
      speed: 26,
      damage: 25,
      score: 300,
      radius: 13,
      knockback: 8,
      guaranteedDrop: true,
      facing: -1,
      anim: 0,
      hitFlash: 0,
      freezeTimer: 0,
    });
    state.zombies = [makeZombie()];

    bread.stepGame(state, 0.05, {}, () => 0.5);
    assert.equal(state.father.hp, bread.FATHER_MAX_HP);
    assert.equal(state.father.shieldHits, 0);
    assert.equal(state.status, 'playing');

    state.father.hurtTimer = 0;
    state.father.hp = 20;
    state.zombies = [makeZombie()];
    bread.stepGame(state, 0.05, {}, () => 0.5);
    assert.equal(state.father.hp, 0);
    assert.equal(state.status, 'gameover');
  });

  it('clamps Son inside street Y-lane and Father escort leash', () => {
    const state = bread.createState({ rng: () => 0.5 });
    state.status = 'playing';
    state.zombies = [];
    state.spawnTimer = 99;

    for (let i = 0; i < 40; i += 1) {
      bread.stepGame(state, 0.1, { moveX: 1, moveY: -1 }, () => 0.5);
    }
    assert.equal(state.son.y, bread.LANE_TOP);
    assert.ok(state.son.x <= state.father.x + bread.SON_LEASH_X + 0.01);
  });

  it('includes pixel bitmap font glyphs for all uppercase Cyrillic, Latin, HUD text, and Father phrases', () => {
    const required = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 !?:.,-+/%()[]>·';
    for (const ch of required) {
      const glyph = bread.PIXEL_FONT[ch];
      assert.ok(Array.isArray(glyph) && glyph.length === 7, `missing 5x7 glyph for ${ch}`);
    }
    const wantPhrases = [
      'СРАЩО!',
      'ПОГНАЛИ ЗА БУЛКАМИ!',
      'УКУСИЛИ ЗА ЯЙЦО!',
      'ПШЕНИЦА!',
      'СЫНЧЕЗ, ПРИКРЫВАЙ!',
      'Я ПОМОЙМУ УСРАЛСЯ!',
      'ОПА, ХЛЕБУШЕК!',
      'НА БАААЗУ!',
      'МАЙВЕЙ!',
    ];
    const speechPool = new Set([
      ...bread.FATHER_SPEECH_OUT,
      ...bread.FATHER_SPEECH_RETURN,
      ...bread.FATHER_SPEECH_HURT,
    ]);
    for (const phrase of wantPhrases) {
      assert.ok(speechPool.has(phrase), `missing Father phrase: ${phrase}`);
      for (const ch of phrase) {
        assert.ok(Array.isArray(bread.PIXEL_FONT[ch]), `missing glyph ${ch} in phrase ${phrase}`);
      }
    }
  });

  it('triggers Father automatic karate against approaching zombies and enforces cooldown', () => {
    const state = bread.createState({ rng: () => 0.5 });
    state.status = 'playing';
    state.spawnTimer = 99;
    state.father.karateCooldown = 0;
    state.zombies = [
      {
        kind: 'walker',
        x: state.father.x + 16,
        y: state.father.y,
        hp: 30,
        maxHp: 30,
        speed: 34,
        damage: 12,
        score: 100,
        radius: 10,
        knockback: 18,
        facing: -1,
        anim: 0,
        hitFlash: 0,
        freezeTimer: 0,
      },
    ];

    bread.stepGame(state, 0.05, {}, () => 0.5);
    assert.ok(state.events.includes('karate'));
    assert.equal(state.zombies[0].hp, 30 - bread.FATHER_KARATE_DAMAGE);
    assert.ok(state.zombies[0].x > state.father.x + 30);
    assert.ok(state.father.karateCooldown > 1.5);
  });

  it('auto-triggers Mega Fart when charged and zombies reach Father, leaving bloody corpses', () => {
    const state = bread.createState({ rng: () => 0.5 });
    state.status = 'playing';
    state.spawnTimer = 99;
    state.father.fartCharge = bread.FATHER_FART_MAX_CHARGE;
    state.zombies = [
      {
        kind: 'walker',
        x: state.father.x + 10,
        y: state.father.y,
        hp: 30,
        maxHp: 30,
        speed: 34,
        damage: 25,
        score: 100,
        radius: 10,
        knockback: 18,
        facing: -1,
        anim: 0,
        hitFlash: 0,
        freezeTimer: 0,
      },
      {
        kind: 'runner',
        x: state.father.x - 45,
        y: state.father.y,
        hp: 20,
        maxHp: 20,
        speed: 58,
        damage: 8,
        score: 150,
        radius: 9,
        knockback: 22,
        facing: 1,
        anim: 0,
        hitFlash: 0,
        freezeTimer: 0,
      },
    ];

    bread.stepGame(state, 0.05, {}, () => 0.5);
    assert.ok(state.events.includes('mega_fart'));
    assert.equal(state.father.hp, bread.FATHER_MAX_HP);
    assert.equal(state.father.fartCharge, 0);
    assert.equal(state.father.speech, 'Я ПОМОЙМУ УСРАЛСЯ!');
    assert.equal(state.zombies.length, 0);
    assert.equal(state.corpses.length, 2);

    // Dead zombie corpses stay on the street over future frames.
    for (let i = 0; i < 15; i += 1) {
      bread.stepGame(state, 0.1, {}, () => 0.5);
    }
    assert.equal(state.corpses.length, 2);

    // Manual KeyF (megaFart) also triggers Mega Fart when charged.
    state.father.fartCharge = bread.FATHER_FART_MAX_CHARGE;
    state.father.speech = '';
    bread.stepGame(state, 0.05, { megaFart: true }, () => 0.5);
    assert.ok(state.events.includes('mega_fart'));
    assert.equal(state.father.fartCharge, 0);
    assert.equal(state.father.speech, 'Я ПОМОЙМУ УСРАЛСЯ!');
  });

  it('applies Milk fast shots and Ticket to Turkey insane 5-way high-damage mode', () => {
    const state = bread.createState({ rng: () => 0.5 });
    state.status = 'playing';

    state.son.milkTimer = 5;
    assert.equal(bread.fireWeapon(state, 0), true);
    assert.equal(state.son.fireCooldown, bread.MILK_FIRE_COOLDOWN);
    assert.equal(state.bullets[0].vx, bread.MILK_BULLET_SPEED);

    state.bullets = [];
    state.son.fireCooldown = 0;
    state.son.milkTimer = 0;
    state.son.insaneTimer = 5;
    const ammoBefore = state.son.ammo;
    assert.equal(bread.fireWeapon(state, 0), true);
    assert.equal(state.bullets.length, 5);
    assert.equal(state.bullets[0].damage, bread.TURKEY_BULLET_DAMAGE);
    assert.equal(state.son.ammo, ammoBefore);
    assert.equal(state.son.fireCooldown, bread.TURKEY_FIRE_COOLDOWN);
  });

  it('head-pats Son to grant 5-second Rocket Launcher that detonates in splash radius', () => {
    const state = bread.createState({ rng: () => 0.9 });
    state.status = 'playing';
    state.spawnTimer = 99;
    state.father.headpatCooldown = 0;
    state.son.x = state.father.x + 12;
    state.son.y = state.father.y;

    bread.stepGame(state, 0.05, {}, () => 0.9);
    assert.ok(state.events.includes('headpat'));
    assert.ok(Math.abs(state.son.rocketTimer - bread.ROCKET_DURATION) <= 0.1);
    assert.equal(state.father.speech, 'СЫНЧЕЗ, ПРИКРЫВАЙ!');

    state.zombies = [
      {
        kind: 'walker',
        x: state.son.x + 60,
        y: state.son.y,
        hp: 30,
        maxHp: 30,
        speed: 34,
        damage: 12,
        score: 100,
        radius: 10,
        knockback: 18,
        facing: -1,
        anim: 0,
        hitFlash: 0,
        freezeTimer: 0,
      },
      {
        kind: 'brute',
        x: state.son.x + 82,
        y: state.son.y + 8,
        hp: 88,
        maxHp: 88,
        speed: 26,
        damage: 20,
        score: 300,
        radius: 13,
        knockback: 8,
        facing: -1,
        anim: 0,
        hitFlash: 0,
        freezeTimer: 0,
      },
    ];

    const ammoBefore = state.son.ammo;
    assert.equal(bread.fireWeapon(state, 0), true);
    assert.equal(state.bullets.length, 1);
    assert.equal(state.bullets[0].isRocket, true);
    assert.equal(state.son.ammo, ammoBefore);

    for (let i = 0; i < 12 && state.zombies.length > 0; i += 1) {
      bread.stepGame(state, 0.05, {}, () => 0.9);
    }
    assert.equal(state.zombies.length, 0);
    assert.equal(state.corpses.length, 2);
    assert.ok(state.explosions.length > 0);
  });

  it('BreadRun level progression scales difficulty and startNextTrip advances level', () => {
    const l1 = bread.getLevelConfig(1);
    const l2 = bread.getLevelConfig(2);
    const l3 = bread.getLevelConfig(3);

    assert.equal(l1.title, 'ДВОР');
    assert.equal(l2.title, 'ПРОСПЕКТ');
    assert.equal(l3.title, 'АПОКАЛИПСИС');
    assert.ok(l2.zombieCap > l1.zombieCap && l3.zombieCap > l2.zombieCap);
    assert.ok(l2.spawnBase < l1.spawnBase && l3.spawnBase < l2.spawnBase);
    assert.ok(l2.hpBonus > l1.hpBonus && l3.hpBonus > l2.hpBonus);
    assert.ok(l2.speedMult > l1.speedMult && l3.speedMult > l2.speedMult);
    assert.ok(l3.spawnBatch >= 2);

    const state = bread.createState({ level: 1, score: 500, kills: 4 });
    const next = bread.startNextTrip(state, () => 0.5);
    assert.equal(next.level, 2);
    assert.equal(next.status, 'playing');
    assert.match(next.bannerText, /УРОВЕНЬ 2: ПРОСПЕКТ/);
  });

  it('BreadRun Mega Fart emits comic stink clouds with bubbles and flies', () => {
    const state = bread.createState({ rng: () => 0.5 });
    state.status = 'playing';
    state.father.fartCharge = bread.FATHER_FART_MAX_CHARGE;

    const walker = bread.spawnZombie(state, () => 0.5, 'walker');
    walker.x = state.father.x + 20;
    walker.y = state.father.y;
    const boss = bread.spawnBoss(state, () => 0.5);
    boss.x = state.father.x + 25;
    boss.y = state.father.y;
    const bossHpBefore = boss.hp;

    bread.stepGame(state, 0.016, { megaFart: true }, () => 0.4);
    assert.ok(state.fartClouds.length >= 10);
    assert.ok(state.fartClouds.some(c => c.hasBubble));
    assert.ok(state.fartClouds.some(c => c.hasFly));
    assert.equal(state.father.fartCharge, 0);
    assert.equal(state.zombies.length, 1);
    assert.equal(state.zombies[0].kind, 'boss');
    assert.equal(boss.hp, bossHpBefore - 140);

    const beforeR = state.fartClouds[0].r;
    const beforeLife = state.fartClouds[0].life;
    bread.stepGame(state, 0.1, {}, () => 0.5);
    assert.ok(state.fartClouds[0].r >= beforeR);
    assert.ok(state.fartClouds[0].life < beforeLife);
  });

  it('BreadRun pixel sprite grids maintain uniform row widths and valid palette keys', () => {
    assert.equal(bread.SON_FRAMES.length, 4);
    assert.equal(bread.FATHER_FRAMES.length, 4);
    for (const frame of bread.SON_FRAMES) {
      assert.ok(frame.length > 0);
      const w = frame[0].length;
      for (const row of frame) assert.equal(row.length, w);
    }
    for (const frame of bread.FATHER_FRAMES) {
      assert.ok(frame.length > 0);
      const w = frame[0].length;
      for (const row of frame) assert.equal(row.length, w);
    }

    const expectedKinds = ['walker', 'runner', 'snowman', 'brute', 'jumper', 'spitter', 'car_zombie', 'boss'];
    for (const kind of expectedKinds) {
      const frames = bread.ZOMBIE_GRIDS[kind];
      const palette = bread.ZOMBIE_PALETTES[kind];
      assert.equal(frames.length, 4, `${kind} should have 4 animated frames`);
      assert.ok(palette, `${kind} palette should exist`);
      const expectedH = frames[0].length;
      const expectedW = frames[0][0].length;
      for (const frame of frames) {
        assert.equal(frame.length, expectedH, `${kind} frame height mismatch`);
        for (const row of frame) {
          assert.equal(row.length, expectedW, `${kind} row width mismatch`);
          for (const ch of row) {
            if (ch !== '.') {
              assert.ok(palette[ch], `${kind} missing palette color for '${ch}'`);
            }
          }
        }
      }
    }
  });

  it('BreadRun car_zombie leaves tireTracks and explodes into persistent car wreck', () => {
    const state = bread.createState({ level: 2, rng: () => 0.5 });
    state.status = 'playing';
    const car = bread.spawnZombie(state, () => 0.5, 'car_zombie');
    car.x = state.father.x + 80;
    car.y = state.father.y;
    car.trackTimer = 0;

    bread.stepGame(state, 0.05, {}, () => 0.5);
    assert.ok(state.tireTracks.length > 0);

    car.hp = 1;
    state.bullets.push({
      x: car.x,
      y: car.y - 6,
      vx: 100,
      vy: 0,
      damage: 25,
      isRocket: false,
      isInsane: false,
      life: 1,
    });
    bread.stepGame(state, 0.016, {}, () => 0.5);
    assert.equal(state.zombies.length, 0);
    assert.ok(state.events.includes('car_boom'));
    assert.ok(state.explosions.length > 0);
    assert.equal(state.corpses[0].kind, 'car_zombie');
  });

  it('BreadRun jumper leaps, spitter fires acid projectiles, and boss slams with minions', () => {
    const state = bread.createState({ level: 3, rng: () => 0.5 });
    state.status = 'playing';

    /* Jumper leaps when in mid-range */
    const jumper = bread.spawnZombie(state, () => 0.5, 'jumper');
    jumper.x = state.father.x + 90;
    jumper.y = state.father.y;
    jumper.jumpTimer = 0;
    bread.stepGame(state, 0.05, {}, () => 0.5);
    assert.ok(jumper.jumpZ > 0 || jumper.jumpVz > 0);

    /* Spitter shoots toxic projectile that damages Father on impact */
    state.zombies = [];
    const hpBeforeSpit = state.father.hp;
    const spitter = bread.spawnZombie(state, () => 0.5, 'spitter');
    spitter.x = state.father.x + 80;
    spitter.y = state.father.y;
    spitter.spitCooldown = 0;
    bread.stepGame(state, 0.02, {}, () => 0.5);
    assert.equal(state.enemyProjectiles.length, 1);
    assert.ok(state.events.includes('spit'));
    for (let i = 0; i < 12 && state.enemyProjectiles.length > 0; i += 1) {
      bread.stepGame(state, 0.05, {}, () => 0.5);
    }
    assert.equal(state.enemyProjectiles.length, 0);
    assert.equal(state.father.hp, hpBeforeSpit - spitter.damage);

    /* Boss ground-slam explodes and summons minions */
    state.zombies = [];
    const boss = bread.spawnBoss(state, () => 0.5);
    assert.equal(boss.kind, 'boss');
    assert.equal(state.bossSpawned, true);
    assert.ok(state.events.includes('boss_spawn'));
    boss.x = state.father.x + 60;
    boss.slamTimer = 0;
    bread.stepGame(state, 0.02, {}, () => 0.5);
    assert.ok(state.events.includes('boss_slam'));
    assert.ok(state.zombies.length >= 2);
  });

  it('BreadRun spawnZombie keeps snowman and brute reachable across levels and late routes', () => {
    const counts = { walker: 0, runner: 0, snowman: 0, brute: 0, jumper: 0, spitter: 0, car_zombie: 0 };
    for (let i = 0; i < 100; i += 1) {
      const state = bread.createState({ level: 3, rng: () => i / 100 });
      state.hasBread = true;
      const z = bread.spawnZombie(state, () => i / 100);
      if (z) counts[z.kind] += 1;
    }
    for (const [kind, count] of Object.entries(counts)) {
      assert.ok(count > 0, `level 3 spawnZombie never spawned ${kind}`);
    }
  });

  it('collectBonus freeze removes weak zombies (hp <= 15) immediately and increments kills and corpses', () => {
    const state = bread.createState({ rng: () => 0.99 });
    state.status = 'playing';
    state.zombies = [
      { kind: 'walker', x: 240, y: 160, hp: 15, maxHp: 30, score: 100, freezeTimer: 0, hitFlash: 0 },
      { kind: 'runner', x: 260, y: 170, hp: 10, maxHp: 20, score: 150, freezeTimer: 0, hitFlash: 0 },
      { kind: 'snowman', x: 300, y: 180, hp: 30, maxHp: 46, score: 120, freezeTimer: 0, hitFlash: 0 },
    ];

    bread.collectBonus(state, { kind: 'freeze', x: 100, y: 160 }, () => 0.99);
    assert.equal(state.kills, 2);
    assert.equal(state.corpses.length, 2);
    assert.equal(state.zombies.length, 1);
    assert.equal(state.zombies[0].kind, 'snowman');
    assert.equal(state.zombies[0].hp, 15);
    assert.equal(state.zombies[0].freezeTimer, bread.FREEZE_DURATION);
  });
});
