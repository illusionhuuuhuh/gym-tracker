'use strict';
/* ================= UI HELPERS ================= */
function toast(msg, type = '', ms = 2600) {
  const el = document.createElement('div'); el.className = 'toast ' + type; el.textContent = msg;
  document.getElementById('toasts')?.appendChild(el); setTimeout(() => el.remove(), ms);
}
let modalReturnFocus = null;
function modal(html) {
  modalReturnFocus = document.activeElement;
  document.getElementById('modalRoot').innerHTML = `<div class="modal" onclick="if(event.target===this)closeModal()"><div class="card" role="dialog" aria-modal="true" tabindex="-1">${html}</div></div>`;
  enhanceA11y(document.getElementById('modalRoot'));
  const box = document.querySelector('#modalRoot .card');
  (box.querySelector('input,select,textarea,button') || box).focus({preventScroll: true});
}
function closeModal() {
  stopCamera();
  const root = document.getElementById('modalRoot'), wasOpen = !!root.innerHTML;
  root.innerHTML = '';
  if (wasOpen && modalReturnFocus?.isConnected) modalReturnFocus.focus({preventScroll: true});
}
// Accessibility pass after each render: give icon-only buttons a spoken name, and make clickable
// non-button elements (chips, cards) reachable and usable with the keyboard.
function enhanceA11y(root) {
  root.querySelectorAll('button[title]:not([aria-label])').forEach(b => b.setAttribute('aria-label', b.title));
  root.querySelectorAll('[onclick]:not(button):not(a):not(input):not(label):not(.modal)').forEach(el => {
    if (!el.hasAttribute('role')) el.setAttribute('role', 'button');
    if (!el.hasAttribute('tabindex')) el.tabIndex = 0;
  });
}
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && document.getElementById('modalRoot').innerHTML) { closeModal(); return; }
  const t = e.target;
  if ((e.key === 'Enter' || e.key === ' ') && t.getAttribute?.('role') === 'button' && t.tagName !== 'BUTTON') { e.preventDefault(); t.click(); }
});
// Crash safety: if a screen fails to draw, show a friendly recovery panel instead of a blank page.
// Saved data is never touched by this.
let lastErrToast = 0;
function logAppError(err) {
  console.error('[IronLog]', err);
  if (Date.now() - lastErrToast > 5000) { lastErrToast = Date.now(); toast('Something went wrong, but your data is safe. If it keeps happening, reload the app.', 'bad', 5000); }
}
window.addEventListener('error', e => logAppError(e.error || e.message));
window.addEventListener('unhandledrejection', e => logAppError(e.reason));
function crashScreen(err) {
  return `<div class="card" style="max-width:520px;margin:30px auto;text-align:center"><div style="font-size:40px">🛠️</div><h2>This screen couldn't load</h2>
    <p class="muted">Your data is safe. Nothing has been deleted.</p>
    <div class="row" style="justify-content:center"><button class="btn" onclick="go('home')">Go to Home</button><button class="btn ghost" onclick="location.reload()">Reload app</button>
      <button class="btn ghost" onclick="exportData()">⬇ Download backup</button></div>
    <details style="margin-top:12px;text-align:left"><summary>Technical details</summary><pre class="small muted" style="white-space:pre-wrap">${esc(err && (err.stack || err.message) || err)}</pre></details></div>`;
}
function pbar(val, goal, color, overOk) {
  const pct = Math.min(100, goal ? val / goal * 100 : 0);
  return `<div class="pbar"><div style="width:${pct}%;background:${val > goal * 1.1 && color !== 'var(--blue)' && !overOk ? 'var(--bad)' : color}"></div></div>`;
}
// Progress ring (SVG). val/goal → how full; label under it; inner text in the middle.
function ring(val, goal, color, label, inner, sub = '') {
  const R = 38, C = 2 * Math.PI * R, pct = Math.max(0, Math.min(1, goal ? val / goal : 0));
  return `<div class="ring" role="img" aria-label="${esc(label)}: ${esc(inner)} (${Math.round(pct * 100)}%)"><div class="in"><svg viewBox="0 0 86 86" aria-hidden="true">
    <circle class="trk" cx="43" cy="43" r="${R}"/><circle class="val" cx="43" cy="43" r="${R}" stroke="${color}" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct)}"/></svg>
    <span>${esc(inner)}</span></div><b>${esc(label)}</b>${sub ? `<span class="muted small">${esc(sub)}</span>` : ''}</div>`;
}
function badge(xp, size = 84) {
  const r = rankInfo(xp);
  return `<div class="badge" style="color:${r.color};width:${size}px;height:${size}px;font-size:${size / 6.5}px"><span style="color:var(--text)">${r.name.toUpperCase()}</span></div>`;
}
function drawChart(id, pts, color = '#ff6b35', unit = '') {
  const c = document.getElementById(id); if (!c) return;
  const dpr = window.devicePixelRatio || 1, W = c.clientWidth, H = c.clientHeight;
  c.width = W * dpr; c.height = H * dpr; const x = c.getContext('2d'); x.scale(dpr, dpr);
  x.font = '12px system-ui'; x.fillStyle = cssVar('--muted');
  if (pts.length < 2) { x.fillText(pts.length ? 'Log one more session to see a trend line' : 'No data yet', 10, H / 2); return; }
  const pad = {l: 44, r: 14, t: 14, b: 26}, vals = pts.map(p => p.v);
  let mn = Math.min(...vals), mx = Math.max(...vals); if (mn === mx) { mn -= 1; mx += 1; }
  const rg = mx - mn; mn -= rg * 0.12; mx += rg * 0.12;
  const X = i => pad.l + i * (W - pad.l - pad.r) / (pts.length - 1);
  const Y = v => pad.t + (1 - (v - mn) / (mx - mn)) * (H - pad.t - pad.b);
  x.strokeStyle = cssVar('--line'); x.lineWidth = 1;
  for (let g = 0; g <= 4; g++) { const v = mn + (mx - mn) * g / 4, y = Y(v); x.beginPath(); x.moveTo(pad.l, y); x.lineTo(W - pad.r, y); x.stroke(); x.fillText(r1(v), 4, y + 4); }
  x.fillText(niceDate(pts[0].d), pad.l, H - 6);
  const last = niceDate(pts[pts.length - 1].d); x.fillText(last, W - pad.r - x.measureText(last).width, H - 6);
  const grad = x.createLinearGradient(0, pad.t, 0, H - pad.b); grad.addColorStop(0, color + '55'); grad.addColorStop(1, color + '00');
  x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(X(i), Y(p.v)) : x.moveTo(X(i), Y(p.v)));
  x.lineTo(X(pts.length - 1), H - pad.b); x.lineTo(X(0), H - pad.b); x.fillStyle = grad; x.fill();
  x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(X(i), Y(p.v)) : x.moveTo(X(i), Y(p.v)));
  x.strokeStyle = color; x.lineWidth = 2.5; x.stroke();
  x.fillStyle = color; pts.forEach((p, i) => { x.beginPath(); x.arc(X(i), Y(p.v), 3.5, 0, 7); x.fill(); });
}

