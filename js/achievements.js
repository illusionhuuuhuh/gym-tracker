'use strict';
/* ================= ACHIEVEMENTS ================= */
const lifetimeVol = () => S.workouts.reduce((a, w) => a + w.exercises.reduce((b, e) => b + exStats(e).vol, 0), 0);
const ACH = [
  ['first_workout', '🏁', 'First Rep', 'Log your first workout', 25, () => S.workouts.length >= 1],
  ['w10', '💪', 'Getting Serious', 'Log 10 workouts', 50, () => S.workouts.length >= 10],
  ['w50', '🦍', 'Gym Rat', 'Log 50 workouts', 150, () => S.workouts.length >= 50],
  ['w100', '🏛️', 'Iron Addict', 'Log 100 workouts', 300, () => S.workouts.length >= 100],
  ['pr1', '🏆', 'Record Breaker', 'Set your first PR', 25, () => S.workouts.some(w => w.prs?.length)],
  ['pr25', '📈', 'PR Machine', 'Set 25 PRs', 100, () => S.workouts.reduce((a, w) => a + (w.prs?.length || 0), 0) >= 25],
  ['vol10k', '🏋️', '10-Tonne Session', 'Lift 10,000 kg in one workout', 75, () => S.workouts.some(w => w.exercises.reduce((b, e) => b + exStats(e).vol, 0) >= 10000)],
  ['vol100k', '🚛', '100-Tonne Club', 'Lift 100,000 kg in total', 150, () => lifetimeVol() >= 100000],
  ['bench100', '💯', 'Triple Digits', 'Reach a 100 kg estimated 1RM on Bench Press', 100, () => (bestScore('Bench Press') || 0) >= 100],
  ['streak7', '🔥', 'On Fire', '7-day streak (3+ tasks each day)', 75, () => streak() >= 7],
  ['streak30', '⚡', 'Unstoppable', '30-day streak', 250, () => streak() >= 30],
  ['perfect', '🌟', 'Perfect Day', 'Finish every daily task in one day', 30, () => Object.values(S.tasks).some(t => t.bonus)],
  ['protein7', '🥚', 'Protein Pro', 'Hit your protein goal on 7 days', 75, () => Object.keys(S.meals).filter(d => dayTotals(d).p >= S.profile.protein).length >= 7],
  ['cardio10', '🏃', 'Cardio Starter', 'Log 10 cardio sessions', 50, () => S.cardio.length >= 10],
  ['cardio1000', '🫀', 'Endurance Engine', 'Do 1,000 minutes of cardio in total', 150, () => S.cardio.reduce((a, c) => a + c.min, 0) >= 1000],
  ['run5k', '🥇', '5K Finisher', 'Run 5 km in one session', 50, () => S.cardio.some(c => (c.type === 'Running' || c.type === 'Treadmill') && c.km >= 5)],
  ['plan', '🎯', 'Game Plan', 'Set up your plan and goal', 20, () => !!(calcPlan(S.profile) && S.profile.goal)],
  ['measured', '📏', 'Measured Up', 'Log your body measurements', 20, () => S.measure.length >= 1],
  ['weigh14', '⚖️', 'Consistent Tracker', 'Log your body weight on 14 days', 50, () => S.bodyweight.length >= 14],
  ['architect', '🛠️', 'Architect', 'Create your own workout', 20, () => S.templates.length >= 1],
  ['rival', '⚔️', 'Rivalry', 'Add your first rival', 20, () => (S.rivals || []).length >= 1]
];
function checkAchievements() {
  for (const [id, ic, name, , xp, test] of ACH) {
    if (S.achievements[id]) continue;
    let ok = false; try { ok = test(); } catch (e) {}
    if (ok) { S.achievements[id] = Date.now(); addXP(xp, 'Achievement: ' + name); setTimeout(() => toast(`${ic} Achievement unlocked: ${name} (+${xp} XP)`, 'good', 4500), 600); }
  }
}
function achCard() {
  const n = ACH.filter(a => S.achievements[a[0]]).length;
  return `<div class="card" style="margin-top:14px"><h3>🎖️ Achievements <span class="small" style="text-transform:none">${n} / ${ACH.length} unlocked</span></h3>
    <div class="achs">${ACH.map(([id, ic, name, desc, xp]) => { const u = S.achievements[id];
      return `<div class="ach ${u ? 'got' : ''}"><div style="font-size:28px">${u ? ic : '🔒'}</div><b>${name}</b><div class="muted small">${desc}</div>
        <div class="small" style="color:var(--accent2);margin-top:4px">+${xp} XP${u ? ' · ' + new Date(u).toLocaleDateString(undefined, {month: 'short', day: 'numeric'}) : ''}</div></div>`; }).join('')}</div></div>`;
}
