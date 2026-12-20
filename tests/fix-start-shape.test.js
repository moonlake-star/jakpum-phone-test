// (12/20 사용자 '블롭 길이 수정과 피치 수정 시 수정 위치 시작 모양이 자연스럽지 않아') · [77] 코덱스·안티그라비티
//  ① 고친 음 앞뒤 같은 음 이어 주기(서버 pitch._grow_fixes와 같은 규칙) ② 통째로 미끄러지는 짧은 음의 끝점 예외 ③ 미리듣기도 화면과 같은 계산
//  ④ 길이를 바꾼 음의 첫머리 0.06초는 늘이지 않음(서버 timing._attack과 같은 규칙)
const assert = require("assert"); require("../tune.js"); const T = globalThis.Tune, H = require("./_teacher.js")();
const near = (a, b, d, m) => assert.ok(Math.abs(a - b) <= d, m + ": " + a + " vs " + b);
// ① 1.00~2.00초 C#4 근처(6100)로 부름, 선생님은 1.20~2.00을 D4(6200)로 → 앞 0.15초 안(1.08·1.12·1.16)은 같은 음으로 이어짐, 1.04는 아님
{ const P = []; for (let k = 20; k <= 55; k++) { const t = +(k * 0.04).toFixed(2); P.push([t, t >= 1.0 && t <= 2.0 ? 6100 + (k % 2 ? 4 : -4) : null, 6100, 6100, 6100]); }
  const f = { t0: 1.2, t1: 2.0, midi: 62 }, m = T.fixAbs({ pts: P, _fixes: [f] }), at = (t) => P.findIndex(p => Math.abs(p[0] - t) < 1e-6);
  for (const t of [1.08, 1.12, 1.16]) assert.ok(m.has(at(t)), "시작 직전 같은 음 이어짐 " + t);
  assert.ok(!m.has(at(1.04)), "0.15초 넘는 곳은 그대로");
  near(m.get(at(1.12)), 6196, 10, "이어진 점도 고친 음 높이");
  // 다른 고침(원음) 자리는 안 건드림
  const m2 = T.fixAbs({ pts: P, _fixes: [f, { t0: 1.1, t1: 1.16, off: 1 }] }); assert.ok(!m2.has(at(1.12)) && !m2.has(at(1.08)), "원음 자리 너머로는 안 이어짐");
  // 높이가 70센트 넘게 다르면(앞 음·스쿱) 안 이어짐
  const P3 = P.map(p => p[0] < 1.19 && p[1] != null ? [p[0], 5950, 6000, 6000, 6000] : p), m3 = T.fixAbs({ pts: P3, _fixes: [f] }); assert.ok(!m3.has(at(1.16)), "다른 높이는 안 이어짐"); }
// ② [77] 실측: A3(47.04~47.16) 통째로 미끄러짐 + 바로 붙은 B3 → 끝점(47.16, B3 첫 점)을 빼고 셈 → 5700·5727·5905 (예전 5464·5491·5669)
{ const raw = { 46.96: 5346, 47.0: 5425, 47.04: 5576, 47.08: 5603, 47.12: 5781, 47.16: 5812, 47.2: 5827, 47.24: 5830, 47.28: 5877, 47.32: 5981, 47.36: 5941, 47.4: 5949, 47.44: 5959, 47.48: 5940, 47.52: 5941, 47.56: 5951, 47.6: 5961, 47.64: 5977, 47.68: 5986, 47.72: 5943 };
  const P = Object.keys(raw).map(Number).sort((a, b) => a - b).map(t => [t, raw[t], raw[t], raw[t], raw[t]]), at = (t) => P.findIndex(p => Math.abs(p[0] - t) < 1e-6);
  const F = [{ t0: 47.04, t1: 47.16, midi: 57 }, { t0: 47.16, t1: 47.35, midi: 59 }, { t0: 47.35, t1: 47.71, midi: 60 }], m = T.fixAbs({ pts: P, _fixes: F });
  const d0 = m.get(at(47.04)) - 5576, d1 = m.get(at(47.08)) - 5603, d2 = m.get(at(47.12)) - 5781;   // 옮긴 양(음 전체 같은 양)
  assert.ok(d0 > 60 && Math.abs(d0 - d1) < 1 && Math.abs(d0 - d2) < 1, "A3를 위로(서버 +128과 같은 방향, 예전 −112): " + [d0, d1, d2]);
  // 머문 점이 있는 음·긴 음·떨어진 음은 예전 그대로(끝점 예외 안 씀): 0.16초짜리면 끝점 포함 계산
  const F2 = [{ t0: 47.0, t1: 47.16, midi: 57 }, F[1], F[2]], m2 = T.fixAbs({ pts: P, _fixes: F2 }); assert.ok(m2.get(at(47.04)) < 5600, "0.15초 넘는 음은 예전 규칙"); }
// ③ 미리듣기 보정량 = 화면 선과 같은 계산
assert.ok(H.includes("const fa_ = Tune.fixAbs({ pts: cv.pts || [], _fixes: fxs, fix_ref: cv.fix_ref })") && H.includes("else if (faK.has(k)) { cor = Math.max(-1200, Math.min(1200, faK.get(k) - r0));"), "미리듣기가 Tune.fixAbs 사용");
// ④ 첫머리 0.06초는 옮기기만
{ const tm = T.tmapOf([{ t0: 1, t1: 1.5, nt0: 1, nt1: 2 }], 10); assert.ok(tm.some(p => p[0] === 1.06 && p[1] === 1.06), JSON.stringify(tm)); near(T.mapT(1.03, tm), 1.03, 1e-9, "첫머리 그대로"); }
console.log("fix-start-shape ok");
