// (12/02 사용자 '청감상 안 튀는데 선이 튐') 음정선 가시 방지: ① 서버 bad(추적 오류) 구간은 선을 끊음 ② 소리 끊긴 틈 양쪽 2.5반음↑ 차이는 잇지 않음
const fs = require("fs"), path = require("path"), assert = require("assert");
const src = fs.readFileSync(path.join(__dirname, "..", "tune.js"), "utf8");
assert(src.includes("function badOf(cv)"), "badOf 없음");
assert(src.includes("BAD = badOf(cv)"), "그림에서 bad 구간을 안 씀");
assert(src.includes("(BAD.length && inBad(p[0]))"), "화면 점에서 bad 구간을 안 뺌");
assert(src.includes("(BAD.length && inBad(tt))"), "촘촘한 선에서 bad 구간을 안 뺌");
assert(src.includes("(p[0] - prev > 0.06 && Math.abs(p[1] - pv) > 250)"), "틈 양쪽 큰 차이 끊기 없음");
// badOf: 타이밍 맵(새 시간, 원래 시간)으로 화면 시간 변환
const m = /function badOf\(cv\) \{[\s\S]*?\n  \}/.exec(src); assert(m, "badOf 본문");
const badOf = new Function(m[0] + "; return badOf;")();
assert.deepStrictEqual(badOf({ bad: [[1, 2]] }), [[1, 2]]);
const r = badOf({ bad: [[2, 3]], tmap: [[0, 0], [2, 1], [4, 3], [10, 9]] });
assert(Math.abs(r[0][0] - 3) < 1e-9 && Math.abs(r[0][1] - 4) < 1e-9, JSON.stringify(r));
console.log("pitch-spike-line OK");
assert(src.includes("(!side && e[1] < md5(inner))"), "시작 쪽 아래→위 긁어 올림은 지우면 안 됨");
