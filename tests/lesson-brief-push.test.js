// (12/06 사용자) 레슨 5분 전 AI 자동 브리핑 폰 알림: 누르면 ./?brief=<학생ID> → 그 수강생 AI 브리핑 펼침
const assert = require("assert"), fs = require("fs"), path = require("path");
const T = fs.readFileSync(path.join(__dirname, "..", "teacher", "index.html"), "utf8");
const SW = fs.readFileSync(path.join(__dirname, "..", "teacher", "sw.js"), "utf8");
assert.ok(T.includes('<summary><b>🤖 AI 자동 브리핑</b>'), "브리핑 이름");
assert.ok(/function briefLink\(\) \{[\s\S]*?get\("brief"\)[\s\S]*?history\.replaceState[\s\S]*?cfg\?\.students\?\.\[sid\][\s\S]*?openBrief\(sid\)/.test(T), "링크 → 실제 있는 수강생만 열기, 주소 정리");
assert.ok(/async function openBrief\(sid\) \{\s*await openStudent\(sid, "lesson"\);\s*const d = \$\("stuBriefD"\); if \(d\) \{ d\.open = true;/.test(T), "브리핑 펼침");
assert.ok(T.includes("else { await renderList(); briefLink(); }"), "로그인 뒤 목록 다음에 처리");
assert.ok(T.includes("openBrief(a.sid); });"), "앱 안 5분 전 배너도 같은 화면");
assert.ok(T.includes("레슨 5분 전에는 AI 자동 브리핑 알림이 와요"), "폰 알림 안내 문구");
assert.ok(SW.includes("c.navigate(url)") && SW.includes("openWindow(url)"), "서비스 워커가 알림 주소로 엶");
console.log("lesson-brief-push ok");
