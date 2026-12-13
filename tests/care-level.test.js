// (12/06 사용자 '에이') 수강생 관리 필요도 1단계 — 규칙 판정(실제 함수 실행) · 선생님 전용 · 맞음/아님 기록
const fs = require("fs"), vm = require("vm"), assert = require("assert");
const T = require("./_teacher.js")();
const ctx = { Date, Math, Number, Array };
vm.createContext(ctx); vm.runInContext(T.slice(T.indexOf("function careLevel("), T.indexOf("const CARE_L")) + T.slice(T.indexOf("function careMerge("), T.indexOf("async function careAiLoad(")), ctx);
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
// (12/06) AI 동향과 합치기 — 높은 쪽 단계, AI 근거·추세·다음 레슨 확인
let m = ctx.careMerge(L({ days: wk(3), acc: 1 }), { level: 1, trend: "down", why: ["12/3 레슨: 바쁘다고 말함"], watch: "연습 시간 물어보기", at: "2026-12-06T22:00" });
assert.strictEqual(m.lv, 1); assert.ok(m.trend.includes("↘") && m.aiWhy[0].includes("바쁘다") && m.watch && m.aiAt === "2026-12-06");
assert.strictEqual(ctx.careMerge(L({ days: wk(0), acc: 15 }), { level: 0, trend: "up" }).lv, 2, "규칙이 더 높으면 규칙");
assert.strictEqual(ctx.careMerge(L({}), { level: 1 }).lv, 1, "규칙 자료가 없어도 AI 판단");
assert.strictEqual(ctx.careMerge(L({ days: wk(3) }), { level: -1 }).aiWhy.length, 0, "AI 판단 보류는 무시");
assert.ok(T.includes('"관리동향.json"') && T.includes("careAiLoad().then("), "서버 판단 읽기");
// 화면·저장
assert.ok(T.includes('<span class="careB" data-cb="${esc(d.sid)}"></span>') && T.includes('class="careWhy" data-cw='), "카드 이름 옆 배지 + 근거 줄");
assert.ok(T.includes('data-cfb="ok">맞음') && T.includes('data-cfb="no">아님') && T.includes("ev.stopPropagation(); careFbSave("), "맞음/아님(카드 열림 막음)");
assert.ok(T.includes('"관리필요도_확인.json"') && /catch \{ return; \}/.test(T.slice(T.indexOf("async function careFbSave("), T.indexOf("function paintStuPractice("))), "드라이브 기록 · 못 읽으면 덮어쓰지 않음");
const S = fs.readFileSync(__dirname + "/../student/index.html", "utf8");
assert.ok(!S.includes("careLevel") && !S.includes("관리필요도"), "수강생 앱엔 절대 없음");
console.log("care-level ok");
// (12/13 사용자 '맞음을 눌러도 시시때때로 새로운 내용이 펼쳐져') 확인은 날짜가 아니라 판단 내용(단계·AI 판단 날짜·다음 레슨)에 붙음 → 같은 판단이면 접힘
{ const T = require("./_teacher.js")(), assert = require("assert");
  assert.ok(T.includes('const careSig = (r) => [r.lv, r.aiAt || "", r.watch || ""].join("|")'), "판단 지문(매일 바뀌는 연습 일수 문구 제외)");
  assert.ok(T.includes("if (r.lv > 0 && ok && ok.sig === sg && !careOpen.has(sid))") && T.includes("확인한 판단"), "같은 판단이면 한 줄로 접힘");
  assert.ok(T.includes('careOkAll[sid] = { sig: sg, verdict: x.dataset.cfb'), "맞음·아님을 누르면 그 판단을 기억");
  const careSig = (r) => [r.lv, r.aiAt || "", r.watch || ""].join("|");
  assert.strictEqual(careSig({ lv: 1, aiAt: "2026-12-12", watch: "a", why: ["7일 중 6일"] }), careSig({ lv: 1, aiAt: "2026-12-12", watch: "a", why: ["7일 중 7일"] }), "연습 일수만 바뀌면 그대로 접힘");
  assert.notStrictEqual(careSig({ lv: 1, aiAt: "2026-12-12" }), careSig({ lv: 1, aiAt: "2026-12-14" }), "새 AI 판단이면 다시 펼침");
  console.log("care fold ok"); }
