// (12/03 사용자) 베스트 자동 보정에 못 정한 음이 있으면 '음정 판단 확인'을 오늘의 베스트 위에
const assert = require("assert"), fs = require("fs");
const T = fs.readFileSync(__dirname + "/../teacher/index.html", "utf8");
assert.ok(/\$\("todayCard"\)\.innerHTML = \(typeof pjCardHTML === "function" \? pjCardHTML\(\) : ""\) \+ `<h3 style="margin:0 0 6px">🎵 오늘의 베스트/.test(T), "베스트 제목보다 위");
assert.ok(/job\?\.req\?\.result\?\.pitch\?\.tendency\?\.uncertain/.test(T) && /f\.name === "음정검수_대기\.json" \|\| f\.name === "음정검수\.json"/.test(T), "못 정한 음이 있고 아직 저장 안 했을 때만");
assert.ok(/d\.open = true; d\.scrollIntoView/.test(T) && /r\.pitch_review = \{ decisions: dec, saved: true \}/.test(T), "듣고 고르기 → 편집 화면의 판단 확인을 펼쳐서");
console.log("pitch-judge-card ok");
