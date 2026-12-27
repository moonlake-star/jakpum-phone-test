// (12/26 사용자 '곡서랍에서 보컬 볼륨, 반주 볼륨, 키, 속도 글씨 주황색인거 라이트모드에서는 파란색으로') 선생님·수강생 앱 같은 규칙
const fs = require("fs"), assert = require("assert"), R = (f) => fs.readFileSync(__dirname + "/../" + f, "utf8");
const rule = 'html[data-theme="light"] .sgC .sgVl,html[data-theme="light"] .dk .dkBig{color:#2f6fe0}';
for (const f of ["songdeck.js", "student/index.html"]) assert.ok(R(f).includes(rule), f + ": 라이트 모드 파란 글씨");
assert.ok(R("songdeck.js").includes(".sgC .sgVl{display:flex;font-size:.9rem;color:#ffb86b;font-weight:700}"), "어두운 화면은 주황 그대로");
for (const f of ["songdeck.js", "student/index.html"]) assert.ok(R(f).includes('html[data-theme="light"] .sgC input[type=range]{accent-color:#2f6fe0}') && R(f).includes('html[data-theme="light"] .sgC .sgVo,html[data-theme="light"] .dk .dkCd{background:#eef3fc;border-color:#d6e0f2}'), f + ": (12/26) 라이트 모드 슬라이더 파랑·볼륨/키/속도 칸 옅은 파랑");
console.log("light-songdeck-labels ok");
// (12/27 사용자 '수강생 앱 곡서랍도 라이트 모드 확인') 수강생 곡서랍 입력칸·곡 줄 모양
{ const S = R("student/index.html"); assert.ok(S.includes("#sgY, #sgT, #sgA, #sgQ { font:inherit; font-size:1rem; border-radius:10px;") && S.includes("#sgList .lesson { border-radius:14px; }") && S.includes("#sgList .lesson button[disabled] b { color:var(--fg); }"), "수강생 곡서랍 입력칸·곡 줄"); }
