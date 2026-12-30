// Service worker sederhana:
// - file ber-hash di _astro/ isinya tidak pernah berubah, jadi diambil dari cache dulu
// - halaman, gambar, dan lainnya ambil versi terbaru dulu, cache hanya cadangan offline
const CACHE = 'lutfi-portfolio-v4';
const SCOPE = new URL(self.registration.scope).pathname;

async function precache() {
  const cache = await caches.open(CACHE);
  const res = await fetch(SCOPE, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`Precache gagal: HTTP ${res.status}`);
  const html = await res.clone().text();
  await cache.put(SCOPE, res);
  // CSS dan JS beranda ikut disimpan supaya tampilan offline tetap utuh
  const assets = [...html.matchAll(/(?:href|src)="([^"]+\/_astro\/[^"]+\.(?:css|js))"/g)].map((m) => m[1]);
  await cache.addAll([...new Set(assets)]);
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache());
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  // File game Godot (wasm ~30 MB) tidak di-cache di sini supaya update game langsung terpakai.
  if (url.pathname.startsWith(SCOPE + 'games/')) return;

  // Tanpa ?query supaya tautan ber-utm tidak menumpuk di cache
  const key = url.origin + url.pathname;
  const fetchAndStore = async () => {
    const res = await fetch(req);
    if (res.status === 200) {
      const copy = res.clone();
      event.waitUntil(caches.open(CACHE).then((c) => c.put(key, copy)));
    }
    return res;
  };

  if (url.pathname.startsWith(SCOPE + '_astro/')) {
    event.respondWith(caches.match(key).then((cached) => cached || fetchAndStore()));
    return;
  }
  event.respondWith(
    fetchAndStore().catch(async (err) => {
      const cached = (await caches.match(key)) || (req.mode === 'navigate' && (await caches.match(SCOPE)));
      if (cached) return cached;
      throw err;
    }),
  );
});
