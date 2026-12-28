/* Street flood engine: rain on a height grid, water moving between cells, drains taking it away.
   Flow between cells: local inertial form of the shallow water equations (Bates, Horritt and Fewtrell, 2010).
   We also tried the smoothing term of de Almeida and others (2012). Here it made results depend more on the time step, so it is not used.
   Works in the browser, in a worker and in Node. No network, no AI model. */
(function (root) {
  'use strict';
  const G = 9.81, DRY = 1e-4;
  // Inlet capacity in m3/s at depth d: a weir when shallow, an orifice when deep.
  const WEIR = 1.66, ORIFICE = 0.67;
  const inlet = (d, open, perimeter = 2.4, area = 0.3) => open <= 0 || d <= 0 ? 0 : open * Math.min(WEIR * perimeter * Math.pow(d, 1.5), ORIFICE * area * Math.sqrt(2 * G * d));

  function create(map, opt = {}) {
    const { w, h, dx, z } = map, N = w * h;
    const s = { map, t: 0, d: new Float64Array(N), qx: new Float64Array((w + 1) * h), qy: new Float64Array(w * (h + 1)), peak: new Float64Array(N), rained: 0, drained: 0, left: 0, taken: new Float64Array(map.drains.length),
      open: map.drains.map((q, i) => opt.cleared && opt.cleared.includes(i) ? 1 : 1 - q.clog), rain: opt.rain, n: map.n || 0.02, edge: map.edge !== 'wall', pace: opt.pace || 0.6 };
    return s;
  }

  function face(q, za, da, zb, db, dt, dx, n) { // flow per metre from a to b
    const ha = za + da, hb = zb + db, hf = Math.max(ha, hb) - Math.max(za, zb);
    if (hf <= DRY) return 0;
    const f = (q - G * hf * dt * (hb - ha) / dx) / (1 + G * dt * n * n * Math.abs(q) / (hf * hf * Math.cbrt(hf)));
    const cap = hf * Math.sqrt(G * hf); // never faster than a free surface wave
    return f > cap ? cap : f < -cap ? -cap : f;
  }

  function step(s, limit = Infinity) {
    const { w, h, dx, z, drains, roof } = s.map, { d, qx, qy, n } = s;
    let m = 0.01; for (let i = 0; i < d.length; i++) if (d[i] > m) m = d[i];
    const dt = Math.min(s.pace * dx / Math.sqrt(G * m), 5, limit), A = dx * dx;
    for (let y = 0; y < h; y++) for (let x = 0; x <= w; x++) {
      const k = y * (w + 1) + x, b = y * w + x, a = b - 1;
      if (x > 0 && x < w) qx[k] = d[a] <= DRY && d[b] <= DRY ? 0 : face(qx[k], z[a], d[a], z[b], d[b], dt, dx, n);
      else if (s.edge) { const c = x ? a : b, out = d[c] > DRY ? Math.pow(d[c], 5 / 3) * Math.sqrt(0.01) / n : 0; qx[k] = x ? out : -out; }
    }
    for (let y = 0; y <= h; y++) for (let x = 0; x < w; x++) {
      const b = y * w + x, a = b - w;
      if (y > 0 && y < h) qy[b] = d[a] <= DRY && d[b] <= DRY ? 0 : face(qy[b], z[a], d[a], z[b], d[b], dt, dx, n);
      else if (s.edge) { const c = y ? a : b, out = d[c] > DRY ? Math.pow(d[c], 5 / 3) * Math.sqrt(0.01) / n : 0; qy[b] = y ? out : -out; }
    }
    // No cell may give away more water than it holds.
    const r = dt / dx;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, l = y * (w + 1) + x, o = Math.max(0, -qx[l]) + Math.max(0, qx[l + 1]) + Math.max(0, -qy[i]) + Math.max(0, qy[i + w]);
      if (o * r > d[i]) { const f = d[i] / (o * r); if (qx[l] < 0) qx[l] *= f; if (qx[l + 1] > 0) qx[l + 1] *= f; if (qy[i] < 0) qy[i] *= f; if (qy[i + w] > 0) qy[i + w] *= f; }
    }
    const rain = s.rain ? s.rain(s.t) * dt : 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, l = y * (w + 1) + x;
      d[i] = Math.max(0, d[i] + r * (qx[l] - qx[l + 1] + qy[i] - qy[i + w])) + rain * (s.map.runoff ? s.map.runoff[i] : 1);
      s.rained += rain * (s.map.runoff ? s.map.runoff[i] : 1) * A;
    }
    if (s.edge) { for (let y = 0; y < h; y++) s.left += dt * dx * (qx[y * (w + 1) + w] - qx[y * (w + 1)]); for (let x = 0; x < w; x++) s.left += dt * dx * (qy[h * w + x] - qy[x]); }
    drains.forEach((q, k) => { const i = q.y * w + q.x, v = Math.min(d[i] * A, inlet(d[i], s.open[k]) * dt); d[i] -= v / A; s.drained += v; s.taken[k] += v; });
    for (let i = 0; i < d.length; i++) if (d[i] > s.peak[i]) s.peak[i] = d[i];
    s.t += dt; return dt;
  }
  const stored = s => s.d.reduce((a, b) => a + b, 0) * s.map.dx * s.map.dx;

  // A storm that builds to a peak in the middle. `mm` falls in `minutes`.
  const storm = (mm, minutes) => { const T = minutes * 60, top = 2 * mm / 1000 / T; return t => t >= T ? 0 : top * (1 - Math.abs(2 * t / T - 1)); };

  function run(map, opt) { const s = create(map, opt), end = opt.until; while (s.t < end) step(s, end - s.t); return s; }

  // Water above the doorstep, in metres, for every home.
  const homes = (map, s) => map.homes.map(o => Math.max(0, Math.max(...o.ring.map(i => s.peak[i])) - o.step));
  const harm = over => ({ flooded: over.filter(x => x > 0).length, depth: over.reduce((a, b) => a + b, 0) });

  // For every drain, the highest value of v on open ground at most `reach` metres away: the puddle a neighbour would connect with that drain.
  const around = (map, v, reach = 10) => map.drains.map(q => { let top = -Infinity; const n = Math.floor(reach / map.dx);
    for (let y = Math.max(0, q.y - n); y <= Math.min(map.h - 1, q.y + n); y++) for (let x = Math.max(0, q.x - n); x <= Math.min(map.w - 1, q.x + n); x++) { const i = y * map.w + x; if (!map.roof[i] && Math.hypot(x - q.x, y - q.y) * map.dx <= reach && v[i] > top) top = v[i]; }
    return top; });
  // The puddle rule: of the blocked drains, the three with the deepest puddle nearby. Two drains at the same puddle: the more blocked one first.
  const BLOCKED = 0.4, blocked = map => map.drains.map((_, i) => i).filter(i => map.drains[i].clog > BLOCKED);
  const rule = (map, puddle) => blocked(map).sort((a, b) => puddle[b] - puddle[a] || map.drains[b].clog - map.drains[a].clog).slice(0, 3);

  root.Flood = { G, inlet, create, step, stored, storm, run, homes, harm, around, blocked, rule };
  if (typeof module !== 'undefined') module.exports = root.Flood;
})(typeof globalThis !== 'undefined' ? globalThis : this);
