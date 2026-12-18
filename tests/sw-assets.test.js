// (11/16 속도) 서비스 워커: ?v= 붙은 .js만 캐시, HTML·데이터·버전 없는 파일은 건드리지 않음 — 선생님·수강생 sw 둘 다
const fs = require("fs"), vm = require("vm"), assert = require("assert");
const ORIGIN = "https://x.github.io";
function load(file) {
  const store = new Map(), handlers = {}; let fetches = 0;
  const cache = { match: async (r) => store.get(r.url), put: async (r, res) => { store.set(r.url, res); }, keys: async () => [...store.keys()].map((u) => ({ url: u })), delete: async (r) => store.delete(r.url) };
  const mkRes = (u) => ({ ok: true, type: "basic", url: u, clone() { return this; } });
  const sb = { self: { addEventListener: (t, f) => (handlers[t] = f), skipWaiting() {}, clients: { claim() {} }, location: { origin: ORIGIN } },
    caches: { open: async () => cache, keys: async () => [], delete: async () => true }, URL, Date, Math, JSON, String, Promise, Set, Error, Request: class { constructor(u) { this.url = u; } }, Response: class {},
    fetch: async (r) => { fetches++; return mkRes(r.url); } };
  vm.runInNewContext(fs.readFileSync(__dirname + "/../" + file, "utf8"), sb);
  const run = async (url, method = "GET") => { let out; handlers.fetch({ request: { url, method }, respondWith: (p) => (out = p) }); return out; };
  return { run, store, fetches: () => fetches };
}
(async () => {
  for (const f of ["teacher/sw.js", "student/sw.js"]) {
    const e = load(f), js = ORIGIN + "/jakpum-phone-test/tune.js?v=20261116-1205";
    assert.ok(await e.run(js), f + ": 버전 붙은 js는 처리"); assert.strictEqual(e.fetches(), 1);
    await e.run(js); assert.strictEqual(e.fetches(), 1, f + ": 두 번째는 캐시(네트워크 안 감)");
    assert.strictEqual(await e.run(ORIGIN + "/jakpum-phone-test/tune.js?v=NEW") !== undefined, true); assert.strictEqual(e.fetches(), 2, f + ": 버전 바뀌면 새로 받음");
    assert.strictEqual(await e.run(ORIGIN + "/jakpum-phone-test/student/index.html?v=1"), undefined, f + ": HTML은 캐시 안 함");
    assert.strictEqual(await e.run(ORIGIN + "/jakpum-phone-test/lesson-replies.js"), undefined, f + ": 버전 없는 js는 안 건드림");
    assert.strictEqual(await e.run("https://www.googleapis.com/drive/v3/files/x.js?v=1"), undefined, f + ": 다른 사이트는 안 건드림");
    assert.strictEqual(await e.run(js, "POST"), undefined);
  }
  assert.ok(fs.readFileSync(__dirname + "/../student/index.html", "utf8").includes('serviceWorker.register("./sw.js")'), "수강생 앱이 sw 등록");
  {   // (12/18) 첫 실험 화면의 서비스 워커가 다른 앱 보관함의 옛 play.js를 연습 천재에 내주던 것
    const h = {}, gone = [], src = fs.readFileSync(__dirname + "/../sw.js", "utf8"), base = ORIGIN + "/jakpum-phone-test/";
    vm.runInNewContext(src, { self: { addEventListener: (t, f) => (h[t] = f), skipWaiting() {}, clients: { claim: async () => {} }, registration: { scope: base }, location: { origin: ORIGIN } }, URL, Promise, Date, Math, JSON, String, Set,
      caches: { match: async () => "옛 파일", open: async () => ({ match: async () => "내 파일" }), keys: async () => ["p0a-shell-v6", "p0a-shared-files", "vn-shared-files", "vn-student-assets-v1"], delete: async (k) => gone.push(k) }, fetch: async () => "새 파일" });
    const get = async (p) => { let o; h.fetch({ request: { url: base + p, method: "GET" }, respondWith: (x) => (o = x) }); return o; };
    for (const p of ["play.js?v=1", "pitch/?embed=1", "pitch/index.html", "s/index.html", "tune.js?v=2"]) assert.strictEqual(await get(p), undefined, "손대지 않음 " + p);
    assert.strictEqual(await get("index.html"), "내 파일"); assert.ok(!src.includes("caches.match("), "모든 보관함에서 찾지 않음");
    let w; h.activate({ waitUntil: (x) => (w = x) }); await w; assert.deepStrictEqual(gone, ["p0a-shell-v6"], "선생님 앱이 받아 둔 공유 녹음은 안 지움");
  }
  console.log("sw-assets OK");
})().catch((e) => { console.error(e); process.exit(1); });
