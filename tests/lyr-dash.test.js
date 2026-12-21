// (12/14 사용자) 앞 글자를 이어 부르며 높이만 바뀐 블록 위에 '-' 자동 · 가사 수정 모드에서 톡으로 넣고 빼기
const fs = require("fs"), assert = require("assert"), path = require("path");
const T = fs.readFileSync(path.join(__dirname, "..", "tune.js"), "utf8").replace(/\r\n/g, "\n");
const i = T.indexOf("  function noteRuns("), j = T.indexOf("  const sylBd = (q, n, b) =>"); assert.ok(i > 0 && j > i);
const lyrHist = new Function(T.slice(T.indexOf("  function lyrHist("), T.indexOf("  function lyrRestore(")) + "return lyrHist;")();
const [melis, noteRuns, dashOp, lyrDashes, lyrTally] = new Function("tgCol", "BAR_GAP", T.slice(i, j) + "return [melis, noteRuns, dashOp, lyrDashes, lyrTally];")(() => 3, 0.5);
const mk = (N) => { const pts = []; for (const [a, b, c] of N) for (let t = a; t < b - 1e-6; t += 0.04) pts.push([+t.toFixed(2), c, c, c]); return { pts, lyr: {} }; };
const at = (cv, S) => melis(cv, S, noteRuns(cv)).map(d => d.t);
// '그대와': 그(레) → 미로 올라갔다(0.12초) → 대(시)
const S = [{ t: 0, v: 0, e: 0.6 }, { t: 0.55, v: 0.6, e: 1.2 }]; let cv = mk([[0, 0.28, 6200], [0.32, 0.44, 6400], [0.6, 1.2, 5900]]);
assert.deepStrictEqual(at(cv, S), [0.32]);
assert.deepStrictEqual(at(mk([[0, 0.5, 6200], [0.6, 1.2, 5900]]), S), [], "글자가 있는 블록엔 없음");
// (12/21 사용자 '~가 조금 자주') 다음 글자까지 0.2초 안 남으면 없음(예전 0.15초)
assert.deepStrictEqual(at(cv, [{ t: 0, v: 0, e: 0.6 }, { t: 0.5, v: 0.5, e: 1.2 }]), [], "다음 글자가 0.18초 뒤면 없음");
assert.deepStrictEqual(at(mk([[0, 0.12, 6200], [0.4, 0.5, 6400], [0.6, 1.2, 5900]]), S), [], "소리가 끊기면 이은 음 아님");
assert.deepStrictEqual(at({ ...cv, uv: [[0.28, 0.34, "s"]] }, S), [], "자음 소리가 끼면 새 글자일 수 있음");
// (12/14 사용자 '이런 구간에선 "-"가 더 나오게') 정음 없는 머문 음을 거쳐 이어 부르면 그 뒤 음에도 · 줄 끝 시각을 넘어 이어져도
{ const c = mk([[0, 0.28, 5800], [0.28, 0.56, 6000], [0.56, 1.5, 5500]]); c.pts.forEach(p => { if (p[0] >= 0.27 && p[0] < 0.555) p[3] = null; }); assert.deepStrictEqual(at(c, [{ t: 0, e: 0.5 }]), [0.56]); }
// (12/14 사용자) 붙어 있던 음절을 뒤로 옮기면 비게 된 블록에 '-' (자음이 끼었어도) · 안 옮긴 글자면 그대로
{ const wd = { m: true }, Q = [{ t: 0, e: 0.9, wd }, { t: 0.9, e: 1.5, wd }], c = { ...mk([[0, 0.28, 6200], [0.4, 0.8, 6400], [0.88, 1.5, 5900]]), uv: [[0.3, 0.4, "s"]] }; assert.deepStrictEqual(at(c, Q), [0.4]); Q.forEach(q => { q.wd = {}; }); assert.deepStrictEqual(at(c, Q), []); }
// 가사 되돌리기 줄
{ const log = [], h = lyrHist(); assert.strictEqual(h.go(-1), null); h.push({ s: "a", un: () => log.push("ua") && undefined, re: () => log.push("ra") && undefined }); const e = h.push({ s: "b", un: () => log.push("ub") && undefined, re: () => false });
  assert.ok(h.isTop(e)); assert.strictEqual(h.go(-1), "b"); assert.ok(h.canR()); assert.strictEqual(h.go(1), false); assert.strictEqual(h.go(-1), "a"); assert.ok(!h.canU()); assert.strictEqual(h.go(1), "a"); h.push({ s: "c", un() {}, re() {} }); assert.ok(!h.canR()); assert.deepStrictEqual(log, ["ub", "ua", "ra"]); }
// 넣고 빼기
let L = dashOp(null, 0.6, "add"); assert.deepStrictEqual(L, [{ t: 0.6 }]); L = dashOp(L, 0.62, "off"); assert.deepStrictEqual(L, [{ t: 0.62, off: 1 }]); assert.deepStrictEqual(dashOp(L, 0.6, "del"), []);
cv.lyr.dash = [{ t: 0.32, off: 1 }]; assert.deepStrictEqual(lyrDashes(cv, S).D, []); cv.lyr.dash = [{ t: 0.6 }]; assert.deepStrictEqual(lyrDashes(cv, S).D.map(d => d.t), [0.32, 0.6]);
const H = fs.readFileSync(path.join(__dirname, "..", "teacher", "index.html"), "utf8"); assert.ok(H.includes("m.dash = Tune.dashOp(m.dash") && H.includes("doc.lyr.dash = Tune.dashOp("));
assert.strictEqual(T.split("if (st.lyrEd) { g.lineWidth").length - 1, 2, "고치는 중엔 글자·- 테두리 주황");
// 끌 때 저장한 글자 수
(async () => { const t = lyrTally(); t.add("c0.1.0", true); t.add("c0.1.0", undefined); t.add("c0.1.1", true); t.add("d0.32", true); t.add("c2.0.0", true); t.add("c2.0.0", true, true); await t.wait(); assert.strictEqual(t.text(), "가사 2글자 · ‘~’ 1개 저장했어요");
  const f = lyrTally(); f.add("c0.0.0", false); f.add("t3", true); await f.wait(); assert.strictEqual(f.text(), "가사 고친 글 1줄 저장했어요 · 1번은 저장하지 못했어요"); const z = lyrTally(); assert.ok(!z.used());
  console.log("lyr dash ok"); })().catch(e => { console.error(e); process.exit(1); });
