// 노래 영상 — 늘 새 것을 먼저 받고, 인터넷이 안 될 때만 보관한 것을 씀(새 버전이 옛 캐시에 막히지 않게)
const C = "cover-shell";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || !(u.origin === location.origin || /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))) return;
  const font = u.hostname === "fonts.gstatic.com" || /\/vendor\//.test(u.pathname);
  e.respondWith((async () => { const c = await caches.open(C); if (font) { const r = await c.match(e.request); if (r) return r; } try { const r = await fetch(e.request, u.origin === location.origin && !font ? { cache: "no-cache" } : undefined); if (r.status === 200) e.waitUntil(c.put(e.request, r.clone()).catch(() => {})); return r; } catch (x) { const r = await c.match(e.request, { ignoreSearch: true }); if (r) return r; throw x; } })());
});
