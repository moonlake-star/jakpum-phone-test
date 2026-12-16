// (11/16→12/06) 하단 탭: 홈·캘린더·수강생·곡서랍·연습·더보기(캘린더·곡서랍은 자기 화면) · 모든 기존 연결 id가 어느 한 칸에 있음 · 탭 전환 함수 · 로그아웃은 더보기에서만
const fs = require("fs"), assert = require("assert");
const T = require("./_teacher.js")();
const i = T.indexOf('const tab0 = LS.get("vn_tab")'), j = T.indexOf("ensureBotNav(tabNow, bells);", i); const blk = T.slice(i, j);
const panes = blk.split('<div class="pane" data-p="').slice(1).map((x) => ({ name: x.slice(0, x.indexOf('"')), html: x }));
assert.deepStrictEqual(panes.map((p) => p.name), ["today", "stu", "prac", "more"], "목록 안 칸 순서");
const where = (id) => panes.filter((p) => p.html.includes(`id="${id}"`)).map((p) => p.name);
const must = { vgBtn: "today", oneLine: null, todoCard: null, careBox: "today", nsBtn: "stu", joinReq: "stu", retBox: "stu", practiceBox: "prac", pitchAll: "prac", pitchRec: "prac", prefsBox: "more", advPermBox: "more", reload: "more" };
for (const [id, p] of Object.entries(must)) if (p) assert.deepStrictEqual(where(id), [p], id + " 위치"); 
assert.ok(!blk.includes('id="songBtn"') && panes[3].html.includes("${jamRow}"), "곡 서랍은 하단 칸, 합주는 더보기");
assert.ok(blk.includes("oneLine + segHtml + todoHtml") && blk.includes("blocks.join"), "오늘 할 일·수강생 카드 배치");
assert.ok(blk.split("segHtml").length - 1 === 2, "강사 필터는 오늘·수강생 양쪽");
for (const id of ["nsBtn", "reload"]) assert.ok(T.includes(`$("${id}").onclick`), id + " 연결 유지");
assert.ok(!blk.includes("레슨 캘린더</button>") && T.includes('closest("#lmOpen, #vgBtn")) lmOpen()') && T.includes('class="eyeLesson" id="vgBtn"') && T.includes("<b>눈으로 듣는 레슨</b>") && /\.eyeLesson \{[^}]*width:100%; min-height:132px/.test(T), "(12/16 사용자·코덱스 안) 홈 맨 위: 눈으로 듣는 레슨 큰 버튼(레슨 모드) · 좌우 꽉 차게");
assert.ok(T.includes("function setBotTab") && T.includes("function ensureBotNav") && /BOT_TABS = \[\["today", "🏠", "홈"\], \["cal"[^\]]*\], \["stu"[^\]]*\], \["songs"[^\]]*\], \["prac"[^\]]*\], \["more"/.test(T), "탭 함수");
assert.ok(T.includes('#vList:not(.hidden)[data-tab="more"] ~ #lgFoot{display:block}'), "로그아웃은 더보기에서만");
assert.ok(T.includes("#vList:not(.hidden) ~ #botNav { display:flex; }") && T.includes('#vList .pane { display:none; }'), "목록 화면에서만 하단 바");
// setBotTab 실제 실행
const vm = require("vm"); const a = T.indexOf("const BOT_TABS"), b = T.indexOf("function botNavMark");
const a2 = T.indexOf("function setBotTab"), b2 = T.indexOf("function ensureBotNav");
const store = {}, list = { dataset: {} }, btns = ["today", "cal", "stu", "songs", "prac", "more"].map((k) => ({ dataset: { bt: k }, on: null, classList: { toggle(c, v) { this.p.on = v; }, p: null }, setAttribute() {} })); btns.forEach((x) => (x.classList.p = x));
let scrolled = 0; const ctx = { LS: { set: (k, v) => (store[k] = v) }, $: () => list, document: { querySelectorAll: () => btns }, window: { scrollTo: () => scrolled++ } }; vm.createContext(ctx);
vm.runInContext(T.slice(a, b).replace(/const /g, "var ") + T.slice(a2, b2), ctx);
ctx.setBotTab("prac"); assert.strictEqual(store.vn_tab, "prac"); assert.strictEqual(list.dataset.tab, "prac"); assert.deepStrictEqual(btns.map((x) => x.on), [false, false, false, false, true, false]); assert.strictEqual(scrolled, 1);
ctx.setBotTab("bogus"); assert.strictEqual(list.dataset.tab, "today", "모르는 값은 오늘로");
ctx.setBotTab("cal"); assert.strictEqual(list.dataset.tab, "today", "캘린더는 목록 칸이 아님");
assert.ok(T.includes("body.navTab #botNav { display:flex; }") && T.includes("try { botNavMark(view); } catch {}") && T.includes('if (t === "cal") return openCal(); if (t === "songs") return openSongs();'), "캘린더·곡서랍 화면에서도 하단 바");
assert.ok(T.includes('LS.set("vn_view", view === "vSongs" ? { v: "songs" }') && T.includes('if (w.v === "songs") openSongs(); else if (w.v === "cal") openCal(); else if (w.v === "jam"') && T.includes('else if (w.v === "stu" && w.sid && cfg.students?.[w.sid]) openStudent(w.sid'), "새로고침 뒤 곡서랍·캘린더·합주·수강생 화면 그대로(12/07)");
assert.ok(T.includes('const NAV_VIEWS = { vCal: "cal", vSongs: "songs", vStu: "stu", vJam: "more" }') && T.includes('if (NAV_VIEWS[view] && !$("botNav") && $("vList")) { try { ensureBotNav('), "수강생·합주 화면도 하단 칸 · 새로고침 직후에도 하단 칸 만들기");
console.log("bottom-tabs OK");
// (12/06 사용자) 캘린더 칸 아이콘 = 오늘 날짜(한국 시각) — 고정 날짜 그림 이모지 안 씀
{ const i2 = T.indexOf("const calTodayIc"), f2 = new Function("return " + T.slice(T.indexOf("=", i2) + 1, T.indexOf("\n", i2)).trim().replace(/;$/, ""))();
  assert.ok(f2(Date.parse("2026-12-06T16:00:00Z")).includes("<b>7</b>"), "한국 자정 넘으면 다음 날");
  assert.ok(f2(Date.parse("2026-12-06T10:00:00Z")).includes("<b>6</b>"));
  assert.ok(!T.includes('["cal", "📅"') && T.includes('k === "cal" && (ic = calTodayIc())'), "아이콘은 그릴 때마다 오늘 날짜");
  console.log("cal icon OK"); }
