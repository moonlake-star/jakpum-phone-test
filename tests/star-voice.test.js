// (12/13 사용자 '구현해') 별을 부르는 소리 — 필수 규칙 '무음 = 현재 높이 유지 + 전진 계속'과 마이크 분리
const fs = require("fs"), vm = require("vm"), path = require("path"), A = require("assert");
const R = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8").replace(/\r\n/g, "\n"), src = R("star-voice.js"), pitch = R("pitch/index.html");
const store = {}, w = { localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } }, JSON, Math, Date, Number, Object, String }; w.window = w; vm.createContext(w); vm.runInContext(src, w);
const V = w.StarVoice, dt = 1 / 60, go = (s, sec, m, lv = 1) => { for (let i = 0; i < Math.round(sec * 60); i++) V.step(s, typeof m === "function" ? m(i / 60) : m, typeof lv === "function" ? lv(i / 60) : lv, dt); return s; };
// 무음 5초: 높이 그대로 · 이동 중 끊겨도 곧 멈춤
{ const s = go(V.ship0(), 2, 4); A.ok(Math.abs(s.y - 4) < .1); const y = s.y; go(s, 5, null, 0); A.ok(Math.abs(s.y - y) < .02, "무음 = 높이 유지"); A.ok(s.rest); }
{ const s = go(go(V.ship0(), 1, 0), .12, 4), y = s.y; A.ok(y > .3 && y < 3.5); go(s, 3, null, 0); A.ok(s.y - y >= 0 && s.y - y < .7, "끊기면 곧 멈춤 " + (s.y - y)); }
// 짧은 끊김은 숨이 아님, 0.2초 넘으면 숨
{ const s = go(V.ship0(), 1, 0); go(s, .12, null, 0); A.ok(!s.rest); go(s, .12, null, 0); A.ok(s.rest); }
// 다시 부르면 순간이동 없이
{ const s = go(V.ship0(), 1, -4); go(s, 1, null, 0); let max = 0, y = s.y; for (let i = 0; i < 90; i++) { V.step(s, 4, 1, dt); max = Math.max(max, Math.abs(s.y - y)); y = s.y; } A.ok(max <= V.O.max * dt + 1e-9, "한 장면 이동 " + max); A.ok(s.y > 3.5); }
// 잡음: 쉬는 중 작은 소리 2초·0.05초 튐, 부르는 중 먼 음 0.05초
{ const s = go(V.ship0(), 1, 0); go(s, .5, null, 0); go(s, 2, 5, .25); go(s, .05, -5, 1); go(s, .3, null, 0); A.ok(Math.abs(s.y) < .02, "쉬는 중 잡음"); }
{ const s = go(V.ship0(), 1, 0); go(s, .05, 5, 1); go(s, .1, 0); A.ok(Math.abs(s.y) < .05, "부르는 중 튐"); }
// 말끝에 갑자기 작아지며 처짐은 무시 · 그래도 여리게 부르는 낮은 음은 따라감(낮은 별을 못 얻는 일 없게)
{ const s = go(V.ship0(), 1, 0); go(s, .16, (t) => -t * 22, (t) => Math.max(.3, 1 - t / .16)); go(s, 1, null, 0); A.ok(s.y > -1.3, "말끝 처짐 " + s.y); }
{ const s = go(V.ship0(), 1.5, 4, 4); go(s, 1.6, -4, .7); A.ok(s.y < -3.3, "크게 높은 음 뒤 여린 낮은 음 " + s.y); }
{ const s = go(V.ship0(), 1, 2), j = JSON.stringify(s); V.step(s, 3, 1, 0); V.step(s, 3, 1, NaN); A.strictEqual(JSON.stringify(s), j); go(s, 1, 40); A.ok(s.y <= V.HI); go(s, 2, -40); A.ok(s.y >= V.LO); V.step(s, NaN, 1, dt); A.ok(Number.isFinite(s.y)); }
// 편한 음: 0.3초 이어진 소리의 가운데값, 끊기거나 크게 움직이면 처음부터
{ const c = {}; let r = null, n = 0; while (r == null && n < 60) { r = V.center(c, 57 + (n % 3) * .1, 1, dt, .3); n++; } A.ok(Math.abs(r - 57.1) < .11 && n >= 17 && n <= 20); const k = {}; for (let i = 0; i < 12; i++) V.center(k, 57, 1, dt, .3); for (let i = 0; i < 10; i++) V.center(k, null, 0, dt, .3); A.strictEqual(V.center(k, 57, 1, dt, .3), null); for (let i = 0; i < 60; i++) A.strictEqual(V.center({}, 57, .1, dt, .3), null, "작은 잡음으로 출발 안 함"); }
// (12/13 사용자 '앞 구간 훨씬 길게·음정 조절 세분화') 일곱 음 · 앞이 6초 넘게 보임 · 별 30개 · 이어지는 별은 계단 하나씩
{ const D = [-3, -1, 0, 2, 4, 5, 7]; A.strictEqual(V.LANE.length, 30); A.deepStrictEqual([...new Set(V.LANE)].sort((a, b) => a - b), D); for (let i = 1; i < 30; i++) A.ok(Math.abs(D.indexOf(V.LANE[i]) - D.indexOf(V.LANE[i - 1])) <= 1, "계단 하나까지 " + i); A.ok((430 * 800 / 392 - V.SX) / V.SPD > 8, "가로 화면에서 앞으로 보이는 시간"); A.ok(src.includes("rotate(90deg)") && !/requestFullscreen/.test(src), "세로로 들면 돌려 그림"); A.ok(V.STAR[29].t < V.DUR - 1); for (let k = 1; k < 6; k++) A.ok(V.STAR[k * 5].t - V.STAR[k * 5 - 1].t >= 2, "줄 사이 숨 쉴 자리"); }
// 한 판: 조용히만 있어도 끝까지 가고(실패 없음) '도' 별은 쉬면서도 얻음 · 따라 부르면 30개 · 반음만 어긋나도 다른 음 별은 못 얻음
{ const g = V.run0(); while (g.t < V.DUR) V.tick(g, null, 0, dt); A.strictEqual(g.n, V.total(0)); A.strictEqual(g.S.y, 0); A.ok(g.took.every((x) => x === 0 || x === 2)); }
const sing = (off) => { const g = V.run0(); while (g.t < V.DUR) { const q = V.STAR.find((x) => x.t > g.t - .12) || V.STAR[29]; V.tick(g, q.m + off, 1, dt); } return g; };
{ const g = sing(0); A.ok(g.n >= 28, "따라 부르면 거의 다 " + g.n); A.ok(g.top >= 10); const L = V.lanes(g.took); A.strictEqual(L.sh + L.sm + L.sl, g.n); A.ok(sing(.4).n >= 26, "40센트쯤은 괜찮음"); A.ok(sing(1.6).n < 15, "한 음 넘게 벗어나면 못 얻음 " + sing(1.6).n); }
{ const g = V.run0(); while (g.t < V.STAR[3].t + .5) V.tick(g, null, 0, dt); A.ok(g.n === 1 && g.combo === 0, "놓치면 연속만 처음부터"); }
A.ok(src.includes("const deaf = g.S.rest && G.performance.now() < mute") && src.includes("launch(); gl(\"begin\""), "효과음이 나는 동안 쉬는 중이면 안 들음 · 첫 소리에 발진");
// (12/13 사용자 '장애물을 못 피하면 HP 감소 · 별을 먹으면 회복')
{ const g = sing(0); A.strictEqual(g.hits, 0, "별을 따라 부르면 바위에 안 부딪힘"); A.strictEqual(g.hp, 100); const path = (t) => { const S = V.STAR; let i = S.findIndex((x) => x.t >= t); if (i < 0) return S[29].m; if (!i) return 0; const a = S[i - 1], b = S[i]; return a.m + (b.m - a.m) * (t - a.t) / (b.t - a.t); }; V.ROCK.forEach((q, i) => { for (let d = -.35; d <= .35; d += .05) A.ok(Math.abs(path(q.t + d) - q.m) > 1.9, "별 길에서 떨어짐 " + i); const k = V.STAR.filter((x) => x.t <= q.t + .01).length; A.ok(k % 5 || Math.abs(V.STAR[k - 1].t - q.t) < .02, "숨 쉬는 자리에는 바위 없음 " + i); }); }
{ const g = V.run0(); let low = 100; while (g.t < V.DUR) { V.tick(g, null, 0, dt); low = Math.min(low, g.hp); } A.ok(g.hits >= 4 && low <= 40, `가만히 있으면 부딪힘 ${g.hits}번 · 최저 HP ${low}`); A.strictEqual(g.S.y, 0, "그래도 추락은 없음"); }
{ const g = V.run0(); g.hp = 50; while (!g.n) V.tick(g, null, 0, dt); A.strictEqual(g.hp, 50 + V.HP.star, "별 = 회복"); g.t = V.ROCK[2].t - .4; g.S.y = V.ROCK[2].m; const h = g.hp; for (let i = 0; i < 50; i++) V.tick(g, null, 0, dt); A.strictEqual(g.hp, h - V.HP.hit, "한 바위에 한 번만"); A.ok(g.ev.some((e) => e.k === "hit")); }
{ const c = {}; for (let i = 0; i < 20; i++) V.center(c, 57, 1, dt, 1.5); V.center(c, 69, 1, dt, 1.5); A.ok(c.t > .3, "한 장면 튐으로 처음부터 하지 않음"); }
// 기록: 다른 놀이 기록은 그대로 · 오늘 최고 · 첫 별 = 첫 비행 배지
store.sn_play = JSON.stringify({ quiz: { n: 3 } }); A.deepStrictEqual({ ...V.finish(0, "2026-12-13") }, { first: false, best: 0 }); A.deepStrictEqual({ ...V.finish(7, "2026-12-13") }, { first: true, best: 7 }); A.deepStrictEqual({ ...V.finish(5, "2026-12-13") }, { first: false, best: 7 }); A.strictEqual(V.finish(4, "2026-12-14").best, 4);
{ const s = JSON.parse(store.sn_play); A.deepStrictEqual([s.quiz.n, s.star.n, s.star.stars], [3, 4, 16]); const G = { window: null }; new Function("window", R("growth-badges.js"))(G); const f = (p) => G.GrowthBadges.list(G.GrowthBadges.context({ play: p })).find((b) => b.id === "fly1").got; A.ok(f(s) && !f({ star: { n: 1, stars: 0 } }) && !f({})); }
// 녹음·전송 없음 · 마이크는 끝·뒤로·화면 벗어남마다 끔 · 연습 화면 마이크는 쉬는 채
A.ok(!/MediaRecorder|fetch\(|XMLHttpRequest|sendBeacon|WebSocket/.test(src)); A.ok(src.includes("echoCancellation: false, noiseSuppression: false, autoGainControl: false"));
A.ok(/function leave\(\) \{ gl\("quit"\); micOff\(\);/.test(src) && /function done\(\) \{\s*micOff\(\);/.test(src) && src.includes('G.addEventListener("pagehide", bye)') && src.includes('d.visibilityState === "hidden"'));
A.ok(src.includes("if (my !== gen || !cur) { st.getTracks().forEach((t) => t.stop()); return false; }"), "마이크 켜는 사이 나가면 바로 끔");
A.ok(pitch.includes("function starOpen()") && pitch.includes("P.monOff = true; stopMonitor();") && pitch.includes("if (cur !== 'practice' || GAME)") && !pitch.includes("g === 'star'"));
A.ok(R("student/index.html").includes('"pitch:badges"') && R("pitch-embed.js").includes('"badges"') && src.includes('gl("begin", "star"'));
// (12/14 사용자 '음정 인식이 서투른 듯') 작게 들어온 목소리도 들음 · 소음·종소리는 음으로 안 잡힘 · 연습 화면의 yin 그대로
{ const a = pitch.indexOf("function yin(buf"), b = pitch.indexOf("/* octave-jump filter"), yin = new Function("clamp", "let cmBuf = null;" + pitch.slice(a, b) + "return yin")((x, p, q) => Math.max(p, Math.min(q, x))), sr = 48000;
  const voice = (f, v, nz) => Float32Array.from({ length: 2048 }, (_, i) => { let s = 0; for (let k = 1; k < 10; k++) s += Math.sin(2 * Math.PI * f * k * i / sr) / Math.pow(k, 1.3); return s * v * 1.2 + (Math.random() - .5) * nz; });
  for (const f of [98, 147, 220, 392]) { const q = V.listen(voice(f, .008, .001), sr, .003, 1, true, yin); A.ok(q.m != null && Math.abs(q.m - (69 + 12 * Math.log2(f / 440))) < .2 && q.lv >= V.O.on, "작은 목소리 " + f + " " + q.m); }
  let hit = 0; for (let i = 0; i < 40; i++) if (V.listen(voice(200, 0, .06), sr, .003, 1, true, yin).m != null) hit++; A.ok(hit <= 1, "잡음은 음이 아님 " + hit);
  const bell = Float32Array.from({ length: 2048 }, (_, i) => .03 * [3140, 4370, 5210, 6830].reduce((s, f) => s + Math.sin(2 * Math.PI * f * i / sr), 0)); A.strictEqual(V.listen(bell, sr, .003, 1, true, yin).m, null, "별 효과음"); }
console.log("star-voice ok");
