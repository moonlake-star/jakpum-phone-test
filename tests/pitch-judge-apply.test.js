// (12/03 사용자·코덱스·안티그라비티) 음정 판단 확인에서 고른 음을 지금 보정본에 바로(정음 고정) · 원음 = 보정 끔 · 모름 = 이 버튼이 넣은 고정만 풂
const assert = require("assert"), fs = require("fs");
const T = fs.readFileSync(__dirname + "/../teacher/index.html", "utf8");
assert.ok(/j\._pjFix = \(f\) => \{ const fx = fxDropT\(r\.target_fixes, f\.t0, f\.t1\); if \(f\.midi != null \|\| f\.off\) fx\.push\(f\); return applyAll\(/.test(T), "기존 정음 고침(applyAll)과 같은 길");
assert.ok(/f\.midi = Math\.round\(\(v === "lower" \? \+u\.L : \+u\.U\)\) \/ 100; else if \(v === "off"\) f\.off = true;/.test(T), "아래/위 = 그 음(센트/100) · 원음 = off");
assert.ok(/data-v="off" title="이 음은 보정하지 않고 부른 그대로">🎤 원음/.test(T), "원음 버튼");
assert.ok(/v === "skip" && !\(r\.target_fixes \|\| \[\]\)\.some\(x => x\.pj === u\.id\)/.test(T), "모름은 선생님이 직접 고친 음을 안 건드림");
assert.ok(/some\(x => x\.pj\) && \$\("mkFinal"\) && !\$\("mkFinal"\)\.disabled\) \$\("mkFinal"\)\.click\(\)/.test(T), "저장하면 완성본도 다시");
console.log("pitch-judge-apply ok");
