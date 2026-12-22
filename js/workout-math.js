'use strict';
/* ================= WORKOUT MATH ================= */
const e1rm = (w, r) => w > 0 && r > 0 ? w * (1 + r / 30) : 0; // Epley estimated 1-rep max
function exStats(ex) {
  let vol = 0, reps = 0, top = 0, best = 0, maxReps = 0;
  for (const s of ex.sets) {
    const w = +s.weight || 0, r = +s.reps || 0; if (!r) continue;
    vol += w * r; reps += r; top = Math.max(top, w); best = Math.max(best, e1rm(w, r)); maxReps = Math.max(maxReps, r);
  }
  return {vol, reps, top, best, maxReps, sets: ex.sets.length};
}
// score: estimated 1RM for weighted lifts, max reps in a set for bodyweight
const score = st => st.best > 0 ? st.best : st.maxReps;
const scoreUnit = st => st.best > 0 ? 'kg e1RM' : 'reps';
const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
const sortedWorkouts = () => [...S.workouts].sort((a, b) => b.ts - a.ts);
function lastSession(name, beforeTs = Infinity) {
  for (const w of sortedWorkouts()) {
    if (w.ts >= beforeTs) continue;
    const ex = w.exercises.find(e => same(e.name, name)); if (ex) return {w, ex};
  }
  return null;
}
function bestScore(name, beforeTs = Infinity) {
  let b = null;
  for (const w of S.workouts) { if (w.ts >= beforeTs) continue;
    for (const e of w.exercises) if (same(e.name, name)) { const s = score(exStats(e)); b = b == null ? s : Math.max(b, s); } }
  return b;
}
function delta(cur, prev, unit = '', asPct = true) {
  if (prev == null) return '';
  const d = cur - prev; const cls = d > 0.0001 ? 'up' : d < -0.0001 ? 'down' : 'same';
  const arrow = cls === 'up' ? '▲' : cls === 'down' ? '▼' : '=';
  const txt = cls === 'same' ? 'same' : asPct && prev ?`${d > 0 ? '+' : ''}${r1(d / prev * 100)}%` : `${d > 0 ? '+' : ''}${r1(d)}${unit}`;
  return `<span class="${cls}">${arrow} ${txt}</span>`;
}
const setsText = ex => ex.sets.map(s => (+s.weight ? `${s.weight}×${s.reps}` : `${s.reps} reps`)).join(', ');


/* ================= SMART COACH (progressive overload) ================= */
// Suggests what to do next time for an exercise, from its logged history (oldest → newest).
// Rules: hypertrophy range → add reps up to 12, then add weight and drop to 8 (double progression);
// heavy sets (≤5 reps) → add weight once you match your reps; 3 sessions with no new best → deload 10%.
const LOWER_BODY = /squat|deadlift|leg press|lunge|hip thrust|split squat|calf|rdl|good morning|step.?up/i;
const roundTo = (v, step) => Math.round(v / step) * step;
function coachTip(name, hist) {
  if (!hist || !hist.length) return null;
  const last = hist[hist.length - 1], st = last.st;
  const work = last.ex.sets.filter(s => +s.reps > 0); if (!work.length) return null;
  let stalled = false;
  if (hist.length >= 4) {
    const before = Math.max(...hist.slice(0, -3).map(h => score(h.st))), recent = Math.max(...hist.slice(-3).map(h => score(h.st)));
    stalled = recent <= before;
  }
  if (st.top > 0) {
    const top = st.top, topReps = Math.min(...work.filter(s => +s.weight === top).map(s => +s.reps));
    const step = LOWER_BODY.test(name) ? 5 : 2.5;
    if (stalled) { const w = Math.max(step, roundTo(top * 0.9, 2.5)); return {kind: 'deload', weight: w, reps: topReps, text: `No new best in 3 sessions. Take a lighter week: <b>${w} kg × ${topReps}</b>, then build back up.`}; }
    if (topReps <= 5) {
      const prev = hist.length > 1 ? hist[hist.length - 2] : null, prevReps = prev && prev.st.top === top ? Math.min(...prev.ex.sets.filter(s => +s.weight === top && +s.reps > 0).map(s => +s.reps)) : 0;
      if (!prev || prev.st.top !== top || topReps >= prevReps) return {kind: 'up', weight: top + step, reps: topReps, text: `Strong sets! Add weight: <b>${top + step} kg × ${topReps}</b>`};
      return {kind: 'reps', weight: top, reps: prevReps, text: `Repeat <b>${top} kg × ${prevReps}</b> and own it before adding weight.`};
    }
    if (topReps >= 12) return {kind: 'up', weight: top + step, reps: 8, text: `You hit ${topReps} reps. Time to add weight: <b>${top + step} kg × 8</b>`};
    return {kind: 'reps', weight: top, reps: topReps + 1, text: `Stay at ${top} kg and aim for <b>${topReps + 1} reps</b> on every set.`};
  }
  const mr = st.maxReps;
  if (mr >= 20) return {kind: 'up', weight: 5, reps: 8, text: `${mr} reps! Make it harder: add <b>5 kg</b> (vest or dumbbell) for 8 reps.`};
  return {kind: 'reps', weight: 0, reps: mr + 1, text: `Beat last time: aim for <b>${mr + 1} reps</b> in your best set.`};
}

