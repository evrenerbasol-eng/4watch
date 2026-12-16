/* RASAT Access Experience v0.3.0 — local demo verifier. No server authentication. */
(() => {
  'use strict';

  // Tune the visual pace here. All values are milliseconds.
  const TIMING = Object.freeze({
    firstAmbient: 900,
    ambientInterval: [3600, 5200],
    focusedInterval: [10000, 13000],
    ambientHold: [8000, 11000],
    flip: 900,
    typeInterval: [35, 65],
    hoverIntent: 110,
    closeDelay: 240,
    scrambleStep: 80,
  });
  const CONFIG = Object.freeze({
    columns: 7,
    rows: 5,
    maxAmbient: 6,
    excludedAmbient: new Set([0, 6, 14, 15, 16, 17, 18, 19, 20, 28, 34]),
    excludedCompact: new Set([0, 2, 6, 7, 8, 12, 14]),
    toneSequence: ['dark', 'green', 'dark', 'green', 'dark'],
    positions: ['top', 'center', 'bottom'],
  });
  const session = window.RASATSession;
  const safeStorage = session.storage;
  // Illustrative code and brand language; these are not live measurements.
  // Each backshot is a pair: a photograph and a short product line. Both open the product page.
  const SHOTS = [
    { key: 'marine', name: 'Marine', href: './marine/index.html', lines: ['Follow a spill\nby its drift.', 'Know where the\nsea takes it.'], foot: 'DRIFTERS / CURRENTS' },
    { key: 'communications', name: 'Com', href: './com/index.html', lines: ['One request.\nOne conversation.', 'Every channel.\nOne agent.'], foot: 'AGENTS / CHANNELS' },
    { key: 'health', name: 'Health', href: './health/index.html', lines: ['The last 20 hours.\nThe next four.', 'Every bedside\nsignal, one line.'], foot: 'SIGNALS / TIME' },
    { key: 'ai', name: 'AI', href: './ai/index.html', lines: ['Know where.\nKnow when.', 'Living world\nmodelling.'], foot: 'OBSERVE / LEARN' },
    { key: 'cities', name: 'Cities', href: './cities/index.html', lines: ['See the\ncity change.', 'An image is\none moment.'], foot: 'SATELLITE / SENSORS' },
    { key: 'finance', name: 'Finance', href: './finance/index.html', lines: ['See where the\nnumbers are heading.', 'Decide before\nthe day closes.'], foot: 'ACCOUNTS / RISK' },
    { key: 'energy', name: 'Energy', href: './energy/index.html', lines: ['Hold it until\nit is needed.', 'Sun, storage,\ndemand.'], foot: 'STORAGE / DEMAND' },
  ];
  const SHOT_IMGS = {"ai": ["ai.jpg", "ai-2.jpg", "ai-3.jpg", "ai-4.jpg", "ai-5.jpg"], "marine": ["marine.jpg", "marine-2.jpg", "marine-3.jpg", "marine-4.jpg", "marine-5.jpg"], "communications": ["communications.jpg", "communications-2.jpg", "communications-3.jpg"], "health": ["live-stream.jpg", "live-vector.jpg", "live-latent.jpg", "live-future.jpg", "live-decoder.jpg", "live-signal.jpg", "health.jpg", "health-2.jpg", "health-3.jpg", "health-4.jpg", "health-5.jpg"], "energy": ["energy.jpg", "energy-2.jpg", "energy-3.jpg", "energy-4.jpg", "energy-5.jpg"], "cities": ["cities.jpg", "cities-2.jpg", "cities-3.jpg", "cities-4.jpg"], "finance": ["finance.jpg", "finance-2.jpg", "finance-3.jpg", "finance-4.jpg"]};
  const SHOT_LINES = {"marine": ["Follow a spill\nby its drift.", "Know where the\nsea takes it.", "Low-cost drifters.\nOne living map.", "Each release\nimproves the next."], "communications": ["One request.\nOne conversation.", "Every channel.\nOne agent.", "Solved, and\nconfirmed solved.", "Agents, models\nand records together."], "health": ["The last 20 hours.\nThe next four.", "Every bedside\nsignal, one line.", "See the turn\nbefore the alarm.", "A whole ward\nat a glance."], "ai": ["Know where.\nKnow when.", "Living world\nmodelling.", "Observe. Estimate.\nForecast. Correct.", "Every forecast\nshows its range."], "energy": ["Hold it until\nit is needed.", "Sun, storage,\ndemand.", "Charge, hold\nor sell.", "A data centre\nplanned by the hour."], "cities": ["See the\ncity change.", "An image is\none moment.", "Fill the time\nbetween passes.", "A forecast for\nevery district."], "finance": ["See where the\nnumbers are heading.", "Decide before\nthe day closes.", "Learn the\nusual rhythm.", "The whole book\nat a glance."]};
  // Every picture and every line is shown once before any of them comes back.
  // Pictures named live-… drift slowly inside their box and carry a moving line of light.
  const FLOWS = ['M-10 120 C40 120 50 40 100 40 S150 110 210 60', 'M-10 40 C60 40 70 130 120 120 S170 30 210 50', 'M-10 90 C30 20 80 150 120 80 S170 20 210 100'];
  function decorate(tile, img) {
    const back = tile.querySelector('.tile-back'), live = !!img && img.startsWith('live-');
    back.querySelector('.flow')?.remove();
    tile.classList.toggle('shot-live', live);
    if (!live) return;
    const d = FLOWS[Math.floor(Math.random() * FLOWS.length)], id = 'flow' + (++decorate.n);
    back.insertAdjacentHTML('beforeend', `<svg class="flow" viewBox="0 0 200 160" preserveAspectRatio="none" aria-hidden="true"><path id="${id}" d="${d}" vector-effect="non-scaling-stroke"/>` + [0, 1.3, 2.6].map(b => `<circle r="2.6"><animateMotion dur="3.9s" begin="${b}s" repeatCount="indefinite"><mpath href="#${id}"/></animateMotion></circle>`).join('') + '<rect class="scan" y="0" width="3" height="160"/></svg>');
  }
  decorate.n = 0;
  let deck = [];
  function nextCard(live) {
    if (!deck.length) {
      SHOTS.forEach(shot => { const imgs = SHOT_IMGS[shot.key], lines = SHOT_LINES[shot.key], o = Math.floor(Math.random() * lines.length); imgs.forEach((img, i) => deck.push({ shot, img, line: lines[(i + o) % lines.length], r: Math.random() })); });
      deck.sort((a, b) => a.r - b.r);
    }
    let i = deck.findIndex(c => !live.has(c.shot.key) && c.shot.key !== nextCard.last);
    if (i < 0) i = deck.findIndex(c => !live.has(c.shot.key));
    if (i < 0) i = 0;
    const card = deck.splice(i, 1)[0];
    nextCard.last = card.shot.key;
    return card;
  }
  const grid = document.getElementById('tile-grid');
  const authFace = document.getElementById('auth-face');
  const authParking = document.getElementById('auth-parking');
  const field = document.getElementById('entry-field');
  const fieldLabel = document.getElementById('field-label');
  const fieldSerial = document.getElementById('field-serial');
  const guidance = document.getElementById('field-guidance');
  const title = Array.from(document.querySelectorAll('.title-glyph'));
  const experience = document.getElementById('experience');
  const stageLabel = document.getElementById('stage-label');
  const identityStamp = document.getElementById('identity-stamp');
  const logs = document.getElementById('console-logs');
  const cursor = document.getElementById('console-cursor');
  const hint = document.getElementById('hover-hint');
  const announcer = document.getElementById('announcer');
  const submit = document.getElementById('entry-submit');
  const motionButton = document.getElementById('motion-toggle');
  experience.style.setProperty('--flip-duration', `${TIMING.flip}ms`);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const compactLayout = window.matchMedia('(max-width: 720px)');
  const cells = [];
  const visuals = new Map();
  const pendingWaits = new Set();
  const closingAuth = new Map();
  const drafts = { username: '', password: '' };
  const glyphs = '01@#$%ΣΞ∴<>/▒░';
  let username = '';
  let mode = 'username';
  let lastUsernameCell = Number(safeStorage.getItem('rasat-demo-user-cell') || '0');
  if (!Number.isInteger(lastUsernameCell) || lastUsernameCell < 0 || lastUsernameCell >= 35) lastUsernameCell = 0;
  let activeCell = null;
  let authOpenTimer;
  let authVersion = 0;
  let authReady = false;
  let authFocusRequested = false;
  let escapedCell = null;
  let closeTimer;
  let previewTimer;
  let ambientTimer;
  let sequenceVersion = 0;
  let titleJob = null;
  let transitionBusy = false;
  let userPaused = false;
  let handoffSent = false;
  let ambientCount = 0;
  let lastAmbientCell = -1;
  const between = ([min, max]) => min + Math.random() * (max - min);
  const motionAllowed = () => !userPaused && !reducedMotion.matches && !document.hidden && !experience.hidden && !experience.classList.contains('hidden');
  const isCompact = () => compactLayout.matches;
  const visibleCell = index => !isCompact() || index < 15;
  const isCurrent = version => version === sequenceVersion;

  function restoreTitle() {}
  
  function settleTitle(success = true) {
    if (!titleJob) { restoreTitle(); return; }
    const job = titleJob;
    titleJob = null;
    cancelAnimationFrame(job.frame);
    restoreTitle();
    job.resolve(success && isCurrent(job.version));
  }
  function waitFor(ms, version) {
    if (!isCurrent(version)) return Promise.resolve(false);
    if (ms <= 0) return Promise.resolve(true);
    return new Promise(resolve => {
      const pending = { id: null, resolve };
      pending.id = setTimeout(() => {
        pendingWaits.delete(pending);
        resolve(isCurrent(version));
      }, ms);
      pendingWaits.add(pending);
    });
  }
  function newSequence() {
    sequenceVersion += 1;
    settleTitle(false);
    pendingWaits.forEach(pending => { clearTimeout(pending.id); pending.resolve(false); });
    pendingWaits.clear();
    clearTimeout(previewTimer);
    clearTimeout(closeTimer);
    return sequenceVersion;
  }

  for (let i = 0; i < CONFIG.columns * CONFIG.rows; i += 1) {
    const tile = document.createElement('div');
    tile.className = 'tile';
    tile.dataset.cell = String(i);
    tile.dataset.ambient = 'false';
    tile.dataset.tone = 'mint';
    tile.dataset.phase = 'idle';
    tile.tabIndex = 0;
    tile.setAttribute('role', 'button');
    tile.setAttribute('aria-label', `Access tile ${i + 1}`);
    tile.style.setProperty('--col', String(i % CONFIG.columns));
    tile.style.setProperty('--row', String(Math.floor(i / CONFIG.columns)));
    tile.style.setProperty('--bg-x', `${(i % CONFIG.columns) / (CONFIG.columns - 1) * 100}%`);
    tile.style.setProperty('--bg-y', `${Math.floor(i / CONFIG.columns) / (CONFIG.rows - 1) * 100}%`);
    const flipper = document.createElement('div');
    flipper.className = 'tile-flipper';
    flipper.setAttribute('aria-hidden', 'true');
    const front = document.createElement('div');
    front.className = 'tile-front';
    const back = document.createElement('div');
    back.className = 'tile-back';
    const eyebrow = document.createElement('span');
    eyebrow.className = 'snippet-eyebrow';
    const code = document.createElement('pre');
    code.className = 'snippet-code';
    const footer = document.createElement('span');
    footer.className = 'snippet-footer';
    back.append(eyebrow, code, footer);
    flipper.append(front, back);
    tile.appendChild(flipper);
    tile.addEventListener('pointerenter', () => {
      if (holdShot(tile, true)) return;
      if (mode === 'complete') { hoverShot(tile); return; }
      if (transitionBusy || mode === 'complete' || escapedCell === tile) return;
      if (mode === 'password' && tile !== passwordTile()) return;
      clearTimeout(closeTimer);
      clearTimeout(previewTimer);
      previewTimer = setTimeout(() => openField(tile, true), TIMING.hoverIntent);
    });
    tile.addEventListener('pointerleave', () => {
      holdShot(tile, false);
      if (escapedCell === tile) escapedCell = null;
      clearTimeout(previewTimer);
      scheduleClose();
    });
    tile.addEventListener('click', () => { const r = visuals.get(tile); if (r?.href && tile.classList.contains('is-flipped')) location.href = r.href; else if (mode === 'complete') hoverShot(tile); else openField(tile, true); });
    tile.addEventListener('keydown', event => {
      if (mode === 'complete') return;
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); const r = visuals.get(tile); if (r?.href) location.href = r.href; else openField(tile, true); }
    });
    cells.push(tile);
    grid.appendChild(tile);
  }

  function tickClock() {
    document.getElementById('top-clock').textContent = new Date().toLocaleTimeString('en-GB', { hour12: false });
  }
  tickClock();
  setInterval(tickClock, 1000);

  function configureStage() {
    experience.dataset.stage = mode;
    stageLabel.textContent = mode === 'username' ? '01 / IDENTIFY' : mode === 'password' ? '02 / VERIFY' : '03 / INITIALIZE';
    cursor.textContent = mode === 'username' ? 'await.identity()' : mode === 'password' ? 'verify.session()' : 'initializing()';
    const hintText = hint.lastElementChild;
    hintText.textContent = mode === 'username' ? 'MOVE TO ANY TILE TO SIGN IN' : mode === 'password' ? 'ENTER YOUR PASSWORD / PRESS ENTER' : 'DEMO SESSION';
    identityStamp.textContent = mode === 'password' ? `IDENTITY / ${username.toUpperCase().slice(0, 25)} ✓` : '';
    cells.forEach((tile, index) => {
      tile.setAttribute('aria-label', mode === 'password' && tile === passwordTile() ? `Access tile ${index + 1}. Enter your password here.` : `Access tile ${index + 1}`);
    });
  }

  function protectedTile(tile) {
    return tile === activeCell || tile.matches('.is-auth, .is-auth-closing, .is-product, .is-reserved');
  }
  function clearRecordTimers(record) { record.timers.forEach(clearTimeout); record.timers.clear(); }
  function recordTimeout(record, callback, delay) {
    const timer = setTimeout(() => {
      record.timers.delete(timer);
      if (visuals.get(record.tile) === record) callback();
    }, delay);
    record.timers.add(timer);
  }
  function resetVisual(tile, immediate = true) {
    const record = visuals.get(tile);
    if (!record) return;
    clearRecordTimers(record);
    visuals.delete(tile);
    const flipper = tile.querySelector('.tile-flipper');
    if (immediate) flipper.style.transition = 'none';
    tile.classList.remove('is-flipped', 'tone-green', 'tone-dark', 'flip-x', 'is-typing', 'is-module', 'shot-photo', 'shot-text');
    tile.querySelector('.tile-back').style.removeProperty('background-image');
    tile.setAttribute('aria-label', `Access tile ${Number(tile.dataset.cell) + 1}`);
    tile.dataset.ambient = 'false';
    tile.dataset.tone = 'mint';
    tile.dataset.phase = 'idle';
    tile.querySelector('.snippet-eyebrow').textContent = '';
    tile.querySelector('.snippet-code').textContent = '';
    tile.querySelector('.snippet-footer').textContent = '';
    if (immediate) {
      // Settle the front before restoring CSS transitions, especially near a field.
      void flipper.offsetWidth;
      flipper.style.removeProperty('transition');
    }
  }
  function clearVisuals(kind) {
    Array.from(visuals.values()).forEach(record => { if (!kind || record.kind === kind) resetVisual(record.tile); });
  }
  function clearProtectedVisuals() {
    Array.from(visuals.values()).forEach(record => { if (protectedTile(record.tile)) resetVisual(record.tile); });
  }
  function returnVisual(record) {
    if (visuals.get(record.tile) !== record) return;
    clearRecordTimers(record);
    record.tile.classList.remove('is-flipped', 'is-typing');
    record.tile.dataset.phase = 'returning';
    recordTimeout(record, () => resetVisual(record.tile, false), motionAllowed() ? TIMING.flip : 0);
  }
  function revealVisual(tile, kind, snippet, tone, position) {
    resetVisual(tile);
    const record = { tile, kind, timers: new Set(), startedAt: performance.now() };
    visuals.set(tile, record);
    tile.dataset.ambient = String(kind === 'ambient');
    tile.dataset.tone = tone;
    tile.dataset.phase = 'revealing';
    tile.dataset.position = position;
    tile.querySelector('.tile-back').dataset.position = position;
    tile.querySelector('.snippet-eyebrow').textContent = snippet.eyebrow;
    tile.querySelector('.snippet-code').textContent = '';
    tile.querySelector('.snippet-footer').textContent = snippet.footer;
    tile.classList.add(`tone-${tone}`);
    tile.classList.toggle('flip-x', kind === 'ambient' && Math.random() < 0.28);
    tile.classList.toggle('is-module', kind === 'module');
    tile.classList.add('is-flipped');
    return record;
  }
  function typeSnippet(record, text) {
    if (visuals.get(record.tile) !== record) return;
    const code = record.tile.querySelector('.snippet-code');
    if (!motionAllowed()) { code.textContent = text; return; }
    let count = 0;
    record.tile.classList.add('is-typing');
    record.tile.dataset.phase = 'reading';
    const nextCharacter = () => {
      count += 1;
      code.textContent = text.slice(0, count);
      if (count < text.length) recordTimeout(record, nextCharacter, between(TIMING.typeInterval));
      else record.tile.classList.remove('is-typing');
    };
    nextCharacter();
  }

  function stopAmbient(clear = true) {
    clearTimeout(ambientTimer);
    ambientTimer = undefined;
    if (clear) clearVisuals('ambient');
  }
  function scheduleAmbient(delay) {
    clearTimeout(ambientTimer);
    ambientTimer = undefined;
    if (!motionAllowed() || transitionBusy) return;
    const interval = document.activeElement === field ? TIMING.focusedInterval : TIMING.ambientInterval;
    ambientTimer = setTimeout(() => {
      ambientTimer = undefined;
      if (!motionAllowed() || transitionBusy) return;
      if (!experience.classList.contains('show-overview')) startAmbient();
      scheduleAmbient();
    }, delay === undefined ? between(interval) : delay);
  }
  function holdShot(tile, inside) {
    const record = visuals.get(tile);
    if (!record?.href || !tile.classList.contains('is-flipped')) return false;
    const pair = Array.from(visuals.values()).filter(r => r.pair === record.pair);
    if (inside) pair.forEach(clearRecordTimers);
    else pair.forEach(r => recordTimeout(r, () => returnVisual(r), 2600));
    if (inside) pair.forEach(r => { const c = r.tile.querySelector('.snippet-code'); if (r.line) c.textContent = r.line; r.tile.classList.remove('is-typing'); });
    return inside;
  }
  function startAmbient() {
    if (Array.from(visuals.values()).filter(record => record.kind === 'ambient').length >= (isCompact() ? 2 : mode === 'complete' ? 4 : CONFIG.maxAmbient)) return;
    const width = isCompact() ? 3 : CONFIG.columns;
    const free = i => { const t = cells[i]; return t && visibleCell(i) && !visuals.has(t) && !protectedTile(t) && !closingAuth.has(t) && !t.matches(':hover') && !(isCompact() ? [0, 12] : [0, 1, 6, 28, 29]).includes(i) && Math.floor(i / width) !== 2; };
    const pairs = [];
    for (let i = 0; i < (isCompact() ? 15 : cells.length); i += 1) {
      if (i % width < width - 1 && free(i) && free(i + 1)) pairs.push([i, i + 1], [i + 1, i]);
      if (free(i) && free(i + width)) pairs.push([i, i + width], [i + width, i]);
    }
    if (!pairs.length) return;
    const live = new Set(Array.from(visuals.values()).map(r => r.key));
    const card = nextCard(live), shot = card.shot;
    const pair = pairs[Math.floor(Math.random() * pairs.length)], id = ++ambientCount;
    const line = card.line;
    pair.forEach((index, n) => {
      const tile = cells[index], picture = n === 0;
      const tone = ambientCount % 3 === 0 ? 'green' : 'dark';
      const record = revealVisual(tile, 'ambient', { eyebrow: '', footer: picture ? '' : shot.foot }, tone, 'top');
      Object.assign(record, { pair: id, href: shot.href, key: shot.key, line: picture ? '' : line });
      tile.classList.add(picture ? 'shot-photo' : 'shot-text');
      tile.setAttribute('aria-label', '4WATCH ' + shot.name + '. Open the product page.');
      const back = tile.querySelector('.tile-back');
      if (picture) back.style.backgroundImage = `url("./assets/shots/${card.img}")`;
      decorate(tile, picture && card.img);
      const eyebrow = tile.querySelector('.snippet-eyebrow');
      eyebrow.innerHTML = '<svg viewBox="0 0 1321 216" aria-hidden="true"><use href="./assets/4watch.svg#word"/></svg><b></b>';
      eyebrow.querySelector('b').textContent = shot.name;
      if (!picture) recordTimeout(record, () => typeSnippet(record, line), TIMING.flip * .6);
      recordTimeout(record, () => returnVisual(record), TIMING.flip + between(TIMING.ambientHold));
    });
  }

  let hoverCount = 0;
  function hoverShot(tile) {
    const i = Number(tile.dataset.cell), width = isCompact() ? 3 : CONFIG.columns;
    if (mode !== 'complete' || visuals.has(tile) || !visibleCell(i) || Math.floor(i / width) === 2 || tile.matches('.is-product,.is-reserved,.is-moving,.is-flipped')) return;
    const live = new Set(Array.from(visuals.values()).map(r => r.key));
    const card = nextCard(live), shot = card.shot, picture = hoverCount++ % 2 === 0, id = ++ambientCount;
    const record = revealVisual(tile, 'hover', { eyebrow: '', footer: picture ? '' : shot.foot }, id % 3 === 0 ? 'green' : 'dark', 'top');
    Object.assign(record, { pair: id, href: shot.href, key: shot.key, line: picture ? '' : card.line });
    tile.classList.add(picture ? 'shot-photo' : 'shot-text');
    tile.setAttribute('aria-label', '4WATCH ' + shot.name + '. Open the product page.');
    if (picture) tile.querySelector('.tile-back').style.backgroundImage = `url("./assets/shots/${card.img}")`;
    decorate(tile, picture && card.img);
    const eyebrow = tile.querySelector('.snippet-eyebrow');
    eyebrow.innerHTML = '<svg viewBox="0 0 1321 216" aria-hidden="true"><use href="./assets/4watch.svg#word"/></svg><b></b>';
    eyebrow.querySelector('b').textContent = shot.name;
    if (!picture) recordTimeout(record, () => typeSnippet(record, card.line), TIMING.flip * .5);
    if (!tile.matches(':hover')) recordTimeout(record, () => returnVisual(record), 4200);
  }
  function saveDraft() { if (mode === 'username' || mode === 'password') drafts[mode] = field.value; }
  function finishClosingAuth(tile, immediate = false) {
    const closing = closingAuth.get(tile);
    if (closing) clearTimeout(closing.timer);
    closingAuth.delete(tile);
    if (tile === activeCell) return;
    const back = tile.querySelector('.tile-back');
    const flipper = tile.querySelector('.tile-flipper');
    if (authFace.parentElement === back) {
      authParking.appendChild(authFace);
      authFace.classList.add('hidden');
      authFace.setAttribute('aria-hidden', 'true');
      authFace.inert = true;
    }
    if (immediate) flipper.style.transition = 'none';
    tile.classList.remove('selected', 'is-auth', 'is-auth-closing', 'is-flipped', 'tone-dark', 'tone-green', 'flip-x');
    tile.dataset.tone = 'mint';
    tile.dataset.phase = 'idle';
    tile.setAttribute('role', 'button');
    tile.tabIndex = 0;
    flipper.setAttribute('aria-hidden', 'true');
    back.setAttribute('aria-hidden', 'true');
    if (immediate) { void flipper.offsetWidth; flipper.style.removeProperty('transition'); }
    const canRestoreFocus = document.activeElement === document.body || document.activeElement === tile;
    if (closing && closing.returnFocus && closing.version === authVersion && !activeCell && !document.hidden && canRestoreFocus) tile.focus({ preventScroll: true });
  }
  function focusAuthField() {
    if (!activeCell || !authReady || document.hidden) return;
    authFocusRequested = false;
    field.focus({ preventScroll: true });
  }
  function settleAuthMotion() {
    clearTimeout(authOpenTimer);
    Array.from(closingAuth.keys()).forEach(tile => finishClosingAuth(tile, true));
    if (!activeCell) return;
    const flipper = activeCell.querySelector('.tile-flipper');
    flipper.style.transition = 'none';
    activeCell.classList.add('is-flipped');
    void flipper.offsetWidth;
    flipper.style.removeProperty('transition');
    authReady = true;
    authFace.inert = false;
    if (authFocusRequested) focusAuthField();
  }
  function openField(tile, focus, force = false) {
    if (!tile || transitionBusy || mode === 'complete' || !visibleCell(Number(tile.dataset.cell))) return;
    if (mode === 'password' && tile !== passwordTile()) {
      if (focus) announcer.textContent = 'Enter your password in the open tile beside your username tile.';
      return;
    }
    clearTimeout(closeTimer);
    clearTimeout(previewTimer);
    if (activeCell === tile) {
      if (focus) { authFocusRequested = true; focusAuthField(); }
      return;
    }
    // A person typing keeps their field in place; hover never takes their focus.
    if (!force && document.activeElement === field && field.value.length > 0) return;
    if (activeCell) closeField(true);
    const closing = closingAuth.get(tile);
    if (closing) { clearTimeout(closing.timer); closingAuth.delete(tile); }
    const ambient = visuals.get(tile);
    const alreadyFlipped = tile.classList.contains('is-flipped');
    const remainingFlip = alreadyFlipped && ambient ? Math.max(0, TIMING.flip - (performance.now() - ambient.startedAt)) : TIMING.flip;
    // Preserve the live face and axis when an ambient back becomes an input.
    if (ambient) { clearRecordTimers(ambient); visuals.delete(tile); }
    clearTimeout(authOpenTimer);
    authVersion += 1;
    const version = authVersion;
    activeCell = tile;
    authReady = false;
    authFocusRequested = Boolean(focus);
    tile.classList.remove('tone-green', 'is-typing', 'is-module', 'is-auth-closing');
    tile.classList.add('selected', 'is-auth', 'tone-dark');
    tile.dataset.ambient = 'false';
    tile.dataset.tone = 'dark';
    tile.dataset.phase = 'auth';
    experience.dataset.authCell = tile.dataset.cell;
    tile.removeAttribute('role');
    tile.removeAttribute('tabindex');
    tile.querySelector('.tile-flipper').setAttribute('aria-hidden', 'false');
    const back = tile.querySelector('.tile-back');
    back.setAttribute('aria-hidden', 'false');
    back.appendChild(authFace);
    authFace.classList.remove('hidden');
    authFace.setAttribute('aria-hidden', 'false');
    authFace.inert = true;
    field.type = mode === 'password' ? 'password' : 'text';
    field.setAttribute('autocomplete', mode === 'password' ? 'current-password' : 'username');
    field.name = mode === 'password' ? 'password' : 'username';
    field.setAttribute('aria-invalid', 'false');
    field.setAttribute('aria-label', mode === 'password' ? 'Demo password' : 'Username');
    fieldLabel.textContent = mode === 'password' ? 'Enter your password' : 'Enter your username';
    fieldSerial.textContent = mode === 'password' ? '02 / ACCESS KEY' : '01 / IDENTITY';
    guidance.textContent = mode === 'password' ? 'PASSWORD REQUIRED' : 'IDENTITY REQUIRED';
    guidance.classList.remove('error');
    field.placeholder = '';
    field.value = drafts[mode];
    tile.classList.add('is-flipped');
    clearProtectedVisuals();
    hint.style.opacity = '.35';
    const ready = () => {
      if (version !== authVersion || activeCell !== tile) return;
      authReady = true;
      authFace.inert = false;
      const focusedElsewhere = document.activeElement !== document.body && !tile.contains(document.activeElement);
      if (authFocusRequested && !focusedElsewhere) focusAuthField();
      else if (focusedElsewhere) authFocusRequested = false;
    };
    if (motionAllowed() && remainingFlip > 0) authOpenTimer = setTimeout(ready, remainingFlip + 20);
    else ready();
  }
  function scheduleClose() {
    clearTimeout(closeTimer);
    // After username acceptance the adjacent password face is a stable step,
    // including while it is opening or its input is still empty.
    if (mode === 'password' && activeCell) return;
    closeTimer = setTimeout(() => {
      if (authFocusRequested && !authReady) return;
      if (!authFace.contains(document.activeElement) && !authFace.matches(':hover')) closeField();
    }, TIMING.closeDelay);
  }
  function closeField(preserveDraft = true, { immediate = false, returnFocus = false } = {}) {
    clearTimeout(closeTimer);
    clearTimeout(previewTimer);
    clearTimeout(authOpenTimer);
    const tile = activeCell;
    if (!tile) return;
    authVersion += 1;
    authFocusRequested = false;
    authReady = false;
    if (preserveDraft) saveDraft();
    if (authFace.contains(document.activeElement)) document.activeElement.blur();
    activeCell = null;
    delete experience.dataset.authCell;
    authFace.inert = true;
    tile.classList.add('is-auth-closing');
    tile.classList.remove('is-flipped');
    hint.style.opacity = '1';
    const closing = { timer: null, returnFocus, version: authVersion };
    closingAuth.set(tile, closing);
    if (immediate || !motionAllowed()) finishClosingAuth(tile, true);
    else closing.timer = setTimeout(() => finishClosingAuth(tile), TIMING.flip + 20);
  }
  authFace.addEventListener('pointerenter', () => clearTimeout(closeTimer));
  authFace.addEventListener('pointerleave', scheduleClose);
  ['click', 'pointerdown', 'pointerup'].forEach(type => authFace.addEventListener(type, event => event.stopPropagation()));
  authFace.addEventListener('keydown', event => {
    event.stopPropagation();
    if (event.key === 'Enter' && event.target === field && !event.isComposing) {
      // Handle Enter explicitly, including embedded HTML previews. Prevent
      // its native implicit submit so each press advances exactly one step.
      event.preventDefault();
      if (!event.repeat) commitField();
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      escapedCell = activeCell;
      closeField(true, { returnFocus: true });
    }
  });
  authFace.addEventListener('submit', event => { event.preventDefault(); event.stopPropagation(); commitField(); });
  submit.type = 'submit';
  field.addEventListener('focus', () => { clearTimeout(closeTimer); clearProtectedVisuals(); scheduleAmbient(); });
  field.addEventListener('blur', () => { saveDraft(); scheduleAmbient(); });
  field.addEventListener('input', () => {
    saveDraft();
    field.setAttribute('aria-invalid', 'false');
    guidance.classList.remove('error');
    guidance.textContent = mode === 'password' ? 'PASSWORD REQUIRED' : 'IDENTITY REQUIRED';
  });

  function log(key, value) {
    const line = document.createElement('p');
    const time = document.createElement('span');
    time.className = 'log-time';
    time.textContent = `${(performance.now() / 1000).toFixed(3).padStart(6, '0')} `;
    const label = document.createElement('span');
    label.className = 'log-key';
    label.textContent = ` ${key} `;
    line.append(time, label, document.createTextNode(value));
    logs.appendChild(line);
    while (logs.children.length > 11) logs.firstElementChild.remove();
  }
  function showError(message) {
    guidance.textContent = message;
    guidance.classList.add('error');
    field.setAttribute('aria-invalid', 'true');
    announcer.textContent = message;
    field.focus({ preventScroll: true });
  }
  function clearSavedIdentity() {
    ['rasat-demo-stage', 'rasat-demo-user', 'rasat-demo-user-cell'].forEach(key => safeStorage.removeItem(key));
  }
  function passwordTile() {
    const columns = isCompact() ? 3 : CONFIG.columns;
    const count = isCompact() ? 15 : cells.length;
    const anchor = Math.min(lastUsernameCell, count - 1);
    const column = anchor % columns;
    return cells[column < columns - 1 ? anchor + 1 : anchor - 1];
  }
  function commitField() {
    if (transitionBusy || mode === 'complete' || !activeCell || !authReady || authFace.inert) return;
    const value = mode === 'password' ? field.value.trim() : session.normalizeUsername(field.value);
    if (!value) { showError(mode === 'username' ? 'ENTER A USERNAME' : 'ENTER YOUR PASSWORD'); return; }
    if (mode === 'username') {
      if (!session.isDemoUsername(value)) { showError('UNKNOWN USERNAME'); return; }
      username = session.canonicalUsername;
      lastUsernameCell = Number(activeCell.dataset.cell);
      safeStorage.setItem('rasat-demo-user', username);
      safeStorage.setItem('rasat-demo-user-cell', String(lastUsernameCell));
      safeStorage.removeItem('rasat-demo-stage');
      drafts.username = '';
      field.value = '';
      field.blur();
      closeField(false);
      mode = 'password';
      transitionBusy = true;
      stopAmbient();
      configureStage();
      announcer.textContent = 'Username accepted. Enter your password in the adjacent tile.';
      log('identity', 'enter password');
      beginPasswordTransition();
    } else {
      // Local verification only. The entered value is never sent, saved or logged.
      const verifiedSession = session.start(username, value);
      if (!verifiedSession) { showError('INCORRECT PASSWORD'); return; }
      const passwordCell = Number(activeCell.dataset.cell);
      username = verifiedSession.username;
      drafts.password = '';
      drafts.username = '';
      field.value = '';
      field.blur();
      closeField(false);
      mode = 'complete';
      transitionBusy = true;
      clearSavedIdentity();
      stopAmbient();
      configureStage();
      announcer.textContent = 'Demo account verified. Select a system.';
      log('access', 'DEMO SESSION ACCEPTED');
      log('security', 'local prototype / no backend');
      completeLogin(passwordCell);
    }
  }

  function scrambleTitle(duration, version) {
    settleTitle(false);
    if (!motionAllowed() || !isCurrent(version)) { restoreTitle(); return Promise.resolve(isCurrent(version)); }
    return new Promise(resolve => {
      const start = performance.now();
      let lastGlyphFrame = -Infinity;
      const job = { frame: 0, resolve, version };
      titleJob = job;
      const frame = time => {
        if (titleJob !== job) return;
        if (!isCurrent(version) || !motionAllowed()) { settleTitle(isCurrent(version)); return; }
        const fraction = Math.min(1, (time - start) / duration);
        const settled = Math.floor(Math.max(0, (fraction - 0.22) / 0.78) * title.length);
        if (time - lastGlyphFrame >= TIMING.scrambleStep) {
          lastGlyphFrame = time;
          title.forEach((el, index) => { el.textContent = title.length - 1 - index < settled ? '4WATCH'[index] : glyphs[Math.floor(Math.random() * glyphs.length)]; });
        }
        if (fraction < 1) job.frame = requestAnimationFrame(frame);
        else settleTitle(true);
      };
      job.frame = requestAnimationFrame(frame);
    });
  }
  function beginPasswordTransition() {
    newSequence();
    experience.classList.remove('flattening');
    transitionBusy = false;
    // Mount the adjacent face in this same submit event; only its flip precedes focus.
    openField(passwordTile(), true);
    scheduleAmbient();
  }
  function completeLogin(passwordCell) {
    const version = newSequence();
    clearVisuals();
    Array.from(closingAuth.keys()).forEach(tile => finishClosingAuth(tile, true));
    restoreTitle();
    experience.classList.remove('booting');
    transitionBusy = false;
    if (handoffSent) return;
    const current = session.getSnapshot();
    if (!current) return resetLogin();
    handoffSent = true;
    const proceed = window.dispatchEvent(new CustomEvent('rasat:enter', { detail: current, cancelable: true }));
    if (proceed && isCurrent(version) && mode === 'complete') showSystems(true, passwordCell);
  }
  function showSystems(first, passwordCell) {
    mode = 'complete';
    configureStage();
    log('core', '4WATCH AI');
    log('access', 'select system');
    cursor.textContent = 'select.system()';
    stageLabel.textContent = '03 / SYSTEMS';
    document.getElementById('restart-text').textContent = 'LOG OUT';
    window.WatchLauncher.render(first, passwordCell);
    scheduleAmbient(first ? 2600 : TIMING.firstAmbient);
  }

  function updateMotionControl() {
    const paused = userPaused || reducedMotion.matches;
    experience.dataset.motion = paused ? 'paused' : 'on';
    if (!motionButton) return;
    motionButton.textContent = paused ? 'MOTION / PAUSED' : 'MOTION / ON';
    motionButton.setAttribute('aria-pressed', String(paused));
    motionButton.setAttribute('aria-label', reducedMotion.matches ? 'Background motion paused by reduced motion preference' : paused ? 'Resume background motion' : 'Pause background motion');
    motionButton.disabled = reducedMotion.matches;
    window.WatchLauncher.updateMotion();
  }
  if (motionButton) motionButton.addEventListener('click', () => {
    userPaused = !userPaused;
    updateMotionControl();
    if (userPaused) { stopAmbient(); clearVisuals(); settleTitle(true); settleAuthMotion(); experience.classList.remove('flattening'); }
    else scheduleAmbient(TIMING.firstAmbient);
  });
  function onMotionPreferenceChange() {
    updateMotionControl();
    if (reducedMotion.matches) { stopAmbient(); clearVisuals(); settleTitle(true); settleAuthMotion(); experience.classList.remove('flattening'); }
    else scheduleAmbient(TIMING.firstAmbient);
  }
  if (reducedMotion.addEventListener) reducedMotion.addEventListener('change', onMotionPreferenceChange);
  else reducedMotion.addListener(onMotionPreferenceChange);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { stopAmbient(); clearVisuals(); settleTitle(true); settleAuthMotion(); experience.classList.remove('flattening'); }
    else { tickClock(); if (authFocusRequested) focusAuthField(); scheduleAmbient(TIMING.firstAmbient); }
  });

  function resetLogin() {
    newSequence();
    stopAmbient();
    clearVisuals();
    clearSavedIdentity();
    session.clear();
    field.value = '';
    drafts.username = '';
    drafts.password = '';
    field.blur();
    closeField(false, { immediate: true });
    Array.from(closingAuth.keys()).forEach(tile => finishClosingAuth(tile, true));
    escapedCell = null;
    window.WatchLauncher.clear();
    document.getElementById('restart-text').textContent = 'RESTART';
    experience.classList.remove('flattening', 'booting');
    mode = 'username';
    username = '';
    lastUsernameCell = 0;
    transitionBusy = false;
    handoffSent = false;
    field.setAttribute('aria-invalid', 'false');
    configureStage();
    restoreTitle();
    announcer.textContent = 'Login page. Access is by invitation.';
    log('access', 'by invitation');
    scheduleAmbient(TIMING.firstAmbient);
  }
  window.RASATLogin = Object.freeze({ reset: resetLogin, wake: () => { if (ambientTimer === undefined) scheduleAmbient(TIMING.firstAmbient); } });
  const openLogin = () => setTimeout(() => openField(cells[isCompact() ? 1 : 3], true, true), 450);
  document.getElementById('to-login').addEventListener('click', () => { resetLogin(); openLogin(); });
  window.addEventListener('hashchange', () => { if (location.hash === '#login') resetLogin(); });
  
  window.addEventListener('resize', () => {
    Array.from(visuals.values()).forEach(record => { if (!visibleCell(Number(record.tile.dataset.cell))) resetVisual(record.tile); });
    if (activeCell && (!visibleCell(Number(activeCell.dataset.cell)) || (mode === 'password' && activeCell !== passwordTile()))) {
      const hadFocus = authFace.contains(document.activeElement) || authFocusRequested;
      openField(mode === 'password' ? passwordTile() : cells[4], hadFocus, true);
    }
    clearProtectedVisuals();
  });

  configureStage();
  updateMotionControl();
  if (location.hash === '#login') session.clear();
  if (session.getSnapshot()) { mode = 'complete'; configureStage(); setTimeout(() => showSystems(true), 1100); }
  else {
    window.WatchLauncher.clear();
    scheduleAmbient(TIMING.firstAmbient);
    openLogin();
  }
})();
