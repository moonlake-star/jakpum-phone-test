// (12/14 사용자 '폰 알림을 눌렀을 때 바로 해당 페이지로') 알림 클릭 재현: 선생님·수강생 서비스워커의 notificationclick을 실제 코드로 실행
// 앱 열림/닫힘 · focus 거부 · navigate 불가 · 로그인 이동 뒤 주소 유지까지
const fs = require("fs"), vm = require("vm"), assert = require("assert");
const J = (x) => JSON.parse(JSON.stringify(x)); const R = (f) => fs.readFileSync(__dirname + "/../" + f, "utf8");
const SCOPE_T = "https://x.github.io/jakpum-phone-test/teacher/", SCOPE_S = "https://x.github.io/jakpum-phone-test/student/";

function sw(file, scope, clients, opts = {}) {
  const handlers = {}, shown = [], opened = [], box = new Map();
  const caches = opts.noCaches ? {} : { open: async (name) => ({ put: async (req, res) => box.set(name + "|" + (req.url || req), JSON.parse(await res.text())), match: async (k) => box.get(name + "|" + k) }) };
  const self = { addEventListener: (t, f) => (handlers[t] = f), skipWaiting() {}, registration: { scope, showNotification: (t, o) => { shown.push([t, o]); return Promise.resolve(); } },
    clients: { claim() {}, matchAll: async () => clients, openWindow: async (u) => { opened.push(u); return {}; } }, location: { origin: new URL(scope).origin } };
  vm.runInNewContext(R(file), { self, URL, Promise, JSON, Date, Math, String, Set, Error, console, caches, Request: class { constructor(u) { this.url = u; } }, Response: class { constructor(b) { this.b = b; } async text() { return this.b; } } });
  const click = async (data) => { let p; const n = { closed: false, data, close() { this.closed = true; } };
    handlers.notificationclick({ notification: n, waitUntil: (x) => (p = x) }); await p; return n; };
  return { click, opened, shown, box, push: (payload) => { let p; handlers.push({ data: payload === undefined ? null : { json: () => payload, text: () => "" }, waitUntil: (x) => (p = x) }); return p; } };
}
const N = (u) => String(u).replace(/&nid=[a-z0-9]+$/, "");   // (12/24) 서비스워커가 붙이는 알림 번호(nid)는 빼고 비교
const NM = (ms) => ms.map((m) => { assert.ok(!m.url.includes("go=") || /[?&]nid=/.test(m.url) && m.id && m.url.endsWith("nid=" + m.id), "메시지에 알림 번호(nid)·id"); return { type: m.type, url: N(m.url) }; });
const win = (url, o = {}) => { const w = { url, msgs: [], focused: 0, navigated: [], postMessage: (m) => w.msgs.push(m), focus: async () => { if (o.focusFails) throw new Error("denied"); w.focused++; return w; },
  navigate: async (u) => { if (o.noNavigate) throw new Error("x"); w.navigated.push(u); return w; } }; return w; };

