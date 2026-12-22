'use strict';
/* ================= WORKOUT ================= */
function viewWorkout() {
  if (!S.draft && tplEdit) return viewBuilder();
  if (!S.draft) {
    const hist = sortedWorkouts().slice(0, 15);
    const tr = todayRoutine();
    return `<h2>Workout</h2>
    <div class="card" style="margin-bottom:14px">
      ${tr ? `<div class="tip" style="margin-top:0">📅 <b>Today's workout: ${esc(tr.name)}</b> <span class="muted small">· ${tr.exercises.length} exercises</span> <button class="btn sm" style="margin-left:8px" onclick="startTemplate('${tr.id}')">▶ Start it</button></div>`
        : Object.values(S.schedule).some(Boolean) ? '<div class="muted small" style="margin-bottom:8px">📅 Today is a rest day in your schedule. Recover well, or train anyway!</div>' : ''}
      <div class="row"><button class="btn" onclick="startWorkout()">▶ Start new workout</button>
      ${S.workouts.length ? '<button class="btn ghost" onclick="startWorkout(true)">↻ Repeat last workout</button>' : ''}
      <button class="btn ghost" onclick="openTools()">🧮 Plate & 1RM calculator</button></div>
      <p class="muted small">Log your sets; when you finish I'll compare each lift with last time and detect personal records. +30 XP per workout, +20 XP per PR.</p></div>
    <div class="card" style="margin-bottom:14px"><h3>🛠️ Customize workouts <button class="btn sm" onclick="newRoutine()">+ Create workout</button></h3>
      <div class="muted small" style="margin-bottom:4px">MY WORKOUTS</div>
      ${S.templates.length ? S.templates.map(t => routineRow(t)).join('') : '<p class="muted small">You haven\'t made any yet. Tap <b>+ Create workout</b> to build your own, or tap <b>✎ Customize</b> on a starter below to make your own version of it.</p>'}
      <div class="muted small" style="margin:14px 0 4px">STARTER WORKOUTS</div>
      ${STARTER_TEMPLATES.map(t => routineRow(t)).join('')}</div>
    <div class="card" style="margin-bottom:14px"><h3>📅 Weekly schedule</h3>
      <div class="fields" style="grid-template-columns:repeat(auto-fit,minmax(130px,1fr))">
      ${[1, 2, 3, 4, 5, 6, 0].map(dn => `<label class="fld"><span>${['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][dn]}${dn === new Date().getDay() ? ' <b style="color:var(--accent)">(today)</b>' : ''}</span>
        <select onchange="S.schedule[${dn}]=this.value;save();render()"><option value="">😴 Rest</option>${allTemplates().map(t => `<option value="${t.id}" ${S.schedule[dn] === t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label>`).join('')}
      </div><p class="muted small">Pick a workout for each day. On that day it appears at the top here and on Home, ready to start.</p></div>
    <div class="card"><h3>History</h3>${hist.length ? hist.map(w => `<div class="list-item"><div><b>${niceDate(w.date)}</b> <span class="muted small">· ${fmt(w.exercises.reduce((a, e) => a + exStats(e).vol, 0))} kg</span>
      ${w.improve != null ? delta(w.improve + 100, 100) : ''} ${w.prs?.length ? '🏆×' + w.prs.length : ''}<div class="muted small">${w.exercises.map(e => esc(e.name)).join(' · ')}</div></div>
      <div class="row"><button class="btn sm ghost" onclick="showWorkout('${w.id}')">View</button><button class="btn sm ghost" onclick="editWorkout('${w.id}')">✎ Edit</button><button class="x" title="Delete" onclick="delWorkout('${w.id}')">✕</button></div></div>`).join('') : '<p class="muted">No workouts logged yet.</p>'}</div>`;
  }
  const D = S.draft;
  const editW = D.editId && S.workouts.find(w => w.id === D.editId);
  return `<h2>${editW ? `✎ Editing workout <span class="muted small">from ${niceDate(editW.date)}</span>` : `Workout in progress <span id="wkElapsed" class="tag" style="font-size:14px;color:var(--accent2)">⏱ ${elapsedStr(D.started)}</span>`}</h2>
  ${editW ? '' : `<div class="card" style="margin-bottom:14px;padding:12px 16px"><div class="row"><b>⏱️ Rest timer</b>
    <div class="chips">${[60, 90, 120, 180].map(s => `<span class="chip ${S.restSec === s ? 'on' : ''}" onclick="S.restSec=${s};save();render()">${s < 120 ? s + 's' : s / 60 + ' min'}</span>`).join('')}</div>
    <button class="btn sm" onclick="startRest()">Start</button>
    <label class="row small muted" style="gap:4px;margin-left:auto"><input type="checkbox" ${S.restAuto ? 'checked' : ''} onchange="S.restAuto=this.checked;save()"> auto-start after each set</label></div></div>`}
  ${D.exercises.map((e, ei) => { const last = lastSession(e.name);
    const n = D.exercises.length;
    return `<div class="ex"><div class="hd"><b>${esc(e.name)}</b><div class="row" style="gap:2px">
        <button class="mv" title="Move exercise up" ${ei === 0 ? 'disabled' : ''} onclick="moveEx(${ei},-1)">▲</button>
        <button class="mv" title="Move exercise down" ${ei === n - 1 ? 'disabled' : ''} onclick="moveEx(${ei},1)">▼</button>
        <button class="mv" title="Rename exercise" onclick="renameEx(${ei})">✎</button>
        <button class="x" title="Remove exercise" onclick="delEx(${ei})">✕</button></div></div>
      <div class="muted small">${last ? `Last time (${niceDate(last.w.date)}): ${setsText(last.ex)} — beat it!` : 'First time — set a baseline.'}</div>
      ${(() => { const tip = !D.editId && coachTip(e.name, exHistory(e.name)); if (!tip) return '';
        return `<div class="coach ${tip.kind === 'deload' ? 'deload' : ''}"><span>🎯 <b>Coach:</b> ${tip.text}</span><button class="btn sm ghost" style="margin-left:auto" onclick="applyCoach(${ei})">Use</button></div>`; })()}
      ${e.sets.map((s, si) => `<div class="set"><span class="n">${si + 1}</span>
        <input type="number" inputmode="decimal" min="0" step="0.5" placeholder="kg" value="${s.weight}" oninput="setVal(${ei},${si},'weight',this.value)"> <span class="muted small">kg ×</span>
        <input type="number" inputmode="numeric" min="0" placeholder="${s.target ? esc(s.target) : 'reps'}" value="${s.reps}" oninput="setVal(${ei},${si},'reps',this.value)" onchange="if(S.restAuto&&!S.draft.editId&&+this.value>0)startRest()"> <span class="muted small">reps</span>
        <button class="mv" title="Move set up" ${si === 0 ? 'disabled' : ''} onclick="moveSet(${ei},${si},-1)">▲</button>
        <button class="mv" title="Move set down" ${si === e.sets.length - 1 ? 'disabled' : ''} onclick="moveSet(${ei},${si},1)">▼</button>
        <button class="x" title="Remove set" onclick="delSet(${ei},${si})">✕</button></div>`).join('')}
      <button class="btn sm ghost" onclick="addSet(${ei})">+ Add set</button></div>`; }).join('')}
  <div class="card" style="margin-bottom:14px"><div class="row"><input id="newEx" list="exlist" placeholder="Exercise name (e.g. Bench Press)" style="flex:1" onkeydown="if(event.key==='Enter')addEx()"><button class="btn ghost" onclick="addEx()">+ Add exercise</button></div>
    <div class="muted small" style="margin-top:6px">Leave kg at 0 for bodyweight moves (push-ups, pull-ups) — they're compared by reps.</div></div>
  <div class="card" style="margin-bottom:14px"><label class="fld"><span>📝 Workout notes (optional)</span>
    <textarea rows="2" oninput="S.draft.notes=this.value;save()" placeholder="How did it feel? Energy, sleep, any pain, gym was busy…">${esc(D.notes || '')}</textarea></label></div>
  <div class="row"><button class="btn" onclick="finishWorkout()">${editW ? '✔ Save changes' : '✔ Finish workout'}</button>
    <button class="btn ghost" onclick="saveTemplateFrom(S.draft.exercises)">💾 Save as template</button>
    <button class="btn ghost" onclick="openTools()">🧮 Calculators</button>
    <button class="btn danger" onclick="if(confirm(S.draft.editId?'Cancel editing? Your changes will be lost.':'Discard this workout?')){S.draft=null;stopRest();save();render()}">${editW ? 'Cancel edit' : 'Discard'}</button></div>`;
}
function startWorkout(repeat) {
  S.draft = {started: Date.now(), exercises: []};
  if (repeat) { const lw = sortedWorkouts()[0]; S.draft.exercises = lw.exercises.map(e => ({name: e.name, sets: e.sets.map(s => ({weight: s.weight, reps: '', target: s.reps}))})); }
  save(); render();
}
function addEx() {
  const el = document.getElementById('newEx'); const name = el.value.trim(); if (!name) return;
  const known = [...EXERCISES, ...S.customEx].find(e => same(e, name));
  if (!known) S.customEx.push(name);
  const nm = known || name; const last = lastSession(nm);
  S.draft.exercises.push({name: nm, sets: last ? last.ex.sets.map(s => ({weight: s.weight, reps: '', target: s.reps})) : [{weight: '', reps: ''}]});
  save(); render(); setTimeout(() => document.getElementById('newEx')?.focus(), 0);
}
// Fill in the coach's suggestion: working sets get the suggested weight, every set gets the target reps.
function applyCoach(ei) {
  const e = S.draft.exercises[ei], tip = coachTip(e.name, exHistory(e.name)); if (!tip) return;
  const lastTop = lastSession(e.name)?.ex ? exStats(lastSession(e.name).ex).top : 0;
  e.sets.forEach(s => { if (tip.weight && (s.weight === '' || +s.weight === lastTop || +s.weight === 0)) s.weight = tip.weight; s.target = tip.reps; });
  save(); render(); toast(`Coach plan loaded: ${tip.weight ? tip.weight + ' kg × ' : ''}${tip.reps} reps`, 'good');
}
function addSet(ei) { const sets = S.draft.exercises[ei].sets; const l = sets[sets.length - 1]; sets.push({weight: l ? l.weight : '', reps: l ? l.reps : '', target: l ? l.target : ''}); save(); render(); }
function delSet(ei, si) { S.draft.exercises[ei].sets.splice(si, 1); save(); render(); }
function delEx(ei) { S.draft.exercises.splice(ei, 1); save(); render(); }
function swap(arr, i, j) { if (j < 0 || j >= arr.length) return false; [arr[i], arr[j]] = [arr[j], arr[i]]; return true; }
function moveEx(ei, dir) { if (swap(S.draft.exercises, ei, ei + dir)) { save(); render(); } }
function moveSet(ei, si, dir) { if (swap(S.draft.exercises[ei].sets, si, si + dir)) { save(); render(); } }
function renameEx(ei) {
  const ex = S.draft.exercises[ei];
  const name = (prompt('Rename exercise:', ex.name) || '').trim();
  if (!name || name === ex.name) return;
  const known = [...EXERCISES, ...S.customEx].find(e => same(e, name));
  if (!known) S.customEx.push(name);
  ex.name = known || name; save(); render();
}
function setVal(ei, si, k, v) { S.draft.exercises[ei].sets[si][k] = v; save(); }

function finishWorkout() {
  const exs = S.draft.exercises.map(e => ({name: e.name, sets: e.sets.filter(s => +s.reps > 0).map(s => ({reps: +s.reps, weight: +s.weight || 0}))})).filter(e => e.sets.length);
  if (!exs.length) return toast('Enter reps for at least one set first', 'bad');
  stopRest();
  if (S.draft.editId) {
    const old = S.workouts.find(x => x.id === S.draft.editId);
    if (old) { old.exercises = exs; old.notes = (S.draft.notes || '').trim(); }
    S.draft = null; recomputeAll(); save(); checkTasks(); render();
    toast('Workout updated', 'good'); if (old) showWorkout(old.id);
    return;
  }
  const ts = Date.now(), {results, prs, improve} = analyze(exs, ts);
  const mins = Math.round((ts - S.draft.started) / 60000);
  const w = {id: uid(), date: today(), ts, exercises: exs, prs, improve, duration: mins >= 1 && mins <= 300 ? mins : null, notes: (S.draft.notes || '').trim()};
  S.workouts.push(w); S.draft = null;
  addXP(30, 'Workout logged'); prs.forEach(n => addXP(20, 'PR: ' + n));
  save(); checkTasks(); render();
  modal(resultsHtml(w, results, true));
}
function resultsHtml(w, results, fresh) {
  return `<h2>${fresh ? 'Workout complete! 🎉' : 'Workout · ' + niceDate(w.date)}</h2>
  ${w.duration ? `<div class="muted small" style="margin-bottom:8px">⏱ ${w.duration} min · ${results.reduce((a, r) => a + r.st.sets, 0)} sets</div>` : ''}
  ${w.notes ? `<div class="res small">📝 ${esc(w.notes)}</div>` : ''}
  ${w.improve != null ? `<div class="res" style="text-align:center"><div class="big">${delta(w.improve + 100, 100)}</div><div class="muted">${w.improve >= 0 ? 'stronger' : 'weaker'} than last time on these lifts (average)</div></div>` : ''}
  ${results.map(r => `<div class="res"><div class="row" style="justify-content:space-between"><b>${esc(r.name)}</b>${r.pr ? '<span style="color:var(--accent2);font-weight:800">🏆 NEW PR</span>' : ''}</div>
    <div class="small muted">${r.st.sets} sets · ${fmt(r.st.reps)} reps${r.st.vol ? ' · ' + fmt(r.st.vol) + ' kg volume' : ''}</div>
    ${r.prev ? `<div class="small" style="margin-top:4px">vs ${niceDate(r.prevDate)}:
      ${r.st.best > 0 ? `Top set ${r.st.top}kg ${delta(r.st.top, r.prev.top, 'kg', false)} · e1RM ${r1(r.st.best)}kg ${delta(r.st.best, r.prev.best)} · ` : `Best set ${r.st.maxReps} reps ${delta(r.st.maxReps, r.prev.maxReps, ' reps', false)} · `}
      ${r.st.vol ? `Volume ${delta(r.st.vol, r.prev.vol)}` : `Total reps ${delta(r.st.reps, r.prev.reps)}`}</div>` : '<div class="small muted">First time — baseline recorded.</div>'}</div>`).join('')}
  ${fresh ? `<p class="muted small">+30 XP for the workout${w.prs.length ? `, +${w.prs.length * 20} XP for PRs` : ''}.</p>` : ''}
  <button class="btn" onclick="closeModal()">Nice!</button>`;
}
function showWorkout(id) {
  const w = S.workouts.find(x => x.id === id); if (!w) return;
  const {results} = analyze(w.exercises, w.ts);
  modal(resultsHtml(w, results, false) + `<div class="small muted" style="margin-top:10px">${w.exercises.map(e => `<div><b>${esc(e.name)}:</b> ${setsText(e)}</div>`).join('')}</div>
    <div class="row" style="margin-top:12px">${S.draft ? '' : `<button class="btn sm ghost" onclick="editWorkout('${w.id}')">✎ Edit workout</button>`}<button class="btn sm ghost" onclick="saveTemplateFrom(S.workouts.find(x=>x.id==='${w.id}').exercises)">💾 Save as template</button></div>`);
}
function delWorkout(id) { if (!confirm('Delete this workout?')) return; S.workouts = S.workouts.filter(w => w.id !== id); recomputeAll(); save(); render(); }

// Compare a set of exercises against everything logged before `ts`
function analyze(exs, ts) {
  const results = [], prs = [];
  for (const e of exs) {
    const st = exStats(e), last = lastSession(e.name, ts), prev = last ? exStats(last.ex) : null, pb = bestScore(e.name, ts);
    const pr = pb != null && score(st) > pb + 1e-9; if (pr) prs.push(e.name);
    results.push({name: e.name, st, prev, prevDate: last?.w.date, pr});
  }
  const comps = results.filter(r => r.prev && score(r.prev) > 0).map(r => (score(r.st) - score(r.prev)) / score(r.prev) * 100);
  const improve = comps.length ? comps.reduce((a, b) => a + b, 0) / comps.length : null;
  return {results, prs, improve};
}
// After an edit/delete, later workouts' "vs last time" and PR flags may change
function recomputeAll() { for (const w of S.workouts) { const a = analyze(w.exercises, w.ts); w.prs = a.prs; w.improve = a.improve; } }
function editWorkout(id) {
  if (S.draft) return toast('Finish or discard your current workout first', 'bad');
  const w = S.workouts.find(x => x.id === id); if (!w) return;
  S.draft = {editId: id, started: w.ts, notes: w.notes || '', exercises: w.exercises.map(e => ({name: e.name, sets: e.sets.map(s => ({weight: s.weight || '', reps: s.reps}))}))};
  save(); closeModal(); go('workout');
}

/* ---------- templates ---------- */
const STARTER_TEMPLATES = [
  ['Full Body (beginner)', [['Squat', 3, 8], ['Bench Press', 3, 8], ['Barbell Row', 3, 8], ['Overhead Press', 2, 10], ['Hanging Leg Raise', 2, 10]]],
  ['Push', [['Bench Press', 4, 8], ['Overhead Press', 3, 8], ['Incline Bench Press', 3, 10], ['Lateral Raise', 3, 12], ['Tricep Pushdown', 3, 12]]],
  ['Pull', [['Deadlift', 3, 5], ['Pull-up', 3, 8], ['Barbell Row', 3, 8], ['Face Pull', 3, 15], ['Barbell Curl', 3, 10]]],
  ['Legs', [['Squat', 4, 6], ['Romanian Deadlift', 3, 10], ['Leg Press', 3, 12], ['Leg Curl', 3, 12], ['Calf Raise', 4, 15]]],
  ['Upper', [['Bench Press', 4, 6], ['Barbell Row', 4, 8], ['Overhead Press', 3, 8], ['Lat Pulldown', 3, 10], ['Dumbbell Curl', 2, 12], ['Tricep Pushdown', 2, 12]]],
  ['Lower', [['Squat', 4, 6], ['Romanian Deadlift', 3, 8], ['Bulgarian Split Squat', 3, 10], ['Leg Extension', 3, 12], ['Calf Raise', 3, 15]]]
].map(([name, ex], i) => ({id: 'starter' + i, builtin: true, name, exercises: ex.map(([n, sets, reps]) => ({name: n, sets: Array.from({length: sets}, () => ({weight: '', reps}))}))}));
const allTemplates = () => [...S.templates, ...STARTER_TEMPLATES];
function startTemplate(id) {
  const t = allTemplates().find(x => x.id === id); if (!t) return;
  S.draft = {started: Date.now(), exercises: t.exercises.map(e => {
    const last = lastSession(e.name)?.ex.sets || [];
    return {name: e.name, sets: e.sets.map((s, i) => ({weight: s.weight || (last[i] || last[last.length - 1] || {}).weight || '', reps: '', target: s.reps || ''}))};
  })};
  save(); render(); toast(`Started "${t.name}". Weights are filled in from last time.`, 'good');
}
function saveTemplateFrom(exercises) {
  const exs = exercises.filter(e => e.sets.length);
  if (!exs.length) return toast('Add some exercises first', 'bad');
  const name = (prompt('Template name (e.g. Push Day):') || '').trim(); if (!name) return;
  S.templates.unshift({id: uid(), name, exercises: exs.map(e => ({name: e.name, sets: e.sets.map(s => ({weight: +s.weight || '', reps: +s.reps || +s.target || ''}))}))});
  save(); toast(`Template "${name}" saved`, 'good'); if (tab === 'workout' && !S.draft) render();
}
function delTemplate(id) {
  if (!confirm('Delete this workout?')) return;
  S.templates = S.templates.filter(t => t.id !== id);
  for (const k in S.schedule) if (S.schedule[k] === id) S.schedule[k] = '';
  save(); render();
}
const todayRoutine = () => allTemplates().find(t => t.id === S.schedule[new Date().getDay()]);
function routineRow(t) {
  return `<div class="list-item"><div><b>${esc(t.name)}</b>${t.builtin ? '<span class="tag">starter</span>' : ''}<div class="muted small">${t.exercises.map(e => `${esc(e.name)} <span style="opacity:.75">(${setSummary(e)})</span>`).join(' · ')}</div></div>
    <div class="row" style="flex-wrap:nowrap"><button class="btn sm" onclick="startTemplate('${t.id}')">▶ Start</button>
    <button class="btn sm ghost" onclick="editRoutine('${t.id}')">✎ ${t.builtin ? 'Customize' : 'Edit'}</button>
    ${t.builtin ? '' : `<button class="mv" title="Duplicate" onclick="editRoutine('${t.id}',true)">⧉</button><button class="x" title="Delete" onclick="delTemplate('${t.id}')">✕</button>`}</div></div>`;
}

/* ---------- workout builder ---------- */
const EX_GROUPS = {
  Chest: ['Bench Press', 'Incline Bench Press', 'Dumbbell Bench Press', 'Chest Fly', 'Push-up', 'Dips'],
  Back: ['Deadlift', 'Barbell Row', 'Dumbbell Row', 'Pull-up', 'Chin-up', 'Lat Pulldown', 'Seated Cable Row', 'Shrugs'],
  Shoulders: ['Overhead Press', 'Dumbbell Shoulder Press', 'Lateral Raise', 'Face Pull'],
  Legs: ['Squat', 'Front Squat', 'Leg Press', 'Lunges', 'Bulgarian Split Squat', 'Romanian Deadlift', 'Leg Extension', 'Leg Curl', 'Hip Thrust', 'Calf Raise'],
  Arms: ['Barbell Curl', 'Dumbbell Curl', 'Hammer Curl', 'Tricep Pushdown', 'Skull Crusher', 'Overhead Tricep Extension'],
  Core: ['Hanging Leg Raise', 'Cable Crunch']
};
let tplEdit = null, tplGroup = 'Chest';
const builderGroups = () => ({...EX_GROUPS, 'My exercises': S.customEx});
function newRoutine() { tplEdit = {id: null, name: '', exercises: []}; render(); window.scrollTo(0, 0); }
function editRoutine(id, copy) {
  const t = allTemplates().find(x => x.id === id); if (!t) return;
  const asNew = t.builtin || copy;
  tplEdit = {id: asNew ? null : t.id, name: asNew ? t.name + (t.builtin ? ' (my version)' : ' (copy)') : t.name,
    exercises: t.exercises.map(e => ({name: e.name, sets: e.sets.map(s => ({weight: s.weight ?? '', reps: s.reps ?? ''}))}))};
  render(); window.scrollTo(0, 0);
}
function viewBuilder() {
  const T = tplEdit, groups = builderGroups(), n = T.exercises.length;
  const totalSets = T.exercises.reduce((a, e) => a + e.sets.length, 0);
  return `<h2>🛠️ ${T.id ? 'Edit workout' : 'Create your workout'}</h2>
  <div class="card" style="margin-bottom:14px"><label class="fld"><span>Workout name</span><input id="tplName" value="${esc(T.name)}" placeholder="e.g. Push Day, Chest & Triceps, Leg Day" oninput="tplEdit.name=this.value"></label>
    <div class="muted small" style="margin-top:8px">${n} exercise${n === 1 ? '' : 's'} · ${totalSets} sets · about ${Math.round(totalSets * 2.5)} min</div></div>
  ${n ? T.exercises.map((e, i) => `<div class="ex"><div class="hd"><b>${i + 1}. ${esc(e.name)}</b><div class="row" style="gap:2px">
      <button class="mv" title="Move up" ${i === 0 ? 'disabled' : ''} onclick="tplMove(${i},-1)">▲</button>
      <button class="mv" title="Move down" ${i === n - 1 ? 'disabled' : ''} onclick="tplMove(${i},1)">▼</button>
      <button class="x" title="Remove" onclick="tplDel(${i})">✕</button></div></div>
    ${e.sets.map((s, si) => `<div class="set"><span class="n">${si + 1}</span>
      <input type="number" inputmode="decimal" step="0.5" min="0" placeholder="auto" value="${esc(s.weight)}" oninput="tplSet(${i},${si},'weight',this.value)"> <span class="muted small">kg ×</span>
      <input type="number" inputmode="numeric" min="1" placeholder="reps" value="${esc(s.reps)}" oninput="tplSet(${i},${si},'reps',this.value)"> <span class="muted small">reps</span>
      <button class="mv" title="Move set up" ${si === 0 ? 'disabled' : ''} onclick="tplMoveSet(${i},${si},-1)">▲</button>
      <button class="mv" title="Move set down" ${si === e.sets.length - 1 ? 'disabled' : ''} onclick="tplMoveSet(${i},${si},1)">▼</button>
      <button class="x" title="Remove set" onclick="tplDelSet(${i},${si})">✕</button></div>`).join('')}
    <div class="row" style="margin-top:4px"><button class="btn sm ghost" onclick="tplAddSet(${i})">+ Add set</button>
      <span class="muted small">${setSummary(e)}</span></div></div>`).join('') : '<div class="card" style="margin-bottom:14px"><p class="muted">No exercises yet. Add some below 👇</p></div>'}
  <div class="card" style="margin-bottom:14px"><h3>Add exercises</h3>
    <div class="chips" style="margin-bottom:10px">${Object.keys(groups).map(g => `<span class="chip ${tplGroup === g ? 'on' : ''}" onclick="tplGroup='${g}';render()">${g}</span>`).join('')}</div>
    <div class="chips" style="margin-bottom:12px">${(groups[tplGroup] || []).map((nm, i) => { const inIt = T.exercises.some(e => same(e.name, nm));
      return `<span class="chip ${inIt ? 'on' : ''}" onclick="tplAddIdx(${i})">${inIt ? '✓' : '+'} ${esc(nm)}</span>`; }).join('') || '<span class="muted small">None yet. Type a name below to add your own.</span>'}</div>
    <div class="row"><input id="tplNewEx" list="exlist" placeholder="Or type any exercise name" style="flex:1" onkeydown="if(event.key==='Enter')tplAddTyped()"><button class="btn ghost" onclick="tplAddTyped()">+ Add</button></div>
    <div class="muted small" style="margin-top:6px">Each set can have its own weight and reps, e.g. warm-up and pyramid sets (40×12 → 60×8 → 70×6). Leave a weight empty to use what you lifted last time. Use 0 kg for bodyweight moves.</div></div>
  <div class="row"><button class="btn" onclick="tplSave(false)">💾 Save workout</button><button class="btn ghost" onclick="tplSave(true)">▶ Save & start now</button>
    <button class="btn danger" onclick="tplEdit=null;render()">Cancel</button></div>`;
}
function tplAddEx(name) {
  if (tplEdit.exercises.some(e => same(e.name, name))) return toast(`${name} is already in this workout`);
  const last = lastSession(name);
  tplEdit.exercises.push({name, sets: last ? last.ex.sets.map(s => ({weight: s.weight, reps: s.reps})) : [1, 2, 3].map(() => ({weight: '', reps: 10}))});
  render();
}
function tplAddSet(i) { const sets = tplEdit.exercises[i].sets, l = sets[sets.length - 1]; sets.push({weight: l ? l.weight : '', reps: l ? l.reps : 10}); render(); }
function tplDelSet(i, si) { const sets = tplEdit.exercises[i].sets; if (sets.length <= 1) return toast('An exercise needs at least one set. Remove the exercise with ✕ instead.'); sets.splice(si, 1); render(); }
function tplMoveSet(i, si, dir) { if (swap(tplEdit.exercises[i].sets, si, si + dir)) render(); }
// "3 × 10 @ 60 kg" when every set is the same, otherwise "3 sets · 40 → 70 kg"
function setSummary(e) {
  const ss = e.sets, w = ss.map(s => s.weight === '' || s.weight == null ? null : +s.weight), r = ss.map(s => String(s.reps ?? ''));
  if (!ss.length) return '';
  if (r.every(x => x === r[0]) && w.every(x => x === w[0])) return `${ss.length} × ${r[0] || '?'}${w[0] ? ` @ ${w[0]} kg` : ''}`;
  const ws = w.filter(x => x != null);
  return `${ss.length} sets${ws.length ? ` · ${Math.min(...ws)} → ${Math.max(...ws)} kg` : ''}${r.every(x => x === r[0]) ? ` · ${r[0]} reps` : ` · ${Math.min(...r.map(Number))}–${Math.max(...r.map(Number))} reps`}`;
}
function tplAddIdx(i) { const nm = (builderGroups()[tplGroup] || [])[i]; if (nm) tplAddEx(nm); }
function tplAddTyped() {
  const el = document.getElementById('tplNewEx'), name = el.value.trim(); if (!name) return;
  const known = [...EXERCISES, ...S.customEx].find(e => same(e, name));
  if (!known) { S.customEx.push(name); save(); }
  tplAddEx(known || name); setTimeout(() => document.getElementById('tplNewEx')?.focus(), 0);
}
function tplMove(i, dir) { if (swap(tplEdit.exercises, i, i + dir)) render(); }
function tplDel(i) { tplEdit.exercises.splice(i, 1); render(); }
function tplSet(i, si, k, v) { tplEdit.exercises[i].sets[si][k] = v; }
function tplSave(start) {
  const T = tplEdit, name = (T.name || '').trim();
  if (!name) { toast('Give your workout a name', 'bad'); document.getElementById('tplName')?.focus(); return; }
  if (!T.exercises.length) return toast('Add at least one exercise', 'bad');
  const tpl = {id: T.id || uid(), name, exercises: T.exercises.map(e => ({name: e.name,
    sets: e.sets.map(s => ({weight: s.weight === '' || s.weight == null ? '' : +s.weight, reps: +s.reps || ''}))}))};
  const i = S.templates.findIndex(t => t.id === tpl.id);
  if (i >= 0) S.templates[i] = tpl; else S.templates.unshift(tpl);
  tplEdit = null; save(); checkTasks(); toast(`"${name}" saved`, 'good');
  if (start) startTemplate(tpl.id); else render();
}

/* ---------- rest timer ---------- */
const rest = {end: 0, total: 0, iv: null};
let audioCtx = null;
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
function startRest(sec) {
  sec = sec || S.restSec || 90; rest.total = sec; rest.end = Date.now() + sec * 1000;
  try { audioCtx ||= new (window.AudioContext || window.webkitAudioContext)(); audioCtx.resume?.(); } catch (e) {}
  const el = document.getElementById('restBar');
  el.innerHTML = `<div class="rb"><div class="rbfill" id="rbFill"></div><span class="lbl">⏱️ Rest<b id="rbTime"></b></span>
    <button class="btn sm ghost" onclick="adjRest(-15)">−15s</button><button class="btn sm ghost" onclick="adjRest(15)">+15s</button><button class="btn sm" onclick="stopRest()">Skip</button></div>`;
  el.className = 'on'; clearInterval(rest.iv); rest.iv = setInterval(tickRest, 250); tickRest();
}
function adjRest(s) { rest.end += s * 1000; rest.total = Math.max(1, rest.total + s); tickRest(); }
function stopRest() { clearInterval(rest.iv); rest.iv = null; const el = document.getElementById('restBar'); el.className = ''; el.innerHTML = ''; }
function tickRest() {
  const left = Math.ceil((rest.end - Date.now()) / 1000);
  if (left <= 0) { stopRest(); beep(); navigator.vibrate?.([300, 120, 300]); toast('⏱️ Rest over. Time for your next set! 💪', 'good', 3500); return; }
  document.getElementById('rbTime').textContent = mmss(left);
  document.getElementById('rbFill').style.width = Math.min(100, (1 - left / rest.total) * 100) + '%';
}
function beep() {
  if (!audioCtx) return;
  [0, 0.25, 0.5].forEach((t, i) => {
    const o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.frequency.value = i === 2 ? 1320 : 880;
    o.connect(g); g.connect(audioCtx.destination); const at = audioCtx.currentTime + t;
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.3, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.2);
    o.start(at); o.stop(at + 0.22);
  });
}
