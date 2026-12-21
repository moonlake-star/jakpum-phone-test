// (12/21 사용자 '완전 되돌리기 해도 자르기까지는 되어 있네') 기록 맨 아래 = 아무것도 안 고친 상태(자르기도 없음) · 오래된 칸을 버려도 남음
const fs = require("fs"), assert = require("assert");
const T = fs.readFileSync(__dirname + "/../tune.js", "utf8");
const a = T.indexOf("  function mkHist("), b = T.indexOf("  function openFull(");
let state = { fx: [{ t0: 1, t1: 2, midi: 60, cut: true }] }; const E = JSON.stringify({ fx: [] }); let now = 1000;
const o = { histEmpty: E, histGet: () => JSON.stringify(state), histSet: async (js) => { state = JSON.parse(js); }, onFix: (f) => { state = { fx: state.fx.concat([f]) }; } };
const mkHist = new Function("noteName", "performance", T.slice(a, b) + "; return mkHist;")((m) => "N" + m, { now: () => now });
const h = mkHist(o, () => {});
assert.strictEqual(h.S[0], E, "맨 아래 = 빈 상태"); assert.ok(h.L[0].includes("자르기도 없음")); assert.strictEqual(h.ptr, 1, "지금 = 연 때 상태"); assert.ok(h.canU());
for (let i = 0; i < 120; i++) { now += 2000; h.o.onFix({ t0: 10 + i, t1: 11 + i, midi: 60 + (i % 5) }); }
assert.strictEqual(h.S.length, 101); assert.strictEqual(h.S[0], E, "칸이 넘쳐도 빈 상태는 남음");
(async () => { assert.ok(await h.go(0)); assert.deepStrictEqual(state, { fx: [] }, "맨 처음 = 자르기까지 없음");
  // 고친 게 없을 때 열면 칸 하나(빈 상태)
  state = { fx: [] }; const h2 = mkHist(o, () => {}); assert.deepStrictEqual([h2.S.length, h2.ptr, h2.canU()], [1, 0, false]);
  // (12/21 사용자 '안대로 구현') 같은 음을 연달아 조절 = 한 칸 · 다른 음을 고치면 새 칸
  state = { fx: [] }; const h3 = mkHist(Object.assign({}, o, { onTime: (f) => { state = { fx: state.fx.concat([{ t: f.nt1 }]) }; } }), () => {});
  for (const v of [2.9, 2.8, 2.7, 2.6]) { now += 3000; h3.o.onTime({ t0: 2, t1: 3, nt0: 2, nt1: v }); }
  assert.strictEqual(h3.S.length, 2, "같은 음 뒤길이 네 번 = 한 칸");
  now += 3000; h3.o.onFix({ t0: 5, t1: 6, midi: 62 }); assert.strictEqual(h3.S.length, 3, "다른 음 = 새 칸");
  now += 3000; h3.o.onTime({ t0: 2, t1: 3, nt0: 2, nt1: 2.5 }); assert.strictEqual(h3.S.length, 4, "다른 음을 고친 뒤 다시 그 음 = 새 칸");
  assert.ok(await h3.go(1)); assert.deepStrictEqual(state, { fx: [{ t: 2.9 }, { t: 2.8 }, { t: 2.7 }, { t: 2.6 }] }); assert.ok(await h3.go(0)); assert.deepStrictEqual(state, { fx: [] }, "↶ 한 번 = 그 음 조절 전");
  assert.ok(T.includes("방금 고친 곳 듣기<small>${PV_PRE}초 전부터</small>") && !T.includes("고친 ${n}곳"), "버튼엔 듣는 자리만");
  console.log("hist-base ok"); })().catch((e) => { console.error(e); process.exit(1); });
// (독립 검토) 되돌아간 뒤 다시 고쳐도 아래 칸을 덮지 않음 · 넓은 구간 뒤 다른 음은 새 칸 · '연 때 상태' 칸 보호
(async () => { await new Promise((r) => setTimeout(r, 50));
  let st2 = { fx: [] }; const o2 = { histEmpty: JSON.stringify({ fx: [] }), histGet: () => JSON.stringify(st2), histSet: async (js) => { st2 = JSON.parse(js); },
    onFix: (f) => { st2 = { fx: st2.fx.filter((x) => x.t0 !== f.t0).concat(f.midi == null ? [] : [f]) }; }, onResetRange: () => { st2 = { fx: [] , r: Math.random() }; } };
  const g = mkHist(o2, () => {});
  now += 3000; g.o.onFix({ t0: 1, t1: 2, midi: 60 }); now += 3000; g.o.onFix({ t0: 5, t1: 6, midi: 62 }); now += 3000; g.o.onFix({ t0: 5, t1: 6, midi: null }); now += 3000; g.o.onFix({ t0: 5, t1: 6, midi: 64 });
  assert.strictEqual(g.S.length, 3, "0:01 칸이 남음"); assert.ok(g.L[1].includes("0:01"));
  now += 3000; g.o.onResetRange(0, 30); now += 3000; g.o.onFix({ t0: 10, t1: 11, midi: 61 }); now += 3000; g.o.onFix({ t0: 15, t1: 16, midi: 61 });
  assert.strictEqual(g.S.length, 6, "넓은 구간 뒤 다른 음 = 각각 새 칸");
  // 자르기 있는 곡을 연 뒤: 고침 → 원래대로 → 다시 고침 — '연 때 상태' 칸은 남음
  let st3 = { fx: [{ t0: 1, t1: 2, cut: true }] }; const o3 = { ...o2, histGet: () => JSON.stringify(st3), histSet: async (js) => { st3 = JSON.parse(js); }, onFix: (f) => { st3 = { fx: [{ t0: 1, t1: 2, cut: true }].concat(f.midi == null ? [] : [f]) }; } };
  const k = mkHist(o3, () => {}); now += 3000; k.o.onFix({ t0: 5, t1: 6, midi: 60 }); now += 3000; k.o.onFix({ t0: 5, t1: 6, midi: null }); now += 3000; k.o.onFix({ t0: 5, t1: 6, midi: 62 });
  assert.deepStrictEqual([k.S.length, k.S[1]], [3, k.base], "연 때 상태 보존");
  console.log("hist-base guard ok"); })().catch((e) => { console.error(e); process.exit(1); });
