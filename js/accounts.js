'use strict';
/* ================= ACCOUNTS & LOGIN ================= */
// Accounts live on this device. Each account's data is stored under its own key,
// so every person has separate workouts, diet, XP, rank and achievements.
const ACC_KEY = 'ironlog-accounts', SESSION_KEY = 'ironlog-session';
const dataKey = id => 'ironlog-v1:' + id;
let currentAcc = null, authMode = 'login', authPrefill = '';
const getAccounts = () => { try { return JSON.parse(localStorage.getItem(ACC_KEY)) || []; } catch (e) { return []; } };
const setAccounts = a => localStorage.setItem(ACC_KEY, JSON.stringify(a));
function setSession(id, remember) {
  localStorage.removeItem(SESSION_KEY); sessionStorage.removeItem(SESSION_KEY);
  if (id) (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, id);
}
const getSession = () => sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY);
async function hashPw(pw, salt, algo) {
  const data = new TextEncoder().encode(salt + ':' + pw);
  const canSha = !!(window.crypto && crypto.subtle);
  if ((algo || (canSha ? 'sha256' : 'fnv')) === 'sha256') {
    if (!canSha) return null;
    let buf = data; for (let i = 0; i < 1000; i++) buf = new Uint8Array(await crypto.subtle.digest('SHA-256', buf));
    return {algo: 'sha256', hash: [...buf].map(b => b.toString(16).padStart(2, '0')).join('')};
  }
  let h = 0x811c9dc5; for (let r = 0; r < 2000; r++) for (const b of data) { h ^= b; h = Math.imul(h, 16777619) >>> 0; }
  return {algo: 'fnv', hash: h.toString(16)};
}
let signupPhoto = null;
// Center-crop any picked image to a small square JPEG so it fits comfortably in storage
function resizePhoto(file, size = 192) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\//.test(file.type)) return reject(new Error('Please choose an image file'));
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const s = Math.min(img.width, img.height), c = document.createElement('canvas'); c.width = c.height = size;
      c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
      URL.revokeObjectURL(url); resolve(c.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Couldn\'t read that image. Try another photo.')); };
    img.src = url;
  });
}
async function pickSignupPhoto(file) {
  try { signupPhoto = await resizePhoto(file); const p = document.getElementById('sPhotoPrev'); if (p) p.innerHTML = `<img src="${signupPhoto}" alt="">`; authErr(''); }
  catch (e) { authErr(e.message); }
}
async function changePhoto(file) {
  try {
    currentAcc.photo = await resizePhoto(file);
    setAccounts(getAccounts().map(a => a.id === currentAcc.id ? currentAcc : a));
    render(); toast('Profile picture updated', 'good');
  } catch (e) { toast(e.message, 'bad'); }
}
/* ---------- live camera for profile pictures ---------- */
let camStream = null, camFacing = 'user', camTarget = 'signup';
async function openCamera(target) {
  camTarget = target;
  if (!navigator.mediaDevices?.getUserMedia) return toast('The camera isn\'t available in this browser. Use "Upload photo" instead.', 'bad', 4000);
  modal(`<h2>📸 Take your photo</h2>
    <div class="cam"><video id="camV" autoplay playsinline muted></video><div class="cam-ring"></div></div>
    <div id="camMsg" class="muted small" style="margin:10px 0">Starting camera… If your browser asks, tap <b>Allow</b>.</div>
    <div class="row"><button class="btn" id="camShot" onclick="snapPhoto()" disabled>📸 Capture</button>
      <button class="btn ghost" onclick="flipCamera()">🔄 Switch camera</button><button class="btn ghost" onclick="closeModal()">Cancel</button></div>`);
  await startCam();
}
async function startCam() {
  stopCamera();
  const msg = document.getElementById('camMsg'), shot = document.getElementById('camShot');
  try {
    camStream = await navigator.mediaDevices.getUserMedia({video: {facingMode: camFacing, width: {ideal: 720}, height: {ideal: 720}}, audio: false});
    const v = document.getElementById('camV');
    if (!v) { stopCamera(); return; } // modal was closed while waiting for permission
    v.srcObject = camStream; v.style.transform = camFacing === 'user' ? 'scaleX(-1)' : '';
    await v.play().catch(() => {});
    if (msg) { msg.className = 'muted small'; msg.textContent = 'Center your face in the circle, then tap Capture.'; }
    if (shot) shot.disabled = false;
  } catch (e) {
    if (shot) shot.disabled = true;
    const text = e.name === 'NotAllowedError' || e.name === 'SecurityError'
      ? 'Camera access is blocked. Click the 🔒 (or camera) icon at the left of the address bar, set Camera to "Allow", then tap 🔄 Switch camera or reopen this window. On a phone, also check that your browser has camera permission in the phone\'s Settings.'
      : e.name === 'NotFoundError' || e.name === 'OverconstrainedError' ? 'No camera was found on this device. Use "Upload photo" instead.'
      : e.name === 'NotReadableError' ? 'Your camera is being used by another app (like Zoom or WhatsApp). Close it and try again.'
      : 'Couldn\'t start the camera (' + e.name + '). Use "Upload photo" instead.';
    if (msg) { msg.className = 'warn small'; msg.textContent = text; }
  }
}
function flipCamera() { camFacing = camFacing === 'user' ? 'environment' : 'user'; startCam(); }
function stopCamera() { if (camStream) { camStream.getTracks().forEach(t => t.stop()); camStream = null; } }
function snapPhoto() {
  const v = document.getElementById('camV'); if (!v || !v.videoWidth) return;
  const size = 192, s = Math.min(v.videoWidth, v.videoHeight), c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d');
  if (camFacing === 'user') { x.translate(size, 0); x.scale(-1, 1); } // save the selfie the way it looked on screen
  x.drawImage(v, (v.videoWidth - s) / 2, (v.videoHeight - s) / 2, s, s, 0, 0, size, size);
  const url = c.toDataURL('image/jpeg', 0.82);
  closeModal();
  if (camTarget === 'signup') {
    signupPhoto = url; const p = document.getElementById('sPhotoPrev'); if (p) p.innerHTML = `<img src="${url}" alt="">`; authErr('');
    toast('Looking good! 📸', 'good');
  } else if (currentAcc) {
    currentAcc.photo = url; setAccounts(getAccounts().map(a => a.id === currentAcc.id ? currentAcc : a));
    render(); toast('Profile picture updated', 'good');
  }
}
function avatar(a, size = 32) {
  if (a.photo) return `<img class="av" src="${a.photo}" alt="" style="width:${size}px;height:${size}px;object-fit:cover">`;
  let h = 0; for (const ch of a.username) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return `<span class="av" style="width:${size}px;height:${size}px;font-size:${size * 0.45}px;background:hsl(${h % 360} 60% 42%)">${esc((a.display || a.username)[0].toUpperCase())}</span>`;
}
function legacyInfo() {
  try { const d = JSON.parse(localStorage.getItem(LEGACY_KEY)); if (!d) return null;
    return `${d.workouts?.length || 0} workouts, ${fmt(d.xp || 0)} XP`; } catch (e) { return null; }
}
function authErr(m) { const el = document.getElementById('aMsg'); if (el) el.innerHTML = m ? `<div class="warn small" style="margin-top:12px">${esc(m)}</div>` : ''; }
function renderLogin() {
  document.getElementById('nav').innerHTML = ''; document.getElementById('userChip').innerHTML = '';
  const accs = getAccounts(), legacy = legacyInfo();
  if (!accs.length) authMode = 'signup';
  const f = (id, label, attrs = '') => `<label class="fld" style="margin-top:10px"><span>${label}</span><input id="${id}" ${attrs}></label>`;
  document.getElementById('main').innerHTML = `<div class="auth">
    <div style="text-align:center;margin-bottom:18px"><img src="icons/icon-192.png" alt="" width="72" height="72" style="border-radius:18px" onerror="this.remove()">
      <div class="logo" style="font-size:30px;margin-top:8px">IRON<span>LOG</span></div><div class="muted">Your gym, diet & progress tracker</div></div>
    ${accs.length ? `<div class="card" style="margin-bottom:14px"><h3>Who's training?</h3><div class="accs">${accs.map(a => `<div class="acc" onclick="pickAcc('${a.id}')">${avatar(a, 48)}<b>${esc(a.display)}</b><span class="muted small">@${esc(a.username)}</span></div>`).join('')}</div></div>` : ''}
    <div class="card">
      <div class="seg">${accs.length ? `<button class="${authMode === 'login' ? 'on' : ''}" onclick="authMode='login';render()">Sign in</button>` : ''}<button class="${authMode === 'signup' ? 'on' : ''}" onclick="authMode='signup';render()">Create account</button></div>
      ${authMode === 'login' ? `
        ${f('aUser', 'Username', `autocomplete="username" autocapitalize="none" spellcheck="false" value="${esc(authPrefill)}"`)}
        ${f('aPass', 'Password', 'type="password" autocomplete="current-password" onkeydown="if(event.key===\'Enter\')doLogin()"')}
        <label class="row small muted" style="margin-top:12px;gap:6px"><input type="checkbox" id="aRem" checked> Keep me signed in on this device</label>
        <button class="btn" style="width:100%;margin-top:14px" onclick="doLogin()">Sign in</button>`
      : `
        <div style="text-align:center;margin-top:12px"><label class="photo-pick" title="Add a profile picture">
          <div id="sPhotoPrev">${signupPhoto ? `<img src="${signupPhoto}" alt="">` : '<span style="font-size:30px">📷</span><span class="small">Add photo</span>'}</div>
          <input type="file" accept="image/*" style="display:none" onchange="pickSignupPhoto(this.files[0])"></label>
          <div class="row" style="justify-content:center;margin-top:8px"><button type="button" class="btn sm" onclick="openCamera('signup')">📸 Use camera</button>
            <label class="btn sm ghost">🖼️ Upload photo<input type="file" accept="image/*" style="display:none" onchange="pickSignupPhoto(this.files[0])"></label></div>
          <div class="muted small" style="margin-top:6px">Profile picture <b>(required)</b></div></div>
        ${f('sName', 'Your name', 'maxlength="30" placeholder="What should we call you?"')}
        ${f('sUser', 'Username (your ID)', 'autocapitalize="none" spellcheck="false" autocomplete="username" maxlength="20" placeholder="3–20 letters, numbers or _"')}
        ${f('sPass', 'Password', 'type="password" autocomplete="new-password" placeholder="At least 4 characters"')}
        ${f('sPass2', 'Confirm password', 'type="password" autocomplete="new-password" onkeydown="if(event.key===\'Enter\')doSignup()"')}
        ${legacy ? `<label class="row small" style="margin-top:12px;gap:8px;align-items:flex-start;flex-wrap:nowrap"><input type="checkbox" id="sLegacy" checked><span>Move the progress already on this device into this account <span class="muted">(${legacy})</span></span></label>` : ''}
        <button class="btn" style="width:100%;margin-top:14px" onclick="doSignup()">Create account</button>`}
      <div id="aMsg"></div>
    </div>
    <p class="muted small" style="text-align:center;margin-top:14px">Every account has its own workouts, diet, XP and rank.<br>Accounts are saved on this device only.</p></div>`;
  setTimeout(() => document.getElementById(authMode === 'login' ? (authPrefill ? 'aPass' : 'aUser') : 'sName')?.focus(), 0);
}
function pickAcc(id) { const a = getAccounts().find(x => x.id === id); if (!a) return; authMode = 'login'; authPrefill = a.username; render(); }
async function doSignup() {
  const g = id => document.getElementById(id);
  const name = g('sName').value.trim(), user = g('sUser').value.trim().toLowerCase(), pw = g('sPass').value, pw2 = g('sPass2').value;
  if (!signupPhoto) return authErr('Add a profile picture. Tap the 📷 circle at the top.');
  if (!name) return authErr('Enter your name');
  if (!/^[a-z0-9_]{3,20}$/.test(user)) return authErr('Username must be 3–20 characters: letters, numbers or _');
  if (getAccounts().some(a => a.username === user)) return authErr('That username is already taken on this device');
  if (pw.length < 4) return authErr('Password must be at least 4 characters');
  if (pw !== pw2) return authErr('The passwords don\'t match');
  const salt = uid() + uid() + uid(), h = await hashPw(pw, salt);
  const acc = {id: uid() + uid(), username: user, display: name, salt, hash: h.hash, algo: h.algo, created: Date.now(), photo: signupPhoto};
  signupPhoto = null;
  const legacyRaw = localStorage.getItem(LEGACY_KEY);
  if (legacyRaw && g('sLegacy')?.checked) localStorage.setItem(dataKey(acc.id), legacyRaw);
  setAccounts([...getAccounts(), acc]);
  if (legacyRaw && g('sLegacy')?.checked) localStorage.removeItem(LEGACY_KEY); // only after the copy and account are saved
  setSession(acc.id, true); startApp(acc); toast(`Welcome, ${name}! 💪`, 'good', 3500);
}
async function doLogin() {
  const g = id => document.getElementById(id), user = g('aUser').value.trim().toLowerCase(), pw = g('aPass').value;
  const acc = getAccounts().find(a => a.username === user);
  if (!acc) return authErr('No account with that username on this device');
  const h = await hashPw(pw, acc.salt, acc.algo);
  if (!h) return authErr('This browser can\'t check passwords here. Open the app from its web link instead.');
  if (h.hash !== acc.hash) { g('aPass').value = ''; return authErr('Wrong password'); }
  setSession(acc.id, g('aRem').checked); startApp(acc); toast(`Welcome back, ${acc.display}! 💪`, 'good');
}
function startApp(acc) {
  currentAcc = acc; KEY = dataKey(acc.id); S = load();
  if (!S.profile.name) S.profile.name = acc.display;
  save();
  tab = S.profile.height ? 'home' : 'plan'; dietDate = today(); progEx = null; tplEdit = null; authPrefill = '';
  cardioForm = {type: 'Running', inten: 'moderate'};
  checkTasks(); render(); window.scrollTo(0, 0); requestPersist();
  if (pendingRival) { const c = pendingRival; pendingRival = null; setTimeout(() => receiveRival(c), 400); }
}
function logout() {
  stopRest(); closeModal(); setSession(null);
  currentAcc = null; KEY = null; S = defaults(); authMode = 'login'; authPrefill = '';
  render(); window.scrollTo(0, 0);
}
function initAuth() {
  const id = getSession(), acc = id && getAccounts().find(a => a.id === id);
  if (acc) startApp(acc); else { authMode = getAccounts().length ? 'login' : 'signup'; render(); }
}
function userMenu() {
  const r = rankInfo(S.xp);
  modal(`<div style="text-align:center">${avatar(currentAcc, 64)}<h2 style="margin:10px 0 2px">${esc(currentAcc.display)}</h2>
    <div class="muted">@${esc(currentAcc.username)}</div><div style="color:${r.color};font-weight:800;margin-top:6px">${r.name} · ${fmt(S.xp)} XP</div></div>
    <div class="row" style="justify-content:center;margin-top:16px"><button class="btn ghost" onclick="closeModal();go('settings')">⚙️ Account settings</button>
    <button class="btn ghost" onclick="logout()">⇄ Switch account</button><button class="btn" onclick="logout()">Log out</button></div>`);
}
function changePwModal() {
  modal(`<h2>Change password</h2>
    <label class="fld"><span>Current password</span><input id="cpOld" type="password" autocomplete="current-password"></label>
    <label class="fld" style="margin-top:10px"><span>New password</span><input id="cpNew" type="password" autocomplete="new-password"></label>
    <label class="fld" style="margin-top:10px"><span>Confirm new password</span><input id="cpNew2" type="password" autocomplete="new-password"></label>
    <div id="aMsg"></div><div class="row" style="margin-top:14px"><button class="btn" onclick="doChangePw()">Save</button><button class="btn ghost" onclick="closeModal()">Cancel</button></div>`);
}
async function doChangePw() {
  const g = id => document.getElementById(id), old = await hashPw(g('cpOld').value, currentAcc.salt, currentAcc.algo);
  if (!old || old.hash !== currentAcc.hash) return authErr('Current password is wrong');
  if (g('cpNew').value.length < 4) return authErr('New password must be at least 4 characters');
  if (g('cpNew').value !== g('cpNew2').value) return authErr('The new passwords don\'t match');
  const salt = uid() + uid() + uid(), h = await hashPw(g('cpNew').value, salt);
  Object.assign(currentAcc, {salt, hash: h.hash, algo: h.algo});
  setAccounts(getAccounts().map(a => a.id === currentAcc.id ? currentAcc : a));
  closeModal(); toast('Password changed', 'good');
}
function renameModal() {
  modal(`<h2>Change name</h2><label class="fld"><span>Your name</span><input id="rnName" maxlength="30" value="${esc(currentAcc.display)}"></label>
    <div class="row" style="margin-top:14px"><button class="btn" onclick="doRename()">Save</button><button class="btn ghost" onclick="closeModal()">Cancel</button></div>`);
}
function doRename() {
  const n = document.getElementById('rnName').value.trim(); if (!n) return;
  currentAcc.display = n; S.profile.name = n; save();
  setAccounts(getAccounts().map(a => a.id === currentAcc.id ? currentAcc : a)); closeModal(); render();
}
function deleteAccount() {
  const typed = prompt(`This permanently deletes @${currentAcc.username} and ALL of its progress on this device.\nType your username to confirm:`);
  if (typed == null) return;
  if (typed.trim().toLowerCase() !== currentAcc.username) return toast('Username didn\'t match. Nothing was deleted.', 'bad');
  localStorage.removeItem(dataKey(currentAcc.id));
  setAccounts(getAccounts().filter(a => a.id !== currentAcc.id));
  logout(); toast('Account deleted');
}
function boardCard() {
  const cs = competitors().sort((x, y) => y.s.xp - x.s.xp);
  if (cs.length < 2) return `<div class="card" style="margin-top:14px"><h3>🏆 Leaderboard</h3><p class="muted small">No one to compete with yet. Add friends in the <a href="#" style="color:var(--blue)" onclick="go('compete');return false">⚔️ Compete</a> tab by sharing your stats link, or let family create accounts on this device.</p></div>`;
  return `<div class="card" style="margin-top:14px"><h3>🏆 Overall leaderboard <span class="small" style="text-transform:none">by total XP</span></h3>
    ${cs.map((c, i) => { const rk = rankInfo(c.s.xp);
      return `<div class="list-item" style="${c.me ? 'background:var(--panel2);border-radius:10px;padding:9px 8px' : ''}"><div class="row" style="flex-wrap:nowrap"><b style="width:28px;text-align:center">${['🥇', '🥈', '🥉'][i] || i + 1}</b>${avatar(c.a, 34)}
        <div><b>${esc(c.a.display)}</b>${c.me ? ' <span class="tag">you</span>' : c.rival ? ' <span class="tag">friend</span>' : ''}<div class="small muted">@${esc(c.a.username)} · ${c.s.tw} workouts${c.rival ? ' · updated ' + ago(c.s.t) : ''}</div></div></div>
        <div style="text-align:right"><b style="color:${rk.color}">${rk.name}</b><div class="small muted">${fmt(c.s.xp)} XP</div></div></div>`; }).join('')}</div>`;
}
