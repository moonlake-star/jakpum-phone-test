// (12/13 사용자 'C#5로 했는데 샵' · [64]·[65]) 서버 음별 기준(fix_ref)이 있으면 그래프·미리듣기 모두 그 기준
const assert = require("assert"), fs = require("fs"), path = require("path");
const T = fs.readFileSync(path.join(__dirname, "..", "tune.js"), "utf8"), H = fs.readFileSync(path.join(__dirname, "..", "teacher", "index.html"), "utf8");
const src = T.match(/  function fixAbs\(cv\) \{[\s\S]*?if \(want\) ks\[si\] = want; else delete ks\[si\]; \} \}/)[0];
const fixAbs = new Function("tgCol", src + "; return fixAbs;")(() => 3);
// [64] 사례: 0.12초 음, 처지는 4점 — 지금 규칙은 7109 기준(앞 +61 샵), 서버 기준 7178
const P = [[196.52, 6500, 0, 0], [196.56, 6900, 0, 0], [196.60, 7170, 0, 7300], [196.64, 7173, 0, 7300], [196.68, 7109, 0, 7300], [196.72, 7036, 0, 7300], [196.76, 6900, 0, 0], [196.80, 6800, 0, 0]];
const f = { t0: 196.6, t1: 196.72, midi: 73 };
const old = fixAbs({ pts: P, _fixes: [f] });
const neu = fixAbs({ pts: P, _fixes: [f], fix_ref: [{ t0: 196.6, t1: 196.72, midi: 73, ref: 7178, k0: 4915, r: [7178, 7178, 7178, 7178] }] });
assert.ok(Math.abs(neu.get(2) - 7292) <= 1, "서버 기준이면 앞부분 C#5 근처: " + neu.get(2));
// 구간이 다르면 안 씀
const other = fixAbs({ pts: P, _fixes: [f], fix_ref: [{ t0: 190, t1: 191, midi: 73, ref: 7178 }] }); assert.strictEqual(other.get(2), old.get(2));
// 미리듣기(pvFixCenter)도 같은 값
assert.ok(H.includes("PV_FR = Array.isArray(cv.fix_ref) ? cv.fix_ref : null;") && H.includes("const fr = PV_FR && PV_FR.find("), "폰 미리듣기 연결");
console.log("ok fix-ref");
