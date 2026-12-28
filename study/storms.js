/* Same picks, other storms.  node study/storms.js PART OF   (reads study/parts, prints one line per neighbourhood) */
const fs = require('fs'), path = require('path'), F = require('../flood.js'), T = require('../towns.js'), P = path.join(__dirname, 'parts');
const [part, of] = process.argv.slice(2).map(Number), rows = fs.readdirSync(P).flatMap(f => fs.readFileSync(path.join(P, f), 'utf8').trim().split('\n')).map(s => { try { return JSON.parse(s); } catch (e) { return {}; } }).filter(r => r.none).sort((a, b) => a.seed - b.seed);
rows.forEach((r, k) => { if (k % of !== part) return; const m = T.town(r.seed), all = m.drains.map((_, i) => i);
  for (const mm of [60, 110]) { const go = c => +F.harm(F.homes(m, F.run(m, { rain: F.storm(mm, 60), until: 4500, cleared: c }))).depth.toFixed(5); console.log(JSON.stringify({ seed: r.seed, mm, none: go([]), all: go(all), dirtiest: go(r.dirtiest[2]), ordinaryRain: go(r.ordinaryRain[2]), searched: go(r.searched[2]) })); } });
