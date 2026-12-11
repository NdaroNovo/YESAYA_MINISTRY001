// Service worker ya YESAYA MINISTRY.
// - Faili za app (/_next/static, icons) zinahifadhiwa ili app ifunguke haraka.
// - Kurasa zinachukuliwa mtandaoni kwanza; mtandao ukikatika, nakala ya mwisho inaonyeshwa.
// - Maombi ya API (/api/*) HAYAHIFADHIWI kamwe: data inatoka server moja kwa moja.
const CACHE = "yesaya-v1"
const PRECACHE = ["/", "/login", "/download", "/icons/icon-192.png", "/icons/icon-512.png"]

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()))
})

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener("fetch", (event) => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(cacheFirst(request))
  } else if (request.mode === "navigate") {
    event.respondWith(networkFirst(request))
  }
})

async function cacheFirst(request) {
  const cached = await caches.match(request)
  if (cached) return cached
  const response = await fetch(request)
  if (response.ok) (await caches.open(CACHE)).put(request, response.clone())
  return response
}

async function networkFirst(request) {
  try {
    const response = await fetch(request)
    if (response.ok) (await caches.open(CACHE)).put(request, response.clone())
    return response
  } catch {
    return (await caches.match(request)) || (await caches.match("/")) || Response.error()
  }
}
