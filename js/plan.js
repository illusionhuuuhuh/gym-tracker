'use strict';
/* ================= PLAN (BMI, calories, goal coaching) ================= */
const ACTIVITY = {
  sedentary: [1.2, 'Sedentary', 'desk job, little exercise'],
  light: [1.375, 'Lightly active', 'exercise 1–3 days/week'],
  moderate: [1.55, 'Moderately active', 'exercise 3–5 days/week'],
  very: [1.725, 'Very active', 'hard exercise 6–7 days/week'],
  athlete: [1.9, 'Athlete', 'physical job + hard training']
};
const GOALS = {
  loss: {icon: '🔥', name: 'Fat loss', short: 'Lose fat, keep your muscle', adj: -0.20, prot: 2.2, fat: 0.25,
    what: 'Fat loss means eating fewer calories than you burn (a <b>calorie deficit</b>) so your body uses stored fat for energy. The aim is to lose fat while keeping as much muscle as possible, so you end up leaner, not just lighter.',
    eat: ['Eat about 20% below maintenance. That works out to losing roughly 0.5–1% of your body weight per week.', 'Keep protein high (~2 g per kg). It protects your muscle and keeps you full.', 'Fill up on vegetables, fruit, lean protein and high-fibre foods. Limit sugary drinks, fried snacks and alcohol.', 'Don\'t crash diet. Very low calories cause muscle loss, low energy and rebound weight gain.'],
    train: ['Keep lifting heavy. That tells your body to keep its muscle.', 'Add walking (8–10k steps a day) or 2–3 cardio sessions a week to burn extra calories.', 'Your strength may stall a little while dieting. That\'s normal.'],
    track: ['Weigh yourself each morning, 3–7 times a week, and watch the <b>weekly average</b>. Daily weight jumps around with water and salt.', 'If your average hasn\'t dropped in 2 weeks, cut about 150–200 kcal or walk more.']},
  muscle: {icon: '💪', name: 'Build muscle (lean bulk)', short: 'Add muscle with minimal fat', adj: 0.10, prot: 1.8, fat: 0.25,
    what: 'A lean bulk means eating a <b>small surplus</b> above maintenance. That gives your body the extra energy and building material it needs for new muscle, while keeping fat gain low.',
    eat: ['Eat about 10% above maintenance (+200–300 kcal a day).', 'Get 1.6–2.2 g of protein per kg, spread over 3–5 meals.', 'Carbs fuel hard training: rice, oats, roti, potatoes, fruit.', 'Target pace: beginners ~0.5–1 kg a month, intermediate ~0.25–0.5 kg a month.'],
    train: ['<b>Progressive overload</b> is everything. Add a rep or a little weight over time, and this app tracks it for you.', 'Do 10–20 hard sets per muscle per week, mostly 6–12 reps, stopping 1–3 reps short of failure.', 'Sleep 7–9 hours. Muscle is built while you recover.'],
    track: ['If your weight isn\'t going up after 2–3 weeks, add about 150 kcal.', 'If you\'re gaining much faster than planned, most of it is fat, so eat a little less.']},
  recomp: {icon: '⚖️', name: 'Body recomposition', short: 'Lose fat + build muscle together', adj: -0.05, prot: 2.2, fat: 0.25,
    what: 'Body recomposition means <b>losing fat and building muscle at the same time</b>. Your weight may barely change, but you look leaner and get stronger. It works best for beginners, people coming back after a break, and people carrying some extra fat.',
    eat: ['Eat at maintenance or slightly below it (about 5% under).', 'Protein is the key: about 2–2.2 g per kg, every day.', 'Eat most of your carbs around your workouts.'],
    train: ['Train hard 3–5 times a week with progressive overload. Rising strength is your best sign it\'s working.', 'Focus on compound lifts: squat, bench press, deadlift, rows, overhead press, pull-ups.'],
    track: ['Don\'t judge it by the scale. Track your waist measurement, progress photos and strength instead.', 'Progress is slower than a dedicated cut or bulk, so give it 3+ months.', 'If you\'re advanced and already lean, recomp is very slow. A separate bulk or cut phase will work better.']},
  gain: {icon: '📈', name: 'Gain weight', short: 'For underweight / hard-gainers', adj: 0.18, prot: 1.6, fat: 0.30,
    what: 'Weight gain is for people who are underweight or find it hard to put on weight ("hard-gainers"). You eat a <b>bigger surplus</b> to raise your total body weight, and lift so that much of it becomes muscle.',
    eat: ['Eat about 15–20% above maintenance (+400–500 kcal a day). That\'s about 0.5 kg gained per week.', 'Eat 4–6 times a day and add calorie-dense foods: milk, nuts, peanut butter, ghee, bananas, rice, oats, dried fruit.', 'Liquid calories help if you get full fast. A shake of milk, oats, banana and peanut butter can be 600+ kcal.'],
    train: ['Lift 3–4 times a week, focusing on big compound lifts, so the extra weight becomes muscle and not just fat.', 'Keep cardio light, just enough for health.'],
    track: ['Weigh yourself weekly. If you aren\'t gaining, add another 200 kcal.', 'Once you reach a healthy weight, switch to a lean bulk.']},
  maintain: {icon: '🧘', name: 'Maintain / get fit', short: 'Stay at this weight, get fitter', adj: 0, prot: 1.6, fat: 0.30,
    what: 'Maintenance means eating about what you burn, so your weight stays stable while you train to get fitter, stronger and healthier.',
    eat: ['Eat around your maintenance calories.', 'Get about 1.6 g of protein per kg, with plenty of whole foods, fruit and vegetables.', 'Follow the 80/20 rule: eat well 80% of the time and enjoy treats in moderation.'],
    train: ['Mix strength training (2–4 times a week) with cardio and mobility work.', 'Keep beating your previous numbers. You can still build strength at maintenance.'],
    track: ['If your weekly average weight drifts by more than about 1 kg, adjust calories by 100–200.']}
};
const EXP_TIPS = {
  beginner: 'Do full-body workouts 3 times a week (or upper/lower 4 times). Learn good form with lighter weights first. You\'ll progress fast and should be adding weight almost every week at first ("newbie gains").',
  intermediate: 'Use an upper/lower or push-pull-legs split, 4–5 days a week. Aim for 10–20 hard sets per muscle per week. Progress slows down, so add reps first, then weight.',
  advanced: 'Train in planned blocks (e.g. a strength block, then a hypertrophy block) with a lighter "deload" week every 4–8 weeks. Progress is slow, so small PRs are big wins.'
};
const PROTEIN_SRC = {
  nonveg: 'chicken breast, fish, eggs, curd / Greek yogurt, paneer, milk, whey, dal',
  egg: 'eggs & egg whites, paneer, curd / Greek yogurt, milk, soya chunks, whey, dal, chana',
  veg: 'paneer, curd / Greek yogurt, milk, soya chunks, tofu, whey, dal, chana, rajma',
  vegan: 'tofu, tempeh, soya chunks, dal / lentils, chickpeas, peanuts, seitan, soy or pea protein powder'
};
function calcPlan(P) {
  const h = +P.height, w = +P.weight, a = +P.age;
  if (!P.sex || !(h >= 100 && h <= 250) || !(w >= 25 && w <= 350) || !(a >= 10 && a <= 100)) return null;
  const m = h / 100, bmi = w / (m * m);
  const bmr = 10 * w + 6.25 * h - 5 * a + (P.sex === 'male' ? 5 : -161); // Mifflin-St Jeor
  const tdee = bmr * (ACTIVITY[P.activity] || ACTIVITY.moderate)[0];
  const [bmiCat, bmiColor] = bmi < 18.5 ? ['Underweight', 'var(--blue)'] : bmi < 25 ? ['Healthy weight', 'var(--good)'] : bmi < 30 ? ['Overweight', 'var(--accent2)'] : ['Obese', 'var(--bad)'];
  return {m, bmi, bmr: Math.round(bmr), tdee: Math.round(tdee), bmiCat, bmiColor, hwLo: 18.5 * m * m, hwHi: 24.9 * m * m};
}
function planTargets(c, g, P) {
  let cal = c.tdee * (1 + g.adj); const floor = P.sex === 'female' ? 1200 : 1500; let floored = false;
  if (cal < floor) { cal = floor; floored = true; }
  cal = Math.round(cal / 50) * 50;
  const basis = c.bmi > 27 ? 25 * c.m * c.m : +P.weight; // high BMI: base protein on a healthy-weight reference
  const protein = Math.round(basis * g.prot / 5) * 5;
  const fat = Math.max(Math.round(cal * g.fat / 9), Math.round(basis * 0.6));
  const carbs = Math.max(0, Math.round((cal - protein * 4 - fat * 9) / 4));
  const water = Math.round(+P.weight * 35 / 250) * 250;
  return {cal, protein, fat, carbs, water, floored, floor, basis, diff: cal - c.tdee};
}
function suggestGoal(c, P) {
  if (c.bmi < 18.5) return {k: 'gain', why: 'your BMI is below the healthy range, so gaining weight (while lifting) comes first.'};
  if (c.bmi >= 30) return {k: 'loss', why: 'at your BMI, losing fat will give you the biggest health and fitness benefit.'};
  if (c.bmi >= 25) return P.exp === 'beginner' ? {k: 'recomp', why: 'as a beginner carrying some extra fat, you can lose fat and build muscle at the same time.'} : {k: 'loss', why: 'a fat-loss phase will get you leaner, and you can build muscle after.'};
  if (P.exp === 'beginner' && c.bmi >= 22) return {k: 'recomp', why: 'you\'re in a healthy range and new to lifting, so you can build muscle and tighten up at the same time.'};
  return {k: 'muscle', why: 'you\'re in a healthy range, so a lean bulk is the most efficient way to add muscle.'};
}
function viewPlan() {
  const P = S.profile;
  const inp = (k, label, attrs) => `<label class="fld"><span>${label}</span><input ${attrs} value="${esc(P[k] ?? '')}" oninput="S.profile['${k}']=this.value===''?'':+this.value;save();updatePlan()"></label>`;
  const sel = (k, label, opts) => `<label class="fld"><span>${label}</span><select onchange="S.profile['${k}']=this.value;save();updatePlan()">${opts.map(([v, t]) => `<option value="${v}" ${P[k] === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
  return `<h2>🎯 Your plan</h2>
  <p class="muted">Tell me about yourself. I'll calculate your BMI and daily calories, set your diet targets for your goal, and explain how to get there.</p>
  <div class="card" style="margin-bottom:14px"><h3>1 · About you</h3><div class="fields">
    ${sel('sex', 'Sex', [['', 'Select…'], ['male', 'Male'], ['female', 'Female']])}
    ${inp('age', 'Age (years)', 'type="number" min="10" max="100"')}
    ${inp('height', 'Height (cm)', 'type="number" min="100" max="250" id="hCm"')}
    ${inp('weight', 'Weight (kg)', 'type="number" step="0.1" min="25" max="350"')}
    ${sel('activity', 'Activity level', Object.entries(ACTIVITY).map(([k, a]) => [k, `${a[1]} (${a[2]})`]))}
    ${sel('exp', 'Training experience', [['beginner', 'Beginner (under 1 year)'], ['intermediate', 'Intermediate (1–3 years)'], ['advanced', 'Advanced (3+ years)']])}
    ${inp('days', 'Gym days per week', 'type="number" min="0" max="7"')}
    ${sel('diet', 'Diet type', [['nonveg', 'Non-vegetarian'], ['egg', 'Eggetarian'], ['veg', 'Vegetarian'], ['vegan', 'Vegan']])}
  </div>
  <div class="row small muted" style="margin-top:10px">Know your height in feet? <input id="ftI" type="number" placeholder="ft" style="width:60px"><input id="inI" type="number" placeholder="in" style="width:60px"><button class="btn sm ghost" onclick="ftToCm()">Convert to cm</button></div></div>
  <div id="planOut"></div>`;
}
function ftToCm() {
  const ft = +document.getElementById('ftI').value || 0, inch = +document.getElementById('inI').value || 0;
  if (!ft && !inch) return toast('Enter feet and inches', 'bad');
  S.profile.height = Math.round((ft * 12 + inch) * 2.54); save(); render(); toast(`${ft}' ${inch}" = ${S.profile.height} cm`, 'good');
}
function setGoal(k) { S.profile.goal = k; save(); updatePlan(); }
function updatePlan() {
  const el = document.getElementById('planOut'); if (!el) return;
  const P = S.profile, c = calcPlan(P);
  if (!c) { el.innerHTML = '<div class="card"><p class="muted">Fill in your sex, age, height and weight above to see your numbers.</p></div>'; return; }
  const g = GOALS[P.goal], sug = suggestGoal(c, P);
  const pos = Math.min(100, Math.max(0, (c.bmi - 15) / 20 * 100));
  el.innerHTML = `
  <div class="grid" style="margin-bottom:14px">
    <div class="card"><h3>Your BMI</h3>
      <div class="big" style="color:${c.bmiColor}">${r1(c.bmi)}</div><b>${c.bmiCat}</b>
      <div class="bmiscale"><i style="left:${pos}%"></i></div>
      <div class="row small muted" style="justify-content:space-between"><span>15</span><span>18.5</span><span>25</span><span>30</span><span>35</span></div>
      <p class="small">Healthy weight range for your height: <b>${r1(c.hwLo)} – ${r1(c.hwHi)} kg</b></p>
      <details><summary>What is BMI?</summary><p class="small muted">Body Mass Index = weight (kg) ÷ height (m)². It's a quick screening number: under 18.5 is underweight, 18.5–24.9 healthy, 25–29.9 overweight, 30+ obese. It <b>can't tell muscle from fat</b>, so muscular people often show as "overweight". For South Asians, health risks start at a lower BMI (around 23). Use it together with your waist size and how you look and feel.</p></details></div>
    <div class="card"><h3>Your daily calories</h3>
      <div class="big">${fmt(c.tdee)} <span class="small muted">kcal / day</span></div>
      <div class="muted small">Maintenance: what you burn in a day (TDEE)</div>
      <div class="list-item small"><span>BMR: burned at complete rest</span><b>${fmt(c.bmr)}</b></div>
      <div class="list-item small"><span>+ daily movement & training</span><b>${fmt(c.tdee - c.bmr)}</b></div>
      <details><summary>How is this calculated?</summary><p class="small muted"><b>BMR</b> (Basal Metabolic Rate) is the energy your body uses just to stay alive: breathing, heartbeat, brain. It's estimated with the Mifflin-St Jeor formula from your sex, age, height and weight. Multiplying it by your activity level gives your <b>TDEE</b> (Total Daily Energy Expenditure). Eat at TDEE and your weight stays the same. Eat less and you lose, eat more and you gain. 1 kg of body fat ≈ 7,700 kcal. This is an estimate, so adjust it after 2–3 weeks based on your real weight trend.</p></details></div>
  </div>
  <div class="card" style="margin-bottom:14px"><h3>2 · What's your goal?</h3>
    <div class="tip small">💡 <b>Suggested for you: ${GOALS[sug.k].icon} ${GOALS[sug.k].name}</b>, because ${sug.why}</div>
    <div class="goals">${Object.entries(GOALS).map(([k, x]) => `<div class="goal ${P.goal === k ? 'on' : ''}" onclick="setGoal('${k}')"><div style="font-size:26px">${x.icon}</div><b>${x.name}</b><div class="muted small">${x.short}</div></div>`).join('')}</div>
  </div>
  ${g ? planResult(c, g, P) : '<div class="card"><p class="muted">👆 Pick a goal to get your calorie target, macros and a guide.</p></div>'}
  <p class="muted small" style="margin-top:14px">⚠️ This is general guidance, not medical advice. If you have a medical condition, are pregnant, or are under 18, check with a doctor before changing your diet.</p>`;
}
function planResult(c, g, P) {
  const t = planTargets(c, g, P);
  const applied = P.cal === t.cal && P.protein === t.protein && P.carbs === t.carbs && P.fat === t.fat;
  const weekly = t.diff * 7 / 7700;
  const warns = [];
  if (P.goal === 'loss' && c.bmi < 18.5) warns.push('You\'re already underweight, so fat loss isn\'t recommended. Gaining weight or a recomp is a healthier choice. Please talk to a doctor if you feel you need to lose weight.');
  if (P.goal === 'gain' && c.bmi >= 25) warns.push('Your BMI is above the healthy range. A <b>lean bulk</b> or <b>recomposition</b> will build muscle with far less fat gain than a full weight-gain plan.');
  if (+P.age < 18) warns.push('You\'re still growing, so avoid aggressive dieting. Focus on eating enough, sleeping well and learning good lifting technique. Ask a doctor or qualified coach before cutting calories.');
  if (t.floored) warns.push(`Your target was raised to the safe minimum of ${fmt(t.floor)} kcal. To lose faster, move more (steps, cardio) rather than eating less.`);
  if (+P.days < 3) warns.push('Training 3 or more days a week will give you much better results for this goal.');
  if (c.bmi > 27) warns.push(`Your protein target is based on a healthy reference weight (${r1(t.basis)} kg) instead of your current weight, so it stays realistic.`);
  return `
  <div class="card" style="margin-bottom:14px"><h3>3 · Your daily targets · ${g.icon} ${g.name}</h3>
    <div class="row" style="align-items:baseline;gap:12px"><span class="big">${fmt(t.cal)}</span><span class="muted">kcal / day</span>
      <span class="${t.diff < 0 ? 'down' : t.diff > 0 ? 'up' : 'same'}">${t.diff > 0 ? '+' : ''}${fmt(t.diff)} vs maintenance</span></div>
    ${Math.abs(weekly) >= 0.05 ? `<div class="muted small">Expected change ≈ ${weekly > 0 ? '+' : ''}${r1(weekly)} kg per week (${weekly > 0 ? '+' : ''}${r1(weekly * 4.3)} kg per month)</div>` : '<div class="muted small">Expected: weight stays about the same while your body composition improves.</div>'}
    <div class="grid" style="grid-template-columns:repeat(4,1fr);gap:8px;margin-top:12px">
      <div class="macro"><b style="color:var(--good)">${t.protein}g</b><span class="small muted">Protein</span></div>
      <div class="macro"><b style="color:var(--accent2)">${t.carbs}g</b><span class="small muted">Carbs</span></div>
      <div class="macro"><b style="color:#c77dff">${t.fat}g</b><span class="small muted">Fat</span></div>
      <div class="macro"><b style="color:var(--blue)">${r1(t.water / 1000)}L</b><span class="small muted">Water</span></div></div>
    ${warns.map(w => `<div class="warn small">⚠️ ${w}</div>`).join('')}
    <div class="row" style="margin-top:12px"><button class="btn" onclick="applyPlan()">${applied ? '✓ Applied to my diet goals' : 'Use these as my daily goals'}</button>
      <span class="muted small">This updates the Diet tab and your daily protein and calorie tasks.</span></div>
  </div>
  <div class="card learn"><h3>📚 Your guide: ${g.name}</h3>
    <p>${g.what}</p>
    <h4>🍽️ How to eat</h4><ul>${g.eat.map(x => `<li>${x}</li>`).join('')}</ul>
    <h4>🏋️ How to train</h4><ul>${g.train.map(x => `<li>${x}</li>`).join('')}<li><b>For your level (${P.exp}):</b> ${EXP_TIPS[P.exp] || EXP_TIPS.beginner}</li></ul>
    <h4>🥚 Hitting ${t.protein} g of protein</h4><ul><li>That's about <b>${Math.round(t.protein / 4)} g per meal</b> across 4 meals.</li><li>Good sources for your diet: ${PROTEIN_SRC[P.diet] || PROTEIN_SRC.nonveg}.</li></ul>
    <h4>📊 How to track progress</h4><ul>${g.track.map(x => `<li>${x}</li>`).join('')}<li>Log your body weight in the 📈 Progress tab and recalculate your plan here every 4–6 weeks, or after a change of 3+ kg.</li></ul>
  </div>`;
}
function applyPlan() {
  const P = S.profile, c = calcPlan(P), g = GOALS[P.goal]; if (!c || !g) return;
  const t = planTargets(c, g, P);
  Object.assign(P, {cal: t.cal, protein: t.protein, carbs: t.carbs, fat: t.fat, water: t.water});
  const d = today(); S.bodyweight = S.bodyweight.filter(b => b.date !== d); S.bodyweight.push({date: d, kg: +P.weight});
  save(); checkTasks(); updatePlan(); toast('✅ Daily goals updated to match your plan!', 'good', 3500);
}
