/* Keep the login grid in place. Only its contents change after a verified sign-in. */
(() => {
  'use strict';
  const get = id => document.getElementById(id);
  const grid = get('tile-grid'), overview = get('overview');
  const experience = get('experience'), empty = get('empty-system');
  const workspace = window.RASATWorkspace, access = window.WatchAccess;
  const { products } = WatchSystems;
  // Marine opens the application. The others open their product pages.
  const PAGES_ALL = { overview: './ai/index.html', marine: './marine/index.html', health: './health/index.html', com: './com/index.html', energy: './energy/index.html', cities: './cities/index.html', finance: './finance/index.html' };
  // A signed-in account opens the Marine application; a visitor opens the Marine page.
  const PAGES = new Proxy(PAGES_ALL, { get: (all, key) => key === 'marine' && window.RASATSession.signedIn() ? undefined : all[key] });
  const details = {
    marine: 'See how currents carry a drifting sensor and how its position changes over time.',
    energy: 'Compare generation with demand and explore how a shift in either could affect supply.',
    com: 'Follow a customer conversation as it unfolds and identify why the customer called.',
    cities: 'See what changed in the city between one satellite image and the next.',
    approach: 'How one ontology and one core serve every field.',
    finance: 'Follow an account or a portfolio in time and see where it is heading.',
    health: 'View patient signals together over time and examine changes in the patient’s condition.'
  };
  const lines = {
    overview: 'M0 72 C80 72 71 20 135 20 S212 82 260 59 S320 17 360 25',
    marine: 'M-5 64 Q24 18 56 50 T121 50 T186 50 T251 50 T316 50 T381 50',
    energy: 'M-5 70 L40 70 64 46 85 46 115 16 144 72 177 37 207 66 235 66 281 20 332 70 369 70',
    com: 'M-4 50 H16 m6 -4 v8 m8 -13 v18 m8 -22 v26 m8 -19 v12 m8 -9 v6 m8 -16 v26 m8 -39 v52 m8 -65 v78 m8 -56 v34 m8 -30 v26 m8 -19 v12 m8 -20 v28 m8 -41 v54 m8 -60 v66 m8 -48 v30 m8 -23 v16 m8 -11 v6 m8 -8 v10 m8 -13 v16 m8 -26 v36 m8 -43 v50 m8 -36 v22 m8 -18 v14 m8 -10 v6 m8 -8 v10 m8 -17 v24 m8 -31 v38 m8 -43 v48 m8 -63 v78 m8 -69 v60 m8 -45 v30 m8 -26 v22 m8 -20 v18 m8 -13 v8 m8 -10 v12 m8 -16 v20 m8 -25 v30 m8 -21 v12 m8 -9 v6 m8 -5 v4 m8 -3 v2 m8 -1 H365',
    cities: 'M-5 70 H30 V44 H62 V60 H92 V26 H128 V52 H160 V36 H196 V64 H228 V18 H262 V48 H296 V30 H330 V58 H365',
    finance: 'M-5 66 L28 58 52 62 80 44 108 50 134 30 160 40 188 24 214 46 242 34 268 52 296 22 324 30 365 12',
    health: 'M-4 57 H52 Q58 44 65 57 H88 L98 68 107 9 116 85 124 57 H140 Q157 27 174 57 H213 Q219 44 226 57 H249 L259 68 268 9 277 85 285 57 H301 Q318 27 335 57 H365'
  };
  const compact = matchMedia('(max-width: 720px)');
  const columns = () => compact.matches ? 3 : 7;
  let previous = 'signin', layoutKey = '', anchor, field;

  function updateMotion() {
    const visible = !experience.hidden && !overview.hidden && !document.hidden;
    if (visible && !field) field = window.createTimeField?.(get('time-field'));
    field?.setState(visible, experience.dataset.motion !== 'paused');
    if (experience.dataset.motion === 'paused') grid.classList.remove('revealing');
  }

  function makeLink(key, withDescription = false) {
    const link = get('product').content.firstElementChild.cloneNode(true);
    const name = key === 'overview' ? 'AI' : products[key];
    link.setAttribute('href', PAGES[key] || '#' + key);
    link.dataset.system = key;
    link.setAttribute('aria-label', '4WATCH ' + name);
    link.querySelector('.product-brand span').textContent = name;
    if (withDescription) {
      const detail = link.querySelector('.product-detail');
      detail.textContent = details[key];
      detail.id = 'about-' + key;
      link.setAttribute('aria-describedby', detail.id);
    } else {
      const trace = link.querySelector('.trace');
      const path = document.createElementNS(trace.namespaceURI, 'path');
      path.setAttribute('d', lines[key]);
      path.setAttribute('vector-effect', 'non-scaling-stroke');
      trace.append(path);
    }
    return link;
  }

  function removeProducts() {
    grid.classList.remove('revealing');
    for (const tile of grid.querySelectorAll('.is-product')) {
      tile.querySelector('a').remove();
      tile.classList.remove('is-product', 'is-flipped', 'is-moving');
      tile.style.removeProperty('--step');
      tile.querySelector('.tile-flipper').setAttribute('aria-hidden', 'true');
      tile.querySelector('.tile-back').setAttribute('aria-hidden', 'true');
    }
    layoutKey = '';
  }

  function placeProducts(animate) {
    const keys = access.allowed();
    const width = columns();
    const password = anchor.row * width + Math.round(anchor.fraction * (width - 1));
    const nextKey = [width, password, ...keys].join('/');
    if (nextKey === layoutKey) return;
    removeProducts();
    layoutKey = nextKey;
    grid.setAttribute('role', 'navigation');
    grid.setAttribute('aria-label', '4WATCH systems');
    grid.tabIndex = -1;
    for (const tile of grid.children) {
      tile.removeAttribute('role');
      tile.removeAttribute('aria-label');
      tile.removeAttribute('tabindex');
    }
    grid.classList.toggle('revealing', animate && experience.dataset.motion !== 'paused');
    WatchSystems.slots(width, password, keys).forEach(({key, index}, step) => {
      const tile = grid.children[index];
      const back = tile.querySelector('.tile-back');
      tile.querySelector('.tile-flipper').setAttribute('aria-hidden', 'false');
      back.setAttribute('aria-hidden', 'false');
      back.append(makeLink(key));
      tile.style.setProperty('--step', step);
      tile.classList.add('is-product', 'is-flipped');
    });
    const links = get('overview-products');
    links.replaceChildren(...keys.map(key => makeLink(key, true)));
    links.dataset.count = keys.length;
  }

  // The boxes stay alive: every few seconds one closes and opens again beside the others.
  let moveTimer, moving = false;
  function scheduleMove() {
    clearTimeout(moveTimer);
    moveTimer = setTimeout(() => { moveOne(); scheduleMove(); }, 2600 + Math.random() * 1600);
  }
  function moveOne() {
    if (previous !== 'systems' || moving || experience.hidden || document.hidden || experience.dataset.motion === 'paused') return;
    const width = columns(), tiles = [...grid.children], boxes = tiles.filter(t => t.matches('.is-product'));
    const from = boxes.filter(t => !t.matches(':hover') && !t.contains(document.activeElement))[Math.floor(Math.random() * boxes.length)];
    if (!from) return;
    const rest = boxes.filter(t => t !== from).map(t => tiles.indexOf(t)), limit = width * 5;
    const near = i => [i % width ? i - 1 : -1, (i + 1) % width ? i + 1 : -1, i - width, i + width].filter(n => n >= 0 && n < limit);
    const together = set => { const seen = new Set([set[0]]), open = [set[0]]; while (open.length) for (const n of near(open.pop())) if (set.includes(n) && !seen.has(n)) { seen.add(n); open.push(n); } return seen.size === set.length; };
    const free = i => Math.floor(i / width) !== 2 && tiles[i] !== from && tiles[i].dataset.phase === 'idle' && !tiles[i].matches('.is-product,.is-flipped,:hover');
    let spots = [...new Set(rest.flatMap(near))].filter(free);
    const joined = spots.filter(i => together([...rest, i]));
    if (joined.length) spots = joined;
    if (!spots.length) return;
    const to = tiles[spots[Math.floor(Math.random() * spots.length)]];
    moving = true;
    to.classList.add('is-reserved');
    from.classList.add('is-moving');
    from.classList.remove('is-flipped');
    setTimeout(() => {
      const link = from.querySelector('a');
      moving = false;
      to.classList.remove('is-reserved');
      if (!link || previous === 'signin') return;
      from.classList.remove('is-product', 'is-moving');
      for (const part of ['.tile-flipper', '.tile-back']) { from.querySelector(part).setAttribute('aria-hidden', 'true'); to.querySelector(part).setAttribute('aria-hidden', 'false'); }
      to.querySelector('.tile-back').append(link);
      to.classList.add('is-product', 'is-moving');
      void to.offsetWidth;
      to.classList.add('is-flipped');
      setTimeout(() => to.classList.remove('is-moving'), 760);
    }, 640);
  }

  function address(route) {
    const hash = route === 'signin' || route === 'systems' ? '' : '#' + route;
    if (location.hash !== hash) history.replaceState(null, '', location.pathname + location.search + hash);
  }
  function setBrand(signedIn) {
    get('tile-stage').setAttribute('aria-label', signedIn ? '4WATCH AI' : '4WATCH access grid');
    const boot = get('boot-brand');
    if (boot) boot.textContent = '4WATCH';
  }
  function clear() {
    workspace.close({keepSession: true});
    previous = 'signin';
    clearTimeout(moveTimer);
    anchor = null;
    if (layoutKey) {
      removeProducts();
      grid.removeAttribute('role');
      grid.removeAttribute('aria-label');
      grid.removeAttribute('tabindex');
      for (const tile of grid.children) {
        tile.setAttribute('role','button');
        tile.tabIndex = 0;
      }
    }
    get('overview-products').replaceChildren();
    get('empty-brand').querySelector('span').textContent = '';
    empty.hidden = overview.hidden = true;
    experience.hidden = false;
    experience.classList.remove('hidden', 'show-overview');
    document.title = '4WATCH AI';
    setBrand(false);
    address('signin');
    updateMotion();
  }
  function render(first = false, passwordCell) {
    const route = access.resolve(first ? '' : location.hash);
    if (PAGES[route]) { location.replace(PAGES[route]); return; }
    if (route === 'signin') {
      if (previous !== 'signin') window.RASATLogin.reset();
      else address(route);
      return;
    }
    if (first || !anchor) {
      const width = columns();
      const cell = passwordCell ?? width + Math.floor(width / 2);
      anchor = { row: Math.floor(cell / width), fraction: (cell % width) / (width - 1) };
    }
    const last = previous;
    previous = route;
    address(route);
    if (route !== 'marine') workspace.close({keepSession: true});
    const onStage = route === 'systems' || route === 'overview';
    experience.hidden = !onStage;
    experience.classList.toggle('hidden', !onStage);
    experience.classList.toggle('show-overview', route === 'overview');
    overview.hidden = route !== 'overview';
    empty.hidden = onStage || route === 'marine';
    document.title = onStage ? '4WATCH AI' : '4WATCH ' + products[route];
    if (!first) grid.classList.remove('revealing');
    if (onStage) {
      setBrand(true);
      placeProducts(first);
      if (route === 'overview') {
        overview.scrollTop = 0;
        get('overview-title').focus({preventScroll:true});
      } else {
        const active = grid.querySelector('[data-system="' + last + '"]');
        if (active) active.focus({preventScroll:true}); else grid.focus({preventScroll:true});
        scheduleMove();
        window.RASATLogin?.wake();
      }
    } else if (route === 'marine') {
      workspace.open();
    } else {
      const brand = get('empty-brand');
      brand.querySelector('span').textContent = products[route];
      brand.setAttribute('aria-label', document.title);
      brand.focus({preventScroll:true});
    }
    updateMotion();
  }
  compact.addEventListener('change', () => {
    if (previous !== 'systems') return;
    const active = document.activeElement?.dataset.system;
    placeProducts(false);
    if (active) grid.querySelector('[data-system="' + active + '"]')?.focus({preventScroll:true});
  });
  document.querySelectorAll('[data-logout]').forEach(b => b.addEventListener('click', () => window.RASATLogin.reset()));
  document.addEventListener('visibilitychange', updateMotion);
  window.addEventListener('hashchange', () => render());
  window.addEventListener('pageshow', e => { if (e.persisted) render(); });
  window.WatchLauncher = Object.freeze({ render, clear, updateMotion });
})();
