// (12/06 사용자) 수강생 카드 아래 연습 상황 한 줄('다이어트': 칩 대신 짧은 글) — 실제 함수 실행
const fs = require("fs"), vm = require("vm"), assert = require("assert");
const T = fs.readFileSync(__dirname + "/../teacher/index.html", "utf8");
const ctx = { Date, Math, Number, Array };
vm.createContext(ctx); vm.runInContext(T.slice(T.indexOf("function stuPrChips("), T.indexOf("function paintStuPractice(")), ctx);
let h = ctx.stuPrChips([{ day: "2026-12-06", sec: 300 }, { day: "2026-12-05", sec: 0 }, { day: "2026-12-04", sec: 90 }], null);
assert.ok(h.includes("연습 2/7일 7분") && !h.includes("앱"), "접속만 한 날은 연습에서 뺌");
assert.ok(ctx.stuPrChips([], null).includes("연습 없음(7일)"));
assert.strictEqual(ctx.stuPrChips(undefined, null), "", "못 불러오면 비움");
h = ctx.stuPrChips(undefined, { last_at: new Date(Date.now() - 9 * 864e5).toISOString() });
assert.ok(h.includes('class="w">앱 9일째 안 열어 봄'));
assert.ok(ctx.stuPrChips(undefined, { last_at: new Date().toISOString() }).includes(">앱 오늘<"));
assert.ok(T.includes('<div class="stuPr" data-pr="${esc(d.sid)}" data-ll=') && T.includes("paintStuPractice(data)"), "카드에 자리 + 목록 그린 뒤 채움");
assert.ok(/if \(!isStaffApp\(\)\) usageOf\(\)/.test(T.slice(T.indexOf("function paintStuPractice("))), "앱 접속은 원장만");
{ const day = (n) => new Date(Date.now() + 9 * 36e5 - n * 864e5).toISOString().slice(0, 10);
  let h2 = ctx.stuPrChips(undefined, null, { last: day(3), sub: day(1) });
  assert.ok(h2.includes(">레슨 3일 전<") && h2.includes("미션 ✓"), "레슨 뒤 카톡 과제 제출");
  h2 = ctx.stuPrChips(undefined, null, { last: day(3), sub: day(5), rec: "" });
  assert.ok(h2.includes("미션 녹음 아직") && !h2.includes("✓"), "레슨 전 제출은 이번 미션 아님");
  h2 = ctx.stuPrChips(undefined, null, { last: day(16), rec: day(2) });
  assert.ok(h2.includes('class="w">레슨 16일 전') && h2.includes("미션 ✓"), "2주 넘으면 주황 · 앱 미션 제출도 셈");
  assert.ok(!ctx.stuPrChips(undefined, null, { last: day(2) }).includes("아직"), "녹음 목록을 모르면(강사 앱) 단정 안 함");
  h2 = ctx.stuPrChips([{ sec: 60 }], { last_at: new Date().toISOString() }, { last: day(3), sub: day(1) });
  assert.ok(!/[📅🎤📱🎙]/u.test(h2) && !h2.includes("chip") && h2.split(" · ").length === 4, "이모지·칩 없이 한 줄 4토막"); }
console.log("stu-practice ok");
