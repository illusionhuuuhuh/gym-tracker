'use strict';
/* ================= PROGRESS ================= */
function loggedExercises() {
  const m = new Map();
  for (const w of S.workouts) for (const e of w.exercises) { const k = e.name.toLowerCase(); m.set(k, {name: e.name, n: (m.get(k)?.n || 0) + 1}); }
  return [...m.values()].sort((a, b) => b.n - a.n);
}
function exHistory(name) {
  return [...S.workouts].sort((a, b) => a.ts - b.ts).flatMap(w => w.exercises.filter(e => same(e.name, name)).map(e => ({d: w.date, st: exStats(e), ex: e})));
}
function viewProgress() {
  const exs = loggedExercises();
  if (!progEx || !exs.some(e => same(e.name, progEx))) progEx = exs[0]?.name || null;
  const hist = progEx ? exHistory(progEx) : [];
  const first = hist[0], lastH = hist[hist.length - 1];
  const bw = [...S.bodyweight].sort((a, b) => a.date < b.date ? -1 : 1);
  return `<h2>Progress</h2>${heatCard()}${muscleCard()}${weekCard(false)}
  <div class="card" style="margin-bottom:14px"><h3>Lift progress</h3>
    ${exs.length ? `<select onchange="progEx=this.value;render()">${exs.map(e => `<option ${same(e.name, progEx) ? 'selected' : ''}>${esc(e.name)}</option>`).join('')}</select>
      ${first && hist.length > 1 ? `<p>Since your first session (${niceDate(first.d)}): <b>${delta(score(lastH.st), score(first.st))}</b> ${scoreUnit(lastH.st)} · best ever <b>${r1(Math.max(...hist.map(h => score(h.st))))}</b> ${scoreUnit(lastH.st)}</p>` : ''}
      <canvas id="chEx"></canvas>
      <table style="margin-top:10px"><tr><th>Date</th><th>Sets</th><th>${hist[0]?.st.best > 0 ? 'e1RM' : 'Best reps'}</th><th>Volume</th><th>vs prev</th></tr>
      ${hist.slice().reverse().slice(0, 12).map((h, i, arr) => { const p = arr[i + 1];
        return `<tr><td>${niceDate(h.d)}</td><td class="small">${setsText(h.ex)}</td><td>${r1(score(h.st))}</td><td>${h.st.vol ? fmt(h.st.vol) : fmt(h.st.reps) + ' reps'}</td><td>${p ? delta(score(h.st), score(p.st)) : '—'}</td></tr>`; }).join('')}</table>`
      : '<p class="muted">Log a workout to see your progress charts.</p>'}
  </div>
  <div class="grid">
    <div class="card"><h3>Personal records</h3>${exs.length ? exs.map(e => { const h = exHistory(e.name); const b = h.reduce((a, x) => score(x.st) > score(a.st) ? x : a);
      return `<div class="list-item"><span>${esc(e.name)}</span><span><b>${r1(score(b.st))}</b> <span class="muted small">${scoreUnit(b.st)} · ${niceDate(b.d)}</span></span></div>`; }).join('') : '<p class="muted">None yet.</p>'}</div>
    <div class="card"><h3>Body weight</h3>
      <div class="row"><input id="bwIn" type="number" step="0.1" placeholder="kg"><button class="btn" onclick="logBW()">Log today</button></div>
      ${bw.length ? `<p>Latest <b>${bw[bw.length - 1].kg} kg</b> ${bw.length > 1 ? `· change since start: ${delta(bw[bw.length - 1].kg, bw[0].kg, ' kg', false)}` : ''}</p>` : ''}
      <canvas id="chBW" style="height:180px"></canvas></div>
  </div>${measCard()}`;
}
// 16-week training calendar (columns = weeks, Monday at the top).
function heatCard() {
  const lv = activityLevels(), weeks = 16, cells = [], t = today();
  const start = new Date(weekRange(weeks - 1)[0] + 'T00:00');
  let active = 0, best = 0, run = 0;
  for (let i = 0; i < weeks * 7; i++) {
    const dt = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i), d = dstr(dt), l = lv[d] || 0;
    if (d > t) { cells.push('<i class="fut"></i>'); continue; }
    if (l) { active++; run++; best = Math.max(best, run); } else run = 0;
    const what = ['Rest day', 'Active (cardio or tasks)', 'Workout', 'Workout + cardio', 'Workout with a PR 🏆'][l];
    cells.push(`<i class="l${l} ${d === t ? 'tdy' : ''}" title="${niceDate(d)}: ${what}"></i>`);
  }
  return `<div class="card" style="margin-bottom:14px"><h3>Training calendar <span class="small num" style="text-transform:none;letter-spacing:0">${active} active days · best run ${best}</span></h3>
    <div class="heat" role="img" aria-label="Training calendar: ${active} active days in the last 16 weeks, longest run ${best} days">${cells.join('')}</div>
    <div class="row" style="justify-content:space-between;margin-top:8px"><span class="muted small">Last 16 weeks · Mon at top</span>
      <span class="legend">Less <i style="background:var(--panel2)"></i><i class="l1" style="background:color-mix(in srgb,var(--accent) 30%,transparent)"></i><i style="background:color-mix(in srgb,var(--accent) 55%,transparent)"></i><i style="background:color-mix(in srgb,var(--accent) 80%,transparent)"></i><i style="background:var(--accent2)"></i> PR</span></div></div>`;
}
// Sets per muscle group in the last 7 days, against a 10–20 set target zone.
function muscleCard() {
  if (!S.workouts.length) return '';
  const ms = muscleSets(7), MAX = 24;
  return `<div class="card" style="margin-bottom:14px"><h3>Muscle balance <span class="small" style="text-transform:none;letter-spacing:0">sets · last 7 days</span></h3>
    ${MUSCLES.map(m => { const v = ms[m], col = v >= 10 && v <= 20 ? 'var(--good)' : v > 20 ? 'var(--accent2)' : v > 0 ? 'var(--accent)' : 'transparent';
      return `<div class="mus"><span>${m}</span><div class="trk" role="img" aria-label="${m}: ${r1(v)} sets"><div class="zone" style="left:${10 / MAX * 100}%;width:${10 / MAX * 100}%"></div><div class="fill" style="width:${Math.min(100, v / MAX * 100)}%;background:${col}"></div></div><span class="v">${r1(v)}</span></div>`; }).join('')}
    <p class="muted small" style="margin-bottom:0">Green zone = 10–20 hard sets a week, a good target for growth. Helper muscles count as ½ a set (e.g. triceps on bench press).</p></div>`;
}
function afterProgress() {
  if (progEx) { const h = exHistory(progEx); drawChart('chEx', h.map(x => ({d: x.d, v: score(x.st)})), '#ff6b35'); }
  drawChart('chBW', [...S.bodyweight].sort((a, b) => a.date < b.date ? -1 : 1).map(b => ({d: b.date, v: b.kg})), '#58a6ff');
  drawChart('chMeas', [...S.measure].sort((a, b) => a.date < b.date ? -1 : 1).filter(m => m[measField] != null).map(m => ({d: m.date, v: m[measField]})), '#c77dff');
}
function logBW() {
  const v = +document.getElementById('bwIn').value; if (!v) return toast('Enter your weight', 'bad');
  const d = today(); S.bodyweight = S.bodyweight.filter(b => b.date !== d); S.bodyweight.push({date: d, kg: v});
  save(); checkTasks(); render(); toast('Body weight logged', 'good');
}

