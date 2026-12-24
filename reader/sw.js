// Opens from the phone's own copy first, so it is quick on a poor signal, then refreshes that copy for next time.
const CACHE_NAME = 'darllen-v1', PICS = 'darllen-pics';
const APP_SHELL = ['./', './index.html', './style.css', './clean.js', './app.js', './manifest.json',
  './fonts/literata.woff2', './fonts/literata-italic.woff2', './fonts/figtree.woff2', './icons/icon-192.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(APP_SHELL.map(u => new Request(u, {cache: 'reload'})))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('darllen-') && k !== CACHE_NAME && k !== PICS).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  if (new URL(r.url).origin !== self.location.origin) {
    if (r.destination !== 'image') return;
    e.respondWith(caches.open(PICS).then(async c => {
      const hit = await c.match(r.url); if (hit) return hit;
      const res = await fetch(r);
      if (res.ok || res.type === 'opaque') e.waitUntil(c.put(r.url, res.clone()).then(async () => { const ks = await c.keys(); if (ks.length > 250) await Promise.all(ks.slice(0, 50).map(k => c.delete(k))); }).catch(() => {}));
      return res;
    }));
    return;
  }
  e.respondWith(caches.open(CACHE_NAME).then(async c => {
    const hit = await c.match(r, {ignoreSearch: true});
    const net = fetch(r).then(res => { if (res.status === 200) return c.put(r, res.clone()).then(() => res); return res; });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  }));
});
