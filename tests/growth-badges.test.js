// (12/06 사용자 '성장응원 배지 최대한 많이 · 수강생 페이지에 배지 알림이 수시로') growth-badges.js 실제 함수 실행(가짜 자료)
const fs = require("fs"), assert = require("assert");
const src = fs.readFileSync(__dirname + "/../growth-badges.js", "utf8");
assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|\bcall\(/.test(src), "서버 전송 없음");
const G = { localStorage: { s: {}, getItem(k) { return this.s[k] ?? null; }, setItem(k, v) { this.s[k] = String(v); } } };
new Function("window", src)(G);
const P = fs.readFileSync(__dirname + "/../play.js", "utf8"); new Function("window", P)(G);
const B = G.GrowthBadges;
assert.ok(B.B.length >= 90 && new Set(B.B.map(b => b.id)).size === B.B.length, "배지 90개 넘게 · id 겹침 없음");
assert.ok(B.B.every(b => !/못|실패|부족|꼴찌|순위/.test(b.nm + b.ds)), "실패·비교 말 없음");
const day = (n) => { const d = new Date(Date.UTC(2026, 11, 6) - n * 864e5); return d.toISOString().slice(0, 10); };
const pitch = { me: "u", sessions: [0, 1, 2, 3, 5].map((n, i) => ({ uid: "u", day: day(n), start: new Date(2026, 11, 6 - n, 22).getTime(), activeSec: 700, vms: 100, sfs: 72, st: { bestHold: 6.2, maxCombo: 22, co: [{ stage: 0, stars: i ? 3 : 1, cov: 80 }], vib: { best: 7 } } })) };
const input = { today: "2026-12-06", lessons: [{ id: "L1", date: day(10), best: { file_id: "x" }, cheer: "잘했어요", pairs: [{}] }, { id: "L2", date: day(3), seen_at: 1 }, { id: "_growth", kind: "growth" }],
  status: { lessons_confirmed: 5, badges: ["first_lesson", "four_done"], days: [day(40), day(33), day(26), day(10), day(3)].map(d => ({ date: d, s: "done" })) },
  growth: { n: 4, first: { v: 50 }, last: { v: 63 }, same: [{ title: "곡A", first: { d: "2026-10-01", v: 55 }, last: { d: "2026-11-20", v: 67 }, n: 3 }] }, goal: { title: "목표곡" }, seen: { L1: 1 }, pitch, play: { quiz: { n: 2, best: 5 }, misDays: [day(1)] } };
const c = B.context(input);
assert.strictEqual(c.lessons, 5); assert.strictEqual(c.pDays, 5); assert.strictEqual(c.pRun, 4); assert.strictEqual(c.seenN, 2); assert.ok(c.night, "밤 연습");
const items = B.list(c), got = new Set(items.filter(b => b.got).map(b => b.id));
for (const id of ["first_lesson", "four_done", "les2", "note1", "best1", "pair1", "cheer1", "goal_song", "grow3", "grow_up", "grow_up10", "first_voice", "pday3", "prun3", "dmin10", "phr0_5", "hold5", "score70", "combo20", "course1", "star3", "vib5", "quiz1", "quiz5", "mis1", "mon3", "night"])
  assert.ok(got.has(id), "받아야 함: " + id);