/* ================= WEEKLY REPORT ================= */
function weekRange(off) {
  const n = new Date(), day = (n.getDay() + 6) % 7; // Monday = 0
  const s = new Date(n.getFullYear(), n.getMonth(), n.getDate() - day - 7 * off);
  return [...Array(7)].map((_, i) => dstr(new Date(s.getFullYear(), s.getMonth(), s.getDate() + i)));
}
function weekStats(off) {
  const days = weekRange(off), set = new Set(days), ws = S.workouts.filter(w => set.has(w.date));
  const vol = ws.reduce((a, w) => a + w.exercises.reduce((b, e) => b + exStats(e).vol, 0), 0);
  const sets = ws.reduce((a, w) => a + w.exercises.reduce((b, e) => b + e.sets.length, 0), 0);
  const prs = ws.reduce((a, w) => a + (w.prs?.length || 0), 0);
  const cardio = days.reduce((a, d) => a + cardioTotals(d).min, 0);
  const fdays = days.filter(d => (S.meals[d] || []).length);
  const avg = f => fdays.length ? fdays.reduce((a, d) => a + f(dayTotals(d)), 0) / fdays.length : null;
  const tasks = days.reduce((a, d) => a + (S.tasks[d]?.done.length || 0), 0);
  const start = new Date(days[0] + 'T00:00').getTime(), end = new Date(days[6] + 'T23:59:59').getTime();
  const xp = S.xpLog.filter(x => x.ts >= start && x.ts <= end).reduce((a, x) => a + x.n, 0);
  const bws = S.bodyweight.filter(b => set.has(b.date));
  return {days, workouts: ws.length, vol, sets, prs, cardio, avgCal: avg(t => t.cal), avgP: avg(t => t.p), tasks, xp,
    avgBW: bws.length ? bws.reduce((a, b) => a + b.kg, 0) / bws.length : null};
}
function weekCard(compact) {
  const a = weekStats(0), b = weekStats(1), fv = n => Math.abs(n) >= 100 ? fmt(n) : r1(n);
  const rows = [['🏋️ Workouts', a.workouts, b.workouts, ''], ['📦 Volume lifted', a.vol, b.vol, ' kg'], ['🏆 PRs', a.prs, b.prs, ''], ['🏃 Cardio', a.cardio, b.cardio, ' min'],
    ['🔁 Sets', a.sets, b.sets, ''], ['🥚 Avg protein / day', a.avgP, b.avgP, ' g'], ['🔥 Avg calories / day', a.avgCal, b.avgCal, ' kcal', true], ['✅ Tasks done', a.tasks, b.tasks, ''], ['⭐ XP earned', a.xp, b.xp, '']];
  if (a.avgBW != null || b.avgBW != null) rows.push(['⚖️ Avg body weight', a.avgBW, b.avgBW, ' kg', true]);
  const show = compact ? rows.slice(0, 4) : rows;
  return `<div class="card" style="margin:14px 0"><h3>📅 This week vs last week <span class="small" style="text-transform:none">${niceDate(a.days[0])} – ${niceDate(a.days[6])}</span></h3>
    <table><tr><th></th><th>This week</th><th>Last week</th><th>Change</th></tr>
    ${show.map(([l, x, y, u, neutral]) => `<tr><td>${l}</td><td><b>${x == null ? '—' : fv(x) + u}</b></td><td class="muted">${y == null ? '—' : fv(y) + u}</td>
      <td>${x == null || y == null || (!x && !y) ? '' : neutral ? `<span class="same">${x - y > 0 ? '+' : ''}${fv(x - y)}${u}</span>` : delta(x, y, u, l.includes('Volume') && y > 0)}</td></tr>`).join('')}</table>
    ${compact ? '<button class="btn sm ghost" style="margin-top:10px" onclick="go(\'progress\')">Full weekly report →</button>' : '<p class="muted small">Weeks run Monday to Sunday. Calories and body weight are shown without a colour because whether up or down is good depends on your goal.</p>'}</div>`;
}

