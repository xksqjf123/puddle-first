/* Made-up neighbourhoods: sloping streets with low spots, kerbs, homes and part-blocked drains. */
(function (root) {
  'use strict';
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function town(seed, o = {}) {
    const K = o.bumpy ? 0.3 : 0.12; // bumpy ground has several small low spots instead of one wide bowl
    const r = rng(seed), w = 60, h = 42, dx = 3, N = w * h, z = new Float64Array(N), street = new Uint8Array(N), roof = new Uint8Array(N), runoff = new Float64Array(N).fill(0.6);
    const vs = [6, 23, 40, 54].map(v => v + Math.floor(r() * 3) - 1), hs = [5, 21, 36].map(v => v + Math.floor(r() * 3) - 1), W = 3;
    const dir = r() * 2 * Math.PI, slope = 0.002 + 0.005 * r(), waves = Array.from({ length: 5 }, () => ({ kx: (r() - 0.5) * K, ky: (r() - 0.5) * K, p: r() * 6.283, a: (0.12 + 0.16 * r()) * (o.bumpy ? 0.6 : 1) }));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, sx = vs.some(v => x >= v && x < v + W), sy = hs.some(v => y >= v && y < v + W);
      z[i] = 10 + slope * dx * (Math.cos(dir) * (x - w / 2) + Math.sin(dir) * (y - h / 2)) + waves.reduce((s, q) => s + q.a * Math.sin(q.kx * dx * x + q.ky * dx * y + q.p), 0);
      if (sx || sy) { street[i] = 1; runoff[i] = 0.9; } else z[i] += 0.13;
    }
    const homes = [];
    const xs = [[0, vs[0]], ...vs.map((v, i) => [v + W, i + 1 < vs.length ? vs[i + 1] : w])], ys = [[0, hs[0]], ...hs.map((v, i) => [v + W, i + 1 < hs.length ? hs[i + 1] : h])];
    for (const [y0, y1] of ys) for (const [x0, x1] of xs) {
      if (x1 - x0 < 5 || y1 - y0 < 5) continue;
      const nx = Math.floor((x1 - x0 - 1) / 4), gap = (x1 - x0) / nx;
      for (const top of (y1 - y0 > 9 ? [true, false] : [true])) for (let k = 0; k < nx; k++) {
        const hx = Math.round(x0 + gap * k + (gap - 3) / 2), hy = top ? y0 + 1 : y1 - 4, ring = [], cells = [];
        for (let y = hy; y < hy + 3; y++) for (let x = hx; x < hx + 3; x++) cells.push(y * w + x);
        for (let y = hy - 1; y <= hy + 3; y++) for (let x = hx - 1; x <= hx + 3; x++) if (x >= 0 && y >= 0 && x < w && y < h && (x < hx || y < hy || x > hx + 2 || y > hy + 2)) ring.push(y * w + x);
        cells.forEach(i => { roof[i] = 1; }); homes.push({ x: hx, y: hy, ring, cells, step: 0.06 + 0.12 * r() });
      }
    }
    homes.forEach(o => { const g = Math.max(...o.cells.map(i => z[i])); o.cells.forEach(i => { z[i] = g + 3; runoff[i] = 1; }); });
    const drains = [], add = (x, y) => { if (x > 0 && y > 0 && x < w - 1 && y < h - 1 && !drains.some(q => Math.hypot(q.x - x, q.y - y) < 5)) drains.push({ x, y, clog: r() < 0.65 ? 0.75 + 0.25 * r() : 0.3 * r() }); };
    for (const v of vs) for (const u of hs) add(v + (r() < 0.5 ? 0 : W - 1), u + (r() < 0.5 ? 0 : W - 1));
    for (const v of vs) for (const y of [13, 29]) if (r() < 0.5) add(v + (r() < 0.5 ? 0 : W - 1), y);
    for (const u of hs) for (const x of [15, 32, 47]) if (r() < 0.6) add(x, u + (r() < 0.5 ? 0 : W - 1));
    return { seed, w, h, dx, z, street, roof, runoff, homes, drains, n: 0.02 };
  }
  root.Towns = { rng, town };
  if (typeof module !== 'undefined') module.exports = root.Towns;
})(typeof globalThis !== 'undefined' ? globalThis : this);
