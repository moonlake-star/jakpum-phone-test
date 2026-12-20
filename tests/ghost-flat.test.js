// (12/20 [78] 사용자 'D#4 음 부분은 블롭이 있어야 맞아 · 1 2 다 구현') 앞뒤 높이 차이가 200센트 미만인 목소리 덩어리도
//   0.12초 넘게 머문 조각은 회색 막대로(예전엔 양 끝 건너가는 점 때문에 통째로 버림)
const assert = require("assert"), T = require("fs").readFileSync(__dirname + "/../tune.js", "utf8");
const i = T.indexOf("  function ghostsOf(cv, kt) {"), j = T.indexOf("  // (12/02 사용자 'D+C로 확정')");
const ghostsOf = new Function("BAR_GAP", T.slice(i, j) + "return ghostsOf;")(0.5);
// [78] 실측(VrSwN5 41.44~41.72초, 목표음 없음): 5998 → 6349·6316·6305·6318·6336 → 6413, 앞은 D4 음(목표 6200), 뒤는 F4 고침 자리
const P = [], add = (t, c, tg) => P.push([t, c, c, tg, c]);
for (let t = 41.04; t <= 41.405; t += 0.04) add(+t.toFixed(2), 6200, 6200);
[5998, 6349, 6316, 6305, 6318, 6336, 6413].forEach((c, k) => add(+(41.44 + k * 0.04).toFixed(2), c, null));
for (let t = 41.72; t <= 41.965; t += 0.04) add(+t.toFixed(2), 6500, 6500);
const g = ghostsOf({ pts: P, _fixes: [] }, 3);
const d = g.find(x => x.t0 >= 41.44 && x.t1 <= 41.73);
assert.ok(d && d.c === 6300 && d.t1 - d.t0 >= 0.12, "D#4 회색 막대: " + JSON.stringify(g));
// 짧은(0.12초 미만) 조각은 여전히 안 그림
const P2 = P.filter(p => !(p[0] > 41.55 && p[0] < 41.7)); assert.ok(!ghostsOf({ pts: P2, _fixes: [] }, 3).some(x => x.t0 >= 41.44 && x.t1 <= 41.73), "너무 짧으면 없음");
console.log("ghost-flat ok");
// 크게 떠는 비브라토(목표음 없음): 예전과 같은 막대(새 규칙이 더 쪼개거나 없애지 않음)
{ const V = []; for (let k = 0; k < 16; k++) V.push([+(50 + k * 0.04).toFixed(2), 6200 + (Math.floor(k / 3) % 2 ? 150 : -150), 0, null, 0]);
  assert.deepStrictEqual(ghostsOf({ pts: V, _fixes: [] }, 3), [{ t0: 50, t1: 50.12, c: 6100 }, { t0: 50.12, t1: 50.24, c: 6400 }, { t0: 50.24, t1: 50.36, c: 6100 }, { t0: 50.36, t1: 50.48, c: 6400 }, { t0: 50.48, t1: 50.6, c: 6100 }]); }   // 끝 0.12초 머문 조각은 새 규칙으로 막대
console.log("ghost-flat vib ok");
