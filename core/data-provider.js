/* RASAT observation-provider boundary. No source is connected in this release. */
(function (root, factory) {
  'use strict';
  const provider = factory();
  if (typeof module === 'object' && module.exports) module.exports = provider;
  if (root) root.RASATDataProvider = provider;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';
  const descriptor = Object.freeze({
    id: 'unconfigured',
    mode: 'unconfigured',
    schemaVersion: '1.0',
    configured: false,
  });
  return Object.freeze({
    describe: () => descriptor,
    async readObservations() {
      // Missing observations do not imply clean water or a zero risk score.
      return Object.freeze({
        status: 'not-configured',
        observations: Object.freeze([]),
        sources: Object.freeze([]),
        lastUpdatedAt: null,
      });
    },
  });
});
