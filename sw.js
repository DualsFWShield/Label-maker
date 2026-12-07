const CACHE_NAME = 'dfwlabel-v2';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './css/style.css',
  './css/print.css',
  './css/dfws-adapter.css',
  './js/app.js',
  './js/dfws-bridge.js',
  './js/state.js',
  './js/db.js',
  './js/editor.js',
  './js/exporter.js',
  './js/layout-engine.js',
  './js/print.js',
  './js/importer.js',
  './js/fonts.js',
  './js/pwa.js',
  './manifest.json',
  './manifest.webmanifest',
  './icon.svg',
  './icon-monochrome.svg',
  './assets/icon-192.png',
  './assets/icon-512.png',
  'https://unpkg.com/lucide@latest/dist/umd/lucide.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'
];

// Install – cache all static assets
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE))
  );
});

// Activate – clean old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

// Fetch – network-first for DFWS-Core CDN & Google Fonts, cache-first for static assets
self.addEventListener('fetch', (event) => {
  const { request } = event;

  if (!request.url.startsWith('http') || request.method !== 'GET') {
    return;
  }

  const url = new URL(request.url);

  if (
    url.hostname === 'ui.dualsfwshield.be' ||
    url.hostname === 'fonts.googleapis.com' ||
    url.hostname === 'fonts.gstatic.com'
  ) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && (response.ok || response.type === 'opaque')) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request))
  );
});

// Listen for force-update messages from the client
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
