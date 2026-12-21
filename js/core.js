'use strict';
/* ================= DATA ================= */
const APP_VERSION = '1.1.0';
// true inside the Android app (Capacitor) or the Windows/desktop app (Electron)
const IS_NATIVE_APP = !!(window.Capacitor?.isNativePlatform?.() || /\bElectron\//.test(navigator.userAgent));
const SCHEMA_VERSION = 2;                // bump when the saved data shape changes, and add a step to migrate()
const LEGACY_KEY = 'ironlog-v1';        // data saved before accounts existed
let KEY = null;                          // storage key of the signed-in account's data
const dstr = dt => dt.toLocaleDateString('en-CA'); // YYYY-MM-DD local
const today = () => dstr(new Date());
const uid = () => Math.random().toString(36).slice(2, 10);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = n => Math.round(n).toLocaleString();
const r1 = n => Math.round(n * 10) / 10;
const niceDate = d => new Date(d + 'T00:00').toLocaleDateString(undefined, {month: 'short', day: 'numeric'});

function defaults() {
  return {
    profile: {name: '', cal: 2500, protein: 150, carbs: 300, fat: 70, water: 3000,
      sex: '', age: '', height: '', weight: '', activity: 'moderate', exp: 'beginner', days: 4, diet: 'nonveg', goal: '', cardioGoal: 30},
    workouts: [], meals: {}, water: {}, tasks: {}, xp: 0, xpLog: [],
    schema: SCHEMA_VERSION,
    bodyweight: [], customEx: [], customFoods: [], draft: null, templates: [], restSec: 90, restAuto: true, cardio: [], schedule: {}, measure: [], achievements: {}, lastExport: 0, rivals: []
  };
}
function load() {
  if (!KEY) return defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) return merge(s); } catch (e) {}
  return defaults();
}
function merge(s) {
  const r = Object.assign(defaults(), migrate(s));
  r.profile = Object.assign(defaults().profile, s.profile || {});
  return r;
}
// Upgrade data saved by older versions so updates never break anyone's existing progress
function migrate(s) {
  const v = s.schema || 1;
  if (v < 2) {
    // v1 → v2: data gained a schema number; make sure list fields are really lists
    for (const k of ['workouts', 'xpLog', 'bodyweight', 'customEx', 'customFoods', 'templates', 'cardio', 'measure', 'rivals']) if (s[k] != null && !Array.isArray(s[k])) s[k] = [];
  }
  s.schema = SCHEMA_VERSION;
  return s;
}
let S = load();
const save = () => {
  if (!KEY) return;
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch (e) { toast('⚠️ Couldn\'t save: this device\'s storage for the app is full. Export a backup in Settings and free up space.', 'bad', 6000); }
};

const EXERCISES = ['Bench Press','Incline Bench Press','Dumbbell Bench Press','Chest Fly','Push-up','Dips',
  'Overhead Press','Dumbbell Shoulder Press','Lateral Raise','Face Pull','Shrugs',
  'Deadlift','Romanian Deadlift','Barbell Row','Dumbbell Row','Pull-up','Chin-up','Lat Pulldown','Seated Cable Row',
  'Squat','Front Squat','Leg Press','Lunges','Bulgarian Split Squat','Leg Extension','Leg Curl','Hip Thrust','Calf Raise',
  'Barbell Curl','Dumbbell Curl','Hammer Curl','Tricep Pushdown','Skull Crusher','Overhead Tricep Extension',
  'Hanging Leg Raise','Cable Crunch'];

const FOODS = [
  {name:'Egg (1 large)',cal:78,p:6.3,c:0.6,f:5.3},{name:'Chicken breast 100g',cal:165,p:31,c:0,f:3.6},
  {name:'Rice 1 cup cooked',cal:205,p:4.3,c:45,f:0.4},{name:'Roti (1)',cal:104,p:3,c:18,f:2.5},
  {name:'Dal 1 bowl',cal:180,p:9,c:26,f:4},{name:'Paneer 100g',cal:265,p:18,c:3.6,f:20.8},
  {name:'Milk 250ml',cal:150,p:8,c:12,f:8},{name:'Whey (1 scoop)',cal:120,p:24,c:3,f:1.5},
  {name:'Oats 40g',cal:150,p:5,c:27,f:2.6},{name:'Banana',cal:105,p:1.3,c:27,f:0.4},
  {name:'Apple',cal:95,p:0.5,c:25,f:0.3},{name:'Greek yogurt 170g',cal:100,p:17,c:6,f:0.7},
  {name:'Peanut butter 2 tbsp',cal:190,p:8,c:6,f:16},{name:'Almonds 28g',cal:164,p:6,c:6,f:14},
  {name:'Bread slice',cal:80,p:3,c:14,f:1},{name:'Fish 100g',cal:206,p:22,c:0,f:12}
];
