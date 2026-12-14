/* 보컬 드래곤 — 그림(Canvas 2D). 엔진 상태와 사건만 받아 그림. 판정·점수에는 영향 없음
   그림 소재: vdef/art/*.webp — 개발 패키지 시안에서 용·요괴·배경을 따로 떼어 다시 만든 레이어(만드는 법 scripts/vdef-art/). 여의주·광선·고리·파편·번개는 코드로 그림 */
(function (G) {
  "use strict";
  const VD = G.VDef = G.VDef || {}, { cl } = VD.math, TAU = Math.PI * 2, rnd = (a = 1, b) => b == null ? Math.random() * a : a + Math.random() * (b - a), sm = (x, a, b) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
  const PAL = {
    gold: [[0, 0, 0, 0], [.22, 92, 22, 6], [.45, 236, 96, 14], [.68, 255, 190, 70], [.86, 255, 240, 170], [1, 255, 255, 255]],
    violet: [[0, 0, 0, 0], [.22, 46, 10, 104], [.45, 168, 38, 226], [.68, 246, 110, 255], [.86, 255, 206, 255], [1, 255, 255, 255]],
    cyan: [[0, 0, 0, 0], [.22, 8, 34, 120], [.45, 22, 118, 240], [.68, 84, 218, 255], [.86, 206, 252, 255], [1, 255, 255, 255]],
    fire: [[0, 0, 0, 0], [.22, 104, 6, 4], [.45, 244, 48, 12], [.68, 255, 140, 40], [.86, 255, 226, 140], [1, 255, 255, 250]]
  };
  /* 새 용의 색·여의주 5단계(0·20·50·75·100%)는 여기 한 줄 */
  const LOOK = {
    gold: { pal: "gold", c1: "#ffb03a", c2: "#ff5fa8", c3: "#fff0b8", eye: "#ffd75a", dim: "#100626", orb: [["#8fa3c9", "#3c4a78", "#1b2447"], ["#8fd0ff", "#3d7df0", "#1c2f9a"], ["#fff0a8", "#ffb52e", "#b4560c"], ["#ffd3c0", "#ff5a7d", "#a51a6e"], ["#ffffff", "#ff9be0", "#8a3df0"]] },
    blue: { pal: "cyan", c1: "#46c8ff", c2: "#6a7cff", c3: "#dcfbff", eye: "#7fe8ff", dim: "#03102c", orb: [["#8fa3c9", "#33477a", "#16213f"], ["#9fe9ff", "#2b94e6", "#123a96"], ["#b8fff2", "#1fd0cf", "#0a5c94"], ["#d7f2ff", "#4b8dff", "#3526b8"], ["#ffffff", "#7df3ff", "#4a4dff"]] },
    red: { pal: "fire", c1: "#ff7a2c", c2: "#ff2e2e", c3: "#ffe2a0", eye: "#ffb02e", dim: "#1c0408", orb: [["#b39a9a", "#6a3434", "#2c1214"], ["#ffc08a", "#e8502a", "#7d1410"], ["#ffd98a", "#ff6a1e", "#9c1a0c"], ["#ffe9a8", "#ff4a22", "#a80d1e"], ["#ffffff", "#ffb13c", "#d4151f"]] }
  };
  VD.LOOK = LOOK;
  const SIZE = { wisp: .165, swift: .17, armored: .205, giant: .36, boss: .58 }, FACE = { wisp: [.45, .62], swift: [.43, .63], armored: [.48, .62], giant: [.5, .53], boss: [.41, .49] }, BIG = { giant: 1, boss: 1 };
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`, mixc = (a, b, t) => a.map((x, i) => mix(x, b[i], t));
  const near = (c) => "#" + c.map((v) => cl(Math.round(v / 32) * 32, 0, 255).toString(16).padStart(2, "0")).join("");
  const cv = (w, h) => { const c = G.document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

  VD.createScene = function (canvas, { base, ver, still }) {
    const X = canvas.getContext("2d", { alpha: false }), art = {}, P = [], shots = [], arcs = [], nums = [], later = [];
    let W = 900, H = 412, dpr = 1, dprNow = 1, cap = 2, q = 1, fps = [], fpsT = 0, T = 0, id = "gold", g = {}, calm = !!still, petals = [], fog = [];
    let fullT = 0, shake = 0, flash = null, roar = 0, hurt = 0, wind = 0, dim = 0, slow = 0, wob = 0, howl = 0, howlT = 0, vortex = null, beamQ = .7, beamOn = 0, orbE = 0, eyeUp = 0, zoom = 0, lastHit = null;

    /* ── 소재 ── */
    function img(n) { if (art[n]) return art[n].p; const im = new G.Image(), a = art[n] = { im, ok: false }; return a.p = new Promise((ok, no) => { im.onload = () => { a.ok = true; ok(im); }; im.onerror = () => { delete art[n]; no(new Error("그림을 못 받았어요: " + n)); }; im.src = `${base}art/${n}.webp?v=${ver}`; }); }
    const A = (n) => art[n] && art[n].ok ? art[n].im : null;
    const memo = (size, paint) => { const m = {}; return (c) => { if (m[c]) return m[c]; const s = cv(size, size), x = s.getContext("2d"); x.fillStyle = paint(x, hex(c)); x.fillRect(0, 0, size, size); return m[c] = s; }; };
    const glow = memo(64, (x, k) => { const r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "#fff"); r.addColorStop(.16, rgba(mixc(k, [255, 255, 255], .6), .95)); r.addColorStop(.42, rgba(k, .42)); r.addColorStop(1, rgba(k, 0)); return r; });
    const soft = memo(128, (x, k) => { const r = x.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, rgba(k, .9)); r.addColorStop(.3, rgba(k, .45)); r.addColorStop(.65, rgba(k, .12)); r.addColorStop(1, rgba(k, 0)); return r; });
    const hoop = memo(256, (x, k) => { const r = x.createRadialGradient(128, 128, 70, 128, 128, 127); r.addColorStop(0, rgba(k, 0)); r.addColorStop(.62, rgba(k, .16)); r.addColorStop(.83, rgba(k, .8)); r.addColorStop(.89, "#fff"); r.addColorStop(.94, rgba(k, .6)); r.addColorStop(1, rgba(k, 0)); return r; });
    function tint(im, pal, gain) {   // 밝기 그림 → 색 + 투명도(밝을수록 진함). 그냥 얹으면 색·형체가 남고, 빛 더하기로 얹으면 원래 빛 그대로
     
      const c = cv(im.width, im.height), x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height), a = d.data, K = PAL[pal || "gold"], L = new Uint8Array(768);
      for (let i = 0; i < 256; i++) { const v = i / 255; let j = 1; while (K[j][0] < v) j++; const t = (v - K[j - 1][0]) / (K[j][0] - K[j - 1][0]); for (let k = 0; k < 3; k++) L[i * 3 + k] = mix(K[j - 1][k + 1], K[j][k + 1], t); }
      for (let i = 0; i < a.length; i += 4) { let R = a[i], Q = a[i + 1], B = a[i + 2]; if (pal) { const v = Math.min(255, (R * .34 + Q * .5 + B * .16) * gain) | 0; R = L[v * 3]; Q = L[v * 3 + 1]; B = L[v * 3 + 2]; } const m = Math.max(R, Q, B, 1); a[i] = R * 255 / m; a[i + 1] = Q * 255 / m; a[i + 2] = B * 255 / m; a[i + 3] = m; } x.putImageData(d, 0, 0); const o = cv(c.width, c.height); o.getContext("2d").drawImage(c, 0, 0); return o;   // 읽기용 그림판은 매 장면 다시 올려져 느림 → 그리기용으로 옮김
    }
    const sheets = {}, bolts = {}, whites = {}; let clouds = null, dusk = null;
    const sheet = (p) => sheets[p] || (A("boom") ? (sheets[p] = tint(A("boom"), p, 1)) : null), bolt = () => bolts[id] || (A("bolt") ? (bolts[id] = tint(A("bolt"), id === "gold" ? null : LOOK[id].pal, .8)) : null);
    const white = (n) => { if (whites[n] || !A(n)) return whites[n]; const im = A(n), c = cv(im.width / 2, im.height / 2), x = c.getContext("2d"); x.drawImage(im, 0, 0, c.width, c.height); x.globalCompositeOperation = "source-atop"; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); return whites[n] = c; };
    const dark = (im) => { if (dusk) return dusk; dusk = cv(im.width, im.height); const x = dusk.getContext("2d"), r = x.createLinearGradient(0, 0, 0, im.height); x.drawImage(im, 0, 0); x.globalCompositeOperation = "source-atop"; r.addColorStop(0, "rgba(150,74,226,.78)"); r.addColorStop(1, "rgba(30,10,58,.86)"); x.fillStyle = r; x.fillRect(0, 0, im.width, im.height); return dusk; };
    function orbTex() { if (clouds || !A("orb")) return clouds; const N = 256, s = cv(N, N), x = s.getContext("2d", { willReadFrequently: true }); x.drawImage(A("orb"), 0, 0, N, N); const d = x.getImageData(0, 0, N, N).data; return clouds = [2, 1].map((ch) => { const c = cv(N, N), y = c.getContext("2d"), o = y.createImageData(N, N); for (let i = 0; i < d.length; i += 4) { o.data[i] = 255; o.data[i + 1] = 250; o.data[i + 2] = 232; o.data[i + 3] = d[i + ch]; } y.putImageData(o, 0, 0); return c; }); }

    /* ── 자리 ── */
    function layout() {
      const k = Math.min(H * .95, W * .5), s = k / 1240, x0 = -.05 * k, y0 = -.02 * k;
      g = { s, x0, y0, k, ox: x0 + 706 * s, oy: y0 + 811 * s, or: 198 * s, mx: x0 + 1040 * s, my: y0 + 575 * s, ex: x0 + 985 * s, ey: y0 + 345 * s, ground: H * .735 }; g.defX = g.ox + g.or * 1.12; g.endX = W + H * .06;
      petals = Array.from({ length: 16 }, () => ({ x: rnd(W), y: rnd(H), s: rnd(.008, .018) * H, v: rnd(.03, .08) * H, a: rnd(TAU), w: rnd(1, 2.4) }));
      fog = Array.from({ length: 7 }, (_, i) => ({ x: rnd(W), y: g.ground - rnd(-.04, .16) * H, s: rnd(.5, .95) * H, v: rnd(-.02, -.006) * H, f: i % 4, a: rnd(.05, .13) }));
    }
    function resize(w, h, d) { W = w; H = h; dpr = d || dpr; dprNow = Math.min(dpr, cap); canvas.width = Math.round(W * dprNow); canvas.height = Math.round(H * dprNow); layout(); }
    function ePos(e) { const s = SIZE[e.kind] * H, big = BIG[e.kind], x = g.defX + e.x * (g.endX - g.defX) + (big ? s * .3 : 0), hov = Math.sin(T * (e.kind === "swift" ? 4.6 : 2.2) + e.seed) * H * .012, y = g.ground - s * (big ? .4 : .42) - (e.lane + 1) * .5 * H * (big ? (e.kind === "boss" ? 0 : .12) : .4), k = sm(.22 - e.x, 0, .22); return { x, y: mix(y, g.oy - (big ? s * .12 : 0), k * .75) + hov, s }; }

    /* ── 알갱이 만들기 ── */
    const add = (o) => { if (P.length < 620 * q) P.push(Object.assign({ t: 0, vx: 0, vy: 0, g: 0, dr: 0, r: 0, vr: 0 }, o)); };
    const after = (s, f) => later.push({ t: s, f });
    function sparks(x, y, n, c, sp) { for (let i = 0; i < n * q; i++) { const a = rnd(TAU), v = sp * rnd(.35, 1.15); add({ k: "spark", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, dr: 3.4, g: H * .35, life: rnd(.28, .7), s: H * rnd(.006, .014), c }); } }
    const boom = (x, y, s, pal, dly) => add({ k: "boom", x, y, s, pal, life: rnd(.46, .6), r: rnd(TAU), t: -(dly || 0) }), ring = (x, y, s, c, life, flat, dly) => add({ k: "ring", x, y, s, c, life: life || .45, flat: flat || 1, t: -(dly || 0) });
    function smoke(x, y, n, s) { for (let i = 0; i < n * q; i++) { const a = rnd(TAU); add({ k: "smoke", x: x + Math.cos(a) * s * .18, y: y + Math.sin(a) * s * .18, vx: Math.cos(a) * s * rnd(.2, .8), vy: Math.sin(a) * s * .4 - s * .35, dr: 1.8, life: rnd(.7, 1.35), s: s * rnd(.45, .85), f: rnd(4) | 0, r: rnd(TAU), vr: rnd(-.9, .9) }); } }
    function shards(x, y, n, s) { for (let i = 0; i < n * q; i++) { const a = rnd(TAU), v = s * rnd(1.4, 4.4); add({ k: "shard", x, y, vx: Math.cos(a) * v + s * 1.2, vy: Math.sin(a) * v - s * .7, dr: 1.5, g: s * 5, life: rnd(.5, .95), s: s * rnd(.05, .13), r: rnd(TAU), vr: rnd(-14, 14), n: 3 + (rnd(3) | 0) }); } }
    const bump = (v) => { shake = Math.min(H * .05, shake + v * H * (calm ? .22 : 1)); };
    function light(c, a, life) { const m = a * (calm ? .3 : 1); if (!flash || flash.a * (1 - flash.t / flash.life) < m) flash = { c, a: m, t: 0, life }; }
    const arc = (x0, y0, x1, y1, w) => { if (arcs.length < 26) arcs.push({ x0, y0, x1, y1, w, t: 0, life: rnd(.16, .3) }); };
    function sky(x) { const y = g.ground - rnd(0, .1) * H, c = LOOK[id].c3; for (let i = 0; i < 2; i++) arcs.push({ x0: x + rnd(-.2, .2) * H, y0: -10, x1: x, y1: y, w: 4 - i * 2, t: 0, life: .22 }); ring(x, y, H * .35, c, .35, .35); sparks(x, y, 8, c, H * .7); }

    /* ── 사건 → 연출 ── */
    function killFx(e, p, n) {
      const L = LOOK[id], big = BIG[e.kind], mid = e.kind === "armored", s = p.s * (big ? 1.5 : 2.1);
      boom(p.x, p.y, s * 1.12, "violet"); add({ k: "boom", x: p.x, y: p.y, s: s * .72, pal: L.pal, life: .42, r: rnd(TAU), t: -.05, a: .6 }); ring(p.x, p.y, s * 1.25, "#ffd98a", .5); ring(p.x, p.y, s * .85, "#d56bff", .38, 1, .06);
      add({ k: "flare", x: p.x, y: p.y, s: s * 1.5, c: L.c1, life: .22 }); shards(p.x, p.y, big ? 26 : mid ? 16 : 10, p.s); sparks(p.x, p.y, big ? 34 : 14, L.c1, H * 1.25); sparks(p.x, p.y, big ? 20 : 8, "#e07bff", H * .9); smoke(p.x, p.y, big ? 9 : 4, p.s * 1.1);
      for (let i = 0; i < (big ? 12 : 4) * q; i++) add({ k: "mote", x: p.x + rnd(-.4, .4) * p.s, y: p.y + rnd(-.3, .3) * p.s, vx: rnd(-.04, .04) * H, vy: -rnd(.08, .3) * H, life: rnd(.8, 1.7), s: H * rnd(.01, .024), c: "#ffe9a8" });   // 정화된 금빛
      bump(big ? .03 : Math.min(.014, .006 + n * .0006));
      if (big) { light("#ffffff", .22, .26); slow = calm ? 0 : e.kind === "boss" ? .4 : .22; for (let i = 0; i < 4; i++) boom(p.x + rnd(-.45, .45) * p.s, p.y + rnd(-.4, .4) * p.s, p.s * rnd(.7, 1.1), i % 2 ? L.pal : "violet", .08 + i * .08); ring(p.x, p.y, p.s * 3.6, L.c1, .7, .42, .05); ring(p.x, p.y, p.s * 2.6, "#ffffff", .5, 1, .1); }
      if (id === "blue" && lastHit && T - lastHit.t < .5) arc(lastHit.x, lastHit.y, p.x, p.y, 2); lastHit = { x: p.x, y: p.y, t: T };
    }
    function fire(ev) {   // 폭·길이·겹·흔들림이 충전 단계에 비례
      const L = LOOK[id], C = VD.config, K = C.tune.attack;
      if (ev.kind === "pulse") { shots.push({ t: 0, wind: 0, start: K.pulseDelay, travel: K.pulseTravel, end: C.red.pulseRange, h: H * (ev.n === 1 ? .2 : .27), y: 0, rib: 2, tier: 0 }); roar = Math.max(roar, .22); return; }
      const t = ev.tier, end = C.attack.tiers[t].range, N = Math.round((16 + t * 12) * q); wind = 1; dim = .45 + t * .12; eyeUp = 1.6; zoom = calm ? 0 : .03 + t * .014; roar = 1.25; howl = 1; howlT = 0;   // 포효: 머리를 내밀고, 입에서 소리 물결이 퍼지고, 화면이 떨림
     
      for (let i = 0; i < N; i++) { const a = rnd(TAU), r = H * rnd(.2, .5); add({ k: "suck", x: g.ox + Math.cos(a) * r, y: g.oy + Math.sin(a) * r, life: rnd(.08, .15), s: H * rnd(.008, .02), c: i % 3 ? L.c1 : L.c3 }); }
      after(K.windup, () => { light(L.c3, .24 + t * .05, .2 + t * .04); bump(.028 + t * .012); for (let i = 0; i < (18 + t * 8) * q; i++) add({ k: "smoke", x: rnd(g.ox, W), y: g.ground + rnd(-.02, .03) * H, vx: rnd(.1, .6) * H, vy: -rnd(.05, .3) * H, dr: 1.4, life: rnd(.6, 1.2), s: H * rnd(.1, .2), f: rnd(4) | 0, r: rnd(TAU), vr: rnd(-1, 1) }); ring(g.ox, g.oy, H * (.6 + t * .3), L.c1, .5); ring(g.ox, g.oy, H * (.4 + t * .22), "#ffffff", .34, 1, .03); if (t > 0) ring(g.mx, g.oy, H * (.7 + t * .25), L.c2, .5, .32, .05); boom(g.ox, g.oy, H * (.5 + t * .12), L.pal); sparks(g.ox, g.oy, 24 + t * 14, L.c1, H * 1.5); add({ k: "flare", x: g.ox, y: g.oy, s: H * (.9 + t * .35), c: L.c1, life: .34 }); });
      if (ev.kind === "blue") { const M = C.attack.tiers[t].blueHits; for (let i = 0; i < M; i++) shots.push({ helix: i / M * TAU, t: 0, wind: K.windup, start: K.startDelay + i * K.blueGap, travel: K.travel * .8, end, h: H * (.15 + t * .035), y: 0, rib: 1, tier: t }); if (t === 3) vortex = { t: 0, life: 1.35 }; }
      else { const z = [.3, .44, .6, .86][t], b = { t: 0, wind: K.windup, travel: K.travel, end, tier: t }; shots.push(Object.assign({ start: K.startDelay, h: H * z, y: 0, rib: 3 + t, main: true }, b)); if (t >= 2) [-1, 1].forEach((d) => shots.push(Object.assign({ start: K.startDelay + .05, h: H * z * .5, y: d * H * .2, rib: 2 }, b))); }
      for (let i = 0; i < [2, 4, 7, 12][t]; i++) after(K.startDelay + i * .07, () => sky(rnd(g.defX + H * .1, W * .98)));
    }
    function on(ev) {
      const L = LOOK[id];
      if (ev.type === "hit") { const p = ePos(ev.e); if (ev.kill) killFx(ev.e, p, ev.n);
        else if (ev.beam) { sparks(p.x - p.s * .25, p.y, 4, L.c1, H * .6); if (rnd() < .3) add({ k: "boom", x: p.x - p.s * .2, y: p.y + rnd(-.2, .2) * p.s, s: p.s * .5, pal: L.pal, life: .4, r: rnd(TAU), a: .6 }); }
        else { boom(p.x - p.s * .15, p.y, p.s * .9, L.pal); ring(p.x, p.y, p.s * .9, L.c1, .3); sparks(p.x, p.y, 10, L.c3, H * .9); bump(.006); if (id === "blue") arc(p.x - p.s * .8, p.y - p.s * .4, p.x, p.y, 2); if (ev.last) nums.push({ x: p.x, y: p.y - p.s * .45, t: 0, v: Math.round(ev.sum) }); }
        ev.e.knock = .16; }
      else if (ev.type === "contact") { const p = ePos(ev.e); hurt = 1; bump(.035); light("#ff2a4a", .3, .35); boom(g.defX, p.y, p.s * 1.3, "violet"); ring(g.defX, p.y, p.s * 1.8, "#ff5a78", .45); sparks(g.defX, p.y, 18, "#ff6a8a", H * .9); smoke(g.defX, p.y, 5, p.s); }
      else if (ev.type === "fire") fire(ev);
      else if (ev.type === "beam") { if (ev.on) { bump(.03); light(L.c1, .35, .3); ring(g.ox, g.oy, H * .7, L.c1, .5); } else roar = .3; }
      else if (ev.type === "pulse") { ring(g.ox, g.oy, H * (.28 + ev.n * .08), L.c1, .4); sparks(g.ox, g.oy, 10 + ev.n * 5, L.c1, H * .7); eyeUp = 1; if (ev.n === 3) { light(L.c1, .25, .3); bump(.012); ring(g.ox, g.oy, H * .75, "#ffe2a0", .6); } }
      else if (ev.type === "weak") { wob = 1; for (let i = 0; i < 5; i++) add({ k: "mote", x: g.ox + rnd(-.5, .5) * g.or, y: g.oy, vx: rnd(-.1, .1) * H, vy: -rnd(.05, .2) * H, life: .6, s: H * .012, c: "#9fb4dd" }); }
      else if (ev.type === "full") {   // (12/14 사용자 '100% 다 차면 이펙트가 지금보다 컸으면') 폭발 + 번개 + 여러 겹 고리 + 화면 울림
        light("#ffffff", .5, .45); bump(.05); if (!calm) zoom = .07; eyeUp = 2.5; boom(g.ox, g.oy, H * 1.15, L.pal); add({ k: "flare", x: g.ox, y: g.oy, s: H * 1.7, c: L.c1, life: .6 });
        [[1.9, "#ffffff", .8, 0], [1.5, L.c1, .75, .07], [1.15, L.c2, .7, .15], [2.3, L.c3, .95, .24]].forEach(([s, c, l, w]) => ring(g.ox, g.oy, H * s, c, l, 1, w)); sparks(g.ox, g.oy, calm ? 40 : 110, L.c3, H * 1.7); sparks(g.ox, g.oy, calm ? 20 : 60, L.c1, H * 1.1);
        for (let i = 0; i < (calm ? 3 : 9); i++) { const a = i / 9 * TAU + rnd(.4); after(i * .04, () => arc(g.ox, g.oy, g.ox + Math.cos(a) * H * rnd(.5, .85), g.oy + Math.sin(a) * H * rnd(.4, .7), 3)); } after(.28, () => { light(L.c1, .3, .35); bump(.03); boom(g.ox, g.oy, H * .8, L.pal); }); }
      else if (ev.type === "won") for (let i = 0; i < 9; i++) after(i * .21, () => { const x = rnd(g.defX, W), y = rnd(.12, .55) * H; boom(x, y, H * rnd(.3, .5), i % 2 ? L.pal : "violet"); ring(x, y, H * .5, L.c1, .6); sparks(x, y, 26, i % 2 ? L.c1 : "#ffa6ea", H * .9); });
    }

    /* ── 그리기 ── */
    const spr = (im, x, y, w, h, a) => { if (a != null) X.globalAlpha = cl(a, 0, 1); X.drawImage(im, x - w / 2, y - h / 2, w, h); };
    function cell(sh, f, x, y, s, rot, a) { f = cl(f | 0, 0, 24); const z = sh.width / 5, sx = f % 5 * z, sy = (f / 5 | 0) * z; X.globalAlpha = cl(a, 0, 1); if (!rot) { X.drawImage(sh, sx, sy, z, z, x - s / 2, y - s / 2, s, s); return; } X.save(); X.translate(x, y); X.rotate(rot); X.drawImage(sh, sx, sy, z, z, -s / 2, -s / 2, s, s); X.restore(); }
    function ribbon(hx, hy, len, amp, w, ph, c, al, freq) {
      const N = 18; X.lineCap = "round";
      for (let pass = 0; pass < 2; pass++) { let px = hx, py = hy; X.strokeStyle = pass ? "#fff3d0" : c; for (let i = 1; i <= N; i++) { const u = i / N, x = hx - len * u, y = hy + Math.sin(u * freq - T * 15 + ph) * amp * (.15 + u); if (x < g.ox - H * .05) break; X.globalAlpha = cl(al * (1 - u) * (pass ? .95 : .3), 0, 1); X.lineWidth = Math.max(.6, w * (1 - u * .8) * (pass ? .22 : 1.3)); X.beginPath(); X.moveTo(px, py); X.lineTo(x, y); X.stroke(); px = x; py = y; } }
    }
    function zap(a) { const n = 9, L = LOOK[id], j = Math.hypot(a.x1 - a.x0, a.y1 - a.y0) * .09, pt = []; for (let i = 0; i <= n; i++) { const u = i / n, k = i && i < n ? 1 : 0; pt.push([mix(a.x0, a.x1, u) + rnd(-j, j) * k, mix(a.y0, a.y1, u) + rnd(-j, j) * k]); } const al = 1 - a.t / a.life; [[a.w * 4, L.c1, .28], [a.w * 1.5, L.c3, .7], [a.w * .6, "#ffffff", 1]].forEach(([w, c, o]) => { X.globalAlpha = al * o; X.strokeStyle = c; X.lineWidth = w * H / 412; X.beginPath(); pt.forEach((p, i) => i ? X.lineTo(p[0], p[1]) : X.moveTo(p[0], p[1])); X.stroke(); }); }
    function rays(x, y, z, c) { X.save(); X.translate(x, y); X.rotate(T * .35); X.fillStyle = c; for (let i = 0; i < 12; i++) { X.rotate(TAU / 12); X.globalAlpha = .1 + .07 * Math.sin(T * 6 + i * 2); X.beginPath(); X.moveTo(0, 0); X.lineTo(z, -z * .05); X.lineTo(z, z * .05); X.fill(); } X.restore(); }
    const OB = cv(256, 256), O = OB.getContext("2d");
    function orb(x, y, r, E, crack) {   // 단계 색 + 안에서 도는 구름 + 음영 + 테두리 빛 + 하이라이트
      const L = LOOK[id], S = L.orb, e = E / 100, f = E < 20 ? [0, 1, E / 20 * .6] : E < 50 ? [1, 2, sm(E, 42, 50) * .9] : E < 75 ? [2, 3, sm(E, 66, 75) * .9] : E < 100 ? [3, 4, sm(E, 88, 100) * .7] : [4, 4, 0], c = [0, 1, 2].map((i) => mixc(hex(S[f[0]][i]), hex(S[f[1]][i]), f[2])), N = 256, R = 124;
      const rad = (x0, y0, a, x1, y1, b, st) => { const z = O.createRadialGradient(x0, y0, a, x1, y1, b); st.forEach(([p, k]) => z.addColorStop(p, k)); O.fillStyle = z; O.fillRect(0, 0, N, N); };
      O.globalCompositeOperation = "source-over"; O.globalAlpha = 1; O.clearRect(0, 0, N, N); O.save(); O.beginPath(); O.arc(128, 128, R, 0, TAU); O.clip();
      rad(150, 92, 6, 128, 128, R * 1.05, [[0, rgba(c[0], 1)], [.42, rgba(c[1], 1)], [1, rgba(c[2], 1)]]);
      if (E >= 60) rad(168, 120, 4, 168, 120, 70, [[0, rgba(id === "red" ? [255, 220, 90] : [110, 96, 255], .75 * sm(E, 60, 90))], [1, "rgba(90,80,255,0)"]]);
      const tx = orbTex(); if (tx) { O.globalCompositeOperation = E > 45 ? "lighter" : "source-over"; tx.forEach((t, i) => { const sp = (i ? -9 : 15) * (1 + e * 1.4), ox = ((T * sp) % N + N) % N, oy = (Math.sin(T * .3 + i * 2) * 18 + N) % N; O.globalAlpha = (i ? .42 : .62) * (.35 + e * .6); for (const dx of [0, -N]) for (const dy of [0, -N]) O.drawImage(t, ox + dx, oy + dy); }); O.globalAlpha = 1; }
      O.globalCompositeOperation = "source-over"; rad(140, 108, R * .45, 128, 128, R, [[0, "rgba(0,0,0,0)"], [.8, rgba(mixc(c[2], [0, 0, 0], .35), .28)], [1, rgba(mixc(c[2], [0, 0, 0], .3), .7)]]);
      O.globalCompositeOperation = "lighter"; rad(128, 128, R * .8, 128, 128, R, [[0, "rgba(255,255,255,0)"], [1, rgba(mixc(c[0], [255, 255, 255], .4), .35 + e * .6)]]);
      O.save(); O.translate(150, 52); O.rotate(.35); O.scale(1, .5); { const z = O.createRadialGradient(0, 0, 0, 0, 0, 46); z.addColorStop(0, `rgba(255,255,255,${.55 + e * .4})`); z.addColorStop(1, "rgba(255,255,255,0)"); O.fillStyle = z; O.fillRect(-50, -50, 100, 100); } O.restore();
      if (crack > .02) { O.globalCompositeOperation = "source-over"; O.strokeStyle = `rgba(20,12,40,${crack * .8})`; O.lineWidth = 3; for (let k = 0; k < 4; k++) { let a = k * 1.7 + .5, px = 128 + Math.cos(a) * 20, py = 128 + Math.sin(a) * 20; O.beginPath(); O.moveTo(px, py); for (let i = 0; i < 4; i++) { a += Math.sin(k * 7 + i * 3) * .7; px += Math.cos(a) * 28; py += Math.sin(a) * 28; O.lineTo(px, py); } O.stroke(); } }
      O.restore();
      X.globalCompositeOperation = "lighter"; const pu = 1 + Math.sin(T * 5) * .04; spr(soft(near(c[1])), x, y, r * 5.2 * pu, r * 5.2 * pu, (.3 + e * .65) * (1 - crack * .6)); spr(soft(L.c1), x, y, r * (3.2 + e * 1.6), r * (3.2 + e * 1.6), .2 + e * .7);
      const sh = sheet(L.pal); if (sh && E > 30) { const n = E >= 100 ? 11 : E >= 75 ? 8 : 5; for (let i = 0; i < n; i++) { const a = i / n * TAU + T * .7, ph = (T * 1.5 + i * .37) % 1, rr = r * (.92 + ph * .34); cell(sh, 5 + ph * 12, x + Math.cos(a) * rr, y + Math.sin(a) * rr - ph * r * .3, r * (.75 + e * .5) * (1 - ph * .3), a, (1 - ph) * (.2 + e * .4)); } }
      X.globalCompositeOperation = "source-over"; X.globalAlpha = 1; X.drawImage(OB, x - r * 1.03, y - r * 1.03, r * 2.06, r * 2.06);
      X.globalCompositeOperation = "lighter"; spr(hoop(E >= 100 ? "#ffffff" : L.c1), x, y, r * 2.34, r * 2.34, .12 + e * .5);
      if (id === "blue" && E > 5) { const n = 1 + Math.floor(e * 4.2); X.strokeStyle = L.c3; for (let i = 0; i < n; i++) { X.globalAlpha = .25 + e * .5; X.lineWidth = Math.max(1, r * .035); X.beginPath(); X.ellipse(x, y, r * (1.22 + i * .13), r * (.34 + i * .07), -.5 + i * .55 + Math.sin(T + i) * .1, T * (3 + i * .5), T * (3 + i * .5) + 4.2); X.stroke(); } if (E > 60 && rnd() < .12) arc(x + rnd(-1, 1) * r, y - r, x + rnd(-1.6, 1.6) * r, y + r * rnd(-1.6, 1), 1.2); }
      if (id === "red") for (let i = 0; i < 3; i++) { const lit = E >= (i + 1) * 33 - 1, a = -2.2 + i * .62, px = x + Math.cos(a) * g.or * 1.75, py = y + Math.sin(a) * g.or * 1.75, z = H * (lit ? .07 : .03); spr(glow(lit ? "#ff7a2c" : "#8a6a6a"), px, py, z * 1.5, z * 1.5, lit ? 1 : .4); if (lit && sh) cell(sh, 6 + (T * 14 + i * 5) % 8, px, py - z * .2, z * 2.2, 0, .9); }
      if (E >= 99.5) { rays(x, y, r * (5.6 + Math.sin(T * 7) * .6), L.c3); spr(soft(L.c1), x, y, r * 6.4, r * 6.4, .5 + Math.sin(T * 9) * .14); }
      X.globalAlpha = 1; X.globalCompositeOperation = "source-over";
    }
    function dragon(im, al) { const s = g.s, amp = H * .011, N = 22, sh = im.height / N, hw = calm ? howl * .3 : howl, hx = hurt * Math.sin(T * 60) * H * .008 - wind * H * .03 + hw * H * .045 + hw * Math.sin(T * 95) * H * .006; X.globalAlpha = al; for (let i = 0; i < N; i++) { const y = i * sh, k = cl(1 - y / 811, 0, 1), dx = Math.sin(T * 1.25 + k * 2.2) * amp * k + hx * k, dy = Math.sin(T * 1.25 + .6) * amp * .45 * k, hh = Math.min(sh + 1.5, im.height - y); X.drawImage(im, 0, y, im.width, hh, g.x0 + dx, g.y0 + y * s + dy, im.width * s, hh * s + .6); } X.globalAlpha = 1; }   // 갈기·뿔 쪽일수록 크게 흔들려 숨 쉬는 느낌
    function enemy(e) {
      const im = A("e_" + e.kind); if (!im) return; const p = ePos(e), kn = e.knock > 0 ? e.knock * H * .12 : 0, b = 1 + Math.sin(T * 5 + e.seed) * .025, h = p.s * b, w = p.s * im.width / im.height / b, x = p.x + kn, y = p.y, a = sm(1.06 - e.x, 0, .08), [fx, fy] = FACE[e.kind], cool = e.kind === "armored";
      if (rnd() < (e.kind === "boss" ? .5 : e.kind === "swift" ? .3 : .1) * q) add({ k: "smoke", x: x + w * rnd(.1, .45), y: y + h * rnd(-.2, .35), vx: H * rnd(.04, .16), vy: -H * rnd(0, .05), dr: 1, life: rnd(.6, 1.1), s: p.s * rnd(.3, .55), f: rnd(4) | 0, r: rnd(TAU), vr: rnd(-.6, .6), back: true });
      if (e.warp > 0) {   // 순간이동: 있던 자리에서 잔상이 이어지고 도착한 곳이 번쩍
        const u = cl(e.warp / .5, 0, 1); X.globalCompositeOperation = "lighter"; for (let i = 0; i < 5; i++) { const o = ePos(Object.assign({}, e, { x: e.from + (e.x - e.from) * i / 5 })); spr(im, o.x, o.y, w, h, u * (.12 + i * .09)); } spr(soft("#d9a8ff"), x, y, p.s * (1.4 + 2.2 * (1 - u)), p.s * (1.4 + 2.2 * (1 - u)), u * .9);
      }
      X.globalCompositeOperation = "lighter"; spr(soft(cool ? "#4a5cff" : "#a02cff"), x, y, p.s * 1.9, p.s * 1.7, .34 * a); X.globalCompositeOperation = "source-over"; spr(im, x, y, w, h, a); if (e.hurt > 0 && white("e_" + e.kind)) spr(white("e_" + e.kind), x, y, w, h, e.hurt * 2.6 * a);
      X.globalCompositeOperation = "lighter"; spr(soft(cool ? "#6a86ff" : "#ff3ca8"), x + (fx - .5) * w, y + (fy - .5) * h, p.s * .5, p.s * .3, (.55 + .25 * Math.sin(T * 3 + e.seed)) * a);
      if (e.kind === "swift") { X.strokeStyle = "#b98cff"; X.lineWidth = H * .004; X.globalAlpha = .3 * a; for (let i = 0; i < 3; i++) { const yy = y + (i - 1) * p.s * .22; X.beginPath(); X.moveTo(x + w * .4, yy); X.lineTo(x + w * .4 + p.s * (.6 + .3 * Math.sin(T * 9 + i)), yy - 3); X.stroke(); } }
      X.globalCompositeOperation = "source-over"; if (e.hp < e.max || e.kind === "boss") { const bw = Math.max(H * .09, p.s * .62), bh = Math.max(3.5, H * .012), bx = x - bw / 2 - w * .05, by = y - h * .55 - bh, v = bw * e.hp / e.max; X.globalAlpha = a; X.fillStyle = "#14091f"; X.fillRect(bx - 1.5, by - 1.5, bw + 3, bh + 3); X.fillStyle = "#4a1a3c"; X.fillRect(bx, by, bw, bh); X.fillStyle = "#ff6a8c"; X.fillRect(bx, by, v, bh); X.fillStyle = "rgba(255,255,255,.4)"; X.fillRect(bx, by, v, bh * .4); }
      X.globalAlpha = 1; if (e.knock > 0) e.knock -= .016;
    }
    function drawBeam() {   // 적룡 브레스: 기준음색 유지도에 따라 폭이 달라짐
      const L = LOOK[id], sh = sheet(L.pal); if (!sh) return; const x0 = g.mx - H * .03, y0 = g.my, y1 = g.ground - H * .13, len = W * 1.06 - x0, wd = H * (.075 + .1 * beamQ) * beamOn, at = (u) => [x0 + len * u, mix(y0, y1, sm(u, 0, .5)) + Math.sin(u * 9 - T * 11) * wd * .12];
      X.globalCompositeOperation = "source-over"; for (let i = 0; i < 26; i++) { const u = (i / 26 + T * .95) % 1, p = at(u), s = wd * (1.5 + u * 2.6) * (1 + .2 * Math.sin(i * 5 + T * 20)); cell(sh, 10 + (i * 7 + T * 24) % 8, p[0], p[1] + Math.sin(i * 2.4) * wd * .34, s * 1.35, i * 1.3, .85 * beamOn); }
      const b = bolt(); if (b) { const bw = b.width * .74, h = wd * 3.1, w = h * bw / b.height; for (let k = 0; k < 6; k++) { const u = (k / 6 + T * 1.5) % 1, p = at(u), q2 = at(Math.min(1, u + .04)); X.save(); X.translate(p[0], p[1]); X.rotate(Math.atan2(q2[1] - p[1], q2[0] - p[0] + .01)); X.globalAlpha = Math.sin(Math.PI * Math.min(1, u * 1.15 + .08)) * .95 * beamOn; X.drawImage(b, 0, 0, bw, b.height, -w * .5, -h * .5, w, h); X.restore(); } }   // 흐르는 불꽃 결
      X.globalCompositeOperation = "lighter"; X.lineCap = X.lineJoin = "round"; for (let k = 0; k < 4; k++) for (const [c, w, a] of [[L.c1, .2, .22], ["#fff0bc", .055, .8]]) { X.strokeStyle = c; X.globalAlpha = a * beamOn; X.lineWidth = wd * w; X.beginPath(); for (let i = 0; i <= 30; i++) { const u = i / 30, p = at(u), y = p[1] + Math.sin(u * (13 + k * 3) - T * (17 + k * 2) + k * 1.7) * wd * .34 * sm(u, 0, .25); i ? X.lineTo(p[0], y) : X.moveTo(p[0], y); } X.stroke(); }
      spr(soft(L.c1), x0, y0, H * .5, H * .5, .6 * beamOn); if (rnd() < .6) { const p = at(rnd()); sparks(p[0], p[1], 2, L.c3, H * .5); }
    }
    function shot(s) {   // 빛의 용: 여의주에서 나와 방어선을 지나는 때가 엔진의 명중 시각과 같음
      const L = LOOK[id], b = bolt(); if (!b || s.t < s.wind) return; const t1 = s.start + s.travel * s.end, pre = cl((s.t - s.wind) / Math.max(.01, s.start - s.wind), 0, 1), u = cl((s.t - s.start) / s.travel, 0, s.end + .12), fade = 1 - sm(s.t, t1, t1 + .22); if (fade <= 0) return;
      const hx = s.t < s.start ? mix(g.ox, g.defX, pre) : g.defX + u * (g.endX - g.defX), k = sm((hx - g.ox) / (W * .34), 0, 1), hel = s.helix != null ? Math.sin(s.t * 19 + s.helix) * H * .13 * k : 0, hy = mix(g.oy, g.ground - H * .16, k) + s.y * k + hel, h = s.h * (.35 + .65 * sm(s.t, s.wind, s.start + .06)), w = h * b.width / b.height, len = Math.min(hx - g.ox, w * 1.5 + H * .2);
      X.globalCompositeOperation = "lighter"; X.lineCap = "round";
      if (s.main || (s.tier > 1 && s.helix == null)) for (const [c, m, a] of [[L.c2, 1.9, .16], [L.c1, 1, .24], [L.c3, .26, .5]]) { const z = X.createLinearGradient(g.ox, 0, hx + 1, 0), r = hex(c); z.addColorStop(0, rgba(r, .1)); z.addColorStop(.7, rgba(r, .7)); z.addColorStop(1, rgba(r, 1)); X.globalAlpha = a * fade; X.strokeStyle = z; X.lineWidth = h * (.2 + s.tier * .05) * m; X.beginPath(); X.moveTo(g.ox, g.oy); X.quadraticCurveTo(mix(g.ox, hx, .4), mix(g.oy, hy, .85), hx - h * .3, hy); X.stroke(); }
      for (let i = 0; i < s.rib; i++) ribbon(hx - h * .3, hy, len * 1.25, h * (.28 + i * .07), h * .085, i * 2.1 + (s.helix || 0), i % 2 ? L.c2 : L.c1, .85 * fade, 6 + i * 2);
      spr(soft(L.c1), hx - h * .2, hy, h * 2.4, h * 1.6, (s.main ? .42 : .2) * fade);
      for (let i = 3; i >= 0; i--) { const x = hx - i * h * .16; if (x < g.ox - h * .4) continue; const sq = 1 + Math.sin(s.t * 40 + i) * .03; X.save(); X.translate(x, hy); X.rotate(Math.atan2(hel * .3, H)); X.globalCompositeOperation = i ? "lighter" : "source-over"; X.globalAlpha = fade * (i ? .2 - i * .045 : 1); X.drawImage(b, -w * .93, -h * .52 * sq, w, h * sq); X.restore(); }
      if (s.t < t1) { sparks(hx - h * .3, hy, s.main ? 4 : 1, L.c1, H * .5); if (s.main && rnd() < .4) add({ k: "boom", x: hx - h * rnd(.5, 1.5), y: hy + rnd(-.34, .34) * h, s: h * rnd(.3, .55), pal: L.pal, life: .4, r: rnd(TAU), a: .42 }); }
    }
    function swirl(dt) {   // 창해회오리
      const L = LOOK[id]; vortex.t += dt; const v = vortex.t / vortex.life, vx = mix(g.defX, W, .55), vy = H * .42, a = sm(v, .12, .3) * (1 - sm(v, .72, 1)), R = H * (.2 + .62 * sm(v, .1, .7)); X.globalCompositeOperation = "lighter"; spr(soft("#2a8cff"), vx, vy, R * 3.2, R * 2.2, .75 * a);
      for (let i = 0; i < 7; i++) { X.strokeStyle = i % 2 ? L.c1 : L.c3; X.globalAlpha = a * .6; X.lineWidth = H * .008; X.beginPath(); for (let k = 0; k <= 26; k++) { const u = k / 26, n = i / 7 * TAU + u * 5.2 - T * 9, rr = R * Math.pow(u, .7), x = vx + Math.cos(n) * rr * 1.35, y = vy + Math.sin(n) * rr * .62; k ? X.lineTo(x, y) : X.moveTo(x, y); } X.stroke(); }
      if (rnd() < .5) arc(vx, vy, vx + rnd(-1, 1) * R * 1.3, vy + rnd(-1, 1) * R * .8, 2); X.globalCompositeOperation = "source-over"; X.globalAlpha = 1; if (v >= 1) vortex = null;
    }
    function particles(dt, back) {
      for (let i = P.length; i--;) {
        const p = P[i]; if (!!p.back !== back) continue; p.t += dt; if (p.t < 0) continue; if (p.t >= p.life) { P[i] = P[P.length - 1]; P.pop(); continue; }
        const u = p.t / p.life; if (p.dr) { const d = Math.exp(-p.dr * dt); p.vx *= d; p.vy *= d; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; X.globalCompositeOperation = p.k === "smoke" || p.k === "shard" || p.k === "boom" ? "source-over" : "lighter";
        if (p.k === "boom") { const sh = sheet(p.pal); if (sh) { { cell(sh, u * 25, p.x, p.y, p.s * (1 + u * .2), p.r, p.a || 1); if (u < .35) { X.globalCompositeOperation = "lighter"; cell(sh, u * 25, p.x, p.y, p.s, p.r, (p.a || 1) * .28); } } } }
        else if (p.k === "ring") { const z = p.s * (.12 + .88 * (1 - Math.pow(1 - u, 3))); spr(hoop(p.c), p.x, p.y, z, z * p.flat, (1 - u) * .95); }
        else if (p.k === "flare") { const a = 1 - u; spr(glow(p.c), p.x, p.y, p.s * .7 * a, p.s * .7 * a, a); spr(glow(p.c), p.x, p.y, p.s * 1.7, p.s * .07 * a, a); spr(glow(p.c), p.x, p.y, p.s * .05 * a, p.s * 1.1, a * .8); }
        else if (p.k === "spark") { const l = p.s * 1.6 + Math.hypot(p.vx, p.vy) * .045; X.save(); X.translate(p.x, p.y); X.rotate(Math.atan2(p.vy, p.vx)); X.globalAlpha = 1 - u * u; X.drawImage(glow(p.c), -l, -p.s * .75, l * 1.5, p.s * 1.5); X.restore(); }
        else if (p.k === "mote") spr(glow(p.c), p.x + Math.sin(p.t * 6 + p.s) * 2, p.y, p.s, p.s, Math.sin(u * Math.PI));
        else if (p.k === "suck") { const k = u * u; spr(glow(p.c), mix(p.x, g.ox, k), mix(p.y, g.oy, k), p.s * (2 - u), p.s * (2 - u), .3 + u * .7); }
        else if (p.k === "smoke") { const im = A("smoke"); if (!im) continue; const z = im.height, s = p.s * (.6 + u * .9); X.save(); X.translate(p.x, p.y); X.rotate(p.r); X.globalAlpha = Math.sin(Math.min(1, u * 3) * Math.PI / 2) * (1 - u) * .55; X.drawImage(dark(im), p.f * z, 0, z, z, -s / 2, -s / 2, s, s); X.restore(); }
        else { X.save(); X.translate(p.x, p.y); X.rotate(p.r); X.globalAlpha = 1 - u * u; X.beginPath(); for (let k = 0; k < p.n; k++) { const a = k / p.n * TAU, r = p.s * (k % 2 ? .55 : 1.1); X.lineTo(Math.cos(a) * r, Math.sin(a) * r * .7); } X.closePath(); X.fillStyle = "#170a26"; X.fill(); X.strokeStyle = "#e468ff"; X.lineWidth = Math.max(.8, p.s * .16); X.stroke(); X.restore(); }
      }
      X.globalAlpha = 1; X.globalCompositeOperation = "source-over";
    }
    const wrap = (x, w) => ((x % w) + w) % w, prune = (a, f) => { for (let i = a.length; i--;) if (f(a[i])) a.splice(i, 1); };

    /* st = { eng|null, E, beam, quality, unstable 0~1, charging } */
    function frame(dt, st) {
      fps.push(dt); fpsT += dt; if (fps.length > 5 && fpsT > .8) { const m = fpsT / fps.length; fps = []; fpsT = 0; if (m > .0235 && (q > .5 || dprNow > 1)) { const f = m > .045 ? .6 : .85; q = Math.max(.4, q * f); cap = Math.max(1, dprNow * f); resize(W, H); } }   // 느린 폰: 해상도·알갱이를 줄임
      const vd = dt * (slow > 0 ? .35 : 1), L = LOOK[id], eng = st.eng; if (slow > 0) slow -= dt; T += vd;   // 느린 화면은 그림에만 — 엔진·소리 분석 시계와 무관
      later.forEach((x) => { x.t -= dt; if (x.t <= 0) x.f(); }); prune(later, (x) => x.t <= 0);
      orbE += (st.E - orbE) * (st.E < orbE - 40 ? 1 : 1 - Math.exp(-dt * 14)); shake *= Math.exp(-dt * 7.5); zoom *= Math.exp(-dt * 3); hurt = Math.max(0, hurt - dt * 2.6); wind = Math.max(0, wind - dt * 5); dim = Math.max(0, dim - dt * .7); wob = Math.max(0, wob - dt * 3); eyeUp = Math.max(0, eyeUp - dt); roar = st.beam ? .2 : Math.max(0, roar - dt); beamOn = st.beam ? Math.min(1, beamOn + dt * 7) : Math.max(0, beamOn - dt * 5); beamQ += ((st.quality == null ? .7 : st.quality / 100) - beamQ) * .1;
      X.setTransform(dprNow, 0, 0, dprNow, 0, 0); X.globalCompositeOperation = "source-over"; X.globalAlpha = 1; X.save(); X.translate(rnd(-1, 1) * shake, rnd(-1, 1) * shake * .7); if (zoom > .0005) { X.translate(g.ox, g.oy); X.scale(1 + zoom, 1 + zoom); X.translate(-g.ox, -g.oy); }
      const bg = A("bg"); if (bg) { const r = bg.width / bg.height, h = Math.max(H * 1.03, W * 1.02 / r), w = h * r; X.drawImage(bg, W * 1.01 - w + Math.sin(T * .05) * H * .012, -H * .012, w, h); } else { X.fillStyle = "#15183a"; X.fillRect(-20, -20, W + 40, H + 40); }
      const sk = A("smoke"); if (sk) { const z = sk.height; X.globalCompositeOperation = "lighter"; fog.forEach((f) => { f.x = wrap(f.x + f.v * vd + f.s, W + f.s * 2) - f.s; X.globalAlpha = f.a; X.drawImage(sk, f.f * z, 0, z, z, f.x - f.s, f.y - f.s * .3, f.s * 2, f.s * .6); }); X.globalCompositeOperation = "source-over"; }
      if (dim > 0) { X.globalAlpha = Math.min(.62, dim); X.fillStyle = L.dim; X.fillRect(-30, -30, W + 60, H + 60); X.globalAlpha = 1; } if (vortex) swirl(vd);
      particles(vd, true); if (eng) eng.S.enemies.filter((e) => e.hp > 0).sort((a, b) => SIZE[b.kind] - SIZE[a.kind] || b.x - a.x).forEach(enemy);
      /* 용 */
      const ia = A(id + "_a"), ib = A(id + "_b"), rk = ib ? sm(roar, 0, .16) : 0; X.globalCompositeOperation = "lighter"; spr(soft(L.c1), g.ox + g.or, g.oy - g.or, H * 1.25, H * 1.1, .12 + orbE / 100 * .25); X.globalCompositeOperation = "source-over"; if (ia && rk < 1) dragon(ia, 1); if (rk > 0) dragon(ib, rk);
      X.globalCompositeOperation = "lighter"; if (hurt > 0) spr(soft("#ff2a4a"), g.ox, g.oy - H * .12, H * 1.3, H * 1.2, hurt * .5); spr(soft(L.eye), g.ex, g.ey, H * .2, H * .13, .35 + .15 * Math.sin(T * 2) + eyeUp * .9 + rk * .6); if (eyeUp > 0 || rk > .2) spr(glow("#ffffff"), g.ex, g.ey, H * .32, H * .016, Math.min(.9, eyeUp + rk * .5)); if (rk > 0) spr(soft(L.c1), g.mx, g.my, H * .6, H * .45, rk * .55); X.globalCompositeOperation = "source-over"; X.globalAlpha = 1;
      /* 여의주 → 그 앞의 발톱 */
      const full = orbE > 99.5; if (full && !st.beam) { fullT -= dt; if (fullT <= 0) { fullT = calm ? .7 : .3; ring(g.ox, g.oy, H * .75, L.c3, .5); sparks(g.ox, g.oy, calm ? 6 : 14, L.c1, H * .9); if (!calm) { const a = rnd(TAU); arc(g.ox, g.oy, g.ox + Math.cos(a) * H * .45, g.oy + Math.sin(a) * H * .4, 2); bump(.006); } } }
      const un = st.unstable || 0, e = orbE / 100, R = g.or * (full ? 1.18 + Math.sin(T * 8) * .05 : .34 + .72 * Math.pow(e, .8)) * (1 + Math.sin(T * 3.1) * .012) * (1 - wind * .25); orb(g.ox + (un * .9 + wob) * Math.sin(T * 47) * H * .006, g.oy + un * Math.cos(T * 39) * H * .005, R, orbE, un * cl(e * 2, 0, 1));
      if (st.charging && rnd() < .7) { const a = rnd(TAU), r = H * rnd(.16, .34); add({ k: "suck", x: g.ox + Math.cos(a) * r, y: g.oy + Math.sin(a) * r, life: rnd(.35, .6), s: H * rnd(.006, .013), c: rnd() < .5 ? L.c1 : L.c3 }); }
      if (un > .3 && e > .1 && rnd() < .5) add({ k: "mote", x: g.ox + rnd(-1, 1) * R, y: g.oy + rnd(-1, 1) * R, vx: rnd(-.25, .25) * H, vy: rnd(-.3, .05) * H, life: .5, s: H * .012, c: L.c1 });
      for (const [n, a] of [["_ac", rk < 1 ? 1 : 0], ["_bc", rk]]) { const im = A(id + n); if (im && a > 0) { X.globalAlpha = a; X.drawImage(im, g.x0, g.y0, im.width * g.s, im.height * g.s); } }
      X.globalCompositeOperation = "lighter"; spr(soft(L.c1), g.ox, g.oy, R * 3.2, R * 3.2, e * .32); if (beamOn > 0) drawBeam();
      if (howl > 0) {   // 포효 물결: 입 앞으로 퍼지는 부채꼴 겹
        howlT += dt; howl = howlT < .12 ? 1 : Math.max(0, 1 - (howlT - .12) / .95); if (!calm) shake = Math.max(shake, H * .011 * howl); X.globalCompositeOperation = "lighter"; X.lineCap = "round"; const mx = g.mx + H * .05, my = g.my + H * .01;
        for (let i = 0; i < 9; i++) { const u = (howlT * 1.9 + i / 9) % 1, rr = H * (.06 + u * 1.5), a = howl * (1 - u) * .75; if (howlT < u * .45) continue; for (const [c, w, o] of [[L.c1, .03, .45], ["#ffffff", .007, .9]]) { X.strokeStyle = c; X.globalAlpha = cl(a * o, 0, 1); X.lineWidth = H * w * (1 - u * .5); X.beginPath(); X.ellipse(mx, my, rr, rr * .82, .2, -.62, .72); X.stroke(); } }
        spr(soft("#ffffff"), mx - H * .03, my, H * .5 * howl, H * .4 * howl, howl * .7); for (let i = 0; i < 3 * q; i++) { const an = rnd(-.5, .65), v = H * rnd(.7, 1.9); add({ k: "spark", x: mx, y: my, vx: Math.cos(an) * v, vy: Math.sin(an) * v, dr: 1.6, g: H * .2, life: rnd(.4, .9), s: H * rnd(.008, .018), c: rnd() < .5 ? L.c1 : L.c3 }); }
      }
      particles(vd, false); shots.forEach((s) => { s.t += dt; shot(s); }); prune(shots, (s) => s.t > 1.5);   // 빛의 용은 폭발보다 앞에
      X.globalCompositeOperation = "lighter"; X.lineJoin = "round"; arcs.forEach((a) => { a.t += vd; if (a.t < a.life) zap(a); }); prune(arcs, (a) => a.t >= a.life); X.globalCompositeOperation = "source-over";
      X.fillStyle = "#ff9fd2"; petals.forEach((p) => { p.x = wrap(p.x - p.v * 1.5 * vd, W + 40); p.y = wrap(p.y + p.v * vd, H + 20); p.a += p.w * vd; X.save(); X.translate(p.x - 20, p.y - 10); X.rotate(p.a); X.scale(1, .45 + .4 * Math.sin(p.a * 1.7)); X.globalAlpha = .75; X.beginPath(); X.ellipse(0, 0, p.s, p.s * .6, 0, 0, TAU); X.fill(); X.restore(); });
      X.textAlign = "center"; X.lineWidth = H * .012; X.strokeStyle = "#2a0f33"; X.fillStyle = "#ffe9a0"; nums.forEach((n) => { n.t += vd; X.globalAlpha = 1 - sm(n.t, .35, .8); X.font = `800 ${H * .052 * (1 + .5 * (1 - sm(n.t, 0, .12)))}px Jua,sans-serif`; const y = n.y - n.t * H * .1; X.strokeText(n.v, n.x, y); X.fillText(n.v, n.x, y); }); prune(nums, (n) => n.t > .8);
      X.restore(); X.globalAlpha = 1; if (flash) { flash.t += dt; const a = flash.a * (1 - flash.t / flash.life); if (a <= 0) flash = null; else { X.globalCompositeOperation = "lighter"; X.globalAlpha = a; X.fillStyle = flash.c; X.fillRect(0, 0, W, H); X.globalCompositeOperation = "source-over"; X.globalAlpha = 1; } }
      const vg = X.createLinearGradient(0, H * .7, 0, H * .93); vg.addColorStop(0, "rgba(10,8,28,0)"); vg.addColorStop(1, "rgba(10,8,28,.93)"); X.fillStyle = vg; X.fillRect(0, H * .7, W, H * .3);
    }
    layout();
    return {
      resize, frame, on, ePos, geo: () => g, info: () => ({ q, dpr: dprNow, particles: P.length }),
      load: (d) => Promise.all(["bg", d + "_a", d + "_ac", "orb", "smoke"].map(img)),
      loadPlay: (d) => Promise.all([d + "_b", d + "_bc", "boom", "bolt", ...Object.keys(SIZE).map((k) => "e_" + k)].map(img)).then(() => { sheet(LOOK[d].pal); sheet("violet"); if (id === d) bolt(); Object.keys(SIZE).forEach((k) => white("e_" + k)); const c = LOOK[d]; [c.c1, c.c2, c.c3, "#ffffff", "#d56bff", "#ffd98a", "#e07bff", "#ffe9a8"].forEach((k) => { glow(k); soft(k); hoop(k); });
        X.globalAlpha = .01; [...Object.keys(art).map(A), ...Object.values(sheets), ...Object.values(bolts), ...Object.values(whites)].forEach((m) => { if (m) X.drawImage(m, 0, 0, 2, 2); }); X.globalAlpha = 1; }),   // 첫 발사 때 그림 풀기·올리기로 멈칫하지 않게 미리 한 번씩
      setDragon(d) { id = d; ring(g.ox, g.oy, H * .9, LOOK[d].c1, .6); eyeUp = 1; }, setCalm(v) { calm = !!v; }, roar(s) { roar = s; eyeUp = 1; },
      clear() { P.length = shots.length = arcs.length = nums.length = later.length = 0; vortex = flash = null; roar = howl = beamOn = dim = shake = slow = 0; }
    };
  };
})(typeof window !== "undefined" ? window : this);
