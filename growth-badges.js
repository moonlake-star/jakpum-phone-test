/* 🏆 성장 응원 배지(12/06 사용자 '최대한 많이 · 수강생 페이지에 배지 알림이 수시로') — 수강생 앱 전용.
   자료: 이 앱이 이미 받은 레슨 노트·출석 현황(status) + 이 폰의 연습 천재 기록(vn_pitch_me) + 놀거리 기록(sn_play) + 노트 열어 본 기록(sn_seen).
   원칙(장기 수강생 원칙·에이): 남과 비교 없음 · 실패·못 한 것을 말하지 않음 · 근거 있는 숫자만(허위 성장 주장 없음) · 한 번 받은 배지는 계속 남음.
   알림(에이 12/06 반영): 새 배지는 한 번에 카드 한 장(여러 개면 대표 1개 + "외 N개"), 하루 2장까지(그 뒤는 배지함에만 두고 다음 날 한 장으로 요약) · 처음 켤 땐 '지금까지 N개' 한 장 · 받을 게 없으면 하루 한 번 '조금만 더' 안내.
   진동 기본 켬(사용자 12/06), '조용히 모으기'(축하 카드 끄기)·진동 끄기 선택 가능 — 배지함 아래 스위치.
   서버로 보내는 것 없음 — 받은 배지 기록도 이 폰(sn_badges)에만. */
