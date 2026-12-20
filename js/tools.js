'use strict';
/* ================= CALCULATORS ================= */
const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
const PLATE_COL = {25: '#e5534b', 20: '#58a6ff', 15: '#e3b341', 10: '#3fb950', 5: '#e6edf3', 2.5: '#8b949e', 1.25: '#c77dff'};
function openTools() {
  modal(`<h2>🧮 Gym calculators</h2>
  <div class="res"><b>Plate calculator</b> <span class="muted small">what to load on each side</span>
    <div class="row" style="margin-top:8px"><label class="row small muted" style="gap:4px">Target <input id="plT" type="number" step="2.5" min="0" value="60" oninput="calcTools()" style="width:80px"> kg</label>
      <label class="row small muted" style="gap:4px">Bar <select id="plB" onchange="calcTools()"><option value="20">20 kg (Olympic)</option><option value="15">15 kg (women's)</option><option value="10">10 kg (EZ / short)</option><option value="0">No bar (dumbbell / machine)</option></select></label></div>
    <div id="plOut" style="margin-top:10px"></div></div>
  <div class="res"><b>One-rep max (1RM) calculator</b>
    <div class="row" style="margin-top:8px"><label class="row small muted" style="gap:4px">Weight <input id="rmW" type="number" step="0.5" min="0" value="60" oninput="calcTools()" style="width:80px"> kg</label>
      <label class="row small muted" style="gap:4px">× Reps <input id="rmR" type="number" min="1" value="8" oninput="calcTools()" style="width:64px"></label></div>
    <div id="rmOut" style="margin-top:10px"></div></div>
  <button class="btn" onclick="closeModal()">Close</button>`);
  calcTools();
}
function calcTools() {
  const g = id => document.getElementById(id); if (!g('plT')) return;
  const T = +g('plT').value || 0, B = +g('plB').value; let side = (T - B) / 2; const out = [];
  if (T < B) g('plOut').innerHTML = '<span class="muted small">That\'s lighter than the bar.</span>';
  else {
    for (const p of PLATES) while (side >= p - 1e-9) { out.push(p); side -= p; }
    g('plOut').innerHTML = `<div class="small muted">Each side:</div><div class="row" style="gap:4px;margin-top:4px;align-items:center">${out.length ? out.map(p => `<span class="plate" style="background:${PLATE_COL[p]};height:${22 + p * 1.6}px">${p}</span>`).join('') : '<span class="muted small">Just the bar</span>'}</div>
      ${side > 0.001 ? `<div class="small down" style="margin-top:6px">Can't make exactly ${T} kg with standard plates. Closest: ${r1(T - side * 2)} kg.</div>` : ''}`;
  }
  const w = +g('rmW').value || 0, r = +g('rmR').value || 0;
  if (!(w > 0 && r > 0)) { g('rmOut').innerHTML = ''; return; }
  const one = r === 1 ? w : e1rm(w, r);
  g('rmOut').innerHTML = `<div>Estimated 1RM: <b style="font-size:20px">${r1(one)} kg</b></div>
    <table style="margin-top:6px"><tr><th>% of 1RM</th><th>Weight</th><th>≈ Reps</th><th>Good for</th></tr>
    ${[[95, 2, 'Strength'], [90, 4, 'Strength'], [85, 6, 'Strength'], [80, 8, 'Muscle'], [75, 10, 'Muscle'], [70, 12, 'Muscle'], [65, 15, 'Endurance'], [60, 18, 'Endurance']].map(([p, rr, gf]) =>
      `<tr><td>${p}%</td><td><b>${Math.round(one * p / 100 / 2.5) * 2.5} kg</b></td><td>${rr}</td><td class="muted small">${gf}</td></tr>`).join('')}</table>`;
}
function elapsedStr(start) {
  const s = Math.max(0, Math.floor((Date.now() - start) / 1000)), h = Math.floor(s / 3600);
  return (h ? h + ':' + String(Math.floor(s % 3600 / 60)).padStart(2, '0') : Math.floor(s / 60)) + ':' + String(s % 60).padStart(2, '0');
}
