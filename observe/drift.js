'use strict';

// One simulation per observation view. Positions are cached by whole model hour so
// seeking backwards never integrates a second route or reveals a future release.
const DrifterSimulation = (() => {
  function create(field, settings) {
    const {alpha, limit, stepMinutes} = settings;
    if (!Number.isInteger(limit) || limit < 1 || !Number.isFinite(alpha) || alpha < 0 ||
        !(stepMinutes > 0 && Number.isInteger(60 / stepMinutes))) throw new Error('Invalid drift settings');
    const steps = 60 / stepMinutes, seconds = stepMinutes * 60, drops = [];
    const validTime = hour => Number.isInteger(hour) && hour >= 0 && hour < field.nt;
    function velocity(t, lon, lat) {
      const v = field.sample(t, lon, lat);
      if (!v || !alpha) return v;
      const wind = field.wind(t, lon, lat);
      return wind ? [v[0] + alpha * wind[0], v[1] + alpha * wind[1]] : null;
    }
    function boundary(lon, lat) {
      if (!field.inBounds(lon, lat)) return 'outside';
      return field.isSea(lon, lat) ? null : 'beached';
    }
    function advance(start, hour) {
      let {lon, lat} = start;
      for (let i = 0; i < steps; i++) {
        const t = hour + i / steps;
        const v = velocity(t, lon, lat);
        if (!v) return {lon, lat, state: 'missing'};
        const dx = seconds / (111320 * Math.cos(lat * Math.PI / 180)), dy = seconds / 110540;
        const midLon = lon + dx * v[0] / 2, midLat = lat + dy * v[1] / 2;
        const edge = boundary(midLon, midLat);
        if (edge) return {lon: midLon, lat: midLat, state: edge};
        const mid = velocity(t + 0.5 / steps, midLon, midLat);
        if (!mid) return {lon, lat, state: 'missing'};
        lon += mid[0] * dx;
        lat += mid[1] * dy;
        const state = boundary(lon, lat);
        if (state) return {lon, lat, state};
      }
      return {lon, lat, state: 'drifting'};
    }
    function add(hour, lon, lat) {
      if (!validTime(hour)) throw new RangeError('Outside model time');
      if (drops.length >= limit) return 'limit';
      const edge = boundary(lon, lat);
      if (edge) return edge === 'beached' ? 'land' : edge;
      if (!velocity(hour, lon, lat)) return 'missing';
      drops.push({hour, path: [{lon, lat, state: 'drifting'}]});
      return null;
    }
    function at(hour) {
      if (!validTime(hour)) throw new RangeError('Outside model time');
      const visible = [];
      drops.forEach((drop, i) => {
        const elapsed = hour - drop.hour;
        if (elapsed < 0) return;
        const path = drop.path;
        while (path.length <= elapsed && path[path.length - 1].state === 'drifting') {
          path.push(advance(path[path.length - 1], drop.hour + path.length - 1));
        }
        visible.push({id: i + 1, ...path[Math.min(elapsed, path.length - 1)]});
      });
      return visible;
    }
    return {add, at, get size() { return drops.length; }, clear() { drops.length = 0; }};
  }
  return {create};
})();

if (typeof module !== 'undefined') module.exports = DrifterSimulation;
