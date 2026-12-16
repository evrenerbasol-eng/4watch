/* RASAT Marine 0.3.0 — proven local demo settings; no service configuration. */
(function (root, factory) {
  'use strict';
  const config = factory();
  if (typeof module === 'object' && module.exports) module.exports = config;
  else root.RASATConfig = config;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  return Object.freeze({
    app: Object.freeze({ name: '4WATCH AI', version: '0.3.0', mode: 'DEMO' }),
    // Values extracted from the approved visual workspace, in screen pixels.
    // These are display controls, not geographic distances or measured coverage.
    grid: Object.freeze({
      cellSizes: Object.freeze([40, 64, 88]),
      defaultCellSize: 64,
      defaultZoom: 100,
      minZoom: 50,
      maxZoom: 200,
      zoomStep: 25,
      gridVisible: true,
      initialHeight: 2400,
      minimumHeight: 1800,
      minimumViewportHeight: 320,
      fallbackViewportHeight: 800,
      viewportHeightMultiplier: 3,
      extensionThreshold: 1.25,
      extensionViewportMultiplier: 2,
    }),
  });
});
