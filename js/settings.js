'use strict';
/* ================= SETTINGS ================= */
function viewSettings() {
  const P = S.profile;
  const f = (k, l, step = 1) => `<label class="row" style="justify-content:space-between;margin-bottom:8px"><span>${l}</span><input type="number" step="${step}" value="${P[k]}" onchange="S.profile['${k}']=+this.value||0;save()"></label>`;
  return `<h2>Settings</h2>
  <div class="grid">
    <div class="card"><h3>Profile & goals</h3>
      <label class="row" style="justify-content:space-between;margin-bottom:8px"><span>Your name</span><input value="${esc(P.name)}" onchange="S.profile.name=this.value.trim();save()" style="width:160px"></label>
      ${f('cal', 'Daily calories (kcal)', 50)}${f('protein', 'Protein (g)')}${f('carbs', 'Carbs (g)')}${f('fat', 'Fat (g)')}${f('water', 'Water (ml)', 250)}${f('cardioGoal', 'Daily cardio goal (min)', 5)}
      <p class="muted small">Tip: use the <a href="#" style="color:var(--blue)" onclick="go('plan');return false">🎯 Plan</a> tab to calculate these from your height, weight and goal. You can still fine-tune them here.</p></div>
    <div class="card"><h3>🎨 Appearance</h3>${themePicker()}
      <p class="muted small">Automatic follows your phone or computer's light/dark setting. If you've turned on "Reduce transparency" in your device's accessibility settings, IronLog uses solid panels instead of glass.</p></div>
    <div class="card"><h3>📱 Your data (stored on this device)</h3>
      <div class="tip small">🔒 Your workouts, diet, cardio, measurements, photos and password are saved <b>only on this device</b>, in this browser. Nothing is uploaded to any server. The website link only delivers the app itself.</div>
      <div id="storageInfo" class="small" style="margin:10px 0">Checking storage…</div>
      <p class="muted small">⚠️ Clearing this browser's site data or "browsing history & cookies", or uninstalling the browser, deletes your data. Export a backup now and then, and keep the file somewhere safe (Google Drive, email to yourself, etc.).</p>
      <div class="row"><button class="btn ghost" onclick="exportData()">⬇ Export backup</button>
        <label class="btn ghost">⬆ Import backup<input type="file" accept=".json" style="display:none" onchange="importData(this.files[0])"></label></div>
      <hr style="border-color:var(--line);margin:16px 0"><button class="btn danger" onclick="resetAll()">Reset all my progress</button></div>
    <div class="card"><h3>👤 Account</h3>
      <div class="row">${avatar(currentAcc, 44)}<div><b>${esc(currentAcc.display)}</b><div class="muted small">@${esc(currentAcc.username)} · joined ${new Date(currentAcc.created).toLocaleDateString(undefined, {day: 'numeric', month: 'short', year: 'numeric'})}</div></div></div>
      <div class="row" style="margin-top:12px"><button class="btn ghost" onclick="logout()">Log out</button><button class="btn ghost" onclick="changePwModal()">Change password</button><button class="btn ghost" onclick="renameModal()">Change name</button>
        <button class="btn ghost" onclick="openCamera('change')">📸 Take new photo</button>
        <label class="btn ghost">🖼️ Upload photo<input type="file" accept="image/*" style="display:none" onchange="changePhoto(this.files[0])"></label></div>
      <p class="muted small">Accounts are stored on this device. Each person's workouts, diet, XP and rank are kept separate.</p>
      <hr style="border-color:var(--line);margin:16px 0"><button class="btn danger" onclick="deleteAccount()">Delete my account</button></div>
  </div>
  <p class="muted small" style="text-align:center;margin-top:18px">IronLog v${APP_VERSION} · data format v${SCHEMA_VERSION} · 🔒 private by design: your data never leaves this device</p>`;
}
function exportData() {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 2)], {type: 'application/json'}));
  a.download = `ironlog-backup-${today()}.json`; a.click();
  S.lastExport = Date.now(); save();
}
function importData(file) {
  if (!file) return; const rd = new FileReader();
  rd.onload = () => { try { const d = JSON.parse(rd.result); if (!d.workouts) throw 0; S = merge(d); save(); render(); toast('Backup restored', 'good'); } catch (e) { toast('That file is not a valid backup', 'bad'); } };
  rd.readAsText(file);
}
function resetAll() { if (confirm('Delete ALL data? This cannot be undone.') && confirm('Really sure?')) { S = defaults(); save(); render(); } }
