// (12/20 사용자 그림 '12/13 17회차 → 12/20 26회차') 회차가 앞 레슨 + 1이 아니면 목록에 '🔢 회차 확인' · 고치기 창은 앞 레슨 + 1을 제안
const assert = require("assert"), T = require("./_teacher.js")().replace(/\r\n/g, "\n");
const code = T.slice(T.indexOf("function sessGuess(rows, i) {"), T.indexOf("function sessName(name, n) {"));
const code2 = code;
const { sessGuess, sessJump, sessBack } = new Function(code2 + "; return { sessGuess, sessJump, sessBack };")();
const R = (...n) => n.map((name) => ({ l: { name } }));
const rows = R("2026-12-20_26회차", "2026-12-13_17회차", "2026-12-06_16회차", "2026-10-29_회차확인필요");
assert.strictEqual(sessJump(rows, 0), 18, "26 → 18 제안");
assert.strictEqual(sessJump(rows, 1), 0, "17은 16 다음이라 그대로");
assert.strictEqual(sessJump(rows, 2), 0, "가장 오래된 회차는 비교 대상 없음");
assert.strictEqual(sessGuess(rows, 3), 1, "회차확인필요(10/29)는 앞 회차 없음 → 1");
assert.ok(T.includes("${typeof sessJump === \"function\" && sessJump(rows, i) ? ` <button type=\"button\" class=\"small ghost sessFix\""), "목록 버튼");
// (12/20 사용자 '직전 레슨들의 회차 숫자만 역순으로') 회차확인필요 = 가까운 뒤 회차에서 한 칸씩 거꾸로
const R2 = R("2026-12-13_17회차", "2026-11-10_13회차", "2026-10-29_회차확인필요", "2026-10-25_회차확인필요", "2026-10-18_회차확인필요");
assert.deepStrictEqual([0, 1, 2, 3, 4].map((i) => sessBack(R2, i)), [0, 0, 12, 11, 10], "13 아래로 12·11·10");
assert.ok(T.includes('id="sessAuto"') && T.includes("sessBack(st._rows, i) || sessGuess(st._rows, i)"), "한 번에 붙이기 버튼 · 고치기 창 제안도 거꾸로");
console.log("sess jump ok");