/* ================= BODY MEASUREMENTS ================= */
const MEAS = [['waist', 'Waist', 'cm', true], ['chest', 'Chest', 'cm', false], ['arms', 'Arms (flexed)', 'cm', false], ['thighs', 'Thighs', 'cm', false],
  ['hips', 'Hips', 'cm', true], ['neck', 'Neck', 'cm', false], ['bodyfat', 'Body fat', '%', true]];
let measField = 'waist';
const lastVal = (ms, k) => { for (let i = ms.length - 1; i >= 0; i--) if (ms[i][k] != null) return ms[i][k]; return null; };
function chg(cur, prev, unit, goodDown) {
  const d = r1(cur - prev), good = goodDown ? d < 0 : d > 0;
  return `<span class="${d === 0 ? 'same' : good ? 'up' : 'down'}">${d > 0 ? '▲ +' : '▼ '}${d}${unit}</span>`;
}
function measCard() {
  const ms = [...S.measure].sort((a, b) => a.date < b.date ? -1 : 1), last = ms[ms.length - 1];
  return `<div class="card" style="margin-top:14px"><h3>📏 Body measurements</h3>
    <div class="fields" style="grid-template-columns:repeat(auto-fit,minmax(120px,1fr))">${MEAS.map(([k, l, u]) => `<label class="fld"><span>${l} (${u})</span><input id="m_${k}" type="number" step="0.1" min="0" inputmode="decimal" placeholder="${last?.[k] ?? ''}"></label>`).join('')}</div>
    <div class="row" style="margin-top:10px"><button class="btn" onclick="logMeasure()">Save today's measurements</button><span class="muted small">Fill in only the ones you measured. Measure in the morning, relaxed, at the same spot each time.</span></div>
    ${ms.length ? `<table style="margin-top:12px"><tr><th></th><th>Latest</th><th>Start</th><th>Change</th></tr>${MEAS.map(([k, l, u, down]) => { const lv = lastVal(ms, k), fv = ms.find(m => m[k] != null)?.[k];
      if (lv == null) return ''; return `<tr><td>${l}</td><td><b>${lv}${u === '%' ? '%' : ''}</b></td><td class="muted">${fv}${u === '%' ? '%' : ''}</td><td>${lv !== fv ? chg(lv, fv, u === '%' ? '%' : ' cm', down) : '—'}</td></tr>`; }).join('')}</table>
      <div class="row" style="margin-top:10px"><span class="muted small">Chart:</span><select onchange="measField=this.value;render()">${MEAS.map(([k, l]) => `<option value="${k}" ${measField === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <canvas id="chMeas" style="height:180px"></canvas>`
    : '<p class="muted small" style="margin-top:10px">💡 Your waist size is the best sign of fat loss when the scale doesn\'t move, especially during a recomp.</p>'}</div>`;
}
function logMeasure() {
  const e = {date: today()}; let any = false;
  for (const [k] of MEAS) { const v = document.getElementById('m_' + k).value; if (v !== '' && +v > 0) { e[k] = +v; any = true; } }
  if (!any) return toast('Enter at least one measurement', 'bad');
  const ex = S.measure.find(m => m.date === e.date); if (ex) Object.assign(ex, e); else S.measure.push(e);
  save(); checkTasks(); render(); toast('Measurements saved', 'good');
}
