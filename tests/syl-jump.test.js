// (12/21 사용자 '뒷부분에 노래 더 있는데 가사가 다 '~' 이거인거 고쳐') — 끝 글자가 십몇 초 뒤로 끌려간 글자 자리는 바로 앞 글자 옆으로
const fs = require("fs"), assert = require("assert"), path = require("path");
const T = fs.readFileSync(path.join(__dirname, "..", "tune.js"), "utf8").replace(/\r\n/g, "\n");
const g = (re) => { const m = T.match(re); assert.ok(m, "코드 찾기: " + re); return m[0]; };
const sylBd = new Function(g(/  const sylBd = [^\n]*\n/) + "return sylBd;")();
const q = [86.62, "돌아서는데", [86.62, 87.15, 87.55, 87.83, 104.92], "m"];
const b = sylBd(q, 5, 105.17);
assert.ok(b && b.length === 6, "자리 " + b);
assert.ok(b[4] > 87.83 && b[4] < 88.5, "끝 글자는 앞 글자 바로 뒤 " + b[4]);
assert.ok(b[5] <= b[4] + 1.6 + 1e-9, "끝 글자 길이도 짧게 " + b[5]);
// 앞 글자를 몇 초 길게 끈 것은 그대로
const q2 = [10, "사랑해요", [10, 10.3, 10.6, 13.6]];
assert.deepStrictEqual(sylBd(q2, 4, 14.5), [10, 10.3, 10.6, 13.6, 14.5]);
// 시각 순서가 깨졌거나 글자 수가 다르면 안 씀
assert.strictEqual(sylBd([0, "가나", [1, 0.5]], 2, 3), null); assert.strictEqual(sylBd([0, "가나", [0]], 2, 3), null);
console.log("syl jump ok");
