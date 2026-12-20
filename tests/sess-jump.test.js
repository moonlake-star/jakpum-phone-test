// (12/20 사용자 그림: 맨 위 26회차 아래로 25·24·23…) 맨 위 회차 기준으로 아래 레슨을 한 칸씩 거꾸로 · 회차확인필요 하나 고칠 때도 거꾸로 제안
const assert = require("assert"), T = require("./_teacher.js")().replace(/\r\n/g, "\n");
const code = T.slice(T.indexOf("function sessGuess(rows, i) {"), T.indexOf("function sessFixSheet(sid, i) {"));
const { sessPlan, sessBack } = new Function(code + "; return { sessPlan, sessBack };")();
const R = (...n) => n.map((name) => ({ l: { name } }));
const rows = R("2026-12-20_26회차", "2026-12-13_17회차", "2026-12-06_16회차", "2026-11-29_15회차", "2026-11-22_14회차", "2026-11-10_13회차", "2026-10-29_12회차", "2026-10-25_11회차");
assert.deepStrictEqual(sessPlan(rows).map((x) => x.nm), ["2026-12-13_25회차", "2026-12-06_24회차", "2026-11-29_23회차", "2026-11-22_22회차", "2026-11-10_21회차", "2026-10-29_20회차", "2026-10-25_19회차"], "26 아래로 25…19");
assert.deepStrictEqual(sessPlan(R("2026-12-20_26회차", "2026-12-13_25회차")), [], "이미 맞으면 버튼 없음");
assert.deepStrictEqual(sessPlan(R("2026-12-20_26회차", "2026-12-13_회차확인필요")).map((x) => x.nm), ["2026-12-13_25회차"], "회차확인필요도");
assert.strictEqual(sessBack(R("2026-11-10_13회차", "2026-10-29_회차확인필요"), 1), 12, "하나 고칠 때도 거꾸로");
assert.ok(T.includes('id="sessAuto"') && !T.includes("sessJump("), "버튼 · 예전 '회차 확인'은 없앰");
console.log("sess plan ok");
