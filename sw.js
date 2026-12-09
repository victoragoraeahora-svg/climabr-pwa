/* ClimaBR — service worker
 * Cache do app shell na instalação; cache-first para o shell,
 * network-first com fallback de cache para as APIs (IBGE e Open-Meteo).
 * O Google Maps NÃO é cacheado.
 */
const CACHE_NAME = 'climabr-v13';

const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-512-maskable.png'
];

const API_ORIGINS = [
  'servicodados.ibge.gov.br',
  'api.open-meteo.com',
  'geocoding-api.open-meteo.com'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

function isApiRequest(url) {
  return API_ORIGINS.some((origin) => url.hostname === origin);
}

function isGoogleMapsRequest(url) {
  return url.hostname.includes('googleapis.com') ||
    url.hostname.includes('gstatic.com') ||
    url.hostname.includes('google.com');
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Google Maps: nunca cachear, vai direto à rede.
  if (isGoogleMapsRequest(url)) return;

  // API do backend ClimaBR: nunca cachear, vai direto à rede.
  // (Também cobre o caso do backend estar no mesmo domínio do PWA.)
  if (url.pathname.startsWith('/api/')) return;

  // APIs (IBGE / Open-Meteo): network-first, com fallback de cache.
  if (isApiRequest(url)) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // App shell e demais recursos do mesmo domínio: cache-first.
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        });
      })
    );
  }
});
