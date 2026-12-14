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
// (12/14 사용자 '한 판 길이 2배 · 판마다 다른 멜로디 · 난이도 세분화') 여섯 난이도 · 80초 열두 줄 · 첫 별은 '도' · 줄 사이 숨 자리
A.deepStrictEqual([...V.DIFF.map((d) => d.n)], ["쉬움", "보통", "어려움", "전설", "신화", "초월"]); A.strictEqual(V.DUR, 80);
for (let d = 0; d < 6; d++) for (let seed = 1; seed < 40; seed++) { const Q = V.stage(d, seed * 91), S = Q.star, D = V.DIFF[d], ln = (l) => S.filter((x) => x.l === l).map((x) => x.m).join();
  A.strictEqual(S.length, 12 * D.cnt); A.strictEqual(S[0].m, 0, "첫 별은 도"); A.ok(S[S.length - 1].t < V.DUR - 1); A.strictEqual(new Set([...Array(12).keys()].map(ln)).size, 12, "한 판에 같은 줄 없음"); A.ok(new Set(S.map((x) => x.m)).size >= 7, "일곱 음이 다 나옴");
  S.forEach((s, i) => { if (i && S[i - 1].l !== s.l) { A.ok(s.t - S[i - 1].t >= 2, "숨 쉴 자리"); if (D.fall >= 2) A.ok(S[i - 1].m >= 0, "줄 끝은 도 이상"); } });
  A.strictEqual(Q.rocks.filter((q) => q.b).length, D.big); Q.rocks.filter((q) => !q.b).forEach((q) => { S.filter((s) => Math.abs(s.t - q.t) < D.note * 1.1).forEach((s) => A.ok(Math.abs(s.m - q.m) > 1.85, "별 길에서 떨어짐 " + d)); A.ok(Q.rocks.every((b) => !b.b || Math.abs(b.t - q.t) >= 1.2), "큰 바위 가까이 작은 바위 없음"); A.ok(S.some((s) => Math.abs(s.t - q.t) < .01), "숨 자리에는 바위 없음"); }); }
{ const a = V.stage(2, 7).star.map((x) => x.m).join(), b = V.stage(2, 7), c = V.stage(2, 8); A.notStrictEqual(a, b.star.map((x) => x.m).join(), "직전 판과 같은 멜로디가 안 나옴"); const l = (q, k) => q.star.filter((x) => x.l === k).map((x) => x.m).join(); for (let i = 0; i < 12; i++) for (let k = 0; k < 12; k++) A.notStrictEqual(l(b, i), l(c, k), "직전 판의 줄과 겹치지 않음"); }
A.ok((430 * 800 / 392 - V.SX) / V.SPD > 8, "가로 화면에서 앞으로 보이는 시간"); A.ok(src.includes("rotate(90deg)") && !/requestFullscreen/.test(src), "세로로 들면 돌려 그림");
// 쉬움: 조용히만 있어도 추락이 없고 '도' 별은 쉬면서도 얻음 · 따라 부르면 거의 다 · 한 음 넘게 벗어나면 대부분 못 얻음
{ const g = V.run0(0, 3); while (g.t < V.DUR) V.tick(g, null, 0, dt); A.ok(g.n >= V.total(g, 0)); A.strictEqual(g.S.y, 0); A.ok(g.took.every((x) => x === 0 || x === 2)); }
const sing = (off, d = 0, seed = 5) => { const g = V.run0(d, seed); while (g.t < V.DUR) { const q = g.star.find((x) => x.t > g.t - .12) || g.star[g.star.length - 1]; V.tick(g, q.m + off, 1, dt); } return g; };
{ const g = sing(0), n = g.star.length; A.ok(g.n >= n * .95, "따라 부르면 거의 다 " + g.n); A.ok(g.top >= 10); const L = V.lanes(g); A.strictEqual(L.sh + L.sm + L.sl, g.n); A.ok(sing(.4).n >= n * .9, "40센트쯤은 괜찮음"); A.ok(sing(1.8).n < n * .5, "한 음 넘게 벗어나면 못 얻음 " + sing(1.8).n); }
for (let d = 1; d < 6; d++) { let n = 0, t = 0, hit = 0; for (let s = 1; s < 12; s++) { const g = sing(0, d, s); n += g.n; t += g.star.length; hit += g.hits; A.ok(g.hp > 0, "정확히 부르면 끝까지 " + d); } A.ok(n / t > .93, `정확히 부르면 거의 다 ${d} ${n / t}`); A.ok(hit / 11 < 2.5, `정확히 부르면 거의 안 부딪힘 ${d} ${hit}`); }
A.ok(sing(.7, 5).n < sing(.7, 1).n / sing(.7, 1).star.length * 96 * .6, "초월은 0.7반음 어긋나면 많이 놓침");
{ const g = V.run0(0, 3); while (g.t < V.LEAD + V.LINE) { const t = g.t; V.tick(g, t < 4.5 ? 0 : null, t < 4.5 ? 1 : 0, dt); if (t > 4.6) g.S.y = -4; } A.ok(g.combo === 0, "놓치면 연속만 처음부터"); }
A.ok(src.includes("const deaf = g.auto || g.S.rest && G.performance.now() < mute") && src.includes("launch(); gl(\"begin\""), "효과음이 나는 동안 쉬는 중이면 안 들음 · 첫 소리에 발진");
// (12/13 사용자 '장애물을 못 피하면 HP 감소 · 별을 먹으면 회복')
{ const g = sing(0); A.strictEqual(g.hits, 0, "쉬움: 별을 따라 부르면 바위에 안 부딪힘"); A.strictEqual(g.hp, 100); }
{ let h = 0; for (let s = 1; s < 21; s++) { const g = V.run0(0, s); while (g.t < V.DUR) V.tick(g, null, 0, dt); h += g.hits; A.strictEqual(g.S.y, 0, "그래도 추락은 없음"); } A.ok(h / 20 >= 2, "가만히 있으면 부딪힘 " + h / 20); }
{ const g = V.run0(0, 4); g.hp = 50; while (!g.n) V.tick(g, null, 0, dt); A.strictEqual(g.hp, 50 + V.DIFF[0].heal, "별 = 회복"); const q = g.rocks.find((r) => r.t > g.t + 2 && Math.abs(r.m) > 1.2), k = g.rocks.indexOf(q); g.rocks.forEach((r, i) => { if (i !== k) g.rock[i] = 2; }); g.took.fill(1); g.t = q.t - .4; g.S.y = q.m; const h = g.hp; for (let i = 0; i < 50; i++) V.tick(g, null, 0, dt); A.strictEqual(g.hp, h - V.DIFF[0].hit, "한 바위에 한 번만"); A.ok(g.ev.some((e) => e.k === "hit")); }
{ const c = {}; for (let i = 0; i < 20; i++) V.center(c, 57, 1, dt, 1.5); V.center(c, 69, 1, dt, 1.5); A.ok(c.t > .3, "한 장면 튐으로 처음부터 하지 않음"); }
// (12/14 사용자 '특정 난이도 이상에선 안 내고 있으면 점점 내려가게 · 고르게 유지하면 게이지 → 레이저로 운석 격파' '구현해')
{ const bare = (d) => { const g = V.run0(d, 3); g.rock.fill(2); g.took.fill(1); g.t = 4; return g; }, rest = (dif, sec) => { const g = bare(dif); for (let i = 0; i < 60; i++) V.tick(g, 7, 1, dt); const y = g.S.y; for (let i = 0; i < Math.round(sec * 60); i++) V.tick(g, null, 0, dt); return [y - g.S.y, g]; };
  A.ok(Math.abs(rest(0, 6)[0]) < .02, "쉬움 = 높이 유지"); A.ok(rest(1, 1)[0] < .05, "보통: 1초까지는 그대로"); A.ok(Math.abs(rest(1, 3)[0] - 2) < .1, "보통: 그 뒤 초당 1반음"); A.ok(Math.abs(rest(2, 2)[0] - 2.8) < .1, "어려움: 0.6초 뒤 초당 2반음");
  // (12/14 사용자 '바닥 아래로 추락하면 데미지 · 용암') 닿으면 한 번 깎이고 튕겨 오름 · 다시 부르면 바로 부른 높이로 · 쉬움에는 없음
  for (let d = 1; d < 6; d++) { const g = bare(d); while (!g.burns && g.t < 30) V.tick(g, null, 0, dt); A.strictEqual(g.hp, 100 - V.DIFF[d].lava, "용암 데미지 " + d); A.ok(g.ev.some((e) => e.k === "burn")); for (let i = 0; i < 24; i++) V.tick(g, null, 0, dt); A.strictEqual(g.burns, 1); A.ok(g.S.y > V.LAVA + 2, "튕겨 오름 " + g.S.y); for (let i = 0; i < 45; i++) V.tick(g, 4, 1, dt); A.ok(g.S.y > 3.5, "다시 부르면 부른 높이로"); for (let i = 0; i < 120; i++) V.tick(g, -9, 1, dt); A.strictEqual(g.burns, 1, "낮은 음을 불러서는 용암에 안 닿음"); }
  const g = bare(0); for (let i = 0; i < 1200; i++) V.tick(g, null, 0, dt); A.strictEqual(g.burns, 0); }
{ const hold = (f, sec) => { const g = V.run0(0, 3); g.rocks = []; for (let i = 0; i < Math.round(sec * 60); i++) V.tick(g, f(i / 60), 1, dt); return g.e; }; A.ok(hold(() => 7.9, 2) > .6 && hold(() => 7.9, 3.2) === 1, "고르게 내면 참"); A.ok(hold((t) => 7 + 1.2 * Math.sin(t * 25), 4) < .05, "흔들리면 안 참"); A.ok(hold((t) => 7.9 + (Math.round(t * 60) % 9 ? 0 : .3), 3.4) > .9, "조금 튀는 값은 봐줌");
  const g = V.run0(0, 3); for (let i = 0; i < 90; i++) V.tick(g, 7.9, 1, dt); const e = g.e; A.ok(e > 0); for (let i = 0; i < 60; i++) V.tick(g, null, 0, dt); A.strictEqual(g.e, e, "쉬어도 줄지 않음"); }
{ const run = (e) => { const g = V.run0(2, 9); while (g.t < V.DUR && g.hp > 0) { if (e != null) g.e = e; const q = g.star.find((x) => x.t > g.t - .12) || g.star[59]; V.tick(g, q.m, 1, dt); } return g; }, big = (g, k) => g.rocks.filter((q, i) => q.b && g.rock[i] === k).length; A.strictEqual(big(run(), 3), 6, "고르게 따라 부르면 큰 바위를 모두 깸"); A.ok(big(run(0), 1) >= 4, "게이지가 없으면 큰 바위에 부딪힘"); }
{ const g = V.run0(5, 3); g.rock.fill(2); g.took.fill(1); g.t = g.star[95].t + .5; for (let i = 0; i < 300; i++) V.tick(g, null, 0, dt); A.strictEqual(g.burns, 0, "마지막 별 뒤에는 안 내려감"); A.ok(src.includes('g.auto = 0; g.S.quiet = 0;') && src.includes('function micOff() { gen++; hushFan();')); }
A.ok(/rgba\(255,255,255,\$\{\.35 \+ e \* \.65\}\)/.test(src) && src.includes("ORB = 46"), "우주선 앞 에너지: 게이지만큼 밝아짐"); A.ok(src.includes("g.auto = fanfare(x, t + .95)") && src.includes("const deaf = g.auto ||") && /return 3\.05;/.test(src), "출발 음악이 나는 동안은 우주선이 스스로 낢(첫 별 4.2초 전에 끝남)");
A.ok(src.includes('if (mode === "wait" && G.performance.now() < mute) { draw(dt, false); return; }') && src.includes('sing("starGo") + (song ? 300 : 0)'), "시작 효과음이 끝난 뒤부터 첫 음을 들음"); A.ok((src.match(/hushSong\(\)/g) || []).length >= 7, "나갈 때·시작할 때 음악 끊음");
{ const B = { ...store }; store.sn_play = JSON.stringify({ star: { n: 1, stars: 9, day: "2026-12-14", best: 9 } }); A.strictEqual(V.finish(5, "2026-12-14", 2).best, 5, "난이도별 최고"); A.strictEqual(V.finish(3, "2026-12-14", 0).best, 9, "예전 기록 = 쉬움"); A.strictEqual(JSON.parse(store.sn_play).star.best, 9); Object.assign(store, B); }
// 기록: 다른 놀이 기록은 그대로 · 오늘 최고 · 첫 별 = 첫 비행 배지
store.sn_play = JSON.stringify({ quiz: { n: 3 } }); A.deepStrictEqual({ ...V.finish(0, "2026-12-13") }, { first: false, best: 0 }); A.deepStrictEqual({ ...V.finish(7, "2026-12-13") }, { first: true, best: 7 }); A.deepStrictEqual({ ...V.finish(5, "2026-12-13") }, { first: false, best: 7 }); A.strictEqual(V.finish(4, "2026-12-14").best, 4);
{ const s = JSON.parse(store.sn_play); A.deepStrictEqual([s.quiz.n, s.star.n, s.star.stars], [3, 4, 16]); const G = { window: null }; new Function("window", R("growth-badges.js"))(G); const f = (p) => G.GrowthBadges.list(G.GrowthBadges.context({ play: p })).find((b) => b.id === "fly1").got; A.ok(f(s) && !f({ star: { n: 1, stars: 0 } }) && !f({})); }
// 녹음·전송 없음 · 마이크는 끝·뒤로·화면 벗어남마다 끔 · 연습 화면 마이크는 쉬는 채
A.ok(!/MediaRecorder|fetch\(|XMLHttpRequest|sendBeacon|WebSocket/.test(src)); A.ok(src.includes("echoCancellation: false, noiseSuppression: false, autoGainControl: false"));
A.ok(/function leave\(\) \{ gl\("quit"\); hushSong\(\); micOff\(\);/.test(src) && /function done\(\) \{\s*micOff\(\);/.test(src) && src.includes('G.addEventListener("pagehide", bye)') && src.includes('d.visibilityState === "hidden"'));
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
