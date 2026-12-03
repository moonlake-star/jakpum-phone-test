// (12/03 사용자 '고친 곳 듣기: 마지막 음의 끝까지는 들려주고 멈추게') 멈출 자리가 음 한가운데면 그 음 끝까지
const fs = require("fs"), path = require("path"), assert = require("assert");
const src = fs.readFileSync(path.join(__dirname, "..", "tune.js"), "utf8");
assert(src.includes("pvEnd(L.t1 + PV_POST)"), "고친 곳 듣기가 pvEnd를 안 씀");
const m = /const pvEnd = \(t\) => \{[\s\S]*?return e \+ 0\.12; \};/.exec(src); assert(m, "pvEnd 본문");
const mk = (st, cv) => new Function("st", "cv", m[0] + "; return pvEnd;")(st, cv);
// ① 음 막대 한가운데 → 막대 끝 + 0.12
assert.strictEqual(+mk({ tbars: [{ t0: 3, t1: 5.5 }] }, {})(4).toFixed(2), 5.62);
// ② 막대 사이(빈 곳) · 소리 없음 → 그대로
assert.strictEqual(mk({ tbars: [{ t0: 3, t1: 3.5 }] }, { pts: [[4, null]] })(4), 4);
// ③ 막대는 없지만 소리가 이어지면 이어지는 끝까지(최대 4초)
const P = []; for (let t = 3.8; t < 5.01; t += 0.04) P.push([+t.toFixed(2), 6000]); P.push([5.2, null]);
assert.strictEqual(+mk({ tbars: [] }, { pts: P })(4).toFixed(2), 5.12);
// ④ 아주 긴 음은 4초까지만
assert.strictEqual(+mk({ tbars: [{ t0: 3, t1: 20 }] }, {})(4).toFixed(2), 8.12);
console.log("pv-end OK");
