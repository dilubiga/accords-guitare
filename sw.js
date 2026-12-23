// Offline support: cache the app's static files, use the network first so updates show at once, the cache when offline.
const CACHE = 'accords-v13';
const FILES = [
  './', 'index.html', 'style.css', 'manifest.webmanifest',
  'guide.html', 'guide.css',
  'images/aide-accords.png', 'images/aide-tonalite.png', 'images/aide-outils.png', 'images/aide-oreille.png',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png',
  'src/app.js', 'src/app-logic.js', 'src/audio.js', 'src/capo.js', 'src/diagram.js',
  'src/ear.js', 'src/favorites.js', 'src/fingering.js', 'src/guide.js', 'src/guide-data.js', 'src/keys.js', 'src/link.js', 'src/loop.js', 'src/neck.js', 'src/pitch.js', 'src/progressions.js', 'src/settings.js', 'src/theory.js', 'src/tunings.js', 'src/ui-ear.js', 'src/ui-progression.js', 'src/ui-tools.js', 'src/voicings.js',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('accords-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(e.request, { cache: 'no-cache' }); // ask the server, never trust an old copy
      if (res.ok) await cache.put(e.request, res.clone());
      return res;
    } catch {
      return (await cache.match(e.request, { ignoreSearch: true })) || Response.error();
    }
  })());
});
