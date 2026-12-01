// Offline support, network-first: when online the game always loads the latest files from the site
// (so a push shows up on the next open, no version bump needed) and saves them for offline play.
// Offline, or if the network takes over 3 s, it plays from the saved copy.
const CACHE = 'blocktime';
const FILES = ['./', 'index.html', 'art.js', 'art-cc0.js', 'game.js', 'manifest.json', 'icon-180.png', 'icon-512.png'];

self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  // remove copies saved by older versions (blocktime-v1 ... v19)
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const slow = new Promise((_, fail) => setTimeout(() => fail(new Error('slow network')), 3000));
      const res = await Promise.race([fetch(e.request, { cache: 'no-cache' }), slow]); // no-cache: ask the site if it changed
      if (res.ok) cache.put(e.request, res.clone());
      return res;
    } catch (err) {
      return (await cache.match(e.request, { ignoreSearch: true })) || Response.error();
    }
  })());
});
