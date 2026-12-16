'use strict';
/* Visitors see the product boxes without signing in. "Demo login" opens the sign-in; a signed-in
   account continues into the demonstrations. The check runs in the browser: it is a doorway, not a lock. */
(() => {
  const real = window.RASATSession;
  let login = location.hash === '#login';
  const mark = () => { document.documentElement.toggleAttribute('data-signed', !!real.getSnapshot()); };
  window.RASATSession = Object.freeze({
    canonicalUsername: real.canonicalUsername, storage: real.storage,
    normalizeUsername: real.normalizeUsername, isDemoUsername: real.isDemoUsername,
    start: (u, p) => { const s = real.start(u, p); mark(); return s; },
    getSnapshot: () => real.getSnapshot() || (login ? null : { username: 'guest' }),
    signedIn: () => !!real.getSnapshot(),
    clear() { real.clear(); login = true; mark(); }
  });
  mark();
  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('to-logout')?.addEventListener('click', () => { real.clear(); history.replaceState(null, '', location.pathname); location.reload(); });
  });
})();
