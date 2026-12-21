'use strict';
/* ================= COMPETE ================= */
// Friends compete by swapping "battle card" links. A card is a snapshot of someone's stats encoded in the
// link's #fragment, which browsers never send to the server, so data still only moves when a person shares it.
const APP_URL = 'https://illusionhuuuhuh.github.io/gym-tracker/';
const BIG4 = ['Bench Press', 'Squat', 'Deadlift', 'Overhead Press'];
let pendingRival = null, h2hWith = null;
const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 60 ? `${Math.max(1, m)} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
const weekKey = () => weekRange(0)[0];
function withData(d, fn) { const old = S; S = d === old ? d : merge(d || {}); try { return fn(); } finally { S = old; } }
function statsOf(d) {
  return withData(d, () => {
    const w = weekStats(0), l = {};
    for (const n of BIG4) { const b = bestScore(n); if (b) l[n] = Math.round(b); }
    return {xp: S.xp, wk: weekKey(), wxp: w.xp, ww: w.workouts, wv: Math.round(w.vol), wc: w.cardio, wp: w.prs, tw: S.workouts.length,
      st: streak(), ach: Object.keys(S.achievements || {}).length, l, t: Date.now()};
  });
}
// Everyone you can compete with: accounts on this device + friends added from shared links
function competitors() {
  const out = getAccounts().map(a => {
    let d = null; try { d = a.id === currentAcc.id ? S : JSON.parse(localStorage.getItem(dataKey(a.id))); } catch (e) {}
    return {id: a.id, a, me: a.id === currentAcc.id, local: true, s: statsOf(d || {})};
  });
  for (const r of S.rivals || []) if (!out.some(o => o.id === r.id)) out.push({id: r.id, a: {display: r.n, username: r.u, photo: r.p}, rival: true, s: r.s});
  return out;
}
const isThisWeek = s => s.wk === weekKey();
const b64e = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64d = s => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
function shrinkPhoto(url, size = 56) {
  return new Promise(res => {
    if (!url) return res(null);
    const img = new Image(); img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = size; c.getContext('2d').drawImage(img, 0, 0, size, size); res(c.toDataURL('image/jpeg', 0.6)); };
    img.onerror = () => res(null); img.src = url;
  });
}
async function makeShareLink() {
  const card = {v: 1, id: currentAcc.id, n: currentAcc.display, u: currentAcc.username, p: await shrinkPhoto(currentAcc.photo), s: statsOf(S)};
  const base = location.protocol.startsWith('http') && !IS_NATIVE_APP ? location.origin + location.pathname : APP_URL;
  return base + '#rival=' + b64e(JSON.stringify(card));
}
async function shareStats() {
  const url = await makeShareLink(), r = rankInfo(S.xp);
  const text = `💪 I'm ${r.name} with ${fmt(S.xp)} XP on IronLog! Open my battle card to add me as a rival, then send me yours:`;
  if (navigator.share) { try { await navigator.share({title: 'My IronLog battle card', text, url}); toast('Shared! 💪', 'good'); return; } catch (e) { if (e.name === 'AbortError') return; } }
  modal(`<h2>📤 Share your battle card</h2>
    <p class="small muted">Send this link to friends. When they open it, you'll appear on their leaderboard. Share again any time to update your stats.</p>
    <textarea id="shareUrl" rows="4" readonly onclick="this.select()">${esc(url)}</textarea>
    <div class="row" style="margin-top:10px"><button class="btn" onclick="copyShare()">📋 Copy link</button>
      <a class="btn ghost" style="text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(text + ' ' + url)}">💬 WhatsApp</a>
      <button class="btn ghost" onclick="closeModal()">Close</button></div>
    <p class="muted small" style="margin-top:10px">🔒 The link only contains your name, username, a small photo and your stats. Your workouts, diet and password stay on your device.</p>`);
}
async function copyShare() {
  const t = document.getElementById('shareUrl');
  try { await navigator.clipboard.writeText(t.value); } catch (e) { t.select(); document.execCommand('copy'); }
  toast('Link copied. Paste it into WhatsApp, Instagram or SMS 📋', 'good');
}
function parseCard(text) {
  const m = String(text).trim().match(/rival=([A-Za-z0-9_-]+)/) || String(text).trim().match(/^([A-Za-z0-9_-]{40,})$/);
  if (!m) return null;
  try { const c = JSON.parse(b64d(m[1])); return c && c.v === 1 && c.n && c.s ? cleanCard(c) : null; } catch (e) { return null; }
}
// Links come from other people: keep only expected fields with safe types/formats before storing or showing them
function cleanCard(c) {
  const num = v => Number.isFinite(+v) ? Math.max(0, +v) : 0, s = c.s || {}, l = {};
  if (typeof c.id !== 'string' || !/^[a-z0-9]{4,40}$/.test(c.id)) return null;
  for (const n of BIG4) if (s.l && num(s.l[n]) > 0) l[n] = Math.min(1000, Math.round(num(s.l[n])));
  return {v: 1, id: c.id, n: String(c.n).slice(0, 30), u: String(c.u || '').replace(/[^a-z0-9_]/gi, '').slice(0, 20) || 'friend',
    p: typeof c.p === 'string' && c.p.length < 20000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(c.p) ? c.p : null,
    s: {xp: Math.round(num(s.xp)), wk: /^\d{4}-\d{2}-\d{2}$/.test(s.wk) ? s.wk : '', wxp: Math.round(num(s.wxp)), ww: Math.round(num(s.ww)), wv: Math.round(num(s.wv)),
      wc: Math.round(num(s.wc)), wp: Math.round(num(s.wp)), tw: Math.round(num(s.tw)), st: Math.round(num(s.st)), ach: Math.round(num(s.ach)), l,
      t: Math.min(num(s.t), Date.now() + 864e5)}};
}
function receiveRival(code) {
  const c = parseCard(code); if (!c) return toast('That link doesn\'t look like an IronLog battle card', 'bad');
  if (c.id === currentAcc.id) return toast('That\'s your own battle card 😄 Send it to a friend!');
  const ex = (S.rivals ||= []).find(r => r.id === c.id);
  if (ex) {
    if (c.s.t <= ex.s.t) return toast(`You already have ${c.n}'s latest stats`);
    Object.assign(ex, {n: c.n, u: c.u, p: c.p || ex.p, s: c.s}); save(); render(); return toast(`Updated ${c.n}'s stats ⚔️`, 'good');
  }
  const rk = rankInfo(c.s.xp);
  modal(`<div style="text-align:center">${avatar({display: c.n, username: c.u, photo: c.p}, 72)}<h2 style="margin:10px 0 2px">${esc(c.n)}</h2><div class="muted">@${esc(c.u)}</div>
    <div style="color:${rk.color};font-weight:800;margin-top:6px">${rk.name} · ${fmt(c.s.xp)} XP · ${c.s.tw} workouts</div>
    <p>wants to compete with you! ⚔️</p></div>
    <div class="row" style="justify-content:center"><button class="btn" onclick="addRival()">⚔️ Add as rival</button><button class="btn ghost" onclick="closeModal()">Not now</button></div>`);
  window.__card = c;
}
function addRival() {
  const c = window.__card; if (!c) return;
  (S.rivals ||= []).push({id: c.id, n: c.n, u: c.u, p: c.p, s: c.s, added: Date.now()});
  save(); checkTasks(); closeModal(); h2hWith = c.id; go('compete');
  toast(`${c.n} added! Share your card back so they can see you too.`, 'good', 4500);
}
function removeRival(id) { const r = S.rivals.find(x => x.id === id); if (!r || !confirm(`Remove ${r.n} from your rivals?`)) return; S.rivals = S.rivals.filter(x => x.id !== id); save(); render(); }
function pasteRival() { const v = document.getElementById('rivalIn').value; if (!v.trim()) return toast('Paste a friend\'s link first', 'bad'); receiveRival(v); }
function checkHashForRival() {
  const m = location.hash.match(/rival=([A-Za-z0-9_-]+)/); if (!m) return;
  history.replaceState(null, '', location.pathname + location.search);
  if (currentAcc) receiveRival(m[0]); else { pendingRival = m[0]; toast('Sign in or create an account to add this rival ⚔️', '', 4000); }
}
window.addEventListener('hashchange', checkHashForRival);

