/* 🎲 오늘의 놀거리(12/06) — 수강생 앱 첫 화면 카드. 장기 수강생의 성장 확인·격려·선생님과의 연결을 가볍게.
   ① 과거의 나와 한 판: 연습 천재(../pitch/)가 이 폰에 쌓은 날짜별 요약(vn_pitch_me)의 '숫자'만 읽어 한 달 전(없으면 첫 기록) vs 최근을 막대 둘로. 녹음은 저장·비교 안 함
   ② 귀로 푸는 10초 퀴즈: WebAudio로 두 소리(또는 세 음)를 들려주고 높은 쪽·올라감/내려감 맞히기. 5문제, 쉬운 음 차이부터. 최고 연속만 이 폰에 기억
   ③ 오늘의 뽑기 미션: 날짜로 정해지는 15초 미니 미션 하나(기존 연습으로 바로 가기). 완료 표시는 이 폰에
   ④ 선생님 응원 해금: 지난 레슨 뒤 연습한 날이 3일이 되면 선생님 응원이 열림(서버 칸 status.cheer_unlock 이 있으면 그것, 없으면 최근 레슨 노트의 응원)
   여기 저장은 모두 이 폰의 localStorage(sn_play)만 · 게임 한 판의 시간·성적은 game-log.js가 따로 적어 서버로 보냄(12/13 — 게임 설계가 바뀌면 그 파일의 이름표·성적 글도 함께) */
