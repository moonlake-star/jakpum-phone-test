// (12/13 사용자 '옥타브 적용했는데 undo가 잘 안 돼') 옥타브 표시가 되돌리기 기록에 들어가고, 되돌리면 그래프 점도 돌아옴
const assert = require("assert"), fs = require("fs"), path = require("path");
const H = fs.readFileSync(path.join(__dirname, "..", "teacher", "index.html"), "utf8"), T = fs.readFileSync(path.join(__dirname, "..", "tune.js"), "utf8");
assert.ok(T.includes("H.rec = rec;") && T.includes("cv._histRec = hist ? (l) => hist.rec(l) : null;"), "기록 함수를 cv에 연결");
assert.ok(H.includes("cv._histRec && cv._histRec(`🎚 옥타브"), "옥타브 바꾸면 기록");
assert.ok(H.includes("octSet(h.om || []);") && H.includes("{ om: r.octave_marks }"), "기록에 옥타브 표시 · 되돌리면 복원");
// octSet 동작: 표시 지우면 점이 원래대로
const a = H.indexOf("const octShift = "), b = H.indexOf("const histGet = () =>");
const r = { octave_marks: [{ t0: 1, t1: 2, d: 1 }] }, cv = { pts: [[0.5, 6000], [1.5, 7200], [2.5, 6100]], _orig: {}, _rend: {} };
const octSet = new Function("r", "cv", "toA", H.slice(a, b) + "return octSet;")(r, cv, (x) => x);
octSet([]); assert.deepStrictEqual(cv.pts.map(p => p[1]), [6000, 6000, 6100], "옥타브 표시 지우면 그 구간 한 옥타브 내려 원래대로"); assert.ok(!("octave_marks" in r));
octSet([{ t0: 1, t1: 2, d: -1 }]); assert.deepStrictEqual(cv.pts.map(p => p[1]), [6000, 4800, 6100], "아래로 표시");
console.log("ok oct-undo");
