// (12/11 사용자 시안 A) 수강생·공유 화면: 블록 위 음 이름 대신 가사 글자
const fs = require("fs"), assert = require("assert"), path = require("path");
const T = fs.readFileSync(path.join(__dirname, "..", "tune.js"), "utf8");
assert.ok(T.includes("st.lyrNote = stu && !o.teacher;"), "수강생·공유 화면만 켬(선생님 보정 화면은 음 이름)");
const src = T.match(/  function sylMap\(cv, kt\) \{[\s\S]*?\n  \}\n/)[0] + T.match(/  function sylOf\(R, r\) \{[\s\S]*?\n  \}\n/)[0] + T.match(/  const lySig = [^\n]*\n/)[0];
const [sylMap, sylOf] = new Function("BAR_GAP", src + "return [sylMap, sylOf];")(0.5);
// 낱말 둘: '가나다'(블록 3) · '라마'(블록 3 = 끌어 부름 → 마지막은 남는 글자 없음) · 블록 1개에 '바사아'(남는 글자 몰아 씀)
const notes = [[0, 60], [0.5, 62], [1, 64], [2, 65], [2.5, 67], [3, 65], [4, 60]];
const pts = []; for (let i = 0; i < 260; i++) { const t = i * 0.02, n = notes.find(q => t >= q[0] && t < q[0] + 0.4); pts.push([t, null, null, n ? n[1] * 100 : null]); }
const cv = { pts, lyr: { lines: [[0, 4.5, [[0, "가나다"], [1.95, "라마"], [3.95, "바사 아"]]]] } };
const R = sylMap(cv, 3).map(r => r.syl);
assert.deepStrictEqual(R, ["가", "나", "다", "라", "마", "", "바사아"]);
assert.strictEqual(sylMap(cv, 3), sylMap(cv, 3), "한 번 계산해 둠");
assert.strictEqual(sylMap({ pts }, 3), null, "가사 없으면 음 이름 그대로");
// 화면 막대가 중간부터 보여도(시작 시각이 달라도) 같은 글자
const RR = sylMap(cv, 3); assert.strictEqual(sylOf(RR, { t0: 0.7, t1: 0.9, c: 6200 }), "나");
// 목표음이 바뀌면 다시 계산
const pts2 = pts.map(p => [p[0], null, null, p[3] === 6000 ? 5900 : p[3]]); const cv2 = { pts: pts2, lyr: cv.lyr };
assert.strictEqual(sylMap(cv2, 3)[0].c, 5900);
// 고친 구간 경계가 같은 두 막대(가운데 잠깐 끊김)도 원래 소리 구간으로 각자 글자
const pf = []; for (let i = 0; i < 60; i++) { const t = i * 0.02; pf.push([t, null, null, (t < 0.4 || t >= 0.6) && t < 1.0 ? 6000 : null]); }
const cvf = { pts: pf, _fixes: [{ t0: 0, t1: 1.0 }], lyr: { lines: [[0, 1, [[0, "가나"]]]] } };
const RF = sylMap(cvf, 3); assert.deepStrictEqual(RF.map(r => r.syl), ["가", "나"]);
assert.strictEqual(sylOf(RF, { t0: 0, t1: 1, r0: 0.6, r1: 1.0, c: 6000 }), "나");
// 같은 줄의 낱말만 바뀌어도 다시 계산
cvf.lyr.lines[0][2][0][1] = "다라"; assert.deepStrictEqual(sylMap(cvf, 3).map(r => r.syl), ["다", "라"]);
console.log("lyr-note OK");
