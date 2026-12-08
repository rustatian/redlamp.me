/* Поход за хлебом (breadrun.exe) - pixel-art winter escort shooter for REDLAMP 95.
   Zero dependencies, zero HTML inline style attributes (CSP style-src safe). */

(root => {
  const VIEW_W = 384;
  const VIEW_H = 240;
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
  const SHIELD_MAX_HITS = 3;
  const SHIELD_DURATION = 12.0;
  const FREEZE_DURATION = 4.2;
  const COMBO_WINDOW = 3.2;

  const BEST_KEY = 'redlamp-breadrun-best';

  const ZOMBIE_TYPES = {
    walker: {
      label: 'ШАТУН',
      hp: 30,
      speed: 34,
      damage: 12,
      score: 100,
      radius: 10,
      knockback: 18,
      guaranteedDrop: false,
    },
    runner: {
      label: 'БЕГУН',
      hp: 20,
      speed: 58,
      damage: 8,
      score: 150,
      radius: 9,
      knockback: 22,
      guaranteedDrop: false,
    },
    snowman: {
      label: 'СНЕГОВИК',
      hp: 46,
      speed: 40,
      damage: 14,
      score: 200,
      radius: 11,
      knockback: 14,
      guaranteedDrop: false,
    },
    brute: {
      label: 'СУГРОБ',
      hp: 88,
      speed: 26,
      damage: 20,
      score: 300,
      radius: 13,
      knockback: 8,
      guaranteedDrop: true,
    },
  };

  const BONUS_TYPES = {
    tea: { label: 'ЧАЙ +25 ХП', color: '#e85d35' },
    rapid: { label: 'АК-47 Х3', color: '#f7c600' },
    shield: { label: 'ТЁПЛЫЙ ШАРФ', color: '#e63946' },
    freeze: { label: 'МОРОЗ ГРАНАТА', color: '#5ce1ff' },
    bagel: { label: 'БУБЛИК +300', color: '#f4a261' },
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

  /* --- Father HUD Portrait (24x24): modeled on user photo with BREATHE nasal strip & duck lips --- */
  const PORTRAIT_PALETTE = {
    O: '#14161a', /* outline & dark hair */
    B: '#2d241f', /* eyebrows, mustache, chin stubble */
    H: '#4b382e', /* messy hair strands */
    S: '#ecc4a4', /* warm skin */
    D: '#d4a17e', /* skin shadow / nose / cheeks */
    R: '#c28a68', /* deeper contour */
    W: '#ffffff', /* sclera, catchlight, strip text */
    E: '#5c411c', /* hazel eyes */
    N: '#101216', /* black BREATHE nasal strip */
    L: '#d97a74', /* duck-face upper/lower lip */
    P: '#efa19a', /* lip highlight */
    M: '#9c4b47', /* lip crease */
    C: '#61c8ff', /* sweat drop / ice */
    G: '#ffd84d', /* happy bread sparkle */
    Z: '#a8b5a2', /* pale dead tint */
  };

  const PORTRAIT_GRIDS = {
    normal: [
      '..HHH...OOOOOOOOOOOO....',
      '.HH.HH.OSSSSSSSSSSSSO...',
      '.H..H.OSSBBBBSSBBBBSSO..',
      '....HOSSBWWWWSSWWWWBSSO.',
      '....OSSBWWEEWSSWEEWWBSSO',
      '....OSSBWWWEWSSWEWWWBSSO',
      '....ODSSSOOOSSSSOOOSSDO.',
      '...ODSSSSSSNNNNNNSSSSDO.',
      '...ODSSSSNNWNWNWNNSSSDO.',
      '...ODSSSNWNDDDDDNWNSSDO.',
      '...ODSSSNSDDDDDDDSNSSDO.',
      '...ODSSSSDDDDDDDDDSSSDO.',
      '....OSSDBBBBBBBBBBBDSSO.',
      '....OBBSSLPPPPPPPLBBSO..',
      '....OBBSMLLLLLLLLMSBSO..',
      '....OSSBMLPPPPPPPMBSSO..',
      '.....OSSBMMMMMMMMBSSO...',
      '.....OSSDBBSSSSBBDSSO...',
      '......ODDBBBSSBBBDDO....',
      '......ODDBBBBBBBBDOO....',
      '.......OODBBBBBBDOO.....',
      '........OODDDDDDOO......',
      '.........OOOOOOOO.......',
      '........................',
    ],
    hurt: [
      '..HHH...OOOOOOOOOOOO..C.',
      '.HH.HH.OSSSSSSSSSSSSO.C.',
      '.H..H.OSSBBBBSSBBBBSSO..',
      '....HOSSWWWWWWWWWWWWSSO.',
      '....OSSBWWEEWSSWEEWWBSSO',
      '....OSSBWWWEWSSWEWWWBSSO',
      '....ODSSSOOOSSSSOOOSSDO.',
      '...ODSSSSSSNNNNNNSSSSDO.',
      '...ODSSSSNNWNWNWNNSSSDO.',
      '...ODSSSNWNDDDDDNWNSSDO.',
      '...ODSSSNSDDDDDDDSNSSDO.',
      '...ODSSSSDDDDDDDDDSSSDO.',
      '....OSSDBBBBBBBBBBBDSSO.',
      '....OBBSSLPPPPPPLBBBSO..',
      '....OBBSMOOOOOOOOOMSBO..',
      '....OSSBMLPPPPPPPMBSSO..',
      '.....OSSBMMMMMMMMBSSO...',
      '.....OSSDBBSSSSBBDSSO...',
      '......ODDBBBSSBBBDDO....',
      '......ODDBBBBBBBBDOO....',
      '.......OODBBBBBBDOO.....',
      '........OODDDDDDOO......',
      '.........OOOOOOOO.......',
      '........................',
    ],
    bread: [
      'G.HHH...OOOOOOOOOOOO...G',
      '.HH.HH.OSSSSSSSSSSSSO...',
      '.H..H.OSSBBBBSSBBBBSSO..',
      '....HOSSBWWWWSSWWWWBSSO.',
      'G...OSSBWWEEWSSWEEWWBSSG',
      '....OSSBWWWEWSSWEWWWBSSO',
      '....ODSSSOOOSSSSOOOSSDO.',
      '...ODSSSSSSNNNNNNSSSSDO.',
      '...ODSSSSNNWNWNWNNSSSDO.',
      '...ODSSSNWNDDDDDNWNSSDO.',
      '...ODSSSNSDDDDDDDSNSSDO.',
      '...ORRSSDDRRRRRRRDRSSRO.',
      '....ORRSDBBBBBBBBBDSRRO.',
      '....OBBSSLPPPPPPPLBBSO..',
      '....OBBSMLLLLLLLLMSBSO..',
      '....OSSBMLPPPPPPPMBSSO..',
      '.....OSSBMMMMMMMMBSSO...',
      '.....OSSDBBSSSSBBDSSO...',
      '......ODDBBBSSBBBDDO....',
      '......ODDBBBBBBBBDOO....',
      'G......OODBBBBBBDOO....G',
      '........OODDDDDDOO......',
      '.........OOOOOOOO.......',
      '........................',
    ],
    dead: [
      '..HHH...OOOOOOOOOOOO....',
      '.HH.HH.OOZZZZZZZZZZOO...',
      '.H..H.OZZBBBBZZBBBBZZO..',
      '....HOZZZOOZZZZZZOOZZZO.',
      '....OZZBZOZZOZZOZZOZBZZO',
      '....OZZZOOZZOZZOZZOOZZZO',
      '....ODZZZOOZZZZZZOOZZDO.',
      '...ODZZZZZZNNNNNNZZZZDO.',
      '...ODZZZZNNWNWNWNNZZZDO.',
      '...ODZZZNWNDDDDDNWNZZDO.',
      '...ODZZZNSZZZZZZZSNZZDO.',
      '...ODZZZZZZZZZZZZZZZZDO.',
      '....OZZDBBBBBBBBBBBDZZO.',
      '....OBBZZMMMMMMMMMBBZO..',
      '....OBBZMOLLLLLLOMZZZO..',
      '....OZZBMMMMMMMMMMBZZO..',
      '.....OZZBZZZZZZZZBZZO...',
      '.....OZZZBBZZZZBBZZZO...',
      '......ODDBBBZZBBBDDO....',
      '......ODDBBBBBBBBDOO....',
      '.......OODBBBBBBDOO.....',
      '........OODDDDDDOO......',
      '.........OOOOOOOO.......',
      '........................',
    ],
  };

  /* --- Small In-Game Father Sprite (14x17): compact, waddling, duck-lips + nasal strip --- */
  const FATHER_PALETTE = {
    O: '#14161a',
    H: '#4b382e',
    S: '#ecc4a4',
    N: '#101216',
    W: '#ffffff',
    L: '#e57b75',
    B: '#2d241f',
    C: '#d62828', /* red winter scarf */
    J: '#e88435', /* warm orange puffer coat */
    D: '#b55619', /* coat shade */
    P: '#2c3d59', /* winter trousers */
    K: '#3d2817', /* winter boots */
  };

  const FATHER_FRAMES = [
    [
      '...H.OOOOO....',
      '..H.OSSSSSO...',
      '...OSSOSOSS...',
      '...OSSNWNSS...',
      '...OSSLSLSO...',
      '....OBBBBO....',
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
      '...H.OOOOO....',
      '..H.OSSSSSO...',
      '...OSSOSOSS...',
      '...OSSNWNSS...',
      '...OSSLSLSO...',
      '....OBBBBO....',
      '...OCCCCCCCO..',
      '..OJJJJJJCJJO.',
      '..OJJJJJJDJJO.',
      '..OSJJJJDDJSO.',
      '...ODDDDDDDO..',
      '...OPPPOPPPO..',
      '..OKKO...OKKO.',
      '.OKKKO...OKKKO',
      '..............',
      '..............',
    ],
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
      '..OPPO..OPPO..',
      '.OKKKO...OKKO.',
      '.OKKKO...OKKKO',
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

  /* --- 4 Winter Zombie Sprites --- */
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
        '.OOO......OOO.',
        '.OOO......OOO.',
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
        '.ORRRRRRRO...',
        'ORROCCCCCCO..',
        'OR.OZZZZCCCO.',
        '...OZZCCCCO..',
        '...OCCCCCCO..',
        '...OPPPOPPO..',
        '...OPPOOPPO..',
        '..OOO....OOO.',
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
    ],
  };

  /* --- 5 Bonus Item Sprites (11x11) --- */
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
  };

  const FATHER_SPEECH_OUT = [
    'ПОШЛИ ЗА ХЛЕБОМ!',
    'СЫНОК, ПРИКРОЙ!',
    'ОЙ, МОРОЗ!',
    'ДВА БАТОНА НАДО!',
    'НЕ ОТСТАВАЙ!',
  ];

  const FATHER_SPEECH_RETURN = [
    'ХЛЕБ ТЕПЛЫЙ!',
    'БЕЖИМ ДОМОЙ!',
    'НЕ ДАЙ ИМ ХЛЕБ!',
    'ПОЧТИ ДОМА!',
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
    { kind: 'tea', x: 760, y: LANE_TOP + 44, bob: 0.2, ttl: 999 },
    { kind: 'rapid', x: 1380, y: LANE_TOP + 62, bob: 1.4, ttl: 999 },
    { kind: 'shield', x: 1890, y: LANE_TOP + 38, bob: 2.3, ttl: 999 },
  ];

  const createState = ({ trip = 1, score = 0, kills = 0, rng = Math.random } = {}) => ({
    status: 'ready', /* 'ready' | 'playing' | 'paused' | 'won' | 'gameover' */
    phase: 'to_bakery', /* 'to_bakery' | 'at_bakery' | 'return_home' */
    trip,
    score,
    kills,
    hasBread: false,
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
      facing: 1,
      anim: 0,
      speech: trip > 1 ? `ДЕНЬ ${trip}: В БУЛОЧНУЮ!` : 'ПОШЛИ ЗА ХЛЕБОМ!',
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
      rapidTimer: 0,
      muzzleTimer: 0,
      staggerTimer: 0,
      nearFather: true,
      anim: 0,
    },
    zombies: [],
    bullets: [],
    bonuses: createInitialBonuses(),
    particles: [],
    shells: [],
    footprints: [],
    popups: [],
    snowflakes: createSnowflakes(rng),
    props: createStreetProps(),
    spawnTimer: 1.8,
    shakeTimer: 0,
    bannerText: '',
    bannerTimer: 0,
    chompTimer: 0,
    victorySummary: null,
    events: [],
  });

  const startNextTrip = (state, rng = Math.random) => {
    const next = createState({
      trip: (state.trip || 1) + 1,
      score: state.score || 0,
      kills: state.kills || 0,
      rng,
    });
    next.status = 'playing';
    next.bannerText = `ДЕНЬ ${next.trip}: ПОРА ЗА ХЛЕБОМ!`;
    next.bannerTimer = 2.6;
    return next;
  };

  const reloadWeapon = state => {
    if (state.status !== 'playing') return false;
    if (state.son.reloadTimer > 0 || state.son.ammo >= AK_MAG_SIZE) return false;
    state.son.reloadTimer = state.son.nearFather ? AK_CLOSE_RELOAD_TIME : AK_RELOAD_TIME;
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
    if (son.fireCooldown > 0 || son.reloadTimer > 0) return false;

    const angle = Number.isFinite(aimAngle) ? aimAngle : son.aimAngle;
    son.aimAngle = angle;
    son.facing = Math.cos(angle) >= 0 ? 1 : -1;

    const rapid = son.rapidTimer > 0;
    if (!rapid && son.ammo <= 0) {
      reloadWeapon(state);
      return false;
    }

    const offsets = rapid ? [-0.14, 0, 0.14] : [0];
    const muzzleDist = 11;
    const ox = son.x + Math.cos(angle) * muzzleDist;
    const oy = son.y - 6 + Math.sin(angle) * muzzleDist;

    for (const off of offsets) {
      const shotAngle = angle + off;
      state.bullets.push({
        x: ox,
        y: oy,
        vx: Math.cos(shotAngle) * BULLET_SPEED,
        vy: Math.sin(shotAngle) * BULLET_SPEED,
        life: 1.25,
      });
    }

    son.muzzleTimer = 0.06;
    if (rapid) {
      son.fireCooldown = 0.085;
    } else {
      son.ammo -= 1;
      son.fireCooldown = AK_FIRE_COOLDOWN;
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

  const addSnowBurst = (state, x, y, color, count = 6, rng = Math.random) => {
    for (let i = 0; i < count; i += 1) {
      const a = rng() * Math.PI * 2;
      const spd = 22 + rng() * 48;
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 14,
        color,
        size: i % 2 === 0 ? 2 : 1,
        life: 0.3 + rng() * 0.25,
      });
    }
    if (state.particles.length > 80) {
      state.particles.splice(0, state.particles.length - 80);
    }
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
      father.speech = 'ОЙ, ГОРЯЧО И ВКУСНО!';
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
      father.speech = 'ТЕПЛЫЙ ШАРФ!';
      father.speechTimer = 2.0;
      addPopup(state, father.x, father.y - 24, 'ЩИТ Х3', '#ff8585');
      state.events.push('pickup');
    } else if (bonus.kind === 'freeze') {
      for (const z of state.zombies) {
        z.freezeTimer = Math.max(z.freezeTimer, FREEZE_DURATION);
        z.hp -= 15;
        z.hitFlash = 0.14;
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
    }

    addSnowBurst(state, bonus.x, bonus.y - 4, BONUS_TYPES[bonus.kind]?.color || '#ffffff', 7, rng);
    return bonus.kind;
  };

  const pickZombieKind = (state, rng) => {
    const r = rng();
    const progress = clamp((state.father.x - HOME_X) / (BAKERY_X - HOME_X), 0, 1);
    const danger = (state.hasBread ? 0.35 : progress * 0.25) + (state.trip - 1) * 0.12;
    if (r < 0.45 - Math.min(0.2, danger * 0.35)) return 'walker';
    if (r < 0.72) return 'runner';
    if (r < 0.9 - Math.min(0.1, danger * 0.2)) return 'snowman';
    return 'brute';
  };

  const pickBonusKind = rng => {
    const r = rng();
    if (r < 0.28) return 'tea';
    if (r < 0.5) return 'rapid';
    if (r < 0.7) return 'shield';
    if (r < 0.86) return 'freeze';
    return 'bagel';
  };

  const spawnZombie = (state, rng = Math.random) => {
    const cap = 8 + state.trip * 3;
    if (state.zombies.length >= cap) return null;

    const kind = pickZombieKind(state, rng);
    const spec = ZOMBIE_TYPES[kind];
    const forwardBias = state.phase === 'return_home' ? -1 : 1;
    const fromFront = state.phase === 'at_bakery' ? rng() < 0.5 : rng() < 0.74;
    const dirSign = fromFront ? forwardBias : -forwardBias;
    const offset = VIEW_W * 0.58 + 22 + rng() * 48;
    const x = clamp(state.father.x + dirSign * offset, WORLD_MIN_X + 12, WORLD_MAX_X - 12);
    const y = LANE_TOP + 6 + rng() * (LANE_BOTTOM - LANE_TOP - 14);
    const speedScale = 1 + Math.min(0.4, (state.trip - 1) * 0.1) + (state.hasBread ? 0.08 : 0);

    const zombie = {
      kind,
      x,
      y,
      hp: spec.hp + (state.trip - 1) * 6,
      maxHp: spec.hp + (state.trip - 1) * 6,
      speed: spec.speed * speedScale,
      damage: spec.damage,
      score: spec.score,
      radius: spec.radius,
      knockback: spec.knockback,
      guaranteedDrop: spec.guaranteedDrop,
      facing: x >= state.father.x ? -1 : 1,
      anim: rng() * 4,
      hitFlash: 0,
      freezeTimer: 0,
    };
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
    const windMult = (state.hasBread ? 1.55 : 1) * (1 + (state.trip - 1) * 0.15);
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
      p.vy += 85 * dt;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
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

    /* Father timers */
    if (father.hurtTimer > 0) father.hurtTimer = Math.max(0, father.hurtTimer - clampedDt);
    if (father.shieldTimer > 0) {
      father.shieldTimer = Math.max(0, father.shieldTimer - clampedDt);
      if (father.shieldTimer <= 0) father.shieldHits = 0;
    }
    if (father.speechTimer > 0) {
      father.speechTimer = Math.max(0, father.speechTimer - clampedDt);
    } else if (rng() < 0.008) {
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
        life: 0.48,
      });
    }

    /* Son timers and movement */
    if (son.fireCooldown > 0) son.fireCooldown = Math.max(0, son.fireCooldown - clampedDt);
    if (son.muzzleTimer > 0) son.muzzleTimer = Math.max(0, son.muzzleTimer - clampedDt);
    if (son.rapidTimer > 0) son.rapidTimer = Math.max(0, son.rapidTimer - clampedDt);
    if (son.staggerTimer > 0) son.staggerTimer = Math.max(0, son.staggerTimer - clampedDt);
    if (son.reloadTimer > 0) {
      son.reloadTimer = Math.max(0, son.reloadTimer - clampedDt);
      if (son.reloadTimer <= 0) {
        son.ammo = AK_MAG_SIZE;
      }
    }

    const mx = Number(input.moveX) || 0;
    const my = Number(input.moveY) || 0;
    const mLen = Math.hypot(mx, my);
    if (mLen > 0.01) {
      const nx = mx / Math.max(1, mLen);
      const ny = my / Math.max(1, mLen);
      son.x += nx * SON_SPEED * clampedDt;
      son.y += ny * SON_SPEED * 0.85 * clampedDt;
      son.anim += clampedDt * 9;
      if (Math.abs(nx) > 0.15) son.facing = nx > 0 ? 1 : -1;
      if (Math.floor(son.anim * 2) !== Math.floor((son.anim - clampedDt * 9) * 2)) {
        state.footprints.push({ x: son.x, y: son.y, life: 4.5 });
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
        father.speech = 'ДВА БАТОНА, ПОЖАЛУЙСТА!';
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
        father.speech = 'ХЛЕБ КУПЛЕН! БЕЖИМ ДОМОЙ!';
        father.speechTimer = 3.2;
        state.bannerText = 'ХЛЕБ КУПЛЕН! ДОМОЙ!';
        state.bannerTimer = 2.6;
        addPopup(state, father.x, father.y - 24, '+500 ХЛЕБ! +15 ХП', '#ffd84d');
        state.events.push('bread_bought');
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
        const deliveryBonus = 1000 * state.trip;
        const hpBonus = Math.round(father.hp) * 15;
        state.score += deliveryBonus + hpBonus;
        state.victorySummary = {
          trip: state.trip,
          deliveryBonus,
          hpBonus,
          hpRemaining: Math.round(father.hp),
          totalScore: state.score,
        };
        father.speech = 'ДОМА! ХЛЕБ СПАСЕН!';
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
    son.nearFather = Math.hypot(son.x - father.x, son.y - father.y) <= SON_CLOSE_RADIUS;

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

    /* Update bullets */
    for (let i = state.bullets.length - 1; i >= 0; i -= 1) {
      const b = state.bullets[i];
      b.x += b.vx * clampedDt;
      b.y += b.vy * clampedDt;
      b.life -= clampedDt;
      if (b.life <= 0 || b.x < WORLD_MIN_X || b.x > WORLD_MAX_X) {
        state.bullets.splice(i, 1);
      }
    }

    /* Spawn zombies */
    state.spawnTimer -= clampedDt;
    if (state.spawnTimer <= 0) {
      spawnZombie(state, rng);
      const progress = clamp((father.x - HOME_X) / (BAKERY_X - HOME_X), 0, 1);
      const baseInterval = state.phase === 'at_bakery' ? 0.85 : 1.75;
      state.spawnTimer = Math.max(0.68, baseInterval - state.trip * 0.2 - progress * 0.38) + rng() * 0.45;
    }

    /* Bullet vs Zombie collisions */
    for (let bi = state.bullets.length - 1; bi >= 0; bi -= 1) {
      const b = state.bullets[bi];
      for (const z of state.zombies) {
        if (z.hp <= 0) continue;
        if (Math.abs(b.x - z.x) <= z.radius && Math.abs(b.y - (z.y - 10)) <= z.radius + 3) {
          z.hp -= BULLET_DAMAGE;
          z.hitFlash = 0.09;
          const kbDir = b.vx >= 0 ? 1 : -1;
          z.x = clamp(z.x + kbDir * z.knockback * 0.35, WORLD_MIN_X + 8, WORLD_MAX_X - 8);
          addSnowBurst(state, b.x, b.y, z.kind === 'snowman' ? '#e8f6ff' : '#9ed48a', 4, rng);
          state.bullets.splice(bi, 1);
          state.events.push('hit');
          break;
        }
      }
    }

    /* Resolve zombie deaths, freeze, movement, Son block, and Father bites */
    for (let zi = state.zombies.length - 1; zi >= 0; zi -= 1) {
      const z = state.zombies[zi];
      if (z.hp <= 0) {
        state.kills += 1;
        state.comboTimer = COMBO_WINDOW;
        const pts = z.score * state.combo;
        state.score += pts;
        addPopup(state, z.x, z.y - 20, `+${pts}`, state.combo > 1 ? '#ffd84d' : '#ffffff');
        state.combo = Math.min(5, state.combo + 1);
        addSnowBurst(state, z.x, z.y - 10, '#e8f6ff', 9, rng);
        if (z.guaranteedDrop || rng() < 0.24) {
          state.bonuses.push({
            kind: pickBonusKind(rng),
            x: z.x,
            y: clamp(z.y, LANE_TOP + 6, LANE_BOTTOM - 8),
            bob: rng() * Math.PI * 2,
            ttl: 16,
          });
        }
        state.events.push('kill');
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
      if (distDad > 0.5) {
        z.x += (dx / distDad) * z.speed * clampedDt;
        z.y += (dy / distDad) * z.speed * clampedDt;
        z.facing = dx >= 0 ? 1 : -1;
        z.anim += clampedDt * (z.kind === 'runner' ? 8 : 5);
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
          state.combo = 1;
          state.comboTimer = 0;
          father.speech = 'АЙ! КУСАЮТСЯ!';
          father.speechTimer = 1.6;
          addPopup(state, father.x, father.y - 24, `-${z.damage} ХП`, '#ff5c5c');
          addSnowBurst(state, father.x, father.y - 10, '#ff4d4d', 6, rng);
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

    /* Snow-covered sidewalk & street */
    ctx.fillStyle = '#9cb9d6';
    ctx.fillRect(0, LANE_TOP - 4, VIEW_W, 5);
    ctx.fillStyle = '#e6f2ff';
    ctx.fillRect(0, LANE_TOP, VIEW_W, 56);
    ctx.fillStyle = '#d4e7fa';
    ctx.fillRect(0, LANE_TOP + 56, VIEW_W, 52);

    /* Foreground snowbank */
    ctx.fillStyle = '#c2dbf2';
    ctx.fillRect(0, LANE_BOTTOM + 1, VIEW_W, 4);
    ctx.fillStyle = '#eff7ff';
    ctx.fillRect(0, LANE_BOTTOM + 4, VIEW_W, VIEW_H - (LANE_BOTTOM + 4));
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

  const drawHUD = (ctx, state) => {
    ctx.fillStyle = '#10192b';
    ctx.fillRect(0, 0, VIEW_W, HUD_H);
    ctx.fillStyle = '#2d456e';
    ctx.fillRect(0, HUD_H - 2, VIEW_W, 2);

    /* Father's reactive 24x24 portrait from photo */
    let expr = 'normal';
    if (state.status === 'gameover') expr = 'dead';
    else if (state.father.hurtTimer > 0 || state.father.hp <= 45) expr = 'hurt';
    else if (state.hasBread) expr = 'bread';

    ctx.fillStyle = '#1e2f4f';
    ctx.fillRect(6, 5, 28, 28);
    ctx.strokeStyle = expr === 'hurt' ? '#ff4d4d' : expr === 'bread' ? '#ffd84d' : '#7999c9';
    ctx.lineWidth = 1;
    ctx.strokeRect(6, 5, 28, 28);
    drawPixelGrid(ctx, PORTRAIT_GRIDS[expr], PORTRAIT_PALETTE, 8, 7, 1, false, false);

    /* Father HP bar + shield indicator */
    const hpRatio = clamp(state.father.hp / state.father.maxHp, 0, 1);
    drawPixelText(ctx, 'ПАПА', 38, 6, '#e2efff', 1);
    ctx.fillStyle = '#1a2336';
    ctx.fillRect(68, 6, 68, 7);
    ctx.fillStyle = hpRatio > 0.5 ? '#2ecc71' : hpRatio > 0.25 ? '#f1c40f' : '#e74c3c';
    ctx.fillRect(69, 7, Math.round(66 * hpRatio), 5);
    drawPixelText(ctx, `${Math.ceil(state.father.hp)}`, 140, 6, '#ffffff', 1);

    if (state.father.shieldHits > 0) {
      drawPixelText(ctx, `ЩИТ: ${state.father.shieldHits}`, 166, 6, '#ff8585', 1);
    } else if (state.son.nearFather) {
      drawPixelText(ctx, 'РЯДОМ', 166, 6, '#8ce99a', 1);
    }

    /* AK-47 ammo / reload / rapid indicator */
    if (state.son.rapidTimer > 0) {
      drawPixelText(ctx, `АК47: Х3 ${state.son.rapidTimer.toFixed(0)}С`, 38, 17, '#ffd84d', 1);
    } else if (state.son.reloadTimer > 0) {
      drawPixelText(ctx, 'ПЕРЕЗАРЯДКА...', 38, 17, '#70e1ff', 1);
    } else {
      drawPixelText(ctx, `АК47: ${state.son.ammo}/${AK_MAG_SIZE}`, 38, 17, '#e2efff', 1);
    }

    /* Route progress bar: ДОМ -> БУЛОЧНАЯ -> ДОМ */
    const routeX = 38;
    const routeY = 27;
    const routeW = 148;
    const progress = clamp((state.father.x - HOME_X) / (BAKERY_X - HOME_X), 0, 1);
    ctx.fillStyle = '#1d2d47';
    ctx.fillRect(routeX, routeY, routeW, 4);
    ctx.fillStyle = state.hasBread ? '#ffd84d' : '#5ce1ff';
    ctx.fillRect(routeX, routeY, Math.round(routeW * progress), 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(routeX + Math.round(routeW * progress) - 1, routeY - 1, 3, 6);

    /* Right side: Score, Trip, Bread badge, Combo */
    const statusWord = state.hasBread ? 'ДОМОЙ!' : state.phase === 'at_bakery' ? 'ПОКУПКА' : 'В БУЛОЧНУЮ';
    drawPixelText(ctx, `СЧЕТ: ${state.score}`, VIEW_W - 8, 6, '#ffd84d', 1, '#09101f', 'right');
    drawPixelText(ctx, `ДЕНЬ: ${state.trip} · ${statusWord}`, VIEW_W - 8, 17, '#d6e7ff', 1, null, 'right');
    if (state.combo > 1) {
      drawPixelText(ctx, `КОМБО Х${state.combo}`, VIEW_W - 8, 27, '#70ff99', 1, null, 'right');
    } else if (state.hasBread) {
      drawPixelText(ctx, 'ХЛЕБ С НАМИ!', VIEW_W - 8, 27, '#ffd84d', 1, null, 'right');
    }
  };

  const drawFrame = (ctx, state, bestScore) => {
    ctx.save();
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

    /* Snow footprints */
    for (const fp of state.footprints) {
      const fx = Math.round(fp.x - camX);
      if (fx < -4 || fx > VIEW_W + 4) continue;
      ctx.fillStyle = fp.life > 1.5 ? '#b3cee8' : '#cce0f5';
      ctx.fillRect(fx - 2, Math.round(fp.y), 2, 1);
      ctx.fillRect(fx + 1, Math.round(fp.y) + 1, 2, 1);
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
          if (sx < -24 || sx > VIEW_W + 24) return;
          const frames = ZOMBIE_GRIDS[z.kind];
          const frame = frames[Math.floor(z.anim) % frames.length];
          const w = frame[0].length;
          const h = frame.length;
          ctx.fillStyle = 'rgba(20, 32, 56, 0.28)';
          ctx.fillRect(sx - Math.floor(w / 2), Math.round(z.y) - 1, w, 3);
          drawPixelGrid(
            ctx,
            frame,
            ZOMBIE_PALETTES[z.kind],
            sx - Math.floor(w / 2),
            Math.round(z.y) - h,
            1,
            z.facing < 0,
            z.hitFlash > 0,
          );
          if (z.freezeTimer > 0) {
            ctx.fillStyle = 'rgba(92, 225, 255, 0.38)';
            ctx.fillRect(sx - Math.floor(w / 2) - 1, Math.round(z.y) - h - 1, w + 2, h + 2);
            ctx.fillStyle = '#d9fbff';
            ctx.fillRect(sx - Math.floor(w / 2) - 1, Math.round(z.y) - h - 1, 3, 1);
          }
          if (z.hp < z.maxHp) {
            ctx.fillStyle = '#14161a';
            ctx.fillRect(sx - 6, Math.round(z.y) - h - 4, 12, 2);
            ctx.fillStyle = '#ff4d4d';
            ctx.fillRect(sx - 6, Math.round(z.y) - h - 4, Math.max(1, Math.round((12 * z.hp) / z.maxHp)), 2);
          }
        },
      });
    }

    /* Small Father sprite */
    if (state.status !== 'gameover' || state.chompTimer < 0.7) {
      drawables.push({
        y: state.father.y,
        draw: () => {
          const fx = Math.round(state.father.x - camX);
          const fy = Math.round(state.father.y);
          const frame = FATHER_FRAMES[Math.floor(state.father.anim) % FATHER_FRAMES.length];
          ctx.fillStyle = 'rgba(20, 32, 56, 0.28)';
          ctx.fillRect(fx - 6, fy - 1, 12, 3);
          const flash = state.father.hurtTimer > 0 && Math.floor(state.father.hurtTimer * 20) % 2 === 0;
          drawPixelGrid(ctx, frame, FATHER_PALETTE, fx - 7, fy - 16, 1, state.father.facing < 0, flash);
          if (state.father.shieldHits > 0) {
            ctx.strokeStyle = '#ff6b6b';
            ctx.lineWidth = 1;
            ctx.strokeRect(fx - 9, fy - 18, 18, 19);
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

    /* Player (Son) + AK-47 */
    drawables.push({
      y: state.son.y,
      draw: () => {
        const sx = Math.round(state.son.x - camX);
        const sy = Math.round(state.son.y);
        const frame = SON_FRAMES[Math.floor(state.son.anim) % SON_FRAMES.length];
        ctx.fillStyle = 'rgba(20, 32, 56, 0.28)';
        ctx.fillRect(sx - 6, sy - 1, 12, 3);
        drawPixelGrid(ctx, frame, SON_PALETTE, sx - 7, sy - 18, 1, state.son.facing < 0, false);

        /* Rotated AK-47 */
        ctx.save();
        ctx.translate(sx, sy - 7);
        ctx.rotate(state.son.aimAngle);
        if (Math.cos(state.son.aimAngle) < 0) ctx.scale(1, -1);
        drawPixelGrid(ctx, AK47_GRID, AK47_PALETTE, -2, -2, 1, false, false);
        if (state.son.muzzleTimer > 0) {
          ctx.fillStyle = '#fff59d';
          ctx.fillRect(13, -3, 4, 3);
          ctx.fillStyle = '#ff9800';
          ctx.fillRect(15, -2, 3, 2);
        }
        ctx.restore();
      },
    });

    drawables.sort((a, b) => a.y - b.y);
    for (const item of drawables) item.draw();

    /* Shell casings, bullets, particles */
    ctx.fillStyle = '#ffd166';
    for (const sh of state.shells) {
      ctx.fillRect(Math.round(sh.x - camX), Math.round(sh.y), 1, 2);
    }

    for (const b of state.bullets) {
      const bx = Math.round(b.x - camX);
      const by = Math.round(b.y);
      ctx.fillStyle = '#ffe566';
      ctx.fillRect(bx - 1, by, 3, 1);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx, by, 1, 1);
    }

    for (const p of state.particles) {
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x - camX), Math.round(p.y), p.size, p.size);
    }

    /* Speech bubble above Father */
    if (state.father.speechTimer > 0 && state.father.speech && state.status === 'playing') {
      const fx = Math.round(state.father.x - camX);
      const fy = Math.round(state.father.y) - 29;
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
    if (state.bannerTimer > 0 && state.bannerText && state.status === 'playing') {
      const bw = measurePixelText(state.bannerText, 1) + 18;
      const bx = Math.round((VIEW_W - bw) / 2);
      ctx.fillStyle = '#162447';
      ctx.fillRect(bx, HUD_H + 8, bw, 15);
      ctx.strokeStyle = '#ffd84d';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, HUD_H + 8, bw, 15);
      drawPixelText(ctx, state.bannerText, VIEW_W / 2, HUD_H + 12, '#ffd84d', 1, '#09101f', 'center');
    }

    drawHUD(ctx, state);

    /* Overlay dialogs */
    if (state.status === 'ready') {
      ctx.fillStyle = 'rgba(13, 21, 38, 0.86)';
      ctx.fillRect(36, 52, VIEW_W - 72, 162);
      ctx.strokeStyle = '#7999c9';
      ctx.lineWidth = 2;
      ctx.strokeRect(36, 52, VIEW_W - 72, 162);
      drawPixelGrid(ctx, PORTRAIT_GRIDS.normal, PORTRAIT_PALETTE, 50, 66, 2, false, false);
      drawPixelText(ctx, 'ПОХОД ЗА ХЛЕБОМ', 108, 66, '#ffd84d', 1, '#09101f');
      drawPixelText(ctx, 'ПРИКРОЙ ПАПУ С АК-47!', 108, 82, '#ffffff', 1);
      drawPixelText(ctx, 'ДОЙДИ ДО БУЛОЧНОЙ И ДОМОЙ', 108, 94, '#b8d7ff', 1);
      drawPixelText(ctx, 'WASD/СТРЕЛКИ - ИДТИ РЯДОМ', 54, 124, '#e6f2ff', 1);
      drawPixelText(ctx, 'МЫШЬ/ПРОБЕЛ - СТРЕЛЯТЬ', 54, 136, '#e6f2ff', 1);
      drawPixelText(ctx, 'R - ПЕРЕЗАРЯДКА · P - ПАУЗА', 54, 148, '#e6f2ff', 1);
      drawPixelText(ctx, `РЕКОРД: ${bestScore}`, 54, 164, '#8ce99a', 1);
      ctx.fillStyle = '#ffd84d';
      ctx.fillRect(92, 182, VIEW_W - 184, 20);
      drawPixelText(ctx, 'НАЖМИ ENTER ИЛИ КЛИКНИ', VIEW_W / 2, 189, '#14161a', 1, null, 'center');
    } else if (state.status === 'paused') {
      ctx.fillStyle = 'rgba(13, 21, 38, 0.82)';
      ctx.fillRect(112, 102, 160, 48);
      ctx.strokeStyle = '#ffd84d';
      ctx.strokeRect(112, 102, 160, 48);
      drawPixelText(ctx, 'ПАУЗА', VIEW_W / 2, 114, '#ffd84d', 2, '#09101f', 'center');
      drawPixelText(ctx, 'P - ПРОДОЛЖИТЬ', VIEW_W / 2, 135, '#ffffff', 1, null, 'center');
    } else if (state.status === 'won') {
      const s = state.victorySummary;
      ctx.fillStyle = 'rgba(13, 28, 22, 0.9)';
      ctx.fillRect(42, 54, VIEW_W - 84, 158);
      ctx.strokeStyle = '#6dff8a';
      ctx.lineWidth = 2;
      ctx.strokeRect(42, 54, VIEW_W - 84, 158);
      drawPixelGrid(ctx, PORTRAIT_GRIDS.bread, PORTRAIT_PALETTE, 56, 68, 2, false, false);
      drawPixelText(ctx, 'ХЛЕБ ДОМА! ПОБЕДА!', 114, 68, '#6dff8a', 1, '#09101f');
      drawPixelText(ctx, `ДЕНЬ ${s.trip} ПРОЙДЕН!`, 114, 84, '#ffd84d', 1);
      drawPixelText(ctx, `БОНУС ДОСТАВКИ: +${s.deliveryBonus}`, 114, 100, '#ffffff', 1);
      drawPixelText(ctx, `ЗДОРОВЬЕ ПАПЫ: +${s.hpBonus}`, 114, 112, '#ffffff', 1);
      drawPixelText(ctx, `ВСЕГО ОЧКОВ: ${s.totalScore}`, 58, 134, '#ffd84d', 1);
      drawPixelText(ctx, `РЕКОРД: ${bestScore}`, 58, 148, '#8ce99a', 1);
      ctx.fillStyle = '#6dff8a';
      ctx.fillRect(72, 174, VIEW_W - 144, 22);
      drawPixelText(ctx, 'ENTER - СЛЕДУЮЩИЙ ДЕНЬ!', VIEW_W / 2, 182, '#10192b', 1, null, 'center');
    } else if (state.status === 'gameover') {
      ctx.fillStyle = 'rgba(34, 10, 14, 0.9)';
      ctx.fillRect(46, 56, VIEW_W - 92, 154);
      ctx.strokeStyle = '#ff4d4d';
      ctx.lineWidth = 2;
      ctx.strokeRect(46, 56, VIEW_W - 92, 154);
      drawPixelGrid(ctx, PORTRAIT_GRIDS.dead, PORTRAIT_PALETTE, 58, 70, 2, false, false);
      drawPixelText(ctx, 'GAME OVER!', 116, 72, '#ff4d4d', 2, '#140000');
      drawPixelText(ctx, 'ЗОМБИ СЪЕЛИ ПАПУ...', 116, 94, '#ffd6d6', 1);
      drawPixelText(ctx, `СЧЕТ: ${state.score}`, 116, 114, '#ffd84d', 1);
      drawPixelText(ctx, `ЗОМБИ ПОВЕРЖЕНО: ${state.kills}`, 116, 126, '#ffffff', 1);
      drawPixelText(ctx, `РЕКОРД: ${bestScore}`, 116, 140, '#8ce99a', 1);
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
      else if (ev === 'pickup') {
        tone(520, 0.07, 'square', 0.05, null, 0);
        tone(780, 0.09, 'square', 0.05, null, 0.06);
      } else if (ev === 'freeze') {
        tone(960, 0.16, 'triangle', 0.06, 440);
      } else if (ev === 'dad_hurt') {
        tone(150, 0.14, 'sawtooth', 0.07, 75);
      } else if (ev === 'bread_bought') {
        [523, 659, 784, 1046].forEach((f, idx) => tone(f, 0.09, 'square', 0.055, null, idx * 0.07));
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
    canvas.width = VIEW_W;
    canvas.height = VIEW_H;
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', 'Поход за хлебом - игровое поле');

    stageWrap.appendChild(canvas);
    container.append(menubar, stageWrap);

    const ctx = canvas.getContext('2d');
    if (ctx) ctx.imageSmoothingEnabled = false;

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

    const startNewGame = () => {
      state = createState();
      state.reducedMotion = reducedMotion;
      state.status = 'playing';
      clearInputs();
      syncButtons();
      drawFrame(ctx, state, bestScore);
      setStatusIfChanged(`Папа ХП: 100 · АК-47: 30/30 · Счёт: 0 · Рекорд: ${bestScore}`);
      ensureLoop();
      canvas.focus();
    };

    const advanceNextTrip = () => {
      state = startNextTrip(state);
      state.reducedMotion = reducedMotion;
      clearInputs();
      syncButtons();
      drawFrame(ctx, state, bestScore);
      ensureLoop();
      canvas.focus();
    };

    const togglePause = () => {
      if (state.status === 'playing') state.status = 'paused';
      else if (state.status === 'paused') state.status = 'playing';
      syncButtons();
      drawFrame(ctx, state, bestScore);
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
      return { moveX, moveY, aimAngle, firing, reload };
    };

    const tick = ts => {
      if (!api.isVisible()) {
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
          if (ev === 'won') api.announce(`День ${state.trip} пройден, счёт ${state.score}`);
          if (ev === 'gameover') api.announce(`Игра окончена, счёт ${state.score}`);
        }
        if (state.score > bestScore) {
          bestScore = state.score;
          writeBest(bestScore);
        }

        if (state.status === 'won') {
          setStatusIfChanged(`Победа! Счёт: ${state.score} · Рекорд: ${bestScore} · Enter - следующий день`);
        } else if (state.status === 'gameover') {
          setStatusIfChanged(`GAME OVER · Счёт: ${state.score} · Рекорд: ${bestScore} · Enter - заново`);
        } else {
          const distM = Math.max(0, Math.round((state.hasBread ? state.father.x - HOME_X : BAKERY_X - state.father.x) / 12));
          const goal = state.hasBread ? `До дома ${distM}м` : state.phase === 'at_bakery' ? 'Покупаем хлеб...' : `До булочной ${distM}м`;
          setStatusIfChanged(`Папа ХП: ${Math.ceil(state.father.hp)} · АК-47: ${state.son.ammo}/${AK_MAG_SIZE} · ${goal} · Счёт: ${state.score}`);
        }
      }

      if (ctx) drawFrame(ctx, state, bestScore);
      rafId = window.requestAnimationFrame(tick);
    };

    const ensureLoop = () => {
      if (rafId || !api.isVisible()) return;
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

    newBtn.addEventListener('click', startNewGame);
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
        if (ctx) drawFrame(ctx, state, bestScore);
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
    if (ctx) drawFrame(ctx, state, bestScore);
    ensureLoop();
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
    SHIELD_MAX_HITS,
    SHIELD_DURATION,
    FREEZE_DURATION,
    COMBO_WINDOW,
    PIXEL_FONT,
    ZOMBIE_TYPES,
    BONUS_TYPES,
    createState,
    startNextTrip,
    fireWeapon,
    reloadWeapon,
    collectBonus,
    stepGame,
    mount,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exportsObj;
  } else {
    root.RedlampGames = root.RedlampGames || {};
    root.RedlampGames.breadrun = exportsObj;
  }
})(typeof window !== 'undefined' ? window : globalThis);
