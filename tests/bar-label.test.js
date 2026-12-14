// (12/14 사용자) 블록 위 음 이름·'원음' 이름표는 왼쪽 끝에 걸리지 않고 블록과 함께 나감
const fs = require("fs"), assert = require("assert"), path = require("path");
const T = fs.readFileSync(path.join(__dirname, "..", "tune.js"), "utf8").replace(/\r\n/g, "\n");
const i = T.indexOf("  function runHead("), j = T.indexOf("  const sylBd = (q, n, b) =>"); assert.ok(i > 0 && j > i);
const head = new Function("BAR_GAP", T.slice(i, j) + "return runHead;")(0.5);
const P = []; for (let k = 0; k < 100; k++) P.push([+(k * 0.04).toFixed(2), 0, 0, k < 25 ? 6900 : 7100]);
const no = () => -1;
assert.strictEqual(head({ pts: P }, 3, 2, no), 1, "화면 왼쪽이 2초여도 음은 1초에 시작");
assert.strictEqual(head({ pts: P }, 3, 0.4, no), 0);
assert.strictEqual(head({ pts: P }, 3, 2, (t) => (t < 1.5 ? 0 : -1)), 1.52, "고친 구간 경계에서 멈춤");
assert.ok(!/fillText\((nm_|"🎤 원음"), Math\.max\(L/.test(T));
console.log("bar label ok");
