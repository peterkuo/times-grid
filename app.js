'use strict';

const TIMES_GRID_CORE = (() => {
  const clampFactor = n => {
    const v = Math.round(Number(n));
    if (!Number.isFinite(v)) return 1;
    return Math.max(1, Math.min(9, v));
  };

  const factKey = (a, b) => clampFactor(a) + 'x' + clampFactor(b);

  const heatLevel = count => {
    const n = Number(count) || 0;
    if (n <= 0) return 0;
    if (n === 1) return 1;
    if (n <= 3) return 2;
    if (n <= 5) return 3;
    return 4;
  };

  function normalizeFamilies(list) {
    if (!Array.isArray(list)) return [];
    const set = new Set();
    for (const raw of list) {
      const n = Number(raw);
      if (Number.isInteger(n) && n >= 2 && n <= 9) set.add(n);
    }
    return [...set].sort((x, y) => x - y);
  }

  function candidatePairs(families) {
    const fams = normalizeFamilies(families);
    const out = [];
    for (let r = 1; r <= 9; r++) {
      for (let c = 1; c <= 9; c++) {
        if (!fams.length || fams.includes(r) || fams.includes(c)) {
          out.push([r, c]);
        }
      }
    }
    return out;
  }

  function pickNextPair(families, prevA, prevB, rng = Math.random) {
    const pool = candidatePairs(families);
    const filtered = pool.length > 1
      ? pool.filter(([r, c]) => !(r === prevA && c === prevB))
      : pool;
    const idx = Math.floor(rng() * filtered.length) % filtered.length;
    return filtered[Math.max(0, idx)];
  }

  function buildChoices(answer, slot, a, b, rng = Math.random) {
    const set = new Set([answer]);
    const isFactor = slot === 'row' || slot === 'col';
    const candidates = isFactor
      ? [answer - 1, answer + 1, answer - 2, answer + 2, 1, 2, 3, 4, 5, 6, 7, 8, 9]
      : [
          answer + b, answer - b, answer + a, answer - a,
          answer + 1, answer - 1, answer + 2, answer - 2,
          answer + 10, answer - 10, (a + 1) * b, Math.max(1, a - 1) * b
        ];
    const valid = candidates.filter(v => Number.isInteger(v) && v >= 1 && v <= (isFactor ? 9 : 81) && v !== answer);
    // Shuffle candidate distractors deterministically via provided rng
    for (let i = valid.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [valid[i], valid[j]] = [valid[j], valid[i]];
    }
    for (const v of valid) {
      if (set.size >= 4) break;
      set.add(v);
    }
    let fallback = isFactor ? 1 : 2;
    while (set.size < 4) {
      if (!set.has(fallback)) set.add(fallback);
      fallback++;
    }
    const list = [...set];
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  function parseHash(rawHash) {
    const clean = String(rawHash || '').replace(/^#/, '');
    if (!clean) return {};
    const params = new URLSearchParams(clean);
    const out = {};
    if (params.has('a')) {
      const a = Number(params.get('a'));
      if (Number.isInteger(a) && a >= 1 && a <= 9) out.a = a;
    }
    if (params.has('b')) {
      const b = Number(params.get('b'));
      if (Number.isInteger(b) && b >= 1 && b <= 9) out.b = b;
    }
    const mode = params.get('mode');
    if (mode === 'explore' || mode === 'missing') out.mode = mode;
    const slot = params.get('slot');
    if (slot === 'mix' || slot === 'factor' || slot === 'product') out.slot = slot;
    if (params.has('f')) {
      out.families = normalizeFamilies(params.get('f').split(','));
    }
    return out;
  }

  function sanitizeHeat(raw) {
    const clean = {};
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return clean;
    for (const [key, val] of Object.entries(raw)) {
      if (/^[1-9]x[1-9]$/.test(key)) {
        const n = Math.floor(Number(val));
        if (Number.isFinite(n) && n > 0) clean[key] = Math.min(99, n);
      }
    }
    return clean;
  }

  return { clampFactor, factKey, heatLevel, normalizeFamilies, candidatePairs, pickNextPair, buildChoices, parseHash, sanitizeHeat };
})();

if (typeof module !== 'undefined') {
  module.exports = TIMES_GRID_CORE;
}

if (typeof document !== 'undefined') {
  (() => {
    const el = id => document.getElementById(id);
    const LANG_KEY = 'times-grid.language';
    const STATE_KEY = 'times-grid.state.v1';
    const SCHEMA_VERSION = 1;
    const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98];

    // Global error escape valve so unexpected issues never leave a blank dead screen.
    function showFatal() {
      const banner = el('fatalBanner');
      if (banner) banner.hidden = false;
    }
    window.addEventListener('error', showFatal);
    window.addEventListener('unhandledrejection', showFatal);

    const fatalReload = el('fatalReload');
    const fatalReset = el('fatalReset');
    if (fatalReload) fatalReload.onclick = () => { history.go(0); };
    if (fatalReset) fatalReset.onclick = () => {
      try {
        localStorage.removeItem(STATE_KEY);
        localStorage.removeItem(LANG_KEY);
      } catch {}
      history.go(0);
    };

    const language = el('language');
    const dialog = document.querySelector('dialog');
    let langChoice = matchLanguage(new URLSearchParams(location.search).get('lang'));
    try { langChoice ||= matchLanguage(localStorage.getItem(LANG_KEY)); } catch {}
    el('version').textContent = RELEASE + ' · Beta';
    language.add(new Option('', 'auto'));
    for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

    function currentLang() {
      return langChoice || detectLanguage(navigator.languages, navigator.language);
    }

    function tr(key, vars) {
      const dict = messages[currentLang()] || messages.en;
      let text = dict[key] ?? messages.en[key] ?? key;
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          text = text.replaceAll('{' + k + '}', String(v));
        }
      }
      return text;
    }

    // Safe inline bold renderer for R034 help topics (**phrase** -> <strong>).
    function setRichText(node, text) {
      node.replaceChildren();
      const parts = String(text).split(/\*\*(.+?)\*\*/g);
      for (let i = 0; i < parts.length; i++) {
        if (!parts[i]) continue;
        if (i % 2 === 1) {
          const strong = document.createElement('strong');
          strong.textContent = parts[i];
          node.append(strong);
        } else {
          node.append(document.createTextNode(parts[i]));
        }
      }
    }

    // State initialization with safe corruption fallback.
    let saved = { schemaVersion: SCHEMA_VERSION, heat: {}, families: [], sound: true };
    try {
      const raw = localStorage.getItem(STATE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          saved = {
            schemaVersion: SCHEMA_VERSION,
            heat: TIMES_GRID_CORE.sanitizeHeat(parsed.heat),
            families: TIMES_GRID_CORE.normalizeFamilies(parsed.families),
            sound: parsed.sound !== false
          };
        }
      }
    } catch {
      saved = { schemaVersion: SCHEMA_VERSION, heat: {}, families: [], sound: true };
    }

    function persist() {
      try {
        localStorage.setItem(STATE_KEY, JSON.stringify({
          schemaVersion: SCHEMA_VERSION,
          heat: saved.heat,
          families: saved.families,
          sound: saved.sound
        }));
      } catch {}
    }

    const fromHash = TIMES_GRID_CORE.parseHash(location.hash);
    if (Array.isArray(fromHash.families)) saved.families = fromHash.families;

    let state = {
      a: fromHash.a || 7,
      b: fromHash.b || 8,
      mode: fromHash.mode || 'explore',
      slotMode: fromHash.slot || 'mix',
      missingSlot: 'row', // 'row' | 'col' | 'prod'
      quizChoices: [],
      quizSolved: false,
      quizHintShown: false,
      quizWrongPick: null,
      quizStatusKey: '',
      playing: false,
      sweepRow: 0,
      lastSwapText: '',
      clearArmed: false,
      undoBackup: null
    };

    // Gentle WebAudio pentatonic marimba synthesizer (lazy, zero silent keep-alive audio).
    let audioCtx = null;
    let sweepTimer = null;
    let ghostTimer = null;
    let toastTimer = null;
    let clearArmTimer = null;

    function getAudio() {
      if (!saved.sound) return null;
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      if (!audioCtx) {
        try { audioCtx = new Ctx(); } catch { return null; }
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      return audioCtx;
    }

    function playNote(freq, duration = 0.24, gainPeak = 0.14) {
      const ctx = getAudio();
      if (!ctx) return;
      try {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const overtone = ctx.createOscillator();
        const gain = ctx.createGain();
        const overGain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        overtone.type = 'triangle';
        overtone.frequency.setValueAtTime(freq * 2, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
        overGain.gain.setValueAtTime(0.0001, now);
        overGain.gain.exponentialRampToValueAtTime(gainPeak * 0.22, now + 0.01);
        overGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.55);
        osc.connect(gain);
        overtone.connect(overGain);
        overGain.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        overtone.start(now);
        osc.stop(now + duration + 0.02);
        overtone.stop(now + duration + 0.02);
      } catch {}
    }

    function playTap(row, col) {
      const idx = (row + col - 2) % PENTATONIC.length;
      playNote(PENTATONIC[idx], 0.16, 0.09);
    }

    function playGentleNudge() {
      playNote(220, 0.14, 0.07);
    }

    function playSuccessChord() {
      playNote(523.25, 0.28, 0.11);
      setTimeout(() => playNote(659.25, 0.34, 0.11), 85);
      setTimeout(() => playNote(783.99, 0.42, 0.12), 170);
    }

    function showToast(text) {
      const node = el('toast');
      if (!node) return;
      node.textContent = text;
      node.classList.add('is-open');
      node.setAttribute('aria-hidden', 'false');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        node.classList.remove('is-open');
        node.setAttribute('aria-hidden', 'true');
      }, 1850);
    }

    // Build static grids once for zero layout jitter and crisp responsiveness.
    const trayColAxis = el('trayColAxis');
    const trayRowAxis = el('trayRowAxis');
    const dotGrid = el('dotGrid');
    const heatColAxis = el('heatColAxis');
    const heatRowAxis = el('heatRowAxis');
    const heatGrid = el('heatGrid');
    const familyChips = el('familyChips');

    const trayColNums = [];
    const trayRowNums = [];
    const dotCells = [];
    const heatCells = [];
    const famButtons = new Map();

    for (let i = 1; i <= 9; i++) {
      const tc = document.createElement('span');
      tc.className = 'axis-num';
      tc.textContent = String(i);
      trayColAxis.append(tc);
      trayColNums.push(tc);

      const trn = document.createElement('span');
      trn.className = 'axis-num';
      trn.textContent = String(i);
      trayRowAxis.append(trn);
      trayRowNums.push(trn);

      const hc = document.createElement('span');
      hc.textContent = String(i);
      heatColAxis.append(hc);

      const hr = document.createElement('span');
      hr.textContent = String(i);
      heatRowAxis.append(hr);
    }

    for (let r = 1; r <= 9; r++) {
      for (let c = 1; c <= 9; c++) {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'dot-cell';
        dot.dataset.r = String(r);
        dot.dataset.c = String(c);
        dot.setAttribute('role', 'gridcell');
        dot.onclick = () => {
          stopSweep();
          if (state.mode === 'missing' && !state.quizSolved) {
            revealHint();
            return;
          }
          selectPair(r, c, { record: true, sound: true });
        };
        dotGrid.append(dot);
        dotCells.push({ r, c, node: dot });

        const hc = document.createElement('button');
        hc.type = 'button';
        hc.className = 'heat-cell lv0';
        hc.dataset.r = String(r);
        hc.dataset.c = String(c);
        hc.setAttribute('role', 'gridcell');
        hc.onclick = () => {
          stopSweep();
          if (state.mode === 'missing') {
            setMode('explore', { keepPair: true });
          }
          selectPair(r, c, { record: true, sound: true });
        };
        heatGrid.append(hc);
        heatCells.push({ r, c, node: hc });
      }
    }

    for (let f = 2; f <= 9; f++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'fam-chip';
      btn.dataset.fam = String(f);
      btn.textContent = String(f);
      btn.setAttribute('aria-pressed', 'false');
      btn.onclick = () => toggleFamily(f);
      familyChips.append(btn);
      famButtons.set(f, btn);
    }

    function stopSweep() {
      if (sweepTimer !== null) {
        clearTimeout(sweepTimer);
        sweepTimer = null;
      }
      if (state.playing) {
        state.playing = false;
        state.sweepRow = 0;
        renderStage();
      }
    }

    function startSweep() {
      if (state.playing) {
        stopSweep();
        return;
      }
      if (state.mode === 'missing' && !state.quizSolved) {
        state.quizHintShown = true;
      }
      state.playing = true;
      state.sweepRow = 0;
      const maxRow = state.a;
      const stepMs = 460;
      const tick = () => {
        if (!state.playing) return;
        state.sweepRow += 1;
        if (state.sweepRow > maxRow) {
          state.playing = false;
          state.sweepRow = 0;
          renderStage();
          return;
        }
        const pitch = PENTATONIC[(state.sweepRow - 1) % PENTATONIC.length];
        playNote(pitch, 0.28, 0.12);
        renderStage();
        sweepTimer = setTimeout(tick, stepMs);
      };
      tick();
    }

    function bumpHeat(a, b, weight = 1) {
      const key = TIMES_GRID_CORE.factKey(a, b);
      const next = Math.min(99, (saved.heat[key] || 0) + weight);
      saved.heat[key] = next;
      persist();
    }

    function selectPair(a, b, opts = {}) {
      state.a = TIMES_GRID_CORE.clampFactor(a);
      state.b = TIMES_GRID_CORE.clampFactor(b);
      state.lastSwapText = '';
      if (opts.record) bumpHeat(state.a, state.b, 1);
      if (opts.sound) playTap(state.a, state.b);
      render();
    }

    function swapFactors() {
      stopSweep();
      const prevA = state.a;
      const prevB = state.b;
      if (state.mode === 'missing' && !state.quizSolved) {
        // Flip the prompt sides cleanly while keeping the same missing question value!
        state.a = prevB;
        state.b = prevA;
        if (state.missingSlot === 'row') state.missingSlot = 'col';
        else if (state.missingSlot === 'col') state.missingSlot = 'row';
        playNote(659.25, 0.18, 0.09);
        render();
        return;
      }
      // Show dashed ghost outline of previous orientation briefly so kids see identical area!
      const ghost = el('ghostFrame');
      positionFrame(ghost, prevA, prevB);
      ghost.classList.add('is-visible');
      clearTimeout(ghostTimer);
      ghostTimer = setTimeout(() => ghost.classList.remove('is-visible'), 950);

      state.a = prevB;
      state.b = prevA;
      state.lastSwapText = tr('swapProof', { a: prevA, b: prevB, p: prevA * prevB });
      bumpHeat(state.a, state.b, 1);
      playNote(587.33, 0.14, 0.09);
      setTimeout(() => playNote(783.99, 0.18, 0.09), 75);
      render();
    }

    function toggleFamily(f) {
      stopSweep();
      const set = new Set(saved.families);
      if (set.has(f)) set.delete(f);
      else set.add(f);
      saved.families = [...set].sort((x, y) => x - y);
      persist();
      playNote(PENTATONIC[(f - 2) % PENTATONIC.length], 0.14, 0.08);
      if (state.mode === 'missing') {
        startQuestion();
      } else {
        if (saved.families.length && !saved.families.includes(state.a) && !saved.families.includes(state.b)) {
          const [na, nb] = TIMES_GRID_CORE.pickNextPair(saved.families, state.a, state.b);
          state.a = na;
          state.b = nb;
        }
        render();
      }
    }

    function pickSlot() {
      if (state.slotMode === 'product') return 'prod';
      if (state.slotMode === 'factor') return Math.random() < 0.5 ? 'row' : 'col';
      const r = Math.random();
      if (r < 0.38) return 'row';
      if (r < 0.76) return 'col';
      return 'prod';
    }

    function correctAnswer() {
      if (state.missingSlot === 'row') return state.a;
      if (state.missingSlot === 'col') return state.b;
      return state.a * state.b;
    }

    function startQuestion() {
      stopSweep();
      const [na, nb] = TIMES_GRID_CORE.pickNextPair(saved.families, state.a, state.b);
      state.a = na;
      state.b = nb;
      state.missingSlot = pickSlot();
      state.quizChoices = TIMES_GRID_CORE.buildChoices(correctAnswer(), state.missingSlot, na, nb);
      state.quizSolved = false;
      state.quizHintShown = false;
      state.quizWrongPick = null;
      state.quizStatusKey = '';
      state.lastSwapText = '';
      render();
    }

    function revealHint() {
      if (state.mode !== 'missing' || state.quizSolved) return;
      state.quizHintShown = true;
      state.quizStatusKey = state.missingSlot === 'row'
        ? 'hintShownRow'
        : state.missingSlot === 'col' ? 'hintShownCol' : 'hintShownProd';
      playNote(523.25, 0.2, 0.08);
      render();
    }

    function pickChoice(value, btn) {
      if (state.mode !== 'missing' || state.quizSolved) return;
      const ans = correctAnswer();
      if (value === ans) {
        state.quizSolved = true;
        state.quizWrongPick = null;
        state.quizStatusKey = 'correctMsg';
        bumpHeat(state.a, state.b, 2);
        playSuccessChord();
        render();
      } else {
        state.quizWrongPick = value;
        state.quizStatusKey = 'tryAgain';
        playGentleNudge();
        btn.classList.add('is-try-again');
        renderQuizStatus();
      }
    }

    function setMode(mode, opts = {}) {
      stopSweep();
      state.mode = mode === 'missing' ? 'missing' : 'explore';
      if (state.mode === 'missing') {
        startQuestion();
      } else {
        state.lastSwapText = '';
        render();
      }
    }

    function positionFrame(node, rows, cols) {
      const pad = 4;
      node.style.top = pad + 'px';
      node.style.left = pad + 'px';
      node.style.width = 'calc((100% - ' + (pad * 2) + 'px) * ' + (cols / 9) + ' + 1px)';
      node.style.height = 'calc((100% - ' + (pad * 2) + 'px) * ' + (rows / 9) + ' + 1px)';
    }

    function renderQuizStatus() {
      const status = el('quizStatus');
      status.classList.remove('is-good', 'is-nudge');
      if (!state.quizStatusKey) {
        status.textContent = '';
        return;
      }
      status.textContent = tr(state.quizStatusKey, { a: state.a, b: state.b, p: state.a * state.b });
      if (state.quizStatusKey === 'correctMsg') status.classList.add('is-good');
      else if (state.quizStatusKey === 'tryAgain') status.classList.add('is-nudge');
    }

    function renderStage() {
      const { a, b, mode, quizSolved, quizHintShown, missingSlot, playing, sweepRow } = state;
      const p = a * b;
      const masked = mode === 'missing' && !quizSolved;

      const eqA = el('eqA');
      const eqB = el('eqB');
      const eqProd = el('eqProd');
      eqA.textContent = masked && missingSlot === 'row' ? '?' : String(a);
      eqB.textContent = masked && missingSlot === 'col' ? '?' : String(b);
      eqProd.textContent = masked && missingSlot === 'prod' ? '?' : String(p);
      eqA.classList.toggle('is-missing', masked && missingSlot === 'row');
      eqB.classList.toggle('is-missing', masked && missingSlot === 'col');
      eqProd.classList.toggle('is-missing', masked && missingSlot === 'prod');

      const playBtn = el('playBtn');
      playBtn.dataset.playing = playing ? 'true' : 'false';
      el('playLabel').textContent = tr(playing ? 'stopRows' : 'playRows');
      playBtn.setAttribute('aria-label', tr(playing ? 'stopRows' : 'playRows'));

      const caption = el('eqCaption');
      caption.classList.toggle('is-counting', playing);
      if (playing && sweepRow > 0) {
        const steps = [];
        for (let r = 1; r <= sweepRow; r++) steps.push(r * b);
        caption.textContent = steps.join(' · ');
      } else if (masked) {
        if (missingSlot === 'row') caption.textContent = tr('eqMissingRow', { b, p });
        else if (missingSlot === 'col') caption.textContent = tr('eqMissingCol', { a, p });
        else caption.textContent = tr('eqMissingProd', { a, b });
      } else {
        caption.textContent = tr('eqSummary', { a, b, p });
      }

      const frame = el('areaFrame');
      const showFrame = !masked || quizHintShown;
      positionFrame(frame, a, b);
      frame.classList.toggle('is-hidden', !showFrame);

      for (let i = 0; i < 9; i++) {
        const idx = i + 1;
        trayColNums[i].classList.toggle('is-active', (!masked || (quizHintShown && missingSlot !== 'col') || missingSlot === 'row') && idx <= b);
        trayRowNums[i].classList.toggle('is-active', (!masked || (quizHintShown && missingSlot !== 'row') || missingSlot === 'col') && idx <= a);
        trayRowNums[i].classList.toggle('is-sweep', playing && idx === sweepRow);
      }

      for (const { r, c, node } of dotCells) {
        const inside = r <= a && c <= b;
        node.classList.remove('is-on', 'is-band-alt', 'is-clue', 'is-clue-row', 'is-sweep', 'is-dim-row', 'is-masked');
        if (masked) {
          if (!quizHintShown) {
            // Show subtle non-spoiling clue: for ?×b show single sample row of b dots; for a×? show left column of a dots.
            if (missingSlot === 'row' && r === 1 && c <= b) node.classList.add('is-clue');
            else if (missingSlot === 'col' && c === 1 && r <= a) node.classList.add('is-clue-row');
            else node.classList.add('is-masked');
          } else if (inside) {
            node.classList.add(playing && r === sweepRow ? 'is-sweep' : 'is-clue');
          }
        } else if (inside) {
          if (playing) {
            if (r === sweepRow) node.classList.add('is-sweep');
            else if (r < sweepRow) node.classList.add('is-on');
            else node.classList.add('is-dim-row', 'is-on');
          } else {
            node.classList.add('is-on');
            if (r % 2 === 0) node.classList.add('is-band-alt');
          }
        }
        node.setAttribute('aria-label', r + ' × ' + c + ' = ' + (r * c));
      }

      el('swapNote').textContent = masked
        ? tr('swapPrompt')
        : (state.lastSwapText || tr('swapProof', { a, b, p }));

      el('aVal').textContent = String(a);
      el('bVal').textContent = String(b);
      el('aDec').disabled = a <= 1;
      el('aInc').disabled = a >= 9;
      el('bDec').disabled = b <= 1;
      el('bInc').disabled = b >= 9;
    }

    function renderControls() {
      const isExplore = state.mode === 'explore';
      el('modeExplore').setAttribute('aria-selected', String(isExplore));
      el('modeMissing').setAttribute('aria-selected', String(!isExplore));
      el('exploreBox').hidden = !isExplore;
      el('missingBox').hidden = isExplore;

      for (const [id, val] of [['slotMix', 'mix'], ['slotFactor', 'factor'], ['slotProduct', 'product']]) {
        el(id).setAttribute('aria-pressed', String(state.slotMode === val));
      }

      if (!isExplore) {
        const choices = el('choices');
        choices.replaceChildren();
        const ans = correctAnswer();
        for (const num of state.quizChoices) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'choice-btn';
          btn.textContent = String(num);
          if (state.quizSolved && num === ans) btn.classList.add('is-correct');
          else if (!state.quizSolved && state.quizWrongPick === num) btn.classList.add('is-try-again');
          btn.onclick = () => pickChoice(num, btn);
          choices.append(btn);
        }
        el('hintBtn').disabled = state.quizSolved || state.quizHintShown;
        renderQuizStatus();
      }

      el('famAll').setAttribute('aria-pressed', String(saved.families.length === 0));
      for (const [f, btn] of famButtons) {
        btn.setAttribute('aria-pressed', String(saved.families.includes(f)));
      }
    }

    function renderHeatmap() {
      const fams = saved.families;
      let familiar = 0;
      for (const { r, c, node } of heatCells) {
        const count = saved.heat[TIMES_GRID_CORE.factKey(r, c)] || 0;
        const lv = TIMES_GRID_CORE.heatLevel(count);
        if (lv > 0) familiar++;
        const inFam = !fams.length || fams.includes(r) || fams.includes(c);
        node.className = 'heat-cell lv' + lv +
          (fams.length ? (inFam ? ' is-in-family' : ' is-dim-family') : '') +
          (state.mode === 'explore' && r === state.a && c === state.b ? ' is-current' : '');
        node.setAttribute('aria-label', r + ' × ' + c + ' = ' + (r * c) + ' (' + count + ')');
      }
      el('heatCount').textContent = familiar + ' / 81';
    }

    function renderSound() {
      el('soundBtn').setAttribute('aria-pressed', String(saved.sound));
      el('prefSoundToggle').textContent = tr(saved.sound ? 'soundOn' : 'soundOff');
    }

    function translate() {
      const code = currentLang();
      const t = messages[code];
      document.documentElement.lang = code;
      document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
      document.title = t.appTitle;
      language.options[0].textContent = t.auto;
      language.value = langChoice || 'auto';
      for (const id of ['language', 'help', 'close']) el(id).setAttribute('aria-label', t[id]);
      el('shareBtn').setAttribute('aria-label', t.share);
      el('shareBtn').title = t.share;
      el('soundBtn').setAttribute('aria-label', t.sound);
      el('soundBtn').title = t.sound;
      el('swapBtn').setAttribute('aria-label', t.swap);
      for (const node of document.querySelectorAll('[data-text]')) {
        const key = node.dataset.text;
        const text = t[key];
        if (!text) continue;
        if (key.startsWith('help') && text.includes('**')) setRichText(node, text);
        else node.textContent = text;
      }
      const fb = el('feedback');
      if (fb) {
        const ver = typeof RELEASE === 'string' ? RELEASE : '';
        const params = new URLSearchParams({ app: 'times-grid', v: ver, lang: code });
        fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
      }
      render();
    }

    function render() {
      renderStage();
      renderControls();
      renderHeatmap();
      renderSound();
    }

    // Share current configuration (R053: interactive learning tool with URL parameters).
    async function shareCurrent() {
      const url = new URL(location.href);
      if (location.protocol !== 'file:') {
        url.search = '';
        url.searchParams.set('lang', currentLang());
      }
      const h = new URLSearchParams();
      h.set('a', String(state.a));
      h.set('b', String(state.b));
      h.set('mode', state.mode);
      if (saved.families.length) h.set('f', saved.families.join(','));
      if (state.slotMode !== 'mix') h.set('slot', state.slotMode);
      url.hash = h.toString();
      const link = url.toString();

      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(link);
          showToast(tr('shareCopied'));
          return;
        }
      } catch {}
      try {
        const area = document.createElement('textarea');
        area.value = link;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.append(area);
        area.select();
        const ok = document.execCommand('copy');
        area.remove();
        showToast(tr(ok ? 'shareCopied' : 'shareCopyFail'));
      } catch {
        showToast(tr('shareCopyFail'));
      }
    }

    // Wire all controls (zero dead controls).
    language.onchange = () => {
      langChoice = matchLanguage(language.value);
      try {
        if (langChoice) localStorage.setItem(LANG_KEY, langChoice);
        else localStorage.removeItem(LANG_KEY);
      } catch {}
      if (location.protocol !== 'file:') {
        const url = new URL(location.href);
        url.searchParams.delete('lang');
        history.replaceState(null, '', url);
      }
      translate();
    };
    window.addEventListener('languagechange', () => { if (!langChoice) translate(); });

    el('help').onclick = () => {
      state.clearArmed = false;
      el('clearHeatBtn').textContent = tr('clearHeat');
      dialog.showModal();
    };
    el('shareBtn').onclick = () => { shareCurrent(); };
    const toggleSound = () => {
      saved.sound = !saved.sound;
      persist();
      renderSound();
      if (saved.sound) playNote(659.25, 0.16, 0.09);
    };
    el('soundBtn').onclick = toggleSound;
    el('prefSoundToggle').onclick = toggleSound;

    el('swapBtn').onclick = swapFactors;
    el('playBtn').onclick = startSweep;

    el('modeExplore').onclick = () => setMode('explore');
    el('modeMissing').onclick = () => setMode('missing');

    el('aDec').onclick = () => { stopSweep(); selectPair(state.a - 1, state.b, { record: true, sound: true }); };
    el('aInc').onclick = () => { stopSweep(); selectPair(state.a + 1, state.b, { record: true, sound: true }); };
    el('bDec').onclick = () => { stopSweep(); selectPair(state.a, state.b - 1, { record: true, sound: true }); };
    el('bInc').onclick = () => { stopSweep(); selectPair(state.a, state.b + 1, { record: true, sound: true }); };
    el('randomBtn').onclick = () => {
      stopSweep();
      const [na, nb] = TIMES_GRID_CORE.pickNextPair(saved.families, state.a, state.b);
      selectPair(na, nb, { record: true, sound: true });
    };

    for (const [id, val] of [['slotMix', 'mix'], ['slotFactor', 'factor'], ['slotProduct', 'product']]) {
      el(id).onclick = () => {
        state.slotMode = val;
        startQuestion();
      };
    }
    el('hintBtn').onclick = revealHint;
    el('nextBtn').onclick = startQuestion;

    el('famAll').onclick = () => {
      stopSweep();
      saved.families = [];
      persist();
      if (state.mode === 'missing') startQuestion();
      else render();
    };

    el('clearHeatBtn').onclick = () => {
      if (!state.clearArmed) {
        state.clearArmed = true;
        el('clearHeatBtn').textContent = tr('confirmClear');
        clearTimeout(clearArmTimer);
        clearArmTimer = setTimeout(() => {
          state.clearArmed = false;
          el('clearHeatBtn').textContent = tr('clearHeat');
        }, 4000);
        return;
      }
      clearTimeout(clearArmTimer);
      state.clearArmed = false;
      state.undoBackup = { ...saved.heat };
      saved.heat = {};
      persist();
      el('clearHeatBtn').textContent = tr('clearHeat');
      el('undoHeatBtn').hidden = false;
      el('clearStatus').textContent = tr('clearedHeat');
      renderHeatmap();
    };
    el('undoHeatBtn').onclick = () => {
      if (!state.undoBackup) return;
      saved.heat = TIMES_GRID_CORE.sanitizeHeat(state.undoBackup);
      state.undoBackup = null;
      persist();
      el('undoHeatBtn').hidden = true;
      el('clearStatus').textContent = tr('restoredHeat');
      renderHeatmap();
    };

    // Keyboard shortcuts (keep Ctrl+S / Cmd+S strictly for offline HTML download!).
    document.addEventListener('keydown', event => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (event.key === '?' && !dialog.open) {
        event.preventDefault();
        el('help').click();
      } else if (!dialog.open && state.mode === 'explore') {
        if (event.key === 'ArrowUp') { event.preventDefault(); stopSweep(); selectPair(state.a - 1, state.b, { record: true, sound: true }); }
        else if (event.key === 'ArrowDown') { event.preventDefault(); stopSweep(); selectPair(state.a + 1, state.b, { record: true, sound: true }); }
        else if (event.key === 'ArrowLeft') { event.preventDefault(); stopSweep(); selectPair(state.a, state.b - 1, { record: true, sound: true }); }
        else if (event.key === 'ArrowRight') { event.preventDefault(); stopSweep(); selectPair(state.a, state.b + 1, { record: true, sound: true }); }
        else if (event.key.toLowerCase() === 's') { event.preventDefault(); swapFactors(); }
      }
    });

    // React to live hash updates too (deep links).
    window.addEventListener('hashchange', () => {
      const h = TIMES_GRID_CORE.parseHash(location.hash);
      if (!Object.keys(h).length) return;
      stopSweep();
      if (Array.isArray(h.families)) {
        saved.families = h.families;
        persist();
      }
      if (h.slot) state.slotMode = h.slot;
      if (h.a) state.a = h.a;
      if (h.b) state.b = h.b;
      state.lastSwapText = '';
      if (h.mode === 'missing') {
        state.mode = 'missing';
        state.missingSlot = pickSlot();
        state.quizChoices = TIMES_GRID_CORE.buildChoices(correctAnswer(), state.missingSlot, state.a, state.b);
        state.quizSolved = false;
        state.quizHintShown = false;
        state.quizWrongPick = null;
        state.quizStatusKey = '';
      } else if (h.mode === 'explore') {
        state.mode = 'explore';
      }
      render();
    });

    // Expose read-only busy guard for site.js update check.
    window.timesGridBusy = () => state.playing || (state.mode === 'missing' && !state.quizSolved);

    translate();
    if (state.mode === 'missing') {
      state.missingSlot = pickSlot();
      state.quizChoices = TIMES_GRID_CORE.buildChoices(correctAnswer(), state.missingSlot, state.a, state.b);
      render();
    }
  })();
}
