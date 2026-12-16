// (12/14 사용자 '폰 알림을 눌렀을 때 바로 해당 페이지로') 알림 클릭 재현: 선생님·수강생 서비스워커의 notificationclick을 실제 코드로 실행
// 앱 열림/닫힘 · focus 거부 · navigate 불가 · 로그인 이동 뒤 주소 유지까지
const fs = require("fs"), vm = require("vm"), assert = require("assert");
const J = (x) => JSON.parse(JSON.stringify(x)); const R = (f) => fs.readFileSync(__dirname + "/../" + f, "utf8");
const SCOPE_T = "https://x.github.io/jakpum-phone-test/teacher/", SCOPE_S = "https://x.github.io/jakpum-phone-test/student/";

function sw(file, scope, clients, opts = {}) {
  const handlers = {}, shown = [], opened = [];
  const self = { addEventListener: (t, f) => (handlers[t] = f), skipWaiting() {}, registration: { scope, showNotification: (t, o) => { shown.push([t, o]); return Promise.resolve(); } },
    clients: { claim() {}, matchAll: async () => clients, openWindow: async (u) => { opened.push(u); return {}; } }, location: { origin: new URL(scope).origin } };
  vm.runInNewContext(R(file), { self, URL, Promise, JSON, Date, Math, String, Set, Error, console, caches: {} });
  const click = async (data) => { let p; const n = { closed: false, data, close() { this.closed = true; } };
    handlers.notificationclick({ notification: n, waitUntil: (x) => (p = x) }); await p; return n; };
  return { click, opened, shown, push: (payload) => { let p; handlers.push({ data: payload === undefined ? null : { json: () => payload, text: () => "" }, waitUntil: (x) => (p = x) }); return p; } };
}
const win = (url, o = {}) => { const w = { url, msgs: [], focused: 0, navigated: [], postMessage: (m) => w.msgs.push(m), focus: async () => { if (o.focusFails) throw new Error("denied"); w.focused++; return w; },
  navigate: async (u) => { if (o.noNavigate) throw new Error("x"); w.navigated.push(u); return w; } }; return w; };

