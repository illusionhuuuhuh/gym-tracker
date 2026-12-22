'use strict';
/* ================= HOME ================= */
function viewHome() {
  const r = rankInfo(S.xp), d = today(), T = dayTasks(d), tot = dayTotals(d), water = S.water[d] || 0;
  const lw = sortedWorkouts()[0], ct = cardioTotals(d), cg = +S.profile.cardioGoal || 30;
  const hour = new Date().getHours();
  const greet = hour < 5 ? 'Late night' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const doneCount = T.ids.filter(id => T.done.includes(id)).length;
  const tr = !S.draft && todayRoutine();
  return `
  <h2>${greet}${S.profile.name ? ', ' + esc(S.profile.name) : ''}</h2>
  <p class="sub">${new Date().toLocaleDateString(undefined, {weekday: 'long', day: 'numeric', month: 'long'})}</p>
  ${(() => { const c = calcPlan(S.profile), g = GOALS[S.profile.goal];
    if (!c || !g) return `<div class="card tip" style="margin-bottom:14px"><b>👋 Let's set up your plan</b><p class="small" style="margin:6px 0 10px">Enter your height, weight and goal and I'll work out your BMI, daily calories and macros, plus a guide for your goal.</p><button class="btn" onclick="go('plan')">Set up my plan →</button></div>`;
    return ''; })()}
  <div class="card hero-card" style="margin-bottom:14px">
    <div class="hero">${badge(S.xp)}
      <div style="flex:1;min-width:200px">
        <div class="row" style="justify-content:space-between"><b class="rankname" style="font-size:22px;color:${r.color}">${r.name}</b><span class="muted small num">${fmt(S.xp)} XP</span></div>
        <div class="xpbar" style="margin:10px 0 6px"><div style="width:${r.pct}%"></div></div>
        <div class="muted small">${r.next ? `${fmt(r.next - S.xp)} XP to <b>${r.nextName}</b>` : 'Max rank reached. You are a Legend!'}</div>
        <div class="stat"><div><b>🔥 ${streak()}</b><span class="muted small">day streak</span></div>
          <div><b>${S.workouts.length}</b><span class="muted small">workouts</span></div>
          <div><b>${doneCount}/${T.ids.length}</b><span class="muted small">tasks today</span></div></div>
      </div></div>
  </div>
  <div class="card" style="margin-bottom:14px"><h3>Today <span class="row" style="gap:6px"><button class="btn sm ghost" onclick="dietDate=today();go('diet')">+ Food</button><button class="btn sm ghost" onclick="go('cardio')">+ Cardio</button></span></h3>
    <div class="rings">
      ${ring(tot.cal, S.profile.cal, tot.cal > S.profile.cal * 1.1 ? 'var(--bad)' : 'var(--accent)', 'Calories', fmt(tot.cal), `of ${fmt(S.profile.cal)}`)}
      ${ring(tot.p, S.profile.protein, 'var(--good)', 'Protein', Math.round(tot.p) + 'g', `of ${S.profile.protein} g`)}
      ${ring(water, S.profile.water, 'var(--blue)', 'Water', (water / 1000).toFixed(1) + 'L', `of ${S.profile.water / 1000} L`)}
      ${ring(ct.min, cg, 'var(--violet)', 'Cardio', ct.min + 'm', `of ${cg} min`)}
    </div>
    <div class="row" style="margin-top:12px;justify-content:center"><span class="muted small">💧 Water</span><button class="btn sm ghost" onclick="addWater(250)">+250 ml</button><button class="btn sm ghost" onclick="addWater(500)">+500 ml</button><button class="btn sm ghost" onclick="addWater(-250)">−250</button></div>
  </div>
  <div class="grid">
    <div class="card"><h3>Today's tasks <span class="small" style="text-transform:none;letter-spacing:0">${T.bonus ? '🔥 bonus earned' : '+50 XP bonus for all'}</span></h3>
      ${T.ids.map(id => { const t = TASKS[id], done = T.done.includes(id);
        return `<div class="task ${done ? 'done' : ''} ${t.auto ? 'auto' : ''}" onclick="toggleTask('${id}')"><div class="chk">${done ? '✓' : ''}</div><div class="tt">${esc(t.t())}${t.auto ? '<span class="tag">auto</span>' : ''}</div><div class="xp">+${t.xp} XP</div></div>`; }).join('')}
      <div class="muted small">New tasks every day. "auto" tasks complete themselves when you log the data.</div>
    </div>
    <div class="card"><h3>Training</h3>
      ${tr ? `<div class="tip" style="margin-top:0">📅 Today's plan: <b>${esc(tr.name)}</b> <span class="muted small">· ${tr.exercises.length} exercises</span></div>` : ''}
      ${lw ? `<div class="muted small">Last workout · ${niceDate(lw.date)} · ${lw.exercises.length} exercises · ${fmt(lw.exercises.reduce((a, e) => a + exStats(e).vol, 0))} kg</div>
        ${lw.improve != null ? `<div class="big" style="margin:8px 0 2px">${delta(lw.improve + 100, 100)}</div><div class="muted small">strength vs. the previous time you did these lifts</div>` : '<p class="muted">Baseline set. Next time I\'ll show how much you improved.</p>'}
        ${lw.prs && lw.prs.length ? `<p>🏆 PRs: ${lw.prs.map(esc).join(', ')}</p>` : ''}` : '<p class="muted">No workouts yet. Your first one sets the baseline.</p>'}
      ${muscleNudge()}
      <button class="btn" style="margin-top:10px;width:100%" onclick="${tr ? `startTemplate('${tr.id}');go('workout')` : `go('workout')`}">${S.draft ? 'Continue workout' : tr ? '▶ Start today\'s workout' : '▶ Start workout'}</button>
      <div class="muted small" style="margin-top:8px;text-align:center">🔥 ${cardioStreak()}-day cardio streak · ${ct.n} cardio session${ct.n === 1 ? '' : 's'} today</div>
    </div>
  </div>
  ${S.workouts.length || S.cardio.length ? weekCard(true) : ''}
  ${backupNag()}`;
}
// After a few workouts, point out a big muscle group that got no work this week.
function muscleNudge() {
  if (S.workouts.length < 3) return '';
  const ms = muscleSets(7), skip = ['Chest', 'Back', 'Shoulders', 'Quads', 'Hamstrings', 'Glutes'].filter(m => ms[m] === 0);
  return skip.length ? `<div class="tip small">💡 No sets for <b>${skip.slice(0, 3).join(', ')}</b> in the last 7 days. <a href="#" style="color:var(--blue)" onclick="go('progress');return false">See muscle balance</a></div>` : '';
}
function backupNag() {
  const days = (Date.now() - (S.lastExport || 0)) / 864e5;
  if (S.workouts.length + S.cardio.length < 3 || days <= 7) return '';
  return `<div class="card tip" style="margin-top:14px"><div class="row" style="justify-content:space-between"><span>💾 <b>Back up your data.</b> <span class="small muted">It's only stored in this browser. ${S.lastExport ? `Last backup ${Math.floor(days)} days ago.` : 'You haven\'t made a backup yet.'}</span></span>
    <button class="btn sm" onclick="exportData();render()">Download backup</button></div></div>`;
}
function addWater(ml) { const d = today(); S.water[d] = Math.max(0, (S.water[d] || 0) + ml); save(); checkTasks(); render(); }
