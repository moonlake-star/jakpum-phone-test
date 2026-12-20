// (12/16 사용자 '발성 연습뿐 아니라 게임도 연습 참여로 · 자꾸 칭찬') 연습 = 발성 + 게임, 칭찬은 사실·쌓이는 값만, 줄어든 말 없음
const fs = require("fs"), vm = require("vm"), assert = require("assert");
const store = {}; const ctx = { localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } }, console };
ctx.window = ctx; vm.createContext(ctx); vm.runInContext(fs.readFileSync(__dirname + "/../practice-praise.js", "utf8"), ctx);
const P = ctx.PracticePraise;
const voice = { "2026-12-14": { sec: 120 }, "2026-12-15": { sec: 20 } };
const plays = [{ t: 1, day: "2026-12-15", g: "star", s: 90, e: 1, v: 5, d: 0 }, { t: 2, day: "2026-12-16", g: "star", s: 60, e: 1, v: 9, d: 0 }];
let s = P.summary({ today: "2026-12-16", voice, plays });
assert.strictEqual(s.dayN, 3, "게임만 한 날(12/16)과 발성 20초+게임 90초인 날도 연습한 날");
assert.strictEqual(s.streak, 3, "14·15·16 연속");
assert.strictEqual(s.total, 290); assert.strictEqual(s.game, 150);
assert.strictEqual(s.bests.length, 1, "두 번째 판이 첫 판을 넘으면 개인 최고");
assert.ok(s.last14.length === 14 && s.last14[13].cum === 290 && s.last14.every((d, i) => !i || d.cum >= s.last14[i - 1].cum), "쌓인 시간 선은 줄지 않음");
let r = P.praise(s, { total: 140, dayN: 2, streak: 2, bt: 1 });
assert.ok(r.fresh.length >= 2 && r.fresh[0].t.includes("개인 최고") && r.fresh.some((f) => f.t.includes("3일 연속")), "새 기록·연속 이정표 칭찬");
r = P.praise(s, { total: 290, dayN: 3, streak: 3, bt: 2 });
assert.ok(!r.fresh.length && r.line.includes("오늘"), "새 일이 없으면 오늘 한 것 칭찬");
const s0 = P.summary({ today: "2026-12-16", voice: {}, plays: [] });
assert.ok(P.praise(s0, null).line.includes("게임 한 판도 연습"), "기록 없으면 게임도 연습이라는 권유");
const s1 = P.summary({ today: "2026-12-20", voice, plays });
const l1 = P.praise(s1, { total: 290, dayN: 3, streak: 0, bt: 2 }).line;
assert.ok(!/못|줄었|떨어|안 했|빠졌/.test(l1) && /쌓|이어|해 볼까|어때/.test(l1), "쉬었을 때도 질책 없이 쌓인 것으로");
const h = P.cardHtml(s, "칭찬");
assert.ok(h.includes("게임도 연습이에요") && h.includes("이번 주") && h.includes("연습한 날") && h.includes("쌓은 시간") && h.includes("<svg") && h.includes("발성 연습") && !h.includes("쌓인 시간"), "카드: 칭찬·숫자(이번 주·연습한 날·쌓은 시간)·막대만·범례");
const h2 = P.cardHtml(s, "🏅 새 기록! — 지난번의 나를 넘었어요", { acc: { n: 3, first: 60, last: 72, best: 72 }, badge: { got: 6, total: 108, near: { ic: "🌼", nm: "연습 3일" } } });
assert.ok(h2.includes("<small>지난번의 나를 넘었어요</small>") && h2.includes("60% → <b>72%</b>") && h2.includes('data-pitch-open="student"') && h2.includes('id="gbHome"') && h2.includes("배지 <b>6개</b>"), "(12/16 통합) 칭찬 두 줄 · 정확도 · 연습 천재 입구 · 배지");
assert.ok(P.cardHtml(s, "x", { acc: { n: 3, first: 80, last: 70, best: 80 } }).includes("최근 <b>80%</b>까지"), "정확도가 내려가도 떨어진 말 없이 최고");
// 계정별 게임 기록: 다른 계정 기록은 안 셈
store.sn_games = JSON.stringify({ days: { "A|2026-12-16": [{ t: 5, g: "quiz", s: 40, e: 1, v: 3 }], "B|2026-12-16": [{ t: 6, g: "quiz", s: 999 }] } });
assert.strictEqual(P.gamePlays("A").length, 1); assert.strictEqual(P.gameSecs("A")["2026-12-16"].sec, 40);
// check: 처음엔 축하 카드 없이 기준만 · 그 뒤 새 연습이면 fresh
let c = P.check({ who: "A", voice: {}, today: "2026-12-16" }, { toast: false }); assert.strictEqual(c.fresh.length, 0, "처음 켤 땐 축하 없음");
store.sn_games = JSON.stringify({ days: { "A|2026-12-16": [{ t: 5, g: "quiz", s: 40, e: 1, v: 3 }, { t: 7, g: "quiz", s: 60, e: 1, v: 6 }] } });
c = P.check({ who: "A", voice: {}, today: "2026-12-16" }, { toast: false }); assert.ok(c.fresh.length && c.fresh[0].t.includes("개인 최고"), "게임 개인 최고 칭찬");
console.log("practice-praise ok");
// (12/20 스페이스 스타 80→60초) 별 전체 수가 달라져도 비율로 개인 최고를 가림 · 보여 주는 숫자는 실제로 모은 별
{ const mk = (t, v, n) => ({ t, day: "2026-12-20", g: "star", s: 60, e: 1, v, n, d: 0 }), b = (...a) => P.summary({ today: "2026-12-20", plays: a, voice: {} }).bests; assert.deepStrictEqual(Array.from(b(mk(1, 48, 60), mk(2, 40, 45)), (x) => x.v), [40]); assert.strictEqual(b(mk(1, 48, 60), mk(2, 35, 45)).length, 0); }
