// (12/04 사용자 '3개 다 B♭인데 A와 B만 있어 고를 수 없다') 두 후보 사이 반음도 고르기
const assert = require("assert"), T = require("fs").readFileSync(__dirname + "/../teacher/index.html", "utf8");
const g = (re) => T.match(re)[0];
const H = new Function(g(/const PJ_NM = [^\n]*\n/) + g(/const pjName = [^\n]*\n/) + g(/function pjMids\(u\) [^\n]*\n/) + g(/function pjMidi\(u, v\) [^\n]*\n/) + "return { pjName, pjMids, pjMidi };")();
const u = { L: 5700, U: 5900 };   // A3 / B3
assert.deepStrictEqual(H.pjMids(u), [{ v: "mid:5800", name: "B♭3" }]);
assert.strictEqual(H.pjMidi(u, "mid:5800"), 58); assert.strictEqual(H.pjMidi(u, "lower"), 57); assert.strictEqual(H.pjMidi(u, "upper"), 59); assert.strictEqual(H.pjMidi(u, "off"), null);
assert.deepStrictEqual(H.pjMids({ L: 6100, U: 6200 }), [], "반음 차이면 사이 없음");
assert.strictEqual(H.pjName(6100), "C#4"); assert.strictEqual(H.pjName(6300), "E♭4");
assert.ok(/\$\{pjMids\(u\)\.map\(x => btn\(u, x\.v, esc\(x\.name\)\)\)\.join\(""\)\}/.test(T), "검수 화면에 사이 음 버튼");
assert.ok(/pjMids\(u\)\.map\(x => `<button class="small \$\{\(r\.pitch_review/.test(T), "메이크업 화면에 사이 음 버튼");
assert.ok((T.match(/pjMidi\(u, v\)/g) || []).length >= 3, "확정·바로 반영 모두 같은 계산");
console.log("pitch-judge-mid ok");
