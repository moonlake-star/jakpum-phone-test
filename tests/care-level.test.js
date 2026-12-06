// (12/06 사용자 '에이') 수강생 관리 필요도 1단계 — 규칙 판정(실제 함수 실행) · 선생님 전용 · 맞음/아님 기록
const fs = require("fs"), vm = require("vm"), assert = require("assert");
const T = fs.readFileSync(__dirname + "/../teacher/index.html", "utf8");
const ctx = { Date, Math, Number, Array };
vm.createContext(ctx); vm.runInContext(T.slice(T.indexOf("function careLevel("), T.indexOf("const CARE_L")), ctx);
const L = (f) => ctx.careLevel(Object.assign({ days: undefined, acc: null, last: null, next: false, left: null, pend: 0 }, f));
const wk = (n) => Array.from({ length: 7 }, (_, i) => ({ sec: i < n ? 120 : 0 }));
assert.strictEqual(L({}).lv, -1, "자료 없으면 판단 보류(배지 없음)");
assert.strictEqual(L({ days: wk(3), acc: 1, last: 5, next: true }).lv, 0, "괜찮음");
let r = L({ days: wk(0), acc: 2, last: 5, next: true }); assert.strictEqual(r.lv, 1); assert.ok(r.why.join().includes("최근 7일 연습 없음"));
assert.strictEqual(L({ days: wk(0), acc: 8 }).lv, 2, "연습 0 + 접속 7일 넘음 → 챙기기");
assert.strictEqual(L({ days: wk(2), acc: 15 }).lv, 2, "접속 2주 넘음 → 챙기기");
r = L({ days: wk(2), last: 22, next: false }); assert.strictEqual(r.lv, 2); assert.ok(r.why[0].includes("레슨 22일 전 · 다음 레슨 없음"));
assert.strictEqual(L({ days: wk(2), last: 22, next: true }).lv, 0, "다음 레슨 잡혀 있으면 공백 아님");
assert.strictEqual(L({ days: wk(2), left: 1 }).lv, 1, "남은 1회 + 다음 레슨 없음");
assert.strictEqual(L({ days: wk(2), left: 1, next: true }).lv, 0);
assert.strictEqual(L({ days: wk(2), pend: 2 }).lv, 1, "답장 안 한 과제 2개");
r = L({ days: wk(5), acc: 0 }); assert.strictEqual(r.lv, 0); assert.ok(r.praise.includes("7일 중 5일"), "칭찬 추천");
assert.ok(!r.why.some(w => /AI|점수|위험/.test(w)), "근거는 사실만");
// 화면·저장
assert.ok(T.includes('<span class="careB" data-cb="${esc(d.sid)}"></span>') && T.includes('class="careWhy" data-cw='), "카드 이름 옆 배지 + 근거 줄");
assert.ok(T.includes('data-cfb="ok">맞음') && T.includes('data-cfb="no">아님') && T.includes("ev.stopPropagation(); careFbSave("), "맞음/아님(카드 열림 막음)");
assert.ok(T.includes('"관리필요도_확인.json"') && /catch \{ return; \}/.test(T.slice(T.indexOf("async function careFbSave("), T.indexOf("function paintStuPractice("))), "드라이브 기록 · 못 읽으면 덮어쓰지 않음");
const S = fs.readFileSync(__dirname + "/../student/index.html", "utf8");
assert.ok(!S.includes("careLevel") && !S.includes("관리필요도"), "수강생 앱엔 절대 없음");
console.log("care-level ok");
