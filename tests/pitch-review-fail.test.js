// (12/04 야간점검) 음정 판단 확정: 저장이 실패하면 '확정됨'으로 보이지 않고 되돌아가야 한다
const assert = require("assert"), fs = require("fs");
const T = fs.readFileSync(__dirname + "/../teacher/index.html", "utf8");
assert.ok(/return true;\s*\n\s*\} catch \(e\) \{ if \(label\) label\.textContent = " 저장 실패 · 다시 눌러 주세요"; toast\(e\.message\); return false; \}/.test(T), "sendPitchReview가 성공/실패 값을 돌려줌(12/07: 실패하면 먼저 띄운 '저장했어요' 글자도 바꿈)");
assert.ok(/=== false\) throw new Error\("save"\)/.test(T), "호출한 쪽이 실패(false)를 실패로 처리");
assert.strictEqual((T.match(/=== false\) throw new Error\("save"\)/g) || []).length, 2, "확정 버튼 두 곳 모두");
assert.ok(/r\.pitch_review = prevPr;/.test(T), "메이크업 화면 확정 실패 시 저장됨 표시 되돌림");
assert.ok(fs.readFileSync(__dirname + "/../sw.js", "utf8").includes("p0a-shell-v6"), "루트 서비스워커 캐시 버전 올림");
console.log("pitch-review-fail ok");
