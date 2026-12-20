// (12/20 사용자 그림 '12/13 17회차 → 12/20 26회차') 회차가 앞 레슨 + 1이 아니면 목록에 '🔢 회차 확인' · 고치기 창은 앞 레슨 + 1을 제안
const assert = require("assert"), T = require("./_teacher.js")().replace(/\r\n/g, "\n");
const code = T.slice(T.indexOf("function sessGuess(rows, i) {"), T.indexOf("function sessName(name, n) {"));
const { sessGuess, sessJump } = new Function(code + "; return { sessGuess, sessJump };")();
const R = (...n) => n.map((name) => ({ l: { name } }));
const rows = R("2026-12-20_26회차", "2026-12-13_17회차", "2026-12-06_16회차", "2026-10-29_회차확인필요");
assert.strictEqual(sessJump(rows, 0), 18, "26 → 18 제안");
assert.strictEqual(sessJump(rows, 1), 0, "17은 16 다음이라 그대로");
assert.strictEqual(sessJump(rows, 2), 0, "가장 오래된 회차는 비교 대상 없음");
assert.strictEqual(sessGuess(rows, 3), 1, "회차확인필요(10/29)는 앞 회차 없음 → 1");
assert.ok(T.includes("${typeof sessJump === \"function\" && sessJump(rows, i) ? ` <button type=\"button\" class=\"small ghost sessFix\""), "목록 버튼");
console.log("sess jump ok");
