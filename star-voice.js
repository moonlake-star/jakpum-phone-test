/* 🌟 별을 부르는 소리(2026-12-13 사용자 시안 승인 '구현해') — 연습 천재 게임 탭의 보컬 게임. 목소리 높이로 우주선을 움직여 별을 모음
   필수 규칙(쉬움): 무음 = 지금 높이 유지 + 앞으로는 계속 감(추락 없음). 쉬는 중에도 별을 만나면 똑같이 1개
   (12/14 사용자 '특정 난이도 이상에선 음을 안 내면 점점 내려가게 · 고르게 유지하면 게이지가 차서 운석을 레이저로' → 시안 → '구현해') 난이도 셋: 보통·어려움은 오래 쉬면 내려가고 별 길을 막는 큰 바위가 있음. 레이저는 모두 있음
   (12/13 사용자 '장애물을 못 피하면 HP가 줄고, 별을 먹으면 어느 정도 회복') 바위 = HP 감소, 별 = 회복, HP가 다하면 거기서 착륙(모은 별은 그대로 남음)
   음정 엔진은 연습 천재 것(yin·octFix·소음 기준)을 host로 받아 그대로 씀. 높이 규칙 step()만 게임 전용(onsetGate·calm은 늦어져서 안 씀)
   마이크: 이 게임을 시작할 때 따로 켜고 끝·뒤로·화면 꺼짐마다 완전히 끔. 녹음·저장·전송 없음(숫자만: 한 시간·별 수·높이별 별)
   저장: sn_play.star = { n 판, stars 모은 별 합, day, best 그날 최고, bd 난이도별 그날 최고, dif 난이도, c 편한 음, cd 편한 음 날짜, fx } · 한 판 기록은 game-log.js 'star'
   게임 설계(별 수·높이)를 바꾸면 game-log.js score()와 서버 PLAY_G/PLAY_NUM, growth-badges.js도 함께 */
