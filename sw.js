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
 * v19 (09/12): só o cache — acompanha as mudanças do PWA (seção
 * "Previsão" na cidade/bairro, da API de forecast do Open-Meteo — os
 * domínios api.open-meteo.com e geocoding-api.open-meteo.com já estavam
 * na lista de APIs com network-first, então a previsão usa o mesmo
 * comportamento de cache). Nenhuma mudança no push.
 *
 * v20 (09/12): texto de Configurações passa a mencionar o alerta de
 * temporal forte previsto (backend). O `push` abaixo NÃO mudou: o alerta
 * de previsão usa o mesmo payload genérico { title, body, tag, url,
 * data: { forecastAlert, tipo, cidade, uf, eventTime } } e é exibido
 * igual — nenhum código novo de push foi necessário.
 *
 * v21 (09/12): foto no reporte — o PWA ganhou anexo de foto no modal de
 * reporte (câmera/galeria, compressão no cliente) e miniatura clicável no
 * card. O service worker NÃO precisou de código novo: a foto viaja no
 * JSON do reporte (POST/GET /api/reports), que já passa direto pela rede
 * (nunca é cacheado — ver o `fetch` abaixo); só o CACHE_NAME subiu para
 * o app buscar o index.html novo.
 *
 * v23 (09/12): ranking de bairros/colaboradores + selo "Colaborador
 * Verificado" — seção na sidebar do index.html (GET /api/rankings/*) e
 * selo no card do reporte. Só JavaScript do index.html: nenhum código
 * novo de push/cache aqui; só o CACHE_NAME subiu para o app buscar o
 * index.html novo.
 *
 * v24 (09/12): revisão geral de bugs — share com nº de confirmações,
 * Radar atualizado ao entrar no bairro, busca sem apagar Previsão/
 * Ranking, reportes remotos mantidos quando o backend falha, marcadores
 * de reportes expirados removidos do mapa, textos escapados (XSS),
 * banner do bairro e erros de GPS/login traduzidos, corrida na
 * temperatura e previsão desatualizada sem horas inventadas. Nenhuma
 * mudança no push/cache; só o CACHE_NAME subiu para o app buscar o
 * index.html novo.
 *
 * v25-v27 (09/12): reformulação do layout (botão fixo de reporte +
 * navegação inferior), renovação silenciosa do token do Google e
 * modal de reporte rolável com o botão de enviar sempre visível.
 *
 * v28 (09/12): layout mapa em tela cheia (sem sidebar/grade ocupando
 * a tela; barra superior flutuante + folha inferior com reportes,
 * previsão e votos) e chips de temperatura no marcador do bairro
 * (ícone do evento + graus, Open-Meteo). Só JavaScript/HTML do
 * index.html: nenhum código novo de push/cache aqui; só o CACHE_NAME
 * subiu para o app buscar o index.html novo.
 *
 * v29 (09/12): correção da detecção de bairro (validação contra a lista
 * da cidade + segunda opinião do servidor), busca global de estados/
 * cidades/bairros, marcador "você está aqui" ao vivo (GPS contínuo,
 * ponto azul separado do alfinete de reporte), camadas de clima no mapa
 * (Open-Meteo/RainViewer) e ajustes de usabilidade no celular (folha,
 * flutuantes, alça de 44 px, limite de 12 chips). Só JavaScript/HTML/
 * CSS do index.html: nenhum código novo de push/cache aqui; só o
 * CACHE_NAME subiu para o app buscar o index.html novo.
 */
const CACHE_NAME = 'climabr-v29';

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