(async () => {
  // ── 선생님 앱 ──
  let t = sw("teacher/sw.js", SCOPE_T, []);
  await t.click({ url: "./?go=lesson&sid=S1&lesson=F1" });
  assert.deepStrictEqual(t.opened.map(N), [SCOPE_T + "?go=lesson&sid=S1&lesson=F1"], "앱 닫힘 → 그 레슨 주소로 새로 엶");
  { const m = [...t.box.entries()].find(([k]) => k.startsWith("vn-deep|")); assert.ok(m && N(m[1].url) === SCOPE_T + "?go=lesson&sid=S1&lesson=F1" && m[1].id && m[1].url === t.opened[0] && Date.now() - m[1].at < 5000, "(12/24) 우편함에 누른 주소·번호·시각을 남김(아이폰이 주소를 무시해도 앱이 꺼내 엶)"); }
  t = sw("teacher/sw.js", SCOPE_T, [], { noCaches: true }); await t.click({ url: "./?go=cal" }); assert.deepStrictEqual(t.opened.map(N), [SCOPE_T + "?go=cal"], "우편함(캐시)을 못 써도 그대로 엶");
  t = sw("teacher/sw.js", SCOPE_T, []); await t.click(undefined);
  assert.deepStrictEqual(t.opened.map(N), [SCOPE_T + "?go=home"], "주소 없는 알림도 목록 주소(빈 './' 아님)");
  const w1 = win(SCOPE_T + "?go=cal");
  t = sw("teacher/sw.js", SCOPE_T, [win("https://other.site/"), w1]); await t.click({ url: "./?go=stu&sid=S1&tab=subs" });
  assert.deepStrictEqual(NM(w1.msgs), [{ type: "vn-open", url: SCOPE_T + "?go=stu&sid=S1&tab=subs" }]); assert.strictEqual(w1.focused, 1); assert.deepStrictEqual(t.opened, [], "앱 열림 → 새로고침 없이 주소만 전달");
  const w2 = win(SCOPE_T, { focusFails: true });
  t = sw("teacher/sw.js", SCOPE_T, [w2]); await t.click({ url: "./?brief=S1" });
  assert.deepStrictEqual(t.opened.map(N), [SCOPE_T + "?brief=S1"], "focus가 거부돼도 새 창으로 이어서 엶");
  // 알림 표시: 본문의 url이 클릭 데이터로 그대로
  t = sw("teacher/sw.js", SCOPE_T, []); await t.push({ title: "보컬노트", body: "b", url: "./?go=stu&sid=S1&tab=mk", tag: "makeup" });
  assert.strictEqual(t.shown[0][1].data.url, "./?go=stu&sid=S1&tab=mk"); await t.push({ title: "x" }); assert.strictEqual(t.shown[1][1].data.url, "./?go=home", "url 없는 알림 기본 = 목록");

  // ── 선생님 앱 화면: 열린 앱이 받은 주소 처리 · 로그인 이동 뒤 주소 유지 ──
  const T = require("./_teacher.js")();
  // (12/24 사용자 '여전히 해당 페이지로 안 열림') 알림 주소가 어느 때 오든(열린 앱 메시지·우편함) deepArrive → 출입증이 있으면 그 화면, 없어도 저장본으로 그 화면 + 연결 안내
  const msg = T.slice(T.indexOf('const DEEP_BOX = "vn-deep"'), T.indexOf("async function openStudent(sid, tab) {"));
  const mk = (o = {}) => { const st = {}, calls = [], box = new Map(), lis = {};
    const c = { LS: { get: (k) => st[k] ?? null, set: (k, v) => (st[k] = v) }, URL, URLSearchParams, Date, Object, savedToken: () => "T", resumeMode: false, IOS_APP: false, cfg: { students: { S1: {} } },
      hasDeepLink: (u) => /[?&](go|brief)=/.test(u || c.location.href), openDeep: async (u) => calls.push(["deep", u]), deepLink: () => calls.push(["deepLink", c.location.href]), renderList: () => calls.push(["home"]),
      resumeOnTap: () => { c.resumeMode = true; calls.push(["tap"]); }, loginRedirect: (x) => calls.push(["redirect", x]),
      caches: { open: async () => ({ match: async (k) => { const v = box.get(k); return v && { json: async () => v }; }, delete: async (k) => box.delete(k) }) },
      history: { state: null, replaceState: (_, __, u) => { const x = new URL(u, "https://x"); c.location.search = x.search; c.location.href = "https://x" + u; } },
      location: { pathname: "/teacher/", search: "", href: "https://x/teacher/" }, navigator: { serviceWorker: { addEventListener: (_, f) => (lis.msg = f) } },
      document: { addEventListener: (t, f) => (lis[t] = f), visibilityState: "visible", getElementById: () => null, body: { appendChild: (e) => e }, createElement: () => ({}) }, window: { addEventListener: (t, f) => (lis[t] = f) }, ...o };
    vm.createContext(c); vm.runInContext(msg, c); return { c, calls, box, lis, st }; };
  const tick = () => new Promise((r) => setTimeout(r, 30));
  { const { c, calls, lis } = mk(); lis.msg({ data: { type: "vn-open", url: "https://x/teacher/?go=cal&nid=a1", id: "a1" } }); await tick();
    assert.deepStrictEqual(J(calls), [["deepLink", "https://x/teacher/?go=cal&nid=a1"]], "열린 앱 + 출입증 있음 → 그 화면(deepLink)");
    calls.length = 0; lis.msg({ data: { type: "vn-open", url: "https://x/teacher/?go=songs&nid=a1", id: "a1" } }); await tick(); assert.deepStrictEqual(J(calls), [], "같은 알림 두 번은 안 엶");
    lis.msg({ data: { type: "vn-open", url: "https://x/teacher/?nid=a2", id: "a2" } }); lis.msg({ data: { type: "other", url: "x" } }); await tick(); assert.deepStrictEqual(J(calls), [["home"]], "주소 없는 알림은 목록"); }
  { const { calls, lis } = mk({ savedToken: () => null }); lis.msg({ data: { type: "vn-open", url: "https://x/teacher/?go=stu&sid=S1&nid=b1", id: "b1" } }); await tick();
    assert.deepStrictEqual(J(calls), [["deep", "https://x/teacher/?go=stu&sid=S1&nid=b1"], ["tap"]], "(12/24) 출입증 끝난 열린 앱: 새로고침해 목록에서 멈추지 않고 저장본으로 그 화면 + 한 번 누르면 최신"); }
  { const { calls, lis } = mk({ savedToken: () => null, IOS_APP: true }); lis.msg({ data: { type: "vn-open", url: "https://x/teacher/?brief=S1&nid=b2", id: "b2" } }); await tick();
    assert.deepStrictEqual(J(calls), [["deep", "https://x/teacher/?brief=S1&nid=b2"], ["redirect", true]], "아이폰 앱: 저장본으로 그 화면 + 조용한 재로그인(돌아오면 최신)"); }
  { const { c, lis } = mk({ cfg: null, savedToken: () => null }); lis.msg({ data: { type: "vn-open", url: "https://x/teacher/?go=songs&nid=b3", id: "b3" } }); await tick();
    assert.strictEqual(c.location.href, "https://x/teacher/?go=songs&nid=b3", "저장본도 없으면 그 주소로 다시 열기(로그인 뒤 그 화면)"); }
  { const { calls, box, lis } = mk(); box.set("./__deep", { url: "https://x/teacher/?go=stu&sid=S1&tab=mk&nid=c1", id: "c1", at: Date.now() }); lis.visibilitychange(); await tick(); await tick();
    assert.deepStrictEqual(J(calls), [["deepLink", "https://x/teacher/?go=stu&sid=S1&tab=mk&nid=c1"]], "우편함: 앱이 다시 보일 때 남은 알림 주소로(메시지가 사라진 경우)");
    assert.strictEqual(box.size, 0, "꺼내면 지움"); calls.length = 0;
    box.set("./__deep", { url: "https://x/teacher/?go=cal&nid=c2", id: "c2", at: Date.now() - 10 * 60e3 }); lis.pageshow(); await tick(); await tick(); assert.deepStrictEqual(J(calls), [], "3분 지난 우편은 버림"); }
  { const { calls, box, lis, c } = mk(); c.location.search = "?go=cal&nid=d1"; box.set("./__deep", { url: "https://x/teacher/?go=cal&nid=d1", id: "d1", at: Date.now() }); lis.pageshow(); await tick(); await tick();
    assert.deepStrictEqual(J(calls), [], "첫 실행이 이미 그 주소로 열리는 중이면 우편함은 버림(두 번 안 엶)"); }
  assert.ok(T.includes('if (hasDeepLink()) deepLink();   // (12/14') && T.includes("🔔 알림 화면이에요 · 한 번 누르면 최신으로 연결돼요"), "목록 다 받기 전에 바로 그 화면 · 출입증 끝났으면 저장본 화면 + 안내");
  assert.ok(T.includes('else { resumeOnTap(); if (hasDeepLink()) queueMicrotask(() => { try { openDeep(location.href).catch(() => {}); } catch {} }); } }'), "(12/24) 출입증 끝난 채 알림으로 첫 실행: 저장본으로 그 화면(goBack 선언 뒤)");
  assert.ok(/async function openDeep\(u\) \{\n  deepClear\(\);\n  const q = new URL\(u, location.href\).searchParams; try \{ if \(q.get\("nid"\)\) LS.set\("vn_deep_done"/.test(T), "연 알림 번호 기억");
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
  { const m = s.box.get("sn-deep|./__deep"); assert.ok(m && Date.now() - m.at < 5000, "(12/24) 수강생도 우편함(아이폰이 ?new=1을 무시해도 새 노트로)"); }
  const sw1 = win(SCOPE_S); s = sw("student/sw.js", SCOPE_S, [sw1]); await s.click();
  assert.deepStrictEqual(sw1.navigated, [SCOPE_S + "?new=1"]); assert.strictEqual(sw1.focused, 1); assert.deepStrictEqual(s.opened, []);
  const sw2 = win(SCOPE_S, { noNavigate: true }); s = sw("student/sw.js", SCOPE_S, [sw2]); await s.click();
  assert.deepStrictEqual(J(sw2.msgs), [{ type: "sn-open", url: SCOPE_S + "?new=1" }], "navigate 못 하는 기기는 앱이 직접 열도록 메시지");
  const sw3 = win(SCOPE_S, { focusFails: true }); s = sw("student/sw.js", SCOPE_S, [sw3]); await s.click();
  assert.deepStrictEqual(s.opened, [SCOPE_S + "?new=1"], "focus 거부 → 새 창");
  s = sw("student/sw.js", SCOPE_S, []); await s.push(); assert.strictEqual(s.shown[0][0], "🆕 새 레슨 노트가 왔어요", "본문 없는 푸시도 알림 표시");

  const SI = R("student/index.html");
  // (12/24) 수강생 우편함: ?new=1 없이 열렸거나(아이폰) 메시지가 사라졌으면 새 노트 주소로 · 이미 ?new=1로 열렸으면 그대로 · 3분 지난 건 무시
  { const code = SI.slice(SI.indexOf("const SN_BOOT_NEW"), SI.indexOf('document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") snDeepBox(false); });'));
    const run = async (search, m) => { const box = new Map(m ? [["./__deep", m]] : []), rep = [];
      const c = { location: { search, replace: (u) => rep.push(u) }, Date, caches: { open: async () => ({ match: async (k) => { const v = box.get(k); return v && { json: async () => v }; }, delete: async (k) => box.delete(k) }) } };
      vm.createContext(c); vm.runInContext(code, c); await new Promise((r) => setTimeout(r, 30)); return { rep, left: box.size }; };
    let r = await run("", { at: Date.now() }); assert.deepStrictEqual(r.rep, ["./?new=1"], "주소 없이 열림 → 새 노트로"); assert.strictEqual(r.left, 0);
    r = await run("?new=1", { at: Date.now() }); assert.deepStrictEqual(r.rep, [], "이미 새 노트 주소면 그대로"); assert.strictEqual(r.left, 0, "우편은 지움");
    r = await run("", { at: Date.now() - 10 * 60e3 }); assert.deepStrictEqual(r.rep, [], "오래된 우편 무시");
    r = await run("", null); assert.deepStrictEqual(r.rep, [], "우편 없으면 아무것도 안 함"); }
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
    assert.ok(T.includes('if (IOS_APP && hasDeepLink() && !(Date.now() - (+LS.get("vn_rd_fail") || 0) < 10 * 60 * 1000))') && T.includes("loginRedirect(true); }") && T.includes("else { resumeOnTap();"), "출입증 끝난 채 알림으로 열리면: 아이폰 앱은 바로 재로그인 · 다른 기기는 한 번 누르기(12/16 아이패드 redirect_uri_mismatch)");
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
