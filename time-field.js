'use strict';

// A schematic surface for the brand, independent of the Marine data layers.
// Each row is projected from the same height field and occludes the rows behind it.
window.createTimeField = function createTimeField(canvas) {
  const context = canvas.getContext('2d');
  if (!context) return null;
  const paper = getComputedStyle(document.documentElement).getPropertyValue('--paper').trim();
  let visible = false, animated = true, handle = 0, previous = 0, phase = 0;
  let width, height, scale;
  const peak = d => Math.exp(-d * d);
  function project(x, z) {
    const lateral = x + (z - .48) * .21;
    const a = .734 + .043 * Math.sin(phase);
    const b = .148 + .057 * Math.cos(.78 * phase);
    const high = (.37 + .095 * Math.cos(4.8 * z + phase * .45)) * peak((lateral - a) / (.126 + .054 * z));
    const low = (.205 + .048 * Math.sin(phase + 6 * z)) * peak((lateral - b) / .17);
    const swell = .069 * Math.cos(7.3 * x + z * 5.8 + phase * .71);
    const y = .497 + .405 * z - high - low + swell + .057 * Math.sin(13 * x - 6 * z + phase);
    return y * height;
  }
  function paint() {
    if (!width || !height) return;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.clearRect(0, 0, width, height);
    const small = width < 540, rows = small ? 38 : 62;
    const columns = Math.max(120, Math.round(width / 4.5));
    const line = new Path2D();
    let marker;
    for (let i = 0; i <= rows; i++) {
      const z = i / rows;
      const edge = new Path2D(), ribs = new Path2D();
      const active = i === Math.round(rows * .47);
      const offset = (.5 - z) * .09;
      for (let k = -18; k <= columns + 18; k++) {
        const x = k / columns + offset;
        const y = project(x, z);
        if (k === -18) edge.moveTo(x * width, y);
        else edge.lineTo(x * width, y);
        if (i && k % 3 === 0) {
          const next = x + .09 / rows;
          ribs.moveTo(next * width, project(next, z - 1 / rows));
          ribs.lineTo(x * width, y);
        }
      }
      const fill = new Path2D(edge);
      fill.lineTo(width + 100, height + 120);
      fill.lineTo(-100, height + 120);
      context.lineWidth = small ? .45 : .58;
      context.strokeStyle = 'rgba(41,42,41,' + (.17 + z * .23) + ')';
      context.stroke(ribs);
      context.fillStyle = paper;
      context.fill(fill);
      context.strokeStyle = 'rgba(18,19,18,' + (.29 + z * .50) + ')';
      context.lineWidth = i % 6 === 0 ? .97 : .68;
      context.stroke(edge);
      if (active) {
        line.addPath(edge);
        marker = {x: width * .541, y: project(.541, z)};
      }
    }
    context.strokeStyle = '#ff591c';
    context.lineWidth = 1.8;
    context.stroke(line);
    context.beginPath();
    context.moveTo(marker.x, marker.y);
    context.lineTo(marker.x, height);
    context.lineWidth = 1;
    context.setLineDash([2, 4]);
    context.stroke();
    context.setLineDash([]);
    context.beginPath();
    context.arc(marker.x, marker.y, small ? 4 : 5.3, 0, 2 * Math.PI);
    context.fillStyle = '#ff591c';
    context.fill();
    context.strokeStyle = paper;
    context.lineWidth = 2.2;
    context.stroke();
  }
  function frame(now) {
    if (now - previous >= 40) {
      if (previous) phase += Math.min(100, now - previous) * .00028;
      previous = now;
      paint();
    }
    handle = requestAnimationFrame(frame);
  }
  function resize() {
    if (!visible) return;
    const size = canvas.getBoundingClientRect();
    width = size.width;
    height = size.height;
    scale = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    paint();
  }
  new ResizeObserver(resize).observe(canvas);
  return {
    setState(show, play) {
      visible = show;
      animated = play;
      cancelAnimationFrame(handle);
      previous = 0;
      if (visible) {
        resize();
        if (animated) handle = requestAnimationFrame(frame);
      }
    }
  };
};
