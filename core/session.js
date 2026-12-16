/* RASAT Marine 0.3.0 — local demo verifier and shared session; no server authentication. */
(function (root, factory) {
  'use strict';
  const session = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = session;
  else root.RASATSession = session;
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
  'use strict';

  // This verifier gates the local demo only. No plaintext password is bundled.
  const DEMO_ACCOUNT = Object.freeze({
    username: 'erbasol',
    passwordSha256: '28165145364d8dc5ba3be30a34cffba366caa596d25eb680abe9aac109036631',
  });
  const SESSION_KEY = 'rasat-demo-session';
  const IDENTITY_KEYS = Object.freeze(['rasat-demo-stage', 'rasat-demo-user', 'rasat-demo-user-cell']);

  // Preserve the approved Turkish spelling, casing and pasted-spacing behavior.
  // Every accepted identity is stored and displayed under its canonical name.
  function normalizeUsername(value) {
    return String(value).normalize('NFKC')
      .replace(/[\u200b-\u200d\u2060\ufeff]/g, '')
      .toLocaleLowerCase('tr-TR').replace(/ş/g, 's').replace(/\s+/g, '');
  }
  function isDemoUsername(value) { return normalizeUsername(value) === DEMO_ACCOUNT.username; }
  function verifyCredentials(username, password) {
    return isDemoUsername(username) && typeof password === 'string' &&
      sha256(password.trim()) === DEMO_ACCOUNT.passwordSha256;
  }

  // Synchronous SHA-256 works offline, including file:// previews without WebCrypto.
  function sha256(text) {
    const bytes = [];
    for (let index = 0; index < text.length; index += 1) {
      let code = text.charCodeAt(index);
      if (code >= 0xd800 && code <= 0xdbff) {
        const next = text.charCodeAt(index + 1);
        if (next >= 0xdc00 && next <= 0xdfff) { code = 0x10000 + ((code - 0xd800) << 10) + next - 0xdc00; index += 1; }
        else code = 0xfffd;
      } else if (code >= 0xdc00 && code <= 0xdfff) code = 0xfffd;
      if (code < 0x80) bytes.push(code);
      else if (code < 0x800) bytes.push(0xc0 | (code >>> 6), 0x80 | (code & 63));
      else if (code < 0x10000) bytes.push(0xe0 | (code >>> 12), 0x80 | ((code >>> 6) & 63), 0x80 | (code & 63));
      else bytes.push(0xf0 | (code >>> 18), 0x80 | ((code >>> 12) & 63), 0x80 | ((code >>> 6) & 63), 0x80 | (code & 63));
    }
    const bitLength = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    const high = Math.floor(bitLength / 0x100000000);
    const low = bitLength >>> 0;
    for (let index = 3; index >= 0; index -= 1) bytes.push((high >>> (index * 8)) & 255);
    for (let index = 3; index >= 0; index -= 1) bytes.push((low >>> (index * 8)) & 255);
    const constants = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
    ];
    const hash = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const rotate = (value, amount) => (value >>> amount) | (value << (32 - amount));
    const words = new Uint32Array(64);
    for (let offset = 0; offset < bytes.length; offset += 64) {
      for (let index = 0; index < 16; index += 1) {
        const at = offset + index * 4;
        words[index] = ((bytes[at] << 24) | (bytes[at + 1] << 16) | (bytes[at + 2] << 8) | bytes[at + 3]) >>> 0;
      }
      for (let index = 16; index < 64; index += 1) {
        const first = rotate(words[index - 15], 7) ^ rotate(words[index - 15], 18) ^ (words[index - 15] >>> 3);
        const second = rotate(words[index - 2], 17) ^ rotate(words[index - 2], 19) ^ (words[index - 2] >>> 10);
        words[index] = (words[index - 16] + first + words[index - 7] + second) >>> 0;
      }
      let [a, b, c, d, e, f, g, h] = hash;
      for (let index = 0; index < 64; index += 1) {
        const upper = rotate(e, 6) ^ rotate(e, 11) ^ rotate(e, 25);
        const choose = (e & f) ^ (~e & g);
        const first = (h + upper + choose + constants[index] + words[index]) >>> 0;
        const lower = rotate(a, 2) ^ rotate(a, 13) ^ rotate(a, 22);
        const majority = (a & b) ^ (a & c) ^ (b & c);
        const second = (lower + majority) >>> 0;
        h = g; g = f; f = e; e = (d + first) >>> 0; d = c; c = b; b = a; a = (first + second) >>> 0;
      }
      [a, b, c, d, e, f, g, h].forEach((value, index) => { hash[index] = (hash[index] + value) >>> 0; });
    }
    return hash.map(value => value.toString(16).padStart(8, '0')).join('');
  }


  // Mirror successful operations in memory. Once browser storage fails, keep
  // using that same in-memory view so denied reads, writes or removals cannot
  // restore stale identity data. Nothing here is a security boundary.
  function createSafeStorage(getStorage = () => root.sessionStorage) {
    const memory = new Map();
    let memoryOnly = false;
    return Object.freeze({
      getItem(key) {
        key = String(key);
        if (!memoryOnly) {
          try {
            const value = getStorage().getItem(key);
            if (value === null) memory.delete(key);
            else memory.set(key, String(value));
            return value === null ? null : String(value);
          } catch { memoryOnly = true; }
        }
        return memory.get(key) ?? null;
      },
      setItem(key, value) {
        key = String(key);
        value = String(value);
        memory.set(key, value);
        if (!memoryOnly) {
          try { getStorage().setItem(key, value); }
          catch { memoryOnly = true; }
        }
      },
      removeItem(key) {
        key = String(key);
        memory.delete(key);
        if (!memoryOnly) {
          try { getStorage().removeItem(key); }
          catch { memoryOnly = true; }
        }
      },
    });
  }

  function createSession(options = {}) {
    const getStorage = typeof options.getStorage === 'function' ? options.getStorage :
      Object.prototype.hasOwnProperty.call(options, 'storage') ? () => options.storage : () => root.sessionStorage;
    const storage = createSafeStorage(getStorage);
    const snapshot = () => Object.freeze({ username: DEMO_ACCOUNT.username, mode: 'DEMO' });
    function getSnapshot() {
      try {
        const value = JSON.parse(storage.getItem(SESSION_KEY) || 'null');
        if (!value || typeof value.username !== 'string' || !isDemoUsername(value.username) || value.mode !== 'DEMO') return null;
        // Whitelist the handoff fields rather than exposing arbitrary storage.
        return snapshot();
      } catch { return null; }
    }
    function start(username, password) {
      if (!verifyCredentials(username, password)) {
        storage.removeItem(SESSION_KEY);
        return null;
      }
      const current = snapshot();
      storage.setItem(SESSION_KEY, JSON.stringify(current));
      return current;
    }
    function clear() {
      [SESSION_KEY, ...IDENTITY_KEYS].forEach(key => storage.removeItem(key));
    }
    return Object.freeze({
      canonicalUsername: DEMO_ACCOUNT.username,
      normalizeUsername,
      isDemoUsername,
      verifyCredentials,
      storage,
      start,
      getSnapshot,
      clear,
    });
  }

  return Object.freeze({ ...createSession(), createSession, createSafeStorage, sha256 });
});
