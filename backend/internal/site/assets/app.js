/* REDLAMP 95 desktop shell, window manager, taskbar penalties, and lazy game loader.
   Zero frameworks. Zero HTML inline style attributes (CSP style-src safe). */

(() => {
  const THEME_KEY = 'leetcode:appearance';
  const HOLIDAY_KEY = 'redlamp:holiday';
  const LIGHT_QUERY = '(prefers-color-scheme: light)';
  const MOBILE_BREAKPOINT = 768;
  const TREE_MODES = ['twinkle', 'festive', 'steady'];
  const TREE_MODE_LABELS = {
    twinkle: 'Гирлянда ёлки: мягкое мерцание',
    festive: 'Гирлянда ёлки: праздничный режим',
    steady: 'Гирлянда ёлки: ровный свет',
  };

  const liveStatus = document.getElementById('live-status');
  const announce = msg => {
    if (liveStatus) liveStatus.textContent = msg;
  };

  /* --- Theme toggle synced with /leetcode (matches CSP-pinned bootstrap in <head>) --- */
  const readStoredTheme = () => {
    try {
      const v = localStorage.getItem(THEME_KEY);
      return v === 'light' || v === 'dark' ? v : null;
    } catch {
      return null;
    }
  };

  const syncLeetcodeDataset = (key, value) => {
    for (const frame of document.querySelectorAll('iframe[data-app-iframe]')) {
      try {
        const doc = frame.contentDocument;
        if (doc?.documentElement && frame.getAttribute('src')?.startsWith('/leetcode')) {
          doc.documentElement.dataset[key] = value;
        }
      } catch {
        /* Ignore unloaded or cross-document frames. */
      }
    }
  };

  const applyTheme = theme => {
    document.documentElement.dataset.theme = theme;
    for (const el of document.querySelectorAll('[data-theme-label]')) {
      el.textContent = theme === 'dark' ? 'Тема: Классика 95' : 'Тема: Тёмная 95';
    }
    syncLeetcodeDataset('appearance', theme);
  };

  const toggleTheme = () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      /* Ignore storage write blocks in private mode. */
    }
    announce(next === 'dark' ? 'Включена тёмная тема' : 'Включена светлая тема');
  };

  const readStoredHoliday = () => {
    try {
      return localStorage.getItem(HOLIDAY_KEY) === 'off' ? 'off' : 'on';
    } catch {
      return 'on';
    }
  };

  const applyHoliday = mode => {
    const normalized = mode === 'off' ? 'off' : 'on';
    document.documentElement.dataset.holiday = normalized;
    const isOn = normalized === 'on';
    for (const el of document.querySelectorAll('[data-holiday-label]')) {
      el.textContent = isOn ? 'Новогодний декор: вкл' : 'Новогодний декор: выкл';
    }
    const btn = document.getElementById('tray-holiday-btn');
    if (btn) {
      btn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
      btn.title = isOn ? 'Новогоднее оформление: вкл' : 'Новогоднее оформление: выкл';
    }
    syncLeetcodeDataset('holiday', normalized);
    window.dispatchEvent(new CustomEvent('redlamp:holiday-change', { detail: normalized }));
  };

  const toggleHoliday = () => {
    const next = document.documentElement.dataset.holiday === 'off' ? 'on' : 'off';
    applyHoliday(next);
    try {
      localStorage.setItem(HOLIDAY_KEY, next);
    } catch {
      /* Ignore storage write blocks in private mode. */
    }
    announce(next === 'on' ? 'Новогоднее оформление включено' : 'Новогоднее оформление выключено');
  };

  applyTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
  applyHoliday(readStoredHoliday());

  window.addEventListener('storage', event => {
    if (event.key === THEME_KEY && (event.newValue === 'light' || event.newValue === 'dark')) {
      applyTheme(event.newValue);
    }
    if (event.key === HOLIDAY_KEY && (event.newValue === 'on' || event.newValue === 'off')) {
      applyHoliday(event.newValue);
    }
  });

  if (window.matchMedia) {
    const mq = window.matchMedia(LIGHT_QUERY);
    mq.addEventListener('change', event => {
      if (readStoredTheme() !== null) return;
      applyTheme(event.matches ? 'light' : 'dark');
    });
  }

  /* --- Live local clock --- */
  const timeFmt = new Intl.DateTimeFormat('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const updateClocks = () => {
    const formatted = timeFmt.format(new Date());
    for (const el of document.querySelectorAll('[data-clock]')) {
      el.textContent = formatted;
    }
  };
  updateClocks();
  window.setInterval(updateClocks, 30_000);

  /* --- Start Menu & Submenus --- */
  const startBtn = document.getElementById('start-btn');
  const startMenu = document.getElementById('start-menu');

  const closeSubmenus = () => {
    if (!startMenu) return;
    for (const sub of startMenu.querySelectorAll('.start-submenu')) {
      sub.hidden = true;
    }
    for (const btn of startMenu.querySelectorAll('[data-submenu-toggle]')) {
      btn.setAttribute('aria-expanded', 'false');
    }
  };

  const setStartOpen = open => {
    if (!startBtn || !startMenu) return;
    startMenu.hidden = !open;
    startBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    startBtn.dataset.active = open ? 'true' : 'false';
    if (!open) closeSubmenus();
  };

  if (startBtn && startMenu) {
    startBtn.addEventListener('click', event => {
      event.stopPropagation();
      setStartOpen(startMenu.hidden);
    });

    for (const toggle of startMenu.querySelectorAll('[data-submenu-toggle]')) {
      const subId = toggle.dataset.submenuToggle;
      const sub = subId ? document.getElementById(subId) : null;
      if (!sub) continue;

      const openSub = byHover => {
        for (const sibling of toggle.closest('.start-items, .start-submenu')?.querySelectorAll(':scope > .start-submenu-wrap > .start-submenu') || []) {
          if (sibling !== sub) {
            sibling.hidden = true;
            delete sibling.dataset.hoverOpened;
          }
        }
        sub.hidden = false;
        if (byHover) {
          sub.dataset.hoverOpened = 'true';
        } else {
          delete sub.dataset.hoverOpened;
        }
        toggle.setAttribute('aria-expanded', 'true');
      };

      toggle.addEventListener('click', event => {
        event.stopPropagation();
        if (sub.hidden || sub.dataset.hoverOpened === 'true') {
          openSub(false);
        } else {
          sub.hidden = true;
          toggle.setAttribute('aria-expanded', 'false');
        }
      });

      const wrap = toggle.closest('.start-submenu-wrap');
      if (wrap) {
        wrap.addEventListener('mouseenter', () => {
          if (sub.hidden) openSub(true);
        });
        wrap.addEventListener('mouseleave', () => {
          sub.hidden = true;
          delete sub.dataset.hoverOpened;
          toggle.setAttribute('aria-expanded', 'false');
        });
      }
    }

    document.addEventListener('click', event => {
      if (!startMenu.hidden && !startMenu.contains(event.target) && event.target !== startBtn) {
        setStartOpen(false);
      }
    });

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !startMenu.hidden) {
        setStartOpen(false);
        startBtn.focus();
      }
    });
  }

  /* --- Desktop Window Manager (skipped on standalone 404 page) --- */
  const desktop = document.getElementById('desktop');
  const windowLayer = document.getElementById('window-layer');
  const taskbarTasks = document.getElementById('taskbar-tasks');

  if (!desktop || !windowLayer) {
    document.addEventListener('click', event => {
      const trigger = event.target.closest('[data-action]');
      if (!trigger) return;
      if (trigger.dataset.action === 'toggle-theme') toggleTheme();
      else if (trigger.dataset.action === 'toggle-holiday') toggleHoliday();
    });
    return;
  }

  /* --- Taskbar Penalties --- */
  const penaltiesBtn = document.getElementById('taskbar-penalties');
  const penaltiesText = document.getElementById('taskbar-penalties-text');
  const penaltiesLateEl = document.getElementById('penalties-late');
  const penaltiesMissedEl = document.getElementById('penalties-missed');
  const penaltiesTotalEl = document.getElementById('penalties-total-xp');
  const penaltiesNoteEl = document.getElementById('penalties-note');

  const renderPenalties = data => {
    const late = Number(data.late) || 0;
    const missed = Number(data.missed) || 0;
    const totalXP = late * 15 + missed * 5;
    const hasPenalty = late > 0 || missed > 0;

    if (penaltiesBtn) {
      penaltiesBtn.dataset.state = hasPenalty ? 'warn' : 'ok';
      penaltiesBtn.title = hasPenalty
        ? `Просрочено заданий: ${late} (−${late * 15} XP) · Дней без алгоритмов: ${missed} (−${missed * 5} XP). Нажмите для подробностей.`
        : 'Штрафов нет. Нажмите для подробностей.';
    }
    if (penaltiesText) {
      penaltiesText.textContent = hasPenalty
        ? `Штрафы: ДЗ ${late} · Дни ${missed}`
        : 'Штрафы: 0';
    }
    if (penaltiesLateEl) {
      penaltiesLateEl.textContent = `${late} (−${late * 15} XP)`;
    }
    if (penaltiesMissedEl) {
      penaltiesMissedEl.textContent = `${missed} (−${missed * 5} XP)`;
    }
    if (penaltiesTotalEl) {
      penaltiesTotalEl.textContent = totalXP > 0 ? `−${totalXP} XP` : '0 XP';
      penaltiesTotalEl.dataset.warn = hasPenalty ? 'true' : 'false';
    }
    if (penaltiesNoteEl) {
      penaltiesNoteEl.textContent = hasPenalty
        ? 'Сдавайте домашние задания вовремя и открывайте тетрадь каждый день, чтобы не копить штрафы.'
        : 'Штрафов нет. Отличная работа!';
    }
  };

  let penaltiesInFlight = false;
  const fetchPenalties = async () => {
    if (penaltiesInFlight) return;
    penaltiesInFlight = true;
    try {
      const response = await fetch('/leetcode/api/penalties', { cache: 'no-store' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      renderPenalties(data);
    } catch {
      if (penaltiesBtn) {
        penaltiesBtn.dataset.state = 'loading';
        penaltiesBtn.title = 'Не удалось загрузить штрафы. Нажмите, чтобы открыть окно и повторить.';
      }
      if (penaltiesText) penaltiesText.textContent = 'Штрафы: —';
      if (penaltiesNoteEl) penaltiesNoteEl.textContent = 'Не удалось загрузить данные о штрафах.';
    } finally {
      penaltiesInFlight = false;
    }
  };

  void fetchPenalties();
  window.setInterval(() => {
    if (document.visibilityState === 'visible') {
      void fetchPenalties();
    }
  }, 60_000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      void fetchPenalties();
    }
  });

  window.RedlampGames = window.RedlampGames || {};

  const windows = [...windowLayer.querySelectorAll('.w95-window')];
  const openOrder = [];
  const visibilityListeners = new Map();
  const closeListeners = new Map();
  const scriptPromises = new Map();
  let topZ = 10;
  let cascadeStep = 0;

  const isCompactViewport = () => window.innerWidth <= MOBILE_BREAKPOINT;

  const desktopBounds = () => {
    const rect = windowLayer.getBoundingClientRect();
    return {
      width: Math.max(320, Math.floor(rect.width)),
      height: Math.max(240, Math.floor(rect.height)),
    };
  };

  const notifyVisibility = (win, visible) => {
    const list = visibilityListeners.get(win.id);
    if (!list) return;
    for (const cb of list) {
      try {
        cb(visible);
      } catch {
        /* Ignore individual game callback errors. */
      }
    }
  };

  const notifyClose = win => {
    const list = closeListeners.get(win.id);
    if (!list) return;
    for (const cb of list) {
      try {
        cb();
      } catch {
        /* Ignore individual app close callback errors. */
      }
    }
  };

  const isWindowVisible = win =>
    win.dataset.open === 'true' && win.dataset.minimized !== 'true';

  const clampWindow = win => {
    if (win.dataset.open !== 'true' || win.dataset.maximized === 'true') return;
    const { width: dw, height: dh } = desktopBounds();
    const minW = Number(win.dataset.minW) || 260;
    const minH = Number(win.dataset.minH) || 180;

    let w = win.offsetWidth || minW;
    let h = win.offsetHeight || minH;
    if (w > dw - 8) {
      w = Math.max(240, dw - 8);
      win.style.width = `${w}px`;
    }
    if (h > dh - 8) {
      h = Math.max(180, dh - 8);
      win.style.height = `${h}px`;
    }

    let left = Number.parseInt(win.style.left, 10);
    let top = Number.parseInt(win.style.top, 10);
    if (Number.isNaN(left)) left = Math.max(4, Math.floor((dw - w) / 2));
    if (Number.isNaN(top)) top = Math.max(4, Math.floor((dh - h) / 2));

    const maxLeft = Math.max(4, dw - Math.min(w, 120));
    const maxTop = Math.max(4, dh - 36);
    left = Math.min(Math.max(0, left), maxLeft);
    top = Math.min(Math.max(0, top), maxTop);

    win.style.left = `${left}px`;
    win.style.top = `${top}px`;
  };

  const positionWindowInitial = win => {
    const { width: dw, height: dh } = desktopBounds();

    const defaultW = Number(win.dataset.defaultW) || 0;
    const defaultH = Number(win.dataset.defaultH) || 0;

    if (defaultW > 0) {
      win.style.width = `${Math.min(defaultW, dw - 20)}px`;
    }
    if (defaultH > 0) {
      win.style.height = `${Math.min(defaultH, dh - 20)}px`;
    }

    const rectW = win.offsetWidth || defaultW || 440;
    const rectH = win.offsetHeight || defaultH || 320;
    const step = (cascadeStep % 6) * 26;
    cascadeStep += 1;

    const baseLeft = dw > 900 ? 140 : 16;
    const left = Math.min(baseLeft + step, Math.max(8, dw - rectW - 8));
    const top = Math.min(20 + step, Math.max(8, dh - rectH - 8));
    win.style.left = `${Math.max(4, left)}px`;
    win.style.top = `${Math.max(4, top)}px`;

    if (win.dataset.resizable === 'true' && (isCompactViewport() || win.dataset.startMaximized === 'true')) {
      win.dataset.maximized = 'true';
    }
    win.dataset.positioned = 'true';
  };

  const renderTaskbar = () => {
    if (!taskbarTasks) return;
    taskbarTasks.textContent = '';

    for (const id of openOrder) {
      const win = document.getElementById(id);
      if (!win || win.dataset.open !== 'true') continue;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'w95-btn task-btn';
      btn.dataset.taskWindow = id;
      const active = win.dataset.active === 'true' && win.dataset.minimized !== 'true';
      btn.dataset.active = active ? 'true' : 'false';
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');

      const titleIcon = win.querySelector('.w95-title-left svg, .w95-title-left img');
      if (titleIcon) {
        const clone = titleIcon.cloneNode(true);
        clone.setAttribute('width', '14');
        clone.setAttribute('height', '14');
        clone.setAttribute('aria-hidden', 'true');
        btn.appendChild(clone);
      }

      const label = document.createElement('span');
      label.className = 'task-label';
      label.textContent = win.dataset.taskTitle || win.querySelector('.w95-title-text')?.textContent || id;
      btn.appendChild(label);

      btn.addEventListener('click', () => {
        if (win.dataset.minimized === 'true') {
          focusWindow(win);
        } else if (win.dataset.active === 'true') {
          minimizeWindow(win);
        } else {
          focusWindow(win);
        }
      });

      taskbarTasks.appendChild(btn);
    }
  };

  const focusTopVisibleWindow = () => {
    let best = null;
    let bestZ = -1;
    for (const win of windows) {
      if (!isWindowVisible(win)) continue;
      const z = Number.parseInt(win.style.zIndex, 10) || 0;
      if (z > bestZ) {
        bestZ = z;
        best = win;
      }
    }
    for (const win of windows) {
      win.dataset.active = win === best ? 'true' : 'false';
    }
    renderTaskbar();
  };

  const loadScriptOnce = src => {
    if (scriptPromises.has(src)) return scriptPromises.get(src);
    const promise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.async = true;
      script.addEventListener('load', resolve, { once: true });
      script.addEventListener('error', () => reject(new Error(`Failed to load ${src}`)), { once: true });
      document.head.appendChild(script);
    });
    scriptPromises.set(src, promise);
    return promise;
  };

  const ensureIframeLoaded = win => {
    const src = win.dataset.iframeSrc;
    if (!src) return;
    const frame = win.querySelector('iframe[data-app-iframe]');
    if (!frame) return;
    if (frame.dataset.loadedSrc !== src) {
      frame.dataset.loadedSrc = src;
      frame.setAttribute('src', src);
    }
  };

  const unloadIframe = win => {
    const frame = win.querySelector('iframe[data-app-iframe]');
    if (!frame || !frame.dataset.loadedSrc) return;
    delete frame.dataset.loadedSrc;
    frame.setAttribute('src', 'about:blank');
  };

  const ensureGameMounted = async win => {
    const gameId = win.dataset.game;
    const gameSrc = win.dataset.gameSrc;
    if (!gameId || !gameSrc || win.dataset.gameLoaded === 'true' || win.dataset.gameLoading === 'true') {
      return;
    }

    const mountEl = win.querySelector('[data-game-mount]');
    if (!mountEl) return;

    win.dataset.gameLoading = 'true';
    const statusEl = win.querySelector('[data-game-status]');
    if (statusEl) statusEl.textContent = 'Загрузка игры...';

    try {
      await loadScriptOnce(gameSrc);
      const plugin = window.RedlampGames?.[gameId];
      if (!plugin || typeof plugin.mount !== 'function') {
        throw new Error(`Game module ${gameId} did not register mount()`);
      }

      const api = {
        setStatus: text => {
          if (statusEl) statusEl.textContent = text;
        },
        setTitle: text => {
          const titleEl = win.querySelector('.w95-title-text');
          if (titleEl) titleEl.textContent = text;
        },
        fitWindow: () => {
          window.requestAnimationFrame(() => clampWindow(win));
        },
        onVisibilityChange: cb => {
          if (!visibilityListeners.has(win.id)) {
            visibilityListeners.set(win.id, new Set());
          }
          visibilityListeners.get(win.id).add(cb);
        },
        onClose: cb => {
          if (!closeListeners.has(win.id)) {
            closeListeners.set(win.id, new Set());
          }
          closeListeners.get(win.id).add(cb);
        },
        windowEl: win,
        isVisible: () => isWindowVisible(win),
        isActive: () => win.dataset.active === 'true' && isWindowVisible(win),
        announce,
      };

      mountEl.textContent = '';
      plugin.mount(mountEl, api);
      win.dataset.gameLoaded = 'true';
      clampWindow(win);
      notifyVisibility(win, isWindowVisible(win));
    } catch {
      mountEl.textContent = 'Не удалось загрузить игру.';
      if (statusEl) statusEl.textContent = 'Ошибка загрузки';
      announce('Не удалось загрузить игру');
    } finally {
      win.dataset.gameLoading = 'false';
    }
  };

  const focusWindow = win => {
    if (!win) return;
    const wasVisible = isWindowVisible(win);
    win.dataset.open = 'true';
    win.dataset.minimized = 'false';

    if (!openOrder.includes(win.id)) {
      openOrder.push(win.id);
    }

    topZ += 1;
    win.style.zIndex = String(topZ);

    for (const other of windows) {
      other.dataset.active = other === win ? 'true' : 'false';
    }

    if (win.dataset.positioned !== 'true') {
      positionWindowInitial(win);
    } else {
      clampWindow(win);
    }

    renderTaskbar();
    if (!wasVisible) {
      notifyVisibility(win, true);
    }
    if (win.dataset.iframeSrc) {
      ensureIframeLoaded(win);
    }
    if (win.dataset.game) {
      void ensureGameMounted(win);
    }
    if (win.id === 'win-penalties') {
      void fetchPenalties();
    }
  };

  const minimizeWindow = win => {
    if (!win) return;
    win.dataset.minimized = 'true';
    win.dataset.active = 'false';
    notifyVisibility(win, false);
    if (win.id === 'win-leetcode') {
      void fetchPenalties();
    }
    focusTopVisibleWindow();
  };

  const closeWindow = win => {
    if (!win) return;
    win.dataset.open = 'false';
    win.dataset.minimized = 'false';
    win.dataset.active = 'false';
    const idx = openOrder.indexOf(win.id);
    if (idx !== -1) openOrder.splice(idx, 1);
    notifyVisibility(win, false);
    notifyClose(win);
    if (win.dataset.iframeSrc) {
      unloadIframe(win);
    }
    if (win.id === 'win-leetcode') {
      void fetchPenalties();
    }
    focusTopVisibleWindow();
  };

  const toggleMaximizeWindow = win => {
    if (!win || win.dataset.resizable !== 'true') return;
    const next = win.dataset.maximized === 'true' ? 'false' : 'true';
    win.dataset.maximized = next;
    if (next === 'false') {
      clampWindow(win);
    }
    focusWindow(win);
  };

  const openAppById = appId => {
    const win = appId ? document.getElementById(appId) : null;
    if (!win) return null;
    setStartOpen(false);
    focusWindow(win);
    return win;
  };

  /* Sync theme and penalties whenever the LeetCode iframe navigates or loads */
  const leetcodeFrame = document.querySelector('#win-leetcode iframe[data-app-iframe]');
  if (leetcodeFrame) {
    leetcodeFrame.addEventListener('load', () => {
      if (!leetcodeFrame.dataset.loadedSrc) return;
      syncLeetcodeDataset('appearance', document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
      syncLeetcodeDataset('holiday', document.documentElement.dataset.holiday === 'off' ? 'off' : 'on');
      void fetchPenalties();
    });
  }

  /* Focus an iframe window when the user clicks inside the iframe */
  window.addEventListener('blur', () => {
    window.setTimeout(() => {
      const active = document.activeElement;
      if (active?.matches?.('iframe[data-app-iframe]')) {
        const win = active.closest('.w95-window');
        if (win && win.dataset.active !== 'true') {
          focusWindow(win);
        }
      }
    }, 0);
  });

  for (const win of windows) {
    win.addEventListener('pointerdown', () => {
      if (win.dataset.active !== 'true') {
        focusWindow(win);
      }
    });

    /* Titlebar drag */
    const dragHandle = win.querySelector('[data-drag-handle]');
    if (dragHandle) {
      let dragState = null;

      dragHandle.addEventListener('dblclick', event => {
        if (event.target.closest('.w95-win-controls')) return;
        toggleMaximizeWindow(win);
      });

      dragHandle.addEventListener('pointerdown', event => {
        if (event.button !== 0) return;
        if (event.target.closest('.w95-win-controls')) return;
        if (win.dataset.maximized === 'true') return;

        focusWindow(win);
        document.body.dataset.dragging = 'true';
        window.getSelection?.()?.removeAllRanges();
        const rect = win.getBoundingClientRect();
        const layerRect = windowLayer.getBoundingClientRect();
        dragState = {
          pointerId: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          origLeft: rect.left - layerRect.left,
          origTop: rect.top - layerRect.top,
          width: rect.width,
        };
        dragHandle.setPointerCapture(event.pointerId);
      });

      dragHandle.addEventListener('pointermove', event => {
        if (!dragState || event.pointerId !== dragState.pointerId) return;
        const { width: dw, height: dh } = desktopBounds();
        const rawLeft = dragState.origLeft + (event.clientX - dragState.startX);
        const rawTop = dragState.origTop + (event.clientY - dragState.startY);
        const minVisible = Math.min(dragState.width, 96);
        const clampedLeft = Math.min(Math.max(rawLeft, -(dragState.width - minVisible)), dw - minVisible);
        const clampedTop = Math.min(Math.max(rawTop, 0), dh - 32);
        win.style.left = `${Math.round(clampedLeft)}px`;
        win.style.top = `${Math.round(clampedTop)}px`;
      });

      const endDrag = event => {
        if (!dragState || event.pointerId !== dragState.pointerId) return;
        if (dragHandle.hasPointerCapture(event.pointerId)) {
          dragHandle.releasePointerCapture(event.pointerId);
        }
        delete document.body.dataset.dragging;
        dragState = null;
      };
      dragHandle.addEventListener('pointerup', endDrag);
      dragHandle.addEventListener('pointercancel', endDrag);
    }

    /* Corner resize handle */
    const resizeHandle = win.querySelector('[data-resize-handle]');
    if (resizeHandle && win.dataset.resizable === 'true') {
      let resizeState = null;

      resizeHandle.addEventListener('pointerdown', event => {
        if (event.button !== 0 || win.dataset.maximized === 'true') return;
        event.stopPropagation();
        focusWindow(win);
        document.body.dataset.dragging = 'true';
        window.getSelection?.()?.removeAllRanges();
        const rect = win.getBoundingClientRect();
        const layerRect = windowLayer.getBoundingClientRect();
        resizeState = {
          pointerId: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          origW: rect.width,
          origH: rect.height,
          left: rect.left - layerRect.left,
          top: rect.top - layerRect.top,
        };
        resizeHandle.setPointerCapture(event.pointerId);
      });

      resizeHandle.addEventListener('pointermove', event => {
        if (!resizeState || event.pointerId !== resizeState.pointerId) return;
        const { width: dw, height: dh } = desktopBounds();
        const minW = Number(win.dataset.minW) || 320;
        const minH = Number(win.dataset.minH) || 240;
        const maxW = Math.max(minW, dw - resizeState.left);
        const maxH = Math.max(minH, dh - resizeState.top);
        const nextW = Math.min(Math.max(minW, resizeState.origW + (event.clientX - resizeState.startX)), maxW);
        const nextH = Math.min(Math.max(minH, resizeState.origH + (event.clientY - resizeState.startY)), maxH);
        win.style.width = `${Math.round(nextW)}px`;
        win.style.height = `${Math.round(nextH)}px`;
      });

      const endResize = event => {
        if (!resizeState || event.pointerId !== resizeState.pointerId) return;
        if (resizeHandle.hasPointerCapture(event.pointerId)) {
          resizeHandle.releasePointerCapture(event.pointerId);
        }
        delete document.body.dataset.dragging;
        resizeState = null;
      };
      resizeHandle.addEventListener('pointerup', endResize);
      resizeHandle.addEventListener('pointercancel', endResize);
    }
  }

  window.addEventListener('resize', () => {
    for (const win of windows) {
      clampWindow(win);
    }
  });

  /* --- Desktop Icon Launch (single click + Enter/Space) --- */
  const clearDesktopSelection = () => {
    for (const icon of desktop.querySelectorAll('[data-desktop-icon]')) {
      icon.dataset.selected = 'false';
    }
  };

  desktop.addEventListener('click', event => {
    if (!event.target.closest('[data-desktop-icon]') && !event.target.closest('.w95-window')) {
      clearDesktopSelection();
    }
  });

  for (const icon of desktop.querySelectorAll('[data-desktop-icon]')) {
    icon.addEventListener('click', event => {
      event.stopPropagation();
      clearDesktopSelection();
      icon.dataset.selected = 'true';
      openAppById(icon.dataset.openApp);
    });

    icon.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openAppById(icon.dataset.openApp);
      }
    });
  }

  /* --- Games folder icons --- */
  const gamesGrid = document.getElementById('games-folder-grid');
  const gamesCount = document.getElementById('games-count');
  const gamesStatus = document.getElementById('games-status');

  if (gamesGrid) {
    const items = [...gamesGrid.querySelectorAll('[data-folder-icon]')];
    if (gamesCount) {
      gamesCount.textContent = `Объектов: ${items.length}`;
    }
    for (const item of items) {
      item.addEventListener('click', () => {
        for (const other of items) other.dataset.selected = 'false';
        item.dataset.selected = 'true';
        if (gamesStatus && item.dataset.desc) {
          gamesStatus.textContent = item.dataset.desc;
        }
        if (window.matchMedia?.('(pointer: coarse)').matches) {
          openAppById(item.dataset.openApp);
        }
      });
      item.addEventListener('dblclick', () => {
        openAppById(item.dataset.openApp);
      });
      item.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openAppById(item.dataset.openApp);
        }
      });
    }
  }

  let snowmanWaveTimer = 0;

  const waveSnowman = el => {
    if (!el) return;
    el.dataset.waving = 'false';
    void el.offsetWidth;
    el.dataset.waving = 'true';
    window.clearTimeout(snowmanWaveTimer);
    snowmanWaveTimer = window.setTimeout(() => {
      el.dataset.waving = 'false';
    }, 900);
    const rect = el.getBoundingClientRect();
    window.RedlampSnow?.burst?.(rect.left + rect.width * 0.56, rect.top + rect.height * 0.24);
    announce('Снеговик машет вам!');
  };

  const cycleTreeLights = el => {
    if (!el) return;
    const current = el.dataset.lights || 'twinkle';
    const next = TREE_MODES[(TREE_MODES.indexOf(current) + 1) % TREE_MODES.length];
    el.dataset.lights = next;
    const label = TREE_MODE_LABELS[next] || TREE_MODE_LABELS.twinkle;
    el.title = `${label} · нажмите, чтобы переключить`;
    announce(label);
  };

  /* --- Global Delegated Actions --- */
  document.addEventListener('click', event => {
    const winBtn = event.target.closest('[data-win-action]');
    if (winBtn) {
      const win = winBtn.closest('.w95-window');
      const wa = winBtn.dataset.winAction;
      if (wa === 'minimize') minimizeWindow(win);
      else if (wa === 'maximize') toggleMaximizeWindow(win);
      else if (wa === 'close') closeWindow(win);
      return;
    }

    const trigger = event.target.closest('[data-action]');
    if (!trigger) return;

    const action = trigger.dataset.action;
    if (action === 'toggle-theme') {
      toggleTheme();
      setStartOpen(false);
    } else if (action === 'toggle-holiday') {
      toggleHoliday();
      setStartOpen(false);
    } else if (action === 'wave-snowman') {
      waveSnowman(trigger);
    } else if (action === 'cycle-tree') {
      cycleTreeLights(trigger);
    } else if (action === 'open-app') {
      openAppById(trigger.dataset.appId);
    } else if (action === 'refresh-penalties') {
      void fetchPenalties();
    }
  });
})();