(function (G) {
  "use strict";
  const ME = G.document && G.document.currentScript, ART = ME && ME.src ? new URL("games/", ME.src).href : "../games/";   // 게임 그림 자리(scripts/sonic-art/ 로 만듦)
  const KEY = "sn_play", PKEY = "vn_pitch_me", NEED = 3;
  const pad = (n) => String(n).padStart(2, "0");
  const dk = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const addD = (k, n) => { const d = new Date(k + "T12:00:00"); d.setDate(d.getDate() + n); return dk(d); };
  const isDay = (k) => /^\d{4}-\d{2}-\d{2}$/.test(String(k || ""));
  const md = (k) => `${+k.slice(5, 7)}/${+k.slice(8, 10)}`;
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const LS = {
    get(k) { try { return JSON.parse(G.localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { G.localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  };
  const st = () => { const s = LS.get(KEY); return s && typeof s === "object" ? s : {}; };
  const save = (s) => LS.set(KEY, s);
  const gl = (f, ...a) => { try { if (G.GameLog) G.GameLog[f](...a); } catch (e) {} };   // 게임 기록(시간·성적)
  function markDay(day) { const s = st(), d = Array.isArray(s.days) ? s.days : []; if (!d.includes(day)) d.push(day); s.days = d.sort().slice(-60); save(s); }

  /* ── ① 과거의 나와 한 판 ── */
  const METRICS = [
    { k: "hold", name: "긴 음 버티기", unit: "초", dec: 1, go: "free" },
    { k: "score", name: "음정 점수", unit: "점", dec: 0, go: "free" },
    { k: "c0", name: "코스 1 · 한 음 유지", unit: "%", dec: 0, go: "course" },
    { k: "c1", name: "코스 2 · 스케일", unit: "%", dec: 0, go: "course" },
    { k: "c2", name: "코스 3 · 프레이즈", unit: "%", dec: 0, go: "course" },
    { k: "c3", name: "발성 스케일", unit: "%", dec: 0, go: "scale" },
    { k: "vib", name: "비브라토 연속", unit: "회", dec: 0, go: "vib" },
  ];
  function pitchDays(D) {   // 날짜별: 연습 초 · 최고 유지 · 점수 · 코스 단계별 최고 일치율 · 비브라토 최고 연속
    const by = {};
    if (!D || !Array.isArray(D.sessions)) return by;
    const day = (k) => by[k] || (by[k] = { sec: 0, vms: 0, sfs: 0 });
    for (const x of D.sessions) {
      if (!x || x.uid !== D.me || !isDay(x.day)) continue;
      const d = day(x.day); d.sec += +x.activeSec || 0; d.vms += +x.vms || 0; d.sfs += +x.sfs || 0;
      const t = x.st; if (!t) continue;
      if (+t.bestHold > 0) d.hold = Math.max(d.hold || 0, +t.bestHold);
      if (t.vib && +t.vib.best > 0) d.vib = Math.max(d.vib || 0, +t.vib.best);
      if (Array.isArray(t.co)) for (const c of t.co) { if (!c || !(c.stage >= 0 && c.stage <= 3) || !Number.isFinite(+c.cov)) continue; const k = "c" + c.stage; d[k] = d[k] == null ? +c.cov : Math.max(d[k], +c.cov); }
    }
    for (const k in by) if (by[k].vms > 0) by[k].score = Math.round(100 * by[k].sfs / by[k].vms);
    const fr = D.free && typeof D.free === "object" ? D.free : {};
    for (const k in fr) if (isDay(k) && +fr[k] > 0) day(k).sec += +fr[k] / 1000;   // 기록 도전 없이 자유 연습만 한 날도 '연습한 날'
    return by;
  }
  function pastMe(D, today) {
    const by = pitchDays(D), keys = Object.keys(by).sort(), cut = addD(today, -30);
    const out = [];
    for (const m of METRICS) {
      const ks = keys.filter((k) => k <= today && by[k][m.k] != null);
      if (!ks.length) continue;
      const r = (v) => m.dec ? Math.round(v * 10) / 10 : Math.round(v);
      const nowK = ks[ks.length - 1], old = ks.filter((k) => k <= cut), thenK = old.length ? old[old.length - 1] : ks[0];
      const best = r(Math.max(...ks.map((k) => by[k][m.k]))), now = { day: nowK, v: r(by[nowK][m.k]) };
      if (thenK === nowK) { out.push({ k: m.k, name: m.name, unit: m.unit, dec: m.dec, go: m.go, first: true, now, best }); continue; }
      const then = { day: thenK, v: r(by[thenK][m.k]), month: old.length > 0 };
      out.push({ k: m.k, name: m.name, unit: m.unit, dec: m.dec, go: m.go, first: false, then, now, best, diff: r(now.v - then.v) });
    }
    return out.sort((a, b) => (b.diff > 0) - (a.diff > 0));   // 늘어난 연습을 맨 위로(같으면 원래 순서)
  }
  const num = (v, dec) => dec ? (+v).toFixed(1) : String(Math.round(v));
  function pastMsg(r, today) {   // 나빠져도 부정적인 말은 쓰지 않음
    if (r.first) return "첫 기록이에요 — 다음에 비교해 드려요";
    if (r.diff > 0) return `+${num(r.diff, r.dec)}${r.unit} ${r.k === "score" ? "올랐어요" : "늘었어요"} 👏`;
    if (r.diff === 0) return "그대로 지켰어요 · 꾸준함이 실력이에요";
    return `${r.now.day === today ? "오늘은" : "요즘은"} 컨디션 체크 · 최고 기록 ${num(r.best, r.dec)}${r.unit}`;
  }
  function pastRowHtml(r, today) {
    const nowLab = r.now.day === today ? "오늘의 나" : `${md(r.now.day)}의 나`;
    const top = Math.max(r.now.v, r.first ? 0 : r.then.v) || 1;
    const bar = (lab, v, on) => `<div class="plBar"><span class="plBl">${esc(lab)}</span><span class="plBt"><i class="${on ? "on" : ""}" style="width:${Math.max(3, Math.min(100, v / top * 100)).toFixed(0)}%"></i></span><b>${num(v, r.dec)}${esc(r.unit)}</b></div>`;
    const up = !r.first && r.diff > 0;
    return `<div class="plPast"><div class="plPh"><b>${esc(r.name)}</b></div>
      ${r.first ? "" : bar(r.then.month ? `한 달 전 ${md(r.then.day)}` : `처음 ${md(r.then.day)}`, r.then.v, false)}${bar(nowLab, r.now.v, true)}
      <div class="plPm${up ? " up" : ""}">${esc(pastMsg(r, today))}</div></div>`;
  }

  /* ── ② 귀로 푸는 10초 퀴즈 ── */
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const PLAN = [["hi", 7, 12], ["hi", 5, 7], ["hi", 3, 4], ["dir", 3, 5], ["dir", 2, 3]];   // 쉬운 것(큰 음 차이)부터 → 뒤 두 문제는 세 음의 방향
  // (12/09 사용자 '너무 쉽지 않아? 시작 전에 난이도 선택') 보통 = 반음 1~4개, 어려움 = 반음 1개·반의반음(50센트)까지
  // (12/09 사용자 '난이도는 위쪽으로 더 확장하고 단계도 더 세분화') 8단계 — 숫자 = 반음(1반음 = 100센트). 사람 귀의 구분 한계는 연습한 사람 약 5~10센트, 보통 20~50센트
  const PLANS = { easy: PLAN, l2: [["hi", 4, 5], ["hi", 3, 4], ["hi", 2, 3], ["dir", 2, 3], ["dir", 2, 2]], mid: [["hi", 2, 3], ["hi", 2, 2], ["hi", 1, 2], ["dir", 1, 2], ["dir", 1, 1]],
    l4: [["hi", 1, 1], ["hi", 1, 1], ["hi", 1, 1], ["dir", 1, 1], ["dir", 1, 1]], hard: [["hi", 0.75, 0.75], ["hi", 0.5, 0.75], ["hi", 0.5, 0.5], ["dir", 0.75, 0.75], ["dir", 0.5, 0.5]],
    l6: [["hi", 0.4, 0.4], ["hi", 0.3, 0.4], ["hi", 0.3, 0.3], ["dir", 0.5, 0.5], ["dir", 0.4, 0.4]], l7: [["hi", 0.25, 0.25], ["hi", 0.2, 0.25], ["hi", 0.2, 0.2], ["dir", 0.3, 0.3], ["dir", 0.25, 0.25]],
    l8: [["hi", 0.15, 0.15], ["hi", 0.1, 0.15], ["hi", 0.1, 0.1], ["dir", 0.2, 0.2], ["dir", 0.15, 0.15]] };
  const LEVELS = [["easy", "🌱 1 새싹", "음 차이가 아주 커요 · 처음이라면"], ["l2", "🌿 2 입문", "반음 2~5개 차이"], ["mid", "🔥 3 보통", "반음 1~3개 차이"], ["l4", "⚡ 4 숙련", "반음 1개 차이"],
    ["hard", "💎 5 어려움", "반음보다 작아요 (50~75센트)"], ["l6", "🎯 6 고수", "30~50센트 · 노래 잘하는 사람도 헷갈려요"], ["l7", "👂 7 달인", "20~30센트 · 귀 훈련이 필요해요"], ["l8", "👑 8 절대귀", "10~20센트 · 전문가 수준"]];
  function quizQs(rnd, lv) {
    return (PLANS[lv] || PLAN).map(([t, a, b]) => {
      const iv = Number.isInteger(a) && Number.isInteger(b) ? a + Math.floor(rnd() * (b - a + 1)) : Math.round((a + rnd() * (b - a)) * 100) / 100, base = 50 + Math.floor(rnd() * 10);   // 기준음 D3~B3(편한 높이, 가장 높은 음도 B4 아래)
      if (t === "hi") { const firstHi = rnd() < 0.5; return { t, iv, notes: firstHi ? [base + iv, base] : [base, base + iv], ans: firstHi ? 0 : 1 }; }
      const up = rnd() < 0.5; return { t, iv, notes: up ? [base, base + iv, base + 2 * iv] : [base + 2 * iv, base + iv, base], ans: up ? 1 : 0 };
    });
  }
  const Q_TEXT = { hi: ["어느 소리가 더 높아요?", ["첫 번째", "두 번째"]], dir: ["음이 내려가요, 올라가요?", ["⬇ 내려가요", "⬆ 올라가요"]] };   // (12/11 사용자) 내려가요 왼쪽 · 올라가요 오른쪽(음 맞추기 막대의 낮게·높게와 같은 방향)
  let AC = null;
  function playNotes(q) {   // 부드러운 시작·끝(딸깍 소리 없게), 작은 소리
    const Ctx = G.AudioContext || G.webkitAudioContext; if (!Ctx) return 0;
    try { AC = AC || new Ctx(); if (AC.state === "suspended") AC.resume(); } catch (e) { return 0; }
    const dur = q.t === "hi" ? 0.7 : 0.5, gap = q.t === "hi" ? 0.35 : 0.12; let t = AC.currentTime + 0.06;
    for (const m of q.notes) {
      const o = AC.createOscillator(), g = AC.createGain(); o.type = "triangle"; o.frequency.value = 440 * Math.pow(2, (m - 69) / 12);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.05); g.gain.setValueAtTime(0.25, t + dur - 0.18); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + 0.05); t += dur + gap;
    }
    return (t - AC.currentTime) * 1000;
  }
  // (12/09 사용자 '추천 순서대로 1·2·3 다 만들어줘') 음감 고급 훈련 3종 — 순수 계산은 여기(시험 가능), 화면은 quizOpen
  // ① 자동 난이도(적응형 계단): 2번 연속 맞히면 차이 ×0.7, 틀리면 ×1.4 — 약 70% 맞히는 지점에 머묾. 끝나면 마지막 꺾임 6번 평균 = 오늘 내 귀(센트)
  function stairNew(start) { return { c: start || 200, ok: 0, dir: 0, rev: [], n: 0 }; }
  function stairStep(sv, ok) {
    sv.n++; let d = 0;
    if (ok) { sv.ok++; if (sv.ok >= 2) { sv.ok = 0; d = -1; } } else { sv.ok = 0; d = 1; }
    if (d) { if (sv.dir && d !== sv.dir) sv.rev.push(sv.c); sv.dir = d; sv.c = Math.max(3, Math.min(1200, Math.round(sv.c * (d < 0 ? 0.7 : 1.4) * 10) / 10)); }
    return sv;
  }
  const STAIR_MAX = 24, STAIR_REV = 8;
  function stairDone(sv) { return sv.n >= STAIR_MAX || sv.rev.length >= STAIR_REV; }
  function stairResult(sv) { const r = sv.rev.slice(-6); return Math.round((r.length ? r.reduce((a, b) => a + b, 0) / r.length : sv.c) * 10) / 10; }
  // ② 드론 위 샵·플랫: 기준음(드론) 위에 같은 음·5도·옥타브를 얹고 −d/0/+d 센트. 10문제, 맞힐수록 d가 작아짐
  const DRONE_D = [50, 40, 32, 25, 20, 16, 12, 10, 8, 6];
  function droneQ(rnd, step) {
    const d = DRONE_D[Math.max(0, Math.min(DRONE_D.length - 1, step))], pool = d >= 25 ? [0, 7, 12, 4] : [0, 7, 12];   // (12/11 사용자 '문제 이상해') 3도는 '장3도'만 · 차이가 작아지면(25센트 미만) 3도는 안 냄 — 순정 장3도는 평균율보다 14센트 낮게 들려 '딱 맞아요'가 오히려 높게 느껴지고, 많이 낮춘 장3도(−40센트)는 단3도와 헷갈림
    const iv = pool[Math.floor(rnd() * pool.length)], base = 50 + Math.floor(rnd() * 8), off = [-1, 0, 1][Math.floor(rnd() * 3)];
    return { base, iv, cents: off * d, ans: off + 1, d };   // ans: 0 플랫 · 1 맞음 · 2 샵
  }
  // ③ 슬라이더 음 맞추기: 시작 위치를 ±40~90센트 어긋나게, 손으로 맞춘 오차(센트)
  function slideQ(rnd) { const sign = rnd() < 0.5 ? -1 : 1; return { base: 50 + Math.floor(rnd() * 10), off: sign * (40 + Math.round(rnd() * 50)) }; }
  function slideGrade(avg) { return avg <= 5 ? ["👑", "전문가 귀"] : avg <= 10 ? ["🥇", "아주 정확해요"] : avg <= 20 ? ["🥈", "좋아요"] : avg <= 35 ? ["🥉", "조금만 더"] : ["🎵", "연습하면 금방 줄어요"]; }
  // ④ 떨어지는 음 받기(12/12 사용자 '음 맞추기 슬라이더를 응용해 위에서 샘플 음이 떨어지고 시간 안에 맞추기')
  // (12/12 사용자 '잔챙이들을 다 죽이면 보스가 나타나고, 보스는 에너지볼 2개를 간격을 두고 쏜다. 그 간격음은 피아노 음계(미세 간격 없음).
  //  난이도가 낮을수록 단2도·장2도처럼 좁고, 올라갈수록 넓어지고 빨라지며, 3개까지 쏘는 보스가 나온다')
  //  3라운드 × (잔챙이 5 → 보스). 보스 음 간격 = 반음 정수만: 1보스 단2·장2도(2개) → 2보스 단3·장3도(2개) → 3보스 완전4·5도(3개)
  const FALL_MAX = 300;
  // (12/12 사용자 9차 '압살 방식') 스테이지 = 잔챙이 3마리 + 보스 1 · 몬스터 체력 없음 · 몬스터마다 에너지볼 1개
  //  볼 에너지를 0으로 만들면 볼이 몬스터에게 돌진해 압살 · 보스 볼은 크고 에너지가 많고, 절반 이하가 되면 음이 바뀜(iv = 바뀌는 반음 수)
  const FALL_STAGES = [
    { mob: { n: 3, ball: 100, sec: [11, 10], iv: [1, 2] }, boss: { lv: 1, balls: 1, ball: 300, sec: 13, gap: 0, iv: [2] } },
    { mob: { n: 3, ball: 120, sec: [9.5, 8.5], iv: [2, 3, 4] }, boss: { lv: 2, balls: 1, ball: 360, sec: 11.5, gap: 0, iv: [3, 4] } },
    { mob: { n: 3, ball: 140, sec: [8, 7], iv: [3, 4, 5] }, boss: { lv: 3, balls: 1, ball: 420, sec: 10, gap: 0, iv: [5, 7] } },
  ];
  // (12/14 사용자 '전설보다 어려운 단계 2개 더 · 1단계를 쉬움부터') 0 쉬움(예전 이름 보통 — 숫자 그대로) · 1 보통(예전 어려움) · 2 어려움(예전 매우 어려움) · 3 전설 · 4 신화 · 5 초월. 자리 번호가 그대로라 예전 최고점·깬 기록이 이어짐 · 앞 단계를 끝까지 깨면(보스 3 처치) 다음 단계가 열림
  //  t = 떨어지는 시간 배율 · e = 볼 에너지 배율 · iv = 스테이지별 공격 뒤 음 간격(반음 정수 · null = 보통 그대로) · off = 첫 정답 자리(센트)
  //  cut = 이 오차(센트) 안이어야 볼이 깎임(null = 보통 판정) · heal = 스테이지 사이 회복 배율 · tgt = 맞은 뒤 🎯 정답 자리 표시 · mul = 끝까지 깬 판에만 붙는 점수 배율(코덱스: 일부러 지는 판으로 기체 해금 못 하게)
  const FALL_DIFF = [
    { name: "쉬움", ro: "으로", t: 1, e: 1, iv: null, off: null, cut: null, heal: 1, tgt: true, mul: 1, col: "#5fe08a", tag: "도레미파솔라시 · 볼에 계명이 보여요" },
    { name: "보통", ro: "으로", t: 0.8, e: 1.3, iv: [[2, 3], [4, 5], [6, 7]], off: [100, 300], cut: null, heal: 1, tgt: true, mul: 1.3, col: "#ffd166", tag: "계명 보임 · 더 빨리 · 볼이 더 단단" },
    { name: "어려움", ro: "으로", t: 0.65, e: 1.5, iv: [[1, 2, 3, 4, 5, 6, 7], [1, 2, 3, 4, 5, 6, 7], [1, 2, 3, 4, 5, 6, 7]], off: [150, 350], cut: null, heal: 0.5, tgt: true, mul: 1.6, col: "#ff7a7a", tag: "계명은 맞힌 뒤에 · 회복 절반" },
    { name: "전설", ro: "로", t: 0.55, e: 1.6, iv: [[6, 7], [6, 7], [6, 7]], off: [200, 400], cut: 25, heal: 0, tgt: false, mul: 2, col: "#c99bff", tag: "반음 섞임 · 1/4반음 안만 깎임 · 회복 없음" },
    { name: "신화", ro: "로", t: 0.52, e: 1.7, iv: [[6, 7], [6, 7], [6, 7]], off: [250, 450], cut: 20, heal: 0, tgt: false, mul: 2.5, col: "#5fd8ff", tag: "1/5반음 안만 깎임 · 더 빠르고 단단 · 회복·🎯 없음" },
    { name: "초월", ro: "로", t: 0.48, e: 1.8, iv: [[6, 7], [6, 7], [6, 7]], off: [300, 500], cut: 15, heal: 0, tgt: false, mul: 3, col: "#ffffff", tag: "1/7반음 안만 깎임 · 가장 빠르고 단단 · 회복·🎯 없음" },
  ];
  function difOpen(so) { const c = (so && so.clear) || {}; let n = 1; while (n < FALL_DIFF.length && c[n - 1] === true) n++; return n; }   // 열린 단계 수(쉬움은 처음부터)
  function difPick(s) { const so = (s && s.sonic) || {}, d = +so.dif || 0; return Number.isInteger(d) && d > 0 && d < difOpen(so) ? d : 0; }   // (코덱스) 잘못 저장된 값은 쉬움
  const FALL_ME = 600, FALL_BALL = 100;   // 내 체력 · 공격 세기 기준(완벽 = 볼 에너지 −100)
  // (12/13 사용자 '저 두 게임은 삭제') 높낮이 맞히기·음 맞추기 슬라이더를 목록에서 뺌 → 스페이스소닉은 처음부터 열림(해금 조건이던 두 놀이가 없어서). 예전 기록·받은 배지는 그대로 남음
  function sonicOpen() { return { lv: true, sl: true, ok: true }; }
  // (12/12 사용자 '한 번 공격하고 나면 에너지볼에서 다른 음 · 같은 자리로 반복 공격하지 않게') 공격할 때마다 볼의 새 음(반음 정수 · 단계별 간격 · 7반음 넘게 멀어지면 되돌아옴)
  function fallShift(rnd, cum, iv) { const a = iv && iv.length ? iv : [2], r = rnd(), st = a[Math.floor(rnd() * a.length)]; let d = cum >= 7 ? -1 : cum <= -7 ? 1 : r < 0.5 ? -1 : 1; if (Math.abs(cum + d * st) > 7 && Math.abs(cum - d * st) <= Math.abs(cum + d * st)) d = -d; return cum + d * st; }
  // (12/14 사용자 '같은 몬스터에게 같은 제시음이 반복적으로 나오지 않게') heard = 이 몬스터가 이미 들려준 음(기준음에서 반음 수). ① 단계 간격에 맞는 안 나온 음 → ② 간격이 가장 비슷한 안 나온 음 → ③ 다 나왔으면 가장 오래전 음. ok = 막대 안에 들어오는지
  function fallFresh(rnd, cum, iv, heard, ok, span) {
    const N = span || 7, a = iv && iv.length ? iv : [2], gap = (c) => Math.min(...a.map((v) => Math.abs(Math.abs(c - cum) - v))), all = []; for (let c = -N; c <= N; c++) if (c !== cum && (!ok || ok(c))) all.push(c);
    const pick = (l) => l[Math.floor(rnd() * l.length)], fresh = all.filter((c) => !heard.includes(c)); if (!all.length) return span ? cum : fallShift(rnd, cum, iv);
    if (fresh.length) { const m = Math.min(...fresh.map(gap)); return pick(fresh.filter((c) => gap(c) === m)); }
    return all.sort((x, y) => heard.lastIndexOf(x) - heard.lastIndexOf(y))[0];
  }
  // (12/20 사용자 '계명식 제시음 구현해') 스테이지마다 '도'를 정해 먼저 들려주고, 볼은 그 도부터 높은 도까지의 음만 냄.
  //  쉬움·보통 = 도레미파솔라시 + 볼에 계명 · 어려움 = 도레미파솔라시, 계명은 맞힌 뒤에 · 전설부터 = 반음까지, 계명은 맞힌 뒤에
  const SOL = ["도", "도♯", "레", "레♯", "미", "파", "파♯", "솔", "솔♯", "라", "라♯", "시"], SOL_SHOW = 2, SOL_DIA = 3;
  const solName = (m, key) => { const d = Math.round(m - key); return (d >= 12 ? "높은 " : d < 0 ? "낮은 " : "") + SOL[((d % 12) + 12) % 12]; };
  const solPool = (dif) => dif < SOL_DIA ? [0, 2, 4, 5, 7, 9, 11, 12] : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];   // 도에서 반음 수
  function solKey(rnd, old) { let k; do k = 50 + Math.floor(rnd() * 6); while (k === old); return k; }   // 레3~솔3 · 앞 스테이지와 다른 도
  // (12/12 사용자 'A로 하고 점수를 쌓으면 B·C 기체를 얻게 · B는 차지가 느린 대신 한 방이 센 기체 · 효과 색도 다르게')
  //  A 소닉 윙(기본·균형) / B 튜닝포크(누적 10,000점 · 다음 공격까지 2.2초 · 세기 ×1.8 · 빗나가면 HP −30) / C 스피커 아크(누적 25,000점 · 세기 ×0.8 · 완벽마다 HP +25)
  const SHIPS = {
    a: { name: "소닉 윙", need: 0, cd: 0, mul: 1, miss: 0, heal: 0, tag: "균형형 · 차지 빠름 · 세기 보통" },
    b: { name: "튜닝포크 크루저", need: 10000, cd: 2200, mul: 1.8, miss: 30, heal: 0, tag: "한 방형 · 차지 느림 · 세기 아주 셈" },
    c: { name: "스피커 아크", need: 25000, cd: 0, mul: 0.8, miss: 0, heal: 25, tag: "회복형 · EXCELLENT마다 HP +25 · 세기 조금 약함" },
  };
  function shipsOpen(pts) { pts = +pts || 0; return Object.keys(SHIPS).filter((k) => pts >= SHIPS[k].need); }
  function shipPick(s) { const so = (s && s.sonic) || {}, k = so.ship; return SHIPS[k] && shipsOpen(so.pts).includes(k) ? k : "a"; }
  const IV_NAME = { 1: "단2도", 2: "장2도", 3: "단3도", 4: "장3도", 5: "완전4도", 6: "증4도", 7: "완전5도" };
  // (12/13 사용자 '일반 몬스터도 몬스터마다 특성을 다변화 · 구현해') 종류마다 키우는 귀가 다름 — 소리 자체는 흐리거나 흔들지 않고, 갑자기 빨라지지도 않음(코덱스·안티그라비티)
  //  t·e = 떨어지는 시간·볼 에너지 배율 · iv = 맞힌 뒤 음 간격(null = 스테이지 그대로) · near/far = 첫 정답 자리도 가깝게/멀게 · safe = 다시 들어도 안 가까워짐 · iv1·off1 = 보통 1스테이지(첫 판 초보)에선 조금만 점프(안티그라비티)
  const MOB_TR = [null,
    { id: "step", tag: "옆 음으로 조금씩 움직여요", ear: "작은 음 차이", t: 0.87, e: 0.7, iv: [1, 2], off: [60, 150] },
    { id: "echo", tag: "몇 번이든 다시 들어도 돼요", ear: "정확히 맞추기", t: 1.25, e: 1.15, iv: null, off: null, safe: true },
    { id: "jump", tag: "멀리 점프해요", ear: "큰 도약", t: 1.15, e: 1.1, iv: [4, 5, 6, 7], off: [200, 350], iv1: [3, 4], off1: [150, 250] },
  ];
  function mobTrait(o, D, hard) {   // 일반 몬스터 하나에 특성 입히기 · 전설은 도약이 늘 6~7반음
    const T = MOB_TR[(o.n - 1) % 3 + 1], R = D.off; o.tr = (o.n - 1) % 3 + 1; o.sec = Math.round(o.sec * T.t * 10) / 10; o.ball = Math.round(o.ball * T.e);
    if (T.iv) o.iv = T.id === "jump" && D.cut != null ? [6, 7] : T.iv;
    if (!hard) { if (T.off) o.offR = T.off; if (o.stage === 1 && T.iv1) { o.iv = T.iv1; o.offR = T.off1; } } else if (T.id === "step") o.offR = [R[0], Math.round((R[0] + R[1]) / 2)]; else if (T.id === "jump") o.offR = [Math.round((R[0] + R[1]) / 2), R[1] + 50];
    return o;
  }
  function fallFoes(d) {   // 나오는 몬스터 차례(12마리) · d = 난이도
    const out = [], D = FALL_DIFF[d | 0] || FALL_DIFF[0], hard = D !== FALL_DIFF[0];
    FALL_STAGES.forEach((S, si) => { const m = S.mob, iv = D.iv ? D.iv[si] : null;
      for (let i = 0; i < m.n; i++) { const o = { stage: si + 1, boss: 0, n: i + 1, balls: 1, ball: Math.round(m.ball * D.e), iv: iv || m.iv, sec: Math.round((m.sec[0] + (m.sec[1] - m.sec[0]) * (m.n > 1 ? i / (m.n - 1) : 0)) * D.t * 10) / 10, gap: 0 }; if (hard) o.offR = D.off; out.push(mobTrait(o, D, hard)); }
      const b = Object.assign({ stage: si + 1, boss: S.boss.lv, n: 0 }, S.boss); if (hard) Object.assign(b, { ball: Math.round(S.boss.ball * D.e), sec: Math.round(S.boss.sec * D.t * 10) / 10, iv: iv || S.boss.iv, offR: D.off }); out.push(b); });
    return out;
  }
  function fallVolley(rnd, foe, g, K) {   // K = { key: 도, pool } 계명식 음 · 몬스터가 한 번 쏘는 볼들 · g = 진행도 0~1(뒤로 갈수록 정답 자리가 멀어짐)
    const R = foe.offR;   // 어려운 단계·몬스터 특성: 첫 정답 자리 범위(센트) — 막대 범위는 정답이 항상 닿게 넓힘
    if (!foe.boss) { const sign = rnd() < 0.5 ? -1 : 1, mag = R ? Math.round(R[0] + (R[1] - R[0]) * (0.5 * Math.min(1, g || 0) + 0.5 * rnd())) : Math.min(250, Math.round(60 + (g || 0) * 120 + rnd() * 70));
      return { boss: 0, tr: foe.tr || 0, safe: !!(MOB_TR[foe.tr] && MOB_TR[foe.tr].safe), ball: foe.ball || FALL_BALL, base: K ? K.key + K.pool[Math.floor(rnd() * K.pool.length)] : 50 + Math.floor(rnd() * 10), cums: [0], off: sign * mag, sec: foe.sec, gap: 0, range: R ? Math.max(FALL_MAX, Math.ceil((mag + 120) / 50) * 50) : FALL_MAX }; }
    const cums = [0];
    for (let j = 1; j < foe.balls; j++) { const iv = (foe.iv || [2])[Math.floor(rnd() * (foe.iv || [2]).length)], dir = rnd() < 0.5 ? -1 : 1; cums.push(cums[j - 1] + dir * iv); }   // 반음 정수만
    const lo = Math.min(...cums), hi = Math.max(...cums), mid = (lo + hi) / 2, sign = rnd() < 0.5 ? -1 : 1, mag = R ? R[0] + Math.round(rnd() * (R[1] - R[0])) : 60 + Math.round(rnd() * 90);
    const off = Math.round(mid * 100) + sign * mag, span = Math.max(Math.abs(lo * 100 - off), Math.abs(hi * 100 - off));
    return { boss: foe.boss, ball: foe.ball, base: K ? K.key + K.pool[Math.floor(rnd() * K.pool.length)] : 52 + Math.floor(rnd() * 6) - Math.round(mid), cums, off, sec: foe.sec, gap: foe.gap, range: Math.max(FALL_MAX, Math.ceil((span + 120) / 50) * 50) };
  }
  function trAvg(R) { const o = {}; [1, 2, 3].forEach((t) => { const a = (R || []).filter((x) => x.tr === t); if (a.length) o["x" + t] = Math.round(a.reduce((s, x) => s + x.err, 0) / a.length); }); return o; }   // 게임 기록: 몬스터 종류별 평균 오차(센트) — 쏜 적 없으면 칸 없음
  function fallJudge(err) { return err <= 10 ? ["perfect", "👑 완벽", 100] : err <= 25 ? ["great", "🎯 좋아요", 70] : err <= 50 ? ["good", "🙂 아깝다", 40] : ["miss", "💧 놓쳤어요", 0]; }
  // (12/12 사용자 '음정에 자신 있으면 반격 버튼, 특정 범위 이내로 맞추면 추가 점수') 반격 = 15센트(약 1/7반음) 안이면 +50
  // (12/12 사용자 '받기/반격 두 개 버튼을 둘 필요가 없지 않나?') 버튼은 하나(지금 이름 '⚡ 음파공격') — 눌렀을 때 15센트 안이면 저절로 반격 성공(벌점 없음)
  const FALL_COUNTER = 15, FALL_COUNTER_BONUS = 50, AUTO_OK = 1000, AUTO_NO = 2000;
  // (12/14 사용자 '맞추는 정도를 bad~excellent 영어 등급으로 · 잘 맞을수록 효과·소리·흔들림·진동 세게') 0 BAD(1/2반음 밖) · 1 OKAY · 2 GOOD(1/4반음 안) · 3 GREAT(1/7반음 안) · 4 EXCELLENT(1/10반음 안) — 점수·깎임 규칙은 그대로
  const GRADES = ["BAD", "OKAY", "GOOD", "GREAT", "EXCELLENT"];
  function fallRank(err) { err = Math.abs(+err || 0); return err <= 10 ? 4 : err <= 15 ? 3 : err <= 25 ? 2 : err <= 50 ? 1 : 0; }
  function fallPoints(err, combo) { const pts = fallJudge(err)[2]; if (pts < 70) return pts; return pts + (combo >= 3 ? 10 : 0) + (err <= FALL_COUNTER ? FALL_COUNTER_BONUS : 0); }
  // (12/12 사용자 '정확도에 따라 에너지볼의 밀려남 정도와 체력 깎임이 다르게') 볼 체력 깎임: 반격(1/7반음 안) 100 = 한 방에 깨짐 · 좋아요 70 · 아깝다 40 · 놓침 0
  function fallDmg(err) { err = Math.abs(+err || 0); return err <= FALL_COUNTER ? FALL_BALL : fallJudge(err)[2]; }
  //  밀려남(떨어진 거리 비율): 정확할수록 큼 — 딱 0.5 · 1/2반음 0.12 · 그 밖 0
  function fallKnock(err) { err = Math.abs(+err || 0); return err <= 50 ? Math.round((0.12 + 0.38 * (1 - err / 50)) * 100) / 100 : 0; }
  function fallGrade(total, n) { const a = total / Math.max(1, n || 8); return a >= 100 ? ["👑", "전문가 귀"] : a >= 75 ? ["🥇", "아주 정확해요"] : a >= 50 ? ["🥈", "좋아요"] : a >= 25 ? ["🥉", "조금만 더"] : ["🎵", "하다 보면 금방 늘어요"]; }   // 공 하나당 평균 점수
  // (12/12 사용자 ''39센트' 체감이 어렵다 '1/Y반음'') 오차를 반음 조각으로: 39센트 → 약 1/3반음 · 100센트 이상은 '약 1.5반음'
  function semi(c) { c = Math.abs(+c || 0); if (c < 5) return "거의 딱"; if (c >= 100) return `약 ${Math.round(c / 50) / 2}반음`; const y = Math.round(100 / c); return y <= 1 ? "약 1반음" : `약 1/${y}반음`; }
  function keepHist(key, v, day) { const s = st(), h = Array.isArray(s[key]) ? s[key] : []; h.push({ day, v }); s[key] = h.slice(-60); save(s); markDay(day); return h; }
  function lastOther(h) { return h.length >= 2 ? h[h.length - 2].v : null; }
  // 소리: 한 음 또는 두 음 겹치기(드론), 계속 울리는 음(슬라이더)
  // (12/12 코덱스) 게임 음(볼 음·다시 듣기)은 한 출구로 — 새 발사·다시 듣기·처치·닫기 때 남은 음을 끊음
  let NOUT = null;
  function noteOut() { if (!NOUT || NOUT.context !== AC) { NOUT = AC.createGain(); NOUT.connect(AC.destination); } return NOUT; }
  function notesCut() { if (!NOUT) return; const n = NOUT; NOUT = null; try { n.gain.setTargetAtTime(0, n.context.currentTime, 0.015); setTimeout(() => { try { n.disconnect(); } catch (e) {} }, 300); } catch (e) {} }
  function playPair(mA, mB, dur, gapOrOverlap) {   // gapOrOverlap<0 = 겹침
    const Ctx = G.AudioContext || G.webkitAudioContext; if (!Ctx) return 0;
    try { AC = AC || new Ctx(); if (AC.state === "suspended") AC.resume(); } catch (e) { return 0; }
    const t0 = AC.currentTime + 0.06, one = (m, t, len, v) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = "triangle"; o.frequency.value = 440 * Math.pow(2, (m - 69) / 12);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.06); g.gain.setValueAtTime(v, t + len - 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g); g.connect(noteOut()); o.start(t); o.stop(t + len + 0.05); };
    if (gapOrOverlap < 0) { one(mA, t0, dur + 1.2, 0.16); one(mB, t0 + 0.6, dur, 0.16); return (dur + 1.3) * 1000; }
    one(mA, t0, dur, 0.22); one(mB, t0 + dur + gapOrOverlap, dur, 0.22); return (2 * dur + gapOrOverlap + 0.1) * 1000;
  }
  const CUE_V = 0.22 * Math.pow(10, 4 / 20);   // (12/20 사용자 '스페이스 소닉 제시음 볼륨 4dB 업') 볼 음·기준 도만 · 막대 소리와 효과음은 그대로
  function playSeq(ms, dur, gap) {   // 한 음씩 차례로(보스 공 · 음 간격 다시 듣기)
    const Ctx = G.AudioContext || G.webkitAudioContext; if (!Ctx) return 0;
    try { AC = AC || new Ctx(); if (AC.state === "suspended") AC.resume(); } catch (e) { return 0; }
    const t0 = AC.currentTime + 0.05;
    ms.forEach((m, i) => { const t = t0 + i * (dur + gap), o = AC.createOscillator(), g = AC.createGain(); o.type = "triangle"; o.frequency.value = 440 * Math.pow(2, (m - 69) / 12);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(CUE_V, t + 0.06); g.gain.setValueAtTime(CUE_V, t + dur - 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(noteOut()); o.start(t); o.stop(t + dur + 0.05); });
    return ms.length * (dur + gap) * 1000;
  }
  let held = null;
  function holdStart(m) { const Ctx = G.AudioContext || G.webkitAudioContext; if (!Ctx) return; try { AC = AC || new Ctx(); if (AC.state === "suspended") AC.resume(); } catch (e) { return; } holdStop();
    const o = AC.createOscillator(), g = AC.createGain(); o.type = "triangle"; o.frequency.value = 440 * Math.pow(2, (m - 69) / 12); g.gain.setValueAtTime(0.0001, AC.currentTime); g.gain.exponentialRampToValueAtTime(0.2, AC.currentTime + 0.05); o.connect(g); g.connect(noteOut()); o.start(); held = { o, g }; }
  function holdSet(m) { if (held) held.o.frequency.setTargetAtTime(440 * Math.pow(2, (m - 69) / 12), AC.currentTime, 0.01); }
  function holdStop() { if (!held) return; const { o, g } = held; held = null; try { g.gain.setTargetAtTime(0.0001, AC.currentTime, 0.03); o.stop(AC.currentTime + 0.2); } catch (e) {} }
  // (12/09 사용자 '맞혔을 때 진동·경쾌한 소리·보상 화면 효과, 마치면 점수와 함께 보상 화면·소리')
  function tone(seq, type) {   // seq: [[midi, 시작초, 길이초, 크기]]
    const Ctx = G.AudioContext || G.webkitAudioContext; if (!Ctx) return;
    try { AC = AC || new Ctx(); if (AC.state === "suspended") AC.resume(); } catch (e) { return; }
    const t0 = AC.currentTime + 0.03;
    for (const [m, at, len, v] of seq) {
      const o = AC.createOscillator(), g = AC.createGain(), t = t0 + at; o.type = type || "triangle"; o.frequency.value = 440 * Math.pow(2, (m - 69) / 12);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime((v || 0.18) * SFX_G, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + len + 0.05);
    }
  }
  // (12/12 사용자 '효과음도 너무 단순') 게임 효과음 — 여러 겹 합성(충격·잡음·종소리·화음) + 잔향(리버브) + 압축기
  let SFX = null;
  const SFX_G = Math.pow(10, -4 / 20);   // (12/13 사용자 '효과음이 제시음이나 슬라이드 음에 비해 너무 크다 · 4dB씩 줄여') 효과음·음악·팡파르 모두 −4dB(제시음·막대 음은 그대로)
  function sfxBus() {
    const Ctx = G.AudioContext || G.webkitAudioContext; if (!Ctx) return null;
    try { AC = AC || new Ctx(); if (AC.state === "suspended") AC.resume(); } catch (e) { return null; }
    if (SFX && SFX.ac === AC) return SFX;
    try { const out = AC.createGain(); out.gain.value = SFX_G; out.connect(AC.destination); const comp = AC.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 6; comp.connect(out);
      const dry = AC.createGain(); dry.gain.value = 0.9; dry.connect(comp);
      const rev = AC.createConvolver(), len = Math.floor(AC.sampleRate * 0.9), ir = AC.createBuffer(2, len, AC.sampleRate);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
      rev.buffer = ir; const wet = AC.createGain(); wet.gain.value = 0.32; rev.connect(wet); wet.connect(comp);
      SFX = { ac: AC, dry, rev, out }; } catch (e) { SFX = null; }
    return SFX;
  }
  let GOS = null;
  function sfxCut() { if (GOS) { GOS.stop(); GOS = null; } if (!SFX) return; try { SFX.out.gain.setTargetAtTime(0, SFX.ac.currentTime, 0.02); } catch (e) {} SFX = null; }   // (12/12 코덱스) 창을 닫으면 예약된 효과음·잔향까지 끊음
  function sOsc(B, type, f0, f1, t, len, v, wet) {
    const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(B.dry); if (wet) g.connect(B.rev); o.onended = () => { try { o.disconnect(); g.disconnect(); } catch (e) {} }; o.start(t); o.stop(t + len + 0.03);
  }
  function sNoise(B, t, len, v, type, f0, f1, wet, q) {
    const n = AC.createBuffer(1, Math.max(1, Math.floor(AC.sampleRate * len)), AC.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); src.buffer = n; f.type = type; f.Q.value = q || 0.8; f.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    src.connect(f); f.connect(g); g.connect(B.dry); if (wet) g.connect(B.rev); src.onended = () => { try { src.disconnect(); f.disconnect(); g.disconnect(); } catch (e) {} }; src.start(t);
  }
  function sBell(B, f, t, v, len) {   // FM 종소리
    len = len || 1.2; const c = AC.createOscillator(), m = AC.createOscillator(), mg = AC.createGain(), g = AC.createGain();
    c.frequency.value = f; m.frequency.value = f * 3.5; mg.gain.setValueAtTime(f * 2.2, t); mg.gain.exponentialRampToValueAtTime(1, t + len); m.connect(mg); mg.connect(c.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + len); c.connect(g); g.connect(B.dry); g.connect(B.rev);
    c.onended = () => { try { c.disconnect(); m.disconnect(); mg.disconnect(); g.disconnect(); } catch (e) {} }; c.start(t); m.start(t); c.stop(t + len + 0.05); m.stop(t + len + 0.05);
  }
  // (12/13 사용자 '보스 등장 시 브라스 코드와 멜로디 웅장하고 긴장감 있는 음악 짧게 · 클리어 때 경쾌하고 해방감 있는 음악') 음원 파일 없이 합성 · [시작초, 길이초, 미디 음들]
  //  금관 = 살짝 어긋난 톱니파 두 겹 + 불 때 밝아졌다 어두워지는 저역 필터 · 화음은 음 여럿이 필터 하나를 같이 씀(폰 부담 줄임)
  function sBrass(B, ms, t, len, v, br) {
    const f = AC.createBiquadFilter(), g = AC.createGain(), os = [], end = t + len; f.type = "lowpass"; f.Q.value = 0.9; br = br || 1;
    f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(3400 * br, t + 0.06); f.frequency.exponentialRampToValueAtTime(1500 * br, end);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.035); g.gain.linearRampToValueAtTime(v * 0.75, t + Math.max(0.05, len * 0.75)); g.gain.linearRampToValueAtTime(0.0001, end);
    for (const m of ms) for (const c of [-6, 6]) { const o = AC.createOscillator(); o.type = "sawtooth"; o.frequency.value = 440 * Math.pow(2, (m - 69) / 12); o.detune.value = c; o.connect(f); o.start(t); o.stop(end + 0.03); os.push(o); }
    f.connect(g); g.connect(B.dry); g.connect(B.rev); os[os.length - 1].onended = () => { try { os.forEach((o) => o.disconnect()); f.disconnect(); g.disconnect(); } catch (e) {} };
  }
  const sTimp = (B, m, t, v) => { const f = 440 * Math.pow(2, (m - 69) / 12); sOsc(B, "sine", f * 1.5, f, t, 0.55, v, true); sNoise(B, t, 0.07, v * 0.5, "lowpass", 1400, 300, true); };
  function sChoir(B, ms, t, len, v) {   // 낮은 합창 '아—': 톱니파를 입 모양(포먼트) 필터 두 개에 통과 · 천천히 부풀었다 사라짐
    const g = AC.createGain(), bs = [[620, 5], [1050, 7]].map(([f, q]) => { const b = AC.createBiquadFilter(); b.type = "bandpass"; b.frequency.value = f; b.Q.value = q; b.connect(g); return b; }), os = [], end = t + len;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.22); g.gain.setValueAtTime(v, end - 0.35); g.gain.linearRampToValueAtTime(0.0001, end);
    for (const m of ms) for (const c of [-9, 8]) { const o = AC.createOscillator(); o.type = "sawtooth"; o.frequency.value = 440 * Math.pow(2, (m - 69) / 12); o.detune.value = c; bs.forEach((b) => o.connect(b)); o.start(t); o.stop(end + 0.03); os.push(o); }
    g.connect(B.dry); g.connect(B.rev); os[os.length - 1].onended = () => { try { os.forEach((o) => o.disconnect()); bs.forEach((b) => b.disconnect()); g.disconnect(); } catch (e) {} };
  }
  // (12/13 사용자 '보스마다 등장 음악이 달랐으면 · 지금 것은 문어 · 그 전 두 보스는 더 짧게') 셋 다 착지(1.58초)에 총주가 오게 — 천둥·화면 흔들림과 맞춤
  const GOB_MU = {   // 도깨비: 낮은 미단조, 북이 앞서 달리는 발 구르기 → 반음 위(파)로 비틀었다 제자리로 쾅
    ch: [[0.3, 0.2, [40, 47, 52]], [0.7, 0.2, [40, 47, 52]], [1.1, 0.2, [41, 48, 53]], [1.34, 0.2, [38, 45, 50]], [1.58, 0.9, [40, 47, 52, 55]]],
    me: [[0.3, 0.2, 64], [0.7, 0.2, 67], [1.1, 0.2, 65], [1.34, 0.2, 62], [1.58, 0.9, 64]], be: [[1.58, 40, 0.9]],
    ti: [[0.3, 40], [0.5, 40], [0.7, 40], [0.9, 40], [1.1, 41], [1.22, 41], [1.34, 38], [1.46, 38], [1.58, 40]], len: 2.55 };
  const DRA_MU = {   // 용: 라단조에서 반음씩 솟구치는 금관 → 착지에 높은 총주+합창 → 풀리지 않는 딸림화음으로 끝(싸움 시작)
    ch: [[0.3, 0.36, [38, 45, 50, 53]], [0.7, 0.36, [39, 46, 51, 55]], [1.1, 0.44, [40, 46, 52, 55]], [1.58, 0.68, [38, 45, 50, 53, 57]], [2.3, 0.85, [33, 45, 49, 52, 57]]],
    me: [[0.3, 0.36, 62], [0.7, 0.36, 67], [1.1, 0.44, 70], [1.58, 0.68, 74], [2.3, 0.85, 73]], cr: [[1.58, 0.7, [50, 57, 62, 65]], [2.3, 0.85, [49, 57, 61, 64]]], be: [[0, 50, 1.4], [1.58, 50, 1.4]],
    ti: [[0.3, 38], [0.7, 39], [1.1, 40], [1.34, 40], [1.46, 40], [1.58, 38], [2.06, 33], [2.18, 33], [2.3, 33]], len: 3.2 };
  const BOSS_MU = {   // 문어(마지막 보스) · (12/13 사용자 '더 어둡고 웅장하길') 낮은 다단조: 같은 화음을 무겁게 두 번 → 세온음(파#)으로 뒤틀림 → 착지(1.58초) 총주 → 내림가단조(먼 단조)로 꺼짐 → 다단조로 짓누르며 끝
    ch: [[0.3, 0.32, [36, 43, 48, 51]], [0.7, 0.32, [36, 43, 48, 51]], [1.1, 0.44, [36, 42, 48, 51]], [1.58, 0.88, [36, 43, 48, 51, 55]], [2.5, 0.76, [32, 44, 47, 51]], [3.3, 1, [36, 43, 48, 51, 55]]],
    me: [[0.3, 0.32, 60], [0.7, 0.32, 60], [1.1, 0.44, 66], [1.58, 0.56, 67], [2.18, 0.28, 63], [2.5, 0.46, 71], [3, 0.28, 68], [3.3, 1, 67]],
    cr: [[1.58, 1, [48, 55, 60, 63]], [2.5, 0.86, [51, 56, 59, 63]], [3.3, 1, [48, 55, 60, 63]]], be: [[0, 48, 1.5], [1.58, 48, 1.5], [3.3, 48, 1.05]],
    ti: [[0.3, 36], [0.7, 36], [1.1, 36], [1.34, 36], [1.46, 36], [1.58, 36], [2.5, 32], [3.06, 36], [3.18, 36], [3.3, 36]], len: 4.3 };
  const WIN_MU = {   // 다장조: 버금딸림 → 딸림 → 으뜸으로 탁 풀리는 팡파르(스테이지 클리어)
    ch: [[0, 0.4, [48, 55, 60, 64]], [0.45, 0.36, [53, 57, 60, 65]], [0.85, 0.36, [55, 59, 62, 67]], [1.25, 1, [48, 55, 60, 64, 67]]],
    me: [[0, 0.12, 67], [0.15, 0.12, 72], [0.3, 0.12, 76], [0.45, 0.2, 81], [0.7, 0.12, 79], [0.85, 0.18, 83], [1.08, 0.13, 86], [1.25, 1, 84]],
    ti: [[0, 36], [1.25, 36]], cy: [1.25], len: 2.25 };
  const ALL_MU = {   // 모든 스테이지 클리어: 위 팡파르에서 쉬지 않고 이어져 더 높이 올라가 끝(결과 화면까지)
    ch: WIN_MU.ch.slice(0, 3).concat([[1.25, 0.72, [48, 55, 60, 64, 67]], [2.05, 0.34, [45, 52, 60, 64]], [2.45, 0.34, [50, 57, 60, 65]], [2.85, 0.34, [55, 59, 62, 65]], [3.25, 0.36, [55, 59, 62, 67]], [3.65, 1.6, [36, 48, 55, 60, 64, 67]]]),
    me: WIN_MU.me.slice(0, 7).concat([[1.25, 0.72, 84], [2.05, 0.16, 76], [2.25, 0.16, 81], [2.45, 0.26, 84], [2.75, 0.1, 81], [2.85, 0.16, 83], [3.05, 0.16, 84], [3.25, 0.16, 86], [3.45, 0.16, 83], [3.65, 1.6, 88]]),
    ti: WIN_MU.ti.concat([[2.05, 45], [2.85, 43], [3.25, 43], [3.45, 43], [3.65, 36]]), cy: [3.65], len: 5.25 };
  const bossMu = (lv) => lv >= 3 ? [BOSS_MU, -2] : lv === 2 ? [DRA_MU, 0] : [GOB_MU, 0];   // [악보, 반음 옮김] — 문어는 전에 들리던 높이 그대로
  function music(B, M, t, up, win) {   // up = 반음 옮김 · win = 종소리 겹침·심벌
    const hz = (m) => 440 * Math.pow(2, (m + up - 69) / 12);
    M.ch.forEach(([at, len, ms]) => sBrass(B, ms.map((m) => m + up), t + at, len, win ? 0.055 : 0.08, win ? 1.1 : 0.6));
    M.me.forEach(([at, len, m]) => { sBrass(B, win ? [m + up] : [m + up, m + up - 12], t + at, len, win ? 0.12 : 0.14, win ? 1.5 : 1); if (win) sBell(B, hz(m), t + at, 0.035, Math.max(0.3, Math.min(0.9, len))); });
    M.ti.forEach(([at, m]) => { sTimp(B, m + up, t + at + (win ? 0 : 0.012), win ? 0.22 : 0.26); if (!win) { sOsc(B, "triangle", 260, 95, t + at + 0.012, 0.24, 0.2, true); sNoise(B, t + at + 0.012, 0.12, 0.16, "bandpass", 700, 260, true); } });   // 보스 큰북: 폰 스피커에서도 들리게 중간 울림
     (M.cr || []).forEach(([at, len, ms]) => sChoir(B, ms.map((m) => m + up), t + at, len, 0.3)); (M.be || []).forEach(([at, m, len]) => sBell(B, hz(m), t + at, 0.12, len)); (M.cy || []).forEach((at) => sNoise(B, t + at, 1, 0.09, "highpass", 6000, 9000, true));
  }
  function sfx(name, lvl) {
    const B = sfxBus(); if (!B) return; lvl = lvl || 0;
    try { const t = AC.currentTime + 0.01, r = Math.random;
      if (name === "zap") {   // 번개: 지지직(띠 잡음 휙) + 떨어지는 사각파 + 바닥 충격 + 잔 불꽃
        sNoise(B, t, 0.16 + 0.03 * lvl, 0.18 + 0.05 * lvl, "bandpass", 7000, 700, false, 1.4); sOsc(B, "square", 2200 + 300 * lvl, 110, t, 0.15 + 0.02 * lvl, 0.07 + 0.02 * lvl);
        sOsc(B, "sine", 110, 38, t + 0.02, 0.28, 0.25 + 0.06 * lvl); for (let i = 0; i < 4 + 2 * lvl; i++) sNoise(B, t + r() * 0.14, 0.02, 0.12, "highpass", 4500, 4500, false);
      } else if (name === "perfect") {   // 반짝이는 종소리 화음 + 별가루
        [1047, 1319, 1568, 2093].forEach((f, i) => sBell(B, f, t + i * 0.035, 0.11, 0.55)); for (let i = 0; i < 8; i++) sOsc(B, "sine", 2400 + r() * 2800, 0, t + 0.05 + i * 0.04, 0.08, 0.05, true);
        sNoise(B, t, 0.45, 0.04, "highpass", 9000, 9000, true);   // (12/12 코덱스) 0.75초 뒤 다음 기준음 전에 끝나게
      } else if (name === "counter") {   // 폭발 + 파워 화음 + 솟구치는 소리
        sOsc(B, "sine", 160, 36, t, 0.5, 0.55); sNoise(B, t, 0.5, 0.4, "lowpass", 4000, 160, true); [262, 392, 523, 784].forEach((f) => sOsc(B, "sawtooth", f, f, t + 0.04, 0.45, 0.05, true));
        sOsc(B, "sine", 400, 2600, t + 0.05, 0.3, 0.09, true); [2093, 2637, 3136].forEach((f, i) => sBell(B, f, t + 0.1 + i * 0.04, 0.07, 0.45));
      } else if (name === "great") { [784, 1047, 1319].forEach((f, i) => sBell(B, f, t + i * 0.05, 0.1, 0.5)); for (let i = 0; i < 5; i++) sOsc(B, "sine", 2000 + r() * 2000, 0, t + 0.06 + i * 0.05, 0.07, 0.04, true);
      } else if (name === "good") { sOsc(B, "triangle", 660, 660, t, 0.22, 0.14, true); sOsc(B, "triangle", 880, 880, t + 0.08, 0.26, 0.12, true);
      } else if (name === "hit") {   // 등급만큼 무거워지는 타격(새 음이 나오기 전 0.45초 안에 끝)
        sOsc(B, "sine", 120 + 25 * lvl, 45, t, 0.12 + 0.06 * lvl, 0.1 + 0.11 * lvl); sNoise(B, t, 0.06 + 0.07 * lvl, 0.05 + 0.08 * lvl, "lowpass", 1200 + 1100 * lvl, 200, lvl > 2); if (lvl > 2) sOsc(B, "triangle", 320, 70, t, 0.22, 0.1 * (lvl - 1));
      } else if (name === "miss") { sOsc(B, "sine", 130, 55, t, 0.3, 0.3); sNoise(B, t, 0.35, 0.14, "lowpass", 900, 180); sOsc(B, "square", 300, 140, t + 0.03, 0.28, 0.04);
      } else if (name === "bossShot") { sOsc(B, "sine", 85, 42, t, 0.2, 0.3); sNoise(B, t, 0.12, 0.05, "lowpass", 400, 120);   // 음 높이 아래쪽 '쿵'만(음을 가리지 않게)
      } else if (name === "bossIn") {   // (12/12 사용자 '보스는 더 웅장') 땅울림 → 천둥 세 번 → 포효 → 착지 충격(1.58초, 화면과 맞춤) · (12/13) 그 위에 금관 화음+멜로디(bossMu, 보스마다 다른 곡)
        const roar = (t0, f, v) => { const o = AC.createOscillator(), l = AC.createOscillator(), lg = AC.createGain(), bp = AC.createBiquadFilter(), g = AC.createGain(); o.type = "sawtooth";
          o.frequency.setValueAtTime(f, t0); o.frequency.linearRampToValueAtTime(f * 0.7, t0 + 1.2); l.frequency.value = 9; lg.gain.value = f * 0.08; l.connect(lg); lg.connect(o.frequency);
          bp.type = "bandpass"; bp.Q.value = 2; bp.frequency.setValueAtTime(450, t0); bp.frequency.linearRampToValueAtTime(950, t0 + 0.4); bp.frequency.linearRampToValueAtTime(320, t0 + 1.2);
          g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.3); o.connect(bp); bp.connect(g); g.connect(B.dry); g.connect(B.rev);
          o.onended = () => { try { o.disconnect(); l.disconnect(); lg.disconnect(); bp.disconnect(); g.disconnect(); } catch (e) {} }; o.start(t0); l.start(t0); o.stop(t0 + 1.35); l.stop(t0 + 1.35); };
        sNoise(B, t, 2.4, 0.35 + 0.05 * lvl, "lowpass", 90, 260, true); sOsc(B, "sine", 45, 30, t, 2.2, 0.3);
        [0.3, 0.7, 1.1].forEach((at) => { sNoise(B, t + at, 0.5, 0.22, "lowpass", 6000, 300, true); sOsc(B, "sine", 90, 40, t + at, 0.4, 0.25); });
        roar(t + 0.9, 75 + 10 * lvl, 0.18); roar(t + 0.95, 112 + 15 * lvl, 0.1);
        sOsc(B, "sine", 130, 24, t + 1.58, 1.0, 0.36); sNoise(B, t + 1.58, 1.0, 0.4, "lowpass", 5000, 120, true);
        music(B, bossMu(lvl)[0], t, bossMu(lvl)[1], false);
      } else if (name === "spawn") {   // 잔챙이 소환진: 휘익 + 올라가는 소리 + 반짝
        sNoise(B, t, 0.5, 0.16, "bandpass", 300, 4000, true, 3); sOsc(B, "sine", 260 + 60 * lvl, 1100 + 120 * lvl, t, 0.45, 0.1, true); sOsc(B, "square", 1300, 1300, t + 0.42, 0.08, 0.04);
        [1568, 2093].forEach((f, i) => sBell(B, f, t + 0.45 + i * 0.06, 0.06, 0.5));
      } else if (name === "charge") {   // 쏘기 전 기 모으기(0.45초 안에 끝 — 볼 음을 가리지 않게)
        sOsc(B, "sine", 160, lvl ? 420 : 640, t, 0.42, lvl ? 0.14 : 0.07); sNoise(B, t, 0.42, 0.06, "bandpass", 500, 3500, false, 2);
      } else if (name === "foeHit") { sOsc(B, "square", 240, 60, t, 0.22, 0.12); sNoise(B, t, 0.3, 0.3, "lowpass", 3500, 200, true); sOsc(B, "sine", 110, 40, t, 0.3, 0.35);
      } else if (name === "rush") { sNoise(B, t, 0.3 + 0.15 * lvl, 0.22, "bandpass", 300, 5000, true, 2); sOsc(B, "sine", 200, 900 + 300 * lvl, t, 0.28 + 0.12 * lvl, 0.12, true);   // 돌진: 슈웅 올라가는 소리
      } else if (name === "kill") { sOsc(B, "sine", 300, 50, t, 0.4, 0.4); sNoise(B, t, 0.5, 0.35, "lowpass", 4000, 160, true); [784, 988, 1175, 1568].forEach((f, i) => sBell(B, f, t + 0.15 + i * 0.07, 0.08, 0.6));
      } else if (name === "hurt") { sOsc(B, "sine", 95, 28, t, 0.45, 0.6); sNoise(B, t, 0.5, 0.4, "lowpass", 2500, 100); sOsc(B, "sawtooth", 180, 70, t, 0.35, 0.06);
      } else if (name === "heal") { [523, 659, 784, 1047, 1319].forEach((f, i) => sBell(B, f, t + i * 0.08, 0.08, 0.7));
      } else if (name === "down") { [392, 330, 262, 196].forEach((f, i) => sOsc(B, "triangle", f, f * 0.97, t + i * 0.22, 0.35, 0.14, true)); sOsc(B, "sine", 80, 30, t + 0.9, 0.8, 0.4);
      } else if (name === "bossKill") {   // 큰 폭발 두 번 + (12/13) 클리어 음악 · lvl 1 = 마지막 보스(모든 스테이지 클리어, 결과 화면까지 이어짐)
        sOsc(B, "sine", 150, 30, t, 0.9, 0.6); sNoise(B, t, 1.3, 0.45, "lowpass", 5000, 120, true); sNoise(B, t + 0.25, 0.9, 0.3, "lowpass", 3000, 150, true); sOsc(B, "sine", 120, 30, t + 0.25, 0.7, 0.45);
        music(B, lvl ? ALL_MU : WIN_MU, t + 0.4, 0, true);
      } else if (name === "fw") {   // 불꽃놀이 한 발: 펑 + 타닥타닥(클리어 음악보다 작게)
        sOsc(B, "sine", 150 + 30 * lvl, 45, t, 0.28, 0.2); sNoise(B, t, 0.3, 0.12, "lowpass", 2600, 200, true); for (let i = 0; i < 5; i++) sNoise(B, t + 0.14 + r() * 0.4, 0.025, 0.06, "highpass", 5000, 7000, true);
      } else if (name === "bossFlee") { sOsc(B, "sine", 1400, 280, t, 0.7, 0.12, true); sOsc(B, "triangle", 300, 150, t + 0.5, 0.4, 0.1); }
    } catch (e) {}
  }
  // (12/12 사용자 '슬라이드 움직일 때 진동 · 각종 히트·축하 효과 때 진동') 갤럭시 진동 모터는 10ms 안쪽은 거의 안 느껴짐 → 울리는 칸은 최소 20ms
  //  연습 천재는 앱 안 iframe으로 열림 — 그 안에서 진동이 막히면(vibrate가 false) 같은 사이트의 바깥 창으로 다시 울림
  const BUZZ_MIN = 35;
  function buzz(p) { const q = Array.isArray(p) ? p.map((x, i) => i % 2 ? x : Math.max(BUZZ_MIN, x)) : Math.max(BUZZ_MIN, +p || 0);
    try { const n = G.navigator; if (n && n.vibrate && n.vibrate(q)) return; } catch (e) {}
    try { const t = G.top; if (t && t !== G && t.navigator && t.navigator.vibrate) t.navigator.vibrate(q); } catch (e) {} }
  const buzzOff = () => { [G, G.top].forEach((w) => { try { w.navigator.vibrate(0); } catch (e) {} }); };   // 울리던 진동 끊기(안·바깥 창 모두)
  function burst(host, n, chars, big) {   // 화면 효과: 반짝이·색종이가 튀어 오름
    const d = G.document; if (!d || !host) return; const r = host.getBoundingClientRect ? host.getBoundingClientRect() : { left: 0, top: 0, width: 300, height: 40 };
    const lay = d.createElement("div"); lay.className = "plBurst"; d.body.appendChild(lay);
    for (let i = 0; i < n; i++) {
      const e = d.createElement("i"), a = Math.random() * Math.PI * 2, dist = (big ? 120 : 60) + Math.random() * (big ? 160 : 70);
      e.textContent = chars[i % chars.length]; e.style.left = (r.left + r.width / 2) + "px"; e.style.top = (r.top + r.height / 2) + "px";
      e.style.setProperty("--dx", Math.cos(a) * dist + "px"); e.style.setProperty("--dy", (Math.sin(a) * dist - (big ? 90 : 40)) + "px"); e.style.animationDelay = (Math.random() * (big ? 0.35 : 0.1)) + "s";
      e.style.fontSize = (big ? 18 + Math.random() * 16 : 14 + Math.random() * 8) + "px"; lay.appendChild(e);
    }
    setTimeout(() => lay.remove(), big ? 2200 : 1300);
  }
  function fxOk(host, run) {   // 맞힘: 도-미-솔(연속이면 한 음 더) · 짧은 두 번 진동 · 반짝이
    tone([[84, 0, 0.12], [88, 0.08, 0.12], [91, 0.16, run >= 3 ? 0.14 : 0.28]].concat(run >= 3 ? [[96, 0.26, 0.32, 0.2]] : []));
    buzz([25, 40, 25]); burst(host, run >= 3 ? 16 : 10, run >= 3 ? ["🔥", "✨", "⭐"] : ["✨", "⭐", "🎵"]);
  }
  function fxEnd(host, score, total, mute) {   // 마침: 점수에 맞는 팡파르 · 진동 · 색종이
    const good = score / total;
    if (mute) {}   // 클리어 음악이 이어지는 중
    else if (good >= 0.6) tone([[72, 0, 0.18], [76, 0.14, 0.18], [79, 0.28, 0.18], [84, 0.42, 0.6, 0.22], [88, 0.42, 0.6, 0.12]], "square");
    else tone([[72, 0, 0.2], [76, 0.16, 0.2], [79, 0.32, 0.5]]);
    buzz(good >= 0.6 ? [40, 60, 40, 60, 120] : [40, 60, 60]);
    burst(host, good === 1 ? 40 : good >= 0.6 ? 26 : 14, good === 1 ? ["🎉", "🏆", "⭐", "✨", "🎊"] : ["🎉", "⭐", "✨", "🎵"], true);
  }
  /* (12/14 사용자 '클리어 효과 훨씬 더 화려하게') 화면 전체 축하: 금빛 빛살이 돌고 · 불꽃이 쏘아 올라 터지고 · 색종이가 쏟아지고 · 큰 글자가 한 글자씩 내려꽂힘. all = 모든 스테이지(더 크고 길게, 결과 화면까지 이어짐)
     alive() 가 거짓이면(창을 닫거나 다른 화면) 바로 걷음 */
  function clearShow({ all, stage, title, sub, x, y, alive }) {
    const d = G.document; if (!d || !d.body || !G.requestAnimationFrame) return; const old = d.querySelector(".plClr"); if (old) old.remove();
    const box = d.createElement("div"), cv = d.createElement("canvas"), c = cv.getContext && cv.getContext("2d"); box.className = "plClr" + (all ? " all" : ""); box.setAttribute("aria-hidden", "true"); box.appendChild(cv);
    const word = all ? "ALL CLEAR!" : "CLEAR!", tx = d.createElement("div"); tx.className = "plClrT"; tx.innerHTML = `<small>${title}</small><b>${[...word].map((ch, i) => `<i style="--i:${i}">${ch === " " ? "&nbsp;" : ch}</i>`).join("")}</b><em>${sub}</em>`; box.appendChild(tx);
    const fl = d.createElement("div"); fl.className = "plClrF"; box.appendChild(fl); d.body.appendChild(box); if (!c) { setTimeout(() => box.remove(), 3000); return; }
    const W = G.innerWidth || 360, H = G.innerHeight || 700, dp = Math.min(1.5, G.devicePixelRatio || 1), R = Math.random, END = all ? 8.2 : 3.3, TXT = all ? 5.3 : 2.9; cv.width = W * dp; cv.height = H * dp;
    const PAL = [["#ffd700", "#fff3b0", "#ff9d00"], ["#ff4fd8", "#ffb3f0", "#9b5cff"], ["#4fc3ff", "#d6f3ff", "#3a7bff"], ["#7dffb0", "#e6fff0", "#2ecc71"], ["#ff6b6b", "#ffd0a0", "#ffd700"]], sp = [], rk = [], rg = [], cf = [], MAX = all ? 900 : 650;
    const shell = (px, py, n, pal, kind) => { sfx("fw", R() * 3 | 0); rg.push({ x: px, y: py, r: 6, v: 420, l: .5, m: .5, col: pal[0] });
      for (let i = 0; i < n && sp.length < MAX; i++) { const a = i / n * Math.PI * 2 + R() * .1, s = kind === 1 ? 250 : kind === 2 ? 130 + 150 * Math.abs(Math.cos(a * 2.5)) : 60 + R() * 250, l = .8 + R() * .7; sp.push({ x: px, y: py, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l, m: l, col: pal[i % pal.length], w: 1.6 + R() * 1.8 }); } };
    const plan = []; const add = (t, px, py, n) => plan.push({ t, px, py, n, k: plan.length % 3, pal: PAL[(plan.length + (stage || 0)) % PAL.length] });
    if (all) { for (let i = 0; i < 13; i++) add(.55 + i * .3, .12 + .76 * ((i * .618) % 1), .14 + .3 * R(), 60); [.15, .38, .62, .85, .5].forEach((px, i) => add(4.55 + i * .07, px, .16 + (i % 2) * .14, 90)); for (let i = 0; i < 3; i++) add(6 + i * .5, i % 2 ? .85 : .15, .16 + .1 * R(), 45); }
    else { for (let i = 0; i < 4 + (stage || 1) * 2; i++) add(.45 + i * (1.5 / (4 + (stage || 1) * 2)), .12 + .76 * ((i * .618 + .2) % 1), .14 + .32 * R(), 60); [.2, .8, .5].forEach((px, i) => add(2.1 + i * .08, px, .2 + (i === 2 ? -.06 : .06), 70)); }
    const NC = all ? 170 : 90; for (let i = 0; i < NC; i++) cf.push({ x: R() * W, y: -20 - R() * H * (all ? 1.5 : .7), vx: (R() - .5) * 50, vy: 190 + R() * 200, a: R() * 7, va: (R() - .5) * 12, w: 6 + R() * 6, h: 9 + R() * 8, col: PAL[i % 5][i % 3] });
    for (let i = 0; i < (all ? 6 : 4); i++) rg.push({ x, y, r: 10, v: 380 + 190 * i, l: 1, m: 1, col: PAL[i % 5][0], w: 10 - i });
    for (let i = 0; i < (all ? 170 : 110); i++) { const a = R() * 6.283, s = 120 + R() * 620, l = .6 + R() * .9; sp.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l, m: l, col: PAL[i % 5][i % 3], w: 2 + R() * 2.5 }); }
    let t0 = 0, last = 0; const frame = (now) => { if (!t0) t0 = last = now; const t = (now - t0) / 1000, dt = Math.min(.05, (now - last) / 1000); last = now; if (t > END || !box.isConnected || !alive()) { box.remove(); return; }
      c.setTransform(dp, 0, 0, dp, 0, 0); c.clearRect(0, 0, W, H); c.globalCompositeOperation = "lighter"; const cx = W / 2, cy = H * .36, ray = Math.min(1, t / .5) * Math.max(0, Math.min(1, (TXT - t) / .6)), RR = Math.hypot(W, H) * .75;
      if (ray > 0) { const g = c.createRadialGradient(cx, cy, 10, cx, cy, RR); g.addColorStop(0, "#ffe9a3"); g.addColorStop(.35, all ? "#ff8cf0" : "#ffb300"); g.addColorStop(1, "#0000"); c.fillStyle = g; const N = all ? 18 : 14; for (let i = 0; i < N; i++) { const a = t * .5 * (i % 2 ? 1 : .8) + i / N * 6.283, hw = .075 + .03 * Math.sin(t * 3 + i); c.globalAlpha = ray * (all ? .34 : .26); c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a - hw) * RR, cy + Math.sin(a - hw) * RR); c.lineTo(cx + Math.cos(a + hw) * RR, cy + Math.sin(a + hw) * RR); c.fill(); } }
      while (plan.length && plan[0].t - .42 <= t) { const p = plan.shift(); rk.push({ ...p, s: t, x0: W * (p.px * .6 + .2) }); }
      for (let i = rk.length - 1; i >= 0; i--) { const p = rk[i], q = Math.min(1, (t - p.s) / .42), e = 1 - (1 - q) ** 2, px = p.x0 + (p.px * W - p.x0) * e, py = H + (p.py * H - H) * e; c.globalAlpha = 1 - q * .5; c.strokeStyle = p.pal[1]; c.lineWidth = 3; c.beginPath(); c.moveTo(px, py); c.lineTo(px - (p.px * W - p.x0) * .06, py + 46 * (1 - q) + 8); c.stroke(); if (q >= 1) { rk.splice(i, 1); shell(p.px * W, p.py * H, p.n, p.pal, p.k); } }
      for (let i = rg.length - 1; i >= 0; i--) { const g = rg[i]; g.l -= dt; if (g.l <= 0) { rg.splice(i, 1); continue; } const k = g.l / g.m; g.r += g.v * dt; c.globalAlpha = k * .8; c.strokeStyle = g.col; c.lineWidth = (g.w || 4) * k + 1; c.beginPath(); c.arc(g.x, g.y, g.r, 0, 7); c.stroke(); }
      const dr = Math.pow(.972, dt * 60); c.lineCap = "round"; for (let i = sp.length - 1; i >= 0; i--) { const q = sp[i]; q.l -= dt; if (q.l <= 0) { sp[i] = sp[sp.length - 1]; sp.pop(); continue; } q.vx *= dr; q.vy = q.vy * dr + 150 * dt; q.x += q.vx * dt; q.y += q.vy * dt; const k = q.l / q.m; c.globalAlpha = Math.min(1, k * 1.6) * (k < .35 && R() < .4 ? .3 : 1); c.strokeStyle = q.col; c.lineWidth = q.w; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x - q.vx * .07, q.y - q.vy * .07); c.stroke(); }
      c.globalCompositeOperation = "source-over"; const fade = Math.min(1, (END - t) / .5); for (const q of cf) { q.x += (q.vx + Math.sin(t * 3 + q.a) * 40) * dt; q.y += q.vy * dt; q.a += q.va * dt; if (q.y < -20 || q.y > H + 20) continue; c.globalAlpha = fade; c.save(); c.translate(q.x, q.y); c.rotate(q.a); c.scale(1, Math.cos(q.a * 1.7)); c.fillStyle = q.col; c.fillRect(-q.w / 2, -q.h / 2, q.w, q.h); c.restore(); }
      c.globalAlpha = 1; if (t > TXT && !tx.classList.contains("out")) tx.classList.add("out"); G.requestAnimationFrame(frame); };
    G.requestAnimationFrame(frame);
  }
  // (12/12 사용자 '스페이스소닉 해금될 때 이펙트와 효과음') 두 조건을 막 채운 그 결과 화면에서 한 번: 열림 배너 + 출격 팡파르 + 긴 진동 + 로켓 색종이
  function sonicUnlock(box, was) {
    const sv = st(); if (was || sv.sonicSeen || !sonicOpen(sv).ok || !box) return false;   // (12/12 코덱스) 한 번 축하했으면 기록이 밀려나 잠겼다 다시 열려도 또 안 함
    sv.sonicSeen = true; save(sv);
    const n = G.document.createElement("div"); n.className = "plUnlock";
    n.innerHTML = `<div class="plUnR">🚀</div><b>🔓 스페이스소닉 열림!</b><small>높낮이 맞히기·음 맞추기 슬라이더를 모두 해냈어요</small><button type="button" class="full" data-q="mode-fall">🚀 바로 출격</button>`;
    const w = box.querySelector(".plWin"); if (w) w.parentNode.insertBefore(n, w.nextSibling); else box.insertBefore(n, box.firstChild);
    setTimeout(() => { if (!n.isConnected) return; n.classList.add("on");
      tone([[67, 0, 0.14], [72, 0.12, 0.14], [76, 0.24, 0.14], [79, 0.36, 0.14], [84, 0.5, 0.9, 0.22], [88, 0.5, 0.9, 0.14], [91, 0.5, 0.9, 0.1]], "square");
      setTimeout(() => sfx("counter"), 480); buzz([60, 40, 60, 40, 60, 80, 400]); burst(n, 36, ["🚀", "🛸", "⭐", "✨", "🎉"], true); }, 1000);   // 결과 팡파르(fxEnd)가 끝난 뒤
    return true;
  }
  function quizEnd(score, bestRun, day, lv) {   // 최고 연속·횟수 기억 + 오늘을 '연습한 날'로
    const s = st(), q = s.quiz && typeof s.quiz === "object" ? s.quiz : {};
    const was = +q.best || 0; q.best = Math.max(was, bestRun);
    if (lv && PLANS[lv]) { const L = q.lv && typeof q.lv === "object" ? q.lv : {}; L[lv] = Math.max(+L[lv] || 0, score); q.lv = L; }   // 난이도별 최고 점수(5점 만점)
    q.n = (+q.n || 0) + 1; q.last = day; q.lastScore = score; s.quiz = q; save(s); markDay(day);
    return { best: q.best, newBest: bestRun > was && bestRun > 0 };
  }

  /* ── ③ 오늘의 뽑기 미션 ── */
  const MISSIONS = [
    { id: "hold5", ic: "⏳", t: "긴 음 5초 버티기", d: "편한 음으로 ‘아~’ 5초, 흔들림 없이", go: "free" },
    { id: "hum", ic: "🎵", t: "허밍으로 몸 풀기", d: "입을 다물고 ‘음~’ 15초", go: "free" },
    { id: "siren", ic: "🚑", t: "사이렌 소리 3번", d: "낮은 음에서 높은 음으로 ‘우~’ 미끄러지기", go: "free" },
    { id: "stairs", ic: "🪜", t: "도레미 계단 오르기", d: "발성 스케일 한 줄 따라 부르기", go: "scale" },
    { id: "course1", ic: "🎯", t: "코스 한 판", d: "기준음을 듣고 따라 불러 별 하나 따기", go: "course" },
    { id: "vib", ic: "🌊", t: "비브라토 물결 타기", d: "가이드 물결을 따라 15초", go: "vib" },
    { id: "swell", ic: "🔉", t: "작게 → 크게 3번", d: "편한 음 하나를 작게 시작해 점점 크게", go: "free" },
    { id: "hold10", ic: "🏔", t: "긴 음 10초 도전", d: "숨을 크게 마시고 한 음 10초", go: "free" },
  ];
  function missionOf(day) { let h = 2166136261; for (const c of "vnplay|" + day) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return MISSIONS[(h >>> 0) % MISSIONS.length]; }
  function missionDone(day) { const m = st().mis; return !!(m && m.day === day && m.done); }
  function setMissionDone(day) { const s = st(); s.mis = { day, done: true }; const md = Array.isArray(s.misDays) ? s.misDays : []; if (!md.includes(day)) md.push(day); s.misDays = md.sort().slice(-400); save(s); markDay(day); try { if (typeof G.badgeCheck === "function") setTimeout(() => G.badgeCheck(), 400); } catch (e) {} }   // 미션 횟수(배지)

  /* ── ④ 선생님 응원 해금 ── */
  function cheerSrc(lessons, status) {   // 전용 칸(선생님이 '다음 레슨 전에 열릴 응원'으로 적은 글)이 있으면 그것, 없으면 최근 레슨 노트의 응원
    const c = status && status.cheer_unlock, ct = c && typeof c === "object" ? c.text : c;
    if (typeof ct === "string" && ct.trim()) return { text: ct.trim().slice(0, 400), from: isDay(String(c.date || "").slice(0, 10)) ? String(c.date).slice(0, 10) : "", own: true };
    const ls = (Array.isArray(lessons) ? lessons : []).filter((l) => l && typeof l.cheer === "string" && l.cheer.trim() && isDay(String(l.date || "").slice(0, 10)))
      .sort((a, b) => String(b.date).localeCompare(String(a.date)));
    return ls[0] ? { text: ls[0].cheer.trim().slice(0, 400), from: String(ls[0].date).slice(0, 10), own: false } : null;
  }
  function actDays(D, s) {   // 연습한 날 = 연습 천재에서 소리 낸 날 + 놀거리(퀴즈·미션)를 한 날
    const by = pitchDays(D), set = new Set(Object.keys(by).filter((k) => by[k].sec >= 1));
    for (const k of (s && Array.isArray(s.days) ? s.days : [])) if (isDay(k)) set.add(k);
    return [...set].sort();
  }
  function cheerProgress(lessons, days, today) {
    const last = (Array.isArray(lessons) ? lessons : []).map((l) => String((l && l.date) || "").slice(0, 10)).filter((k) => isDay(k) && k <= today).sort().pop() || addD(today, -14);
    const n = days.filter((k) => k > last && k <= today).length;
    return { n: Math.min(n, NEED), need: NEED, open: n >= NEED, since: last };
  }

  /* ── 화면 ── */
  const CSS = `.card.play h2{margin:0 0 8px}.plRow{display:flex;gap:10px;align-items:flex-start}.plIc{flex:none;width:42px;height:42px;border-radius:12px;display:grid;place-items:center;font-size:1.4rem;background:rgba(255,184,107,.14)}
.plTx{flex:1;min-width:0}.plTx b{display:block}.plTx span{color:var(--muted);font-size:.92rem}.plBtns{display:flex;gap:8px;margin-top:8px}.plBtns button{flex:1;min-height:48px;padding:0 10px}
.plSec{margin-top:14px;padding-top:12px;border-top:1px solid var(--line)}.plDone{color:var(--good);font-weight:700;margin-top:6px}
.plLock{display:flex;align-items:center;gap:10px}.plLock .plIc{background:rgba(185,138,214,.16)}.plPips{display:flex;gap:6px;margin-top:6px}.plPips i{width:26px;height:10px;border-radius:5px;background:#2e343d;border:1px solid #465062}.plPips i.f{background:#b98ad6;border-color:#b98ad6}
.plCheer{border:1.5px solid #b98ad6;border-radius:14px;padding:10px 12px;background:rgba(185,138,214,.08)}.plCheer summary{cursor:pointer;list-style:none}.plCheer summary::-webkit-details-marker{display:none}.plCheer p{margin:4px 0 0;white-space:pre-wrap}.plCheer.pop{animation:plPop .5s ease}@keyframes plPop{0%{transform:scale(.94);opacity:.4}100%{transform:none;opacity:1}}
.plPast+.plPast{margin-top:12px}.plBar{display:flex;align-items:center;gap:8px;margin-top:4px}.plBl{flex:none;width:6.6em;font-size:.85rem;color:var(--muted)}.plBt{flex:1;height:12px;border-radius:6px;background:#2a2f38;overflow:hidden}
.plBt i{display:block;height:100%;background:#6c7a8c;border-radius:6px}.plBt i.on{background:linear-gradient(90deg,#c8912e,#ffd27a)}.plBar b{flex:none;min-width:3.6em;text-align:right;font-variant-numeric:tabular-nums}.plPm{margin-top:4px;font-weight:700}.plPm.up{color:var(--good)}
.plPast details summary{cursor:pointer;color:var(--accent);min-height:44px;display:flex;align-items:center}
#plShade{position:fixed;inset:0;z-index:59;background:#0009}#plSheet{position:fixed;left:0;right:0;bottom:0;z-index:60;max-width:640px;margin:0 auto;background:var(--card);border-top:1.5px solid var(--accent);border-radius:18px 18px 0 0;padding:16px 16px calc(20px + env(safe-area-inset-bottom));box-shadow:0 -6px 20px #0008;text-align:center}
#plSheet h3{margin:0 0 4px;font-size:1.1rem}#plSheet .plQ{font-size:1.2rem;font-weight:800;margin:12px 0 10px}#plSheet .plAns{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}#plSheet .plAns button{min-height:60px;font-size:1.05rem}
#plSheet .plAns button.ok{background:var(--good);color:#10141a}#plSheet .plAns button.no{opacity:.45}#plSheet .plFb{min-height:1.6em;margin-top:10px;font-weight:700}#plSheet .plFb.ok{color:var(--good)}#plSheet .full{width:100%;margin-top:10px}
.plBurst{position:fixed;inset:0;pointer-events:none;z-index:200;overflow:hidden}.plBurst i{position:fixed;font-style:normal;transform:translate(-50%,-50%);opacity:0;animation:plFly 1.1s cubic-bezier(.2,.8,.3,1) forwards}
@keyframes plFly{0%{opacity:1;transform:translate(-50%,-50%) scale(.4)}60%{opacity:1}100%{opacity:0;transform:translate(calc(-50% + var(--dx)),calc(-50% + var(--dy) + 60px)) scale(1.1) rotate(25deg)}}
#plSheet .plAns button.pop{animation:plPop .45s ease}@keyframes plPop{0%{transform:scale(1)}40%{transform:scale(1.12)}100%{transform:scale(1)}}
#plSheet .plFb.ok{animation:plPop .45s ease}
.plWin{text-align:center;margin:8px 0 2px}.plMedal{font-size:3.4rem;line-height:1;animation:plDrop .6s cubic-bezier(.3,1.6,.5,1) both}
@keyframes plDrop{0%{transform:translateY(-30px) scale(.3);opacity:0}100%{transform:none;opacity:1}}
.plScore{font-size:1.1rem;margin-top:4px}.plScore b{font-size:2.6rem;color:var(--good);margin-right:4px}
.plStars span{display:inline-block;font-size:1.7rem;color:#555;margin:0 2px;transform:scale(.6);animation:plStar .4s ease forwards}.plStars span.on{color:#ffcc33;text-shadow:0 0 10px #ffcc3388}
@keyframes plStar{to{transform:scale(1)}}
.plFall{position:relative;height:230px;border-radius:14px;background:linear-gradient(#0a0d2455,#0a0d2433),url("${ART}sonic_bg.webp") center/cover,radial-gradient(ellipse at 50% 120%,#3a2a5e,#141a33 70%);overflow:hidden;margin:6px 0 4px}
/* (12/14 사용자 시안 games.html) 게임 카드 셋 공용: 왼쪽 그림 · 오른쪽 이름표와 한 줄 설명 */
.gCard{display:flex!important;align-items:center;justify-content:flex-end;position:relative;width:100%;aspect-ratio:996/312;min-height:124px;margin:0 0 10px!important;padding:6px 10px 6px 0!important;border-radius:20px!important;overflow:hidden;color:#fff!important;font:inherit;cursor:pointer;background-size:cover!important;background-position:left center!important;border:2.5px solid var(--gc)!important;box-shadow:0 0 12px color-mix(in srgb,var(--gc) 60%,transparent)!important}.gCard:active{transform:scale(.985)}.gCard:focus-visible{outline:3px solid #fff;outline-offset:2px}
/* (12/18 사용자 '제목과 글씨들을 정렬 및 정리') 세 카드가 같은 폭·같은 글자 크기·같은 줄 수(설명 두 줄 + 기록 한 줄) */.gCard .gTx{display:flex;flex-direction:column;align-items:stretch;gap:4px;width:39%;text-align:center;text-shadow:0 1px 3px #000,0 0 8px #000;word-break:keep-all}.gCard b{display:block;box-sizing:border-box;width:100%;padding:4px 2px;border:1.5px solid color-mix(in srgb,var(--gc) 70%,#fff3);border-radius:12px;background:#150a28d9;color:var(--gt);font-family:Jua,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;font-size:clamp(16px,4.7vw,21px);font-weight:800;line-height:1.15;white-space:nowrap}.gCard small{display:block;font-size:clamp(12.5px,3.5vw,15px);line-height:1.3;font-weight:600;opacity:1;white-space:nowrap}.gCard .gBest{color:#ffe08a;font-weight:800}
.gCard .gLand{position:absolute;left:9px;top:8px;display:flex;align-items:center;gap:5px;padding:3px 10px;border:1.5px solid #f5d596;border-radius:14px;background:#1b1230e6;color:#ffe9bd;font-size:13px;font-style:normal;font-weight:700}.gCard .gLand::before{content:"";width:15px;height:9px;border:1.5px solid currentColor;border-radius:3px}
.plFall .plGround{position:absolute;left:0;right:0;bottom:14px;border-top:0;opacity:0;pointer-events:none}
.plShip{position:absolute;left:50%;bottom:14px;width:56px;height:56px;margin-left:-28px;z-index:2;pointer-events:none;filter:drop-shadow(0 0 10px #7fd1ff)}.plShip span{display:block;font-size:34px;line-height:46px;text-align:center;transform:rotate(-45deg);animation:plHover 1.6s ease-in-out infinite}
.plShip::after{content:"";position:absolute;left:50%;bottom:-6px;width:14px;height:12px;margin-left:-7px;border-radius:50%;background:radial-gradient(#fff,#ffb21c 50%,transparent 70%);animation:plFlame .12s steps(2) infinite}
@keyframes plHover{0%,100%{translate:0 0}50%{translate:0 -3px}}@keyframes plFlame{0%{scale:1 1}100%{scale:.7 1.4}}
.plShip.fire{animation:plRecoil .25s ease-out}@keyframes plRecoil{0%{translate:0 5px;filter:drop-shadow(0 0 18px #fff) brightness(2)}100%{translate:0 0}}
.plShip.hurt{animation:plShipHurt .6s}@keyframes plShipHurt{0%,100%{translate:0 0}15%{translate:-7px 2px;filter:drop-shadow(0 0 14px #ff3b3b) brightness(1.8) sepia(1) hue-rotate(-50deg)}35%{translate:6px 0}55%{translate:-4px 1px}75%{translate:2px 0}}
.plNote.bossBall{width:84px;height:84px;margin-left:-42px;line-height:84px;font-size:42px}
.plBars{display:grid;gap:5px;margin:2px 0 4px}.plBar{display:grid;grid-template-columns:auto 1fr auto;gap:6px;align-items:center;font-size:.82rem;font-weight:700}.plBar .plBn{white-space:nowrap;max-width:55vw;overflow:hidden;text-overflow:ellipsis}
.plBar i{position:relative;display:block;height:10px;border-radius:6px;background:#ffffff1a;overflow:hidden;box-shadow:inset 0 0 0 1px #ffffff26}.plBar.foe i{height:13px}.plBar.me i{height:13px}.plBar.me{font-size:.9rem}.plBar i b,.plBar i s{position:absolute;left:0;top:0;bottom:0;width:100%;border-radius:6px}
.plBar i s{background:#ffffffaa;transition:width .7s .3s}.plBar i b{transition:width .2s,background .3s}.plBar.foe.boss i{box-shadow:inset 0 0 0 1px #ff3b3b,0 0 10px #ff3b3b88}.plBar .plBv{min-width:2.4em;text-align:right;font-variant-numeric:tabular-nums}.plBar.hit{animation:plShk .3s}
.plCtl{display:grid;grid-template-columns:1fr 64px;gap:10px;align-items:end;margin-top:6px}.plCtlL{display:flex;flex-direction:column;gap:6px;min-width:0}.plHint{font-size:.82rem}#plSheet .plCtl .plFb{margin-top:0;min-height:2.6em;font-size:.95rem}
.plBtns{display:grid;grid-template-columns:1fr 84px;gap:8px}.plBtns .plWave{margin:0;min-height:72px}
.plCtlR{display:flex;flex-direction:column;align-items:center;gap:2px;font-size:.78rem}.plVS{position:relative;height:190px;width:48px;display:flex;justify-content:center}
#plFallS{writing-mode:vertical-lr;direction:rtl;-webkit-appearance:slider-vertical;appearance:slider-vertical;width:44px;height:100%;margin:0;touch-action:none}
.plVS .plTgt{top:0;left:-20px;transform:translateY(-50%)}
.plNote .plHp{position:absolute;inset:-7px;border-radius:50%;background:conic-gradient(var(--hc,#5fe08a) calc(var(--hp,100) * 1%),#ffffff22 0);-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 5px),#000 calc(100% - 4px));mask:radial-gradient(farthest-side,transparent calc(100% - 5px),#000 calc(100% - 4px));pointer-events:none}
.plNote .plNm{position:absolute;left:50%;top:calc(100% + 10px);translate:-50% 0;font-size:.95rem;line-height:1.2;font-weight:800;white-space:nowrap;color:#fff;text-shadow:0 0 4px #000,0 1px 3px #000,0 0 10px #ff7a00;pointer-events:none}.plNote.bossBall .plNm{top:calc(100% + 18px);font-size:1.1rem;color:#ffd1f7;text-shadow:0 0 4px #000,0 1px 3px #000,0 0 10px #c03cff}.plNote.crack .plNm,.plNote.rush .plNm{opacity:0}
.plNote.hurt{animation:plHurtB .3s}@keyframes plHurtB{0%{filter:brightness(3);scale:.85}100%{filter:none;scale:1}}
.plFoe.spawn{animation:plSpawn .8s cubic-bezier(.3,1.6,.5,1) both}@keyframes plSpawn{0%{scale:0;rotate:-200deg;opacity:0;filter:brightness(3)}70%{scale:1.25;rotate:10deg;opacity:1}100%{scale:1;rotate:0deg}}
.plFoe.bossIn{animation:plBossIn 2.2s cubic-bezier(.5,0,.3,1) both}@keyframes plBossIn{0%{scale:4;opacity:0;filter:blur(8px) brightness(0)}55%{scale:3;opacity:.5;filter:blur(4px) brightness(.3)}72%{scale:.8;opacity:1;filter:brightness(3)}80%{scale:1.15}88%{scale:.95}100%{scale:1;filter:drop-shadow(0 0 14px #ff3b3b)}}
.plFoe.wind{animation:plWind .5s ease-in both}@keyframes plWind{0%{translate:0 0;scale:1}60%{translate:0 -10px;scale:1.2;rotate:-8deg;filter:drop-shadow(0 0 18px #ffcf4d) brightness(1.6)}85%{rotate:8deg}100%{translate:0 -12px;scale:1.25;rotate:0deg;filter:drop-shadow(0 0 22px #fff) brightness(2)}}
.plFoe.fire{animation:plFire .35s cubic-bezier(.2,1.6,.4,1)}@keyframes plFire{0%{translate:0 -12px;scale:1.25}30%{translate:0 14px;scale:.85 1.2}100%{translate:0 0;scale:1}}
.plFall.plDark::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:1;animation:plDk 2.6s ease-in-out both}@keyframes plDk{0%{background:#0000}15%{background:#000c}55%{background:radial-gradient(#0000 30%,#a0000088)}70%{background:radial-gradient(#ff000055,#000a)}100%{background:#0000}}
.plFlash.hurt{background:radial-gradient(transparent 35%,#ff2020dd);animation:plFl .7s ease-out}
.plFloat.dmg{top:12%;font-size:1.5rem;color:#ff9d5c}.plFloat.hurt{top:70%;font-size:1.6rem;color:#ff5d5d}.plFloat.heal{top:55%;font-size:1.5rem;color:#7dffb0}.plFloat.stage{top:30%;font-size:2.2rem;color:#9ec1ff;letter-spacing:4px}
.plWave.cd{filter:brightness(.7) saturate(.6)}#plSheet .plWave.need{filter:grayscale(.75) brightness(.75);animation:none}
.plShip span svg{display:block;width:56px;height:56px}.plShip:has(svg) span{transform:none}.plShip.s-a{filter:drop-shadow(0 0 10px #4fe3ff)}.plShip.s-b{filter:drop-shadow(0 0 10px #b46bff)}.plShip.s-c{filter:drop-shadow(0 0 10px #5fe08a)}
.plShip .shC{animation:plCore 1.2s ease-in-out infinite}@keyframes plCore{0%,100%{opacity:.6}50%{opacity:1}}.plShip .shF{transform-box:fill-box;transform-origin:50% 0;animation:plFlame .18s ease-in-out infinite}@keyframes plFlame{0%,100%{transform:scaleY(1)}50%{transform:scaleY(1.3)}}
#plSheet .plWave.chg{filter:none;background:linear-gradient(90deg,#ffd700 0 50%,#3a2a5e 50% 100%);background-size:200% 100%;background-position:100% 0;animation:plChg var(--chg,2.2s) linear forwards;color:#fff;text-shadow:0 1px 3px #000,0 0 8px #000}@keyframes plChg{to{background-position:0 0}}
#plSheet .plWave.ready{animation:plReady .45s ease-out}@keyframes plReady{0%{box-shadow:0 0 0 0 #ffd700,0 0 30px #ffd700}100%{box-shadow:0 0 0 14px #ffd70000}}
.plHang{display:flex;flex-direction:column;gap:10px;width:100%;text-align:left}.plHang>b{text-align:center;font-size:1.15rem}.plHang>.muted{text-align:center;font-size:.85rem}
#plSheet .plShipC{display:flex;align-items:center;gap:10px;margin:0;padding:8px 10px;border-radius:16px;text-align:left;width:100%}#plSheet .plShipC.cur{border-color:#4fe3ff;background:#4fe3ff14}#plSheet .plShipC.lock{opacity:1;border-color:#4a505c;color:#9aa0aa}
.plShipI{flex:none;width:48px;height:52px}.plShipI svg{display:block;width:100%;height:100%}.plShipC.lock .plShipI{filter:grayscale(1) brightness(.6)}.plShipC em{font-style:normal;font-size:.75rem;color:#4fe3ff}.plShipP{display:block;height:6px;margin-top:4px;border-radius:3px;background:#ffffff1a}.plShipP s{display:block;height:100%;border-radius:3px;background:#5fe08a}
.plUnlock{position:relative;margin:10px auto;padding:12px 14px 10px;border-radius:16px;text-align:center;background:linear-gradient(135deg,#2a1b55,#14284f);box-shadow:0 0 0 2px #b46bff;opacity:0;transform:scale(.6)}.plUnlock.on{animation:plUnIn .7s cubic-bezier(.2,1.5,.4,1) forwards,plUnGlow 1.6s ease-in-out .7s infinite}.plUnlock b{display:block;font-size:1.25rem;color:#ffd700}.plUnlock small{display:block;opacity:.85;margin:2px 0 8px}.plUnlock .plUnR{font-size:2.4rem;line-height:1}.plUnlock.on .plUnR{animation:plUnR 1.2s ease-out}.plUnlock button{margin:0}@keyframes plUnIn{to{opacity:1;transform:scale(1)}}@keyframes plUnGlow{50%{box-shadow:0 0 0 2px #ffd700,0 0 26px #b46bff}}@keyframes plUnR{0%{transform:translateY(40px) scale(.4) rotate(-30deg)}60%{transform:translateY(-14px) scale(1.3) rotate(0)}100%{transform:none}}@media (prefers-reduced-motion:reduce){.plUnlock.on,.plUnlock.on .plUnR{animation:none;opacity:1;transform:none}}
.plGot{margin:6px auto;padding:10px 14px;border-radius:14px;background:linear-gradient(90deg,#b46bff33,#ffd70022);box-shadow:0 0 0 2px #ffd70088;text-align:center;font-weight:900;animation:plPop .5s ease}.plGot small{display:block;font-weight:500;font-size:.8rem;opacity:.85}#plSheet .plWave{touch-action:none;-webkit-user-select:none;user-select:none}
#plSheet.plFull>.plPlay{flex:1 1 auto;display:grid;grid-template-columns:minmax(0,1fr) 56px;gap:8px;min-height:320px;margin:6px 0 0}#plSheet.plFull .plPlay .plFall{margin:0;height:auto;min-height:320px}
.plPlay .plFoe{top:40px}#plSheet .plFall .plFb{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0;min-height:0}
#plSheet.plFull>.plBtns{margin-top:8px;display:block}

#plSheet .plPlay .plCtlR{justify-content:flex-end;min-height:0}#plSheet .plPlay .plVS{flex:none;height:66%;min-height:190px}/* (12/20 사용자) 음 맞추는 막대는 길게(50→66%), 볼 에너지는 짧게 */
.plEg{flex:1 1 auto;min-height:92px;width:56px;display:flex;flex-direction:column;align-items:center;gap:3px;margin-bottom:6px;padding-bottom:6px;border-bottom:2px solid #ffffff1a}.plEgI{font-style:normal;font-size:1.25rem;line-height:1;min-height:1.25rem}.plEg small{font-size:.66rem;font-weight:900;color:#ffd166;white-space:nowrap}.plEgT{flex:1;width:42px;min-height:40px;position:relative;border-radius:21px;background:#ffffff14;box-shadow:inset 0 0 0 2px #ffffff22;overflow:hidden}.plEgT b{position:absolute;left:4px;right:4px;bottom:4px;height:calc((100% - 8px) * var(--e,0));border-radius:17px;background:linear-gradient(#ffe066,#ff4fd8 60%,#8a2be2);box-shadow:0 0 12px #ff4fd8;transition:height .35s ease}.plEgT u{display:none;position:absolute;left:0;right:0;top:50%;height:2px;background:#ff3b3b}.plEg.boss .plEgT u{display:block}.plEg.boss.low .plEgT b{background:linear-gradient(#ff8a8a,#ff3b3b)}.plEg em{font-style:normal;font-size:.82rem;font-weight:900;line-height:1}.plEg em span{font-size:.62rem;color:#aab3d6}
.plPlay .plCtlR{gap:4px;font-size:.72rem;font-weight:700}.plPlay .plHi{color:#ff9cf4}.plPlay .plLo{color:#9ec1ff}.plPlay .plVS{flex:1;width:42px;height:auto;min-height:200px}
.plTk{position:absolute;inset:0;border-radius:21px;background:linear-gradient(#ff4fd82e,#3b5bdb33);box-shadow:inset 0 0 0 2px #ffffff22}.plTk::before{content:"";position:absolute;inset:14px 6px;background:repeating-linear-gradient(#ffffff40 0 2px,transparent 2px 10%);-webkit-mask:linear-gradient(90deg,#000 7px,transparent 7px calc(100% - 7px),#000 calc(100% - 7px));mask:linear-gradient(90deg,#000 7px,transparent 7px calc(100% - 7px),#000 calc(100% - 7px))}
.plTk b{position:absolute;left:50%;top:14px;bottom:14px;width:8px;margin-left:-4px;border-radius:4px;background:#ffffff1f;overflow:hidden}.plTk b::after{content:"";position:absolute;left:0;right:0;bottom:0;height:calc(var(--p,.5) * 100%);border-radius:4px;background:linear-gradient(#cfe0ff,#3b5bdb);box-shadow:0 0 10px #7fb2ff}
.plTh{position:absolute;left:2px;right:2px;height:40px;top:calc((1 - var(--p,.5)) * (100% - 40px));z-index:2;border-radius:20px;background:linear-gradient(#9ec1ff,#3b5bdb);box-shadow:0 0 0 3px #ffffff55,0 0 22px #7fb2ff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;pointer-events:none}.plTh s{display:block;width:22px;height:2px;border-radius:1px;background:#fffc}
.plVS.off .plTh{filter:grayscale(1) brightness(.7);box-shadow:none}.plPlay #plFallS{position:absolute;inset:0 -9px;width:calc(100% + 18px);height:100%;opacity:0;z-index:3;cursor:pointer}.plPlay .plVS .plTgt{z-index:4}
#plSheet .plMode,.plEar .plMode{width:100%;margin-top:8px}.plEar .plMode.m-lv{border-color:#2ec4b6}.plEar .plMode.m-slide{border-color:#ff9f43}.plEar .plMode.m-fall{border-color:#b44bff;background:linear-gradient(90deg,#b44bff22,#ff4fd811)}.plEar .plLock{opacity:1;filter:grayscale(1);color:#9aa0aa;border-color:#4a505c}.plEar .plLock small{line-height:1.6}
#plSheet .plMode,.plEar .plMode{display:flex;align-items:center;gap:12px;text-align:left;padding:10px}.plMi{flex:none;width:52px;height:52px}.plMi svg{display:block;width:100%;height:100%}.plMt{min-width:0}.plMt b{display:block}.plMt small{display:block;font-weight:500;opacity:.8}
#plSheet .plMode.m-lv{border-color:#2ec4b6}#plSheet .plMode.m-slide{border-color:#ff9f43}#plSheet .plMode.m-fall{border-color:#b44bff;background:linear-gradient(90deg,#b44bff22,#ff4fd811)}
.plProg{display:flex;align-items:center;gap:8px;margin:2px 0 4px;font-size:.85rem;font-weight:700}.plProg .plDots{flex:1;display:flex;align-items:center;gap:6px;min-width:0}.plProg i{flex:none;width:14px;height:14px;border-radius:50%;background:#ffffff2e}.plProg i.done{background:#5fe08a}.plProg i.now{background:none;box-shadow:inset 0 0 0 3px #ffd166}.plProg u{flex:1;height:2px;background:#ffffff2e}.plProg em{font-style:normal;padding:2px 8px;border-radius:8px;background:#ff4fd833;color:#ff8cf0;white-space:nowrap}.plProg em.now{background:#ff3b3b;color:#fff;box-shadow:0 0 10px #ff3b3b}.plProg .plPn{white-space:nowrap}
#plSheet .plBar.me{margin-top:8px}
.plDifT{font-size:.72rem;font-weight:900;padding:2px 8px;border-radius:8px;color:#0b0d1f;background:var(--dc,#ffd166);vertical-align:middle}.plDifT:empty{display:none}
.plDif{width:100%;display:flex;flex-direction:column;gap:6px}#plSheet .plDifB{width:100%;min-height:0;margin:0;padding:7px 10px;display:flex;align-items:center;gap:10px;text-align:left;border:2px solid #ffffff22;border-radius:14px}#plSheet .plDifB.cur{border-color:var(--dc);background:#ffffff10;box-shadow:0 0 12px -4px var(--dc)}#plSheet .plDifB.lock{filter:grayscale(1);opacity:.75;cursor:not-allowed}
.plDifN{flex:none;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;font-weight:900;font-size:.9rem;background:var(--dc);color:#0b0d1f}.plDifB.lock .plDifN{background:#3a3f4a;color:#9aa0aa}.plDifB .plMt b{font-size:.95rem}.plDifB .plMt small{font-size:.72rem;line-height:1.4}.plDifB em{font-style:normal;color:var(--dc)}.plDifB small:empty{display:none}
.plFall.dif1{outline:2px solid #ffd166aa;outline-offset:-2px}.plFall.dif2{outline:2px solid #ff5d5dcc;outline-offset:-2px}.plFall.dif3{outline:3px solid #ff3b6b;outline-offset:-3px;box-shadow:0 0 0 2px #b46bff,0 0 18px #b46bff88}.plFall.dif4{outline:3px solid #5fd8ff;outline-offset:-3px;box-shadow:0 0 0 2px #2f7bff,0 0 20px #5fd8ff99}.plFall.dif5{outline:3px solid #fff;outline-offset:-3px;box-shadow:0 0 0 2px #ffd166,0 0 24px #ffffffaa}
.plProg .plPn{min-width:0;overflow:hidden;text-overflow:ellipsis;font-size:.78rem}.plIntroC{max-height:100%;overflow-y:auto}
.plIntro{position:absolute;inset:0;z-index:20;background:#03050ccc;display:flex;align-items:center;justify-content:center;padding:24px}.plIntroC{width:100%;max-width:360px;border-radius:22px;background:#121733;box-shadow:0 0 0 1px #3b5bdb88,0 20px 60px #000c;padding:20px 20px 20px;display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center;word-break:keep-all}.plIntroS{font-size:.8rem;color:#9ec1ff;letter-spacing:3px;font-weight:700}.plIntroC>b{font-size:1.3rem}.plIntroC p{margin:0;font-size:1.05rem;line-height:1.6}.plIntroC p b{color:#ffd700}#plSheet .plGo{width:100%;min-height:56px;font-size:1.15rem;font-weight:900;margin:4px 0 0}#plSheet .plBack{width:100%;min-height:44px;margin:0}.plHow{list-style:none;margin:0;padding:12px 14px;width:100%;box-sizing:border-box;border-radius:14px;background:#ffffff0d;text-align:left;display:grid;gap:9px}.plHow li{display:flex;gap:10px;align-items:flex-start;font-size:.95rem;line-height:1.35}.plHow i{font-style:normal;flex:none;width:24px;text-align:center}.plHow b{color:#ffd700}.plHow small{display:block;font-size:.76rem;color:#aab0ba}.plFoot{position:sticky;bottom:-20px;margin-bottom:-20px;padding:10px 0 20px;width:100%;background:#121733;display:grid;grid-template-columns:1fr 1fr;gap:8px}.plFoot .plGo{grid-column:1/-1}#plSheet .plLock{opacity:1;filter:grayscale(1);color:#9aa0aa;border-color:#4a505c;cursor:not-allowed}#plSheet .plLock small{line-height:1.6;color:#aab0ba;opacity:1}
.plNote .plOrb{position:absolute;left:-30px;right:-30px;top:34%;bottom:34%;border-radius:50%;border:2px solid #9cd8ff88;animation:plSpin 1.8s linear infinite;pointer-events:none}.plNote .plSpk{position:absolute;inset:-17px;border-radius:50%;background:repeating-conic-gradient(#ffd700 0 7deg,transparent 7deg 72deg);-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 8px),#000 calc(100% - 7px));mask:radial-gradient(farthest-side,transparent calc(100% - 8px),#000 calc(100% - 7px));animation:plSpin 6s linear infinite reverse;pointer-events:none}
.plNote.bossBall.rage{background:radial-gradient(circle at 35% 30%,#ffd1d1,#ff3b3b 55%,#7a0000);box-shadow:0 0 34px #ff3b3b,0 0 6px #fff inset;animation:plZp .5s ease-out}
.plNote.crack{background:radial-gradient(circle,#fff,#fff1a8 60%,#ffb21c);box-shadow:0 0 44px 16px #fff6c2;filter:brightness(1.3)}.plNote.crack span{opacity:.35}.plNote.rush{box-shadow:0 0 60px 22px #ffd700,0 50px 40px -14px #ffd700aa}
.plFoe.zap{animation:plFZap .35s}@keyframes plFZap{0%,100%{translate:0 0}20%{translate:-4px -3px;filter:drop-shadow(0 0 14px #ffd700) brightness(2.2)}45%{translate:4px 0}70%{translate:-2px -1px}}
.plFoe.crush{animation:plCrush .9s ease-out forwards}@keyframes plCrush{0%{scale:1;filter:brightness(2.5)}18%{scale:1.7 .3;translate:0 -6px}55%{scale:1.8 .22;opacity:1}100%{scale:2.2 0;opacity:0}}
.plFoe{position:absolute;left:50%;top:2px;font-size:36px;line-height:40px;width:40px;margin-left:-20px;text-align:center;z-index:2;transform:translateY(var(--y,0)) scale(var(--s,1));transition:transform .5s cubic-bezier(.3,1.4,.5,1),opacity .5s;filter:drop-shadow(0 0 8px #b46bff)}
.plFoe.boss{font-size:72px;line-height:78px;width:78px;margin-left:-39px;filter:drop-shadow(0 0 14px #ff3b3b)}.plFoe.die{animation:plDie .9s ease-out forwards}.plFoe.flee{animation:plFlee .9s ease-in forwards}
@keyframes plDie{0%{scale:1}30%{scale:1.8}100%{scale:2.4;opacity:0}}@keyframes plFlee{to{translate:0 -90px;opacity:0;scale:.5}}
.plNote.bossBall{background:radial-gradient(circle at 35% 30%,#ffd1f7,#c03cff 55%,#5a00b3);box-shadow:0 0 26px #d36bff,0 0 6px #fff inset}
.plFloat.boss{top:30%;font-size:1.6rem;color:#ff6b6b;letter-spacing:1px}
.plFoe.hit{animation:plKnock .5s ease-out}@keyframes plKnock{0%{filter:drop-shadow(0 0 14px #ff3b3b) brightness(2)}30%{translate:0 -14px;rotate:-18deg}60%{rotate:12deg}100%{translate:0 0;rotate:0deg}}
.plFloat.pull{font-size:1rem;color:#ffb057}.plFloat.pull.safe{color:#d9c8ff}.plFloat.trait{top:52%;font-size:1.05rem;color:#fff;width:94%;text-align:center;animation-duration:1.9s}.plNote.tr1{background:radial-gradient(circle at 35% 30%,#f0ffd0,#7fe04a 60%,#2f9a3a);box-shadow:0 0 22px #8dff6a,0 0 6px #fff inset}.plNote.tr2{background:radial-gradient(circle at 35% 30%,#fff,#c9b3ff 60%,#7d5be0);box-shadow:0 0 22px #c9b3ff,0 0 6px #fff inset}.plNote.tr3{background:radial-gradient(circle at 35% 30%,#e6fbff,#4fd0ff 60%,#1673d6);box-shadow:0 0 22px #6fd8ff,0 0 6px #fff inset}.plFloat.push{top:16%;font-size:1.15rem;color:#ffb3f5}
.plNote{position:absolute;left:50%;top:44px;width:56px;height:56px;margin-left:-28px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff6c2,#ffb21c 60%,#ff7a00);font-size:28px;line-height:56px;text-align:center;box-shadow:0 0 22px #ffcf4d,0 0 6px #fff inset;cursor:pointer;will-change:transform;z-index:2}
.plDoPop{position:absolute;left:50%;top:46%;width:min(220px,84%);margin-left:calc(min(220px,84%)/-2);transform:translateY(-50%);z-index:6;display:flex;flex-direction:column;align-items:center;padding:14px 12px 16px;border-radius:24px;border:2.5px solid #ffd166;background:#0b0d1fee;box-shadow:0 0 34px #ffd16688;color:#fff;text-align:center;word-break:keep-all;pointer-events:none;animation:plDoP 2.25s ease both}.plDoPop i{font-style:normal;font-size:1.6rem;line-height:1.2}.plDoPop b{font-size:5rem;line-height:1.1;color:#ffd166;animation:plDoB .45s ease-in-out 2 alternate}.plDoPop span{font-size:1.2rem;font-weight:900}.plDoPop small{margin-top:4px;font-size:.95rem;color:#c9cbe6}@keyframes plDoP{0%{opacity:0;scale:.7}9%,85%{opacity:1;scale:1}100%{opacity:0;scale:.95}}@keyframes plDoB{to{scale:1.14;text-shadow:0 0 26px #ffd166}}
.plNote .plSol{display:flex;align-items:center;justify-content:center;width:100%;height:100%;font-size:26px;line-height:1.05;font-weight:900;color:#3a1600;white-space:pre;text-shadow:0 0 4px #fff}.plNote .plSol.s2{font-size:17px}.plNote.bossBall .plSol{font-size:38px;color:#fff;text-shadow:0 0 6px #000,0 2px 3px #000}.plNote.bossBall .plSol.s2{font-size:23px}/* (12/20 사용자 그림) 오른쪽 아래, 막대·우주선 옆 */#plSheet .plDo{position:absolute;right:10px;bottom:26px;z-index:4;width:auto;min-height:44px;margin:0;padding:0 12px;border-radius:14px;border:1.5px solid #ffd166;background:#0b0d1fcc;color:#ffd166;font-size:1rem;font-weight:900;touch-action:none}.plFloat.sol{font-size:2.6rem;color:#ffd700}
.plNote{touch-action:none;-webkit-tap-highlight-color:transparent}.plNote .plHit{position:absolute;inset:-24px;border-radius:50%}.plNote.bossBall .plHit{inset:-18px}.plNote.tap span{display:inline-block;animation:plTapB .3s ease-out}@keyframes plTapB{50%{scale:1.35}}
.plNote.hitP{background:radial-gradient(circle,#fffbe0,#ffd700);box-shadow:0 0 40px 12px #ffd700;animation:plPopN .5s ease}.plNote.hitC{background:radial-gradient(circle,#fff,#ff4fd8 55%,#7a3cff);box-shadow:0 0 50px 18px #ff4fd8;animation:plPopN .55s ease}
.plNote.hitG{background:radial-gradient(circle,#d9ffe6,#2ecc71);box-shadow:0 0 30px 8px #2ecc71;animation:plPopN .45s ease}.plNote.hitO{background:radial-gradient(circle,#fff3b0,#f1c40f)}.plNote.hitM{background:radial-gradient(circle,#ddd,#7f8c8d);box-shadow:none;opacity:.6}
@keyframes plPopN{0%{scale:1}40%{scale:1.6}100%{scale:1.15}}
.plFlash{position:absolute;inset:0;pointer-events:none;opacity:0;z-index:1}.plFlash.on2{background:radial-gradient(#2ecc7166,transparent 70%);animation:plFl .5s ease-out}.plFlash.on3{background:radial-gradient(#ffd700aa,transparent 75%);animation:plFl .6s ease-out}.plFlash.on4{background:radial-gradient(#ff4fd8cc,#7a3cff55 60%,transparent);animation:plFl .8s ease-out}
@keyframes plFl{0%{opacity:1}100%{opacity:0}}
.plRing{position:absolute;left:50%;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:50%;border:4px solid #ffe066;box-shadow:0 0 14px #ffe066;pointer-events:none;z-index:1;animation:plRingA .9s ease-out both}
@keyframes plRingA{0%{transform:scale(.5);opacity:1}100%{transform:scale(5);opacity:0}}
.plShake{animation:plShk .4s}@keyframes plShk{0%,100%{transform:none}20%{transform:translate(-6px,3px)}40%{transform:translate(6px,-3px)}60%{transform:translate(-4px,2px)}80%{transform:translate(3px,-1px)}}
.plFloat{position:absolute;left:50%;top:38%;transform:translateX(-50%);font-weight:900;white-space:nowrap;pointer-events:none;z-index:3;animation:plUp 1.1s ease-out forwards;text-shadow:0 2px 8px #000}
.plFloat.pts{top:62%;font-size:2.2rem;color:#7dffb0;animation:plPts .9s ease-out forwards}.plFloat.pts .plDv{display:block;font-size:.95rem;font-weight:900;letter-spacing:0;margin-top:2px;text-shadow:0 1px 3px #000}.plDv.hi{color:#ff9e7a}.plDv.lo{color:#7ac8ff}.plDv.ok{color:#ffd700}.plFloat.pts.dvOnly .plDv{font-size:1.25rem}.plFloat.pts:has(.plDv){animation-duration:1.6s}@keyframes plPts{0%{opacity:0;scale:.4}20%{opacity:1;scale:1.35}45%{scale:1}100%{opacity:0;translate:0 -46px}}.plClr{position:fixed;inset:0;z-index:75;pointer-events:none;overflow:hidden}.plClr canvas{position:absolute;inset:0;width:100%;height:100%}.plClrF{position:absolute;inset:0;background:radial-gradient(#fff,#ffd700 55%,#ff4fd8);animation:plClrF .7s ease-out forwards}@keyframes plClrF{0%{opacity:.9}100%{opacity:0}}
.plClrT{position:absolute;left:0;right:0;top:36%;transform:translateY(-50%);text-align:center;font-weight:900;color:#fff;transition:opacity .3s,scale .3s}.plClrT.out{opacity:0;scale:1.5}.plClrT small{display:block;font-size:clamp(1.1rem,5.4vw,1.9rem);letter-spacing:3px;text-shadow:0 2px 10px #000,0 0 4px #000;animation:plClrS .4s .25s both}.plClrT em{display:block;font-style:normal;font-size:clamp(1.2rem,6vw,2rem);color:#7dffb0;text-shadow:0 2px 10px #000,0 0 4px #000;animation:plClrS .4s 1.1s both}
.plClrT b{display:block;white-space:nowrap;font-family:Impact,"Arial Narrow","sans-serif-condensed",sans-serif;font-size:min(23vw,130px);line-height:1.15;filter:drop-shadow(0 4px 0 #7a2b00) drop-shadow(0 0 18px #ff9d00)}.plClr.all .plClrT b{font-size:min(17.5vw,120px);filter:drop-shadow(0 4px 0 #5a1080) drop-shadow(0 0 22px #ff4fd8)}
.plClrT i{display:inline-block;font-style:normal;background:linear-gradient(180deg,#fff 15%,#ffe066 45%,#ff9d00 85%);-webkit-background-clip:text;background-clip:text;color:transparent;animation:plClrI .5s calc(.35s + var(--i)*.07s) cubic-bezier(.2,1.5,.4,1) both,plClrW 1s calc(1.1s + var(--i)*.07s) ease-in-out infinite}.plClr.all .plClrT i{background-image:linear-gradient(180deg,#fff 12%,#ffe066 38%,#ff6bd6 68%,#9b5cff)}
@keyframes plClrI{0%{transform:translateY(-70vh) scale(3) rotate(-25deg);opacity:0}60%{opacity:1}100%{transform:none;opacity:1}}@keyframes plClrW{50%{translate:0 -9%;scale:1.07}}@keyframes plClrS{0%{opacity:0;transform:scale(2.2)}100%{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.plClrF{display:none}.plClrT *{animation-duration:.01s!important;animation-iteration-count:1!important}}
.plGd{position:absolute;left:0;right:0;height:0;z-index:4;pointer-events:none;font-weight:900;line-height:1.05;text-shadow:0 2px 0 #000,0 0 10px #000,0 0 4px #000;animation:plGdOut 1.7s linear forwards}.plGd>div{position:absolute;top:0;translate:0 -50%;white-space:nowrap}.plGd small{display:block;font-size:.95rem;margin-top:3px}
.plGd .l{right:calc(50% + var(--r));text-align:right;font-size:1.45rem;color:#fff;animation:plGdL .3s cubic-bezier(.2,1.6,.4,1) both}.plGd .l.hi{color:#ff9e7a}.plGd .l.lo{color:#7ac8ff}.plGd .l.ok{color:#ffd700}
.plGd .r{left:calc(50% + var(--r));font-family:Impact,"Arial Narrow","sans-serif-condensed",sans-serif;letter-spacing:.5px;transform-origin:0 50%;animation:plGdR .38s cubic-bezier(.2,1.7,.4,1) both}.plGd .r b{display:block;transform-origin:50% 60%}.plGd .r small{position:relative;z-index:1;font-family:inherit;color:#fff}
.plGd.g0 .r{color:#ff6b6b}.plGd.g1 .r{color:#ffe9a3}.plGd.g2 .r{color:#7dffb0}.plGd.g3 .r{color:#ffd700;text-shadow:0 2px 0 #000,0 0 14px #ff9d00,0 0 4px #000}.plGd.g4 .r{color:#fff;text-shadow:0 2px 0 #a0158a,0 0 10px #ff4fd8,0 0 26px #ff4fd8,0 0 4px #000}
@keyframes plGdOut{0%,78%{opacity:1}100%{opacity:0}}@keyframes plGdL{0%{transform:translateX(-30px);opacity:0}100%{transform:none;opacity:1}}@keyframes plGdR{0%{transform:scale(var(--z));opacity:0}100%{transform:none;opacity:1}}
.plFloat.t1{font-size:1.2rem;color:#ffe9a3}.plFloat.t2{font-size:1.6rem;color:#5fe08a}.plFloat.t3{font-size:2rem;color:#ffd700;letter-spacing:2px}.plFloat.t4{font-size:2rem;color:#ff8cf0;letter-spacing:1px}.plFloat.t0,.plFloat.t1{font-size:1.4rem;color:#ffb3b3}
@keyframes plUp{0%{opacity:0;transform:translate(-50%,10px) scale(.6)}20%{opacity:1;transform:translate(-50%,0) scale(1.15)}100%{opacity:0;transform:translate(-50%,-48px) scale(1)}}
.plTgt{display:none;position:absolute;top:-4px;font-size:22px;transform:translateX(-50%);pointer-events:none;animation:plPop .45s ease}
#plSheet.plFull{top:0;max-width:none;border-radius:0;border-top:0;display:flex;flex-direction:column;padding:calc(10px + env(safe-area-inset-top)) 14px calc(14px + env(safe-area-inset-bottom))}
#plSheet.plFull{overflow-y:auto}#plSheet.plFull.plEnd{justify-content:center}#plSheet.plFull.plEnd h3{text-align:center}#plSheet.plFull>*{flex:none}#plSheet.plFull .plFall{flex:1 1 auto;height:auto;min-height:230px}#plSheet.plFull h3{padding:0 50px}#plSheet .plX{position:absolute;right:10px;top:calc(6px + env(safe-area-inset-top));width:44px;min-height:40px;padding:0;margin:0;font-size:1.1rem}#plSheet .plProg{padding-right:58px}

#plSheet .plWave{display:block;width:100%;min-height:64px;margin-top:8px;font-size:1.35rem;font-weight:900;letter-spacing:2px;color:#fff;border:0;border-radius:16px;background:linear-gradient(90deg,#3a7bff,#b44bff,#ff4fd8,#3a7bff);background-size:300% 100%;animation:plWaveBg 3s linear infinite;box-shadow:0 0 16px #b44bff88}
#plSheet .plWave:active{transform:scale(.97)}#plSheet .plWave:disabled{opacity:.55;animation:none}@keyframes plWaveBg{to{background-position:300% 0}}
.plNote.chg{animation:plJit .07s steps(2) infinite;box-shadow:0 0 26px #ffcf4d,0 0 52px 12px #ff7a00aa,0 0 8px #fff inset}
.plNote.chg::before,.plNote.chg::after{content:"";position:absolute;inset:-9px;border-radius:50%;border:2px dashed #fff8;animation:plSpin .45s linear infinite;pointer-events:none}.plNote.chg::after{inset:-16px;border:2px dotted #ffd70099;animation-duration:.7s;animation-direction:reverse}
.plNote.zp{animation:plJit .07s steps(2) infinite,plZp .5s ease-out}@keyframes plZp{0%{filter:brightness(2.6) saturate(1.6);scale:1.35}100%{filter:none;scale:1}}
@keyframes plJit{0%{translate:2px -1px}50%{translate:-2px 1.5px}100%{translate:1px 2px}}@keyframes plSpin{to{rotate:360deg}}
.plFoe.shoot{animation:plShoot .35s ease-out}@keyframes plShoot{0%{scale:1}30%{scale:1.25;filter:drop-shadow(0 0 16px #ffcf4d) brightness(1.8)}100%{scale:1}}
.plCv{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1}
.plShake2{animation:plShk2 .55s}@keyframes plShk2{0%,100%{transform:none}10%{transform:translate(-10px,5px) rotate(-1deg)}25%{transform:translate(9px,-6px) rotate(1deg)}40%{transform:translate(-7px,4px)}60%{transform:translate(5px,-3px)}80%{transform:translate(-2px,1px)}}
.plBolt{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3;animation:plBoltA .42s steps(6) forwards}.plBolt polyline{filter:drop-shadow(0 0 6px currentColor)}.plBolt.l3 polyline,.plBolt.l4 polyline{filter:drop-shadow(0 0 12px #fff)}
@keyframes plBoltA{0%{opacity:1}20%{opacity:.3}40%{opacity:1}70%{opacity:.8}100%{opacity:0}}
@media (prefers-reduced-motion:reduce){.plFlash,.plShake,.plShake2,.plFall.plDark::after{animation:none!important}}
@media (prefers-reduced-motion:reduce){.plMedal,.plStars span,#plSheet .plAns button.pop{animation:none;transform:none}}`;
  function css() { const d = G.document; if (!d || d.getElementById("playCss")) return; const s = d.createElement("style"); s.id = "playCss"; s.textContent = CSS; d.head.appendChild(s); }

  let CTX = { lessons: [], status: null };
  function cardHtml(ctx, today = dk()) {
    css(); CTX = ctx || CTX;
    const D = LS.get(PKEY), s = st();
    const m = missionOf(today), done = missionDone(today);
    const mis = `<div class="plRow"><div class="plIc" aria-hidden="true">${m.ic}</div><div class="plTx"><b>오늘의 뽑기 미션 · ${esc(m.t)}</b><span>${esc(m.d)}</span></div></div>
      ${done ? `<div class="plDone">✅ 오늘 미션 완료! 내일 새 미션이 나와요</div>` : `<div class="plBtns"><button type="button" data-pl="mis-go">▶ 하러 가기</button><button type="button" class="ghost" data-pl="mis-done">다 했어요</button></div>`}`;
    const src = cheerSrc(CTX.lessons, CTX.status);
    let cheer = "";
    if (src) {
      const p = cheerProgress(CTX.lessons, actDays(D, s), today), key = src.from + "|" + src.text.length, fresh = p.open && s.cheerSeen !== key;
      cheer = p.open
        ? `<div class="plSec"><details class="plCheer${fresh ? " pop" : ""}"${fresh ? " open" : ""}><summary><b>💌 ${fresh ? "선생님 응원이 열렸어요!" : "선생님 응원"}</b> <span class="muted" style="font-size:.82rem">눌러서 보기</span></summary><p>${esc(src.text)}</p>${src.from ? `<div class="muted" style="margin-top:4px">${md(src.from)} ${src.own ? "선생님이 남긴 응원" : "레슨 노트에서"}</div>` : ""}</details></div>`
        : `<div class="plSec"><div class="plLock"><div class="plIc" aria-hidden="true">🔒</div><div class="plTx"><b>선생님 응원 ${p.n}/${p.need}</b><span>${p.need - p.n === 1 ? "하루만 더 연습하면 선생님 응원이 열려요" : `연습한 날이 ${p.need}일이 되면 선생님 응원이 열려요`}</span>
          <div class="plPips" aria-label="연습한 날 ${p.n}/${p.need}">${Array.from({ length: p.need }, (_, i) => `<i${i < p.n ? ' class="f"' : ""}></i>`).join("")}</div></div></div></div>`;
      if (fresh) { s.cheerSeen = key; save(s); }
    }
    const pm = pastMe(D, today);
    const past = pm.length ? `<div class="plSec"><b>🥊 과거의 나와 한 판</b>${pastRowHtml(pm[0], today)}${pm.length > 1 ? `<div class="plPast"><details><summary>다른 연습도 비교 (${pm.length - 1})</summary>${pm.slice(1).map((r) => pastRowHtml(r, today)).join("")}</details></div>` : ""}
      <div class="muted" style="font-size:.82rem;margin-top:6px">다른 사람이 아니라 지난 나와만 비교해요 · 숫자만 쓰고 녹음은 남기지 않아요</div></div>` : "";
    const quiz = `<div class="plSec plEar"><b>🎮 게임</b><div class="muted" style="font-size:.82rem">🤫 조용한 곳에서 소리를 켜고 해 주세요</div>${modeMenu(s, "data-pl")}${voiceCards()}</div>`;
    return `<div class="card play" id="playCard" role="region" aria-label="뮤지션 놀이터"><h2>🎲 뮤지션 놀이터</h2>${mis}${quiz}${past}${cheer}</div>`;   // (12/25 사용자 영상 '놀이터 누르면 응원 메시지가 먼저 — 안 될 것 같고') 게임이 먼저, 응원은 맨 아래 접어서
  }
  function refresh() { const d = G.document, el = d && d.getElementById("playCard"); if (el) el.outerHTML = cardHtml(CTX); }
  function toast(t) { try { if (typeof G.toastMsg === "function") return G.toastMsg(t); } catch (e) {} }
  const todaySec = () => { const by = pitchDays(LS.get(PKEY)); return (by[dk()] || { sec: 0 }).sec; };
  let misBase = null;
  function openPitch(go) {
    misBase = todaySec(); LS.set("vn_pitch_go", { go, at: Date.now() });   // 연습 화면이 열리며 30초 안의 이 표시를 읽고 그 연습으로 바로 감(한 번 쓰면 지움)
    if (G.PitchEmbed && G.PitchEmbed.open) { G.PitchEmbed.open("student"); watchClose(); } else G.location.href = "../pitch/?from=student";
  }
  function watchClose() {   // 앱 안 연습 창(#pitchEmb)이 닫히면 → 미션 완료 확인
    const d = G.document; if (!d || !G.MutationObserver) return;
    const mo = new G.MutationObserver(() => { if (!d.getElementById("pitchEmb")) { mo.disconnect(); onPitchClosed(); } });
    mo.observe(d.body, { childList: true });
  }
  function onPitchClosed() {   // 미션을 하러 갔다가 돌아왔고 그사이 소리 낸 연습이 늘었으면 → 미션 완료
    const day = dk();
    if (misBase != null && !missionDone(day) && todaySec() > misBase + 3) { setMissionDone(day); toast("🎉 오늘의 미션 완료! 잘하셨어요"); }
    misBase = null; refresh();
  }

  const lastHist = (s, key) => { const h = s[key]; return Array.isArray(h) && h.length ? h[h.length - 1].v : null; };
  // (12/12 사용자 '귀로 푸는 퀴즈 → 음감 트레이닝 놀이 · 아예 메뉴가 열려있게') 종목 목록 — 놀이터 카드(at="data-pl", 누르면 바로 그 종목)와 퀴즈 창이 같이 씀
  // (12/20 사용자 '모든 게임 수강생에게 오픈해') 놀이터에서도 세 게임이 다 보이게. 목소리 게임 둘은 마이크·음정 인식이 있는 연습 천재의 게임 화면으로 이어짐
  const voiceCards = () => [["gSt", "star_card", "#3fa9ff", "#ffd84a", "스페이스 스타", "목소리 높이로<br>우주선을 움직여요", "오늘도 별 모으기!"], ["gDr", "dragon_card", "#f5cf62", "#ffd98a", "보컬 드래곤", "목소리로 여의주를<br>키워 싸워요", "용 깨우러 가기!"]]
    .map(([c, im, gc, gt, n, t, b]) => `<button type="button" class="gCard ${c}" data-pl="go-${c === "gSt" ? "star" : "vdef"}" style="--gc:${gc};--gt:${gt};background-image:url('${ART}${im}.webp')"><em class="gLand">가로모드</em><span class="gTx"><b>${n}</b><small>${t}</small><small class="gBest">${b}</small></span></button>`).join("");
  function modeMenu(s, at) {
    let see = ""; try { if (G.GameLog && G.GameLog.on()) see = `<div class="muted" style="margin-top:8px;font-size:.82rem">게임 시간과 성적은 선생님도 볼 수 있어요</div>`; } catch (e) {}   // (12/13 안티그래비티) 기록이 공유되는 걸 알고 하게
    const sc = (s.sonic && s.sonic.clear) || {}, top = FALL_DIFF.map((x, i) => i).reverse().find((i) => sc[i]);
    const bs = (Array.isArray(s.earFall3) ? s.earFall3 : []).reduce((a, x) => Math.max(a, +(x && x.v) || 0), 0);
    return `<button type="button" class="gCard gSo" ${at || "data-q"}="${at ? "qm" : "mode"}-fall" style="--gc:#e07bff;--gt:#efc9ff;background-image:url('${ART}sonic_card.webp')"><span class="gTx"><b>스페이스 소닉</b><small>정확한 음정으로<br>음파를 쏴요</small>${bs ? `<small class="gBest">최고 ${bs.toLocaleString()}점${top != null ? " 👑" : ""}</small>`  : `<small class="gBest">${top != null ? FALL_DIFF[top].name + " 클리어 👑" : "첫 판에 도전!"}</small>`}</span></button>${see}`;
  }

  let qLy = null;
  function quizClose() { if (qLy) { const l = qLy; qLy = null; l.close(); } else rmSheet(); }
  // (12/13 사용자 '이거 안뜨게') 브라우저 전체화면(requestFullscreen)은 쓰지 않음 — 켤 때마다 크롬이 '전체 화면을 종료하려면…' 안내를 공격 단추 위에 띄우고 웹에서는 끌 수 없음. 창(#plSheet.plFull)이 화면을 가득 채우는 것으로 충분(앱으로 설치하면 주소창도 없음)
  let dueEnd = null; const dueRun = () => { const f = dueEnd; dueEnd = null; if (f) { try { f(); } catch (e) {} buzzOff(); } };   // (12/14 코덱스) 마지막 보스를 잡고 축하 중에 나가도(✕·뒤로 가기) 점수·해금은 저장
  function rmSheet() { dueRun(); gl("quit"); holdStop(); sfxCut(); notesCut(); const d = G.document; d.getElementById("plSheet")?.remove(); d.getElementById("plShade")?.remove(); try { d.dispatchEvent(new G.Event("play:closed")); } catch (e) {} try { if (typeof G.badgeCheck === "function") setTimeout(() => G.badgeCheck(), 500); } catch (e) {} }   // 퀴즈를 닫으면 새 배지 확인
  function quizOpen(fromMission, go) {
    const d = G.document; css(); quizClose();
    qLy = G.Brand && G.Brand.layer ? G.Brand.layer(() => { rmSheet(); qLy = null; refresh(); }) : null;   // 뒤로 가기 = 퀴즈 창만 닫힘(AGENTS.md)
    const sh = d.createElement("div"); sh.id = "plShade"; sh.onclick = quizClose;
    const box = d.createElement("div"); box.id = "plSheet"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "음감 트레이닝 놀이");
    d.body.append(sh, box);
    try { G.navigator && G.navigator.vibrate && G.navigator.vibrate(30); } catch (e) {}   // (12/09 사용자) 퀴즈 창이 뜰 때마다 짧게 진동
    const qs = [], S = { i: 0, score: 0, run: 0, bestRun: 0, heard: false, answered: false, lv: null };
    const lvBest = (k) => { const q = st().quiz; return q && q.lv && +q.lv[k] >= 0 ? +q.lv[k] : null; };
    const M = { mode: null };   // "lv" 높낮이 단계 · "auto" 자동 난이도 · "drone" 샵·플랫 · "slide" 음 맞추기
    const paint = () => {
      box.classList.toggle("plFull", M.mode === "fall"); box.classList.remove("plEnd");
      if (!M.mode) return quizClose();   // (12/18 사용자 '아래 이 페이지는 필요없어') 종목 고르기 창은 없음 — 게임 목록이 바로 뒤에 있으니 창을 닫음
      if (M.mode === "fall") return paintFall();
      if (M.mode === "auto") return paintAuto();
      if (M.mode === "drone") return paintDrone();
      if (M.mode === "slide") return paintSlide();
      if (!S.lv) {
        const last = st().quizLv || "easy";
        box.innerHTML = `<h3>🎯 높낮이 맞히기</h3><div class="muted">난이도를 골라 주세요 · 5문제</div>
          <div class="plLv" style="display:grid;grid-template-columns:1fr 1fr;gap:0 8px">${LEVELS.map(([k, t, d]) => { const b = lvBest(k); return `<button type="button" class="${k === last ? "full" : "ghost full"}" data-q="lv-${k}"><b>${t}</b><small style="display:block;font-weight:500;opacity:.8">${d}${b != null ? ` · 내 최고 ${b}/5` : ""}</small></button>`; }).join("")}</div>
          <button type="button" class="ghost full" data-q="home">← 종목 고르기</button>`;
        return;
      }
      if (S.i >= qs.length) {
        gl("end", { n: qs.length }); const so0 = sonicOpen(st()).ok, r = quizEnd(S.score, S.bestRun, dk(), S.lv); if (fromMission) setMissionDone(dk());
        const lvT = (LEVELS.find((x) => x[0] === S.lv) || [])[1] || "";
        const medal = S.score === qs.length ? "🏆" : S.score >= 4 ? "🥇" : S.score >= 3 ? "🥈" : S.score >= 1 ? "🥉" : "🎵";
        box.innerHTML = `<h3>👂 퀴즈 끝! <span class="muted" style="font-size:.9rem">${lvT}</span></h3>
          <div class="plWin"><div class="plMedal">${medal}</div><div class="plScore"><b data-n="${S.score}">0</b><span>/ ${qs.length}</span></div>
          <div class="plStars">${qs.map((_, k) => `<span class="${k < S.score ? "on" : ""}" style="animation-delay:${0.25 + k * 0.12}s">★</span>`).join("")}</div></div>
          <div class="plQ" style="margin-top:4px">${qs.length}문제 중 ${S.score}개 맞혔어요</div>
          <div>${r.newBest ? `🏅 최고 연속 기록 ${r.best}개!` : `이번 최고 연속 ${S.bestRun}개 · 내 최고 ${r.best}개`}</div>
          <div class="muted" style="margin-top:6px">${S.score >= 4 ? "귀가 아주 밝아요 👏" : S.score >= 2 ? "좋아요! 들을수록 귀가 밝아져요" : "처음엔 어려워요. 한 번 더 들어 보면 금방 늘어요"}</div>
          ${S.score === qs.length && S.lv !== "hard" ? `<div style="margin-top:6px">만점이에요! 한 단계 위 난이도에 도전해 보세요 💪</div>` : ""}
          <button type="button" class="full" data-q="again">같은 난이도로 한 번 더</button><button type="button" class="ghost full" data-q="pick">난이도 바꾸기</button><button type="button" class="ghost full" data-q="close">닫기</button>`;
        const sc = box.querySelector(".plScore b"); let n = 0; const up = () => { if (!sc || n >= S.score) return; n++; sc.textContent = n; setTimeout(up, 160); }; setTimeout(up, 250);
        fxEnd(box.querySelector(".plMedal"), S.score, qs.length); sonicUnlock(box, so0);
        return;
      }
      const q = qs[S.i], T = Q_TEXT[q.t];
      box.innerHTML = `<h3>🎯 높낮이 맞히기 <span class="muted" style="font-size:.9rem">${((LEVELS.find((x) => x[0] === S.lv) || [])[1] || "")} ${S.i + 1}/${qs.length}</span></h3>
        <div class="muted">🤫 조용한 곳에서 소리를 켜고 들어 주세요${S.run >= 2 ? ` · 🔥 ${S.run}연속` : ""}</div>
        <div class="plQ">${T[0]}</div>
        <button type="button" class="full" data-q="play">${S.heard ? "🔊 다시 듣기" : "🔊 소리 듣기"}</button>
        <div class="plAns">${T[1].map((t, k) => `<button type="button" class="ghost" data-q="a${k}"${S.heard ? "" : " disabled"}>${t}</button>`).join("")}</div>
        <div class="plFb" aria-live="polite"></div>`;
    };
    const endHtml = (medal, big, unit, line, sub, againKey, alt) => `<h3>👂 결과</h3><div class="plWin"><div class="plMedal">${medal}</div><div class="plScore"><b>${big}</b><span>${unit}</span></div></div>
      <div class="plQ" style="margin-top:4px">${line}</div><div class="muted">${sub}</div>
      <button type="button" class="full" data-q="${alt ? alt[0] : againKey}">${alt ? alt[1] : "한 번 더"}</button><button type="button" class="ghost full" data-q="${alt ? alt[2] : "home"}">${alt ? alt[3] : "← 종목 고르기"}</button><button type="button" class="ghost full" data-q="close">닫기</button>`;
    // ① 자동 난이도
    const A = {};
    const paintAuto = () => {
      if (stairDone(A.sv)) {
        const v = stairResult(A.sv); gl("end", { v }); const h = keepHist("earAuto", v, dk()), was = lastOther(h); if (fromMission) setMissionDone(dk());
        const medal = v <= 10 ? "👑" : v <= 20 ? "🥇" : v <= 40 ? "🥈" : v <= 80 ? "🥉" : "🎵";
        box.innerHTML = endHtml(medal, v, " 센트", `오늘 내 귀는 약 <b>${v}센트</b> 차이까지 구분해요`, (was != null ? (v < was ? `지난번 ${was}센트보다 ${Math.round((was - v) * 10) / 10}센트 더 예민해졌어요 👏 · ` : `지난번 ${was}센트 · `) : "") + "반음 = 100센트 · 보통 20~50, 훈련하면 10센트 안쪽", "again-auto");
        fxEnd(box.querySelector(".plMedal"), v <= 40 ? 5 : v <= 80 ? 3 : 1, 5); return;
      }
      box.innerHTML = `<h3>📉 내 귀 측정 <span class="muted" style="font-size:.9rem">${A.sv.n + 1}번째 · 지금 ${A.sv.c}센트 차이</span></h3>
        <div class="muted">맞히면 점점 어려워져요 · 틀려도 괜찮아요(그게 측정이에요)</div><div class="plQ">어느 소리가 더 높아요?</div>
        <button type="button" class="full" data-q="aplay">🔊 다시 듣기</button>
        <div class="plAns"><button type="button" class="ghost" data-q="aa0" disabled>첫 번째</button><button type="button" class="ghost" data-q="aa1" disabled>두 번째</button></div>
        <div class="plFb" aria-live="polite"></div>`;
      autoPlay();
    };
    const autoPlay = () => { const r = A.r, base = 50 + Math.floor(r() * 10), iv = A.sv.c / 100, hi = r() < 0.5; A.q = { t: "hi", iv, notes: hi ? [base + iv, base] : [base, base + iv], ans: hi ? 0 : 1 };
      const ms = playNotes(A.q); box.querySelectorAll("[data-q^=aa]").forEach((x) => { x.disabled = false; }); void ms; };   // (12/11) 소리 중에도 답 받음
    // ② 드론 샵·플랫
    const D = {};
    const paintDrone = () => {
      if (D.i >= 10) {
        gl("end"); const h = keepHist("earDrone", D.score, dk()), was = lastOther(h); if (fromMission) setMissionDone(dk());
        const medal = D.score >= 9 ? "🏆" : D.score >= 7 ? "🥇" : D.score >= 5 ? "🥈" : D.score >= 3 ? "🥉" : "🎵";
        box.innerHTML = endHtml(medal, D.score, " / 10", `가장 작게 맞힌 차이: <b>${D.best ? D.best + "센트" : "—"}</b>`, (was != null ? `지난번 ${was}/10 · ` : "") + "노래할 때 음이 뜨는지·처지는지 듣는 귀예요", "again-drone");
        fxEnd(box.querySelector(".plMedal"), D.score, 10); return;
      }
      D.q = droneQ(D.r, D.step);
      box.innerHTML = `<h3>🎼 샵·플랫 판별 <span class="muted" style="font-size:.9rem">${D.i + 1}/10 · 차이 ${D.q.d}센트</span></h3>
        <div class="muted">기준음이 먼저 울리고, 위에 음이 하나 더 얹혀요${D.q.iv ? (D.q.iv === 12 ? " (옥타브 위)" : D.q.iv === 7 ? " (5도 위 · 도→솔)" : " (장3도 위 · 도→미)") : " (같은 음)"}</div>
        <div class="plQ">얹힌 음이 어때요?</div><button type="button" class="full" data-q="dplay">🔊 다시 듣기</button>
        <div class="plAns" style="grid-template-columns:1fr 1fr 1fr"><button type="button" class="ghost" data-q="da0" disabled>⬇ 낮아요<br><small>플랫</small></button><button type="button" class="ghost" data-q="da1" disabled>✓ 딱 맞아요</button><button type="button" class="ghost" data-q="da2" disabled>⬆ 높아요<br><small>샵</small></button></div>
        <div class="plFb" aria-live="polite"></div>`;
      dronePlay();
    };
    const dronePlay = () => { const q = D.q, ms = playPair(q.base, q.base + q.iv + q.cents / 100, 1.8, -1); D.ans = false; box.querySelectorAll("[data-q^=da]").forEach((x) => { x.disabled = false; }); void ms; };   // (12/11) 소리 중에도 답 받음
    // ③ 슬라이더
    const L = {};
    const paintSlide = () => {
      holdStop();
      if (L.i >= 5) {
        gl("end"); const so0 = sonicOpen(st()).ok, avg = Math.round(L.errs.reduce((a, b) => a + b, 0) / L.errs.length * 10) / 10, h = keepHist("earSlide", avg, dk()), was = lastOther(h), g = slideGrade(avg); if (fromMission) setMissionDone(dk());
        box.innerHTML = endHtml(g[0], semi(avg).replace(/^약 /, ""), "", `평균 오차 <b>${semi(avg)}</b> · ${g[1]}`, (was != null ? (avg < was ? `지난번 ${semi(was)}보다 더 정확해졌어요 👏 · ` : `지난번 ${semi(was)} · `) : "") + `가장 정확: ${semi(Math.min(...L.errs))}`, "again-slide");
        fxEnd(box.querySelector(".plMedal"), avg <= 10 ? 5 : avg <= 20 ? 4 : avg <= 35 ? 3 : 1, 5); sonicUnlock(box, so0); return;
      }
      L.q = slideQ(L.r); L.v = 0;
      box.innerHTML = `<h3>🎚 음 맞추기 <span class="muted" style="font-size:.9rem">${L.i + 1}/5</span></h3>
        <div class="muted">기준음을 듣고, 막대를 누른 채 밀면서 같은 높이가 되는 곳에서 손을 떼요</div>
        <button type="button" class="full" data-q="sref">🔊 기준음 듣기</button>
        <input type="range" id="plSlide" min="-120" max="120" step="1" value="0" aria-label="음 높이" style="width:100%;height:44px;margin:16px 0 4px;touch-action:none">
        <div class="muted" style="display:flex;justify-content:space-between"><span>⬇ 낮게</span><span>⬆ 높게</span></div>
        <button type="button" class="full" data-q="sok">✓ 이 높이로 확정</button><div class="plFb" aria-live="polite"></div>`;
      const sl = box.querySelector("#plSlide"), m = () => L.q.base + (L.q.off + L.v) / 100;
      sl.addEventListener("pointerdown", () => holdStart(m())); sl.addEventListener("input", () => { L.v = +sl.value; tick(L, L.v); if (held) holdSet(m()); else holdStart(m()); });
      ["pointerup", "pointercancel", "change", "blur"].forEach((ev) => sl.addEventListener(ev, () => holdStop()));
      playPair(L.q.base, L.q.base, 0.9, 0.25);
    };
    // ④ 스페이스소닉(옛 이름 '떨어지는 음 받기') — (12/12 사용자 9차 '압살') 스테이지 = 잔챙이 3 + 보스 · 몬스터 체력 없음 · 맨 위 = 진행 표시 · 맨 아래 = 내 체력
    //  공격: 우주선 번개가 땅에 가장 가까운 볼에 닿음 → 볼 에너지 깎임 → 정확도만큼 위로 밀려남(몬스터 앞 = 멈춤) · 밀리는 동안 볼→몬스터 전기(연출, 피해 없음)
    //  볼 에너지 0 = 금 가며 달아오름 → 몬스터에게 돌진 → 압살 · 볼이 땅에 닿으면 남은 에너지만큼 내 체력이 깎이고 같은 몬스터가 다시 쏨
    //  시작은 멈춘 채 안내 팝업 · 화면을 닫거나 종목으로 가면 F.tok가 바뀌어 모두 멈춤
    const F = { tok: 0 };
    const fallClr = () => { (F.tm || []).forEach((x) => clearTimeout(x)); F.tm = []; };
    const fallLater = (fn, ms) => { (F.tm || (F.tm = [])).push(setTimeout(fn, ms)); };
    const fallStop = () => { dueRun(); if (F.W) buzzOff(); F.W = null; F.tok++; F.live = false; fallClr(); holdStop(); sfxCut(); notesCut(); introDrop(); };
    const hangar = () => {   // 🛸 기체 고르기(시작 팝업 안에서)
      const ic = box.querySelector(".plIntroC"); if (!ic) return; if (!ic.querySelector(".plHang")) { F.introHtml = ic.innerHTML; if (G.Brand && G.Brand.layer && !F.hly) F.hly = G.Brand.layer(() => { F.hly = null; hangBack(); }); }   // (12/12 코덱스) 뒤로 가기 = 기체 고르기만 닫기
      const pts = +((st().sonic || {}).pts) || 0, open = shipsOpen(pts);
      ic.innerHTML = `<div class="plHang"><b>🛸 내 기체 고르기</b><div class="muted">스페이스소닉 누적 <b style="color:#ffd166">${pts.toLocaleString()}</b>점</div>` + Object.keys(SHIPS).map((k) => { const S = SHIPS[k], on = open.includes(k), cur = F.ship === k;
        return `<button type="button" class="ghost plShipC${cur ? " cur" : ""}${on ? "" : " lock"}" data-q="ship-${k}"${on ? "" : " disabled aria-disabled=\"true\""}><span class="plShipI s-${k}">${SHIP_SVG[k]}</span><span class="plMt"><b>${on ? "" : "🔒 "}${String.fromCharCode(64 + Object.keys(SHIPS).indexOf(k) + 1)}. ${S.name}${cur ? " <em>✓ 사용 중</em>" : ""}</b><small>${on ? S.tag : `누적 ${S.need.toLocaleString()}점에 열림`}</small>${on ? "" : `<i class="plShipP"><s style="width:${Math.min(100, Math.round(pts / S.need * 100))}%"></s></i>`}</span></button>`; }).join("") + `<button type="button" class="plGo" data-q="hangback">확인</button></div>`;
      const c = ic.querySelector(".plShipC.cur") || ic.querySelector(".plGo"); if (c) c.focus();
    };
    const hangBack = () => { const ic = box.querySelector(".plIntroC"); if (!ic || !F.introHtml || !ic.querySelector(".plHang")) return; ic.innerHTML = introInner(); const hb = ic.querySelector("[data-q=hangar]"); if (hb) hb.focus(); };   // 난이도 고르기도 다시 그림
    const introDrop = () => { const it = box.querySelector(".plIntro"); if (it) it.remove(); [...box.children].forEach((c) => { c.inert = false; }); const hl = F.hly; F.hly = null; if (hl) hl.close(); const l = F.ly; F.ly = null; if (l) l.close(); };
    const SHIP_SVG = {
      a: `<svg viewBox="0 0 200 220" aria-hidden="true"><path class="shF" d="M80 172 Q86 214 92 172Z M108 172 Q114 214 120 172Z" fill="#7fe3ff"/><path d="M100 14 L118 90 L176 144 L176 158 L122 146 L116 170 L84 170 L78 146 L24 158 L24 144 L82 90Z" fill="#e8eef9" stroke="#2b3a66" stroke-width="5" stroke-linejoin="round"/><path d="M24 144 L82 112 L82 126 L24 158Z M176 144 L118 112 L118 126 L176 158Z" fill="#3a7bff"/><path d="M100 34 L110 86 L90 86Z" fill="#1b2450"/><circle class="shC" cx="100" cy="122" r="20" fill="#4fe3ff"/><circle cx="100" cy="122" r="8" fill="#fff"/><path d="M30 150 L22 166 M170 150 L178 166" stroke="#ff4fd8" stroke-width="7" stroke-linecap="round"/></svg>`,
      b: `<svg viewBox="0 0 200 220" aria-hidden="true"><path class="shF" d="M86 182 Q100 222 114 182Z" fill="#ffb21c"/><path d="M70 18 L82 18 L88 94 L112 94 L118 18 L130 18 L126 98 L148 134 L150 166 L126 154 L118 182 L82 182 L74 154 L50 166 L52 134 L74 98Z" fill="#d9ccff" stroke="#2b1a55" stroke-width="5" stroke-linejoin="round"/><polyline class="shC" points="92,28 106,42 94,54 108,68 100,82" stroke="#ffd700" stroke-width="7" fill="none" stroke-linejoin="round"/><ellipse cx="100" cy="124" rx="12" ry="17" fill="#1b2450"/><ellipse cx="100" cy="120" rx="6" ry="9" fill="#9cd8ff"/><path d="M52 134 L36 158 L50 166Z M148 134 L164 158 L150 166Z" fill="#ff4fd8"/></svg>`,
      c: `<svg viewBox="0 0 200 220" aria-hidden="true"><path class="shF" d="M70 176 Q78 214 86 176Z M114 176 Q122 214 130 176Z" fill="#5fe08a"/><path d="M100 46 C146 46 160 98 154 140 L136 176 L64 176 L46 140 C40 98 54 46 100 46Z" fill="#c8f5dc" stroke="#164a3a" stroke-width="5"/><circle cx="100" cy="92" r="28" fill="#0f2a24" stroke="#5fe08a" stroke-width="5"/><circle class="shC" cx="100" cy="92" r="11" fill="#7dffb0"/><path d="M46 140 L24 160 L56 164Z M154 140 L176 160 L144 164Z" fill="#2ec4b6"/><circle cx="78" cy="142" r="6" fill="#ffd166"/><circle cx="122" cy="142" r="6" fill="#ffd166"/></svg>`,
    };
    // 기체별 번개 색(정확도 0~4) · B는 굵은 금빛 · C는 민트
    const SHIP_BOLT = { a: ["#8fa6c8", "#bfefff", "#7fe3ff", "#4fe3ff", "#ffffff"], b: ["#b9a07a", "#ffe9a3", "#ffd700", "#ffc21c", "#fff3b0"], c: ["#8fb8a8", "#c8f5dc", "#7dffb0", "#5fe08a", "#e0fff0"] };
    const FALL_GAP = 900, FALL_CD = 450, WIND = 0.5, G0 = 14, SHIP = 56, STAGE_HEAL = 150, NEXT_MS = 1400, PULL = 0.12;   // 새 음: 0.45초 뒤 0.9초 재생 → 그동안 볼은 안 떨어지고 공격 잠금   // SHIP = 내 우주선 높이(볼은 우주선에 닿으면 맞음)
    const shipFx = (cls) => { const sh = box.querySelector(".plShip"); if (sh) { sh.classList.remove("fire", "hurt"); void sh.offsetWidth; sh.classList.add(cls); } };
    const MOB_ICON = ["👾", "👻", "🛸"], BOSS_ICON = ["", "👹", "🐲", "🐙"], BOSS_NAME = ["", "도깨비 보스", "용 보스", "문어 대왕"];
    const fallW = () => F.W, foeNow = () => F.foes[Math.min(F.fi, F.foes.length - 1)];
    const foeIcon = (o) => o.boss ? BOSS_ICON[o.boss] : MOB_ICON[(o.n - 1) % MOB_ICON.length];
    // (12/12 사용자 '몬스터를 잔챙이라 하지 말고 그럴싸한 영어 이름') 스테이지 × 순서(아이콘 👾 👻 🛸 과 맞춤)
    const MOB_NAME = [["Bit Crawler", "Static Wisp", "Scout Drone"], ["Byte Raider", "Echo Phantom", "Saucer Striker"], ["Glitch Reaver", "Hollow Wraith", "Void Interceptor"]];
    // (12/18 사용자 확정) 귀로 음을 맞히는 걸 방해하는 것들 — 볼마다 하나, 스테이지가 바뀌면 순서도 한 칸 밀림
    const BALL_NAME = ["음치놀림", "화음착각", "음정불안", "노래못함", "박치놀림", "자신감뚝", "음감없음", "높낮이혼란"], ballName = (o, j) => BALL_NAME[(F.fi + o.stage - 1 + j) % BALL_NAME.length];
    const foeName = (o) => o.boss ? BOSS_NAME[o.boss] : `${(MOB_NAME[o.stage - 1] || MOB_NAME[0])[(o.n - 1) % 3]} ${o.n}/3`;
    const difD = () => FALL_DIFF[F.dif | 0] || FALL_DIFF[0];
    const difSync = () => { const D = difD(), t = box.querySelector(".plDifT"), fa = box.querySelector(".plFall"); if (t) { t.textContent = F.dif ? D.name : ""; t.style.setProperty("--dc", D.col); } if (fa) { fa.classList.remove("dif1", "dif2", "dif3", "dif4", "dif5"); if (F.dif) fa.classList.add("dif" + F.dif); } };
    const goSnd = (k = "sonicGo", v = 0.8) => { if (!G.GameSnd) return; try { if (GOS) GOS.stop(); GOS = null; sfxBus(); if (AC) GOS = G.GameSnd.play(AC, k, v * SFX_G); } catch (e) {} };   // (12/14 사용자) 시작 단추 '레이저 발사'(0.6초) — 첫 음은 1.5초 뒤라 안 겹침
    const ui = (k) => { if (!G.GameSnd || M.mode !== "fall") return; try { sfxBus(); if (AC) G.GameSnd.play(AC, k, 0.8 * SFX_G); } catch (e) {} };   // (12/18 사용자) 단추 소리: 판 밖의 단추만(판 중에는 볼 음을 가리지 않게 없음)
    const goNow = () => { if (!box.querySelector(".plIntro .plGo") || !box.isConnected) return; introDrop(); goSnd(); gl("begin", "fall", fallSnap); fallFoeIn(); };
    const fallSnap = () => { const R = F.res || [], o = F.foes[Math.min(F.fi, F.foes.length - 1)]; return { ...trAvg(R), d: F.dif | 0, v: F.total, r: F.total, w: 0, sg: o ? o.stage : 1, k: F.kills, n: F.foes.length, h: R.length, a: R.length ? Math.round(R.reduce((x, y) => x + y.err, 0) / R.length) : 0, m: R.length ? Math.round(R.reduce((x, y) => x + y.d, 0) / R.length) : 0, p: R.filter((x) => x.k === "perfect").length, c: F.best }; };   // 게임 기록: 지금까지의 성적
    const introInner = () => { const so = st().sonic || {}, op = difOpen(so), best = so.best || {}, clr = so.clear || {}, D = difD();
      return `<div class="plIntroS">STAGE 1${F.dif ? " · " + D.name : ""}</div><b>🚀 스페이스소닉</b>
          <ol class="plHow" aria-label="게임 방법"><li><i>👂</i><span><b>‘도’를 기억</b>하고 볼의 음을 들어요<small>‘도’는 스테이지마다 바뀌어요 · 볼 터치 = 다시 듣기(볼이 가까워져요 · 👻는 괜찮아요)</small></span></li>
            <li><i>🎚</i><span>막대를 밀어 <b>같은 높이</b>를 찾아요</span></li><li><i>⚡</i><span><b>음파공격</b>을 눌러요<small>정확할수록 볼 에너지가 많이 깎여요</small></span></li>
            <li><i>💥</i><span>볼 에너지가 0이면 <b>몬스터 격파!</b><small>볼이 나에게 닿으면 내 HP가 줄어요</small></span></li></ol>
          <div class="plDif" role="radiogroup" aria-label="난이도">${FALL_DIFF.map((X, i) => { const on = i < op, cur = i === (F.dif | 0);
            return `<button type="button" class="ghost plDifB${cur ? " cur" : ""}${on ? "" : " lock"}" data-q="dif-${i}" role="radio" aria-checked="${cur}"${on ? "" : ' disabled aria-disabled="true"'} style="--dc:${X.col}"><span class="plDifN">${on ? i + 1 : "🔒"}</span><span class="plMt"><b>${X.name}${clr[i] ? " 👑" : ""}${cur ? " <em>✓</em>" : ""}</b><small>${on ? X.tag + (X.mul > 1 ? ` · 깨면 점수 ×${X.mul}` : "") + (best[i] ? ` · 최고 ${(+best[i]).toLocaleString()}점` : "") : i > op ? "" : `${FALL_DIFF[i - 1].name}${FALL_DIFF[i - 1].name === "신화" ? "를" : "을"} 끝까지 깨면 열려요 · 깨면 점수 ×${X.mul}`}</small></span></button>`; }).join("")}</div>
          <div class="plFoot"><button type="button" class="plGo" data-q="fgo">▶ ${F.dif ? D.name + D.ro + " " : ""}시작</button><button type="button" class="ghost plBack" data-q="hangar" aria-label="기체 교체 · 지금 ${(SHIPS[F.ship] || SHIPS.a).name}">🛸 기체 교체</button><button type="button" class="ghost plBack" data-q="home">← 나가기</button></div>`; };
    const hpCol = (r) => r > 0.6 ? "#5fe08a" : r > 0.3 ? "#ffd166" : "#ff5d5d";
    const fallHud = () => { const o = foeNow(); if (!o) return;
      const bar = (sel, name, v, max) => { const e = box.querySelector(sel); if (!e) return; const r = Math.max(0, Math.min(1, v / max)), w = (r * 100) + "%";
        e.querySelector(".plBn").textContent = name; e.querySelector(".plBv").textContent = Math.max(0, Math.round(v)); const b = e.querySelector("i b"); b.style.width = w; b.style.background = hpCol(r); e.querySelector("i s").style.width = w; };
      bar(".plBar.me", "HP", F.me, FALL_ME);
      const pg = box.querySelector(".plProg"); if (pg) { const n = o.boss ? 3 : o.n - 1; pg.classList.toggle("boss", !!o.boss); pg.setAttribute("aria-label", `${o.stage}스테이지 · ${foeName(o)}`);
        pg.innerHTML = `<b>${o.stage}스테이지</b><span class="plDots">${[1, 2, 3].map((i) => `<i class="${i <= n ? "done" : !o.boss && i === o.n ? "now" : ""}"></i>`).join("")}<u></u><em class="${o.boss ? "now" : ""}">${o.boss ? `${BOSS_ICON[o.boss]} ${BOSS_NAME[o.boss]}` : "보스"}</em></span>${o.boss ? "" : `<span class="plPn">${foeName(o)}</span>`}`; }
      const h = box.querySelector(".plHud"); if (h) h.innerHTML = `<b>${F.total}</b>점${F.combo >= 2 ? ` · 🔥${F.combo}` : ""}`; };
    const barHit = (sel) => { const e = box.querySelector(sel); if (e) { e.classList.remove("hit"); void e.offsetWidth; e.classList.add("hit"); } };
    const vsSync = () => { const sl = box.querySelector("#plFallS"), vs = box.querySelector(".plVS"); if (!sl || !vs) return; const mn = +sl.min, mx = +sl.max; vs.style.setProperty("--p", String(Math.max(0, Math.min(1, (+sl.value - mn) / Math.max(1, mx - mn))).toFixed(4))); };   // 꾸민 막대 손잡이 자리
    const setCtl = (on) => { const sl = box.querySelector("#plFallS"); if (sl) sl.disabled = !on; const vs = box.querySelector(".plVS"); if (vs) vs.classList.toggle("off", !on); box.querySelectorAll("[data-q=fctr]").forEach((x) => { x.disabled = !on; }); };
    const fallEnd = (won) => {
      holdStop(); F.tok++; F.live = false; dueEnd = null; fallClr();
      const errs = F.res.map((r) => r.err), avg = Math.round(errs.reduce((a, b) => a + b, 0) / Math.max(1, errs.length)), hits = F.res.filter((r) => r.k === "perfect" || r.k === "great").length;
      const D = difD(), raw = F.total; if (won && D.mul > 1) F.total = Math.round(raw * D.mul); gl("end", { v: F.total, r: raw, w: won ? 1 : 0 });   // 배율은 끝까지 깬 판에만
      const h = keepHist("earFall3", F.total, dk()), was = lastOther(h), g = fallGrade(raw, F.res.length); if (fromMission) setMissionDone(dk());
      const sv = st(), so = sv.sonic = Object.assign({ pts: 0, ship: "a" }, sv.sonic), before = shipsOpen(so.pts); so.pts = (+so.pts || 0) + F.total;
      so.best = Object.assign({}, so.best); so.clear = Object.assign({}, so.clear); const pb = +so.best[F.dif | 0] || 0, op0 = difOpen(so); if (F.total > (+so.best[F.dif | 0] || 0)) so.best[F.dif | 0] = F.total; if (won) so.clear[F.dif | 0] = true;
      const newDif = difOpen(so) > op0 ? FALL_DIFF[difOpen(so) - 1].name : null; save(sv);
      const got = shipsOpen(so.pts).filter((k) => !before.includes(k));   // 이번 판으로 새로 얻은 기체
      const dn = F.dif ? D.name + " · " : "", stTxt = won ? `🏆 ${dn}모든 스테이지 클리어!${D.mul > 1 ? ` (점수 ${raw.toLocaleString()} × ${D.mul})` : ""}` : `💫 ${dn}${foeNow().stage}스테이지에서 쓰러졌어요`;
      const lastTxt = !D.tgt && F.lastE ? ` · 마지막 공격 ${semi(F.lastE.err)}${F.lastE.err >= 5 ? (F.lastE.diff > 0 ? " 높았어요" : " 낮았어요") : ""}` : "";   // 전설은 판 중 🎯가 없어 결과에서 알려 줌   // (12/12) st() 저장 함수와 이름 겹치지 않게
      box.innerHTML = endHtml(g[0], F.total, " 점", `${stTxt} · 처치 <b>${F.kills}/${F.foes.length}</b>${errs.length ? ` · 평균 오차 ${semi(avg)}` : ""}`, (F.dif ? (pb ? (F.total > pb ? `${D.name} 최고 ${pb.toLocaleString()}점을 넘었어요 👏 · ` : `${D.name} 최고 ${pb.toLocaleString()}점 · `) : "") : was != null ? (F.total > was ? `지난번 ${was}점보다 올랐어요 👏 · ` : `지난번 ${was}점 · `) : "") + `${GRADES.map((n, i) => [n, F.res.filter((r) => fallRank(r.err) === i).length]).reverse().filter((x) => x[1]).map((x) => x.join(" ")).join(" · ")}${errs.length ? " · " : ""}최고 연속 ${F.best}${won ? ` · 남은 체력 ${F.me}` : ""}${lastTxt} · 누적 ${so.pts.toLocaleString()}점`, "again-fall", ["fall-go", `▶ ${D.name}${D.ro} 한 번 더`, "again-fall", "🚀 난이도 · 기체 고르기"]);   // (12/12 사용자 '클리어 후 종목 고르기 대신 시작 화면(난이도 고르기)으로 가는 버튼') 한 번 더 = 팝업 없이 바로 출발
      const endTok = F.tok; let noted = false; const note = (html) => { const n = G.document.createElement("div"); n.className = "plGot"; n.innerHTML = html; const md = box.querySelector(".plMedal"), at = md && md.parentNode === box ? md : box.firstChild; if (at) box.insertBefore(n, at.nextSibling); if (!noted) { noted = true; setTimeout(() => { if (box.isConnected && endTok === F.tok) { sfx("perfect"); buzz([40, 50, 40, 50, 160]); } }, won ? 2900 : 1100); } };   // (12/12 코덱스) 배너가 둘이어도 한 번 · 결과 팡파르 진동 뒤에
      if (got.length) note(`🛸 새 기체 획득! <b>${got.map((k) => SHIPS[k].name).join(", ")}</b><small>다음 판 시작 팝업의 [🛸 기체]에서 고를 수 있어요</small>`);
      if (newDif) note(`🔓 ${newDif} 열림! <small>다음 판 시작 팝업에서 난이도를 고를 수 있어요</small>`);
      fxEnd(box.querySelector(".plMedal"), hits, Math.max(1, F.res.length), won); box.classList.add("plEnd");   // (12/12 사용자 '결과 화면이 가운데쯤') 전체화면 결과는 세로 가운데
    };
    const paintFall = () => {   // 판 그리기(한 판에 한 번)
      holdStop(); sfxCut(); F.tok++;
      box.innerHTML = `<button type="button" class="ghost plX" data-q="home" aria-label="게임 나가기">✕</button><h3>🚀 스페이스소닉 <span class="plDifT"></span> <span class="muted plHud" style="font-size:.9rem"></span></h3>
        <div class="plProg" role="img"></div>
        <div class="plPlay"><div class="plFall"><div class="plFlash"></div><div class="plFb" aria-live="polite"></div><div class="plFoe" aria-hidden="true"></div><button type="button" class="plDo" aria-label="기준 도 다시 듣기">🔊 도</button><div class="plGround"></div><div class="plShip s-${F.ship || "a"}" aria-hidden="true"><span>${SHIP_SVG[F.ship] || SHIP_SVG.a}</span></div></div>
          <div class="plCtlR"><div class="plEg" role="img" aria-label="볼 에너지"><i class="plEgI" aria-hidden="true"></i><small>볼 에너지</small><div class="plEgT" aria-hidden="true"><b></b><u></u></div><em>—</em></div><span class="plHi">높게</span><div class="plVS"><i class="plTk" aria-hidden="true"><b></b></i><i class="plTh" aria-hidden="true"><s></s><s></s><s></s></i><input type="range" id="plFallS" min="${-FALL_MAX}" max="${FALL_MAX}" step="1" value="0" aria-label="음 높이" aria-orientation="vertical"><div class="plTgt" aria-hidden="true">🎯</div></div><span class="plLo">낮게</span></div></div>
        <div class="plBtns"><button type="button" class="plWave" data-q="fctr">⚡ 음파공격</button></div>
        <div class="plBar me" title="내 체력"><span class="plBn"></span><i><s></s><b></b></i><span class="plBv"></span></div>
        <div class="plIntro" role="dialog" aria-modal="true" aria-label="게임 안내"><div class="plIntroC">${introInner()}</div></div>`; goSnd("sonicIn");   // (12/18 사용자) 난이도 고르는 화면이 열릴 때 출동 팡파르(시작 단추 소리는 그대로)
      const sl = box.querySelector("#plFallS"), m = () => { const W = fallW(); return W ? W.base + (W.off + F.v) / 100 : 60; };
      // (12/12 사용자 '슬라이더를 누르고 있는 중에도 음파공격') 두 손가락: 공격은 손가락이 닿는 순간(pointerdown) 바로 — 다른 손가락이 막대를 잡고 있으면 click이 안 오는 폰이 있음
      const dk_ = box.querySelector(".plDo"); if (dk_) { const go = () => { if (F.live && F.key != null && !(F.ballTill > Date.now()) && !((F.balls || []).some((b) => !b.done && Date.now() < (b.newAt || 0)))) solDo(); }; let at = 0; dk_.addEventListener("pointerdown", (e) => { if (e.button > 0) return; at = Date.now(); go(); }); dk_.addEventListener("click", () => { if (Date.now() - at > 900) go(); }); }   // 기준 '도' 다시 듣기(벌칙 없음 · 볼은 그동안에도 떨어짐)
      const wv = box.querySelector(".plWave"); if (wv) wv.addEventListener("pointerdown", (e) => { if (wv.disabled || e.button > 0) return; e.preventDefault(); F.pdAt = Date.now(); fallAtk(); });
      const doOn = () => F.doTill > Date.now();   // 기준 '도'가 울리는 동안엔 막대 소리를 쉼(겹치면 도를 못 들음)
      sl.addEventListener("pointerdown", () => { if (F.live && !doOn()) holdStart(m()); }); sl.addEventListener("input", () => { F.v = +sl.value; vsSync(); if (!F.live) return; if (F.pick !== (F.v !== F.pv)) { F.pick = F.v !== F.pv; pickSync(); } tick(F, F.v); if (doOn()) return; if (held) holdSet(m()); else holdStart(m()); });
      ["pointerup", "pointercancel", "change", "blur"].forEach((ev) => sl.addEventListener(ev, () => holdStop()));
      setCtl(false); fallHud(); difSync();   // (12/12 사용자) 시작 전엔 멈춘 채 안내 팝업 · ▶ 시작을 눌러야 첫 몬스터 등장
      [...box.children].forEach((c) => { if (!c.classList.contains("plIntro")) c.inert = true; });   // (12/12 코덱스) 안내 중엔 뒤 화면을 못 누름
      F.ly = G.Brand && G.Brand.layer ? G.Brand.layer(() => { F.ly = null; if (box.querySelector(".plIntro")) { fallStop(); M.mode = null; S.lv = null; paint(); } }) : null;   // 뒤로 가기 = 게임을 닫고 게임 목록으로
    };
    const fallFront = () => (F.balls || []).filter((b) => !b.done).sort((x, y) => y.p - x.p)[0];   // 땅에 가장 가까운 볼 = 공격 대상
    // (12/12 사용자 '각 몬스터가 등장할 땐 등장 이펙트와 효과음 · 보스는 더 웅장') 잔챙이 = 소환진(빨려드는 고리)+휘익 · 보스 = 화면 어둠 → 천둥 번개 세 번 → 포효 → 쿵 착지(충격파·크게 흔들림)
    const fallFoeIn = () => {
      const tok = ++F.tok, o = foeNow(); fallClr(); F.live = false; F.W = null; F.balls = []; F.heard = [];   // 들려준 음은 몬스터마다 새로 셈
      if (F.key == null || o.n === 1) F.key = solKey(F.rnd, F.key);
      const area = box.querySelector(".plFall"), fo = box.querySelector(".plFoe"), fb = box.querySelector(".plFb"); if (!area || !fo) return;
      area.querySelectorAll(".plNote").forEach((x) => x.remove()); setCtl(false);
      fo.textContent = foeIcon(o); fo.className = "plFoe" + (o.boss ? " boss" : ""); void fo.offsetWidth; fo.classList.add(o.boss ? "bossIn" : "spawn");
      F.foeY = fo.offsetTop + fo.offsetHeight / 2; fallHud(); fxStart(); fxCv();
      const cx = (FX.w || area.clientWidth || 300) / 2, cy = F.foeY;
      if (o.n === 1) fallFloat(area, `STAGE ${o.stage}${F.dif ? " · " + difD().name : ""}`, "stage");
      if (o.boss) {
        area.classList.remove("plDark"); void area.offsetWidth; area.classList.add("plDark"); sfx("bossIn", o.boss); buzz([200, 200, 200, 200, 200]);
        if (fb) { fb.className = "plFb"; fb.textContent = `${BOSS_NAME[o.boss]}: 크고 단단한 볼(에너지 ${o.ball}) · 절반을 깎으면 음이 바뀌어요!`; }
        [300, 700, 1100].forEach((at) => fallLater(() => { if (reduceFx) return; const H = FX.h || 220, x = cx + (Math.random() * 2 - 1) * 90;
          FX.bolts.push({ paths: [{ p: fxBoltPath(x, -4, cx + (Math.random() * 2 - 1) * 20, cy, 0.3) }, { br: 1, p: fxBoltPath(x, -4, x + (Math.random() * 2 - 1) * 80, H * 0.6, 0.4) }], life: 0.35, max: 0.35, w: 4, col: "#ff6b6b" });
          const fl = area.querySelector(".plFlash"); if (fl) { fl.className = "plFlash on2"; void fl.offsetWidth; } }, at));
        fallLater(() => { fallFloat(area, `⚠ ${BOSS_NAME[o.boss]} 등장!`, "boss"); }, 900);
        fallLater(() => { area.classList.remove("plShake", "plShake2"); void area.offsetWidth; area.classList.add("plShake2"); buzz([400]);
          if (!reduceFx) { for (let i = 0; i < 4; i++) FX.rings.push({ x: cx, y: cy, r: 20, vr: 200 + 110 * i, w: 8 - i, life: 1, max: 1, col: i % 2 ? "#ffd700" : "#ff3b3b" }); fxBurst(cx, cy, 4, 1.4, ["#ff3b3b", "#ff9d3b", "#ffd700", "#ffffff"]); } }, 1580);
      } else {
        if (F.fi || !GOS) sfx("spawn", o.stage); buzz(40);   // 첫 몬스터는 시작 효과음이 대신함
        if (!reduceFx) { for (let i = 0; i < 3; i++) FX.rings.push({ x: cx, y: cy, r: 70 + 20 * i, vr: -130 - 30 * i, w: 3, life: 0.5, max: 0.5, col: ["#b46bff", "#4fc3ff", "#ffffff"][i] });
          fallLater(() => fxBurst(cx, cy, 2, 0.6, ["#b46bff", "#4fc3ff", "#ffffff"]), 450); }
        const T = MOB_TR[o.tr]; if (T) { fallLater(() => fallFloat(area, `${foeIcon(o)} ${T.tag}`, "trait"), 350);   // 등장할 때마다 특성 한 줄
          if (fb) { fb.className = "plFb"; fb.textContent = `${o.n === 1 ? `${o.stage}스테이지 — 몬스터 3마리를 잡으면 보스가 나와요 · ` : ""}${foeName(o)}: ${T.tag}`; } }
      }
      fallLater(() => { if (tok !== F.tok || !box.isConnected) return; area.classList.remove("plDark");
        if (o.n === 1 || o.boss) { solDo(); if (o.boss) fallFloat(area, "🎵 ‘도’ 한 번 더!", "trait"); else solPop(area, o.stage); fallLater(() => { if (tok === F.tok && box.isConnected) fallWave(); }, o.boss ? 1300 : 2300); } else fallWave(); }, o.boss ? Math.round(bossMu(o.boss)[0].len * 1000) + 100 : 1500);   // 보스 음악이 끝난 뒤 쏨 — 볼 음을 가리지 않게
    };
    const solDo = () => { holdStop(); notesCut(); playSeq([F.key], 0.9, 0); F.doTill = Date.now() + 900; }, solK = () => ({ key: F.key, pool: solPool(F.dif | 0) }), solShow = () => (F.dif | 0) < SOL_SHOW;   // 기준 '도'
    // (12/20 사용자 '처음 시작때 도 들려줄 때 팝업') 스테이지 첫머리에 기준 '도'가 울리는 동안 가운데 큰 팝업 · 저절로 사라지고 화면을 막지 않음
    const solPop = (area, stage) => { area.querySelectorAll(".plDoPop").forEach((x) => x.remove()); const p = G.document.createElement("div"); p.className = "plDoPop"; p.setAttribute("role", "status");
      p.innerHTML = `<i aria-hidden="true">🔊</i><b>도</b><span>${stage > 1 ? "‘도’가 바뀌었어요" : "이 소리가 ‘도’예요"}</span><small>잘 기억해 주세요</small>`; area.appendChild(p); setTimeout(() => p.remove(), 2250); };
    const solTag = (b, m) => { if (!solShow()) return; const s = b.el.querySelector("span"), n = solName(m, F.key); if (s) { s.className = "plSol" + (n.length > 1 ? " s2" : ""); s.textContent = n.replace("높은 ", "높은\n"); } };   // 볼에 계명
    const fallWave = () => {   // 몬스터가 한 번 쏨(잔챙이 볼 1개 · 보스 2~3개를 간격 두고) — 쏘기 전 기 모으는 시늉(WIND초)
      const tok = ++F.tok, o = foeNow(); fallClr();
      const g_ = Math.min(1, F.fi / Math.max(1, F.foes.length - 1)), H_ = F.heard = F.heard || []; let W = fallVolley(F.rnd, o, g_, solK()), best = H_.lastIndexOf(W.base);
      for (let i = 0; best >= 0 && i < 60; i++) { const w = fallVolley(F.rnd, o, g_, solK()), k = H_.lastIndexOf(w.base); if (k < best) { W = w; best = k; } }   // 땅에 닿아 다시 쏠 때도 안 나온 음으로(다 나왔으면 가장 오래전 음)
      F.W = W; H_.push(...W.cums.map((c) => W.base + c));
      Object.assign(F, { v: 0, tv: 0, balls: [], launched: 0, windJ: 0, live: true, cdTill: 0, pick: false, pv: 0 }); pickSync();
      const sl = box.querySelector("#plFallS"), area = box.querySelector(".plFall"), tg = box.querySelector(".plTgt"); if (!sl || !area) return;
      sl.min = String(-W.range); sl.max = String(W.range); sl.value = "0"; setCtl(true); vsSync(); if (tg) tg.style.display = "none";
      fallHud(); fxStart();
      const raf = G.requestAnimationFrame ? (f) => G.requestAnimationFrame(f) : (f) => setTimeout(() => f(Date.now()), 16), at = (j) => WIND + j * W.gap;
      let wt = 0, last = null;   // 물결 시계 — 한 장면에 0.25초 넘게 못 그리면(앱을 내렸다 올림 등) 그만큼 멈춘 셈
      const step = (now) => {
        if (tok !== F.tok || !box.isConnected) { if (tok === F.tok) holdStop(); return; }
        const dt = last != null ? Math.min(0.25, Math.max(0, (now - last) / 1000)) : 0; last = now; wt += dt;
        if (F.windJ < W.cums.length && F.windJ === F.launched && wt >= at(F.windJ) - WIND) { F.windJ++; fallWind(); }
        while (F.launched < W.cums.length && wt >= at(F.launched)) { fallLaunch(W, F.launched); F.launched++; }
        if (!(F.fr = ((F.fr || 0) + 1) % 20) || !F.H) F.H = area.clientHeight || 220; const H = F.H;
        for (const b of F.balls) { if (b.done) continue;
          if (b.pull > 0) { const d = Math.min(b.pull, dt * 0.6); b.p += d; b.pull -= d; }   // 다시 듣기 벌칙: 0.2초 동안 우주선 쪽으로 훅 다가옴(1 넘는 셈은 아래에서 밀어내기와 합친 뒤 자름)
          if (b.kick > 0) { const d = Math.min(b.kick, dt * 2.2); b.p = Math.max(0, b.p - d); b.kick -= d; } else if (!(b.hold > Date.now())) b.p = Math.min(1, b.p + dt / b.sec);   // 밀려나는 동안은 위로 · 새 음 듣는 동안은 멈춤
          const dy = b.p * Math.max(40, H - G0 - SHIP - b.sz - b.top); b.el.style.transform = `translateY(${dy}px)`; b.y = b.top + dy + b.sz / 2; if (b.p >= 1) { fallLand(b); if (tok !== F.tok) return; } }
        if (F.launched >= W.cums.length && F.balls.every((b) => b.done)) return fallWaveEnd();
        raf(step);
      };
      raf(step);
    };
    const fallWind = () => { const fo = box.querySelector(".plFoe"); if (!fo) return; fo.classList.remove("fire", "wind", "hit", "spawn", "bossIn", "shoot"); void fo.offsetWidth; fo.classList.add("wind"); F.windTill = Date.now() + WIND * 1000; sfx("charge", foeNow().boss ? 1 : 0); };
    const fallLaunch = (W, j) => {   // 볼 하나 발사(몬스터가 앞으로 내지르는 동작)
      const area = box.querySelector(".plFall"), fo = box.querySelector(".plFoe"); if (!area) return;
      if (fo) { fo.classList.remove("wind", "fire"); void fo.offsetWidth; fo.classList.add("fire"); }
      const el = G.document.createElement("div"); el.className = "plNote" + (W.boss ? " bossBall" : W.tr ? " tr" + W.tr : ""); el.dataset.q = "fref"; el.setAttribute("role", "button"); el.setAttribute("aria-label", W.safe ? "떨어지는 음 다시 듣기" : "떨어지는 음 다시 듣기(볼이 가까워져요)");
      el.innerHTML = W.boss ? `<i class="plSpk"></i><i class="plOrb"></i><i class="plHp"></i><span>🔮</span><i class="plHit"></i>` : `<i class="plHp"></i><span>🎵</span><i class="plHit"></i>`; const nm = G.document.createElement("b"); nm.className = "plNm"; nm.textContent = ballName(foeNow(), j); el.appendChild(nm); el.setAttribute("aria-label", nm.textContent + " · " + el.getAttribute("aria-label"));   // 보스 볼: 금빛 가시 · 도는 고리(체력 고리 바깥)
      const sz = W.boss ? 84 : 56, H = F.H || area.clientHeight || 220, room = H - G0 - SHIP - sz, fb0 = fo ? fo.offsetTop + fo.offsetHeight + 2 : 44, top = Math.max(2, Math.min(fb0, Math.round(room * 0.3))); el.style.top = top + "px"; area.appendChild(el);   // (12/12 코덱스) 작은 화면에서도 바닥 위에서 시작
      const b = { y: top + sz / 2, sz, j, el, top, sec: W.sec, hp: W.ball || FALL_BALL, max: W.ball || FALL_BALL, done: false, p: 0, kick: 0, pull: 0, half: false, hold: 0 }; F.balls.push(b); ballHp(b);
      // (12/13 사용자 '다시듣기 버튼 삭제하고 볼을 터치하면 다시듣기') 볼이 움직이고 다른 손가락이 막대를 잡고 있어도 되게 닿는 순간(pointerdown) 바로 · 손가락 크기만큼 넓은 투명 테두리(.plHit)
      //  (12/13 코덱스) 공격 직후 새 음이 나오기 전엔 무시(b.newAt) · 막대 소리는 잠깐 멈춰 볼 음만 들리게(막대를 움직이면 다시 남)
      //  (12/13 사용자 '다시듣기를 하면 볼이 일정 거리만큼 가까워지는 패널티') 한 번에 떨어지는 길의 12%(PULL) · (안티그라비티) 벌칙만으로 바로 맞지는 않게 바닥 앞 95%까지 · 0.5초 안 겹친 터치는 한 번으로
      const tap = () => { const nw = Date.now(); if (b.done || !F.live || nw < (b.newAt || 0) || nw - (b.tapAt || 0) < 500) return; b.tapAt = nw; holdStop(); fallReplay(); buzz(40); const safe = W.safe, pl = safe ? 0 : Math.max(0, Math.min(PULL, 0.95 - (b.p + b.pull - b.kick))); if (safe) fallFloat(area, "👻 그대로예요", "pull safe", b.y - b.sz / 2 - 10); if (pl > 0) { b.pull += pl; fallFloat(area, "▼ 가까워졌어요", "pull", b.y - b.sz / 2 - 10); } el.classList.remove("tap"); void el.offsetWidth; el.classList.add("tap"); };
      el.tabIndex = 0; el.addEventListener("pointerdown", (e) => { if (e.button > 0) return; e.preventDefault(); tap(); });
      el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (!e.repeat) tap(); } });
      if (!reduceFx) { const cx = (FX.w || 300) / 2; FX.rings.push({ x: cx, y: top + sz / 2, r: 10, vr: 160, w: 4, life: 0.35, max: 0.35, col: W.boss ? "#d36bff" : "#ffb21c" }); }
      fallShoot(W.base + W.cums[j], b);
    };
    const ballHp = (b) => { const r = Math.max(0, b.hp) / (b.max || FALL_BALL); b.el.style.setProperty("--hp", String(Math.round(r * 100))); b.el.style.setProperty("--hc", hpCol(r)); egSync(b); };
    // (12/12 사용자 '슬라이더는 화면 절반 · 그 위는 에너지볼 체력 표시') 오른쪽 줄 위 = 지금 볼의 에너지 막대(보스는 절반 빨간 줄 = 화나는 자리)
    const egSync = (b) => { const eg = box.querySelector(".plEg"); if (!eg) return; const W = F.W, mx = b ? b.max || FALL_BALL : 0, hp = b ? Math.max(0, Math.round(b.hp)) : 0, o = F.foes && F.foes[F.fi];
      eg.style.setProperty("--e", mx ? (hp / mx).toFixed(3) : "0"); eg.classList.toggle("boss", !!(W && W.boss)); eg.classList.toggle("low", !!(b && mx && hp / mx <= 0.5));
      const ic = eg.querySelector(".plEgI"); if (ic && o) ic.textContent = foeIcon(o); const em = eg.querySelector("em"); if (em) em.innerHTML = b ? `${hp}<span>/${mx}</span>` : "—"; eg.setAttribute("aria-label", b ? `볼 에너지 ${hp} / ${mx}` : "볼 에너지"); };
    // (12/12 사용자 '좌우 슬라이드 때 적당 미세간격마다 도도독 진동') 막대가 10센트 칸을 넘을 때마다 톡 · 몬스터가 쏘는 동안은 쉼
    const TICK = 10, tick = (o, v) => { if (o.tv == null) o.tv = 0; if (Math.abs(v - o.tv) < TICK) return; o.tv = Math.round(v / TICK) * TICK; const nw = Date.now(); if (!(F.shootTill > nw) && !(nw - (o.bt || 0) < 90)) { o.bt = nw; buzz(40); } };   // (12/12 코덱스) 빨리 밀어도 톡톡 · (12/13 사용자 '슬라이드 움직일 때 진동 안 느껴져') 20ms → 40ms, 0.09초 간격
    // ⚡ 음파공격 번개: 우주선 앞머리 → 볼 · 정확할수록 굵고 갈래·줄기가 많고 오래감 · 놓치면 옆으로 빗나감
    const BOLT_C = ["#8a9bb0", "#ffe9a3", "#7dffb0", "#ffd700", "#ff6ff0"];
    const fallBolt = (area, b, lvl) => {
      if (!area || !b) return; sfx("zap", lvl);
      if (reduceFx) return; fxStart(); fxCv(); const W = FX.w || area.clientWidth || 300, H = FX.h || area.clientHeight || 220, ex = W / 2 + (lvl ? 0 : (Math.random() < 0.5 ? -1 : 1) * (70 + Math.random() * 40)), ey = b.y + (lvl ? b.sz / 2 - 4 : 0);
      const sy = H - G0 - SHIP + 6; shipFx("fire");   // 번개는 내 우주선 앞머리에서 · 볼 아래쪽에 먼저 닿음
      const paths = [{ p: fxBoltPath(W / 2, sy, ex, ey, 0.32) }];
      for (let k = 0; k < (lvl >= 4 ? 2 : lvl >= 3 ? 1 : 0); k++) paths.push({ p: fxBoltPath(W / 2, sy, ex, ey, 0.4 + 0.1 * k) });   // 완벽·반격 = 여러 줄기
      for (let k = 0; k < [0, 1, 2, 4, 6][lvl]; k++) { const main = paths[0].p, st = main[4 + Math.floor(Math.random() * (main.length - 8))], a = -Math.PI / 2 + (Math.random() * 2 - 1) * 1.1, L = 30 + Math.random() * 60; paths.push({ br: 1, p: fxBoltPath(st[0], st[1], st[0] + Math.cos(a) * L, st[1] + Math.sin(a) * L, 0.4) }); }
      // (12/12 사용자 '우주선 공격 이펙트가 하나도 없다') 빗나가도 확실히 보이게: 굵기·지속 시간을 늘리고, 발사 고리와 끝점 불꽃을 항상 그림
      const shp = F.ship || "a", bc = (SHIP_BOLT[shp] || BOLT_C)[lvl];
      FX.bolts.push({ paths: shp === "b" ? paths.filter((x) => !x.br) : paths, life: 0.5 + 0.08 * lvl + (shp === "b" ? 0.15 : 0), max: 0.5 + 0.08 * lvl + (shp === "b" ? 0.15 : 0), w: (3.2 + lvl * 1.4) * (shp === "b" ? 2 : 1), col: bc });
      if (shp === "b" && lvl) for (let i = 0; i < 3; i++) FX.rings.push({ x: ex, y: ey, r: 16 + 10 * i, vr: 150 + 60 * i, w: 6 - i, life: 0.55, max: 0.55, col: i ? "#b46bff" : "#ffd700" });   // B: 보라 공명 고리
      if (shp === "c") for (let i = 0; i < 3; i++) FX.rings.push({ x: W / 2, y: sy - 30 - 40 * i, r: 18, vr: 90, w: 4 - i, life: 0.45, max: 0.45, col: "#7dffb0" });   // C: 민트 음파 고리
      FX.rings.push({ x: W / 2, y: sy, r: 8, vr: 220 + 70 * lvl, w: 5, life: 0.4, max: 0.4, col: bc }); FX.rings.push({ x: W / 2, y: sy, r: 4, vr: 120 + 40 * lvl, w: 3, life: 0.3, max: 0.3, col: "#ffffff" });
      if (!lvl) fxBurst(ex, ey, 1, 0.8, [bc, "#ffffff"]);
      for (let i = 0; i < 8 + 5 * lvl; i++) { const a = -Math.PI / 2 + (Math.random() * 2 - 1) * 1.2, sp = 100 + Math.random() * 160; pAdd({ t: "s", x: W / 2, y: sy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 300, dr: 0.95, life: 0.35, max: 0.35, s: 1.5, col: bc }); }
    };
    // 볼이 밀리는 동안 볼 위쪽 → 몬스터로 전기(정확할수록 굵고 갈래 많음) · 밀림이 끝날 무렵 몬스터가 찌릿(피해 없음 — 볼이 다가온다는 신호)
    const fallZap = (b, lvl) => {
      const tok = F.tok;
      setTimeout(() => { if (tok !== F.tok || b.done || !box.isConnected || reduceFx) return; fxStart(); const W = FX.w || 300, fy = (F.foeY || 30) + 12, top = b.y - b.sz / 2 - 4, n = lvl >= 3 ? 3 : lvl >= 2 ? 2 : 1, paths = [];
        for (let i = 0; i < n; i++) paths.push({ br: i ? 1 : 0, p: fxBoltPath(W / 2 + (i ? (i % 2 ? -1 : 1) * 8 : 0), top, W / 2, fy, 0.3 + 0.1 * i) });
        FX.bolts.push({ paths, life: 0.3, max: 0.3, w: 0.8 + lvl * 0.6, col: BOLT_C[lvl] }); }, 150);
      setTimeout(() => { if (tok !== F.tok || b.done || !box.isConnected) return; const fo = box.querySelector(".plFoe"); sfx("foeHit"); buzz(lvl >= 3 ? [20, 30, 20] : 15);
        if (fo) { fo.classList.remove("zap", "hit", "fire", "wind", "shoot"); void fo.offsetWidth; fo.classList.add("zap"); }
        fxBurst((FX.w || 300) / 2, (F.foeY || 30) + 10, Math.max(1, lvl - 1), 0.4); }, 420);
    };
    // (12/13 사용자 '일반 몬스터 볼도 제시음은 한 번') 모든 볼 = 긴 음 한 번 + 지글 한 번 + 진동 한 번 · 소리 자체엔 잡음을 넣지 않음(음 높이를 들어야 하니까)
    const fallPulse = (el) => { el.classList.remove("zp"); void el.offsetWidth; el.classList.add("zp"); };
    const fallShoot = (midi, b) => {
      const tok = F.tok, el = b.el; solTag(b, midi); el.classList.add("chg"); notesCut(); playSeq([midi], 0.9, 0); F.doTill = 0; F.ballTill = Date.now() + 950; sfx("bossShot"); buzz(130); F.shootTill = Date.now() + 150;
      fallLater(() => { if (tok === F.tok && !b.done) fallPulse(el); }, 60); fallLater(() => { if (tok === F.tok && !b.done) el.classList.remove("chg", "zp"); }, 1000);
    };
    const fallReplay = () => {   // 다시 듣기: 잔챙이 = 그 음 · 보스 = 볼 음을 차례로(음 간격)
      const W = fallW(); if (!W) return;
      notesCut();   // (12/12 코덱스) 연달아 눌러도 겹치지 않게
      if (W.boss) { playSeq(W.cums.map((c) => W.base + c), 0.6, 0.15); return; }
      const b = F.live && fallFront(); if (b) { fallClr(); fallShoot(W.base + W.cums[b.j], b); } else playSeq([W.base], 0.9, 0);
    };
    // (12/12 사용자 '화면 이펙트가 너무 단순') 판 뒤 캔버스 입자: 흐르는 별 · 공 꼬리(혜성) · 충전 불꽃 · 갈래 번개 · 불꽃 폭발 · 충격파 고리
    const FX = { parts: [], rings: [], bolts: [], stars: [], raf: 0, last: 0 };
    // (12/12 사용자 '우주선 공격 이펙트가 하나도 없다') 폰의 '애니메이션 줄이기'(절전 모드 등)가 켜져 있으면 번개·입자가 전부 꺼졌음 → 게임 효과는 항상 켜고, 화면 번쩍임·흔들림만 CSS로 끔
    const reduceFx = false;
    const fxRaf = G.requestAnimationFrame ? (f) => G.requestAnimationFrame(f) : (f) => setTimeout(() => f(Date.now()), 16);
    const fxCv = () => { const area = box.querySelector(".plFall"); if (!area) return null; let cv = area.querySelector("canvas.plCv"); if (!cv) { cv = G.document.createElement("canvas"); cv.className = "plCv"; area.insertBefore(cv, area.firstChild); }
      FX.n = ((FX.n || 0) + 1) % 20; if (FX.n !== 1 && FX.w && cv.width) return cv;   // 크기는 20장면마다 한 번만 잼
      const dpr = Math.min(2, G.devicePixelRatio || 1), w = area.clientWidth || 300, h = area.clientHeight || 220; if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      FX.w = w; FX.h = h; FX.dpr = dpr; return cv; };
    const fxStart = () => { if (FX.raf || reduceFx) return; FX.last = 0; const loop = (now) => { FX.raf = 0; if (!box.isConnected || !box.querySelector(".plFall")) { FX.parts.length = FX.rings.length = FX.bolts.length = 0; return; } fxDraw(now); FX.raf = fxRaf(loop); }; FX.raf = fxRaf(loop); };
    const P_MAX = 700, pAdd = (o) => { if (FX.parts.length < P_MAX) FX.parts.push(o); };
    const fxDraw = (now) => {
      const cv = fxCv(); if (!cv) return; const c = cv.getContext("2d"); if (!c) return; const dt = FX.last ? Math.min(0.05, (now - FX.last) / 1000) : 0.016; FX.last = now;
      const W = FX.w, H = FX.h, boss = !!(fallW() && fallW().boss && F.live); c.setTransform(FX.dpr, 0, 0, FX.dpr, 0, 0); c.clearRect(0, 0, W, H);
      if (FX.stars.length < 46) for (let i = FX.stars.length; i < 46; i++) FX.stars.push({ x: Math.random() * W, y: Math.random() * H, z: Math.random(), tw: Math.random() * 6 });
      c.globalCompositeOperation = "source-over";
      for (const st of FX.stars) { st.y += (10 + st.z * 40) * (boss ? 2.6 : 1) * dt; st.tw += dt * 3; if (st.y > H) { st.y = -2; st.x = Math.random() * W; } c.globalAlpha = 0.25 + 0.5 * st.z * (0.6 + 0.4 * Math.sin(st.tw)); c.fillStyle = boss ? "#ffb3b3" : "#cfe3ff"; c.fillRect(st.x, st.y, 1 + st.z * 1.6, 1 + st.z * 1.6); }
      c.globalCompositeOperation = "lighter";
      if (F.windTill > Date.now() && F.foeY) for (let i = 0; i < 4; i++) { const a = Math.random() * Math.PI * 2, r = 40 + Math.random() * 40, sp = 220; pAdd({ t: "s", x: W / 2 + Math.cos(a) * r, y: F.foeY + Math.sin(a) * r, vx: -Math.cos(a) * sp, vy: -Math.sin(a) * sp, g: 0, dr: 1, life: r / sp, max: r / sp, s: 2, col: (fallW() && fallW().boss) ? "#ff6b6b" : "#ffe9a3" }); }   // 기 모으기: 몬스터로 빨려드는 빛
      for (const b of F.balls || []) { if (b.done || b.y == null) continue; const x = W / 2, y = b.y, bc = b.el.classList.contains("bossBall") ? ["#d36bff", "#ff6bf0"] : ["#ffb21c", "#ff7a00"];
        for (let i = 0; i < 2; i++) pAdd({ t: "g", x: x + (Math.random() * 2 - 1) * 10, y: y - 14 + Math.random() * 8, vx: (Math.random() * 2 - 1) * 12, vy: -30 - Math.random() * 30, g: 0, dr: 1, life: 0.55, max: 0.55, s: 6 + Math.random() * 7, col: bc[i] });
        if (b.el.classList.contains("chg")) for (let i = 0; i < 3; i++) { const a = Math.random() * Math.PI * 2, sp = 140 + Math.random() * 140; pAdd({ t: "s", x: x + Math.cos(a) * 26, y: y + Math.sin(a) * 26, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 0, dr: 0.9, life: 0.14, max: 0.14, s: 1.6, col: Math.random() < 0.5 ? "#bfe6ff" : "#fff6c2" }); } }
      for (let i = FX.parts.length - 1; i >= 0; i--) { const q = FX.parts[i]; q.life -= dt; if (q.life <= 0) { FX.parts.splice(i, 1); continue; } q.vy += q.g * dt; q.vx *= Math.pow(q.dr, dt * 60); q.vy *= Math.pow(q.dr, dt * 60); q.x += q.vx * dt; q.y += q.vy * dt;
        const k = q.life / q.max; c.globalAlpha = Math.min(1, k * 1.4);
        if (q.t === "s") { c.strokeStyle = q.col; c.lineWidth = q.s; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x - q.vx * 0.035, q.y - q.vy * 0.035); c.stroke(); }
        else { const r = q.s * (q.t === "c" ? (1.6 - k) : (0.4 + 0.6 * k)); c.fillStyle = q.col; c.globalAlpha *= 0.28; c.beginPath(); c.arc(q.x, q.y, r * 2.2, 0, 7); c.fill(); c.globalAlpha = Math.min(1, k * 1.4) * 0.85; c.beginPath(); c.arc(q.x, q.y, r * 0.9, 0, 7); c.fill(); } }
      for (let i = FX.rings.length - 1; i >= 0; i--) { const g = FX.rings[i]; g.life -= dt; if (g.life <= 0) { FX.rings.splice(i, 1); continue; } const k = g.life / g.max; g.r += g.vr * dt; c.globalAlpha = k; c.strokeStyle = g.col; c.lineWidth = g.w * k + 1; c.beginPath(); c.arc(g.x, g.y, g.r, 0, 7); c.stroke(); c.globalAlpha = k * 0.3; c.lineWidth = g.w * 3 * k; c.stroke(); }
      for (let i = FX.bolts.length - 1; i >= 0; i--) { const bo = FX.bolts[i]; bo.life -= dt; if (bo.life <= 0) { FX.bolts.splice(i, 1); continue; } const fl = Math.random() < 0.25 ? 0.35 : 1, k = bo.life / bo.max;
        for (const path of bo.paths) { [[bo.w * 5, 0.18], [bo.w * 2.2, 0.5], [bo.w, 1]].forEach(([lw, al], li) => { c.globalAlpha = al * fl * Math.min(1, k * 2) * (path.br ? 0.6 : 1); c.strokeStyle = li === 2 ? "#ffffff" : bo.col; c.lineWidth = lw * (path.br ? 0.5 : 1); c.beginPath(); path.p.forEach(([x, y], j) => j ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); }); } }
      c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
    };
    const FX_COL = [["#9aa8b8", "#5d6b7a"], ["#ffe9a3", "#ffffff", "#ffd36b"], ["#7dffb0", "#2ecc71", "#ffffff"], ["#ffd700", "#fff3b0", "#ffae00", "#ffffff"], ["#ff4fd8", "#9b5cff", "#ffd700", "#ffffff", "#4fc3ff"]];
    const fxBurst = (x, y, lvl, mul, colO) => {   // 불꽃 폭발: 점수가 높을수록 많고 빠르고 색이 많음
      if (reduceFx) return; fxStart(); const col = colO || FX_COL[lvl], n = Math.round([12, 22, 46, 84, 130][lvl] * (mul || 1)), sp0 = 90 + 70 * lvl;
      if (!lvl) { for (let i = 0; i < 14; i++) pAdd({ t: "g", x, y, vx: (Math.random() * 2 - 1) * 50, vy: -20 - Math.random() * 50, g: -10, dr: 0.96, life: 0.9, max: 0.9, s: 8 + Math.random() * 10, col: col[i % 2] }); return; }
      pAdd({ t: "c", x, y, vx: 0, vy: 0, g: 0, dr: 1, life: 0.28, max: 0.28, s: 26 + 14 * lvl, col: col[0] });
      for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, sp = sp0 * (0.3 + Math.random() * (1 + 0.5 * lvl)); pAdd({ t: Math.random() < 0.7 ? "s" : "g", x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, g: 260, dr: 0.94, life: 0.5 + Math.random() * (0.4 + 0.15 * lvl), max: 1.2, s: Math.random() < 0.7 ? 1.5 + Math.random() * 1.5 : 2 + Math.random() * 3, col: col[i % col.length] }); }
      for (let i = 0; i < Math.max(0, lvl - 1); i++) FX.rings.push({ x, y, r: 10 + i * 6, vr: 260 + 90 * i, w: 5 - i, life: 0.55 + 0.1 * i, max: 0.55 + 0.1 * i, col: col[i % col.length] });
    };
    const fxBoltPath = (x0, y0, x1, y1, rough) => { let pts = [[x0, y0], [x1, y1]]; for (let d = 0; d < 5; d++) { const np = [pts[0]]; for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], len = Math.hypot(bx - ax, by - ay); np.push([(ax + bx) / 2 + (Math.random() * 2 - 1) * len * rough, (ay + by) / 2 + (Math.random() * 2 - 1) * len * rough * 0.3], pts[i]); } pts = np; } return pts; };
    const fallFloat = (area, txt, cls, y, sub) => { const f = G.document.createElement("div"); f.className = "plFloat " + (cls || ""); f.textContent = txt;
      if (sub) { const sm = G.document.createElement("small"); sm.className = "plDv " + sub.c; sm.textContent = sub.t; f.appendChild(sm); }
      if (y != null) f.style.top = Math.max(10, y - 20) + "px"; area.appendChild(f); setTimeout(() => f.remove(), cls === "trait" ? 1900 : sub ? 1700 : 1200); };
    // (12/12 사용자 '맞췄을 때 효과 이펙트는 화려하게') 단계별: 번쩍임·불꽃 폭발·흔들림·떠오르는 글·효과음·진동
    const shakeBy = (el, amp, ms) => { if (!el || !amp || !el.animate || (G.matchMedia && G.matchMedia("(prefers-reduced-motion: reduce)").matches)) return; const k = [{ transform: "none" }]; for (let i = 1, n = Math.round(ms / 45); i < n; i++) { const a = amp * (1 - i / n), s = i % 2 ? -1 : 1; k.push({ transform: `translate(${(s * a).toFixed(1)}px,${(-s * a * 0.6).toFixed(1)}px) rotate(${(s * a * 0.07).toFixed(2)}deg)` }); } k.push({ transform: "none" }); el.animate(k, { duration: ms }); };
    // (12/14 사용자 '볼 왼쪽엔 피치 차이, 오른쪽엔 등급') 맞힌 자리에 잠깐 크게 — 깨진 볼이면 그 자리에 남음
    const gradeShow = (area, b, rank, diff, add, weak) => {
      const old = area.querySelector(".plGd"); if (old) old.remove(); const W = area.clientWidth || 300, H = area.clientHeight || 300, r = b.sz / 2 + 14, room = W / 2 - r - 8, e = Math.abs(diff), g = G.document.createElement("div");
      g.className = "plGd g" + rank; g.style.cssText = `top:${Math.min(H - 44, Math.max(44, b.y))}px;--r:${r}px;--z:${[0.8, 1.2, 1.6, 2.1, 2.8][rank]}`;
      g.innerHTML = `<div class="l ${e < 5 ? "ok" : diff > 0 ? "hi" : "lo"}">${e < 5 ? `딱!<small>${Math.round(e) ? "거의 같아요" : "음 차이 없음"}</small>` : `${diff > 0 ? "▲" : "▼"} ${semi(e).replace("약 ", "")}<small>${diff > 0 ? "높았어요" : "낮았어요"}</small>`}</div><div class="r" style="font-size:${[30, 32, 36, 42, 46][rank]}px"><b>${GRADES[rank]}</b>${add ? `<small>+${add}점</small>` : ""}${weak ? `<small>피해 없음<br>${weak} 안에<br>맞춰요</small>` : ""}</div>`;
      area.appendChild(g); for (const c of g.children) { const w = c.offsetWidth; if (w > room) { c.style.fontSize = parseFloat(G.getComputedStyle(c).fontSize) * room / w + "px"; if (c.className === "r") c.firstElementChild.style.scale = "1 " + Math.min(1.7, w / room).toFixed(2); } }   // 좁은 폰에서 잘리지 않게(줄인 만큼 세로로 키움)
      const top = () => { if (!g.isConnected) return; if (!b.done) g.style.top = Math.min(H - 44, Math.max(44, b.y)) + "px"; fxRaf(top); }; top();   // 밀려나는 볼을 따라감
      setTimeout(() => g.remove(), 1700);
    };
    const fallFx = (lvl, area, b, add, rank, diff, weak) => {
      if (!area) return;
      const fl = area.querySelector(".plFlash"); if (fl) { fl.className = "plFlash on" + lvl; void fl.offsetWidth; }
      const x = (FX.w || area.clientWidth || 300) / 2, y = b.y; fxBurst(x, y, lvl);
      if (reduceFx && lvl >= 2) { const r = G.document.createElement("div"); r.className = "plRing"; r.style.top = y + "px"; area.appendChild(r); setTimeout(() => r.remove(), 1100); }
      shakeBy(lvl >= 3 ? box : area, [0, 2, 5, 9, 15][lvl], [0, 180, 260, 380, 560][lvl]);   // GREAT부터는 화면 전체가 흔들림
      if (lvl >= 4) setTimeout(() => { if (area.isConnected) { fxBurst(x - 60, y - 20, 3, 0.7); fxBurst(x + 60, y + 10, 4, 0.6); } }, 110);
      gradeShow(area, b, rank, diff, add, weak);
      if (lvl) sfx("hit", lvl); sfx(["miss", "good", "great", "perfect", "counter"][lvl]); if (lvl === 4) sfx("perfect");
      buzz([[40], [50], [70, 30, 70], [110, 30, 160], [70, 25, 140, 25, 340]][lvl]);
    };
    const showTgt = (W, j) => { const tg = box.querySelector(".plTgt"); if (!tg || !W || !difD().tgt) return; const pc = (W.cums[j] * 100 - W.off + W.range) / (2 * W.range); tg.style.top = `calc(14px + (100% - 28px) * ${1 - pc})`; tg.style.display = "block"; };   // 정답 자리 잠깐(세로 막대 옆)
    // (12/12 사용자 '슬라이더 안 움직이고 그냥 쏴도 클리어가 되지 않게 공격음 선택이 되어야') 막대를 움직여 음을 골라야 쏠 수 있음 — 쏘고 나면 다시 골라야 함
    const pickSync = () => { const wb = box.querySelector(".plWave"); if (wb) wb.classList.toggle("need", !!F.live && !F.pick); };
    const fallAtk = () => {   // ⚡ 음파공격
      if (!F.live || Date.now() < (F.cdTill || 0)) return; const b = fallFront(); if (!b) return;   // 볼이 아직 안 나왔으면 무시
      if (!F.pick) { const fb = box.querySelector(".plFb"); if (fb) { fb.className = "plFb"; fb.textContent = "🎚 먼저 막대를 움직여 공격할 음을 골라요"; } buzz([20]); return; }
      F.pick = false; F.pv = F.v; pickSync();
      const SH = SHIPS[F.ship] || SHIPS.a, cd = Math.max(FALL_CD, SH.cd); F.cdTill = Date.now() + cd; const wb = box.querySelector(".plWave");
      if (wb) { wb.classList.add("cd"); if (SH.cd) { wb.style.setProperty("--chg", cd + "ms"); wb.classList.remove("chg"); void wb.offsetWidth; wb.classList.add("chg"); }
        const tk = F.tok; setTimeout(() => { if (Date.now() >= (F.cdTill || 0) - 30) { wb.classList.remove("cd", "chg"); if (SH.cd && tk === F.tok && F.live && F.pick) { buzz(25); wb.classList.remove("ready"); void wb.offsetWidth; wb.classList.add("ready"); sfx("good"); } } }, cd); }   // B: 금빛 게이지가 다 차면 반짝+띵   // 연타 막기 · (12/12 코덱스) 새 음 잠금이 더 길면 그때까지 어둡게
      const W = F.W, diff = W.off + F.v - W.cums[b.j] * 100, err = Math.round(Math.abs(diff)), [k] = fallJudge(err), good = k === "perfect" || k === "great", cOk = err <= FALL_COUNTER;
      const D = difD(), cut = D.cut != null && err > D.cut;   // 전설부터: 정해진 오차 밖이면 볼이 안 깎이고 음도 그대로('아깝다'는 점수만 조금)
      F.lastE = { err, diff };
      const dmg = cut ? 0 : Math.round(fallDmg(err) * SH.mul), knock = cut ? 0 : fallKnock(err), area = box.querySelector(".plFall"), el = b.el;
      F.combo = good ? F.combo + 1 : 0; F.best = Math.max(F.best, F.combo);
      const add = fallPoints(err, F.combo); F.total += add; F.res.push({ err, k, c: cOk, d: diff, tr: W.tr || 0 });
      const rank = fallRank(err), lvl = cut ? Math.min(1, rank) : rank;   // 등급 글자는 정확도 그대로 · 볼이 안 깎이는 단계(전설~)에선 효과만 약하게
      b.hp = Math.max(0, b.hp - dmg); const broke = dmg > 0 && b.hp <= 0;
      if (dmg && !solShow() && area) fallFloat(area, solName(W.base + W.cums[b.j], F.key) + "!", "sol", b.y);   // 가린 단계: 맞힌 뒤에 계명을 알려 줌
      fallBolt(area, b, lvl);
      if (SH.heal && k === "perfect" && F.me < FALL_ME) { const hv = Math.min(SH.heal, FALL_ME - F.me); F.me += hv; barHit(".plBar.me"); setTimeout(() => { if (area) fallFloat(area, "💚+" + hv, "heal", (F.H || area.clientHeight || 300) - 90); }, 200); }   // C: 완벽마다 회복
      if (SH.miss && !dmg) { F.me = Math.max(0, F.me - SH.miss); barHit(".plBar.me"); shipFx("hurt"); if (area) fallFloat(area, "−" + SH.miss, "hurt"); fallHud(); if (F.me <= 0) { meOut(); return; } }   // B: 빗나가면 반동 피해
      fallFx(lvl, area, b, add, rank, diff, cut && rank ? semi(D.cut).replace("약 ", "") : "");
      const fb = box.querySelector(".plFb"); fb.className = "plFb" + (good ? " ok" : "");
      const solHit = dmg ? solName(W.base + W.cums[b.j], F.key) + " · " : "";   // 새 음으로 바뀌기 전에
      fb.textContent = `${solHit}${GRADES[rank]} · ${semi(err)}${err >= 5 && k !== "perfect" ? (diff > 0 ? " 높았어요" : " 낮았어요") : ""}${dmg ? ` · 볼 에너지 −${dmg}` : ""}${add ? ` · +${add}점` : ""}`;
      if (!broke) { if (knock) b.kick += knock; ballHp(b); el.classList.remove("hurt"); void el.offsetWidth; el.classList.add("hurt"); if (dmg) fallZap(b, lvl);
        if (cut) { fb.textContent += ` · ${D.name}${D.name === "신화" ? "는" : "은"} ${semi(D.cut).replace("약 ", "")} 안이어야 깎여요`; fallHud(); return; }
        if (!dmg) { fb.textContent += " · 음은 그대로예요 — 막대를 다시 맞춰요"; fallHud(); return; }   // 빗나가면 새 음을 내지 않음(연타로 음이 우연히 막대에 오는 것 막기)
        fallNext(W, b); fb.textContent += " · 🎵 새 음!"; fallHud(); return; }
      fallCrush(b);
    };
    const fallNext = (W, b) => {   // 공격 뒤: 볼이 새 음을 냄(같은 자리 연타 막기) · 보스 볼은 절반 이하가 되는 순간 붉게 바뀜
      const o = foeNow(), c0 = W.cums[b.j], nc = fallFresh(F.rnd, c0, o.iv, F.heard.map((m) => m - W.base), (c) => Math.abs(c * 100 - W.off) + 120 <= 900 && solPool(F.dif | 0).includes(W.base + c - F.key), 12), rage = W.boss && !b.half && b.hp <= b.max / 2; if (rage) b.half = true;
      F.heard.push(W.base + nc); W.cums[b.j] = nc; W.range = Math.min(900, Math.max(W.range, Math.ceil((Math.abs(nc * 100 - W.off) + 120) / 50) * 50));
      const sl = box.querySelector("#plFallS"); if (sl) { sl.min = String(-W.range); sl.max = String(W.range); } vsSync();
      b.newAt = Date.now() + 450; b.hold = Date.now() + NEXT_MS; F.cdTill = Math.max(F.cdTill || 0, b.hold); const wb = box.querySelector(".plWave"); if (wb) { wb.classList.add("cd"); setTimeout(() => { if (Date.now() >= (F.cdTill || 0) - 30) wb.classList.remove("cd"); }, NEXT_MS); }
      if (rage) { b.el.classList.add("rage"); buzz([80, 60, 80]); const area = box.querySelector(".plFall"); }
      const tok = F.tok; setTimeout(() => { if (tok === F.tok && !b.done) fallShoot(W.base + nc, b); }, 450);
    };
    const fallCrush = (b) => {   // 마지막 한 방: 볼이 금 가며 달아오름(0.1초) → 몬스터에게 돌진 → 압살(몬스터 납작·폭발·흔들림·긴 진동)
      const o = foeNow(), area = box.querySelector(".plFall"), fo = box.querySelector(".plFoe"), el = b.el;
      b.done = true; ballHp(b); showTgt(F.W, b.j);
      F.live = false; F.tok++; const tok = F.tok; fallClr(); holdStop(); notesCut(); setCtl(false);
      const bonus = o.boss ? 200 * o.boss : 50; F.total += bonus; F.kills++; fallHud();
      el.classList.remove("chg", "zp", "hurt", "rage"); el.classList.add("crack"); const ok = () => tok === F.tok && box.isConnected && area;
      if (!reduceFx) { fxStart(); const W = FX.w || 300, fy = (F.foeY || 30) + 12, top = b.y - b.sz / 2 - 4; FX.bolts.push({ paths: [0, 1, 2].map((i) => ({ br: i ? 1 : 0, p: fxBoltPath(W / 2 + (i ? (i % 2 ? -1 : 1) * 8 : 0), top, W / 2, fy, 0.3 + 0.1 * i) })), life: 0.35, max: 0.35, w: 3, col: "#ffd700" }); }   // (12/12 코덱스) 한 방에 깨도 전기는 흐름
      const rush = o.boss ? 0.4 : 0.25, last = !!o.boss && F.fi + 1 >= F.foes.length; if (last) dueEnd = () => fallEnd(true);
      setTimeout(() => { if (!ok()) return; sfx("rush", o.boss ? 1 : 0); const dy = (F.foeY || 30) - b.top - b.sz / 2 + (o.boss ? 12 : 6);
        el.style.transition = `transform ${rush}s cubic-bezier(.6,0,.9,.5)`; el.style.transform = `translateY(${dy}px)`; el.classList.add("rush"); }, 100);
      setTimeout(() => { if (!ok()) return; el.remove();
        if (fo) fo.className = "plFoe" + (o.boss ? " boss" : "") + " crush";
        const cx = (FX.w || 300) / 2, cy = F.foeY || 30, fl = area.querySelector(".plFlash"); if (fl) { fl.className = "plFlash on4"; void fl.offsetWidth; }
        if (o.boss) { const gd = area.querySelector(".plGd"); if (gd) gd.remove(); shakeBy(box, 20, 750); } else { area.classList.remove("plShake", "plShake2"); void area.offsetWidth; area.classList.add("plShake2"); fallFloat(area, `+${bonus}`, "t3", cy + 40); }
        if (o.boss) { sfx("bossKill", F.fi + 1 >= F.foes.length ? 1 : 0); buzz(last ? [60, 40, 60, 40, 500, 120, 100, 60, 100, 60, 100, 60, 350, 900, 120, 60, 120, 60, 120, 60, 700] : [60, 40, 60, 40, 450, 120, 100, 60, 100, 60, 100, 60, 400]);
          const ar = area.getBoundingClientRect(); clearShow({ all: last, stage: o.stage, title: last ? `${difD().name} 난이도 완전 정복` : `STAGE ${o.stage}`, sub: `+${bonus}점`, x: ar.left + cx, y: ar.top + cy, alive: () => box.isConnected && (tok === F.tok || (last && box.classList.contains("plEnd"))) });
          const sh = box.querySelector(".plShip"); if (sh && sh.animate) sh.animate([{ translate: "0 0", rotate: "0deg" }, { translate: "0 14px", rotate: "0deg", offset: 0.12 }, { translate: "0 -130px", rotate: "360deg", offset: 0.5 }, { translate: "0 -130px", rotate: "720deg", offset: 0.7 }, { translate: "0 0", rotate: "720deg" }], { duration: 1900, easing: "ease-in-out" });   // 우주선도 빙글 돌며 축하
          if (!reduceFx) { fxBurst(cx, cy, 4, 2.2); setTimeout(() => fxBurst(cx + 40, cy + 30, 3, 1.2), 250); setTimeout(() => fxBurst(cx - 40, cy + 20, 4, 1.2), 450); for (let i = 0; i < 5; i++) FX.rings.push({ x: cx, y: cy, r: 10, vr: 200 + 90 * i, w: 7 - i, life: 1, max: 1, col: FX_COL[4][i] }); }
          const fb = box.querySelector(".plFb"); if (fb) { fb.className = "plFb ok"; fb.textContent = `${o.stage}스테이지 클리어!`; }
          const hv = Math.round(STAGE_HEAL * difD().heal);   // 어려움 절반 · 전설부터 없음
          if (F.fi + 1 < F.foes.length && hv) setTimeout(() => { if (tok !== F.tok || !box.isConnected) return; F.me = Math.min(FALL_ME, F.me + hv); fallHud(); barHit(".plBar.me"); fallFloat(area, `💚 체력 +${hv}`, "heal"); sfx("heal"); buzz([30, 60, 30]); }, 1650);   // (12/13 코덱스) 클리어 음악의 마지막 으뜸화음에 맞춤
        } else { sfx("kill"); buzz([30, 30, 260]); if (!reduceFx) { fxBurst(cx, cy, 3, 1.3); FX.rings.push({ x: cx, y: cy, r: 10, vr: 260, w: 5, life: 0.6, max: 0.6, col: "#ffd700" }); } }
      }, Math.round((0.1 + rush) * 1000) + 20);
      setTimeout(() => { if (tok !== F.tok || !box.isConnected) return; F.fi++; if (F.fi >= F.foes.length) fallEnd(true); else fallFoeIn(); }, last ? 6200 : o.boss ? 4000 : 1700);
    };
    const fallLand = (b) => {   // 볼이 땅에 닿음 → 남은 볼 에너지만큼 내 체력 깎임 → 같은 몬스터가 다시 쏨
      b.done = true; egSync(null);   // (12/12 코덱스) 바닥에 닿으면 에너지 막대 비움
      const dmg = b.hp, area = box.querySelector(".plFall"), el = b.el;
      F.me = Math.max(0, F.me - dmg); F.combo = 0; showTgt(F.W, b.j);
      el.className = "plNote " + (b.sz > 56 ? "bossBall " : "") + "hitM"; el.textContent = "💥"; setTimeout(() => el.remove(), 600);
      if (area) { const fl = area.querySelector(".plFlash"); if (fl) { fl.className = "plFlash hurt"; void fl.offsetWidth; } area.classList.remove("plShake", "plShake2"); void area.offsetWidth; area.classList.add("plShake");
        fxBurst((FX.w || 300) / 2, b.y, 3, 0.8, ["#ff3b3b", "#ff9d3b", "#ffd166"]); fallFloat(area, `−${dmg}`, "hurt"); if (!solShow()) fallFloat(area, solName(F.W.base + F.W.cums[b.j], F.key).replace(/^.+$/, (x) => x + (/솔$/.test(x) ? "이었어요" : "였어요")), "trait"); }   // 가린 단계: 못 맞혀도 무슨 음이었는지
      sfx("hurt"); buzz([90, 40, 180]); barHit(".plBar.me"); shipFx("hurt");
      const fb = box.querySelector(".plFb"); if (fb) { fb.className = "plFb"; fb.textContent = `💥 볼에 맞았어요 · 내 체력 −${dmg}${difD().tgt ? " · 🎯가 정답 자리였어요" : ""}`; }
      fallHud();
      if (F.me > 0) return;
      meOut();
    };
    const meOut = () => { F.live = false; F.tok++; const tok = F.tok; fallClr(); holdStop(); notesCut(); setCtl(false); sfx("down"); buzz([300, 100, 600]);
      setTimeout(() => { if (tok === F.tok && box.isConnected) fallEnd(false); }, 1600); };
    const fallWaveEnd = () => {   // 볼이 땅에 닿아 끝났고 몬스터는 그대로 → 잠깐 쉬고 다시 쏨
      F.live = false; holdStop(); setCtl(false); const o = foeNow(), tok = ++F.tok;
      fallLater(() => { if (tok === F.tok && box.isConnected) fallWave(); }, o.boss ? 1600 : FALL_GAP);
    };
    const startMode = (k) => { gl("quit"); M.mode = k; const r = rng(Date.now());
      if (k === "auto") { Object.assign(A, { sv: stairNew(200), r }); gl("begin", "auto", () => ({ i: A.sv.n })); }
      if (k === "drone") { Object.assign(D, { i: 0, step: 0, score: 0, best: 0, r }); gl("begin", "drone", () => ({ v: D.score, i: D.i, n: 10, b: D.best })); }
      if (k === "slide") { Object.assign(L, { i: 0, errs: [], sg: 0, r }); gl("begin", "slide", () => { const e = L.errs; return e.length ? { v: Math.round(e.reduce((a, b) => a + b, 0) / e.length * 10) / 10, b: Math.min(...e), m: Math.round(L.sg / e.length), i: e.length, n: 5 } : { i: 0, n: 5 }; }); }
      if (k === "fall") { const dif = difPick(st()); Object.assign(F, { dif, key: null, doTill: 0, ballTill: 0, lastE: null, ship: shipPick(st()), foes: fallFoes(dif), fi: 0, me: FALL_ME, rnd: r, W: null, balls: [], res: [], total: 0, combo: 0, best: 0, kills: 0, live: false }); dueEnd = null; }
      paint(); };
    box.onclick = (e) => {
      const b = e.target.closest && e.target.closest("[data-q]"); if (!b) return; const a = b.dataset.q;
      if (a === "close") { ui("uiBack"); fallStop(); return quizClose(); }
      if (a === "home") { ui("uiBack"); fallStop(); return quizClose(); }
      if (a.startsWith("mode-")) { const k = a.slice(5); if (k === "fall" && !sonicOpen(st()).ok) return; if (k === "lv") { M.mode = "lv"; S.lv = null; return paint(); } return startMode(k); }
      if (a === "fall-go") { if (!sonicOpen(st()).ok) return; startMode("fall"); return goNow(); }   // 한 번 더 = 안내 없이 바로
      if (a.startsWith("again-")) return startMode(a.slice(6));
      if (a === "aplay") return autoPlay();
      if (a.startsWith("aa") && A.q) { const ok = +a.slice(2) === A.q.ans; const prevC = A.sv.c; stairStep(A.sv, ok); if (ok) { fxOk(b, 1); b.classList.add("pop"); } else buzz(60);
        box.querySelectorAll("[data-q^=aa]").forEach((x) => { x.disabled = true; }); const fb = box.querySelector(".plFb"); fb.className = "plFb" + (ok ? " ok" : ""); fb.textContent = ok ? `정답! (${prevC}센트)` : `아깝네요 — ${A.q.ans ? "두" : "첫"} 번째가 높았어요`;
        A.q = null; setTimeout(paint, 800); return; }
      if (a === "dplay") return dronePlay();
      if (a.startsWith("da") && !D.ans) { D.ans = true; const pick = +a.slice(2), ok = pick === D.q.ans; D.i++;
        if (ok) { D.score++; if (D.q.cents) D.best = D.best ? Math.min(D.best, D.q.d) : D.q.d; D.step++; fxOk(b, D.step >= 3 ? 3 : 1); b.classList.add("pop"); } else { D.step = Math.max(0, D.step - 2); buzz(60); }
        box.querySelectorAll("[data-q^=da]").forEach((x) => { const k = +x.dataset.q.slice(2); x.disabled = true; x.classList.add(k === D.q.ans ? "ok" : "no"); });
        const fb = box.querySelector(".plFb"); fb.className = "plFb" + (ok ? " ok" : ""); fb.textContent = ok ? "정답이에요! 🎉" : `정답은 ‘${["낮아요(플랫)", "딱 맞아요", "높아요(샵)"][D.q.ans]}’`;
        const nx = G.document.createElement("button"); nx.type = "button"; nx.className = "full"; nx.dataset.q = "dnext"; nx.textContent = D.i < 10 ? "다음 문제 ▶" : "결과 보기 ▶"; box.appendChild(nx); autoNext(nx, ok); return; }
      if (a === "dnext") return paint();
      if (a === "fref") return;   // 볼 터치는 pointerdown에서 이미 처리 — 뒤따르는 click은 길게 눌렀다 떼도 무시
      if (a === "fctr") { if (e.detail !== 0 && Date.now() - (F.pdAt || 0) < 1000) return; return fallAtk(); }   // 손가락으로 이미 쐈으면 뒤따르는 click은 무시(키보드는 click으로)
      if (a === "fgo") return goNow();
      if (a === "hangar") { ui("uiOpen"); return hangar(); }
      if (a.startsWith("dif-")) { const i = +a.slice(4), sv = st(), so = sv.sonic = Object.assign({ pts: 0, ship: "a" }, sv.sonic), ic = box.querySelector(".plIntroC");   // 난이도 고르기(시작 전 안내 팝업에서만)
        if (!ic || F.live || F.fi || !(i >= 0 && i < difOpen(so))) return; ui("uiPick" + Math.min(5, i)); so.dif = i; save(sv); F.dif = i; F.foes = fallFoes(i);
        ic.innerHTML = introInner(); const c = ic.querySelector(".plDifB.cur"); if (c) c.focus(); difSync(); fallHud(); return; }
      if (a.startsWith("ship-")) { const k = a.slice(5), sv = st(), so = sv.sonic = Object.assign({ pts: 0, ship: "a" }, sv.sonic); if (!shipsOpen(so.pts).includes(k)) return; ui("uiPick" + Math.max(0, Math.min(5, Object.keys(SHIPS).indexOf(k)))); so.ship = k; save(sv); F.ship = k;
        const sh = box.querySelector(".plShip"); if (sh) { sh.className = "plShip s-" + k; sh.querySelector("span").innerHTML = SHIP_SVG[k]; } return hangar(); }
      if (a === "hangback") { ui("uiBack"); const l = F.hly; F.hly = null; if (l) l.close(); return hangBack(); }
      if (a === "sref") { holdStop(); playPair(L.q.base, L.q.base, 0.9, 0.25); return; }
      if (a === "sok") { holdStop(); const err = Math.round(Math.abs(L.q.off + L.v)); L.errs.push(err); L.sg += L.q.off + L.v; L.i++; const ok = err <= 15;
        const fb = box.querySelector(".plFb"); fb.className = "plFb" + (ok ? " ok" : ""); fb.textContent = err <= 5 ? `완벽해요! ${semi(err)} 차이 👑` : `${semi(err)} 차이 · ${L.q.off + L.v > 0 ? "조금 높았어요" : "조금 낮았어요"}`;
        if (ok) fxOk(b, err <= 5 ? 3 : 1); else buzz(60); b.disabled = true; setTimeout(paint, 1300); return; }
      const start = (lv) => { gl("quit"); qs.splice(0, qs.length, ...quizQs(rng(Date.now()), lv)); Object.assign(S, { i: 0, score: 0, run: 0, bestRun: 0, heard: false, answered: false, lv }); const s_ = st(); s_.quizLv = lv; save(s_); gl("begin", "quiz", () => ({ l: S.lv, v: S.score, i: Math.min(qs.length, S.i + (S.answered ? 1 : 0)), n: qs.length, c: S.bestRun })); paint(); const pb = box.querySelector("[data-q=play]"); if (pb) pb.click(); };
      if (a.startsWith("lv-")) return start(a.slice(3));
      if (a === "again") return start(S.lv);
      if (a === "pick") { S.lv = null; return paint(); }
      if (a === "next") { S.i++; S.heard = false; S.answered = false; paint(); const pb = box.querySelector("[data-q=play]"); if (pb) pb.click(); return; }   // (12/09 사용자) 다음 문제 = 바로 소리 재생(버튼은 '다시 듣기')
      const q = qs[S.i];
      if (a === "play") { const ms = playNotes(q); if (!ms) { box.querySelector(".plFb").textContent = "이 폰에서는 소리를 낼 수 없어요"; return; } S.heard = true; b.textContent = "🔊 다시 듣기"; if (!S.answered) box.querySelectorAll("[data-q^=a]").forEach((x) => { x.disabled = false; }); return; }   // (12/11 사용자) 소리가 끝나기 전에 눌러도 바로 받음
      if (a[0] === "a" && !S.answered) {
        S.answered = true; const pick = +a.slice(1), ok = pick === q.ans, fb = box.querySelector(".plFb");
        if (ok) { S.score++; S.run++; S.bestRun = Math.max(S.bestRun, S.run); } else S.run = 0;
        box.querySelectorAll("[data-q^=a]").forEach((x) => { const k = +x.dataset.q.slice(1); x.disabled = true; x.classList.add(k === q.ans ? "ok" : "no"); });
        if (ok) { fxOk(b, S.run); b.classList.add("pop"); } else buzz(60);
        fb.className = "plFb" + (ok ? " ok" : ""); fb.textContent = ok ? (S.run >= 3 ? `정답이에요! 🔥 ${S.run}연속` : "정답이에요! 🎉") : `아깝네요 — 정답은 ‘${Q_TEXT[q.t][1][q.ans].replace(/^[⬆⬇] /, "")}’예요`;
        const nx = G.document.createElement("button"); nx.type = "button"; nx.className = "full"; nx.dataset.q = "next"; nx.textContent = S.i + 1 < qs.length ? "다음 문제 ▶" : "결과 보기 ▶"; box.appendChild(nx);
        autoNext(nx, ok);   // (12/12 사용자 '다음 버튼 누르지 않아도 자동으로 다음 문제로') 단추는 더 빨리 넘기고 싶을 때만
      }
    };
    function autoNext(nx, ok) { setTimeout(() => { if (nx.isConnected) nx.click(); }, ok ? AUTO_OK : AUTO_NO); }   // 정답 1초 · 오답은 정답을 읽을 시간 2초 — 그새 단추를 눌렀거나 창을 닫았으면 안 함
    if (go === "lv") { M.mode = "lv"; paint(); } else if (go === "slide" || (go === "fall" && sonicOpen(st()).ok)) startMode(go); else startMode("fall");   // 고른 게임으로 바로(안 골랐으면 스페이스 소닉)
  }

  if (G.document && G.addEventListener) {
    G.document.addEventListener("click", (e) => {
      const b = e.target && e.target.closest && e.target.closest("[data-pl]"); if (!b) return; const a = b.dataset.pl, day = dk();
      if (a === "quiz") quizOpen(false);
      else if (a.startsWith("qm-")) quizOpen(false, a.slice(3));
      else if (a === "mis-go") { const m = missionOf(day); if (m.go === "quiz") quizOpen(true); else openPitch(m.go); }
      else if (a === "go-game") { openPitch("game"); misBase = null; }   // 미션이 아니라 놀이
      else if (a === "go-star" || a === "go-vdef") { openPitch(a.slice(3)); misBase = null; }   // (12/25 사용자 영상 '드래곤 누르면 게임 모드로 다시 들어가 한 번 더 눌러야 — NG') 그 게임을 바로 · 끝내면 놀이터로
      else if (a === "mis-done") { setMissionDone(day); toast("🎉 오늘의 미션 완료!"); refresh(); }
    });
  }
  // (12/12) 연습 천재(iframe) 게임 탭에서 놀이를 하고 돌아오면 홈 놀이터 카드의 '지난번 점수'·잠금도 바로 새로
  if (G.document && G.MutationObserver) { const ob = () => { let had = false; new G.MutationObserver(() => { const h = !!G.document.getElementById("pitchEmb"); if (had && !h) { refresh(); gl("flush"); } had = h; }).observe(G.document.body, { childList: true }); };
    if (G.document.body) ob(); else G.document.addEventListener("DOMContentLoaded", ob); }
  G.Play = { menuHtml: () => { css(); return modeMenu(st(), "data-pl"); }, stairNew, stairStep, stairDone, stairResult, droneQ, slideQ, slideGrade, fallFoes, fallVolley, fallShift, fallFresh, solName, solPool, solKey, MOB_TR, trAvg, FALL_DIFF, difOpen, difPick, sonicOpen, SHIPS, shipsOpen, shipPick, FALL_STAGES, FALL_ME, FALL_BALL, IV_NAME, fallJudge, fallRank, GRADES, fallPoints, fallGrade, fallDmg, fallKnock, FALL_MAX, FALL_COUNTER, FALL_COUNTER_BONUS, semi, DRONE_D, PLANS, LEVELS, cardHtml, refresh, pitchDays, pastMe, pastMsg, quizQs, rng, missionOf, MISSIONS, cheerSrc, cheerProgress, actDays, quizEnd, missionDone, setMissionDone, NEED };
})(typeof window !== "undefined" ? window : this);
