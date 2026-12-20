'use strict';
/* ================= DIET ================= */
function viewDiet() {
  const d = dietDate, list = S.meals[d] || [], tot = dayTotals(d), P = S.profile;
  const foods = [...S.customFoods, ...FOODS];
  const byMeal = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];
  return `<h2>Diet</h2>
  <div class="row" style="margin-bottom:14px"><button class="btn sm ghost" onclick="shiftDiet(-1)">◀</button><input type="date" value="${d}" onchange="dietDate=this.value||today();render()"><button class="btn sm ghost" onclick="shiftDiet(1)">▶</button>${d !== today() ? '<button class="btn sm ghost" onclick="dietDate=today();render()">Today</button>' : ''}
    <button class="btn sm ghost" style="margin-left:auto" onclick="copyPrevDay()">⧉ Copy previous day's food</button></div>
  <div class="grid">
    <div class="card"><h3>Totals</h3>
      ${[['Calories', tot.cal, P.cal, '', 'var(--accent)'], ['Protein', tot.p, P.protein, 'g', 'var(--good)'], ['Carbs', tot.c, P.carbs, 'g', 'var(--accent2)'], ['Fat', tot.f, P.fat, 'g', '#c77dff']].map(([n, v, g, u, c]) =>
        `<div class="row" style="justify-content:space-between;margin-top:8px"><span>${n}</span><span class="muted">${n === 'Calories' ? fmt(v) : r1(v)} / ${fmt(g)}${u} · <b style="color:var(--text)">${fmt(Math.max(0, g - v))}${u} left</b></span></div>${pbar(v, g, c)}`).join('')}
      ${d === today() ? `<div class="row" style="justify-content:space-between;margin-top:8px"><span>Water</span><span class="muted">${((S.water[d] || 0) / 1000).toFixed(2)} / ${P.water / 1000} L</span></div>${pbar(S.water[d] || 0, P.water, 'var(--blue)')}
        <div class="row" style="margin-top:8px"><button class="btn sm ghost" onclick="addWater(250);">+250 ml</button><button class="btn sm ghost" onclick="addWater(500)">+500 ml</button></div>` : ''}
    </div>
    <div class="card"><h3>Add food</h3>
      <div class="row" style="margin-bottom:8px"><select id="fMeal">${byMeal.map(m => `<option>${m}</option>`).join('')}</select>
        <span class="muted small">Servings</span><input id="fQty" type="number" value="1" min="0.25" step="0.25" style="width:70px"></div>
      <div class="muted small" style="margin-bottom:6px">Quick add (tap):</div>
      <div class="chips" style="margin-bottom:12px">${foods.map((f, i) => `<span class="chip" onclick="quickFood(${i})">${esc(f.name)} <span class="muted">${f.cal}</span></span>`).join('')}</div>
      <div class="muted small" style="margin-bottom:6px">Or custom (per serving):</div>
      <div class="row"><input id="fName" placeholder="Food name" style="flex:1;min-width:140px"></div>
      <div class="row" style="margin-top:6px"><input id="fCal" type="number" placeholder="kcal"><input id="fP" type="number" placeholder="prot g"><input id="fC" type="number" placeholder="carb g"><input id="fF" type="number" placeholder="fat g"></div>
      <div class="row" style="margin-top:8px"><button class="btn" onclick="customFood(false)">Add</button><button class="btn ghost" onclick="customFood(true)">Add & save as quick food</button></div>
    </div>
  </div>
  <div class="card" style="margin-top:14px"><h3>Food log · ${niceDate(d)}</h3>
    ${list.length ? byMeal.map(m => { const items = list.filter(x => x.meal === m); if (!items.length) return '';
      return `<div style="margin-top:6px"><b>${m}</b> <span class="muted small">${fmt(items.reduce((a, x) => a + x.cal, 0))} kcal</span>${items.map(x => `<div class="list-item"><div>${esc(x.name)}<div class="muted small">${fmt(x.cal)} kcal · P ${r1(x.p)}g · C ${r1(x.c)}g · F ${r1(x.f)}g</div></div><button class="x" onclick="delFood('${x.id}')">✕</button></div>`).join('')}</div>`; }).join('') : '<p class="muted">Nothing logged for this day yet.</p>'}
  </div>`;
}
function copyPrevDay() {
  const dt = new Date(dietDate + 'T00:00'); dt.setDate(dt.getDate() - 1); const prev = dstr(dt);
  const items = S.meals[prev] || [];
  if (!items.length) return toast(`Nothing logged on ${niceDate(prev)} to copy`, 'bad');
  if ((S.meals[dietDate] || []).length && !confirm(`Add ${items.length} food${items.length === 1 ? '' : 's'} from ${niceDate(prev)} to this day?`)) return;
  (S.meals[dietDate] ||= []).push(...items.map(x => ({...x, id: uid()})));
  save(); checkTasks(); render(); toast(`Copied ${items.length} food${items.length === 1 ? '' : 's'} from ${niceDate(prev)}`, 'good');
}
function shiftDiet(n) { const dt = new Date(dietDate + 'T00:00'); dt.setDate(dt.getDate() + n); dietDate = dstr(dt); render(); }
function pushFood(f, qty) {
  const meal = document.getElementById('fMeal').value;
  (S.meals[dietDate] ||= []).push({id: uid(), meal, name: (qty !== 1 ? qty + '× ' : '') + f.name, cal: f.cal * qty, p: f.p * qty, c: f.c * qty, f: f.f * qty});
  save(); checkTasks(); toast(`Added ${f.name}`, 'good');
  const keepMeal = meal; render(); document.getElementById('fMeal').value = keepMeal;
}
function quickFood(i) { const qty = +document.getElementById('fQty').value || 1; pushFood([...S.customFoods, ...FOODS][i], qty); }
function customFood(saveIt) {
  const g = id => document.getElementById(id), name = g('fName').value.trim();
  if (!name || !g('fCal').value) return toast('Enter at least a name and calories', 'bad');
  const f = {name, cal: +g('fCal').value || 0, p: +g('fP').value || 0, c: +g('fC').value || 0, f: +g('fF').value || 0};
  if (saveIt && !S.customFoods.some(x => same(x.name, name))) S.customFoods.unshift(f);
  pushFood(f, +g('fQty').value || 1);
}
function delFood(id) { S.meals[dietDate] = (S.meals[dietDate] || []).filter(x => x.id !== id); save(); render(); }