for (const id of ["all_seen", "les8", "prun7", "hold10", "score80", "vib15", "ten100", "makeup1"]) assert.ok(!got.has(id), "아직: " + id);
assert.strictEqual(B.list(B.context({})).filter(b => b.got).length, 0, "자료 없으면 배지 없음(지어내지 않음)");
// 알림: 처음 = 한 장 요약, 그 뒤 새 배지 낱개(하루 5개) + 넘치면 묶음, 없으면 하루 한 번 '조금만 더'
let p = B.plan(items, null, "2026-12-06"); assert.deepStrictEqual(p.cards.map(x => x.kind), ["summary"]); assert.strictEqual(p.cards[0].items.length, got.size);
let s = p.seen, p2 = B.plan(items, s, "2026-12-06"); assert.deepStrictEqual(p2.cards.map(x => x.kind), ["near"], "새 배지 없으면 곧 받을 배지 안내");
assert.strictEqual(B.plan(items, p2.seen, "2026-12-06").cards.length, 0, "안내는 하루 한 번");
const fake = Array.from({ length: 8 }, (_, i) => ({ id: "x" + i, nm: "배지" + i, ic: "⭐", ds: "", got: true, cur: 1, max: 1 }));
const p3 = B.plan(fake, { v: 1, ids: {}, shown: {} }, "2026-12-07");
assert.deepStrictEqual(p3.cards.map(x => x.kind), ["bundle"], "한 번에 카드 한 장(대표 + 외 N개)"); assert.strictEqual(p3.cards[0].items.length, 8);
assert.ok(B.cardHtml(p3.cards[0]).includes("외 7개"));
const one = (id) => ({ id, nm: "새" + id, ic: "🎵", ds: "", got: true, cur: 1, max: 1 });
const p4 = B.plan(fake.concat([one("y")]), p3.seen, "2026-12-07");
assert.deepStrictEqual(p4.cards.map(x => x.kind), ["one"], "하루 두 번째 카드");
const p5 = B.plan(fake.concat([one("y"), one("z")]), p4.seen, "2026-12-07");
assert.strictEqual(p5.cards.length, 0, "하루 2장 넘으면 배지함에만"); assert.deepStrictEqual(p5.seen.pend, ["z"]); assert.ok(p5.seen.ids.z);
const p6 = B.plan(fake.concat([one("y"), one("z")]), p5.seen, "2026-12-08");
assert.deepStrictEqual(p6.cards.map(x => x.kind), ["one"], "다음 날 미뤄 둔 배지 한 장"); assert.strictEqual(p6.cards[0].items[0].id, "z"); assert.deepStrictEqual(p6.seen.pend, []);
assert.strictEqual(B.DAY_CAP, 2);
assert.strictEqual(B.opts().vib, true, "진동 기본 켬(사용자 12/06)"); assert.strictEqual(B.opts().quiet, false);
assert.ok(B.cardHtml(p.cards[0]).includes("지금까지 배지") && B.gridHtml(input).includes("모은 배지"));
// 수강생 앱 연결
const S = fs.readFileSync(__dirname + "/../student/index.html", "utf8");
assert.ok(S.includes('<script src="../growth-badges.js?v=') && S.includes("GrowthBadges.gridHtml(badgeInput())") && S.includes("${badgeCardHtml()}") && S.includes("badgeT = setTimeout(() => badgeCheck(), 900)") && S.includes('document.visibilityState === "visible") { clearTimeout(badgeT)'), "첫 화면·다시 볼 때 알림 + 배지 화면");
assert.ok(P.includes("G.badgeCheck()") && P.includes("s.misDays"), "퀴즈 닫을 때·미션 완료 때도 확인, 미션 횟수 기록");
const T = fs.readFileSync(__dirname + "/../teacher/index.html", "utf8"); assert.ok(!T.includes("growth-badges.js"), "선생님 앱엔 없음");
console.log("growth-badges ok");

{ const c = B.context({ status: { perf: ["2025-12-20", "2026-06-01", "x"] }, today: "2026-12-06" }), L = B.list(c), g = (id) => L.find(b => b.id === id);
  assert.strictEqual(c.perf, 2); assert.ok(g("stage1").got && g("stage2").got && !g("stage3").got && g("stage_dec").got && g("stage_2y").got); }
console.log("growth-badges stage ok");
{ const T = require("fs").readFileSync(require("path").join(__dirname, "../teacher/index.html"), "utf8");
  assert.ok(T.includes('id="perfBtn"') && T.includes("async function perfSheet(sid)") && T.includes("o.performances = fn("), "선생님 앱 🎤 공연 기록");
  assert.ok(/perf: \(s\.performances \|\| \[\]\)\.map\(x => x\.date\)/.test(T), "수강생에겐 날짜만"); }
assert.ok(!B.CATS.special && !B.B.some(b => b.cat === "special"), "특별 분류 없음");
{ const g = (gr) => B.list(B.context({ growth: gr })).find(b => b.id === "grow_up").got;
  assert.ok(!g({ n: 5, first: { v: 40 }, last: { v: 80 }, same: [] }), "다른 곡 비교로는 성장 배지 없음");
  assert.ok(!g({ n: 5, same: [{ first: { d: "2026-10-01", v: 70 }, last: { d: "2026-11-01", v: 60 } }] }), "같은 곡이 낮아지면 없음");
  assert.ok(g({ n: 5, same: [{ first: { d: "2026-10-01", v: 60 }, last: { d: "2026-11-01", v: 61 } }] }), "같은 곡이 높아지면 받음"); }
console.log("growth-badges same-song ok");
