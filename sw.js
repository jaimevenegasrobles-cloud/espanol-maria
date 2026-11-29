// Service worker: guarda los archivos de la app en el iPhone para que
// funcione sin internet. Si cambias algún archivo, sube el número de VERSION
// para que el iPhone descargue la versión nueva.
const VERSION = 'v3';
const CACHE = `espanol-maria-${VERSION}`;
const ARCHIVOS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/styles.css',
  './js/app.js',
  './js/speech.js',
  './js/progress.js',
  './js/content/units.js',
  './js/engine/index.js',
  './js/engine/scripted.js',
  './js/engine/claude.js',
  './js/engine/corrections.js',
  './js/engine/text.js',
  './js/frases.js',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then(async (c) => {
        await c.addAll(ARCHIVOS);
        // Si hay audio pregrabado, también se guarda para usarlo sin internet.
        try {
          const res = await fetch('./audio/indice.json', { cache: 'no-cache' });
          if (res.ok) {
            const { frases = {} } = await res.clone().json();
            await c.put('./audio/indice.json', res);
            await c.addAll(['./audio/silencio.mp3', ...new Set(Object.values(frases).map((a) => `./audio/${a}`))]);
          }
        } catch {
          /* sin audio pregrabado */
        }
      })
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((claves) => Promise.all(claves.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Primero la red (para recibir mejoras); si no hay internet, lo guardado.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copia = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copia));
        return res;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('./index.html'))),
  );
});
