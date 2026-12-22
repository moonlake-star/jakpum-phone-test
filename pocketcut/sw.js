// 포켓컷 검수 앱 설치용(12/23 '설치할 수 없습니다'). 아무것도 가로채지 않는다 — 영상 보관은 화면이 Cache Storage로 직접 한다.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
