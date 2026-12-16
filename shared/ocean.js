'use strict';

// UTC hours from t0, degrees east/north, velocities in m/s. No I/O until load().
const OceanField = (() => {
  const hour = 3600000;
  const mercator = lat => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360));
  function requireData(ok, path) {
    if (!ok) throw new Error('Invalid ocean data: ' + path);
  }

  async function unpack(response, length) {
    const text = (await response.text()).trim();
    let bytes;
    if (Uint8Array.fromBase64) bytes = Uint8Array.fromBase64(text);
    else {
      const raw = atob(text);
      bytes = new Uint8Array(raw.length);
      for (let i = 0; i < raw.length; ++i) bytes[i] = raw.charCodeAt(i);
    }
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    const buffer = await new Response(stream).arrayBuffer();
    requireData(buffer.byteLength === length, response.url || 'gzip length');
    return buffer;
  }

  function dimensions(m) {
    const size = m.nx * m.ny * m.nt;
    requireData([m.nx, m.ny, m.nt].every(x => Number.isSafeInteger(x) && x > 1) &&
      [m.lat0, m.lon0, m.dlat, m.dlon, m.scale, Date.parse(m.t0)].every(Number.isFinite) &&
      m.dlat > 0 && m.dlon > 0 && m.scale > 0 && size < 1e8, 'grid');
    return size;
  }

  function restoreDeltas(buffer, m) {
    const bytes = new Uint8Array(buffer);
    const plane = m.nx * m.ny, component = plane * m.nt;
    // The first hour of v starts a new sequence. Summation wraps modulo 256.
    for (const start of [0, component]) {
      for (let i = start + plane; i < start + component; ++i) bytes[i] += bytes[i - plane];
    }
  }

  function sampler(m, q, offset) {
    const {nx, ny, nt, lon0, lat0, dlon, dlat, scale} = m;
    const plane = nx * ny, component = plane * nt;
    return (t, lon, lat) => {
      t += offset;
      const x = (lon - lon0) / dlon, y = (lat - lat0) / dlat;
      if (!(t >= 0 && t <= nt - 1 && x >= 0 && x < nx - 1 && y >= 0 && y < ny - 1)) return null;
      const i = Math.floor(y), j = Math.floor(x), h = Math.floor(t);
      const fx = x - j, fy = y - i, ft = t - h;
      let u = 0, v = 0, sum = 0;
      for (let dt = 0; dt <= (ft ? 1 : 0); dt++) {
        const base = (h + dt) * plane + i * nx + j;
        for (let dy = 0; dy <= 1; dy++) {
          const rowWeight = (dy ? fy : 1 - fy) * (dt ? ft : 1 - ft);
          for (let dx = 0; dx <= 1; dx++) {
            const k = base + dy * nx + dx, w = rowWeight * (dx ? fx : 1 - fx);
            if (!w || q[k] === -128 || q[k + component] === -128) continue;
            u += w * q[k];
            v += w * q[k + component];
            sum += w;
          }
        }
      }
      return sum < 0.5 ? null : [u * scale / sum, v * scale / sum];
    };
  }

  async function load(baseUrl, request = fetch) {
    const base = String(baseUrl).replace(/\/?$/, '/');
    async function get(file) {
      const response = await request(base + file);
      requireData(response.ok, file);
      return response;
    }
    const [m, w] = await Promise.all(['meta.json', 'wind_meta.json'].map(async file => (await get(file)).json()));
    const volume = dimensions(m), windVolume = dimensions(w);
    const {W, H, lonMin: west, latMin: south, lonMax: east, latMax: north, nt} = m;
    requireData(m.enc === 'gzip,int8,comp-planar,time-delta' && m.dt_h === 1 &&
      Number.isSafeInteger(W) && W > 0 && Number.isSafeInteger(H) && H > 0 && W * H < 1e8 &&
      [west, east, south, north].every(Number.isFinite) && west < east && south < north, 'meta.json');
    const [uv, windBytes, mask] = await Promise.all([
      get('uv.b64.txt').then(r => unpack(r, volume * 2)),
      get('wind.b64.txt').then(r => unpack(r, windVolume * 2)),
      get('lut.b64.txt').then(r => unpack(r, W * H * 2))
    ]);
    restoreDeltas(uv, m);
    const q = new Int8Array(uv), view = new DataView(mask);
    const t0 = Date.parse(m.t0), top = mercator(north), span = top - mercator(south);
    const indexAt = k => view.getUint16(k * 2, true);
    const inBounds = (lon, lat) => lon >= west && lon < east && lat > south && lat <= north;
    function isSea(lon, lat) {
      if (!inBounds(lon, lat)) return false;
      const col = Math.floor((lon - west) / (east - west) * W);
      const row = Math.floor((top - mercator(lat)) / span * H);
      return row >= 0 && row < H && indexAt(row * W + col) !== 65535;
    }
    // Only the optional speed layer uses the native Mercator raster and its cell lookup.
    function speedRaster(t, pixels, palette) {
      requireData(Number.isInteger(t) && t >= 0 && t < nt && pixels.length === W * H, 'speed raster');
      const cells = new Uint32Array(m.nx * m.ny);
      for (let i = 0; i < cells.length; i++) {
        const k = t * cells.length + i;
        if (q[k] !== -128 && q[k + volume] !== -128) {
          cells[i] = palette(m.scale * Math.hypot(q[k], q[k + volume]));
        }
      }
      for (let i = 0; i < pixels.length; i++) pixels[i] = cells[indexAt(i)] || 0;
    }
    return {
      t0, nt, bounds: [west, south, east, north], width: W, height: H, source: m.source,
      sample: sampler(m, q, 0), wind: sampler(w, new Int8Array(windBytes), (t0 - Date.parse(w.t0)) / hour),
      isSea, inBounds, speedRaster
    };
  }
  return {load};
})();

if (typeof module !== 'undefined') module.exports = OceanField;
