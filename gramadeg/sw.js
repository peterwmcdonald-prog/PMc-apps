const CACHE_NAME = 'gramadeg-v60';
// Memory pictures made on this phone wait here until GitHub Pages has them (kept across app updates).
const IMG_CACHE = 'cymraeg-img';
const APP_SHELL = [
  './',
  './index.html',
  './review.html',
  './content.json',
  './vocab.json',
  './words.js',
  './words.css',
  './trans.js',
  './pics.js',
  './manifest.json',
  './theme.css',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME && k !== IMG_CACHE).map(k => caches.delete(k))))
  );
  self.clients.claim();
});

// Network first, so new content arrives as soon as it's pushed; cache when offline.
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  if (new URL(event.request.url).origin !== self.location.origin) return; // never touch GitHub backup or Claude calls
  event.respondWith(
    fetch(event.request, {cache: 'no-cache'}).then(res => {   // always ask GitHub for the newest copy
      if (res && res.status === 200) {
        const copy = res.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
      }
      if (res && res.status === 200) return res;
      // Not on GitHub yet (e.g. a picture just made on this phone): use a cached copy if there is one.
      return caches.match(event.request, {ignoreSearch: true}).then(hit => hit || res);
    }).catch(() => caches.match(event.request, {ignoreSearch: true}))
  );
});
