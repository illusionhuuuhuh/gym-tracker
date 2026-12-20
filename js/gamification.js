'use strict';
/* ================= RANKS & XP ================= */
const RANKS = [
  ['Rookie',0,'#8b949e'],['Bronze I',100,'#cd7f32'],['Bronze II',250,'#cd7f32'],['Bronze III',450,'#cd7f32'],
  ['Silver I',700,'#c0c0c0'],['Silver II',1000,'#c0c0c0'],['Silver III',1350,'#c0c0c0'],
  ['Gold I',1750,'#ffd700'],['Gold II',2200,'#ffd700'],['Gold III',2700,'#ffd700'],
  ['Platinum I',3300,'#5fd3c6'],['Platinum II',4000,'#5fd3c6'],['Platinum III',4800,'#5fd3c6'],
  ['Diamond I',5700,'#7ab8ff'],['Diamond II',6700,'#7ab8ff'],['Diamond III',7800,'#7ab8ff'],
  ['Master',9000,'#c77dff'],['Grandmaster',11000,'#ff5d8f'],['Legend',14000,'#ff6b35']
];
function rankInfo(xp) {
  let i = 0; while (i + 1 < RANKS.length && xp >= RANKS[i + 1][1]) i++;
  const cur = RANKS[i], next = RANKS[i + 1];
  return {i, name: cur[0], color: cur[2], min: cur[1], next: next ? next[1] : null, nextName: next ? next[0] : null,
    pct: next ? (xp - cur[1]) / (next[1] - cur[1]) * 100 : 100};
}
function addXP(n, reason) {
  const before = rankInfo(S.xp).i;
  S.xp = Math.max(0, S.xp + n);
  S.xpLog.unshift({ts: Date.now(), n, reason});
  S.xpLog = S.xpLog.slice(0, 200);
  const after = rankInfo(S.xp);
  if (after.i > before) setTimeout(() => toast(`🏅 RANK UP! You are now ${after.name}`, 'good', 5000), 300);
}

/* ================= DAILY TASKS ================= */
const TASKS = {
  workout: {t: () => 'Complete a workout', xp: 40, auto: d => S.workouts.some(w => w.date === d)},
  protein: {t: () => `Hit your protein goal (${S.profile.protein} g)`, xp: 40, auto: d => dayTotals(d).p >= S.profile.protein},
  pr: {t: () => 'Beat a previous best (set a PR)', xp: 50, auto: d => S.workouts.some(w => w.date === d && w.prs && w.prs.length)},
  calories: {t: () => `Calories within ±10% of goal (${fmt(S.profile.cal)})`, xp: 30, auto: d => { const c = dayTotals(d).cal; return c > 0 && Math.abs(c - S.profile.cal) <= S.profile.cal * 0.1; }},
  meals: {t: () => 'Log 3 or more foods/meals', xp: 20, auto: d => (S.meals[d] || []).length >= 3},
  water: {t: () => `Drink ${S.profile.water / 1000} L of water`, xp: 25, auto: d => (S.water[d] || 0) >= S.profile.water},
  sets: {t: () => 'Do 15+ working sets', xp: 35, auto: d => S.workouts.filter(w => w.date === d).reduce((a, w) => a + w.exercises.reduce((b, e) => b + e.sets.length, 0), 0) >= 15},
  weigh: {t: () => 'Log your body weight', xp: 10, auto: d => S.bodyweight.some(b => b.date === d)},
  steps: {t: () => 'Walk 8,000+ steps', xp: 30},
  stretch: {t: () => 'Stretch / mobility for 10 minutes', xp: 20},
  sleep: {t: () => 'Slept 7+ hours last night', xp: 20},
  nojunk: {t: () => 'No junk food or sugary drinks today', xp: 30},
  cardio: {t: () => 'Do 15+ minutes of cardio', xp: 30, auto: d => cardioTotals(d).min >= 15},
  cardioGoal: {t: () => `Hit your daily cardio goal (${+S.profile.cardioGoal || 30} min)`, xp: 35, auto: d => cardioTotals(d).min >= (+S.profile.cardioGoal || 30)},
  core: {t: () => 'Core work: 3 sets of planks or crunches', xp: 20},
  posture: {t: () => '50 push-ups across the day', xp: 25}
};
const AUTO_POOL = ['pr', 'calories', 'meals', 'water', 'sets', 'weigh', 'cardio', 'cardioGoal'];
const MANUAL_POOL = ['steps', 'stretch', 'sleep', 'nojunk', 'core', 'posture'];

function seeded(str) {
  let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function pick(arr, n, rnd) { const a = [...arr]; const out = []; while (out.length < n && a.length) out.push(a.splice(Math.floor(rnd() * a.length), 1)[0]); return out; }
function dayTasks(d) {
  if (!S.tasks[d]) {
    const rnd = seeded('ironlog' + d);
    S.tasks[d] = {ids: ['workout', 'protein', ...pick(AUTO_POOL, 1, rnd), ...pick(MANUAL_POOL, 2, rnd)], done: [], bonus: false};
    save();
  }
  return S.tasks[d];
}
function checkTasks() {
  if (!KEY) return;
  const d = today(), T = dayTasks(d);
  for (const id of T.ids) {
    const task = TASKS[id];
    if (task.auto && !T.done.includes(id) && task.auto(d)) {
      T.done.push(id); addXP(task.xp, 'Task: ' + task.t());
      toast(`✅ Task complete: ${task.t()} (+${task.xp} XP)`, 'good');
    }
  }
  if (!T.bonus && T.ids.every(id => T.done.includes(id))) {
    T.bonus = true; addXP(50, 'All daily tasks complete');
    toast('🔥 All daily tasks done! +50 bonus XP', 'good', 4000);
  }
  checkAchievements();
  save();
}
function toggleTask(id) {
  const T = dayTasks(today()), task = TASKS[id];
  if (task.auto) return toast('This one completes automatically when you log it 😉');
  const i = T.done.indexOf(id);
  if (i >= 0) { T.done.splice(i, 1); addXP(-task.xp, 'Undo: ' + task.t()); }
  else { T.done.push(id); addXP(task.xp, 'Task: ' + task.t()); toast(`+${task.xp} XP`, 'good'); }
  checkTasks(); render();
}
function streak() {
  const cnt = d => (S.tasks[d]?.done || []).length;
  const dt = new Date(); let n = 0;
  if (cnt(dstr(dt)) < 3) dt.setDate(dt.getDate() - 1);
  while (cnt(dstr(dt)) >= 3) { n++; dt.setDate(dt.getDate() - 1); }
  return n;
}
