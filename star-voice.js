/* 🌟 별을 부르는 목소리(2026-12-13 사용자 시안 승인 '구현해') — 연습 천재 게임 탭의 보컬 게임. 목소리 높이로 우주선을 움직여 별을 모음
   필수 규칙: 무음 = 지금 높이 유지 + 앞으로는 계속 감. 추락·감점·실패 없음. 쉬는 중에도 별을 만나면 똑같이 1개
   음정 엔진은 연습 천재 것(yin·octFix·소음 기준)을 host로 받아 그대로 씀. 높이 규칙 step()만 게임 전용(onsetGate·calm은 늦어져서 안 씀)
   마이크: 이 게임을 시작할 때 따로 켜고 끝·뒤로·화면 꺼짐마다 완전히 끔. 녹음·저장·전송 없음(숫자만: 한 시간·별 수·높이별 별)
   저장: sn_play.star = { n 판, stars 모은 별 합, day, best 그날 최고, c 편한 음, cd 편한 음 날짜, fx } · 한 판 기록은 game-log.js 'star'
   게임 설계(별 수·높이)를 바꾸면 game-log.js score()와 서버 PLAY_G/PLAY_NUM, growth-badges.js도 함께 */
(function (G) {
  "use strict";
  const cl = (x, a, b) => Math.max(a, Math.min(b, x));
  /* ── 높이 규칙(순수 계산): m = 가운데에서 몇 반음(없으면 null), lv = 소리 크기(조용함 기준의 배수 × 0.2) ── */
  const O = { hold: .2, far: 2.5, conf: .08, wake: .12, on: .3, off: .15, tau: .16, max: 11, stop: .05, fade: .5 };   // 시작값 — 갤럭시 실제 목소리로 조정
  const LIM = 5, LANE = [0, 1, 1, 0, -1, -1, 0, 1, 0], GAP = 3, DUR = 30, SEMI = 4, SX = 150, SPD = 92;   // 한 칸 = 4반음 · 별 9개 · 3초 간격 · 이어지는 별은 한 칸까지만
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
      if (lv >= s.pk * .5) s.tgt = cl(m, -LIM, LIM);   // 말끝에 갑자기 작아지며 처지는 음은 무시(최근 크기는 0.5초쯤이면 잊어서, 여리게 부르는 낮은 음은 곧 따라감)
      const c = cl((s.tgt - s.y) * (1 - Math.exp(-dt / o.tau)), -o.max * dt, o.max * dt); s.y += c; s.v = c / dt;
    } else if (s.rest) s.quiet += dt;
    else {   // 끊기면 곧바로 부드럽게 멈추고, hold 초가 지나면 숨으로 봄
      s.quiet += dt; s.v *= Math.exp(-dt / o.stop); s.y = cl(s.y + s.v * dt, -LIM, LIM);
      if (s.quiet >= o.hold) { s.rest = true; s.v = 0; s.tgt = s.y; s.ref = null; s.pk = 0; }
    }
    return s;
  }
  /* 첫 소리·편한 음: 비슷한 높이(±1.5반음)가 need초 이어지면 그 가운데값 */
  const med = (a) => { const v = a.slice().sort((x, y) => x - y); return v[Math.floor(v.length / 2)]; };
  function center(c, m, lv, dt, need) {
    if (m == null || lv < O.on) { c.gap = (c.gap || 0) + dt; if (c.gap > .12) { c.a = []; c.t = 0; } return null; }
    c.gap = 0; if (c.a && c.a.length && Math.abs(m - med(c.a)) > 1.5) { c.a = []; c.t = 0; }
    (c.a = c.a || []).push(m); c.t = (c.t || 0) + dt; return c.t >= need ? med(c.a) : null;
  }
  const yOf = (m) => 200 - m / SEMI * 115, starX = (i, t) => SX + ((i + 1) * GAP - t) * SPD;
  const run0 = () => ({ t: 0, S: ship0(), took: LANE.map(() => 0), n: 0 });
  function tick(g, m, lv, dt) {   // 한 장면 진행 → 새로 얻은 별 번호들
    const got = []; g.t += dt; step(g.S, m, lv, dt);
    LANE.forEach((l, i) => { if (!g.took[i] && Math.abs(starX(i, g.t) - SX - 8) < 30 && Math.abs(yOf(g.S.y) - yOf(l * SEMI)) < 44) { g.took[i] = g.S.rest ? 2 : 1; g.n++; got.push(i); } });
    return got;
  }
  const lanes = (took) => { const f = (k) => LANE.reduce((a, l, i) => a + (l === k && took[i] ? 1 : 0), 0); return { sh: f(1), sm: f(0), sl: f(-1), i: took.filter((x) => x === 1).length }; };   // i = 소리 내며 얻은 별(나머지는 쉬면서)
  const total = (k) => LANE.filter((l) => l === k).length;

  /* ── 저장 ── */
  const KEY = "sn_play", pad = (n) => String(n).padStart(2, "0"), dk = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const all = () => { try { const s = JSON.parse(G.localStorage.getItem(KEY)); return s && typeof s === "object" ? s : {}; } catch (e) { return {}; } };
  const mine = () => { const s = all().star; return s && typeof s === "object" ? s : {}; };
  function keep(o) { const s = all(); s.star = Object.assign({}, s.star, o); try { G.localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} return s.star; }
  function finish(n, day) { const s = mine(), first = !(+s.stars > 0) && n > 0, best = Math.max(n, s.day === day ? +s.best || 0 : 0); keep({ n: (+s.n || 0) + 1, stars: (+s.stars || 0) + n, day, best }); return { first, best }; }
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
<ellipse cx="-5" cy="2" rx="6" ry="4" fill="#ffb3b8"/><ellipse cx="35" cy="2" rx="5" ry="4" fill="#ffb3b8"/><path d="M-60 16C-40 6 46 4 64 12 62 34 34 44 0 44S-56 36-60 16Z" fill="url(#svHull)"/><path d="M-56 24C-30 36 34 36 60 22 52 38 28 44 0 44S-48 38-56 24Z" fill="#1d7f9c"/><path d="M-50 17C-20 10 34 9 54 13" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></symbol></defs></svg>`;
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
#svBox #svField{margin:0 -16px;width:calc(100% + 32px);aspect-ratio:412/400;max-height:52dvh;background:#0b1230;display:block}
#svBox #svSay{text-align:center;font-size:19px;font-weight:700;padding:8px}#svBox #svSay b{font-size:25px;color:var(--star)}
#svBox .lvl{display:flex;align-items:center;gap:10px;font-size:15px;font-weight:600;padding:9px 14px}#svBox #svLb{width:98px;white-space:nowrap}#svBox #svBar{flex:1;height:24px;border-radius:7px;background:linear-gradient(90deg,#5bdc9a,#6ba4ff,#b184ff);position:relative}
#svBox #svPin{position:absolute;top:-6px;bottom:-6px;width:5px;margin-left:-2px;border-radius:3px;background:#fff;box-shadow:0 0 0 2px #0d1626}#svBox #svLane{border:2px solid #6ba4ff;border-radius:16px;padding:1px 4px;width:70px;text-align:center}
#svBox #svRest{display:flex;gap:14px;align-items:center;min-height:72px}#svBox #svRest svg{width:38px;flex:none}#svBox #svRest b{display:block;font-size:17px}#svBox #svRest span{font-size:15px;color:var(--dim)}
#svBox #svRest.on{background:#0f4a4c;border-color:var(--sea)}#svBox #svRest.on b{color:var(--sea)}#svBox #svRest.on span{color:#e2fffb}
#svBox .ribbon{background:var(--star);color:#2b1b00;font-size:29px;text-align:center;padding:12px 6px;border-radius:12px;box-shadow:0 5px 0 #c27f00;margin-bottom:6px}#svBox .sv-row{display:flex;justify-content:space-between;align-items:center;font-size:17px;font-weight:600}
#svBox .sv-badge{display:flex;gap:16px;align-items:center}#svBox .sv-badge svg{width:92px;flex:none}#svBox .sv-badge p{margin:4px 0 0}#svBox .sv-meter{height:14px;border-radius:7px;background:#0d1626;overflow:hidden;margin-top:12px}#svBox .sv-meter i{display:block;height:100%;width:0;background:var(--sea)}
#gameBox .svCard{display:flex;width:100%;align-items:center;gap:12px;text-align:left;margin:8px 0 14px;padding:10px 14px;min-height:92px;border-radius:18px;border:2px solid #ffcb37;background:linear-gradient(120deg,#0b1230,#24508c);color:#fff}#gameBox .svCard svg{width:78px;flex:none}#gameBox .svCard b{display:block;font-size:18px;color:#ffcb37}#gameBox .svCard span span{display:block;font-size:14px;font-weight:500;line-height:1.4}`;
  const use = (id, x, y, w, h, t) => `<use href="#${id}" x="${x}" y="${y}" width="${w}" height="${h || w}"${t ? ` transform="${t}"` : ""}/>`;
  const dots = (j, two) => { let h = ""; for (let i = 0; i < 34 * (two ? 2 : 1); i++) { const k = i % 34; h += `<circle cx="${(k * 97 + j * 31) % 412 + (i > 33 ? 412 : 0)}" cy="${(k * k * 23 + j * 40) % 350}" r="${k % 5 ? 1.2 : 2.2}" fill="${k % 7 ? "#fff" : "#9fe8ff"}" opacity="${.35 + k % 4 * .15}"/>`; } return h; };
  const NL = ["낮음", "가운데", "높음"], NC = ["#5bdc9a", "#6ba4ff", "#b184ff"];
  function css() {
    const d = G.document; if (d.getElementById("svCss")) return;
    const s = d.createElement("style"); s.id = "svCss"; s.textContent = CSS; d.head.appendChild(s);
    const w = d.createElement("div"); w.id = "svDefs"; w.innerHTML = DEFS; d.body.appendChild(w);
    const l = d.createElement("link"); l.rel = "stylesheet"; l.media = "print"; l.onload = () => { l.media = "all"; }; l.href = "https://fonts.googleapis.com/css2?family=Jua&display=swap"; d.head.appendChild(l);   // 늦거나 막혀도 기본 글씨로 바로 보임
  }
  const cardHtml = () => { css(); const s = mine(); return `<button type="button" class="svCard" data-star="1"><svg viewBox="-70 -62 140 124" aria-hidden="true">${use("svShip", -70, -62, 140, 124)}</svg><span><b>별을 부르는 목소리</b><span>🎤 목소리 높이로 우주선을 움직여요 · 30초${s.day === dk() && +s.best > 0 ? `<br>오늘 최고 별 ${+s.best}개` : ""}</span></span></button>`; };

  /* ── 화면과 마이크 ──
     host: { actx, yin, oct(m, now), octReset, gate() 소리 기준 크기, micMsg(e) → [제목, 안내], onClose, badges(선택) } */
  let cur = null;
  function open(host) {
    if (cur || !G.document) return; css();
    const d = G.document, box = d.createElement("div"); box.id = "svBox"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "별을 부르는 목소리");
    box.innerHTML = `<div class="svIn"><header><button type="button" data-sv="back" aria-label="뒤로">←</button><span>별을 부르는 목소리</span><button type="button" class="re" data-sv="go" hidden>다시</button></header><div class="scr"></div></div>`; d.body.appendChild(box);
    const scr = box.querySelector(".scr"), $ = (q) => box.querySelector(q);
    let gen = 0, mic = null, raf = 0, last = 0, g = null, hist = [], c = {}, ref = null, mode = "start", sub = null, lock = null, pops = [], fx = !!mine().fx, tilt = 0, idle = 0, held = 0, memo = {}, noise = [], floor = 0, note = "";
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
      const my = gen; try { const st = await ask(); if (my !== gen || !cur) { st.getTracks().forEach((t) => t.stop()); return; } const old = mic; plug(host.actx(), st); try { old.src.disconnect(); } catch (e) {} host.octReset(); } catch (e) {}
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
      mic.an.getFloatTimeDomainData(mic.buf); let r = 0; for (let i = 0; i < mic.buf.length; i++) r += mic.buf[i] * mic.buf[i]; r = Math.sqrt(r / mic.buf.length);
      const gate = Math.max(host.gate(), floor) || .008; let m = null;
      if (r > gate) { const y = host.yin(mic.buf, mic.sr, .22); if (y && y.clarity > .55) m = 69 + 12 * Math.log2(y.freq / 440); }
      m = host.oct(m, now);
      if (m == null && r < .06 && mode !== "fly") { noise.push(r); if (noise.length >= 60) { const v = noise.sort((a, b) => a - b); const w = Math.min(v[15] * 3, .04); floor = floor ? cl(w, floor * .75, floor * 1.25) : w; noise = []; } }   // 주변 소음에 맞춤(연습 화면과 같은 방식: 조용한 순간 하위 25% × 3). 날아가는 동안엔 숨소리가 기준을 올리지 않게 그대로 둠
      return { m, lv: r / gate * .2 };
    }
    const set = (q, k, v) => { if (memo[q + k] === v) return; memo[q + k] = v; const e = $(q); if (k === "text") e.textContent = v; else if (k === "html") e.innerHTML = v; else if (k === "on") e.classList.toggle("on", v); else e.setAttribute(k, v); };
    function show(m, html) { mode = m; memo = {}; $(".re").hidden = m !== "wait";   // 첫 소리가 헛기침 등으로 잘못 잡히면 바로 다시(가운데 높이도 새로)
       scr.innerHTML = html; scr.scrollTop = 0; }

    function paintStart() {
      const s = mine(), today = s.cd === dk() && Number.isFinite(s.c);
      show("start", `<svg class="bg" viewBox="0 0 412 470" aria-hidden="true"><rect width="412" height="470" fill="url(#svNight)"/>${dots(0)}<path d="M0 400q50-50 110-12t120-6 182-20v110H0Z" fill="#3b3a86"/><circle cx="345" cy="560" r="170" fill="#2b87b4"/><path d="M190 490a170 170 0 0 1 315-10" fill="none" stroke="#7fe4ea" stroke-width="6"/><path d="M0 440 185 318 225 372Z" fill="url(#svFlame)"/>${use("svShip", 118, 190, 236, 209, "rotate(-14 236 295)")}${use("svStar", 338, 18, 60)}${use("svStar", 52, 226, 36)}${use("svStar", 356, 200, 32)}<rect y="360" width="412" height="110" fill="url(#svFade)"/></svg>
        <div class="ttl j">별을 부르는<br>목소리</div><p class="c" style="font-weight:600;font-size:18px">목소리로 별을 모아요!</p><div class="art"></div><div class="gap"></div>
        ${note ? `<div class="box err" role="alert"></div>` : ""}
        <div class="box" style="font-weight:500">편하게 “우ー” 해 보세요. 높게 부르면 위로, 낮게 부르면 아래로 가요.<br><span style="color:var(--sea)">중간에 쉬어도 별을 모을 수 있어요.</span></div>
        <div class="two"><button type="button" class="wide" data-sv="find"><span>내 편한 음 찾기<small>${today ? "✓ 오늘 찾았어요" : "안 해도 괜찮아요"}</small></span><span>›</span></button>
        <button type="button" class="wide" data-sv="fx" aria-pressed="${fx}"><span>별 소리·진동<small>켤 땐 이어폰으로</small></span><span>${fx ? "켬" : "끔"}</span></button></div>
        <button type="button" class="sv-big j" data-sv="go">▶ 시작하기</button><p class="sub">녹음은 저장하지 않아요.</p>`);
      if (note) { $(".err").textContent = note; note = ""; }
    }
    const inSub = () => { if (!sub) sub = layer(() => { sub = null; leave(); }); };
    function leave() { gl("quit"); micOff(); g = null; if (cur) paintStart(); }   // 비행·찾기·결과 → 시작 화면
    function stopTo(msg) { note = msg; if (sub) sub.close(); else leave(); }

    async function find() {
      inSub(); c = {}; show("find", `<div class="gap"></div><div class="box" style="padding:24px 20px"><div class="j" style="font-size:25px">편하게 “우ー” 2초만 내 주세요</div><p>그 소리가 가운데 높이가 돼요. 거기서 조금만 높이거나 낮추면 별에 닿아요.</p><div class="sv-meter"><i id="svMt"></i></div><p class="sub" id="svHear" style="margin-top:12px">마이크를 켜는 중이에요</p></div><div class="gap"></div>`);
      if (await micOn()) { set("#svHear", "text", "듣고 있어요 · 작은 소리도 괜찮아요"); loop(); }
    }
    async function fly() {
      inSub(); gl("quit"); micOff(); g = run0(); hist = []; pops = []; c = {}; tilt = 0; const s = mine(); ref = s.cd === dk() && Number.isFinite(s.c) ? s.c : null;
      show("wait", `<div class="sv-hud"><div class="box"><svg width="28" height="28" aria-hidden="true">${use("svStar", 0, 0, 28)}</svg>별 <span><b class="j" id="svN">0</b> / ${LANE.length}</span></div><div class="box">남은 시간 <b class="j" id="svTm">00:30</b></div></div>
        <svg id="svField" viewBox="0 0 412 400" preserveAspectRatio="xMidYMid slice" role="img" aria-label="우주선이 별을 향해 날아가는 화면"><rect width="412" height="400" fill="url(#svNight)"/><g id="svDots">${dots(1, true)}</g><path d="M0 372q70-34 140-8t140-6 132-4v46H0Z" fill="#34418c"/><path d="M0 388q100-26 200-4t212-8v24H0Z" fill="#1c2a5c"/>
        <g fill="none" stroke-width="2.5" stroke-dasharray="12 8">${[1, 0, -1].map((l) => `<path d="M84 ${yOf(l * SEMI)}H412" stroke="${NC[l + 1]}"/>`).join("")}</g><g font-size="15" font-weight="700" text-anchor="middle">${[1, 0, -1].map((l) => `<rect x="10" y="${yOf(l * SEMI) - 16}" width="66" height="32" rx="16" fill="#0f1a3a" stroke="${NC[l + 1]}" stroke-width="2"/><text x="43" y="${yOf(l * SEMI) + 5}" fill="#fff">${NL[l + 1]}</text>`).join("")}</g>
        <path id="svTrail" fill="url(#svTail)"/><g>${LANE.map((_, i) => `<use href="#svStar" id="svS${i}" x="-27" y="-27" width="54" height="54"/>`).join("")}</g><g id="svPops"></g><g id="svMe">${use("svShip", -42, -37, 84, 74)}</g></svg>
        <div class="box" id="svSay">마이크를 켜는 중이에요</div><div class="box lvl"><span id="svLb">지금 내 음높이</span><div id="svBar"><i id="svPin"></i></div><span id="svLane">가운데</span></div>
        <div class="box" id="svRest"><svg viewBox="0 0 42 42" fill="none" stroke="#4fe0cf" stroke-width="3.5" stroke-linecap="round" aria-hidden="true"><path d="M4 14h20q7 0 7-5t-6-5M4 22h29q6 0 6 6t-7 5M4 30h14q6 0 6 5t-5 4"/></svg><div><b id="svR1"></b><span id="svR2"></span></div></div>`);
      draw(0, false); if (await micOn()) loop();
    }
    function ping() { if (!fx) return; try { G.navigator.vibrate && G.navigator.vibrate(25); } catch (e) {}
      try { const x = host.actx(), o = x.createOscillator(), v = x.createGain(), t = x.currentTime; o.frequency.value = 2400; v.gain.setValueAtTime(.05, t); v.gain.exponentialRampToValueAtTime(.0005, t + .09); o.connect(v); v.connect(x.destination); o.start(t); o.stop(t + .1); } catch (e) {} }   // 목소리 범위(1100Hz)보다 높고 0.1초라 우주선이 안 움직임
    function frame(now) {
      const my = gen; raf = G.requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (!(dt > 0) || !mic) return;
      const h = hear(G.performance.now());
      if (mode !== "fly" && ((idle = h.m != null && h.lv >= O.on ? 0 : idle + dt) > 60 || (held += dt) > 120)) { stopTo("소리가 들리지 않아서 마이크를 껐어요 · 준비되면 다시 시작해 주세요"); return; }   // 켜 둔 채 자리를 비워도 마이크가 계속 안 켜져 있게(TV 소리가 들려도 2분이면 끔)
      if (mode === "find") { const r = center(c, h.m, h.lv, dt, 1.5); $("#svMt").style.width = cl((c.t || 0) / 1.5 * 100, 0, 100) + "%"; if (r != null) { keep({ c: Math.round(r * 10) / 10, cd: dk() }); micOff(); show("found", `<div class="gap"></div><div class="box" style="padding:24px 20px;text-align:center"><div class="j" style="font-size:27px;color:var(--star)">편한 음을 찾았어요!</div><p>이 높이가 가운데예요. 오늘은 이 음에 맞춰 날아가요.</p></div><button type="button" class="sv-big j" data-sv="go">▶ 시작하기</button><div class="gap"></div>`); } return; }
      if (mode === "wait") {   // 첫 소리가 들려야 30초가 시작. 편한 음을 안 찾았으면 이 소리가 가운데
        const r = center(c, h.m, h.lv, dt, .3); if (r != null) { if (ref == null) ref = r; mode = "fly"; gl("begin", "star", () => g ? Object.assign({ v: g.n, n: LANE.length }, lanes(g.took)) : {}); }
        if (mode === "wait") { draw(dt, false); return; } }
      const got = tick(g, h.m == null ? null : h.m - ref, h.lv, dt);
      got.forEach((i) => { pops.push({ t: g.t, y: yOf(LANE[i] * SEMI), x: g.S.rest ? "쉬면서도 +1" : "+1" }); ping(); });
      if (my !== gen) return;
      if (g.t >= DUR) { done(); return; } draw(dt, true);
    }
    function loop() { idle = held = 0; last = G.performance.now(); raf = G.requestAnimationFrame(frame); }
    function draw(dt, on) {
      const S = g.S, t = g.t, y = yOf(S.y); tilt += ((S.rest ? 0 : -S.v * 2.6) - tilt) * .2; if (on) hist.push({ t, y }); while (hist.length && hist[0].t < t - 1.5) hist.shift();
      $("#svMe").setAttribute("transform", `translate(${SX} ${y.toFixed(1)}) rotate(${cl(tilt, -20, 20).toFixed(1)})`);
      LANE.forEach((l, i) => { const e = $("#svS" + i), x = starX(i, t); if (g.took[i] || x < -40 || x > 450) { if (e.style.display !== "none") e.style.display = "none"; return; } e.style.display = ""; e.setAttribute("transform", `translate(${x.toFixed(1)} ${yOf(l * SEMI)})`); e.setAttribute("opacity", x < SX - 40 ? .35 : 1); });
      const w = S.rest ? 4 : 11, P = (h, k) => `${(SX - 34 - (t - h.t) * SPD).toFixed(1)} ${(h.y + 6 + k * w * (1 - (t - h.t) / 1.6)).toFixed(1)}`; $("#svTrail").setAttribute("d", on && hist.length > 2 ? "M" + hist.map((h) => P(h, -1)).concat(hist.slice().reverse().map((h) => P(h, 1))).join("L") + "Z" : "");
      if (!still) $("#svDots").setAttribute("transform", `translate(${(-(t * 26 % 412)).toFixed(1)} 0)`);
      pops = pops.filter((p) => t - p.t < 1); if (pops.length || memo.pop) { memo.pop = pops.length; $("#svPops").innerHTML = pops.map((p) => { const a = t - p.t; return `<text transform="translate(${SX + 30} ${cl(p.y - 48 - a * 22, 26, 380).toFixed(1)})" opacity="${(1 - a * a).toFixed(2)}" text-anchor="middle" font-family="Jua,sans-serif" font-weight="700" font-size="24" fill="#ffe17a" stroke="#1a1238" stroke-width="5" paint-order="stroke">${p.x}</text>`; }).join(""); }
      set("#svN", "text", String(g.n)); set("#svTm", "text", "00:" + pad(Math.max(0, Math.ceil(DUR - t)))); $("#svPin").style.left = cl((S.y + LIM) * 10, 0, 100) + "%";
      const k = S.y > 2 ? 2 : S.y < -2 ? 0 : 1, rs = on && S.rest && S.quiet >= .4; set("#svLane", "text", NL[k]); set("#svLane", "style", `border-color:${NC[k]}`);
      if (mic || on) set("#svSay", "html", on ? "<b class='j'>우ー</b> 소리로 별을 잡아요!" : idle > 8 ? "폰을 조금 가까이 대고 편하게 <b class='j'>우ー</b>" : "편하게 <b class='j'>우ー</b> 하면 출발해요");
      set("#svRest", "on", rs); set("#svLb", "text", rs ? "우주선 높이" : "지금 내 음높이"); set("#svR1", "text", rs ? "편하게 숨 쉬어요" : "언제든 숨 쉬어도 돼요"); set("#svR2", "text", rs ? "우주선은 이 높이로 계속 날아가요." : "멈춰도 떨어지지 않아요.");
    }
    function done() {
      micOff(); const n = g.n, L = lanes(g.took), r = finish(n, dk()); gl("end", Object.assign({ v: n, n: LANE.length }, L));
      show("end", `<svg class="bg" viewBox="0 0 412 300" aria-hidden="true"><rect width="412" height="300" fill="url(#svNight)"/>${dots(2)}<g stroke="#ffcb37" stroke-width="7" stroke-linecap="round"><path d="M92 56 110 78M320 56 302 78M70 118 92 124M342 118 320 124"/></g>${use("svStar", 106, 10, 200)}<g fill="none" stroke="#3a2300" stroke-width="5" stroke-linecap="round"><path d="M172 112q9-12 18 0M222 112q9-12 18 0"/></g><path d="M188 126h36q-3 22-18 22t-18-22Z" fill="#a52c22"/>${use("svStar", 36, 80, 42)}${use("svStar", 340, 130, 38)}<rect y="230" width="412" height="70" fill="url(#svFade)"/></svg>
        <div style="aspect-ratio:380/190"></div><div class="ribbon j">${n ? `별 ${n}개 모았어요!` : "편하게 날아 봤어요!"}</div>
        <div class="box sv-row">오늘의 최고 기록<b class="j" style="font-size:24px;color:var(--star)">별 ${r.best}개</b></div>
        ${r.first && host.badges ? `<div class="box sv-badge"><svg viewBox="0 0 104 112" aria-hidden="true"><path d="M52 4 98 30V80L52 108 6 80V30Z" fill="#182a66" stroke="#ffb52b" stroke-width="7" stroke-linejoin="round"/>${use("svShip", 14, 28, 76, 67, "rotate(-12 52 60)")}${use("svStar", 42, 10, 20)}</svg><div><div class="j" style="font-size:24px">첫 비행 배지</div><p>목소리로 처음으로 별을 모았어요!</p></div></div>`
          : `<div class="box sv-row" style="font-size:16px"><span>높은 별 ${L.sh}개</span><span>가운데 ${L.sm}개</span><span>낮은 별 ${L.sl}개</span></div>`}
        <div class="gap"></div><button type="button" class="sv-big j" data-sv="go">한 판 더</button>${host.badges ? `<button type="button" class="wide" data-sv="badges"><span>나의 배지 보기</span><span>›</span></button>` : ""}`);
    }
    box.addEventListener("click", (e) => {
      const b = e.target.closest && e.target.closest("[data-sv]"); if (!b) return; const a = b.dataset.sv;
      if (a === "back") { if (sub) sub.close(); else top.close(); }
      else if (a === "go") fly(); else if (a === "find") find();
      else if (a === "fx") { fx = !fx; keep({ fx: fx ? 1 : 0 }); const at = scr.scrollTop; paintStart(); scr.scrollTop = at; }
      else if (a === "badges" && host.badges) host.badges();
    });
    const hid = () => { if (d.visibilityState === "hidden" && (mode === "wait" || mode === "fly" || mode === "find")) stopTo("화면을 벗어나서 멈췄어요 · 다시 시작해 주세요"); };
    const bye = () => { micOff(); };
    d.addEventListener("visibilitychange", hid); G.addEventListener("pagehide", bye);
    const shut = () => { if (!cur) return; cur = null; gl("quit"); micOff(); d.removeEventListener("visibilitychange", hid); G.removeEventListener("pagehide", bye); box.remove(); host.onClose(); };
    cur = { live: () => !!mic, mode: () => mode, g: () => g };
    const top = layer(shut); paintStart();
  }
  G.StarVoice = { open, cardHtml, isOpen: () => !!cur, step, ship0, center, run0, tick, lanes, total, finish, O, LANE, DUR, GAP, _cur: () => cur };
})(typeof window !== "undefined" ? window : this);
