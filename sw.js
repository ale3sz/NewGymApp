const CACHE_NAME = 'gymscience-pwa-v22';

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// __PRECACHE_MANIFEST__ es inyectado automáticamente por Vite en el build con todos los JS/CSS/imágenes
const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./favicon.svg",
  "./brand/logo.jpg",
  "./brand/logo.svg",
  "./brand/ai-coach.jpg",
  "./brand/push.jpg",
  "./brand/pull.jpg",
  "./brand/legs.jpg",
  "./assets/ai-coach-BaDFsuB2.jpg",
  "./assets/AIRoutineWizardPage-BhQj4C7h.js",
  "./assets/BodyEvolutionPage-B2NiC6UQ.js",
  "./assets/EquipmentPage-Oc0F8x0h.js",
  "./assets/exercise-catalog-C4wZz4Mo.js",
  "./assets/exerciseMedia-CAFrdPpF.js",
  "./assets/index-C6aVbZtj.css",
  "./assets/index-CsxLo3_K.js",
  "./assets/legs-BTfweprC.jpg",
  "./assets/logo-BW2HQPuH.jpg",
  "./assets/lucide-DmNEONvi.js",
  "./assets/ProgressPage-B5y7FXmx.js",
  "./assets/pull-CIWABeua.jpg",
  "./assets/push-CK5mTCGN.jpg",
  "./assets/routine-ai-engine-FpFl_jWw.js",
  "./assets/RoutinesPage-BqBxKN5K.js",
  "./assets/vendor-CAH2-Xdv.js"
];

// Instala el Service Worker y pre-cachea el app shell + todos los bundles JS/CSS
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => {
        // Cachear uno por uno para que un recurso opcional fallido nunca aborte el precaché del app shell
        return Promise.allSettled(
          PRECACHE_URLS.map((url) =>
            cache.add(new Request(url, { cache: 'reload' })).catch((err) => {
              console.warn('Pre-cache omitido para:', url, err);
            })
          )
        );
      })
      .then(() => self.skipWaiting())
  );
});

// Limpia cachés antiguas y toma el control inmediatamente
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames
            .filter((name) => name !== CACHE_NAME)
            .map((name) => caches.delete(name))
        );
      })
      .then(() => self.clients.claim())
  );
});

// Estrategia de respuesta inteligente para funcionamiento 100% Offline
self.addEventListener('fetch', (event) => {
  const request = event.request;

  // Solo interceptar peticiones GET
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Ignorar esquemas que no sean http o https (ej. chrome-extension:)
  if (!url.protocol.startsWith('http')) return;

  // 1. Peticiones de navegación (cuando el usuario entra o recarga la página)
  // Intentar red primero para obtener la versión más reciente, pero si no hay internet (offline), servir index.html de la caché
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(request, responseClone);
            });
          }
          return networkResponse;
        })
        .catch(async () => {
          const cachedResponse = await caches.match(request);
          if (cachedResponse) return cachedResponse;
          return (await caches.match('./index.html')) || (await caches.match('./'));
        })
    );
    return;
  }

  // 2. Videos o GIFs de ejercicios alojados en CDNs EXTERNOS (NUNCA interceptar self.location.origin aunque sea *.github.io)
  const isCrossOrigin = url.origin !== self.location.origin;
  if (
    isCrossOrigin && (
      url.hostname.includes('jsdelivr.net') ||
      url.hostname.includes('githubusercontent.com') ||
      url.pathname.endsWith('.gif') ||
      url.pathname.endsWith('.mp4')
    )
  ) {
    event.respondWith(
      fetch(request).catch(() => {
        return new Response(null, {
          status: 503,
          statusText: 'Offline - Video o GIF requiere conexión a internet'
        });
      })
    );
    return;
  }

  // 3. Recursos estáticos (JS, CSS, imágenes locales, SVG, Google Fonts)
  // Estrategia: Cache First con fallback a Red y guardado dinámico en caché
  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }

      return fetch(request)
        .then((networkResponse) => {
          // Solo cachear respuestas válidas (200 o opacas de CDNs de fuentes)
          if (networkResponse && (networkResponse.status === 200 || networkResponse.type === 'opaque')) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(request, responseClone);
            });
          }
          return networkResponse;
        })
        .catch(() => {
          // Fallback para recursos no disponibles offline
          return new Response('', { status: 408, headers: { 'Content-Type': 'text/plain' } });
        });
    })
  );
});
