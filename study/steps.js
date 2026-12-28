/* Does the size of the time step change the answer?  node study/steps.js SEED... */
const F = require('../flood.js'), T = require('../towns.js'), { rows } = require('./summary.json'), rain = F.storm(80, 60);
for (const seed of process.argv.slice(2).map(Number)) { const m = T.town(seed), r = rows.find(x => x.seed === seed), line = [];
  for (const pace of [0.6, 0.3, 0.15]) line.push(pace + ': ' + [[], r.dirtiest[2], r.ordinaryRain[2], r.searched[2]].map(c => { const h = F.harm(F.homes(m, F.run(m, { rain, until: 4500, cleared: c, pace }))); return `${h.flooded}/${(h.depth * 100).toFixed(1)}`; }).join(' '));
  console.log(seed, 'none dirtiest puddle searched |', line.join(' | ')); }
