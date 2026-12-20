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

/* ================= DIET ================= */
function dayTotals(d) {
  return (S.meals[d] || []).reduce((t, m) => ({cal: t.cal + m.cal, p: t.p + m.p, c: t.c + m.c, f: t.f + m.f}), {cal: 0, p: 0, c: 0, f: 0});
}
