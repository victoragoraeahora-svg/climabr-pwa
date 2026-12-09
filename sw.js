/* ClimaBR — service worker
 * Cache do app shell na instalação; cache-first para o shell,
 * network-first com fallback de cache para as APIs (IBGE e Open-Meteo).
 * O Google Maps NÃO é cacheado.
 *
 * Push (v14): quando um reporte é confirmado pela maioria (>= 3 votos
 * Confirmo e >= 70% de confirmação), o backend envia um push para as
 * inscrições da mesma cidade. O evento `push` abaixo mostra a
 * notificação; `notificationclick` abre/foca o app.
 *
 * v16 (09/12): só o cache — acompanha as mudanças do PWA (validade de
 * 6h dos reportes: filtro de expirados na lista/mapa, idade e tempo
 * restante no card, seed com createdAt). Nenhuma mudança no push.
 */
const CACHE_NAME = 'climabr-v16';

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

// ---------------------------------------------------------------------------
// Notificações push — payload enviado pelo backend:
//   { title, body, tag, url, data: { reportId, tipo, bairro, cidade, uf,
//     confirmo, url } }
// O texto já vem no idioma da inscrição (pt/en/es); o service worker só
// exibe. Sem payload (push vazio), mostra um texto genérico.
// ---------------------------------------------------------------------------
self.addEventListener('push', (event) => {
  let payload = {};
  try {
    if (event.data) payload = event.data.json() || {};
  } catch (e) {
    payload = { body: event.data ? event.data.text() : '' };
  }
  const title = payload.title || 'ClimaBR';
  const body = payload.body || 'Novo alerta de clima confirmado na sua cidade.';
  const url = (payload.data && payload.data.url) || payload.url || './';
  const tag = payload.tag || 'climabr-alert';
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: './icon-192.png',
      badge: './icon-192.png',
      tag,
      renotify: false,
      data: { url, reportId: payload.data ? payload.data.reportId : null },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || './';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) return client.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow(url);
      return undefined;
    })
  );
});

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
