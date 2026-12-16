// (12/16 사용자 '한 번에 1옥타브 이상 도약 상승·하강은 불가능') 보컬 그래프 화면: 1옥타브 넘게 튄 점은 그래프에서 뺌 · 정상 도약은 그대로
const assert = require("assert");
global.window = globalThis; global.document = { getElementById: () => null, addEventListener() {}, createElement: () => ({ style: {} }) };
require("../tune.js");
const L = Tune._leapClean, mk = (f) => { const P = []; for (let i = 0; i < 400; i++) { const v = f(i); P.push([i * 0.02, v, v == null ? null : v + 10, null]); } return { pts: P }; };
let cv = mk(i => i < 150 ? 4300 : i >= 180 ? 4500 : (i >= 160 && i < 165 ? 8100 : null)); L(cv);
assert.strictEqual(cv.pts.slice(160, 165).filter(p => p[1] != null || p[2] != null).length, 0, "외딴 높은 점 지움(보정선도)");
assert.strictEqual(cv.pts.filter(p => p[1] != null).length, 370, "정상 음 그대로");
cv = mk(i => i < 200 ? 5500 : 6200); L(cv); assert.strictEqual(cv.pts.filter(p => p[1] != null).length, 400, "7반음 도약 그대로");
cv = mk(i => i % 50 < 3 && i > 100 ? 6700 : 5500); L(cv); assert.strictEqual(cv.pts.filter(p => p[1] > 6000).length, 0, "짧은 옥타브 튐 지움");
console.log("pitch-leap ok");
