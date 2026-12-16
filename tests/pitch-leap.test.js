// (12/16 사용자 '한 번에 1옥타브 이상 도약은 불가능' · 코덱스 [70]) 보컬 그래프 화면: 1옥타브 넘게 튄 점·급꺾임은 화면에서만 숨김(원본 pts는 그대로)
const assert = require("assert");
global.window = globalThis; global.document = { getElementById: () => null, addEventListener() {}, createElement: () => ({ style: {} }) };
require("../tune.js");
const V = Tune._leapView, I = Tune._leapIdx, mk = (f) => { const P = []; for (let i = 0; i < 400; i++) { const v = f(i); P.push([i * 0.02, v, v == null ? null : v + 10, null]); } return { pts: P }; };
const shown = (cv) => V(cv).filter(p => p[1] != null).length;
let cv = mk(i => i < 150 ? 4300 : i >= 180 ? 4500 : (i >= 160 && i < 165 ? 8100 : null)); const raw = JSON.stringify(cv.pts);
assert.strictEqual(V(cv).slice(160, 165).filter(p => p[1] != null || p[2] != null).length, 0, "외딴 높은 점 숨김(보정선도)");
assert.strictEqual(shown(cv), 370, "정상 음 그대로"); assert.strictEqual(JSON.stringify(cv.pts), raw, "원본 pts는 안 바뀜(미리듣기·저장)");
assert.strictEqual(shown(mk(i => i < 200 ? 5500 : 6200)), 400, "7반음 도약 그대로");
assert.strictEqual(V(mk(i => i % 50 < 3 && i > 100 ? 6700 : 5500)).filter(p => p[1] > 6000).length, 0, "짧은 옥타브 튐 숨김");
assert.strictEqual(shown(mk(i => i < 150 ? 4300 : i < 178 ? 6100 : 4400)), 400, "0.56초 이어진 높은 음(코덱스 [70] 실측 사례 모양)은 그대로");
assert.strictEqual(shown(mk(i => (i >= 100 && i < 105) ? 6000 : null)), 5, "앞뒤가 조용한 짧은 음은 그대로");
{ const T = [], W = []; for (let i = 0; i < 300; i++) { T.push(i * 0.0116); let m = 5200; if (i >= 150 && i < 160) m = 5200 - (i - 150) * 280; if (i >= 160 && i < 163) m = 2600; if (i >= 163) m = 5500; W.push(m); }
  const H = I(T, W, 1200); assert.ok([152, 155, 158, 161].every(k => H.has(k)), "순간 급강하 선 숨김"); }
// 그릴 때만 사본: draw 뒤엔 원본으로 돌아옴
{ const src = require("fs").readFileSync(__dirname + "/../tune.js", "utf8"); assert.ok(src.includes("cv.pts = D; try { return draw0(el, cv, t, lv, st); } finally { cv.pts = raw; }"), "그릴 때만 사본"); }
console.log("pitch-leap ok");
