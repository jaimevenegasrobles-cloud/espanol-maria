// Service worker: guarda los archivos de la app en el iPhone para que
// funcione sin internet. Si cambias algún archivo, sube el número de VERSION
// para que el iPhone descargue la versión nueva.
const VERSION = 'v4';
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

// El audio grabado (audio/*.mp3) no cambia nunca: se sirve desde lo guardado.
// Safari pide el audio "por partes" (encabezado Range) y exige que la respuesta
// sea parcial (206); si no, el iPhone no lo reproduce. Por eso armamos esa
// respuesta parcial nosotros.
async function servirAudio(req) {
  const cache = await caches.open(CACHE);
  let res = await cache.match(req.url);
  if (!res) {
    res = await fetch(req.url);
    if (!res.ok) return res;
    await cache.put(req.url, res.clone());
  }
  const rango = req.headers.get('range');
  if (!rango) return res;
  const datos = await res.arrayBuffer();
  const total = datos.byteLength;
  const m = /bytes=(\d*)-(\d*)/.exec(rango);
  let inicio = 0;
  let fin = total - 1;
  if (m && m[1]) {
    inicio = Number(m[1]);
    if (m[2]) fin = Math.min(Number(m[2]), total - 1);
  } else if (m && m[2]) {
    inicio = Math.max(0, total - Number(m[2]));
  }
  if (inicio >= total) {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${total}` } });
  }
  return new Response(datos.slice(inicio, fin + 1), {
    status: 206,
    headers: {
      'Content-Type': 'audio/mpeg',
      'Content-Range': `bytes ${inicio}-${fin}/${total}`,
      'Content-Length': String(fin - inicio + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}

// Primero la red (para recibir mejoras); si no hay internet, lo guardado.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (/\/audio\/[^/]+\.mp3$/.test(new URL(e.request.url).pathname)) {
    e.respondWith(servirAudio(e.request).catch(() => fetch(e.request)));
    return;
  }
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        // Solo guardamos respuestas completas (una parcial 206 no se puede guardar).
        if (res.status === 200) {
          const copia = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copia)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('./index.html'))),
  );
});
