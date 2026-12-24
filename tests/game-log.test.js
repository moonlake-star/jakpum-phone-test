// (12/13 사용자 '게임 시간이랑 성적 기록해서 리포트에 나오게') game-log.js — 시간 재기·도중에 그만둠·복구·보내기·리포트 글
const fs = require("fs"), vm = require("vm"), path = require("path"), assert = require("assert");
const root = path.join(__dirname, ".."), src = fs.readFileSync(path.join(root, "game-log.js"), "utf8"), play = fs.readFileSync(path.join(root, "play.js"), "utf8");
function world(store = {}) {
  let t = new Date("2026-12-13T20:00:00").getTime(), tick = null; const on = {}, doc = { visibilityState: "visible", addEventListener: (k, f) => { on["d" + k] = f; } };
  class D extends Date { constructor(...a) { if (a.length) super(...a); else super(t); } static now() { return t; } }
  const w = { Date: D, JSON, Math, String, Number, Array, Object, Map, document: doc, addEventListener: (k, f) => { on[k] = f; }, atob: (x) => Buffer.from(x, "base64").toString("latin1"),
    setTimeout, setInterval: (f) => { tick = f; return 1; }, clearInterval: () => { tick = null; }, localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } } };
  w.window = w; vm.createContext(w); vm.runInContext(src, w);
  return { w, store, on, doc, L: w.GameLog, run: (s, touch = true) => { for (let i = 0; i < s; i++) { t += 1000; if (touch) on.pointerdown(); if (tick) tick(); } }, jump: (s) => { t += s * 1000; }, db: () => JSON.parse(store.sn_games || "{}") };
}
const tok = (sub) => "a." + Buffer.from(JSON.stringify({ sub })).toString("base64url") + ".c", j = (x) => JSON.parse(JSON.stringify(x)), later = () => new Promise((r) => setTimeout(r, 5));
(async () => {
  // 끝까지 한 판: 시간 + 성적, 서버로 보내고 나면 대기 줄에서 빠짐
  let a = world(), sent = []; a.L.init({ who: () => a.L.sub(tok("u1")), send: async (d, p) => { sent.push([d, j(p)]); return { ok: true, saved: p.length }; } });
  let sc = 0; a.L.begin("fall", () => ({ d: 1, v: sc, r: sc, w: 0, sg: 2, k: 5, n: 18, h: 9, a: 21, p: 3, c: 4 })); a.run(80); sc = 1500; a.L.end({ v: 3000, r: 1500, w: 1 }); await later();
  assert.strictEqual(sent.length, 1); assert.strictEqual(sent[0][0], "2026-12-13");
  const p = sent[0][1][0]; assert.deepStrictEqual([p.g, p.s, p.e, p.v, p.r, p.w, p.d], ["fall", 80, 1, 3000, 1500, 1, 1]); assert.deepStrictEqual(a.db().q, []);
  a.L.end(); a.L.quit(); await later(); assert.strictEqual(sent.length, 1, "두 번 안 적음");
  // 도중에 그만둠 = 시간은 남음 · 3초도 안 한 것은 버림
  a.L.begin("drone", () => ({ v: 2, i: 3, n: 10 })); a.run(20); a.L.quit(); await later(); assert.deepStrictEqual([sent[1][1][1].e, sent[1][1][1].s], [0, 20]);
  a.L.begin("drone", () => ({})); a.run(1); a.L.quit(); await later(); assert.strictEqual(sent.length, 2);
  // 화면을 껐거나 90초 넘게 손을 안 대면 시간에서 뺌
  a.L.begin("auto", () => ({ i: 1 })); a.run(10); a.doc.visibilityState = "hidden"; a.run(50, false); a.doc.visibilityState = "visible"; a.on.dvisibilitychange(); a.run(5); a.run(300, false); a.L.end({ v: 30 }); await later();
  const s = sent[2][1][2].s; assert.ok(s >= 100 && s <= 106, "쉰 시간 제외 " + s);
  // 앱이 갑자기 꺼짐 → 다음에 열 때 '도중에 그만둠'으로
  const b = world(); let ok = null, got = []; b.L.init({ who: () => "u1", send: async (d, q) => { got.push(j(q)); return ok; } });
  b.L.begin("slide", () => ({ v: 12.5, b: 3, i: 2, n: 5 })); b.run(30); b.on.pagehide();
  const c = world(b.store); c.L.init({ who: () => "u1", send: async (d, q) => { got.push(j(q)); return ok; } }); await later();
  assert.deepStrictEqual([got[0][0].g, got[0][0].e, got[0][0].s], ["slide", 0, 30]);
  // 옛 서버(saved 없음)·실패면 폰에 남겨 두고 다음에 다시
  assert.strictEqual(c.db().q.length, 1); ok = { ok: true, state: "approved", lessons: [] }; await c.L.flush(); assert.strictEqual(c.db().q.length, 1); ok = { ok: true, saved: 1 }; await c.L.flush(); assert.strictEqual(c.db().q.length, 0);
  // 갑자기 꺼진 뒤 바로(15초 안) 새 판을 시작해도 앞 판이 안 사라짐
  const f1 = world(); f1.L.init({ who: () => "u1", send: async () => null }); f1.L.begin("slide", () => ({ i: 1 })); f1.run(60);
  const f2 = world(f1.store); f2.L.init({ who: () => "u1", send: async () => null }); f2.jump(62); f2.L.begin("drone", () => ({ i: 1 })); assert.deepStrictEqual(f2.db().days["u1|2026-12-13"].map((x) => [x.g, x.s]), [["slide", 60]]);
  // 보내는 동안 끝난 판도 이어서 보냄 · 보내는 사이 계정이 바뀌면 멈춤
  const g1 = world(), out = []; let free = null, acc = "u1"; g1.L.init({ who: () => acc, send: (x, q) => new Promise((r) => { out.push(j(q)); free = () => r({ saved: q.length }); }) });
  g1.L.begin("drone", () => ({})); g1.run(5); g1.L.end(); g1.L.begin("drone", () => ({})); g1.run(5); g1.L.end(); free(); await later(); assert.deepStrictEqual(out.map((x) => x.length), [1, 2]); free(); await later(); assert.deepStrictEqual(g1.db().q, []);
  const h1 = world({ sn_games: JSON.stringify({ q: ["u1|2026-12-12", "u1|2026-12-13"], days: { "u1|2026-12-12": [{ t: 1, g: "quiz" }], "u1|2026-12-13": [{ t: 2, g: "quiz" }] } }) }), o2 = []; acc = "u1"; h1.L.init({ who: () => acc, send: async (x) => { o2.push(x); acc = "u2"; return { saved: 1 }; } }); await later(); assert.deepStrictEqual(o2, ["2026-12-12"], "u1 기록이 u2로 안 감");
  // 한 폰 두 사람: 남의 기록은 안 보냄 · 로그인 없으면 기록 안 함
  const d = world(); let me = "u1", log = []; d.L.init({ who: () => me, send: async () => { throw new Error("오프라인"); } }); d.L.begin("quiz", () => ({ l: "mid", v: 1, i: 2, n: 5 })); d.run(9); d.L.quit(); await later();
  d.L.init({ who: () => "u2", send: async (x, q) => { log.push(q); return { saved: 1 }; } }); await later(); assert.strictEqual(log.length, 0); assert.strictEqual(d.db().q.length, 1);
  const e = world(); e.L.begin("quiz", () => ({})); e.run(9); e.L.quit(); assert.ok(!e.store.sn_games, "선생님·비로그인은 기록 없음");
  { const day = (n) => Math.floor(new Date("2026-12-13T12:00:00").getTime() / 1000) - n * 86400, mk = (n, o) => Object.assign({ t: day(n), s: 120, e: 1 }, o), D = {}; const add = (n, o) => { const k = "u1|" + new Date((day(n) + 9 * 3600) * 1000).toISOString().slice(0, 10); (D[k] = D[k] || []).push(mk(n, o)); };
    add(20, { g: "fall", d: 0, h: 5, a: 34 }); add(12, { g: "fall", d: 0, h: 5, a: 30 }); add(3, { g: "fall", d: 0, h: 5, a: 22 }); add(1, { g: "fall", d: 0, h: 5, a: 20 }); add(1, { g: "fall", d: 3, h: 5, a: 60 }); add(2, { g: "star", d: 0, v: 26, n: 30 });
    const q = world({ sn_games: JSON.stringify({ q: [], days: Object.assign({ "u2|2026-12-12": [mk(1, { g: "star", v: 99, n: 99 })] }, D) }), sn_play: JSON.stringify({ sonic: { clear: { 0: true, 2: true } } }), sn_vdef: JSON.stringify({ clear: { "gold|hard": 1, "red|legend": 1 }, runs: [{ dragon: "red", diff: "legend", won: true, at: day(2) * 1000, acc: 70 }] }) });
    assert.ok(q.L.board().includes("클리어")); q.L.init({ who: () => "u1" }); const G1 = q.L.growth(); assert.deepStrictEqual([G1.n, G1.main.a, G1.main.b, G1.main.up, G1.main.name], [5, 32, 21, true, "소닉 쉬움"], "같은 난이도끼리만 비교 · 다른 계정 것은 안 셈"); assert.deepStrictEqual(Array.from(G1.tiles.map((x) => x[2])), ["어려움 클리어", "별 최고 87%", "적룡 전설 승리"]); assert.ok(q.L.board().includes("처음보다 정확해졌어요"));
    const z = world(); assert.ok(z.L.board().includes("한 판만 해도")); const y = world(); y.L.init({ who: () => "here" }); y.L.begin("star", () => ({ v: 3, n: 30 })); y.run(20); y.L.end(); await later(); assert.strictEqual(y.L.growth().n, 1, "선생님 앱에서도 이 폰에는 쌓임"); }
  // 리포트 글
  const L = a.L, T = Math.floor(new Date("2026-12-13T20:10:00").getTime() / 1000), F = { t: T, g: "fall", s: 260, e: 1, d: 3, v: 10200, r: 3400, w: 1, sg: 5, k: 20, n: 20, a: 14, h: 41, p: 12, c: 9 };
  assert.strictEqual(L.line(F), "스페이스소닉 ‘전설’ — 🏆 전체 클리어 · 10,200점(배율 전 3,400) · 처치 20/20 · 평균 오차 14센트 · 공격 41번 중 완벽 12 · 최고 연속 9 · 4분 20초"); assert.ok(L.line({ ...F, m: -14 }).includes("(14센트 낮은 쪽으로 치우침)")); assert.strictEqual(L.dur(7199), "1시간 59분");
  assert.strictEqual(L.line({ t: T, g: "fall", s: 45, e: 0, d: 0, v: 300, r: 300, sg: 1, k: 1, n: 18 }), "스페이스소닉 ‘쉬움’ — 1스테이지까지 · 300점 · 처치 1/18 · 45초 · 도중에 그만둠");
  assert.strictEqual(L.line({ t: T, g: "quiz", l: "hard", v: 4, i: 5, n: 5, e: 1, s: 70 }), "높낮이 맞히기 5 어려움 — 4/5 맞힘 · 1분 10초");
  const days = [{ day: "2026-12-13", sec: 0, g: [F, { t: T + 900, g: "auto", s: 60, e: 1, v: 22 }] }, { day: "2026-12-12", sec: 90, g: [{ t: T - 86400, g: "auto", s: 60, e: 1, v: 40 }] }, { day: "2026-11-30", g: [{ t: T - 13 * 86400, g: "quiz", s: 50, e: 0 }] }];
  const h = L.card(days); assert.ok(h.includes("최근 14일 중 3일 · 4판 · 합계 7분 10초") && h.includes("최고 22센트 · 처음 40 → 최근 22센트") && h.includes("클리어 1번") && h.includes("끝까지 한 판 없음") && h.includes("20:10 스페이스소닉"), h);
  assert.strictEqual(L.month(days, "2026-12"), "게임 3판 · 6분 20초 · 스페이스소닉 ‘전설’ 클리어"); assert.strictEqual(L.month(days, "2026-10"), null);
  assert.ok(L.card([{ day: "2026-12-13", sec: 60 }]).includes("아직 기록이 없어요")); assert.ok(L.card(undefined));
  assert.ok(!/[<>]/.test(L.line({ t: T, g: "quiz", l: "<b>", v: "<i>", e: 1 })), "서버에서 온 글자는 화면에 그대로 안 나감");
  assert.strictEqual(L.line({ t: T, g: "star", s: 40, e: 1, v: 21, n: 30, sh: 12, sm: 5, sl: 4, i: 18, c: 8, r: 64, h: 2, w: 1 }), "스페이스 스타 — 별 21/30(소리 내며 18 · 쉬면서 3) · 높은 12 · 가운데 5 · 낮은 4 · 최고 8연속 · 끝까지 비행 · HP 64 · 부딪힘 2번 · 40초");
  assert.strictEqual(L.line({ t: T, g: "star", s: 40, e: 1, v: 21, n: 30, sh: 12, sm: 5, sl: 4, i: 18, c: 8, r: 64, h: 2, w: 1, d: 1, k: 3, p: 124 }), "스페이스 스타 ‘보통’ — 별 21/30(소리 내며 18 · 쉬면서 3) · 높은 12 · 가운데 5 · 낮은 4 · 최고 8연속 · 끝까지 비행 · HP 64 · 부딪힘 2번 · 레이저 격파 3 · 고르게 낸 소리 12.4초 · 40초");
  assert.deepStrictEqual(Array.from(L.groups([{ day: "2026-12-14", g: [{ t: 1, g: "star", s: 40, e: 1, v: 9, n: 30 }, { t: 2, g: "star", s: 40, e: 1, v: 12, n: 30, d: 0 }, { t: 3, g: "star", s: 30, e: 1, v: 8, n: 30, d: 2 }] }]).map((o) => o.name + o.n)), ["스페이스 스타 ‘쉬움’2", "스페이스 스타 ‘어려움’1"], "난이도 없는 예전 기록 = 쉬움");
  assert.ok(L.line({ t: T, g: "star", s: 60, e: 1, v: 30, n: 45, pt: 4321 }).startsWith("스페이스 스타 — 4,321점 · 별 30/45"), "(12/24) 점수가 맨 앞에");
  { const o = L.groups([{ day: "2026-12-20", g: [{ t: 1, g: "star", s: 80, e: 1, v: 48, n: 60, d: 0 }, { t: 2, g: "star", s: 60, e: 1, v: 40, n: 45, d: 0 }] }])[0]; assert.deepStrictEqual([o.first, o.last, o.best, o.u], [80, 89, 89, "%"], "80초 판과 60초 판은 비율로 비교"); }
  assert.strictEqual(L.line({ t: T, g: "star", s: 30, e: 1, v: 7, n: 9, sh: 2, sm: 4, sl: 1, i: 5 }), "스페이스 스타 — 별 7/9(소리 내며 5 · 쉬면서 2) · 높은 2/3 · 가운데 4/4 · 낮은 1/2 · 30초");
  assert.strictEqual(L.line({ t: T, g: "vdef", l: "blue", s: 200, e: 1, d: 1, w: 1, sg: 5, v: 98, k: 98, n: 101, r: 62, c: 11, b: 34, a: 88, p: 56, h: 81 }), "보컬 드래곤 청룡·보통 — 수호 성공 · 정화 98/101 · 최장 유지 3.4초 · 음정 정확도 88% · 비브라토 5.6Hz 규칙성 81% · 최고 연쇄 11 · 남은 체력 62% · 3분 20초");
  assert.strictEqual(L.line({ t: T, g: "vdef", l: "red", s: 40, e: 0, d: 0, w: 0, sg: 2, v: 9, n: 101, i: 3 }), "보컬 드래곤 적룡·쉬움 — 2웨이브까지 · 정화 9/101 · 길게 이음 3번 · 40초 · 도중에 그만둠"); assert.ok(L.line({ t: T, g: "vdef", l: "red", s: 40, e: 1, d: 1, v: 9, n: 101, i: 3, h: 72 }).includes("길게 이음 3번 · 단단함 72%")); assert.ok(L.line({ t: T, g: "fall", s: 45, e: 1, d: 5, v: 1 }).includes("‘초월’"));
  { const z = world(); let sv = 0; z.L.init({ who: () => "u1", send: async () => ({ saved: sv }) }); z.L.begin("star", () => ({ v: 3, n: 9 })); z.run(30); z.L.end({ v: 7, n: 9, sh: 2, sm: 4, sl: 1 }); await later(); assert.strictEqual(z.db().q.length, 1, "새 게임을 모르는 옛 서버면 폰에 남겨 둠"); sv = 1; await z.L.flush(); assert.strictEqual(z.db().q.length, 0); }
  // play.js와 이름이 어긋나지 않게(게임 설계가 바뀌면 여기서 걸림)
  ["quiz", "auto", "drone", "slide", "fall"].forEach((g) => assert.ok(play.includes(`gl("begin", "${g}"`), g));
  const P = (() => { const w = { localStorage: { getItem: () => null, setItem() {} }, Date, JSON, Math, setTimeout }; w.window = w; vm.createContext(w); vm.runInContext(play, w); return w.Play; })();
  assert.deepStrictEqual(j(P.FALL_DIFF.map((x) => x.name || x.t || x.n)), j(L.DIF)); P.LEVELS.forEach(([k, n]) => assert.ok(L.LV[k] && n.includes(L.LV[k]), "단계 이름 " + n));
  // 세 화면에 연결돼 있는지
  const R = (f) => fs.readFileSync(path.join(root, f), "utf8"); assert.ok(R("student/index.html").includes('call("play_save"') && R("pitch/index.html").includes("action: 'play_save'") && R("teacher/index.html").includes("GameLog.card(") && R("teacher/index.html").includes("GameLog.month("));
  console.log("game-log ok");
})().catch((e) => { console.error(e); process.exit(1); });
{ // 스페이스소닉 몬스터 종류별 오차(12/13 사용자 '게임 설계가 바뀌면 기록·리포트도')
  const A = require("assert"), src = require("fs").readFileSync(require("path").join(__dirname, "..", "game-log.js"), "utf8"), w = { localStorage: { getItem: () => null, setItem() {} }, addEventListener() {}, document: { addEventListener() {} } }; w.window = w;
  new Function("window", "localStorage", "document", src)(w, w.localStorage, w.document); const b = { t: 1, g: "fall", s: 45, e: 1, d: 0, v: 300, r: 300, sg: 1, k: 1, n: 12, h: 4, a: 20, p: 1, c: 2 };
  A.ok(w.GameLog.line({ ...b, x1: 12, x3: 48 }).includes("몬스터별 오차(센트): 작은 차이 12 / 큰 도약 48")); A.ok(!w.GameLog.line(b).includes("몬스터별"), "옛 기록은 그대로"); }
