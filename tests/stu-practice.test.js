// (12/06 사용자) 수강생 카드 아래 연습 상황 줄 — 실제 함수 실행
const fs = require("fs"), vm = require("vm"), assert = require("assert");
const T = fs.readFileSync(__dirname + "/../teacher/index.html", "utf8");
const ctx = { Date, Math, Number, Array };
vm.createContext(ctx); vm.runInContext(T.slice(T.indexOf("function stuPrChips("), T.indexOf("function paintStuPractice(")), ctx);
let h = ctx.stuPrChips([{ day: "2026-12-06", sec: 300 }, { day: "2026-12-05", sec: 0 }, { day: "2026-12-04", sec: 90 }], null);
assert.ok(h.includes("7일 중 2일 연습") && h.includes("7분") && !h.includes("📱"), "접속만 한 날은 연습에서 뺌");
assert.ok(ctx.stuPrChips([], null).includes("이번 주 연습 없음"));
assert.strictEqual(ctx.stuPrChips(undefined, null), "", "못 불러오면 비움");
h = ctx.stuPrChips(undefined, { last_at: new Date(Date.now() - 9 * 864e5).toISOString() });
assert.ok(h.includes("9일째 앱 안 열어 봄") && h.includes("chip todo"));
assert.ok(ctx.stuPrChips(undefined, { last_at: new Date().toISOString() }).includes("앱 오늘 접속"));
assert.ok(T.includes('<div class="sum stuPr" data-pr="${esc(d.sid)}"></div>') && T.includes("paintStuPractice(data)"), "카드에 자리 + 목록 그린 뒤 채움");
assert.ok(/if \(!isStaffApp\(\)\) usageOf\(\)/.test(T.slice(T.indexOf("function paintStuPractice("))), "앱 접속은 원장만");
console.log("stu-practice ok");
