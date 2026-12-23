/* Trainingsbuch – Kraft & Ringen (Offline-PWA, localStorage) */
'use strict';

(() => {
  const STORAGE_KEY = 'trainingsapp.v1';

  // ---------- Utilities ----------
  const uid = () => {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  };

  const todayISO = () => {
    const d = new Date();
    return toISODate(d);
  };

  const toISODate = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const parseISODate = (iso) => {
    if (!iso || typeof iso !== 'string') return new Date();
    const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
    if (!y || !m || !d) return new Date();
    return new Date(y, m - 1, d);
  };

  const addDays = (iso, days) => {
    const d = parseISODate(iso);
    d.setDate(d.getDate() + days);
    return toISODate(d);
  };

  const startOfWeekMonday = (iso) => {
    const d = parseISODate(iso);
    const day = d.getDay(); // 0 = Sun, 1 = Mon ...
    const diff = day === 0 ? -6 : 1 - day;
    d.setDate(d.getDate() + diff);
    return toISODate(d);
  };

  const fmtDayShort = new Intl.DateTimeFormat('de-DE', { weekday: 'short' });
  const fmtDayFull = new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
  const fmtDateShort = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'short' });
  const fmtDateMedium = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const fmtRangeDay = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'short' });
  const fmtRangeFull = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'short', year: 'numeric' });

  const esc = (s) => String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  const normalizeWeight = (val) => {
    const raw = String(val ?? '').trim().replace(',', '.');
    if (raw === '') return '';
    const num = Number(raw);
    if (!Number.isFinite(num) || num < 0) return raw;
    return String(raw).replace('.', ',');
  };

  const formatTimer = (sec) => {
    const s = Math.max(0, Math.ceil(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${String(r).padStart(2, '0')}`;
  };

  const formatRestSetting = (sec) => {
    const m = Math.floor(sec / 60);
    const r = sec % 60;
    return r === 0 ? `${m}:00 min` : `${m}:${String(r).padStart(2, '0')} min`;
  };

  const effortLabel = (n) => {
    const v = Number(n);
    if (v <= 2) return 'sehr leicht';
    if (v <= 4) return 'leicht';
    if (v <= 6) return 'mittel';
    if (v <= 8) return 'hart';
    return 'maximal';
  };

  // ---------- Inline SVG Icons (uniform stroke weight) ----------
  const ICONS = {
    dumbbell: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
    wrestling: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3.2" fill="currentColor"/></svg>`,
    plus: `<svg class="icon icon--sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    close: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
    check: `<svg class="icon icon--sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    chevLeft: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    chevRight: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    chevRightSm: `<svg class="icon icon--sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    arrowUp: `<svg class="icon icon--sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    arrowDown: `<svg class="icon icon--sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    trash: `<svg class="icon icon--sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6 7l1 13a2 2 0 0 0 2 1.8h6a2 2 0 0 0 2-1.8L18 7" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    search: `<svg class="icon icon--sm" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 16l4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
    timer: `<svg class="icon icon--sm" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="7.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 9v4l2.5 2M9 2.5h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
    target: `<svg class="icon icon--sm" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/></svg>`,
    download: `<svg class="icon icon--sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0l-4-4m4 4l4-4M5 19h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    upload: `<svg class="icon icon--sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4m0 0L8 8m4-4l4 4M5 19h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    repeat: `<svg class="icon icon--sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a7 7 0 0 1 11.9-5L18 9M20 12a7 7 0 0 1-11.9 5L6 15M18 4v5h-5M6 20v-5h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  };

  // ---------- Default Data ----------
  const NEW_FREESTYLE_TECHNIQUES = [
    {
      id: 'tech-underhook',
      name: 'Underhook',
      categoryId: 'cat-standkampf',
      categoryName: 'Standkampf',
      notes: 'Griff unter der Achsel für Nahkampfkontrolle. Kopfposition hoch, Schulter aktiv, Tempo bestimmen und Angriffe einleiten.'
    },
    {
      id: 'tech-snap-down',
      name: 'Snap Down',
      categoryId: 'cat-standkampf',
      categoryName: 'Standkampf',
      notes: 'Gegner am Nacken/Bizeps explosiv nach unten ziehen und gleichzeitig Schritt zurücksetzen, um ihn aus dem Gleichgewicht zu bringen oder hinter ihn zu kommen (Go-Behind).'
    },
    {
      id: 'tech-high-crotch',
      name: 'High Crotch',
      categoryId: 'cat-beinangriffe',
      categoryName: 'Beinangriffe',
      notes: 'Tiefer Schritt mit Kopf an der Außenseite, enge Hüfte. Oft direktes Setup für den Wechsel in den Doppelbeiner.'
    },
    {
      id: 'tech-ankle-pick',
      name: 'Ankle Pick',
      categoryId: 'cat-beinangriffe',
      categoryName: 'Beinangriffe',
      notes: 'Schneller, risikoarmer Angriff an den vorderen Knöchel, meist nach einem Snap Down oder einer Finte.'
    },
    {
      id: 'tech-downblock',
      name: 'Downblock',
      categoryId: 'cat-abwehr',
      categoryName: 'Abwehr',
      notes: 'Erste Verteidigungslinie gegen Beinangriffe: Mit Händen und Stirn abblocken und Abstand schaffen, bevor ein Sprawl nötig wird.'
    },
    {
      id: 'tech-whizzer',
      name: 'Whizzer',
      categoryId: 'cat-abwehr',
      categoryName: 'Abwehr',
      notes: 'Starkes Überhaken des gegnerischen Arms, wenn er schon am Bein ist (z. B. beim Einbeiner). Gewicht auflegen und Winkel schließen.'
    },
    {
      id: 'tech-half-nelson',
      name: 'Half Nelson',
      categoryId: 'cat-bodenlage',
      categoryName: 'Bodenlage',
      notes: 'Klassiker für Kontrolle und Schulterlegung. Brustdruck halten, Winkel verändern und ruhig arbeiten.'
    },
    {
      id: 'tech-stand-up',
      name: 'Stand-Up',
      categoryId: 'cat-bodenlage',
      categoryName: 'Bodenlage',
      notes: 'Wichtigste Flucht aus der Unterlage: Griff des Gegners lösen, Hüfte rausdrücken, Explosivität nach oben und sauber im Stand stabilisieren.'
    },
    {
      id: 'tech-stance-and-motion',
      name: 'Stance & Motion',
      categoryId: 'cat-kondition',
      categoryName: 'Kondition',
      notes: 'Tiefe Hüfte, gerader Rücken, Ellbogen eng am Körper, Füße niemals kreuzen. Kurze Drills zur Automatisierung.'
    }
  ];

  function resolveMigratedCategoryId(categories, entry) {
    if (categories.some((c) => c.id === entry.categoryId)) {
      return entry.categoryId;
    }
    const targetName = entry.categoryName.toLowerCase();
    const byName = categories.find((c) => String(c.name || '').trim().toLowerCase() === targetName);
    return byName ? byName.id : null;
  }

  function createDefaultState() {
    const exSquat = 'ex-kniebeugen';
    const exDeadlift = 'ex-kreuzheben';
    const exBench = 'ex-bankdruecken';
    const exPullup = 'ex-klimmzuege';
    const exRow = 'ex-rudern';
    const exOhp = 'ex-schulterdruecken';

    const catStand = 'cat-standkampf';
    const catLegs = 'cat-beinangriffe';
    const catDefense = 'cat-abwehr';
    const catGround = 'cat-bodenlage';
    const catCond = 'cat-kondition';

    return {
      version: 1,
      freestyleTechniques21Migrated: true,
      exercises: [
        { id: exSquat, name: 'Kniebeugen', archived: false },
        { id: exDeadlift, name: 'Kreuzheben', archived: false },
        { id: exBench, name: 'Bankdrücken', archived: false },
        { id: exPullup, name: 'Klimmzüge', archived: false },
        { id: exRow, name: 'Rudern', archived: false },
        { id: exOhp, name: 'Schulterdrücken', archived: false }
      ],
      templates: [
        {
          id: 'tpl-oberkoerper',
          name: 'Oberkörper',
          items: [
            { exerciseId: exBench, sets: 3 },
            { exerciseId: exRow, sets: 3 },
            { exerciseId: exOhp, sets: 3 },
            { exerciseId: exPullup, sets: 3 }
          ]
        },
        {
          id: 'tpl-unterkoerper',
          name: 'Unterkörper',
          items: [
            { exerciseId: exSquat, sets: 3 },
            { exerciseId: exDeadlift, sets: 3 }
          ]
        },
        {
          id: 'tpl-ganzkoerper',
          name: 'Ganzkörper',
          items: [
            { exerciseId: exSquat, sets: 3 },
            { exerciseId: exBench, sets: 3 },
            { exerciseId: exRow, sets: 3 },
            { exerciseId: exDeadlift, sets: 3 }
          ]
        }
      ],
      categories: [
        { id: catStand, name: 'Standkampf' },
        { id: catLegs, name: 'Beinangriffe' },
        { id: catDefense, name: 'Abwehr' },
        { id: catGround, name: 'Bodenlage' },
        { id: catCond, name: 'Kondition' }
      ],
      techniques: [
        { id: 'tech-armzug', name: 'Armzug', categoryId: catStand, notes: '' },
        { id: 'tech-hueftwurf', name: 'Hüftwurf', categoryId: catStand, notes: '' },
        { id: 'tech-duckunder', name: 'Duckunder', categoryId: catStand, notes: '' },
        { id: 'tech-underhook', name: 'Underhook', categoryId: catStand, notes: 'Griff unter der Achsel für Nahkampfkontrolle. Kopfposition hoch, Schulter aktiv, Tempo bestimmen und Angriffe einleiten.' },
        { id: 'tech-snap-down', name: 'Snap Down', categoryId: catStand, notes: 'Gegner am Nacken/Bizeps explosiv nach unten ziehen und gleichzeitig Schritt zurücksetzen, um ihn aus dem Gleichgewicht zu bringen oder hinter ihn zu kommen (Go-Behind).' },
        { id: 'tech-beinangriff', name: 'Beinangriff', categoryId: catLegs, notes: '' },
        { id: 'tech-einbeiner', name: 'Einbeiner', categoryId: catLegs, notes: '' },
        { id: 'tech-doppelbeiner', name: 'Doppelbeiner', categoryId: catLegs, notes: '' },
        { id: 'tech-high-crotch', name: 'High Crotch', categoryId: catLegs, notes: 'Tiefer Schritt mit Kopf an der Außenseite, enge Hüfte. Oft direktes Setup für den Wechsel in den Doppelbeiner.' },
        { id: 'tech-ankle-pick', name: 'Ankle Pick', categoryId: catLegs, notes: 'Schneller, risikoarmer Angriff an den vorderen Knöchel, meist nach einem Snap Down oder einer Finte.' },
        { id: 'tech-sprawl', name: 'Sprawl', categoryId: catDefense, notes: '' },
        { id: 'tech-kopfkontrolle', name: 'Kopfkontrolle', categoryId: catDefense, notes: '' },
        { id: 'tech-downblock', name: 'Downblock', categoryId: catDefense, notes: 'Erste Verteidigungslinie gegen Beinangriffe: Mit Händen und Stirn abblocken und Abstand schaffen, bevor ein Sprawl nötig wird.' },
        { id: 'tech-whizzer', name: 'Whizzer', categoryId: catDefense, notes: 'Starkes Überhaken des gegnerischen Arms, wenn er schon am Bein ist (z. B. beim Einbeiner). Gewicht auflegen und Winkel schließen.' },
        { id: 'tech-durchdreher', name: 'Durchdreher', categoryId: catGround, notes: '' },
        { id: 'tech-beinschraube', name: 'Beinschraube', categoryId: catGround, notes: '' },
        { id: 'tech-half-nelson', name: 'Half Nelson', categoryId: catGround, notes: 'Klassiker für Kontrolle und Schulterlegung. Brustdruck halten, Winkel verändern und ruhig arbeiten.' },
        { id: 'tech-stand-up', name: 'Stand-Up', categoryId: catGround, notes: 'Wichtigste Flucht aus der Unterlage: Griff des Gegners lösen, Hüfte rausdrücken, Explosivität nach oben und sauber im Stand stabilisieren.' },
        { id: 'tech-sprints', name: 'Sprints', categoryId: catCond, notes: '' },
        { id: 'tech-bruecke', name: 'Brücke', categoryId: catCond, notes: '' },
        { id: 'tech-stance-and-motion', name: 'Stance & Motion', categoryId: catCond, notes: 'Tiefe Hüfte, gerader Rücken, Ellbogen eng am Körper, Füße niemals kreuzen. Kurze Drills zur Automatisierung.' }
      ],
      sessions: [],
      settings: { restSeconds: 90 },
      draft: null
    };
  }

  function isValidState(obj) {
    return (
      obj &&
      typeof obj === 'object' &&
      Array.isArray(obj.exercises) &&
      Array.isArray(obj.templates) &&
      Array.isArray(obj.categories) &&
      Array.isArray(obj.techniques) &&
      Array.isArray(obj.sessions)
    );
  }

  function hasLegacyVideoData(obj) {
    if (Object.prototype.hasOwnProperty.call(obj, 'defaultVideosMigrated')) return true;
    if (obj.exercises.some((e) => e && Object.prototype.hasOwnProperty.call(e, 'videos'))) return true;
    if (obj.techniques.some((t) => t && Object.prototype.hasOwnProperty.call(t, 'videos'))) return true;
    return false;
  }

  function normalizeLoadedState(obj) {
    const def = createDefaultState();
    const categories = obj.categories.map((c) => ({ id: c.id, name: String(c.name || '') }));
    const techniques = obj.techniques.map((t) => ({
      id: t.id,
      name: String(t.name || ''),
      categoryId: t.categoryId || null,
      notes: String(t.notes || '')
    }));

    if (!obj.freestyleTechniques21Migrated) {
      const existingIds = new Set(techniques.map((t) => t.id));
      const existingNames = new Set(techniques.map((t) => t.name.trim().toLowerCase()));
      for (const entry of NEW_FREESTYLE_TECHNIQUES) {
        const lowerName = entry.name.trim().toLowerCase();
        if (existingIds.has(entry.id) || existingNames.has(lowerName)) continue;
        techniques.push({
          id: entry.id,
          name: entry.name,
          categoryId: resolveMigratedCategoryId(categories, entry),
          notes: entry.notes
        });
        existingIds.add(entry.id);
        existingNames.add(lowerName);
      }
    }

    return {
      version: 1,
      freestyleTechniques21Migrated: true,
      exercises: obj.exercises.map((e) => ({
        id: e.id,
        name: String(e.name || ''),
        archived: Boolean(e.archived)
      })),
      templates: obj.templates.map((t) => ({
        id: t.id,
        name: String(t.name || 'Vorlage'),
        items: Array.isArray(t.items)
          ? t.items.map((it) => ({ exerciseId: it.exerciseId, sets: Math.max(1, Math.min(20, Number(it.sets) || 3)) }))
          : []
      })),
      categories,
      techniques,
      sessions: obj.sessions,
      settings: {
        restSeconds: Math.max(30, Math.min(300, Number(obj.settings?.restSeconds) || def.settings.restSeconds))
      },
      draft: obj.draft || null
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      if (!isValidState(parsed)) return createDefaultState();
      const needsMigrationPersist = !parsed.freestyleTechniques21Migrated || hasLegacyVideoData(parsed);
      const normalized = normalizeLoadedState(parsed);
      if (needsMigrationPersist) {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
        } catch {
          // Ignore storage quota errors during migration
        }
      }
      return normalized;
    } catch {
      return createDefaultState();
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      showToast('Speichern fehlgeschlagen.');
    }
  }

  // ---------- App State ----------
  let state = loadState();
  let activeTab = 'week';
  let weekStart = startOfWeekMonday(todayISO());
  let selectedDayISO = null; // optional day highlight inside the displayed week
  let techniqueQuery = '';

  // Active editor state (either editing state.draft or an existing completed session)
  let activeSession = null; // { mode: 'new'|'edit', data: sessionObj, dirty: boolean }
  let activeSheetCleanup = null;

  // Rest timer state (timestamp-based so backgrounding stays accurate)
  let timerEndAt = null;
  let timerDone = false;
  let timerInterval = null;
  let audioCtx = null;

  // DOM refs
  const appEl = document.getElementById('app');
  const mainEl = document.getElementById('main');
  const tabbarEl = document.getElementById('tabbar');
  const sessionOverlayEl = document.getElementById('session-overlay');
  const restTimerEl = document.getElementById('rest-timer');
  const sheetRootEl = document.getElementById('sheet-root');
  const toastEl = document.getElementById('toast');
  const importInputEl = document.getElementById('import-input');

  let toastTimeout = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toastEl.hidden = true;
    }, 2600);
  }

  // ---------- Audio (created lazily on user gesture) ----------
  function unlockAudio() {
    try {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) audioCtx = new AC();
      }
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
    } catch {
      // Ignore audio errors on restricted environments
    }
  }

  function playRestFinishedChime() {
    try {
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
      if (!audioCtx) return;
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.setValueAtTime(880, now + 0.14);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.18, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.38);
    } catch {
      // Silent fallback
    }
  }

  // ---------- Rest Timer ----------
  function startRestTimer(seconds = state.settings.restSeconds) {
    unlockAudio();
    timerEndAt = Date.now() + seconds * 1000;
    timerDone = false;
    clearInterval(timerInterval);
    timerInterval = setInterval(tickRestTimer, 250);
    renderRestTimer();
  }

  function adjustRestTimer(deltaSec) {
    if (!timerEndAt || timerDone) return;
    timerEndAt += deltaSec * 1000;
    if (timerEndAt <= Date.now()) {
      completeRestTimer();
      return;
    }
    renderRestTimer();
  }

  function completeRestTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
    timerEndAt = Date.now();
    timerDone = true;
    playRestFinishedChime();
    renderRestTimer();
  }

  function stopRestTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
    timerEndAt = null;
    timerDone = false;
    renderRestTimer();
  }

  function tickRestTimer() {
    if (!timerEndAt || timerDone) return;
    const remaining = (timerEndAt - Date.now()) / 1000;
    if (remaining <= 0) {
      completeRestTimer();
      return;
    }
    const timeEl = restTimerEl.querySelector('.rest-timer-time');
    if (timeEl) timeEl.textContent = formatTimer(remaining);
  }

  function renderRestTimer() {
    const active = timerEndAt !== null;
    appEl.classList.toggle('has-rest-timer', active);
    sessionOverlayEl.classList.toggle('has-rest-timer', active);
    if (!active) {
      restTimerEl.hidden = true;
      restTimerEl.innerHTML = '';
      return;
    }
    restTimerEl.hidden = false;
    restTimerEl.classList.toggle('is-done', timerDone);
    restTimerEl.classList.toggle('is-over-tabs', !activeSession);

    if (timerDone) {
      restTimerEl.innerHTML = `
        <div>
          <div class="rest-timer-label">${ICONS.check}<span>Pause vorbei</span></div>
          <div class="rest-timer-time">0:00</div>
        </div>
        <div class="rest-timer-actions">
          <button type="button" class="timer-btn timer-btn--primary" data-timer="stop">Schließen</button>
        </div>
      `;
    } else {
      const remaining = Math.max(0, (timerEndAt - Date.now()) / 1000);
      restTimerEl.innerHTML = `
        <div>
          <div class="rest-timer-label">${ICONS.timer}<span>Pause</span></div>
          <div class="rest-timer-time">${formatTimer(remaining)}</div>
        </div>
        <div class="rest-timer-actions">
          <button type="button" class="timer-btn" data-timer="minus" aria-label="15 Sekunden abziehen">−15 s</button>
          <button type="button" class="timer-btn" data-timer="plus" aria-label="15 Sekunden hinzufügen">+15 s</button>
          <button type="button" class="timer-btn timer-btn--primary" data-timer="stop">Überspringen</button>
        </div>
      `;
    }

    restTimerEl.querySelector('[data-timer="minus"]')?.addEventListener('click', () => adjustRestTimer(-15));
    restTimerEl.querySelector('[data-timer="plus"]')?.addEventListener('click', () => adjustRestTimer(15));
    restTimerEl.querySelector('[data-timer="stop"]')?.addEventListener('click', stopRestTimer);
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && timerEndAt && !timerDone) {
      tickRestTimer();
    }
  });

  // ---------- Domain Lookups ----------
  const getExercise = (id) => state.exercises.find((e) => e.id === id);
  const getExerciseName = (id) => getExercise(id)?.name || 'Gelöschte Übung';
  const getActiveExercises = () => state.exercises.filter((e) => !e.archived);
  const getCategory = (id) => state.categories.find((c) => c.id === id);
  const getTechnique = (id) => state.techniques.find((t) => t.id === id);

  function getLastGymExerciseSets(exerciseId, excludeSessionId = null) {
    const candidates = state.sessions
      .filter((s) => s.type === 'gym' && s.finishedAt && s.id !== excludeSessionId)
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return (b.finishedAt || '').localeCompare(a.finishedAt || '');
      });
    for (const s of candidates) {
      const ex = (s.exercises || []).find((e) => e.exerciseId === exerciseId);
      if (!ex) continue;
      const nonEmpty = (ex.sets || []).filter((st) => String(st.weight ?? '').trim() !== '' || String(st.reps ?? '').trim() !== '');
      if (nonEmpty.length > 0) {
        return { date: s.date, sets: nonEmpty };
      }
    }
    return null;
  }

  function formatLastSetsSummary(last) {
    if (!last || !last.sets.length) return '';
    return last.sets
      .map((st, idx) => {
        const w = String(st.weight ?? '').trim();
        const r = String(st.reps ?? '').trim();
        if (w && r) return idx === 0 ? `${w} kg × ${r}` : `${w} × ${r}`;
        if (w) return `${w} kg`;
        return `× ${r}`;
      })
      .join(', ');
  }

  function getLastWorkingOn(excludeSessionId = null) {
    const candidates = state.sessions
      .filter((s) => s.type === 'wrestling' && s.id !== excludeSessionId && String(s.workingOn ?? '').trim() !== '')
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return (b.finishedAt || '').localeCompare(a.finishedAt || '');
      });
    return candidates[0] || null;
  }

  function getTechniqueStats(techId) {
    const matches = state.sessions
      .filter((s) => s.type === 'wrestling' && Array.isArray(s.techniqueIds) && s.techniqueIds.includes(techId))
      .sort((a, b) => b.date.localeCompare(a.date));
    return { count: matches.length, last: matches[0]?.date || null, sessions: matches };
  }

  // ---------- Sheet / Dialog Helper ----------
  function closeSheet() {
    if (activeSheetCleanup) {
      activeSheetCleanup();
      activeSheetCleanup = null;
    }
    sheetRootEl.hidden = true;
    sheetRootEl.innerHTML = '';
  }

  function openSheet({ title, contentHTML, card = false, hideHeader = false, onMount }) {
    closeSheet();
    sheetRootEl.hidden = false;
    sheetRootEl.innerHTML = `
      <div class="sheet-backdrop" data-sheet-close></div>
      <div class="sheet ${card ? 'sheet--card' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title || 'Dialog')}">
        <div class="sheet-grabber" aria-hidden="true"></div>
        ${hideHeader ? '' : `
          <div class="sheet-header">
            <h2 class="t-title-3">${esc(title)}</h2>
            <button type="button" class="icon-btn icon-btn--muted" data-sheet-close aria-label="Schließen">${ICONS.close}</button>
          </div>
        `}
        <div class="sheet-scroll">${contentHTML}</div>
      </div>
    `;

    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeSheet();
      }
    };
    document.addEventListener('keydown', onKey);
    activeSheetCleanup = () => document.removeEventListener('keydown', onKey);

    sheetRootEl.querySelectorAll('[data-sheet-close]').forEach((el) => {
      el.addEventListener('click', closeSheet);
    });

    if (onMount) onMount(sheetRootEl);
  }

  function openActionSheet({ title, actions }) {
    const html = `
      <div class="action-sheet-group">
        ${title ? `<div class="list-row t-footnote t-secondary" style="justify-content:center;font-weight:600;">${esc(title)}</div>` : ''}
        ${actions.map((a, i) => `
          <button type="button" class="action-sheet-btn ${a.danger ? 'action-sheet-btn--danger' : ''} ${a.bold ? 'action-sheet-btn--bold' : ''}" data-action-idx="${i}">
            ${a.icon || ''}<span>${esc(a.label)}</span>
          </button>
        `).join('')}
      </div>
      <div class="action-sheet-group">
        <button type="button" class="action-sheet-btn action-sheet-btn--bold" data-sheet-close>Abbrechen</button>
      </div>
    `;
    openSheet({
      title: title || 'Aktion wählen',
      hideHeader: true,
      contentHTML: html,
      onMount: (root) => {
        actions.forEach((a, i) => {
          root.querySelector(`[data-action-idx="${i}"]`)?.addEventListener('click', () => {
            closeSheet();
            a.onClick();
          });
        });
      }
    });
  }

  function openConfirmSheet({ title, message, confirmLabel = 'Löschen', danger = true, onConfirm }) {
    openSheet({
      title,
      card: true,
      contentHTML: `
        <p class="t-body t-secondary" style="margin:0 0 var(--space-3);">${esc(message)}</p>
        <div class="stack-sm">
          <button type="button" class="btn ${danger ? 'btn--destructive' : 'btn--prominent'} btn--block" id="confirm-yes">${esc(confirmLabel)}</button>
          <button type="button" class="btn btn--neutral btn--block" data-sheet-close>Abbrechen</button>
        </div>
      `,
      onMount: (root) => {
        root.querySelector('#confirm-yes')?.addEventListener('click', () => {
          closeSheet();
          onConfirm();
        });
      }
    });
  }

  // ---------- Tab Navigation ----------
  function switchTab(tab) {
    activeTab = tab;
    tabbarEl.querySelectorAll('.tab').forEach((btn) => {
      if (btn.dataset.tab === tab) {
        btn.setAttribute('aria-current', 'page');
      } else {
        btn.removeAttribute('aria-current');
      }
    });
    render();
    window.scrollTo(0, 0);
  }

  tabbarEl.querySelectorAll('.tab').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  function render() {
    if (activeTab === 'week') renderWeekTab();
    else if (activeTab === 'plans') renderPlansTab();
    else renderTechniquesTab();
    renderRestTimer();
  }

  // ---------- TAB 1: Woche ----------
  function formatWeekRange(mondayISO) {
    const start = parseISODate(mondayISO);
    const end = parseISODate(addDays(mondayISO, 6));
    if (start.getFullYear() === end.getFullYear()) {
      return `${fmtRangeDay.format(start)} – ${fmtRangeFull.format(end)}`;
    }
    return `${fmtRangeFull.format(start)} – ${fmtRangeFull.format(end)}`;
  }

  function sessionSummaryText(s) {
    if (s.type === 'gym') {
      const exCount = (s.exercises || []).length;
      const doneSets = (s.exercises || []).reduce((acc, ex) => acc + (ex.sets || []).filter((st) => st.done).length, 0);
      const totalSets = (s.exercises || []).reduce((acc, ex) => acc + (ex.sets || []).length, 0);
      return `${exCount} ${exCount === 1 ? 'Übung' : 'Übungen'} · ${doneSets}/${totalSets} Sätze`;
    }
    const techNames = (s.techniqueIds || [])
      .map((id) => getTechnique(id)?.name)
      .filter(Boolean);
    const parts = [];
    if (techNames.length > 0) parts.push(techNames.slice(0, 3).join(', ') + (techNames.length > 3 ? ` +${techNames.length - 3}` : ''));
    const sparringCount = (s.sparring || []).filter((r) => String(r.note ?? '').trim() !== '').length || (s.sparring || []).length;
    if (sparringCount > 0) parts.push(`${sparringCount} ${sparringCount === 1 ? 'Sparringrunde' : 'Sparringrunden'}`);
    return parts.join(' · ') || 'Keine Techniken gewählt';
  }

  function renderWeekTab() {
    const today = todayISO();
    const currentWeekStart = startOfWeekMonday(today);
    const isCurrentWeek = weekStart === currentWeekStart;

    const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
    const weekEnd = weekDays[6];
    const weekSessions = state.sessions
      .filter((s) => s.date >= weekStart && s.date <= weekEnd)
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return (b.finishedAt || '').localeCompare(a.finishedAt || '');
      });

    const gymCount = weekSessions.filter((s) => s.type === 'gym').length;
    const wrestlingCount = weekSessions.filter((s) => s.type === 'wrestling').length;
    const wrestlingMin = weekSessions
      .filter((s) => s.type === 'wrestling')
      .reduce((sum, s) => sum + (Number(s.durationMin) || 0), 0);

    // Draft banner
    let draftHTML = '';
    if (state.draft) {
      const dLabel = state.draft.type === 'gym'
        ? `Fitnessstudio · ${state.draft.templateName || 'Training'}`
        : 'Ringen · Freistil';
      draftHTML = `
        <div class="card draft-card mb-4">
          <div class="grow">
            <div class="t-footnote t-accent" style="font-weight:700;text-transform:uppercase;letter-spacing:0.02em;">Laufendes Training</div>
            <div class="t-headline">${esc(dLabel)}</div>
            <div class="t-footnote t-secondary">Nicht abgeschlossener Entwurf</div>
          </div>
          <div class="row">
            <button type="button" class="btn btn--tinted btn--sm" id="draft-discard">Verwerfen</button>
            <button type="button" class="btn btn--prominent btn--sm" id="draft-resume">Fortsetzen</button>
          </div>
        </div>
      `;
    }

    // 7-day calendar cells
    const stripHTML = weekDays.map((iso) => {
      const d = parseISODate(iso);
      const daySess = weekSessions.filter((s) => s.date === iso);
      const hasGym = daySess.some((s) => s.type === 'gym');
      const hasWrestling = daySess.some((s) => s.type === 'wrestling');
      const isToday = iso === today;
      const isSelected = iso === selectedDayISO;
      const labelParts = [fmtDayFull.format(d)];
      if (isToday) labelParts.push('heute');
      if (hasGym) labelParts.push('Fitnessstudio');
      if (hasWrestling) labelParts.push('Ringen');
      if (!hasGym && !hasWrestling) labelParts.push('keine Einheit');

      return `
        <button type="button" class="day-cell ${isToday ? 'is-today' : ''} ${isSelected ? 'is-selected' : ''}" data-day="${iso}" aria-label="${esc(labelParts.join(', '))}" aria-pressed="${isSelected ? 'true' : 'false'}">
          <span class="day-weekday">${esc(fmtDayShort.format(d).replace('.', ''))}</span>
          <span class="day-num">${d.getDate()}</span>
          <span class="day-markers" aria-hidden="true">
            ${hasGym ? `<span class="day-marker day-marker--gym">${ICONS.dumbbell}</span>` : ''}
            ${hasWrestling ? `<span class="day-marker day-marker--wrestling">${ICONS.wrestling}</span>` : ''}
          </span>
        </button>
      `;
    }).join('');

    // Group sessions by day
    const shownDays = selectedDayISO && weekDays.includes(selectedDayISO)
      ? [selectedDayISO]
      : [...weekDays].reverse().filter((iso) => weekSessions.some((s) => s.date === iso));

    let listHTML = '';
    if (weekSessions.length === 0) {
      listHTML = `
        <div class="card empty-state">
          Keine Einheiten in dieser Woche.<br>Tippe oben auf „Training starten“.
        </div>
      `;
    } else if (selectedDayISO && !weekSessions.some((s) => s.date === selectedDayISO)) {
      const dStr = fmtDayFull.format(parseISODate(selectedDayISO));
      listHTML = `
        <div class="card empty-state">
          Am ${esc(dStr)} gibt es keine Einheit.
          <div class="mt-3">
            <button type="button" class="btn btn--tinted btn--sm" id="clear-day-filter">Ganze Woche zeigen</button>
          </div>
        </div>
      `;
    } else {
      listHTML = shownDays.map((iso) => {
        const items = weekSessions.filter((s) => s.date === iso);
        if (!items.length) return '';
        const dTitle = iso === today
          ? `Heute · ${fmtDateShort.format(parseISODate(iso))}`
          : fmtDayFull.format(parseISODate(iso));
        return `
          <div class="list-section-header">
            <span>${esc(dTitle)}</span>
            ${selectedDayISO ? `<button type="button" class="btn btn--plain" style="min-height:44px;margin:-10px -8px -10px 0;text-transform:none;" id="clear-day-filter">Alle Tage</button>` : ''}
          </div>
          <div class="list">
            ${items.map((s) => {
              const isGym = s.type === 'gym';
              const title = isGym
                ? (s.templateName || 'Fitnessstudio')
                : `${Number(s.durationMin) || 0} min · Anstrengung ${Number(s.effort) || 0}/10`;
              const sub = sessionSummaryText(s);
              return `
                <button type="button" class="list-row" data-open-session="${esc(s.id)}">
                  <span class="type-badge ${isGym ? 'type-badge--gym' : 'type-badge--wrestling'}" aria-hidden="true">
                    ${isGym ? ICONS.dumbbell : ICONS.wrestling}
                  </span>
                  <div class="grow">
                    <div class="row" style="gap:6px;margin-bottom:2px;">
                      <span class="pill ${isGym ? 'pill--gym' : 'pill--wrestling'}">${isGym ? 'Fitnessstudio' : 'Ringen'}</span>
                    </div>
                    <div class="t-headline">${esc(title)}</div>
                    <div class="t-footnote t-secondary">${esc(sub)}</div>
                  </div>
                  <span class="chevron" aria-hidden="true">${ICONS.chevRightSm}</span>
                </button>
              `;
            }).join('')}
          </div>
        `;
      }).join('');
    }

    mainEl.innerHTML = `
      <div class="screen-header">
        <h1 class="t-large-title">Woche</h1>
        ${!isCurrentWeek ? `<button type="button" class="btn btn--tinted btn--sm" id="week-today">Heute</button>` : ''}
      </div>

      ${draftHTML}

      <div class="card mb-4">
        <div class="week-nav">
          <button type="button" class="icon-btn icon-btn--surface" id="week-prev" aria-label="Vorwoche">${ICONS.chevLeft}</button>
          <div class="week-range t-tabular">${esc(formatWeekRange(weekStart))}</div>
          <button type="button" class="icon-btn icon-btn--surface" id="week-next" aria-label="Nächste Woche">${ICONS.chevRight}</button>
        </div>
        <div class="week-strip">${stripHTML}</div>
        <div class="t-footnote t-secondary mt-3" style="text-align:center;">
          ${weekSessions.length} ${weekSessions.length === 1 ? 'Einheit' : 'Einheiten'} · ${gymCount}× Fitnessstudio · ${wrestlingCount}× Ringen${wrestlingMin > 0 ? ` (${wrestlingMin} min)` : ''}
        </div>
      </div>

      <div class="mb-6">
        <button type="button" class="btn btn--prominent btn--block" id="btn-start-training">
          ${ICONS.plus}<span>Training starten</span>
        </button>
      </div>

      <div id="week-sessions">${listHTML}</div>
    `;

    mainEl.querySelector('#week-prev')?.addEventListener('click', () => {
      weekStart = addDays(weekStart, -7);
      selectedDayISO = null;
      renderWeekTab();
    });
    mainEl.querySelector('#week-next')?.addEventListener('click', () => {
      weekStart = addDays(weekStart, 7);
      selectedDayISO = null;
      renderWeekTab();
    });
    mainEl.querySelector('#week-today')?.addEventListener('click', () => {
      weekStart = startOfWeekMonday(todayISO());
      selectedDayISO = null;
      renderWeekTab();
    });
    mainEl.querySelectorAll('[data-day]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const iso = btn.dataset.day;
        selectedDayISO = selectedDayISO === iso ? null : iso;
        renderWeekTab();
      });
    });
    mainEl.querySelector('#clear-day-filter')?.addEventListener('click', () => {
      selectedDayISO = null;
      renderWeekTab();
    });
    mainEl.querySelector('#btn-start-training')?.addEventListener('click', () => {
      unlockAudio();
      openStartTrainingActionSheet();
    });
    mainEl.querySelector('#draft-resume')?.addEventListener('click', () => {
      unlockAudio();
      if (!state.draft) return;
      openSessionEditor('new', JSON.parse(JSON.stringify(state.draft)));
    });
    mainEl.querySelector('#draft-discard')?.addEventListener('click', () => {
      openConfirmSheet({
        title: 'Entwurf verwerfen?',
        message: 'Das laufende Training wird gelöscht und kann nicht wiederhergestellt werden.',
        confirmLabel: 'Verwerfen',
        onConfirm: () => {
          state.draft = null;
          save();
          stopRestTimer();
          renderWeekTab();
          showToast('Entwurf verworfen.');
        }
      });
    });
    mainEl.querySelectorAll('[data-open-session]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = state.sessions.find((s) => s.id === btn.dataset.openSession);
        if (found) openSessionEditor('edit', JSON.parse(JSON.stringify(found)));
      });
    });
  }

  function openStartTrainingActionSheet() {
    openActionSheet({
      title: 'Training starten',
      actions: [
        {
          label: 'Fitnessstudio',
          icon: `<span style="color:var(--gym-text);display:inline-flex;">${ICONS.dumbbell}</span>`,
          bold: true,
          onClick: openTemplatePickerSheet
        },
        {
          label: 'Ringen (Freistil)',
          icon: `<span style="color:var(--wrestling-text);display:inline-flex;">${ICONS.wrestling}</span>`,
          bold: true,
          onClick: startNewWrestlingSession
        }
      ]
    });
  }

  function openTemplatePickerSheet() {
    const html = `
      <div class="list" style="margin-bottom:var(--space-3);">
        ${state.templates.map((tpl) => {
          const names = tpl.items.map((it) => getExerciseName(it.exerciseId)).join(', ');
          return `
            <button type="button" class="list-row" data-pick-tpl="${esc(tpl.id)}">
              <div class="grow">
                <div class="t-headline">${esc(tpl.name)}</div>
                <div class="t-footnote t-secondary">${esc(names || 'Keine Übungen')}</div>
              </div>
              <span class="chevron" aria-hidden="true">${ICONS.chevRightSm}</span>
            </button>
          `;
        }).join('')}
        <button type="button" class="list-row" data-pick-tpl="__empty__">
          <div class="grow">
            <div class="t-headline t-accent">Leeres Training</div>
            <div class="t-footnote t-secondary">Übungen selbst hinzufügen</div>
          </div>
          <span class="chevron" aria-hidden="true">${ICONS.chevRightSm}</span>
        </button>
      </div>
    `;
    openSheet({
      title: 'Vorlage wählen',
      contentHTML: html,
      onMount: (root) => {
        root.querySelectorAll('[data-pick-tpl]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const tplId = btn.dataset.pickTpl;
            closeSheet();
            startNewGymSession(tplId === '__empty__' ? null : tplId);
          });
        });
      }
    });
  }

  function startNewGymSession(templateId) {
    const tpl = templateId ? state.templates.find((t) => t.id === templateId) : null;
    const exercises = tpl
      ? tpl.items
          .filter((it) => Boolean(getExercise(it.exerciseId)))
          .map((it) => ({
            exerciseId: it.exerciseId,
            sets: Array.from({ length: Math.max(1, Number(it.sets) || 3) }, () => ({
              weight: '',
              reps: '',
              done: false
            }))
          }))
      : [];
    const session = {
      id: uid(),
      type: 'gym',
      date: todayISO(),
      templateName: tpl ? tpl.name : 'Fitnessstudio',
      startedAt: new Date().toISOString(),
      finishedAt: null,
      exercises
    };
    state.draft = session;
    save();
    openSessionEditor('new', session);
  }

  function startNewWrestlingSession() {
    const session = {
      id: uid(),
      type: 'wrestling',
      date: todayISO(),
      durationMin: 90,
      effort: 7,
      techniqueIds: [],
      sparring: [],
      wentWell: '',
      workingOn: '',
      startedAt: new Date().toISOString(),
      finishedAt: null
    };
    state.draft = session;
    save();
    openSessionEditor('new', session);
  }

  // ---------- Session Editor (Fullscreen) ----------
  function openSessionEditor(mode, sessionData) {
    activeSession = { mode, data: sessionData, dirty: false };
    sessionOverlayEl.hidden = false;
    document.body.style.overflow = 'hidden';
    renderSessionEditor();
    sessionOverlayEl.scrollTop = 0;
  }

  function closeSessionEditor() {
    activeSession = null;
    sessionOverlayEl.hidden = true;
    sessionOverlayEl.innerHTML = '';
    document.body.style.overflow = '';
    render();
  }

  function persistDraftIfNew() {
    if (activeSession?.mode === 'new') {
      activeSession.dirty = true;
      state.draft = activeSession.data;
      save();
    } else if (activeSession) {
      activeSession.dirty = true;
    }
  }

  function finishSession() {
    if (!activeSession) return;
    const s = activeSession.data;
    if (!s.date) s.date = todayISO();

    if (s.type === 'gym') {
      // Normalize commas in weight values
      s.exercises.forEach((ex) => {
        ex.sets.forEach((st) => {
          st.weight = normalizeWeight(st.weight);
          st.reps = String(st.reps ?? '').trim();
        });
      });
    } else {
      s.durationMin = Math.max(1, Math.min(600, Number(s.durationMin) || 90));
      s.effort = Math.max(1, Math.min(10, Number(s.effort) || 5));
      s.sparring = (s.sparring || []).filter((r) => String(r.note ?? '').trim() !== '');
      s.wentWell = String(s.wentWell ?? '').trim();
      s.workingOn = String(s.workingOn ?? '').trim();
    }

    if (activeSession.mode === 'new') {
      s.finishedAt = new Date().toISOString();
      state.sessions.push(s);
      state.draft = null;
      stopRestTimer();
    } else {
      const idx = state.sessions.findIndex((item) => item.id === s.id);
      if (idx >= 0) state.sessions[idx] = s;
    }
    save();
    weekStart = startOfWeekMonday(s.date);
    selectedDayISO = null;
    activeTab = 'week';
    tabbarEl.querySelectorAll('.tab').forEach((btn) => {
      if (btn.dataset.tab === 'week') btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
    closeSessionEditor();
    showToast('Training gespeichert.');
  }

  function cancelSession() {
    if (!activeSession) return;
    const isNew = activeSession.mode === 'new';
    const ask = isNew || activeSession.dirty;
    if (!ask) {
      closeSessionEditor();
      return;
    }
    if (isNew) {
      openConfirmSheet({
        title: 'Training abbrechen?',
        message: 'Soll der Entwurf verworfen werden oder für später gespeichert bleiben?',
        confirmLabel: 'Entwurf verwerfen',
        onConfirm: () => {
          state.draft = null;
          save();
          stopRestTimer();
          closeSessionEditor();
          showToast('Training abgebrochen.');
        }
      });
    } else {
      openConfirmSheet({
        title: 'Änderungen verwerfen?',
        message: 'Nicht gespeicherte Änderungen gehen verloren.',
        confirmLabel: 'Verwerfen',
        onConfirm: closeSessionEditor
      });
    }
  }

  function deleteCurrentSession() {
    if (!activeSession || activeSession.mode !== 'edit') return;
    openConfirmSheet({
      title: 'Einheit löschen?',
      message: 'Diese Trainingseinheit wird dauerhaft entfernt.',
      confirmLabel: 'Löschen',
      onConfirm: () => {
        state.sessions = state.sessions.filter((s) => s.id !== activeSession.data.id);
        save();
        closeSessionEditor();
        showToast('Einheit gelöscht.');
      }
    });
  }

  function renderSessionEditor() {
    if (!activeSession) return;
    if (activeSession.data.type === 'gym') renderGymSessionEditor();
    else renderWrestlingSessionEditor();
    renderRestTimer();
  }

  // ----- Fitnessstudio Editor -----
  function renderGymSessionEditor() {
    const s = activeSession.data;
    const excludeId = activeSession.mode === 'edit' ? s.id : null;

    const exCardsHTML = s.exercises.map((ex, exIdx) => {
      const name = getExerciseName(ex.exerciseId);
      const last = getLastGymExerciseSets(ex.exerciseId, excludeId);
      const summary = formatLastSetsSummary(last);

      const setsHTML = ex.sets.map((st, stIdx) => {
        const prevSet = last?.sets[stIdx] || last?.sets[last.sets.length - 1] || null;
        const wPh = prevSet?.weight ? String(prevSet.weight) : 'kg';
        const rPh = prevSet?.reps ? String(prevSet.reps) : 'Wdh.';
        return `
          <div class="set-row ${st.done ? 'is-done' : ''}" data-ex="${exIdx}" data-st="${stIdx}">
            <span class="set-num">${stIdx + 1}</span>
            <input type="text" class="set-input" inputmode="decimal" value="${esc(st.weight)}" placeholder="${esc(wPh)}" aria-label="${esc(name)} Satz ${stIdx + 1} Gewicht in kg" data-field="weight">
            <input type="text" class="set-input" inputmode="numeric" value="${esc(st.reps)}" placeholder="${esc(rPh)}" aria-label="${esc(name)} Satz ${stIdx + 1} Wiederholungen" data-field="reps">
            <button type="button" class="check-btn" data-toggle-done aria-pressed="${st.done ? 'true' : 'false'}" aria-label="Satz ${stIdx + 1} ${st.done ? 'als unerledigt markieren' : 'erledigt'}">
              <span class="check-circle">${ICONS.check}</span>
            </button>
            <button type="button" class="icon-btn icon-btn--muted" data-remove-set aria-label="Satz ${stIdx + 1} entfernen">${ICONS.trash}</button>
          </div>
        `;
      }).join('');

      return `
        <section class="card stack-sm" aria-label="${esc(name)}">
          <div class="row-between">
            <h2 class="t-title-3">${esc(name)}</h2>
            <button type="button" class="icon-btn icon-btn--muted" data-remove-ex="${exIdx}" aria-label="${esc(name)} entfernen">${ICONS.trash}</button>
          </div>

          <div class="exercise-history">
            ${last
              ? `<span><strong>Letztes Mal:</strong> ${esc(summary)}</span>
                 <button type="button" class="btn btn--tinted btn--sm" data-copy-last="${exIdx}">
                   ${ICONS.repeat}<span>Wie letztes Mal</span>
                 </button>`
              : `<span>Noch kein Verlauf für diese Übung.</span>`
            }
          </div>

          <div class="sets-head" aria-hidden="true">
            <span>Satz</span>
            <span>kg</span>
            <span>Wdh.</span>
            <span>OK</span>
            <span></span>
          </div>

          <div>${setsHTML}</div>

          <div class="mt-2">
            <button type="button" class="btn btn--plain btn--sm" data-add-set="${exIdx}">
              ${ICONS.plus}<span>Satz hinzufügen</span>
            </button>
          </div>
        </section>
      `;
    }).join('');

    sessionOverlayEl.innerHTML = `
      <header class="toolbar glass">
        <div class="toolbar-left">
          <button type="button" class="btn btn--plain" id="sess-cancel">Abbrechen</button>
        </div>
        <div id="session-title" class="toolbar-title">${esc(s.templateName || 'Fitnessstudio')}</div>
        <div class="toolbar-right">
          <button type="button" class="btn btn--plain-strong" id="sess-done">Fertig</button>
        </div>
      </header>

      <div class="session-body">
        <div class="card card--tight row-between" style="flex-wrap:wrap;gap:var(--space-3);">
          <div class="row" style="gap:var(--space-2);">
            <label for="gym-date" class="t-footnote t-secondary" style="font-weight:600;">Datum</label>
            <input id="gym-date" type="date" class="field" style="width:auto;min-width:150px;" value="${esc(s.date)}">
          </div>
          <button type="button" class="btn btn--tinted btn--sm" id="gym-start-rest">
            ${ICONS.timer}<span>Pause starten</span>
          </button>
        </div>

        ${exCardsHTML || `<div class="card empty-state">Noch keine Übungen. Füge unten deine erste Übung hinzu.</div>`}

        <button type="button" class="btn btn--tinted btn--block" id="gym-add-ex">
          ${ICONS.plus}<span>Übung hinzufügen</span>
        </button>

        ${activeSession.mode === 'edit' ? `
          <button type="button" class="btn btn--destructive-tinted btn--block mt-2" id="sess-delete">
            ${ICONS.trash}<span>Einheit löschen</span>
          </button>
        ` : ''}
      </div>
    `;

    bindCommonSessionToolbar();

    sessionOverlayEl.querySelector('#gym-date')?.addEventListener('change', (e) => {
      s.date = e.target.value || todayISO();
      persistDraftIfNew();
    });

    sessionOverlayEl.querySelector('#gym-start-rest')?.addEventListener('click', () => {
      startRestTimer(state.settings.restSeconds);
    });

    sessionOverlayEl.querySelector('#gym-add-ex')?.addEventListener('click', () => {
      openExercisePickerSheet((exerciseId) => {
        s.exercises.push({
          exerciseId,
          sets: [
            { weight: '', reps: '', done: false },
            { weight: '', reps: '', done: false },
            { weight: '', reps: '', done: false }
          ]
        });
        persistDraftIfNew();
        renderGymSessionEditor();
      });
    });

    sessionOverlayEl.querySelectorAll('[data-remove-ex]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.removeEx);
        s.exercises.splice(idx, 1);
        persistDraftIfNew();
        renderGymSessionEditor();
      });
    });

    sessionOverlayEl.querySelectorAll('[data-copy-last]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const exIdx = Number(btn.dataset.copyLast);
        const ex = s.exercises[exIdx];
        const last = getLastGymExerciseSets(ex.exerciseId, excludeId);
        if (!last) return;
        ex.sets = last.sets.map((st) => ({
          weight: String(st.weight ?? ''),
          reps: String(st.reps ?? ''),
          done: false
        }));
        persistDraftIfNew();
        renderGymSessionEditor();
        showToast('Werte vom letzten Mal übernommen.');
      });
    });

    sessionOverlayEl.querySelectorAll('[data-add-set]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const exIdx = Number(btn.dataset.addSet);
        const ex = s.exercises[exIdx];
        const prev = ex.sets[ex.sets.length - 1];
        ex.sets.push({
          weight: prev ? String(prev.weight ?? '') : '',
          reps: prev ? String(prev.reps ?? '') : '',
          done: false
        });
        persistDraftIfNew();
        renderGymSessionEditor();
      });
    });

    sessionOverlayEl.querySelectorAll('.set-row').forEach((row) => {
      const exIdx = Number(row.dataset.ex);
      const stIdx = Number(row.dataset.st);
      const st = s.exercises[exIdx].sets[stIdx];

      row.querySelector('[data-field="weight"]')?.addEventListener('input', (e) => {
        st.weight = e.target.value;
        persistDraftIfNew();
      });
      row.querySelector('[data-field="reps"]')?.addEventListener('input', (e) => {
        st.reps = e.target.value;
        persistDraftIfNew();
      });
      row.querySelector('[data-toggle-done]')?.addEventListener('click', () => {
        const next = !st.done;
        st.done = next;
        // Fill placeholder values if user checks an empty set? Leave empty unless typed to avoid fake data.
        persistDraftIfNew();
        if (next) {
          startRestTimer(state.settings.restSeconds);
        }
        renderGymSessionEditor();
      });
      row.querySelector('[data-remove-set]')?.addEventListener('click', () => {
        s.exercises[exIdx].sets.splice(stIdx, 1);
        persistDraftIfNew();
        renderGymSessionEditor();
      });
    });
  }

  // ----- Ringen Editor -----
  function renderWrestlingSessionEditor() {
    const s = activeSession.data;
    const excludeId = activeSession.mode === 'edit' ? s.id : null;
    const lastFocus = getLastWorkingOn(excludeId);

    const chipsHTML = (s.techniqueIds || []).map((id) => {
      const tech = getTechnique(id);
      if (!tech) return '';
      return `
        <span class="chip">
          <span>${esc(tech.name)}</span>
          <button type="button" class="chip-remove" data-remove-tech="${esc(id)}" aria-label="${esc(tech.name)} entfernen">${ICONS.close}</button>
        </span>
      `;
    }).join('');

    const effortButtonsHTML = Array.from({ length: 10 }, (_, i) => i + 1).map((n) => `
      <button type="button" class="effort-btn" data-effort="${n}" aria-pressed="${Number(s.effort) === n ? 'true' : 'false'}">${n}</button>
    `).join('');

    const sparringHTML = (s.sparring || []).map((round, i) => `
      <div class="sparring-row" data-round="${i}">
        <span class="sparring-label">Runde ${i + 1}</span>
        <input type="text" class="field" value="${esc(round.note)}" placeholder="Notiz zur Runde" aria-label="Notiz Runde ${i + 1}">
        <button type="button" class="icon-btn icon-btn--muted" data-remove-round="${i}" aria-label="Runde ${i + 1} entfernen">${ICONS.trash}</button>
      </div>
    `).join('');

    sessionOverlayEl.innerHTML = `
      <header class="toolbar glass">
        <div class="toolbar-left">
          <button type="button" class="btn btn--plain" id="sess-cancel">Abbrechen</button>
        </div>
        <div id="session-title" class="toolbar-title">Ringen</div>
        <div class="toolbar-right">
          <button type="button" class="btn btn--plain-strong" id="sess-done">Fertig</button>
        </div>
      </header>

      <div class="session-body">
        ${lastFocus ? `
          <aside class="focus-card" aria-label="Letzter Schwerpunkt">
            <div class="focus-card-title">
              ${ICONS.target}
              <span>Daran arbeite ich</span>
            </div>
            <p class="focus-card-text">${esc(lastFocus.workingOn)}</p>
            <div class="t-caption-1 t-secondary mt-2">Vom ${esc(fmtDateMedium.format(parseISODate(lastFocus.date)))}</div>
          </aside>
        ` : ''}

        <div class="card stack-md">
          <div>
            <label for="wr-date" class="field-label">Datum</label>
            <input id="wr-date" type="date" class="field" value="${esc(s.date)}">
          </div>

          <div>
            <label for="wr-duration" class="field-label">Dauer (Minuten)</label>
            <div class="duration-quick">
              <button type="button" class="btn btn--neutral btn--sm" data-dur-delta="-15" aria-label="15 Minuten weniger">−15</button>
              <button type="button" class="btn btn--neutral btn--sm" data-dur-delta="-5" aria-label="5 Minuten weniger">−5</button>
              <input id="wr-duration" type="number" inputmode="numeric" min="1" max="600" class="field duration-input" value="${esc(s.durationMin)}">
              <button type="button" class="btn btn--neutral btn--sm" data-dur-delta="5" aria-label="5 Minuten mehr">+5</button>
              <button type="button" class="btn btn--neutral btn--sm" data-dur-delta="15" aria-label="15 Minuten mehr">+15</button>
            </div>
          </div>
        </div>

        <div class="card stack-sm">
          <div class="row-between">
            <span class="field-label" style="margin:0;">Anstrengung</span>
            <span id="wr-effort-label" class="t-headline t-tabular">${Number(s.effort) || 7} von 10 · ${esc(effortLabel(s.effort))}</span>
          </div>
          <div class="effort-grid" role="group" aria-label="Anstrengung von 1 bis 10">
            ${effortButtonsHTML}
          </div>
        </div>

        <div class="card stack-sm">
          <span class="field-label" style="margin:0;">Geübte Techniken</span>
          ${chipsHTML ? `<div class="chip-group">${chipsHTML}</div>` : `<div class="t-footnote t-secondary">Noch keine Techniken ausgewählt.</div>`}
          <button type="button" class="btn btn--tinted btn--block mt-2" id="wr-add-tech">
            ${ICONS.plus}<span>Technik hinzufügen</span>
          </button>
        </div>

        <div class="card stack-sm">
          <span class="field-label" style="margin:0;">Sparringrunden</span>
          ${sparringHTML ? `<div class="stack-sm">${sparringHTML}</div>` : `<div class="t-footnote t-secondary">Noch keine Sparringrunden eingetragen.</div>`}
          <button type="button" class="btn btn--tinted btn--sm mt-2" id="wr-add-round" style="align-self:flex-start;">
            ${ICONS.plus}<span>Runde hinzufügen</span>
          </button>
        </div>

        <div class="card stack-md">
          <div>
            <label for="wr-well" class="field-label">Das lief gut</label>
            <textarea id="wr-well" class="field-textarea" placeholder="Was hat heute geklappt?">${esc(s.wentWell)}</textarea>
          </div>
          <div>
            <label for="wr-work" class="field-label">Daran arbeite ich</label>
            <textarea id="wr-work" class="field-textarea" placeholder="Wird beim Start der nächsten Ringen-Einheit oben angezeigt">${esc(s.workingOn)}</textarea>
          </div>
        </div>

        ${activeSession.mode === 'edit' ? `
          <button type="button" class="btn btn--destructive-tinted btn--block" id="sess-delete">
            ${ICONS.trash}<span>Einheit löschen</span>
          </button>
        ` : ''}
      </div>
    `;

    bindCommonSessionToolbar();

    sessionOverlayEl.querySelector('#wr-date')?.addEventListener('change', (e) => {
      s.date = e.target.value || todayISO();
      persistDraftIfNew();
    });

    const durInput = sessionOverlayEl.querySelector('#wr-duration');
    durInput?.addEventListener('input', (e) => {
      s.durationMin = e.target.value === '' ? '' : Math.max(1, Math.min(600, Number(e.target.value) || 1));
      persistDraftIfNew();
    });
    sessionOverlayEl.querySelectorAll('[data-dur-delta]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = Math.max(5, Math.min(600, (Number(s.durationMin) || 0) + Number(btn.dataset.durDelta)));
        s.durationMin = next;
        if (durInput) durInput.value = next;
        persistDraftIfNew();
      });
    });

    sessionOverlayEl.querySelectorAll('[data-effort]').forEach((btn) => {
      btn.addEventListener('click', () => {
        s.effort = Number(btn.dataset.effort);
        persistDraftIfNew();
        sessionOverlayEl.querySelectorAll('[data-effort]').forEach((b) => {
          b.setAttribute('aria-pressed', Number(b.dataset.effort) === s.effort ? 'true' : 'false');
        });
        const lbl = sessionOverlayEl.querySelector('#wr-effort-label');
        if (lbl) lbl.textContent = `${s.effort} von 10 · ${effortLabel(s.effort)}`;
      });
    });

    sessionOverlayEl.querySelector('#wr-add-tech')?.addEventListener('click', () => {
      openTechniquePickerSheet(s);
    });
    sessionOverlayEl.querySelectorAll('[data-remove-tech]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.removeTech;
        s.techniqueIds = (s.techniqueIds || []).filter((t) => t !== id);
        persistDraftIfNew();
        renderWrestlingSessionEditor();
      });
    });

    sessionOverlayEl.querySelector('#wr-add-round')?.addEventListener('click', () => {
      s.sparring = s.sparring || [];
      s.sparring.push({ note: '' });
      persistDraftIfNew();
      renderWrestlingSessionEditor();
      const inputs = sessionOverlayEl.querySelectorAll('.sparring-row input');
      inputs[inputs.length - 1]?.focus();
    });
    sessionOverlayEl.querySelectorAll('.sparring-row').forEach((row) => {
      const idx = Number(row.dataset.round);
      row.querySelector('input')?.addEventListener('input', (e) => {
        s.sparring[idx].note = e.target.value;
        persistDraftIfNew();
      });
      row.querySelector('[data-remove-round]')?.addEventListener('click', () => {
        s.sparring.splice(idx, 1);
        persistDraftIfNew();
        renderWrestlingSessionEditor();
      });
    });

    sessionOverlayEl.querySelector('#wr-well')?.addEventListener('input', (e) => {
      s.wentWell = e.target.value;
      persistDraftIfNew();
    });
    sessionOverlayEl.querySelector('#wr-work')?.addEventListener('input', (e) => {
      s.workingOn = e.target.value;
      persistDraftIfNew();
    });
  }

  function bindCommonSessionToolbar() {
    sessionOverlayEl.querySelector('#sess-cancel')?.addEventListener('click', cancelSession);
    sessionOverlayEl.querySelector('#sess-done')?.addEventListener('click', finishSession);
    sessionOverlayEl.querySelector('#sess-delete')?.addEventListener('click', deleteCurrentSession);
  }

  // ----- Technique Multi-Select Picker Sheet (with inline create) -----
  function openTechniquePickerSheet(sessionObj) {
    let query = '';
    let newCatId = '';

    function renderPickerBody(root) {
      const q = query.trim().toLowerCase();
      const selectedSet = new Set(sessionObj.techniqueIds || []);
      const filtered = state.techniques.filter((t) => {
        if (!q) return true;
        return t.name.toLowerCase().includes(q) || (t.notes || '').toLowerCase().includes(q);
      });
      const exactMatch = q !== '' && state.techniques.some((t) => t.name.trim().toLowerCase() === q);

      const groups = [
        ...state.categories.map((c) => ({ id: c.id, name: c.name, items: filtered.filter((t) => t.categoryId === c.id) })),
        {
          id: null,
          name: 'Ohne Kategorie',
          items: filtered.filter((t) => !t.categoryId || !getCategory(t.categoryId))
        }
      ].filter((g) => g.items.length > 0);

      const listContainer = root.querySelector('#tech-picker-results');
      if (!listContainer) return;

      const createHTML = q && !exactMatch ? `
        <div class="card card--tight stack-sm mb-3">
          <div class="t-footnote t-secondary">Nicht gefunden? Direkt anlegen und auswählen:</div>
          <select id="quick-tech-cat" class="field-select" aria-label="Kategorie für neue Technik">
            <option value="">Ohne Kategorie</option>
            ${state.categories.map((c) => `<option value="${esc(c.id)}" ${newCatId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
          </select>
          <button type="button" class="btn btn--prominent btn--block" id="quick-tech-create">
            „${esc(query.trim())}“ als neue Technik anlegen
          </button>
        </div>
      ` : '';

      const groupsHTML = groups.length > 0
        ? groups.map((g) => `
            <div class="list-section-header">${esc(g.name)}</div>
            <div class="list" style="margin-bottom:var(--space-3);">
              ${g.items.map((t) => {
                const isSel = selectedSet.has(t.id);
                return `
                  <button type="button" class="list-row" data-toggle-tech="${esc(t.id)}" aria-pressed="${isSel ? 'true' : 'false'}">
                    <div class="grow">
                      <div class="t-body" style="font-weight:${isSel ? '600' : '400'};">${esc(t.name)}</div>
                      ${t.notes ? `<div class="t-caption-1 t-secondary">${esc(t.notes.slice(0, 60))}</div>` : ''}
                    </div>
                    <span class="check-circle" style="${isSel ? 'background:var(--wrestling-fill);border-color:var(--wrestling-fill);color:#fff;' : ''}" aria-hidden="true">${ICONS.check}</span>
                  </button>
                `;
              }).join('')}
            </div>
          `).join('')
        : (!createHTML ? `<div class="empty-state">Keine passenden Techniken gefunden.</div>` : '');

      listContainer.innerHTML = createHTML + groupsHTML;

      listContainer.querySelector('#quick-tech-cat')?.addEventListener('change', (e) => {
        newCatId = e.target.value;
      });
      listContainer.querySelector('#quick-tech-create')?.addEventListener('click', () => {
        const name = query.trim();
        if (!name) return;
        const created = { id: uid(), name, categoryId: newCatId || null, notes: '' };
        state.techniques.push(created);
        sessionObj.techniqueIds = sessionObj.techniqueIds || [];
        if (!sessionObj.techniqueIds.includes(created.id)) sessionObj.techniqueIds.push(created.id);
        persistDraftIfNew();
        save();
        query = '';
        const input = root.querySelector('#tech-picker-search');
        if (input) input.value = '';
        renderPickerBody(root);
        renderWrestlingSessionEditor();
        showToast(`„${name}“ angelegt.`);
      });

      listContainer.querySelectorAll('[data-toggle-tech]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.toggleTech;
          sessionObj.techniqueIds = sessionObj.techniqueIds || [];
          const idx = sessionObj.techniqueIds.indexOf(id);
          if (idx >= 0) sessionObj.techniqueIds.splice(idx, 1);
          else sessionObj.techniqueIds.push(id);
          persistDraftIfNew();
          renderPickerBody(root);
          renderWrestlingSessionEditor();
        });
      });
    }

    openSheet({
      title: 'Techniken auswählen',
      contentHTML: `
        <div class="search-wrap">
          <span class="search-icon" aria-hidden="true">${ICONS.search}</span>
          <input id="tech-picker-search" type="search" class="field" placeholder="Technik suchen / anlegen" aria-label="Technik suchen">
        </div>
        <div id="tech-picker-results"></div>
        <button type="button" class="btn btn--prominent btn--block mt-2" data-sheet-close>Fertig</button>
      `,
      onMount: (root) => {
        const input = root.querySelector('#tech-picker-search');
        input?.addEventListener('input', (e) => {
          query = e.target.value;
          renderPickerBody(root);
        });
        renderPickerBody(root);
        input?.focus();
      }
    });
  }

  // ----- Exercise Picker Sheet (with inline create) -----
  function openExercisePickerSheet(onSelect) {
    let query = '';

    function renderList(root) {
      const q = query.trim().toLowerCase();
      const active = getActiveExercises().filter((e) => !q || e.name.toLowerCase().includes(q));
      const exact = q && state.exercises.some((e) => !e.archived && e.name.trim().toLowerCase() === q);
      const wrap = root.querySelector('#ex-picker-results');
      if (!wrap) return;

      wrap.innerHTML = `
        ${q && !exact ? `
          <button type="button" class="btn btn--prominent btn--block mb-3" id="ex-picker-create">
            „${esc(query.trim())}“ als neue Übung anlegen
          </button>
        ` : ''}
        <div class="list" style="margin-bottom:0;">
          ${active.map((ex) => `
            <button type="button" class="list-row" data-pick-ex="${esc(ex.id)}">
              <span class="t-body">${esc(ex.name)}</span>
              <span class="chevron" aria-hidden="true">${ICONS.plus}</span>
            </button>
          `).join('') || `<div class="empty-state">Keine Übungen gefunden.</div>`}
        </div>
      `;

      wrap.querySelector('#ex-picker-create')?.addEventListener('click', () => {
        const name = query.trim();
        if (!name) return;
        const created = { id: uid(), name, archived: false };
        state.exercises.push(created);
        save();
        closeSheet();
        onSelect(created.id);
        showToast(`Übung „${name}“ angelegt.`);
      });

      wrap.querySelectorAll('[data-pick-ex]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.dataset.pickEx;
          closeSheet();
          onSelect(id);
        });
      });
    }

    openSheet({
      title: 'Übung hinzufügen',
      contentHTML: `
        <div class="search-wrap">
          <span class="search-icon" aria-hidden="true">${ICONS.search}</span>
          <input id="ex-picker-search" type="search" class="field" placeholder="Übung suchen oder anlegen" aria-label="Übung suchen">
        </div>
        <div id="ex-picker-results"></div>
      `,
      onMount: (root) => {
        const input = root.querySelector('#ex-picker-search');
        input?.addEventListener('input', (e) => {
          query = e.target.value;
          renderList(root);
        });
        renderList(root);
      }
    });
  }

  // ---------- TAB 2: Pläne ----------
  function renderPlansTab() {
    const activeExercises = getActiveExercises();

    mainEl.innerHTML = `
      <div class="screen-header">
        <h1 class="t-large-title">Pläne</h1>
      </div>

      <div class="list-section-header">
        <span>Vorlagen</span>
      </div>
      <div class="list">
        ${state.templates.map((tpl) => {
          const exSummary = tpl.items
            .filter((it) => Boolean(getExercise(it.exerciseId)))
            .map((it) => `${getExerciseName(it.exerciseId)} (${it.sets}×)`)
            .join(', ');
          return `
            <button type="button" class="list-row" data-edit-tpl="${esc(tpl.id)}">
              <div class="grow">
                <div class="t-headline">${esc(tpl.name)}</div>
                <div class="t-footnote t-secondary">${esc(exSummary || 'Noch keine Übungen')}</div>
              </div>
              <span class="chevron" aria-hidden="true">${ICONS.chevRightSm}</span>
            </button>
          `;
        }).join('')}
        <button type="button" class="list-row list-row-action" id="btn-add-tpl">
          <span class="row" style="gap:8px;">${ICONS.plus}<span>Vorlage hinzufügen</span></span>
        </button>
      </div>

      <div class="list-section-header">
        <span>Übungen</span>
      </div>
      <div class="list">
        ${activeExercises.map((ex) => `
          <button type="button" class="list-row" data-edit-ex="${esc(ex.id)}">
            <span class="t-body">${esc(ex.name)}</span>
            <span class="chevron" aria-hidden="true">${ICONS.chevRightSm}</span>
          </button>
        `).join('')}
        <button type="button" class="list-row list-row-action" id="btn-add-ex">
          <span class="row" style="gap:8px;">${ICONS.plus}<span>Übung hinzufügen</span></span>
        </button>
      </div>

      <div class="list-section-header">
        <span>Pausen-Timer</span>
      </div>
      <div class="list">
        <div class="list-row">
          <div>
            <div class="t-body">Standardpause</div>
            <div class="t-footnote t-secondary">Startet beim Abhaken eines Satzes</div>
          </div>
          <div class="stepper" role="group" aria-label="Standardpause einstellen">
            <button type="button" id="rest-minus" aria-label="15 Sekunden weniger" ${state.settings.restSeconds <= 30 ? 'disabled' : ''}>−</button>
            <span class="stepper-val" id="rest-val">${esc(formatRestSetting(state.settings.restSeconds))}</span>
            <button type="button" id="rest-plus" aria-label="15 Sekunden mehr" ${state.settings.restSeconds >= 300 ? 'disabled' : ''}>+</button>
          </div>
        </div>
      </div>

      <div class="list-section-header">
        <span>Daten</span>
      </div>
      <div class="list">
        <button type="button" class="list-row" id="btn-export">
          <span class="row" style="gap:10px;color:var(--accent-text);font-weight:500;">${ICONS.download}<span>Daten exportieren</span></span>
          <span class="t-footnote t-secondary">JSON</span>
        </button>
        <button type="button" class="list-row" id="btn-import">
          <span class="row" style="gap:10px;color:var(--accent-text);font-weight:500;">${ICONS.upload}<span>Daten importieren</span></span>
          <span class="t-footnote t-secondary">JSON</span>
        </button>
      </div>
      <p class="t-footnote t-secondary" style="margin:-12px 16px 0;">
        Alle Trainingsdaten bleiben ausschließlich lokal auf diesem Gerät gespeichert. Nutze den Export regelmäßig als Backup.
      </p>
    `;

    mainEl.querySelectorAll('[data-edit-tpl]').forEach((btn) => {
      btn.addEventListener('click', () => openTemplateEditorSheet(btn.dataset.editTpl));
    });
    mainEl.querySelector('#btn-add-tpl')?.addEventListener('click', () => {
      const created = { id: uid(), name: 'Neue Vorlage', items: [] };
      state.templates.push(created);
      save();
      openTemplateEditorSheet(created.id, true);
    });

    mainEl.querySelectorAll('[data-edit-ex]').forEach((btn) => {
      btn.addEventListener('click', () => openExerciseEditorSheet(btn.dataset.editEx));
    });
    mainEl.querySelector('#btn-add-ex')?.addEventListener('click', openAddExerciseSheet);

    mainEl.querySelector('#rest-minus')?.addEventListener('click', () => {
      state.settings.restSeconds = Math.max(30, state.settings.restSeconds - 15);
      save();
      renderPlansTab();
    });
    mainEl.querySelector('#rest-plus')?.addEventListener('click', () => {
      state.settings.restSeconds = Math.min(300, state.settings.restSeconds + 15);
      save();
      renderPlansTab();
    });

    mainEl.querySelector('#btn-export')?.addEventListener('click', exportData);
    mainEl.querySelector('#btn-import')?.addEventListener('click', () => {
      importInputEl.value = '';
      importInputEl.click();
    });
  }

  function openTemplateEditorSheet(templateId, isNew = false) {
    const tpl = state.templates.find((t) => t.id === templateId);
    if (!tpl) return;

    function renderSheetContent(root) {
      const wrap = root.querySelector('#tpl-editor-body');
      if (!wrap) return;
      wrap.innerHTML = `
        <div>
          <label for="tpl-name" class="field-label">Name</label>
          <input id="tpl-name" type="text" class="field" value="${esc(tpl.name)}" placeholder="z. B. Oberkörper">
        </div>

        <div class="list-section-header" style="padding:var(--space-2) 4px 0;">Übungen in dieser Vorlage</div>
        <div class="list" style="margin-bottom:0;">
          ${tpl.items.map((it, idx) => `
            <div class="list-row" style="flex-wrap:wrap;gap:var(--space-2);">
              <div class="grow">
                <div class="t-headline">${esc(getExerciseName(it.exerciseId))}</div>
              </div>
              <div class="row" style="gap:4px;">
                <div class="stepper" role="group" aria-label="Sätze für ${esc(getExerciseName(it.exerciseId))}">
                  <button type="button" data-tpl-sets="-1" data-idx="${idx}" aria-label="Ein Satz weniger" ${it.sets <= 1 ? 'disabled' : ''}>−</button>
                  <span class="stepper-val" style="min-width:36px;">${it.sets}</span>
                  <button type="button" data-tpl-sets="1" data-idx="${idx}" aria-label="Ein Satz mehr">+</button>
                </div>
                <button type="button" class="icon-btn icon-btn--muted" data-tpl-up="${idx}" aria-label="Nach oben" ${idx === 0 ? 'disabled' : ''}>${ICONS.arrowUp}</button>
                <button type="button" class="icon-btn icon-btn--muted" data-tpl-down="${idx}" aria-label="Nach unten" ${idx === tpl.items.length - 1 ? 'disabled' : ''}>${ICONS.arrowDown}</button>
                <button type="button" class="icon-btn icon-btn--danger" data-tpl-del="${idx}" aria-label="Entfernen">${ICONS.trash}</button>
              </div>
            </div>
          `).join('') || `<div class="empty-state">Noch keine Übungen hinzugefügt.</div>`}
        </div>

        <button type="button" class="btn btn--tinted btn--block" id="tpl-add-ex">
          ${ICONS.plus}<span>Übung hinzufügen</span>
        </button>

        <button type="button" class="btn btn--destructive-tinted btn--block" id="tpl-delete">
          ${ICONS.trash}<span>Vorlage löschen</span>
        </button>
      `;

      const nameEl = wrap.querySelector('#tpl-name');
      nameEl?.addEventListener('input', (e) => {
        tpl.name = e.target.value;
        save();
        renderPlansTab();
      });

      wrap.querySelectorAll('[data-tpl-sets]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.idx);
          const delta = Number(btn.dataset.tplSets);
          tpl.items[idx].sets = Math.max(1, Math.min(20, tpl.items[idx].sets + delta));
          save();
          renderPlansTab();
          renderSheetContent(root);
        });
      });

      wrap.querySelectorAll('[data-tpl-up]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.tplUp);
          if (idx <= 0) return;
          [tpl.items[idx - 1], tpl.items[idx]] = [tpl.items[idx], tpl.items[idx - 1]];
          save();
          renderPlansTab();
          renderSheetContent(root);
        });
      });

      wrap.querySelectorAll('[data-tpl-down]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.tplDown);
          if (idx >= tpl.items.length - 1) return;
          [tpl.items[idx], tpl.items[idx + 1]] = [tpl.items[idx + 1], tpl.items[idx]];
          save();
          renderPlansTab();
          renderSheetContent(root);
        });
      });

      wrap.querySelectorAll('[data-tpl-del]').forEach((btn) => {
        btn.addEventListener('click', () => {
          tpl.items.splice(Number(btn.dataset.tplDel), 1);
          save();
          renderPlansTab();
          renderSheetContent(root);
        });
      });

      wrap.querySelector('#tpl-add-ex')?.addEventListener('click', () => {
        openExercisePickerSheet((exId) => {
          tpl.items.push({ exerciseId: exId, sets: 3 });
          save();
          renderPlansTab();
          openTemplateEditorSheet(tpl.id);
        });
      });

      wrap.querySelector('#tpl-delete')?.addEventListener('click', () => {
        openConfirmSheet({
          title: 'Vorlage löschen?',
          message: `„${tpl.name}“ wird gelöscht. Abgeschlossene Trainings bleiben erhalten.`,
          confirmLabel: 'Löschen',
          onConfirm: () => {
            state.templates = state.templates.filter((t) => t.id !== tpl.id);
            save();
            renderPlansTab();
            showToast('Vorlage gelöscht.');
          }
        });
      });
    }

    openSheet({
      title: isNew ? 'Neue Vorlage' : 'Vorlage bearbeiten',
      contentHTML: `
        <div id="tpl-editor-body" class="stack-md"></div>
        <button type="button" class="btn btn--prominent btn--block mt-2" data-sheet-close>Fertig</button>
      `,
      onMount: renderSheetContent
    });
  }

  function openAddExerciseSheet() {
    openSheet({
      title: 'Übung hinzufügen',
      card: true,
      contentHTML: `
        <div>
          <label for="new-ex-name" class="field-label">Name der Übung</label>
          <input id="new-ex-name" type="text" class="field" placeholder="z. B. Ausfallschritte">
        </div>
        <button type="button" class="btn btn--prominent btn--block" id="new-ex-save">Speichern</button>
      `,
      onMount: (root) => {
        const input = root.querySelector('#new-ex-name');
        const submit = () => {
          const name = input.value.trim();
          if (!name) return;
          state.exercises.push({ id: uid(), name, archived: false });
          save();
          closeSheet();
          renderPlansTab();
          showToast(`Übung „${name}“ angelegt.`);
        };
        root.querySelector('#new-ex-save')?.addEventListener('click', submit);
        input?.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            submit();
          }
        });
        input?.focus();
      }
    });
  }

  function openExerciseEditorSheet(exerciseId) {
    const ex = getExercise(exerciseId);
    if (!ex) return;
    const usedInTemplates = state.templates.filter((t) => t.items.some((it) => it.exerciseId === ex.id));

    openSheet({
      title: 'Übung bearbeiten',
      card: true,
      contentHTML: `
        <div>
          <label for="edit-ex-name" class="field-label">Name</label>
          <input id="edit-ex-name" type="text" class="field" value="${esc(ex.name)}">
        </div>
        ${usedInTemplates.length > 0
          ? `<div class="t-footnote t-secondary">Verwendet in: ${esc(usedInTemplates.map((t) => t.name).join(', '))}</div>`
          : ''}
        <button type="button" class="btn btn--prominent btn--block" id="edit-ex-save">Speichern</button>
        <button type="button" class="btn btn--destructive-tinted btn--block" id="edit-ex-delete">Übung löschen</button>
      `,
      onMount: (root) => {
        const input = root.querySelector('#edit-ex-name');
        root.querySelector('#edit-ex-save')?.addEventListener('click', () => {
          const next = input.value.trim();
          if (!next) return;
          ex.name = next;
          save();
          closeSheet();
          renderPlansTab();
          showToast('Übung gespeichert.');
        });
        root.querySelector('#edit-ex-delete')?.addEventListener('click', () => {
          const extra = usedInTemplates.length > 0
            ? ` Sie wird auch aus ${usedInTemplates.length} ${usedInTemplates.length === 1 ? 'Vorlage' : 'Vorlagen'} entfernt.`
            : '';
          openConfirmSheet({
            title: 'Übung löschen?',
            message: `„${ex.name}“ wird aus Auswahllisten entfernt. Vergangene Einheiten behalten den Namen.${extra}`,
            confirmLabel: 'Löschen',
            onConfirm: () => {
              ex.archived = true;
              state.templates.forEach((t) => {
                t.items = t.items.filter((it) => it.exerciseId !== ex.id);
              });
              save();
              renderPlansTab();
              showToast('Übung entfernt.');
            }
          });
        });
      }
    });
  }

  // ----- Export & Import -----
  function exportData() {
    try {
      const json = JSON.stringify(state, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `trainingsbuch-${todayISO()}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Backup heruntergeladen.');
    } catch {
      showToast('Export fehlgeschlagen.');
    }
  }

  importInputEl.addEventListener('change', () => {
    const file = importInputEl.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        if (!isValidState(parsed)) {
          showToast('Ungültiges Backup-Format.');
          return;
        }
        const normalized = normalizeLoadedState(parsed);
        openConfirmSheet({
          title: 'Daten ersetzen?',
          message: `Import enthält ${normalized.sessions.length} Einheiten, ${normalized.templates.length} Vorlagen und ${normalized.techniques.length} Techniken. Aktuelle Daten werden ersetzt.`,
          confirmLabel: 'Daten importieren',
          danger: true,
          onConfirm: () => {
            state = normalized;
            save();
            stopRestTimer();
            render();
            showToast('Daten erfolgreich importiert.');
          }
        });
      } catch {
        showToast('Datei konnte nicht gelesen werden.');
      }
    };
    reader.readAsText(file);
  });

  // ---------- TAB 3: Techniken ----------
  function renderTechniquesTab() {
    mainEl.innerHTML = `
      <div class="screen-header">
        <h1 class="t-large-title">Techniken</h1>
      </div>

      <div class="search-wrap mb-3">
        <span class="search-icon" aria-hidden="true">${ICONS.search}</span>
        <input id="tech-search" type="search" class="field" placeholder="Technik oder Notiz suchen" value="${esc(techniqueQuery)}" aria-label="Techniken durchsuchen">
        <button type="button" class="icon-btn icon-btn--muted search-clear" id="tech-search-clear" aria-label="Suche löschen" ${techniqueQuery ? '' : 'hidden'}>${ICONS.close}</button>
      </div>

      <div class="stack-sm mb-4">
        <button type="button" class="btn btn--prominent btn--block" id="btn-add-tech">
          ${ICONS.plus}<span>Technik hinzufügen</span>
        </button>
        <button type="button" class="btn btn--tinted btn--block" id="btn-edit-cats">Kategorien bearbeiten</button>
      </div>

      <div id="tech-list-container"></div>
    `;

    const searchInput = mainEl.querySelector('#tech-search');
    const clearBtn = mainEl.querySelector('#tech-search-clear');

    searchInput?.addEventListener('input', (e) => {
      techniqueQuery = e.target.value;
      clearBtn.hidden = !techniqueQuery;
      renderTechniquesList();
    });
    clearBtn?.addEventListener('click', () => {
      techniqueQuery = '';
      if (searchInput) searchInput.value = '';
      clearBtn.hidden = true;
      renderTechniquesList();
      searchInput?.focus();
    });

    mainEl.querySelector('#btn-add-tech')?.addEventListener('click', openAddTechniqueSheet);
    mainEl.querySelector('#btn-edit-cats')?.addEventListener('click', openCategoriesEditorSheet);

    renderTechniquesList();
  }

  function renderTechniquesList() {
    const container = mainEl.querySelector('#tech-list-container');
    if (!container) return;

    const q = techniqueQuery.trim().toLowerCase();
    const filtered = state.techniques.filter((t) => {
      if (!q) return true;
      return t.name.toLowerCase().includes(q) || (t.notes || '').toLowerCase().includes(q);
    });

    const groups = [
      ...state.categories.map((c) => ({ id: c.id, name: c.name, items: filtered.filter((t) => t.categoryId === c.id) })),
      {
        id: null,
        name: 'Ohne Kategorie',
        items: filtered.filter((t) => !t.categoryId || !getCategory(t.categoryId))
      }
    ].filter((g) => g.items.length > 0);

    if (groups.length === 0) {
      container.innerHTML = `<div class="card empty-state">Keine Techniken gefunden.</div>`;
      return;
    }

    container.innerHTML = groups.map((g) => `
      <div class="list-section-header">
        <span>${esc(g.name)}</span>
        <span>${g.items.length}</span>
      </div>
      <div class="list">
        ${g.items.map((t) => {
          const stats = getTechniqueStats(t.id);
          const preview = (t.notes || '').trim().replace(/\s+/g, ' ');
          return `
            <button type="button" class="list-row" data-open-tech="${esc(t.id)}">
              <div class="grow">
                <div class="t-headline">${esc(t.name)}</div>
                ${preview ? `<div class="t-footnote t-secondary" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(preview)}</div>` : ''}
              </div>
              <div class="row" style="gap:6px;">
                ${stats.count > 0 ? `<span class="pill pill--wrestling t-tabular">${stats.count}×</span>` : ''}
                <span class="chevron" aria-hidden="true">${ICONS.chevRightSm}</span>
              </div>
            </button>
          `;
        }).join('')}
      </div>
    `).join('');

    container.querySelectorAll('[data-open-tech]').forEach((btn) => {
      btn.addEventListener('click', () => openTechniqueDetailSheet(btn.dataset.openTech));
    });
  }

  function openAddTechniqueSheet() {
    openSheet({
      title: 'Technik hinzufügen',
      card: true,
      contentHTML: `
        <div>
          <label for="new-tech-name" class="field-label">Name</label>
          <input id="new-tech-name" type="text" class="field" placeholder="z. B. Überwurf">
        </div>
        <div>
          <label for="new-tech-cat" class="field-label">Kategorie</label>
          <select id="new-tech-cat" class="field-select">
            <option value="">Ohne Kategorie</option>
            ${state.categories.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label for="new-tech-notes" class="field-label">Notizen</label>
          <textarea id="new-tech-notes" class="field-textarea" placeholder="Hinweise, Details, Fehlerquellen"></textarea>
        </div>
        <button type="button" class="btn btn--prominent btn--block" id="new-tech-save">Speichern</button>
      `,
      onMount: (root) => {
        const nameEl = root.querySelector('#new-tech-name');
        root.querySelector('#new-tech-save')?.addEventListener('click', () => {
          const name = nameEl.value.trim();
          if (!name) return;
          state.techniques.push({
            id: uid(),
            name,
            categoryId: root.querySelector('#new-tech-cat').value || null,
            notes: root.querySelector('#new-tech-notes').value
          });
          save();
          closeSheet();
          renderTechniquesList();
          showToast(`Technik „${name}“ angelegt.`);
        });
        nameEl?.focus();
      }
    });
  }

  function openTechniqueDetailSheet(techId) {
    const tech = getTechnique(techId);
    if (!tech) return;
    const stats = getTechniqueStats(tech.id);

    openSheet({
      title: tech.name,
      contentHTML: `
        <div class="card stack-md">
          <div>
            <label for="td-name" class="field-label">Name</label>
            <input id="td-name" type="text" class="field" value="${esc(tech.name)}">
          </div>
          <div>
            <label for="td-cat" class="field-label">Kategorie</label>
            <select id="td-cat" class="field-select">
              <option value="">Ohne Kategorie</option>
              ${state.categories.map((c) => `<option value="${esc(c.id)}" ${tech.categoryId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label for="td-notes" class="field-label">Notizen (speichern automatisch)</label>
            <textarea id="td-notes" class="field-textarea" placeholder="Eigene Notizen, Griffe, Übergänge …">${esc(tech.notes)}</textarea>
          </div>
        </div>

        <div class="list-section-header" style="padding:var(--space-2) 4px 0;">Verlauf</div>
        <div class="card card--tight">
          <div class="t-subhead" style="font-weight:600;">
            ${stats.count > 0
              ? `${stats.count}-mal geübt, zuletzt am ${esc(fmtDateMedium.format(parseISODate(stats.last)))}`
              : 'Noch nicht geübt'}
          </div>
        </div>
        ${stats.sessions.length > 0 ? `
          <div class="list" style="margin-bottom:0;">
            ${stats.sessions.map((sess) => `
              <button type="button" class="list-row" data-jump-session="${esc(sess.id)}">
                <div>
                  <div class="t-body">${esc(fmtDateMedium.format(parseISODate(sess.date)))}</div>
                  <div class="t-footnote t-secondary">${Number(sess.durationMin) || 0} min · Anstrengung ${Number(sess.effort) || 0}/10</div>
                </div>
                <span class="chevron" aria-hidden="true">${ICONS.chevRightSm}</span>
              </button>
            `).join('')}
          </div>
        ` : ''}

        <button type="button" class="btn btn--destructive-tinted btn--block mt-2" id="td-delete">
          ${ICONS.trash}<span>Technik löschen</span>
        </button>
      `,
      onMount: (root) => {
        root.querySelector('#td-name')?.addEventListener('input', (e) => {
          tech.name = e.target.value;
          save();
          renderTechniquesList();
        });
        root.querySelector('#td-cat')?.addEventListener('change', (e) => {
          tech.categoryId = e.target.value || null;
          save();
          renderTechniquesList();
        });
        root.querySelector('#td-notes')?.addEventListener('input', (e) => {
          tech.notes = e.target.value;
          save();
          renderTechniquesList();
        });
        root.querySelectorAll('[data-jump-session]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const found = state.sessions.find((s) => s.id === btn.dataset.jumpSession);
            if (!found) return;
            closeSheet();
            openSessionEditor('edit', JSON.parse(JSON.stringify(found)));
          });
        });
        root.querySelector('#td-delete')?.addEventListener('click', () => {
          openConfirmSheet({
            title: 'Technik löschen?',
            message: `„${tech.name}“ wird aus der Technikliste entfernt. Bestehende Einheiten bleiben erhalten.`,
            confirmLabel: 'Löschen',
            onConfirm: () => {
              state.techniques = state.techniques.filter((t) => t.id !== tech.id);
              save();
              renderTechniquesList();
              showToast('Technik gelöscht.');
            }
          });
        });
      }
    });
  }

  function openCategoriesEditorSheet() {
    function renderBody(root) {
      const wrap = root.querySelector('#cat-editor-body');
      if (!wrap) return;
      wrap.innerHTML = `
        <div class="list" style="margin-bottom:0;">
          ${state.categories.map((cat, idx) => `
            <div class="cat-edit-row">
              <input type="text" class="field grow" value="${esc(cat.name)}" data-cat-name="${esc(cat.id)}" aria-label="Kategoriename">
              <button type="button" class="icon-btn icon-btn--muted" data-cat-up="${idx}" aria-label="Nach oben" ${idx === 0 ? 'disabled' : ''}>${ICONS.arrowUp}</button>
              <button type="button" class="icon-btn icon-btn--muted" data-cat-down="${idx}" aria-label="Nach unten" ${idx === state.categories.length - 1 ? 'disabled' : ''}>${ICONS.arrowDown}</button>
              <button type="button" class="icon-btn icon-btn--danger" data-cat-del="${esc(cat.id)}" aria-label="${esc(cat.name)} löschen">${ICONS.trash}</button>
            </div>
          `).join('') || `<div class="empty-state">Noch keine Kategorien.</div>`}
        </div>

        <div class="card card--tight stack-sm">
          <label for="new-cat-name" class="field-label" style="margin:0;">Neue Kategorie</label>
          <div class="row">
            <input id="new-cat-name" type="text" class="field grow" placeholder="z. B. Griffe">
            <button type="button" class="btn btn--prominent btn--sm" id="new-cat-add">Anlegen</button>
          </div>
        </div>
      `;

      wrap.querySelectorAll('[data-cat-name]').forEach((input) => {
        input.addEventListener('input', (e) => {
          const cat = getCategory(input.dataset.catName);
          if (!cat) return;
          cat.name = e.target.value;
          save();
          renderTechniquesList();
        });
      });

      wrap.querySelectorAll('[data-cat-up]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.catUp);
          if (idx <= 0) return;
          [state.categories[idx - 1], state.categories[idx]] = [state.categories[idx], state.categories[idx - 1]];
          save();
          renderTechniquesList();
          renderBody(root);
        });
      });

      wrap.querySelectorAll('[data-cat-down]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.catDown);
          if (idx >= state.categories.length - 1) return;
          [state.categories[idx], state.categories[idx + 1]] = [state.categories[idx + 1], state.categories[idx]];
          save();
          renderTechniquesList();
          renderBody(root);
        });
      });

      wrap.querySelectorAll('[data-cat-del]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const cat = getCategory(btn.dataset.catDel);
          if (!cat) return;
          openConfirmSheet({
            title: 'Kategorie löschen?',
            message: `„${cat.name}“ wird gelöscht. Techniken darin landen unter „Ohne Kategorie“.`,
            confirmLabel: 'Löschen',
            onConfirm: () => {
              state.techniques.forEach((t) => {
                if (t.categoryId === cat.id) t.categoryId = null;
              });
              state.categories = state.categories.filter((c) => c.id !== cat.id);
              save();
              renderTechniquesList();
              openCategoriesEditorSheet();
            }
          });
        });
      });

      const addInput = wrap.querySelector('#new-cat-name');
      const addCat = () => {
        const name = addInput.value.trim();
        if (!name) return;
        state.categories.push({ id: uid(), name });
        save();
        renderTechniquesList();
        renderBody(root);
        showToast(`Kategorie „${name}“ angelegt.`);
      };
      wrap.querySelector('#new-cat-add')?.addEventListener('click', addCat);
      addInput?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          addCat();
        }
      });
    }

    openSheet({
      title: 'Kategorien bearbeiten',
      contentHTML: `
        <div id="cat-editor-body" class="stack-md"></div>
        <button type="button" class="btn btn--prominent btn--block mt-2" data-sheet-close>Fertig</button>
      `,
      onMount: renderBody
    });
  }

  // ---------- Initial Render & Service Worker Registration ----------
  render();

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {
        // Service Worker optional outside secure context / localhost
      });
    });
  }
})();