(function (G) {
  "use strict";
  const SEEN = "sn_badges", DAY_CAP = 2;
  const pad = (n) => String(n).padStart(2, "0");
  const dk = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const isDay = (k) => /^\d{4}-\d{2}-\d{2}$/.test(String(k || ""));
  const dnum = (k) => Math.round(Date.parse(k + "T12:00:00Z") / 864e5);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const LS = {
    get(k) { try { return JSON.parse(G.localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { G.localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  };
  function runBest(days) {   // 날짜 목록 → 최장 연속 일수
    const u = [...new Set(days.filter(isDay))].map(dnum).sort((a, b) => a - b);
    let best = 0, run = 0, prev = null;
    for (const x of u) { run = prev != null && x === prev + 1 ? run + 1 : 1; prev = x; best = Math.max(best, run); }
    return best;
  }
  function monthRun(days) {   // 레슨이 있던 달이 몇 달 연속인지(최장)
    const m = [...new Set(days.filter(isDay).map((k) => +k.slice(0, 4) * 12 + +k.slice(5, 7)))].sort((a, b) => a - b);
    let best = 0, run = 0, prev = null;
    for (const x of m) { run = prev != null && x === prev + 1 ? run + 1 : 1; prev = x; best = Math.max(best, run); }
    return best;
  }

  /* ── 자료 모으기(없는 자료는 0 — 추정·지어내기 없음) ── */
  function context(o) {
    o = o || {};
    const st = o.status || {}, today = o.today || dk();
    const notes = (o.lessons || []).filter((l) => l && l.id && !String(l.id).startsWith("_") && !l.kind);
    const days = Array.isArray(st.days) ? st.days : [];
    const lessonDays = days.filter((d) => d && (d.s === "done" || d.s === "makeup_done") && isDay(d.date)).map((d) => d.date).sort();
    const seen = o.seen || {};
    const P = o.pitch || null, pb = (G.Play && G.Play.pitchDays && P) ? G.Play.pitchDays(P) : {};
    const vdays = Object.keys(pb).filter((k) => isDay(k) && pb[k].sec >= 30);
    const gm = o.games && typeof o.games === "object" ? o.games : {}, pa = {};   // (12/16 사용자 '게임도 연습 참여로') 연습 습관 배지 = 발성 연습 + 게임 시간
    for (const k in pb) if (isDay(k)) pa[k] = { sec: +pb[k].sec || 0 };
    for (const k in gm) if (isDay(k) && +(gm[k] && gm[k].sec) > 0) (pa[k] = pa[k] || { sec: 0 }).sec += +gm[k].sec;
    const pdays = Object.keys(pa).filter((k) => pa[k].sec >= 30).sort();
    const sess = P && Array.isArray(P.sessions) ? P.sessions.filter((x) => x && x.uid === P.me) : [];
    const hours = sess.map((x) => { const d = new Date(+x.start || 0); return Number.isFinite(d.getTime()) && +x.start ? d.getHours() : null; }).filter((h) => h != null);
    const co = sess.flatMap((x) => (x.st && Array.isArray(x.st.co) ? x.st.co : []));
    const play = o.play || {};
    const wk = {}; pdays.forEach((k) => { const n = dnum(k), w = Math.floor((n - 4) / 7); (wk[w] = wk[w] || []).push(k); });
    const weekend = Object.values(wk).some((ks) => { const dw = ks.map((k) => new Date(k + "T12:00:00Z").getUTCDay()); return dw.includes(0) && dw.includes(6); });
    let comeback = false; for (let i = 1; i < pdays.length; i++) if (dnum(pdays[i]) - dnum(pdays[i - 1]) >= 7) comeback = true;
    let lessonBack = false; for (let i = 1; i < lessonDays.length; i++) if (dnum(lessonDays[i]) - dnum(lessonDays[i - 1]) >= 21) lessonBack = true;
    const perMonth = {}; lessonDays.forEach((k) => { perMonth[k.slice(0, 7)] = (perMonth[k.slice(0, 7)] || 0) + 1; });
    const g = o.growth || null;
    return {
      today,
      lessons: Math.max(+st.lessons_confirmed || 0, lessonDays.length),
      server: new Set(Array.isArray(st.badges) ? st.badges : []),
      perf: (Array.isArray(st.perf) ? st.perf : []).filter(isDay).length,
      perfDec: (Array.isArray(st.perf) ? st.perf : []).some((k) => isDay(k) && k.slice(5, 7) === "12"),
      perfYears: new Set((Array.isArray(st.perf) ? st.perf : []).filter(isDay).map((k) => k.slice(0, 4))).size,
      makeups: days.filter((d) => d && d.s === "makeup_done").length,
      monthRun: monthRun(lessonDays), fullMonth: Object.values(perMonth).some((n) => n >= 4),
      tenure: lessonDays.length ? dnum(today) - dnum(lessonDays[0]) : 0, lessonBack,
      notes: notes.length, seenN: notes.filter((l) => seen[l.id] || l.seen_at).length,
      allSeen: notes.length >= 3 && notes.every((l) => seen[l.id] || l.seen_at),
      bests: notes.filter((l) => l.best && l.best.file_id).length,
      pairs: notes.filter((l) => Array.isArray(l.pairs) && l.pairs.length).length,
      cheers: notes.filter((l) => l.cheer).length,
      goal: !!o.goal, gN: g ? +g.n || 0 : 0, gUp: g && Array.isArray(g.same) ? Math.max(0, ...g.same.filter((x) => x && x.first && x.last && x.first.d !== x.last.d).map((x) => (+x.last.v || 0) - (+x.first.v || 0))) : 0,   // (12/07 사용자) 같은 곡끼리만 — 다른 곡 비교는 난이도 차이라 성장 근거 아님
      pDays: pdays.length, vDays: vdays.length, pRun: runBest(pdays), pSec: Object.values(pa).reduce((a, d) => a + (+d.sec || 0), 0),
      dayMax: Math.max(0, ...Object.values(pa).map((d) => +d.sec || 0)),
      week2: Object.values(wk).some((ks) => ks.length >= 2), week3: Object.values(wk).some((ks) => ks.length >= 3),
      monHalf: (() => { const m = {}; pdays.forEach((k) => { m[k.slice(0, 7)] = (m[k.slice(0, 7)] || 0) + 1; }); return Object.values(m).some((n) => n >= 15); })(),
      week5: Object.values(wk).some((ks) => ks.length >= 5), weekend, comeback,
      morning: hours.some((h) => h >= 5 && h < 9), night: hours.some((h) => h >= 21),
      hold: Math.max(0, ...Object.values(pb).map((d) => +d.hold || 0)),
      score: Math.max(0, ...Object.values(pb).filter((d) => d.sec >= 60).map((d) => +d.score || 0)),
      combo: Math.max(0, ...sess.map((x) => (x.st && +x.st.maxCombo) || 0)),
      star1: co.some((c) => c && c.stars >= 1), star3: co.filter((c) => c && c.stars === 3).length,
      vib: Math.max(0, ...Object.values(pb).map((d) => +d.vib || 0)),
      starN: +(play.star && play.star.stars) || 0, vdWin: +(play.vdef && play.vdef.win) || 0,
      quizN: +(play.quiz && play.quiz.n) || 0, quizBest: +(play.quiz && play.quiz.best) || 0,
      misN: Array.isArray(play.misDays) ? play.misDays.length : (play.mis && play.mis.done ? 1 : 0),
    };
  }

  /* ── 배지 목록: [id, 아이콘, 이름, 설명, 분류, (c) => 진행 값, 목표] ── */
  const CATS = { lesson: "레슨", stage: "무대", note: "레슨 노트", growth: "성장", practice: "연습 습관", skill: "발성 기술", play: "놀거리" };   // (12/07 사용자) '특별' 분류 뺌
  const B = [];
  const add = (id, ic, nm, ds, cat, val, max) => B.push({ id, ic, nm, ds, cat, val, max: max || 1 });
  // 레슨(서버 배지 id는 그대로)
  add("first_lesson", "🎵", "첫 레슨", "보컬노트와 첫 레슨을 했어요", "lesson", (c) => c.server.has("first_lesson") || c.lessons >= 1 ? 1 : 0);
  add("les2", "🎶", "두 번째 만남", "레슨을 2번 했어요", "lesson", (c) => c.lessons, 2);
  add("four_done", "🏅", "수강권 완주", "수강권 한 묶음을 끝까지 들었어요", "lesson", (c) => c.server.has("four_done") ? 4 : Math.min(c.lessons, 4), 4);
  [[8, "🎼", "8번의 노래"], [12, "🌳", "열두 번의 성장"], [16, "🎹", "16번 레슨"], [20, "🌟", "20번 레슨"], [24, "🎙️", "무대 위 가수"], [30, "🏵️", "30번 레슨"], [36, "🎖️", "36번 레슨"], [48, "👑", "보컬노트 스타"], [60, "💎", "60번 레슨"], [100, "🏛️", "레슨 100번"]]
    .forEach(([n, ic, nm]) => add("les" + n, ic, nm, `레슨을 ${n}번 했어요`, "lesson", (c) => c.lessons, n));
  add("pkg_streak3", "🔥", "3번 연속 완주", "수강권을 3번 이어서 완주했어요", "lesson", (c) => c.server.has("pkg_streak3") ? 1 : 0);
  add("makeup1", "🔁", "놓치지 않는 마음", "보강 레슨까지 챙겨 들었어요", "lesson", (c) => c.makeups, 1);
  add("full_month", "📅", "한 달 꽉 채움", "한 달에 레슨을 4번 들었어요", "lesson", (c) => c.fullMonth ? 1 : 0);
  [[3, "🗓️", "석 달 동행"], [6, "🌸", "반년 동행"], [12, "🎆", "일 년 내내"]].forEach(([n, ic, nm]) => add("mon" + n, ic, nm, `${n}달 연속으로 레슨을 들었어요`, "lesson", (c) => c.monthRun, n));
  [[100, "💯", "함께한 100일"], [200, "🌿", "함께한 200일"], [365, "🎂", "함께한 1년"], [730, "🎉", "함께한 2년"]].forEach(([n, ic, nm]) => add("ten" + n, ic, nm, `첫 레슨부터 ${n}일이 지났어요`, "lesson", (c) => c.tenure, n));
  add("welcome_back", "🤗", "다시 만나 반가워요", "쉬었다가 다시 레슨에 돌아왔어요", "lesson", (c) => c.lessonBack ? 1 : 0);
  // 무대(선생님이 적은 공연 참여 — 12/06 사용자)
  add("stage1", "🎤", "첫 무대", "처음으로 공연 무대에 섰어요", "stage", (c) => c.perf, 1);
  [[2, "🎙️", "두 번째 무대"], [3, "🎭", "무대 세 번"], [5, "🌟", "무대 다섯 번"], [10, "🏟️", "무대 열 번"], [20, "👑", "무대의 주인공"]]
    .forEach(([n, ic, nm]) => add("stage" + n, ic, nm, `공연 무대에 ${n}번 섰어요`, "stage", (c) => c.perf, n));
  add("stage_dec", "🎄", "연말 무대", "12월 공연 무대에 섰어요", "stage", (c) => c.perfDec ? 1 : 0);
  add("stage_2y", "📸", "해마다 무대", "두 해에 걸쳐 공연 무대에 섰어요", "stage", (c) => c.perfYears, 2);
  // 레슨 노트
  add("note1", "📖", "첫 노트 읽기", "레슨 노트를 처음 열어 봤어요", "note", (c) => c.seenN, 1);
  [[5, "📚", "노트 5번 읽기"], [10, "🗂️", "노트 10번 읽기"], [30, "🏫", "노트 30번 읽기"]].forEach(([n, ic, nm]) => add("note" + n, ic, nm, `레슨 노트를 ${n}개 열어 봤어요`, "note", (c) => c.seenN, n));
  add("all_seen", "✅", "꼼꼼한 복습", "받은 레슨 노트를 모두 읽었어요", "note", (c) => c.allSeen ? 1 : 0);
  [[1, "🎧", "첫 베스트 가창"], [5, "💿", "베스트 5곡"], [10, "📀", "베스트 앨범"]].forEach(([n, ic, nm]) => add("best" + n, ic, nm, n === 1 ? "선생님이 오늘의 베스트를 골라 주셨어요" : `오늘의 베스트가 ${n}개 모였어요`, "note", (c) => c.bests, n));
  add("pair1", "🔀", "달라진 내 목소리", "지도 전·후 비교 음성을 받았어요", "note", (c) => c.pairs, 1);
  [[1, "💌", "선생님 응원"], [10, "💝", "응원 10통"]].forEach(([n, ic, nm]) => add("cheer" + n, ic, nm, n === 1 ? "선생님 응원 메시지를 받았어요" : `선생님 응원 메시지가 ${n}통 모였어요`, "note", (c) => c.cheers, n));
  // 성장(근거 있는 기록만)
  add("goal_song", "🎯", "목표곡 정하기", "부르고 싶은 목표곡이 생겼어요", "growth", (c) => c.goal ? 1 : 0);
  add("grow3", "🌱", "성장 기록 시작", "레슨 노래 기록이 3번 쌓였어요", "growth", (c) => c.gN, 3);
  add("grow10", "🪴", "성장 기록 10번", "레슨 노래 기록이 10번 쌓였어요", "growth", (c) => c.gN, 10);
  add("grow_up", "📈", "같은 곡, 더 정확하게", "같은 곡을 다시 불렀을 때 음정 정확도가 처음보다 높게 나왔어요", "growth", (c) => c.gUp > 0 ? 1 : 0);
  add("grow_up10", "🚀", "쑥쑥 성장", "같은 곡을 다시 불렀을 때 음정 정확도가 처음보다 10%p 넘게 높게 나왔어요", "growth", (c) => c.gUp >= 10 ? 1 : 0);
  // 연습 습관
  add("first_voice", "🎤", "첫 목소리", "연습 천재에서 첫 연습을 했어요", "practice", (c) => c.vDays, 1);
  [[3, "🌼", "연습 3일"], [5, "🌷", "연습 5일"], [7, "🌻", "연습 7일"], [15, "🌺", "끊겨도 쌓이는 15일"], [30, "🌹", "연습 30일"], [50, "💐", "연습 50일"], [100, "🏵️", "연습 100일"]].forEach(([n, ic, nm]) => add("pday" + n, ic, nm, `이어서 하지 않아도 괜찮아요 — 연습한 날이 모두 ${n}일이에요`, "practice", (c) => c.pDays, n));
  [[2, "✌️", "이틀 연속"], [3, "🔥", "3일 연속"], [7, "💪", "일주일 연속"], [14, "🏃", "2주 연속"], [30, "🏆", "한 달 연속"]].forEach(([n, ic, nm]) => add("prun" + n, ic, nm, `${n}일 이어서 연습했어요`, "practice", (c) => c.pRun, n));
  add("dmin1", "☕", "1분의 목 풀기", "하루에 1분 넘게 연습했어요", "practice", (c) => Math.min(1, Math.floor(c.dayMax / 60)), 1);
  [[10, "⏱️", "하루 10분"], [20, "⏲️", "하루 20분"], [30, "🕰️", "하루 30분"]].forEach(([n, ic, nm]) => add("dmin" + n, ic, nm, `하루에 ${n}분 넘게 연습했어요`, "practice", (c) => Math.floor(c.dayMax / 60), n));
  [[1 / 6, "🕯️", "누적 10분"], [0.5, "⏳", "누적 30분"], [1, "⌛", "누적 1시간"], [3, "🎧", "누적 3시간"], [5, "🎼", "누적 5시간"], [10, "🎹", "누적 10시간"], [20, "🎻", "누적 20시간"], [50, "🎺", "누적 50시간"]]
    .forEach(([h, ic, nm]) => add("phr" + (h < 0.2 ? "10m" : String(h).replace(".", "_")), ic, nm, `연습 시간이 모두 ${h < 1 ? Math.round(h * 60) + "분" : h + "시간"}을 넘었어요`, "practice", (c) => Math.min(h, c.pSec / 3600), h));
  add("week2", "📆", "일주일에 두 번", "한 주(월~일)에 2일 연습했어요", "practice", (c) => c.week2 ? 1 : 0);
  add("week3", "🎶", "주 3일 리듬", "한 주(월~일)에 3일 연습했어요", "practice", (c) => c.week3 ? 1 : 0);
  add("mon_half", "🌕", "한 달의 절반", "한 달 안에 15일 연습했어요", "practice", (c) => c.monHalf ? 1 : 0);
  add("week5", "⭐", "한 주에 5일", "한 주(월~일)에 5일 연습했어요", "practice", (c) => c.week5 ? 1 : 0);
  add("weekend", "🧺", "주말에도 한 소절", "토요일·일요일 모두 연습했어요", "practice", (c) => c.weekend ? 1 : 0);
  add("morning", "🌅", "아침 목 풀기", "아침(5~9시)에 연습했어요", "practice", (c) => c.morning ? 1 : 0);
  add("night", "🌙", "하루 마무리 노래", "밤 9시 넘어 연습했어요", "practice", (c) => c.night ? 1 : 0);
  add("comeback", "🌈", "반가운 복귀", "일주일 넘게 쉬었다가 다시 연습을 기록했어요", "practice", (c) => c.comeback ? 1 : 0);
  // 발성 기술(연습 천재 기록)
  [[3, "🎵", "3초 버티기"], [5, "🎶", "5초 유지"], [8, "🎈", "안정된 8초"], [10, "🧘", "10초 집중"], [15, "🌟", "15초 장인"], [20, "🌬️", "20초 숨 고르기"]]
    .forEach(([n, ic, nm]) => add("hold" + n, ic, nm, `한 음을 ${n}초 넘게 유지했어요`, "skill", (c) => Math.min(n, Math.floor(c.hold * 10) / 10), n));
  [[60, "🎯", "음정 60점"], [70, "🏹", "음정 70점"], [80, "🥇", "음정 명중 80"], [90, "💠", "음정 90점"]].forEach(([n, ic, nm]) => add("score" + n, ic, nm, `음정 연습 점수 ${n}점을 기록했어요(1분 넘게 연습한 날 · 폰 마이크 기준)`, "skill", (c) => c.score, n));
  [[5, "✨", "첫 작은 콤보"], [10, "🎐", "콤보 10"], [20, "🎊", "콤보 20"], [50, "🎇", "콤보 50"]].forEach(([n, ic, nm]) => add("combo" + n, ic, nm, `정확한 소리를 ${n}번 이어 냈어요`, "skill", (c) => c.combo, n));
  add("course1", "🎮", "코스 첫 클리어", "코스에서 별을 처음 받았어요", "skill", (c) => c.star1 ? 1 : 0);
  add("star3", "🌠", "별 셋!", "한 스테이지에서 별 3개를 받았어요", "skill", (c) => Math.min(1, c.star3), 1);
  add("star3x5", "✨", "별 셋 다섯 번", "별 3개를 5번 받았어요", "skill", (c) => c.star3, 5);
  [[5, "🌊", "비브라토 입문"], [15, "🌈", "비브라토 15연속"], [30, "🐬", "비브라토 30연속"]].forEach(([n, ic, nm]) => add("vib" + n, ic, nm, `비브라토 물결을 ${n}번 이어 냈어요`, "skill", (c) => c.vib, n));
  // 놀거리
  add("fly1", "🛸", "첫 비행", "목소리로 처음으로 별을 모았어요", "play", (c) => c.starN, 1);   // (12/13) 스페이스 스타 — star-voice.js sn_play.star
  add("dragon1", "🐉", "첫 수호", "목소리로 여의주를 키워 마지막 웨이브까지 지켰어요", "play", (c) => c.vdWin, 1);   // (12/13) 보컬 드래곤 — vdef/game.js sn_play.vdef
  add("quiz1", "👂", "귀 퀴즈 첫 도전", "음감 트레이닝 놀이를 처음 해 봤어요", "play", (c) => c.quizN, 1);
  add("quiz10", "🦻", "귀 퀴즈 10판", "귀 퀴즈를 10번 했어요", "play", (c) => c.quizN, 10);
  add("quiz5", "🎼", "절대음감 꿈나무", "귀 퀴즈를 5문제 연속 맞혔어요", "play", (c) => c.quizBest, 5);
  [[1, "🎲", "오늘의 미션"], [7, "🃏", "미션 7번"], [30, "🎁", "미션 30번"]].forEach(([n, ic, nm]) => add("mis" + n, ic, nm, `오늘의 뽑기 미션을 ${n === 1 ? "처음" : n + "번"} 해냈어요`, "play", (c) => c.misN, n));

  function list(c) {
    const kept = ((LS.get(SEEN) || {}).ids) || {};   // 한 번 받은 배지는 자료가 바뀌어도 계속 남음(예: 성장 비교 곡이 바뀜)
    return B.map((b) => { let v = 0; try { v = +b.val(c) || 0; } catch (e) { v = 0; } const got = v >= b.max || !!kept[b.id]; return { id: b.id, ic: b.ic, nm: b.nm, ds: b.ds, cat: b.cat, cur: got ? b.max : Math.min(v, b.max), max: b.max, got }; }).filter((b) => b.got || !/^quiz/.test(b.id));   // (12/13) 귀 퀴즈를 없애서 새로 받을 수 없음 → 이미 받은 사람에게만 보임
  }
  function near(items) {   // 곧 받을 배지(진행이 절반 넘은 것 중 가장 가까운 것)
    return items.filter((b) => !b.got && b.max > 1 && b.cur / b.max >= .5).sort((a, b) => (b.cur / b.max) - (a.cur / a.max))[0] || null;
  }

  /* ── 알림 ── */
  // seen: {v:1, ids:{id:날짜}, shown:{날짜:개수}, nudge:날짜}
  function diff(items, seen, today) {
    const got = items.filter((b) => b.got), ids = seen && seen.ids ? seen.ids : null;
    if (!ids) return { first: got, fresh: [] };
    return { first: null, fresh: got.filter((b) => !ids[b.id]) };
  }
  function plan(items, seen, today) {   // → {cards:[{kind, items}], seen:새 기록}
    const s = seen && seen.ids ? JSON.parse(JSON.stringify(seen)) : { v: 1, ids: {}, shown: {} };
    s.shown = s.shown || {};
    const d = diff(items, seen, today), cards = [];
    if (d.first) { d.first.forEach((b) => { s.ids[b.id] = today; }); if (d.first.length) cards.push({ kind: "summary", items: d.first }); return { cards, seen: s }; }
    const left = Math.max(0, DAY_CAP - (+s.shown[today] || 0));
    const pend = (s.pend || []).filter((id) => s.ids[id]).map((id) => items.find((b) => b.id === id)).filter(Boolean);
    const fresh = (left ? pend : []).concat(d.fresh);   // 어제 한도로 못 보여 준 배지는 오늘 첫 카드에 함께
    if (left) s.pend = [];
    if (fresh.length && left) {
      cards.push(fresh.length === 1 ? { kind: "one", items: fresh } : { kind: "bundle", items: fresh });   // 한 번에 한 장(대표 + 외 N개, 코덱스)
    } else if (d.fresh.length) s.pend = (s.pend || []).concat(d.fresh.map((b) => b.id));   // 오늘 한도 끝 — 배지함에는 바로 들어감
    d.fresh.forEach((b) => { s.ids[b.id] = today; });
    s.shown[today] = (+s.shown[today] || 0) + cards.length;
    for (const k of Object.keys(s.shown)) if (k < today) delete s.shown[k];
    if (!cards.length && s.nudge !== today) { const n = near(items); if (n) { cards.push({ kind: "near", items: [n] }); s.nudge = today; } }
    return { cards, seen: s };
  }
  function cardHtml(cd, total) {
    const b = cd.items[0];
    if (cd.kind === "summary") return `<div class="gbIc">🏆</div><h2>지금까지 배지 ${cd.items.length}개를 모았어요</h2><div class="gbRow">${cd.items.slice(0, 24).map((x) => `<span title="${esc(x.nm)}">${x.ic}</span>`).join("")}</div><p>연습하고 레슨을 이어 갈수록 배지가 더 생겨요</p>`;
    if (cd.kind === "bundle") return `<div class="gbIc gbPop">${b.ic}</div><p class="gbSm">새 배지</p><h2>${esc(b.nm)}${cd.items.length > 1 ? ` 외 ${cd.items.length - 1}개` : ""}</h2><p>${esc(b.ds)}</p>${cd.items.length > 1 ? `<div class="gbRow">${cd.items.slice(1).map((x) => `<span title="${esc(x.nm)}">${x.ic}</span>`).join("")}</div><p class="gbSm">${esc(cd.items.slice(1).map((x) => x.nm).join(" · "))}</p>` : ""}`;
    if (cd.kind === "near") return `<div class="gbIc gbDim">${b.ic}</div><h2>조금만 더! ‘${esc(b.nm)}’</h2><p>${esc(b.ds)}</p><div class="gbBar"><i style="width:${Math.round(100 * b.cur / b.max)}%"></i></div><p class="gbSm">지금 ${fmt(b.cur)} / ${fmt(b.max)}</p>`;
    return `<div class="gbIc gbPop">${b.ic}</div><p class="gbSm">새 배지${total ? ` · 모두 ${total}개` : ""}</p><h2>${esc(b.nm)}</h2><p>${esc(b.ds)}</p>`;
  }
  const fmt = (v) => Math.round(v * 10) / 10;
  const CSS = `.gbOv{position:fixed;inset:0;z-index:90;background:rgba(10,14,20,.55);display:flex;align-items:center;justify-content:center;padding:20px}
.gbBox{background:var(--card,#fff);color:inherit;border-radius:22px;max-width:360px;width:100%;padding:22px 20px 16px;text-align:center;box-shadow:0 10px 40px rgba(0,0,0,.35);animation:gbIn .35s ease-out}
.gbBox h2{margin:6px 0 6px;font-size:1.4rem;line-height:1.35}.gbBox p{margin:6px 0;font-size:1.15rem;line-height:1.5}.gbSm{font-size:.9rem!important;opacity:.75}
.gbIc{font-size:4.2rem;line-height:1.1}.gbPop{animation:gbPop .6s ease-out}.gbDim{filter:grayscale(.6);opacity:.8}
.gbRow{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;font-size:1.8rem;margin:8px 0}
.gbBar{height:12px;border-radius:6px;background:rgba(127,127,127,.25);overflow:hidden;margin:10px 0 4px}.gbBar i{display:block;height:100%;background:#2f9e5b;border-radius:6px}
.gbBtn{margin-top:12px;width:100%;min-height:52px;font-size:1.1rem;font-weight:800;border-radius:14px}
@keyframes gbIn{from{transform:translateY(24px);opacity:0}to{transform:none;opacity:1}}@keyframes gbPop{0%{transform:scale(.3)}60%{transform:scale(1.25)}100%{transform:scale(1)}}
@media (prefers-reduced-motion:reduce){.gbBox,.gbPop{animation:none}}
.gbCat{margin:14px 0 4px;font-weight:800}.gbGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px}
.gbGrid>div{border-radius:14px;padding:8px 4px;text-align:center;font-size:.85rem;line-height:1.3;background:rgba(127,127,127,.08)}
.gbGrid .md{font-size:2rem}.gbGrid .off{opacity:.45}.gbGrid .off .md{filter:grayscale(1)}.gbGrid small{display:block;opacity:.8}`;
  function ensureCss() { if (!G.document || G.document.getElementById("gbCss")) return; const s = G.document.createElement("style"); s.id = "gbCss"; s.textContent = CSS; G.document.head.appendChild(s); }
  let queue = [], open = false;
  function showNext(total) {
    if (open || !queue.length || !G.document) return;
    ensureCss(); open = true;
    const cd = queue.shift(), ov = G.document.createElement("div");
    ov.className = "gbOv"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-live", "polite");
    ov.innerHTML = `<div class="gbBox">${cardHtml(cd, total)}<button type="button" class="gbBtn">${cd.kind === "near" ? "좋아요" : queue.length ? `고마워요 · 다음 배지 (${queue.length})` : "고마워요"}</button></div>`;
    G.document.body.appendChild(ov);
    try { if (cd.kind !== "near" && opts().vib && G.navigator && G.navigator.vibrate) G.navigator.vibrate([40, 60, 40]); } catch (e) {}
    let ly = null;
    const gone = () => { ov.remove(); open = false; ly = null; G.setTimeout ? G.setTimeout(() => showNext(total), 250) : showNext(total); };
    ly = G.Brand && G.Brand.layer ? G.Brand.layer(gone) : null;   // 뒤로 가기는 맨 위 카드만 닫음(AGENTS.md)
    const close = () => { if (ly && ly.close) ly.close(); else gone(); };
    ov.querySelector(".gbBtn").onclick = close;
    ov.addEventListener("click", (e) => { if (e.target === ov) close(); });
  }
  function opts() { const s = LS.get(SEEN) || {}; return Object.assign({ vib: true, quiet: false }, s.opt || {}); }   // 진동 기본 켬(12/06 사용자 — 에이는 끔 권장, 사용자 결정 우선)
  function setOpt(k, v) { const s = LS.get(SEEN) || { v: 1 }; s.opt = Object.assign({}, s.opt || {}, { [k]: !!v }); LS.set(SEEN, s); }
  let last = null;
  function check(o, opt) {   // 수강생 앱이 첫 화면·연습 뒤·다시 볼 때 부름
    opt = opt || {};
    const c = context(o), items = list(c), today = c.today;
    last = { items, at: Date.now() };
    const prev = LS.get(SEEN), p = plan(items, prev, today);
    if (prev && prev.opt) p.seen.opt = prev.opt;
    LS.set(SEEN, p.seen);
    if (opt.silent || opts().quiet) return p.cards;   // 조용히 모으기: 배지함에만 쌓음
    queue = queue.concat(p.cards.filter((cd) => cd.kind !== "near" || !opt.noNudge));
    showNext(items.filter((b) => b.got).length);
    return p.cards;
  }
  function gridHtml(o) {   // '나의 배지' 화면: 분류별 전체(받은 것 진하게, 아직은 흐리게 + 진행)
    const items = list(context(o)), got = items.filter((b) => b.got).length;
    ensureCss();
    return `<p class="muted" style="margin:2px 0 0">모은 배지 ${got} / ${items.length} · 다른 분과 비교하지 않아요. 한 번 받은 배지는 계속 남아요.</p>` +
      Object.keys(CATS).map((k) => { const xs = items.filter((b) => b.cat === k); if (!xs.length) return "";
        return `<div class="gbCat">${CATS[k]} <span class="muted">${xs.filter((b) => b.got).length}/${xs.length}</span>${DEVICE.has(k) ? ` <span class="muted gbSm">· 이 기기의 연습 기록</span>` : ""}</div><div class="gbGrid">${xs.map((b) => `<div class="${b.got ? "" : "off"}" title="${esc(b.ds)}"><div class="md">${b.ic}</div>${esc(b.nm)}${!b.got && b.max > 1 && b.cur > 0 ? `<small>${fmt(b.cur)}/${fmt(b.max)}</small>` : ""}</div>`).join("")}</div>`; }).join("") + optsHtml();
  }
  const DEVICE = new Set(["practice", "skill", "play"]);
  function optsHtml() { const o = opts();
    return `<div class="gbOpts" style="margin-top:14px;display:grid;gap:10px"><label style="display:flex;gap:10px;align-items:center;font-size:1.05rem;min-height:44px"><input type="checkbox" data-gbopt="quiet"${o.quiet ? " checked" : ""} style="width:24px;height:24px"> 조용히 모으기(축하 카드 띄우지 않기)</label><label style="display:flex;gap:10px;align-items:center;font-size:1.05rem;min-height:44px"><input type="checkbox" data-gbopt="vib"${o.vib ? " checked" : ""} style="width:24px;height:24px"> 배지 받을 때 진동</label><p class="muted gbSm" style="margin:0">연습·놀거리 배지는 이 폰에 남은 기록으로 셉니다. 폰을 바꾸면 처음부터 다시 셀 수 있어요.</p></div>`; }
  if (G.document && G.document.addEventListener) G.document.addEventListener("change", (e) => { const k = e.target && e.target.getAttribute && e.target.getAttribute("data-gbopt"); if (k) setOpt(k, e.target.checked); });
  function summary(o) { const items = list(context(o)); return { got: items.filter((b) => b.got).length, total: items.length, near: near(items) }; }
  G.GrowthBadges = { context, list, plan, near, check, gridHtml, summary, cardHtml, CATS, B, runBest, monthRun, SEEN, DAY_CAP, opts, setOpt };
})(typeof window !== "undefined" ? window : globalThis);