(async () => {
  // ── 선생님 앱 ──
  let t = sw("teacher/sw.js", SCOPE_T, []);
  await t.click({ url: "./?go=lesson&sid=S1&lesson=F1" });
  assert.deepStrictEqual(t.opened, [SCOPE_T + "?go=lesson&sid=S1&lesson=F1"], "앱 닫힘 → 그 레슨 주소로 새로 엶");
  t = sw("teacher/sw.js", SCOPE_T, []); await t.click(undefined);
  assert.deepStrictEqual(t.opened, [SCOPE_T + "?go=home"], "주소 없는 알림도 목록 주소(빈 './' 아님)");
  const w1 = win(SCOPE_T + "?go=cal");
  t = sw("teacher/sw.js", SCOPE_T, [win("https://other.site/"), w1]); await t.click({ url: "./?go=stu&sid=S1&tab=subs" });
  assert.deepStrictEqual(J(w1.msgs), [{ type: "vn-open", url: SCOPE_T + "?go=stu&sid=S1&tab=subs" }]); assert.strictEqual(w1.focused, 1); assert.deepStrictEqual(t.opened, [], "앱 열림 → 새로고침 없이 주소만 전달");
  const w2 = win(SCOPE_T, { focusFails: true });
  t = sw("teacher/sw.js", SCOPE_T, [w2]); await t.click({ url: "./?brief=S1" });
  assert.deepStrictEqual(t.opened, [SCOPE_T + "?brief=S1"], "focus가 거부돼도 새 창으로 이어서 엶");
  // 알림 표시: 본문의 url이 클릭 데이터로 그대로
  t = sw("teacher/sw.js", SCOPE_T, []); await t.push({ title: "보컬노트", body: "b", url: "./?go=stu&sid=S1&tab=mk", tag: "makeup" });
  assert.strictEqual(t.shown[0][1].data.url, "./?go=stu&sid=S1&tab=mk"); await t.push({ title: "x" }); assert.strictEqual(t.shown[1][1].data.url, "./?go=home", "url 없는 알림 기본 = 목록");

  // ── 선생님 앱 화면: 열린 앱이 받은 주소 처리 · 로그인 이동 뒤 주소 유지 ──
  const T = require("./_teacher.js")();
  const msg = T.slice(T.indexOf('navigator.serviceWorker.addEventListener("message"'), T.indexOf("async function openStudent(sid, tab) {"));
  const calls = []; let handler;
  const ctx = { savedToken: () => "T", navigator: { serviceWorker: { addEventListener: (_, f) => (handler = f) } }, cfg: { students: { S1: {} } }, hasDeepLink: (u) => /[?&](go|brief)=/.test(u), openDeep: async (u) => calls.push(["deep", u]), renderList: () => calls.push(["home"]), location: { href: "" } };
  vm.createContext(ctx); vm.runInContext(msg, ctx);
  handler({ data: { type: "vn-open", url: "https://x/teacher/?go=cal" } }); handler({ data: { type: "vn-open", url: "https://x/teacher/" } }); handler({ data: { type: "other", url: "x" } });
  assert.deepStrictEqual(J(calls), [["deep", "https://x/teacher/?go=cal"], ["home"]], "주소 있으면 그 화면, 없으면 목록(예전엔 아무 일도 안 일어남)");
  ctx.cfg = null; handler({ data: { type: "vn-open", url: "https://x/teacher/?go=songs" } }); assert.strictEqual(ctx.location.href, "https://x/teacher/?go=songs", "로그인 전 화면이면 그 주소로 다시 열기");
  // (12/14 사용자 '여전히 안 됨') 출입증이 끝난 채 열려 있던 앱: 조용히 실패하지 않고 그 주소로 다시 열기('한 번 누르면 알림 화면')
  ctx.cfg = { students: { S1: {} } }; ctx.savedToken = () => null; ctx.location = {}; handler({ data: { type: "vn-open", url: "https://x/teacher/?go=stu&sid=S1" } });
  assert.strictEqual(ctx.location.href, "https://x/teacher/?go=stu&sid=S1", "출입증 끝난 앱도 그 주소로");
  assert.ok(T.includes('if (hasDeepLink()) deepLink();   // (12/14') && T.includes("🔔 화면을 한 번 누르면 알림 화면이 열려요"), "목록 다 받기 전에 바로 그 화면 · 출입증 끝났으면 무엇이 열리는지 안내");
  const ls = {}; const LS = { get: (k) => ls[k] ?? null, set: (k, v) => (ls[k] = v) };
  const lr = T.slice(T.indexOf("function loginRedirect("), T.indexOf("(function takeRedirectToken()")), tk = T.slice(T.indexOf("(function takeRedirectToken()"), T.indexOf("function savedToken()"));
  const L2 = { LS, URL, URLSearchParams, Date, CLIENT_ID: "c", SCOPE: "s", hasDeepLink: () => true, location: { origin: "https://x", pathname: "/teacher/", search: "?go=lesson&sid=S1&lesson=F1", hash: "", href: "" } };
  vm.createContext(L2); vm.runInContext(lr, L2); vm.runInContext("loginRedirect()", L2);
  assert.ok(L2.location.href.startsWith("https://accounts.google.com/") && !decodeURIComponent(L2.location.href).includes("go=lesson"), "구글 이동 주소에는 알림 주소가 안 실림(돌아올 때 사라짐)");
  assert.deepStrictEqual(ls.vn_rd_q && ls.vn_rd_q.s, "?go=lesson&sid=S1&lesson=F1", "이동 전에 알림 주소 저장");
  const replaced = []; const L3 = { LS, URLSearchParams, Date, location: { pathname: "/teacher/", search: "", hash: "#access_token=tok&expires_in=3600&state=vn_rd" }, history: { state: null, replaceState: (_, __, u) => replaced.push(u) } };
  vm.createContext(L3); vm.runInContext(tk, L3);
  assert.deepStrictEqual(replaced, ["/teacher/?go=lesson&sid=S1&lesson=F1"], "로그인 뒤 돌아오면 알림 주소 복원 → 그 레슨이 열림"); assert.strictEqual(ls.vn_rd_q, null, "한 번만 쓰고 지움");
  ls.vn_rd_q = { s: "?go=cal", at: Date.now() - 3600e3 }; replaced.length = 0; vm.runInContext(tk, L3);
  assert.deepStrictEqual(replaced, ["/teacher/"], "오래된(15분↑) 저장 주소는 쓰지 않음");

  // ── 수강생 앱 ──
  let s = sw("student/sw.js", SCOPE_S, []); await s.click();
  assert.deepStrictEqual(s.opened, [SCOPE_S + "?new=1"], "앱 닫힘 → 새 노트 바로 열기(예전: 홈)");
  const sw1 = win(SCOPE_S); s = sw("student/sw.js", SCOPE_S, [sw1]); await s.click();
  assert.deepStrictEqual(sw1.navigated, [SCOPE_S + "?new=1"]); assert.strictEqual(sw1.focused, 1); assert.deepStrictEqual(s.opened, []);
  const sw2 = win(SCOPE_S, { noNavigate: true }); s = sw("student/sw.js", SCOPE_S, [sw2]); await s.click();
  assert.deepStrictEqual(J(sw2.msgs), [{ type: "sn-open", url: SCOPE_S + "?new=1" }], "navigate 못 하는 기기는 앱이 직접 열도록 메시지");
  const sw3 = win(SCOPE_S, { focusFails: true }); s = sw("student/sw.js", SCOPE_S, [sw3]); await s.click();
  assert.deepStrictEqual(s.opened, [SCOPE_S + "?new=1"], "focus 거부 → 새 창");
  s = sw("student/sw.js", SCOPE_S, []); await s.push(); assert.strictEqual(s.shown[0][0], "🆕 새 레슨 노트가 왔어요", "본문 없는 푸시도 알림 표시");

  const SI = R("student/index.html");
  const nl = SI.slice(SI.indexOf("function newLessonId("), SI.indexOf("function applyPortal("));
  const C = { seenLocal: () => C.seen, URLSearchParams, data: null }; vm.createContext(C); vm.runInContext(nl, C);
  const L = [{ id: "c" }, { id: "b" }, { id: "a" }];
  C.seen = {}; assert.strictEqual(C.newLessonId(new URLSearchParams(""), L), "", "?new가 없으면 아무것도 안 함");
  let p = new URLSearchParams("new=1"); assert.strictEqual(C.newLessonId(p, L), "c", "안 읽은 가장 최근 노트"); assert.ok(!p.has("new"), "한 번 쓰면 지움(다시 안 열림)");
  C.seen = { c: 1 }; assert.strictEqual(C.newLessonId(new URLSearchParams("new=1"), L), "b", "읽은 건 건너뜀");
  C.seen = { c: 1, b: 1, a: 1 }; assert.strictEqual(C.newLessonId(new URLSearchParams("new=1"), L), "c", "다 읽었으면 가장 최근 노트");
  C.seen = {}; assert.strictEqual(C.newLessonId(new URLSearchParams("new=1"), [{ id: "x", seen_at: "t" }, { id: "y" }]), "y", "서버 읽음(seen_at)도 반영");
  // (12/14 사용자 '수강생 앱 알림도 해당 노트로 바로') 서버가 마지막으로 알린 노트가 있으면 그 노트(읽었어도)
  C.data = { last_push: "a" }; C.seen = { a: 1 }; assert.strictEqual(C.newLessonId(new URLSearchParams("new=1"), L), "a", "알린 그 노트");
  C.data = { last_push: "zz" }; C.seen = {}; assert.strictEqual(C.newLessonId(new URLSearchParams("new=1"), L), "c", "목록에 없으면 안 읽은 최근 노트"); C.data = null;
  assert.strictEqual(C.newLessonId(new URLSearchParams("new=1"), []), "", "노트 없으면 목록");
  assert.ok(SI.includes('const want = params.get("l") || newLessonId(params, data.lessons);'), "applyPortal이 새 노트 주소를 처리");
  assert.ok(SI.includes('const cj = params.has("new") ? null : portalCacheGet();'), "새 노트 알림은 지난 캐시를 쓰지 않음(캐시엔 새 노트가 없음)");
    // (12/14 사용자 '1시간 넘은 뒤 알림 → 페이지 연결 안 되는 건 치명적') 출입증 끝난 채 알림으로 열림 → 누르기 없이 조용한 재로그인(페이지 이동, prompt=none)
  { const L3 = { LS, URL, URLSearchParams, Date, CLIENT_ID: "c", SCOPE: "s", hasDeepLink: () => true, location: { origin: "https://x", pathname: "/teacher/index.html", search: "?go=stu&sid=S1", hash: "", href: "" } };
    ls.vn_hint = "t@x"; vm.createContext(L3); vm.runInContext(lr, L3); vm.runInContext("loginRedirect(true)", L3);
    const q3 = new URL(L3.location.href).searchParams; assert.ok(q3.get("prompt") === "none" && q3.get("redirect_uri") === "https://x/teacher/" && q3.get("login_hint") === "t@x", "조용한 재로그인 주소(index.html 떼고)");
    assert.ok(T.includes('if (IOS_APP && hasDeepLink() && !(Date.now() - (+LS.get("vn_rd_fail") || 0) < 10 * 60 * 1000))') && T.includes("loginRedirect(true); }") && T.includes("else resumeOnTap(); }"), "출입증 끝난 채 알림으로 열리면: 아이폰 앱은 바로 재로그인 · 다른 기기는 한 번 누르기(12/16 아이패드 redirect_uri_mismatch)");
    // 구글이 확인을 원해 error로 돌아오면: 알림 주소는 되살리고 10분 동안은 '한 번 누르기'로
    const L4 = { LS, URLSearchParams, Date, history: { state: null, replaceState: (a, b, u) => (L4.last = u) }, location: { hash: "#error=interaction_required&state=vn_rd", search: "", pathname: "/teacher/" } };
    LS.set("vn_rd_q", { s: "?go=stu&sid=S1", at: Date.now() }); vm.createContext(L4); vm.runInContext(tk, L4);
    assert.ok(L4.last === "/teacher/?go=stu&sid=S1" && ls.vn_rd_fail > 0, "실패해도 알림 주소 유지 · 반복 이동 막기"); }
  // (12/14 사용자 사진: 메이크업 완성 알림 → 연습천재가 그대로 덮음) 알림 화면을 열기 전에 위에 떠 있는 것을 모두 닫음 · 그 곡의 메이크업 화면까지
  { const od = T.slice(T.indexOf("function deepClear()"), T.indexOf("function deepLink()"));
    assert.ok(od.includes("Brand.dropLayers()") && od.includes('#tuneFs .tfX') && /async function openDeep\(u\) \{\n  deepClear\(\);/.test(od), "알림 화면 전에 위 화면 닫기");
    assert.ok(od.includes('if (q.get("mk")) {') && od.includes("openMkJob(j, () => openStudent(sid, \"mk\"))"), "메이크업 완성 → 그 곡의 메이크업 화면"); }
console.log("push-click ok");
})().catch((e) => { console.error(e); process.exit(1); });
