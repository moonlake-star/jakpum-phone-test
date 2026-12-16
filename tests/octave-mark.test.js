// (11/09 10:47 사용자 고) 인식 옥타브 바로잡기: 음표 창 '8va' → 한 옥타브 위/아래로 '인식만'(소리 그대로) · 서버 요청 r.octave_marks
const assert = require("assert"), fs = require("fs"), path = require("path");
const T = fs.readFileSync(path.join(__dirname, "..", "tune.js"), "utf8"), H = require("./_teacher.js")();
assert.strictEqual((T.match(/data-oct aria-label="인식 옥타브 바로잡기\(소리는 그대로\)">8va<\/button>/g) || []).length, 3, "기본·고급·옛 창"); assert.ok(T.includes(`class="tfV4B tfOct" data-oct`), "V4 팝업 2줄 8va(11/18)");
assert.ok(T.includes("try { cv.onOctave(b.t0, b.t1, dd); }") && T.includes("<b>이 음 높이를 한 옥타브 틀리게 읽었나요?</b>"));
const blk = H.match(/const octHit = [\s\S]*?const octSet = [^\n]*/)[0];
const r = {}; let writes = 0; const cv = { pts: [[0, 4700, 4710, 4700, 4700], [0.04, 4705, 4710, 4700, 4700], [0.08, 6200, 6200, 6200, 6200]], _orig: { 1: 4700 } };
new Function("r", "cv", "r4", "toO", "toA", "mkWrite", "paintFixN", blk)(r, cv, (x) => Math.round(x * 1e4) / 1e4, (x) => x, (x) => x, () => { writes++; return Promise.resolve(); }, () => {});
cv.onOctave(0, 0.04, 1);
assert.deepStrictEqual(r.octave_marks, [{ t0: 0, t1: 0.04, d: 1 }]); assert.deepStrictEqual(cv.pts[0], [0, 5900, 5910, 5900, 5900]); assert.strictEqual(cv._orig[1], 5900); assert.strictEqual(cv.pts[2][1], 6200);
assert.strictEqual(cv.octOf(0, 0.04), 1);
cv.onOctave(0, 0.04, 0); assert.ok(!(r.octave_marks || []).length); assert.strictEqual(cv.pts[0][1], 4700); assert.strictEqual(writes, 2);
cv.onOctave(0, 0.04, 0); assert.strictEqual(writes, 2, "바뀐 게 없으면 저장 안 함");
// (12/16 코덱스 [66] P1) 긴 음을 올린 뒤 앞 조각만 지우면 뒤 조각은 그대로 한 옥타브 위 · 되돌리기 기록과 같은 길(octSet)
{ const r2 = {}; const cv2 = { pts: [[0, 5000], [0.04, 5000], [0.08, 5000], [0.12, 5000]], _orig: {} };
  new Function("r", "cv", "r4", "toO", "toA", "mkWrite", "paintFixN", blk)(r2, cv2, (x) => Math.round(x * 1e4) / 1e4, (x) => x, (x) => x, () => Promise.resolve(), () => {});
  cv2.onOctave(0, 0.12, 1); assert.deepStrictEqual(cv2.pts.map(p => p[1]), [6200, 6200, 6200, 6200]);
  cv2.onOctave(0, 0.04, 0); assert.deepStrictEqual(r2.octave_marks, [{ t0: 0.04, t1: 0.12, d: 1 }]);
  assert.deepStrictEqual(cv2.pts.map(p => p[1]), [5000, 6200, 6200, 6200], "앞 조각만 내려가고 뒤 조각은 그대로(두 번 오르지 않음)"); }
console.log("octave-mark ok");
