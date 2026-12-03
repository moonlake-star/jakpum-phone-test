// (12/03 사용자 '뒤로 스와이프 시 직전 페이지로 안 돌아가는 곳 전수조사') 자동 뒤로 가기 한 칸 · 자세히 보기 → 뒤로 = 검수 화면
const assert = require("assert"), T = require("fs").readFileSync(__dirname + "/../teacher/index.html", "utf8");
assert.ok(/const AUTO_LY = "\.v3sheet, #v2Ai, #mkSh, \.attSheet";/.test(T), "고치기 창·AI 원문·곡 설정·시트");
assert.ok(/n\.matches\?\.\(AUTO_LY\) && !n\.dataset\?\.ly && !n\._ly/.test(T) && /n\._ly\.close\(\);/.test(T), "스스로 관리하는 창은 빼고, 버튼으로 닫으면 기록 정리");
// 스스로 Brand.layer를 쓰는 attSheet는 모두 data-ly 표시(이중 등록 방지)
for (const id of ["trashSh", "stuMenu", "lsMenu", "mkDel"]) assert.ok(new RegExp(`d\\.id = "${id}"; d\\.className = "attSheet"; d\\.dataset\\.ly = "1";`).test(T), id);
assert.ok(/\$\("v3Old2"\)\.onclick = \(\) => v3Detail\(me\);/.test(T) && /function v3Detail\(me\) \{[\s\S]{0,300}if \(fromBack && cur === me && !document\.getElementById\("v3"\)\) v3Open\(me\);/.test(T), "자세히 → 뒤로 = 검수 화면");
assert.ok(/const ly = me\._v3DetLy; me\._v3DetLy = null; if \(ly\) ly\.close\(\); v3Open\(me\);/.test(T), "검수 화면으로 버튼은 기록 정리");
assert.ok(/w\.dataset\.ly = "1"; const ly = typeof Brand !== "undefined" && Brand\.layer \? Brand\.layer\(\(\) => \{ LS\.set\(k, 1\); w\.remove\(\); \}\)/.test(T), "레슨 시작 알림도 뒤로 = 그 창만");
console.log("back-auto-layer ok");
