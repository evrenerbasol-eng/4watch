'use strict';
/* The line inside each product box moves: waves roll, the pulse travels, bars rise and fall. */
(() => {
  const S = Math.sin, W = 360;
  const line = (f, step = 6) => { let d = ''; for (let x = -6; x <= W + 6; x += step) d += (d ? 'L' : 'M') + x + ' ' + f(x).toFixed(1); return d; };
  const beat = u => { u = ((u % 150) + 150) % 150; return u < 44 ? 0 : u < 56 ? -9 * S((u - 44) / 12 * Math.PI) : u < 76 ? 0 : u < 84 ? (u - 76) * 1.4 : u < 92 ? 11 - (u - 84) * 7.4 : u < 100 ? -48 + (u - 92) * 9.5 : u < 106 ? 28 - (u - 100) * 4.7 : u < 122 ? 0 : -15 * S((u - 122) / 28 * Math.PI); };
  const make = {
    overview: t => line(x => 50 - 26 * S(x / 58 - t * .7) * S(x / 190 + t * .23) - 8 * S(x / 27 + t * .5), 8),
    marine: t => line(x => 50 + 15 * S(x / 21 - t * 1.6) + 5 * S(x / 9 - t * 2.3), 5),
    energy: t => { let d = 'M-6 70'; for (let i = 0; i < 9; i++) { const x = 8 + i * 42, h = 16 + 34 * (.5 + .5 * S(t * .9 + i * 1.9)) * (.55 + .45 * S(t * .37 + i)); d += 'L' + x + ' 70L' + (x + 16) + ' ' + (70 - h).toFixed(1) + 'L' + (x + 30) + ' 70'; } return d + 'L366 70'; },
    com: t => { let d = ''; for (let i = 0; i < 44; i++) { const x = 6 + i * 8, env = .25 + .75 * Math.abs(S(i / 7 - t * .8)), h = 4 + 34 * env * Math.abs(S(i * 1.7 + t * 3.1)); d += 'M' + x + ' ' + (50 - h).toFixed(1) + 'V' + (50 + h).toFixed(1); } return d; },
    health: t => line(x => 57 + beat(x + t * 46), 2),
    cities: t => { let d = 'M-6 72'; for (let i = 0; i < 12; i++) { const x = i * 31, h = 12 + 44 * (.5 + .5 * S(i * 2.3 + t * .55)) * (.5 + .5 * S(i * .9 - t * .31)); d += 'V' + (72 - h).toFixed(1) + 'H' + (x + 22) + 'V72H' + (x + 31); } return d; },
    finance: t => line(x => 62 - x * .1 - 13 * S(x / 37 - t * .9) - 7 * S(x / 13 - t * 1.7) - 4 * S(x / 5.5 + t * 2.4), 6)
  };
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), stage = document.getElementById('experience');
  let last = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (now - last < 50 || document.hidden || calm.matches || stage.dataset.motion === 'paused') return;
    last = now;
    for (const link of document.querySelectorAll('#tile-grid a[data-system]')) {
      const path = link.querySelector('.trace path'), f = make[link.dataset.system];
      if (path && f) path.setAttribute('d', f(now / 1000));
    }
  }
  requestAnimationFrame(frame);
})();
