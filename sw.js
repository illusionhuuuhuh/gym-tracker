// IronLog service worker.
// Strategy: network-first (always fresh when online), falling back to the cached copy when offline.
// Bump CACHE when the list of files changes so old caches get cleaned up.
const CACHE = 'ironlog-1.0.0';
const ASSETS = [
  './', './index.html', './manifest.webmanifest', './css/styles.css',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png',
  ...['core', 'gamification', 'workout-math', 'plan', 'ui', 'home', 'workout', 'cardio', 'diet', 'progress',
    'achievements', 'tools', 'rank', 'settings', 'accounts', 'compete', 'main'].map(n => `./js/${n}.js`)
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req)
      .then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      })
      .catch(() => caches.match(req, {ignoreSearch: true}).then(m => m || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error())))
  );
});
