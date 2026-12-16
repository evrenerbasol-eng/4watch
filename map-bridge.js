/* Mount the existing demo only while the workspace is open. */
(() => {
  'use strict';
  const workspace = window.RASATWorkspace;
  const layer = workspace.getMapLayer();
  const gridToggle = document.getElementById('workspace-grid-toggle');
  const announcer = document.getElementById('workspace-announcer');
  const toolbar = document.querySelector('.workspace-toolbar');
  const tabs = document.createElement('div');
  tabs.className = 'workspace-segmented map-tabs';
  tabs.setAttribute('role', 'group');
  tabs.setAttribute('aria-label', 'View');
  
  toolbar.setAttribute('aria-label', 'Map and grid controls');
  document.querySelector('#workspace-view .system-back').after(tabs);

  let frame = null;
  const pages = [
    { label: 'Live map', path: 'map/index.html' },
    { label: 'Sea health', path: 'map/health.html' },
  ];
  const pageByPath = new Map(pages.map(page => [new URL(page.path, document.baseURI).pathname, page]));
  const observation = pageByPath.get(new URL('map/index.html', document.baseURI).pathname);
  for (const page of pages) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = page.label;
    button.setAttribute('aria-controls', layer.id);
    button.addEventListener('click', () => {
      if (frame && button.getAttribute('aria-pressed') !== 'true') show(page);
    });
    tabs.append(button);
    page.button = button;
  }

  function select(page) {
    for (const item of pages) {
      item.button.setAttribute('aria-pressed', String(item === page));
    }
    frame.title = page.label;
  }

  const errorBox = document.createElement('div');
  errorBox.className = 'map-error';
  errorBox.hidden = true;
  
  const reason = document.createElement('p');
  reason.setAttribute('role', 'alert');
  const retry = document.createElement('button');
  retry.type = 'button';
  retry.textContent = 'Try again';
  errorBox.append(reason, retry);
  layer.after(errorBox);

  let current;
  let timeout;
  retry.addEventListener('click', () => show(current));

  function fail(message) {
    clearTimeout(timeout);
    reason.textContent = 'The map could not load. ' + message;
    errorBox.hidden = false;
    workspace.setMapLayerReady(false);
  }

  function loading(page) {
    current = page;
    select(page);
    clearTimeout(timeout);
    timeout = setTimeout(() => fail('No ready signal.'), 60000);
    errorBox.hidden = true;
    workspace.setMapLayerReady(false);
    announcer.textContent = page.label + ' is loading.';
  }

  function show(page) {
    frame = document.createElement('iframe');
    frame.setAttribute('src', page.path);
    layer.replaceChildren(frame);
    loading(page);
  }

  window.addEventListener('message', event => {
    if (!frame || event.origin !== location.origin) return;
    const { type, message } = event.data || {};
    if (!['rasat:map-loading', 'rasat:map-ready', 'rasat:map-error'].includes(type)) return;

    // The health page embeds an alert map (f0) and three secondary maps.
    const direct = event.source === frame.contentWindow;
    if (!direct) {
      const panes = frame.contentDocument?.querySelectorAll('iframe') || [];
      const sender = Array.from(panes).find(pane => pane.contentWindow === event.source);
      if (!sender || (sender.id !== 'f0' && type !== 'rasat:map-error')) return;
    }
    if (type === 'rasat:map-loading') {
      const page = pageByPath.get(frame.contentWindow.location.pathname);
      if (page) loading(page);
    } else if (type === 'rasat:map-error') {
      fail(message || 'Check the map data.');
    } else if (errorBox.hidden) {
      clearTimeout(timeout);
      workspace.setMapLayerReady(true);
      announcer.textContent = current.label + ' is open.';
    }
  });

  function sync({ active, gridVisible }) {
    if (active && !frame) {
      show(observation);
      if (gridVisible) gridToggle.click();
    } else if (!active && frame) {
      clearTimeout(timeout);
      errorBox.hidden = true;
      frame.remove();
      frame = null;
      workspace.setMapLayerReady(false);
    }
  }

  window.addEventListener('rasat:workspace-change', event => sync(event.detail));
  sync(workspace.getState());
})();
