import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import vm from 'node:vm';

await import('./assets/snow.js');

const snow = globalThis.RedlampSnow;

function sequenceRng(values) {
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
      assert.equal(snow.flakeCountForArea(tc.width, tc.height), tc.want);
    });
  }

  it('stepField ignores negative or NaN dt and clamps large frame jumps to 50ms', () => {
    const field = snow.createField(800, 600, sequenceRng([0.5]));
    const first = field.flakes[0];
    const startY = first.y;

    snow.stepField(field, -0.5);
    snow.stepField(field, Number.NaN);
    assert.equal(field.elapsed, 0);
    assert.equal(first.y, startY);

    snow.stepField(field, 5.0);
    assert.equal(field.elapsed, 0.05);
    assert.equal(first.y, startY + first.vy * 0.05);
  });

  it('wraps snowflakes horizontally and respawns flakes passing the bottom edge', () => {
    const field = snow.createField(400, 300, sequenceRng([0.2, 0.5, 0.8]));
    field.flakes = [
      { x: 200, y: 304, layer: 1, size: 3, vy: 40, vx: 0, swayAmp: 0, swayFreq: 0, phase: 0, alpha: 0.8, crystal: false },
      { x: -10, y: 120, layer: 0, size: 2, vy: 20, vx: -5, swayAmp: 0, swayFreq: 0, phase: 0, alpha: 0.55, crystal: false },
      { x: 410, y: 120, layer: 0, size: 2, vy: 20, vx: 5, swayAmp: 0, swayFreq: 0, phase: 0, alpha: 0.55, crystal: false },
    ];

    snow.stepField(field, 0.05, sequenceRng([0.5, 0.25, 0.5, 0.5, 0.5, 0.5, 0.5]));

    assert.ok(field.flakes[0].y < 0, 'flake past bottom should respawn above top edge');
    assert.equal(field.flakes[1].x, 402, 'flake exiting left edge should wrap to right');
    assert.equal(field.flakes[2].x, -2, 'flake exiting right edge should wrap to left');
  });

  it('resizeField scales positions proportionally and adjusts flake count', () => {
    const field = snow.createField(400, 300, sequenceRng([0.5]));
    assert.equal(field.flakes.length, 55);
    field.flakes[0].x = 200;
    field.flakes[0].y = 150;

    snow.resizeField(field, 1600, 1200, sequenceRng([0.5]));
    assert.equal(field.flakes.length, 140);
    assert.equal(field.flakes[0].x, 800);
    assert.equal(field.flakes[0].y, 600);

    snow.resizeField(field, 400, 300, sequenceRng([0.5]));
    assert.equal(field.flakes.length, 55);
    assert.equal(field.flakes[0].x, 200);
    assert.equal(field.flakes[0].y, 150);
  });

  it('spawnBurst caps particle count and expires particles over time', () => {
    const field = snow.createField(800, 600, sequenceRng([0.5]));
    snow.spawnBurst(field, 500, 400, 30, sequenceRng([0.5]));
    snow.spawnBurst(field, 500, 400, 30, sequenceRng([0.5]));
    assert.equal(field.bursts.length, 48);

    const initialY = field.bursts[0].y;
    snow.stepField(field, 0.05);
    assert.ok(field.bursts[0].y < initialY, 'burst particle initially launches upward');

    for (let i = 0; i < 40; i += 1) {
      snow.stepField(field, 0.05);
    }
    assert.equal(field.bursts.length, 0, 'all burst particles should expire after 2 seconds');
  });
});

describe('Holiday seasonal default', () => {
  const inlineScript = readFileSync(new URL('./assets/theme-init.js', import.meta.url), 'utf8').trim();
  assert.ok(inlineScript.length > 0, 'assets/theme-init.js must be non-empty');

  const cases = [
    { name: 'December 14 defaults to off', storedHoliday: null, date: new Date(2026, 11, 14, 23, 59), wantHoliday: 'off' },
    { name: 'December 15 defaults to on', storedHoliday: null, date: new Date(2026, 11, 15, 0, 0), wantHoliday: 'on' },
    { name: 'December 26 defaults to on', storedHoliday: null, date: new Date(2026, 11, 26, 12, 0), wantHoliday: 'on' },
    { name: 'December 31 defaults to on', storedHoliday: null, date: new Date(2026, 11, 31, 23, 59), wantHoliday: 'on' },
    { name: 'January 1 defaults to on', storedHoliday: null, date: new Date(2027, 0, 1, 0, 0), wantHoliday: 'on' },
    { name: 'January 15 defaults to on', storedHoliday: null, date: new Date(2027, 0, 15, 23, 59), wantHoliday: 'on' },
    { name: 'January 16 defaults to off', storedHoliday: null, date: new Date(2027, 0, 16, 0, 0), wantHoliday: 'off' },
    { name: 'July 1 defaults to off', storedHoliday: null, date: new Date(2026, 6, 1, 12, 0), wantHoliday: 'off' },
    { name: 'honors explicit on outside season', storedHoliday: 'on', date: new Date(2026, 6, 1, 12, 0), wantHoliday: 'on' },
    { name: 'honors explicit off inside season', storedHoliday: 'off', date: new Date(2026, 11, 26, 12, 0), wantHoliday: 'off' },
    { name: 'invalid stored value falls back to seasonal default', storedHoliday: 'maybe', date: new Date(2026, 6, 1, 12, 0), wantHoliday: 'off' },
    { name: 'falls back to seasonal default when localStorage throws', throws: true, date: new Date(2026, 6, 1, 12, 0), wantHoliday: 'off' },
  ];

  for (const tc of cases) {
    it(`theme-init.js: ${tc.name}`, () => {
      const dataset = {};
      class FixedDate extends Date {
        constructor(...args) {
          super(...(args.length ? args : [tc.date.getTime()]));
        }
      }
      const context = {
        Date: FixedDate,
        document: { documentElement: { dataset } },
        matchMedia: () => ({ matches: true }),
        localStorage: {
          getItem(key) {
            if (tc.throws) throw new Error('blocked');
            if (key === 'redlamp:holiday') return tc.storedHoliday;
            return null;
          },
        },
      };
      vm.runInNewContext(inlineScript, context);
      assert.equal(dataset.theme, 'light');
      assert.equal(dataset.holiday, tc.wantHoliday);
    });
  }
});
