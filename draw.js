/* Draws a neighbourhood from above, with roofs lifted a little so they read as houses. */
(function (root) {
  'use strict';
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t)), css = c => `rgb(${c.join(',')})`;
  const LOW = [112, 146, 104], HIGH = [203, 214, 160], ROAD_LOW = [74, 84, 92], ROAD_HIGH = [138, 147, 150];
  const WATER = [[126, 205, 226], [24, 134, 186], [9, 52, 110]];
  const letter = i => String.fromCharCode(65 + i % 26);

  function ground(map, px) { // the part that never changes
    const c = document.createElement('canvas'); c.width = map.w * px; c.height = map.h * px; const g = c.getContext('2d');
    const flat = [...map.z].filter((_, i) => !map.roof[i]).sort((a, b) => a - b), lo = flat[0], hi = flat[flat.length - 1];
    for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
      const i = y * map.w + x, near = map.roof[i] ? lo + (hi - lo) / 2 : map.z[i], t = Math.round(6 * (near - lo) / (hi - lo)) / 6; // seven height bands
      g.fillStyle = css(map.street[i] ? mix(ROAD_LOW, ROAD_HIGH, t) : mix(LOW, HIGH, t)); g.fillRect(x * px, y * px, px, px);
    }
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = Math.max(1, px * 0.12); // kerbs
    for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
      const s = map.street[y * map.w + x]; g.beginPath();
      if (x + 1 < map.w && map.street[y * map.w + x + 1] !== s) { g.moveTo((x + 1) * px, y * px); g.lineTo((x + 1) * px, (y + 1) * px); }
      if (y + 1 < map.h && map.street[(y + 1) * map.w + x] !== s) { g.moveTo(x * px, (y + 1) * px); g.lineTo((x + 1) * px, (y + 1) * px); }
      g.stroke();
    }
    return c;
  }

  function smooth(map, d) { // for the picture only: each square is shown as the weighted average of itself and its neighbours without roofs
    const o = new Float64Array(d.length);
    for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) { let s = 0, n = 0; for (let b = Math.max(0, y - 1); b <= Math.min(map.h - 1, y + 1); b++) for (let a = Math.max(0, x - 1); a <= Math.min(map.w - 1, x + 1); a++) { const i = b * map.w + a; if (!map.roof[i]) { const k = a === x && b === y ? 4 : a === x || b === y ? 2 : 1; s += k * d[i]; n += k; } } o[y * map.w + x] = n ? s / n : 0; }
    return o;
  }
  const drawn = (map, depth, i) => smooth(map, depth)[i] >= 0.012; // is water at square i deep enough to be painted
  function water(g, map, px, depth) {
    const d = smooth(map, depth);
    for (let i = 0; i < d.length; i++) {
      if (d[i] < 0.012 || map.roof[i]) continue; // same limit as drawn()
      const t = Math.min(1, d[i] / 0.35), c = t < 0.5 ? mix(WATER[0], WATER[1], t * 2) : mix(WATER[1], WATER[2], t * 2 - 1);
      g.fillStyle = `rgba(${c.join(',')},${Math.min(0.95, 0.35 + t * 2)})`; g.fillRect((i % map.w) * px, Math.floor(i / map.w) * px, px, px);
    }
  }

  function homes(g, map, px, wet) {
    map.homes.forEach((o, k) => {
      const x = o.x * px, y = o.y * px, s = 3 * px, up = px * 0.7, bad = wet && wet[k] > 0;
      g.fillStyle = 'rgba(20,32,40,.25)'; g.fillRect(x + px * 0.35, y + px * 0.35, s, s);
      g.fillStyle = bad ? '#8c1c14' : '#8d9aa2'; g.fillRect(x, y, s, s); // wall
      g.fillStyle = bad ? '#e2412f' : '#f7f8f6'; g.fillRect(x, y - up, s, s * 0.5 + up * 0.3);
      g.fillStyle = bad ? '#c4301f' : '#dde3e4'; g.fillRect(x, y - up + s * 0.5 + up * 0.3 - 1, s, s * 0.5 - up * 0.3 + 1);
    });
  }

  function drains(g, map, px, chosen, opt = {}) {
    const R = Math.max(opt.r || 8, px * 1.25);
    map.drains.forEach((q, i) => {
      const x = (q.x + 0.5) * px, y = (q.y + 0.5) * px, on = chosen.includes(i);
      g.beginPath(); g.arc(x, y, on ? R * 1.25 : R, 0, 7); g.fillStyle = on ? '#ffd23f' : '#fff'; g.fill(); g.lineWidth = on ? 3 : 1.5; g.strokeStyle = '#18252d'; g.stroke();
      if (!on && !opt.clean) { g.save(); g.clip(); g.fillStyle = '#8a5a2b'; g.fillRect(x - R, y + R - 2 * R * q.clog, 2 * R, 2 * R * q.clog); g.restore(); }
      g.fillStyle = !on && !opt.clean && q.clog > 0.5 ? '#fff' : '#18252d'; g.font = `700 ${Math.round(R * 1.15)}px "Segoe UI", system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(letter(i), x, y + 1);
      if (opt.ring && opt.ring.includes(i)) for (const [wide, col] of [[6, '#fff'], [3, '#b52a1b']]) { g.beginPath(); g.arc(x, y, R * 1.7, 0, 7); g.lineWidth = wide; g.strokeStyle = col; g.stroke(); }
    });
  }
  root.Draw = { ground, water, drawn, homes, drains, letter };
})(typeof globalThis !== 'undefined' ? globalThis : this);
