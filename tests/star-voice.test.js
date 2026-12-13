// (12/13 사용자 '구현해') 별을 부르는 목소리 — 필수 규칙 '무음 = 현재 높이 유지 + 전진 계속'과 마이크 분리
const fs = require("fs"), vm = require("vm"), path = require("path"), A = require("assert");
const R = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8").replace(/\r\n/g, "\n"), src = R("star-voice.js"), pitch = R("pitch/index.html");
const store = {}, w = { localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } }, JSON, Math, Date, Number, Object, String }; w.window = w; vm.createContext(w); vm.runInContext(src, w);
const V = w.StarVoice, dt = 1 / 60, go = (s, sec, m, lv = 1) => { for (let i = 0; i < Math.round(sec * 60); i++) V.step(s, typeof m === "function" ? m(i / 60) : m, typeof lv === "function" ? lv(i / 60) : lv, dt); return s; };
// 무음 5초: 높이 그대로 · 이동 중 끊겨도 곧 멈춤
{ const s = go(V.ship0(), 2, 4); A.ok(Math.abs(s.y - 4) < .1); const y = s.y; go(s, 5, null, 0); A.ok(Math.abs(s.y - y) < .02, "무음 = 높이 유지"); A.ok(s.rest); }
{ const s = go(go(V.ship0(), 1, 0), .35, 4), y = s.y; A.ok(y > .3 && y < 3.5); go(s, 3, null, 0); A.ok(s.y - y >= 0 && s.y - y < .7, "끊기면 곧 멈춤 " + (s.y - y)); }
// 짧은 끊김은 숨이 아님, 0.2초 넘으면 숨
{ const s = go(V.ship0(), 1, 0); go(s, .12, null, 0); A.ok(!s.rest); go(s, .12, null, 0); A.ok(s.rest); }
// 다시 부르면 순간이동 없이
{ const s = go(V.ship0(), 1, -4); go(s, 1, null, 0); let max = 0, y = s.y; for (let i = 0; i < 90; i++) { V.step(s, 4, 1, dt); max = Math.max(max, Math.abs(s.y - y)); y = s.y; } A.ok(max <= 11 * dt + 1e-9, "한 장면 이동 " + max); A.ok(s.y > 3.5); }
// 잡음: 쉬는 중 작은 소리 2초·0.05초 튐, 부르는 중 먼 음 0.05초
{ const s = go(V.ship0(), 1, 0); go(s, .5, null, 0); go(s, 2, 5, .25); go(s, .05, -5, 1); go(s, .3, null, 0); A.ok(Math.abs(s.y) < .02, "쉬는 중 잡음"); }
{ const s = go(V.ship0(), 1, 0); go(s, .05, 5, 1); go(s, .1, 0); A.ok(Math.abs(s.y) < .05, "부르는 중 튐"); }
// 말끝에 갑자기 작아지며 처짐은 무시 · 그래도 여리게 부르는 낮은 음은 따라감(낮은 별을 못 얻는 일 없게)
{ const s = go(V.ship0(), 1, 0); go(s, .16, (t) => -t * 22, (t) => Math.max(.3, 1 - t / .16)); go(s, 1, null, 0); A.ok(s.y > -1.3, "말끝 처짐 " + s.y); }
{ const s = go(V.ship0(), 1.5, 4, 4); go(s, 1.6, -4, .7); A.ok(s.y < -3.3, "크게 높은 음 뒤 여린 낮은 음 " + s.y); }
{ const s = go(V.ship0(), 1, 2), j = JSON.stringify(s); V.step(s, 3, 1, 0); V.step(s, 3, 1, NaN); A.strictEqual(JSON.stringify(s), j); go(s, 1, 40); A.ok(s.y <= 5); V.step(s, NaN, 1, dt); A.ok(Number.isFinite(s.y)); }
// 편한 음: 0.3초 이어진 소리의 가운데값, 끊기거나 크게 움직이면 처음부터
{ const c = {}; let r = null, n = 0; while (r == null && n < 60) { r = V.center(c, 57 + (n % 3) * .1, 1, dt, .3); n++; } A.ok(Math.abs(r - 57.1) < .11 && n >= 17 && n <= 20); const k = {}; for (let i = 0; i < 12; i++) V.center(k, 57, 1, dt, .3); for (let i = 0; i < 10; i++) V.center(k, null, 0, dt, .3); A.strictEqual(V.center(k, 57, 1, dt, .3), null); for (let i = 0; i < 60; i++) A.strictEqual(V.center({}, 57, .1, dt, .3), null, "작은 잡음으로 출발 안 함"); }
// 한 판: 조용히만 있어도 끝까지 가고(실패 없음) 가운데 별은 쉬면서도 얻음 · 끝까지 부르면 9개
{ const g = V.run0(); while (g.t < V.DUR) V.tick(g, null, 0, dt); A.strictEqual(g.n, V.total(0)); A.deepStrictEqual({ ...V.lanes(g.took) }, { sh: 0, sm: 4, sl: 0, i: 0 }); A.ok(g.took.every((x) => x === 0 || x === 2)); }
{ const g = V.run0(); while (g.t < V.DUR) { const i = V.LANE.findIndex((_, k) => (k + 1) * V.GAP > g.t - .4); V.tick(g, (i < 0 ? 0 : V.LANE[i]) * 4, 1, dt); } A.strictEqual(g.n, 9); A.deepStrictEqual({ ...V.lanes(g.took) }, { sh: 3, sm: 4, sl: 2, i: 9 }, "리포트 글의 3·4·2와 같음"); }
for (let i = 1; i < V.LANE.length; i++) A.ok(Math.abs(V.LANE[i] - V.LANE[i - 1]) <= 1, "이웃 별은 한 칸까지");
// 기록: 다른 놀이 기록은 그대로 · 오늘 최고 · 첫 별 = 첫 비행 배지
store.sn_play = JSON.stringify({ quiz: { n: 3 } }); A.deepStrictEqual({ ...V.finish(0, "2026-12-13") }, { first: false, best: 0 }); A.deepStrictEqual({ ...V.finish(7, "2026-12-13") }, { first: true, best: 7 }); A.deepStrictEqual({ ...V.finish(5, "2026-12-13") }, { first: false, best: 7 }); A.strictEqual(V.finish(4, "2026-12-14").best, 4);
{ const s = JSON.parse(store.sn_play); A.deepStrictEqual([s.quiz.n, s.star.n, s.star.stars], [3, 4, 16]); const G = { window: null }; new Function("window", R("growth-badges.js"))(G); const f = (p) => G.GrowthBadges.list(G.GrowthBadges.context({ play: p })).find((b) => b.id === "fly1").got; A.ok(f(s) && !f({ star: { n: 1, stars: 0 } }) && !f({})); }
// 녹음·전송 없음 · 마이크는 끝·뒤로·화면 벗어남마다 끔 · 연습 화면 마이크는 쉬는 채
A.ok(!/MediaRecorder|fetch\(|XMLHttpRequest|sendBeacon|WebSocket/.test(src)); A.ok(src.includes("echoCancellation: false, noiseSuppression: false, autoGainControl: false"));
A.ok(/function leave\(\) \{ gl\("quit"\); micOff\(\);/.test(src) && /function done\(\) \{\s*micOff\(\);/.test(src) && src.includes('G.addEventListener("pagehide", bye)') && src.includes('d.visibilityState === "hidden"'));
A.ok(src.includes("if (my !== gen || !cur) { st.getTracks().forEach((t) => t.stop()); return false; }"), "마이크 켜는 사이 나가면 바로 끔");
A.ok(pitch.includes("function starOpen()") && pitch.includes("P.monOff = true; stopMonitor();") && pitch.includes("if (cur !== 'practice' || GAME)") && pitch.includes("g === 'star'"));
A.ok(R("student/index.html").includes('"pitch:badges"') && R("pitch-embed.js").includes('"badges"') && src.includes('gl("begin", "star"'));
console.log("star-voice ok");
