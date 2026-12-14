// (12/14 사용자) '멀'이 안 보임(🎤원음 음) · 4반음 넘게 내려갔다 2음 안에 올라오면 글자를 앞뒤 높이쯤에 두고 점선 · 블롭 가사 조금 위로
const fs = require("fs"), assert = require("assert"), path = require("path");
const T = fs.readFileSync(path.join(__dirname, "..", "tune.js"), "utf8").replace(/\r\n/g, "\n");
const i = T.indexOf("  function sylCent(cv, x) {"), j = T.indexOf("  function noteRuns("); assert.ok(i > 0 && j > i);
const [sylCent, sylDip, sibOf] = new Function("tgCol", T.slice(i, j) + "return [sylCent, sylDip, sibOf];")(() => 3);
const mk = (h) => { const S = h.map((c, k) => ({ t: k * 0.5, e: k * 0.5 + 0.5, c })); return (k) => sylDip(S, k, (x) => S[x].c); };
let d = mk([6900, 6200, 6900, 7100]); assert.deepStrictEqual([0, 1, 2, 3].map(d), [null, 6900, null, null], "천천히 멀어져의 '멀'");
d = mk([6900, 6600, 6900]); assert.strictEqual(d(1), null, "3반음은 그대로");
d = mk([7000, 6400, 6300, 6900]); assert.deepStrictEqual([d(1), d(2)], [6900, 6900], "두 음 내려갔다 올라옴");
d = mk([7000, 6400, 6300, 6400, 7000]); assert.deepStrictEqual([1, 2, 3].map(d), [null, null, null], "2음 안에 안 올라오면 그대로");
d = mk([6900, 6200, 6300]); assert.strictEqual(d(1), null, "내려간 채 머무름");
{ const S = [{ t: 0, e: 0.5, c: 6900 }, { t: 2, e: 2.5, c: 6200 }, { t: 2.5, e: 3, c: 6900 }]; assert.strictEqual(sylDip(S, 1, (x) => S[x].c), null, "멀리 떨어진 앞 글자와는 안 이음"); }
// 원음으로 둔 음의 높이 = 부른 높이
assert.strictEqual(sylCent({ pts: [[0, 6200, 6900, 6900], [0.1, 6210, 6900, 6900]], _fixes: [{ t0: 0, t1: 0.2, off: true }] }, { t: 0, e: 0.4 }), 6210);
assert.strictEqual(sylCent({ pts: [[0, 6200, 6900, 6900]] }, { t: 0, e: 0.4 }), 6900);
assert.ok(T.includes("OFF_.some(f => +P[i][0] >= f.t0 - 0.001") && T.includes("const spot = (c0, hw, hh, near, only, sib)") && T.includes("\"rgba(255,255,255,.5)\")"));
// 치찰음으로 시작하는 글자 = 그 모양 위
{ const U = [{ k: "s", t0: 27.04, t1: 27.23 }, { k: "b", t0: 29, t1: 30 }], f = (s, t) => sibOf(U, { s, t }); assert.strictEqual(f("sor-", 27.14), U[0]); assert.strictEqual(f("서", 27.2), U[0]); assert.strictEqual(f("내", 27.2), null); assert.strictEqual(f("row", 27.2), null); assert.strictEqual(f("shows", 29.5), null); }
console.log("lyr dip ok");
// (12/14 사용자 '이렇게 하지는 말자') 잠깐 내려간 글자를 위로 띄우고 점선으로 잇는 배치는 끔 — 글자는 그 음 바로 위
{ const T_ = require("fs").readFileSync(require("path").join(__dirname, "..", "tune.js"), "utf8");
  if (!T_.includes("{ const dc = null; /* (12/14 사용자 '이렇게 하지는 말자')")) throw new Error("띄움·점선 배치가 다시 켜짐"); console.log("lyr dip off ok"); }
