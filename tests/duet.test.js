// (12/14 사용자 '메인만 보정 · 코러스 라인은 반투명 회색 블롭과 회색 라인') 화음 곡: 보컬 트랙 = 메인만, 코러스는 나란히 그대로
const assert = require("assert"), fs = require("fs"), path = require("path");
const T = require("./_teacher.js")(), U = fs.readFileSync(path.join(__dirname, "..", "tune.js"), "utf8");
const cut = (a, b) => { const i = T.indexOf(a), j = T.indexOf(b, i); assert.ok(i > 0 && j > i, "코드 찾기 " + a); return T.slice(i, j); };
const B = (v) => { const d = Float32Array.from(v); return { length: d.length, duration: d.length, getChannelData: () => d }; };
(async () => {
  const files = { p0: [1, 2, 3, 4], lead: [.5, 1, 2, 3], p3: [2, 3, 4, 5] }, log = [];
  const src = cut("let mkDuet = null;", "\n// (11/12 10:52 사용자 '들어볼 때 끊김은");
  const mkCtx = { createBufferSource: () => ({ connect() {}, start(w, o) { log.push(["b", w, o]); }, stop() { log.push(["bstop"]); } }) };
  const api = new Function("mkCtx", "mkDecode", "readBlob", src + "; mkDuet = { p0: 'p0', lead: 'lead' }; return { mkDuetBuf, mkBackSrc };")(mkCtx, async (n, ab) => B(ab), async (id) => ({ arrayBuffer: async () => files[id] }));
  const p3 = await api.mkDuetBuf("p3", "p3"), p0 = await api.mkDuetBuf("p0", "p0");
  assert.deepEqual([...p0.buf.getChannelData(0)], [.5, 1, 2, 3], "보정 전 트랙 = 메인");
  assert.deepEqual([...p0.bk.getChannelData(0)], [.5, 1, 1, 1], "코러스 = 보정 전 − 메인");
  assert.deepEqual([...p3.buf.getChannelData(0)], [1.5, 2, 3, 4], "보정본도 메인만"); assert.equal(p3.bk, p0.bk);
  const s = { start(w, o) { log.push(["s", w, o]); }, stop() { log.push(["stop"]); } }; api.mkBackSrc({ bk: p0.bk }, s, {}); s.start(0, 2); s.stop();
  assert.deepEqual(log, [["s", 0, 2], ["b", 0, 2], ["bstop"], ["stop"]], "같은 자리에서 같이 틀고 같이 멈춤");
  const of = new Function(cut("function mkDuetOffer(r)", "\nasync function mkLoad") + "; return mkDuetOffer;")();
  const d = { status: "done", render_count: 1 };
  assert.ok(of(d)); assert.ok(!of({ ...d, lesson_folder: "x" })); assert.ok(!of({ ...d, pitch_source: "lead" })); assert.ok(!of({ ...d, result: { pitch: { duet: { state: "none" } } } }));
  const ff = new Function(cut("function mkDuetFail(r)", "\nfunction mkDuetOffer") + "\n; return mkDuetFail;")(), q = { ...d, duet_fail: { why: "x" }, baked_sig: "새", rendered_sig: "옛", pitch_source: "lead" }; ff(q);
  assert.equal(q.baked_sig, "옛", "못 나누면 이번 고침은 '아직 안 들어감'"); assert.ok(of(q), "버튼이 다시 나옴");
  assert.ok(T.includes("if (mkTracks[name] === t) delete mkTracks[name];"), "받기 실패 뒤 다시 받기");
  assert.ok(T.includes('r.pitch_source = "lead"') && T.includes("r.fix_backup = {"), "고침 보관 후 요청");
  assert.ok(T.includes("if (mkTracks[n].bk) parts.push"), "폰에서 만든 파일에도 코러스");
  assert.ok(U.includes("if (full && cv.back && Array.isArray(cv.back.pts)"), "회색 코러스 줄"); assert.ok(U.includes("noteRuns(O)") && U.includes('TC("rgba(255,120,180,.20)", "rgba(225,40,125,.20)")') && U.includes('TC("rgba(255,120,180,.35)", "rgba(225,40,125,.35)")'), "서브 라인 = 핑크 선 35% + 블롭 20%");
  console.log("duet ok");
})().catch((e) => { console.error(e); process.exit(1); });
// (12/14) 화음 버튼 · 구분 어려운 음 색
{ const cutU = (a, b) => { const i = U.indexOf(a), j = U.indexOf(b, i); assert.ok(i > 0 && j > i, "tune " + a); return U.slice(i, j); };
  const api = new Function(cutU("  function ambOf(cv)", "  function fixAbs(cv)") + cutU("  const SRC_C = {", "  // ── (11/02 16:45") + "; return { ambOf, backView, hasBack, srcCol, SRC_C };")();
  const cv = { pts: [[1, 2]], hi: { a: 1 }, levels: [3], key: 1, amb: [[10, 11]], tmap: [[0, 0], [10, 10], [12, 11], [20, 19]], _fixes: [], back: { pts: [[1, 1], [2, 1], [3, 1]], hi: { b: 1 }, levels: [] } };
  assert.equal(api.srcCol(cv, 11.5), api.SRC_C.amb, "타이밍을 고친 곡은 새 시간으로"); assert.notEqual(api.srcCol(cv, 9), api.SRC_C.amb);
  cv._fixes = [{ t0: 10, t1: 12, midi: 60 }]; assert.equal(api.srcCol(cv, 11), api.SRC_C.teacher, "선생님이 고치면 선생님 색");
  const b = api.backView(cv); assert.equal(b.pts, cv.back.pts); assert.equal(b.back.pts, cv.pts, "메인은 회색 뒤로"); assert.ok(!("_fixes" in b) && !b.amb); assert.equal(b._lyOf, cv, "아래 가사창은 메인 줄");
  assert.ok(api.hasBack(cv) && !api.hasBack({ pts: [] }), "화음이 있는 곡만 버튼"); }
