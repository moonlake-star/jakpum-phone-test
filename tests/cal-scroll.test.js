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
