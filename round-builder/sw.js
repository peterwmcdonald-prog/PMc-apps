const CACHE_NAME = 'round-builder-v2';
const APP_SHELL = ['./', './index.html', './app.js', './worker.js', './data.bin', './lib/three.min.js', './icons/apple-touch-icon.png', './icons/icon-192.png'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL.map(u => new Request(u, { cache: 'reload' })))));
  self.skipWaiting();
});

// only clear this app's own old copies: the other PMc apps share the same cache storage
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('round-builder-') && k !== CACHE_NAME).map(k => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(caches.open(CACHE_NAME).then(cache => cache.match(event.request, { ignoreSearch: true }).then(hit => hit || fetch(event.request))));
});
