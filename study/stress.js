/* Does the finding survive other assumptions?  node study/stress.js CONDITION FROM TO
   random    dirt is spread at random (the main study)     follows   dirt collects where water collects
   bumpy     several small low spots                       walled    no water can leave at the edges
   spread    dirt at random as in the main study, but with every blockage from 0 to 100% equally likely (saved in spread.jsonl)
   The remembered puddles come from 10 mm of rain. */
const F = require('../flood.js'), T = require('../towns.js'), [cond, a, b] = [process.argv[2], +process.argv[3], +process.argv[4]], END = 4500, heavy = F.storm(80, 60), light = F.storm(10, 60);
const normal = r => { let s = 0; for (let i = 0; i < 12; i++) s += r(); return s - 6; };
for (let seed = a; seed <= b; seed++) {
  const m = T.town(seed, { bumpy: cond === 'bumpy' }), r = T.rng(seed + 777), ids = m.drains.map((_, i) => i); if (cond === 'walled') m.edge = 'wall';
  const run = (map, rain, cleared) => F.run(map, { rain, until: END, cleared }), at = s => m.drains.map(d => s.peak[d.y * m.w + d.x]);
  const even = T.rng(seed + 4242), dirty = () => cond === 'spread' ? even() : r() < 0.65 ? 0.75 + 0.25 * r() : 0.3 * r(); if (cond === 'spread') m.drains.forEach(d => { d.clog = even(); });
  if (cond === 'follows') { // same amounts of dirt, handed out by how much water reaches each drain, with a lot of noise
    const wet = at(run(m, light, ids)).map(v => Math.log(v + 1e-3) + normal(r)), order = ids.slice().sort((x, y) => wet[y] - wet[x]), dirt = m.drains.map(d => d.clog).sort((x, y) => y - x); order.forEach((i, k) => { m.drains[i].clog = dirt[k]; }); }
  const go = c => F.harm(F.homes(m, run(m, heavy, c))), none = go([]); if (none.flooded < 2) continue; const all = go(ids); if (none.depth - all.depth < 0.03) continue;
  const blocked = F.blocked(m), top = f => blocked.slice().sort((x, y) => f(y) - f(x)).slice(0, 3), light10 = run(m, light), usual = F.around(m, light10.peak), own = at(light10), low = F.around(m, m.z.map(v => -v));
  const other = { ...m, drains: m.drains.map(d => ({ ...d, clog: dirty() })) }, past = F.around(m, run(other, light).peak), poor = usual.map(v => v * Math.exp(2 * normal(r)));
  const pick = { random: blocked.map(i => [r(), i]).sort((x, y) => x[0] - y[0]).slice(0, 3).map(x => x[1]), dirtiest: top(i => m.drains[i].clog), lowest: F.rule(m, low), puddle: F.rule(m, usual), pastPuddle: F.rule(m, past), veryPoorMemory: F.rule(m, poor), onDrain: top(i => own[i]), lowOnDrain: top(i => -m.z[m.drains[i].y * m.w + m.drains[i].x]) };
  const out = { cond, seed, none: none.depth, all: all.depth }; for (const k in pick) out[k] = 100 * (none.depth - go(pick[k]).depth) / (none.depth - all.depth); console.log(JSON.stringify(out));
}