/* ================= ICONS ================= */
// Simple line icons (24×24, stroke = currentColor). Some shapes adapted from Lucide (ISC licence).
const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  plan: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  workout: '<path d="M6.5 6.5v11M3.5 9v6M17.5 6.5v11M20.5 9v6M6.5 12h11"/>',
  cardio: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  diet: '<path d="M7 3v8a2 2 0 0 0 4 0V3M9 11v10M17 21v-9c-2 0-3-1.5-3-5s1.5-4 3-4z"/>',
  progress: '<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 5-6"/>',
  rank: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/>',
  compete: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  settings: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  auto: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18" /><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>'
};
const icon = (k, cls = 'ico') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[k] || ''}</svg>`;
const cssVar = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#888';

/* ================= THEME ================= */
// 'system' follows the phone/computer setting; stored per device (it also styles the login screen).
const THEMES = {system: 'Automatic', light: 'Light', dark: 'Dark'};
const getTheme = () => { try { return localStorage.getItem('ironlog-theme') || 'system'; } catch (e) { return 'system'; } };
function applyTheme() {
  const pref = getTheme(), mode = pref === 'system' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : pref;
  document.documentElement.dataset.theme = mode;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', mode === 'light' ? '#eef1f6' : '#06080c');
  const b = document.getElementById('themeBtn');
  if (b) { b.innerHTML = icon(pref === 'system' ? 'auto' : pref === 'light' ? 'sun' : 'moon'); b.setAttribute('aria-label', `Theme: ${THEMES[pref]} (tap to change)`); b.title = `Theme: ${THEMES[pref]}`; }
}
function setTheme(t) { try { localStorage.setItem('ironlog-theme', t); } catch (e) {} applyTheme(); if (currentAcc) render(); }
function cycleTheme() { const order = ['system', 'light', 'dark'], next = order[(order.indexOf(getTheme()) + 1) % 3]; setTheme(next); toast(`Theme: ${THEMES[next]}`); }
matchMedia('(prefers-color-scheme: light)').addEventListener?.('change', () => { if (getTheme() === 'system') { applyTheme(); if (currentAcc) render(); } });
applyTheme();

/* ================= NAV ================= */
// On phones the tab bar shows the main 4 + "More"; the rest open in a sheet. Wider screens show all.
const TABS = [['home', 'Home'], ['workout', 'Workout'], ['diet', 'Diet'], ['progress', 'Progress'], ['plan', 'Plan'], ['cardio', 'Cardio'], ['rank', 'Rank'], ['compete', 'Compete'], ['settings', 'Settings']];
const PRIMARY_TABS = ['home', 'workout', 'diet', 'progress'];
function navHtml() {
  const secOn = !PRIMARY_TABS.includes(tab);
  return TABS.map(([k, l]) => `<button class="${tab === k ? 'on' : ''} ${PRIMARY_TABS.includes(k) ? 'pri' : 'sec'}" ${tab === k ? 'aria-current="page"' : ''} onclick="go('${k}')">${icon(k)}<span>${l}</span></button>`).join('')
    + `<button class="more ${secOn ? 'on-sec' : ''}" onclick="moreSheet()" aria-haspopup="dialog">${icon('more')}<span>More</span></button>`;
}
function moreSheet() {
  modal(`<h3 style="margin:0 0 12px;font-size:20px">More</h3><div class="sheet sheet-grid">${TABS.filter(([k]) => !PRIMARY_TABS.includes(k)).map(([k, l]) => `<button class="${tab === k ? 'on' : ''}" onclick="closeModal();go('${k}')">${icon(k)}<span>${l}</span></button>`).join('')}</div>
    <div class="muted small" style="margin:16px 0 6px">APPEARANCE</div>${themePicker()}`);
}
const themePicker = () => `<div class="seg" role="group" aria-label="Theme">${Object.entries(THEMES).map(([k, l]) => `<button class="${getTheme() === k ? 'on' : ''}" aria-pressed="${getTheme() === k}" onclick="setTheme('${k}');if(document.querySelector('.sheet'))moreSheet()">${l}</button>`).join('')}</div>`;
let tab = S.profile.height ? 'home' : 'plan', dietDate = today(), progEx = null;
function go(t) { tab = t; render(); window.scrollTo(0, 0); }
const VIEWS = () => ({home: viewHome, plan: viewPlan, workout: viewWorkout, cardio: viewCardio, diet: viewDiet, progress: viewProgress, rank: viewRank, compete: viewCompete, settings: viewSettings});
function render() {
  const m = document.getElementById('main');
  try {
    if (!currentAcc) { document.getElementById('nav').hidden = true; renderLogin(); enhanceA11y(m); return; }
    document.getElementById('userChip').innerHTML = `<button class="uchip" onclick="userMenu()" title="Account: ${esc(currentAcc.display)}">${avatar(currentAcc, 28)}<span>${esc(currentAcc.display)}</span></button>`;
    const nav = document.getElementById('nav'); nav.hidden = false; nav.innerHTML = navHtml();
    document.getElementById('exlist').innerHTML = [...new Set([...EXERCISES, ...S.customEx])].map(e => `<option value="${esc(e)}">`).join('');
    m.innerHTML = (VIEWS()[tab] || viewHome)();
    if (tab === 'progress') afterProgress();
    if (tab === 'plan') updatePlan();
    if (tab === 'cardio') afterCardio();
    if (tab === 'settings') showStorageInfo();
    enhanceA11y(m); enhanceA11y(document.querySelector('header')); enhanceA11y(nav);
  } catch (err) {
    logAppError(err);
    m.innerHTML = crashScreen(err);
  }
}
// Ask the browser to keep this site's data permanently (not auto-cleared when space runs low)
async function requestPersist() {
  try { if (navigator.storage?.persist && !(await navigator.storage.persisted())) await navigator.storage.persist(); } catch (e) {}
}
async function showStorageInfo() {
  const el = document.getElementById('storageInfo'); if (!el) return;
  let used = 0; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('ironlog')) used += (k.length + (localStorage.getItem(k) || '').length) * 2; }
  let persisted = null; try { persisted = navigator.storage?.persisted ? await navigator.storage.persisted() : null; } catch (e) {}
  const kb = used / 1024, accs = getAccounts().length;
  el.innerHTML = `<div class="list-item"><span>💾 Space used by IronLog</span><b>${kb < 1024 ? r1(kb) + ' KB' : r1(kb / 1024) + ' MB'} <span class="muted small">of ~5 MB</span></b></div>
    <div class="list-item"><span>👥 Accounts on this device</span><b>${accs}</b></div>
    <div class="list-item"><span>🛡️ Protected from automatic clean-up</span><b class="${persisted ? 'up' : 'same'}">${persisted === null ? 'Not supported here' : persisted ? 'Yes ✓' : 'Not yet'}</b></div>
    ${persisted === false ? '<div class="muted small" style="margin-top:6px">Your browser decides this. Installing the app to your home screen or using it often usually turns it on. <button class="btn sm ghost" onclick="requestPersist().then(showStorageInfo)">Ask again</button></div>' : ''}
    ${kb > 4000 ? '<div class="warn small">Storage is almost full. Export a backup, then delete old accounts or use smaller photos.</div>' : ''}`;
}
