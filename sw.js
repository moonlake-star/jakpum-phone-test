// 보컬노트 폰 실험 — 서비스 워커
// 역할: (1) 다른 앱(삼성 녹음 앱 등)이 공유한 파일을 받아 저장 (2) 페이지 오프라인 캐시
const SHELL_CACHE = 'p0a-shell-v7';   // (12/10 야간점검) 12/09 앱 아이콘·첫 화면 문구 교체(#1195·#1202)가 옛 캐시에 막히지 않게
const SHARED_CACHE = 'p0a-shared-files';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png',
  './sample.mp3', './sample.m4a'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL_CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) {
      if (k.startsWith('p0a-shell-') && k !== SHELL_CACHE) await caches.delete(k);   // 내 것만 지움 — 선생님 앱이 받아 둔 공유 녹음(vn-shared-files) 같은 다른 앱 보관함은 건드리지 않음
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method === 'POST' && url.pathname.endsWith('/share-target')) {
    e.respondWith(handleShare(e.request));
    return;
  }
  if (e.request.method === 'GET' && url.origin === self.location.origin) {
    /* (12/18 사용자 '이거 두 개는 언제 해줄래') 예전엔 모든 보관함에서 ?v=를 무시하고 찾아, 수강생 앱이 저장해 둔 옛 play.js를 연습 천재에 영영 내줬음
       → 이 실험 화면의 파일(SHELL)과 공유받은 파일만, 각자의 보관함에서만 내줌. 나머지는 전혀 손대지 않음 */
    const rel = './' + url.pathname.slice(new URL(self.registration.scope).pathname.length), box = SHELL.includes(rel) ? SHELL_CACHE : rel.startsWith('./shared/') ? SHARED_CACHE : null;
    if (box) e.respondWith(caches.open(box).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
  }
});

// 새 공유가 오면 직전 공유분(./shared/N, ./shared/meta.json)을 ./shared/old-<시각>/ 아래로 복사해 둔다(삭제 없음).
async function archivePrevious(shared) {
  const metaReq = new Request('./shared/meta.json');
  const m = await shared.match(metaReq);
  if (!m) return;
  const tag = `old-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const prev = await m.clone().json().catch(() => ({ files: [] }));
  for (const f of prev.files || []) {
    const r = await shared.match(new Request(`./shared/${f.index}`));
    if (r) await shared.put(new Request(`./shared/${tag}/${f.index}`), r);
  }
  await shared.put(new Request(`./shared/${tag}/meta.json`), m);
}

async function handleShare(request) {
  const started = Date.now();
  const meta = { receivedAt: new Date().toISOString(), files: [], fieldNames: [], error: null };
  const shared = await caches.open(SHARED_CACHE);
  try {
    const form = await request.formData();
    meta.fieldNames = [...new Set([...form.keys()])];
    meta.title = String(form.get('title') || '');
    meta.text = String(form.get('text') || '');
    meta.url = String(form.get('url') || '');
    const files = form.getAll('audio').filter((f) => f && typeof f === 'object' && 'size' in f);
    await archivePrevious(shared);   // 이전 공유분은 지우지 않고 보관 폴더로 옮김
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      await shared.put(new Request(`./shared/${i}`),
        new Response(f, { headers: { 'Content-Type': f.type || 'application/octet-stream' } }));
      meta.files.push({ index: i, name: f.name, type: f.type, size: f.size, lastModified: f.lastModified });
    }
  } catch (err) {
    meta.error = String((err && err.message) || err);
  }
  meta.processingMs = Date.now() - started;
  await shared.put(new Request('./shared/meta.json'),
    new Response(JSON.stringify(meta), { headers: { 'Content-Type': 'application/json' } }));
  return Response.redirect('./?shared=1', 303);
}
