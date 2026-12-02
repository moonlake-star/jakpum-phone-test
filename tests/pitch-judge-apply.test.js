// (12/03 사용자·코덱스·안티그라비티) 음정 판단 확인에서 고른 음을 지금 보정본에 바로(정음 고정) · 원음 = 보정 끔 · 모름 = 이 버튼이 넣은 고정만 풂
const assert = require("assert"), fs = require("fs");
const T = fs.readFileSync(__dirname + "/../teacher/index.html", "utf8");
assert.ok(/j\._pjFix = \(f\) => \{ const fx = fxDropT\(r\.target_fixes, f\.t0, f\.t1\); if \(f\.midi != null \|\| f\.off\) fx\.push\(f\); return applyAll\(/.test(T), "기존 정음 고침(applyAll)과 같은 길");
assert.ok(/f\.midi = Math\.round\(\(v === "lower" \? \+u\.L : \+u\.U\)\) \/ 100; else if \(v === "off"\) f\.off = true;/.test(T), "아래/위 = 그 음(센트/100) · 원음 = off");
assert.ok(/data-v="off" title="이 음은 보정하지 않고 부른 그대로">🎤 원음/.test(T), "원음 버튼");
assert.ok(/v === "skip" && !\(r\.target_fixes \|\| \[\]\)\.some\(x => x\.pj === u\.id\)/.test(T), "모름은 선생님이 직접 고친 음을 안 건드림");
assert.ok(/some\(x => x\.pj\) && \$\("mkFinal"\) && !\$\("mkFinal"\)\.disabled; if \(re\) \$\("mkFinal"\)\.click\(\)/.test(T) && /id="mkPitchOk">✓ 고른 음으로 확정</.test(T), "확정하면 완성본도 다시 · 버튼 이름");
console.log("pitch-judge-apply ok");
// (12/03) 머리말 아래 번호 줄('1.' '①')도 칸으로 · 못 읽는 줄이면 머리말을 지우지 않음
const grab = (n) => { const i = T.indexOf(n); let d = 0, k = T.indexOf("{", i); for (let j = k; j < T.length; j++) { if (T[j] == "{") d++; else if (T[j] == "}") { d--; if (!d) return T.slice(i, j + 1); } } };
const fh = T.slice(T.indexOf("const FB_HEADS"), T.indexOf("\n", T.indexOf("const FB_HEADS")));
const fbSplit = new Function(fh + "\n" + grab("function fbSplit") + "\nreturn fbSplit;")();
assert.deepStrictEqual(fbSplit("안녕\n\n오늘 중요한 포인트\n1. 호흡\n2) 고음\n\n이번 주 연습\n① 립트릴"), { points: ["호흡", "고음"], practice: ["립트릴"], text: "안녕" });
assert.strictEqual(fbSplit("안녕\n오늘 중요한 포인트\n호흡을 길게").text, "안녕\n오늘 중요한 포인트\n호흡을 길게");
// (12/03) 누르면 바로 반응: 확정 버튼은 즉시 '확정하는 중' · 음 버튼은 고른 표시 먼저
assert.ok(/btn\.disabled = true; btn\.textContent = "⏳ 확정하는 중…"/.test(T), "확정 즉시 표시");
assert.ok(T.indexOf('x.classList.toggle("ghost", x !== b));   // (12/03 사용자') < T.indexOf("setTimeout(() => { const u = pjU"), "고른 표시 먼저");
