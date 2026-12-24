// 보컬노트(선생님) 서비스 워커
// 역할: 카톡 등에서 '공유'한 과제 녹음 파일을 받아 잠시 보관 → 화면이 드라이브에 올림.
// 화면 자체는 캐시하지 않는다(항상 최신 화면).
// 보관 규칙: 공유 한 번 = 묶음 하나(./shared/<묶음ID>/…). 새 공유가 와도 이전 묶음은 지우지 않는다.
// 지우는 것은 화면이 '드라이브 업로드 성공'을 확인한 뒤 묶음 단위로만 한다.
const SHARED = 'vn-shared-files';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method === 'POST' && url.pathname.endsWith('/teacher/share')) e.respondWith(handleShare(e.request));
  else if (e.request.method === 'GET' && isVersionedAsset(url)) e.respondWith(assetFirst(e.request));
});
// (11/16 속도) 주소에 ?v=가 붙은 같은 사이트 스크립트(.js)만 '있으면 바로' 사용 — 버전이 바뀌면 주소가 달라 새로 받음. 화면(HTML)은 절대 캐시하지 않음
const ASSETS = 'vn-assets-v1';
const isVersionedAsset = (u) => u.origin === self.location.origin && /\.js$/.test(u.pathname) && u.searchParams.has('v');
async function assetFirst(req) {
  try {
    const c = await caches.open(ASSETS), hit = await c.match(req);
    if (hit) return hit;
    const r = await fetch(req);
    if (r && r.ok && r.type === 'basic') { c.put(req, r.clone()).catch(() => {}); const ks = await c.keys(); for (let i = 0; i < ks.length - 30; i++) c.delete(ks[i]); }
    return r;
  } catch (err) { return fetch(req); }
}
async function handleShare(request) {
  const batch = `b${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const meta = { batch, receivedAt: new Date().toISOString(), files: [], text: '' };
  let c = null;
  try {
    c = await caches.open(SHARED);
    const form = await request.formData();
    meta.text = String(form.get('text') || form.get('title') || '');
    const files = form.getAll('media').filter((f) => f && typeof f === 'object' && 'size' in f);
    for (let i = 0; i < files.length; i++) {
      await c.put(new Request(`./shared/${batch}/${i}`), new Response(files[i], { headers: { 'Content-Type': files[i].type || 'application/octet-stream' } }));
      meta.files.push({ i, name: files[i].name, type: files[i].type, size: files[i].size, lastModified: files[i].lastModified });
    }
  } catch (err) { meta.error = String(err && err.message || err); }   // 용량 부족 등: 저장된 만큼만 meta에 남기고 화면에 알린다
  try {
    if (c) await c.put(new Request(`./shared/${batch}/meta.json`), new Response(JSON.stringify(meta), { headers: { 'Content-Type': 'application/json' } }));
  } catch (err) { /* meta도 못 쓰면 화면에는 '받은 파일 없음'이 보인다 — 이전 묶음은 그대로 */ }
  return Response.redirect('./?shared=1', 303);
}

// (12/03) 폰 알림(웹 푸시): 윈드 서버가 보낸 알림을 띄우고, 누르면 앱을 엶. 내용 = {title, body, url, tag}
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || '보컬노트', { body: d.body || '', tag: d.tag || undefined, icon: '../brand/app-192.png?v=20261209V', badge: '../brand/badge-96.png?v=20261210B', data: { url: d.url || './?go=home' } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close(); const nid = Date.now().toString(36) + Math.random().toString(36).slice(2, 6), u0 = new URL((e.notification.data && e.notification.data.url) || './?go=home', self.registration.scope);
  u0.searchParams.set('nid', nid); const url = u0.href;
  // (12/24 사용자 '여전히 해당 페이지로 안 열림') 우편함: 누른 주소를 캐시(vn-deep)에 3분 남김 — 아이폰이 주소를 무시하고 첫 화면을 열거나, 열린 앱에 보낸 메시지가 사라져도 앱이 열릴 때·다시 보일 때 꺼내 엶
  const box = Promise.resolve().then(() => caches.open('vn-deep')).then((c) => c.put(new Request('./__deep'), new Response(JSON.stringify({ url, id: nid, at: Date.now() }), { headers: { 'Content-Type': 'application/json' } }))).catch(() => {});
  // (12/09 사용자) 알림 = 그 화면 열기. 앱이 열려 있으면 새로고침 없이 주소만 보내고(postMessage), 닫혀 있으면 그 주소로 새로 엶
  // (12/14 점검) focus()가 거부돼도(아이폰 등) 새 창으로 이어서 열고, 앱 범위가 아닌 창은 건드리지 않음
  e.waitUntil(box.then(() => self.clients.matchAll({ type: 'window', includeUncontrolled: true })).then(async (cs) => {
    for (const c of cs) if (c.url.startsWith(self.registration.scope)) { c.postMessage({ type: 'vn-open', url, id: nid }); try { return await c.focus(); } catch (err) { break; } }
    // (12/14) 같은 앱의 다른 화면(연습 천재 단독 화면 등 — 이 범위 밖)에 있으면 그 화면이 알림 주소로 넘어가게 알리고, 새 창도 엶(안드로이드는 열린 앱을 앞으로)
    const root = new URL('../', self.registration.scope).href;
    for (const c of cs) if (c.url.startsWith(root)) { try { c.postMessage({ type: 'vn-open', url, id: nid }); } catch (err) {} }
    return self.clients.openWindow(url);
  }));
});
