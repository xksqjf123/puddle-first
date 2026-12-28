/* How light can the remembered rain be?  node study/memory.js PART OF   (after summary.js) */
const F = require('../flood.js'), T = require('../towns.js'), { rows } = require('./summary.json'), [part, of] = process.argv.slice(2).map(Number), heavy = F.storm(80, 60);
rows.forEach((r, k) => { if (k % of !== part) return; const m = T.town(r.seed), out = { seed: r.seed };
  for (const mm of [5, 10, 20]) { const s = F.run(m, { rain: F.storm(mm, 60), until: 4500 }), c = F.rule(m, F.around(m, s.peak)); out[mm] = 100 * (r.none[1] - F.harm(F.homes(m, F.run(m, { rain: heavy, until: 4500, cleared: c }))).depth) / (r.none[1] - r.all[1]); }
  console.log(JSON.stringify(out)); });
