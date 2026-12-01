import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

await import('./assets/winamp.js');
const winamp = globalThis.RedlampGames.winamp;

describe('Winamp engine', () => {
  it('defines both extracted Bibik tracks in playlist order', () => {
    assert.equal(winamp.TRACKS.length, 2);
    assert.deepEqual(
      winamp.TRACKS.map(t => ({ id: t.id, title: t.title, artist: t.artist, src: t.src, cover: t.cover, durationLabel: t.durationLabel })),
      [
        { id: 'zhirchevnya', title: 'Жирчевня', artist: 'Bibik', src: '/music/zhirchevnya.mp3', cover: '/music/zhirchevnya-cover.svg', durationLabel: '3:04' },
        { id: 'melody', title: 'Бомжарня', artist: 'Bibik', src: '/music/melody.mp3', cover: '/music/melody-cover.svg', durationLabel: '0:23' },
      ],
    );
  });

  const clockCases = [
    { name: 'formats zero elapsed time', seconds: 0, remaining: false, duration: 184, want: '00:00' },
    { name: 'formats midpoint elapsed time', seconds: 92, remaining: false, duration: 184, want: '01:32' },
    { name: 'formats full duration elapsed time', seconds: 184, remaining: false, duration: 184, want: '03:04' },
    { name: 'formats remaining time with leading minus', seconds: 92, remaining: true, duration: 184, want: '-01:32' },
    { name: 'formats remaining time for short track', seconds: 11, remaining: true, duration: 23, want: '-00:12' },
    { name: 'clamps negative and NaN values safely', seconds: Number.NaN, remaining: false, duration: 23, want: '00:00' },
    { name: 'handles zero duration in remaining mode', seconds: 5, remaining: true, duration: 0, want: '00:00' },
  ];

  for (const tc of clockCases) {
    it(`formatClock: ${tc.name}`, () => {
      assert.equal(winamp.formatClock(tc.seconds, tc.remaining, tc.duration), tc.want);
    });
  }

  const durationCases = [
    { name: 'formats 184 seconds as 3:04', seconds: 184, want: '3:04' },
    { name: 'formats 23 seconds as 0:23', seconds: 23, want: '0:23' },
    { name: 'formats 207 seconds as 3:27', seconds: 207, want: '3:27' },
    { name: 'clamps NaN to 0:00', seconds: Number.NaN, want: '0:00' },
  ];

  for (const tc of durationCases) {
    it(`formatPlaylistDuration: ${tc.name}`, () => {
      assert.equal(winamp.formatPlaylistDuration(tc.seconds), tc.want);
    });
  }

  const navigationCases = [
    { name: 'next advances from track 0 to track 1', start: 0, repeat: true, shuffle: false, op: 'next', wantIndex: 1 },
    { name: 'next wraps from last track to 0 when repeat is on', start: 1, repeat: true, shuffle: false, op: 'next', wantIndex: 0 },
    { name: 'next returns null at end when repeat is off', start: 1, repeat: false, shuffle: false, op: 'next', wantIndex: null },
    { name: 'next with shuffle picks another track instead of repeating index', start: 0, repeat: false, shuffle: true, op: 'next', wantIndex: 1 },
    { name: 'prev moves from track 1 to track 0', start: 1, repeat: true, shuffle: false, op: 'prev', wantIndex: 0 },
    { name: 'prev wraps from track 0 to last track when repeat is on', start: 0, repeat: true, shuffle: false, op: 'prev', wantIndex: 1 },
    { name: 'prev stays on track 0 when repeat is off', start: 0, repeat: false, shuffle: false, op: 'prev', wantIndex: 0 },
  ];

  for (const tc of navigationCases) {
    it(`deck navigation: ${tc.name}`, () => {
      const deck = winamp.createDeck(winamp.TRACKS);
      deck.select(tc.start);
      if (deck.state.repeat !== tc.repeat) deck.toggleRepeat();
      if (deck.state.shuffle !== tc.shuffle) deck.toggleShuffle();
      const got = tc.op === 'next' ? deck.next(() => 0) : deck.prev();
      if (tc.wantIndex === null) {
        assert.equal(got, null);
      } else {
        assert.equal(deck.state.index, tc.wantIndex);
        assert.equal(got.id, winamp.TRACKS[tc.wantIndex].id);
      }
    });
  }

  const audioControlCases = [
    { name: 'default volume is 0.6 and unmuted', action: () => {}, wantGain: 0.6, wantBalance: 0 },
    { name: 'mute zeroes effective gain while preserving stored volume', action: d => d.toggleMute(), wantGain: 0, wantBalance: 0 },
    { name: 'setting positive volume unmutes and clamps above 1', action: d => { d.toggleMute(); d.setVolume(1.5); }, wantGain: 1, wantBalance: 0 },
    { name: 'setting negative volume clamps to 0', action: d => d.setVolume(-0.4), wantGain: 0, wantBalance: 0 },
    { name: 'balance snaps values near zero to exact center', action: d => d.setBalance(0.04), wantGain: 0.6, wantBalance: 0 },
    { name: 'balance clamps to [-1, 1]', action: d => d.setBalance(-1.8), wantGain: 0.6, wantBalance: -1 },
  ];

  for (const tc of audioControlCases) {
    it(`deck controls: ${tc.name}`, () => {
      const deck = winamp.createDeck(winamp.TRACKS);
      tc.action(deck);
      assert.equal(deck.effectiveGain(), tc.wantGain);
      assert.equal(deck.state.balance, tc.wantBalance);
    });
  }

  it('builds classic numbered Winamp marquee text and toggles UI modes', () => {
    const deck = winamp.createDeck(winamp.TRACKS);
    assert.equal(deck.marqueeText(), '1. Bibik - Жирчевня (3:04)');
    deck.select(1);
    assert.equal(deck.marqueeText(), '2. Bibik - Бомжарня (0:23)');
    assert.equal(deck.state.playlistOpen, true);
    assert.equal(deck.togglePlaylist(), false);
    assert.equal(deck.state.shade, false);
    assert.equal(deck.toggleShade(), true);
    assert.equal(deck.state.remainingTime, false);
    assert.equal(deck.toggleRemainingTime(), true);
  });
});
