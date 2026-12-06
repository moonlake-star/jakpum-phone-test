// (12/06 사용자) 달력 날짜를 누르면 그날 레슨 카드가 보기 편하게 자동 스크롤 — 실제 함수 실행
const fs = require("fs"), vm = require("vm"), assert = require("assert");
const T = fs.readFileSync(__dirname + "/../teacher/index.html", "utf8");
const src = T.slice(T.indexOf("function calScrollDay()"), T.indexOf("function openCal("));
assert.ok(T.includes('<div class="card" id="calDay">'), "그날 카드에 id");
assert.ok(/\[data-cd\]"\)\.forEach\(b => b\.onclick = \(\) => \{ openCal\(ym, b\.dataset\.cd\); calScrollDay\(\); \}/.test(T), "날짜 누를 때만 스크롤(처음 열 때·새로 그릴 때는 그대로)");
function run(rect, { vh = 800, bar = 0, reduce = false } = {}) {
  let got = null;
  const els = { calDay: { getBoundingClientRect: () => rect }, staffBar: bar ? { offsetParent: {}, offsetHeight: bar } : null, demoBar: null };
  const ctx = { document: { getElementById: (id) => els[id] || null, documentElement: { clientHeight: vh } },
    window: { innerHeight: vh, scrollBy: (o) => (got = o), matchMedia: () => ({ matches: reduce }) }, Math };
  vm.createContext(ctx); vm.runInContext(src + ";calScrollDay()", ctx); return got;
}
assert.strictEqual(run({ top: 300, bottom: 600, height: 300 }), null, "다 보이면 그대로");
let r = run({ top: 700, bottom: 1000, height: 300 });
assert.strictEqual(r.top, 212, "짧은 카드: 아래 끝이 보일 만큼만"); assert.strictEqual(r.behavior, "smooth");
r = run({ top: 650, bottom: 2250, height: 1600 });
assert.strictEqual(r.top, 642, "긴 목록: 카드 머리를 위쪽(8px)에");
r = run({ top: 650, bottom: 2250, height: 1600 }, { bar: 30 });
assert.strictEqual(r.top, 612, "위 고정 띠 높이만큼 비킴");
r = run({ top: 700, bottom: 1000, height: 300 }, { reduce: true });
assert.strictEqual(r.behavior, "auto", "움직임 줄이기 설정 존중");
r = run({ top: -200, bottom: 100, height: 300 });
assert.strictEqual(r.top, -208, "카드 머리가 위로 숨어 있으면 내려 보여 줌");
console.log("cal-scroll ok");
// (12/06 사용자 '윤지선이 같은 시간 2개씩') 같은 수강생·날짜·시각 일정은 한 번만
{ const ctx2 = {}; vm.createContext(ctx2); vm.runInContext(T.slice(T.indexOf("function calDedup("), T.indexOf("function openCal(")), ctx2);
  const d = "2026-12-08", r = ctx2.calDedup([
    { date: d, time: "18:30", s: "scheduled", sid: "S2", name: "김가명", event_id: "g1" },
    { date: d, time: "18:30", s: "scheduled", sid: "S2", name: "김가명", ro: true, ev: "x" },
    { date: d, time: "18:30", s: "scheduled", sid: "S2", name: "김가명", event_id: "g2" },
    { date: d, time: "18:30", s: "cancelled", sid: "S2", name: "김가명", event_id: "g3" },
    { date: d, time: "19:30", s: "scheduled", sid: "S2", name: "김가명", event_id: "g4" },
    { date: d, time: "18:30", s: "scheduled", sid: "S3", name: "이가명", event_id: "g5" }]);
  assert.strictEqual(JSON.stringify(r.map(x => x.event_id)), JSON.stringify(["g1", "g3", "g4", "g5"]), "강사 앱 일정·같은 상태 중복은 빼고, 휴강/다른 시각/다른 수강생은 남김"); }
{ const ctx3 = {}; vm.createContext(ctx3); vm.runInContext(T.slice(T.indexOf("function calDedup("), T.indexOf("function openCal(")), ctx3);
  const r = ctx3.calDedup([{ date: "2026-12-03", time: "18:30", s: "review", sid: "S2", event_id: "n" }, { date: "2026-12-03", time: "18:30", s: "moved", to: "2026-12-03", sid: "S2", event_id: "o" },
    { date: "2026-12-10", time: "18:30", s: "moved", to: "2026-12-08", sid: "S2", event_id: "m" }]);
  assert.strictEqual(r.map(x => x.event_id).join(), "n,m", "같은 날 이동(반복 일정 새로 만듦)은 숨기고 진짜 이동은 남김"); }
console.log("cal-dedup ok");
// (12/06 에이) 옮겨 온 레슨 표시 · 정기 변경 표시
{ const c4 = { calDay: (d) => d.slice(5).replace("-", "/") }; vm.createContext(c4); vm.runInContext(T.slice(T.indexOf("function calFromTag("), T.indexOf("function calDedup(")), c4);
  const by = { "2026-12-10": [{ date: "2026-12-10", s: "moved", to: "2026-12-08", sid: "S2" }], "2026-12-08": [{ date: "2026-12-08", s: "scheduled", sid: "S2" }] };
  assert.ok(c4.calFromTag(by["2026-12-08"][0], by).includes("12/10에서 이동 · 1회"));
  assert.strictEqual(c4.calFromTag({ date: "2026-12-08", s: "scheduled", sid: "S3" }, by), "");
  assert.ok(T.includes("↻ 이날부터 매주 ") && T.includes("x.since ?"), "정기 변경 첫 회차 표시"); }
console.log("cal-move-tags ok");