/* ================= MUSCLE BALANCE ================= */
// Weekly hard sets per muscle group. Primary muscles count 1 set, helpers ½. 10–20 sets/week is a common target.
const MUSCLES = ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Quads', 'Hamstrings', 'Glutes', 'Calves', 'Core'];
const EX_MUSCLES = {
  'bench press': [['Chest'], ['Triceps', 'Shoulders']], 'incline bench press': [['Chest'], ['Shoulders', 'Triceps']], 'dumbbell bench press': [['Chest'], ['Triceps', 'Shoulders']],
  'chest fly': [['Chest'], []], 'push-up': [['Chest'], ['Triceps', 'Shoulders']], 'dips': [['Triceps', 'Chest'], ['Shoulders']],
  'overhead press': [['Shoulders'], ['Triceps']], 'dumbbell shoulder press': [['Shoulders'], ['Triceps']], 'lateral raise': [['Shoulders'], []], 'face pull': [['Shoulders'], ['Back']], 'shrugs': [['Back'], []],
  'deadlift': [['Back', 'Hamstrings', 'Glutes'], ['Quads']], 'romanian deadlift': [['Hamstrings', 'Glutes'], ['Back']], 'barbell row': [['Back'], ['Biceps']], 'dumbbell row': [['Back'], ['Biceps']],
  'pull-up': [['Back'], ['Biceps']], 'chin-up': [['Back', 'Biceps'], []], 'lat pulldown': [['Back'], ['Biceps']], 'seated cable row': [['Back'], ['Biceps']],
  'squat': [['Quads', 'Glutes'], ['Hamstrings', 'Core']], 'front squat': [['Quads'], ['Glutes', 'Core']], 'leg press': [['Quads', 'Glutes'], []], 'lunges': [['Quads', 'Glutes'], ['Hamstrings']],
  'bulgarian split squat': [['Quads', 'Glutes'], ['Hamstrings']], 'leg extension': [['Quads'], []], 'leg curl': [['Hamstrings'], []], 'hip thrust': [['Glutes'], ['Hamstrings']], 'calf raise': [['Calves'], []],
  'barbell curl': [['Biceps'], []], 'dumbbell curl': [['Biceps'], []], 'hammer curl': [['Biceps'], []], 'tricep pushdown': [['Triceps'], []], 'skull crusher': [['Triceps'], []], 'overhead tricep extension': [['Triceps'], []],
  'hanging leg raise': [['Core'], []], 'cable crunch': [['Core'], []]
};
// Custom exercise names are matched by keywords.
// Order matters: more specific words first (e.g. "lateral raise" must not match "lat" for back).
const MUSCLE_GUESS = [[/leg curl|hamstring|rdl|romanian|nordic/i, 'Hamstrings'], [/curl/i, 'Biceps'], [/tricep|pushdown|skull|kickback/i, 'Triceps'],
  [/calf|calves/i, 'Calves'], [/abs\b|crunch|plank|core|sit.?up|leg raise|knee raise/i, 'Core'], [/squat|leg press|lunge|leg extension|quad|step.?up/i, 'Quads'],
  [/glute|hip|thrust|bridge/i, 'Glutes'], [/lateral|delt|shoulder|overhead|military|arnold/i, 'Shoulders'], [/bench|chest|fly|pec|push.?up|dip/i, 'Chest'],
  [/\brows?\b|pull|\blats?\b|chin/i, 'Back'], [/\braise\b|press/i, 'Shoulders']];
function musclesFor(name) {
  const k = name.trim().toLowerCase(); if (EX_MUSCLES[k]) return EX_MUSCLES[k];
  const g = MUSCLE_GUESS.find(([re]) => re.test(k)); return g ? [[g[1]], []] : [[], []];
}
function muscleSets(days = 7) {
  const from = dstr(new Date(Date.now() - (days - 1) * 864e5)), out = Object.fromEntries(MUSCLES.map(m => [m, 0]));
  for (const w of S.workouts) { if (w.date < from) continue;
    for (const e of w.exercises) { const n = e.sets.filter(s => +s.reps > 0).length, [pri, sec] = musclesFor(e.name);
      pri.forEach(m => { out[m] += n; }); sec.forEach(m => { out[m] += n / 2; }); } }
  return out;
}

/* ================= ACTIVITY CALENDAR ================= */
// Level per day: 0 nothing, 1 cardio or tasks only, 2 workout, 3 workout + cardio, 4 PR day.
function activityLevels() {
  const lv = {};
  const up = (d, v) => { lv[d] = Math.max(lv[d] || 0, v); };
  for (const [d, t] of Object.entries(S.tasks || {})) if (t.done?.length) up(d, 1);
  for (const c of S.cardio) up(c.date, 1);
  for (const w of S.workouts) up(w.date, w.prs?.length ? 4 : S.cardio.some(c => c.date === w.date) ? 3 : 2);
  return lv;
}

/* ================= DIET ================= */
function dayTotals(d) {
  return (S.meals[d] || []).reduce((t, m) => ({cal: t.cal + m.cal, p: t.p + m.p, c: t.c + m.c, f: t.f + m.f}), {cal: 0, p: 0, c: 0, f: 0});
}
