// (12/05 사용자 결정 '3번 공개 링크') 오늘의 베스트 링크 공유 — 받는 쪽 페이지(share/) · 수강생 버튼 · 선생님 허용 스위치
const fs = require("fs"), assert = require("assert"), path = require("path");
const root = path.join(__dirname, "..");
const P = fs.readFileSync(root + "/share/index.html", "utf8");
const S = fs.readFileSync(root + "/student/index.html", "utf8");
const T = fs.readFileSync(root + "/teacher/index.html", "utf8");

// 1) 받는 쪽 페이지: 검색 차단, 미리보기는 공통 글·그림(이름·곡명·날짜 없음), 내려받기 버튼 없음
assert.ok(/<meta name="robots" content="noindex, nofollow">/.test(P));
assert.ok(/og:title" content="수강생의 레슨 녹음"/.test(P) && /og:image" content="https:\/\/moonlake-star\.github\.io\/jakpum-phone-test\/brand\/app-512\.png"/.test(P));
assert.ok(!/download/i.test(P), "내려받기 버튼·속성 없음");

// 2) 실제로 실행: 토큰 형식·서버 응답에 따라 끝난 링크 / 보정본 / 원음 화면
let JSDOM; try { ({ JSDOM } = require("jsdom")); } catch { console.log("share-link: jsdom 없음 — 정적 검사만 OK"); }
async function run(url, portal, drive, curve) {
  const calls = [];
  const dom = new JSDOM(P, { url, runScripts: "outside-only", pretendToBeVisual: true });
  const w = dom.window;
  w.ResizeObserver = class { observe() {} };
  w.HTMLCanvasElement.prototype.getContext = () => ({ clearRect() {}, fillRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, set fillStyle(v) {} });
  w.URL.createObjectURL = () => "blob:x";
  w.AudioContext = class { decodeAudioData() { return Promise.resolve({ getChannelData: () => new Float32Array(800).map((_, i) => Math.sin(i / 9)) }); } close() {} };
  w.Tune = { draw() {}, legend: () => '<div class="tuneLeg"><span>부른 음정</span><span>보정 후</span></div>', sangLabel: (d) => ({ txt: d < 0 ? "↑ 높게 불렀어요" : "↓ 낮게 불렀어요", c: "#fff" }) }; w.requestAnimationFrame = () => 0;
  w.fetch = async (u, o) => { calls.push({ u: String(u), body: o && o.body }); if (String(u).includes("script.google.com")) return { json: async () => portal };
    if (String(u).includes("CURVEFILE")) return { json: async () => { if (!curve) throw new Error("x"); return curve; } }; return { headers: { get: () => "audio/mpeg" }, arrayBuffer: async () => (drive ? new ArrayBuffer(16) : Promise.reject(new Error("x"))) }; };
  const code = P.match(/<script>\n([\s\S]*?)<\/script>/)[1];
  w.eval(code);
  await new Promise(r => setTimeout(r, 30));
  return { d: w.document, calls };
}
(async () => {
  if (!JSDOM) return;
  const tok = "a".repeat(40);
  // 토큰이 없거나 이상하면 서버에 묻지도 않고 '끝났어요'
  let r = await run("https://x.test/share/?t=../../x", { ok: true });
  assert.equal(r.d.getElementById("gone").hidden, false); assert.equal(r.calls.length, 0);
  // 서버가 gone → 끝났어요(이유는 안 밝힘)
  r = await run("https://x.test/share/?t=" + tok, { ok: false, gone: true });
  assert.equal(r.d.getElementById("gone").hidden, false); assert.equal(r.d.getElementById("ok").hidden, true);
  assert.deepEqual(JSON.parse(r.calls[0].body), { action: "share_get", token: tok }, "토큰만 보냄");
  // 보정본: '보정본' 표시 + 복사본 파일을 앱 키로 받아 재생 버튼 켜짐
  r = await run("https://x.test/share/?t=" + tok, { ok: true, file: "COPYFILE00001", kind: "p", exp: "2026-12-12T00:00:00Z" }, true);
  assert.equal(r.d.getElementById("ok").hidden, false); assert.equal(r.d.getElementById("tag").textContent, "보정본");
  assert.ok(r.calls[1].u.startsWith("https://www.googleapis.com/drive/v3/files/COPYFILE00001?alt=media&key="));
  assert.equal(r.d.getElementById("play").disabled, false);
  // 원음이면 '원음' 표시
  r = await run("https://x.test/share/?t=" + tok, { ok: true, file: "COPYFILE00002", kind: "o" }, true);
  assert.equal(r.d.getElementById("tag").textContent, "원음"); assert.ok(r.d.getElementById("noteP").textContent.includes("보정하지 않은"));
  // 이상한 파일 ID는 받지 않음
  r = await run("https://x.test/share/?t=" + tok, { ok: true, file: "../x?y" });
  assert.equal(r.d.getElementById("gone").hidden, false);
  // (12/10 사용자) 보정 후만: 설명·눈금 그래프 없이 파형 + 보정 후 음정선 + 위에 '몇 반음 높게·낮게' · 보정 전/후 버튼 없음
  r = await run("https://x.test/share/?t=" + tok, { ok: true, file: "COPYFILE00001", kind: "p", curve: "CURVEFILE0001", lv: 2 }, true, { pts: [[0, 6000, 6000]], sd: [[0, 1, -30]] });
  assert.equal(r.d.getElementById("tn").hidden, true); assert.equal(r.d.getElementById("tnLeg").hidden, true); assert.equal(r.d.getElementById("wave").hidden, false);
  assert.equal(r.d.getElementById("ln").hidden, false); assert.equal(r.d.getElementById("sang").hidden, false); assert.equal(r.d.getElementById("ab").hidden, true);
  assert.equal(r.d.getElementById("noteP").textContent, ""); assert.equal(r.d.getElementById("tag").hidden, true);
  r = await run("https://x.test/share/?t=" + tok, { ok: true, file: "COPYFILE00001", kind: "p", curve: "CURVEFILE0001", lv: 2 }, true, { pts: [[0, 6000, 6000]] });
  assert.equal(r.d.getElementById("sang").hidden, true, "옛 링크(안내 자료 없음)는 안내 줄 없음");
  // 보정 전까지 공유한 링크만 앱에서 쓰던 음정 화면·설명 그대로
  r = await run("https://x.test/share/?t=" + tok, { ok: true, file: "COPYFILE00001", kind: "p", curve: "CURVEFILE0001", lv: 2, orig: "ORIGFILE00001" }, true, { pts: [[0, 6000, 6000]] });
  assert.equal(r.d.getElementById("ab").hidden, false); assert.ok(r.calls.some(c => c.u.includes("ORIGFILE00001")));
  assert.equal(r.d.getElementById("tn").hidden, false); assert.equal(r.d.getElementById("wave").hidden, true); assert.equal(r.d.getElementById("ln").hidden, true);
  assert.ok(r.d.getElementById("tnLeg").textContent.includes("부른 음정"));
  // (12/10 사용자) 제목 = 학원 이름 · 수강생의 몇월 며칠 레슨 녹음(링크에 a·d) · 옛 링크는 '수강생의 레슨 녹음'
  r = await run("https://x.test/share/?t=" + tok + "&a=" + encodeURIComponent("작품 보컬") + "&d=2026-12-10", { ok: false, gone: true });
  assert.equal(r.d.getElementById("ttl").textContent, "작품 보컬 · 수강생의 12월 10일 레슨 녹음"); assert.equal(r.d.title, "작품 보컬 · 수강생의 12월 10일 레슨 녹음");
  r = await run("https://x.test/share/?t=" + tok, { ok: false, gone: true });
  assert.equal(r.d.getElementById("ttl").textContent, "수강생의 레슨 녹음");
  // 음정선을 못 읽으면 예전 파형 화면
  r = await run("https://x.test/share/?t=" + tok, { ok: true, file: "COPYFILE00001", kind: "p", curve: "CURVEFILE0001", lv: 2 }, true, null);
  assert.equal(r.d.getElementById("tn").hidden, true); assert.equal(r.d.getElementById("wave").hidden, false);
  console.log("share-link 페이지 OK");
})().catch(e => { console.error(e); process.exit(1); });

