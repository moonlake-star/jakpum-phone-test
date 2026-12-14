// (12/14 사용자) 앞 글자를 이어 부르며 높이만 바뀐 블록 위에 '-' 자동 · 가사 수정 모드에서 톡으로 넣고 빼기
const fs = require("fs"), assert = require("assert"), path = require("path");
const T = fs.readFileSync(path.join(__dirname, "..", "tune.js"), "utf8").replace(/\r\n/g, "\n");
const i = T.indexOf("  function noteRuns("), j = T.indexOf("  const sylBd = (q, n, b) =>"); assert.ok(i > 0 && j > i);
const [melis, noteRuns, dashOp, lyrDashes, lyrTally] = new Function("tgCol", "BAR_GAP", T.slice(i, j) + "return [melis, noteRuns, dashOp, lyrDashes, lyrTally];")(() => 3, 0.5);
const mk = (N) => { const pts = []; for (const [a, b, c] of N) for (let t = a; t < b - 1e-6; t += 0.04) pts.push([+t.toFixed(2), c, c, c]); return { pts, lyr: {} }; };
const at = (cv, S) => melis(cv, S, noteRuns(cv)).map(d => d.t);
// '그대와': 그(레) → 미로 올라갔다(0.12초) → 대(시)
const S = [{ t: 0, v: 0, e: 0.6 }, { t: 0.55, v: 0.6, e: 1.2 }]; let cv = mk([[0, 0.28, 6200], [0.32, 0.44, 6400], [0.6, 1.2, 5900]]);
assert.deepStrictEqual(at(cv, S), [0.32]);
assert.deepStrictEqual(at(mk([[0, 0.5, 6200], [0.6, 1.2, 5900]]), S), [], "글자가 있는 블록엔 없음");
assert.deepStrictEqual(at(mk([[0, 0.12, 6200], [0.4, 0.5, 6400], [0.6, 1.2, 5900]]), S), [], "소리가 끊기면 이은 음 아님");
assert.deepStrictEqual(at({ ...cv, uv: [[0.28, 0.34, "s"]] }, S), [], "자음 소리가 끼면 새 글자일 수 있음");
// 넣고 빼기
let L = dashOp(null, 0.6, "add"); assert.deepStrictEqual(L, [{ t: 0.6 }]); L = dashOp(L, 0.62, "off"); assert.deepStrictEqual(L, [{ t: 0.62, off: 1 }]); assert.deepStrictEqual(dashOp(L, 0.6, "del"), []);
cv.lyr.dash = [{ t: 0.32, off: 1 }]; assert.deepStrictEqual(lyrDashes(cv, S).D, []); cv.lyr.dash = [{ t: 0.6 }]; assert.deepStrictEqual(lyrDashes(cv, S).D.map(d => d.t), [0.32, 0.6]);
const H = fs.readFileSync(path.join(__dirname, "..", "teacher", "index.html"), "utf8"); assert.ok(H.includes("m.dash = Tune.dashOp(m.dash") && H.includes("doc.lyr.dash = Tune.dashOp("));
assert.strictEqual(T.split("if (st.lyrEd) { g.lineWidth").length - 1, 2, "고치는 중엔 글자·- 테두리 주황");
// 끌 때 저장한 글자 수
(async () => { const t = lyrTally(); t.add("c0.1.0", true); t.add("c0.1.0", undefined); t.add("c0.1.1", true); t.add("d0.32", true); t.add("c2.0.0", true); t.add("c2.0.0", true, true); await t.wait(); assert.strictEqual(t.text(), "가사 2글자 · ‘-’ 1개 저장했어요");
  const f = lyrTally(); f.add("c0.0.0", false); f.add("t3", true); await f.wait(); assert.strictEqual(f.text(), "가사 고친 글 1줄 저장했어요 · 1번은 저장하지 못했어요"); const z = lyrTally(); assert.ok(!z.used());
  console.log("lyr dash ok"); })().catch(e => { console.error(e); process.exit(1); });
