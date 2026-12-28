/* Which three drains? Compares ways of choosing on made-up neighbourhoods.
   node study/study.js FROM TO > part.jsonl   prints one JSON line per neighbourhood that floods and can be helped.
   The reported results use neighbourhoods 301 to 600. We chose the rule while looking at 1 to 300, so those are not counted. */
const F = require('../flood.js'), T = require('../towns.js');
const [from, to] = [Number(process.argv[2]), Number(process.argv[3])], END = 75 * 60, heavy = F.storm(80, 60), light = F.storm(10, 60);
for (let seed = from; seed <= to; seed++) {
  const m = T.town(seed), n = m.drains.length, r = T.rng(seed + 9999);
  const go = (cleared, rain = heavy) => { const s = F.run(m, { rain, until: END, cleared }); return { s, ...F.harm(F.homes(m, s)) }; };
  const none = go([]); if (none.flooded < 2) { console.log(JSON.stringify({ seed, skip: 'dry' })); continue; }
  const all = go(m.drains.map((_, i) => i)); if (none.depth - all.depth < 0.03) { console.log(JSON.stringify({ seed, skip: 'drains do not help' })); continue; }
  const at = s => m.drains.map(d => s.peak[d.y * m.w + d.x]), ids = m.drains.map((_, i) => i), blocked = F.blocked(m);
  const top = (f, from = blocked) => from.slice().sort((a, b) => f(b) - f(a)).slice(0, 3);
  const deep = at(none.s), usual = F.around(m, go([], light).s.peak), low = F.around(m, m.z.map(v => -v));
  // A shaky memory: each puddle is remembered as anything from about a third to three times its real depth.
  const hazy = usual.map(v => v * Math.exp(0.7 * (r() + r() + r() + r() - 2) * Math.sqrt(3)));
  const pick = {
    random: blocked.map(i => [r(), i]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(x => x[1]),
    dirtiest: top(i => m.drains[i].clog), lowest: F.rule(m, low), ordinaryRain: F.rule(m, usual), hazyMemory: F.rule(m, hazy), deepest: top(i => deep[i]) };
  const best = []; let last;
  for (let k = 0; k < 3; k++) { let b = null; for (const i of blocked) if (!best.includes(i)) { const o = go([...best, i]); if (!b || o.depth < b.o.depth) b = { i, o }; } best.push(b.i); last = b.o; }
  const out = { seed, homes: m.homes.length, drains: n, blocked: blocked.length, none: [none.flooded, none.depth], all: [all.flooded, all.depth], searched: [last.flooded, last.depth, best] };
  for (const [k, c] of Object.entries(pick)) { const o = go(c); out[k] = [o.flooded, o.depth, c]; }
  console.log(JSON.stringify(out));
}
