'use strict';
/* ================= CARDIO ================= */
const CARDIO_TYPES = {
  'Running': {met: 9.8, dist: true, icon: '🏃'}, 'Walking': {met: 3.8, dist: true, icon: '🚶'},
  'Treadmill': {met: 8, dist: true, icon: '🏃'}, 'Cycling': {met: 7.5, dist: true, icon: '🚴'},
  'Stationary bike': {met: 6.8, dist: false, icon: '🚴'}, 'Elliptical': {met: 5, dist: false, icon: '⚙️'},
  'Rowing': {met: 7, dist: true, icon: '🚣'}, 'Stair climber': {met: 9, dist: false, icon: '🪜'},
  'Swimming': {met: 7, dist: true, icon: '🏊'}, 'Jump rope': {met: 11, dist: false, icon: '🪢'},
  'HIIT': {met: 8, dist: false, icon: '⚡'}, 'Sports': {met: 6, dist: false, icon: '⚽'}, 'Other': {met: 5, dist: false, icon: '❤️'}
};
const INTENSITY = {light: [0.8, 'Light (can chat easily)'], moderate: [1, 'Moderate (a bit out of breath)'], hard: [1.25, 'Hard (can barely talk)']};
const bodyKg = () => +S.profile.weight || [...S.bodyweight].sort((a, b) => a.date < b.date ? -1 : 1).pop()?.kg || 70;
// calories = MET × intensity × body weight (kg) × hours
const estCal = (type, min, inten) => Math.round((CARDIO_TYPES[type]?.met || 5) * (INTENSITY[inten]?.[0] || 1) * bodyKg() * min / 60);
const cardioDay = d => S.cardio.filter(c => c.date === d);
const cardioTotals = d => cardioDay(d).reduce((t, c) => ({min: t.min + c.min, cal: t.cal + c.cal, km: t.km + (c.km || 0), n: t.n + 1}), {min: 0, cal: 0, km: 0, n: 0});
const paceStr = p => { const s = Math.round(p * 60); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} /km`; };
const cKey = c => c.date + '|' + String(c.ts).padStart(15, '0');
function lastCardio(type, ref) {
  return S.cardio.filter(c => c.type === type && c.id !== ref.id && cKey(c) < cKey(ref)).sort((a, b) => cKey(b) < cKey(a) ? -1 : 1)[0] || null;
}
function cardioStreak() {
  const dt = new Date(); let n = 0;
  if (!cardioDay(dstr(dt)).length) dt.setDate(dt.getDate() - 1);
  while (cardioDay(dstr(dt)).length) { n++; dt.setDate(dt.getDate() - 1); }
  return n;
}
let cardioForm = {type: 'Running', inten: 'moderate'};
function setCardioType(k) {
  const g = id => document.getElementById(id)?.value;
  Object.assign(cardioForm, {type: k, min: g('cMin'), km: g('cKm'), date: g('cDate'), note: g('cNote')});
  render();
}
function viewCardio() {
  const d = today(), t = cardioTotals(d), goal = +S.profile.cardioGoal || 30, F = cardioForm, ct = CARDIO_TYPES[F.type];
  const weekMin = [...Array(7)].reduce((a, _, i) => { const dt = new Date(); dt.setDate(dt.getDate() - i); return a + cardioTotals(dstr(dt)).min; }, 0);
  const hist = [...S.cardio].sort((a, b) => cKey(b) < cKey(a) ? -1 : 1);
  const dates = [...new Set(hist.map(c => c.date))].slice(0, 14);
  const lastSame = lastCardio(F.type, {id: '', date: '9999', ts: 0});
  const types = [...new Set(S.cardio.map(c => c.type))];
  return `<h2>🏃 Cardio</h2>
  <div class="grid" style="margin-bottom:14px">
    <div class="card"><h3>Today ${t.min >= goal ? '<span class="up small">✓ goal hit</span>' : ''}</h3>
      <div class="row" style="align-items:baseline;gap:8px"><span class="big">${fmt(t.min)}</span><span class="muted">/ ${goal} min daily goal</span></div>
      ${pbar(t.min, goal, 'var(--good)', true)}
      <div class="stat"><div><b>${fmt(t.cal)}</b><span class="muted small">kcal burned</span></div><div><b>${r1(t.km)}</b><span class="muted small">km</span></div>
        <div><b>${t.n}</b><span class="muted small">sessions</span></div><div><b>🔥 ${cardioStreak()}</b><span class="muted small">day streak</span></div></div></div>
    <div class="card"><h3>Last 7 days <span class="small" style="text-transform:none">${fmt(weekMin)} / 150 min</span></h3>
      <canvas id="chCardio" style="height:170px"></canvas>
      <div class="muted small" style="margin-top:6px">Health guideline: 150+ min of moderate cardio (or 75+ min hard) per week.</div></div>
  </div>
  <div class="card" style="margin-bottom:14px"><h3>Log a session</h3>
    <div class="chips" style="margin-bottom:12px">${Object.entries(CARDIO_TYPES).map(([k, v]) => `<span class="chip ${F.type === k ? 'on' : ''}" onclick="setCardioType('${k}')">${v.icon} ${k}</span>`).join('')}</div>
    <div class="fields">
      <label class="fld"><span>Duration (minutes)</span><input id="cMin" type="number" min="1" inputmode="numeric" value="${esc(F.min || '')}" oninput="cardioEst()"></label>
      ${ct.dist ? `<label class="fld"><span>Distance (km, optional)</span><input id="cKm" type="number" step="0.01" min="0" inputmode="decimal" value="${esc(F.km || '')}" oninput="cardioEst()"></label>` : ''}
      <label class="fld"><span>Intensity</span><select id="cInt" onchange="cardioForm.inten=this.value;cardioEst()">${Object.entries(INTENSITY).map(([k, v]) => `<option value="${k}" ${F.inten === k ? 'selected' : ''}>${v[1]}</option>`).join('')}</select></label>
      <label class="fld"><span>Calories burned (auto, editable)</span><input id="cCal" type="number" min="0" placeholder="auto"></label>
      <label class="fld"><span>Date</span><input id="cDate" type="date" value="${esc(F.date || d)}" max="${d}"></label>
      <label class="fld"><span>Notes (optional)</span><input id="cNote" value="${esc(F.note || '')}" placeholder="e.g. park loop, incline 5"></label>
    </div>
    <div class="row" style="margin-top:12px"><button class="btn" onclick="logCardio()">+ Log session</button><span class="muted small" id="cEstTxt"></span></div>
    <div class="muted small" style="margin-top:8px">${lastSame ? `Last ${esc(F.type)} (${niceDate(lastSame.date)}): ${lastSame.min} min${lastSame.km ? ` · ${lastSame.km} km · ${paceStr(lastSame.min / lastSame.km)}` : ''}. Beat it!` : `First ${esc(F.type)} session: set a baseline.`} +15 XP per session (first 2 each day).</div>
  </div>
  <div class="grid">
    <div class="card"><h3>Personal bests</h3>${types.length ? types.map(ty => { const xs = S.cardio.filter(c => c.type === ty);
      const longest = Math.max(...xs.map(c => c.min)), far = Math.max(0, ...xs.map(c => c.km || 0)), paces = xs.filter(c => c.km >= 0.5).map(c => c.min / c.km);
      return `<div class="list-item"><span>${CARDIO_TYPES[ty]?.icon || ''} ${esc(ty)} <span class="muted small">×${xs.length}</span></span><span class="small" style="text-align:right">${longest} min longest${far ? ` · ${r1(far)} km farthest` : ''}${paces.length ? `<br><b>${paceStr(Math.min(...paces))}</b> best pace` : ''}</span></div>`; }).join('') : '<p class="muted">Log a session to see your bests.</p>'}</div>
    <div class="card"><h3>History</h3>${dates.length ? dates.map(dd => { const tt = cardioTotals(dd);
      return `<div style="margin-top:8px"><b>${dd === d ? 'Today' : niceDate(dd)}</b> <span class="muted small">${tt.min} min · ${fmt(tt.cal)} kcal${tt.km ? ` · ${r1(tt.km)} km` : ''}</span>
        ${cardioDay(dd).map(c => `<div class="list-item"><div>${CARDIO_TYPES[c.type]?.icon || ''} ${esc(c.type)} <span class="tag">${c.inten}</span><div class="muted small">${c.min} min${c.km ? ` · ${c.km} km · ${paceStr(c.min / c.km)}` : ''} · ${fmt(c.cal)} kcal${c.note ? ' · ' + esc(c.note) : ''}</div></div><button class="x" title="Delete" onclick="delCardio('${c.id}')">✕</button></div>`).join('')}</div>`; }).join('') : '<p class="muted">No cardio logged yet.</p>'}</div>
  </div>`;
}
function cardioEst() {
  const g = id => document.getElementById(id), min = +g('cMin')?.value, km = +g('cKm')?.value || 0;
  const inten = g('cInt')?.value || cardioForm.inten;
  if (g('cCal')) g('cCal').placeholder = min > 0 ? `≈ ${estCal(cardioForm.type, min, inten)} (auto)` : 'auto';
  if (g('cEstTxt')) g('cEstTxt').textContent = min > 0 && km > 0 ? `Pace ${paceStr(min / km)} · ${r1(km / (min / 60))} km/h` : '';
}
function logCardio() {
  const g = id => document.getElementById(id), min = +g('cMin').value;
  if (!(min > 0)) return toast('Enter how many minutes you did', 'bad');
  const type = cardioForm.type, inten = g('cInt').value, km = g('cKm') ? +g('cKm').value || 0 : 0, date = g('cDate').value || today();
  const cal = g('cCal').value !== '' ? +g('cCal').value : estCal(type, min, inten);
  const c = {id: uid(), date, ts: Date.now(), type, min, km, inten, cal, note: g('cNote').value.trim()};
  const prev = lastCardio(type, c), xpOk = date === today() && cardioDay(today()).length < 2;
  S.cardio.push(c); if (xpOk) addXP(15, 'Cardio: ' + type);
  cardioForm = {type, inten}; save(); checkTasks(); render(); modal(cardioResult(c, prev, xpOk));
}
function cardioResult(c, prev, xpOk) {
  const ct = CARDIO_TYPES[c.type] || {}, t = cardioTotals(c.date), goal = +S.profile.cardioGoal || 30;
  let headline = ''; const lines = [];
  if (prev) {
    lines.push(`Duration: ${c.min} min ${delta(c.min, prev.min, ' min', false)}`);
    if (c.km && prev.km) {
      const pc = c.min / c.km, pp = prev.min / prev.km, secs = Math.round((pp - pc) * 60);
      lines.push(`Distance: ${c.km} km ${delta(c.km, prev.km, ' km', false)}`);
      lines.push(`Pace: ${paceStr(pc)} <span class="${secs > 0 ? 'up' : secs < 0 ? 'down' : 'same'}">${secs > 0 ? '▲ ' + secs + 's/km faster' : secs < 0 ? '▼ ' + -secs + 's/km slower' : '= same pace'}</span>`);
      headline = secs > 0 ? `${delta(pp, pc)} faster than last time` : '';
    }
    lines.push(`Calories: ${fmt(c.cal)} ${delta(c.cal, prev.cal)}`);
    if (!headline) headline = c.min > prev.min ? `${delta(c.min, prev.min)} longer than last time` : c.min === prev.min ? 'Same as last time. Consistency counts!' : '';
  }
  return `<h2>Cardio logged! 🎉</h2>
  <div class="res"><b>${ct.icon || ''} ${esc(c.type)}</b> · ${c.min} min${c.km ? ` · ${c.km} km · ${paceStr(c.min / c.km)}` : ''} · ${fmt(c.cal)} kcal</div>
  ${headline ? `<div class="res" style="text-align:center"><div style="font-size:20px;font-weight:800">${headline}</div></div>` : ''}
  ${prev ? `<div class="res small"><div class="muted">vs last ${esc(c.type)} (${niceDate(prev.date)})</div>${lines.map(l => `<div style="margin-top:4px">${l}</div>`).join('')}</div>` : `<div class="res small muted">First ${esc(c.type)} session. Baseline set, so next time I'll show how much you improved.</div>`}
  <div class="res small">${c.date === today() ? 'Today' : niceDate(c.date)}: <b>${t.min} / ${goal} min</b> ${t.min >= goal ? '✅ daily cardio goal reached!' : `(${goal - t.min} min to go)`}</div>
  ${xpOk ? '<p class="muted small">+15 XP</p>' : ''}<button class="btn" onclick="closeModal()">Nice!</button>`;
}
function delCardio(id) { if (!confirm('Delete this cardio session?')) return; S.cardio = S.cardio.filter(c => c.id !== id); save(); render(); }
function drawBars(id, pts, goal) {
  const c = document.getElementById(id); if (!c) return;
  const dpr = window.devicePixelRatio || 1, W = c.clientWidth, H = c.clientHeight;
  c.width = W * dpr; c.height = H * dpr; const x = c.getContext('2d'); x.scale(dpr, dpr); x.font = '12px system-ui';
  const pad = {t: 18, b: 22}, max = Math.max(goal, ...pts.map(p => p.v)) * 1.15 || 1, slot = W / pts.length, bw = Math.min(36, slot * 0.6);
  const Y = v => pad.t + (1 - v / max) * (H - pad.t - pad.b);
  pts.forEach((p, i) => {
    const cx = slot * i + slot / 2, y = Y(p.v);
    x.fillStyle = p.v >= goal ? cssVar('--good') : p.v > 0 ? cssVar('--accent') : cssVar('--line');
    x.beginPath(); x.roundRect ? x.roundRect(cx - bw / 2, y, bw, Math.max(2, H - pad.b - y), 4) : x.rect(cx - bw / 2, y, bw, Math.max(2, H - pad.b - y)); x.fill();
    x.fillStyle = cssVar('--muted'); x.textAlign = 'center';
    x.fillText(p.label, cx, H - 6);
    if (p.v > 0) { x.fillStyle = cssVar('--text'); x.fillText(p.v, cx, y - 4); }
  });
  const gy = Y(goal); x.strokeStyle = cssVar('--good'); x.setLineDash([5, 4]); x.beginPath(); x.moveTo(0, gy); x.lineTo(W, gy); x.stroke(); x.setLineDash([]);
  x.fillStyle = cssVar('--good'); x.textAlign = 'left'; x.fillText('goal ' + goal, 2, gy - 4);
}
function afterCardio() {
  const pts = [...Array(7)].map((_, i) => { const dt = new Date(); dt.setDate(dt.getDate() - 6 + i); return {label: i === 6 ? 'Today' : dt.toLocaleDateString(undefined, {weekday: 'short'}), v: cardioTotals(dstr(dt)).min}; });
  drawBars('chCardio', pts, +S.profile.cardioGoal || 30); cardioEst();
}
