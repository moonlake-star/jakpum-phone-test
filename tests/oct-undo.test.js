// (12/13 사용자 '옥타브 적용했는데 undo가 잘 안 돼') 옥타브 표시가 되돌리기 기록에 들어가고, 되돌리면 그래프 점도 돌아옴
const assert = require("assert"), fs = require("fs"), path = require("path");
const H = require("./_teacher.js")(), T = fs.readFileSync(path.join(__dirname, "..", "tune.js"), "utf8");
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
// (12/19 사용자 '옥타브를 올려서 저장했는데 다시 한 옥타브 아래로') 완성본에 아직 안 들어간 옥타브 표시는 열 때 그래프 점에 바로 입힘
{ const sig = (q) => JSON.stringify(q.octave_marks || []);
  const run = (r_) => { const cv_ = { pts: [[0.5, 6000], [1.5, 6000], [2.5, 6100]], _orig: {}, _rend: {} }; new Function("r", "cv", "toA", "mkEditsSig", H.slice(a, b))(r_, cv_, (x) => x, sig); return cv_.pts.map(p => p[1]); };
  const M = [{ t0: 1, t1: 2, d: 1 }];
  assert.deepStrictEqual(run({ octave_marks: M, baked_sig: sig({}) }), [6000, 7200, 6100], "표시 뒤 아직 다시 안 만듦 → 열 때 입힘");
  assert.deepStrictEqual(run({ octave_marks: M, baked_sig: sig({ octave_marks: M }) }), [6000, 6000, 6100], "이미 완성본에 들어감 → 그대로(두 번 안 올림)");
  assert.deepStrictEqual(run({ octave_marks: M, baked_om: [] }), [6000, 7200, 6100], "baked_om 기록 우선");
  assert.deepStrictEqual(run({ octave_marks: M, baked_sig: "x" }), [6000, 6000, 6100], "모르면 예전처럼");
  assert.deepStrictEqual(run({ octave_marks: M, baked_sig: "x", result: { pitch: { octave_marks: 0 } } }), [6000, 7200, 6100], "지금 완성본은 옥타브 표시 0개로 만듦 → 입힘");
  assert.ok(H.includes("q.baked_om = (q.octave_marks || []).map(m => ({ ...m }));"), "다시 만들 때 들어간 표시 기록");
  console.log("ok oct open apply"); }
