const CACHE_NAME = "sajadah-paper-art-v22";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./mosque-1.jpg",
  "./mosque-2.jpg",
  "./mosque-3.jpg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        ASSETS.map((asset) =>
          fetch(asset, { cache: "no-cache" })
            .then((res) => (res && res.ok ? cache.put(asset, res) : null))
            .catch(() => null)
        )
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

function isNetworkFirstRequest(request, url) {
  if (request.mode === "navigate") return true;
  const path = url.pathname.toLowerCase();
  return (
    path.endsWith("/") ||
    path.endsWith("/index.html") ||
    path.endsWith("/manifest.json")
  );
}

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== location.origin) return;

  // Jangan intercept sw.js sendiri agar browser selalu cek versi terbaru
  if (url.pathname.toLowerCase().endsWith("/sw.js")) return;

  if (isNetworkFirstRequest(event.request, url)) {
    // Network-First: selalu ambil versi terbaru dari server/GitHub Pages saat online
    event.respondWith(
      fetch(event.request, { cache: "no-cache" })
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return res;
        })
        .catch(() =>
          caches.match(event.request).then(
            (cached) =>
              cached ||
              (event.request.mode === "navigate"
                ? caches.match("./index.html")
                : undefined)
          )
        )
    );
    return;
  }

  // Stale-While-Revalidate: aset statis (ikon & gambar) tetap instan & ikut tersegarkan
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
