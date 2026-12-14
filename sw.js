/* 心妍的工作台 · Service Worker（离线缓存，仅在 localhost/https 下生效） */
const VERSION = 'xinyan-workbench-v3.0.0';
const CORE = [
  './index.html',
  './manifest.webmanifest',
  './assets/css/theme.css',
  './assets/css/components.css',
  './assets/css/modules.css',
  './assets/js/content/research.js',
  './assets/js/content/life.js',
  './assets/js/content/almanac.js',
  './assets/js/core/store.js',
  './assets/js/core/db.js',
  './assets/js/core/ui.js',
  './assets/js/engine.js',
  './assets/js/core/calendar.js',
  './assets/js/core/assistant.js',
  './assets/js/core/lock.js',
  './assets/js/core/sync.js',
  './assets/js/modules/today.js',
  './assets/js/modules/finals.js',
  './assets/js/modules/research.js',
  './assets/js/modules/timetable.js',
  './assets/js/modules/calendar.js',
  './assets/js/modules/mood.js',
  './assets/js/modules/skills.js',
  './assets/js/modules/org.js',
  './assets/js/modules/body.js',
  './assets/js/modules/style.js',
  './assets/js/modules/photos.js',
  './assets/js/modules/money.js',
  './assets/js/modules/stuff.js',
  './assets/js/modules/wishlist.js',
  './assets/js/modules/family.js',
  './assets/js/modules/anniv.js',
  './assets/js/modules/gifts.js',
  './assets/js/modules/pet.js',
  './assets/js/modules/journal.js',
  './assets/js/modules/reports.js',
  './assets/js/modules/settings.js',
  './assets/js/app.js',
  './assets/img/icon-192.png',
  './assets/img/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION).then((cache) => cache.addAll(CORE)).then(() => self.skipWaiting()).catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit) {
        fetch(req).then((res) => {
          if (res && res.ok) caches.open(VERSION).then((c) => c.put(req, res.clone()));
        }).catch(() => {});
        return hit;
      }
      return fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy));
        }
        return res;
      }).catch(() => caches.match('./index.html'));
    })
  );
});


