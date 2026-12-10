// (12/10 사용자 '카톡 링크 안 보내도 새 피드백이 알림으로') 수강생 앱: 알림 받기 카드·구독 저장·서비스 워커 알림·아이폰 안내·매니페스트
const fs = require("fs"), path = require("path"), assert = require("assert");
const H = fs.readFileSync(path.join(__dirname, "../student/index.html"), "utf8"), W = fs.readFileSync(path.join(__dirname, "../student/sw.js"), "utf8");
const M = JSON.parse(fs.readFileSync(path.join(__dirname, "../student/manifest.webmanifest"), "utf8"));
assert.ok(H.includes('${newBar}<div id="pushBox"></div>') && H.includes("try { pushPaint(); } catch {}"), "노트 목록 맨 위에 알림 칸");
assert.ok(H.includes('reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uBytes(k.key) })'), "공개 키로 구독");
assert.ok(H.includes('await call("push_sub", { sub: s_.toJSON()'), "구독은 로그인한 본인으로 서버에 저장");
assert.ok(H.includes('call("push_sub", { sub: sub.toJSON(), off: true })') && H.includes("sub.unsubscribe()"), "끄기");
assert.ok(/isIOS\(\) && !isStandalone\(\)/.test(H) && H.includes("홈 화면에 추가"), "아이폰은 홈 화면에 추가 안내");
assert.ok(H.includes('<link rel="manifest" href="manifest.webmanifest">') && M.display === "standalone" && M.start_url === "./", "매니페스트");
assert.ok(/addEventListener\('push'[\s\S]*showNotification\('🆕 새 레슨 노트가 왔어요'/.test(W), "푸시가 오면 늘 알림(빈 본문)");
assert.ok(/addEventListener\('notificationclick'[\s\S]*openWindow\(url\)/.test(W), "알림 누르면 앱 열기");
assert.ok(/badge: '\.\.\/brand\/badge-96\.png\?v=\w+'/.test(W), "상태표시줄 작은 알림 아이콘은 단색 badge-96(색 있는 앱 아이콘이면 흰 네모로 보임)");
const b64 = new Function(H.slice(H.indexOf("function b64uBytes"), H.indexOf("\n", H.indexOf("function b64uBytes"))) + "; return b64uBytes;")();
assert.deepStrictEqual(Array.from(b64("AQID_-8")), [1, 2, 3, 255, 239], "base64url → 바이트");
console.log("student-push ok");