const BATTLES = [['wxp', '⭐ XP earned', ''], ['ww', '🏋️ Workouts', ''], ['wv', '📦 Volume lifted', ' kg'], ['wc', '🏃 Cardio', ' min'], ['wp', '🏆 PRs', '']];
function viewCompete() {
  const cs = competitors(), me = cs.find(c => c.me), others = cs.filter(c => !c.me);
  if (!others.some(o => o.id === h2hWith)) h2hWith = others[0]?.id || null;
  const opp = others.find(o => o.id === h2hWith);
  const wk = weekRange(0);
  return `<h2>⚔️ Compete</h2>
  <div class="card" style="margin-bottom:14px"><div class="row" style="justify-content:space-between">
      <div class="row" style="flex-wrap:nowrap">${avatar(currentAcc, 54)}<div><b style="font-size:18px">${esc(currentAcc.display)}</b>
        <div style="color:${rankInfo(S.xp).color};font-weight:700">${rankInfo(S.xp).name} · ${fmt(S.xp)} XP</div>
        <div class="muted small">This week: ${me.s.wxp} XP · ${me.s.ww} workouts · ${fmt(me.s.wv)} kg · ${me.s.wc} min cardio</div></div></div>
      <button class="btn" onclick="shareStats()">📤 Share my stats</button></div>
    <div class="row" style="margin-top:12px"><input id="rivalIn" placeholder="Paste a friend's battle card link here" style="flex:1;min-width:180px" onkeydown="if(event.key==='Enter')pasteRival()"><button class="btn ghost" onclick="pasteRival()">⚔️ Add rival</button></div>
    <p class="muted small" style="margin-bottom:0">How it works: share your link with friends. When they open it, you appear on their board, and they send theirs back. Share again any time to update your stats. Everyone on this device competes automatically.</p></div>
  ${others.length ? `
  <div class="card" style="margin-bottom:14px"><h3>🏆 This week's battles <span class="small" style="text-transform:none">${niceDate(wk[0])} – ${niceDate(wk[6])}</span></h3>
    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(230px,1fr))">${BATTLES.map(([k, label, u]) => {
      const rows = cs.map(c => ({c, v: isThisWeek(c.s) ? c.s[k] || 0 : 0, stale: !isThisWeek(c.s)})).sort((x, y) => y.v - x.v);
      return `<div class="res" style="margin:0"><b>${label}</b>${rows.slice(0, 5).map((r, i) => `<div class="row" style="flex-wrap:nowrap;margin-top:6px;${r.c.me ? 'font-weight:700' : ''}">
        <span style="width:22px">${r.v > 0 ? ['🥇', '🥈', '🥉'][i] || i + 1 : '·'}</span>${avatar(r.c.a, 24)}<span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${r.c.me ? 'You' : esc(r.c.a.display)}${r.stale ? ' <span class="muted small" title="Hasn\'t shared stats this week">💤</span>' : ''}</span><b>${fmt(r.v)}${u}</b></div>`).join('')}</div>`; }).join('')}</div>
    <p class="muted small">💤 = a friend who hasn't sent updated stats this week. Ask them to share again!</p></div>
  <div class="card" style="margin-bottom:14px"><h3>⚔️ Head-to-head</h3>
    <select onchange="h2hWith=this.value;render()">${others.map(o => `<option value="${o.id}" ${o.id === h2hWith ? 'selected' : ''}>${esc(o.a.display)} (@${esc(o.a.username)})</option>`).join('')}</select>
    ${opp ? h2hTable(me, opp) : ''}</div>`
  : `<div class="card" style="margin-bottom:14px;text-align:center"><div style="font-size:40px">⚔️</div><b>No rivals yet</b><p class="muted small">Tap <b>📤 Share my stats</b> and send the link to your gym friends. When they share theirs back, you'll battle every week for XP, workouts, volume, cardio and PRs.</p></div>`}
  ${boardCard()}
  ${(S.rivals || []).length ? `<div class="card" style="margin-top:14px"><h3>👥 Your rivals</h3>${S.rivals.map(r => `<div class="list-item"><div class="row" style="flex-wrap:nowrap">${avatar({display: r.n, username: r.u, photo: r.p}, 34)}<div><b>${esc(r.n)}</b><div class="small muted">@${esc(r.u)} · stats updated ${ago(r.s.t)}${isThisWeek(r.s) ? '' : ' · 💤 not this week'}</div></div></div>
    <button class="x" title="Remove rival" onclick="removeRival('${r.id}')">✕</button></div>`).join('')}
    <p class="muted small">Friends' stats only change when they send you a new link. Stats come from their own phones, so this is for friendly competition.</p></div>` : ''}`;
}
function h2hTable(me, opp) {
  const a = me.s, b = opp.s, wkA = isThisWeek(a), wkB = isThisWeek(b);
  const rows = [['⭐ Total XP', a.xp, b.xp, ''], ['🏋️ Total workouts', a.tw, b.tw, ''], ['🔥 Current streak', a.st, b.st, ' days'], ['🎖️ Achievements', a.ach, b.ach, ''],
    ['📅 XP this week', wkA ? a.wxp : 0, wkB ? b.wxp : 0, ''], ['🏋️ Workouts this week', wkA ? a.ww : 0, wkB ? b.ww : 0, ''],
    ['📦 Volume this week', wkA ? a.wv : 0, wkB ? b.wv : 0, ' kg'], ['🏃 Cardio this week', wkA ? a.wc : 0, wkB ? b.wc : 0, ' min'],
    ...BIG4.filter(n => a.l?.[n] || b.l?.[n]).map(n => [`💪 ${n} (est. 1RM)`, a.l?.[n] || 0, b.l?.[n] || 0, ' kg'])];
  let wa = 0, wb = 0; rows.forEach(r => { if (r[1] > r[2]) wa++; else if (r[2] > r[1]) wb++; });
  const verdict = wa > wb ? `🏆 You're winning <b>${wa}–${wb}</b>!` : wb > wa ? `${esc(opp.a.display)} leads <b>${wb}–${wa}</b>. Time to train! 💪` : `It's a tie <b>${wa}–${wb}</b> ⚔️`;
  return `<div class="row" style="justify-content:space-around;margin:14px 0;text-align:center;flex-wrap:nowrap">
      <div>${avatar(me.a, 56)}<div><b>You</b></div></div><div class="big" style="color:var(--accent)">VS</div><div>${avatar(opp.a, 56)}<div><b>${esc(opp.a.display)}</b></div></div></div>
    <div class="res" style="text-align:center">${verdict}</div>
    <table><tr><th></th><th>You</th><th>${esc(opp.a.display)}</th></tr>${rows.map(([l, x, y, u]) => `<tr><td>${l}</td>
      <td class="${x > y ? 'up' : ''}">${fmt(x)}${u}${x > y ? ' 👑' : ''}</td><td class="${y > x ? 'up' : ''}">${fmt(y)}${u}${y > x ? ' 👑' : ''}</td></tr>`).join('')}</table>
    ${opp.rival ? `<p class="muted small">${esc(opp.a.display)}'s stats were updated ${ago(opp.s.t)}.</p>` : ''}`;
}
