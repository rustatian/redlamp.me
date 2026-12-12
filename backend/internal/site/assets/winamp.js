/* Classic Winamp 2.x audio player for REDLAMP 95.
   Pure engine exported on globalThis.RedlampGames.winamp for unit tests; zero inline HTML styles. */

(() => {
  const TRACKS = [
    {
      id: 'zhirchevnya',
      title: 'Жирчевня',
      artist: 'Bibik',
      durationSec: 184,
      durationLabel: '3:04',
      src: '/music/zhirchevnya.mp3',
      cover: '/music/zhirchevnya-cover.svg',
      bitrate: '128',
      sampleRate: '44',
    },
    {
      id: 'melody',
      title: 'Бомжарня',
      artist: 'Bibik',
      durationSec: 23,
      durationLabel: '0:23',
      src: '/music/melody.mp3',
      cover: '/music/melody-cover.svg',
      bitrate: '128',
      sampleRate: '44',
    },
  ];

  // 16 logarithmically-spaced FFT bin spans for fftSize = 256 (128 frequency bins).
  const SPECTRUM_BANDS = [
    [0, 1], [1, 2], [2, 3], [3, 4],
    [4, 6], [6, 8], [8, 11], [11, 14],
    [14, 18], [18, 23], [23, 29], [29, 36],
    [36, 45], [45, 56], [56, 70], [70, 88],
  ];

  function formatClock(seconds, remainingMode = false, duration = 0) {
    const safeSec = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
    const safeDur = Number.isFinite(duration) && duration > 0 ? Math.floor(duration) : 0;
    if (remainingMode) {
      if (safeDur <= 0) return '00:00';
      const rem = Math.max(0, safeDur - safeSec);
      const mins = String(Math.floor(rem / 60)).padStart(2, '0');
      const secs = String(rem % 60).padStart(2, '0');
      return `-${mins}:${secs}`;
    }
    const mins = String(Math.floor(safeSec / 60)).padStart(2, '0');
    const secs = String(safeSec % 60).padStart(2, '0');
    return `${mins}:${secs}`;
  }

  function formatPlaylistDuration(seconds) {
    const safe = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
    const mins = Math.floor(safe / 60);
    const secs = String(safe % 60).padStart(2, '0');
    return `${mins}:${secs}`;
  }

  function createDeck(tracks = TRACKS) {
    const list = tracks.length ? tracks : TRACKS;
    const state = {
      index: 0,
      status: 'stopped',
      volume: 0.6,
      balance: 0,
      muted: false,
      repeat: true,
      shuffle: false,
      remainingTime: false,
      playlistOpen: true,
      shade: false,
    };

    const current = () => list[state.index];

    const select = idx => {
      const n = list.length;
      if (n === 0) return null;
      const clamped = ((idx % n) + n) % n;
      state.index = clamped;
      return current();
    };

    const next = (randomFn = Math.random) => {
      const n = list.length;
      if (n === 0) return null;
      if (state.shuffle && n > 1) {
        const offset = 1 + Math.floor(Math.max(0, Math.min(0.999999, randomFn())) * (n - 1));
        state.index = (state.index + offset) % n;
        return current();
      }
      if (state.index + 1 < n) {
        state.index += 1;
        return current();
      }
      if (state.repeat) {
        state.index = 0;
        return current();
      }
      return null;
    };

    const prev = () => {
      const n = list.length;
      if (n === 0) return null;
      if (state.index > 0) {
        state.index -= 1;
        return current();
      }
      if (state.repeat) {
        state.index = n - 1;
        return current();
      }
      return current();
    };

    const setVolume = value => {
      const v = Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
      state.volume = v;
      if (v > 0) state.muted = false;
      return state.volume;
    };

    const setBalance = value => {
      const b = Number.isFinite(value) ? Math.max(-1, Math.min(1, value)) : 0;
      state.balance = Math.abs(b) < 0.06 ? 0 : b;
      return state.balance;
    };

    const toggleMute = () => {
      state.muted = !state.muted;
      return state.muted;
    };

    const toggleRepeat = () => {
      state.repeat = !state.repeat;
      return state.repeat;
    };

    const toggleShuffle = () => {
      state.shuffle = !state.shuffle;
      return state.shuffle;
    };

    const toggleRemainingTime = () => {
      state.remainingTime = !state.remainingTime;
      return state.remainingTime;
    };

    const togglePlaylist = () => {
      state.playlistOpen = !state.playlistOpen;
      return state.playlistOpen;
    };

    const toggleShade = () => {
      state.shade = !state.shade;
      return state.shade;
    };

    const effectiveGain = () => (state.muted ? 0 : state.volume);

    const marqueeText = () => {
      const t = current();
      return `${state.index + 1}. ${t.artist} - ${t.title} (${t.durationLabel})`;
    };

    return {
      tracks: list,
      state,
      current,
      select,
      next,
      prev,
      setVolume,
      setBalance,
      toggleMute,
      toggleRepeat,
      toggleShuffle,
      toggleRemainingTime,
      togglePlaylist,
      toggleShade,
      effectiveGain,
      marqueeText,
    };
  }

  function makeEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function makeSpeakerSvg(muted) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 14 14');
    svg.setAttribute('width', '13');
    svg.setAttribute('height', '13');
    svg.setAttribute('aria-hidden', 'true');
    const body = document.createElementNS(ns, 'path');
    body.setAttribute('d', 'M1 5H4L7.5 2V12L4 9H1V5Z');
    body.setAttribute('fill', muted ? '#7b829e' : '#00e846');
    svg.appendChild(body);
    if (muted) {
      const slash = document.createElementNS(ns, 'path');
      slash.setAttribute('d', 'M9.5 4.5L13 9.5M13 4.5L9.5 9.5');
      slash.setAttribute('stroke', '#e83824');
      slash.setAttribute('stroke-width', '1.6');
      slash.setAttribute('stroke-linecap', 'square');
      svg.appendChild(slash);
    } else {
      const wave1 = document.createElementNS(ns, 'path');
      wave1.setAttribute('d', 'M9.5 4.8C10.5 5.8 10.5 8.2 9.5 9.2');
      wave1.setAttribute('fill', 'none');
      wave1.setAttribute('stroke', '#00e846');
      wave1.setAttribute('stroke-width', '1.4');
      const wave2 = document.createElementNS(ns, 'path');
      wave2.setAttribute('d', 'M11.3 3.2C13 5 13 9 11.3 10.8');
      wave2.setAttribute('fill', 'none');
      wave2.setAttribute('stroke', '#00e846');
      wave2.setAttribute('stroke-width', '1.4');
      svg.append(wave1, wave2);
    }
    return svg;
  }

  function mount(container, api) {
    const deck = createDeck(TRACKS);
    const totalDuration = deck.tracks.reduce((sum, t) => sum + t.durationSec, 0);

    const root = makeEl('div', 'wa-root');
    const audio = document.createElement('audio');
    audio.preload = 'none';
    root.appendChild(audio);

    /* --- WindowShade compact strip (shown when data-shade="true") --- */
    const shadeBar = makeEl('div', 'wa-shade-bar');
    const shadeTime = makeEl('span', 'wa-shade-time tabular', '00:00');
    const shadeTitle = makeEl('span', 'wa-shade-title', deck.marqueeText());
    const shadeBtns = makeEl('div', 'wa-shade-btns');
    const mkShadeBtn = (label, glyph, handler) => {
      const b = makeEl('button', 'wa-mini-btn', glyph);
      b.type = 'button';
      b.setAttribute('aria-label', `${label} (компактный режим)`);
      b.title = label;
      b.addEventListener('click', handler);
      return b;
    };
    shadeBar.append(shadeTime, shadeTitle, shadeBtns);
    root.appendChild(shadeBar);

    /* --- Main Winamp 2.x Deck --- */
    const mainBody = makeEl('div', 'wa-main-body');
    const deckBox = makeEl('div', 'wa-deck');

    /* Top LCD + Marquee + Meta + Sliders */
    const topGrid = makeEl('div', 'wa-top-grid');

    /* Left black LCD box: status glyph + big phosphor-green timer + 16-bar FFT spectrum */
    const lcdBox = makeEl('div', 'wa-lcd');
    const lcdTop = makeEl('div', 'wa-lcd-top');
    const statusGlyph = makeEl('span', 'wa-status-glyph', '■');
    statusGlyph.dataset.state = 'stopped';
    statusGlyph.setAttribute('aria-hidden', 'true');

    const timeBtn = makeEl('button', 'wa-time-btn tabular', '00:00');
    timeBtn.type = 'button';
    timeBtn.title = 'Нажмите, чтобы переключить прошедшее / оставшееся время';
    timeBtn.setAttribute('aria-label', 'Время трека');
    lcdTop.append(statusGlyph, timeBtn);

    const visCanvas = document.createElement('canvas');
    visCanvas.className = 'wa-vis';
    visCanvas.width = 112;
    visCanvas.height = 28;
    visCanvas.setAttribute('aria-hidden', 'true');
    lcdBox.append(lcdTop, visCanvas);

    /* Right column: marquee + cover/kbps/stereo + volume/balance/PL */
    const rightCol = makeEl('div', 'wa-right-col');

    const marqueeWrap = makeEl('div', 'wa-marquee');
    const marqueeTextEl = makeEl('span', 'wa-marquee-text', deck.marqueeText());
    marqueeWrap.appendChild(marqueeTextEl);

    const metaRow = makeEl('div', 'wa-meta-row');
    const coverImg = document.createElement('img');
    coverImg.className = 'wa-cover';
    coverImg.width = 24;
    coverImg.height = 24;
    coverImg.alt = '';
    coverImg.src = deck.current().cover;

    const kbpsBadge = makeEl('span', 'wa-lcd-pill tabular', deck.current().bitrate);
    const kbpsUnit = makeEl('span', 'wa-unit', 'kbps');
    const khzBadge = makeEl('span', 'wa-lcd-pill tabular', deck.current().sampleRate);
    const khzUnit = makeEl('span', 'wa-unit', 'kHz');
    const monoTag = makeEl('span', 'wa-channel', 'MONO');
    const stereoTag = makeEl('span', 'wa-channel wa-channel-on', 'STEREO');
    metaRow.append(coverImg, kbpsBadge, kbpsUnit, khzBadge, khzUnit, monoTag, stereoTag);

    const slidersRow = makeEl('div', 'wa-sliders-row');

    const muteBtn = makeEl('button', 'wa-tiny-btn');
    muteBtn.type = 'button';
    muteBtn.setAttribute('aria-label', 'Отключить звук');
    muteBtn.title = 'Звук';
    muteBtn.appendChild(makeSpeakerSvg(false));

    const volInput = document.createElement('input');
    volInput.type = 'range';
    volInput.className = 'wa-slider wa-vol-slider';
    volInput.min = '0';
    volInput.max = '100';
    volInput.value = String(Math.round(deck.state.volume * 100));
    volInput.setAttribute('aria-label', 'Громкость');
    volInput.title = 'Громкость';

    const balInput = document.createElement('input');
    balInput.type = 'range';
    balInput.className = 'wa-slider wa-bal-slider';
    balInput.min = '-100';
    balInput.max = '100';
    balInput.value = '0';
    balInput.setAttribute('aria-label', 'Баланс');
    balInput.title = 'Баланс (Л / П)';

    const plToggleBtn = makeEl('button', 'wa-pill-btn', 'PL');
    plToggleBtn.type = 'button';
    plToggleBtn.setAttribute('aria-label', 'Плейлист');
    plToggleBtn.setAttribute('aria-pressed', 'true');
    plToggleBtn.title = 'Показать или скрыть плейлист';

    slidersRow.append(muteBtn, volInput, balInput, plToggleBtn);
    rightCol.append(marqueeWrap, metaRow, slidersRow);

    topGrid.append(lcdBox, rightCol);

    /* Full-width classic Winamp seek bar */
    const seekRow = makeEl('div', 'wa-seek-row');
    const seekInput = document.createElement('input');
    seekInput.type = 'range';
    seekInput.className = 'wa-seek';
    seekInput.min = '0';
    seekInput.max = '1000';
    seekInput.step = '1';
    seekInput.value = '0';
    seekInput.setAttribute('aria-label', 'Позиция в мелодии');
    seekRow.appendChild(seekInput);

    /* Transport buttons + SHUFFLE / REPEAT LED switches */
    const controlsRow = makeEl('div', 'wa-controls-row');
    const transportGroup = makeEl('div', 'wa-transport');
    const mkTransportBtn = (label, glyph) => {
      const b = makeEl('button', 'wa-tbtn', glyph);
      b.type = 'button';
      b.setAttribute('aria-label', label);
      b.title = label;
      return b;
    };
    const prevBtn = mkTransportBtn('Предыдущий трек', '⏮');
    const playBtn = mkTransportBtn('Воспроизвести', '▶');
    const pauseBtn = mkTransportBtn('Пауза', '❚❚');
    const stopBtn = mkTransportBtn('Стоп', '■');
    const nextBtn = mkTransportBtn('Следующий трек', '⏭');
    transportGroup.append(prevBtn, playBtn, pauseBtn, stopBtn, nextBtn);

    const modeGroup = makeEl('div', 'wa-modes');
    const makeModeSwitch = (label, shortText, initialOn) => {
      const btn = makeEl('button', 'wa-mode-btn');
      btn.type = 'button';
      btn.setAttribute('aria-label', label);
      btn.setAttribute('aria-pressed', initialOn ? 'true' : 'false');
      btn.title = label;
      const led = makeEl('span', 'wa-led');
      led.setAttribute('aria-hidden', 'true');
      const txt = makeEl('span', '', shortText);
      btn.append(led, txt);
      return btn;
    };
    const shuffleBtn = makeModeSwitch('Перемешать', 'SHUFFLE', deck.state.shuffle);
    const repeatBtn = makeModeSwitch('Повтор', 'REPEAT', deck.state.repeat);
    modeGroup.append(shuffleBtn, repeatBtn);

    controlsRow.append(transportGroup, modeGroup);
    deckBox.append(topGrid, seekRow, controlsRow);
    mainBody.appendChild(deckBox);

    /* --- Docked Winamp Playlist Editor --- */
    const playlistPanel = makeEl('div', 'wa-playlist');
    const plHeader = makeEl('div', 'wa-pl-header');
    plHeader.append(
      makeEl('span', 'wa-gold-bar'),
      makeEl('span', 'wa-pl-title', 'WINAMP PLAYLIST'),
      makeEl('span', 'wa-gold-bar'),
    );

    const plList = makeEl('div', 'wa-pl-list');
    plList.setAttribute('role', 'listbox');
    plList.setAttribute('aria-label', 'Плейлист');

    const optionEls = deck.tracks.map((track, idx) => {
      const opt = makeEl('button', 'wa-pl-item');
      opt.type = 'button';
      opt.setAttribute('role', 'option');
      opt.setAttribute('aria-selected', idx === deck.state.index ? 'true' : 'false');
      opt.dataset.trackIndex = String(idx);
      const nameSpan = makeEl('span', 'wa-pl-name', `${idx + 1}. ${track.artist} - ${track.title}`);
      const durSpan = makeEl('span', 'wa-pl-dur tabular', track.durationLabel);
      opt.append(nameSpan, durSpan);
      opt.addEventListener('click', () => {
        void playTrack(idx);
      });
      return opt;
    });
    for (const opt of optionEls) plList.appendChild(opt);

    const plFooter = makeEl('div', 'wa-pl-footer tabular');
    const plTotalEl = makeEl('span', 'wa-pl-meta', `${deck.tracks.length} трека · ${formatPlaylistDuration(totalDuration)}`);
    const plCurrentEl = makeEl('span', 'wa-pl-clock', `0:00 / ${deck.current().durationLabel}`);
    plFooter.append(plTotalEl, plCurrentEl);

    playlistPanel.append(plHeader, plList, plFooter);
    root.append(mainBody, playlistPanel);
    container.appendChild(root);

    /* --- Audio & Web Audio Graph State --- */
    const blobCache = new Map();
    const pendingLoads = new Map();
    let audioGraph = null;
    let requestSeq = 0;
    let seeking = false;
    let loadError = false;
    let rafId = 0;

    const visCtx = visCanvas.getContext('2d');
    const barLevels = new Array(SPECTRUM_BANDS.length).fill(0);
    const barPeaks = new Array(SPECTRUM_BANDS.length).fill(0);
    const barFloors = new Array(SPECTRUM_BANDS.length).fill(1);
    const barCeilings = new Array(SPECTRUM_BANDS.length).fill(0);

    const drawSpectrum = active => {
      if (!visCtx) return;
      const w = visCanvas.width;
      const h = visCanvas.height;
      visCtx.fillStyle = '#000000';
      visCtx.fillRect(0, 0, w, h);

      const barW = 5;
      const gap = 2;
      const brickH = 2;
      const brickStep = 3;
      const maxBricks = Math.floor((h - 2) / brickStep);

      for (let i = 0; i < SPECTRUM_BANDS.length; i++) {
        const x = 1 + i * (barW + gap);
        const level = active ? barLevels[i] : 0;
        const bricks = Math.max(0, Math.round(level * maxBricks));

        // Dim bottom baseline LED when idle
        if (bricks === 0) {
          visCtx.fillStyle = '#0b3818';
          visCtx.fillRect(x, h - brickH - 1, barW, brickH);
        } else {
          for (let b = 0; b < bricks; b++) {
            const ratio = (b + 1) / maxBricks;
            if (ratio > 0.8) visCtx.fillStyle = '#e83824';
            else if (ratio > 0.55) visCtx.fillStyle = '#f2dc24';
            else visCtx.fillStyle = '#00e846';
            const y = h - 1 - (b + 1) * brickStep + 1;
            visCtx.fillRect(x, y, barW, brickH);
          }
        }

        if (active && barPeaks[i] > 0.05) {
          const peakBrick = Math.min(maxBricks - 1, Math.floor(barPeaks[i] * maxBricks));
          const py = h - 1 - (peakBrick + 1) * brickStep + 1;
          visCtx.fillStyle = '#d8ffd8';
          visCtx.fillRect(x, py, barW, brickH);
        }
      }
    };

    drawSpectrum(false);

    const ensureAudioGraph = () => {
      if (audioGraph) return audioGraph;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      const context = new AudioCtx();
      const source = context.createMediaElementSource(audio);
      const analyser = context.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0;
      const gain = context.createGain();
      gain.gain.value = deck.effectiveGain();
      let panner = null;
      if (typeof context.createStereoPanner === 'function') {
        panner = context.createStereoPanner();
        panner.pan.value = deck.state.balance;
        source.connect(analyser).connect(panner).connect(gain).connect(context.destination);
      } else {
        source.connect(analyser).connect(gain).connect(context.destination);
      }
      audioGraph = {
        context,
        analyser,
        gain,
        panner,
        freqData: new Float32Array(analyser.frequencyBinCount),
      };
      return audioGraph;
    };

    const syncAudioNodes = () => {
      const gainVal = deck.effectiveGain();
      audio.muted = deck.state.muted;
      if (audioGraph) {
        audioGraph.gain.gain.value = gainVal;
        if (audioGraph.panner) audioGraph.panner.pan.value = deck.state.balance;
      } else {
        audio.volume = gainVal;
      }
    };

    const isCurrentTrackLoaded = () => audio.dataset.loadedSrc === deck.current().src;

    const effectiveDuration = () => {
      if (isCurrentTrackLoaded() && Number.isFinite(audio.duration) && audio.duration > 0) return audio.duration;
      return deck.current().durationSec;
    };

    const renderTime = () => {
      const loaded = isCurrentTrackLoaded();
      const dur = effectiveDuration();
      const cur = loaded && Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
      const formatted = formatClock(cur, deck.state.remainingTime, dur);
      timeBtn.textContent = formatted;
      shadeTime.textContent = formatted;
      plCurrentEl.textContent = `${formatPlaylistDuration(cur)} / ${formatPlaylistDuration(dur)}`;
      if (!seeking) {
        if (loaded && Number.isFinite(audio.duration) && audio.duration > 0) {
          seekInput.value = String(Math.round((cur / audio.duration) * 1000));
        } else {
          seekInput.value = '0';
        }
      }
    };

    const renderUI = () => {
      const track = deck.current();
      const titleText = loadError ? 'Мелодия не включилась' : deck.marqueeText();
      marqueeTextEl.textContent = titleText;
      marqueeWrap.dataset.playing = deck.state.status === 'playing' && !loadError ? 'true' : 'false';
      shadeTitle.textContent = titleText;
      coverImg.src = track.cover;
      kbpsBadge.textContent = track.bitrate;
      khzBadge.textContent = track.sampleRate;

      statusGlyph.dataset.state = deck.state.status;
      statusGlyph.textContent = deck.state.status === 'playing' ? '▶' : deck.state.status === 'paused' ? '❚❚' : '■';

      playBtn.dataset.active = deck.state.status === 'playing' ? 'true' : 'false';
      pauseBtn.dataset.active = deck.state.status === 'paused' ? 'true' : 'false';

      const isMuted = deck.state.muted || deck.state.volume === 0;
      if (muteBtn.dataset.muted !== String(isMuted)) {
        muteBtn.dataset.muted = String(isMuted);
        muteBtn.replaceChildren(makeSpeakerSvg(isMuted));
      }
      muteBtn.setAttribute('aria-label', deck.state.muted ? 'Включить звук' : 'Отключить звук');
      volInput.value = String(Math.round(deck.state.volume * 100));
      balInput.value = String(Math.round(deck.state.balance * 100));

      shuffleBtn.setAttribute('aria-pressed', deck.state.shuffle ? 'true' : 'false');
      repeatBtn.setAttribute('aria-pressed', deck.state.repeat ? 'true' : 'false');
      plToggleBtn.setAttribute('aria-pressed', deck.state.playlistOpen ? 'true' : 'false');
      playlistPanel.hidden = !deck.state.playlistOpen || deck.state.shade;

      if (api?.windowEl) {
        api.windowEl.dataset.shade = deck.state.shade ? 'true' : 'false';
      }

      for (let i = 0; i < optionEls.length; i++) {
        const selected = i === deck.state.index;
        optionEls[i].setAttribute('aria-selected', selected ? 'true' : 'false');
      }

      renderTime();
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      barLevels.fill(0);
      barPeaks.fill(0);
      drawSpectrum(false);
    };

    const startLoop = () => {
      if (rafId || (api?.isVisible && !api.isVisible())) return;
      const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const tick = () => {
        if (audio.paused || (api?.isVisible && !api.isVisible())) {
          stopLoop();
          return;
        }
        rafId = window.requestAnimationFrame(tick);
        renderTime();
        if (reducedMotion || !audioGraph) {
          drawSpectrum(false);
          return;
        }
        const { analyser, freqData } = audioGraph;
        analyser.getFloatFrequencyData(freqData);
        for (let i = 0; i < SPECTRUM_BANDS.length; i++) {
          const [from, to] = SPECTRUM_BANDS[i];
          let power = 0;
          for (let bin = from; bin < to; bin++) {
            power += 10 ** (freqData[bin] / 10);
          }
          const raw = Math.max(0, Math.min(1, (10 * Math.log10(power / (to - from)) + 90) / 90));
          barCeilings[i] = Math.max(barCeilings[i] * 0.9993, raw);
          barFloors[i] = Math.min(raw, barFloors[i] + (barCeilings[i] - barFloors[i]) * 0.003);
          const norm = Math.max(0, Math.min(1, (raw - barFloors[i]) / Math.max(0.08, barCeilings[i] - barFloors[i])));
          barLevels[i] += (norm - barLevels[i]) * (norm > barLevels[i] ? 0.65 : 0.22);
          barPeaks[i] = Math.max(barLevels[i], barPeaks[i] - 0.015);
        }
        drawSpectrum(true);
      };
      rafId = window.requestAnimationFrame(tick);
    };

    const loadBlobUrl = src => {
      if (blobCache.has(src)) return Promise.resolve(blobCache.get(src));
      if (pendingLoads.has(src)) return pendingLoads.get(src);
      const promise = (async () => {
        // Static assets may omit byte ranges; a blob URL guarantees seeking works everywhere.
        const response = await fetch(src);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const blobUrl = URL.createObjectURL(await response.blob());
        blobCache.set(src, blobUrl);
        return blobUrl;
      })().finally(() => {
        pendingLoads.delete(src);
      });
      pendingLoads.set(src, promise);
      return promise;
    };

    const playTrack = async (index, resumeOnly = false) => {
      const targetIndex = index === undefined ? deck.state.index : index;
      const switching = targetIndex !== deck.state.index;
      deck.select(targetIndex);
      loadError = false;
      const track = deck.current();
      const seq = ++requestSeq;
      renderUI();

      try {
        const blobUrl = await loadBlobUrl(track.src);
        if (seq !== requestSeq) return;

        if (audio.dataset.loadedSrc !== track.src) {
          audio.pause();
          audio.src = blobUrl;
          audio.dataset.loadedSrc = track.src;
          audio.currentTime = 0;
        } else if (!resumeOnly && switching) {
          audio.currentTime = 0;
        }

        const graph = ensureAudioGraph();
        syncAudioNodes();
        if (graph && graph.context.state === 'suspended') {
          await graph.context.resume();
        }
        if (seq !== requestSeq) return;

        await audio.play();
        if (seq !== requestSeq) {
          audio.pause();
          return;
        }
        deck.state.status = 'playing';
        loadError = false;
        renderUI();
        startLoop();
      } catch {
        if (seq !== requestSeq) return;
        audio.pause();
        deck.state.status = 'stopped';
        loadError = true;
        stopLoop();
        renderUI();
      }
    };

    const pausePlayback = () => {
      requestSeq += 1;
      if (deck.state.status === 'playing') {
        audio.pause();
        deck.state.status = 'paused';
        stopLoop();
        renderUI();
      } else if (deck.state.status === 'paused') {
        void playTrack(deck.state.index, true);
      }
    };

    const stopPlayback = () => {
      requestSeq += 1;
      audio.pause();
      if (audio.readyState >= 1) {
        audio.currentTime = 0;
      }
      seekInput.value = '0';
      deck.state.status = 'stopped';
      loadError = false;
      stopLoop();
      renderUI();
    };

    const stepNext = () => {
      const nextTrack = deck.next();
      if (!nextTrack) {
        stopPlayback();
        return;
      }
      if (deck.state.status === 'playing' || deck.state.status === 'paused') {
        void playTrack(deck.state.index);
      } else {
        loadError = false;
        renderUI();
      }
    };

    const stepPrev = () => {
      deck.prev();
      if (deck.state.status === 'playing' || deck.state.status === 'paused') {
        void playTrack(deck.state.index);
      } else {
        loadError = false;
        renderUI();
      }
    };

    /* --- Event wiring --- */
    playBtn.addEventListener('click', () => {
      void playTrack(deck.state.index, deck.state.status === 'paused');
    });
    pauseBtn.addEventListener('click', pausePlayback);
    stopBtn.addEventListener('click', stopPlayback);
    prevBtn.addEventListener('click', stepPrev);
    nextBtn.addEventListener('click', stepNext);

    shadeBtns.append(
      mkShadeBtn('Предыдущий трек', '⏮', stepPrev),
      mkShadeBtn('Воспроизвести', '▶', () => { void playTrack(deck.state.index, deck.state.status === 'paused'); }),
      mkShadeBtn('Пауза', '❚❚', pausePlayback),
      mkShadeBtn('Стоп', '■', stopPlayback),
      mkShadeBtn('Следующий трек', '⏭', stepNext),
    );

    timeBtn.addEventListener('click', () => {
      deck.toggleRemainingTime();
      renderTime();
    });

    muteBtn.addEventListener('click', () => {
      deck.toggleMute();
      syncAudioNodes();
      renderUI();
    });

    volInput.addEventListener('input', () => {
      deck.setVolume(Number(volInput.value) / 100);
      syncAudioNodes();
      renderUI();
    });

    balInput.addEventListener('input', () => {
      deck.setBalance(Number(balInput.value) / 100);
      syncAudioNodes();
      renderUI();
    });

    const applySeek = () => {
      if (!isCurrentTrackLoaded() || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
      audio.currentTime = (Number(seekInput.value) / 1000) * audio.duration;
      renderTime();
    };
    seekInput.addEventListener('pointerdown', () => { seeking = true; });
    seekInput.addEventListener('pointerup', () => { seeking = false; });
    seekInput.addEventListener('pointercancel', () => { seeking = false; });
    seekInput.addEventListener('input', applySeek);
    seekInput.addEventListener('change', applySeek);

    shuffleBtn.addEventListener('click', () => {
      deck.toggleShuffle();
      renderUI();
    });

    repeatBtn.addEventListener('click', () => {
      deck.toggleRepeat();
      renderUI();
    });

    plToggleBtn.addEventListener('click', () => {
      deck.togglePlaylist();
      renderUI();
      api?.fitWindow?.();
    });

    const shadeCtrl = api?.windowEl?.querySelector('[data-winamp-shade]');
    if (shadeCtrl) {
      shadeCtrl.addEventListener('click', () => {
        deck.toggleShade();
        shadeCtrl.setAttribute('aria-pressed', deck.state.shade ? 'true' : 'false');
        renderUI();
        api?.fitWindow?.();
      });
    }

    audio.addEventListener('loadedmetadata', renderTime);
    audio.addEventListener('ended', () => {
      const nextTrack = deck.next();
      if (!nextTrack) {
        stopPlayback();
        return;
      }
      void playTrack(deck.state.index);
    });

    api?.onVisibilityChange?.(visible => {
      if (!visible) {
        stopLoop();
      } else {
        renderUI();
        if (!audio.paused) startLoop();
      }
    });

    api?.onClose?.(() => {
      stopPlayback();
    });

    renderUI();
  }

  globalThis.RedlampGames = globalThis.RedlampGames || {};
  globalThis.RedlampGames.winamp = {
    TRACKS,
    formatClock,
    formatPlaylistDuration,
    createDeck,
    mount,
  };
})();
