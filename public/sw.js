/*
 * Co-Ercio · service worker sin dependencias.
 * - Navegación: red primero, respaldo en caché (index/offline).
 * - Recursos estáticos del mismo origen: stale-while-revalidate.
 * - Origen cruzado: no se toca, salvo imágenes con caché acotada.
 * - Desarrollo: se desactiva en el puerto de Vite y omite rutas /@vite/ para no romper HMR.
 */

const CACHE_NAME = 'co-ercio-v1'
const IMAGE_CACHE_NAME = 'co-ercio-images-v1'
const PRECACHE = ['/', '/index.html', '/manifest.webmanifest', '/favicon.svg', '/offline.html']
const ALLOWED_CACHES = new Set([CACHE_NAME, IMAGE_CACHE_NAME])
const MAX_IMAGE_ENTRIES = 40

const port = String(self.location.port || '')
const hasDevFlag = new URLSearchParams(self.location.search).has('dev')
const isDevServer = hasDevFlag || port === '5173' || port === '5174'

const DEV_PATH_FRAGMENTS = ['/@vite/', '/@id/', '/@react-refresh', '/node_modules/', '/src/']

function isDevBypass(pathname) {
  return isDevServer || DEV_PATH_FRAGMENTS.some((fragment) => pathname.includes(fragment))
}

function isImageRequest(request, url) {
  return (
    request.destination === 'image' ||
    /\.(png|jpe?g|webp|avif|gif|svg|ico)$/i.test(url.pathname)
  )
}

self.addEventListener('install', (event) => {
  if (isDevServer) return

  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME)
      await Promise.all(
        PRECACHE.map(async (url) => {
          try {
            await cache.add(url)
          } catch {
            // Un recurso ausente no debe impedir la instalación.
          }
        }),
      )
      await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', (event) => {
  if (isDevServer) return

  event.waitUntil(
    (async () => {
      const names = await caches.keys()
      await Promise.all(
        names.filter((name) => !ALLOWED_CACHES.has(name)).map((name) => caches.delete(name)),
      )
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('message', (event) => {
  const data = event.data
  const wantsSkip =
    data === 'SKIP_WAITING' || (data && typeof data === 'object' && data.type === 'SKIP_WAITING')
  if (!isDevServer && wantsSkip) self.skipWaiting()
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (isDevBypass(url.pathname)) return

  if (url.origin !== self.location.origin) {
    if (isImageRequest(request, url)) event.respondWith(cacheFirstImage(request))
    return
  }

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstNavigation(request))
    return
  }

  event.respondWith(staleWhileRevalidate(event, request))
})

async function networkFirstNavigation(request) {
  try {
    const response = await fetch(request)
    if (response && response.ok && response.type === 'basic') {
      try {
        const cache = await caches.open(CACHE_NAME)
        await cache.put('/index.html', response.clone())
      } catch {
        // No se puede persistir: la navegación sigue funcionando.
      }
    }
    return response
  } catch {
    const cache = await caches.open(CACHE_NAME)
    return (
      (await cache.match(request)) ||
      (await cache.match('/index.html')) ||
      (await cache.match('/offline.html')) ||
      new Response('Sin conexión con Co-Ercio.', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      })
    )
  }
}

async function staleWhileRevalidate(event, request) {
  const update = fetch(request)
    .then(async (response) => {
      if (response && response.ok && response.type === 'basic') {
        try {
          const cache = await caches.open(CACHE_NAME)
          await cache.put(request, response.clone())
        } catch {
          // Caché llena o no disponible: se descarta silenciosamente.
        }
      }
      return response
    })
    .catch(() => undefined)

  event.waitUntil(update)

  const cache = await caches.open(CACHE_NAME)
  const cached = await cache.match(request)
  if (cached) return cached

  const fresh = await update
  if (fresh) return fresh

  return (
    (await cache.match('/index.html')) ||
    new Response('Recurso sin conexión.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    })
  )
}

async function cacheFirstImage(request) {
  const cache = await caches.open(IMAGE_CACHE_NAME)
  const cached = await cache.match(request)
  if (cached) return cached

  try {
    const response = await fetch(request)
    if (response && (response.ok || response.type === 'opaque')) {
      try {
        await putBounded(cache, request, response.clone())
      } catch {
        // Las respuestas opacas no siempre se pueden guardar; no afecta a la imagen.
      }
    }
    return response
  } catch {
    return Response.error()
  }
}

async function putBounded(cache, request, response) {
  const keys = await cache.keys()
  if (keys.length >= MAX_IMAGE_ENTRIES) await cache.delete(keys[0])
  await cache.put(request, response)
}
