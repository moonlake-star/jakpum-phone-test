// 사용자가 한 번 지적한 문제는 다시 생기지 않게 묶어 두는 시험(11/16 16:15 '이거 고치면 저거가 고장')
const assert = require("assert"), fs = require("fs"), path = require("path");
const T = fs.readFileSync(path.join(__dirname, "..", "tune.js"), "utf8");
const src = T.match(/  function fixAbs\(cv\) \{[\s\S]*?if \(want\) ks\[si\] = want; else delete ks\[si\]; \} \}/)[0];
const fixAbs = new Function("tgCol", src + "; return fixAbs;")((cv) => 2 + cv.levels.length);
// ① 11/16 16:04 '오토보정이 원래 비브라토 진폭을 줄임' — 고친 음 안 떨림 폭(±150센트)은 그대로
{ const P = []; for (let i = 0; i < 50; i++) { const t = i * 0.04; P.push([t, 5600 + 150 * Math.sin(2 * Math.PI * 5.5 * t), 5600, 5600]); }
  const m = fixAbs({ levels: [3], pts: P, _fixes: [{ t0: 0, t1: 1.96, midi: 57 }] }), v = [...m.values()];
  const amp = (Math.max(...v) - Math.min(...v)) / 2, raw = (Math.max(...P.map(p => p[1])) - Math.min(...P.map(p => p[1]))) / 2;
  assert.ok(Math.abs(amp - raw) < 3, `떨림 폭 그대로: ${amp} vs ${raw}`); }
// ② 11/16 16:04 '미세음 조금 낮췄는데 끝이 뿔처럼 튐' — 음 끝 처짐은 원래 모양 그대로(위로 꺾이지 않음)
{ const P = []; for (let i = 0; i < 30; i++) { const t = i * 0.04; P.push([t, i < 22 ? 6100 : 6100 - (i - 21) * 120, 6100, 6100]); }
  const m = fixAbs({ levels: [3], pts: P, _fixes: [{ t0: 0, t1: 1.16, midi: 60.96 }] });
  for (let i = 23; i < 30; i++) assert.ok(m.get(i) < m.get(i - 1), "끝 처짐은 계속 내려감(뿔 없음)"); }
// ③ 11/16 16:12 '쪼개기만 했는데 보정 라인이 바뀜' — 나누기만 한 조각(cut, 회색 조각 gcut 포함)은 그래프 계산에서 무시
{ const P = []; for (let i = 0; i < 30; i++) P.push([i * 0.04, 5700 + i * 10, 5700, null]);
  assert.strictEqual(fixAbs({ levels: [3], pts: P, _fixes: [{ t0: 0, t1: 0.6, midi: 57, cut: true }, { t0: 0.6, t1: 1.16, midi: 57, cut: true, gcut: true }] }).size, 0); }
// ④ 11/16 14:50 '자른 뒤 뒤 음이 튀어 올라감' — 꺾이는 꼭짓점 한 점을 기준으로 삼지 않음 (corr-fix-abs.test.js에도 있음)
{ const P = []; for (let i = 0; i < 20; i++) { const t = i * 0.04, r = i <= 4 ? 4800 + (4 - i) * 120 : 4800 + (i - 4) * 70; P.push([t, r, 5400, 5400]); }
  const v = [...fixAbs({ levels: [3], pts: P, _fixes: [{ t0: 0, t1: 0.76, midi: 54 }] }).values()].sort((a, b) => a - b);
  assert.ok(v[v.length >> 1] < 5600, "조각 가운데가 정음 근처: " + v[v.length >> 1]); }
