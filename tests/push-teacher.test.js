// (12/03) 선생님 폰 알림(웹 푸시) — 구독을 _시스템/푸시구독.json에, 서비스 워커가 push·클릭 처리
const assert = require("assert"), fs = require("fs");
const T = fs.readFileSync(__dirname + "/../teacher/index.html", "utf8"), W = fs.readFileSync(__dirname + "/../teacher/sw.js", "utf8");
assert.ok(/const PUSH_FILE = "푸시구독\.json";/.test(T) && /id="pushBox"/.test(T) && /paintPushBox\(\)/.test(T));
assert.ok(/applicationServerKey: b64u\(doc\.vapid_public\)/.test(T), "공개 키만 앱에");
assert.ok(!/vapid_private|privateKey/.test(T), "비밀 키는 앱에 없음");
assert.ok(/addEventListener\('push'/.test(W) && /addEventListener\('notificationclick'/.test(W));
new Function(W.replace(/self\./g, "globalThis.__s.")); // 문법
console.log("push-teacher ok");
// (12/03 사용자 '기본이 켜짐이어야') 폰 알림 기본 켜짐 — 끈 기기만 꺼짐, 허용 전엔 '알림 허용하기' 한 번
{
  const src = require("fs").readFileSync(require("path").join(__dirname, "../teacher/index.html"), "utf8");
  const assert = require("assert");
  assert.ok(/const pushWanted = \(\) => LS\.get\("vn_push_on"\) !== 0;/.test(src));
  assert.ok(/id="pushAllow"/.test(src) && /perm === "granted"/.test(src));
  console.log("push default-on ok");
}
