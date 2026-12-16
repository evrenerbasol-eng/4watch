'use strict';

// Product grants come from the authenticated account, never the URL or the typed password.
// The local demo has a single canonical identity. New accounts start without product grants.
const WatchSystems = (() => {
  const products = Object.freeze({ marine: 'Marine', health: 'Health', com: 'Com', energy: 'Energy', cities: 'Cities', finance: 'Finance' });
  const order = Object.freeze(Object.keys(products));
  const demoProducts = Object.freeze(['marine', 'health', 'com', 'energy', 'cities', 'finance']);
  // Five boxes open at random in one connected group beside the password cell.
  // The middle row keeps the 4WATCH letters free.
  function slots(columns, passwordCell, allowed, random = Math.random) {
    const row = Math.floor(passwordCell / columns);
    const top = row < 2 || (row === 2 && random() < 0.5);
    const rows = top ? [0, 1] : [3, 4];
    const start = rows[Math.floor(random() * 2)] * columns + passwordCell % columns;
    const cells = [start];
    const keys = [...order.filter(id => allowed.includes(id)), ...(columns >= 7 ? ['overview'] : [])];
    while (cells.length < keys.length) {
      const next = new Set();
      for (const cell of cells) {
        const r = Math.floor(cell / columns), c = cell % columns;
        for (const [y, x] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) {
          const i = y * columns + x;
          if (rows.includes(y) && x >= 0 && x < columns && !cells.includes(i)) next.add(i);
        }
      }
      const options = [...next];
      cells.push(options[Math.floor(random() * options.length)]);
    }
    for (let i = keys.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [keys[i], keys[j]] = [keys[j], keys[i]]; }
    return keys.map((key, n) => ({ key, index: cells[n] }));
  }
  function forAccount(session, grants = new Map([['guest', demoProducts], [session.canonicalUsername, demoProducts]])) {
    function allowed(account) {
      if (!account?.username) return [];
      const keys = grants.get(account.username);
      return Array.isArray(keys) ? order.filter(id => keys.includes(id)) : [];
    }
    function resolve(hash, account) {
      if (!account?.username) return 'signin';
      if (hash === '#overview') return 'overview';
      const key = hash === '#workspace' ? 'marine' : hash === '#communication' ? 'com' : hash.slice(1);
      return hash.startsWith('#') && allowed(account).includes(key) ? key : 'systems';
    }
    return Object.freeze({
      allowed: () => allowed(session.getSnapshot()),
      resolve: hash => resolve(hash, session.getSnapshot())
    });
  }
  return Object.freeze({ products, forAccount, slots });
})();

if (typeof module !== 'undefined') module.exports = WatchSystems;
else window.WatchAccess = WatchSystems.forAccount(window.RASATSession);
