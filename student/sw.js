// 보컬노트(수강생) 서비스 워커 — (11/16 속도) 주소에 ?v=가 붙은 같은 사이트 스크립트(.js)만 캐시. 화면(HTML)·데이터는 캐시하지 않음.
const ASSETS = 'vn-student-assets-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
const isVersionedAsset = (u) => u.origin === self.location.origin && /\.js$/.test(u.pathname) && u.searchParams.has('v');
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method === 'GET' && isVersionedAsset(url)) e.respondWith(assetFirst(e.request));
});
async function assetFirst(req) {
  try {
    const c = await caches.open(ASSETS), hit = await c.match(req);
    if (hit) return hit;
    const r = await fetch(req);
    if (r && r.ok && r.type === 'basic') { c.put(req, r.clone()).catch(() => {}); const ks = await c.keys(); for (let i = 0; i < ks.length - 30; i++) c.delete(ks[i]); }
    return r;
  } catch (err) { return fetch(req); }
}
// (12/10 사용자 '카톡 링크 안 보내도 새 피드백이 알림으로') 새 노트 알림 — 서버는 본문 없이 보내고 글은 여기 고정(노트 내용은 알림 서버를 안 지나감)
self.addEventListener('push', (e) => {
  e.waitUntil(self.registration.showNotification('🆕 새 레슨 노트가 왔어요', { body: '선생님이 레슨 노트를 올렸어요 · 눌러서 확인해 보세요', icon: '../brand/app-192.png?v=20261209V', badge: '../brand/badge-96.png?v=20261210B', tag: 'vn-new-note', renotify: true }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  // (12/14 사용자 '알림 누르면 해당 페이지로') 새 노트 알림 = 홈이 아니라 '새 노트'를 바로 엶(?new=1 → 앱이 안 읽은 가장 최근 노트, 없으면 가장 최근 노트를 폄. 알림 본문이 비어 있어 레슨 id는 앱이 로그인 뒤 정함)
  const url = new URL('./?new=1', self.registration.scope).href, scope = new URL('./', self.registration.scope).href;
  // (12/24 사용자 '여전히 해당 페이지로 안 열림') 우편함: 누른 시각을 캐시(sn-deep)에 3분 남김 — 아이폰이 ?new=1을 무시하고 첫 화면을 열거나 메시지가 사라져도 앱이 열릴 때·다시 보일 때 새 노트로
  const box = Promise.resolve().then(() => caches.open('sn-deep')).then((c) => c.put(new Request('./__deep'), new Response(JSON.stringify({ at: Date.now() }), { headers: { 'Content-Type': 'application/json' } }))).catch(() => {});
  e.waitUntil(box.then(() => self.clients.matchAll({ type: 'window', includeUncontrolled: true })).then(async (cs) => {
    for (const c of cs) if (c.url.startsWith(scope) && 'focus' in c) {
      try { await c.focus(); } catch (err) { break; }
      try { return await c.navigate(url); } catch (err) { c.postMessage({ type: 'sn-open', url }); return; }   // navigate가 안 되는 기기: 앱이 메시지로 직접 열기
    }
    return self.clients.openWindow(url);
  }));
});
