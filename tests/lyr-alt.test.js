// (12/11 사용자 '학습 자료로 공부해서 나머지 베스트 곡들에 적용 → 내가 확인') 새 가사 자리 후보 보기·적용
const assert = require("assert"), fs = require("fs"), path = require("path");
const H = fs.readFileSync(path.join(__dirname, "..", "teacher", "index.html"), "utf8"), T = fs.readFileSync(path.join(__dirname, "..", "tune.js"), "utf8");
assert.ok(T.includes('class="tfAltB"') && T.includes("새 가사 자리 보는 중") && T.includes("이걸로 적용") && T.includes("원래대로"), "보컬 그래프 후보 버튼·띠");
assert.ok(H.includes("lyrAlt: () => lyrAltLoad(j), onLyrAltApply: (d) => lyrAltApply(j, curveF, d)"), "음표 고치기 화면 연결");
assert.ok(H.includes("lyrAlt: () => lyrAltLoad(job), onLyrAltApply: (d) => lyrAltApply(job, cf, d)"), "베스트 카드 연결");
(async () => {
  const fn = H.slice(H.indexOf("const LYR_MAN ="), H.indexOf("async function tnSave(job, c) {"));
  const mk = (files) => { const W = []; const env = { readJSON: async (id) => JSON.parse(JSON.stringify(files[id])), writeJSON: async (f, n, o, id) => { W.push([n, JSON.parse(JSON.stringify(o))]); return id || "new_" + n; }, toast: () => {}, errMsg: (e) => e.message };
    const r = new Function("readJSON", "writeJSON", "toast", "errMsg", fn + "return [lyrAltApply, lyrAltLoad];")(env.readJSON, env.writeJSON, env.toast, env.errMsg); return { ap: r[0], ld: r[1], W }; };
  const cur = { pts: [[0, 1]], lyr: { v: 12, lines: [[0.3, 3, [[0.3, "가나"], [1.8, "다라"]]]] } };
  const alt = { v: 1, method: "hybrid", lines: [[0.35, 3, [[0.35, "가나", [0.35, 0.9]], [2.1, "다라", [2.1, 2.5]]]]] };
  let t = mk({ cf: cur }); await t.ap({ folder: { id: "F" }, files: [] }, { id: "cf" }, alt);
  assert.deepStrictEqual(t.W.map(x => x[0]), ["pitch_curve.lyr_bak.json", "pitch_curve.lyr_bak_후보전.json", "pitch_curve.json"], "원래 가사 보관 · 적용 직전 보관 · 음정선");
  assert.deepStrictEqual(t.W[2][1].lyr.lines, alt.lines, "후보 자리로 바뀜"); assert.strictEqual(t.W[2][1].lyr.alt.method, "hybrid");
  assert.strictEqual(t.W[2][1].lyr.v, 12, "다른 가사 정보는 그대로");
  // 그 사이 가사 낱말이 바뀌면 덮지 않음
  t = mk({ cf: { pts: [[0, 1]], lyr: { lines: [[0.3, 3, [[0.3, "가나"], [1.8, "마바"]]]] } } });
  await assert.rejects(() => t.ap({ folder: { id: "F" }, files: [] }, { id: "cf" }, alt), /가사가 바뀌었/); assert.strictEqual(t.W.length, 0, "안 씀");
  // 후보 파일 불러오기
  t = mk({ a1: alt }); assert.strictEqual((await t.ld({ folder: { id: "F" }, files: [{ id: "a1", name: "가사자리_후보.json" }] })).method, "hybrid"); assert.strictEqual(await t.ld({ folder: { id: "F" }, files: [] }), null);
  console.log("ok lyr-alt");
})().catch((e) => { console.error(e); process.exit(1); });

// (12/12 사용자 '적용해') 후보 있는 곡 모두 적용: 이미 적용한 곡 건너뜀 · 낱말 다른 곡은 못 함으로 셈 · 나머지 적용
(async () => {
  const H2 = require("fs").readFileSync(require("path").join(__dirname, "..", "teacher", "index.html"), "utf8");
  const fn = H2.slice(H2.indexOf("const LYR_MAN ="), H2.indexOf("async function tnSave(job, c) {"));
  const lines = [[0.3, 3, [[0.3, "가나"], [1.8, "다라"]]]], alt = { method: "hybrid", lines: [[0.35, 3, [[0.35, "가나", [0.35, 0.9]], [2.1, "다라", [2.1, 2.5]]]]] };
  const F = { c1: alt, c2: alt, c3: alt, p1: { pts: [[0, 1]], lyr: { lines } }, p2: { pts: [[0, 1]], lyr: { lines, alt: { at: "x" } } }, p3: { pts: [[0, 1]], lyr: { lines: [[0.3, 3, [[0.3, "마바"]]]] } } };
  const DIR = { A: [{ id: "c1", name: "가사자리_후보.json" }, { id: "p1", name: "pitch_curve.json" }], B: [{ id: "c2", name: "가사자리_후보.json" }, { id: "p2", name: "pitch_curve.json" }], C: [{ id: "c3", name: "가사자리_후보.json" }, { id: "p3", name: "pitch_curve.json" }] };
  const W = [], env = { readJSON: async (id) => JSON.parse(JSON.stringify(F[id])), writeJSON: async (f, n, o, id) => { W.push([f, n]); return id || "n"; }, toast: () => {}, errMsg: (e) => e.message,
    api: async () => ({ json: async () => ({ files: [{ id: "c1", parents: ["A"] }, { id: "c2", parents: ["B"] }, { id: "c3", parents: ["C"] }] }) }), list: async (f) => DIR[f].slice(), q: encodeURIComponent, DRIVE: "D" };
  const all = new Function(...Object.keys(env), fn + "return lyrAltApplyAll;")(...Object.values(env));
  const r = await all(); require("assert").deepStrictEqual([r.ok, r.skip, r.fail], [1, 1, 1], "적용 1 · 이미 1 · 못 함 1");
  require("assert").ok(W.every(x => x[0] === "A") && W.some(x => x[1] === "pitch_curve.json"), "A 폴더만 씀");
  console.log("ok lyr-alt 일괄");
})().catch((e) => { console.error(e); process.exit(1); });
