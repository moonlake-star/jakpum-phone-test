// (12/14 사용자) 보컬 그래프 위 줄: 닫기 = ✕만·맨 오른쪽 · 키·조 = 그래프 왼쪽 위 피아노 옆(피드백 상자보다 아래) · 버튼 높이 통일·한 줄에 모두
const fs = require("fs"), assert = require("assert"), path = require("path");
const T = fs.readFileSync(path.join(__dirname, "..", "tune.js"), "utf8").replace(/\r\n/g, "\n");
assert.ok(T.includes('<div class="tfCvBox"><canvas class="tfCv"></canvas><button type="button" class="tfKey" hidden') && T.split('class="tfKey"').length === 2, "키 = 그래프 칸 안 한 곳");
assert.strictEqual(T.split('aria-label="닫기"><i>✕</i></button>').length - 1, 2, "닫기 = ✕만(읽어 주는 이름은 '닫기')");
const z = (re) => +T.match(re)[1];
assert.ok(z(/#tuneFs \.tfCvBox \.tfKey\{[^}]*z-index:(\d+)/) < z(/\n?[^\n]*\.tfPop\{position:absolute;z-index:(\d+)/), "키는 피드백 상자보다 아래 층");
assert.ok(/\.tfTop\.tfTop \.tfX\{position:sticky!important;right:0!important;top:auto!important;z-index:3;order:9!important;[^}]*height:32px!important[^}]*margin:0 0 0 auto!important/.test(T), "✕ 맨 오른쪽");
assert.ok(/\.tfTop\.tfTop>button:not\(\.tfX\)\{flex:none;height:32px!important/.test(T), "다른 버튼도 같은 높이(32)");
// 폭이 모자라면 줄여서 한 줄에 — 줄이기 함수가 실제로 멈추고(최소 70%) 들어가면 그만 줄임
const src = T.match(/fitTop = (\(\) => \{ let f = 1;.*?\} \});\n/)[1].replace(/\};?$/, "}");
const run = (need, have) => { let v = 1; const topEl = { style: { setProperty: (k, x) => { v = +x; } }, get scrollWidth() { return Math.max(have, need * v); }, clientWidth: have }; new Function("topEl", "return " + src)(topEl)(); return v; };
assert.strictEqual(run(380, 388), 1, "넉넉하면 그대로"); const f = run(450, 388); assert.ok(f < 1 && 450 * f <= 389, "모자라면 들어갈 만큼만 " + f); assert.ok(run(5000, 388) >= 0.8, "끝없이 줄이지 않음");
assert.ok(T.includes('return !(e && e.closest(".tfTime"));'), "(코덱스) 매 순간 바뀌는 시간 글자로는 폭을 다시 재지 않음");
assert.ok(/\.port \.tfTop\.tfTop,[^{]*\{flex-wrap:nowrap!important;overflow-x:auto;/.test(T), "넘치면 옆으로 밀기");
console.log("ok graph-top");
