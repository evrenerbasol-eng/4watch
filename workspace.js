/* 4WATCH Marine. The system selector owns history and session lifetime. */
(() => {
  'use strict';
  const view = document.getElementById('workspace-view');
  if (!view) return;
  const config = window.RASATConfig.grid;
  const session = window.RASATSession;
  const experience = document.getElementById('experience');
  const grid = document.getElementById('workspace-grid');
  const mapLayer = document.getElementById('workspace-map-layer');
  const placeholder = document.getElementById('workspace-map-placeholder');
  const userLabel = document.getElementById('workspace-user');
  const title = document.getElementById('workspace-brand');
  const announcer = document.getElementById('workspace-announcer');
  const zoomLabel = document.getElementById('workspace-zoom-value');
  const zoomIn = document.getElementById('workspace-zoom-in');
  const zoomOut = document.getElementById('workspace-zoom-out');
  const gridToggle = document.getElementById('workspace-grid-toggle');
  const sizeButtons = Array.from(view.querySelectorAll('button[data-cell-size]'));
  const state = {
    active: false,
    cellSize: config.defaultCellSize,
    zoom: config.defaultZoom,
    gridVisible: config.gridVisible,
    height: config.initialHeight,
    mapLayerReady: false,
  };
  let scrollFrame = null;
  const viewportHeight = () => Math.max(config.minimumViewportHeight, window.innerHeight || document.documentElement.clientHeight || config.fallbackViewportHeight);
  const currentScroll = () => window.scrollY || window.pageYOffset || 0;
  const getState = () => Object.freeze({ ...state });

  function notifyChange() {
    // Integration listeners receive display state only, never credentials or identity.
    window.dispatchEvent(new CustomEvent('rasat:workspace-change', { detail: getState() }));
  }

  function renderControls() {
    grid.style.setProperty('--workspace-cell', `${state.cellSize * state.zoom / 100}px`);
    grid.style.setProperty('--workspace-height', `${state.height}px`);
    grid.dataset.cellSize = String(state.cellSize);
    grid.dataset.zoom = String(state.zoom);
    grid.dataset.gridVisible = String(state.gridVisible);
    sizeButtons.forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.cellSize) === state.cellSize)));
    zoomLabel.textContent = `${state.zoom}%`;
    zoomOut.disabled = state.zoom <= config.minZoom;
    zoomIn.disabled = state.zoom >= config.maxZoom;
    gridToggle.setAttribute('aria-pressed', String(state.gridVisible));
  }
  function extendGridIfNeeded() {
    if (!state.active) return;
    const viewport = viewportHeight();
    const gridTop = grid.getBoundingClientRect().top + currentScroll();
    const distanceToEnd = gridTop + state.height - (currentScroll() + viewport);
    if (distanceToEnd < viewport * config.extensionThreshold) {
      state.height += viewport * config.extensionViewportMultiplier;
      grid.style.setProperty('--workspace-height', `${state.height}px`);
      notifyChange();
    }
  }
  function scheduleGridExtension() {
    if (!state.active || scrollFrame !== null) return;
    scrollFrame = window.requestAnimationFrame(() => {
      scrollFrame = null;
      extendGridIfNeeded();
    });
  }
  function setZoom(value) {
    state.zoom = Math.max(config.minZoom, Math.min(config.maxZoom, value));
    renderControls();
    notifyChange();
  }
  function open() {
    const currentSession = session.getSnapshot();
    if (!currentSession || !window.WatchAccess.allowed().includes('marine')) return false;
    if (state.active) return true;
    userLabel.textContent = currentSession.username;
    state.active = true;
    state.height = Math.max(config.minimumHeight, viewportHeight() * config.viewportHeightMultiplier);
    renderControls();
    if (experience) { experience.classList.add('hidden'); experience.hidden = true; }
    view.hidden = false;
    view.classList.remove('hidden');
    document.body.classList.add('workspace-open');
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    title.focus({ preventScroll: true });
    announcer.textContent = '4WATCH Marine';
    notifyChange();
    return true;
  }
  function close(options = {}) {
    if (!state.active) return false;
    state.active = false;
    if (scrollFrame !== null) { window.cancelAnimationFrame(scrollFrame); scrollFrame = null; }
    view.classList.add('hidden');
    view.hidden = true;
    document.body.classList.remove('workspace-open');
    if (experience) { experience.hidden = false; experience.classList.remove('hidden'); }
    userLabel.textContent = '';
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    notifyChange();
    if (!options.keepSession) window.RASATLogin.reset();
    return true;
  }
  sizeButtons.forEach(button => button.addEventListener('click', () => {
    const value = Number(button.dataset.cellSize);
    if (!config.cellSizes.includes(value)) return;
    state.cellSize = value;
    renderControls();
    notifyChange();
  }));
  zoomIn.addEventListener('click', () => setZoom(state.zoom + config.zoomStep));
  zoomOut.addEventListener('click', () => setZoom(state.zoom - config.zoomStep));
  gridToggle.addEventListener('click', () => {
    state.gridVisible = !state.gridVisible;
    renderControls();
    notifyChange();
  });
  document.getElementById('workspace-reset').addEventListener('click', () => {
    state.cellSize = config.defaultCellSize;
    state.zoom = config.defaultZoom;
    state.gridVisible = config.gridVisible;
    renderControls();
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    announcer.textContent = 'Grid view reset.';
    notifyChange();
  });
  window.addEventListener('scroll', scheduleGridExtension, { passive: true });
  window.addEventListener('resize', () => {
    if (!state.active) return;
    state.height = Math.max(state.height, viewportHeight() * config.viewportHeightMultiplier);
    renderControls();
    notifyChange();
    scheduleGridExtension();
  });
  window.RASATWorkspace = Object.freeze({
    open,
    close,
    getState,
    getMapLayer: () => mapLayer,
    setMapLayerReady(ready) {
      const loaded = Boolean(ready);
      state.mapLayerReady = loaded;
      mapLayer.dataset.loaded = String(loaded);
      mapLayer.setAttribute('aria-hidden', String(!loaded));
      placeholder.hidden = loaded;
      grid.setAttribute('aria-label', loaded ? 'Map workspace with visual grid' : 'Empty map grid; no geographic layer loaded');
      notifyChange();
    },
  });
  renderControls();
})();
