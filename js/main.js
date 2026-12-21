'use strict';
/* ================= BOOT ================= */
initAuth();
checkHashForRival();
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !IS_NATIVE_APP) navigator.serviceWorker.register('sw.js').catch(err => console.warn('[IronLog] offline support unavailable', err));
setInterval(() => { const el = document.getElementById('wkElapsed'); if (el && S.draft && !S.draft.editId) el.textContent = '⏱ ' + elapsedStr(S.draft.started); }, 1000);
window.addEventListener('resize', () => { if (tab === 'progress') afterProgress(); if (tab === 'cardio') afterCardio(); });
// roll over to a new day's tasks if the app is left open past midnight
let lastDay = today(); setInterval(() => { if (today() !== lastDay) { lastDay = today(); dietDate = lastDay; checkTasks(); render(); } }, 60000);
