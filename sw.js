/* 生日祝福墙 Service Worker：网络优先，失败回退缓存（子路径安全） */
const CACHE = "wishwall-v4";
const SCOPE = self.registration.scope;
const CORE = [SCOPE, SCOPE + "index.html"];
self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE).catch(() => {})));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
function put(req, res) {
  if (!res || !res.ok) return res;
  const copy = res.clone();
  caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
  return res;
}
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (/\/api\//.test(url.pathname)) return;
  if (req.mode === "navigate" || /\.html$/.test(url.pathname)) {
    e.respondWith(fetch(req).then((r) => put(req, r)).catch(() => caches.match(req).then((h) => h || caches.match(SCOPE))));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => {
    const net = fetch(req).then((r) => put(req, r)).catch(() => hit);
    return hit || net;
  }));
});