// 3) 수강생: 선생님이 켠 경우(data.share_ok)에만 버튼 · 안내(7일·취소·회수 불가·이름 안 나옴) · 서버 요청 이름
// (12/08 사용자 확정 시안) 버튼 2개 '오늘의 베스트 공유'·'MP3 다운로드' — 선생님이 켠 경우만 · 공유 창: 7일·공유 취소 안내 → 안심 문구 → 공유하기 → 보정 전 체크(기본 꺼짐)
assert.ok(S.includes('${l.id ? `<div class="shareBtns">${typeof data !== "undefined" && data?.share_ok ? `<button type="button" class="shareBest" data-share="${esc(l.id)}">✨ 오늘의 베스트 공유</button>` : ""}<button type="button" class="ghost shareBest" data-bestdl="${esc(l.id)}">⬇ MP3 다운로드</button></div>'), "(12/10) 다운로드는 늘, 공유는 허용된 수강생(기본 켜짐)");;
assert.ok(S.includes("🎵 음정 그래프가 움직이는 멋진 화면으로 공유하기") && !S.includes("🔗 링크로 자랑하기"));
for (const t of ["링크는 7일 뒤 저절로 끊겨요 · ‘공유 즉시 끊기’로 언제든 바로 끊을 수 있어요", "기본적으로 보정 후 화면만 공유됩니다. 보정 전은 공유되지 않으니 안심 😊👌", "보정 전 화면도 공유하길 원하는 경우에만 체크!!"]) assert.ok(S.includes(t), t);
{ const sh = S.slice(S.indexOf("function shOpen("), S.indexOf("async function bestDownload("));
  assert.ok(sh.indexOf('id="shSafe"') < sh.indexOf('id="shGo"') && sh.indexOf('id="shGo"') < sh.indexOf('id="shBefore"'), "안내 → 공유하기 → 체크 순서");
  assert.ok(/<input type="checkbox" id="shBefore">/.test(sh), "체크는 기본 꺼짐");
  assert.ok(!sh.includes('id="shCopy"'), "링크 복사 버튼 없음(폰 공유 창에 있음)"); }
