'use strict';
/* ================= RANK ================= */
function viewRank() { return viewRankBase() + boardCard() + achCard(); }
function viewRankBase() {
  const r = rankInfo(S.xp);
  return `<h2>Rank</h2>
  <div class="card" style="margin-bottom:14px;text-align:center">${'<div style="display:flex;justify-content:center">' + badge(S.xp, 130) + '</div>'}
    <div class="big" style="color:${r.color};margin-top:12px">${r.name}</div><div class="muted">${fmt(S.xp)} XP total</div>
    <div class="xpbar" style="margin:12px auto;max-width:400px"><div style="width:${r.pct}%"></div></div>
    <div class="muted small">${r.next ? `${fmt(r.next - S.xp)} XP to ${r.nextName}` : 'Top rank!'}</div></div>
  <div class="grid">
    <div class="card"><h3>Rank ladder</h3><div class="ladder">${RANKS.map((k, i) => `<div class="${i === r.i ? 'cur' : i > r.i ? 'lock' : ''}"><span style="color:${k[2]};font-weight:700">${i <= r.i ? '✓ ' : '🔒 '}${k[0]}</span><span class="muted">${fmt(k[1])} XP</span></div>`).join('')}</div></div>
    <div><div class="card" style="margin-bottom:14px"><h3>How to earn XP</h3>
      <div class="list-item"><span>Complete a daily task</span><b>+10 – 50</b></div>
      <div class="list-item"><span>Finish all daily tasks</span><b>+50 bonus</b></div>
      <div class="list-item"><span>Log a workout</span><b>+30</b></div>
      <div class="list-item"><span>Set a personal record</span><b>+20 each</b></div>
      <div class="list-item"><span>Log a cardio session (first 2 a day)</span><b>+15</b></div></div>
    <div class="card"><h3>Recent XP</h3>${S.xpLog.slice(0, 15).map(x => `<div class="list-item small"><span>${esc(x.reason)}<div class="muted">${new Date(x.ts).toLocaleString([], {month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'})}</div></span><b class="${x.n >= 0 ? 'up' : 'down'}">${x.n >= 0 ? '+' : ''}${x.n}</b></div>`).join('') || '<p class="muted">No XP yet — complete a task!</p>'}</div></div>
  </div>`;
}
