'use strict';

// Keep this preview local to the observation document. No device or session writes.
const MarineFleet = (() => {
  const kinds = {core: 'CORE', host: 'HOSTED', island: 'OPTIONAL'};
  const format = value => value.toLocaleString('en-US');

  function readPreview(preview) {
    const data = preview?.data;
    const positive = n => Number.isSafeInteger(n) && n > 0;
    if (preview?.schema !== 'rasat.marine.fleet_preview/1' ||
        preview.status !== 'VARSAYIM' || !preview.source || !preview.assumptions?.length ||
        !positive(data?.changeLimit) || !positive(data.fleetLimit) ||
        !Number.isSafeInteger(data.drifterCount) ||
        data.drifterCount < 0 || data.drifterCount > data.fleetLimit) {
      throw new Error('Invalid fleet preview');
    }
    return data;
  }

  function shoreRange(sites, field) {
    const values = sites.map(site => site[field]).filter(value => Number.isFinite(value) && value > 0);
    if (!values.length) return 'Unverified';
    const min = Math.min(...values), max = Math.max(...values);
    return (min === max ? min : min + '–' + max) + ' km';
  }

  // Same two-ray planning model as rk() in the analysis map. Shore uses stations.json.
  function deviceRange(radio, from, to) {
    const {height, transmitDbm, gainDb, sensitivityDbm} = radio;
    const budget = transmitDbm + gainDb + 20 * Math.log10(height[from]) + 20 * Math.log10(height[to]);
    const km = sensitivityDbm.map(s => 10 ** ((budget - s) / 40) / 1000);
    return km.map(n => n.toFixed(1)).join('–') + ' km';
  }

  function proposedCount(data, count, mode, quantity) {
    const n = Number(quantity);
    if (!Number.isSafeInteger(n) || n <= 0 || n > data.changeLimit) {
      return {error: 'Enter a positive whole number up to ' + format(data.changeLimit) + '.'};
    }
    const next = mode === 'remove' ? count - n : count + n;
    if (next < 0) return {error: 'Cannot remove more than the planned fleet.'};
    if (next > data.fleetLimit) return {error: 'Fleet limit exceeded.'};
    return {next};
  }

  function filterSites(sites, kind, query) {
    const term = query.trim().toLowerCase();
    return sites.filter(s => (kind === 'all' || kind === s.kind) &&
      [s.name, s.id, kinds[s.kind]].join(' ').toLowerCase().includes(term));
  }

  function directory(root, sites, locate) {
    const get = id => root.getElementById(id);
    const list = get('stationList'), detail = get('stationDetail'), search = get('groundSearch');
    const filters = root.querySelectorAll('[data-filter]');
    let kind = 'all';
    get('stationTotal').textContent = sites.length;
    get('stationSummary').textContent = Object.entries(kinds).map(([key, label]) =>
      sites.filter(s => s.kind === key).length + ' ' + label.toLowerCase()).join(' · ');

    function item(tag, text, className) {
      const node = document.createElement(tag);
      node.textContent = text;
      if (className) node.className = className;
      return node;
    }
    function select(site, button) {
      // Hosted platforms share the same external id. Retain the selected record itself.
      for (const row of list.children) row.setAttribute('aria-pressed', String(row === button));
      const heading = document.createElement('div');
      heading.append(item('strong', site.name), item('em', kinds[site.kind]));
      const coords = item('code', site.lat.toFixed(4) + '° N  /  ' + site.lon.toFixed(4) + '° E');
      const estimates = [['Relay', 'r'], ['Drifter', 'd']]
        .filter(([, field]) => Number.isFinite(site[field]) && site[field] > 0)
        .map(([label, field]) => label + ' ' + site[field] + ' km');
      const estimate = estimates.length ? 'Estimated ranges to shore · ' + estimates.join(' · ') :
        'No RF estimate for this location.';
      const view = item('button', 'SHOW ON MAP  ↗');
      view.type = 'button';
      view.onclick = () => locate(site);
      detail.replaceChildren(heading, coords, item('span', estimate, 'weak'), view);
    }
    function draw() {
      const filtered = filterSites(sites, kind, search.value);
      detail.textContent = filtered.length ? 'SELECT A LOCATION FOR SITE DETAILS' : 'NO MATCHING LOCATIONS';
      list.replaceChildren();
      for (const site of filtered) {
        const button = item('button', '', 'station-row');
        button.type = 'button';
        button.setAttribute('aria-pressed', 'false');
        button.append(item('span', site.id === 'H' ? 'H' : '#' + site.id, 'station-code'),
          item('strong', site.name), item('small', kinds[site.kind]));
        button.onclick = () => select(site, button);
        list.append(button);
      }
      list.scrollTop = 0;
    }
    search.oninput = draw;
    for (const button of filters) button.onclick = () => {
      kind = button.dataset.filter;
      for (const filter of filters) filter.setAttribute('aria-pressed', String(filter === button));
      draw();
    };
    draw();
  }

  function schematic(stage, label) {
    function show(on) {
      stage.classList.toggle('exploded', on);
      stage.setAttribute('aria-pressed', String(on));
      label.textContent = on ? 'EXPLODED' : 'ASSEMBLED';
    }
    stage.onpointerenter = e => { if (e.pointerType === 'mouse') show(true); };
    stage.onpointerleave = e => { if (e.pointerType === 'mouse') show(false); };
    stage.onclick = () => show(!stage.classList.contains('exploded'));
    stage.onkeydown = e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        stage.click();
      }
    };
    stage.onblur = () => show(false);
    return () => show(false);
  }

  function adjustment(root, data, hide) {
    const get = id => root.getElementById(id);
    const qty = get('quantity'), apply = get('apply');
    let count = data.drifterCount, mode = 'add', toastTimer;
    qty.max = data.changeLimit;
    qty.value = qty.min;

    function validate() {
      const result = proposedCount(data, count, mode, qty.value);
      get('activeCount').textContent = get('currentCount').textContent = format(count);
      get('activeCount').classList.toggle('wide', format(count).length > 4);
      get('after').textContent = result.error ? '—' : format(result.next);
      get('feedback').textContent = result.error || '';
      apply.disabled = Boolean(result.error);
      return result;
    }
    for (const action of ['add', 'remove']) get(action + 'Mode').onclick = () => {
      mode = action;
      get('addMode').setAttribute('aria-pressed', String(mode === 'add'));
      get('removeMode').setAttribute('aria-pressed', String(mode === 'remove'));
      get('quantityLabel').textContent = mode === 'add' ? 'UNITS TO ADD' : 'UNITS TO REMOVE';
      validate();
    };
    get('minus').onclick = () => { qty.stepDown(); validate(); };
    get('plus').onclick = () => { qty.stepUp(); validate(); };
    qty.oninput = validate;
    qty.onkeydown = e => {
      if (e.key === 'Enter') { e.preventDefault(); apply.click(); }
    };
    apply.onclick = () => {
      const result = validate();
      if (result.error) return;
      count = result.next;
      qty.value = qty.min;
      validate();
      hide();
      const toast = get('toast');
      toast.textContent = 'Fleet preview updated · assumption';
      toast.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove('show'), 2000);
    };
    validate();
  }

  function controls(root, data, sites, mapUI) {
    const get = id => root.getElementById(id);
    const icons = [...root.querySelectorAll('.rail-icon')];
    const dock = get('dock'), drifter = get('drifterModule'), trigger = get('inspectTrigger');
    const card = get('inspectionCard'), toggle = get('fleetToggle'), menu = get('fleetPopover');
    const resetDrifter = schematic(get('modelStage'), get('modelState'));
    const resetRelay = schematic(get('relayStage'), get('relayModelState'));
    let current = null, timer;

    function menuState(open) {
      menu.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
      dock.classList.toggle('menu-open', open);
      if (open) get('quantity').focus({preventScroll: true});
    }

    // A single state transition covers all rail buttons, subpanel links and dismissal.
    function show(icon, preview = false) {
      clearTimeout(timer);
      menuState(false);
      resetDrifter();
      resetRelay();
      current = icon;
      if (icon && !preview) mapUI.closeLayers();
      for (const button of icons) {
        const active = button === icon;
        button.setAttribute('aria-expanded', String(active));
        const panel = get(button.getAttribute('aria-controls'));
        if (panel !== dock) panel.hidden = !active;
      }
      const details = icon === drifter && !preview;
      dock.dataset.state = icon !== drifter ? 'closed' : preview ? 'preview' : 'details';
      dock.inert = icon !== drifter;
      dock.classList.toggle('expanded', details);
      card.inert = !details;
      card.setAttribute('aria-hidden', String(!details));
      trigger.setAttribute('aria-expanded', String(details));
      get('optimizerEntry').setAttribute('aria-expanded', String(icon === get('optimizerModule')));
    }
    function dismiss() {
      const button = current;
      show(null);
      button?.focus({preventScroll: true});
    }
    for (const icon of icons) icon.onclick = e => {
      const close = current === icon && dock.dataset.state !== 'preview';
      show(close ? null : icon);
      if (!close && e.detail === 0) {
        const panel = get(icon.getAttribute('aria-controls'));
        panel.querySelector('button')?.focus({preventScroll: true});
      }
    };
    drifter.onpointerenter = e => {
      clearTimeout(timer);
      if (!current && e.pointerType === 'mouse') show(drifter, true);
    };
    dock.onpointerenter = () => clearTimeout(timer);
    dock.onpointerleave = drifter.onpointerleave = () => {
      if (dock.dataset.state === 'preview') timer = setTimeout(() => show(null), 180);
    };
    trigger.onclick = () => dock.dataset.state === 'preview' ? show(drifter) : dismiss();
    const drop = get('dropOnMap');
    drop.disabled = !mapUI.drop;
    drop.onclick = () => { dismiss(); mapUI.drop(); };
    toggle.onclick = () => {
      if (dock.dataset.state === 'preview') show(drifter);
      menuState(menu.hidden);
    };
    for (const button of root.querySelectorAll('[data-close-aux], #optimizerClose')) button.onclick = dismiss;
    get('optimizerEntry').onclick = get('optimizerFromFleet').onclick = () => {
      show(get('optimizerModule'));
      get('optimizerClose').focus({preventScroll: true});
    };
    document.addEventListener('pointerdown', event => {
      if (current && !event.composedPath().includes(root.host)) show(null);
    });
    document.addEventListener('focusin', event => {
      if (current && !event.composedPath().includes(root.host)) show(null);
    });
    document.addEventListener('keydown', event => {
      if (!current || event.key !== 'Escape') return;
      event.preventDefault();
      dismiss();
    });
    adjustment(root, data, () => { menuState(false); toggle.focus({preventScroll: true}); });
    directory(root, sites, site => { dismiss(); mapUI.locate(site); });
    show(null);
  }

  async function mount(host, assets, sites, mapUI) {
    const [template, stylesheet, settings, signal] = await Promise.all([...assets, import('./signal.js')]);
    if (![template, stylesheet, settings].every(r => r.ok)) throw new Error('Missing fleet assets');
    const preview = await settings.json();
    const data = readPreview(preview);
    const root = host.attachShadow({mode: 'open'});
    // Only the bundled static template is markup. All data enters through textContent.
    root.innerHTML = await template.text();
    const style = document.createElement('style');
    style.textContent = await stylesheet.text();
    root.prepend(style);
    for (const badge of root.querySelectorAll('[data-status]')) {
      badge.textContent = 'ASSUMPTION';
      badge.title = preview.assumptions.join(' ');
    }
    for (const range of root.querySelectorAll('[data-range]')) {
      range.textContent = shoreRange(sites, range.dataset.range);
    }
    for (const row of root.querySelectorAll('[data-radio]')) {
      if (data.radio) row.textContent = deviceRange(data.radio, ...row.dataset.radio.split(' '));
    }
    signal.mountSignalDisplay(root.getElementById('networkPanel'));
    controls(root, data, sites, mapUI);
    host.hidden = false;
  }
  return {mount, filterSites, proposedCount, readPreview, shoreRange, deviceRange};
})();

if (typeof module !== 'undefined') module.exports = MarineFleet;