// ⑤ 11/16 16:00 '되돌리기 한 번에 전전 음으로 이동' — 되돌리기 비교에서 계산용 값(_로 시작)은 뺌, 미리듣기는 고친 음 객체에 값을 붙이지 않음
assert.ok(/histSnap = \(\) => \(\{ fx: \(cv\._fixes \|\| \[\]\)\.map\(x => JSON\.stringify\(x, \(k, v\) => \(k && k\[0\] === "_"/.test(T));
const H = fs.readFileSync(path.join(__dirname, "..", "teacher", "index.html"), "utf8");
assert.ok(!/f\._cen\s*=/.test(H), "f._cen 붙이지 않음");
assert.ok(/const pvF = \(\) => \{ const all = dF\(\);[^\n]*return all\.filter\(f => !f\.cut\)/.test(H), "미리듣기도 cut 조각 무시");
// ⑥ 11/16 16:32 '앞 조각만 내렸는데 뒤 음이 튐' — 쪼갠 뒤 한쪽 음을 바꿔도 나누기만 한 다른 조각의 보정선은 그대로
{ const syncCorr = new Function("tgCol", src + "; return syncCorr;")((cv) => 2 + cv.levels.length);
  const P = []; for (let i = 0; i < 40; i++) { const t = i * 0.04, raw = i < 20 ? 6300 + (i % 4) * 10 : 6300 - (i - 19) * 40; P.push([t, raw, raw, null]); }   // 서버 정음 없음(회색 덩어리를 나눈 경우)
  const o = {}; P.forEach((p, i) => { o[i] = null; p[3] = 6300; });
  const cv = { levels: [3], pts: P, _orig: o, _fixes: [{ t0: 0, t1: 0.78, midi: 63, cut: true }, { t0: 0.8, t1: 1.56, midi: 63, cut: true }] };
  syncCorr(cv); const before = P.slice(20).map(p => p[2]);
  cv._fixes[0] = { t0: 0, t1: 0.78, midi: 62 }; P.slice(0, 20).forEach(p => { p[3] = 6200; }); syncCorr(cv);
  const after = P.slice(20).map(p => p[2]); after.forEach((v, k) => assert.ok(Math.abs(v - before[k]) < 1, `뒤 조각 선 그대로: ${before[k]} → ${v}`)); }
// ⑦ 11/16 16:00·17:09 '음 상하 조정 꾹 눌렀을 때 음이 아래에서 시작' — 아직 안 고친 음은 지금 들리는 높이(파란 선)에서 끌기 시작
assert.ok(T.includes("if (start) st._dragBase = m;"), "11/18 08:14 — 잡은 막대 높이에서 출발(막대가 먼저 아래로 가지 않음)");
// ⑧ 11/16 17:20 '수정 직후 재생하면 음이 튐(다시 재생하면 괜찮음)' — 듣는 자리 조각이 다 될 때까지 기다렸다 재생 · 지금 나는 소리 한가운데선 갈아 끼우지 않음
assert.ok(H.includes("if (!pvReadyAt(at, 3))") && H.includes("k0 > pos + 0.15 * sr") && H.includes("job.fin = true;"));
// ⑨ 11/16 17:48 '회색 음 1/3 자르고 2/3 또 자르면 1/3이 붙음' · 17:46 '2를 골랐는데 1과 같이 골라짐'
assert.ok(T.includes("...(gh ? { ghost: true } : {}) }, onFix, getT, st)") && T.includes("filter(f => f && (f.gcut || f.cut)).flatMap(f => [f.t0, f.t1])"));
{ const selHit = new Function(T.match(/  function selHit\(sel, b\) \{[^\n]*\}/)[0] + "; return selHit;")();
  assert.ok(!selHit({ t0: 1.24, t1: 2.0 }, { t0: 0.8, t1: 1.28 }), "끝이 0.04초 겹친 이웃은 안 골라짐"); assert.ok(selHit({ t0: 1.24, t1: 2.0 }, { t0: 1.24, t1: 2.0 })); }
// ⑩ 11/16 17:55 '회색 음을 애매하게 잡지 말고' — 서로 다른 음을 한 회색 막대로 묶지 않음 · 2.5반음 넘게 움직이는 덩어리는 회색 막대로 안 그림
assert.ok(T.includes("Math.abs(lmd[vi] - gm) > 150") && T.includes("sv[Math.floor(sv.length * 0.9)] - sv[Math.floor(sv.length * 0.1)] <= 250") && T.includes("cv._gh = { key, list: out }"));   // (11/18) 곡 전체 한 번 계산 · 미끄러짐 안 머문 곳은 막대
// ⑪ 11/16 18:19 '🎤 원음으로 했는데 실제 음이 다름' — 원음으로 둔 음의 파란 선 = 부른 높이(소리와 같게)
{ const syncCorr = new Function("tgCol", src + "; return syncCorr;")((cv) => 2 + cv.levels.length);
  const P = []; for (let i = 0; i < 20; i++) P.push([i * 0.04, 5620 + (i % 3) * 5, 5700, 5700]);
  const cv = { levels: [3], pts: P, _orig: {}, _fixes: [{ t0: 0, t1: 0.76, midi: null, off: true }] }; syncCorr(cv);
  P.forEach(p => assert.ok(Math.abs(p[2] - p[1]) < 1, `원음 = 부른 높이: ${p[1]} vs ${p[2]}`));
  cv._fixes = []; syncCorr(cv); P.forEach(p => assert.ok(Math.abs(p[2] - 5700) < 1, "원음 끄면 서버 보정선으로")); }
// ⑫ 11/17 08:59 '음표 막대가 사라지는 현상' — 한 음을 고치거나 원음으로 바꿔도 끝만 살짝 겹친 옆 음 고침은 남음
{ const fxDrop = new Function(T.match(/  function fxDrop\(list, t0, t1\) \{[\s\S]*?return out; \}/)[0] + "; return fxDrop;")();
  const L = [{ t0: 1.0, t1: 1.44, midi: 64 }, { t0: 1.4, t1: 1.9, midi: 64 }, { t0: 1.9, t1: 2.3, midi: 64 }];
  const o = fxDrop(L, 1.4, 1.94); assert.strictEqual(o.length, 1 + 1, "가운데만 빠지고 양옆 남음"); assert.ok(o[0].t0 === 1.0 && o[0].t1 === 1.4 && o[1].t0 === 1.94);
  assert.ok(/function fxDropT\(list, t0, t1\)/.test(H) && H.includes("const cur = fxDropT(r.target_fixes, f.t0, f.t1);")); }
console.log("user-regress ok");
