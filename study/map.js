/* Makes nyc.js, the two New York maps.   node study/map.js FLOODING.csv BOROUGHS.geojson
   Both files are from data.cityofnewyork.us, downloaded 26 December 2026:
   FLOODING  dataset erm2-nwe9 (311 reports). Only created_date, latitude and longitude of the street flooding reports in study/real.js, up to 23 December 2026
   BOROUGHS  dataset gthc-hcne (Department of City Planning), exported as GeoJSON
   Storms, squares and the list of past reports are the same as in study/real.js, and the totals are checked against real.json. Only the squares, about 100 m wide, go into nyc.js, not the exact places. */
const fs = require('fs'), path = require('path'), [, , csv, geo] = process.argv;
const day = s => Date.parse(s.slice(0, 10) + 'T00:00:00Z') / 864e5, H = 0.0009, W = 0.00119;
const raw = fs.readFileSync(csv, 'utf8').trim().split(/\r?\n/).slice(1).map(l => l.replace(/"/g, '').split(',')).map(a => ({ d: day(a[0]), c: Math.floor(+a[1] / H + 0.5) + ',' + Math.floor(+a[2] / W + 0.5) }));
const count = {}; raw.forEach(r => { if (r.d >= day('2023-01-01')) count[r.d] = (count[r.d] || 0) + 1; });
const storms = Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 10).map(e => +e[0]).sort((a, b) => a - b);
const hits = storms.map(d => new Set(raw.filter(r => r.d === d).map(r => r.c))), every = [...new Set(raw.map(r => r.c))], bits = m => { let n = 0; for (; m; m &= m - 1) n++; return n; };
const mask = new Map(); hits.forEach((h, k) => h.forEach(c => mask.set(c, (mask.get(c) || 0) | 1 << k)));
const area = c => c.split(',').map(v => Math.floor(v / 11)).join(','), group = (list, f) => { const m = new Map(); list.forEach(c => { const z = f(c); m.has(z) ? m.get(z).push(c) : m.set(z, [c]); }); return m; }; // an area is 11 squares each way, about 1.1 km
// Chance of three storms or more. In every area, every storm hits as many squares as it did, drawn from the squares there that ever sent a flooding report
function chance(f) { let sum = 0; for (const list of group(every, f).values()) { let p = [1]; hits.forEach(h => { const q = list.filter(c => h.has(c)).length / list.length, next = Array(p.length + 1).fill(0); p.forEach((v, i) => { next[i] += v * (1 - q); next[i + 1] += v * q; }); p = next; }); sum += list.length * p.slice(3).reduce((a, b) => a + b); } return Math.round(sum); }
// The list before a storm: squares with the most reports in the three years that end 7 days earlier, ties to the latest report
function ranked(from, to) { const m = new Map(); for (const r of raw) if (r.d >= from && r.d < to) { const q = m.get(r.c) || { n: 0, last: 0, days: new Set() }; q.n++; q.last = Math.max(q.last, r.d); q.days.add(r.d); m.set(r.c, q); } return [...m].sort((a, b) => b[1].n - a[1].n || b[1].last - a[1].last || (a[0] < b[0] ? -1 : 1)); }
const SIZES = [100, 250, 500, 1000], lists = storms.map(d => ranked(d - 1095, d - 7).slice(0, 1000).map(e => e[0]));
const caught = storms.map((d, k) => { const seen = [...new Set(raw.filter(r => r.d < d - 7).map(r => r.c))], near1 = new Map([...group(seen, area)].map(([z, l]) => [z, l.filter(c => hits[k].has(c)).length / l.length])); // near: swap every spot on the list for any spot in its area that had been reported before
  return SIZES.map(n => { const l = lists[k].slice(0, n); return [l.filter(c => hits[k].has(c)).length, l.reduce((a, c) => a + near1.get(area(c)), 0)]; }); });
const total = SIZES.map((_, i) => [0, 1].map(j => Math.round(caught.reduce((a, q) => a + q[i][j], 0)))), real = JSON.parse(fs.readFileSync(path.join(__dirname, 'real.json'), 'utf8')).main;
if (total[2][0] !== real.flood || hits.reduce((a, h) => a + h.size, 0) !== real.flooded) throw Error('does not match real.json');
const shapes = JSON.parse(fs.readFileSync(geo, 'utf8')).features.map(f => ({ name: f.properties.boroname, rings: f.geometry.coordinates.map(q => q[0]) }));
const inside = (x, y, R) => { let k = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) if ((R[i][1] > y) !== (R[j][1] > y) && x < (R[j][0] - R[i][0]) * (y - R[i][1]) / (R[j][1] - R[i][1]) + R[i][0]) k = !k; return k; };
const near = (x, y) => { let best = [9, 0]; shapes.forEach((s, i) => s.rings.forEach(R => R.forEach(q => { const d = Math.hypot((q[0] - x) * 0.757, q[1] - y); if (d < best[0]) best = [d, i]; }))); return best[1]; }; // the middle of a square can lie just off the shore
const borough = (x, y) => { const i = shapes.findIndex(s => s.rings.some(R => inside(x, y, R))); return i < 0 ? near(x, y) : i; };
const used = [...new Set([...mask.keys(), ...lists.flat()])].sort((a, b) => bits(mask.get(a) || 0) - bits(mask.get(b) || 0)), index = new Map(used.map((c, i) => [c, i])), whole = new Map(); raw.forEach(r => { const q = whole.get(r.c) || [0, new Set()]; q[0]++; q[1].add(r.d); whole.set(r.c, q); });
const spot = c => c.split(',').map(Number), where = c => { const [a, b] = spot(c); return borough(b * W, a * H); }, cells = used.map(c => [...spot(c), mask.get(c) || 0, whole.get(c)[0], whole.get(c)[1].size, where(c)]);
const end = Math.max(...raw.map(r => r.d)) + 1, iso = d => new Date(d * 864e5).toISOString().slice(0, 10), next = ranked(end - 1095, end).slice(0, 1000).map(([c, q]) => [...spot(c), where(c), q.n, q.days.size, iso(q.last)]);
function thin(P, tol) { const keep = new Uint8Array(P.length), stack = [[0, P.length - 1]]; keep[0] = keep[P.length - 1] = 1; while (stack.length) { const [i, j] = stack.pop(); let best = 0, at = 0; const [ax, ay] = P[i], [bx, by] = P[j], L = Math.hypot(bx - ax, by - ay); for (let k = i + 1; k < j; k++) { const d = L ? Math.abs((by - ay) * (P[k][0] - ax) - (bx - ax) * (P[k][1] - ay)) / L : Math.hypot(P[k][0] - ax, P[k][1] - ay); if (d > best) { best = d; at = k; } } if (best > tol) { keep[at] = 1; stack.push([i, at], [at, j]); } } return P.filter((_, k) => keep[k]); }
const land = shapes.map(s => s.rings.map(R => thin(R, 0.0005).map(q => [Math.round(q[0] * 1e4), Math.round(q[1] * 1e4)])).filter(R => R.length > 4));
const out = { read: '26 December 2026', reports: raw.length, storms: storms.map((d, k) => [iso(d), count[d], hits[k].size]), chance: chance(area), back: cells.filter(c => bits(c[2]) >= 3).length, spots: mask.size, sizes: SIZES, caught: caught.map(q => q.map(([a, b]) => [a, Math.round(b)])), total, lists: lists.map(l => l.map(c => index.get(c))), next, boroughs: shapes.map(s => s.name), cells, land };
fs.writeFileSync(path.join(__dirname, '..', 'nyc.js'), '// made by study/map.js\nconst NYC = ' + JSON.stringify(out) + ';\n');
console.log('spots', out.spots, 'back', out.back, 'chance', out.chance, 'total', JSON.stringify(total), '\n' + out.caught.map((q, k) => out.storms[k].join(' ') + ' ' + JSON.stringify(q)).join('\n'), '\n', next.slice(0, 3));
