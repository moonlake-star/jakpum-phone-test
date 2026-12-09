// (12/06 사용자) 레슨 5분 전 AI 자동 브리핑 폰 알림: 누르면 ./?brief=<학생ID> → 그 수강생 AI 브리핑 펼침
const assert = require("assert"), fs = require("fs"), path = require("path");
const T = fs.readFileSync(path.join(__dirname, "..", "teacher", "index.html"), "utf8");
const SW = fs.readFileSync(path.join(__dirname, "..", "teacher", "sw.js"), "utf8");
assert.ok(T.includes('<summary><b>🤖 AI 자동 브리핑</b>'), "브리핑 이름");
assert.ok(/function deepLink\(\) \{[\s\S]*?hasDeepLink\(\)[\s\S]*?history\.replaceState[\s\S]*?openDeep\(u\)/.test(T) && /if \(q\.has\("brief"\)\) \{ if \(st\) return openBrief\(sid\)/.test(T), "링크 → 실제 있는 수강생만 열기, 주소 정리");
assert.ok(/async function openBrief\(sid\) \{\s*await openStudent\(sid, "lesson"\);\s*const d = \$\("stuBriefD"\); if \(d\) \{ d\.open = true;/.test(T), "브리핑 펼침");
assert.ok(T.includes("await rl; deepLink(); }"), "로그인 뒤 목록 다음에 처리");
assert.ok(T.includes("openBrief(a.sid); });"), "앱 안 5분 전 배너도 같은 화면");
assert.ok(T.includes("모든 알림이 이 앱 알림으로 와요(앱을 닫아도)") && T.includes("레슨 5분 전 AI 브리핑(누르면 그 수강생 브리핑이 열림)") && !T.includes('<div id="laBox"></div>') && !T.includes("if (laIsOn()) laStart();"), "폰 알림 안내 문구(12/06 낮: 모든 알림)");
assert.ok(T.includes('pushStep("드라이브에 저장"') && T.includes('pushStep("설정 파일 읽기"') && T.includes('pushStep("폰 알림 주소 받기"'), "실패 단계 표시 + 연결 끊김은 다시 시도");
assert.ok(T.includes('window.addEventListener("online", again)'), "연결되면 저절로 다시");
assert.ok(T.includes('<details class="card ownerOnly"') && T.includes("👑 원장 전용"), "원장 전용 메뉴 표시");
assert.ok(SW.includes("c.postMessage({ type: 'vn-open', url })") && SW.includes("openWindow(url)"), "서비스 워커가 알림 주소로 엶");
console.log("lesson-brief-push ok");
// (12/06 사용자 '이거 해결 아직이야?') 열린 화면 레슨 알림: 일정 파일 없으면 출석현황으로, 폰 알림 켜진 기기는 쉼
{ const vm2 = require("vm"), T2 = require("fs").readFileSync(__dirname + "/../teacher/index.html", "utf8");
  const c = { cfg: { students: { S1: { name: "홍길순" }, S2: { name: "김가명", teacher_id: "t1" } } }, Object, Date, isNaN };
  vm2.createContext(c); vm2.runInContext(T2.slice(T2.indexOf("function laFromAtt("), T2.indexOf("async function laLoad(")), c);
  const r = c.laFromAtt({ students: { S1: { days: [{ date: "2026-12-08", time: "18:30", s: "scheduled", event_id: "e1" }, { date: "2026-12-10", time: "18:30", s: "moved" }] }, S2: { days: [{ date: "2026-12-08", time: "19:00", s: "scheduled" }] } } });
  require("assert").ok(r.length === 1 && r[0].student_id === "S1" && r[0].start === Date.parse("2026-12-08T09:30:00Z"), "예정만 · 원장 수강생만 · 한국 시각");
  require("assert").ok(T2.includes("if (laPushOn()) { if (laSt.queue.length)") && T2.includes("폰 알림이 대신 보내는 중") && !T2.includes("레슨일정.json)이 아직 없어요"), "폰 알림 켜진 기기는 화면 알림 쉼 · 옛 안내 없음");
  console.log("la fallback ok"); }
