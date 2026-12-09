// (12/09 사용자) '회차확인필요' 레슨은 목록에서 바로 회차 정하기 — 추천 회차·이름 규칙
const fs = require("fs"), assert = require("assert");
const H = fs.readFileSync(__dirname + "/../teacher/index.html", "utf8");
const grab = (n) => { const i = H.indexOf("function " + n + "("); let d = 0, j = H.indexOf("{", i); for (; j < H.length; j++) { if (H[j] === "{") d++; else if (H[j] === "}" && !--d) break; } return H.slice(i, j + 1); };
const sessGuess = eval("(" + grab("sessGuess") + ")"), sessName = eval("(" + grab("sessName") + ")");
const rows = [{ l: { name: "2026-12-06_회차확인필요" } }, { l: { name: "2026-11-29_15회차" } }, { l: { name: "2026-11-22_14회차" } }, { l: { name: "2026-10-29_회차확인필요" } }, { l: { name: "2026-10-20_03회차" } }];
assert.strictEqual(sessGuess(rows, 0), 16, "바로 앞 회차 + 1");
assert.strictEqual(sessGuess(rows, 3), 4, "그 날짜 이전 회차 기준");
assert.strictEqual(sessGuess([{ l: { name: "2026-12-06_회차확인필요" } }], 0), 1);
assert.strictEqual(sessName("2026-12-06_회차확인필요", 7), "2026-12-06_07회차");
assert.ok(/data-sess="\$\{i\}"/.test(H) && /e\.stopPropagation\(\); sessFixSheet\(sid/.test(H), "목록 줄 안 버튼(레슨 열기와 따로)");
console.log("sess-fix ok");
