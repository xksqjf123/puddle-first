/* node study/summary.js   reads study/parts/*.jsonl, checks the model, writes results.js */
const fs = require('fs'), path = require('path'), F = require('../flood.js'), T = require('../towns.js'), P = path.join(__dirname, 'parts');
const all = fs.readdirSync(P).flatMap(f => fs.readFileSync(path.join(P, f), 'utf8').trim().split('\n').map(JSON.parse)), rows = all.filter(r => r.none).sort((a, b) => a.seed - b.seed);
const keys = ['random', 'dirtiest', 'lowest', 'ordinaryRain', 'hazyMemory', 'deepest', 'searched'], prevented = {};
for (const k of keys) { const v = rows.map(r => 100 * (r.none[1] - r[k][1]) / (r.none[1] - r.all[1])).sort((a, b) => a - b); prevented[k] = { mean: +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(3), median: +v[v.length >> 1].toFixed(1), worst: +v[0].toFixed(1), homes: rows.reduce((s, r) => s + r[k][0], 0) }; }
const homes = { none: rows.reduce((s, r) => s + r.none[0], 0), all: rows.reduce((s, r) => s + r.all[0], 0) };
// Steady rain on a plane against the kinematic wave answer h = (R x n / sqrt(S))^(3/5).
const w = 60, S = 0.01, n = 0.02, rate = 100 / 3.6e6, plane = { w, h: 3, dx: 2, n, z: Float64Array.from({ length: w * 3 }, (_, i) => 10 - S * 2 * (i % w)), drains: [], homes: [], edge: 'wall' }, s = F.create(plane, { rain: () => rate });
while (s.t < 1500) F.step(s); const got = s.d[w + 30], want = Math.pow(rate * 61 * n / Math.sqrt(S), 0.6);
const b = F.run(T.town(rows[0].seed), { rain: F.storm(80, 60), until: 4500 }), miss = Math.abs(b.rained - b.drained - b.left - F.stored(b)) / b.rained;
// How much does the single drain with the deepest usual puddle do on its own?
const rain = F.storm(80, 60), one = rows.map(r => { const m = T.town(r.seed); return 100 * (r.none[1] - F.harm(F.homes(m, F.run(m, { rain, until: 4500, cleared: [r.ordinaryRain[2][0]] }))).depth) / (r.none[1] - r.all[1]); });
const mean = v => +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(3); // rounded once more, to whole numbers, where it is shown
const out = { scanned: all.length, n: rows.length, prevented, homes, oneDrain: mean(one), balance: miss, check: { slopeError: +(100 * Math.abs(got / want - 1)).toFixed(1), balance: miss < 1e-6 ? 'one part in a million' : 'one part in a thousand' }, notWorseThanDirtiest: rows.filter(r => r.ordinaryRain[1] <= r.dirtiest[1] + 1e-3).length };
const st = fs.readFileSync(path.join(__dirname, 'storms.jsonl'), 'utf8').trim().split('\n').map(JSON.parse), share = (v, k) => 100 * (v.none - v[k]) / (v.none - v.all);
out.storms = [60, 110].map(mm => { const q = st.filter(x => x.mm === mm && x.none - x.all > 0.03); return { mm, n: q.length, dirtiest: mean(q.map(x => share(x, 'dirtiest'))), ordinaryRain: mean(q.map(x => share(x, 'ordinaryRain'))) }; });
out.under50 = rows.filter(r => (r.none[1] - r.ordinaryRain[1]) / (r.none[1] - r.all[1]) < 0.5).length;
const lines = f => fs.readFileSync(path.join(__dirname, f), 'utf8').trim().split('\n').map(JSON.parse), sx = lines('stress.jsonl'), mem = lines('memory.jsonl'), fine = lines('fine.jsonl');
out.stress = Object.fromEntries(['random', 'follows', 'bumpy', 'walled'].map(c => { const q = sx.filter(x => x.cond === c), o = { n: q.length }; for (const k of ['random', 'dirtiest', 'lowest', 'puddle', 'pastPuddle', 'veryPoorMemory', 'onDrain', 'lowOnDrain']) { o[k] = mean(q.map(x => x[k])); o[k + 'Under50'] = q.filter(x => x[k] < 50).length; } o.sameAsLowest = q.filter(x => Math.abs(x.puddle - x.lowOnDrain) <= 1).length; o.worseThanChance = q.filter(x => x.puddle < x.random - 1).length; o.worseThanDirtiest = q.filter(x => x.puddle < x.dirtiest - 1).length;
  const gap = q.map(x => x.puddle - x.lowOnDrain), g = mean(gap); o.overLowest = { mean: g, ci: +(1.96 * Math.sqrt(gap.reduce((a, b) => a + (b - g) ** 2, 0) / (gap.length - 1) / gap.length)).toFixed(3) }; return [c, o]; }));
out.memory = Object.fromEntries([5, 10, 20].map(mm => [mm, mean(mem.map(x => x[mm]))])); out.fine = Object.fromEntries(['dirtiest', 'ordinaryRain', 'searched'].map(k => [k, mean(fine.map(x => x[k]))]));
// In how many first-column neighbourhoods does the rain behind the remembered puddles already flood a home?
const floods = mm => rows.filter(r => { const m = T.town(r.seed); return F.harm(F.homes(m, F.run(m, { rain: F.storm(mm, 60), until: 4500 }))).flooded > 0; }).length;
out.lightFloods = floods(10);
out.twentyFloods = floods(20);
{ const q = lines('spread.jsonl'); out.spread = { n: q.length }; for (const k of ['random', 'dirtiest', 'lowOnDrain', 'puddle']) out.spread[k] = mean(q.map(x => x[k])); } // every blockage from 0 to 100% equally likely
out.scenes = [3, 162, 46, 9, 230].map(q => lines('scenes.jsonl').find(r => r.seed === q)).map(r => ({ seed: r.seed, none: r.none, all: r.all, dirtiest: r.dirtiest, ordinaryRain: r.ordinaryRain, searched: r.searched }));
// Neighbourhood 3 on the first page: the puddle rule prevents only part of the damage there. Clearing A, R and B does better.
{ const m = T.town(46), picks = [0, 17, 1]; const depth = c => F.harm(F.homes(m, F.run(m, { rain, until: 4500, cleared: c }))).depth, peak = F.run(m, { rain: F.storm(10, 60), until: 4500 }).peak;
  let deepest = 0; peak.forEach((v, i) => { if (!m.roof[i] && v > peak[deepest]) deepest = i; });
  const away = m.drains.map(d => m.dx * Math.hypot(d.x - deepest % m.w, d.y - Math.floor(deepest / m.w))); // metres from each drain to the deepest puddle
  out.miss = { seed: 46, picks, depth: depth(picks), away: Math.round(Math.min(...away)), nearest: away.indexOf(Math.min(...away)), around: F.around(m, peak).map(v => +v.toFixed(3)) }; }
out.real = JSON.parse(fs.readFileSync(path.join(__dirname, 'real.json'), 'utf8')); // New York reports, from real.js
fs.writeFileSync(path.join(__dirname, 'summary.json'), JSON.stringify({ ...out, rows }, null, 1));
fs.writeFileSync(path.join(__dirname, '../results.js'), 'globalThis.RESULTS = ' + JSON.stringify(out) + ';\n');
console.log(JSON.stringify({ ...out, scenes: undefined }, null, 1));
