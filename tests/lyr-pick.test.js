// (12/11 사용자 '하나씩 제보·수동 수정은 너무 힘듦 → 글자 시작 찍기') 강사가 블록 위 글자를 끌면 그 낱말 셋째 칸(글자 시작들)+넷째 칸 "m"에 적고, 그린 자리 = 글자 시작
const fs = require("fs"), assert = require("assert"), path = require("path");
const T = fs.readFileSync(path.join(__dirname, "..", "tune.js"), "utf8");
const grab = (re) => { const m = T.match(re); assert.ok(m, "코드 찾기: " + re); return m[0]; };
const src = grab(/  function lyrOnsets\(cv\) \{[\s\S]*?\n  \}\n/) + grab(/  function charBounds\(cv, a, b, n\) \{[\s\S]*?\n  \}\n/) + grab(/  function charBoundsX\(cv, a, b0, b, n\) \{[\s\S]*?\n  \}\n/)
  + grab(/  function songEnd\(cv\) \{[\s\S]*?\n  \}\n/) + grab(/  function wordLen\(cv, LN, j, ln, ws, k, a, nx\) \{[\s\S]*?\n  \}\n/) + grab(/  function lyrLines\(cv\) \{[\s\S]*?\n  \}\n/) + grab(/  function sylTimes\(cv\) \{[\s\S]*?\n  \}\n/)
  + grab(/  function lyrMove\(cv, q, ci, tn\) \{[\s\S]*?\n  \}\n/) + grab(/  function lyrRestore\([^\n]*\n/) + grab(/  const lyrClean = [^\n]*\n/) + grab(/  const lySig = [^\n]*\n/) + grab(/  const sylBd = [^\n]*\n/) + grab(/  function envCv\(cv\) \{[^\n]*\n/) + grab(/  function dipPick\(cv, on, n, part\) \{[\s\S]*?\n  \}\n/);
const [sylTimes, lyrMove, lyrRestore, lyrClean] = new Function("tgCol", src + "return [sylTimes, lyrMove, lyrRestore, lyrClean];")((cv) => cv.target ? 2 + (cv.levels || []).length : 0);
// 이어 부르는 세 음: 0~1 도 · 1~2 레 · 2~3.4 미 (끊김 없음) → '가나다' 한 낱말
const notes = [[0, 1, 60], [1, 2, 62], [2, 3.4, 64]];
const pts = []; for (let i = 0; i < 180; i++) { const t = +(i * 0.02).toFixed(2), n = notes.find(q => t >= q[0] && t < q[1]); if (n) pts.push([t, n[2] * 100 + 5, n[2] * 100]); }
const cv = { pts, target: true, levels: [], lyr: { lines: [[0, 3.4, [[0, "가나다"]]], [5, 6, [[5, "라"]]]] } };
const S0 = sylTimes(cv), w = cv.lyr.lines[0][2][0];
assert.strictEqual(S0.length, 3); const v0 = S0.map(x => x.v);
// 둘째 글자 '나'를 1.30초로
const rs = lyrMove(cv, w, 1, 1.3);
assert.ok(rs && rs.li === 0 && rs.wi === 0 && rs.w === "가나다", "줄·낱말 순번");
assert.strictEqual(w[3], "m", "손으로 맞춘 낱말 표시"); assert.strictEqual(w[2][1], 1.3, "고른 글자 = 끈 자리");
assert.strictEqual(w[2][0], +v0[0].toFixed(2), "안 건드린 글자는 지금 그려진 자리 그대로"); assert.strictEqual(w[2][2], +v0[2].toFixed(2));
const S1 = sylTimes(cv); assert.notStrictEqual(S1, S0, "다시 계산");
assert.deepStrictEqual(S1.map(x => +x.t.toFixed(2)), w[2], "글자 시작 = 셋째 칸");
assert.ok(S1.every(x => x.v === x.t), "손으로 맞춘 낱말은 그린 자리 = 글자 시작(도착점 다시 찾지 않음)");
// 첫 글자를 옮기면 낱말 시작·줄 시작도 같이
lyrMove(cv, w, 0, 0.1); assert.strictEqual(w[0], 0.1); assert.strictEqual(cv.lyr.lines[0][0], 0.1, "줄 첫 낱말이면 줄 시작도");
// 저장용 사본은 계산 보관물 없이 배열만 · JSON으로 옮길 수 있음
const cl = lyrClean(cv); assert.deepStrictEqual(cl[0][2][0], [0.1, "가나다", w[2], "m"]); assert.ok(!JSON.stringify(cl).includes("_st"));
// 되돌리기 = 맨 처음 모습
const fresh = { pts, target: true, levels: [], lyr: { lines: [[0, 3.4, [[0, "가나다"]]], [5, 6, [[5, "라"]]]] } }, w2 = fresh.lyr.lines[0][2][0];
const r2 = lyrMove(fresh, w2, 2, 2.5); lyrRestore(fresh, w2, r2.before);
assert.deepStrictEqual(fresh.lyr.lines[0], [0, 3.4, [[0, "가나다"]]], "되돌리면 원래대로"); assert.deepStrictEqual(sylTimes(fresh).map(x => x.v), v0);
// 순서가 뒤집히게 끌어도 글자 순서는 지킴
lyrMove(fresh, w2, 1, 0); const c = w2[2]; for (let i = 1; i < c.length; i++) assert.ok(c[i] > c[i - 1], "순서 " + c);
// 화면: 강사만 '가 글자' 버튼(저장 함수가 있을 때) · 끌기는 화면 이동보다 먼저 잡음
assert.ok(/typeof o\.onLyrSave === "function" \? `<button type="button" class="tfLyrB"/.test(T), "저장 함수 있을 때만 버튼");
assert.ok(T.includes('wrap.addEventListener("pointerdown", (e) => { if (!st.lyrEd'), "찍기 모드 끌기를 먼저 잡음");
const H = fs.readFileSync(path.join(__dirname, "..", "teacher", "index.html"), "utf8");
assert.ok(H.includes("onLyrSave: (u) => lyrSave(j, curveF, u)"), "강사 음표 고치기 화면에 저장 연결");
assert.ok(/LYR_BAK = "pitch_curve\.lyr_bak\.json"/.test(H) && H.includes('LYR_MAN = "가사글자시각.json"'), "처음 한 번 원래 가사 보관 · 손 값 파일");
console.log("lyr pick ok");
