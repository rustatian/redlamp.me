/* Поход за хлебом (breadrun.exe) - pixel-art winter escort shooter for REDLAMP 95.
   Zero dependencies, zero HTML inline style attributes (CSP style-src safe). */

(root => {
  const VIEW_W = 384;
  const VIEW_H = 240;
  const RENDER_SCALE = 3;
  const HUD_H = 38;

  const WORLD_MIN_X = 0;
  const WORLD_MAX_X = 2360;
  const HOME_X = 64;
  const BAKERY_X = 2264;

  const LANE_TOP = 118;
  const LANE_BOTTOM = 224;
  const FATHER_LANE_Y = 166;

  const FATHER_MAX_HP = 100;
  const FATHER_SPEED_OUT = 42;
  const FATHER_SPEED_RETURN = 46;
  const FATHER_HURT_COOLDOWN = 0.6;
  const BAKERY_BUY_DURATION = 2.4;

  const FATHER_KARATE_RANGE = 24;
  const FATHER_KARATE_COOLDOWN = 2.2;
  const FATHER_KARATE_DAMAGE = 16;
  const FATHER_KARATE_KNOCKBACK = 34;
  const FATHER_KARATE_ANIM = 0.34;

  const FATHER_FART_MAX_CHARGE = 100;
  const FATHER_FART_CHARGE_RATE = 8;
  const FATHER_FART_RADIUS = 86;
  const FATHER_FART_ANIM = 0.9;

  const HEADPAT_RADIUS = 26;
  const HEADPAT_KEY_RADIUS = 48;
  const HEADPAT_COOLDOWN = 14.0;
  const HEADPAT_ANIM = 0.75;
  const ROCKET_DURATION = 5.0;
  const ROCKET_FIRE_COOLDOWN = 0.42;
  const ROCKET_SPEED = 240;
  const ROCKET_EXPLOSION_RADIUS = 56;
  const ROCKET_DAMAGE = 95;

  const SON_SPEED = 112;
  const SON_LEASH_X = 168;
  const SON_CLOSE_RADIUS = 88;

  const AK_MAG_SIZE = 30;
  const AK_FIRE_COOLDOWN = 0.115;
  const AK_RELOAD_TIME = 0.95;
  const AK_CLOSE_RELOAD_TIME = 0.72;
  const BULLET_SPEED = 320;
  const BULLET_DAMAGE = 12;

  const RAPID_FIRE_DURATION = 8.0;
  const MILK_DURATION = 10.0;
  const MILK_FIRE_COOLDOWN = 0.055;
  const MILK_BULLET_SPEED = 420;
  const TURKEY_INSANE_DURATION = 9.0;
  const TURKEY_SPEED_MULT = 1.55;
  const TURKEY_FIRE_COOLDOWN = 0.065;
  const TURKEY_BULLET_DAMAGE = 24;
  const SHIELD_MAX_HITS = 3;
  const SHIELD_DURATION = 12.0;
  const FREEZE_DURATION = 4.2;
  const COMBO_WINDOW = 3.2;
  const MAX_CORPSES = 140;

  const LEVEL_TITLES = ['ДВОР', 'ПРОСПЕКТ', 'АПОКАЛИПСИС'];

  const getLevelConfig = (level = 1) => {
    const lvl = Math.max(1, Math.floor(Number(level) || 1));
    const zombieCap = lvl === 1 ? 10 : lvl === 2 ? 15 : Math.min(32, 19 + (lvl - 2) * 4);
    const spawnBase = lvl === 1 ? 1.65 : lvl === 2 ? 1.3 : Math.max(0.7, 1.3 - (lvl - 2) * 0.14);
    const minSpawn = lvl === 1 ? 0.6 : lvl === 2 ? 0.46 : 0.34;
    const spawnBatch = lvl >= 3 ? 2 : 1;
    const hpBonus = (lvl - 1) * 8;
    const speedMult = 1 + Math.min(0.45, (lvl - 1) * 0.12);
    const title = LEVEL_TITLES[Math.min(LEVEL_TITLES.length - 1, lvl - 1)];
    return { level: lvl, zombieCap, spawnBase, minSpawn, spawnBatch, hpBonus, speedMult, title };
  };

  const BEST_KEY = 'redlamp-breadrun-best';

  const ZOMBIE_TYPES = {
    walker: {
      hp: 30,
      speed: 34,
      damage: 12,
      score: 100,
      radius: 10,
      knockback: 18,
      guaranteedDrop: false,
    },
    runner: {
      hp: 20,
      speed: 58,
      damage: 8,
      score: 150,
      radius: 9,
      knockback: 22,
      guaranteedDrop: false,
    },
    snowman: {
      hp: 46,
      speed: 40,
      damage: 14,
      score: 200,
      radius: 11,
      knockback: 14,
      guaranteedDrop: false,
    },
    brute: {
      hp: 88,
      speed: 26,
      damage: 20,
      score: 300,
      radius: 13,
      knockback: 8,
      guaranteedDrop: true,
    },
    jumper: {
      hp: 28,
      speed: 44,
      damage: 11,
      score: 180,
      radius: 9,
      knockback: 18,
      guaranteedDrop: false,
    },
    spitter: {
      hp: 34,
      speed: 32,
      damage: 10,
      score: 220,
      radius: 10,
      knockback: 16,
      guaranteedDrop: false,
    },
    car_zombie: {
      hp: 110,
      speed: 74,
      damage: 22,
      score: 400,
      radius: 16,
      knockback: 4,
      guaranteedDrop: true,
    },
    boss: {
      hp: 280,
      speed: 25,
      damage: 26,
      score: 1500,
      radius: 16,
      knockback: 3,
      guaranteedDrop: true,
    },
  };

  const BONUS_TYPES = {
    tea: { color: '#e85d35' },
    rapid: { color: '#f7c600' },
    shield: { color: '#e63946' },
    freeze: { color: '#5ce1ff' },
    bagel: { color: '#f4a261' },
    milk: { color: '#ffffff' },
    turkey: { color: '#ff7b00' },
  };

  /* 5x7 crisp bitmap pixel font: Cyrillic А-Я + Ё, Latin A-Z, digits 0-9, punctuation. */
  const PIXEL_FONT = {
    ' ': [0, 0, 0, 0, 0, 0, 0],
    '!': [4, 4, 4, 4, 4, 0, 4],
    '?': [14, 17, 1, 2, 4, 0, 4],
    ':': [0, 4, 4, 0, 4, 4, 0],
    '.': [0, 0, 0, 0, 0, 0, 4],
    ',': [0, 0, 0, 0, 0, 4, 8],
    '-': [0, 0, 0, 14, 0, 0, 0],
    '+': [0, 4, 4, 31, 4, 4, 0],
    '/': [1, 1, 2, 4, 8, 16, 16],
    '%': [24, 25, 2, 4, 8, 19, 3],
    '(': [2, 4, 8, 8, 8, 4, 2],
    ')': [8, 4, 2, 2, 2, 4, 8],
    '[': [14, 8, 8, 8, 8, 8, 14],
    ']': [14, 2, 2, 2, 2, 2, 14],
    '·': [0, 0, 0, 4, 0, 0, 0],
    '>': [16, 8, 4, 2, 4, 8, 16],
    '0': [14, 17, 19, 21, 25, 17, 14],
    '1': [4, 12, 4, 4, 4, 4, 14],
    '2': [14, 17, 1, 6, 8, 16, 31],
    '3': [30, 1, 1, 14, 1, 1, 30],
    '4': [2, 6, 10, 18, 31, 2, 2],
    '5': [31, 16, 30, 1, 1, 17, 14],
    '6': [14, 16, 16, 30, 17, 17, 14],
    '7': [31, 1, 2, 4, 8, 8, 8],
    '8': [14, 17, 17, 14, 17, 17, 14],
    '9': [14, 17, 17, 15, 1, 1, 14],
    A: [14, 17, 17, 31, 17, 17, 17],
    B: [30, 17, 17, 30, 17, 17, 30],
    C: [14, 17, 16, 16, 16, 17, 14],
    D: [30, 17, 17, 17, 17, 17, 30],
    E: [31, 16, 16, 30, 16, 16, 31],
    F: [31, 16, 16, 30, 16, 16, 16],
    G: [14, 17, 16, 23, 17, 17, 15],
    H: [17, 17, 17, 31, 17, 17, 17],
    I: [14, 4, 4, 4, 4, 4, 14],
    J: [7, 2, 2, 2, 18, 18, 12],
    K: [17, 18, 20, 24, 20, 18, 17],
    L: [16, 16, 16, 16, 16, 16, 31],
    M: [17, 27, 21, 21, 17, 17, 17],
    N: [17, 25, 21, 19, 17, 17, 17],
    O: [14, 17, 17, 17, 17, 17, 14],
    P: [30, 17, 17, 30, 16, 16, 16],
    Q: [14, 17, 17, 17, 21, 18, 13],
    R: [30, 17, 17, 30, 20, 18, 17],
    S: [15, 16, 16, 14, 1, 1, 30],
    T: [31, 4, 4, 4, 4, 4, 4],
    U: [17, 17, 17, 17, 17, 17, 14],
    V: [17, 17, 17, 17, 17, 10, 4],
    W: [17, 17, 17, 21, 21, 27, 17],
    X: [17, 17, 10, 4, 10, 17, 17],
    Y: [17, 17, 10, 4, 4, 4, 4],
    Z: [31, 1, 2, 4, 8, 16, 31],
    'А': [14, 17, 17, 31, 17, 17, 17],
    'Б': [31, 16, 16, 30, 17, 17, 30],
    'В': [30, 17, 17, 30, 17, 17, 30],
    'Г': [31, 16, 16, 16, 16, 16, 16],
    'Д': [14, 10, 10, 10, 10, 31, 17],
    'Е': [31, 16, 16, 30, 16, 16, 31],
    'Ё': [10, 0, 31, 16, 30, 16, 31],
    'Ж': [21, 21, 14, 4, 14, 21, 21],
    'З': [14, 17, 1, 6, 1, 17, 14],
    'И': [17, 17, 19, 21, 25, 17, 17],
    'Й': [10, 4, 17, 19, 21, 25, 17],
    'К': [17, 18, 20, 24, 20, 18, 17],
    'Л': [7, 9, 9, 9, 9, 17, 17],
    'М': [17, 27, 21, 21, 17, 17, 17],
    'Н': [17, 17, 17, 31, 17, 17, 17],
    'О': [14, 17, 17, 17, 17, 17, 14],
    'П': [31, 17, 17, 17, 17, 17, 17],
    'Р': [30, 17, 17, 30, 16, 16, 16],
    'С': [14, 17, 16, 16, 16, 17, 14],
    'Т': [31, 4, 4, 4, 4, 4, 4],
    'У': [17, 17, 17, 15, 1, 2, 28],
    'Ф': [14, 21, 21, 21, 14, 4, 4],
    'Х': [17, 17, 10, 4, 10, 17, 17],
    'Ц': [18, 18, 18, 18, 18, 31, 1],
    'Ч': [17, 17, 17, 15, 1, 1, 1],
    'Ш': [21, 21, 21, 21, 21, 21, 31],
    'Щ': [21, 21, 21, 21, 21, 31, 1],
    'Ъ': [24, 8, 8, 14, 9, 9, 14],
    'Ы': [17, 17, 25, 21, 21, 21, 25],
    'Ь': [16, 16, 16, 30, 17, 17, 30],
    'Э': [14, 17, 1, 7, 1, 17, 14],
    'Ю': [18, 21, 21, 29, 21, 21, 18],
    'Я': [15, 17, 17, 15, 5, 9, 17],
  };

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  const measurePixelText = (text, scale = 1) => {
    const str = String(text || '');
    if (!str.length) return 0;
    return (str.length * 6 - 1) * scale;
  };

  const drawPixelText = (ctx, text, x, y, color, scale = 1, shadowColor = null, align = 'left') => {
    const upper = String(text || '').toUpperCase();
    if (!upper) return;
    const totalW = measurePixelText(upper, scale);
    let drawX = Math.round(x);
    if (align === 'center') drawX = Math.round(x - totalW / 2);
    else if (align === 'right') drawX = Math.round(x - totalW);
    const drawY = Math.round(y);

    const renderPass = (fill, ox, oy) => {
      ctx.fillStyle = fill;
      for (let i = 0; i < upper.length; i += 1) {
        const glyph = PIXEL_FONT[upper[i]] || PIXEL_FONT[' '];
        const gx = drawX + ox + i * 6 * scale;
        for (let row = 0; row < 7; row += 1) {
          const bits = glyph[row];
          if (!bits) continue;
          for (let col = 0; col < 5; col += 1) {
            if (bits & (16 >> col)) {
              ctx.fillRect(gx + col * scale, drawY + oy + row * scale, scale, scale);
            }
          }
        }
      }
    };

    if (shadowColor) {
      renderPass(shadowColor, scale, scale);
    }
    renderPass(color, 0, 0);
  };

  const drawPixelGrid = (ctx, rows, palette, x, y, scale = 1, flipX = false, flashWhite = false) => {
    const h = rows.length;
    const w = rows[0].length;
    const bx = Math.round(x);
    const by = Math.round(y);
    for (let r = 0; r < h; r += 1) {
      const row = rows[r];
      for (let c = 0; c < w; c += 1) {
        const ch = row[c];
        if (ch === '.') continue;
        const color = flashWhite ? '#ffffff' : palette[ch];
        if (!color) continue;
        const px = flipX ? bx + (w - 1 - c) * scale : bx + c * scale;
        ctx.fillStyle = color;
        ctx.fillRect(px, by + r * scale, scale, scale);
      }
    }
  };

  /* --- Small In-Game Father Body (14x11): compact winter body beneath his real photo head --- */
  const FATHER_PALETTE = {
    O: '#14161a',
    S: '#ecc4a4',
    C: '#d62828', /* red winter scarf */
    J: '#e88435', /* warm orange puffer coat */
    D: '#b55619', /* coat shade */
    P: '#2c3d59', /* winter trousers */
    K: '#3d2817', /* winter boots */
  };

  const FATHER_FRAMES = [
    [
      '...OCCCCCCCO..',
      '..OJJJJJJCJJO.',
      '..OJJJJJJDJJO.',
      '..OSJJJJDDJSO.',
      '...ODDDDDDDO..',
      '...OPPPOPPPO..',
      '...OPPPOPPPO..',
      '...OKKO.OKKO..',
      '..OKKKO.OKKKO.',
      '..............',
      '..............',
    ],
    [
      '..............',
      '...OCCCCCCCO..',
      '..OJJJJJJCJJO.',
      '..OJJJJJJDJSO.',
      '..OJJJJJDDJO..',
      '...ODDDDDDDO..',
      '...OPPPOPPPO..',
      '...OPPO.OPPO..',
      '...OKKO.OKKO..',
      '..OKKKO.OKKKO.',
      '..............',
    ],
    [
      '...OCCCCCCCO..',
      '..OJJJJJJCJJO.',
      '..OJJJJJJDJJO.',
      '..OSJJJJDDJSO.',
      '...ODDDDDDDO..',
      '...OPPPOPPPO..',
      '..OPPO...OPPO.',
      '..OKKO...OKKO.',
      '.OKKKO...OKKKO',
      '..............',
      '..............',
    ],
    [
      '..............',
      '...OCCCCCCCO..',
      '..OJJJJJJCJJO.',
      '..OJJJJJJDJSO.',
      '..OSJJJJDDJO..',
      '...ODDDDDDDO..',
      '...OPPPOPPPO..',
      '...OPPPOPPPO..',
      '..OKKO...OKKO.',
      '..OKKKO.OKKKO.',
      '..............',
    ],
  ];

  const FATHER_KARATE_BODY = [
    '...OCCCCCCCO..',
    '..OJJJJJJCJJO.',
    '..OJJJJJJDJJSO',
    '..OJJJJJJDDJO.',
    '...ODDDDDDDO..',
    '...OPPP.OPPPKO',
    '..OKKO...OOOO.',
    '..OKKKO.......',
    '..............',
    '..............',
    '..............',
  ];

  const BREAD_PALETTE = {
    O: '#542c0d',
    B: '#e39a32',
    L: '#f7ca65',
    D: '#a85a18',
  };

  const BREAD_GRID = [
    '..OOOOO..',
    '.OBLDBLO.',
    'OBLDBDLBO',
    '.OBBBBBBO',
    '..OOOOO..',
  ];

  /* --- Player (Son) Sprite (14x19): ushanka + blue parka --- */
  const SON_PALETTE = {
    O: '#14161a',
    U: '#7a695b', /* ushanka fur */
    F: '#a89686', /* ushanka highlight */
    S: '#f2ccb0', /* skin */
    E: '#1a202c', /* eyes */
    B: '#1d63b8', /* cobalt parka */
    L: '#4da3ff', /* parka highlight */
    D: '#144482', /* parka shadow */
    M: '#e63946', /* warm mitten */
    P: '#283548', /* dark pants */
    K: '#1f1612', /* boots */
  };

  const SON_FRAMES = [
    [
      '...OOOOOOO....',
      '..OFFFFFFFO...',
      '.OUUUFFUUUO...',
      '.OUOSSSSSOU...',
      '.OUOSEOESOU...',
      '..OOSSSSSOO...',
      '...OBLLLBO....',
      '..OBBBBBBBBO..',
      '..OLBBBBBBDO..',
      '..OSBDDDDDSO..',
      '..OMBBBBBBMO..',
      '...OBDDDDDO...',
      '...OPPPOPPO...',
      '...OPPPOPPO...',
      '...OPPOOPPO...',
      '..OKKO..OKKO..',
      '..OKKKO.OKKKO.',
      '..............',
      '..............',
    ],
    [
      '..............',
      '...OOOOOOO....',
      '..OFFFFFFFO...',
      '.OUUUFFUUUO...',
      '.OUOSSSSSOU...',
      '.OUOSEOESOU...',
      '..OOSSSSSOO...',
      '...OBLLLBO....',
      '..OBBBBBBBBO..',
      '..OLBBBBBBDO..',
      '..OSBDDDDDSO..',
      '..OMBBBBBBMO..',
      '...OBDDDDDO...',
      '...OPPPOPPO...',
      '...OPPOOPPO...',
      '..OKKO...OKKO.',
      '..OKKO...OKKO.',
      '..............',
      '..............',
    ],
    [
      '...OOOOOOO....',
      '..OFFFFFFFO...',
      '.OUUUFFUUUO...',
      '.OUOSSSSSOU...',
      '.OUOSEOESOU...',
      '..OOSSSSSOO...',
      '...OBLLLBO....',
      '..OBBBBBBBBO..',
      '..OLBBBBBBDO..',
      '..OSBDDDDDSO..',
      '..OMBBBBBBMO..',
      '...OBDDDDDO...',
      '...OPPPOPPO...',
      '..OPPO..OPPO..',
      '.OKKKO...OKKO.',
      '.OKKKO...OKKKO',
      '..............',
      '..............',
      '..............',
    ],
    [
      '..............',
      '...OOOOOOO....',
      '..OFFFFFFFO...',
      '.OUUUFFUUUO...',
      '.OUOSSSSSOU...',
      '.OUOSEOESOU...',
      '..OOSSSSSOO...',
      '...OBLLLBO....',
      '..OBBBBBBBBO..',
      '..OLBBBBBBDO..',
      '..OSBDDDDDSO..',
      '..OMBBBBBBMO..',
      '...OBDDDDDO...',
      '...OPPPOPPO...',
      '...OPPO.OPPO..',
      '..OKKO..OKKKO.',
      '..OKKO..OKKKO.',
      '..............',
      '..............',
    ],
  ];

  /* --- AK-47 Pixel Art (15x6) --- */
  const AK47_PALETTE = {
    O: '#111317',
    G: '#373e4a',
    W: '#9c5624',
    L: '#c27438',
    M: '#20242c',
  };

  const AK47_GRID = [
    '....GGGGGGGGGGG',
    'WWOGGGWWGGGG...',
    'WWOGMMWWOOOO...',
    'W..OM..MG......',
    '........MG.....',
    '.........M.....',
  ];

  /* --- RPG-7 Pixel Art (18x6) during 5-second Head-Pat Rocket Launcher --- */
  const RPG_PALETTE = {
    O: '#111317',
    D: '#3c5c34', /* olive launcher tube */
    H: '#5d8a4f', /* tube highlight */
    W: '#e63946', /* warhead nose */
    Y: '#ffb703', /* warhead band */
    M: '#343a40', /* trigger grip */
  };

  const RPG_GRID = [
    '.............OOO..',
    '..OOOHHHHHHHOWWWO.',
    'OODDDDDDDDDDDYYYYO',
    '.OOO.MM...MM.OOO..',
    '.....MO...MO......',
    '..................',
  ];

  /* --- 8 Winter Zombie Sprites (4-frame animated walkers, runners, snowmen, brutes, jumpers, spitters, cars, boss) --- */
  const ZOMBIE_PALETTES = {
    walker: {
      O: '#101412',
      Z: '#73b068',
      D: '#4c7a45',
      E: '#ff2b2b',
      C: '#4d5d4e',
      T: '#354037',
      P: '#2c303a',
    },
    runner: {
      O: '#11161f',
      Z: '#9ed5e8',
      D: '#669eb3',
      E: '#ff2233',
      C: '#344157',
      R: '#d62828',
      P: '#232836',
    },
    snowman: {
      O: '#1b2738',
      W: '#f4f9ff',
      I: '#bfd7ed',
      B: '#707b8a', /* bucket hat */
      D: '#4c5461',
      N: '#ff7b00', /* carrot nose */
      E: '#ff1f1f',
      T: '#6b4226', /* twig arms */
    },
    brute: {
      O: '#0f1621',
      Z: '#7e998c',
      I: '#d8f0ff',
      B: '#4c657d',
      D: '#35495c',
      E: '#ff3344',
      S: '#9ab7cf',
    },
    jumper: {
      O: '#11161f',
      Z: '#88c973',
      E: '#ff2e2e',
      A: '#1d4ed8', /* tracksuit blue */
      W: '#ffffff', /* stripes */
      P: '#1e293b',
    },
    spitter: {
      O: '#121810',
      Z: '#a3e635',
      G: '#4d7c0f',
      Y: '#eab308',
      C: '#3f6212',
      E: '#fef08a',
      P: '#27301f',
    },
    car_zombie: {
      O: '#101418',
      B: '#9b2226', /* rusty Zhiguli body */
      R: '#ca6702', /* rust highlight */
      G: '#94d2bd', /* frosty window */
      Z: '#70e000', /* driver zombie */
      E: '#ff1f1f', /* glowing eyes */
      W: '#eef7ff', /* snow on roof */
      L: '#ffd166', /* headlights */
      M: '#adb5bd', /* chrome bumper */
      K: '#161a1d', /* tire */
      H: '#ced4da', /* hubcap */
    },
    boss: {
      O: '#0f0b12',
      Z: '#6a994e',
      D: '#386641',
      E: '#ff002b',
      F: '#780000', /* burgundy coat */
      B: '#a4161a', /* coat trim */
      I: '#bde0fe', /* frost shoulder ice */
      C: '#6c757d', /* steel lamp club */
      L: '#ffd166', /* glowing club tip */
      P: '#212529',
      K: '#161a1d', /* heavy boots */
    },
  };

  const ZOMBIE_GRIDS = {
    walker: [
      [
        '....OOOOOO....',
        '...OZZZZZZO...',
        '...OZEZZEZO...',
        '...OZZZZZZO...',
        '...OZDDDDZO...',
        '..OCCCCCCCCO..',
        '.OCZZZZCCCCCO.',
        '.OZZCCCCCCCCO.',
        '.OZOTTTTTTTCO.',
        '..OOTTTTTTTO..',
        '...OTTTTTTO...',
        '...OPPPOPPO...',
        '...OPPPOPPO...',
        '...OPPPOPPO...',
        '...OPPOOPPO...',
        '..OO..OO..OO..',
        '..OOO....OOO..',
      ],
      [
        '..............',
        '....OOOOOO....',
        '...OZZZZZZO...',
        '...OZEZZEZO...',
        '...OZZZZZZO...',
        '...OZDDDDZO...',
        '..OCCCCCCCCO..',
        '.OCZZZZCCCCCO.',
        '.OZZCCCCCCCCO.',
        '.OZOTTTTTTTCO.',
        '..OOTTTTTTTO..',
        '...OTTTTTTO...',
        '...OPPPOPPO...',
        '..OPPO..OPPO..',
        '..OOO....OOO..',
        '..OOO....OOO..',
        '..............',
      ],
      [
        '....OOOOOO....',
        '...OZZZZZZO...',
        '...OZEZZEZO...',
        '...OZZZZZZO...',
        '...OZDDDDZO...',
        '..OCCCCCCCCO..',
        '.OCCCCCCCCZZO.',
        '.OCCCCCCZZZZO.',
        '.OZOTTTTTTTCO.',
        '..OOTTTTTTTO..',
        '...OTTTTTTO...',
        '...OPPPOPPO...',
        '..OPPO..OPPO..',
        '.OOO......OOO.',
        '.OOO......OOO.',
        '..............',
        '..............',
      ],
      [
        '..............',
        '....OOOOOO....',
        '...OZZZZZZO...',
        '...OZEZZEZO...',
        '...OZZZZZZO...',
        '...OZDDDDZO...',
        '..OCCCCCCCCO..',
        '.OCZZZZCCCCCO.',
        '.OZZCCCCCCCCO.',
        '..OOTTTTTTTO..',
        '...OTTTTTTO...',
        '...OPPPOPPO...',
        '...OPPPOPPO...',
        '...OPPOOPPO...',
        '..OO..OO..OO..',
        '..OOO....OOO..',
        '..............',
      ],
    ],
    runner: [
      [
        '...OOOOOO....',
        '..OZZZZZZO...',
        '..OZEZZEZO...',
        '..OZZZZZZO...',
        '.ORRRRRRRO...',
        'ORROCCCCCCO..',
        'OR.OZZZZCCCO.',
        '...OZZCCCCO..',
        '...OCCCCCCO..',
        '...OPPPOPPO..',
        '..OPPO..OPPO.',
        '..OPO....OPO.',
        '.OOO......OOO',
        '.............',
      ],
      [
        '.............',
        '...OOOOOO....',
        '..OZZZZZZO...',
        '..OZEZZEZO...',
        '..OZZZZZZO...',
        'ORRRRRRRRO...',
        '.OR.OCCCCCC..',
        '...OZZZZCCCO.',
        '...OZZCCCCO..',
        '...OCCCCCCO..',
        '...OPPPOPPO..',
        '...OPPOOPPO..',
        '..OOO....OOO.',
        '.............',
      ],
      [
        '...OOOOOO....',
        '..OZZZZZZO...',
        '..OZEZZEZO...',
        '..OZZZZZZO...',
        '.ORRRRRRRO...',
        'ORROCCCCCCO..',
        '.O.OCCCCZZZO.',
        '...OCCCCCCCO.',
        '...OPPPOPPO..',
        '..OPPO..OPPO.',
        '.OO......OOO.',
        '.OO......OOO.',
        '.............',
        '.............',
      ],
      [
        '.............',
        '...OOOOOO....',
        '..OZZZZZZO...',
        '..OZEZZEZO...',
        '..OZZZZZZO...',
        '.ORRRRRRRO...',
        'ORROCCCCCCO..',
        'OR.OZZZZCCCO.',
        '...OCCCCCCO..',
        '...OPPPOPPO..',
        '...OPPOOPPO..',
        '..OOO....OOO.',
        '.............',
        '.............',
      ],
    ],
    snowman: [
      [
        '....OBBBBBO....',
        '....ODDDDDO....',
        '....OOOOOOO....',
        '...OWWWWWWWWO..',
        '...OWWEWWEWWO..',
        '..OWWWNNNWWWWO.',
        '...OWOOOOOWWO..',
        '..OIIIIIIIIIIO.',
        '.OTWWWWWWWWWWTO',
        'OT.OWWWWWWWWO.T',
        '...OWWWIWWWWO..',
        '..OIIIIIIIIIIO.',
        '..OWWWWWWWWWWO.',
        '..OWWWWWWWWWWO.',
        '..OIIIIIIIIIIO.',
        '...OOOOOOOOOO..',
      ],
      [
        '...............',
        '....OBBBBBO....',
        '....ODDDDDO....',
        '....OOOOOOO....',
        '...OWWWWWWWWO..',
        '...OWWEWWEWWO..',
        '..OWWWNNNWWWWO.',
        '...OWOOOOOWWO..',
        '..OIIIIIIIIIIO.',
        '.OTWWWWWWWWWWTO',
        '..TOWWWWWWWWOT.',
        '...OWWWIWWWWO..',
        '..OIIIIIIIIIIO.',
        '..OWWWWWWWWWWO.',
        '..OIIIIIIIIIIO.',
        '...OOOOOOOOOO..',
      ],
      [
        '....OBBBBBO....',
        '....ODDDDDO....',
        '....OOOOOOO....',
        '...OWWWWWWWWO..',
        '...OWWEWWEWWO..',
        '..OWWWNNNWWWWO.',
        '...OWOOOOOWWO..',
        '..OIIIIIIIIIIO.',
        '..TOWWWWWWWWOT.',
        '.OT.OWWWWWWO.TO',
        '...OWWWIWWWWO..',
        '..OIIIIIIIIIIO.',
        '..OWWWWWWWWWWO.',
        '..OWWWWWWWWWWO.',
        '..OIIIIIIIIIIO.',
        '...OOOOOOOOOO..',
      ],
      [
        '...............',
        '.....OBBBBBO...',
        '.....ODDDDDO...',
        '....OOOOOOOO...',
        '...OWWWWWWWWO..',
        '...OWWEWWEWWO..',
        '..OWWWNNNWWWWO.',
        '...OWOOOOOWWO..',
        '..OIIIIIIIIIIO.',
        '.OTWWWWWWWWWWTO',
        'OT.OWWWWWWWWO.T',
        '...OWWWIWWWWO..',
        '..OIIIIIIIIIIO.',
        '..OWWWWWWWWWWO.',
        '..OIIIIIIIIIIO.',
        '...OOOOOOOOOO..',
      ],
    ],
    brute: [
      [
        '.....OOOOOOOO.....',
        '....OZZZZZZZZO....',
        '...OZZEEZZEEZZO...',
        '...OZZZZZZZZZZO...',
        '..OIIIIIIIIIIIIO..',
        '.OIIBBBBBBBBBBIIO.',
        'OIIBBBBBBBBBBBBIIO',
        'OZZBDDDDDDDDDDBZZO',
        'OZZBDDDDDDDDDDBZZO',
        'OZZBDDDDDDDDDDBZZO',
        '.OOOBBBBBBBBBBOOO.',
        '...OBBBBBBBBBBO...',
        '...OSSSSOOSSSSO...',
        '...OSSSSOOSSSSO...',
        '...OSSSSOOSSSSO...',
        '..OSSSSO..OSSSSO..',
        '..OOOOO....OOOOO..',
      ],
      [
        '..................',
        '.....OOOOOOOO.....',
        '....OZZZZZZZZO....',
        '...OZZEEZZEEZZO...',
        '...OZZZZZZZZZZO...',
        '..OIIIIIIIIIIIIO..',
        '.OIIBBBBBBBBBBIIO.',
        'OIIBBBBBBBBBBBBIIO',
        'OZZBDDDDDDDDDDBZZO',
        'OZZBDDDDDDDDDDBZZO',
        'OZZBDDDDDDDDDDBZZO',
        '.OOOBBBBBBBBBBOOO.',
        '...OBBBBBBBBBBO...',
        '..OSSSSO..OSSSSO..',
        '..OSSSSO..OSSSSO..',
        '.OOOOOO....OOOOOO.',
        '..................',
      ],
      [
        '.....OOOOOOOO.....',
        '....OZZZZZZZZO....',
        '...OZZEEZZEEZZO...',
        '...OZZZZZZZZZZO...',
        '..OIIIIIIIIIIIIO..',
        '.OIIBBBBBBBBBBIIO.',
        'OIIBBBBBBBBBBBBIIO',
        'OZZBDDDDDDDDDDBZZO',
        'OZZBDDDDDDDDDDBZZO',
        'OZZBDDDDDDDDDDBZZO',
        '.OOOBBBBBBBBBBOOO.',
        '...OBBBBBBBBBBO...',
        '..OSSSSO..OSSSSO..',
        '.OSSSSO....OSSSSO.',
        '.OOOOO......OOOOO.',
        '..................',
        '..................',
      ],
      [
        '..................',
        '.....OOOOOOOO.....',
        '....OZZZZZZZZO....',
        '...OZZEEZZEEZZO...',
        '...OZZZZZZZZZZO...',
        '..OIIIIIIIIIIIIO..',
        '.OIIBBBBBBBBBBIIO.',
        'OIIBBBBBBBBBBBBIIO',
        'OZZBDDDDDDDDDDBZZO',
        'OZZBDDDDDDDDDDBZZO',
        'OZZBDDDDDDDDDDBZZO',
        '.OOOBBBBBBBBBBOOO.',
        '...OBBBBBBBBBBO...',
        '...OSSSSOOSSSSO...',
        '..OSSSSO..OSSSSO..',
        '..OOOOO....OOOOO..',
        '..................',
      ],
    ],
    jumper: [
      [
        '...OOOOOO....',
        '..OZZZZZZO...',
        '..OZEZZEZO...',
        '..OZZZZZZO...',
        '..OAWWWWAO...',
        '.OAAAWWAAAO..',
        '.OZZAAAAZZO..',
        '..OAAAAAAO...',
        '..OPPWWPPO...',
        '..OPPOOPPO...',
        '.OPO....OPO..',
        '.OOO....OOO..',
        '.............',
      ],
      [
        '.............',
        '...OOOOOO....',
        '..OZZZZZZO...',
        '..OZEZZEZO...',
        '..OZZZZZZO...',
        '..OAWWWWAO...',
        '.OAAAWWAAAO..',
        '.OZZAAAAZZO..',
        '..OAAAAAAO...',
        '.OPPW..WPPO..',
        'OOO......OOO.',
        '.............',
        '.............',
      ],
      [
        '...OOOOOO....',
        '..OZZZZZZO...',
        '..OZEZZEZO...',
        '..OZZZZZZO...',
        '..OAWWWWAO...',
        '.OAAAWWAAAO..',
        '.OAAAAAAZZO..',
        '..OAAAAAAO...',
        '..OPPWWPPO...',
        '..OPPOOPPO...',
        '..OO....OO...',
        '.............',
        '.............',
      ],
      [
        '.............',
        '...OOOOOO....',
        '..OZZZZZZO...',
        '..OZEZZEZO...',
        '..OZZZZZZO...',
        '..OAWWWWAO...',
        '.OAAAWWAAAO..',
        '.OZZAAAAZZO..',
        '..OAAAAAAO...',
        '..OPPWWPPO...',
        '..OPPOOPPO...',
        '..OOO..OOO...',
        '.............',
      ],
    ],
    spitter: [
      [
        '...OOOOOO.....',
        '..OZZZZZZO....',
        '..OZEZZEEO....',
        '..OZZGGGZO....',
        '..OYYYYYYYO...',
        '.OYYCCCCCCYO..',
        '.OZZCCCCCCZO..',
        '..OCCCCCCCO...',
        '..OCCCCCCCO...',
        '...OPPPOPPO...',
        '...OPPOOPPO...',
        '..OOO....OOO..',
        '..OOO....OOO..',
        '..............',
      ],
      [
        '..............',
        '...OOOOOO.....',
        '..OZZZZZZO....',
        '..OZEZZEEO....',
        '..OZZGGGGZO...',
        '..OYYYYYYYO...',
        '.OYYCCCCCCYO..',
        '.OZZCCCCCCZO..',
        '..OCCCCCCCO...',
        '..OCCCCCCCO...',
        '...OPPPOPPO...',
        '..OPPO..OPPO..',
        '..OOO....OOO..',
        '..............',
      ],
      [
        '...OOOOOO.....',
        '..OZZZZZZO....',
        '..OZEZZEEO....',
        '..OZZGGGZO....',
        '..OYYYYYYYO...',
        '.OYYCCCCCCYO..',
        '..OCCCCCCCCZZO',
        '..OCCCCCCCO...',
        '..OCCCCCCCO...',
        '...OPPPOPPO...',
        '...OPPOOPPO...',
        '..OOO....OOO..',
        '..............',
        '..............',
      ],
      [
        '..............',
        '...OOOOOO.....',
        '..OZZZZZZO....',
        '..OZEZZEEO....',
        '..OZZGGGZO....',
        '..OYYYYYYYO...',
        '.OYYCCCCCCYO..',
        '.OZZCCCCCCZO..',
        '..OCCCCCCCO...',
        '...OPPPOPPO...',
        '..OPPO..OPPO..',
        '.OOO......OOO.',
        '..............',
        '..............',
      ],
    ],
    car_zombie: [
      [
        '.......WWWWWWWWWWWWWW.........',
        '......OBBBBBBBBBBBBBBO........',
        '.....OBBGGGGOGGGGGBBBBO.......',
        '....OBBGGGGGOZZZEGGBBBBOO.....',
        '....OBGGGGGGOGZZZGGOBBBWWWO...',
        '.OOOBBBBBBBBBBBBBBBBBBBBBBBBO.',
        'OBBRRRRRRRRRRRRRRRRRRRRRRRRLLO',
        'OBBBBBBBBBBBBBBBBBBBBBBBBBBLLO',
        'ORRRRRBBBBBBBBBBBBBBBBBBBRRRRO',
        'OMMMBBBBBBBBBBBBBBBBBBBBBBMMMO',
        'O..OKKKKO............OKKKKO..O',
        '...OKHHKO............OKHHKO...',
        '...OKHHKO............OKHHKO...',
        '....OOOO..............OOOO....',
      ],
      [
        '.......WWWWWWWWWWWWWW.........',
        '......OBBBBBBBBBBBBBBO........',
        '.....OBBGGGGOGGGGGBBBBO.......',
        '....OBBGGGGGOZZZEGGBBBBOO.....',
        '....OBGGGGGGOGZZZGGOBBBWWWO...',
        '.OOOBBBBBBBBBBBBBBBBBBBBBBBBO.',
        'OBBRRRRRRRRRRRRRRRRRRRRRRRRLLO',
        'OBBBBBBBBBBBBBBBBBBBBBBBBBBLLO',
        'ORRRRRBBBBBBBBBBBBBBBBBBBRRRRO',
        'OMMMBBBBBBBBBBBBBBBBBBBBBBMMMO',
        'O..OKKKKO............OKKKKO..O',
        '...OKHKKO............OKHKKO...',
        '...OKKKHO............OKKKHO...',
        '....OOOO..............OOOO....',
      ],
      [
        '.......WWWWWWWWWWWWWW.........',
        '......OBBBBBBBBBBBBBBO........',
        '.....OBBGGGGOGGGGGBBBBO.......',
        '....OBBGGGGGOZZZEGGBBBBOO.....',
        '....OBGGGGGGOGZZZGGOBBBWWWO...',
        '.OOOBBBBBBBBBBBBBBBBBBBBBBBBO.',
        'OBBRRRRRRRRRRRRRRRRRRRRRRRRLLO',
        'ORRRRBBBBBBBBBBBBBBBBBBBBBLLLO',
        'ORRRRRBBBBBBBBBBBBBBBBBBBRRRRO',
        'OMMMBBBBBBBBBBBBBBBBBBBBBBMMMO',
        'O..OKKKKO............OKKKKO..O',
        '...OKKKHO............OKKKHO...',
        '...OKHKKO............OKHKKO...',
        '....OOOO..............OOOO....',
      ],
      [
        '.......WWWWWWWWWWWWWW.........',
        '......OBBBBBBBBBBBBBBO........',
        '.....OBBGGGGOGGGGGBBBBO.......',
        '....OBBGGGGGOZZZEGGBBBBOO.....',
        '....OBGGGGGGOGZZZGGOBBBWWWO...',
        '.OOOBBBBBBBBBBBBBBBBBBBBBBBBO.',
        'OBBRRRRRRRRRRRRRRRRRRRRRRRRLLO',
        'OBBBBBBBBBBBBBBBBBBBBBBBBBBLLO',
        'OBBBBBRRRRRRRRRRRRRRRRRBBBBRRO',
        'OMMMBBBBBBBBBBBBBBBBBBBBBBMMMO',
        'O..OKKKKO............OKKKKO..O',
        '...OKKKHO............OKKKHO...',
        '...OKHHKO............OKHHKO...',
        '....OOOO..............OOOO....',
      ],
    ],
    boss: [
      [
        '.......OOOOOOOOOO......LLL',
        '......OZZZZZZZZZZO.....LCL',
        '.....OZZEEZZZZEEZZO....OCO',
        '.....OZZZZZZZZZZZZO....OCO',
        '....OOZZZZDDDDZZZZOO...OCO',
        '...OIIIIFFFFFFFFIIIIO..OCO',
        '..OIIBBBBBBBBBBBBBBIIO.OCO',
        '.OIIBBFFFFFFFFFFFFBBIIOOCO',
        '.OZBFFFFFFFFFFFFFFFFBZZOCO',
        'OZZBFFFFFBBBBBBFFFFFBZZOCO',
        'OZZBFFFFFBBBBBBFFFFFBZZOCO',
        'OZZBFFFFFFFFFFFFFFFFBZZO..',
        '.OOBBBBBBBBBBBBBBBBBBBO...',
        '..OFFFFFFFFFFFFFFFFFFO....',
        '...OBBBBBBBBBBBBBBBBO.....',
        '...OPPPPPPOOOOPPPPPPO.....',
        '...OPPPPPPO..OPPPPPPO.....',
        '...OPPPPPPO..OPPPPPPO.....',
        '..OOKKKKKKO..OKKKKKKOO....',
        '..OOOOOOOO....OOOOOOOO....',
      ],
      [
        '.......................LLL',
        '.......OOOOOOOOOO......LCL',
        '......OZZZZZZZZZZO.....OCO',
        '.....OZZEEZZZZEEZZO....OCO',
        '.....OZZZZZZZZZZZZO....OCO',
        '....OOZZZZDDDDZZZZOO...OCO',
        '...OIIIIFFFFFFFFIIIIO..OCO',
        '..OIIBBBBBBBBBBBBBBIIO.OCO',
        '.OIIBBFFFFFFFFFFFFBBIIOOCO',
        '.OZBFFFFFFFFFFFFFFFFBZZOCO',
        'OZZBFFFFFBBBBBBFFFFFBZZOCO',
        'OZZBFFFFFBBBBBBFFFFFBZZOCO',
        '.OOBBBBBBBBBBBBBBBBBBBO...',
        '..OFFFFFFFFFFFFFFFFFFO....',
        '...OBBBBBBBBBBBBBBBBO.....',
        '..OPPPPPPO....OPPPPPPO....',
        '..OPPPPPPO....OPPPPPPO....',
        '.OOKKKKKKO....OKKKKKKOO...',
        '.OOOOOOOO......OOOOOOOO...',
        '..........................',
      ],
      [
        '.......OOOOOOOOOO......LLL',
        '......OZZZZZZZZZZO.....LCL',
        '.....OZZEEZZZZEEZZO....OCO',
        '.....OZZZZZZZZZZZZO....OCO',
        '....OOZZZZDDDDZZZZOO...OCO',
        '...OIIIIFFFFFFFFIIIIO..OCO',
        '..OIIBBBBBBBBBBBBBBIIO.OCO',
        '.OIIBBFFFFFFFFFFFFBBIIOOCO',
        '.OZBFFFFFFFFFFFFFFFFBZZOCO',
        'OZZBFFFFFBBBBBBFFFFFBZZOCO',
        'OZZBFFFFFBBBBBBFFFFFBZZO..',
        'OZZBFFFFFFFFFFFFFFFFBZZO..',
        '.OOBBBBBBBBBBBBBBBBBBBO...',
        '..OFFFFFFFFFFFFFFFFFFO....',
        '...OBBBBBBBBBBBBBBBBO.....',
        '...OPPPPPPOOOOPPPPPPO.....',
        '...OPPPPPPO..OPPPPPPO.....',
        '..OOKKKKKKO..OKKKKKKOO....',
        '..OOOOOOOO....OOOOOOOO....',
        '..........................',
      ],
      [
        '.......................LLL',
        '.......OOOOOOOOOO......LCL',
        '......OZZZZZZZZZZO.....OCO',
        '.....OZZEEZZZZEEZZO....OCO',
        '.....OZZZZZZZZZZZZO....OCO',
        '....OOZZZZDDDDZZZZOO...OCO',
        '...OIIIIFFFFFFFFIIIIO..OCO',
        '..OIIBBBBBBBBBBBBBBIIO.OCO',
        '.OIIBBFFFFFFFFFFFFBBIIOOCO',
        '.OZBFFFFFFFFFFFFFFFFBZZOCO',
        'OZZBFFFFFBBBBBBFFFFFBZZOCO',
        '.OOBBBBBBBBBBBBBBBBBBBO...',
        '..OFFFFFFFFFFFFFFFFFFO....',
        '...OBBBBBBBBBBBBBBBBO.....',
        '...OPPPPPPOOOOPPPPPPO.....',
        '..OPPPPPPO....OPPPPPPO....',
        '..OPPPPPPO....OPPPPPPO....',
        '.OOKKKKKKO....OKKKKKKOO...',
        '..........................',
        '..........................',
      ],
    ],
  };

  /* --- 7 Bonus Item Sprites (11x11) --- */
  const BONUS_PALETTE = {
    O: '#14161a',
    W: '#ffffff',
    R: '#e63946',
    T: '#8d4a22',
    G: '#ffd166',
    Y: '#f4a261',
    B: '#4cc9f0',
    I: '#b8f2ff',
    D: '#2a9d8f',
  };

  const BONUS_GRIDS = {
    tea: [
      '...W...W...',
      '..W...W....',
      '.OOOOOOOO..',
      '.OTTTTTTOO.',
      '.OWWWWWWOOW',
      '.OWRRRROOOW',
      '.OWWWWWWOOW',
      '.OWRRRROOO.',
      '.OWWWWWWO..',
      '..OOOOOO...',
      '...........',
    ],
    rapid: [
      '..OOOOOOO..',
      '.OGGGGGGGGO',
      'OGWWWGWWWGO',
      'OGWGWGWGWGO',
      'OGGGWGGGGGO',
      'OGYYYYYYYGO',
      'OGYYYYYYYGO',
      '.OGGGGGGGGO',
      '..OOOOOOO..',
      '...........',
      '...........',
    ],
    shield: [
      '...OOOOO...',
      '..ORRRRRO..',
      '.ORGGGGGRO.',
      '.ORRRRRRRO.',
      '..OORRRROO.',
      '...ORRRRO..',
      '..ORROORRO.',
      '.ORGROORGRO',
      '.ORRROORRRO',
      '..OOO..OOO.',
      '...........',
    ],
    freeze: [
      '....OOO....',
      '...OIIIO...',
      '..OBBBBBO..',
      '.OBWWBWWBO.',
      '.OBBWWWBBBO',
      '.OBWWBWWBO.',
      '.OBBBBBBBO.',
      '..OBBBBBO..',
      '...OIIIO...',
      '....OOO....',
      '...........',
    ],
    bagel: [
      '...OOOOO...',
      '.OOYYYYYOO.',
      'OYYWWYYWYYO',
      'OYYOOOOOYYO',
      'OYOO...OOYO',
      'OYOO...OOYO',
      'OYYOOOOOYYO',
      'OYYTTTTTYYO',
      '.OOTTTTTOO.',
      '...OOOOO...',
      '...........',
    ],
    milk: [
      '...OOOOO...',
      '..OIIIIIO..',
      '..OWWWWWWO.',
      '.OWWWWWWWO.',
      '.OWBBBBWWO.',
      '.OWBWWBWWO.',
      '.OWBWWBWWO.',
      '.OWWWWWWWO.',
      '.OBBBBBBBO.',
      '.OOOOOOOOO.',
      '...........',
    ],
    turkey: [
      'OOOOOOOOOOO',
      'OGGGGGGGGGO',
      'OGGGRRRGGGO',
      'OGGGRWRGGGO',
      'OYGGGGGGGGO',
      'OYGGWBBWGGO',
      'OYGGGGGGGGO',
      'OGGRYYYYRGO',
      'OGGGGGGGGGO',
      'OOOOOOOOOOO',
      '...........',
    ],
  };

  const FATHER_SPEECH_OUT = [
    'ПОГНАЛИ ЗА БУЛКАМИ!',
    'СЫНЧЕЗ, ПРИКРЫВАЙ!',
    'СРАЩО!',
    'ПШЕНИЦА!',
    'МАЙВЕЙ!',
  ];

  const FATHER_SPEECH_RETURN = [
    'НА БАААЗУ!',
    'ОПА, ХЛЕБУШЕК!',
    'СЫНЧЕЗ, ПРИКРЫВАЙ!',
    'ПШЕНИЦА!',
    'МАЙВЕЙ!',
  ];

  const FATHER_SPEECH_HURT = [
    'УКУСИЛИ ЗА ЯЙЦО!',
    'СРАЩО!',
    'Я ПОМОЙМУ УСРАЛСЯ!',
  ];

  const createSnowflakes = (rng = Math.random) =>
    Array.from({ length: 58 }, (_, i) => ({
      x: rng() * VIEW_W,
      y: HUD_H + rng() * (VIEW_H - HUD_H),
      size: i % 5 === 0 ? 2 : 1,
      speedY: 16 + rng() * 26,
      speedX: -8 - rng() * 14,
    }));

  const createStreetProps = () => {
    const props = [];
    for (let x = 210; x < BAKERY_X - 110; x += 220) {
      props.push({ kind: 'lamp', x, y: LANE_TOP - 2 });
      props.push({ kind: 'tree', x: x + 95, y: LANE_TOP - 4 });
      if (Math.round((x - 210) / 220) % 2 === 1) {
        props.push({ kind: 'bench', x: x + 46, y: LANE_TOP + 3 });
      }
    }
    props.push({ kind: 'sign_bakery', x: HOME_X + 120, y: LANE_TOP + 4 });
    props.push({ kind: 'sign_half', x: (HOME_X + BAKERY_X) / 2, y: LANE_TOP + 4 });
    return props;
  };

  const createInitialBonuses = () => [
    { kind: 'milk', x: 520, y: LANE_TOP + 52, bob: 0.4, ttl: 999 },
    { kind: 'tea', x: 920, y: LANE_TOP + 40, bob: 1.0, ttl: 999 },
    { kind: 'turkey', x: 1380, y: LANE_TOP + 62, bob: 1.6, ttl: 999 },
    { kind: 'shield', x: 1890, y: LANE_TOP + 38, bob: 2.3, ttl: 999 },
  ];

  const createState = ({ level = 1, score = 0, kills = 0, rng = Math.random } = {}) => {
    const lvl = Math.max(1, Math.floor(Number(level) || 1));
    return {
      status: 'ready', /* 'ready' | 'playing' | 'paused' | 'won' | 'gameover' */
      phase: 'to_bakery', /* 'to_bakery' | 'at_bakery' | 'return_home' */
      level: lvl,
      selectedLevel: Math.min(3, lvl),
      score,
      kills,
      hasBread: false,
      bossSpawned: false,
      bakeryTimer: 0,
      combo: 1,
      comboTimer: 0,
      elapsed: 0,
      camX: 0,
      father: {
        x: HOME_X,
        y: FATHER_LANE_Y,
        hp: FATHER_MAX_HP,
        maxHp: FATHER_MAX_HP,
        hurtTimer: 0,
        shieldHits: 0,
        shieldTimer: 0,
        karateCooldown: 0.6,
        karateTimer: 0,
        karateDir: 1,
        fartCharge: 0,
        fartAnimTimer: 0,
        headpatCooldown: 2.0,
        headpatTimer: 0,
        facing: 1,
        anim: 0,
        speech: lvl > 1 ? `УР.${lvl}: ПОГНАЛИ ЗА БУЛКАМИ!` : 'ПОГНАЛИ ЗА БУЛКАМИ!',
        speechTimer: 3.4,
        breathTimer: 0.6,
      },
      son: {
        x: HOME_X + 28,
        y: FATHER_LANE_Y + 14,
        facing: 1,
        aimAngle: 0,
        ammo: AK_MAG_SIZE,
        reloadTimer: 0,
        fireCooldown: 0,
        recoilTimer: 0,
        rapidTimer: 0,
        milkTimer: 0,
        insaneTimer: 0,
        rocketTimer: 0,
        muzzleTimer: 0,
        staggerTimer: 0,
        nearFather: true,
        anim: 0,
      },
      zombies: [],
      corpses: [],
      bullets: [],
      enemyProjectiles: [],
      explosions: [],
      fartClouds: [],
      tireTracks: [],
      bonuses: createInitialBonuses(),
      particles: [],
      shells: [],
      footprints: [],
      popups: [],
      snowflakes: createSnowflakes(rng),
      props: createStreetProps(),
      spawnTimer: 1.5,
      shakeTimer: 0,
      bannerText: '',
      bannerTimer: 0,
      chompTimer: 0,
      victorySummary: null,
      events: [],
    };
  };

  const startNextTrip = (state, rng = Math.random) => {
    const nextLvl = (state.level || 1) + 1;
    const cfg = getLevelConfig(nextLvl);
    const next = createState({
      level: nextLvl,
      score: state.score || 0,
      kills: state.kills || 0,
      rng,
    });
    next.status = 'playing';
    next.bannerText = `УРОВЕНЬ ${nextLvl}: ${cfg.title}!`;
    next.bannerTimer = 2.8;
    return next;
  };

  const reloadWeapon = state => {
    if (state.status !== 'playing') return false;
    if (state.son.reloadTimer > 0 || state.son.ammo >= AK_MAG_SIZE) return false;
    const baseReload = state.son.nearFather ? AK_CLOSE_RELOAD_TIME : AK_RELOAD_TIME;
    state.son.reloadTimer = state.son.milkTimer > 0 ? baseReload * 0.55 : baseReload;
    state.particles.push({
      x: state.son.x,
      y: state.son.y - 6,
      vx: -state.son.facing * 18,
      vy: -24,
      color: '#2b303a',
      size: 2,
      life: 0.45,
    });
    return true;
  };

  const spawnShell = (state, aimAngle) => {
    const ejectAngle = aimAngle - Math.PI * 0.65;
    state.shells.push({
      x: state.son.x + Math.cos(aimAngle) * 4,
      y: state.son.y - 6,
      vx: Math.cos(ejectAngle) * 34,
      vy: -38 + Math.sin(ejectAngle) * 14,
      life: 0.45,
    });
    if (state.shells.length > 28) state.shells.shift();
  };

  const fireWeapon = (state, aimAngle) => {
    if (state.status !== 'playing') return false;
    const { son } = state;
    if (son.fireCooldown > 0) return false;

    const angle = Number.isFinite(aimAngle) ? aimAngle : son.aimAngle;
    son.aimAngle = angle;
    son.facing = Math.cos(angle) >= 0 ? 1 : -1;

    const milk = son.milkTimer > 0;
    const muzzleDist = 11;
    const ox = son.x + Math.cos(angle) * muzzleDist;
    const oy = son.y - 6 + Math.sin(angle) * muzzleDist;

    if (son.rocketTimer > 0) {
      state.bullets.push({
        x: ox,
        y: oy,
        vx: Math.cos(angle) * ROCKET_SPEED,
        vy: Math.sin(angle) * ROCKET_SPEED,
        damage: ROCKET_DAMAGE,
        isRocket: true,
        life: 1.5,
      });
      son.muzzleTimer = 0.09;
      son.recoilTimer = 0.14;
      son.fireCooldown = milk ? ROCKET_FIRE_COOLDOWN * 0.72 : ROCKET_FIRE_COOLDOWN;
      state.events.push('rocket_launch');
      return true;
    }

    if (son.reloadTimer > 0) return false;

    const insane = son.insaneTimer > 0;
    const rapid = son.rapidTimer > 0;
    if (!rapid && !insane && son.ammo <= 0) {
      reloadWeapon(state);
      return false;
    }

    const offsets = insane ? [-0.24, -0.12, 0, 0.12, 0.24] : rapid ? [-0.14, 0, 0.14] : [0];
    const speed = (milk ? MILK_BULLET_SPEED : BULLET_SPEED) + (insane ? 50 : 0);
    const damage = insane ? TURKEY_BULLET_DAMAGE : BULLET_DAMAGE;

    for (const off of offsets) {
      const shotAngle = angle + off;
      state.bullets.push({
        x: ox,
        y: oy,
        vx: Math.cos(shotAngle) * speed,
        vy: Math.sin(shotAngle) * speed,
        damage,
        isInsane: insane,
        isRocket: false,
        life: 1.25,
      });
    }

    son.muzzleTimer = 0.06;
    son.recoilTimer = 0.07;
    if (insane && milk) {
      son.fireCooldown = 0.045;
    } else if (insane) {
      son.fireCooldown = TURKEY_FIRE_COOLDOWN;
    } else if (milk) {
      son.fireCooldown = MILK_FIRE_COOLDOWN;
    } else if (rapid) {
      son.fireCooldown = 0.085;
    } else {
      son.fireCooldown = AK_FIRE_COOLDOWN;
    }

    if (!rapid && !insane) {
      son.ammo -= 1;
      if (son.ammo <= 0) {
        reloadWeapon(state);
      }
    }

    spawnShell(state, angle);
    state.events.push('shot');
    return true;
  };

  const addPopup = (state, x, y, text, color) => {
    state.popups.push({ x, y, text, color, life: 1.1 });
    if (state.popups.length > 16) state.popups.shift();
  };

  const addSnowBurst = (state, x, y, color, count = 6, rng = Math.random, noGravity = false) => {
    const palette = Array.isArray(color) ? color : null;
    for (let i = 0; i < count; i += 1) {
      const a = rng() * Math.PI * 2;
      const spd = 22 + rng() * 48;
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: noGravity ? -18 - rng() * 18 : Math.sin(a) * spd - 14,
        color: palette ? palette[Math.floor(rng() * palette.length)] : color,
        size: i % 2 === 0 ? 2 : 1,
        noGravity,
        life: 0.32 + rng() * 0.28,
      });
    }
    if (state.particles.length > 100) {
      state.particles.splice(0, state.particles.length - 100);
    }
  };

  const BLOOD_COLORS = ['#780000', '#a4161a', '#dc143c', '#ff2a2a'];

  const addBloodBurst = (state, x, y, count = 10, rng = Math.random) => {
    addSnowBurst(state, x, y, BLOOD_COLORS, count, rng);
  };

  const killZombie = (state, z, rng = Math.random) => {
    state.kills += 1;
    state.comboTimer = COMBO_WINDOW;
    const pts = (z.score || 100) * state.combo;
    state.score += pts;
    const tag = z.kind === 'boss' ? `БОСС +${pts}` : z.kind === 'car_zombie' ? `ТАЧКА +${pts}` : `+${pts}`;
    addPopup(state, z.x, z.y - 20, tag, z.kind === 'boss' || state.combo > 1 ? '#ffd84d' : '#ffffff');
    state.combo = Math.min(5, state.combo + 1);
    state.father.fartCharge = clamp(state.father.fartCharge + (z.kind === 'boss' ? 25 : 5), 0, FATHER_FART_MAX_CHARGE);

    addBloodBurst(state, z.x, z.y - 8, z.kind === 'boss' ? 24 : 12, rng);
    if (z.kind === 'snowman') {
      addSnowBurst(state, z.x, z.y - 10, '#e8f6ff', 7, rng);
    }
    if (z.kind === 'car_zombie') {
      state.explosions.push({ x: z.x, y: z.y - 8, radius: 34, life: 0.34, maxLife: 0.34 });
      addSnowBurst(state, z.x, z.y - 8, '#ff6d00', 12, rng);
      state.events.push('car_boom');
    }

    const splatters = [];
    const splatterCount = z.kind === 'boss' ? 12 : 6;
    for (let i = 0; i < splatterCount; i += 1) {
      splatters.push({
        dx: (rng() - 0.5) * (z.kind === 'boss' ? 32 : 20),
        dy: (rng() - 0.5) * (z.kind === 'boss' ? 10 : 7),
        s: rng() < 0.45 ? 2 : 1,
      });
    }
    state.corpses.push({
      kind: z.kind || 'walker',
      x: z.x,
      y: z.y,
      facing: z.facing || -1,
      poolW: z.kind === 'boss' ? 26 : z.kind === 'car_zombie' ? 28 : z.kind === 'brute' ? 18 : 13,
      poolH: z.kind === 'boss' ? 8 : z.kind === 'car_zombie' ? 7 : z.kind === 'brute' ? 6 : 4,
      messy: Boolean(z.killedByExplosion || z.killedByFart),
      splatters,
    });
    if (state.corpses.length > MAX_CORPSES) state.corpses.shift();

    if (z.guaranteedDrop || rng() < 0.24) {
      const dropKind = z.kind === 'boss' ? (rng() < 0.5 ? 'turkey' : 'tea') : pickBonusKind(rng);
      state.bonuses.push({
        kind: dropKind,
        x: z.x,
        y: clamp(z.y, LANE_TOP + 6, LANE_BOTTOM - 8),
        bob: rng() * Math.PI * 2,
        ttl: 16,
      });
    }
    state.events.push('kill');
  };

  const detonateRocket = (state, rx, ry, rng = Math.random) => {
    for (const z of state.zombies) {
      if (z.hp <= 0) continue;
      const dist = Math.hypot(z.x - rx, z.y - 10 - ry);
      if (dist <= ROCKET_EXPLOSION_RADIUS) {
        z.hp -= ROCKET_DAMAGE;
        z.hitFlash = 0.16;
        if (z.hp <= 0) z.killedByExplosion = true;
        const pushDir = z.x >= rx ? 1 : -1;
        z.x = clamp(z.x + pushDir * 36, WORLD_MIN_X + 8, WORLD_MAX_X - 8);
      }
    }
    state.explosions.push({
      x: rx,
      y: ry,
      radius: ROCKET_EXPLOSION_RADIUS,
      life: 0.38,
      maxLife: 0.38,
    });
    addSnowBurst(state, rx, ry, '#ff6d00', 14, rng);
    addSnowBurst(state, rx, ry, '#ffd166', 10, rng);
    state.shakeTimer = Math.max(state.shakeTimer, 0.24);
    state.events.push('rocket_boom');
  };

  const triggerKarate = (state, rng = Math.random) => {
    if (state.status !== 'playing') return false;
    const { father } = state;
    if (father.karateCooldown > 0) return false;

    const hits = [];
    for (const z of state.zombies) {
      if (z.hp <= 0) continue;
      const dist = Math.hypot(z.x - father.x, z.y - father.y);
      if (dist <= FATHER_KARATE_RANGE) {
        hits.push({ z, dist });
      }
    }
    if (!hits.length) return false;

    hits.sort((a, b) => a.dist - b.dist);
    const chosen = hits.slice(0, 2);
    const primary = chosen[0].z;
    father.karateDir = primary.x >= father.x ? 1 : -1;
    father.facing = father.karateDir;

    for (const { z } of chosen) {
      const dx = z.x - father.x;
      const pushDir = Math.abs(dx) > 0.5 ? (dx >= 0 ? 1 : -1) : father.karateDir;
      z.hp -= FATHER_KARATE_DAMAGE;
      z.hitFlash = 0.14;
      z.x = clamp(z.x + pushDir * FATHER_KARATE_KNOCKBACK, WORLD_MIN_X + 8, WORLD_MAX_X - 8);
      addBloodBurst(state, z.x, z.y - 10, 5, rng);
    }

    father.karateCooldown = FATHER_KARATE_COOLDOWN;
    father.karateTimer = FATHER_KARATE_ANIM;
    addSnowBurst(state, father.x + father.karateDir * 12, father.y - 9, '#ffd84d', 6, rng);
    addPopup(state, father.x, father.y - 26, 'КИЯ!', '#ffd84d');
    if (father.speechTimer <= 0.3) {
      father.speech = rng() < 0.5 ? 'МАЙВЕЙ!' : 'СРАЩО!';
      father.speechTimer = 1.8;
    }
    state.events.push('karate');
    return true;
  };

  const triggerMegaFart = (state, rng = Math.random) => {
    if (state.status !== 'playing') return false;
    const { father } = state;
    if (father.fartCharge < FATHER_FART_MAX_CHARGE) return false;

    father.fartAnimTimer = FATHER_FART_ANIM;
    let blasted = 0;

    for (let zi = state.zombies.length - 1; zi >= 0; zi -= 1) {
      const z = state.zombies[zi];
      if (z.hp <= 0) continue;
      const dist = Math.hypot(z.x - father.x, z.y - father.y);
      if (dist <= FATHER_FART_RADIUS) {
        if (z.kind === 'boss') {
          z.hp = Math.max(0, z.hp - 140);
          const pushDir = z.x >= father.x ? 1 : -1;
          z.x = clamp(z.x + pushDir * 32, WORLD_MIN_X + 8, WORLD_MAX_X - 8);
          z.freezeTimer = Math.max(z.freezeTimer, 1.2);
          addPopup(state, z.x, z.y - 26, '-140 ПУК!', '#80ed99');
          if (z.hp <= 0) {
            z.killedByFart = true;
            killZombie(state, z, rng);
            state.zombies.splice(zi, 1);
            blasted += 1;
          }
        } else {
          z.hp = 0;
          z.killedByFart = true;
          killZombie(state, z, rng);
          state.zombies.splice(zi, 1);
          blasted += 1;
        }
      } else if (dist <= FATHER_FART_RADIUS + 42) {
        const pushDir = z.x >= father.x ? 1 : -1;
        z.x = clamp(z.x + pushDir * 30, WORLD_MIN_X + 8, WORLD_MAX_X - 8);
        z.freezeTimer = Math.max(z.freezeTimer, 0.7);
      }
    }

    father.fartCharge = 0;
    father.speech = 'Я ПОМОЙМУ УСРАЛСЯ!';
    father.speechTimer = 2.8;
    state.shakeTimer = Math.max(state.shakeTimer, 0.35);

    const backDir = -(father.facing || 1);
    for (let i = 0; i < 16; i += 1) {
      const biasAngle = i < 11
        ? (backDir > 0 ? 0 : Math.PI) + (rng() - 0.5) * 1.5
        : rng() * Math.PI * 2;
      const spd = 34 + rng() * 76;
      const cloudLife = 0.85 + rng() * 0.45;
      state.fartClouds.push({
        x: father.x + backDir * (8 + rng() * 14),
        y: father.y - 6 + (rng() - 0.5) * 10,
        vx: Math.cos(biasAngle) * spd,
        vy: Math.sin(biasAngle) * (spd * 0.45) - (8 + rng() * 14),
        r: 5 + rng() * 3.5,
        maxR: 10 + rng() * 8,
        life: cloudLife,
        maxLife: cloudLife,
        wobble: rng() * Math.PI * 2,
        hasFly: i % 3 === 0,
        hasBubble: i % 2 === 0,
      });
    }
    if (state.fartClouds.length > 48) {
      state.fartClouds.splice(0, state.fartClouds.length - 48);
    }

    addSnowBurst(state, father.x, father.y - 6, '#70e000', 12, rng, true);
    addSnowBurst(state, father.x, father.y - 6, '#b5e48c', 8, rng, true);
    addPopup(state, father.x - 16, father.y - 46, blasted > 0 ? `МЕГА-ПУК! Х${blasted}` : 'МЕГА-ПУК!', '#80ed99');
    state.events.push('mega_fart');
    return true;
  };

  const triggerHeadpat = (state, rng = Math.random, maxRadius = HEADPAT_KEY_RADIUS) => {
    if (state.status !== 'playing') return false;
    const { father, son } = state;
    if (father.headpatCooldown > 0 || son.rocketTimer > 0) return false;
    const dist = Math.hypot(son.x - father.x, son.y - father.y);
    if (dist > maxRadius) return false;

    son.rocketTimer = ROCKET_DURATION;
    son.reloadTimer = 0;
    father.headpatCooldown = HEADPAT_COOLDOWN;
    father.headpatTimer = HEADPAT_ANIM;
    father.facing = son.x >= father.x ? 1 : -1;
    father.speech = 'СЫНЧЕЗ, ПРИКРЫВАЙ!';
    father.speechTimer = 2.4;

    addSnowBurst(state, son.x, son.y - 16, '#ff6b9d', 8, rng, true);
    addPopup(state, son.x, son.y - 26, 'ПОГЛАДИЛ! РПГ 5С!', '#ff85a1');
    state.events.push('headpat');
    return true;
  };

  const collectBonus = (state, bonus, rng = Math.random) => {
    const { father, son } = state;
    if (bonus.kind === 'tea') {
      const missing = father.maxHp - father.hp;
      if (missing > 0) {
        const healed = Math.min(25, missing);
        father.hp += healed;
        state.score += 50;
        addPopup(state, father.x, father.y - 24, `+${Math.round(healed)} ХП`, '#6dff8a');
      } else {
        state.score += 250;
        addPopup(state, bonus.x, bonus.y - 14, '+250 ЧАЙ', '#ffd84d');
      }
      father.speech = 'СРАЩО!';
      father.speechTimer = 2.0;
      state.events.push('pickup');
    } else if (bonus.kind === 'rapid') {
      son.rapidTimer = RAPID_FIRE_DURATION;
      son.reloadTimer = 0;
      son.ammo = AK_MAG_SIZE;
      state.score += 75;
      addPopup(state, son.x, son.y - 24, 'АК-47 Х3!', '#ffd84d');
      state.events.push('pickup');
    } else if (bonus.kind === 'shield') {
      father.shieldHits = SHIELD_MAX_HITS;
      father.shieldTimer = SHIELD_DURATION;
      state.score += 75;
      father.speech = 'ПШЕНИЦА!';
      father.speechTimer = 2.0;
      addPopup(state, father.x, father.y - 24, 'ЩИТ Х3', '#ff8585');
      state.events.push('pickup');
    } else if (bonus.kind === 'freeze') {
      for (let i = state.zombies.length - 1; i >= 0; i -= 1) {
        const z = state.zombies[i];
        z.freezeTimer = Math.max(z.freezeTimer, FREEZE_DURATION);
        z.hp -= 15;
        z.hitFlash = 0.14;
        if (z.hp <= 0) {
          killZombie(state, z, rng);
          state.zombies.splice(i, 1);
        }
      }
      state.score += 100;
      addPopup(state, bonus.x, bonus.y - 14, 'ЗАМОРОЗКА!', '#69e8ff');
      state.events.push('freeze');
    } else if (bonus.kind === 'bagel') {
      const bagelPts = 300 * state.combo;
      state.score += bagelPts;
      state.combo = Math.min(5, state.combo + 1);
      state.comboTimer = COMBO_WINDOW;
      addPopup(state, bonus.x, bonus.y - 14, `+${bagelPts} БУБЛИК`, '#ffd84d');
      state.events.push('pickup');
    } else if (bonus.kind === 'milk') {
      son.milkTimer = MILK_DURATION;
      son.reloadTimer = 0;
      son.ammo = AK_MAG_SIZE;
      state.score += 75;
      addPopup(state, son.x, son.y - 24, 'МОЛОКО! ТЕМП+', '#ffffff');
      state.events.push('pickup');
    } else if (bonus.kind === 'turkey') {
      son.insaneTimer = TURKEY_INSANE_DURATION;
      son.reloadTimer = 0;
      son.ammo = AK_MAG_SIZE;
      state.score += 150;
      state.bannerText = 'БИЛЕТ В ТУРЦИЮ! БЕЗУМИЕ!';
      state.bannerTimer = 2.6;
      addPopup(state, son.x, son.y - 24, 'ТУРЦИЯ БЕЗУМИЕ!', '#ff7b00');
      state.events.push('insane');
    }

    addSnowBurst(state, bonus.x, bonus.y - 4, BONUS_TYPES[bonus.kind]?.color || '#ffffff', 7, rng);
    return bonus.kind;
  };

  const pickZombieKind = (state, rng) => {
    const lvl = state.level || 1;
    const progress = clamp((state.father.x - HOME_X) / (BAKERY_X - HOME_X), 0, 1);
    const danger = (state.hasBread ? 1.0 : progress * 0.65) + (lvl - 1) * 0.55;
    const pool = [
      ['walker', Math.max(16, 42 - danger * 9)],
      ['runner', 24 + (lvl - 1) * 2],
      ['snowman', 16],
      ['brute', 14 + (lvl - 1) * 3],
    ];
    if (lvl >= 2 || state.hasBread || progress > 0.55) {
      pool.push(['jumper', 12 + (lvl - 1) * 3]);
    }
    if (lvl >= 2) {
      pool.push(['spitter', 11 + (lvl - 1) * 3]);
    }
    if (lvl >= 2 || state.hasBread) {
      pool.push(['car_zombie', 8 + (lvl - 1) * 3]);
    }
    let total = 0;
    for (const [, weight] of pool) total += weight;
    let roll = rng() * total;
    for (const [kind, weight] of pool) {
      roll -= weight;
      if (roll <= 0) return kind;
    }
    return 'walker';
  };

  const pickBonusKind = rng => {
    const r = rng();
    if (r < 0.2) return 'tea';
    if (r < 0.36) return 'milk';
    if (r < 0.5) return 'turkey';
    if (r < 0.64) return 'rapid';
    if (r < 0.78) return 'shield';
    if (r < 0.89) return 'freeze';
    return 'bagel';
  };

  const makeZombie = (state, kind, x, y, rng = Math.random) => {
    const lvl = state.level || 1;
    const cfg = getLevelConfig(lvl);
    const spec = ZOMBIE_TYPES[kind];
    const speedScale = cfg.speedMult + (state.hasBread ? 0.08 : 0);
    const hpVal = kind === 'boss'
      ? spec.hp + (lvl - 1) * 120
      : spec.hp + cfg.hpBonus;

    return {
      kind,
      x,
      y,
      hp: hpVal,
      maxHp: hpVal,
      speed: spec.speed * speedScale,
      damage: spec.damage,
      score: kind === 'boss' ? spec.score * lvl : spec.score,
      radius: spec.radius,
      knockback: spec.knockback,
      guaranteedDrop: spec.guaranteedDrop,
      facing: x >= state.father.x ? -1 : 1,
      anim: rng() * 4,
      hitFlash: 0,
      freezeTimer: 0,
      jumpZ: 0,
      jumpVz: 0,
      jumpTimer: 1.4 + rng() * 1.4,
      spitCooldown: 1.8 + rng(),
      trackTimer: 0,
      slamTimer: kind === 'boss' ? 4.5 : 0,
    };
  };

  const spawnBoss = (state, rng = Math.random) => {
    const x = clamp(state.father.x - VIEW_W * 0.48, HOME_X + 120, WORLD_MAX_X - 24);
    const y = FATHER_LANE_Y;
    const boss = makeZombie(state, 'boss', x, y, rng);
    state.zombies.push(boss);
    state.bossSpawned = true;
    state.bannerText = 'ВНИМАНИЕ! БОСС-ЗОМБИ!';
    state.bannerTimer = 3.0;
    state.shakeTimer = Math.max(state.shakeTimer, 0.35);
    addPopup(state, boss.x, boss.y - 32, 'БОСС ИДЕТ!', '#ff4d4d');
    state.events.push('boss_spawn');
    return boss;
  };

  const spawnZombie = (state, rng = Math.random, forcedKind = null) => {
    const cfg = getLevelConfig(state.level || 1);
    if (state.zombies.length >= cfg.zombieCap) return null;

    const kind = forcedKind || pickZombieKind(state, rng);
    const forwardBias = state.phase === 'return_home' ? -1 : 1;
    const fromFront = state.phase === 'at_bakery' ? rng() < 0.5 : rng() < 0.74;
    const dirSign = fromFront ? forwardBias : -forwardBias;
    const offset = VIEW_W * 0.58 + 22 + rng() * 48;
    const x = clamp(state.father.x + dirSign * offset, WORLD_MIN_X + 12, WORLD_MAX_X - 12);
    const y = LANE_TOP + 6 + rng() * (LANE_BOTTOM - LANE_TOP - 14);

    const zombie = makeZombie(state, kind, x, y, rng);
    state.zombies.push(zombie);
    return zombie;
  };

  const resolveAutoAim = state => {
    const { son, father } = state;
    let best = null;
    let bestScore = Infinity;
    for (const z of state.zombies) {
      if (z.hp <= 0) continue;
      const distSon = Math.hypot(z.x - son.x, z.y - son.y);
      if (distSon > VIEW_W * 0.85) continue;
      const distDad = Math.hypot(z.x - father.x, z.y - father.y);
      const priority = distDad * 0.7 + distSon * 0.3;
      if (priority < bestScore) {
        bestScore = priority;
        best = z;
      }
    }
    if (best) {
      return Math.atan2(best.y - son.y, best.x - son.x);
    }
    return son.facing >= 0 ? 0 : Math.PI;
  };

  const stepEnvironment = (state, dt, rng) => {
    const windMult = (state.hasBread ? 1.55 : 1) * (1 + ((state.level || 1) - 1) * 0.15);
    for (const sf of state.snowflakes) {
      sf.x += sf.speedX * windMult * dt;
      sf.y += sf.speedY * dt;
      if (sf.y > VIEW_H) {
        sf.y = HUD_H;
        sf.x = rng() * VIEW_W;
      }
      if (sf.x < 0) sf.x += VIEW_W;
      if (sf.x >= VIEW_W) sf.x -= VIEW_W;
    }

    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (!p.noGravity) p.vy += 85 * dt;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }

    for (let i = state.explosions.length - 1; i >= 0; i -= 1) {
      state.explosions[i].life -= dt;
      if (state.explosions[i].life <= 0) state.explosions.splice(i, 1);
    }

    for (let i = state.shells.length - 1; i >= 0; i -= 1) {
      const s = state.shells[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 150 * dt;
      s.life -= dt;
      if (s.life <= 0) state.shells.splice(i, 1);
    }

    for (let i = state.popups.length - 1; i >= 0; i -= 1) {
      const pop = state.popups[i];
      pop.y -= 16 * dt;
      pop.life -= dt;
      if (pop.life <= 0) state.popups.splice(i, 1);
    }

    for (let i = state.footprints.length - 1; i >= 0; i -= 1) {
      state.footprints[i].life -= dt;
      if (state.footprints[i].life <= 0) state.footprints.splice(i, 1);
    }

    for (let i = state.tireTracks.length - 1; i >= 0; i -= 1) {
      state.tireTracks[i].life -= dt;
      if (state.tireTracks[i].life <= 0) state.tireTracks.splice(i, 1);
    }

    for (let i = state.fartClouds.length - 1; i >= 0; i -= 1) {
      const c = state.fartClouds[i];
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vx *= 0.94;
      c.vy -= 8 * dt;
      c.r = Math.min(c.maxR, c.r + dt * 12);
      c.wobble += dt * 7;
      c.life -= dt;
      if (c.life <= 0) state.fartClouds.splice(i, 1);
    }
  };

  const stepGame = (state, dt, input = {}, rng = Math.random) => {
    state.events = [];
    const clampedDt = clamp(Number(dt) || 0, 0, 0.1);
    if (clampedDt <= 0) return;

    stepEnvironment(state, clampedDt, rng);
    if (state.status === 'gameover') {
      state.chompTimer += clampedDt;
      return;
    }
    if (state.status !== 'playing') return;

    state.elapsed += clampedDt;
    if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - clampedDt);
    if (state.bannerTimer > 0) state.bannerTimer = Math.max(0, state.bannerTimer - clampedDt);
    if (state.comboTimer > 0) {
      state.comboTimer = Math.max(0, state.comboTimer - clampedDt);
      if (state.comboTimer <= 0) state.combo = 1;
    }

    const { father, son } = state;

    /* Father timers & passive Mega Fart charge */
    if (father.hurtTimer > 0) father.hurtTimer = Math.max(0, father.hurtTimer - clampedDt);
    if (father.karateCooldown > 0) father.karateCooldown = Math.max(0, father.karateCooldown - clampedDt);
    if (father.karateTimer > 0) father.karateTimer = Math.max(0, father.karateTimer - clampedDt);
    if (father.fartAnimTimer > 0) father.fartAnimTimer = Math.max(0, father.fartAnimTimer - clampedDt);
    if (father.headpatCooldown > 0) father.headpatCooldown = Math.max(0, father.headpatCooldown - clampedDt);
    if (father.headpatTimer > 0) father.headpatTimer = Math.max(0, father.headpatTimer - clampedDt);
    father.fartCharge = clamp(father.fartCharge + FATHER_FART_CHARGE_RATE * clampedDt, 0, FATHER_FART_MAX_CHARGE);
    if (father.shieldTimer > 0) {
      father.shieldTimer = Math.max(0, father.shieldTimer - clampedDt);
      if (father.shieldTimer <= 0) father.shieldHits = 0;
    }
    if (father.speechTimer > 0) {
      father.speechTimer = Math.max(0, father.speechTimer - clampedDt);
    } else if (rng() < 0.015) {
      const pool = state.hasBread ? FATHER_SPEECH_RETURN : FATHER_SPEECH_OUT;
      father.speech = pool[Math.floor(rng() * pool.length)];
      father.speechTimer = 2.6;
    }
    father.breathTimer -= clampedDt;
    if (father.breathTimer <= 0) {
      father.breathTimer = 1.2 + rng() * 0.6;
      state.particles.push({
        x: father.x + father.facing * 5,
        y: father.y - 12,
        vx: father.facing * 9,
        vy: -11,
        color: '#e6f5ff',
        size: 1,
        noGravity: true,
        life: 0.48,
      });
    }

    /* Son timers and movement */
    if (son.fireCooldown > 0) son.fireCooldown = Math.max(0, son.fireCooldown - clampedDt);
    if (son.recoilTimer > 0) son.recoilTimer = Math.max(0, son.recoilTimer - clampedDt);
    if (son.muzzleTimer > 0) son.muzzleTimer = Math.max(0, son.muzzleTimer - clampedDt);
    if (son.rapidTimer > 0) son.rapidTimer = Math.max(0, son.rapidTimer - clampedDt);
    if (son.milkTimer > 0) son.milkTimer = Math.max(0, son.milkTimer - clampedDt);
    if (son.insaneTimer > 0) son.insaneTimer = Math.max(0, son.insaneTimer - clampedDt);
    if (son.rocketTimer > 0) son.rocketTimer = Math.max(0, son.rocketTimer - clampedDt);
    if (son.staggerTimer > 0) son.staggerTimer = Math.max(0, son.staggerTimer - clampedDt);
    if (son.reloadTimer > 0) {
      son.reloadTimer = Math.max(0, son.reloadTimer - clampedDt);
      if (son.reloadTimer <= 0) {
        son.ammo = AK_MAG_SIZE;
      }
    }

    const moveSpeed = SON_SPEED * (son.insaneTimer > 0 ? TURKEY_SPEED_MULT : 1);
    const mx = Number(input.moveX) || 0;
    const my = Number(input.moveY) || 0;
    const mLen = Math.hypot(mx, my);
    if (mLen > 0.01) {
      const nx = mx / Math.max(1, mLen);
      const ny = my / Math.max(1, mLen);
      son.x += nx * moveSpeed * clampedDt;
      son.y += ny * moveSpeed * 0.85 * clampedDt;
      const animStep = clampedDt * (son.insaneTimer > 0 ? 13 : 9);
      son.anim += animStep;
      if (Math.abs(nx) > 0.15) son.facing = nx > 0 ? 1 : -1;
      if (Math.floor(son.anim * 2) !== Math.floor((son.anim - animStep) * 2)) {
        state.footprints.push({ x: son.x, y: son.y, life: 4.5 });
      }
      if (son.insaneTimer > 0 && rng() < 0.35) {
        state.particles.push({
          x: son.x + (rng() - 0.5) * 8,
          y: son.y - 4 - rng() * 10,
          vx: (rng() - 0.5) * 16,
          vy: -20,
          color: rng() < 0.5 ? '#ff7b00' : '#ffd84d',
          size: 2,
          noGravity: true,
          life: 0.25,
        });
      }
    }

    /* Father escort route */
    if (state.phase === 'to_bakery') {
      father.facing = 1;
      father.x += FATHER_SPEED_OUT * clampedDt;
      father.anim += clampedDt * 6;
      if (Math.floor(father.anim * 2) !== Math.floor((father.anim - clampedDt * 6) * 2)) {
        state.footprints.push({ x: father.x, y: father.y, life: 4.5 });
      }
      if (father.x >= BAKERY_X) {
        father.x = BAKERY_X;
        state.phase = 'at_bakery';
        state.bakeryTimer = BAKERY_BUY_DURATION;
        father.speech = 'ОПА, ХЛЕБУШЕК!';
        father.speechTimer = 2.4;
      }
    } else if (state.phase === 'at_bakery') {
      father.facing = 1;
      state.bakeryTimer = Math.max(0, state.bakeryTimer - clampedDt);
      if (state.bakeryTimer <= 0) {
        state.hasBread = true;
        state.phase = 'return_home';
        state.score += 500;
        father.hp = Math.min(father.maxHp, father.hp + 15);
        father.facing = -1;
        father.speech = 'НА БАААЗУ!';
        father.speechTimer = 3.2;
        state.bannerText = 'ОПА, ХЛЕБУШЕК! НА БАААЗУ!';
        state.bannerTimer = 2.6;
        addPopup(state, father.x, father.y - 24, '+500 ХЛЕБ! +15 ХП', '#ffd84d');
        state.events.push('bread_bought');
        if (!state.bossSpawned) {
          spawnBoss(state, rng);
        }
      }
    } else if (state.phase === 'return_home') {
      father.facing = -1;
      father.x -= FATHER_SPEED_RETURN * clampedDt;
      father.anim += clampedDt * 7;
      if (Math.floor(father.anim * 2) !== Math.floor((father.anim - clampedDt * 7) * 2)) {
        state.footprints.push({ x: father.x, y: father.y, life: 4.5 });
      }
      if (father.x <= HOME_X + 6) {
        father.x = HOME_X + 6;
        state.status = 'won';
        const lvl = state.level || 1;
        const deliveryBonus = 1000 * lvl;
        const hpBonus = Math.round(father.hp) * 15;
        state.score += deliveryBonus + hpBonus;
        state.victorySummary = {
          level: lvl,
          deliveryBonus,
          hpBonus,
          hpRemaining: Math.round(father.hp),
          totalScore: state.score,
        };
        father.speech = 'НА БАААЗУ!';
        father.speechTimer = 5;
        state.events.push('won');
        return;
      }
    }

    /* Clamp Son inside walkable lane, world corridor, and Father leash */
    son.y = clamp(son.y, LANE_TOP, LANE_BOTTOM);
    const minLeashX = Math.max(WORLD_MIN_X + 14, father.x - SON_LEASH_X);
    const maxLeashX = Math.min(WORLD_MAX_X - 14, father.x + SON_LEASH_X);
    son.x = clamp(son.x, minLeashX, maxLeashX);
    const distSonDad = Math.hypot(son.x - father.x, son.y - father.y);
    son.nearFather = distSonDad <= SON_CLOSE_RADIUS;

    /* Manual powers & automatic close head-pat for 5-second RPG */
    if (input.megaFart) triggerMegaFart(state, rng);
    if (input.headpat) {
      triggerHeadpat(state, rng, HEADPAT_KEY_RADIUS);
    } else if (father.headpatCooldown <= 0 && son.rocketTimer <= 0 && distSonDad <= HEADPAT_RADIUS) {
      triggerHeadpat(state, rng, HEADPAT_RADIUS);
    }

    /* Camera tracks ahead of Father based on travel direction */
    const lead = state.hasBread ? VIEW_W * 0.58 : VIEW_W * 0.42;
    const targetCam = clamp(father.x - lead, WORLD_MIN_X, WORLD_MAX_X - VIEW_W);
    state.camX += (targetCam - state.camX) * Math.min(1, clampedDt * 7);

    /* Aim & Shoot */
    if (input.reload) reloadWeapon(state);
    let aimAngle = son.aimAngle;
    if (Number.isFinite(input.aimAngle)) {
      aimAngle = input.aimAngle;
      son.aimAngle = aimAngle;
      son.facing = Math.cos(aimAngle) >= 0 ? 1 : -1;
    } else if (input.firing) {
      aimAngle = resolveAutoAim(state);
    }
    if (input.firing) {
      fireWeapon(state, aimAngle);
    }

    /* Update bullets & rockets */
    for (let i = state.bullets.length - 1; i >= 0; i -= 1) {
      const b = state.bullets[i];
      b.x += b.vx * clampedDt;
      b.y += b.vy * clampedDt;
      b.life -= clampedDt;
      if (b.isRocket) {
        state.particles.push({
          x: b.x,
          y: b.y,
          vx: (rng() - 0.5) * 14,
          vy: (rng() - 0.5) * 14,
          color: rng() < 0.5 ? '#ff9e00' : '#cbd5e1',
          size: 2,
          noGravity: true,
          life: 0.22,
        });
      }
      if (b.life <= 0 || b.x < WORLD_MIN_X || b.x > WORLD_MAX_X) {
        if (b.isRocket) detonateRocket(state, b.x, b.y, rng);
        state.bullets.splice(i, 1);
      }
    }

    /* Spawn zombies scaled by level */
    state.spawnTimer -= clampedDt;
    if (state.spawnTimer <= 0) {
      const cfg = getLevelConfig(state.level || 1);
      for (let sIdx = 0; sIdx < cfg.spawnBatch; sIdx += 1) {
        spawnZombie(state, rng);
      }
      const progress = clamp((father.x - HOME_X) / (BAKERY_X - HOME_X), 0, 1);
      const baseInterval = state.phase === 'at_bakery' ? cfg.spawnBase * 0.6 : cfg.spawnBase;
      state.spawnTimer = Math.max(cfg.minSpawn, baseInterval - progress * 0.35) + rng() * 0.4;
    }

    /* Update spitter acid projectiles */
    for (let pi = state.enemyProjectiles.length - 1; pi >= 0; pi -= 1) {
      const p = state.enemyProjectiles[pi];
      p.x += p.vx * clampedDt;
      p.y += p.vy * clampedDt;
      p.life -= clampedDt;
      if (p.life <= 0 || p.x < WORLD_MIN_X || p.x > WORLD_MAX_X) {
        state.enemyProjectiles.splice(pi, 1);
        continue;
      }
      if (Math.hypot(p.x - father.x, p.y - (father.y - 8)) <= 10) {
        state.enemyProjectiles.splice(pi, 1);
        if (father.shieldHits > 0) {
          father.shieldHits -= 1;
          if (father.shieldHits <= 0) father.shieldTimer = 0;
          addPopup(state, father.x, father.y - 24, 'ШАРФ СПАС!', '#ff9696');
          addSnowBurst(state, father.x, father.y - 10, '#ff8585', 6, rng);
        } else if (father.hurtTimer <= 0) {
          father.hurtTimer = FATHER_HURT_COOLDOWN;
          state.shakeTimer = 0.2;
          father.hp = Math.max(0, father.hp - p.damage);
          father.fartCharge = clamp(father.fartCharge + 14, 0, FATHER_FART_MAX_CHARGE);
          state.combo = 1;
          state.comboTimer = 0;
          father.speech = FATHER_SPEECH_HURT[Math.floor(rng() * FATHER_SPEECH_HURT.length)];
          father.speechTimer = 2.0;
          addPopup(state, father.x, father.y - 24, `-${p.damage} КИСЛОТА`, '#a3e635');
          addBloodBurst(state, father.x, father.y - 10, 6, rng);
          state.events.push('dad_hurt');
          if (father.hp <= 0) {
            state.status = 'gameover';
            state.chompTimer = 0;
            state.events.push('gameover');
            return;
          }
        }
      }
    }

    /* Bullet / Rocket vs Zombie collisions */
    for (let bi = state.bullets.length - 1; bi >= 0; bi -= 1) {
      const b = state.bullets[bi];
      for (const z of state.zombies) {
        if (z.hp <= 0) continue;
        if (Math.abs(b.x - z.x) <= z.radius && Math.abs(b.y - (z.y - 10)) <= z.radius + 3) {
          if (b.isRocket) {
            detonateRocket(state, b.x, b.y, rng);
            state.bullets.splice(bi, 1);
            break;
          }
          z.hp -= b.damage || BULLET_DAMAGE;
          z.hitFlash = 0.09;
          const kbDir = b.vx >= 0 ? 1 : -1;
          z.x = clamp(z.x + kbDir * z.knockback * 0.35, WORLD_MIN_X + 8, WORLD_MAX_X - 8);
          addBloodBurst(state, b.x, b.y, 4, rng);
          if (z.kind === 'snowman') addSnowBurst(state, b.x, b.y, '#e8f6ff', 3, rng);
          state.bullets.splice(bi, 1);
          state.events.push('hit');
          break;
        }
      }
    }

    /* Father automatic karate against approaching zombies */
    triggerKarate(state, rng);

    /* Auto Mega Fart when charged and any zombie reaches Father's eating range */
    if (father.fartCharge >= FATHER_FART_MAX_CHARGE) {
      const threatened = state.zombies.some(
        z => z.hp > 0 && Math.hypot(father.x - z.x, father.y - z.y) <= z.radius + 10,
      );
      if (threatened) {
        triggerMegaFart(state, rng);
      }
    }

    /* Resolve zombie deaths, freeze, movement, Son block, and Father bites */
    for (let zi = state.zombies.length - 1; zi >= 0; zi -= 1) {
      const z = state.zombies[zi];
      if (z.hp <= 0) {
        killZombie(state, z, rng);
        state.zombies.splice(zi, 1);
        continue;
      }

      if (z.hitFlash > 0) z.hitFlash = Math.max(0, z.hitFlash - clampedDt);
      if (z.freezeTimer > 0) {
        z.freezeTimer = Math.max(0, z.freezeTimer - clampedDt);
        continue;
      }

      const dx = father.x - z.x;
      const dy = father.y - z.y;
      const distDad = Math.hypot(dx, dy);

      /* Special behaviors by zombie kind */
      if (z.kind === 'jumper') {
        z.jumpTimer -= clampedDt;
        if (z.jumpZ > 0 || z.jumpVz > 0) {
          z.jumpZ += z.jumpVz * clampedDt;
          z.jumpVz -= 340 * clampedDt;
          if (z.jumpZ <= 0) {
            z.jumpZ = 0;
            z.jumpVz = 0;
            addSnowBurst(state, z.x, z.y, '#e8f6ff', 4, rng);
          }
        } else if (z.jumpTimer <= 0 && distDad < 155 && distDad > 22) {
          z.jumpVz = 135;
          z.jumpTimer = 2.4 + rng() * 0.8;
        }
      }

      if (z.kind === 'spitter') {
        z.spitCooldown -= clampedDt;
        if (distDad <= 118 && distDad >= 32) {
          z.facing = dx >= 0 ? 1 : -1;
          z.anim += clampedDt * 4;
          if (z.spitCooldown <= 0) {
            z.spitCooldown = 2.6 + rng() * 0.6;
            const d = Math.max(1, distDad);
            state.enemyProjectiles.push({
              x: z.x + z.facing * 6,
              y: z.y - 10,
              vx: (dx / d) * 145,
              vy: ((dy - 4) / d) * 145,
              damage: z.damage,
              life: 2.0,
            });
            state.events.push('spit');
          }
        } else if (distDad > 0.5) {
          z.x += (dx / distDad) * z.speed * clampedDt;
          z.y += (dy / distDad) * z.speed * clampedDt;
          z.facing = dx >= 0 ? 1 : -1;
          z.anim += clampedDt * 5;
        }
      } else if (distDad > 0.5) {
        const moveMult = z.kind === 'jumper' && z.jumpZ > 0 ? 2.2 : 1;
        z.x += (dx / distDad) * z.speed * moveMult * clampedDt;
        z.y += (dy / distDad) * z.speed * moveMult * clampedDt;
        z.facing = dx >= 0 ? 1 : -1;
        z.anim += clampedDt * (z.kind === 'runner' || z.kind === 'car_zombie' ? 9 : 5);
      }

      if (z.kind === 'car_zombie') {
        z.trackTimer -= clampedDt;
        if (z.trackTimer <= 0) {
          z.trackTimer = 0.08;
          state.tireTracks.push({ x: z.x, y: z.y, life: 6.5 });
          if (state.tireTracks.length > 180) state.tireTracks.shift();
          if (rng() < 0.65) {
            state.particles.push({
              x: z.x - z.facing * 14,
              y: z.y - 4,
              vx: -z.facing * 18,
              vy: -14,
              color: z.hp < z.maxHp * 0.5 ? '#374151' : '#cbd5e1',
              size: 2,
              noGravity: true,
              life: 0.35,
            });
          }
        }
      }

      if (z.kind === 'boss') {
        z.slamTimer -= clampedDt;
        if (z.slamTimer <= 0 && distDad < 165) {
          z.slamTimer = 4.5;
          state.explosions.push({ x: z.x, y: z.y, radius: 42, life: 0.36, maxLife: 0.36 });
          state.shakeTimer = Math.max(state.shakeTimer, 0.25);
          addSnowBurst(state, z.x, z.y, '#e8f6ff', 12, rng);
          addPopup(state, z.x, z.y - 28, 'БАБАХ!', '#ff9f1c');
          state.events.push('boss_slam');
          const cfg = getLevelConfig(state.level || 1);
          const minionCount = cfg.level >= 3 ? 2 : 1;
          for (let m = 0; m < minionCount && state.zombies.length < cfg.zombieCap; m += 1) {
            const minionKind = m % 2 === 0 ? 'walker' : 'runner';
            const mx = clamp(z.x + (m === 0 ? -22 : 22), WORLD_MIN_X + 12, WORLD_MAX_X - 12);
            const my = clamp(z.y + (rng() - 0.5) * 18, LANE_TOP + 6, LANE_BOTTOM - 10);
            state.zombies.push(makeZombie(state, minionKind, mx, my, rng));
          }
        }
      }

      /* Brief physical push if zombie walks into Son */
      const distSon = Math.hypot(son.x - z.x, son.y - z.y);
      if (distSon < 11 && son.staggerTimer <= 0) {
        const pushDir = son.x >= z.x ? 1 : -1;
        son.x = clamp(son.x + pushDir * 10, minLeashX, maxLeashX);
        z.x = clamp(z.x - pushDir * 6, WORLD_MIN_X + 8, WORLD_MAX_X - 8);
        son.staggerTimer = 0.45;
      }

      /* Bite Father */
      if (distDad <= z.radius + 5 && father.hurtTimer <= 0) {
        father.hurtTimer = FATHER_HURT_COOLDOWN;
        state.shakeTimer = 0.22;
        if (father.shieldHits > 0) {
          father.shieldHits -= 1;
          if (father.shieldHits <= 0) father.shieldTimer = 0;
          z.x = clamp(z.x - z.facing * 24, WORLD_MIN_X + 8, WORLD_MAX_X - 8);
          addPopup(state, father.x, father.y - 24, 'ШАРФ СПАС!', '#ff9696');
          addSnowBurst(state, father.x, father.y - 10, '#ff8585', 6, rng);
        } else {
          father.hp = Math.max(0, father.hp - z.damage);
          father.fartCharge = clamp(father.fartCharge + 18, 0, FATHER_FART_MAX_CHARGE);
          state.combo = 1;
          state.comboTimer = 0;
          father.speech = FATHER_SPEECH_HURT[Math.floor(rng() * FATHER_SPEECH_HURT.length)];
          father.speechTimer = 2.0;
          addPopup(state, father.x, father.y - 24, `-${z.damage} ХП`, '#ff5c5c');
          addBloodBurst(state, father.x, father.y - 10, 6, rng);
          state.events.push('dad_hurt');
          if (father.hp <= 0) {
            state.status = 'gameover';
            state.chompTimer = 0;
            state.events.push('gameover');
            return;
          }
        }
      }
    }

    /* Bonuses update & pickup by Son or Father */
    for (let i = state.bonuses.length - 1; i >= 0; i -= 1) {
      const b = state.bonuses[i];
      b.bob += clampedDt * 4;
      b.ttl -= clampedDt;
      if (b.ttl <= 0) {
        state.bonuses.splice(i, 1);
        continue;
      }
      const dSon = Math.hypot(son.x - b.x, son.y - b.y);
      const dDad = Math.hypot(father.x - b.x, father.y - b.y);
      if (dSon <= 15 || dDad <= 14) {
        collectBonus(state, b, rng);
        state.bonuses.splice(i, 1);
      }
    }
  };

  /* --- Pixel-Art Scene Renderer --- */
  const drawBackdrop = (ctx, camX, timeSec) => {
    const bands = [
      { y: HUD_H, h: 24, color: '#162447' },
      { y: HUD_H + 24, h: 22, color: '#1f3b6d' },
      { y: HUD_H + 46, h: 20, color: '#2f5a96' },
      { y: HUD_H + 66, h: 16, color: '#5282b8' },
    ];
    for (const b of bands) {
      ctx.fillStyle = b.color;
      ctx.fillRect(0, b.y, VIEW_W, b.h);
    }

    /* Pixel stars */
    for (let i = 0; i < 24; i += 1) {
      const sx = ((i * 67 + 19) % VIEW_W);
      const sy = HUD_H + 4 + ((i * 29) % 44);
      const twinkle = Math.floor(timeSec * 2 + i) % 3 === 0;
      ctx.fillStyle = twinkle ? '#ffd875' : '#b7d4ff';
      ctx.fillRect(sx, sy, 1, 1);
    }

    /* Crescent pixel moon */
    ctx.fillStyle = '#fff3b8';
    ctx.fillRect(334, HUD_H + 8, 9, 9);
    ctx.fillStyle = '#162447';
    ctx.fillRect(337, HUD_H + 8, 6, 6);

    /* Distant 0.18x snowy forest ridge */
    const farPx = Math.floor(camX * 0.18);
    const farSpan = 48;
    const farStart = Math.floor(farPx / farSpan) - 1;
    for (let i = farStart; i < farStart + 11; i += 1) {
      const fx = i * farSpan - farPx;
      const fh = 12 + (Math.abs(i * 17) % 16);
      ctx.fillStyle = '#193059';
      ctx.fillRect(fx, LANE_TOP - fh, farSpan + 1, fh);
      ctx.fillStyle = '#7599c2';
      ctx.fillRect(fx, LANE_TOP - fh, farSpan + 1, 2);
    }

    /* Parallax 0.35x khrushchyovka skyline + dark winter spruces */
    const px = Math.floor(camX * 0.35);
    const blockSpacing = 96;
    const startIdx = Math.floor(px / blockSpacing) - 1;
    for (let i = startIdx; i < startIdx + 6; i += 1) {
      const bx = i * blockSpacing - px;
      const h = 34 + (Math.abs(i * 19) % 24);
      const w = 52;
      const topY = LANE_TOP - h;
      ctx.fillStyle = '#25395e';
      ctx.fillRect(bx, topY, w, h);
      ctx.fillStyle = '#d9ebff';
      ctx.fillRect(bx - 1, topY, w + 2, 3);
      for (let wy = topY + 7; wy < LANE_TOP - 8; wy += 9) {
        for (let wx = bx + 6; wx < bx + w - 8; wx += 11) {
          const lit = ((i * 7 + wx + wy) % 5) !== 0;
          ctx.fillStyle = lit ? '#ffd369' : '#182745';
          ctx.fillRect(wx, wy, 5, 5);
        }
      }
      /* Distant snowy spruce between buildings */
      const tx = bx + w + 16;
      ctx.fillStyle = '#1d3c47';
      ctx.fillRect(tx + 4, LANE_TOP - 22, 8, 22);
      ctx.fillStyle = '#dceeff';
      ctx.fillRect(tx + 5, LANE_TOP - 22, 6, 3);
    }

    /* Concrete sidewalk flagstones, snowy curb, icicles & textured winter asphalt road */
    ctx.fillStyle = '#8fa9c4';
    ctx.fillRect(0, LANE_TOP - 6, VIEW_W, 8);
    ctx.fillStyle = '#dceeff';
    ctx.fillRect(0, LANE_TOP - 7, VIEW_W, 2);

    const tileW = 24;
    const tileStart = Math.floor(camX / tileW) * tileW;
    for (let wx = tileStart; wx < camX + VIEW_W + tileW; wx += tileW) {
      const sx = Math.round(wx - camX);
      ctx.fillStyle = '#6c86a3';
      ctx.fillRect(sx, LANE_TOP - 5, 1, 7);
      if (wx % 72 === 0) {
        ctx.fillStyle = '#9fe3ff';
        ctx.fillRect(sx + 5, LANE_TOP + 1, 1, 2);
        ctx.fillRect(sx + 13, LANE_TOP + 1, 2, 3);
      }
    }

    /* Packed snow upper verge & weathered winter roadbed with dual tire ruts */
    ctx.fillStyle = '#e6f2ff';
    ctx.fillRect(0, LANE_TOP + 2, VIEW_W, 18);
    ctx.fillStyle = '#bfd6ee';
    ctx.fillRect(0, LANE_TOP + 20, VIEW_W, 50);
    ctx.fillStyle = '#a3bedc';
    ctx.fillRect(0, LANE_TOP + 32, VIEW_W, 5);
    ctx.fillRect(0, LANE_TOP + 54, VIEW_W, 5);
    ctx.fillStyle = '#d4e7fa';
    ctx.fillRect(0, LANE_TOP + 70, VIEW_W, 38);

    /* Scrollable street floor details: crosswalks, ice puddles, manhole covers, storm drains */
    const patchSpan = 160;
    const patchStart = Math.floor(camX / patchSpan) * patchSpan;
    for (let wx = patchStart; wx < camX + VIEW_W + patchSpan; wx += patchSpan) {
      const sx = Math.round(wx - camX);
      /* Storm drain at sidewalk curb */
      ctx.fillStyle = '#334155';
      ctx.fillRect(sx + 20, LANE_TOP + 1, 10, 3);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(sx + 22, LANE_TOP + 2, 2, 1);
      ctx.fillRect(sx + 26, LANE_TOP + 2, 2, 1);

      /* Cracked ice puddle with crystal glint */
      ctx.fillStyle = '#99d5f5';
      ctx.fillRect(sx + 68, LANE_TOP + 42, 22, 6);
      ctx.fillStyle = '#73bce6';
      ctx.fillRect(sx + 71, LANE_TOP + 43, 16, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx + 74, LANE_TOP + 44, 5, 1);
      ctx.fillRect(sx + 80, LANE_TOP + 45, 3, 1);

      /* Dark manhole cover every second span */
      if (Math.round(wx / patchSpan) % 2 === 0) {
        ctx.fillStyle = '#3b4a62';
        ctx.fillRect(sx + 124, LANE_TOP + 58, 12, 5);
        ctx.fillStyle = '#607491';
        ctx.fillRect(sx + 126, LANE_TOP + 59, 8, 3);
      }

      /* Foreground snowy wooden bollard */
      ctx.fillStyle = '#5c3d24';
      ctx.fillRect(sx + 48, LANE_BOTTOM - 2, 4, 8);
      ctx.fillStyle = '#f2f8ff';
      ctx.fillRect(sx + 47, LANE_BOTTOM - 3, 6, 2);
    }

    /* Crosswalk faded white zebra stripes */
    for (const cx of [240, 1150, 2080]) {
      const sx = Math.round(cx - camX);
      if (sx < -40 || sx > VIEW_W + 40) continue;
      ctx.fillStyle = '#f8fbff';
      for (let ry = LANE_TOP + 22; ry <= LANE_TOP + 66; ry += 10) {
        ctx.fillRect(sx - 12, ry, 24, 5);
      }
    }

    /* Sculpted foreground snowbank */
    ctx.fillStyle = '#b6d2ee';
    ctx.fillRect(0, LANE_BOTTOM + 1, VIEW_W, 5);
    ctx.fillStyle = '#eff7ff';
    ctx.fillRect(0, LANE_BOTTOM + 5, VIEW_W, VIEW_H - (LANE_BOTTOM + 5));
    for (let wx = tileStart; wx < camX + VIEW_W + tileW; wx += tileW * 2) {
      const sx = Math.round(wx - camX);
      ctx.fillStyle = '#d9ecff';
      ctx.fillRect(sx + 6, LANE_BOTTOM + 8, 12, 2);
    }
  };

  const drawHomeBuilding = (ctx, sx, timeSec) => {
    if (sx < -120 || sx > VIEW_W + 80) return;
    const baseY = LANE_TOP + 2;
    /* Chimney + animated pixel smoke */
    ctx.fillStyle = '#7c3f2c';
    ctx.fillRect(sx + 10, baseY - 64, 10, 20);
    const puff = Math.floor(timeSec * 4) % 3;
    ctx.fillStyle = '#dce9f7';
    ctx.fillRect(sx + 12 - puff, baseY - 70 - puff * 4, 4, 3);
    ctx.fillRect(sx + 15 - puff * 2, baseY - 78 - puff * 4, 3, 3);

    /* House walls + snowy roof */
    ctx.fillStyle = '#5e6b7c';
    ctx.fillRect(sx - 34, baseY - 48, 68, 48);
    ctx.fillStyle = '#364152';
    ctx.fillRect(sx - 38, baseY - 56, 76, 10);
    ctx.fillStyle = '#f2f8ff';
    ctx.fillRect(sx - 39, baseY - 58, 78, 5);

    /* Warm windows + door */
    ctx.fillStyle = '#ffcf56';
    ctx.fillRect(sx - 24, baseY - 36, 14, 14);
    ctx.fillRect(sx + 10, baseY - 36, 14, 14);
    ctx.fillStyle = '#472816';
    ctx.fillRect(sx - 6, baseY - 28, 12, 28);
    ctx.fillStyle = '#ffd84d';
    ctx.fillRect(sx + 3, baseY - 14, 2, 2);

    /* Signboard ДОМ */
    ctx.fillStyle = '#182438';
    ctx.fillRect(sx - 16, baseY - 47, 32, 10);
    drawPixelText(ctx, 'ДОМ', sx, baseY - 45, '#fff3b8', 1, null, 'center');
  };

  const drawBakeryBuilding = (ctx, sx, timeSec) => {
    if (sx < -120 || sx > VIEW_W + 80) return;
    const baseY = LANE_TOP + 2;
    /* Chimney + warm bread steam */
    ctx.fillStyle = '#8b3e2f';
    ctx.fillRect(sx + 18, baseY - 68, 11, 22);
    const puff = Math.floor(timeSec * 5) % 3;
    ctx.fillStyle = '#fff5d6';
    ctx.fillRect(sx + 21, baseY - 74 - puff * 4, 4, 3);

    /* Warm brick walls */
    ctx.fillStyle = '#9e4733';
    ctx.fillRect(sx - 40, baseY - 52, 80, 52);
    ctx.fillStyle = '#f2f8ff';
    ctx.fillRect(sx - 42, baseY - 56, 84, 5);

    /* Striped bakery awning */
    for (let i = 0; i < 10; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? '#d62828' : '#fff5e1';
      ctx.fillRect(sx - 38 + i * 8, baseY - 32, 8, 6);
    }

    /* Warm display window showing golden loaves */
    ctx.fillStyle = '#ffe180';
    ctx.fillRect(sx - 30, baseY - 22, 26, 14);
    drawPixelGrid(ctx, BREAD_GRID, BREAD_PALETTE, sx - 27, baseY - 19, 1, false, false);
    drawPixelGrid(ctx, BREAD_GRID, BREAD_PALETTE, sx - 16, baseY - 19, 1, false, false);

    /* Door */
    ctx.fillStyle = '#5c2e14';
    ctx.fillRect(sx + 10, baseY - 24, 14, 24);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(sx + 13, baseY - 19, 8, 6);

    /* Signboard БУЛОЧНАЯ */
    ctx.fillStyle = '#3b1c0a';
    ctx.fillRect(sx - 34, baseY - 48, 68, 12);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 1;
    ctx.strokeRect(sx - 34, baseY - 48, 68, 12);
    drawPixelText(ctx, 'БУЛОЧНАЯ', sx, baseY - 45, '#ffd84d', 1, null, 'center');
  };

  const drawProp = (ctx, prop, sx) => {
    if (sx < -40 || sx > VIEW_W + 40) return;
    const sy = Math.round(prop.y);
    if (prop.kind === 'lamp') {
      ctx.fillStyle = '#252b36';
      ctx.fillRect(sx - 1, sy - 44, 2, 44);
      ctx.fillRect(sx - 3, sy - 46, 6, 3);
      ctx.fillStyle = '#ffe588';
      ctx.fillRect(sx - 2, sy - 43, 4, 3);
      /* Dithered warm pixel snow pool */
      ctx.fillStyle = 'rgba(255, 224, 130, 0.25)';
      ctx.fillRect(sx - 14, sy + 2, 28, 8);
      ctx.fillStyle = 'rgba(255, 224, 130, 0.16)';
      ctx.fillRect(sx - 20, sy + 4, 40, 12);
    } else if (prop.kind === 'tree') {
      ctx.fillStyle = '#5c381f';
      ctx.fillRect(sx - 2, sy - 7, 4, 7);
      for (let tier = 0; tier < 3; tier += 1) {
        const w = 18 - tier * 4;
        const ty = sy - 7 - tier * 8;
        ctx.fillStyle = '#185432';
        ctx.fillRect(sx - w / 2, ty - 7, w, 7);
        ctx.fillStyle = '#eaf5ff';
        ctx.fillRect(sx - w / 2, ty - 7, w, 2);
      }
    } else if (prop.kind === 'bench') {
      ctx.fillStyle = '#6b4226';
      ctx.fillRect(sx - 10, sy - 6, 20, 3);
      ctx.fillRect(sx - 10, sy - 2, 20, 2);
      ctx.fillStyle = '#eef7ff';
      ctx.fillRect(sx - 10, sy - 7, 20, 1);
    } else {
      ctx.fillStyle = '#4a3525';
      ctx.fillRect(sx - 1, sy - 16, 2, 16);
      ctx.fillStyle = '#1f3b6d';
      ctx.fillRect(sx - 17, sy - 23, 34, 11);
      ctx.strokeStyle = '#9cb9d6';
      ctx.lineWidth = 1;
      ctx.strokeRect(sx - 17, sy - 23, 34, 11);
      drawPixelText(ctx, prop.kind === 'sign_bakery' ? 'ХЛЕБ>' : '50%', sx, sy - 21, '#ffd84d', 1, null, 'center');
    }
  };

  const drawRealPhoto = (ctx, img, x, y, w, h, opts = {}) => {
    const ready = Boolean(img && img.complete && img.naturalWidth > 0);
    ctx.save();
    if (opts.oval) {
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
      ctx.clip();
    } else {
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
    }

    if (ready) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      if (opts.flipX) {
        ctx.save();
        ctx.translate(x + w, y);
        ctx.scale(-1, 1);
        ctx.drawImage(img, 0, 0, w, h);
        ctx.restore();
      } else {
        ctx.drawImage(img, x, y, w, h);
      }
      ctx.imageSmoothingEnabled = false;
    } else {
      ctx.fillStyle = opts.dead ? '#96a192' : '#ecc4a4';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#101216';
      ctx.fillRect(x + w * 0.3, y + h * 0.36, w * 0.4, Math.max(1, h * 0.1));
      ctx.fillStyle = '#d97a74';
      ctx.fillRect(x + w * 0.34, y + h * 0.62, w * 0.32, Math.max(1, h * 0.14));
    }

    if (opts.dead) {
      ctx.fillStyle = 'rgba(28, 36, 28, 0.5)';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = 'rgba(150, 0, 0, 0.28)';
      ctx.fillRect(x, y, w, h);
    } else if (opts.tint) {
      ctx.fillStyle = opts.tint;
      ctx.fillRect(x, y, w, h);
    }
    ctx.restore();

    if (opts.oval && opts.rimColor) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
      ctx.strokeStyle = opts.rimColor;
      ctx.lineWidth = 0.7;
      ctx.stroke();
      ctx.restore();
    } else if (opts.borderColor) {
      ctx.strokeStyle = opts.borderColor;
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, w, h);
    }
  };

  const drawHUD = (ctx, state, fatherImg) => {
    ctx.fillStyle = '#10192b';
    ctx.fillRect(0, 0, VIEW_W, HUD_H);
    ctx.fillStyle = '#2d456e';
    ctx.fillRect(0, HUD_H - 2, VIEW_W, 2);

    /* Father's reactive real photo portrait */
    const isDead = state.status === 'gameover';
    const isFart = state.father.fartAnimTimer > 0;
    const isKarate = state.father.karateTimer > 0;
    const isHurt = !isDead && (state.father.hurtTimer > 0 || state.father.hp <= 45);
    const borderColor = isDead || isHurt
      ? '#ff4d4d'
      : isFart
        ? '#80ed99'
        : isKarate
          ? '#ff9f1c'
          : state.hasBread
            ? '#ffd84d'
            : '#7999c9';
    const tint = isFart
      ? 'rgba(128, 237, 153, 0.34)'
      : isHurt
        ? 'rgba(255, 64, 64, 0.24)'
        : isKarate
          ? 'rgba(255, 159, 28, 0.2)'
          : null;

    ctx.fillStyle = '#1e2f4f';
    ctx.fillRect(6, 5, 28, 28);
    drawRealPhoto(ctx, fatherImg, 7, 6, 26, 26, {
      dead: isDead,
      tint,
      borderColor: null,
    });
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1;
    ctx.strokeRect(6, 5, 28, 28);
    if (isHurt) {
      ctx.fillStyle = '#61c8ff';
      ctx.fillRect(30, 7, 2, 4);
    } else if (state.hasBread && !isDead) {
      ctx.fillStyle = '#ffd84d';
      ctx.fillRect(8, 7, 2, 2);
      ctx.fillRect(30, 29, 2, 2);
    }

    /* Father HP bar + active status badge */
    const hpRatio = clamp(state.father.hp / state.father.maxHp, 0, 1);
    drawPixelText(ctx, 'ПАПА', 38, 6, '#e2efff', 1);
    ctx.fillStyle = '#1a2336';
    ctx.fillRect(66, 6, 60, 7);
    ctx.fillStyle = hpRatio > 0.5 ? '#2ecc71' : hpRatio > 0.25 ? '#f1c40f' : '#e74c3c';
    ctx.fillRect(67, 7, Math.round(58 * hpRatio), 5);
    drawPixelText(ctx, `${Math.ceil(state.father.hp)}`, 130, 6, '#ffffff', 1);

    if (isKarate) {
      drawPixelText(ctx, 'КАРАТЭ!', 154, 6, '#ff9f1c', 1);
    } else if (state.father.shieldHits > 0) {
      drawPixelText(ctx, `ЩИТ:${state.father.shieldHits}`, 154, 6, '#ff8585', 1);
    } else if (state.son.nearFather) {
      drawPixelText(ctx, 'РЯДОМ', 154, 6, '#8ce99a', 1);
    }

    /* Weapon / Powerup row */
    if (state.son.rocketTimer > 0) {
      drawPixelText(ctx, `РПГ: ${Math.ceil(state.son.rocketTimer)}С!`, 38, 17, '#ff6d00', 1);
    } else if (state.son.insaneTimer > 0) {
      drawPixelText(ctx, `ТУРЦИЯ! ${Math.ceil(state.son.insaneTimer)}С`, 38, 17, '#ff9f1c', 1);
    } else if (state.son.rapidTimer > 0) {
      drawPixelText(ctx, `АК47 Х3: ${Math.ceil(state.son.rapidTimer)}С`, 38, 17, '#ffd84d', 1);
    } else if (state.son.reloadTimer > 0) {
      drawPixelText(ctx, 'ПЕРЕЗАРЯДКА', 38, 17, '#70e1ff', 1);
    } else {
      drawPixelText(ctx, `АК47: ${state.son.ammo}/${AK_MAG_SIZE}`, 38, 17, '#e2efff', 1);
    }
    if (state.son.milkTimer > 0) {
      drawPixelText(ctx, `МОЛОКО ${Math.ceil(state.son.milkTimer)}С`, 132, 17, '#ffffff', 1);
    }

    /* Route progress bar & Mega Fart charge bar */
    const routeX = 38;
    const routeY = 27;
    const routeW = 108;
    const progress = clamp((state.father.x - HOME_X) / (BAKERY_X - HOME_X), 0, 1);
    ctx.fillStyle = '#1d2d47';
    ctx.fillRect(routeX, routeY, routeW, 4);
    ctx.fillStyle = state.hasBread ? '#ffd84d' : '#5ce1ff';
    ctx.fillRect(routeX, routeY, Math.round(routeW * progress), 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(routeX + Math.round(routeW * progress) - 1, routeY - 1, 3, 6);

    const fartRatio = clamp(state.father.fartCharge / FATHER_FART_MAX_CHARGE, 0, 1);
    const fartReady = fartRatio >= 1;
    drawPixelText(ctx, 'ПУК', 152, 26, fartReady ? '#80ed99' : '#94b0d1', 1);
    ctx.fillStyle = '#1a2336';
    ctx.fillRect(173, 27, 40, 5);
    ctx.fillStyle = fartReady && Math.floor(state.elapsed * 8) % 2 === 0 ? '#d8ff7a' : '#80ed99';
    ctx.fillRect(174, 28, Math.round(38 * fartRatio), 3);
    if (fartReady) {
      drawPixelText(ctx, '[F]!', 216, 26, '#80ed99', 1);
    }

    /* Right side: Score, Level, Combo / Headpat readiness / Bread badge */
    const lvl = state.level || 1;
    const statusWord = state.hasBread ? 'ДОМОЙ!' : state.phase === 'at_bakery' ? 'ПОКУПКА' : 'В БУЛОЧНУЮ';
    drawPixelText(ctx, `СЧЕТ: ${state.score}`, VIEW_W - 8, 6, '#ffd84d', 1, '#09101f', 'right');
    drawPixelText(ctx, `УР.${lvl} · ${statusWord}`, VIEW_W - 8, 17, '#d6e7ff', 1, null, 'right');
    if (state.combo > 1) {
      drawPixelText(ctx, `КОМБО Х${state.combo}`, VIEW_W - 8, 27, '#70ff99', 1, null, 'right');
    } else if (state.father.headpatCooldown <= 0 && state.son.rocketTimer <= 0) {
      drawPixelText(ctx, 'ПОГЛАДЬ [E]!', VIEW_W - 8, 27, '#ff9eb5', 1, null, 'right');
    } else if (state.hasBread) {
      drawPixelText(ctx, 'ХЛЕБ С НАМИ!', VIEW_W - 8, 27, '#ffd84d', 1, null, 'right');
    }
  };

  const drawBossBar = (ctx, state) => {
    const boss = state.zombies.find(z => z.kind === 'boss' && z.hp > 0);
    if (!boss) return;
    const barW = 216;
    const barH = 11;
    const bx = Math.round((VIEW_W - barW) / 2);
    const by = HUD_H + 3;
    ctx.fillStyle = '#1d070c';
    ctx.fillRect(bx, by, barW, barH);
    ctx.strokeStyle = '#ff4d4d';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx, by, barW, barH);
    const fillW = Math.max(2, Math.round(((barW - 4) * boss.hp) / Math.max(1, boss.maxHp)));
    ctx.fillStyle = '#d90429';
    ctx.fillRect(bx + 2, by + 2, fillW, barH - 4);
    ctx.fillStyle = '#ff758f';
    ctx.fillRect(bx + 2, by + 2, fillW, 2);
    drawPixelText(ctx, `БОСС: ${Math.ceil(boss.hp)}/${Math.ceil(boss.maxHp)}`, VIEW_W / 2, by + 2, '#ffffff', 1, '#140000', 'center');
  };

  const drawFartClouds = (ctx, fartClouds, camX) => {
    for (const c of fartClouds) {
      const cx = Math.round(c.x - camX);
      if (cx < -28 || cx > VIEW_W + 28) continue;
      const cy = Math.round(c.y);
      const r = Math.max(3, Math.round(c.r));
      const lifeRatio = clamp(c.life / Math.max(0.01, c.maxLife), 0, 1);
      const alpha = clamp(lifeRatio * 1.15, 0.14, 0.9);

      ctx.save();
      ctx.globalAlpha = alpha;

      /* Dark green outer pixel cloud contour */
      ctx.fillStyle = '#2d6a2e';
      ctx.fillRect(cx - r, cy - Math.floor(r * 0.55), r * 2, Math.max(4, Math.round(r * 1.1)));
      ctx.fillRect(cx - Math.floor(r * 0.72), cy - r, Math.round(r * 1.44), Math.round(r * 1.65));
      ctx.fillRect(cx - r - 2, cy - Math.floor(r * 0.35), 3, Math.round(r * 0.75));
      ctx.fillRect(cx + r - 1, cy - Math.floor(r * 0.35), 3, Math.round(r * 0.75));

      /* Chartreuse billow fill + lime highlight puff */
      ctx.fillStyle = '#62b636';
      ctx.fillRect(cx - r + 1, cy - Math.floor(r * 0.55) + 1, Math.max(3, r * 2 - 2), Math.max(3, Math.round(r * 0.9)));
      ctx.fillRect(cx - Math.floor(r * 0.62), cy - r + 1, Math.max(3, Math.round(r * 1.24)), Math.max(4, Math.round(r * 1.4)));
      ctx.fillStyle = '#a7e849';
      ctx.fillRect(cx - Math.floor(r * 0.5), cy - r + 2, Math.max(2, Math.round(r * 0.7)), Math.max(2, Math.round(r * 0.45)));
      ctx.fillStyle = '#d9ed92';
      ctx.fillRect(cx - Math.floor(r * 0.35), cy - r + 2, Math.max(1, Math.floor(r * 0.35)), 2);

      /* Rising wavy comic stink lines (~) */
      ctx.fillStyle = '#b5e48c';
      for (let s = 0; s < 5; s += 1) {
        const wave = Math.round(Math.sin(c.wobble + s * 1.35) * 1.5);
        ctx.fillRect(cx - 2 + wave, cy - r - 2 - s * 2, 1, 2);
        if (c.r >= 7) {
          ctx.fillRect(cx + 3 - wave, cy - r - 3 - s * 2, 1, 2);
        }
      }

      /* Hollow rising gas bubble */
      if (c.hasBubble) {
        const bx = cx + r - 1;
        const by = cy - r - 3;
        ctx.fillStyle = '#80ed99';
        ctx.fillRect(bx, by, 3, 1);
        ctx.fillRect(bx, by + 2, 3, 1);
        ctx.fillRect(bx, by + 1, 1, 1);
        ctx.fillRect(bx + 2, by + 1, 1, 1);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bx, by, 1, 1);
      }

      /* Tiny buzzing pixel flies */
      if (c.hasFly) {
        const flyX = cx + Math.round(Math.cos(c.wobble * 2.2) * (r + 3));
        const flyY = cy - r + Math.round(Math.sin(c.wobble * 3.1) * 3);
        ctx.fillStyle = '#14161a';
        ctx.fillRect(flyX, flyY, 2, 1);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(flyX + (Math.floor(c.wobble * 4) % 2 === 0 ? -1 : 1), flyY - 1, 1, 1);
      }

      ctx.restore();
    }
  };

  const drawCorpses = (ctx, corpses, camX) => {
    for (const c of corpses) {
      const sx = Math.round(c.x - camX);
      if (sx < -34 || sx > VIEW_W + 34) continue;
      const sy = Math.round(c.y);

      /* Persistent crimson blood pool & splatter drops */
      ctx.fillStyle = '#5c0609';
      ctx.fillRect(sx - Math.floor(c.poolW / 2), sy - 2, c.poolW, c.poolH);
      ctx.fillStyle = '#b80f0a';
      ctx.fillRect(sx - Math.floor(c.poolW / 2) + 2, sy - 1, Math.max(4, c.poolW - 4), Math.max(2, c.poolH - 1));
      ctx.fillStyle = '#dc143c';
      for (const sp of c.splatters) {
        ctx.fillRect(Math.round(sx + sp.dx), Math.round(sy + sp.dy), sp.s, sp.s);
      }

      if (c.kind === 'car_zombie') {
        ctx.fillStyle = '#384638';
        ctx.fillRect(sx - 11, sy - 6, 22, 6);
        ctx.fillStyle = '#6c757d';
        ctx.fillRect(sx - 6, sy - 9, 11, 3);
        ctx.fillStyle = '#8ecae6';
        ctx.fillRect(sx - 4, sy - 8, 4, 2);
        ctx.fillStyle = '#14161a';
        ctx.fillRect(sx - 8, sy - 2, 4, 3);
        ctx.fillRect(sx + 4, sy - 2, 4, 3);
        ctx.fillStyle = '#e5383b';
        ctx.fillRect(sx + 2, sy - 7, 5, 3);
        ctx.fillStyle = '#ff6d00';
        ctx.fillRect(sx + (c.facing >= 0 ? 7 : -10), sy - 5, 3, 2);
      } else if (c.kind === 'boss') {
        ctx.fillStyle = '#2d4436';
        ctx.fillRect(sx - 12, sy - 6, 17, 6);
        ctx.fillStyle = '#73b068';
        ctx.fillRect(sx + (c.facing >= 0 ? 5 : -17), sy - 6, 8, 6);
        ctx.fillStyle = '#e5383b';
        ctx.fillRect(sx - 4, sy - 6, 7, 3);
        ctx.fillStyle = '#8d5524';
        ctx.fillRect(sx + (c.facing >= 0 ? -15 : 8), sy - 3, 6, 3);
      } else if (c.messy) {
        ctx.fillStyle = '#3d5c3a';
        ctx.fillRect(sx - 5, sy - 3, 4, 2);
        ctx.fillRect(sx + 2, sy - 2, 4, 2);
        ctx.fillStyle = '#a4161a';
        ctx.fillRect(sx - 2, sy - 3, 5, 3);
      } else if (c.kind === 'snowman') {
        ctx.fillStyle = '#d9ecff';
        ctx.fillRect(sx - 6, sy - 3, 12, 3);
        ctx.fillStyle = '#b80f0a';
        ctx.fillRect(sx - 2, sy - 2, 5, 2);
        ctx.fillStyle = '#707b8a';
        ctx.fillRect(sx + 3, sy - 5, 4, 4);
        ctx.fillStyle = '#ff7b00';
        ctx.fillRect(sx - 5, sy - 3, 2, 1);
      } else {
        const coatColor = c.kind === 'runner'
          ? '#344157'
          : c.kind === 'brute'
            ? '#4c657d'
            : c.kind === 'jumper'
              ? '#7209b7'
              : c.kind === 'spitter'
                ? '#40916c'
                : '#4d5d4e';
        const headColor = c.kind === 'runner' ? '#9ed5e8' : c.kind === 'spitter' ? '#9ef01a' : '#73b068';
        ctx.fillStyle = coatColor;
        ctx.fillRect(sx - 6, sy - 4, 9, 4);
        ctx.fillStyle = headColor;
        ctx.fillRect(sx + (c.facing >= 0 ? 3 : -9), sy - 4, 5, 4);
        ctx.fillStyle = '#e5383b';
        ctx.fillRect(sx - 2, sy - 4, 4, 2);
      }
    }
  };

  const drawFrame = (ctx, state, bestScore, fatherImg = null) => {
    ctx.save();
    const renderScale = ctx.canvas && ctx.canvas.width >= VIEW_W * RENDER_SCALE ? RENDER_SCALE : 1;
    if (renderScale !== 1) {
      ctx.scale(renderScale, renderScale);
    }
    ctx.imageSmoothingEnabled = false;

    if (state.shakeTimer > 0 && !state.reducedMotion) {
      const mag = Math.ceil(state.shakeTimer * 10);
      ctx.translate(Math.round((Math.random() - 0.5) * mag), Math.round((Math.random() - 0.5) * mag));
    }

    const camX = Math.round(state.camX);
    drawBackdrop(ctx, camX, state.elapsed);

    drawHomeBuilding(ctx, Math.round(HOME_X - camX), state.elapsed);
    drawBakeryBuilding(ctx, Math.round(BAKERY_X - camX), state.elapsed);

    for (const p of state.props) {
      drawProp(ctx, p, Math.round(p.x - camX));
    }

    /* Car zombie winter tire ruts & snow footprints */
    for (const tr of state.tireTracks) {
      const tx = Math.round(tr.x - camX);
      if (tx < -12 || tx > VIEW_W + 12) continue;
      const ty = Math.round(tr.y);
      ctx.fillStyle = `rgba(34, 46, 68, ${clamp(tr.life / 6.5, 0.14, 0.52)})`;
      ctx.fillRect(tx - 6, ty - 2, 6, 2);
      ctx.fillRect(tx + 1, ty, 6, 2);
    }

    for (const fp of state.footprints) {
      const fx = Math.round(fp.x - camX);
      if (fx < -4 || fx > VIEW_W + 4) continue;
      ctx.fillStyle = fp.life > 1.5 ? '#b3cee8' : '#cce0f5';
      ctx.fillRect(fx - 2, Math.round(fp.y), 2, 1);
      ctx.fillRect(fx + 1, Math.round(fp.y) + 1, 2, 1);
    }

    /* Persistent bloody corpses stay on the street */
    drawCorpses(ctx, state.corpses, camX);

    /* Comic green stink clouds billow cleanly behind Father & Son */
    if (state.fartClouds && state.fartClouds.length > 0) {
      drawFartClouds(ctx, state.fartClouds, camX);
    }

    /* Y-sorted actors + bonuses */
    const drawables = [];
    for (const b of state.bonuses) {
      drawables.push({
        y: b.y,
        draw: () => {
          const sx = Math.round(b.x - camX);
          if (sx < -16 || sx > VIEW_W + 16) return;
          const by = Math.round(b.y - 12 + Math.sin(b.bob) * 2);
          ctx.fillStyle = 'rgba(20, 32, 56, 0.25)';
          ctx.fillRect(sx - 5, Math.round(b.y), 10, 2);
          drawPixelGrid(ctx, BONUS_GRIDS[b.kind], BONUS_PALETTE, sx - 5, by, 1, false, false);
        },
      });
    }

    for (const z of state.zombies) {
      drawables.push({
        y: z.y,
        draw: () => {
          const sx = Math.round(z.x - camX);
          if (sx < -36 || sx > VIEW_W + 36) return;
          const frames = ZOMBIE_GRIDS[z.kind] || ZOMBIE_GRIDS.walker;
          const frame = frames[Math.floor(z.anim) % frames.length];
          const w = frame[0].length;
          const h = frame.length;
          const jumpOffset = Math.round(z.jumpZ || 0);
          const zy = Math.round(z.y) - jumpOffset;
          const left = sx - Math.floor(w / 2);

          ctx.fillStyle = 'rgba(20, 32, 56, 0.28)';
          ctx.fillRect(left + (jumpOffset > 2 ? 2 : 0), Math.round(z.y) - 1, Math.max(4, w - (jumpOffset > 2 ? 4 : 0)), 3);

          if (z.kind === 'car_zombie') {
            const beamDir = z.facing >= 0 ? 1 : -1;
            const beamOriginX = beamDir > 0 ? left + w : left;
            ctx.fillStyle = 'rgba(255, 243, 176, 0.34)';
            ctx.fillRect(beamOriginX + (beamDir > 0 ? 0 : -14), zy - 7, 14, 4);
            ctx.fillStyle = 'rgba(255, 224, 102, 0.16)';
            ctx.fillRect(beamOriginX + (beamDir > 0 ? 14 : -30), zy - 9, 16, 7);
          }

          drawPixelGrid(
            ctx,
            frame,
            ZOMBIE_PALETTES[z.kind] || ZOMBIE_PALETTES.walker,
            left,
            zy - h,
            1,
            z.facing < 0,
            z.hitFlash > 0,
          );
          if (z.freezeTimer > 0) {
            ctx.fillStyle = 'rgba(92, 225, 255, 0.38)';
            ctx.fillRect(left - 1, zy - h - 1, w + 2, h + 2);
            ctx.fillStyle = '#d9fbff';
            ctx.fillRect(left - 1, zy - h - 1, 3, 1);
          }
          if (z.hp < z.maxHp && z.kind !== 'boss') {
            ctx.fillStyle = '#14161a';
            ctx.fillRect(sx - 6, zy - h - 4, 12, 2);
            ctx.fillStyle = '#ff4d4d';
            ctx.fillRect(sx - 6, zy - h - 4, Math.max(1, Math.round((12 * z.hp) / z.maxHp)), 2);
          }
        },
      });
    }

    /* Small Father: pixel winter body + crisp real photo head */
    if (state.status !== 'gameover' || state.chompTimer < 0.7) {
      drawables.push({
        y: state.father.y,
        draw: () => {
          const fx = Math.round(state.father.x - camX);
          const groundY = Math.round(state.father.y);
          const walkBob = (state.status === 'playing' && state.phase !== 'at_bakery' && Math.floor(state.father.anim) % 2 === 1) ? -1 : 0;
          const crouchOffset = state.father.fartAnimTimer > 0.45 ? 2 : 0;
          const fy = groundY + walkBob + crouchOffset;
          const isKicking = state.father.karateTimer > 0;
          const bodyFrame = isKicking
            ? FATHER_KARATE_BODY
            : FATHER_FRAMES[Math.floor(state.father.anim) % FATHER_FRAMES.length];
          ctx.fillStyle = 'rgba(20, 32, 56, 0.28)';
          ctx.fillRect(fx - 6, groundY - 1, 12, 3);
          const flash = state.father.hurtTimer > 0 && Math.floor(state.father.hurtTimer * 20) % 2 === 0;
          const flipFather = isKicking ? (state.father.karateDir || 1) < 0 : state.father.facing < 0;
          drawPixelGrid(ctx, bodyFrame, FATHER_PALETTE, fx - 7, fy - 11, 1, flipFather, flash);

          drawRealPhoto(ctx, fatherImg, fx - 6.5, fy - 22, 13, 13, {
            oval: true,
            flipX: flipFather,
            tint: state.father.hurtTimer > 0 ? 'rgba(255, 64, 64, 0.26)' : null,
            rimColor: '#14161a',
          });

          if (isKicking) {
            const kDir = state.father.karateDir || 1;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(fx - 5, fy - 19, 10, 2);
            ctx.fillRect(fx - kDir * 7, fy - 19, 2, 1);
            ctx.fillStyle = '#d62828';
            ctx.fillRect(fx + (kDir >= 0 ? 1 : -2), fy - 19, 2, 2);

            const arcX = fx + kDir * 12;
            ctx.fillStyle = '#ff9f1c';
            ctx.fillRect(arcX - 2, fy - 14, 4, 2);
            ctx.fillRect(arcX + kDir * 2, fy - 12, 3, 5);
            ctx.fillRect(arcX - 1, fy - 7, 4, 2);
            ctx.fillStyle = '#fff3b0';
            ctx.fillRect(arcX + kDir * 3, fy - 11, 2, 3);
          }

          if (state.father.headpatTimer > 0) {
            const sxPos = Math.round(state.son.x - camX);
            const syPos = Math.round(state.son.y);
            ctx.strokeStyle = '#ecc4a4';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(fx, fy - 9);
            ctx.lineTo(sxPos, syPos - 18);
            ctx.stroke();

            const bob = Math.round((1 - state.father.headpatTimer / HEADPAT_ANIM) * 8);
            ctx.fillStyle = '#ff4d6d';
            ctx.fillRect(sxPos - 3, syPos - 24 - bob, 2, 2);
            ctx.fillRect(sxPos + 1, syPos - 24 - bob, 2, 2);
            ctx.fillRect(sxPos - 3, syPos - 22 - bob, 6, 2);
            ctx.fillRect(sxPos - 1, syPos - 20 - bob, 2, 2);
          }

          if (state.father.shieldHits > 0) {
            ctx.strokeStyle = '#ff6b6b';
            ctx.lineWidth = 1;
            ctx.strokeRect(fx - 9, fy - 24, 18, 25);
          }
          if (state.hasBread) {
            const bx = fx + (state.father.facing >= 0 ? 4 : -13);
            drawPixelGrid(ctx, BREAD_GRID, BREAD_PALETTE, bx, fy - 9, 1, false, false);
            const steamOffset = Math.floor(state.elapsed * 6) % 2;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(bx + 2, fy - 12 - steamOffset, 1, 2);
            ctx.fillRect(bx + 6, fy - 13 + steamOffset, 1, 2);
          }
        },
      });
    }

    /* Player (Son) + AK-47 / RPG-7 */
    drawables.push({
      y: state.son.y,
      draw: () => {
        const sx = Math.round(state.son.x - camX);
        const sy = Math.round(state.son.y);
        const frame = SON_FRAMES[Math.floor(state.son.anim) % SON_FRAMES.length];
        ctx.fillStyle = 'rgba(20, 32, 56, 0.28)';
        ctx.fillRect(sx - 6, sy - 1, 12, 3);
        if (state.son.insaneTimer > 0) {
          ctx.save();
          ctx.globalAlpha = 0.28;
          drawPixelGrid(ctx, frame, SON_PALETTE, sx - 7 - state.son.facing * 4, sy - 18, 1, state.son.facing < 0, true);
          ctx.globalAlpha = 0.14;
          drawPixelGrid(ctx, frame, SON_PALETTE, sx - 7 - state.son.facing * 8, sy - 18, 1, state.son.facing < 0, true);
          ctx.restore();
          ctx.strokeStyle = Math.floor(state.elapsed * 16) % 2 === 0 ? '#ff6d00' : '#ffd84d';
          ctx.lineWidth = 1;
          ctx.strokeRect(sx - 9, sy - 20, 18, 21);
        }
        drawPixelGrid(ctx, frame, SON_PALETTE, sx - 7, sy - 18, 1, state.son.facing < 0, false);

        /* Rotated RPG-7 (5s headpat) or AK-47 with recoil & reload mag drop */
        const recoilPx = state.son.recoilTimer > 0 ? Math.min(3, Math.ceil(state.son.recoilTimer * 24)) : 0;
        ctx.save();
        ctx.translate(sx, sy - 7);
        ctx.rotate(state.son.aimAngle);
        if (Math.cos(state.son.aimAngle) < 0) ctx.scale(1, -1);
        if (state.son.rocketTimer > 0) {
          drawPixelGrid(ctx, RPG_GRID, RPG_PALETTE, -5 - recoilPx, -3, 1, false, false);
        } else {
          drawPixelGrid(ctx, AK47_GRID, AK47_PALETTE, -2 - recoilPx, -2, 1, false, false);
          if (state.son.reloadTimer > 0.25) {
            const dropY = Math.round((1 - state.son.reloadTimer / AK_RELOAD_TIME) * 8);
            ctx.fillStyle = '#495057';
            ctx.fillRect(3, 1 + dropY, 2, 3);
          }
        }
        if (state.son.muzzleTimer > 0) {
          ctx.fillStyle = state.son.rocketTimer > 0 ? '#ff6d00' : '#fff59d';
          ctx.fillRect(13 - recoilPx, -3, 4, 3);
          ctx.fillStyle = '#ff9800';
          ctx.fillRect(15 - recoilPx, -2, 3, 2);
        }
        ctx.restore();
      },
    });

    drawables.sort((a, b) => a.y - b.y);
    for (const item of drawables) item.draw();

    /* Shell casings, bullets, acid projectiles, rockets, explosions, particles */
    ctx.fillStyle = '#ffd166';
    for (const sh of state.shells) {
      ctx.fillRect(Math.round(sh.x - camX), Math.round(sh.y), 1, 2);
    }

    for (const ep of state.enemyProjectiles) {
      const ex = Math.round(ep.x - camX);
      if (ex < -8 || ex > VIEW_W + 8) continue;
      const ey = Math.round(ep.y);
      ctx.fillStyle = '#2d6a4f';
      ctx.fillRect(ex - 2, ey - 2, 4, 4);
      ctx.fillStyle = '#70e000';
      ctx.fillRect(ex - 1, ey - 1, 3, 3);
      ctx.fillStyle = '#d9ed92';
      ctx.fillRect(ex - 1, ey - 1, 1, 1);
    }

    for (const b of state.bullets) {
      const bx = Math.round(b.x - camX);
      const by = Math.round(b.y);
      if (b.isRocket) {
        const dirX = b.vx >= 0 ? 1 : -1;
        ctx.fillStyle = '#ff6d00';
        ctx.fillRect(bx - dirX * 4, by - 1, 3, 2);
        ctx.fillStyle = '#495057';
        ctx.fillRect(bx - 1, by - 1, 4, 2);
        ctx.fillStyle = '#e63946';
        ctx.fillRect(bx + dirX * 2, by - 1, 2, 2);
      } else {
        ctx.fillStyle = b.isInsane ? '#ff7b00' : '#ffe566';
        ctx.fillRect(bx - 1, by, 3, 1);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bx, by, 1, 1);
      }
    }

    for (const ex of state.explosions) {
      const exX = Math.round(ex.x - camX);
      const exY = Math.round(ex.y);
      const p = 1 - ex.life / ex.maxLife;
      const r = Math.max(4, Math.round(ex.radius * (0.35 + p * 0.75)));
      const a = clamp(1 - p * 0.8, 0.15, 0.9);
      ctx.save();
      ctx.beginPath();
      ctx.arc(exX, exY, r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 109, 0, ${a * 0.45})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(255, 224, 102, ${a})`;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    for (const p of state.particles) {
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x - camX), Math.round(p.y), p.size, p.size);
    }

    /* Speech bubble above Father */
    if (state.father.speechTimer > 0 && state.father.speech && state.status === 'playing') {
      const fx = Math.round(state.father.x - camX);
      const fy = Math.round(state.father.y) - 36;
      const bw = measurePixelText(state.father.speech, 1) + 8;
      const bx = clamp(Math.round(fx - bw / 2), 4, VIEW_W - bw - 4);
      ctx.fillStyle = '#fffdf2';
      ctx.fillRect(bx, fy, bw, 11);
      ctx.strokeStyle = '#14161a';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, fy, bw, 11);
      drawPixelText(ctx, state.father.speech, bx + 4, fy + 2, '#14161a', 1);
    }

    /* Floating score/HP popups */
    for (const pop of state.popups) {
      drawPixelText(ctx, pop.text, Math.round(pop.x - camX), Math.round(pop.y), pop.color, 1, '#10192b', 'center');
    }

    /* Falling snowflakes (contrast-backed over bright snow ground) */
    const snowLimit = state.reducedMotion ? 16 : state.snowflakes.length;
    for (let i = 0; i < snowLimit; i += 1) {
      const sf = state.snowflakes[i];
      const fx = Math.round(sf.x);
      const fy = Math.round(sf.y);
      if (fy >= LANE_TOP) {
        ctx.fillStyle = '#8bb6df';
        ctx.fillRect(fx + sf.size, fy + sf.size, 1, 1);
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(fx, fy, sf.size, sf.size);
    }

    /* Phase banner */
    const bossAlive = state.zombies.some(z => z.kind === 'boss' && z.hp > 0);
    if (state.bannerTimer > 0 && state.bannerText && state.status === 'playing') {
      const bw = measurePixelText(state.bannerText, 1) + 18;
      const bx = Math.round((VIEW_W - bw) / 2);
      const by = HUD_H + (bossAlive ? 17 : 8);
      ctx.fillStyle = '#162447';
      ctx.fillRect(bx, by, bw, 15);
      ctx.strokeStyle = '#ffd84d';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, bw, 15);
      drawPixelText(ctx, state.bannerText, VIEW_W / 2, by + 4, '#ffd84d', 1, '#09101f', 'center');
    }

    drawHUD(ctx, state, fatherImg);
    drawBossBar(ctx, state);

    /* Overlay dialogs */
    if (state.status === 'ready') {
      const selLvl = state.selectedLevel || 1;
      const selCfg = getLevelConfig(selLvl);
      ctx.fillStyle = 'rgba(13, 21, 38, 0.94)';
      ctx.fillRect(32, 42, VIEW_W - 64, 184);
      ctx.strokeStyle = '#7999c9';
      ctx.lineWidth = 2;
      ctx.strokeRect(32, 42, VIEW_W - 64, 184);
      drawRealPhoto(ctx, fatherImg, 44, 54, 48, 48, { borderColor: '#ffd84d' });
      drawPixelText(ctx, 'ПОХОД ЗА ХЛЕБОМ', 102, 54, '#ffd84d', 1, '#09101f');
      drawPixelText(ctx, 'ПРИКРОЙ ПАПУ С АК-47 И РПГ!', 102, 68, '#ffffff', 1);
      drawPixelText(ctx, 'ДОЙДИ ДО БУЛОЧНОЙ И ДОМОЙ', 102, 80, '#b8d7ff', 1);
      drawPixelText(ctx, `РЕКОРД: ${bestScore}`, 102, 94, '#8ce99a', 1);
      drawPixelText(ctx, `1/2/3 - УРОВЕНЬ: ${selLvl} (${selCfg.title})`, 44, 112, '#70e1ff', 1);
      drawPixelText(ctx, 'WASD/СТРЕЛКИ - ИДТИ РЯДОМ', 44, 124, '#e6f2ff', 1);
      drawPixelText(ctx, 'МЫШЬ/ПРОБЕЛ - ОГОНЬ · R - ЗАРЯД', 44, 136, '#e6f2ff', 1);
      drawPixelText(ctx, 'F - МЕГА-ПУК ПАПЫ (100%)', 44, 148, '#80ed99', 1);
      drawPixelText(ctx, 'E ИЛИ ПОДОЙТИ - ПОГЛАДИТЬ -> РПГ', 44, 160, '#ff9eb5', 1);
      drawPixelText(ctx, 'ПАПА САМ БЬЕТ КАРАТЭ ВБЛИЗИ!', 44, 172, '#ffd84d', 1);
      ctx.fillStyle = '#ffd84d';
      ctx.fillRect(88, 192, VIEW_W - 176, 20);
      drawPixelText(ctx, 'НАЖМИ ENTER ИЛИ КЛИКНИ', VIEW_W / 2, 199, '#14161a', 1, null, 'center');
    } else if (state.status === 'paused') {
      ctx.fillStyle = 'rgba(13, 21, 38, 0.82)';
      ctx.fillRect(112, 102, 160, 48);
      ctx.strokeStyle = '#ffd84d';
      ctx.strokeRect(112, 102, 160, 48);
      drawPixelText(ctx, 'ПАУЗА', VIEW_W / 2, 114, '#ffd84d', 2, '#09101f', 'center');
      drawPixelText(ctx, 'P - ПРОДОЛЖИТЬ', VIEW_W / 2, 135, '#ffffff', 1, null, 'center');
    } else if (state.status === 'won') {
      const s = state.victorySummary;
      const lvlNum = s.level || 1;
      const lvlTitle = getLevelConfig(lvlNum).title;
      ctx.fillStyle = 'rgba(13, 28, 22, 0.9)';
      ctx.fillRect(40, 52, VIEW_W - 80, 162);
      ctx.strokeStyle = '#6dff8a';
      ctx.lineWidth = 2;
      ctx.strokeRect(40, 52, VIEW_W - 80, 162);
      drawRealPhoto(ctx, fatherImg, 54, 66, 48, 48, { borderColor: '#ffd84d' });
      drawPixelText(ctx, 'НА БАААЗУ! ПОБЕДА!', 112, 66, '#6dff8a', 1, '#09101f');
      drawPixelText(ctx, `УР.${lvlNum}: ${lvlTitle}!`, 112, 82, '#ffd84d', 1);
      drawPixelText(ctx, `БОНУС ДОСТАВКИ: +${s.deliveryBonus}`, 112, 98, '#ffffff', 1);
      drawPixelText(ctx, `ЗДОРОВЬЕ ПАПЫ: +${s.hpBonus}`, 112, 110, '#ffffff', 1);
      drawPixelText(ctx, `ВСЕГО ОЧКОВ: ${s.totalScore}`, 54, 132, '#ffd84d', 1);
      drawPixelText(ctx, `РЕКОРД: ${bestScore}`, 54, 146, '#8ce99a', 1);
      ctx.fillStyle = '#6dff8a';
      ctx.fillRect(72, 174, VIEW_W - 144, 22);
      drawPixelText(ctx, 'ENTER - СЛЕДУЮЩИЙ УРОВЕНЬ!', VIEW_W / 2, 182, '#10192b', 1, null, 'center');
    } else if (state.status === 'gameover') {
      ctx.fillStyle = 'rgba(34, 10, 14, 0.9)';
      ctx.fillRect(42, 54, VIEW_W - 84, 158);
      ctx.strokeStyle = '#ff4d4d';
      ctx.lineWidth = 2;
      ctx.strokeRect(42, 54, VIEW_W - 84, 158);
      drawRealPhoto(ctx, fatherImg, 56, 68, 48, 48, { dead: true, borderColor: '#ff4d4d' });
      drawPixelText(ctx, 'GAME OVER!', 114, 70, '#ff4d4d', 2, '#140000');
      drawPixelText(ctx, 'ЗОМБИ СЪЕЛИ ПАПУ...', 114, 92, '#ffd6d6', 1);
      drawPixelText(ctx, `СЧЕТ: ${state.score}`, 114, 112, '#ffd84d', 1);
      drawPixelText(ctx, `ЗОМБИ ПОВЕРЖЕНО: ${state.kills}`, 114, 124, '#ffffff', 1);
      drawPixelText(ctx, `РЕКОРД: ${bestScore}`, 114, 138, '#8ce99a', 1);
      ctx.fillStyle = '#ff5c5c';
      ctx.fillRect(82, 174, VIEW_W - 164, 22);
      drawPixelText(ctx, 'ENTER - ПОПРОБОВАТЬ СНОВА', VIEW_W / 2, 182, '#ffffff', 1, null, 'center');
    }

    ctx.restore();
  };

  /* --- Retro Web Audio Synthesizer (zero external assets, CSP safe) --- */
  const createAudio = () => {
    let ctx = null;
    let muted = false;

    const ensure = () => {
      if (muted) return null;
      if (!ctx) {
        const AudioCtor = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
        if (!AudioCtor) return null;
        try {
          ctx = new AudioCtor();
        } catch {
          return null;
        }
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    };

    const tone = (freq, dur, type = 'square', gainVal = 0.06, slideTo = null, delay = 0) => {
      const ac = ensure();
      if (!ac) return;
      try {
        const t0 = ac.currentTime + delay;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t0);
        if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t0 + dur);
        gain.gain.setValueAtTime(gainVal, t0);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(t0);
        osc.stop(t0 + dur);
      } catch {
        /* Ignore browser audio block errors. */
      }
    };

    const playEvent = ev => {
      if (ev === 'shot') tone(170, 0.05, 'sawtooth', 0.045, 70);
      else if (ev === 'hit') tone(260, 0.04, 'triangle', 0.035, 130);
      else if (ev === 'kill') tone(320, 0.09, 'square', 0.05, 95);
      else if (ev === 'karate') {
        tone(420, 0.06, 'triangle', 0.06, 180, 0);
        tone(190, 0.08, 'square', 0.05, 80, 0.04);
      } else if (ev === 'mega_fart') {
        tone(140, 0.34, 'sawtooth', 0.09, 44, 0);
        tone(95, 0.25, 'square', 0.05, 42, 0.08);
      } else if (ev === 'headpat') {
        [523, 659, 784].forEach((f, idx) => tone(f, 0.08, 'triangle', 0.06, null, idx * 0.06));
      } else if (ev === 'insane') {
        [440, 587, 740, 880, 1174].forEach((f, idx) => tone(f, 0.07, 'square', 0.055, null, idx * 0.05));
      } else if (ev === 'rocket_launch') {
        tone(220, 0.14, 'sawtooth', 0.05, 480);
      } else if (ev === 'rocket_boom') {
        tone(110, 0.28, 'sawtooth', 0.08, 42, 0);
        tone(75, 0.22, 'square', 0.06, 40, 0.03);
      } else if (ev === 'pickup') {
        tone(520, 0.07, 'square', 0.05, null, 0);
        tone(780, 0.09, 'square', 0.05, null, 0.06);
      } else if (ev === 'freeze') {
        tone(960, 0.16, 'triangle', 0.06, 440);
      } else if (ev === 'dad_hurt') {
        tone(150, 0.14, 'sawtooth', 0.07, 75);
      } else if (ev === 'bread_bought') {
        [523, 659, 784, 1046].forEach((f, idx) => tone(f, 0.09, 'square', 0.055, null, idx * 0.07));
      } else if (ev === 'boss_spawn') {
        [180, 140, 110].forEach((f, idx) => tone(f, 0.16, 'sawtooth', 0.08, 60, idx * 0.11));
      } else if (ev === 'boss_slam') {
        tone(95, 0.28, 'sawtooth', 0.085, 42, 0);
        tone(65, 0.24, 'square', 0.06, 38, 0.04);
      } else if (ev === 'car_boom') {
        tone(130, 0.24, 'sawtooth', 0.08, 45, 0);
        tone(85, 0.2, 'square', 0.06, 40, 0.05);
      } else if (ev === 'spit') {
        tone(480, 0.09, 'triangle', 0.04, 240);
      } else if (ev === 'won') {
        [523, 659, 784, 1046, 1318].forEach((f, idx) => tone(f, 0.11, 'square', 0.06, null, idx * 0.08));
      } else if (ev === 'gameover') {
        [330, 294, 262, 196].forEach((f, idx) => tone(f, 0.16, 'sawtooth', 0.06, null, idx * 0.12));
      }
    };

    return {
      isMuted: () => muted,
      toggleMute: () => {
        muted = !muted;
        return muted;
      },
      playEvent,
    };
  };

  const readBest = () => {
    try {
      const v = Number(localStorage.getItem(BEST_KEY));
      return Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
    } catch {
      return 0;
    }
  };

  const writeBest = score => {
    try {
      localStorage.setItem(BEST_KEY, String(Math.floor(score)));
    } catch {
      /* Ignore storage restrictions. */
    }
  };

  const mount = (container, api) => {
    const reducedMotion = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    const audio = createAudio();
    let bestScore = readBest();
    let state = createState();
    state.reducedMotion = reducedMotion;

    const keys = new Set();
    let mouseDown = false;
    let pointerCanvas = null;
    let touchActive = false;
    let touchWorldTarget = null;
    let rafId = 0;
    let lastTs = 0;
    let lastStatusText = '';

    const menubar = document.createElement('div');
    menubar.className = 'w95-menubar';
    menubar.setAttribute('role', 'toolbar');
    menubar.setAttribute('aria-label', 'Управление Походом за хлебом');

    const newBtn = document.createElement('button');
    newBtn.type = 'button';
    newBtn.className = 'w95-menu-btn';
    newBtn.textContent = 'Новая игра';

    const pauseBtn = document.createElement('button');
    pauseBtn.type = 'button';
    pauseBtn.className = 'w95-menu-btn';
    pauseBtn.textContent = 'Пауза (P)';

    const muteBtn = document.createElement('button');
    muteBtn.type = 'button';
    muteBtn.className = 'w95-menu-btn';
    muteBtn.textContent = 'Без звука (M)';
    muteBtn.setAttribute('aria-pressed', 'false');

    menubar.append(newBtn, pauseBtn, muteBtn);

    const stageWrap = document.createElement('div');
    stageWrap.className = 'w95-pane bread-stage';

    const canvas = document.createElement('canvas');
    canvas.className = 'bread-canvas';
    canvas.width = VIEW_W * RENDER_SCALE;
    canvas.height = VIEW_H * RENDER_SCALE;
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', 'Поход за хлебом - игровое поле');

    stageWrap.appendChild(canvas);
    container.append(menubar, stageWrap);

    const ctx = canvas.getContext('2d');
    if (ctx) ctx.imageSmoothingEnabled = false;

    let fatherImg = null;
    const fatherPhotoSrc = api.windowEl?.dataset?.fatherPhoto;
    if (fatherPhotoSrc && typeof Image !== 'undefined') {
      const img = new Image();
      img.addEventListener('load', () => {
        fatherImg = img;
        if (ctx) drawFrame(ctx, state, bestScore, fatherImg);
      });
      img.src = fatherPhotoSrc;
    }

    const setStatusIfChanged = text => {
      if (text !== lastStatusText) {
        lastStatusText = text;
        api.setStatus(text);
      }
    };

    const syncButtons = () => {
      pauseBtn.textContent = state.status === 'paused' ? 'Продолжить (P)' : 'Пауза (P)';
      const muted = audio.isMuted();
      muteBtn.textContent = 'Без звука (M)';
      muteBtn.setAttribute('aria-pressed', muted ? 'true' : 'false');
    };

    const clearInputs = () => {
      keys.clear();
      mouseDown = false;
      touchActive = false;
      touchWorldTarget = null;
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const needsLoop = () => state.status === 'playing' || state.status === 'gameover';

    const returnToMenu = () => {
      stopLoop();
      state = createState({ level: 1 });
      state.reducedMotion = reducedMotion;
      state.status = 'ready';
      clearInputs();
      syncButtons();
      if (ctx) drawFrame(ctx, state, bestScore, fatherImg);
      setStatusIfChanged(`Уровень 1 (${getLevelConfig(1).title}) · 1/2/3 - уровень · Enter или клик - старт · Рекорд: ${bestScore}`);
      canvas.focus();
    };

    const startNewGame = () => {
      const startLvl = state.selectedLevel || 1;
      state = createState({ level: startLvl });
      state.reducedMotion = reducedMotion;
      state.status = 'playing';
      clearInputs();
      syncButtons();
      if (ctx) drawFrame(ctx, state, bestScore, fatherImg);
      setStatusIfChanged(`Ур.${startLvl} · Папа ХП: 100 · АК-47: 30/30 · Счёт: 0 · Рекорд: ${bestScore}`);
      ensureLoop();
      canvas.focus();
    };

    const advanceNextTrip = () => {
      state = startNextTrip(state);
      state.reducedMotion = reducedMotion;
      clearInputs();
      syncButtons();
      if (ctx) drawFrame(ctx, state, bestScore, fatherImg);
      ensureLoop();
      canvas.focus();
    };

    const togglePause = () => {
      if (state.status === 'playing') {
        state.status = 'paused';
        stopLoop();
      } else if (state.status === 'paused') {
        state.status = 'playing';
        ensureLoop();
      }
      syncButtons();
      if (ctx) drawFrame(ctx, state, bestScore, fatherImg);
    };

    const buildInput = () => {
      let moveX = 0;
      let moveY = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) moveX -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) moveX += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) moveY -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) moveY += 1;

      if (touchActive && touchWorldTarget) {
        const dx = touchWorldTarget.x - state.son.x;
        const dy = touchWorldTarget.y - state.son.y;
        if (Math.hypot(dx, dy) > 8) {
          moveX = dx;
          moveY = dy;
        }
      }

      let aimAngle = NaN;
      if (pointerCanvas && !touchActive) {
        const sx = state.son.x - state.camX;
        const sy = state.son.y - 7;
        aimAngle = Math.atan2(pointerCanvas.y - sy, pointerCanvas.x - sx);
      }

      const firing = mouseDown || keys.has('Space') || touchActive;
      const reload = keys.has('KeyR');
      const megaFart = keys.has('KeyF');
      const headpat = keys.has('KeyE');
      return { moveX, moveY, aimAngle, firing, reload, megaFart, headpat };
    };

    const tick = ts => {
      if (!api.isVisible() || !needsLoop()) {
        stopLoop();
        return;
      }
      const dt = lastTs ? (ts - lastTs) / 1000 : 0.016;
      lastTs = ts;

      if (state.status === 'playing' || state.status === 'gameover') {
        const input = buildInput();
        stepGame(state, dt, input);
        for (const ev of state.events) {
          audio.playEvent(ev);
          if (ev === 'bread_bought') api.announce('Хлеб куплен, возвращаемся домой');
          if (ev === 'won') api.announce(`Уровень ${state.level} пройден, счёт ${state.score}`);
          if (ev === 'gameover') api.announce(`Игра окончена, счёт ${state.score}`);
        }
        if (state.score > bestScore) {
          bestScore = state.score;
          writeBest(bestScore);
        }

        if (state.status === 'won') {
          setStatusIfChanged(`Победа! Счёт: ${state.score} · Рекорд: ${bestScore} · Enter - следующий уровень`);
        } else if (state.status === 'gameover') {
          setStatusIfChanged(`GAME OVER · Счёт: ${state.score} · Рекорд: ${bestScore} · Enter - заново`);
        } else {
          const distM = Math.max(0, Math.round((state.hasBread ? state.father.x - HOME_X : BAKERY_X - state.father.x) / 12));
          const goal = state.hasBread ? `До дома ${distM}м` : state.phase === 'at_bakery' ? 'Покупаем хлеб...' : `До булочной ${distM}м`;
          const weaponLabel = state.son.rocketTimer > 0
            ? `РПГ: ${Math.ceil(state.son.rocketTimer)}с`
            : `АК-47: ${state.son.ammo}/${AK_MAG_SIZE}`;
          const fartPct = Math.round(state.father.fartCharge);
          const lvl = state.level || 1;
          setStatusIfChanged(`Ур.${lvl} · Папа ХП: ${Math.ceil(state.father.hp)} · ${weaponLabel} · Пук: ${fartPct}% · ${goal} · Счёт: ${state.score}`);
        }
      }

      if (ctx) drawFrame(ctx, state, bestScore, fatherImg);
      if (needsLoop()) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const ensureLoop = () => {
      if (rafId || !api.isVisible() || !needsLoop()) return;
      lastTs = 0;
      rafId = window.requestAnimationFrame(tick);
    };

    const toCanvasCoords = event => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((event.clientX - rect.left) / Math.max(1, rect.width)) * VIEW_W,
        y: ((event.clientY - rect.top) / Math.max(1, rect.height)) * VIEW_H,
      };
    };

    const handleKeyDown = event => {
      if (!api.isActive()) return;
      const code = event.code;
      if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'Space'
      ) {
        event.preventDefault();
      }
      if (code === 'Enter') {
        event.preventDefault();
        if (state.status === 'ready' || state.status === 'gameover') startNewGame();
        else if (state.status === 'won') advanceNextTrip();
        return;
      }
      if (state.status === 'ready' && (code === 'Digit1' || code === 'Digit2' || code === 'Digit3')) {
        event.preventDefault();
        const picked = Number(code.slice(5));
        state.selectedLevel = picked;
        state.level = picked;
        const cfg = getLevelConfig(picked);
        if (ctx) drawFrame(ctx, state, bestScore, fatherImg);
        setStatusIfChanged(`Уровень ${picked} (${cfg.title}) · Нажмите Enter · Рекорд: ${bestScore}`);
        return;
      }
      if (code === 'KeyP') {
        event.preventDefault();
        togglePause();
        return;
      }
      if (code === 'KeyM') {
        event.preventDefault();
        audio.toggleMute();
        syncButtons();
        return;
      }
      keys.add(code);
    };

    const handleKeyUp = event => {
      keys.delete(event.code);
    };

    canvas.addEventListener('pointerdown', event => {
      canvas.focus();
      if (state.status === 'ready' || state.status === 'gameover') {
        startNewGame();
        return;
      }
      if (state.status === 'won') {
        advanceNextTrip();
        return;
      }
      const pt = toCanvasCoords(event);
      if (event.pointerType === 'touch') {
        touchActive = true;
        touchWorldTarget = {
          x: pt.x + state.camX,
          y: clamp(pt.y - 18, LANE_TOP, LANE_BOTTOM),
        };
      } else {
        pointerCanvas = pt;
        if (event.button === 0) mouseDown = true;
      }
      canvas.setPointerCapture?.(event.pointerId);
    });

    canvas.addEventListener('pointermove', event => {
      const pt = toCanvasCoords(event);
      if (event.pointerType === 'touch' && touchActive) {
        touchWorldTarget = {
          x: pt.x + state.camX,
          y: clamp(pt.y - 18, LANE_TOP, LANE_BOTTOM),
        };
      } else if (event.pointerType !== 'touch') {
        pointerCanvas = pt;
      }
    });

    const endPointer = event => {
      if (event.pointerType === 'touch') {
        touchActive = false;
        touchWorldTarget = null;
      } else {
        mouseDown = false;
      }
      if (canvas.hasPointerCapture?.(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
    };

    canvas.addEventListener('pointerup', endPointer);
    canvas.addEventListener('pointercancel', endPointer);

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', clearInputs);

    newBtn.addEventListener('click', returnToMenu);
    pauseBtn.addEventListener('click', togglePause);
    muteBtn.addEventListener('click', () => {
      audio.toggleMute();
      syncButtons();
      canvas.focus();
    });

    api.onVisibilityChange(visible => {
      if (!visible) {
        stopLoop();
        clearInputs();
        if (state.status === 'playing') {
          state.status = 'paused';
          syncButtons();
        }
      } else {
        if (ctx) drawFrame(ctx, state, bestScore, fatherImg);
        ensureLoop();
      }
    });

    api.onClose?.(() => {
      stopLoop();
      clearInputs();
      if (state.status === 'playing') {
        state.status = 'paused';
        syncButtons();
      }
    });

    syncButtons();
    setStatusIfChanged(`Нажмите Enter или кликните · Рекорд: ${bestScore}`);
    if (ctx) drawFrame(ctx, state, bestScore, fatherImg);
  };

  const exportsObj = {
    VIEW_W,
    VIEW_H,
    HUD_H,
    HOME_X,
    BAKERY_X,
    LANE_TOP,
    LANE_BOTTOM,
    FATHER_LANE_Y,
    FATHER_MAX_HP,
    FATHER_SPEED_OUT,
    FATHER_SPEED_RETURN,
    FATHER_HURT_COOLDOWN,
    BAKERY_BUY_DURATION,
    FATHER_KARATE_RANGE,
    FATHER_KARATE_COOLDOWN,
    FATHER_KARATE_DAMAGE,
    FATHER_KARATE_KNOCKBACK,
    FATHER_FART_MAX_CHARGE,
    FATHER_FART_CHARGE_RATE,
    FATHER_FART_RADIUS,
    HEADPAT_RADIUS,
    HEADPAT_KEY_RADIUS,
    HEADPAT_COOLDOWN,
    ROCKET_DURATION,
    ROCKET_FIRE_COOLDOWN,
    ROCKET_SPEED,
    ROCKET_EXPLOSION_RADIUS,
    ROCKET_DAMAGE,
    SON_SPEED,
    SON_LEASH_X,
    SON_CLOSE_RADIUS,
    AK_MAG_SIZE,
    AK_FIRE_COOLDOWN,
    AK_RELOAD_TIME,
    AK_CLOSE_RELOAD_TIME,
    BULLET_SPEED,
    BULLET_DAMAGE,
    RAPID_FIRE_DURATION,
    MILK_DURATION,
    MILK_FIRE_COOLDOWN,
    MILK_BULLET_SPEED,
    TURKEY_INSANE_DURATION,
    TURKEY_SPEED_MULT,
    TURKEY_FIRE_COOLDOWN,
    TURKEY_BULLET_DAMAGE,
    SHIELD_MAX_HITS,
    SHIELD_DURATION,
    FREEZE_DURATION,
    COMBO_WINDOW,
    PIXEL_FONT,
    LEVEL_TITLES,
    ZOMBIE_TYPES,
    ZOMBIE_GRIDS,
    ZOMBIE_PALETTES,
    SON_FRAMES,
    FATHER_FRAMES,
    BONUS_TYPES,
    FATHER_SPEECH_OUT,
    FATHER_SPEECH_RETURN,
    FATHER_SPEECH_HURT,
    getLevelConfig,
    createState,
    startNextTrip,
    spawnBoss,
    spawnZombie,
    fireWeapon,
    reloadWeapon,
    collectBonus,
    stepGame,
    drawFrame,
    mount,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exportsObj;
  } else {
    root.RedlampGames = root.RedlampGames || {};
    root.RedlampGames.breadrun = exportsObj;
  }
})(typeof window !== 'undefined' ? window : globalThis);
