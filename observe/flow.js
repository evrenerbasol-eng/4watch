'use strict';

// Decorative streamlets show the local bearing and relative speed. Their screen
// motion never supplies a position to the physical drifter integrator.
const OceanFlow = (() => {
  function particles(map, field, canvas) {
    // Keep the short strokes on a CPU canvas even on software WebGL renderers.
    // Upload a single transparent bitmap instead of tessellating thousands of paths.
    const ctx = canvas.getContext('2d', {willReadFrequently: true});
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const lines = [];
    let width, height, hour = 0, frame = 0, enabled = false, moving = false;
    const palette = ['#6bd8ba35', '#78eac65c', '#97f6d88f', '#b1ffe6bb'];
    const stops = [0.42, 0.26, 0.14, 0.05, 0];
    const visible = () => enabled && !moving && !document.hidden;
    function seed() {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const scale = Math.min(2, devicePixelRatio || 1);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.lineCap = 'round';
      lines.length = 0;
      // Stable jitter: an hourly change updates vectors in place, without flashing.
      let state = 43;
      const random = () => ((state = Math.imul(state, 1664525) + 1013904223 >>> 0) / 4294967296);
      const stride = Math.max(16, Math.sqrt(width * height / 3800));
      for (let y = 0; y < height; y += stride) {
        for (let x = 0; x < width; x += stride) {
          const px = x + random() * stride, py = y + random() * stride;
          const {lng, lat} = map.unproject([px, py]);
          if (!field.isSea(lng, lat)) continue;
          const p = map.project([lng, lat]);
          if (Math.hypot(px - p.x, py - p.y) > 1) continue;
          lines.push({lng, lat, x: p.x, y: p.y, phase: random(), dx: 0, dy: 0, rate: 0});
        }
      }
    }
    function vectors() {
      for (const line of lines) {
        line.rate = 0;
        const {lng, lat, x, y} = line;
        const vector = field.sample(hour, lng, lat);
        if (!vector) continue;
        const [u, v] = vector, speed = Math.hypot(u, v);
        if (speed < 0.006) continue;
        const east = u / (speed * Math.cos(lat * Math.PI / 180)), north = v / speed;
        const probe = map.project([lng + 0.01 * east, lat + 0.01 * north]);
        const distance = Math.hypot(probe.x - x, probe.y - y);
        if (!(distance > 0)) continue;
        const strength = Math.min(1, speed / 0.75);
        // Clip the full stroke to sea, including the space between its endpoints.
        const extent = Math.min(0.36, (0.19 + strength * 0.25) / distance);
        const samples = Math.ceil(extent / 0.005);
        let length = 0;
        for (let i = 1; i <= samples; i++) {
          const d = extent * i / samples;
          if (!field.isSea(lng + d * east, lat + d * north)) break;
          length = d;
        }
        const end = map.project([lng + length * east, lat + length * north]);
        line.dx = end.x - x;
        line.dy = end.y - y;
        if (Math.hypot(line.dx, line.dy) > 2) line.rate = 0.00032 + strength * 0.00045;
      }
    }
    function draw(now) {
      frame = 0;
      if (!visible()) return;
      ctx.clearRect(0, 0, width, height);
      // Four batched strokes per frame, independent of particle count. No map repaint.
      for (let k = 0; k < palette.length; k++) {
        ctx.beginPath();
        ctx.strokeStyle = palette[k];
        ctx.lineWidth = k === 3 ? 1.5 : 1.1;
        for (const l of lines) {
          if (!l.rate) continue;
          const head = ((l.phase + now * l.rate) % 1) * 1.42;
          const a = Math.max(0, head - stops[k]);
          const b = Math.min(1, head - stops[k+1]);
          if (a >= b) continue;
          ctx.moveTo(l.x + a * l.dx, l.y + a * l.dy);
          ctx.lineTo(l.x + b * l.dx, l.y + b * l.dy);
        }
        ctx.stroke();
      }
      if (!motion.matches) frame = requestAnimationFrame(draw);
    }
    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      ctx.clearRect(0, 0, width || 0, height || 0);
    }
    function refresh() {
      stop();
      if (!visible()) return;
      seed();
      vectors();
      draw(motion.matches ? 0 : performance.now());
    }
    map.on('movestart', () => { moving = true; stop(); });
    map.on('moveend', () => { moving = false; refresh(); });
    map.on('resize', refresh);
    motion.addEventListener('change', refresh);
    document.addEventListener('visibilitychange', refresh);
    return {
      show(on) { enabled = on; canvas.hidden = !on; refresh(); },
      setHour(t) {
        if (hour === t) return;
        hour = t;
        if (!visible()) return;
        vectors();
        if (motion.matches) draw(0);
      }
    };
  }

  function heatmap(map, field, breaks) {
    let canvas, ctx, img, last;
    const id = 'current-speed';
    const [west, south, east, north] = field.bounds;
    const tones = [[16,40,59,40], [20,70,98,150], [20,90,114,200],
      [31,143,138,220], [115,201,164,232], [234,245,200,242]];
    const rgba = new Uint8ClampedArray(4), packed = new Uint32Array(rgba.buffer);
    function color(speed) {
      let i = 1;
      while (i < breaks.length - 1 && speed > breaks[i]) i++;
      const k = Math.min(1, (speed - breaks[i-1]) / (breaks[i] - breaks[i-1]));
      for (let j = 0; j < 4; j++) rgba[j] = tones[i-1][j] * (1-k) + tones[i][j] * k;
      return packed[0];
    }
    return (show, hour) => {
      if (!show) {
        if (canvas) map.setLayoutProperty(id, 'visibility', 'none');
        return;
      }
      if (!canvas) {
        canvas = document.createElement('canvas');
        canvas.width = field.width;
        canvas.height = field.height;
        ctx = canvas.getContext('2d');
        img = ctx.createImageData(field.width, field.height);
      }
      const changed = last !== hour;
      if (changed) {
        field.speedRaster(hour, new Uint32Array(img.data.buffer), color);
        ctx.putImageData(img, 0, 0);
        last = hour;
      }
      if (!map.getSource(id)) {
        map.addSource(id, {type: 'canvas', canvas, animate: false,
          coordinates: [[west,north], [east,north], [east,south], [west,south]]});
        map.addLayer({id, type: 'raster', source: id, paint: {
          'raster-opacity': 0.78, 'raster-fade-duration': 0, 'raster-resampling': 'nearest'
        }}, 'coast');
      } else {
        map.setLayoutProperty(id, 'visibility', 'visible');
        if (changed) {
          const source = map.getSource(id);
          source.play();
          source.pause();
        }
      }
    };
  }
  return {particles, heatmap};
})();
