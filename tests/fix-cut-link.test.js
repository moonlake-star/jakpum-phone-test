// (12/09 사용자 '음표를 자른 후에 미세 음정 올리기를 하려고 하면 음정 시작 위치가 원래 있던 위치가 아닌 아래에서 시작하는 현상 고쳐')
//   자른 조각을 조금 옮기면 기준 높이를 '그 조각 안 머문 점'만으로 잡아, 자른 자리에서 올라가던 소리가 조각 첫머리에 남아 파란 선·미리듣기가 아래에서 출발
//   → 붙은 옆 조각과 1반음 미만 차이면 기준 창이 경계 너머 0.1초까지(Tune.fixLinks · 미리듣기 pvFixCenter · 서버 collector.fix_links 같은 규칙)
const assert = require("assert"), fs = require("fs"), path = require("path");
const T = fs.readFileSync(path.join(__dirname, "..", "tune.js"), "utf8"), H = fs.readFileSync(path.join(__dirname, "..", "teacher", "index.html"), "utf8");
const src = T.match(/  function fixAbs\(cv\) \{[\s\S]*?if \(want\) ks\[si\] = want; else delete ks\[si\]; \} \}/)[0];
const lib = new Function("tgCol", src + "; return { syncCorr, fixLinks };")((cv) => 2 + cv.levels.length);
// 링크 규칙
{ const a = { t0: 0, t1: 0.46, midi: 67, cut: true }, b = { t0: 0.46, t1: 0.98, midi: 67.01 }, L = lib.fixLinks([a, b]);
  assert.ok(!L.has(a) && L.has(b) && Math.abs(L.get(b).e0 - 0.36) < 1e-9 && L.get(b).kR === 0 && L.get(b).kL > 0.98);
  assert.strictEqual(lib.fixLinks([a, { t0: 0.46, t1: 0.98, midi: 68.2 }]).size, 0, "1반음 넘게 옮긴 조각 = 다른 음 → 안 이음");
  assert.strictEqual(lib.fixLinks([{ t0: 0, t1: 0.46, off: true }, b]).size, 0, "원음 조각과는 안 이음"); }
// F#4 근처 → (자른 자리에서 올라감) → G4 −22¢ · 뒤 조각만 +1¢
const sung = (t) => t < 0.4 ? 6630 : t < 0.5 ? 6630 + (t - 0.4) / 0.1 * 48 : 6678 + (Math.round(t * 50) % 2 ? 4 : -4);
const pts = []; for (let i = 0; i < 50; i++) { const t = +(i * 0.02).toFixed(2); pts.push([t, sung(t), null, 6700]); }
pts.forEach((p) => { let s = 0, c = 0; pts.forEach((q, j) => { if (Math.abs(q[0] - p[0]) > 0.1) return; const a = pts[j - 1] || q, b = pts[j + 1] || q, v = Math.abs(b[1] - a[1]) / Math.max(1e-3, b[0] - a[0]), w = 1 / (1 + (v / 400) ** 2); s += q[1] * w; c += w; }); p[2] = Math.round(6700 + p[1] - s / c); });
const before = pts.map(p => p[2]), o = {}; pts.forEach((_, i) => { o[i] = 6700; }); pts.forEach(p => { if (p[0] >= 0.46) p[3] = 6701; });
const cv = { levels: [3], pts, _orig: o, _fixes: [{ t0: 0, t1: 0.46, midi: 67, cut: true }, { t0: 0.46, t1: 0.98, midi: 67.01 }] };
lib.syncCorr(cv);
for (let i = 23; i <= 25; i++) assert.ok(pts[i][2] - before[i] > -8, `조각 첫머리가 아래로 안 떨어짐 t=${pts[i][0]}: ${pts[i][2] - before[i]}`);   // 예전 −17·−14센트
const body = pts.slice(30, 48).map(p => p[2] - before[pts.indexOf(p)]); assert.ok(Math.abs(body.reduce((a, b) => a + b, 0) / body.length - 1) < 2, "몸통 = +1센트");
// 미리듣기도 같은 규칙, 저장 파일엔 안 섞임(WeakMap)
assert.ok(H.includes("const PV_LK = new WeakMap()") && H.includes("Tune.fixLinks(all)) PV_LK.set(f, v)") && H.includes("const lk = PV_LK.get(f) || null"));
assert.ok(T.includes("G.Tune = { popSync: popSyncF, fixLinks,"));
console.log("fix-cut-link ok");
// 미리듣기 pvFixCenter(25칸/초)도 그래프와 같은 값: 자른 자리(올라가는 중) 첫 칸이 아래로 안 남음
{ const src2 = H.match(/function pvFixCenter\(f, raw, fps\) \{[\s\S]*?PV_CEN\.set\(f, \{ raw, out, lks, fr: PV_FR \}\); return out;\n\}/)[0];
  const mk = new Function("const PV_CEN = new WeakMap(), PV_LK = new WeakMap(); let PV_FR = null;" + src2 + "; return { pvFixCenter, PV_LK };")();
  const sg = (t) => t < 0.4 ? 6630 : t < 0.48 ? 6630 + (t - 0.4) / 0.08 * 48 : 6678 + (Math.round(t * 25) % 2 ? 4 : -4);
  const fps = 25, raw = new Map(), P = []; for (let k = 0; k < 25; k++) { const t = +(k / fps).toFixed(2); raw.set(k, Math.round(sg(t))); P.push([t, Math.round(sg(t))]); }
  const A = { t0: 0, t1: 0.44, midi: 67, cut: true }, f = { t0: 0.44, t1: 0.96, midi: 67.01 }, f2 = { ...f };
  mk.PV_LK.set(f, lib.fixLinks([A, f]).get(f));
  const pL = 6701 + raw.get(11) - mk.pvFixCenter(f, raw, fps).get(11), pA = 6701 + raw.get(11) - mk.pvFixCenter(f2, raw, fps).get(11);
  assert.ok(pL > 6690 && pA < 6680, `미리듣기 첫 칸: 이음 ${pL} · 예전 ${pA}`);
  const gm = new Function("tgCol", src + "; return fixAbs;")((cv) => 3)({ pts: P, _fixes: [A, f] });
  assert.ok(Math.abs(gm.get(11) - pL) < 2, "그래프 = 미리듣기"); }
console.log("fix-cut-link preview ok");
