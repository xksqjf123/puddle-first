(function () {
  'use strict';
  const main = document.getElementById('main'), $ = q => main.querySelector(q), $$ = q => [...main.querySelectorAll(q)];
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const HEAVY = Flood.storm(80, 60), LIGHT = Flood.storm(10, 60), END = 75 * 60, L = Draw.letter;
  const list = ids => ids.map(L).join(', '), home = n => `${n} home${n === 1 ? '' : 's'}`;
  let raf = 0, job = 0; const stop = () => { cancelAnimationFrame(raf); job++; };

  const cm = d => d > 0 && d < 0.005 ? 'under 1 cm' : `${Math.round(d * 100)} cm`;

  /* ---------- try it ---------- */
  const S = RESULTS.scenes, done = []; let st;
  function scene(k) { const r = S[k], map = Towns.town(r.seed); return { k, r, map, picks: [], phase: 'pick', usual: null, show: false, know: false, sim: null, wet: null }; }

  function later(map, opt, done) { // runs a storm in slices so the page stays responsive
    const s = Flood.create(map, opt), mine = job;
    (function slice() { if (mine !== job) return; const t0 = performance.now(); while (s.t < END && performance.now() - t0 < 14) Flood.step(s, END - s.t); s.t < END ? setTimeout(slice, 0) : done(s); })();
  }

  function drawTry() {
    st = st || scene(0); const { map } = st;
    main.innerHTML = `<h1 class="ask">Heavy rain is coming. Which three drains do you clear?</h1>
      <div class="play"><div class="map"><div class="sky"><span id="clock"></span><span class="bar"><i></i></span><span id="wetcount"></span></div><canvas role="img"></canvas>
      <ul class="key"><li><i style="background:#8a5a2b"></i>Brown: how blocked a drain is</li><li><i style="background:#ffd23f"></i>Cleared by you</li><li><i style="background:#709268"></i>Darker ground is lower, which nobody can see on a real street</li><li><i style="background:#1886ba"></i>Water, darker is deeper</li><li><i style="background:#e2412f"></i>Water over the doorstep</li><li id="ringkey" hidden><i style="border:3px solid #b52a1b;border-radius:50%"></i>Ringed: the puddle rule</li></ul></div>
      <section id="side" aria-live="polite"></section></div>`;
    const c = $('canvas'), px = 14; c.width = map.w * px; c.height = map.h * px; st.px = px; st.base = Draw.ground(map, px);
    c.onclick = e => { if (st.phase !== 'pick') return; const b = c.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * map.w - 0.5, y = (e.clientY - b.top) / b.height * map.h - 0.5;
      const near = map.drains.map((q, i) => [Math.hypot(q.x - x, q.y - y), i]).sort((a, b) => a[0] - b[0])[0]; if (near[0] < Math.max(2.4, 22 / b.width * map.w)) toggle(near[1]); };
    paint(); side(); if (st.show && !st.usual) later(map, { rain: LIGHT }, s => { keep(s); paint(); }); // leaving the page cancels the calculation, so start it again
  }
  function keep(s) { st.usual = s.peak; st.usualHomes = Flood.homes(st.map, s); }
  function paint() {
    const c = $('canvas'); if (!c) return; const g = c.getContext('2d'), { map, px } = st; g.drawImage(st.base, 0, 0);
    if (st.phase === 'pick') { if (st.show && st.usual) Draw.water(g, map, px, st.usual); } else Draw.water(g, map, px, st.phase === 'rain' ? st.sim.d : st.sim.peak);
    Draw.homes(g, map, px, st.phase === 'pick' ? (st.show && st.usual ? st.usualHomes : null) : Flood.homes(map, st.sim)); Draw.drains(g, map, px, st.picks, { r: 10 * c.width / (c.clientWidth || c.width), ring: st.phase === 'done' && st.know ? st.r.ordinaryRain[2] : null }); $('#ringkey').hidden = st.phase !== 'done' || !st.know;
    const m = st.sim ? Math.min(75, Math.floor(st.sim.t / 60)) : 0, n = st.sim ? Flood.harm(Flood.homes(map, st.sim)).flooded : 0;
    $('#clock').textContent = st.phase === 'pick' ? (st.show && st.usual ? 'Puddles after 10 mm of rain' : '80 mm of rain in the next hour') : st.phase === 'rain' ? m > 60 ? `${m} min · last 15 min: the rain has stopped` : `${m} min` : 'Highest water';
    $('.sky i').style.width = `${st.sim ? 100 * st.sim.t / END : 0}%`; $('#wetcount').textContent = st.phase === 'pick' ? (st.show && st.usual && Flood.harm(st.usualHomes).flooded ? `${home(Flood.harm(st.usualHomes).flooded)} flooded` : '') : `${home(n)} flooded`;
    c.setAttribute('aria-label', `Map of ${map.homes.length} homes and ${map.drains.length} drains seen from above. Cleared: ${st.picks.length ? list(st.picks) : 'none'}.${st.phase === 'done' ? ` ${home(n)} flooded.` : ''}`);
  }
  function toggle(i) { const p = st.picks, at = p.indexOf(i); if (at >= 0) p.splice(at, 1); else if (p.length < 3) p.push(i); else { $('#full').textContent = `There is time for three. Take one back before you choose ${L(i)}.`; return; } paint(); side(); const b = $(`[data-d="${i}"]`); if (b) b.focus({ preventScroll: true }); }

  const nth = () => `<p class="soft nth">Made-up neighbourhood ${st.k + 1} of ${S.length}</p>`;
  function side() {
    const { map, r } = st, el = $('#side');
    if (st.phase === 'pick') {
      el.innerHTML = `${nth()}<h2>${st.picks.length < 3 ? `Choose ${3 - st.picks.length}${st.picks.length ? ' more' : ' drains'}` : 'Ready'}</h2><p>Click them on the map, or use the buttons. The percentage is how blocked each drain is.</p><p id="full" role="status"></p>
        <div class="picks" role="group" aria-label="Drains to clear">${map.drains.map((q, i) => `<button type="button" data-d="${i}" aria-pressed="${st.picks.includes(i)}" aria-label="Drain ${L(i)}, ${Math.round(q.clog * 100)}% blocked">${L(i)}<small>${Math.round(q.clog * 100)}%</small></button>`).join('')}</div>
        <div class="row"><button type="button" class="go" id="rain" ${st.picks.length < 3 ? 'disabled' : ''}>Start the rain</button></div>
        <p class="soft">In these five, dirt is spread at random. Where dirt collects with water, clearing the dirtiest works much better.</p>
        <h3>Ask a neighbour</h3><p>“Where did the water stand last time it rained?” Here, a simulated ordinary rain of 10 mm gives the answer.</p><div class="row"><button type="button" class="plain" id="ask">${st.show ? 'Hide the puddles' : 'Show the usual puddles'}</button></div>`;
      $$('[data-d]').forEach(b => b.onclick = () => toggle(Number(b.dataset.d))); $('#rain').onclick = rain;
      $('#ask').onclick = () => { st.show = !st.show; st.know = true; if (st.show && innerWidth < 900) $('.sky').scrollIntoView({ block: 'start' }); if (st.show && !st.usual) later(map, { rain: LIGHT }, s => { keep(s); paint(); }); paint(); side(); $('#ask').focus({ preventScroll: true }); };
    } else if (st.phase === 'rain') {
      el.innerHTML = `${nth()}<h2>The storm</h2><p>You cleared ${list(st.picks)}.</p><div class="row"><button type="button" class="plain" id="skip">Skip to the end</button></div>`; $('#skip').onclick = () => { st.skip = true; };
    } else {
      const you = Flood.harm(Flood.homes(map, st.sim)), rows = [['Nothing cleared', r.none], ['The three dirtiest', r.dirtiest], ['Your three', [you.flooded, you.depth, st.picks], 'you'], ...(st.know ? [['The puddle rule', r.ordinaryRain]] : []), ['Every drain', r.all]];
      const gap = you.depth - r.ordinaryRain[1], more = you.flooded - r.ordinaryRain[0], same = st.picks.every(i => r.ordinaryRain[2].includes(i)), lower = Math.round(r.none[1] * 100) - Math.round(you.depth * 100);
      const head = you.flooded && you.flooded === r.none[0] ? `${home(you.flooded)} flooded, as many as with nothing cleared. ${lower ? `The water over their doorsteps, added up, was ${Math.abs(lower)} cm ${lower > 0 ? 'less' : 'more'}` : 'The water was about as high'}.` : `${home(you.flooded)} flooded. With nothing cleared, ${r.none[0]}.`;
      const verdict = same ? `You followed the puddle rule${r.none[1] - you.depth < 0.01 ? ', and here it did not help' : ''}.` : gap < -0.02 && more <= 0 || more < 0 && gap <= 0.02 ? 'You did better than the puddle rule.' : gap > 0.02 && more >= 0 || more > 0 && gap >= -0.02 ? 'The puddle rule would have helped more.' : more ? `You flooded ${more > 0 ? 'more' : 'fewer'} homes than the puddle rule, but the water over the doorsteps, added up, was ${more > 0 ? 'lower' : 'higher'}.` : r.none[1] - you.depth < 0.01 ? 'Neither your choice nor the puddle rule helped here.' : 'That is about as good as the puddle rule.';
      const miss = r.seed === RESULTS.miss.seed ? `<p id="miss">Here the puddle rule (${list(r.ordinaryRain[2])}) does not help much: the water over the three doorsteps, added up, goes from ${cm(r.none[1])} to ${cm(r.ordinaryRain[1])}. The deepest puddle lies between A and B. B is the nearest drain, but it is 16 m away and only a quarter blocked, so the rule leaves it out. Clearing ${list(RESULTS.miss.picks)}, around the big puddle, brings it down to ${cm(RESULTS.miss.depth)}.</p>` : '';
      const table = `<table><thead><tr><th scope="col">Drains cleared</th><th scope="col" class="n">Homes flooded</th><th scope="col" class="n">Water over doorsteps</th></tr></thead><tbody>${rows.map(([n, v, c]) => `<tr class="${c || ''}"><th scope="row">${n}${v[2] ? ` (${list(v[2])})` : ''}</th><td class="n">${v[0]}</td><td class="n">${cm(v[1])}</td></tr>`).join('')}</tbody></table><p class="soft">Water over doorsteps adds up the depth at every home.</p>`;
      if (!st.know) { // first try: the puddle rule stays hidden until the player has asked the neighbour or wants the answer
        el.innerHTML = `${nth()}<h2 id="end" tabindex="-1">${head}</h2><p>You chose without knowing where the water stood last time. A neighbour can tell you.</p><div class="row"><button type="button" class="go" id="hint">Ask, then choose again</button><button type="button" class="plain" id="answer">Show the answer</button></div>${table}`;
        $('#hint').onclick = () => { st = { ...st, phase: 'pick', picks: [], sim: null, show: false }; paint(); side(); $('#ask').click(); }; $('#answer').onclick = () => { st.know = true; paint(); side(); $('#end').focus({ preventScroll: true }); }; return;
      }
      el.innerHTML = `${nth()}<h2 id="end" tabindex="-1">${head}</h2><p>The puddle rule clears the three blocked drains with the deepest usual puddle within 10 m. Mostly clear drains are left out, because there is little to clear. Here it picks ${list(r.ordinaryRain[2])}, ringed on the map.</p>
        <p>${verdict}</p>${miss}<p id="shallow"></p>
        ${table}
        <div class="row"><button type="button" class="go" id="again">Try other drains</button><button type="button" class="plain" id="next">Next neighbourhood</button></div><p><a href="#test">Does this hold on real streets?</a><br><a href="#street">Make a list for your own street</a></p>`;
      $('#again').onclick = () => { st = { ...st, phase: 'pick', picks: [], sim: null }; paint(); side(); if (st.show && !st.usual) later(map, { rain: LIGHT }, s => { keep(s); paint(); }); };
      done[st.k] = [you.flooded, you.depth, st.picks]; if (st.k === S.length - 1) $('#next').textContent = 'See all five'; $('#next').onclick = () => { if (st.k === S.length - 1) return drawAll(); st = { ...scene(st.k + 1), know: true }; drawTry(); main.focus({ preventScroll: true }); };
      shallow();
    }
  }
  function drawAll() { // after the fifth storm: the five results side by side
    stop(); const sum = (xs, i) => xs.reduce((a, v) => a + v[i], 0), col = [S.map(r => r.none), S.map(r => r.dirtiest), done, S.map(r => r.ordinaryRain)], [n, , you, rule] = col.map(c => sum(c, 0));
    main.innerHTML = `<section class="read" id="all"><h1 tabindex="-1">Five storms: ${home(you)} flooded${you === n ? ', as many as with nothing cleared' : `. With nothing cleared, ${n}`}.</h1><p>This counts your last try in each neighbourhood. With the puddle rule it would have been ${rule}, and with every drain cleared, ${S.reduce((a, r) => a + r.all[0], 0)}.</p>
      <div class="scroll" tabindex="0" role="group" aria-label="Results table, scrolls sideways"><table class="wide"><thead><tr><th scope="col">Homes flooded</th>${['Nothing cleared', 'The three dirtiest', 'Your last try', 'The puddle rule'].map(t => `<th scope="col" class="n">${t}</th>`).join('')}</tr></thead><tbody>${S.map((r, k) => `<tr><th scope="row">Neighbourhood ${k + 1}</th>${col.map(c => `<td class="n">${c[k][0]}<br><span class="soft">${cm(c[k][1])}</span></td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="soft">Under each number: water over the doorsteps, added up.</p>
      <p>We chose these five, and in all of them dirt is spread at random. The full test covers four ways the dirt and the ground can lie.</p><div class="row"><button type="button" class="go" id="street">Make a list for your own street</button><button type="button" class="plain" id="over">Start again</button></div><p><a href="#test">How we tested it</a></p></section>`;
    $('#street').onclick = () => { location.hash = 'street'; }; $('#over').onclick = () => { st = scene(0); done.length = 0; drawTry(); main.focus({ preventScroll: true }); }; $('h1').focus({ preventScroll: true }); scrollTo(0, 0); st = { ...scene(0), know: true };
  }
  function shallow() { // say in words the depth of a ranked puddle that is too shallow to be painted
    const now = st, { map, r } = now, say = () => { if (st !== now || st.phase !== 'done') return; $('#shallow').textContent = r.ordinaryRain[2].map(i => { const d = Flood.around(map, now.usual)[i]; return d >= 0.015 ? '' : d < 0.0005 ? `No puddle usually stands near drain ${L(i)}. ` : `The usual puddle near drain ${L(i)} is only ${(d * 100).toFixed(1)} cm deep, hard to see on the map. `; }).join(''); };
    now.usual ? say() : later(map, { rain: LIGHT }, s => { now.usual = s.peak; now.usualHomes = Flood.homes(map, s); say(); });
  }
  function rain() {
    st.phase = 'rain'; st.skip = false; st.sim = Flood.create(st.map, { rain: HEAVY, cleared: st.picks }); side(); if (innerWidth < 900) $('.sky').scrollIntoView({ block: 'start' });
    let last = performance.now(); const mine = ++job;
    (function frame(now) {
      if (mine !== job) return; const s = st.sim, dt = Math.min(60, (now || last) - last); last = now || last;
      const goal = Math.min(END, s.t + (st.skip ? 1e9 : dt / 1000 * END / 12)), t0 = performance.now();
      while (s.t < goal && performance.now() - t0 < (st.skip ? 40 : 14)) Flood.step(s, END - s.t); // whole steps only, so the result matches the study
      if (s.t >= END - 1e-6) { st.phase = 'done'; paint(); side(); $('#end').focus({ preventScroll: true }); if (innerWidth < 900) $('.sky').scrollIntoView({ block: 'start' }); return; }
      paint(); raf = requestAnimationFrame(frame);
    })();
  }

  /* ---------- your street ---------- */
  const PUDDLE = ['No puddle', 'A thin film', 'Covers the drain', 'Up to the curb', 'Over the curb'], BLOCK = ['Clear or mostly clear', 'Partly blocked', 'Mostly blocked', 'I do not know'];
  const KEEP = 'puddle-first'; let plan; try { plan = JSON.parse(localStorage.getItem(KEEP)); } catch (e) { plan = null; }
  if (!plan || !Array.isArray(plan.rows) || !plan.rows.every(r => r && typeof r.where === 'string' && Number.isInteger(r.p) && (r.p === -1 || PUDDLE[r.p]) && BLOCK[r.b]) || !(plan.count >= 1 && plan.count <= 20)) plan = { count: 3, rows: [{ where: '', p: -1, b: 3 }, { where: '', p: -1, b: 3 }, { where: '', p: -1, b: 3 }] };
  function rank(rows) { return rows.filter(r => r.where.trim() && r.b !== 0).sort((a, b) => Math.max(0, b.p) - Math.max(0, a.p) || (b.b % 3) - (a.b % 3)); }
  function drawStreet() {
    const opt = (xs, v) => xs.map((x, i) => `<option value="${i}" ${i === v ? 'selected' : ''}>${x}</option>`).join('');
    const water = v => `<option value="-1" ${v === -1 ? 'selected' : ''}>Choose one</option>` + opt(PUDDLE, v);
    if (!plan.rows.length) plan.rows.push({ where: '', p: -1, b: 3 });
    main.innerHTML = `<section class="read"><h1>Which drains first on your street?</h1><p><strong>A checklist for the days before the rain. It orders your drains by the puddle you report.</strong></p><p class="noprint">List the drains you know. Ask people who have lived there longest where water stands after rain.</p><p class="soft noprint">Drains with the same puddle are ordered by how blocked the grate is. The five phrases for water after rain were not tested in the simulations. This list is about the grate only. It does not cover dirt in the pit below or a blocked pipe.</p>
      <form class="plan" onsubmit="return false">${plan.rows.map((r, i) => `<fieldset data-i="${i}"><legend>Drain ${i + 1}</legend><label>Where is it?<input data-f="where" value="${esc(r.where)}" placeholder="Corner by the bakery" autocomplete="off"></label><label>Water near it after rain<select data-f="p">${water(r.p)}</select></label><label>The grate today<select data-f="b">${opt(BLOCK, r.b)}</select></label><button type="button" class="plain" data-x="${i}" aria-label="Remove drain ${i + 1}">Remove</button></fieldset>`).join('')}
      <div class="row"><button type="button" class="plain" id="add">Add a drain</button></div><label style="max-width:16rem">How many can you clear? (1 to 20)<input id="count" type="number" min="1" max="20" value="${plan.count}"></label><p id="badcount" role="status"></p></form><div id="todo" aria-live="polite"></div></section>`;
    const save = () => { try { localStorage.setItem(KEEP, JSON.stringify(plan)); } catch (e) { /* private window: the list lasts until the page closes */ } todo(); };
    $$('[data-f]').forEach(e => e.oninput = () => { const r = plan.rows[Number(e.closest('[data-i]').dataset.i)]; r[e.dataset.f] = e.dataset.f === 'where' ? e.value : Number(e.value); save(); });
    $$('[data-x]').forEach(e => e.onclick = () => { plan.rows.splice(Number(e.dataset.x), 1); save(); drawStreet(); $('#add').focus(); });
    $('#add').onclick = () => { plan.rows.push({ where: '', p: -1, b: 3 }); save(); drawStreet(); $$('[data-f=where]').pop().focus(); };
    $('#count').oninput = e => { const v = Number(e.target.value); if (Number.isInteger(v) && v >= 1 && v <= 20) { plan.count = v; save(); } };
    $('#count').onchange = e => { const v = Number(e.target.value); const fine = Number.isInteger(v) && v >= 1 && v <= 20; if (fine) { plan.count = v; save(); } e.target.value = plan.count; $('#badcount').textContent = fine ? '' : `Use a whole number from 1 to 20. The list still shows ${plan.count}.`; }; // an empty or odd value goes back to the last good one
    todo();
  }
  function todo() {
    const report = plan.rows.filter(r => r.where.trim() && r.b === 0 && r.p >= 2), all = rank(plan.rows), now = all.slice(0, plan.count), ask = all.slice(plan.count).filter(r => r.p < 0), rest = all.slice(plan.count).filter(r => r.p >= 0), nameless = plan.rows.map((r, i) => !r.where.trim() && (r.p >= 0 || r.b !== 3) ? i + 1 : 0).filter(Boolean), dry = now.length && now.every(r => r.p <= 0), clear = plan.rows.filter(r => r.where.trim() && r.b === 0), fine = clear.filter(r => !report.includes(r));
    $('#todo').innerHTML = (nameless.length ? `<p class="noprint"><strong>Say where drain ${nameless.join(' and drain ')} is</strong> to put it on the list.</p>` : '') + (report.length ? `<h2>Report these to your city</h2><p>Water stands here although the grate is clear or mostly clear, so the pit or the pipe below may be blocked. Use your own city’s number or website for reporting drains.</p><ul>${report.map(r => `<li><strong>${esc(r.where)}</strong></li>`).join('')}</ul>` : '') + (!all.length ? (clear.length ? '' : '<p class="soft">Your list appears here when you name a drain.</p>') : `<h2>${dry && report.length ? 'If you have time left' : 'Go to these first'}</h2><ol class="todo">${now.map(r => `<li><strong>${esc(r.where)}</strong>${r.p < 0 ? 'Water after rain: not answered' : PUDDLE[r.p]}. Grate: ${['clear', 'partly blocked', 'mostly blocked', 'not checked yet. Look first: if it is clear and water still stands here, report it to the city'][r.b]}.</li>`).join('')}</ol>${dry ? `<p>${now.some(r => r.p < 0) ? 'You have not reported a puddle for any of these' : 'No puddle is reported for these'}, so the order is a guess. Look again after the next rain.</p>` : ''}${ask.length ? `<p><strong>Ask before you leave out: ${ask.map(r => esc(r.where)).join(', ')}.</strong> You have not said where the water stands there.</p>` : ''}${rest.length ? `<p>Next, if you have time: ${rest.map(r => esc(r.where)).join('; ')}.</p>` : ''}`) +
      (fine.length ? `<h2>Nothing to clear here</h2><ul>${fine.map(r => `<li><strong>${esc(r.where)}</strong>: the grate is clear or mostly clear.</li>`).join('')}</ul>` : '') + (all.length || report.length ? `<div class="safe"><h2>Stay safe</h2><p>Go before the rain, in daylight. ${all.length ? 'Wear gloves and use a rake from the sidewalk.' : 'Look from the sidewalk.'} Never lift the grate, stand in traffic or step into moving water. If water is already over the curb, stay away and report it.${all.length ? ' Bag what you rake out, and watch for glass and needles. Children go with an adult.' : ''}</p></div><div class="row noprint"><button type="button" class="go" id="print">Print the list</button></div>` : '');
    const p = $('#print'); if (p) p.onclick = () => print();
  }

  /* ---------- evidence ---------- */
  function drawTest() {
    const R = RESULTS, W = R.real, X = R.stress, C = ['random', 'follows', 'bumpy', 'walled'], p = v => Math.round(v) + '%', ahead = C, worst = Math.min(...C.map(c => X[c].puddle)), top = Math.max(...C.map(c => X[c].puddle));
    const row = (n, k, hot) => `<tr class="${hot ? 'you' : ''}"><th scope="row">${n}</th>${C.map(c => `<td class="n">${p(X[c][k])}</td>`).join('')}</tr>`;
    main.innerHTML = `<section class="read"><h1>Does the water come back to the same place?</h1>
      <h2>On real streets: do floods come back to the same spots?</h2>
      <p>New Yorkers report flooded streets and clogged drains to the city, and the city publishes every report with its place and date. We took the ten days with the most reports of street flooding between January 2023 and 23 December 2026. For each, we chose 500 spots, each about 100 m wide, using only reports from three earlier years, up to a week before the storm. Added up over the ten days, ${W.main.flooded.toLocaleString('en')} spots were reported flooded. A spot counts once for each day. How many were on that day’s list?</p>
      <table id="real"><thead><tr><th scope="col">500 spots chosen by</th><th scope="col" class="n">Flooded spots found</th></tr></thead><tbody>
      ${[['Most past reports of a flooded street', 'flood', 1], ['Most past reports of a clogged drain', 'clog'], ['Most past reports of sewer smell', 'odor'], ['Chance', 'chance']].map(([n, k, hot]) => `<tr class="${hot ? 'you' : ''}"><th scope="row">${n}</th><td class="n">${W.main[k]}<i class="bar2" style="width:${W.main[k] / W.main.flood * 9}rem"></i></td></tr>`).join('')}</tbody></table>
      <p><strong>Street floods came back to the same spots far more often than chance: ${W.main.flood} found from past flooding, where chance would find ${W.main.chance}.</strong> A spot is about 100 m wide, so this shows which block floods again, not which drain to clear. Chance means 500 spots drawn from all that ever sent one of these reports. In a stricter comparison, we replaced every spot on the list with one drawn at random from all the spots in the same area, about 1 km wide, that had been reported flooded before. The draw can land on the same spot. That finds about ${NYC.total[2][1]}, and past flooding still finds three times as many. Sewer smell is only a rough comparison, because there are far fewer such reports (${W.reports.odor.toLocaleString('en')} reports against ${W.reports.flood.toLocaleString('en')} for street flooding). We repeated the count with other square sizes, other numbers of spots and other time spans, and past flooding came first in total every time.</p>
      <p>Past flooding also found more than clogged drains did, on all ${W.main.days} days. But that lead is not proof that puddles beat dirt. If a clogged drain reported on the storm day counts as flooding too, the lead almost disappears: ${W.either.flood} for past flooding, ${W.either.clog} for past clogs. If only clogged drain reports count, past clogs win: ${W.clogDay.clog} against ${W.clogDay.flood}. The city’s older name for that report was “Catch Basin Clogged/Flooding”, so the two kinds overlap.</p>
      <p>It is a guide, not a forecast: the best lists held about 1 in ${Math.round(W.main.flooded / W.main.flood)} of the spots reported flooded, and only about 1 in ${Math.round(500 * W.main.days / W.main.flood)} of the listed spots was reported flooded that day. A report is not a measurement, some people report again and again, and these reports cannot tell whether clearing the drain helps. For that we need a simulation.</p>
      <h2>In made-up neighbourhoods</h2>
      <p>These reports cannot show what clearing a drain does, so we built neighbourhoods and rained on them, under four different assumptions about dirt and ground. We chose the rule while looking at the first 300. We generated 300 neighbourhoods per scenario. Between 71 and 222 met our criteria for evaluating preventable flooding. We added up the peak water depth above each home’s doorstep. We included a neighbourhood only if at least two homes flooded before clearing and clearing every drain reduced that sum by at least 3 cm. We then cleared three blocked drains, chosen in different ways.</p>
      <h3>Share of the total above-doorstep water depth reduction</h3>
      <div class="scroll" tabindex="0" role="group" aria-label="Results table, scrolls sideways"><table class="wide"><thead><tr><th scope="col">Three drains chosen by</th><th scope="col" class="n">Dirt is anywhere</th><th scope="col" class="n">Dirt follows water</th><th scope="col" class="n">Many small dips</th><th scope="col" class="n">Water cannot leave</th></tr></thead><tbody>
      ${row('Chance', 'random')}${row('Dirtiest', 'dirtiest')}${row('Lowest drain', 'lowOnDrain')}${row('Deepest puddle within 10 m, last time it rained', 'puddle', 1)}${row('The same, when other drains were blocked last time', 'pastPuddle')}${row('The same, very badly remembered', 'veryPoorMemory')}${row('Only the water on top of the drain', 'onDrain')}</tbody><tfoot><tr><th scope="row">Neighbourhoods</th>${C.map(c => `<td class="n">${X[c].n}</td>`).join('')}</tr></tfoot></table></div>
      <p class="soft">100% is the reduction from clearing every drain.</p>
      <p><strong>Among the blocked drains, clear the ones with the deepest puddle within 10 m last time.</strong> If two drains share a puddle, the more blocked one comes first. Mostly clear drains are left out, because there is little to clear.</p>
      <p>When puddles were remembered well, this rule beat every other way of choosing in the table, on average, in all four columns. With well-remembered puddles, clearing three drains achieved ${p(worst)}–${p(top)} of the reduction in total above-doorstep water depth achieved by clearing every drain, averaged by scenario. The share was ${p(Math.min(...C.map(c => X[c].veryPoorMemory)))} to ${p(Math.max(...C.map(c => X[c].veryPoorMemory)))} with very badly remembered puddles. It was not the best in every neighbourhood. Going for the dirtiest drain works well only if dirt collects where water does. In the first column, a computer search that added one drain at a time did only slightly better: ${p(R.prevented.searched.mean)} against ${p(R.prevented.ordinaryRain.mean)}.</p>
      <p><strong>The best choice that does not use puddles was the lowest drains.</strong> On average the puddle rule was ahead of them by ${ahead.map(c => Math.round(X[c].overLowest.mean)).join(', ').replace(/, (?=\d+$)/, ' and ')} points in the four columns, with a 95% margin of ${Math.round(Math.min(...ahead.map(c => X[c].overLowest.ci)))} to ${Math.round(Math.max(...ahead.map(c => X[c].overLowest.ci)))} points. In many neighbourhoods the two did equally well, within 1 point: ${C.map(c => `${X[c].sameAsLowest} of ${X[c].n}`).join(', ')}. A puddle marks low ground, and it saves the volunteer a height survey.</p>
      <p>In these columns a drain is either mostly blocked (75 to 100%) or mostly clear (0 to 30%), so the dirtiest ones are hard to tell apart. We also tried drains with any blockage from 0 to 100%. In the ${R.spread.n} neighbourhoods that flooded, the dirtiest drains prevented ${p(R.spread.dirtiest)}, the puddle rule ${p(R.spread.puddle)} and the lowest drains ${p(R.spread.lowOnDrain)}.</p>
      <p>Our first rule looked only at the water on top of each drain. A neighbour remembers a puddle near a drain, so we widened it to 10 m. It helped most where there are many small dips: ${p(X.bumpy.puddle)} against ${p(X.bumpy.onDrain)}.</p>
      <h2>When it fails</h2><ul><li>Changing the simulation time step can change the number of homes counted as flooded.</li><li>The puddle rule achieved less than half the reduction from clearing every drain in ${X.bumpy.puddleUnder50} of ${X.bumpy.n} neighbourhoods with many small dips, where it did more than 1 point worse than chance in ${X.bumpy.worseThanChance} and than the dirtiest drains in ${X.bumpy.worseThanDirtiest}. Where water cannot leave, those counts were ${X.walled.worseThanChance} and ${X.walled.worseThanDirtiest}. It also prevented less than half in ${X.walled.puddleUnder50} of ${X.walled.n} where water cannot leave, and in ${X.random.puddleUnder50 + X.follows.puddleUnder50} of ${X.random.n + X.follows.n} in the first two columns.</li><li>In neighbourhood 3 of 5 under Try it, the rule does not help much. It picks ${list(R.scenes[2].ordinaryRain[2])}, and the water over the three doorsteps, added up, goes from ${cm(R.scenes[2].none[1])} to ${cm(R.scenes[2].ordinaryRain[1])}. The deepest puddle lies between A and B. B is the nearest drain, but it is 16 m away and only a quarter blocked, so the rule leaves it out. Clearing ${list(R.miss.picks)} brings it down to ${cm(R.miss.depth)}.</li><li>Memory matters. “Very badly remembered” means that each depth was multiplied by a random number, about two times in three between a seventh of the true depth and seven times it. The rule then prevented ${p(Math.min(...C.map(c => X[c].veryPoorMemory)))} to ${p(Math.max(...C.map(c => X[c].veryPoorMemory)))}. The lowest drains were then the better guide in all four columns, if you know how high the ground is.</li></ul>
      <h2>What this does not show</h2><ul><li>We have not tested this rule on real drains.</li><li>Remembered puddles were too deep or too shallow in our test, but never forgotten or put in the wrong place.</li><li>The list on Your street was not itself tested.</li><li>The puddles and the flood come from the same model, so they agree more than real ones would. ${R.lightFloods ? `The ordinary rain behind the remembered puddles already floods a home in ${R.lightFloods} of the ${R.n} neighbourhoods of the first column.` : `The ordinary rain behind the remembered puddles floods no home in the first column.`}</li><li>Drains here never fill up from below. If the pipes under your street are full, clearing the grate helps less than this model says.</li></ul>
      <h2>How the water moves</h2><ul><li>Each neighbourhood is 180 by 126 metres, in 3 metre squares. The storm drops 80 mm in an hour.</li><li>The remembered puddles come from 10 mm in an hour. In the first column, the rule prevented ${p(R.memory[5])} with puddles from 5 mm. With puddles from 20 mm it prevented ${p(R.memory[20])}.</li><li>The flow between squares uses a published flood method (Bates, Horritt and Fewtrell, 2010), and each drain takes in as much as its depth and blockage allow.</li><li>On a plain slope in steady rain, our depth is within ${R.check.slopeError}% of the textbook answer. Water in and water out agree to ${R.check.balance}, measured on one neighbourhood.</li><li>With a quarter of the time step, the puddle choice prevented ${p(R.fine.ordinaryRain)}, against ${p(R.prevented.ordinaryRain.mean)} in the table, and the dirtiest drains ${p(R.fine.dirtiest) === p(R.prevented.dirtiest.mean) ? `stayed at ${p(R.fine.dirtiest)}` : `${p(R.fine.dirtiest)} instead of ${p(R.prevented.dirtiest.mean)}`}.</li><li>With a storm of ${R.storms[0].mm} mm, the puddle choice prevented ${p(R.storms[0].ordinaryRain)} in the ${R.storms[0].n} of the ${R.n} neighbourhoods where drains could still help, and with ${R.storms[1].mm} mm, ${p(R.storms[1].ordinaryRain)}.</li><li>The 5 mm rain, the time step and the other storms use the first column's neighbourhoods.</li></ul>
      <h2>Sources</h2><ul><li><a href="https://data.cityofnewyork.us/Social-Services/311-Service-Requests-from-2020-to-Present/erm2-nwe9">New York City, “311 Service Requests from 2020 to Present”</a>, read on ${W.read}: ${W.reports.flood.toLocaleString('en')} reports of street flooding, ${W.reports.clog.toLocaleString('en')} of clogged catch basins and ${W.reports.odor.toLocaleString('en')} of sewer odor with a location, from 1 January 2020 to 23 December 2026. The city renamed these reports on 29 July 2026, and we count both names. The count is in <code>study/real.js</code>.</li><li><a href="https://www.fathom.global/academic-papers/a-simple-inertial-formulation-of-the-shallow-water-equations-for-efficient-two-dimensional-flood-inundation-modelling/">Bates, Horritt and Fewtrell (2010)</a>, the flow method.</li><li><a href="https://zaguan.unizar.es/record/164077">Russo, Beiró, Lopez-Julian and Acero (2025), “Impact of Grated Inlet Clogging on Urban Pluvial Flooding”, Hydrology 12, 231</a>: how clogged inlets raise flooding in a Spanish town.</li></ul></section>`;
  }

  /* ---------- New York ---------- */
  const N = NYC.storms.length, days = m => { let n = 0; for (; m; m &= m - 1) n++; return n; }, date = s => new Date(s + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }), num = n => n.toLocaleString('en');
  const place = b => NYC.boroughs[b].replace(/^Bronx/, 'the Bronx'), SPOTS = NYC.cells.length, ONE = NYC.cells.findIndex(q => q[2]); // the spots before ONE are on a list but were never reported in the ten storms
  const source = `Data: New York City, <a href="https://data.cityofnewyork.us/Social-Services/311-Service-Requests-from-2020-to-Present/erm2-nwe9">311 Service Requests</a> and <a href="https://data.cityofnewyork.us/d/gthc-hcne">Borough Boundaries</a>, downloaded ${NYC.read}.`;
  function board(c) { // the outline of the city, and where a spot goes on it
    const X0 = -742600, X1 = -736950, Y0 = 404900, Y1 = 409200, g = c.getContext('2d'); c.width = 1400; c.height = Math.round(1400 * (Y1 - Y0) / ((X1 - X0) * Math.cos(40.7 * Math.PI / 180)));
    const at = (x, y) => [(x - X0) / (X1 - X0) * c.width, (Y1 - y) / (Y1 - Y0) * c.height], xy = q => at(q[1] * 11.9, q[0] * 9), land = document.createElement('canvas'); land.width = c.width; land.height = c.height;
    const l = land.getContext('2d'); l.fillStyle = '#0a3557'; l.fillRect(0, 0, c.width, c.height); NYC.land.forEach(b => { l.beginPath(); b.forEach(R => { R.forEach((q, i) => l[i ? 'lineTo' : 'moveTo'](...at(...q))); l.closePath(); }); l.fillStyle = '#24587a'; l.fill(); l.strokeStyle = '#4d83a3'; l.lineWidth = 2; l.stroke(); });
    const dots = [];
    return { g, xy, point: (x, y) => [(Y1 - y * (Y1 - Y0)) / 10000, (X0 + x * (X1 - X0)) / 10000], clear() { dots.length = 0; g.drawImage(land, 0, 0); }, dot(q, r, fill, line, wide, i) { const [x, y] = xy(q); if (i !== undefined && r > 0) dots.push([i, x, y, r * 2]); g.beginPath(); g.arc(x, y, r * 2, 0, 7); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = wide * 2; g.stroke(); } },
      nearest(e) { const b = c.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * c.width, y = (e.clientY - b.top) / b.height * c.height; let best = 22 / b.width * c.width, pick = -1;
        for (const [i, a, d, r] of dots) { const far = Math.max(0, Math.hypot(a - x, d - y) - r); if (far <= best) { best = far; pick = i; } } return pick; } };
  }
  const about = i => { const q = NYC.cells[i], on = NYC.storms.filter((_, k) => q[2] >> k & 1).map(s => date(s[0])); return `<strong>A spot in ${place(q[5])}.</strong> Reported flooded in ${on.length ? `${on.length} of the ten storms, and` : 'none of the ten storms, but'} on ${q[4]} ${q[4] === 1 ? 'day' : 'days'} since 2020.${on.length ? `<br><span class="soft">${on.join(', ')}</span>` : ''}`; };
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  let city = { at: 0, pick: -1, seen: false };
  function drawCity() {
    main.innerHTML = `<div class="city"><div class="text"><h1>When New York floods, some blocks get reported again.</h1>
      <p class="count"><strong id="back"></strong> <span id="say"></span></p>
      <p id="spot" aria-live="polite"></p>
      <p class="row"><a class="go" href="#plan">Where would you look before the next storm?</a></p></div>
      <figure><p class="storm" id="storm"></p><canvas role="img" tabindex="0"></canvas>
      <figcaption><ul class="key"><li><i class="one"></i>Reported in one storm</li><li><i class="two"></i>In two</li><li><i class="many"></i>In three or more</li></ul></figcaption></figure>
      <div class="when"><button class="plain" id="play"></button><label>Storms so far<input type="range" id="to" min="1" max="${N}" step="1"></label></div>
      <p class="soft note">Each dot is a square about 100 m wide where somebody reported a flooded street to the city on that day. A report is not a measurement: one person can report again and again, and some places report more than others. These are the ten days with the most such reports from January 2023 to 23 December 2026. For the comparison, each storm’s reports were moved at random inside areas about 1 km wide, onto spots there that had sent a flooding report at any time since 2020. ${source}</p></div>`;
    const c = $('canvas'), M = board(c); let from = 0;
    function paint(age) { // age: how far the newest storm's dots have opened, 0 to 1
      M.clear(); M.g.globalAlpha = city.pick >= 0 ? 0.28 : 1; const mask = (1 << city.at) - 1, now = city.at ? 1 << city.at - 1 : 0;
      for (const want of [1, 2, 3]) for (let i = ONE; i < SPOTS; i++) { const q = NYC.cells[i], n = days(q[2] & mask); if (Math.min(n, 3) !== want) continue; const fresh = q[2] & now, r = n > 2 ? 4.2 + n * 0.9 : n > 1 ? 3.4 : 2.1;
        if (fresh && age < 1) M.dot(q, r + 16 * age, 0, `rgba(190,232,246,${0.7 * (1 - age)})`, 1.5);
        M.dot(q, r * (fresh ? Math.min(1, 0.3 + age * 1.4) : 1), n > 2 ? '#ffd23f' : n > 1 ? '#ff8a5c' : 'rgba(150,212,234,.72)', n > 2 && '#18252d', 1.5, i); }
      M.g.globalAlpha = 1; if (city.pick >= 0) { const q = NYC.cells[city.pick], n = days(q[2] & mask); M.dot(q, n > 2 ? 4.2 + n * 0.9 : 5, n > 2 ? '#ffd23f' : n > 1 ? '#ff8a5c' : '#96d4ea', '#18252d', 1.5); M.dot(q, 15, 0, '#fff', 3); }
    }
    function words() {
      const mask = (1 << city.at) - 1, back = NYC.cells.filter(q => days(q[2] & mask) > 2).length, s = NYC.storms[city.at - 1], end = city.at === N;
      $('#back').textContent = back; $('#say').textContent = `${back === 1 ? 'spot was' : 'spots were'} reported flooded in three or more of ${end ? 'these ten storms' : 'the storms so far'}.${end ? ` If the reports had landed at random within each neighbourhood, about ${NYC.chance} would have been.` : ''}`;
      $('#storm').innerHTML = `Storm ${city.at} of ${N}<strong>${date(s[0])}</strong>${s[2]} spots reported`; $('#to').value = city.at; $('#to').setAttribute('aria-valuetext', `Storm ${city.at}, ${date(s[0])}, ${s[2]} spots reported`);
      c.setAttribute('aria-label', `Map of New York City with the spots reported flooded in ${city.at} of ${N} storms. ${back} were reported in three or more. Use the arrow keys to go through the spots reported most often.`);
      $('#spot').innerHTML = city.pick >= 0 ? about(city.pick) : end ? 'Select a dot to see when it was reported.' : '';
    }
    function play() { const mine = ++job; city.at = 1; city.pick = -1; from = performance.now(); $('#play').textContent = 'Skip'; words();
      (function frame(t) { if (mine !== job) return; const last = city.at === N, long = last ? 1200 : 750, age = Math.max(0, (t - from) / long); if (age >= 1) { if (last) return rest(); city.at++; from = t; words(); return void (raf = requestAnimationFrame(frame)); } paint(age); raf = requestAnimationFrame(frame); })(from); }
    function rest(n) { job++; cancelAnimationFrame(raf); city.at = n || N; city.seen = true; $('#play').textContent = 'Play the ten storms'; paint(1); words(); }
    const playing = () => $('#play').textContent === 'Skip';
    $('#play').onclick = () => playing() ? rest() : play(); $('#to').oninput = e => { const n = +e.target.value; if (city.pick >= 0 && !(NYC.cells[city.pick][2] & ((1 << n) - 1))) city.pick = -1; rest(n); };
    c.onclick = e => { city.pick = M.nearest(e); rest(playing() ? N : city.at); };
    c.onkeydown = e => { const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!step) return; e.preventDefault(); const top = SPOTS - 1; city.pick = city.pick < 0 ? top : Math.min(top, Math.max(top - NYC.back + 1, city.pick - step)); rest(); };
    city.seen || still() ? rest() : play();
  }

  /* ---------- before the storm ---------- */
  let ahead = { size: 2, storm: 1, rained: false, pick: -1 };
  function drawPlan() {
    ahead.rained = false; ahead.pick = -1;
    main.innerHTML = `<div class="city plan2"><div class="text"><h1>Which spots do you check before the storm?</h1>
      <p>Your list is the spots with the most flooding reports in the three years before. It stops a week before the storm, so it cannot peek.</p>
      <div class="choose"><label>Time to check<select id="size">${NYC.sizes.map((n, i) => `<option value="${i}">${num(n)} spots</option>`).join('')}</select></label><label>Storm<select id="which">${NYC.storms.map((s, i) => `<option value="${i}">${date(s[0])}</option>`).join('')}</select></label></div>
      <div id="out" aria-live="polite"></div></div>
      <figure><p class="storm" id="storm"></p><canvas role="img"></canvas><figcaption><ul class="key" id="key"></ul></figcaption></figure>
      <section class="next"><div><h2>The list for the next storm</h2>
      <p class="row"><label><input type="radio" name="area" checked id="local"> Near me</label><label><input type="radio" name="area" id="whole"> The whole city</label></p>
      <div id="near"><p>Tap your neighbourhood or use the arrow keys to move the pin.</p>
      <canvas id="pin" tabindex="0" role="application" aria-label="New York City. Use the arrow keys to move the pin."></canvas>
      <small>We do not save or send the place you tap.</small></div>
      <div id="cityList" hidden><p>Made the same way from reports up to 23 December 2026. Each row has the borough, the middle of a square about 100 m wide, how often it was reported and when last. There are no street addresses.</p><p><button class="plain" id="save"></button></p></div></div>
      <div id="five"><h2>Five spots closest to the pin</h2>
      <p>From the 1,000 spots with the most reports in the three years to 23 December 2026.</p>
      <div aria-live="polite"><strong id="far"></strong><ol id="spots"></ol></div>
      <button class="plain" id="saveFive" disabled>Download 5 spots (CSV)</button>
      <p><small>We tested the list for the whole city, not for one neighbourhood.</small></p>
      <p>Look for the drains on that block, then use the puddle question on <a href="#street">Your street</a>.</p></div>
      <div id="then" hidden><h2>Then, which drain on the block?</h2><p>We group reports into roughly 100-metre squares. They cannot tell us which individual drain to clear. For that step we built streets on a computer and flooded them.</p><p><a class="go" href="#try">Clear three drains on a made-up street</a></p></div></section>
      <p class="soft note">A listed spot counts as right if somebody reported street flooding there on the day of the storm. A report is not a measurement, so a listed spot with no report may still have flooded. For the comparison, every spot on the list was replaced with one drawn at random from all the spots in the same area, about 1 km wide, that had been reported before. The draw can land on the same spot. ${source}</p></div>`;
    const c = $('canvas'), M = board(c); $('#size').value = ahead.size; $('#which').value = ahead.storm;
    const set = () => ({ list: NYC.lists[ahead.storm].slice(0, NYC.sizes[ahead.size]), bit: 1 << ahead.storm });
    function paint(age) { const { list, bit } = set(), on = new Set(list); M.clear(); M.g.globalAlpha = ahead.pick >= 0 ? 0.28 : 1;
      if (ahead.rained) for (let i = ONE; i < SPOTS; i++) if (NYC.cells[i][2] & bit && !on.has(i)) M.dot(NYC.cells[i], 2.6 * age, 'rgba(150,212,234,.9)', 0, 0, i);
      list.forEach(i => { const q = NYC.cells[i], right = ahead.rained && q[2] & bit; if (!right) M.dot(q, 2.7, 0, ahead.rained ? 'rgba(255,210,63,.55)' : '#ffd23f', 1.2, i); });
      if (ahead.rained) list.forEach(i => { const q = NYC.cells[i]; if (!(q[2] & bit)) return; if (age < 1) M.dot(q, 5 + 16 * age, 0, `rgba(255,210,63,${1 - age})`, 1.5); M.dot(q, 5.6 * age, '#ffd23f', '#18252d', 1.5, i); });
      M.g.globalAlpha = 1; if (ahead.pick >= 0) { const q = NYC.cells[ahead.pick], hit = q[2] & bit; M.dot(q, 6, hit && !on.has(ahead.pick) ? '#96d4ea' : hit ? '#ffd23f' : '#24587a', hit ? '#18252d' : '#ffd23f', 1.5); M.dot(q, 13, 0, '#fff', 3); } }
    function words() { const s = NYC.storms[ahead.storm], n = NYC.sizes[ahead.size], [right, near] = NYC.caught[ahead.storm][ahead.size], all = NYC.total[ahead.size], total = NYC.storms.reduce((a, q) => a + q[2], 0);
      $('#storm').innerHTML = ahead.rained ? `The storm of<strong>${date(s[0])}</strong>${s[2]} spots reported` : `The week before<strong>${date(s[0])}</strong>${num(n)} spots on your list`;
      $('#key').innerHTML = ahead.rained ? '<li><i class="many"></i>On your list, reported</li><li><i class="one"></i>Reported, not on your list</li><li><i class="ring"></i>On your list, no report</li>' : '<li><i class="ring"></i>On your list</li>';
      $('#out').innerHTML = ahead.rained ? `<p class="count"><strong>${right}</strong> of the ${s[2]} spots reported that day were on your list. Other spots in the same neighbourhoods would have found about ${near}.</p><p class="all"><b>About ${Math.round(all[0] / all[1])} times as many as other spots nearby.</b> <span>All ten storms: ${all[0]} of ${num(total)}, against about ${all[1]}.</span> Most reports still came from somewhere else, so the list is a place to start, not a forecast.</p><p class="row"><button class="plain" id="again">Back to before the storm</button></p>${ahead.pick >= 0 ? `<p>${about(ahead.pick)}</p>` : ''}` : `<p class="row"><button class="go" id="fall">Let it rain</button></p>`;
      if (ahead.rained) c.tabIndex = 0; else c.removeAttribute('tabindex');
      c.setAttribute('aria-label', ahead.rained ? `Map of New York City. ${right} of the ${s[2]} spots reported on ${date(s[0])} were on the list of ${num(n)}. Use the arrow keys to go through the spots.` : `Map of New York City with the ${num(n)} spots on the list before ${date(s[0])}.`);
      $('#save').textContent = `Download ${num(n)} spots (CSV)`;
      if ($('#fall')) $('#fall').onclick = rain; if ($('#again')) $('#again').onclick = () => { reset(); $('#fall').focus(); }; }
    function reset() { job++; cancelAnimationFrame(raf); ahead.rained = false; ahead.pick = -1; paint(1); words(); }
    function rain() { const mine = ++job, t0 = performance.now(); ahead.rained = true; words(); $('#again').focus({ preventScroll: true }); if (still()) return paint(1); (function frame(t) { if (mine !== job) return; const age = Math.min(1, Math.max(0, (t - t0) / 1300)); paint(age); if (age < 1) raf = requestAnimationFrame(frame); })(t0); }
    $('#size').onchange = e => { ahead.size = +e.target.value; job++; ahead.pick = -1; paint(1); words(); }; $('#which').onchange = e => { ahead.storm = +e.target.value; reset(); };
    function pick(i) { job++; ahead.pick = i; paint(1); words(); }
    c.onclick = e => { if (ahead.rained) pick(M.nearest(e)); };
    c.onkeydown = e => { const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!ahead.rained || !step) return; e.preventDefault();
      const { list, bit } = set(), on = new Set(list), hit = i => NYC.cells[i][2] & bit, all = list.filter(hit).concat(list.filter(i => !hit(i)));
      for (let i = ONE; i < SPOTS; i++) if (hit(i) && !on.has(i)) all.push(i);
      pick(all[Math.max(0, Math.min(all.length - 1, all.indexOf(ahead.pick) + step))]); };
    function download(rows, extra = '') {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob(['rank,borough,latitude,longitude,reports_in_three_years,days_reported,last_report' + extra + '\n' + rows.join('\n') + '\n'], { type: 'text/csv' }));
      a.download = 'puddle-first-' + rows.length + '-spots.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
    const row = (q, i, digits) => [i + 1, NYC.boroughs[q[2]], (q[0] * .0009).toFixed(digits), (q[1] * .00119).toFixed(digits), q[3], q[4], q[5]];
    $('#save').onclick = () => download(NYC.next.slice(0, NYC.sizes[ahead.size]).map((q, i) => row(q, i, 4)));
    $$('.next input').forEach(r => r.onchange = () => {
      $('#near').hidden = $('#five').hidden = $('#whole').checked;
      $('#cityList').hidden = $('#then').hidden = $('#local').checked;
    });
    const pin = $('#pin'), map = board(pin);
    let x = .5, y = .5;
    function base() {
      map.clear();
      NYC.next.forEach(q => map.dot(q, 3, '#96d4ea'));
    }
    base();
    function move(u, v) {
      x = Math.max(0, Math.min(1, u)); y = Math.max(0, Math.min(1, v));
      const [lat, lon] = map.point(x, y);
      const nearest = NYC.next.map(q => {
        const north = q[0] * .0009, east = q[1] * .00119;
        const metres = 111195 * Math.hypot(north - lat, (east - lon) * Math.cos((north + lat) * Math.PI / 360));
        return { q, metres };
      }).sort((a, b) => a.metres - b.metres).slice(0, 5);
      base();
      nearest.forEach(({ q }) => map.dot(q, 7, '#ffd23f', '#18252d', 1));
      map.dot([lat / .0009, lon / .00119], 14, 0, '#fff', 4);
      $('#far').textContent = nearest[0].metres > 2000 ? 'Even the closest spot is more than 2 km away.' : '';
      $('#spots').innerHTML = nearest.map(({ q, metres }) => {
        const a = (q[0] * .0009).toFixed(5), b = (q[1] * .00119).toFixed(5);
        return '<li><b>' + NYC.boroughs[q[2]] + ' &middot; ' + num(Math.round(metres)) + ' m</b> <a target="_blank" rel="noopener" href="https://www.openstreetmap.org/?mlat=' + a + '&mlon=' + b + '#map=18/' + a + '/' + b + '">Open map</a><br>' +
          q[3] + ' reports in 3 years. Last on ' + date(q[5]) + '.</li>';
      }).join('');
      $('#saveFive').disabled = false;
      $('#saveFive').onclick = () => download(nearest.map(({ q, metres }, i) => [...row(q, i, 5), Math.round(metres)]), ',distance_m');
    }
    pin.onclick = e => {
      const r = pin.getBoundingClientRect();
      move((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    };
    pin.onkeydown = e => {
      const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (step) { e.preventDefault(); move(x + step[0] / 400, y + step[1] / 400); }
    };
    paint(1); words();
  }

  function route(first) {
    if (location.hash === '#main' && first !== true) { main.focus({ preventScroll: true }); return; } // the skip link: stay on this page
    stop(); const at = location.hash.slice(1).replace(/^main$/, ''), h = ['plan', 'try', 'street', 'test'].includes(at) ? at : 'city';
    document.querySelectorAll('nav a').forEach(a => a.getAttribute('href') === '#' + h ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    if (st && st.phase === 'rain') st = { ...st, phase: 'pick', sim: null };
    ({ city: drawCity, plan: drawPlan, try: drawTry, street: drawStreet, test: drawTest })[h](); if (first !== true) { main.focus({ preventScroll: true }); scrollTo(0, 0); }
  }
  document.querySelectorAll('a[href="#try"]').forEach(a => a.addEventListener('click', () => { if (/^#try$/.test(location.hash) && $('#all')) $('#over').click(); })); // the address does not change after the fifth storm, so start again by hand
  addEventListener('hashchange', route); route(true); if (location.hash === '#main') main.focus({ preventScroll: true });
})();
