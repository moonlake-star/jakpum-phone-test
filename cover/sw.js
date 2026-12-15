// 노래 영상 — 늘 새 것을 먼저 받고, 인터넷이 안 될 때만 보관한 것을 씀(새 버전이 옛 캐시에 막히지 않게)
const C = "cover-shell";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  if (e.request.method === "POST" && new URL(e.request.url).pathname.endsWith("/share-in")) return e.respondWith((async () => {   // 공유로 받은 노래를 잠시 보관하고 앱을 엶
    const k = "in-" + Date.now();
    try { const f = (await e.request.formData()).getAll("f").find((x) => x && x.size); if (!f) throw 0; await (await caches.open("cover-share")).put(k, new Response(f, { headers: { "content-type": f.type || "audio/mpeg", "x-name": encodeURIComponent(f.name || "노래.mp3") } })); } catch { return Response.redirect("./?share=fail", 303); }
    return Response.redirect("./?share=" + k, 303);
  })());
  const u = new URL(e.request.url); if (e.request.method !== "GET" || !(u.origin === location.origin || /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))) return;
  const font = u.hostname === "fonts.gstatic.com" || /\/vendor\//.test(u.pathname);
  e.respondWith((async () => { const c = await caches.open(C); if (font) { const r = await c.match(e.request); if (r) return r; } try { const r = await fetch(e.request, u.origin === location.origin && !font ? { cache: "no-cache" } : undefined); if (r.status === 200) e.waitUntil(c.put(e.request, r.clone()).catch(() => {})); return r; } catch (x) { const r = await c.match(e.request, { ignoreSearch: true }); if (r) return r; throw x; } })());
});
