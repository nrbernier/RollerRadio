// Downtone's keeper: hands out the copy of the game saved on this device, so it opens without the network.
// It never saves or replaces anything itself: src/city/offline.js does that (first visit, or the button in the pause menu).
// Its scope is city.html alone: Offbeat, in the same folder, is none of its business.
const CACHE = 'downtone';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.searchParams.has('fresh')) return;      // (fresh: asked of the network on purpose)
  e.respondWith(caches.open(CACHE).then(c => c.match(u.origin + u.pathname)).then(r => r || fetch(e.request)));
});
