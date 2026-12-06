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
  assert.ok(/const pushWanted = \(\) => true;/.test(src) && !src.includes('id="pushOn"') && !src.includes("이 기기에서 폰 알림 받기"), "(12/06) 체크 없이 기본 켜짐");
  const box = src.slice(src.indexOf("async function paintPushBox("), src.indexOf("function paintLaBox("));
  assert.ok(!box.includes("OWN_BADGE") && !box.includes("ownerOnly") && !box.includes("isStaffApp()) { box.innerHTML"), "(12/06) 원장 전용 아님");
  assert.ok(src.includes('who: typeof isStaffApp === "function" && isStaffApp() ? "staff" : "owner"'), "강사 기기는 staff로(서버가 그 강사 수강생 알림만)");
  assert.ok(/id="pushAllow"/.test(src) && /perm === "granted"/.test(src));
  console.log("push default-on ok");
}
// (12/03 코덱스 A~D) 읽기 실패면 저장 안 함 · 서버 키 바뀌면 재구독 · 기기 식별자로 지우기 · 켜짐은 실제 구독+파일 기준
(async () => {
  const s = T.indexOf("async function pushDoc()"), e = T.indexOf("const pushWanted");
  const code = T.slice(s, e);
  const mk = (st) => {
    const store = {}, LS = { get: k => store[k], set: (k, v) => { store[k] = v; } };
    const sub = st.sub ? { endpoint: st.sub, options: { applicationServerKey: st.subKey }, toJSON() { return { endpoint: this.endpoint, keys: { p256dh: "x", auth: "y" } }; }, unsubscribe: async () => { st.unsubs = (st.unsubs || 0) + 1; } } : null;
    const reg = { pushManager: { getSubscription: async () => sub, subscribe: async (o) => ({ endpoint: "NEW", options: o, toJSON() { return { endpoint: "NEW", keys: {} }; } }) } };
    const env = { LS, cfg: { _configId: "C" }, DRIVE: "", api: async () => ({ json: async () => ({ parents: ["P"] }) }),
      list: async () => st.file ? [{ id: "F", name: "푸시구독.json" }] : [], readJSON: async () => { if (st.readFail) throw new Error("x"); return JSON.parse(JSON.stringify(st.file)); },
      writeJSON: async (p, n, d) => { st.written = d; }, navigator: { serviceWorker: { ready: Promise.resolve(reg) }, userAgent: "t" },
      Notification: { requestPermission: async () => "granted" }, atob: (x) => Buffer.from(x, "base64").toString("binary") };
    const f = new Function(...Object.keys(env), "const PUSH_FILE = \"푸시구독.json\";" + code + "; return { pushDoc, pushToggle, pushReal, pushDev };");
    return { api: f(...Object.values(env)), LS };
  };
  // A) 읽기 실패 → 끄기도 저장하지 않음
  const a = { file: { vapid_public: "AQID", subs: [{ endpoint: "OTHER" }] }, readFail: true };
  await assert.rejects(mk(a).api.pushToggle(false)); assert.strictEqual(a.written, undefined);
  // B) 기존 구독 키가 다르면 해지 후 새로 구독
  const b = { file: { vapid_public: "AQID", subs: [] }, sub: "OLD", subKey: new Uint8Array([9, 9, 9]).buffer };
  await mk(b).api.pushToggle(true); assert.strictEqual(b.unsubs, 1); assert.deepStrictEqual(b.written.subs.map(x => x.endpoint), ["NEW"]);
  // D) 브라우저 구독이 없어도 이 기기(dev) 것은 지우고, 다른 기기 것과 공개 키는 남김
  const d = { file: { vapid_public: "AQID", subs: [{ endpoint: "MINE", dev: "dev1" }, { endpoint: "OTHER", dev: "dev2" }] } };
  const D = mk(d); D.LS.set("vn_push_dev", "dev1"); await D.api.pushToggle(false);
  assert.deepStrictEqual(d.written.subs.map(x => x.endpoint), ["OTHER"]); assert.strictEqual(d.written.vapid_public, "AQID");
  // C) 실제 구독이 파일에 있고 키가 같아야 켜짐
  const c = { file: { vapid_public: "AQID", subs: [{ endpoint: "S" }] }, sub: "S", subKey: new Uint8Array([1, 2, 3]).buffer };
  assert.strictEqual(await mk(c).api.pushReal(), true);
  const c2 = { file: { vapid_public: "AQID", subs: [] }, sub: "S", subKey: new Uint8Array([1, 2, 3]).buffer };
  assert.strictEqual(await mk(c2).api.pushReal(), false);
  console.log("push A~D ok");
})().catch(e => { console.error(e); process.exit(1); });