// (12/06 에이 공통) 탭을 오가도 스크롤·보던 달력 날짜 유지
{
  const T = require("./_teacher.js")(), assert = require("assert");
  assert.ok(T.includes("(setBotTab._y ||= {})[was] = window.scrollY") && T.includes("window.scrollTo(0, was === t ? 0 : (setBotTab._y?.[t] || 0))"), "탭별 스크롤 기억(같은 탭 다시 누르면 맨 위)");
  assert.ok(T.includes("openCal._last = { ym, sel, t: Date.now() }"), "달력 보던 날짜 기억");
  console.log("tab state ok");
}
{ const T = require("./_teacher.js")(); require("assert").ok(T.includes(`["prac", "📈", "연습천재"]`), "연습천재 = 성장 그래프 아이콘"); console.log("prac icon ok"); }
{ const T = require("./_teacher.js")(); require("assert").ok(T.includes(`<div id="advPermBox"></div><div id="prefsBox"></div><div id="pushBox"></div>`), "(12/06 밤 사용자) 더보기: 강사 관리가 알림 시간·활동창 위"); console.log("more order ok"); }
{ // (12/07) show() 한 줄이 주석에 먹혀 하단 칸 표시·검수 화면 닫기가 통째로 꺼졌던 사고 재발 방지: 주석 앞에 실제 호출이 있어야 함
  const ln = T.split("\n").find((l) => l.startsWith("function show(view) {")); const code = ln.split("//")[0];
  for (const k of ["botNavMark(view)", 'getElementById("mkSelBar")?.remove()', "v3Close(true)"]) assert.ok(code.includes(k), "show()에서 실제로 실행: " + k);
  assert.ok(T.includes("const BOOT_VIEW = (") && T.includes("start._done ? null : BOOT_VIEW"), "시작 때 먼저 그리는 목록이 기억을 지우기 전에 읽음");
  assert.ok(/bv === "cal" \|\| bv === "songs"\) queueMicrotask/.test(T), "(12/08) 곡서랍·캘린더 새로고침은 목록을 거치지 않고 바로 그 화면");
  assert.ok(T.includes("html.bootHide #vLogin{display:none}") && T.includes("function viewMemo(view) { document.documentElement.classList.remove(\"bootHide\")"), "(12/08) 새로고침 중 로그인 칸 깜빡임 없음 · 첫 화면 전환에서 풂"); }
console.log("bottom-tabs show-line ok");
// (12/09) 로그인 기록만 있고 저장본이 없으면 로그인 칸을 가리면 안 됨(빈 화면에서 멈춤)
{ const h = require("./_teacher.js")();
  require("assert").ok(/getItem\("vn_hint"\)&&localStorage\.getItem\("vn_list"\)&&localStorage\.getItem\("vn_cfg"\)\)document\.documentElement\.classList\.add\("bootHide"\)/.test(h));
  require("assert").ok(h.includes('else document.documentElement.classList.remove("bootHide");')); }
