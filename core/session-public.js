'use strict';
/* Public website. There are no accounts in this file. Product pages are open to every visitor. */
(() => {
  let visitor = location.hash !== '#login';
  const none = { getItem: () => null, setItem() {}, removeItem() {} };
  let typed = 'guest';
  window.RASATSession = Object.freeze({
    get canonicalUsername() { return typed; }, storage: none,
    getSnapshot: () => visitor ? { username: 'guest' } : null,
    clear() { visitor = false; },
    normalizeUsername: v => String(v).trim(), isDemoUsername: v => { typed = String(v).slice(0, 12); return true; }, start: () => null
  });
  window.RASATWorkspace = Object.freeze({ open() {}, close() {} });
})();
