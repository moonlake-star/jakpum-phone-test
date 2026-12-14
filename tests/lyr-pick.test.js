// (12/11 사용자 '하나씩 제보·수동 수정은 너무 힘듦 → 글자 시작 찍기') 강사가 블록 위 글자를 끌면 그 낱말 셋째 칸(글자 시작들)+넷째 칸 "m"에 적고, 그린 자리 = 글자 시작
const fs = require("fs"), assert = require("assert"), path = require("path");
const T = fs.readFileSync(path.join(__dirname, "..", "tune.js"), "utf8");
const grab = (re) => { const m = T.match(re); assert.ok(m, "코드 찾기: " + re); return m[0]; };
const src = grab(/  function lyrOnsets\(cv\) \{[\s\S]*?\n  \}\n/) + grab(/  function charBounds\(cv, a, b, n\) \{[\s\S]*?\n  \}\n/) + grab(/  function charBoundsX\(cv, a, b0, b, n\) \{[\s\S]*?\n  \}\n/)
  + grab(/  function songEnd\(cv\) \{[\s\S]*?\n  \}\n/) + grab(/  function wordLen\(cv, LN, j, ln, ws, k, a, nx\) \{[\s\S]*?\n  \}\n/) + grab(/  function lyrLines\(cv\) \{[\s\S]*?\n  \}\n/) + grab(/  function sylTimes\(cv\) \{[\s\S]*?\n  \}\n/)
  + grab(/  function lyrMove\(cv, q, ci, tn\) \{[\s\S]*?\n  \}\n/) + grab(/  function lyrRestore\([^\n]*\n/) + grab(/  function lyrRetext\(cv, ln, text\) \{[\s\S]*?\n  \}\n/) + grab(/  const lyrClean = [^\n]*\n/) + grab(/  const lySig = [^\n]*\n/) + grab(/  const sylBd = [^\n]*\n/) + grab(/  function envCv\(cv\) \{[^\n]*\n/) + grab(/  function dipPick\(cv, on, n, part\) \{[\s\S]*?\n  \}\n/);
const [sylTimes, lyrMove, lyrRestore, lyrClean, lyrRetext] = new Function("tgCol", src + "return [sylTimes, lyrMove, lyrRestore, lyrClean, lyrRetext];")((cv) => cv.target ? 2 + (cv.levels || []).length : 0);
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
// 화면: 강사만 '가사위치' 버튼(저장 함수가 있을 때) · 끌기는 화면 이동보다 먼저 잡음
assert.ok(/typeof o\.onLyrSave === "function" \? `<button type="button" class="tfLyrB"/.test(T), "저장 함수 있을 때만 버튼");
assert.ok(T.includes('wrap.addEventListener("pointerdown", (e) => { if (ld && e.pointerId !== ld.id) { st._lyDrag = false; if (ld.before) lyrRestore(cv, ld.q, ld.before); ld = null; return; }'), "두 번째 손가락 = 글자 옮기기 취소(확대가 저장되지 않음)");
const H = require("./_teacher.js")();
assert.ok(H.includes("onLyrSave: (u) => lyrSave(j, curveF, u)"), "강사 음표 고치기 화면에 저장 연결");
assert.ok(/LYR_BAK = "pitch_curve\.lyr_bak\.json"/.test(H) && H.includes('LYR_MAN = "가사글자시각.json"'), "처음 한 번 원래 가사 보관 · 손 값 파일");
// (코덱스 [51] P1) 저장: 손 값 파일 먼저 · 읽기 실패면 덮지 않음 · 음정선은 최신 파일에 고친 낱말 하나만 합침
(async () => {
  const fn = H.slice(H.indexOf("const LYR_MAN ="), H.indexOf("async function tnSave(job, c) {"));
  const mk = (files, fail) => { const W = []; const env = { readJSON: async (id) => { if (fail === id) throw new Error("읽기 실패"); return JSON.parse(JSON.stringify(files[id])); }, writeJSON: async (f, n, o, id) => { W.push([n, JSON.parse(JSON.stringify(o))]); return id || "new_" + n; }, toast: () => {}, errMsg: (e) => e.message };
    const f = new Function("readJSON", "writeJSON", "toast", "errMsg", fn + "return lyrSave;")(env.readJSON, env.writeJSON, env.toast, env.errMsg); return { f, W }; };
  // 서버가 그 사이 둘째 줄을 바꿈 → 고친 첫 줄 낱말만 합쳐지고 둘째 줄 변화는 남음
  const latest = { pts: [[0, 1]], lyr: { lines: [[0.3, 3, [[0.3, "가나"], [1.8, "다라"]]], [4, 6, [[4.2, "새로"]]]] } };
  const u = { lines: [[0.3, 3, [[0.3, "가나"], [2.15, "다라", [2.15, 2.4], "m"]]], [4, 6, [[4, "옛날"]]]], rec: { li: 0, wi: 1, w: "다라", ci: 0, old: 1.8, t: 2.15, a0: 1.8, pw: "가나", nw: null, at: "x" } };
  let t = mk({ cf: latest }); await t.f({ folder: { id: "F" }, files: [] }, { id: "cf" }, u);
  assert.deepStrictEqual(t.W.map(x => x[0]), ["가사글자시각.json", "pitch_curve.lyr_bak.json", "pitch_curve.json"], "손 값 먼저 · 원래 가사 보관 · 음정선");
  const pc = t.W[2][1]; assert.deepStrictEqual(pc.lyr.lines[0][2][1], [2.15, "다라", [2.15, 2.4], "m"]); assert.deepStrictEqual(pc.lyr.lines[1], [4, 6, [[4.2, "새로"]]], "다른 줄은 최신 그대로");
  assert.deepStrictEqual(t.W[0][1].words[0].pw, "가나");
  // 손 값 파일 읽기 실패 → 아무것도 안 씀
  t = mk({ cf: latest, mf: { v: 1, words: [], log: [] } }, "mf"); await t.f({ folder: { id: "F" }, files: [{ id: "mf", name: "가사글자시각.json" }] }, { id: "cf" }, u);
  assert.strictEqual(t.W.length, 0, "읽기 실패면 덮지 않음");
  // 가사가 새로 만들어져 낱말이 다르면 음정선은 안 씀(손 값만 남음)
  t = mk({ cf: { pts: [[0, 1]], lyr: { lines: [[0.3, 3, [[0.3, "가나"], [1.9, "마바"]]]] } } }); await t.f({ folder: { id: "F" }, files: [] }, { id: "cf" }, u);
  assert.deepStrictEqual(t.W.map(x => x[0]), ["가사글자시각.json"]);
  // (12/14 사용자 '정답 저 버튼과 기능은 모두 삭제 · 가 글자 버튼은 가사위치로')
  assert.ok(!/lyrGt|tfGt|gtMove|🎯 정답/.test(T) && !/lyrGt|LYR_GT|가사정답\.json/i.test(H), "정답 찍기 버튼·기능 없음");
  assert.ok(/class="tfLyrB"[^>]*>가사<\/button>/.test(T) && !T.includes(">가 글자<"), "버튼 이름 = 가사(12/14 사용자)");
  assert.ok(H.includes("async function lyrFind(job, name)"), "가사위치 저장이 쓰는 파일 찾기는 남음");
  // (12/14 사용자 '가사를 타이핑해서 수정')
  { const C = () => ({ pts, target: true, levels: [], lyr: { lines: [[0, 3.4, [[0, "가나", [0, 0.8]], [2, "다라", [2, 2.6], "m"]]], [5, 6, [[5, "마"]]]] } }); let c = C(), l = c.lyr.lines[0], r = lyrRetext(c, l, "가너 다라");
    assert.deepStrictEqual(l[2], [[0, "가너", [0, 0.8], "m"], [2, "다라", [2, 2.6], "m"]], "바뀐 글자는 그 자리 시각 · 다른 낱말 그대로"); assert.strictEqual(r.from, "가나 다라"); assert.deepStrictEqual(r.before[2][0], [0, "가나", [0, 0.8]]);
    c = C(); l = c.lyr.lines[0]; lyrRetext(c, l, "가나다라"); assert.deepStrictEqual(l[2], [[0, "가나다라", [0, 0.8, 2, 2.6], "m"]], "띄어쓰기만 바꿔도 시각 유지");
    c = C(); l = c.lyr.lines[0]; lyrRetext(c, l, "가나 하 다라"); assert.deepStrictEqual(l[2].map(x => x[1]), ["가나", "하", "다라"]); assert.ok(l[2][1][0] > 0.8 && l[2][1][0] < 2 && l[2][0].length === 3 && l[2][2][0] === 2, "새 낱말은 사이에");
    c = C(); l = c.lyr.lines[0]; lyrRetext(c, l, "다라"); assert.ok(l[0] === 2 && l[2].length === 1, "앞 낱말 지우면 줄 시작도"); c = C(); l = c.lyr.lines[0]; lyrRetext(c, l, "앞 가나 다라 뒤에 더"); const f = l[2].flatMap(x => x[2] || [x[0]]); assert.ok(f.every((x, i) => !i || x > f[i - 1]) && f[f.length - 1] < 5, "앞뒤로 늘려도 차례 유지 " + f);
    c = C(); assert.strictEqual(lyrRetext(c, c.lyr.lines[0], "  "), null); assert.strictEqual(lyrRetext(c, c.lyr.lines[0], "가나  다라"), null, "빈 글·같은 글은 안 바꿈");
    c = C(); l = c.lyr.lines[0]; r = lyrRetext(c, l, "가너 다라"); const fnT = H.slice(H.indexOf("const LYR_MAN ="), H.indexOf("async function tnSave(job, c) {")); const DB = { cf: C(), mf: { v: 1, words: [{ li: 0, wi: 1, w: "다라", a: 2, c: [2, 2.6], a0: 1.7 }], log: [] } };
    const tx = new Function("readJSON", "writeJSON", "toast", "errMsg", fnT + "return lyrTextSave;")(async (id) => JSON.parse(JSON.stringify(DB[id])), async (f_, n, o_, id) => { DB[id || n] = JSON.parse(JSON.stringify(o_)); return id || n; }, () => {}, (e) => e.message);
    const job = { folder: { id: "F" }, files: [{ id: "mf", name: "가사글자시각.json" }] }; await tx(job, { id: "cf" }, { ...r, line: l, at: "x" });
    assert.strictEqual(DB.cf.lyr.lines[0][2][0][1], "가너"); assert.deepStrictEqual([DB.mf.text[0].from, DB.mf.text[0].to, DB.mf.words.length, DB.mf.words.find(x => x.w === "다라").a0], ["가나 다라", "가너 다라", 2, 1.7]);
    const bk = JSON.parse(JSON.stringify(r.before)); await tx(job, { id: "cf" }, { li: 0, from: r.to, to: r.from, t0: 0, line: bk, at: "y", undo: true }); assert.ok(DB.mf.text.length === 0 && DB.cf.lyr.lines[0][2][0][1] === "가나", "되돌리면 기록도 없앰");
    { const keep = JSON.stringify(DB.cf); DB.cf.lyr.lines[0][2][0][2] = [0.1, 0.9]; const b5 = JSON.stringify(DB); await tx(job, { id: "cf" }, { ...r, prev: r.before, line: l, at: "w" }); assert.strictEqual(JSON.stringify(DB), b5, "다른 탭이 글자 시각을 고쳤으면 안 덮음"); DB.cf = JSON.parse(keep); }
    c = C(); l = c.lyr.lines[0]; lyrRetext(c, l, "가나나나나나나나나 다라"); { const f2 = l[2].flatMap(x => x[2] || [x[0]]); assert.ok(f2.every((x, i) => !i || x > f2[i - 1]), "좁아도 차례 유지 " + f2); }
    l = [0, 3.4, [[0, "가너", [0, 0.8], "m"], [2, "다라", [2, 2.6], "m"]]];
    DB.cf.lyr.lines[0][2][0][1] = "파하"; const b4 = JSON.stringify(DB); await tx(job, { id: "cf" }, { ...r, line: l, at: "z" }); assert.strictEqual(JSON.stringify(DB), b4, "그 사이 가사가 바뀌었으면 아무것도 안 씀"); }
  console.log("lyr pick ok");
})().catch(e => { console.error(e); process.exit(1); });

// (12/11 사용자 '윤 12-03·박 11-26 이것에도 편집작업') 베스트 카드에서 여는 보컬 그래프에도 편집 연결
{ const fs_ = require("fs"), path_ = require("path"), h_ = require("./_teacher.js")();
  const i_ = h_.indexOf('editFromBest(job, t); },'); if (i_ < 0) throw new Error("베스트 카드 onEdit 없음");
  const seg = h_.slice(i_, i_ + 400); for (const k of ["onLyrSave: (u) => lyrSave(job, cf, u)"]) if (!seg.includes(k)) throw new Error("베스트 카드 편집 연결 빠짐: " + k);
  console.log("ok 베스트 카드 보컬 그래프 편집 연결"); }
