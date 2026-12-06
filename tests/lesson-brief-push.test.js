// (12/06 사용자) 레슨 5분 전 AI 자동 브리핑 폰 알림: 누르면 ./?brief=<학생ID> → 그 수강생 AI 브리핑 펼침
const assert = require("assert"), fs = require("fs"), path = require("path");
const T = fs.readFileSync(path.join(__dirname, "..", "teacher", "index.html"), "utf8");
const SW = fs.readFileSync(path.join(__dirname, "..", "teacher", "sw.js"), "utf8");
assert.ok(T.includes('<summary><b>🤖 AI 자동 브리핑</b>'), "브리핑 이름");
assert.ok(/function briefLink\(\) \{[\s\S]*?get\("brief"\)[\s\S]*?history\.replaceState[\s\S]*?cfg\?\.students\?\.\[sid\][\s\S]*?openBrief\(sid\)/.test(T), "링크 → 실제 있는 수강생만 열기, 주소 정리");
assert.ok(/async function openBrief\(sid\) \{\s*await openStudent\(sid, "lesson"\);\s*const d = \$\("stuBriefD"\); if \(d\) \{ d\.open = true;/.test(T), "브리핑 펼침");
assert.ok(T.includes("else { await renderList(); briefLink(); }"), "로그인 뒤 목록 다음에 처리");
assert.ok(T.includes("openBrief(a.sid); });"), "앱 안 5분 전 배너도 같은 화면");
assert.ok(T.includes("레슨 5분 전 AI 자동 브리핑(누르면 그 수강생 브리핑이 열림)") && T.includes("할 일 알림도 모두 폰으로 와요"), "폰 알림 안내 문구(12/06 낮: 모든 알림)");
assert.ok(T.includes('pushStep("드라이브에 저장"') && T.includes('pushStep("설정 파일 읽기"') && T.includes('pushStep("폰 알림 주소 받기"'), "실패 단계 표시 + 연결 끊김은 다시 시도");
assert.ok(T.includes('window.addEventListener("online", again)'), "연결되면 저절로 다시");
assert.ok(T.includes('<details class="card ownerOnly"') && T.includes("👑 원장 전용"), "원장 전용 메뉴 표시");
assert.ok(SW.includes("c.navigate(url)") && SW.includes("openWindow(url)"), "서비스 워커가 알림 주소로 엶");
console.log("lesson-brief-push ok");
