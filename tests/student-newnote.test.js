// (11/16 S1·S3) 새 노트 한 줄 · 가장 최근 안 본 노트 강조 · 이전 안 본 노트 유지 — timeline() 실제 코드 실행
const fs = require("fs"), vm = require("vm"), assert = require("assert");
const S = fs.readFileSync(__dirname + "/../student/index.html", "utf8");
const a = S.indexOf("function homeHtml("), b = S.indexOf("\n}\n", S.indexOf("function timeline() {")) + 3;
const view = { innerHTML: "" };
const ctx = { Brand: { bar() {} }, history: { replaceState() {}, state: null }, location: { pathname: "/x" }, seenLocal: () => ctx.__seen, esc: (x) => String(x), md: (x) => String(x || ""),
  statusHtml: () => "<S>", goalHtml: () => "<G>", monthHtml: () => "<M>", growthHtml: (g) => (g && g.none ? "" : "<R>"), badgeCardHtml: () => "<B>", gcHtml: (c) => (c && c.ok ? "<GC>" : ""), pill: (id, lab) => `<PILL ${id}>`, badgeCheck() {}, clearTimeout() {}, setTimeout() {}, badgeT: 0, pitchLinkHtml: () => "<P>", praiseCardHtml: () => "<PP>", albumHtml: () => "", albumTracks: () => [], fullSongsHtml: () => "", storyHtml: () => "", wirePlayers() {}, wireAlbum() {}, openLesson() {}, myLessons() {}, wireCompare() {}, playSeries() {},
  $: (id) => (id === "view" ? view : null), document: { querySelectorAll: () => [] }, PitchEmbed: { hasRecord: () => ctx.__prac }, data: null, SN: { tab: "home" }, snTabsPaint(n) { ctx.__unseen = n; }, IC_CAL: "" };
vm.createContext(ctx); vm.runInContext(S.slice(a, b), ctx);
const L = (id, date, extra = {}) => ({ id, date, highlight: "h" + id, ...extra });
const run = (ls, seen, prac, tab = "lesson") => { ctx.SN.tab = tab; ctx.data = { name: "하나", lessons: ls, status: {}, growth: {}, months: [], goal: null }; ctx.__seen = seen; ctx.__prac = prac; view.innerHTML = ""; vm.runInContext("timeline()", ctx); return view.innerHTML; };
// 새 노트 3개(최근 → 오래된 순): 한 줄은 가장 최근 것, 목록에는 3개 모두 '● 새 노트'
let h = run([L("c", "11/15"), L("b", "11/08"), L("a", "11/01")], {}, false, "home");
assert.ok(h.startsWith('<div id="snTabMark" hidden></div><button class="card newBar" data-l="c">') && h.includes("새 레슨 노트 3개") && h.includes("11/15 레슨 보기"), "홈 맨 위 한 줄: 가장 최근 + 개수");
assert.strictEqual(ctx.__unseen, 3, "레슨 탭에 안 본 노트 수");
h = run([L("c", "11/15"), L("b", "11/08"), L("a", "11/01")], {}, false);
assert.strictEqual((h.match(/● 새 노트/g) || []).length, 3, "레슨 탭: 이전 안 본 노트도 남음");
assert.ok(h.includes('class="lesson latestNew" data-l="c"') && !h.includes('class="lesson latestNew" data-l="b"'), "강조는 가장 최근 하나만");
h = run([L("c", "11/15", { seen_at: "x" }), L("b", "11/08"), L("a", "11/01")], {}, false, "home");
assert.ok(h.includes('data-l="b"><b>🆕 새 레슨 노트 2개'), "읽음 처리 반영");
h = run([L("c", "11/15"), L("b", "11/08")], { c: 1, b: 1 }, false, "home"); assert.ok(!h.includes("newBar") && ctx.__unseen === 0, "다 봤으면 표시 없음");
h = run([L("a", "11/01", { seen_at: "x" })], {}, false); assert.ok(h.indexOf("<P>") >= 0 && h.indexOf("<P>") < h.indexOf("님의 레슨 노트"), "레슨 탭 맨 위에 발성 연습(코덱스)");
h = run([L("a", "11/01", { seen_at: "x" })], {}, false, "songs"); assert.ok(h.includes("<G>") && h.includes("<M>"), "내 노래 탭: 목표곡·월간 리포트");
h = run([L("a", "11/01", { seen_at: "x" })], {}, false, "home"); assert.ok(h.includes("<S>") && h.includes("<R>") && h.includes('id="goLesson"'), "홈: 다음 레슨·성장·최근 노트 바로가기");
h = run([], {}, false); assert.ok(h.includes("아직 올라온 노트가 없어요"), "노트 없을 때");
console.log("student-newnote OK");

// (12/16 사용자 '수강생 첫 화면 — 최근에 개발한 성장 등 반영') 홈: 성장(기록 없어도 자리) · 그때와 지금 · 최근 노트 베스트 듣기 · 배지 · 연습 천재
h = run([L("b", "11/26", { seen_at: "x", best: { file_id: "F1" } }), L("a", "11/12", { seen_at: "x", compare: { ok: 1 } })], {}, false, "home");
assert.ok(h.includes("<R>") && h.includes("<GC>") && h.includes("<PILL F1#h>") && h.includes("<B>") && h.includes("<P>") && h.includes("<PP>"), "홈에 성장 카드 모음");
assert.ok(h.indexOf("<PP>") < h.indexOf("<P>") && h.indexOf("<P>") < h.indexOf("<R>"), "(12/16) 나의 연습(칭찬) → 연습 천재 → 정확도 성장");
assert.ok(h.indexOf("<R>") < h.indexOf("<GC>") && h.indexOf("<GC>") < h.indexOf('id="goLesson"'), "성장 → 그때와 지금 → 최근 노트");
ctx.SN.tab = "home"; ctx.data = { name: "하나", lessons: [L("a", "11/01", { seen_at: "x" })], status: {}, growth: { none: 1 }, months: [], goal: null }; ctx.__seen = {}; view.innerHTML = ""; vm.runInContext("timeline()", ctx);
assert.ok(!view.innerHTML.includes("3번 쌓이면"), "(12/16 사용자 '중복') 성장 기록이 없으면 빈 안내 칸 없음");
console.log("student home growth ok");
// (12/16 윈드 서버 검토 버그) 홈 베스트 듣기(#h) 파일 id 복원 · 홈에서도 번갈아 듣기 연결
assert.ok(!/#\[bsmpc\]\$/.test(S) && (S.match(/#\[bsmpch\]\$/g) || []).length >= 4, "모든 재생 코드가 #h 뒤붙임을 떼어 냄");
assert.ok(/wireAlbum\(ls\); try \{ if \(typeof wireCompare === "function"\) wireCompare\(\); \}/.test(S), "홈에서 wireCompare");
console.log("home play fix ok");
assert.ok(!S.includes("놀이터에서 게임하기"), "(12/16 사용자) 놀이터에서 게임하기 버튼 삭제");
