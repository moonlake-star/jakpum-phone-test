// 야간 점검 2026-12-05: 실행되지 않던 코드(if (false …))를 지운 뒤에도 쓰는 기능은 그대로 남아 있는지 + 다시 생기지 않게
const fs = require("fs"), assert = require("assert");
const T = fs.readFileSync(__dirname + "/../tune.js", "utf8");
assert.ok(T.includes("st.snapNote = () => snapNote();"), "고치기 창 🧲 단추가 쓰는 snapNote 는 그대로");
assert.ok(T.includes('if (c === "snap") { try { st.snapNote && st.snapNote(); } catch {} }'), "메뉴의 snap 동작 그대로");
assert.ok(T.includes("function smoothPath(g, P)"), "음정선 그리기 함수 그대로");   // (12/05 사용자 시안 A) 반대편 선이 일반 선이 되며 dotPath(구슬 점)는 뺌
assert.ok(!/if \(false\b/.test(T) && !/if \(false &&/.test(T), "죽은 if (false …) 블록 없음");
console.log("ok");
