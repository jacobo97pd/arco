// Arco offline y carga rápida.
//  · Páginas y código propios: primero la red (siempre la última versión); sin conexión, la copia guardada.
//  · Vídeos, imágenes, el modelo de MediaPipe y librerías de CDN: primero la copia guardada (no cambian).
//  · El servidor de la clínica (Supabase) nunca se guarda: siempre red.
const VERSION = "arco-v4";
const BASE = ["app.html", "privacidad.html", "motor.js", "coach-core.js", "catalogo.js", "nube.js", "config.js", "fichas.js", "manifest.webmanifest", "icons/arco-192.png"];
const FIJOS = /\.(mp4|jpg|png|task|wasm)$|cdn\.jsdelivr\.net|storage\.googleapis\.com|fonts\.(googleapis|gstatic)\.com/;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.hostname.endsWith("supabase.co") || req.headers.has("range")) return;
  if (FIJOS.test(url.href)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok) { const copia = res.clone(); caches.open(VERSION).then(c => c.put(req, copia)); }
      return res;
    })));
  } else if (url.origin === location.origin) {
    e.respondWith(fetch(req).then(res => {
      if (res.ok) { const copia = res.clone(); caches.open(VERSION).then(c => c.put(req, copia)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true })));
  }
});
