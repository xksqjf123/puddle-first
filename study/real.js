/* Does it hold on real streets?   node study/real.js   (needs the internet; reads New York City's public 311 reports)
   storms  the 10 days since 1 January 2023 with the most reports of street flooding
   past    reports from the three years that end 7 days before each storm
   spots   squares about 100 m wide; choose 500, most past reports first, ties to the latest report
   score   how many of the squares that reported street flooding on the storm day are among the 500
   Each kind of report has two names, because the city renamed them on 29 July 2026.
   Sewer odor is not a flood report, so it is the comparison. It shows how much comes from places that simply report a lot.
   Two more scores, because past flood reports might only predict their own kind of report:
   either  a square counts as flooded if it reported street flooding or a clogged drain on the storm day
   clogDay the squares that reported a clogged drain on the storm day */
(async () => {
  const KINDS = { flood: ['Street Flooding (SJ)', 'Flooding on Street'], clog: ['Catch Basin Clogged/Flooding (Use Comments) (SC)', 'Catch Basin Clogged'], odor: ['Sewer Odor (SA2)', 'Odor'] }, day = s => Date.parse(s.slice(0, 10) + 'T00:00:00Z') / 864e5, raw = {};
  for (const k in KINDS) { const u = new URL('https://data.cityofnewyork.us/resource/erm2-nwe9.json'); u.search = new URLSearchParams({ $select: 'unique_key,created_date,latitude,longitude', $where: `((complaint_type='Sewer' and descriptor='${KINDS[k][0]}') or (complaint_type='Sewer Maintenance' and descriptor='${KINDS[k][1]}')) and latitude is not null and created_date < '2026-12-24'`, $order: 'created_date,unique_key', $limit: 100000 }); raw[k] = (await (await fetch(u)).json()).map(r => ({ d: day(r.created_date), y: +r.latitude, x: +r.longitude })); }
  const count = {}; raw.flood.forEach(r => { if (r.d >= day('2023-01-01')) count[r.d] = (count[r.d] || 0) + 1; }); const storms = Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 10).map(e => +e[0]);
  function score({ size = 1, shift = 0.5, years = 3, gap = 7, spots = 500, truth = ['flood'] } = {}) {
    const S = {}; for (const k in raw) S[k] = raw[k].map(r => [Math.floor(r.y / (0.0009 * size) + shift) + ',' + Math.floor(r.x / (0.00119 * size) + shift), r.d]);
    const everywhere = new Set(Object.values(S).flat().map(r => r[0])).size, out = { flooded: 0, flood: 0, clog: 0, odor: 0, chance: 0, days: 0 };
    for (const d of storms) { const hit = new Set(truth.flatMap(k => S[k]).filter(r => r[1] === d).map(r => r[0])), got = {}; out.flooded += hit.size; out.chance += hit.size * spots / everywhere; // chance: any 500 squares that ever made one of the three reports
      for (const k in S) { const m = new Map(); for (const [c, t] of S[k]) if (t >= d - 365 * years && t < d - gap) { const q = m.get(c) || [0, 0]; q[0]++; q[1] = Math.max(q[1], t); m.set(c, q); }
        got[k] = [...m].sort((a, b) => b[1][0] - a[1][0] || b[1][1] - a[1][1] || (a[0] < b[0] ? -1 : 1)).slice(0, spots).filter(e => hit.has(e[0])).length; out[k] += got[k]; }
      if (got.flood > got.clog) out.days++; }
    out.chance = Math.round(out.chance); return out; }
  const res = { reports: Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, v.length])), storms: storms.map(d => new Date(d * 864e5).toISOString().slice(0, 10)), main: score(), either: score({ truth: ['flood', 'clog'] }), clogDay: score({ truth: ['clog'] }), checks: { 'one year of past reports': score({ years: 1 }), 'past ends 60 days before': score({ gap: 60 }), '50 m squares': score({ size: 0.5 }), '200 m squares': score({ size: 2 }), 'squares moved by a quarter': score({ shift: 0.75 }), '100 spots': score({ spots: 100 }), '1000 spots': score({ spots: 1000 }) } };
  console.log(JSON.stringify(res, null, 1)); globalThis.REAL = res;
})();
