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
  /* 새 용의 색·여의주 테두리(ring)·구슬 그림(ball)은 여기 한 줄 */
  const LOOK = {
    gold: { pal: "gold", c1: "#ffb03a", c2: "#ff5fa8", c3: "#fff0b8", eye: "#ffd75a", ring: "#ff6ad8", ball: "b", dim: "#100626", orb: [["#8fa3c9", "#3c4a78", "#1b2447"], ["#8fd0ff", "#3d7df0", "#1c2f9a"], ["#fff0a8", "#ffb52e", "#b4560c"], ["#ffd3c0", "#ff5a7d", "#a51a6e"], ["#ffffff", "#ff9be0", "#8a3df0"]] },
    blue: { pal: "cyan", c1: "#46c8ff", c2: "#6a7cff", c3: "#dcfbff", eye: "#7fe8ff", ring: "#58c8ff", ball: "b", dim: "#03102c", orb: [["#8fa3c9", "#33477a", "#16213f"], ["#9fe9ff", "#2b94e6", "#123a96"], ["#b8fff2", "#1fd0cf", "#0a5c94"], ["#d7f2ff", "#4b8dff", "#3526b8"], ["#ffffff", "#7df3ff", "#4a4dff"]] },
    red: { pal: "fire", c1: "#ff7a2c", c2: "#ff2e2e", c3: "#ffe2a0", eye: "#ffb02e", ring: "#ff8a4a", ball: "r", dim: "#1c0408", orb: [["#b39a9a", "#6a3434", "#2c1214"], ["#ffc08a", "#e8502a", "#7d1410"], ["#ffd98a", "#ff6a1e", "#9c1a0c"], ["#ffe9a8", "#ff4a22", "#a80d1e"], ["#ffffff", "#ffb13c", "#d4151f"]] }
  };
  VD.LOOK = LOOK;
  const SIZE = { wisp: .19, swift: .18, armored: .225, giant: .36, boss: .52 }, BIG = { giant: 1, boss: 1 };
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`, mixc = (a, b, t) => a.map((x, i) => mix(x, b[i], t));
  const near = (c) => "#" + c.map((v) => cl(Math.round(v / 32) * 32, 0, 255).toString(16).padStart(2, "0")).join("");
  const cv = (w, h) => { const c = G.document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

  VD.createScene = function (canvas, { base, ver, still }) {
    const X = canvas.getContext("2d", { alpha: false }), art = {}, P = [], shots = [], arcs = [], nums = [], pows = [], later = [];
    let W = 900, H = 412, dpr = 1, dprNow = 1, cap = 2, q = 1, fps = [], fpsT = 0, T = 0, id = "gold", g = {}, calm = !!still, petals = [], fog = [], hero = true, stage = 0, pain = 0, field = "night";
    let fullT = 0, shake = 0, flash = null, roar = 0, hurt = 0, wind = 0, dim = 0, slow = 0, wob = 0, howl = 0, howlT = 0, vortex = null, beamQ = .7, beamOn = 0, reach = 0, laneA = 0, orbE = 0, eyeUp = 0, zoom = 0, lastHit = null, vdt = 0;

    /* ── 소재 ── */
    function img(n) { if (art[n]) return art[n].p; const a = art[n] = { im: null, ok: false }; return a.p = new Promise((ok, no) => {   // (12/18 사용자 사진 '그림을 못 받았어요') 통신이 잠깐 끊겨도 저절로 다시 받음(0.4·1·2·4초 뒤)
        const go = (k) => { const im = new G.Image(); im.onload = () => { a.im = im; a.ok = true; ok(im); }; im.onerror = () => { if (k < 4) G.setTimeout(() => go(k + 1), [400, 1000, 2000, 4000][k]); else { delete art[n]; no(new Error("그림을 다 못 받았어요")); } }; im.src = `${base}art/${n}.webp?v=${ver}${k ? "&r=" + k : ""}`; }; go(0); }); }
    const fight = (d) => [...playArt(d), "boom", "bolt", "e_note", "e_note2", "e_boss"];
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
    /* (12/18 사용자 '맞을 때 얼굴 일그러짐') 원래 그림의 눈·입·볼을 찌그러뜨린 얼굴을 게임 시작 전에 한 번 만들어 둠. [가운데 x,y, 퍼지는 반지름 x,y, 가로·세로 배율, 비틀기, 옮기기 x,y] 그림 크기에 대한 비율 */
    const NOTE_W = [[.43, .51, .2, .2, 1.15, .3, -.5, 0, .02], [.14, .46, .15, .19, 1.1, .3, .55, 0, .02], [.27, .7, .27, .26, .95, 1.75, .12, 0, .02], [.6, .3, .4, .3, 1, .8, .2, .02, .03]], DRG_W = [[.595, .462, .15, .12, 1.05, .47, .2, 0, .01], [.9, .56, .24, .24, .8, 1.1, .12, -.05, -.02], [.72, .42, .16, .14, .9, 1.25, .1, 0, -.025]], WARP = { e_note: NOTE_W, e_note2: NOTE_W, e_boss: [[.415, .49, .1, .11, 1.05, .47, -.25, 0, .01], [.1, .7, .26, .28, .78, 1.1, -.15, .05, -.02], [.37, .8, .26, .22, 1, 1.5, .1, 0, .015], [.28, .5, .14, .14, .9, 1.25, -.1, 0, -.025]] }, faces = {};
    function wince(n) {
      if (faces[n] || !A(n)) return faces[n]; const im = A(n), w = im.width, h = im.height, c = cv(w, h), x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0); const a = x.getImageData(0, 0, w, h), o = x.createImageData(w, h), s = a.data, d = o.data, L = (WARP[n] || DRG_W).map(([cx, cy, rx, ry, sx, sy, ro, dx, dy]) => [cx * w, cy * h, rx * w, ry * h, 1 / sx, 1 / sy, ro, dx * w, dy * h]);
      for (let j = 0, i = 0; j < h; j++) for (let k = 0; k < w; k++, i += 4) { let u = k, v = j; for (const [cx, cy, rx, ry, sx, sy, ro, dx, dy] of L) { const p = u - cx, r = v - cy, e = p * p / (rx * rx) + r * r / (ry * ry); if (e >= 1) continue; const t = (1 - e) * (1 - e), an = ro * t, co = Math.cos(an), si = Math.sin(an), P = p * co - r * si, R = p * si + r * co; u = cx + P * (1 + (sx - 1) * t) - dx * t; v = cy + R * (1 + (sy - 1) * t) - dy * t; }
        if (u === k && v === j) { d[i] = s[i]; d[i + 1] = s[i + 1]; d[i + 2] = s[i + 2]; d[i + 3] = s[i + 3]; continue; } const x0 = cl(u | 0, 0, w - 2), y0 = cl(v | 0, 0, h - 2), fx = cl(u - x0, 0, 1), fy = cl(v - y0, 0, 1), q0 = (y0 * w + x0) * 4, q1 = q0 + w * 4; for (let z = 0; z < 4; z++) d[i + z] = (s[q0 + z] * (1 - fx) + s[q0 + 4 + z] * fx) * (1 - fy) + (s[q1 + z] * (1 - fx) + s[q1 + 4 + z] * fx) * fy; }
      x.putImageData(o, 0, 0); return faces[n] = c;
    }
    const OUCH = 1.25, srcOf = (k) => k === "boss" ? "e_boss" : k === "armored" ? "e_note2" : "e_note";
    function squash(x, y, k, f) { const j = Math.sin(T * 46) * k * (calm ? .3 : 1); X.save(); X.translate(x, y); X.rotate(j * .1); X.scale(1 + k * .2 + j * .05, 1 - k * .17); X.translate(-x, -y); f(); X.restore(); }
    function orbTex() { if (clouds || !A("orb")) return clouds; const N = 256, s = cv(N, N), x = s.getContext("2d", { willReadFrequently: true }); x.drawImage(A("orb"), 0, 0, N, N); const d = x.getImageData(0, 0, N, N).data; return clouds = [2, 1].map((ch) => { const c = cv(N, N), y = c.getContext("2d"), o = y.createImageData(N, N); for (let i = 0; i < d.length; i += 4) { o.data[i] = 255; o.data[i + 1] = 250; o.data[i + 2] = 232; o.data[i + 3] = d[i + ch]; } y.putImageData(o, 0, 0); return c; }); }

    /* ── 자리 ── */
    function layout() {
      if (hero) {   /* (12/18 사용자 '여기 드래곤은 기존 것이 더 멋있었는데') 용 고르기 화면 = 처음 그림(여의주를 쥔 용) */
        const k = Math.min(H * .95, W * .5), s = k / 1240, x0 = -.05 * k, y0 = -.02 * k; g = { s, x0, y0, ox: x0 + 706 * s, oy: y0 + 811 * s, or: 198 * s, mx: x0 + 1040 * s, my: y0 + 575 * s, ex: x0 + 985 * s, ey: y0 + 345 * s, wall: H * .72, ground: H * .735, pct: H }; g.defX = g.ox + g.or; g.endX = W + H * .06;
      } else {
      /* (12/18 사용자 시안) 시안(1670×941) 좌표에 s만 곱함. 16:9에서 여의주 = 폭의 30% · 더 넓은 폰은 높이에 맞춰 조금 왼쪽 */
      const s = Math.min(H / 820, W * .3 / 517), v = (y) => y * s; g = { s, ox: 517 * s, oy: v(612), or: 86 * s, mx: 480 * s, my: v(530), ex: 398 * s, ey: v(388), wall: v(745), ground: v(775), px: 20 * s, pw: 390 * s, py: v(545), ph: 236 * s, pu: 134 * s, pct: v(727) }; g.defX = g.ox + g.or * 1.5; g.endX = W + H * .06; }
      petals = Array.from({ length: hero ? 16 : 0 }, () => ({ x: rnd(W), y: rnd(H), s: rnd(.008, .018) * H, v: rnd(.03, .08) * H, a: rnd(TAU), w: rnd(1, 2.4) }));
      fog = Array.from({ length: 7 }, (_, i) => ({ x: rnd(W), y: g.ground - rnd(-.04, .16) * H, s: rnd(.5, .95) * H, v: rnd(-.02, -.006) * H, f: i % 4, a: rnd(.05, .13) }));
    }
    function resize(w, h, d) { W = w; H = h; dpr = d || dpr; dprNow = Math.min(dpr, cap); canvas.width = Math.round(W * dprNow); canvas.height = Math.round(H * dprNow); layout(); }
    function ePos(e) { const s = SIZE[e.kind] * H, big = BIG[e.kind], T1 = T * (e.kind === "swift" ? 1.9 : 1), x = g.defX + e.x * (g.endX - g.defX) + (big ? s * .3 : 0), hov = (Math.sin(T1 * 2.2 + e.seed) * .55 + Math.sin(T1 * 5.3 + e.seed * 2.1) * .3 + Math.sin(T1 * 11.7 + e.seed * 3.7) * .15) * H * (calm ? .01 : big ? .016 : .024), top = H * .33, bot = H * .68, y = big ? H * (e.kind === "boss" ? .5 : .56) - e.lane * H * .05 : mix(bot, top, (e.lane + 1) / 2), k = sm(.22 - e.x, 0, .22); return { x, y: mix(y, g.oy - (big ? s * .2 : 0), k * .75) + hov, s }; }   // 흔들리는 음처럼 위아래로 고르지 않게 떪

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
    /* (12/18 사용자 '맞을 때의 이펙트도 확실하게') 맞은 자리에 뾰족한 충격 별 + 두 겹 충격파 + 파편 + 화면 울림 + 아주 짧은 멈칫. 빛의 용 위에 그려 가려지지 않음 */
    function smash(x, y, s, full, c) { const L = LOOK[id]; if (pows.length < 10) pows.push({ x, y, s, c: c || L.c1, full, t: 0, r: rnd(TAU), n: 11 + (rnd(4) | 0) }); if (!full) return; ring(x, y, s * 1.7, "#ffffff", .28); ring(x, y, s * 2.3, c || L.c1, .42, 1, .05); shards(x, y, 12, s * .9); sparks(x, y, 18, "#ffffff", H * 1.6); sparks(x, y, 12, L.c1, H * 1.1); light(c || L.c3, .13, .16); bump(.024); if (!calm) slow = Math.max(slow, .09); }
    function drawPow(p) { const v = p.t / .62; for (const [sh, dx, dy, m, dl] of [[sheet(LOOK[id].pal), 0, 0, 2.7, 0], [sheet("violet"), .34, -.26, 1.7, .1], [sheet(LOOK[id].pal), -.3, .3, 1.5, .18]]) { const z = (v - dl) / (1 - dl); if (sh && p.full && z > 0 && z < 1 && (q >= .7 || !dl)) { X.globalCompositeOperation = "source-over"; cell(sh, z * 25, p.x + dx * p.s, p.y + dy * p.s, p.s * m * (1 + z * .25), p.r + dx * 3, 1); if (z < .45) { X.globalCompositeOperation = "lighter"; cell(sh, z * 25, p.x + dx * p.s, p.y + dy * p.s, p.s * m, p.r + dx * 3, .5); } } }   /* 터지는 불꽃 세 겹 */
      if (p.t > .24) { X.globalAlpha = 1; X.globalCompositeOperation = "source-over"; return; } const u = p.t / .24, k = .55 + .75 * sm(u, 0, .3), a = 1 - sm(u, .5, 1), star = (m, c) => { X.fillStyle = c; X.beginPath(); for (let i = 0; i < p.n * 2; i++) { const an = p.r + i * Math.PI / p.n, r = p.s * k * m * (i % 2 ? .34 : .62 + .22 * Math.sin(i * 2.7 + p.r)); X.lineTo(p.x + Math.cos(an) * r, p.y + Math.sin(an) * r); } X.closePath(); X.fill(); }; X.globalCompositeOperation = "source-over"; X.globalAlpha = a * .85; star(1.18, "#2a0838"); star(1.02, p.c); star(.72, "#ffe98a"); X.globalAlpha = a; star(.44, "#ffffff"); X.globalCompositeOperation = "lighter"; spr(soft(p.c), p.x, p.y, p.s * 2.4, p.s * 2.4, a * .7); X.globalCompositeOperation = "source-over"; X.globalAlpha = 1; }
    function killFx(e, p, n) {   // 흔들리던 선이 곧게 펴지며 사라짐
      add({ k: "calm", x: p.x, y: p.y, s: p.s * 2.1, life: .75, r: e.seed });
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
      if (ev.type === "hit") { const p = ePos(ev.e); if (ev.kill) { add({ k: "ouch", x: p.x, y: p.y, vx: H * .22, dr: 4, s: p.s, e: ev.e, life: ev.e.kind === "boss" ? .8 : .34 }); after(ev.e.kind === "boss" ? .3 : .13, () => killFx(ev.e, p, ev.n)); }
        else if (ev.beam) { sparks(p.x - p.s * .25, p.y, 4, L.c1, H * .6); if (rnd() < .3) add({ k: "boom", x: p.x - p.s * .2, y: p.y + rnd(-.2, .2) * p.s, s: p.s * .5, pal: L.pal, life: .4, r: rnd(TAU), a: .6 }); }
        else { boom(p.x - p.s * .15, p.y, p.s * .9, L.pal); ring(p.x, p.y, p.s * .9, L.c1, .3); sparks(p.x, p.y, 10, L.c3, H * .9); bump(.006); if (id === "blue") arc(p.x - p.s * .8, p.y - p.s * .4, p.x, p.y, 2); if (ev.last) nums.push({ x: p.x, y: p.y - p.s * .45, t: 0, v: Math.round(ev.sum) }); }
        if (!ev.beam || rnd() < .12) smash(p.x - p.s * (ev.e.kind === "boss" ? .42 : .12), p.y + p.s * (ev.e.kind === "boss" ? .1 : 0), Math.min(p.s, H * .27) * (ev.kill ? 1.25 : 1), !ev.beam);
        ev.e.knock = .16; ev.e.ouch = T + OUCH; if (ev.e.kind === "boss") { ev.e.snap = T + (ev.beam ? .2 : .68); ev.e.bend = ev.beam ? .28 : .7; } }
      else if (ev.type === "contact") { const p = ePos(ev.e); hurt = 1; pain = T + .9; bump(.05); smash(g.mx + H * .04, g.my - H * .03, H * .42, true, "#ff5a6e"); light("#ff2a4a", .3, .35); boom(g.defX, p.y, p.s * 1.3, "violet"); ring(g.defX, p.y, p.s * 1.8, "#ff5a78", .45); sparks(g.defX, p.y, 18, "#ff6a8a", H * .9); smoke(g.defX, p.y, 5, p.s); }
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
    function embers(x, y, E) {
      const sh = sheet(LOOK[id].pal);
      for (let i = 0; i < 3; i++) { const lit = E >= (i + 1) * 33 - 1, a = -.85 + i * .72, rr = g.or * 1.42, px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr, all = E > 99, z = H * (lit ? all ? .115 + Math.sin(T * 9 + i) * .012 : .1 : .03);   // (12/18 사용자) “아!”마다 여의주 둘레에 불씨가 하나씩. 셋이면 함께 크게 타오름
        X.globalCompositeOperation = "source-over"; X.globalAlpha = .75; X.fillStyle = "#1c0408"; X.beginPath(); X.arc(px, py, H * .03, 0, TAU); X.fill(); X.strokeStyle = lit ? "#ffe2a0" : "#b98a7a"; X.lineWidth = Math.max(1, H * .004); X.globalAlpha = 1; X.stroke(); X.globalCompositeOperation = "lighter"; spr(glow(lit ? "#ff7a2c" : "#8a6a6a"), px, py, z * 1.5, z * 1.5, lit ? 1 : .4); if (lit && sh) { X.globalCompositeOperation = "source-over"; cell(sh, 6 + (T * 14 + i * 5) % 8, px, py - z * .1, z * 2.4, i * 2, 1); spr(glow("#ffe2a0"), px, py, z * .9, z * .9, 1); } }
      X.globalAlpha = 1; X.globalCompositeOperation = "source-over";
    }
    function orb(x, y, r, E, crack) {   // 어두운 유리구슬(늘 같은 크기) 안에서 빛의 구슬이 커짐 + 바깥 마법 고리
      const L = LOOK[id], e = E / 100, R0 = g.or, im = A("orb_" + L.ball), sh = sheet(L.pal), pu = 1 + Math.sin(T * 5) * .03; X.globalCompositeOperation = "source-over"; X.globalAlpha = .82; X.fillStyle = L.dim; X.beginPath(); X.arc(x, y, R0, 0, TAU); X.fill();
      X.globalCompositeOperation = "lighter"; spr(soft(L.ball === "r" ? "#ff4a2a" : "#3a5cff"), x, y, r * 4.6 * pu, r * 4.6 * pu, (.25 + e * .5) * (1 - crack * .6)); spr(soft(L.ring), x, y, R0 * 4 * pu, R0 * 4 * pu, .2 + e * .45);
      if (im) { X.globalCompositeOperation = "source-over"; X.globalAlpha = .72 + e * .28; X.save(); X.translate(x, y); X.rotate(Math.sin(T * .4) * .25); X.drawImage(im, -r, -r, r * 2, r * 2); X.restore(); X.globalCompositeOperation = "lighter"; spr(im, x, y, r * 2, r * 2, e * .22 + Math.sin(T * 4) * .05); }
      const tx = orbTex(); if (tx) { X.save(); X.beginPath(); X.arc(x, y, r * .97, 0, TAU); X.clip(); X.globalCompositeOperation = "lighter"; const N = r * 2.2; tx.forEach((t, i) => { const o = ((T * (i ? -.05 : .08) * (1 + e)) % 1 + 1) % 1 * N; X.globalAlpha = (i ? .05 : .09) * (.3 + e); for (const dx of [0, -N]) X.drawImage(t, x - r * 1.1 + o + dx, y - r * 1.1, N, N); }); X.restore(); }
      if (crack > .02) { X.globalCompositeOperation = "source-over"; X.strokeStyle = `rgba(10,6,30,${crack * .8})`; X.lineWidth = Math.max(1, r * .03); for (let k = 0; k < 4; k++) { let a = k * 1.7 + .5, px = x + Math.cos(a) * r * .4, py = y + Math.sin(a) * r * .4; X.globalAlpha = 1; X.beginPath(); X.moveTo(px, py); for (let i = 0; i < 3; i++) { a += Math.sin(k * 7 + i * 3) * .7; px += Math.cos(a) * r * .2; py += Math.sin(a) * r * .2; X.lineTo(px, py); } X.stroke(); } }
      X.globalCompositeOperation = "lighter"; X.strokeStyle = L.ring; for (const [m, w, a] of [[1.1, .075, .3], [1.1, .026, .95], [1.2, .012, .55]]) { X.globalAlpha = a * (.35 + e * .65); X.lineWidth = Math.max(.8, R0 * w); X.beginPath(); X.arc(x, y, R0 * m, 0, TAU); X.stroke(); } X.strokeStyle = "#fff"; X.globalAlpha = .3 + e * .5; X.lineWidth = Math.max(.8, R0 * .014); X.beginPath(); X.arc(x, y, R0 * 1.1, T * .9, T * .9 + 2.2); X.stroke(); X.beginPath(); X.arc(x, y, R0 * 1.1, T * .9 + Math.PI, T * .9 + Math.PI + 1.4); X.stroke();
      X.setLineDash([R0 * .03, R0 * .1]); X.strokeStyle = L.ring; X.globalAlpha = .25 + e * .35; X.lineWidth = R0 * .07; X.beginPath(); X.arc(x, y, R0 * 1.26, -T * .25, TAU - T * .25); X.stroke(); X.setLineDash([]); spr(glow(L.ring), x + R0 * 1.1, y, R0 * .5, R0 * .5, .3 + e * .6); spr(glow("#ffffff"), x + R0 * 1.15, y, R0 * 1.5, R0 * .05, e * .8);
      if (sh && E > 60) { const n = E >= 100 ? 9 : 4; for (let i = 0; i < n; i++) { const a = i / n * TAU + T * .7, ph = (T * 1.5 + i * .37) % 1, rr = R0 * (1.02 + ph * .3); cell(sh, 5 + ph * 12, x + Math.cos(a) * rr, y + Math.sin(a) * rr, R0 * .7, a, (1 - ph) * (e - .5) * .7); } }
      if (id === "blue" && E > 5) { const n = 1 + Math.floor(e * 4.2); X.strokeStyle = L.c3; for (let i = 0; i < n; i++) { X.globalAlpha = .25 + e * .5; X.lineWidth = Math.max(1, r * .035); X.beginPath(); X.ellipse(x, y, r * (1.22 + i * .13), r * (.34 + i * .07), -.5 + i * .55 + Math.sin(T + i) * .1, T * (3 + i * .5), T * (3 + i * .5) + 4.2); X.stroke(); } if (E > 60 && rnd() < .12) arc(x + rnd(-1, 1) * r, y - r, x + rnd(-1.6, 1.6) * r, y + r * rnd(-1.6, 1), 1.2); }
      if (E >= 99.5) { rays(x, y, r * (5.6 + Math.sin(T * 7) * .6), L.c3); spr(soft(L.c1), x, y, r * 6.4, r * 6.4, .5 + Math.sin(T * 9) * .14); }
      X.globalAlpha = 1; X.globalCompositeOperation = "source-over";
    }
    /* 고르기 화면(처음 그림) */
    const OB = cv(256, 256), O = OB.getContext("2d");
    function dragon0(im, al) { const s = g.s, amp = H * .011, N = 22, sh = im.height / N, hw = calm ? howl * .3 : howl, hx = hurt * Math.sin(T * 60) * H * .008 - wind * H * .03 + hw * H * .045 + hw * Math.sin(T * 95) * H * .006; X.globalAlpha = al; for (let i = 0; i < N; i++) { const y = i * sh, k = cl(1 - y / 811, 0, 1), dx = Math.sin(T * 1.25 + k * 2.2) * amp * k + hx * k, dy = Math.sin(T * 1.25 + .6) * amp * .45 * k, hh = Math.min(sh + 1.5, im.height - y); X.drawImage(im, 0, y, im.width, hh, g.x0 + dx, g.y0 + y * s + dy, im.width * s, hh * s + .6); } X.globalAlpha = 1; }   // 갈기·뿔 쪽일수록 크게 흔들려 숨 쉬는 느낌
    function orb0(x, y, r, E) {   // 단계 색 + 안에서 도는 구름 + 음영 + 테두리 빛 + 하이라이트
      const L = LOOK[id], S = L.orb, e = E / 100, f = E < 20 ? [0, 1, E / 20 * .6] : E < 50 ? [1, 2, sm(E, 42, 50) * .9] : E < 75 ? [2, 3, sm(E, 66, 75) * .9] : E < 100 ? [3, 4, sm(E, 88, 100) * .7] : [4, 4, 0], c = [0, 1, 2].map((i) => mixc(hex(S[f[0]][i]), hex(S[f[1]][i]), f[2])), N = 256, R = 124;
      const rad = (x0, y0, a, x1, y1, b, st) => { const z = O.createRadialGradient(x0, y0, a, x1, y1, b); st.forEach(([p, k]) => z.addColorStop(p, k)); O.fillStyle = z; O.fillRect(0, 0, N, N); };
      O.globalCompositeOperation = "source-over"; O.globalAlpha = 1; O.clearRect(0, 0, N, N); O.save(); O.beginPath(); O.arc(128, 128, R, 0, TAU); O.clip();
      rad(150, 92, 6, 128, 128, R * 1.05, [[0, rgba(c[0], 1)], [.42, rgba(c[1], 1)], [1, rgba(c[2], 1)]]);
      if (E >= 60) rad(168, 120, 4, 168, 120, 70, [[0, rgba(id === "red" ? [255, 220, 90] : [110, 96, 255], .75 * sm(E, 60, 90))], [1, "rgba(90,80,255,0)"]]);
      const tx = orbTex(); if (tx) { O.globalCompositeOperation = E > 45 ? "lighter" : "source-over"; tx.forEach((t, i) => { const sp = (i ? -9 : 15) * (1 + e * 1.4), ox = ((T * sp) % N + N) % N, oy = (Math.sin(T * .3 + i * 2) * 18 + N) % N; O.globalAlpha = (i ? .42 : .62) * (.35 + e * .6); for (const dx of [0, -N]) for (const dy of [0, -N]) O.drawImage(t, ox + dx, oy + dy); }); O.globalAlpha = 1; }
      O.globalCompositeOperation = "source-over"; rad(140, 108, R * .45, 128, 128, R, [[0, "rgba(0,0,0,0)"], [.8, rgba(mixc(c[2], [0, 0, 0], .35), .28)], [1, rgba(mixc(c[2], [0, 0, 0], .3), .7)]]);
      O.globalCompositeOperation = "lighter"; rad(128, 128, R * .8, 128, 128, R, [[0, "rgba(255,255,255,0)"], [1, rgba(mixc(c[0], [255, 255, 255], .4), .35 + e * .6)]]);
      O.save(); O.translate(150, 52); O.rotate(.35); O.scale(1, .5); { const z = O.createRadialGradient(0, 0, 0, 0, 0, 46); z.addColorStop(0, `rgba(255,255,255,${.55 + e * .4})`); z.addColorStop(1, "rgba(255,255,255,0)"); O.fillStyle = z; O.fillRect(-50, -50, 100, 100); } O.restore();
      O.restore();
      X.globalCompositeOperation = "lighter"; const pu = 1 + Math.sin(T * 5) * .04; spr(soft(near(c[1])), x, y, r * 5.2 * pu, r * 5.2 * pu, (.3 + e * .65)); spr(soft(L.c1), x, y, r * (3.2 + e * 1.6), r * (3.2 + e * 1.6), .2 + e * .7);
      const sh = sheet(L.pal); if (sh && E > 30) { const n = E >= 100 ? 11 : E >= 75 ? 8 : 5; for (let i = 0; i < n; i++) { const a = i / n * TAU + T * .7, ph = (T * 1.5 + i * .37) % 1, rr = r * (.92 + ph * .34); cell(sh, 5 + ph * 12, x + Math.cos(a) * rr, y + Math.sin(a) * rr - ph * r * .3, r * (.75 + e * .5) * (1 - ph * .3), a, (1 - ph) * (.2 + e * .4)); } }
      X.globalCompositeOperation = "source-over"; X.globalAlpha = 1; X.drawImage(OB, x - r * 1.03, y - r * 1.03, r * 2.06, r * 2.06);
      X.globalCompositeOperation = "lighter"; spr(hoop(E >= 100 ? "#ffffff" : L.c1), x, y, r * 2.34, r * 2.34, .12 + e * .5);
      if (id === "blue" && E > 5) { const n = 1 + Math.floor(e * 4.2); X.strokeStyle = L.c3; for (let i = 0; i < n; i++) { X.globalAlpha = .25 + e * .5; X.lineWidth = Math.max(1, r * .035); X.beginPath(); X.ellipse(x, y, r * (1.22 + i * .13), r * (.34 + i * .07), -.5 + i * .55 + Math.sin(T + i) * .1, T * (3 + i * .5), T * (3 + i * .5) + 4.2); X.stroke(); } if (E > 60 && rnd() < .12) arc(x + rnd(-1, 1) * r, y - r, x + rnd(-1.6, 1.6) * r, y + r * rnd(-1.6, 1), 1.2); }
      if (id === "red") for (let i = 0; i < 3; i++) { const lit = E >= (i + 1) * 33 - 1, a = -2.2 + i * .62, px = x + Math.cos(a) * g.or * 1.75, py = y + Math.sin(a) * g.or * 1.75, z = H * (lit ? .07 : .03); spr(glow(lit ? "#ff7a2c" : "#8a6a6a"), px, py, z * 1.5, z * 1.5, lit ? 1 : .4); if (lit && sh) cell(sh, 6 + (T * 14 + i * 5) % 8, px, py - z * .2, z * 2.2, 0, .9); }
      X.globalAlpha = 1; X.globalCompositeOperation = "source-over";
    }
    function dragon(im, al, from) {   // 왼쪽 끝은 화면 밖에 붙이고 가로로 늘여 흔듦(머리를 내밀어도 왼쪽이 비지 않게) · 여의주 높이에서는 안 움직임
      const s = g.s, amp = H * .011, N = 22, sh = im.height / N, hw = calm ? howl * .3 : howl, hx = hurt * Math.sin(T * 60) * H * .008 - wind * H * .03 + hw * H * .05 + hw * Math.sin(T * 95) * H * .006; X.globalAlpha = al; for (let i = from ? 13 : 0; i < (from ? 16 : N); i++) { const y = i * sh, k = cl(1 - y / 520, 0, 1), dx = Math.sin(T * 1.25 + k * 2.2) * amp * k + hx * Math.max(k, .12), dy = Math.sin(T * 1.25 + .6) * amp * .45 * k, hh = Math.min(sh + 1.5, im.height - y); if (g.sx > .5 && !from) X.drawImage(im, 0, y, 2, hh, -H * .08, (90 + y) * s + dy, H * .08, hh * s + .6); X.drawImage(im, 0, y, im.width, hh, -1, (90 + y) * s + dy, im.width * s + dx, hh * s + .6); } X.globalAlpha = 1; }
    /* (12/18 사용자 '몬스터를 음정불안을 상징하는 디자인으로') 깨진 음표 요괴: 머리 = 음표 머리, 휘청이는 기둥·깃발, 뒤로 들쭉날쭉한 음정 선. 정화되면 그 선이 곧게 펴짐(killFx의 calm) */
    const shaky = (u, sd, f) => Math.sin(u * 9 * f - T * 9 * f + sd) * .5 + Math.sin(u * 23 * f - T * 13 * f + sd * 2) * .32 + Math.sin(u * 47 * f + T * 21 + sd * 3) * .18;
    function line(pt, ws) { X.lineCap = "round"; X.lineJoin = q < .9 ? "bevel" : "round"; for (const [c, w, a, op] of ws) { if (q < .9 && op && a < .3) continue;   /* 느린 폰: 번지는 빛은 생략 */ X.globalCompositeOperation = op || "source-over"; X.strokeStyle = c; X.lineWidth = w; X.globalAlpha = a; X.beginPath(); pt.forEach((p, i) => i ? X.lineTo(p[0], p[1]) : X.moveTo(p[0], p[1])); X.stroke(); } }
    /* (12/18 사용자 확정) 요괴 이름 일곱 가지만 · 보스 환영 = 무대공포 */
    const NAME = { wisp: ["음정불안", "집중방해", "가사까먹"], swift: ["호흡부족", "박자이탈"], armored: ["고음막힘", "공명부족"], giant: ["박자이탈", "공명부족"], boss: ["무대공포"] };
    const tags = {}; function tagOf(e, x, y, a) {   // 글자는 한 번만 그려 두고 그림처럼 얹음 · (12/18 사용자 '무대공포는 글씨 크기도 좀 크고 진한 붉은 색 계통으로') 보스만 크고 굵은 진한 빨강 + 붉은 빛
      const L = NAME[e.kind], nm = L[Math.floor(Math.abs(e.seed) * 10) % L.length], boss = e.kind === "boss", z = Math.max(10.5, H * (boss ? .072 : BIG[e.kind] ? .042 : .034)), cool = e.kind === "armored", key = nm + cool + z.toFixed(1) + dprNow; let c = tags[key];
      if (!c) { c = tags[key] = cv(z * 5 * dprNow, z * 1.6 * dprNow); const o = c.getContext("2d"); o.scale(dprNow, dprNow); o.font = `${boss ? 900 : 700} ${z}px "Noto Sans KR","Apple SD Gothic Neo",sans-serif`; o.textAlign = "center"; o.lineJoin = "round"; o.lineWidth = z * .3; o.strokeStyle = "rgba(14,6,40,.9)"; o.fillStyle = cool ? "#c4efff" : "#ffd9f8"; if (boss) { const g = o.createLinearGradient(0, z * .3, 0, z * 1.2); g.addColorStop(0, "#ff3b3b"); g.addColorStop(1, "#c4001d"); o.fillStyle = g; o.strokeStyle = "#1d0006"; o.lineWidth = z * .24; o.shadowColor = "#ff2a3c"; o.shadowBlur = z * .3 * dprNow; } o.strokeText(nm, z * 2.5, z * 1.15); o.shadowBlur = 0; o.fillText(nm, z * 2.5, z * 1.15); }
      X.globalCompositeOperation = "source-over"; X.globalAlpha = a; X.drawImage(c, x - z * 2.5, y - z * .15, z * 5, z * 1.6); }
    const TINT = { wisp: ["#ff4fe0", "#7a2cff"], swift: ["#ff5f9a", "#c02cff"], armored: ["#5fd0ff", "#3a5cff"], giant: ["#ff4fe0", "#7a2cff"], boss: ["#d24fff", "#7a2cff"] };
    function trail(x, y, s, kind, sd, a) { const [c, c2] = TINT[kind], f = kind === "swift" ? 1.9 : 1, len = s * (kind === "swift" ? 1.9 : 1.35), n = (kind === "swift" ? 34 : 24) * (q < .9 ? .6 : 1) | 0, pt = []; for (let i = 0; i <= n; i++) { const u = i / n; pt.push([x + u * len, y + shaky(u, sd, f) * s * .26 * Math.sin(Math.PI * Math.min(1, u * 1.15 + .12))]); } line(pt, [[c2, s * .1, .22 * a, "lighter"], [c, s * .038, .75 * a, "lighter"], ["#ffe6ff", s * .014, .9 * a, "lighter"]]); }
    function note(im, x, y, s, kind, sd, a, flag, tilt) {   // x,y = 음표 머리 가운데 · s = 전체 키
      const [c, c2] = TINT[kind], h = s * .62, w = h * im.width / im.height, n = 18, sx = x + w * .38, wob = calm ? .5 : 1, st = []; for (let i = 0; i <= n; i++) { const u = i / n; st.push([sx + s * .05 * u + (Math.sin(u * 7 - T * 8 + sd) * .055 + Math.sin(u * 12 - T * 15 + sd) * .016) * s * u * wob, y - s * .06 - u * s * .62]); }
      const body = [[c, s * .2, .2 * a, "lighter"], [c, s * .118, .95 * a], ["#220a48", s * .09, a], [c2, s * .04, .75 * a, "lighter"], ["#f3d6ff", s * .012, .7 * a, "lighter"]]; line(st, body); const top = st[n];
      for (let fk = 0; fk < flag; fk++) { const fl = [], fy = fk * s * .19; for (let i = 0; i <= 10; i++) { const u = i / 10; fl.push([top[0] + s * (.34 * Math.sin(u * 1.9)) + Math.sin(u * 6 - T * 11 + sd) * s * .03 * wob, top[1] + fy + s * (.02 + (flag > 1 ? .32 : .42) * u * u) + Math.sin(u * 9 - T * 9 + sd) * s * .03 * wob]); } const taper = (k) => { X.beginPath(); fl.forEach((p, i) => i ? X.lineTo(p[0], p[1]) : X.moveTo(p[0], p[1] - k)); for (let i = fl.length; i--;) X.lineTo(fl[i][0] - (1 - i / 10) * s * .03, fl[i][1] + (1 - i / 10) * s * (flag > 1 ? .12 : .2) + k); X.closePath(); }; X.globalCompositeOperation = "source-over"; taper(0); X.globalAlpha = a; const z = X.createLinearGradient(top[0], top[1], top[0] + s * .34, top[1] + s * .44); z.addColorStop(0, "#2a0c58"); z.addColorStop(.6, c2); z.addColorStop(1, c); X.fillStyle = z; X.fill(); X.strokeStyle = c; X.lineWidth = s * .02; X.stroke(); if (q >= .9) { X.globalCompositeOperation = "lighter"; X.globalAlpha = .25 * a; X.lineWidth = s * .09; X.stroke(); } }
      X.save(); X.translate(x, y); X.rotate((tilt || 0) + Math.sin(T * 3.1 + sd) * .07 + Math.sin(T * 9.7 + sd) * .035 * wob); if (!calm && q >= .9) { X.globalCompositeOperation = "lighter"; for (const d of [-1, 1]) { X.globalAlpha = .2 * a; const o = Math.sin(T * 7 + sd + d) * s * .05; X.drawImage(im, -w / 2 + d * s * .05, -h / 2 + o, w, h); } } X.globalCompositeOperation = "source-over"; X.globalAlpha = a; X.drawImage(im, -w / 2, -h / 2, w, h); X.restore(); return { top, w, h };   // 겹쳐 보이는 잔상 = 어긋난 음
    }
    function sharp(x, y, s, a, sd) { const k = s * .235, j = (i) => Math.sin(T * 8 + i * 2 + sd) * s * .02; X.globalAlpha = a; [[[-.42, -1, -.5, 1.05], 0], [[.42, -1.05, .34, 1], 1], [[-1, -.22, 1, -.52], 2], [[-1, .5, 1, .2], 3]].forEach(([p, i]) => line([[x + p[0] * k * 1.5 + j(i), y + p[1] * k * 1.6], [x + p[2] * k * 1.5, y + p[3] * k * 1.6 + j(i + 4)]], [["#3a7cff", s * .2, .22 * a, "lighter"], ["#8fe4ff", s * .125, .95 * a], ["#14296e", s * .095, a], ["#4f8dff", s * .035, .7 * a, "lighter"]])); }
    function enemy(e) {
      const boss = e.kind === "boss", src = srcOf(e.kind), ow = cl(((e.ouch || 0) - T) / OUCH, 0, 1), im = ow > 0 && wince(src) || A(src); if (!im) return; const p = ePos(e), kn = e.knock > 0 ? e.knock * H * .12 : 0, b = 1 + Math.sin(T * 5 + e.seed) * .025, h = p.s * b, w = boss ? p.s * im.width / im.height / b : p.s * .9, x = p.x + kn, y = p.y, a = sm(1.06 - e.x, 0, .08), [tc, tc2] = TINT[e.kind], hy = y + p.s * .16;
      if (rnd() < (e.kind === "boss" ? .5 : e.kind === "swift" ? .3 : .1) * q) add({ k: "smoke", x: x + w * rnd(.1, .45), y: y + h * rnd(-.2, .35), vx: H * rnd(.04, .16), vy: -H * rnd(0, .05), dr: 1, life: rnd(.6, 1.1), s: p.s * rnd(.3, .55), f: rnd(4) | 0, r: rnd(TAU), vr: rnd(-.6, .6), back: true });
      if (e.warp > 0) {   // 순간이동: 있던 자리에서 잔상이 이어지고 도착한 곳이 번쩍
        const u = cl(e.warp / .5, 0, 1); X.globalCompositeOperation = "lighter"; for (let i = 0; i < 5; i++) { const o = ePos(Object.assign({}, e, { x: e.from + (e.x - e.from) * i / 5 })); boss ? spr(im, o.x, o.y, w, h, u * (.12 + i * .09)) : spr(im, o.x, o.y + p.s * .16, p.s * .64, p.s * .6, u * (.12 + i * .09)); } spr(soft("#d9a8ff"), x, y, p.s * (1.4 + 2.2 * (1 - u)), p.s * (1.4 + 2.2 * (1 - u)), u * .9);
      }
      X.globalCompositeOperation = "lighter"; spr(soft(tc2), x, y, p.s * 1.9, p.s * 1.7, .36 * a); X.globalCompositeOperation = "source-over"; const wh = e.hurt > 0 ? white(src) : null;
      const face = () => {
      if (boss) { const tg = e.snap > T ? e.bend : 0; e.tilt = (e.tilt || 0) + (tg - (e.tilt || 0)) * (1 - Math.exp(-vdt * (tg ? 17 : 5.5))); X.save(); if (e.tilt > .002) { X.translate(x + w * .3, y + h * .22); X.rotate(e.tilt); X.translate(-x - w * .3, -y - h * .22); }   /* (12/18 사용자) 맞으면 고개가 뒤로 40도(25도에서 더) 꺾이며 밀리고, 표정과 함께 돌아온 뒤 다시 전진 */
        for (let i = 0; i < 4; i++) trail(x + w * .12, y - h * .3 + i * h * .2, p.s * (.5 - i * .03), "boss", e.seed + i * 1.7, a * .85);
        // 불꽃이 겹치면 반투명 보스의 얼굴을 더 진하게, 더하는 빛은 약하게.
        const cover = shots.reduce((v, s) => Math.max(v, shotFade(s)), beamOn);
        const fk = ow > 0 ? sm(ow, .1, .5) : 1, i0 = A(src); for (const [m, k] of ow > 0 ? [[i0, 1 - fk], [im, fk]] : [[i0, 1]]) if (k > .01) { X.globalCompositeOperation = "source-over"; spr(m, x, y, w, h, a * mix(.42, .96, cover) * k); X.globalCompositeOperation = "lighter"; spr(m, x, y, w, h, a * mix(.8, .26, cover) * k); } if (wh) spr(wh, x, y, w, h, Math.max(0, e.hurt - .13) * 4 * a); X.globalCompositeOperation = "lighter"; spr(soft(tc), x - .09 * w, y - .01 * h, p.s * .5, p.s * .3, (.55 + .25 * Math.sin(T * 3 + e.seed)) * a); X.restore(); }
      else if (e.kind === "giant") {   // 이어진 음표 둘: 높이가 어긋나고 이음줄도 휘청임
        const s2 = p.s * .82, up = Math.sin(T * 2.7 + e.seed) * p.s * .07; trail(x + p.s * .5, y + p.s * .1, p.s * .55, "giant", e.seed, a); const n2 = note(im, x + p.s * .36, y + p.s * .1 - up, s2 * .8, "giant", e.seed + 2, a, 0, .12), n1 = note(im, x - p.s * .2, y + p.s * .24 + up, s2, "giant", e.seed, a, 0, -.06); for (const o of [0, .13]) { const bm = []; for (let i = 0; i <= 12; i++) { const u = i / 12; bm.push([mix(n1.top[0], n2.top[0], u), mix(n1.top[1], n2.top[1], u) + o * p.s + shaky(u, e.seed, .6) * p.s * .05]); } line(bm, [[tc, p.s * .12, .25 * a, "lighter"], [tc, p.s * .085, .9 * a], ["#2a0c58", p.s * .062, a], ["#7a2cff", p.s * .026, .8 * a, "lighter"]]); } if (wh) spr(wh, x - p.s * .2, y + p.s * .24 + up, s2 * .65, s2 * .62, Math.max(0, e.hurt - .13) * 4 * a);
      } else { trail(x + p.s * .22, hy, p.s, e.kind, e.seed, a); if (e.kind === "armored") sharp(x + p.s * .04, hy - p.s * .02, p.s * 1.05, a, e.seed); note(im, x, hy, p.s, e.kind, e.seed, a, e.kind === "swift" ? 2 : 1); if (wh) spr(wh, x, hy, p.s * .65, p.s * .62, Math.max(0, e.hurt - .13) * 4 * a); }
      }; ow > 0 ? squash(x, boss ? y : hy, ow * ow * (boss ? .55 : 1), face) : face();
      const [tx, ty] = boss ? [x - w * .12, y + h * .42] : e.kind === "giant" ? [x + p.s * .05, y + p.s * .5] : [x, hy + p.s * .33];
      // 반동을 적용한 이번 프레임의 위치를 그대로 사용한다. 몸과 이름을 그릴 때 반동이 두 번 줄지 않게 한다.
      X.globalCompositeOperation = "source-over"; X.globalAlpha = 1; if (e.knock > 0) e.knock -= .016;
      return { e, tx, ty, a, s: p.s };
    }
    function enemyLabel(label) {
      if (!label) return;   // 아직 그림을 받지 못한 요괴
      const { e, tx, ty, a, s } = label;
      tagOf(e, tx, ty, a);   // 이름 바로 위에 체력 막대
      X.globalCompositeOperation = "source-over"; if (e.hp < e.max || e.kind === "boss") { const bw = Math.max(H * .09, s * .62), bh = Math.max(3.5, H * .012), bx = tx - bw / 2, by = ty - bh - H * .004, v = bw * e.hp / e.max; X.globalAlpha = a; X.fillStyle = "#14091f"; X.fillRect(bx - 1.5, by - 1.5, bw + 3, bh + 3); X.fillStyle = "#4a1a3c"; X.fillRect(bx, by, bw, bh); X.fillStyle = "#ff6a8c"; X.fillRect(bx, by, v, bh); X.fillStyle = "rgba(255,255,255,.4)"; X.fillRect(bx, by, v, bh * .4); }
    }
    /* (12/18 사용자 '셋이 차면 긴 음으로 공격할 수 있음을 알기 어렵다') 불꽃 길: 셋이 차면 입안에 불이 타오르고 입에서 요괴까지 길이 열림. 소리를 이으면 그 길이 불꽃으로 채워짐 */
    function lane(a) {
      const x0 = g.mx - H * .03, y0 = g.my, y1 = H * .52, len = W * 1.06 - x0, n = 24, yy = (u) => mix(y0, y1, sm(u, 0, .5)), ht = (u) => H * (.03 + .085 * sm(u, 0, .6)); X.globalCompositeOperation = "source-over";
      X.beginPath(); for (let i = 0; i <= n; i++) X.lineTo(x0 + len * i / n, yy(i / n) - ht(i / n)); for (let i = n; i >= 0; i--) X.lineTo(x0 + len * i / n, yy(i / n) + ht(i / n)); X.closePath(); const z = X.createLinearGradient(x0, 0, x0 + len, 0); z.addColorStop(0, "rgba(255,120,40,.55)"); z.addColorStop(1, "rgba(255,70,30,.16)"); X.globalAlpha = a; X.fillStyle = z; X.fill(); X.setLineDash([H * .03, H * .02]); X.lineDashOffset = -T * H * .25; X.strokeStyle = "#ffd08a"; X.lineWidth = Math.max(1, H * .006); X.stroke(); X.setLineDash([]);
      X.strokeStyle = "#fff0c8"; X.lineCap = X.lineJoin = "round"; X.lineWidth = H * .012; for (let k = 0; k < 6; k++) { const u = (k / 6 + T * .32) % 1, x = x0 + len * u, y = yy(u), r = ht(u) * .5; X.globalAlpha = a * Math.sin(Math.PI * u) * .9; X.beginPath(); X.moveTo(x - r * .5, y - r); X.lineTo(x + r * .5, y); X.lineTo(x - r * .5, y + r); X.stroke(); }   // 앞으로 흐르는 화살
      X.globalAlpha = 1;
    }
    // 같은 장면의 불꽃 결만 몸 위에 얇게 겹친다. 공격 또는 피격 동작은 다시 실행하지 않는다.
    const frontFlames = [];
    function drawFrontFlames() {
      if (!frontFlames.length) return;
      const b = bolt();
      for (const { x, y, angle, w, h, a, beam } of frontFlames) {
        X.save(); X.translate(x, y); X.rotate(angle); X.globalCompositeOperation = "source-over"; X.globalAlpha = a;
        if (beam) X.drawImage(b, 0, 0, b.width * .74, b.height, -w * .5, -h * .5, w, h);
        else X.drawImage(b, -w * .93, -h * .52, w, h);
        X.restore();
      }
    }
    function drawBeam() {   // 적룡 브레스: 기준음색 유지도에 따라 폭이 달라짐
      const L = LOOK[id], sh = sheet(L.pal); if (!sh) return; const x0 = g.mx - H * .03, y0 = g.my, y1 = H * .52, len = (W * 1.06 - x0) * reach, wd = H * (.075 + .1 * beamQ) * beamOn, at = (u) => [x0 + len * u, mix(y0, y1, sm(u, 0, .5)) + Math.sin(u * 9 - T * 11) * wd * .12];
      X.globalCompositeOperation = "source-over"; for (let i = 0; i < 26; i++) { const u = (i / 26 + T * .95) % 1, p = at(u), s = wd * (1.5 + u * 2.6) * (1 + .2 * Math.sin(i * 5 + T * 20)); cell(sh, 10 + (i * 7 + T * 24) % 8, p[0], p[1] + Math.sin(i * 2.4) * wd * .34, s * 1.35, i * 1.3, .85 * beamOn); }
      const b = bolt();
      if (b) {
        const bw = b.width * .74, h = wd * 3.1, w = h * bw / b.height;
        for (let k = 0; k < 6; k++) {
          const u = (k / 6 + T * 1.5) % 1, p = at(u), q2 = at(Math.min(1, u + .04));
          const angle = Math.atan2(q2[1] - p[1], q2[0] - p[0] + .01);
          const a = Math.sin(Math.PI * Math.min(1, u * 1.15 + .08)) * beamOn;
          X.save(); X.translate(p[0], p[1]); X.rotate(angle); X.globalAlpha = a * .95;
          X.drawImage(b, 0, 0, bw, b.height, -w * .5, -h * .5, w, h); X.restore();
          if (k % 2 === 0) frontFlames.push({ x: p[0], y: p[1], angle, w, h, a: a * .16, beam: true });
        }
      }
      X.globalCompositeOperation = "lighter"; X.lineCap = X.lineJoin = "round"; for (let k = 0; k < 4; k++) for (const [c, w, a] of [[L.c1, .2, .22], ["#fff0bc", .055, .8]]) { X.strokeStyle = c; X.globalAlpha = a * beamOn; X.lineWidth = wd * w; X.beginPath(); for (let i = 0; i <= 30; i++) { const u = i / 30, p = at(u), y = p[1] + Math.sin(u * (13 + k * 3) - T * (17 + k * 2) + k * 1.7) * wd * .34 * sm(u, 0, .25); i ? X.lineTo(p[0], y) : X.moveTo(p[0], y); } X.stroke(); }
      spr(soft(L.c1), x0, y0, H * .5, H * .5, .6 * beamOn); if (rnd() < .6) { const p = at(rnd()); sparks(p[0], p[1], 2, L.c3, H * .5); }
    }
    function shotFade(s) {
      const end = s.start + s.travel * s.end;
      return s.t < s.wind ? 0 : 1 - sm(s.t, end, end + .22);
    }
    function shot(s) {   // 빛의 용: 여의주에서 나와 방어선을 지나는 때가 엔진의 명중 시각과 같음
      // 금룡의 넓은 섬광과 청룡의 중첩 연사만 감광한다. 적룡·명중 시각은 유지.
      const strength = id === "gold" ? .8 : id === "blue" ? .68 : 1;
      const L = LOOK[id], b = bolt(); if (!b || s.t < s.wind) return; const t1 = s.start + s.travel * s.end, pre = cl((s.t - s.wind) / Math.max(.01, s.start - s.wind), 0, 1), u = cl((s.t - s.start) / s.travel, 0, s.end + .12), fade = shotFade(s) * strength; if (fade <= 0) return;
      const hx = s.t < s.start ? mix(g.ox, g.defX, pre) : g.defX + u * (g.endX - g.defX), k = sm((hx - g.ox) / (W * .34), 0, 1), hel = s.helix != null ? Math.sin(s.t * 19 + s.helix) * H * .13 * k : 0, hy = mix(g.oy, H * .52, k) + s.y * k + hel, h = s.h * (.35 + .65 * sm(s.t, s.wind, s.start + .06)), w = h * b.width / b.height, len = Math.min(hx - g.ox, w * 1.5 + H * .2);
      X.globalCompositeOperation = "lighter"; X.lineCap = "round";
      if (s.main || (s.tier > 1 && s.helix == null)) for (const [c, m, a] of [[L.c2, 1.9, .16], [L.c1, 1, .24], [L.c3, .26, .5]]) { const z = X.createLinearGradient(g.ox, 0, hx + 1, 0), r = hex(c); z.addColorStop(0, rgba(r, .1)); z.addColorStop(.7, rgba(r, .7)); z.addColorStop(1, rgba(r, 1)); X.globalAlpha = a * fade; X.strokeStyle = z; X.lineWidth = h * (.2 + s.tier * .05) * m; X.beginPath(); X.moveTo(g.ox, g.oy); X.quadraticCurveTo(mix(g.ox, hx, .4), mix(g.oy, hy, .85), hx - h * .3, hy); X.stroke(); }
      for (let i = 0; i < s.rib; i++) ribbon(hx - h * .3, hy, len * 1.25, h * (.28 + i * .07), h * .085, i * 2.1 + (s.helix || 0), i % 2 ? L.c2 : L.c1, .85 * fade, 6 + i * 2);
      spr(soft(L.c1), hx - h * .2, hy, h * 2.4, h * 1.6, (s.main ? .42 : .2) * fade);
      const angle = Math.atan2(hel * .3, H);
      for (let i = 3; i >= 0; i--) {
        const x = hx - i * h * .16; if (x < g.ox - h * .4) continue;
        const height = h * (1 + Math.sin(s.t * 40 + i) * .03);
        // 잔상 하나만 앞으로 보낸다. 청룡은 최대 9발이 겹쳐 더 약하게 비춘다.
        if (i === 1) { frontFlames.push({ x, y: hy, angle, w, h: height, a: fade * (s.helix == null ? .15 : .075) }); continue; }
        X.save(); X.translate(x, hy); X.rotate(angle); X.globalCompositeOperation = i ? "lighter" : "source-over";
        X.globalAlpha = fade * (i ? .2 - i * .045 : 1); X.drawImage(b, -w * .93, -height * .52, w, height); X.restore();
      }
      if (s.t < t1) { sparks(hx - h * .3, hy, s.main ? 4 : 1, L.c1, H * .5); if (s.main && rnd() < .4) add({ k: "boom", x: hx - h * rnd(.5, 1.5), y: hy + rnd(-.34, .34) * h, s: h * rnd(.3, .55), pal: L.pal, life: .4, r: rnd(TAU), a: .42 * strength }); }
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
        else if (p.k === "ouch") {   // 쓰러지기 직전의 비명 지르는 얼굴
          const e = p.e, im = wince(srcOf(e.kind)), a = 1 - sm(u, .45, 1), z = p.s * (1 + .22 * sm(u, 0, .35)); if (im) squash(p.x, p.y, 1 - u * .6, () => { if (e.kind === "boss") { X.globalCompositeOperation = "source-over"; spr(im, p.x, p.y, z * im.width / im.height, z, a); X.globalCompositeOperation = "lighter"; spr(im, p.x, p.y, z * im.width / im.height, z, a * .7); } else note(im, p.x, p.y + p.s * .16, z * (BIG[e.kind] ? .82 : 1), e.kind, e.seed, a, e.kind === "swift" ? 2 : e.kind === "giant" ? 0 : 1); X.globalAlpha = 1; });
        }
        else if (p.k === "calm") { const n = 26, v = 1 - sm(u, 0, .5), pt = []; for (let i = 0; i <= n; i++) pt.push([p.x - p.s / 2 + i / n * p.s, p.y + shaky(i / n, p.r, 1) * p.s * .12 * v]); const a = 1 - sm(u, .6, 1); line(pt, [["#5dff3a", p.s * .05, .3 * a, "lighter"], [v > .4 ? "#ff6ae0" : "#b8ff5a", p.s * .016, a, "lighter"]]); }
        else if (p.k === "mote") spr(glow(p.c), p.x + Math.sin(p.t * 6 + p.s) * 2, p.y, p.s, p.s, Math.sin(u * Math.PI));
        else if (p.k === "suck") { const k = u * u; spr(glow(p.c), mix(p.x, g.ox, k), mix(p.y, g.oy, k), p.s * (2 - u), p.s * (2 - u), .3 + u * .7); }
        else if (p.k === "smoke") { const im = A("smoke"); if (!im) continue; const z = im.height, s = p.s * (.6 + u * .9); X.save(); X.translate(p.x, p.y); X.rotate(p.r); X.globalAlpha = Math.sin(Math.min(1, u * 3) * Math.PI / 2) * (1 - u) * .55; X.drawImage(dark(im), p.f * z, 0, z, z, -s / 2, -s / 2, s, s); X.restore(); }
        else { X.save(); X.translate(p.x, p.y); X.rotate(p.r); X.globalAlpha = 1 - u * u; X.beginPath(); for (let k = 0; k < p.n; k++) { const a = k / p.n * TAU, r = p.s * (k % 2 ? .55 : 1.1); X.lineTo(Math.cos(a) * r, Math.sin(a) * r * .7); } X.closePath(); X.fillStyle = "#170a26"; X.fill(); X.strokeStyle = "#e468ff"; X.lineWidth = Math.max(.8, p.s * .16); X.stroke(); X.restore(); }
      }
      X.globalAlpha = 1; X.globalCompositeOperation = "source-over";
    }
    /* (12/18 사용자 '에너지가 차오를수록 더 강렬하게 빛나게') 찰수록 하얗게 달아오르는 속 · 넓어지는 빛무리 · 빛줄기 · 성벽에 비치는 빛 · 25·50·75%마다 번쩍 */
    function blaze(x, y, e, un) {
      const L = LOOK[id], R = g.or, hot = e * e, k = (1 - un * .55) * (calm ? .75 : 1), pu = 1 + Math.sin(T * (3 + e * 7)) * (calm ? .02 : .03 + e * .05); X.globalCompositeOperation = "lighter";
      spr(soft(L.c1), x, y, R * (3 + e * 5.5) * pu, R * (3 + e * 5.5) * pu, (.15 + e * .75) * k); spr(soft(L.ring), x, y, R * (4 + e * 7) * pu, R * (3 + e * 5) * pu, hot * .55 * k); spr(soft("#ffffff"), x, y, R * (1 + e * 1.7) * pu, R * (1 + e * 1.7) * pu, hot * e * .95 * k); spr(soft(L.ball === "r" ? "#ff5a1e" : "#3f7bff"), x, y, R * 2.3, R * 2.3, Math.min(e, 1 - e * .5) * 1.1 * k);
      if (e > .3) { const z = (e - .3) / .7, n = q < .9 ? 8 : 14; X.save(); X.translate(x, y); X.rotate(T * .22); for (let i = 0; i < n; i++) { X.rotate(TAU / n); const len = R * (1.5 + z * (1.5 + .9 * Math.sin(T * 4.3 + i * 2.4))), w = R * (.05 + z * .06); X.globalAlpha = cl((.16 + z * .4) * (.65 + .35 * Math.sin(T * 6 + i * 1.7)) * k, 0, 1); X.fillStyle = i % 2 ? L.c3 : L.c1; X.beginPath(); X.moveTo(R * .75, -w); X.lineTo(len, 0); X.lineTo(R * .75, w); X.fill(); } X.restore(); }
      X.strokeStyle = L.c3; X.lineWidth = R * (.03 + e * .07); X.globalAlpha = (.2 + e * .75) * k; X.beginPath(); X.arc(x, y, R * 1.04 * pu, 0, TAU); X.stroke();
      spr(glow(L.c3), x, y, R * (3 + e * 7), R * (.1 + e * .12), hot * .8 * k); spr(soft(L.c1), x, g.wall + R * .12, R * (4 + e * 6), R * .9, hot * .6 * k);
      if (!un && rnd() < e * .7 * q) { const a = rnd(TAU); add({ k: "spark", x: x + Math.cos(a) * R, y: y + Math.sin(a) * R, vx: Math.cos(a) * H * .25 * (.5 + e), vy: Math.sin(a) * H * .25 * (.5 + e) - H * .12, dr: 1.5, g: -H * .1, life: rnd(.35, .75), s: H * rnd(.005, .011), c: rnd() < .5 ? L.c1 : L.c3 }); }
      const st = e >= .75 ? 3 : e >= .5 ? 2 : e >= .25 ? 1 : 0; if (st > stage) { ring(x, y, H * (.3 + st * .13), L.c3, .5); sparks(x, y, 6 + st * 5, L.c1, H * (.5 + st * .15)); light(L.c1, .05 + st * .035, .25); } stage = st;
      X.globalAlpha = 1; X.globalCompositeOperation = "source-over";
    }
    const wrap = (x, w) => ((x % w) + w) % w, prune = (a, f) => { for (let i = a.length; i--;) if (f(a[i])) a.splice(i, 1); };

    /* st = { eng|null, E, beam, quality, unstable 0~1, charging } */
    function frame(dt, st) {
      frontFlames.length = 0;
      fps.push(dt); fpsT += dt; if (fps.length > 5 && fpsT > .8) { const m = fpsT / fps.length; fps = []; fpsT = 0; if (m > .0235 && (q > .5 || dprNow > 1)) { const f = m > .045 ? .6 : .85; q = Math.max(.4, q * f); cap = Math.max(1, dprNow * f); resize(W, H); } }   // 느린 폰: 해상도·알갱이를 줄임
      const vd = dt * (slow > 0 ? .35 : 1), L = LOOK[id], eng = st.eng; if (slow > 0) slow -= dt; T += vd; vdt = st.paused ? 0 : vd;   // 느린 화면은 그림에만 — 엔진·소리 분석 시계와 무관
      if (!st.paused) later.forEach((x) => { x.t -= dt; if (x.t <= 0) x.f(); }); prune(later, (x) => x.t <= 0);
      // 세 번째 성공 프레임에 여의주·불씨 셋을 발사 안내와 동시에 밝힌다.
      if (id === "red" && st.ready) orbE = st.E;
      orbE += (st.E - orbE) * (st.E < orbE - 40 ? 1 : 1 - Math.exp(-dt * 14)); shake *= Math.exp(-dt * 7.5); zoom *= Math.exp(-dt * 3); hurt = Math.max(0, hurt - dt * 2.6); wind = Math.max(0, wind - dt * 5); dim = Math.max(0, dim - dt * .7); wob = Math.max(0, wob - dt * 3); eyeUp = Math.max(0, eyeUp - dt); roar = st.beam ? .2 : Math.max(0, roar - dt); beamOn = st.beam ? Math.min(1, beamOn + dt * 7) : Math.max(0, beamOn - dt * 5); beamQ += ((st.quality == null ? .7 : st.quality / 100) - beamQ) * .1;
      X.setTransform(dprNow, 0, 0, dprNow, 0, 0); X.globalCompositeOperation = "source-over"; X.globalAlpha = 1; X.save(); g.sx = rnd(-1, 1) * shake; g.sy = rnd(-1, 1) * shake * .7; X.translate(g.sx, g.sy); if (zoom > .0005) { X.translate(g.ox, g.oy); X.scale(1 + zoom, 1 + zoom); X.translate(-g.ox, -g.oy); }
      const bg = A(hero ? "bg" : field) || A(hero ? "bg" : "night"); if (bg) { const r = bg.width / bg.height, h = Math.max(hero ? H * 1.03 : (g.wall + 30 * g.s) * 1.02, W * 1.02 / r), w = h * r; X.drawImage(bg, W * 1.01 - w + Math.sin(T * .05) * H * .012, hero ? -H * .012 : g.wall + 30 * g.s - h, w, h); } else { X.fillStyle = "#15183a"; X.fillRect(-20, -20, W + 40, H + 40); }
      const sk = A("smoke"); if (sk) { const z = sk.height; X.globalCompositeOperation = "lighter"; fog.forEach((f) => { f.x = wrap(f.x + f.v * vd + f.s, W + f.s * 2) - f.s; X.globalAlpha = f.a * .45; X.drawImage(sk, f.f * z, 0, z, z, f.x - f.s, f.y - f.s * .3, f.s * 2, f.s * .6); }); X.globalCompositeOperation = "source-over"; }
      const wl = A("wall"); if (wl && !hero) { const s = g.s, w = wl.width * s, h = wl.height * s; X.globalAlpha = 1; if (g.wall + h < H + 30) X.drawImage(wl, 4, wl.height - 3, wl.width - 8, 2, -30, g.wall + h - 2, W + 60, H); for (let x = -w * .3; x < W + 30; x += w) X.drawImage(wl, x, g.wall, w + .7, h); }
      if (dim > 0) { X.globalAlpha = Math.min(.62, dim); X.fillStyle = L.dim; X.fillRect(-30, -30, W + 60, H + 60); X.globalAlpha = 1; } if (vortex) swirl(vd);
      particles(vd, true);
      if (hero) { const ia = A(id + "_a"), ic = A(id + "_ac"), R = g.or * (.34 + .72 * Math.pow(orbE / 100, .8)); X.globalCompositeOperation = "lighter"; spr(soft(L.c1), g.ox + g.or, g.oy - g.or, H * 1.25, H * 1.1, .12 + orbE / 100 * .25); X.globalCompositeOperation = "source-over"; if (ia) dragon0(ia, 1); X.globalCompositeOperation = "lighter"; spr(soft(L.eye), g.ex, g.ey, H * .2, H * .13, .35 + .15 * Math.sin(T * 2) + eyeUp * .9); X.globalCompositeOperation = "source-over"; orb0(g.ox, g.oy, R, orbE); if (ic) { X.globalAlpha = 1; X.drawImage(ic, g.x0, g.y0, ic.width * g.s, ic.height * g.s); } X.globalCompositeOperation = "lighter"; spr(soft(L.c1), g.ox, g.oy, R * 3.2, R * 3.2, orbE / 100 * .32); X.globalCompositeOperation = "source-over"; X.globalAlpha = 1; } else {
      /* 용 */
      const ia = A(id + "_n"), rk = sm(roar, 0, .16); X.globalCompositeOperation = "lighter"; spr(soft(L.ring), g.ox, g.oy - g.or * 1.4, H * 1.2, H, .12 + orbE / 100 * .22); X.globalCompositeOperation = "source-over"; if (ia) dragon(pain > T && wince(id + "_n") || ia, 1);
      X.globalCompositeOperation = "lighter"; if (hurt > 0) spr(soft("#ff2a4a"), g.ox, g.oy - H * .12, H * 1.3, H * 1.2, hurt * .5); spr(soft(L.eye), g.ex, g.ey, H * .16, H * .1, .2 + .12 * Math.sin(T * 2) + eyeUp * .9 + rk * .6); if (eyeUp > 0 || rk > .2) spr(glow("#ffffff"), g.ex, g.ey, H * .32, H * .016, Math.min(.9, eyeUp + rk * .5)); if (rk > 0) spr(soft(L.c1), g.mx, g.my, H * .5, H * .4, rk * .5); X.globalCompositeOperation = "source-over"; X.globalAlpha = 1;
      /* 여의주 → 그 앞의 윗니 */
      const full = orbE > 99.5; if (full && !st.beam) { fullT -= dt; if (fullT <= 0) { fullT = calm ? .7 : .3; ring(g.ox, g.oy, H * .75, L.c3, .5); sparks(g.ox, g.oy, calm ? 6 : 14, L.c1, H * .9); if (!calm) { const a = rnd(TAU); arc(g.ox, g.oy, g.ox + Math.cos(a) * H * .45, g.oy + Math.sin(a) * H * .4, 2); bump(.006); } } }
      const un = st.unstable || 0, e = orbE / 100, R = g.or * (full ? 1.04 + Math.sin(T * 8) * .03 : .36 + .64 * Math.pow(e, .8)) * (1 + Math.sin(T * 3.1) * .012) * (1 - wind * .25); orb(g.ox + (un * .9 + wob) * Math.sin(T * 47) * H * .006, g.oy + un * Math.cos(T * 39) * H * .005, R, orbE, un * cl(e * 2, 0, 1));
      if (st.charging && rnd() < .7) { const a = rnd(TAU), r = H * rnd(.16, .34); add({ k: "suck", x: g.ox + Math.cos(a) * r, y: g.oy + Math.sin(a) * r, life: rnd(.35, .6), s: H * rnd(.006, .013), c: rnd() < .5 ? L.c1 : L.c3 }); }
      if (un > .3 && e > .1 && rnd() < .5) add({ k: "mote", x: g.ox + rnd(-1, 1) * R, y: g.oy + rnd(-1, 1) * R, vx: rnd(-.25, .25) * H, vy: rnd(-.3, .05) * H, life: .5, s: H * .012, c: L.c1 });
      const tooth = A(id + "_nc"); if (tooth) dragon(tooth, 1, true); if (e > .02) blaze(g.ox, g.oy, e, un); if (id === "red" && !st.beam) embers(g.ox, g.oy, orbE); }
      laneA = mix(laneA, st.ready ? 1 : 0, 1 - Math.exp(-dt * (st.ready ? 12 : 8))); reach = st.beam ? Math.min(1, Math.max(.25, reach) + dt * 2.6) : beamOn > 0 ? reach : 0; if (id === "red" && laneA > .02) { lane(laneA * (.75 + .25 * Math.sin(T * 7))); X.globalCompositeOperation = "lighter"; const sh = sheet(L.pal); spr(soft("#ff7a2c"), g.mx, g.my, H * .42, H * .34, laneA * .9); if (sh) for (let i = 0; i < 3; i++) cell(sh, 5 + (T * 16 + i * 6) % 10, g.mx + H * .015 * i, g.my, H * (.2 - i * .04), i * 2, laneA * .9); }
      X.globalCompositeOperation = "lighter"; if (beamOn > 0) drawBeam();
      if (howl > 0) {   // 포효 물결: 입 앞으로 퍼지는 부채꼴 겹
        howlT += dt; howl = howlT < .12 ? 1 : Math.max(0, 1 - (howlT - .12) / .95); if (!calm) shake = Math.max(shake, H * .011 * howl); X.globalCompositeOperation = "lighter"; X.lineCap = "round"; const mx = g.mx + H * .05, my = g.my + H * .01;
        for (let i = 0; i < 9; i++) { const u = (howlT * 1.9 + i / 9) % 1, rr = H * (.06 + u * 1.5), a = howl * (1 - u) * .75; if (howlT < u * .45) continue; for (const [c, w, o] of [[L.c1, .03, .45], ["#ffffff", .007, .9]]) { X.strokeStyle = c; X.globalAlpha = cl(a * o, 0, 1); X.lineWidth = H * w * (1 - u * .5); X.beginPath(); X.ellipse(mx, my, rr, rr * .82, .2, -.62, .72); X.stroke(); } }
        spr(soft("#ffffff"), mx - H * .03, my, H * .5 * howl, H * .4 * howl, howl * .7); for (let i = 0; i < 3 * q; i++) { const an = rnd(-.5, .65), v = H * rnd(.7, 1.9); add({ k: "spark", x: mx, y: my, vx: Math.cos(an) * v, vy: Math.sin(an) * v, dr: 1.6, g: H * .2, life: rnd(.4, .9), s: H * rnd(.008, .018), c: rnd() < .5 ? L.c1 : L.c3 }); }
      }
      particles(vd, false); shots.forEach((s) => { s.t += dt; shot(s); }); prune(shots, (s) => s.t > 1.5);   // 빛의 용은 폭발보다 앞에
      X.globalCompositeOperation = "lighter"; X.lineJoin = "round"; arcs.forEach((a) => { a.t += vd; if (a.t < a.life) zap(a); }); prune(arcs, (a) => a.t >= a.life); X.globalCompositeOperation = "source-over";
      pows.forEach((p) => { p.t += dt; drawPow(p); }); prune(pows, (p) => p.t > .62);
      // 주 공격 → 살아 있는 요괴 → 옅은 불꽃 결 → 화면 효과 → 이름과 체력 막대.
      const labels = eng && eng.S.enemies.filter((e) => e.hp > 0).sort((a, b) => SIZE[b.kind] - SIZE[a.kind] || b.x - a.x).map(enemy);
      drawFrontFlames();
      X.fillStyle = "#ff9fd2"; petals.forEach((p) => { p.x = wrap(p.x - p.v * 1.5 * vd, W + 40); p.y = wrap(p.y + p.v * vd, H + 20); p.a += p.w * vd; X.save(); X.translate(p.x - 20, p.y - 10); X.rotate(p.a); X.scale(1, .45 + .4 * Math.sin(p.a * 1.7)); X.globalAlpha = .75; X.beginPath(); X.ellipse(0, 0, p.s, p.s * .6, 0, 0, TAU); X.fill(); X.restore(); });
      X.textAlign = "center"; X.lineWidth = H * .012; X.strokeStyle = "#2a0f33"; X.fillStyle = "#ffe9a0"; nums.forEach((n) => { n.t += vd; X.globalAlpha = 1 - sm(n.t, .35, .8); X.font = `800 ${H * .052 * (1 + .5 * (1 - sm(n.t, 0, .12)))}px Jua,sans-serif`; const y = n.y - n.t * H * .1; X.strokeText(n.v, n.x, y); X.fillText(n.v, n.x, y); }); prune(nums, (n) => n.t > .8);
      if (flash || st.low) {
        // 화면 전체 효과에만 흔들림·확대를 풀고, 이름표는 몸과 같은 변환으로 그린다.
        X.save(); X.setTransform(dprNow, 0, 0, dprNow, 0, 0); X.globalAlpha = 1;
        if (flash) { flash.t += dt; const a = flash.a * (1 - flash.t / flash.life); if (a <= 0) flash = null; else { X.globalCompositeOperation = "lighter"; X.globalAlpha = a; X.fillStyle = flash.c; X.fillRect(0, 0, W, H); X.globalCompositeOperation = "source-over"; X.globalAlpha = 1; } }
        if (st.low) { const r = X.createRadialGradient(W / 2, H / 2, H * .5, W / 2, H / 2, W * .62); r.addColorStop(0, "rgba(255,30,70,0)"); r.addColorStop(1, `rgba(255,30,70,${.3 + .14 * Math.sin(T * 5)})`); X.fillStyle = r; X.fillRect(0, 0, W, H); }   // 체력 막대 대신: 30% 아래면 화면 가장자리가 붉게
        X.restore();
      }
      if (labels) labels.forEach(enemyLabel);
      X.restore();
    }
    const playArt = (d) => ["night", "wall", d + "_n", d + "_nc", "orb_" + LOOK[d].ball];
    layout();
    return {
      resize, frame, on, ePos, face: wince, geo: () => g, info: () => ({ q, dpr: dprNow, particles: P.length }),
      load: (d) => Promise.all(["bg", d + "_a", d + "_ac", "orb", "smoke"].map(img)).then(() => { playArt(d).forEach((n) => img(n).catch(() => {})); }),   // 고르기 화면 그림이 먼저, 노는 화면 그림은 뒤이어 미리
      warm: (d) => Promise.all(fight(d).map(img)), loadPlay: (d) => Promise.all(fight(d).map(img)).then(() => { sheet(LOOK[d].pal); sheet("violet"); if (id === d) bolt(); ["e_note", "e_note2", "e_boss"].forEach((n) => { white(n); wince(n); }); wince(d + "_n"); const c = LOOK[d]; [c.c1, c.c2, c.c3, c.ring, "#ffffff", "#d56bff", "#ffd98a", "#e07bff", "#ffe9a8"].forEach((k) => { glow(k); soft(k); hoop(k); });
        X.globalAlpha = .01; [...Object.keys(art).map(A), ...Object.values(sheets), ...Object.values(bolts), ...Object.values(whites), ...Object.values(faces)].forEach((m) => { if (m) X.drawImage(m, 0, 0, 2, 2); }); X.globalAlpha = 1; }),   // 첫 발사 때 그림 풀기·올리기로 멈칫하지 않게 미리 한 번씩
      setDragon(d) { id = d; ring(g.ox, g.oy, H * .9, LOOK[d].c1, .6); eyeUp = 1; }, setHero(v) { if (hero !== !!v) { hero = !!v; orbE = stage = 0; layout(); } }, setField(n) { field = n || "night"; return img(field).catch(() => {}); /* 못 받으면 밤 전장 그대로 */ }, setCalm(v) { calm = !!v; }, roar(s) { roar = s; eyeUp = 1; },
      clear() { P.length = shots.length = arcs.length = nums.length = pows.length = later.length = 0; vortex = flash = null; roar = howl = beamOn = dim = shake = slow = 0; }
    };
  };
})(typeof window !== "undefined" ? window : this);