for (const a of ['call("share_make", { lesson, before: !!(chk && chk.checked) })', 'call("share_list")', 'call("share_revoke", { token: b.dataset.shx })']) assert.ok(S.includes(a), a);
assert.ok(S.includes('const SHARE_PAGE = "https://moonlake-star.github.io/jakpum-phone-test/share/";'));
assert.ok(S.includes("navigator.share({ text: shareTitle(l), url })") && /AbortError/.test(S), "공유창 취소 시 복사로 넘어가지 않음");
assert.ok(!S.includes("제 오늘의 베스트 들어 보세요") && S.includes("ready = shareUrl(j.token, l)"), "(12/10) 문구는 한 줄만");
{ const m = S.match(/const shareUrl = [\s\S]*?\nconst shareDay/); const f = new Function("Theme", "data", "const SHARE_PAGE = \"S/\";" + m[0].replace(/\nconst shareDay$/, "") + "; return { shareUrl, shareTitle };");
  const { shareUrl: su, shareTitle: stl } = f(undefined, { lessons: [{ academy: "작품 보컬" }] });
  assert.equal(stl({ academy: "작품  보컬", date: "2026-12-10" }), "작품 보컬 · 수강생의 12월 10일 레슨 녹음");
  assert.equal(stl({ date: "2026-12-03" }), "작품 보컬 · 수강생의 12월 3일 레슨 녹음", "학원 이름 적기 전 노트는 다른 레슨의 이름");
  assert.ok(su("a".repeat(40), { date: "2026-12-10" }).endsWith("&a=" + encodeURIComponent("작품 보컬") + "&d=2026-12-10")); }

// 4) 선생님: 원장 메뉴(stuMenu)에만 스위치, 켤 때 미성년자·회수 불가 확인, 서버 t_share_ok
assert.ok(T.includes('id="smShare" disabled') && T.includes("if ($(\"smShare\")) shareOkWire(sid);"));
assert.ok(T.includes("미성년자라면 보호자 동의를 먼저 확인해 주세요") && T.includes("받은 사람이 저장한 사본은 회수할 수 없어요"));
assert.ok(T.includes('portal("t_share_ok", { sid, on: want })'));
assert.ok(T.includes("(서버 업데이트 뒤 사용 가능)"), "서버가 아직 옛 버전이면 스위치를 막음");
console.log("share-link 정적 검사 OK");

// (12/05 사용자) 받는 화면 라이트 모드: 보낸 사람이 라이트면 m=l → 밝은 화면, 옛 링크(m 없음)는 어두운 그대로
assert.ok(S.includes('shareUrl = (t, l) => SHARE_PAGE + "?t=" + encodeURIComponent(t) + (typeof Theme !== "undefined" && Theme.isLight(Theme.mode()) ? "&m=l" : "")'), "보낸 사람 라이트 모드면 링크에 m=l");
assert.ok(/get\("m"\) === "l"/.test(P) && P.includes('setAttribute("data-theme", "light")'), "받는 화면은 m=l이면 라이트");
assert.ok(P.includes('html[data-theme="light"] {') && P.includes("--bg:#f4f6fb") && P.includes("--gold:#2f6fe0"), "라이트 색은 앱과 같은 화이트·블루");
assert.ok(P.indexOf('get("m")') < P.indexOf("<style>"), "깜빡임 없게 스타일보다 먼저 정함");
assert.ok(/LIGHT \? "#2f6fe0" : "#ffd27a"/.test(P), "파형도 라이트 색");
console.log("share light ok");

// (12/10 사용자 '여전히 안보여') 지난 노트를 먼저 그린 뒤 새 응답이 공유 허용이면, 열려 있는 노트에도 공유 버튼이 붙어야 함
assert.ok(/if \(!onList\) shareBtnsSync\(\);/.test(S), "노트를 읽는 중에 새 응답이 와도 공유 버튼 갱신");
if (JSDOM) {
  const m = S.match(/function shareBtnsSync\(\) \{[\s\S]*?\n\}\r?\n/); assert.ok(m, "shareBtnsSync 있음");
  const d = new JSDOM(`<div class="best"><div class="shareBtns"><button data-bestdl="L1">⬇ MP3 다운로드</button></div></div>`, { runScripts: "outside-only" });
  const w = d.window; w.esc = (x) => String(x); w.data = { share_ok: true }; w.eval(m[0].replace("function shareBtnsSync", "var shareBtnsSync = function") + ";var data = window.data;");
  w.eval("shareBtnsSync()"); const sb = w.document.querySelector("[data-share]"); assert.ok(sb && sb.dataset.share === "L1", "허용이면 공유 버튼 붙음");
  w.eval("shareBtnsSync()"); assert.strictEqual(w.document.querySelectorAll("[data-share]").length, 1, "두 번 붙지 않음");
  w.eval("data = { share_ok: false }; shareBtnsSync()"); assert.ok(!w.document.querySelector("[data-share]"), "꺼지면 공유 버튼 뗌");
}