(function (G) {
  "use strict";
  const cl = (x, a, b) => Math.max(a, Math.min(b, x));
  /* ── 높이 규칙(순수 계산): m = 가운데에서 몇 반음(없으면 null), lv = 소리 크기(조용함 기준의 배수 × 0.2) ── */
  const O = { hold: .2, far: 2.5, conf: .05, wake: .08, on: .3, off: .15, tau: .09, max: 18, stop: .02, fade: .5 };   // 시작값 — 갤럭시 실제 목소리로 조정
  /* (12/13 사용자 '우주선 더 작게 · 앞 구간 훨씬 길게 · 음정 조절 더 세분화') 세 칸(4반음씩) → 편한 음을 '도'로 한 일곱 음(라시도레미파솔), 앞은 2.8초 → 약 9초(12/14 사용자 '오케이 다 진행' — 가로 화면. 세로로 들면 화면을 90도 돌려 그림)
     별은 다섯 개짜리 짧은 노래 여섯 줄(한 줄 3.6초) + 줄 사이 숨 쉴 자리. 이어지는 별은 계단 하나(또는 같은 음)씩만 */
  const DEG = [[-3, "라"], [-1, "시"], [0, "도"], [2, "레"], [4, "미"], [5, "파"], [7, "솔"]], LO = -4, HI = 8, TUNE = [[0, 2, 4, 2, 0], [0, -1, -3, -1, 0], [0, 2, 4, 5, 4], [4, 5, 7, 5, 4], [4, 2, 0, -1, -3], [-1, 0, 2, 4, 2]];
  const LEAD = 4.2, NOTE = .9, LINE = 6, STAR = TUNE.flatMap((l, i) => l.map((m, k) => ({ t: LEAD + i * LINE + k * NOTE, m }))), LANE = STAR.map((x) => x.m), DUR = 40, PX = 28, SX = 128, SPD = 84, VH = 430, REACH = .85, NEAR = .28 * SPD;   // REACH = 이 반음 안이면 별에 닿음
  const ship0 = () => ({ y: 0, v: 0, tgt: 0, ref: null, cand: null, ct: 0, quiet: 9, rest: true, pk: 0 });
  function step(s, m, lv, dt, o = O) {
    if (!(dt > 0)) return s;
    let ok = false;
    if (m == null || !Number.isFinite(m) || lv < (s.rest ? o.on : Math.max(o.off, s.pk * .15))) { s.cand = null; s.ct = 0; }   // 무음, 또는 목소리보다 훨씬 작은 소리
    else {
      ok = !s.rest && s.ref != null && Math.abs(m - s.ref) <= o.far;   // 부르던 음 근처면 바로 따라감
      if (!ok) { s.ct = s.cand != null && Math.abs(m - s.cand) <= 1.5 ? s.ct + dt : 0; s.cand = m; ok = s.ct >= (s.rest ? o.wake : o.conf); }   // 먼 음·쉬다 낸 소리는 잠깐 이어져야 인정
    }
    if (ok) {
      s.quiet = 0; s.rest = false; s.pk = Math.max(lv, s.pk * Math.exp(-dt / o.fade)); s.ref = m; s.cand = null; s.ct = 0;
      if (lv >= s.pk * .6) s.tgt = cl(m, LO, HI);   // 말끝에 갑자기 작아지며 처지는 음은 무시(최근 크기는 0.5초쯤이면 잊어서, 여리게 부르는 낮은 음은 곧 따라감)
      const c = cl((s.tgt - s.y) * (1 - Math.exp(-dt / o.tau)), -o.max * dt, o.max * dt); s.y += c; s.v = c / dt;
    } else if (s.rest) s.quiet += dt;
    else {   // 끊기면 곧바로 부드럽게 멈추고, hold 초가 지나면 숨으로 봄
      s.quiet += dt; s.v *= Math.exp(-dt / o.stop); s.y = cl(s.y + s.v * dt, LO, HI);
      if (s.quiet >= o.hold) { s.rest = true; s.v = 0; s.tgt = s.y; s.ref = null; s.pk = 0; }
    }
    return s;
  }
  /* (12/14 사용자 '음정 인식이 서투른 듯') 실제 노래 두 곡으로 잼: 폰에서 조금 떨어진 목소리(크기 .015)는 문턱이 높아 56%만 따라갔음.
     크기 대신 '음이 또렷한지'로 가림. 1300Hz 위를 깎아 숨·효과음(3kHz 위 종소리)은 음으로 안 잡힘. sens = 연습 화면의 마이크 민감도(1 = 보통) */
  const EAR = { min: .003, lp: 1300, thr: .3, wake: .8, on: .7, floor: 2.2, top: .03 };
  let lpBuf = null;
  function listen(buf, sr, floor, sens, rest, yin, o = EAR) {   // → { r 크기, m 반음 번호|null, lv }
    const n = buf.length, k = 1 - Math.exp(-2 * Math.PI * o.lp / sr); if (!lpBuf || lpBuf.length !== n) lpBuf = new Float32Array(n); let a = buf[0], b = a, r = 0;
    for (let i = 0; i < n; i++) { a += k * (buf[i] - a); b += k * (a - b); lpBuf[i] = b; r += b * b; } r = Math.sqrt(r / n); const gate = Math.max(o.min * sens, floor); let m = null;
    if (r > gate) { const y = yin(lpBuf, sr, o.thr); if (y && y.clarity > (rest ? o.wake : o.on)) m = 69 + 12 * Math.log2(y.freq / 440); } return { r, m, lv: r / gate * .3 };
  }
  /* 첫 소리·편한 음: 비슷한 높이(±1.5반음)가 need초 이어지면 그 가운데값 */
  const med = (a) => { const v = a.slice().sort((x, y) => x - y); return v[Math.floor(v.length / 2)]; };
  function center(c, m, lv, dt, need) {
    if (m == null || lv < O.on) { c.gap = (c.gap || 0) + dt; if (c.gap > .12) { c.a = []; c.t = 0; } return null; }
    c.gap = 0; if (c.a && c.a.length && Math.abs(m - med(c.a)) > 1.5) { c.off = (c.off || 0) + dt; if (c.off < .1) return null; c.a = []; c.t = 0; } c.off = 0;
    (c.a = c.a || []).push(m); c.t = (c.t || 0) + dt; return c.t >= need ? med(c.a) : null;
  }
  const yOf = (m) => VH / 2 - (m - 2) * PX, starX = (i, t) => SX + (STAR[i].t - t) * SPD, degOf = (y) => DEG.reduce((a, d) => Math.abs(d[0] - y) < Math.abs(a[0] - y) ? d : a);
  /* 바위: 별 길에서 2.6반음 넘게 떨어진 곳에만 둠(별을 따라 부르면 절대 안 부딪힘) · 줄 사이 숨 쉬는 자리에는 없음. [줄, 몇 번째 별 때, 높이] */
  const ROCK = [[0, 2, .4], [1, 1, 3.4], [1, 2, .4], [1, 3, 4.4], [2, 1, -2], [2, 2.5, .6], [2, 3, 8], [3, 0, .6], [3, 1, 1.4], [3, 2, 3.4], [3, 3, .6], [4, 0, 7.4], [4, 1, 5.4], [4, 2, 3.4], [4, 3, 3], [4, 4, .4], [5, 1, 4], [5, 2, 5.4], [5, 3, .6], [5, 4, 5.4]].map(([l, k, m]) => ({ t: LEAD + l * LINE + k * NOTE, m }));
  /* 난이도: grace초 넘게 쉬면 초당 fall반음 내려감(줄 사이 숨은 1초 남짓이라 보통은 거의 안 내려감) · big = 큰 바위가 별 길을 막는 줄. 큰 바위 가까이의 작은 바위는 뺌. 내려가는 난이도는 줄 첫 별의 바위도 뺌(숨 쉬다 내려간 자리에서 바로 부딪히지 않게). 숫자는 시작값(실제 목소리로 조정) */
  const DIFF = [{ n: "쉬움", grace: Infinity, fall: 0, big: [], tip: "쉬어도 높이는 그대로예요" }, { n: "보통", grace: 1, fall: 1, big: [1, 3], tip: "오래 쉬면 천천히 내려가고 큰 바위가 나와요" }, { n: "어려움", grace: .6, fall: 2, big: [1, 3, 5], tip: "쉬면 빨리 내려가고 큰 바위가 더 나와요" }];
  const rocksOf = (dif) => { const B = DIFF[dif].big.map((l) => ({ t: LEAD + l * LINE + 2.5 * NOTE, m: (TUNE[l][2] + TUNE[l][3]) / 2, r: 1.5, b: 1 })); return ROCK.filter((q) => !(DIFF[dif].fall && (q.t - LEAD) % LINE < .1) && !B.some((b) => Math.abs(b.t - q.t) < 1.2)).concat(B).sort((a, b) => a.t - b.t); };
  /* 레이저: 최근 win초 음높이의 폭이 tol반음 안이면 '고르게' → full초 모이면 가득. 흔들리거나 쉬면 멈추기만(줄지 않음). 별 높이와 맞았는지는 안 봄
     가득 찬 채 앞길 ahead초 안에 바위가 오면 스스로 쏨(❤+hp). 큰 바위가 save초 안에 또 오면 작은 바위에는 아낌 */
  const LZ = { win: .35, tol: .7, full: 2.5, ahead: 1.5, hp: 10, save: 6 };
  function steady(g, m, lv, dt) {
    const S = g.S; g.even = false; if (m == null || S.rest || S.quiet > 0) { g.pit = []; return; }
    g.pit.push([g.t, m]); while (g.pit[0][0] < g.t - LZ.win) g.pit.shift(); const v = g.pit.map((q) => q[1]).sort((a, b) => a - b), c = v.length >= 10 ? 1 : 0;   // 양 끝 하나씩은 튄 값으로 보고 뺌
    if (g.t - g.pit[0][0] >= LZ.win * .85 && v[v.length - 1 - c] - v[c] <= LZ.tol) { g.even = true; g.es += dt; g.e = Math.min(1, g.e + dt / LZ.full); }
  }
  const HP = { max: 100, hit: 22, star: 5, line: 10, safe: 1.1 }, BUMP = .95;   // 부딪히면 −22(1.1초 무적) · 별 +5 · 한 줄 다 모으면 +10
  const run0 = (dif = 0) => ({ dif, even: false, e: 0, es: 0, brk: 0, pit: [], rocks: rocksOf(dif), t: 0, S: ship0(), took: LANE.map(() => 0), n: 0, combo: 0, top: 0, next: 0, hp: HP.max, inv: 0, hits: 0, rock: rocksOf(dif).map(() => 0), ev: [] });
  function tick(g, m, lv, dt) {   // 한 장면 진행 → 새로 얻은 별 번호들
    const got = []; g.t += dt; g.inv = Math.max(0, g.inv - dt); step(g.S, m, lv, dt); steady(g, m, lv, dt);
    { const D = DIFF[g.dif], S = g.S; g.sink = !!D.fall && S.rest && S.quiet > D.grace && S.y > LO; if (g.sink) S.y = S.tgt = Math.max(LO, S.y - D.fall * dt); }
    LANE.forEach((l, i) => { if (!g.took[i] && Math.abs(starX(i, g.t) - SX) < NEAR && Math.abs(g.S.y - l) < REACH) { g.took[i] = g.S.rest ? 2 : 1; g.n++; g.combo++; g.top = Math.max(g.top, g.combo); g.hp = Math.min(HP.max, g.hp + HP.star); got.push(i); if (i % 5 === 4 && g.took.slice(i - 4, i + 1).every(Boolean)) { g.hp = Math.min(HP.max, g.hp + HP.line); g.ev.push({ k: "line", i }); } } });
    g.rocks.forEach((q, i) => { const dx = (q.t - g.t) * SPD, dy = Math.abs(g.S.y - q.m), w = q.r || BUMP; if (g.rock[i]) return;
      if (g.e >= 1 && dx > 0 && dx < LZ.ahead * SPD && dy < w + .25 && (q.b || !g.rocks.some((b, k) => b.b && !g.rock[k] && b.t > q.t && b.t - q.t < LZ.save))) { g.rock[i] = 3; g.e = 0; g.brk++; g.hp = Math.min(HP.max, g.hp + LZ.hp); g.ev.push({ k: "zap", i }); return; }
      if (dx > NEAR) return; if (dx > -NEAR) { if (dy < w && !g.inv) { g.rock[i] = 1; g.hits++; g.combo = 0; g.inv = HP.safe; g.hp = Math.max(0, g.hp - HP.hit); g.ev.push({ k: "hit", i }); } } else { g.rock[i] = 2; if (dy < w + 1.05) g.ev.push({ k: "near", i }); } });
    while (g.next < LANE.length && starX(g.next, g.t) < SX - NEAR) { if (!g.took[g.next]) g.combo = 0; g.next++; }   // 지나친 별 → 연속만 처음부터
    return got;
  }
  const zone = (m) => m >= 2 ? 1 : m <= -1 ? -1 : 0;   // 기록용 세 묶음: 높은(레~솔) · 가운데(도) · 낮은(시·라)
  const lanes = (took) => { const f = (k) => LANE.reduce((a, l, i) => a + (zone(l) === k && took[i] ? 1 : 0), 0); return { sh: f(1), sm: f(0), sl: f(-1), i: took.filter((x) => x === 1).length }; };   // i = 소리 내며 얻은 별(나머지는 쉬면서)
  const total = (k) => LANE.filter((l) => zone(l) === k).length;

  /* ── 저장 ── */
  const KEY = "sn_play", pad = (n) => String(n).padStart(2, "0"), dk = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const all = () => { try { const s = JSON.parse(G.localStorage.getItem(KEY)); return s && typeof s === "object" ? s : {}; } catch (e) { return {}; } };
  const mine = () => { const s = all().star; return s && typeof s === "object" ? s : {}; };
  function keep(o) { const s = all(); s.star = Object.assign({}, s.star, o); try { G.localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} return s.star; }
  function finish(n, day, dif = 0) { const s = mine(), first = !(+s.stars > 0) && n > 0, same = s.day === day, bd = same ? Object.assign({}, s.bd || { 0: +s.best || 0 }) : {}; bd[dif] = Math.max(n, +bd[dif] || 0); keep({ n: (+s.n || 0) + 1, stars: (+s.stars || 0) + n, day, bd, best: Math.max(n, same ? +s.best || 0 : 0) }); return { first, best: bd[dif] }; }
  const gl = (f, ...a) => { try { if (G.GameLog) G.GameLog[f](...a); } catch (e) {} };

  /* ── 그림(사용자 시안의 우주선·별) ── */
  const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<linearGradient id="svDome" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#4fd3e2"/><stop offset="1" stop-color="#13829f"/></linearGradient>
<linearGradient id="svHull" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#b9c9e6"/></linearGradient>
<linearGradient id="svGold" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffe878"/><stop offset="1" stop-color="#ffae14"/></linearGradient>
<linearGradient id="svNight" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#0b1230"/><stop offset=".65" stop-color="#162562"/><stop offset="1" stop-color="#24508c"/></linearGradient>
<linearGradient id="svFade" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#0d1626" stop-opacity="0"/><stop offset="1" stop-color="#0d1626"/></linearGradient>
<linearGradient id="svFlame" x1="1" y1="0" x2="0" y2="0"><stop stop-color="#ffd75a"/><stop offset="1" stop-color="#ff7a1a" stop-opacity="0"/></linearGradient>
<linearGradient id="svTail" x1="1" y1="0" x2="0" y2="0"><stop stop-color="#5ff0e2"/><stop offset="1" stop-color="#2a9fd0" stop-opacity="0"/></linearGradient>
<symbol id="svStar" viewBox="-30 -30 60 60"><path d="M0-23 6.5-8 23-6.5 10.5 4.5 14 21 0 12.5-14 21-10.5 4.5-23-6.5-6.5-8Z" fill="url(#svGold)" stroke="url(#svGold)" stroke-width="8" stroke-linejoin="round"/><path d="M-11-6-4-8-1-16" fill="none" stroke="#fff8cf" stroke-width="3.5" stroke-linecap="round"/></symbol>
<symbol id="svShip" viewBox="-70 -62 140 124"><path d="M-34 22-56 14-44 34Z" fill="#ff9a1f"/><path d="M-30 34q-12 12-10 22 14-2 22-16Z" fill="#ff9a1f"/><path d="M22 34q-2 14 6 20 12-8 12-22Z" fill="#ff9a1f"/>
<path d="M-44 14C-46-34-24-54 2-54S48-32 48 12Z" fill="url(#svDome)"/><path d="M-22-40q12-10 28-8" fill="none" stroke="#c9f7fb" stroke-width="5" stroke-linecap="round"/><path d="M-27 14C-29-18-14-34 8-34S43-16 42 14Z" fill="#fff"/>
<ellipse cx="-38" cy="-6" rx="12" ry="18" fill="#e6f1fa"/><ellipse cx="-40" cy="-6" rx="8" ry="13" fill="#2fc4cf"/><circle cx="4" cy="-9" r="4.5" fill="#1c2438"/><circle cx="5.5" cy="-10.5" r="1.5" fill="#fff"/><path d="M22-8q5-6 10 0" fill="none" stroke="#1c2438" stroke-width="3.5" stroke-linecap="round"/>
<ellipse cx="-5" cy="2" rx="6" ry="4" fill="#ffb3b8"/><ellipse cx="35" cy="2" rx="5" ry="4" fill="#ffb3b8"/><path d="M-60 16C-40 6 46 4 64 12 62 34 34 44 0 44S-56 36-60 16Z" fill="url(#svHull)"/><path d="M-56 24C-30 36 34 36 60 22 52 38 28 44 0 44S-48 38-56 24Z" fill="#1d7f9c"/><path d="M-50 17C-20 10 34 9 54 13" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></symbol>
<radialGradient id="svRk" cx=".35" cy=".3" r=".8"><stop stop-color="#d9a3ff"/><stop offset=".45" stop-color="#7a4bb0"/><stop offset="1" stop-color="#2a1650"/></radialGradient><linearGradient id="svRt" x1="0" x2="1"><stop stop-color="#ff6a3d" stop-opacity=".95"/><stop offset="1" stop-color="#ff2e7a" stop-opacity="0"/></linearGradient>
<symbol id="svRock" viewBox="-24 -22 76 44"><path d="M0-15Q30-9 50-3 34 2 48 6 24 10 0 15Z" fill="url(#svRt)"/><path d="M-19-4-12-16 3-19 16-11 19 4 10 16-6 19-18 9Z" fill="url(#svRk)" stroke="#ff8a6a" stroke-width="2.5" stroke-linejoin="round"/><circle cx="-5" cy="-6" r="4.5" fill="#1c0d3a" opacity=".6"/><circle cx="7" cy="5" r="3.4" fill="#1c0d3a" opacity=".6"/><circle cx="-8" cy="8" r="2.4" fill="#1c0d3a" opacity=".55"/></symbol></defs></svg>`;
  const CSS = `#svBox{position:fixed;inset:0;z-index:70;background:#0d1626;color:#f3f6fb;font-size:16px;line-height:1.5;word-break:keep-all;display:flex;justify-content:center;overflow:hidden;--line:#3a4a62;--dim:#b4c0d2;--star:#ffcb37;--sea:#4fe0cf}
#svBox *{box-sizing:border-box;min-width:0}#svBox [hidden]{display:none!important}@media(max-height:720px){#svBox .scr .art{height:128px}}#svBox .svIn{width:100%;max-width:480px;height:100%;display:flex;flex-direction:column;position:relative}
#svBox header{flex:none;display:grid;place-items:center;height:calc(54px + env(safe-area-inset-top,0px));padding-top:env(safe-area-inset-top,0px);font-size:17px;font-weight:600;position:relative;z-index:2}
#svBox header button{position:absolute;left:6px;bottom:4px;width:48px;height:46px;font-size:24px;border:0;background:none;color:#fff;padding:0}
#svBox header .re{left:auto;right:10px;width:auto;padding:0 12px;font-size:16px;font-weight:600}#svBox .j{font-family:Jua,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;font-weight:700;line-height:1.15}
#svBox button{font:inherit;color:inherit;cursor:pointer}#svBox button:focus-visible{outline:3px solid var(--star);outline-offset:2px}
#svBox .scr{flex:1;min-height:0;display:flex;flex-direction:column;gap:10px;padding:0 16px calc(14px + env(safe-area-inset-bottom,0px));overflow-y:auto;overflow-x:hidden;position:relative}
#svBox .scr>*{position:relative;z-index:1;flex:none}#svBox .scr>svg.bg{position:absolute;left:0;top:0;width:100%;z-index:0}#svBox .gap{flex:1!important}
#svBox .ttl{font-size:46px;text-align:center;color:var(--star);margin-top:14px;text-shadow:0 3px 0 #a95400}#svBox .c{text-align:center;margin:0}
#svBox .art{height:min(240px,28dvh)}#svBox .box{background:#1a2638f2;border:1.5px solid var(--line);border-radius:20px;padding:12px 16px}
#svBox .sv-big{width:100%;min-height:68px;border-radius:36px;border:0;background:#ff9317;color:#2b1500;font-size:26px;font-weight:800}#svBox .wide{width:100%;min-height:54px;border-radius:26px;border:1.5px solid var(--line);background:#1a2638;padding:6px 18px;font-size:17px;font-weight:600;display:flex;justify-content:space-between;align-items:center;text-align:left;gap:10px}
#svBox .two{display:flex;gap:8px}#svBox .two .wide{flex:1;font-size:16px;padding:6px 14px;line-height:1.3}#svBox .wide small{display:block;font-size:14px;font-weight:500;color:var(--dim)}#svBox .sub{color:var(--dim);font-size:15px;text-align:center;margin:0}#svBox .err{border-color:#ff9a8f;color:#ffd9d4;font-weight:600}
#svBox .sv-hud{display:flex;gap:10px}#svBox .sv-hud .box{flex:1;display:flex;align-items:center;justify-content:center;gap:7px;padding:7px;font-weight:600;white-space:nowrap}#svBox .sv-hud b{font-size:24px;color:var(--star)}
#svBox #svWrap{position:absolute;inset:0;background:#0b1230;overflow:hidden}#svBox #svField,#svBox #svCv{position:absolute;inset:0;width:100%;height:100%;display:block}#svBox #svCv{pointer-events:none}#svBox .svHp{flex:1;display:flex;align-items:center;gap:8px;font-size:16px;font-weight:700;z-index:2;text-shadow:0 1px 3px #000}#svBox .svHp span{color:#ff5f7a}#svBox .svHp i{flex:1;height:13px;border-radius:8px;background:#2a1230cc;box-shadow:inset 0 0 0 1.5px #ffffff55;overflow:hidden}#svBox .svHp b{display:block;height:100%;width:100%;border-radius:8px;background:linear-gradient(180deg,#8dffc0,#27c77a);transition:width .25s}#svBox .svHp em{font-style:normal;min-width:30px;text-align:right}#svBox .svHp.mid b{background:linear-gradient(180deg,#ffe28a,#ff9d2e)}#svBox .svHp.low b{background:linear-gradient(180deg,#ff9aa8,#f02e55)}#svBox .svHp.low{animation:svLow .6s infinite alternate}@keyframes svLow{to{transform:scale(1.02);filter:brightness(1.5)}}#svBox #svRed{position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(transparent 35%,#ff1f4bcc)}#svBox .svCombo{position:absolute;right:calc(18px + var(--sr));top:calc(56px + var(--st));font-size:26px;color:#ffe17a;text-shadow:0 0 12px #ff9a2e,0 2px 0 #7a3a00;z-index:2}
#svBox #svSay{text-align:center;font-size:19px;font-weight:700;padding:8px}#svBox #svSay b{font-size:25px;color:var(--star)}
#svBox .lvl{display:flex;align-items:center;gap:10px;font-size:15px;font-weight:600;padding:9px 14px}#svBox #svLb{width:98px;white-space:nowrap}#svBox #svBar{flex:1;height:24px;border-radius:7px;background:linear-gradient(90deg,#5bdc9a,#6ba4ff,#b184ff);position:relative}
#svBox #svPin{position:absolute;top:-6px;bottom:-6px;width:5px;margin-left:-2px;border-radius:3px;background:#fff;box-shadow:0 0 0 2px #0d1626}#svBox #svLane{border:2px solid #6ba4ff;border-radius:16px;padding:1px 4px;width:70px;text-align:center}
#svBox #svRest{display:flex;gap:14px;align-items:center;min-height:72px}#svBox #svRest svg{width:38px;flex:none}#svBox #svRest b{display:block;font-size:17px}#svBox #svRest span{font-size:15px;color:var(--dim)}
#svBox #svRest.on{background:#0f4a4c;border-color:var(--sea)}#svBox #svRest.on b{color:var(--sea)}#svBox #svRest.on span{color:#e2fffb}
#svBox .ribbon{background:var(--star);color:#2b1b00;font-size:29px;text-align:center;padding:12px 6px;border-radius:12px;box-shadow:0 5px 0 #c27f00;margin-bottom:6px}#svBox .sv-row{display:flex;justify-content:space-between;align-items:center;font-size:17px;font-weight:600}
#svBox .sv-badge{display:flex;gap:16px;align-items:center}#svBox .sv-badge svg{width:92px;flex:none}#svBox .sv-badge p{margin:4px 0 0}#svBox .sv-meter{height:14px;border-radius:7px;background:#0d1626;overflow:hidden;margin-top:12px}#svBox .sv-meter i{display:block;height:100%;width:0;background:var(--sea)}
#svBox .svRot{position:absolute;left:0;top:0;transform-origin:0 0;overflow:hidden}#svBox .svIn{max-width:none}#svBox header{position:absolute;left:0;right:0;top:0;height:calc(50px + var(--st));padding-top:var(--st);z-index:5;pointer-events:none}#svBox header button{pointer-events:auto;left:calc(6px + var(--sl));text-shadow:0 1px 4px #000}#svBox header .re{right:calc(10px + var(--sr))}
#svBox .scr{padding:calc(50px + var(--st)) calc(22px + var(--sr)) calc(10px + var(--sb)) calc(22px + var(--sl));justify-content:center;scrollbar-width:none}#svBox .scr::-webkit-scrollbar{display:none}#svBox .scr>svg.bg{height:100%;left:0;top:0}
#svBox .svTwo{display:grid;grid-template-columns:1fr 1.12fr;gap:22px;align-items:center;min-height:100%;flex:1 0 auto!important}#svBox .svTwo>div{display:flex;flex-direction:column;gap:9px}#svBox .svTwo .box{padding:9px 15px}#svBox .ttl{margin-top:0}#svBox .sv-big{min-height:58px;font-size:24px}
#svBox .svTop{position:absolute;left:calc(58px + var(--sl));right:calc(76px + var(--sr));top:calc(7px + var(--st));height:38px;display:flex;align-items:center;gap:16px;z-index:3;font-size:17px;font-weight:700;text-shadow:0 1px 4px #000,0 0 3px #000;white-space:nowrap}#svBox .svTop b.j{font-size:23px;color:var(--star)}#svBox .svTop .st{display:flex;align-items:center;gap:5px}
#svBox #svSay{position:absolute;left:50%;bottom:calc(8px + var(--sb));transform:translateX(-50%);z-index:3;padding:5px 22px;border-radius:22px;background:#0f1a30d9;border:1.5px solid var(--line);font-size:17px;white-space:nowrap}#svBox #svSay b{font-size:22px}#svBox #svSay.on{background:#0f4a4ce0;border-color:var(--sea);color:#dffffa}#svBox .svGg{flex:.62;display:flex;align-items:center;gap:4px;font-size:16px}#svBox .svGg i{flex:1;height:13px;border-radius:8px;background:#0c2140cc;box-shadow:inset 0 0 0 1.5px #8ff0ff88;overflow:hidden}#svBox .svGg b{display:block;height:100%;width:0;background:linear-gradient(180deg,#b5f6ff,#26b6f5)}#svBox .svGg.full b{background:linear-gradient(180deg,#fff3b0,#ffc21c)}#svBox .svGg.full i{box-shadow:0 0 12px #ffe17a,inset 0 0 0 1.5px #ffe17a}
#svBox .svDif{display:flex;gap:8px}#svBox .svDif button{flex:1;min-height:44px;border-radius:22px;border:1.5px solid var(--line);background:#1a2638;font-size:17px;font-weight:700;padding:0}#svBox .svDif button[aria-pressed=true]{background:var(--star);border-color:var(--star);color:#2b1b00}#svBox .svLow .svTwo>div{gap:6px}#svBox .sv-row{font-size:16px}#svBox .svLow #svSay{bottom:calc(2px + var(--sb));padding:1px 16px;font-size:14px}#svBox .svLow #svSay b{font-size:16px}#svBox .svLow .box{font-size:14px}#svBox .svLow .sv-big{min-height:48px;font-size:21px}#svBox .svLow .wide{min-height:44px}
`;
  const use = (id, x, y, w, h, t) => `<use href="#${id}" x="${x}" y="${y}" width="${w}" height="${h || w}"${t ? ` transform="${t}"` : ""}/>`;
  const dots = (j, two) => { let h = ""; for (let i = 0; i < 34 * (two === true ? 2 : two || 1); i++) { const k = i % 34; h += `<circle cx="${(k * 97 + j * 31) % 412 + (i / 34 | 0) * 412}" cy="${(k * k * 23 + j * 40) % 350}" r="${k % 5 ? 1.2 : 2.2}" fill="${k % 7 ? "#fff" : "#9fe8ff"}" opacity="${.35 + k % 4 * .15}"/>`; } return h; };
  const NC = { "-3": "#4fd6a0", "-1": "#5bdcc4", 0: "#5cc4ff", 2: "#6ba4ff", 4: "#8f8cff", 5: "#b184ff", 7: "#e07bff" };
  function css() {
    const d = G.document; if (d.getElementById("svCss")) return;
    const s = d.createElement("style"); s.id = "svCss"; s.textContent = CSS; d.head.appendChild(s);
    const w = d.createElement("div"); w.id = "svDefs"; w.innerHTML = DEFS; d.body.appendChild(w);
    const l = d.createElement("link"); l.rel = "stylesheet"; l.media = "print"; l.onload = () => { l.media = "all"; }; l.href = "https://fonts.googleapis.com/css2?family=Jua&display=swap"; d.head.appendChild(l);   // 늦거나 막혀도 기본 글씨로 바로 보임
  }
  const ME = G.document && G.document.currentScript, ART = ME && ME.src ? new URL("games/", ME.src).href : "../games/";
  const cardHtml = () => { const s = mine(); return `<button type="button" class="gCard gSt" data-star="1" style="--gc:#ffd22e;--gt:#ffd84a;background-image:url('${ART}star_card.webp')"><em class="gLand">가로모드</em><span class="gTx"><b>별을 부르는 소리</b><small>목소리 높이로<br>우주선을 움직여요</small><small>${DUR}초 도전</small>${s.day === dk() && +s.best > 0 ? `<small class="gBest">오늘 최고 별 ${+s.best}개</small>` : ""}</span></button>`; };   // 카드 모양은 play.js .gCard

  /* ── 화면과 마이크 ──
     host: { actx, yin, oct(m, now), octReset, gate() 소리 기준 크기, micMsg(e) → [제목, 안내], onClose, badges(선택) } */
  let cur = null;
  function open(host) {
    if (cur || !G.document) return; css();
    const d = G.document, box = d.createElement("div"); box.id = "svBox"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "별을 부르는 소리");
    box.innerHTML = `<div class="svRot"><div class="svIn"><header><button type="button" data-sv="back" aria-label="뒤로">←</button><span>별을 부르는 소리</span><button type="button" class="re" data-sv="go" hidden>다시</button></header><div class="scr"></div></div></div>`; d.body.appendChild(box);
    const scr = box.querySelector(".scr"), $ = (q) => box.querySelector(q), rt = $(".svRot"); let VW = 900, rot = false;
    function size() {
      const w = box.clientWidth, h = box.clientHeight; rot = h > w; const W = rot ? h : w, H = rot ? w : h; rt.style.width = W + "px"; rt.style.height = H + "px"; rt.style.transform = rot ? `translateX(${w}px) rotate(90deg)` : ""; VW = Math.max(560, VH * W / H); rt.classList.toggle("svLow", H < 350);
      const e = (x) => `env(safe-area-inset-${x},0px)`; [["--sl", rot ? "top" : "left"], ["--sr", rot ? "bottom" : "right"], ["--st", rot ? "right" : "top"], ["--sb", rot ? "left" : "bottom"]].forEach(([k, v]) => rt.style.setProperty(k, e(v)));
      const f = $("#svField"); if (f) { f.setAttribute("viewBox", `0 0 ${VW} ${VH}`); f.querySelector("rect").setAttribute("width", VW); f.querySelectorAll(".svRail path").forEach((q) => q.setAttribute("d", q.getAttribute("d").replace(/H.*/, "H" + VW))); }
    }
    let gen = 0, mic = null, raf = 0, last = 0, g = null, hist = [], c = {}, ref = null, mode = "start", sub = null, lock = null, pops = [], fx = mine().fx !== 0, tilt = 0, idle = 0, held = 0, memo = {}, noise = [], floor = 0, note = "", tune = null, dif = cl(Math.round(+mine().dif) || 0, 0, DIFF.length - 1), song = null;
    const hushSong = () => { if (song) song.stop(); song = null; }, sing = (k, v) => { hushSong(); if (fx && G.GameSnd) try { song = G.GameSnd.play(host.actx(), k, v); } catch (e) {} return song ? song.ms : 0; };   // '별 소리' 끔이면 음악도 안 나옴
    const layer = (fn) => G.Brand && G.Brand.layer ? G.Brand.layer(fn) : { close: fn };
    const still = !!(G.matchMedia && G.matchMedia("(prefers-reduced-motion:reduce)").matches);
    function micOff() { gen++; G.cancelAnimationFrame(raf); raf = 0; if (mic) { const m = mic; mic = null; try { m.st.getTracks().forEach((t) => { t.onended = null; t.stop(); }); } catch (e) {} try { m.src.disconnect(); } catch (e) {} } if (lock) { try { lock.release().catch(() => {}); } catch (e) {} lock = null; } host.octReset(); }
    const ask = () => G.navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    function plug(ctx, st) {
      const src = ctx.createMediaStreamSource(st), an = ctx.createAnalyser(); an.fftSize = 2048; an.smoothingTimeConstant = 0; src.connect(an);
      mic = { st, src, an, sr: ctx.sampleRate, buf: new Float32Array(2048) }; st.getTracks().forEach((t) => { t.onended = lost; });
    }
    async function lost() {   // 블루투스 이어폰이 빠지는 등 마이크가 끊김 — 나는 중이면 판을 버리지 않음: 무음처럼 높이를 지키며 계속 가고, 그사이 마이크를 다시 이음(못 이으면 그대로 끝까지)
      if (mode !== "fly") { stopTo("마이크 연결이 끊겼어요 · 다시 시작해 주세요"); return; }
const my = gen; g.halt = true; try { const st = await ask(); if (my !== gen || !cur) { st.getTracks().forEach((t) => t.stop()); return; } const old = mic; plug(host.actx(), st); try { old.src.disconnect(); } catch (e) {} host.octReset(); if (g) g.halt = false; } catch (e) { if (my === gen && cur) stopTo("마이크 연결이 끊겼어요 · 이어폰이나 다른 앱을 확인하고 다시 시작해 주세요"); }   // (12/13) 바위가 생겨서, 다시 이어질 때까지 비행도 멈춤
    }
    async function micOn() {   // 켜는 동안 나가면 바로 끄고 false
      const my = ++gen; let st = null;
      try {
        const ctx = host.actx();
        if (!G.navigator.mediaDevices || !G.navigator.mediaDevices.getUserMedia) throw Object.assign(new Error("mic"), { name: "insecure" });
        st = await ask();
        if (my !== gen || !cur) { st.getTracks().forEach((t) => t.stop()); return false; }
        plug(ctx, st); host.octReset(); noise = []; floor = 0;
        try { if (G.navigator.wakeLock) G.navigator.wakeLock.request("screen").then((l) => { if (my === gen && mic) lock = l; else l.release().catch(() => {}); }, () => {}); } catch (e) {}   // 노래하는 동안 손을 안 대므로 화면이 꺼지지 않게
        return true;
      } catch (e) { if (st) st.getTracks().forEach((t) => t.stop()); if (my === gen && cur) { const m = host.micMsg(e); stopTo(`${m[0]} · ${m[1]}`); } return false; }
    }
    function hear(now) {   // 지금 음높이(반음 번호)와 크기
      mic.an.getFloatTimeDomainData(mic.buf); const q = listen(mic.buf, mic.sr, floor, host.sens ? host.sens() : 1, !g || g.S.rest, host.yin), r = q.r, m = host.oct(q.m, now);
      if (m == null && r < .06 && mode !== "fly") { noise.push(r); if (noise.length >= 60) { const v = noise.sort((a, b) => a - b); const w = Math.min(v[15] * EAR.floor, EAR.top); floor = floor ? cl(w, floor * .75, floor * 1.25) : w; noise = []; } }   // 주변 소음에 맞춤(연습 화면과 같은 방식: 조용한 순간 하위 25%의 2.2배). 날아가는 동안엔 숨소리가 기준을 올리지 않게 그대로 둠
      return { m, lv: q.lv };
    }
    const set = (q, k, v) => { if (memo[q + k] === v) return; memo[q + k] = v; const e = $(q); if (k === "text") e.textContent = v; else if (k === "html") e.innerHTML = v; else if (k === "on") e.classList.toggle("on", v); else e.setAttribute(k, v); };
    function show(m, html) { mode = m; memo = {}; $("header span").hidden = m === "wait" || m === "start" || m === "end"; $(".re").hidden = m !== "wait";   // 첫 소리가 헛기침 등으로 잘못 잡히면 바로 다시(가운데 높이도 새로)
       scr.innerHTML = html; scr.scrollTop = 0; size(); }

    function paintStart() {
      const s = mine(), today = s.cd === dk() && Number.isFinite(s.c);
      show("start", `<svg class="bg" viewBox="0 0 900 430" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="900" height="430" fill="url(#svNight)"/>${dots(0, 3)}<path d="M0 392q70-34 150-8t170-6 180-8 180-6 220 10v70H0Z" fill="#3b3a86"/><circle cx="60" cy="600" r="240" fill="#2b87b4"/><path d="M-160 520a240 240 0 0 1 430-10" fill="none" stroke="#7fe4ea" stroke-width="6"/><path d="M40 400 190 300 222 346Z" fill="url(#svFlame)"/>${use("svShip", 138, 186, 196, 174, "rotate(-14 236 273)")}${use("svStar", 372, 84, 46)}${use("svStar", 40, 150, 32)}${use("svStar", 356, 236, 28)}</svg>
        <div class="svTwo"><div><div class="ttl j" style="font-size:42px">별을 부르는<br>소리</div><div style="height:150px"></div></div><div>
        ${note ? `<div class="box err" role="alert"></div>` : ""}
        <div class="box" style="font-weight:500">편하게 “우ー” 하면 투앙! 출발해요. ${today ? "오늘 찾은 편한 음이" : "첫 소리가"} ‘도’예요. 높이면 위로, 낮추면 아래로 가요.<br><span style="color:var(--sea)">고르게 쭉 내면 ⚡가 차서 앞의 바위를 깨요.</span></div>
        <div><div class="svDif" role="group" aria-label="난이도">${DIFF.map((q, k) => `<button type="button" data-dif="${k}" aria-pressed="${k === dif}">${q.n}</button>`).join("")}</div><p class="sub" style="margin-top:3px">${DIFF[dif].tip}</p></div>
        <div class="two"><button type="button" class="wide" data-sv="find"><span>내 편한 음 찾기<small>${today ? "✓ 오늘 찾았어요" : "안 해도 괜찮아요"}</small></span><span>›</span></button>
        <button type="button" class="wide" data-sv="fx" aria-pressed="${fx}"><span>별 소리·진동<small>이어폰이면 더 신나요</small></span><span>${fx ? "켬" : "끔"}</span></button></div>
        <button type="button" class="sv-big j" data-sv="go">▶ 시작하기</button>${rot ? `<p class="sub">📱 폰을 옆으로 돌려 잡으면 좋아요</p>` : ""}</div></div>`);
      if (note) { $(".err").textContent = note; note = ""; }
    }
    const inSub = () => { if (!sub) sub = layer(() => { sub = null; leave(); }); };
    function leave() { gl("quit"); hushSong(); micOff(); g = null; if (cur) paintStart(); }   // 비행·찾기·결과 → 시작 화면
    function stopTo(msg) { note = msg; if (sub) sub.close(); else leave(); }

    async function find() {
      hushSong(); inSub(); c = {}; show("find", `<div class="gap"></div><div class="box" style="padding:18px 20px;max-width:620px;margin:0 auto;width:100%"><div class="j" style="font-size:25px">편하게 “우ー” 2초만 내 주세요</div><p>그 소리가 가운데 높이가 돼요. ‘도’ 자리예요. 거기서 도레미처럼 조금씩 움직이면 별에 닿아요.</p><div class="sv-meter"><i id="svMt"></i></div><p class="sub" id="svHear" style="margin-top:12px">마이크를 켜는 중이에요</p></div><div class="gap"></div>`);
      if (await micOn()) { set("#svHear", "text", "듣고 있어요 · 작은 소리도 괜찮아요"); loop(); }
    }
    async function fly() {
      inSub(); gl("quit"); micOff(); PT.length = 0; boost = shake = glowT = mute = red = 0; mute = G.performance.now() + sing("starGo") + (song ? 300 : 0); g = run0(dif); hist = []; pops = []; c = {}; tilt = 0; const s = mine(); ref = s.cd === dk() && Number.isFinite(s.c) ? s.c : null;
      show("wait", `<div id="svWrap"><svg id="svField" viewBox="0 0 ${VW} ${VH}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="우주선이 별을 향해 날아가는 화면"><rect width="${VW}" height="${VH}" fill="url(#svNight)"/><g id="svDots">${dots(1, 5)}</g><g id="svHill"><path d="M0 396${"q70-30 140-8t140-6 132 14".repeat(5)}v90H0Z" fill="#34418c"/><path d="M0 414${"q100-22 200-4t212 4".repeat(5)}v90H0Z" fill="#1c2a5c"/></g>
        <g fill="none" class="svRail">${DEG.map(([m]) => `<path d="M58 ${yOf(m)}H${VW}" stroke="${NC[m]}" stroke-width="${m ? 1.2 : 2.2}" stroke-dasharray="${m ? "3 9" : "10 7"}" opacity="${m ? .55 : .95}"/>`).join("")}</g><g font-size="15.5" font-weight="700" text-anchor="middle">${DEG.map(([m, n]) => `<g id="svD${m}"><circle cx="36" cy="${yOf(m)}" r="13" fill="#0f1a3a" stroke="${NC[m]}" stroke-width="2"/><text x="36" y="${yOf(m) + 5.5}" fill="#fff">${n}</text></g>`).join("")}</g>
        <path id="svWay" fill="none" stroke="#ffe17a" stroke-width="1.6" stroke-dasharray="2 6" stroke-linecap="round" opacity=".55"/><path id="svTrail" fill="url(#svTail)"/><g>${LANE.map((_, i) => `<use href="#svStar" id="svS${i}" x="-14" y="-14" width="28" height="28"/>`).join("")}</g><g>${g.rocks.map((q, i) => q.b ? `<use href="#svRock" id="svR_${i}" x="-40" y="-37" width="128" height="74"/>` : `<use href="#svRock" id="svR_${i}" x="-19" y="-17.5" width="60" height="35"/>`).join("")}</g><g id="svPops"></g><path id="svDn" d="M-10 26 0 36 10 26M-10 38 0 48 10 38" fill="none" stroke="#ff9ab0" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" visibility="hidden"/><g id="svMe">${use("svShip", -21, -18.5, 42, 37)}</g></svg><canvas id="svCv"></canvas><div class="svCombo j" id="svCo" hidden></div><div id="svRed"></div></div>
        <div class="svTop"><span class="st"><svg width="26" height="26" aria-hidden="true">${use("svStar", 0, 0, 26)}</svg><span><b class="j" id="svN">0</b> / ${LANE.length}</span></span><div class="svHp" role="meter" aria-label="우주선 체력"><span>❤</span><i><b id="svHb"></b></i><em id="svHt">100</em></div><div class="svGg" role="meter" aria-label="레이저 게이지"><span>⚡</span><i><b></b></i></div><span>남은 시간 <b class="j" id="svTm">00:${pad(DUR)}</b></span></div><div id="svSay" aria-live="polite">마이크를 켜는 중이에요</div>`);
      draw(0, false); if (await micOn()) loop();
    }
    /* ── 효과(그림판 한 장)와 소리 ── 소리는 음높이가 안 잡히는 바람·종 배음만 써서 우주선을 움직이지 않고, 쉬는 중에는 그동안 마이크도 안 들음 */
    const R = Math.random, PT = []; let boost = 0, shake = 0, glowT = 0, mute = 0, red = 0, beatT = 0, nb = null;
    const puff = (o) => { if (PT.length < 260) PT.push(Object.assign({ t: 0, vx: 0, vy: 0, g: 0, r: R() * 6.3, w: (R() - .5) * 10 }, o)); };
    const buzz = (p) => { if (fx) try { if (G.navigator.vibrate) G.navigator.vibrate((Array.isArray(p) ? p : [p]).map((x, i) => i % 2 ? x : Math.max(35, x))); } catch (e) {} };   // 35ms 아래는 거의 안 느껴짐
    function hiss(x, t, d, v, f0, f1, type) { if (!nb) { nb = x.createBuffer(1, x.sampleRate, x.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = R() * 2 - 1; } const s = x.createBufferSource(), f = x.createBiquadFilter(), g = x.createGain(); s.buffer = nb; s.loop = true; f.type = type; f.Q.value = .8; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(f); f.connect(g); g.connect(x.destination); s.start(t, R() * .5); s.stop(t + d + .02); }
    function bell(x, t, f, v, d) { const o = x.createOscillator(), g = x.createGain(); o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0003, t + d); o.connect(g); g.connect(x.destination); o.start(t); o.stop(t + d + .02); }
    function launch() {   // 투앙! — 움찔 → 튀어나감
      boost = 1; shake = 1; buzz([25, 30, 160]); const y = yOf(g.S.y); for (let i = 0; i < 46; i++) { const a = Math.PI + (R() - .5) * 1.1, v = 80 + R() * 260; puff({ k: "fire", x: SX - 16, y: y + 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: .35 + R() * .6, s: 4 + R() * 9 }); } [0, .08, .18].forEach((d, i) => puff({ k: "ring", x: SX - 6, y, t: -d, life: .55, s: 70 + i * 45, c: i ? "#ffb13d" : "#fff" }));
      if (fx) try { const x = host.actx(), t = x.currentTime + .01; mute = G.performance.now() + 350; hiss(x, t, .95, .5, 420, 60, "lowpass"); hiss(x, t + .03, .7, .3, 900, 7000, "bandpass"); const o = x.createOscillator(), v = x.createGain(); o.frequency.setValueAtTime(64, t); o.frequency.exponentialRampToValueAtTime(28, t + .5); v.gain.setValueAtTime(.7, t); v.gain.exponentialRampToValueAtTime(.001, t + .6); o.connect(v); v.connect(x.destination); o.start(t); o.stop(t + .65); } catch (e) {}
    }
    function catchStar(i) {   // 별 하나: 폭죽 + 고리 + 무지갯빛 조각, 이어질수록 크게
      const y = yOf(STAR[i].m), k = Math.min(g.combo, 10), big = g.combo > 0 && g.combo % 5 === 0, cs = ["#ffe17a", "#fff6c8", "#ff9ad5", "#8ff0ff", "#b79bff"]; glowT = 1; if (big) shake = Math.max(shake, .45);
      for (let n = 0; n < 16 + k * 2 + (big ? 26 : 0); n++) { const a = R() * 6.283, v = 50 + R() * (130 + k * 12); puff({ k: n % 3 ? "star" : "dot", x: SX, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 130, life: .5 + R() * .6, s: 2.5 + R() * 5.5, c: cs[n % 5] }); }
      puff({ k: "flash", x: SX, y, life: .24, s: 60 + k * 5 }); puff({ k: "ring", x: SX, y, life: .45, s: 54 + k * 5, c: "#ffe17a" }); puff({ k: "ring", x: SX, y, t: -.07, life: .45, s: 84 + k * 7, c: cs[2 + i % 3] });
      buzz(big ? [30, 30, 30, 30, 90] : 22 + k * 3);
      if (fx) try { const x = host.actx(), t = x.currentTime, b = 1 + k * .045; mute = G.performance.now() + 120; [3140, 4370, 5210, 6830].forEach((f, n) => bell(x, t + n * .028, f * b, .075 - n * .012, .34)); hiss(x, t, .26, .09, 6000, 11000, "highpass"); if (big) [3520, 4930, 6270, 7910].forEach((f, n) => bell(x, t + .1 + n * .05, f, .06, .5)); } catch (e) {}
    }
    function crash(i) {   // 쾅! — 바위 조각·붉은 번쩍·흔들림
      const y = yOf(g.rocks[i].m); shake = 1.5; red = 1; buzz([110, 30, 70, 30, 40]); for (let n = 0; n < 30; n++) { const a = R() * 6.283, v = 60 + R() * 230; puff({ k: n % 2 ? "rock" : "fire", x: SX + 8, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 220, life: .5 + R() * .6, s: 3 + R() * 7 }); } puff({ k: "flash", x: SX + 8, y, life: .3, s: 95 }); puff({ k: "ring", x: SX + 8, y, life: .5, s: 120, c: "#ff6a5a" }); pops.push({ t: g.t, y: yOf(g.S.y) + 14, x: `−${HP.hit}`, c: "#ff8a9a" });
      if (fx) try { const x = host.actx(), t = x.currentTime; mute = G.performance.now() + 300; hiss(x, t, .5, .6, 1800, 70, "lowpass"); hiss(x, t, .14, .3, 5200, 1500, "highpass"); const o = x.createOscillator(), v = x.createGain(); o.frequency.setValueAtTime(62, t); o.frequency.exponentialRampToValueAtTime(26, t + .35); v.gain.setValueAtTime(.8, t); v.gain.exponentialRampToValueAtTime(.001, t + .42); o.connect(v); v.connect(x.destination); o.start(t); o.stop(t + .45); } catch (e) {}
    }
    function zap(i) {   // ⚡ 레이저로 바위를 깸 — 소리는 음높이가 안 잡히는 바람·높은 종만(부르는 중이라)
      const q = g.rocks[i], x = SX + (q.t - g.t) * SPD, y = yOf(q.m), n = q.b ? 46 : 26; shake = q.b ? .9 : .5; buzz([40, 30, 110]); puff({ k: "beam", x: SX + 20, y: yOf(g.S.y), x2: x, y2: y, life: .3 }); puff({ k: "flash", x, y, life: .3, s: q.b ? 110 : 70 }); puff({ k: "ring", x, y, life: .5, s: q.b ? 130 : 80, c: "#7fe9ff" });
      for (let k = 0; k < n; k++) { const a = R() * 6.283, v = 70 + R() * (q.b ? 260 : 170); puff({ k: k % 3 ? "rock" : "fire", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 160, life: .5 + R() * .6, s: 3 + R() * (q.b ? 10 : 6) }); } pops.push({ t: g.t, y: yOf(g.S.y) - 18, x: `격파! ❤+${LZ.hp}`, c: "#a8ffd0" });
      if (fx) try { const c = host.actx(), t = c.currentTime; mute = G.performance.now() + 300; hiss(c, t, .2, .4, 9000, 1900, "bandpass"); hiss(c, t + .1, .5, .5, 1800, 70, "lowpass"); hiss(c, t + .1, .16, .25, 5200, 1500, "highpass"); [6270, 4930, 3520].forEach((f, k) => bell(c, t + k * .03, f, .06, .22)); } catch (e) {}
    }
    function events() {
      for (const e of g.ev.splice(0)) {
        if (e.k === "hit") crash(e.i); else if (e.k === "zap") zap(e.i);
        else if (e.k === "near") { pops.push({ t: g.t, y: yOf(g.S.y) + 30, x: "휙! 피했어요", c: "#9ff0ff" }); buzz(14); if (fx) try { const x = host.actx(); hiss(x, x.currentTime, .28, .16, 5000, 1600, "bandpass"); } catch (er) {} }
        else { pops.push({ t: g.t, y: yOf(g.S.y) - 20, x: `완벽해요! ❤+${HP.line}`, c: "#a8ffd0" }); shake = Math.max(shake, .5); buzz([40, 30, 40, 30, 40, 30, 120]); for (let n = 0; n < 60; n++) { const a = n / 60 * 6.283, v = 150 + (n % 3) * 70; puff({ k: "star", x: SX, y: yOf(g.S.y), vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: .9, s: 4 + n % 4 * 1.6, c: ["#ffe17a", "#ff9ad5", "#8ff0ff", "#a8ffd0"][n % 4] }); } [0, .1, .2].forEach((d, n) => puff({ k: "ring", x: SX, y: yOf(g.S.y), t: -d, life: .6, s: 90 + n * 60, c: ["#ffe17a", "#a8ffd0", "#8ff0ff"][n] })); if (fx) try { const x = host.actx(), t = x.currentTime; [3140, 3960, 4700, 6280, 7910].forEach((f, n) => bell(x, t + .12 + n * .06, f, .08, .5)); } catch (er) {} }
      }
    }
    let partyRaf = 0; function party(win) {   // 결과 화면 불꽃놀이와 팡파르(이때는 마이크가 꺼져 있어 음이 있는 소리도 괜찮음)
      buzz(win ? [60, 50, 60, 50, 60, 50, 260] : [60, 60, 120]); if (win && sing("starEnd")) {} else if (fx) try { const x = host.actx(), t = x.currentTime + .05; (win ? [523, 659, 784, 1047, 1319, 1568] : [523, 659, 784]).forEach((f, n) => { bell(x, t + n * .11, f, .16, .6); bell(x, t + n * .11, f * 2, .06, .4); }); if (win) hiss(x, t + .6, .7, .25, 800, 6000, "bandpass"); } catch (e) {}
      const cv = $("#svParty"); if (!cv || still) return; let last = G.performance.now(), T = 0, next = 0; const P = []; G.cancelAnimationFrame(partyRaf);
      const lp = (n) => { if (!cv.isConnected) return; const dt = Math.min(.05, (n - last) / 1000); last = n; T += dt; const w = cv.clientWidth, h = cv.clientHeight; if (cv.width !== w) { cv.width = w; cv.height = h; } const X = cv.getContext("2d"); X.globalCompositeOperation = "source-over"; X.clearRect(0, 0, w, h); X.globalCompositeOperation = "lighter";
        if (T > next && T < (win ? 4 : 1.2)) { next = T + .26; const cx = w * (.15 + R() * .7), cy = h * (.1 + R() * .5), c = ["#ffe17a", "#ff9ad5", "#8ff0ff", "#a8ffd0", "#c9a6ff"][R() * 5 | 0]; for (let i = 0; i < 34; i++) { const a = i / 34 * 6.283, v = 90 + R() * 90; P.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, l: .8 + R() * .5, c }); } if (T > .3) buzz(20); }
        for (let i = P.length; i--;) { const p = P[i]; p.t += dt; if (p.t > p.l) { P.splice(i, 1); continue; } p.vx *= 1 - dt * 1.6; p.vy = p.vy * (1 - dt * 1.6) + 90 * dt; p.x += p.vx * dt; p.y += p.vy * dt; X.globalAlpha = 1 - p.t / p.l; X.fillStyle = p.c; X.beginPath(); X.arc(p.x, p.y, 3.2, 0, 6.283); X.fill(); }
        if (T < 6) partyRaf = G.requestAnimationFrame(lp); }; partyRaf = G.requestAnimationFrame(lp);
    }
    function fxDraw(dt) {
      const cv = $("#svCv"); if (!cv) return; const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(G.devicePixelRatio || 1, 2), k = Math.min(w / VW, h / VH); if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
      const X = cv.getContext("2d"); X.setTransform(1, 0, 0, 1, 0, 0); X.clearRect(0, 0, cv.width, cv.height); X.setTransform(d * k, 0, 0, d * k, d * (w - VW * k) / 2, d * (h - VH * k) / 2); X.globalCompositeOperation = "lighter";
      if (boost > .05 && !still) { X.strokeStyle = "#bfe6ff"; for (let i = 0; i < 34; i++) { const y = (i * 137 + 31) % VH, l = 60 + (i * 53) % 130, x = VW - ((g.t * 1500 + i * 211) % (VW + 200)); X.globalAlpha = boost * .5; X.lineWidth = 1 + i % 3; X.beginPath(); X.moveTo(x, y); X.lineTo(x + l * boost, y); X.stroke(); } }
      const sx = SX + kick(), sy = yOf(g.S.y); if (mode === "fly") { const f = (g.S.rest ? 8 : 17) + boost * 46 + R() * 5, q = X.createLinearGradient(sx - 16, 0, sx - 16 - f, 0); q.addColorStop(0, "#fff"); q.addColorStop(.3, "#ffd75a"); q.addColorStop(1, "rgba(255,90,20,0)"); X.globalAlpha = .9; X.fillStyle = q; X.beginPath(); X.moveTo(sx - 15, sy + 1 - boost * 3); X.lineTo(sx - 16 - f, sy + 5); X.lineTo(sx - 15, sy + 10 + boost * 3); X.fill(); if (!g.S.rest && R() < .6) puff({ k: "fire", x: sx - 20, y: sy + 5, vx: -60 - R() * 60, vy: (R() - .5) * 26, life: .4, s: 2 + R() * 3 }); }
      if (glowT > 0) { const q = X.createRadialGradient(sx, sy, 4, sx, sy, 46); q.addColorStop(0, `rgba(255,240,170,${glowT * .8})`); q.addColorStop(1, "rgba(255,200,80,0)"); X.globalAlpha = 1; X.fillStyle = q; X.fillRect(sx - 46, sy - 46, 92, 92); }
      if (mode === "fly" && (g.e >= 1 || g.even)) { const a = g.e >= 1 ? .5 + .2 * Math.sin(g.t * 9) : .22, q = X.createRadialGradient(sx, sy, 8, sx, sy, 44); q.addColorStop(0, `rgba(90,225,255,${a})`); q.addColorStop(1, "rgba(60,150,255,0)"); X.globalAlpha = 1; X.fillStyle = q; X.fillRect(sx - 44, sy - 44, 88, 88); }   // 고르게 내는 중 = 푸른 빛, 가득 = 더 밝게
      if (mode === "fly" && g.e >= 1) { const i = g.rocks.findIndex((q, k) => q.b && !g.rock[k] && q.t > g.t), q = g.rocks[i], rx = q ? SX + (q.t - g.t) * SPD : 1e9; if (rx < VW - 30) { X.globalAlpha = .9; X.strokeStyle = "#ff5f7a"; X.lineWidth = 3; X.setLineDash([16, 10]); X.lineDashOffset = -g.t * 40; X.beginPath(); X.arc(rx, yOf(q.m), 50, 0, 6.283); X.stroke(); X.setLineDash([]); } }   // 겨눔 표시
      for (let i = PT.length; i--;) { const p = PT[i]; p.t += dt; if (p.t >= p.life) { PT.splice(i, 1); continue; } if (p.t < 0) continue; const u = p.t / p.life; p.vx *= 1 - dt * 2.2; p.vy = p.vy * (1 - dt * 2.2) + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.w * dt; X.globalAlpha = 1 - u;
        if (p.k === "beam") { X.lineCap = "round"; [["#22b8ff", 22, .5], ["#8ff0ff", 11, .8], ["#fff", 5, 1]].forEach(([c, w, a]) => { X.globalAlpha = (1 - u) * a; X.strokeStyle = c; X.lineWidth = w; X.beginPath(); X.moveTo(p.x, p.y); X.lineTo(p.x2, p.y2); X.stroke(); }); }
        else if (p.k === "ring") { X.strokeStyle = p.c; X.lineWidth = 5 * (1 - u) + 1; X.beginPath(); X.arc(p.x, p.y, p.s * (1 - Math.pow(1 - u, 3)), 0, 6.283); X.stroke(); }
        else if (p.k === "flash") { const q = X.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.s); q.addColorStop(0, "#fff"); q.addColorStop(.3, "rgba(255,225,122,.8)"); q.addColorStop(1, "rgba(255,180,60,0)"); X.fillStyle = q; X.fillRect(p.x - p.s, p.y - p.s, p.s * 2, p.s * 2); }
        else if (p.k === "star") { X.save(); X.translate(p.x, p.y); X.rotate(p.r); X.fillStyle = p.c; X.beginPath(); for (let n = 0; n < 10; n++) { const a = n * .6283, q = n % 2 ? p.s * .45 : p.s; X.lineTo(Math.cos(a) * q, Math.sin(a) * q); } X.fill(); X.restore(); }
        else if (p.k === "rock") { X.globalCompositeOperation = "source-over"; X.save(); X.translate(p.x, p.y); X.rotate(p.r); X.fillStyle = "#7a4bb0"; X.strokeStyle = "#ff9a7a"; X.lineWidth = 1; X.beginPath(); [[-1, -.4], [.2, -1], [1, .1], [.1, .9]].forEach(([a, b]) => X.lineTo(a * p.s, b * p.s)); X.closePath(); X.fill(); X.stroke(); X.restore(); X.globalCompositeOperation = "lighter"; }
        else { X.fillStyle = p.k === "fire" ? (u < .3 ? "#fff2b0" : u < .6 ? "#ffb13d" : "#ff5a2e") : p.c; X.beginPath(); X.arc(p.x, p.y, p.s * (1 - u * .6), 0, 6.283); X.fill(); } }
      X.globalAlpha = 1; boost = Math.max(0, boost - dt * .75); shake *= Math.exp(-dt * 5); glowT = Math.max(0, glowT - dt * 2.6);
      red = Math.max(0, red - dt * 1.8); const low = mode === "fly" && g.hp > 0 && g.hp <= 30; if (low && (beatT -= dt) <= 0) { beatT = .85; buzz([28, 90, 28]); } const rd = $("#svRed"); if (rd) rd.style.opacity = Math.max(red * .9, low ? .22 + .16 * Math.sin(g.t * 7) : 0).toFixed(2); set(".svHp b", "style", `width:${g.hp}%`); set("#svHt", "text", String(Math.round(g.hp))); set(".svHp", "class", "svHp" + (g.hp <= 30 ? " low" : g.hp <= 60 ? " mid" : "")); set(".svGg b", "style", `width:${Math.round(g.e * 100)}%`); set(".svGg", "class", "svGg" + (g.e >= 1 ? " full" : ""));
      const el = $("#svWrap"); if (el) el.style.transform = shake > .03 && !still ? `translate(${((R() - .5) * 12 * shake).toFixed(1)}px,${((R() - .5) * 12 * shake).toFixed(1)}px)` : "";
    }
    const kick = () => { if (boost <= 0 || still) return 0; const u = 1 - boost; return u < .12 ? -14 * u / .12 : 120 * Math.sin(Math.min(1, (u - .12) / .88) * Math.PI) * Math.pow(1 - (u - .12) / .88, .6) - 14 * Math.max(0, 1 - (u - .12) / .1); };
    function frame(now) {
      const my = gen; raf = G.requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (!(dt > 0) || !mic) return;
      if (mode === "wait" && G.performance.now() < mute) { draw(dt, false); return; }   // 시작 효과음이 끝나고 0.3초 뒤부터 들음 — 효과음이 첫 '도'로 잡히지 않게(코덱스 12/14)
      const h = hear(G.performance.now());
      if (mode !== "fly" && ((idle = h.m != null && h.lv >= O.on ? 0 : idle + dt) > 60 || (held += dt) > 120)) { stopTo("소리가 들리지 않아서 마이크를 껐어요 · 준비되면 다시 시작해 주세요"); return; }   // 켜 둔 채 자리를 비워도 마이크가 계속 안 켜져 있게(TV 소리가 들려도 2분이면 끔)
      if (mode === "find") { const r = center(c, h.m, h.lv, dt, 1.5); $("#svMt").style.width = cl((c.t || 0) / 1.5 * 100, 0, 100) + "%"; if (r != null) { keep({ c: Math.round(r * 10) / 10, cd: dk() }); micOff(); show("found", `<div class="gap"></div><div class="box" style="padding:24px 20px;text-align:center"><div class="j" style="font-size:27px;color:var(--star)">편한 음을 찾았어요!</div><p>이 높이가 가운데예요. 오늘은 이 음에 맞춰 날아가요.</p></div><button type="button" class="sv-big j" data-sv="go">▶ 시작하기</button><div class="gap"></div>`); } return; }
      if (mode === "wait") {   // 첫 소리가 들려야 30초가 시작. 편한 음을 안 찾았으면 이 소리가 가운데
        const r = center(c, h.m, h.lv, dt, .3); if (r != null) { tune = ref == null ? { a: [], t: 0 } : null; if (ref == null) ref = r; mode = "fly"; Object.assign(g.S, { rest: false, quiet: 0, ref: h.m == null ? 0 : h.m - ref, pk: h.lv }); launch(); gl("begin", "star", () => g ? Object.assign(nums(), lanes(g.took)) : {}); }
        if (mode === "wait") { draw(dt, false); return; } }
      if (g.halt) { draw(dt, true); return; } if (g.over) { g.over -= dt; if (g.over <= 0) done(); else draw(dt, true); return; }   // 마지막 부딪힘은 잠깐 보여 주고 결과로
      if (tune) {   // 첫 소리는 흔히 아래에서 끌어올려 냄 → 이어지는 0.9초 동안 자리 잡은 음으로 '도'를 다시 맞춤(첫 별은 4초 뒤)
        tune.t += dt; if (h.m != null && Math.abs(h.m - ref) < 2) tune.a.push(h.m); else tune.t = 9;
        if (tune.t >= .9) { if (tune.a.length > 8) ref = med(tune.a.slice(tune.a.length >> 1)); tune = null; } }
      const deaf = g.S.rest && G.performance.now() < mute, got = tick(g, h.m == null || deaf ? null : h.m - ref, h.lv, dt);
      got.forEach((i) => { pops.push({ t: g.t, y: yOf(LANE[i]), x: g.S.rest ? "쉬면서도 +1" : "+1" }); catchStar(i); }); events();
      if (my !== gen) return;
      if (g.t >= DUR) { done(); return; } if (g.hp <= 0) g.over = .7; draw(dt, true);
    }
    function loop() { idle = held = 0; last = G.performance.now(); raf = G.requestAnimationFrame(frame); }
    function draw(dt, on) {
      const S = g.S, t = g.t, y = yOf(S.y); tilt += ((S.rest ? 0 : -S.v * 2.6) - tilt) * .2; if (on) hist.push({ t, y }); while (hist.length && hist[0].t < t - 1.5) hist.shift();
      fxDraw(dt); set("#svDn", "visibility", on && g.sink ? "visible" : "hidden"); if (g.sink) $("#svDn").setAttribute("transform", `translate(${SX} ${y.toFixed(1)})`); $("#svMe").setAttribute("transform", `translate(${(SX + kick()).toFixed(1)} ${y.toFixed(1)}) rotate(${cl(tilt, -20, 20).toFixed(1)})`);
      LANE.forEach((l, i) => { const e = $("#svS" + i), x = starX(i, t); if (g.took[i] || x < -40 || x > VW + 40) { if (e.style.display !== "none") e.style.display = "none"; return; } e.style.display = ""; e.setAttribute("transform", `translate(${x.toFixed(1)} ${yOf(l)}) scale(${(1 + .1 * Math.sin(t * 5 + i)).toFixed(3)})`); e.setAttribute("opacity", x < SX - 14 ? .3 : 1); });
      g.rocks.forEach((q, i) => { const e = $("#svR_" + i), x = SX + (q.t - t) * SPD; if (g.rock[i] === 1 || g.rock[i] === 3 || x < -100 || x > VW + 60) { if (e.style.display !== "none") e.style.display = "none"; return; } e.style.display = ""; e.setAttribute("transform", `translate(${x.toFixed(1)} ${(yOf(q.m) + Math.sin(t * 3 + i) * 2.5).toFixed(1)})`); }); $("#svMe").setAttribute("opacity", g.inv > 0 && (t * 12 | 0) % 2 ? .35 : 1);
      const w = S.rest ? 2 : 5, P = (h, k) => `${(SX - 14 - (t - h.t) * SPD).toFixed(1)} ${(h.y + 4 + k * w * (1 - (t - h.t) / 1.6)).toFixed(1)}`; $("#svTrail").setAttribute("d", on && hist.length > 2 ? "M" + hist.map((h) => P(h, -1)).concat(hist.slice().reverse().map((h) => P(h, 1))).join("L") + "Z" : "");
      { const a = STAR.map((q, i) => [starX(i, t), yOf(q.m), i]).filter((q) => q[0] > SX - 20 && q[0] < VW + 60); $("#svWay").setAttribute("d", a.map((q, i) => (i && q[2] % 5 ? "L" : "M") + q[0].toFixed(1) + " " + q[1]).join("")); }
      if (!still) $("#svHill").setAttribute("transform", `translate(${(-(t * 34 % 412)).toFixed(1)} 0)`);
      if (!still) $("#svDots").setAttribute("transform", `translate(${(-(t * 26 % 412)).toFixed(1)} 0)`);
      pops = pops.filter((p) => t - p.t < 1); if (pops.length || memo.pop) { memo.pop = pops.length; $("#svPops").innerHTML = pops.map((p) => { const a = t - p.t; return `<text transform="translate(${SX + (p.c && p.x.length > 4 ? 66 : 8)} ${cl(p.y - 26 - a * 26, 56, 410).toFixed(1)})" opacity="${(1 - a * a).toFixed(2)}" text-anchor="middle" font-family="Jua,sans-serif" font-weight="700" font-size="${p.c ? 19 : 22}" fill="${p.c || "#ffe17a"}" stroke="#1a1238" stroke-width="5" paint-order="stroke">${p.x}</text>`; }).join(""); }
      set("#svN", "text", String(g.n)); set("#svTm", "text", "00:" + pad(Math.max(0, Math.ceil(DUR - t)))); const co = $("#svCo"); if (co) { const v = g.combo >= 3 ? `${g.combo}연속!` : ""; if (memo.co !== v) { memo.co = v; co.hidden = !v; co.textContent = v; } }
      const dg = degOf(S.y), rs = on && S.rest && S.quiet >= .4; if (memo.dg !== dg[0]) { if (memo.dg != null) $("#svD" + memo.dg + " circle").setAttribute("fill", "#0f1a3a"); memo.dg = dg[0]; $("#svD" + dg[0] + " circle").setAttribute("fill", NC[dg[0]]); }
      if (mic || on) { set("#svSay", "html", rs ? g.sink ? "조금씩 내려가요 · 다시 부르면 올라가요" : DIFF[g.dif].fall ? "편하게 숨 쉬어요" : "편하게 숨 쉬어요 · 이 높이로 계속 날아가요" : on && g.e >= 1 ? "⚡ 가득! 바위가 앞에 오면 쏴요" : on ? `지금 <b class='j'>${dg[1]}</b> · 별을 따라 불러요` : G.performance.now() < mute ? "곧 출발해요 · 숨을 들이쉬어요" : idle > 8 ? "폰을 조금 가까이 대고 편하게 <b class='j'>우ー</b>" : "편하게 <b class='j'>우ー</b> 하면 투앙! 출발"); set("#svSay", "on", !!rs); }
    }
    const nums = () => ({ v: g.n, n: LANE.length, c: g.top, r: Math.round(g.hp), h: g.hits, w: g.hp > 0 && g.t >= DUR ? 1 : 0, d: g.dif, k: g.brk, p: Math.round(g.es * 10) });   // d 난이도 · k 레이저로 깬 바위 · p 고르게 낸 시간(0.1초) · r 남은 HP · h 부딪힌 횟수 · w 끝까지 날았는지
    function done() {
      micOff(); const win = g.hp > 0, n = g.n, L = lanes(g.took), r = finish(n, dk(), g.dif); gl("end", Object.assign(nums(), L));
      show("end", `<svg class="bg" viewBox="0 0 900 430" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="900" height="430" fill="url(#svNight)"/>${dots(2, 3)}<g transform="translate(6 92)"><g stroke="#ffcb37" stroke-width="7" stroke-linecap="round"><path d="M92 56 110 78M320 56 302 78M70 118 92 124M342 118 320 124"/></g>${use("svStar", 106, 10, 200)}<g fill="none" stroke="#3a2300" stroke-width="5" stroke-linecap="round"><path d="M172 112q9-12 18 0M222 112q9-12 18 0"/></g><path d="M188 126h36q-3 22-18 22t-18-22Z" fill="#a52c22"/>${use("svStar", 36, 80, 42)}${use("svStar", 340, 130, 38)}</g></svg>
        <div class="svTwo"><div><div style="height:212px"></div><div class="ribbon j" style="font-size:23px;margin:0">${win ? (n ? `끝까지 날았어요! 별 ${n}개` : "끝까지 날았어요!") : `여기까지! 별 ${n}개 모았어요`}</div></div><div>
        <div class="box sv-row">오늘의 최고 기록 · ${DIFF[g.dif].n}<b class="j" style="font-size:24px;color:var(--star)">별 ${r.best}개</b></div>
        ${r.first && host.badges ? `<div class="box sv-badge"><svg viewBox="0 0 104 112" aria-hidden="true"><path d="M52 4 98 30V80L52 108 6 80V30Z" fill="#182a66" stroke="#ffb52b" stroke-width="7" stroke-linejoin="round"/>${use("svShip", 14, 28, 76, 67, "rotate(-12 52 60)")}${use("svStar", 42, 10, 20)}</svg><div><div class="j" style="font-size:24px">첫 비행 배지</div><p>목소리로 처음으로 별을 모았어요!</p></div></div>`
          : `<div class="box sv-row" style="font-size:16px"><span>높은 별 ${L.sh}/${total(1)}</span><span>가운데 ${L.sm}/${total(0)}</span><span>낮은 별 ${L.sl}/${total(-1)}</span>${g.top >= 3 ? `<span>최고 ${g.top}연속</span>` : ""}</div>`}
        <div class="box sv-row" style="font-size:16px"><span>❤ ${win ? `${Math.round(g.hp)} 남음` : "다 썼어요"}</span><span>${g.hits ? `바위에 ${g.hits}번 부딪힘` : "바위를 모두 피했어요 👏"}${g.brk ? ` · ⚡${g.brk}개 격파` : ""}</span></div><canvas id="svParty" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3"></canvas><button type="button" class="sv-big j" data-sv="go">한 판 더</button>${host.badges ? `<button type="button" class="wide" data-sv="badges"><span>나의 배지 보기</span><span>›</span></button>` : ""}</div></div>`);
      party(win);
    }
    box.addEventListener("click", (e) => {
      const q = e.target.closest && e.target.closest("[data-dif]"); if (q) { dif = +q.dataset.dif; keep({ dif }); const at = scr.scrollTop; paintStart(); scr.scrollTop = at; return; }
      const b = e.target.closest && e.target.closest("[data-sv]"); if (!b) return; const a = b.dataset.sv;
      if (a === "back") { if (sub) sub.close(); else top.close(); }
      else if (a === "go") fly(); else if (a === "find") find();
      else if (a === "fx") { fx = !fx; if (!fx) hushSong(); keep({ fx: fx ? 1 : 0 }); const at = scr.scrollTop; paintStart(); scr.scrollTop = at; }
      else if (a === "badges" && host.badges) { hushSong(); host.badges(); }
    });
    const hid = () => { if (d.visibilityState === "hidden") hushSong(); if (d.visibilityState === "hidden" && (mode === "wait" || mode === "fly" || mode === "find")) stopTo("화면을 벗어나서 멈췄어요 · 다시 시작해 주세요"); };
    const bye = () => { hushSong(); micOff(); };
    const rs0 = () => size(); d.addEventListener("visibilitychange", hid); G.addEventListener("pagehide", bye); G.addEventListener("resize", rs0);
    const shut = () => { if (!cur) return; cur = null; gl("quit"); hushSong(); micOff(); d.removeEventListener("visibilitychange", hid); G.removeEventListener("pagehide", bye); G.removeEventListener("resize", rs0); box.remove(); host.onClose(); };
    cur = { live: () => !!mic, mode: () => mode, g: () => g };
    const top = layer(shut); size(); paintStart(); sing("starIn");
  }
  G.StarVoice = { open, cardHtml, listen, isOpen: () => !!cur, step, ship0, center, run0, tick, lanes, total, finish, O, LANE, STAR, ROCK, HP, DIFF, LZ, rocksOf, DUR, LO, HI, SX, SPD, _cur: () => cur };
})(typeof window !== "undefined" ? window : this);
