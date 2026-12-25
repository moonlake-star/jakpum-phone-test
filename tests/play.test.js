// (12/06) 🎲 오늘의 놀거리(play.js): 과거의 나와 한 판 · 귀 퀴즈 · 뽑기 미션 · 선생님 응원 해금 — 실제 함수 실행
const fs = require("fs"), vm = require("vm"), assert = require("assert");
const src = fs.readFileSync(__dirname + "/../play.js", "utf8");
const store = {};
const ctx = { localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, Date, Math, JSON, Set, Number, String, Array, Object };
ctx.window = ctx; vm.createContext(ctx); vm.runInContext(src, ctx);
const P = ctx.Play, J = (x) => JSON.stringify(x);
assert.ok(P && P.cardHtml && P.pastMe && P.quizQs && P.missionOf && P.cheerSrc);
// 공개 저장소 안전: 서버 전송·녹음 없음
assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|MediaRecorder|getUserMedia/.test(src), "놀거리는 이 폰 안에서만(전송·녹음 없음)");

// ① 과거의 나와 한 판
const today = "2026-12-06";
const S = (day, o) => ({ uid: "me", day, activeSec: 60, vms: 10000, sfs: o.sc * 100, st: { bestHold: o.h, co: o.co || [], vib: o.vib ? { best: o.vib } : undefined } });
const D = { me: "me", sessions: [S("2026-10-20", { sc: 50, h: 3.2 }), S("2026-11-04", { sc: 60, h: 4.0, co: [{ stage: 0, cov: 40 }] }), S("2026-11-20", { sc: 70, h: 9.9 }),
  S(today, { sc: 65, h: 6.5, co: [{ stage: 0, cov: 55 }, { stage: 0, cov: 61 }], vib: 4 }), { uid: "other", day: today, activeSec: 9, vms: 1, sfs: 1, st: { bestHold: 99 } }], free: { "2026-12-01": 20000 } };
const pm = P.pastMe(D, today), by = Object.fromEntries(pm.map((r) => [r.k, r]));
assert.strictEqual(by.hold.then.day, "2026-11-04", "30일 전 이전의 가장 가까운 기록과 비교");
assert.ok(by.hold.then.month && by.hold.now.v === 6.5 && Math.abs(by.hold.diff - 2.5) < 1e-9 && by.hold.best === 9.9, "다른 사람(uid) 기록은 안 섞임");
assert.strictEqual(P.pastMsg(by.hold, today), "+2.5초 늘었어요 👏");
assert.strictEqual(by.c0.then.day, "2026-11-04"); assert.strictEqual(by.c0.now.v, 61, "같은 날 코스는 최고 일치율");
assert.ok(by.vib.first && P.pastMsg(by.vib, today) === "첫 기록이에요 — 다음에 비교해 드려요", "기록이 하루뿐이면 첫 기록 안내");
assert.ok(pm[0].diff > 0, "늘어난 연습이 맨 위");
// 나빠졌을 때: 부정적인 말 없이 '컨디션 체크 · 최고 기록'
const D2 = { me: "me", sessions: [S("2026-12-01", { sc: 80, h: 8 }), S(today, { sc: 70, h: 5 })] };
const w = P.pastMe(D2, today).find((r) => r.k === "hold");
assert.ok(!w.then.month && w.then.day === "2026-12-01", "30일 전 기록이 없으면 첫 기록과 비교");
assert.strictEqual(P.pastMsg(w, today), "오늘은 컨디션 체크 · 최고 기록 8.0초");
assert.ok(!/떨어|낮아|못했|실패|▼/.test(P.pastMsg(w, today)));
assert.strictEqual(J(P.pastMe(null, today)), "[]", "연습 기록 없으면 비교 안 보임");
// 자유 연습만 한 날도 연습한 날
assert.ok(P.pitchDays(D)["2026-12-01"].sec === 20);

// ② 귀 퀴즈: 5문제, 쉬운 음 차이부터, 앞 3문제는 높은 쪽 · 뒤 2문제는 방향, 정답이 실제 음과 맞음
for (let seed = 1; seed < 300; seed++) {
  const qs = P.quizQs(P.rng(seed));
  assert.strictEqual(qs.length, 5);
  assert.ok(J(qs.map((q) => q.t)) === J(["hi", "hi", "hi", "dir", "dir"]));
  assert.ok(qs[0].iv >= 7 && qs[1].iv >= 5 && qs[2].iv >= 3 && qs[2].iv <= 4 && qs[4].iv <= 3, "음 차이가 점점 작아짐");
  for (const q of qs) {
    if (q.t === "hi") assert.strictEqual(q.ans, q.notes[0] > q.notes[1] ? 0 : 1);
    else { assert.strictEqual(q.notes.length, 3); assert.strictEqual(q.ans, q.notes[2] > q.notes[0] ? 1 : 0); }   // (12/11) 0 = 내려가요(왼쪽) · 1 = 올라가요(오른쪽)
    assert.ok(q.notes.every((m) => m >= 48 && m <= 72), "편한 음역");
  }
}
assert.strictEqual(J(P.quizQs(P.rng(7))), J(P.quizQs(P.rng(7))), "같은 씨앗 같은 문제");
const r1 = P.quizEnd(3, 2, today), r2 = P.quizEnd(5, 5, today), r3 = P.quizEnd(1, 1, today);
assert.ok(r1.newBest && r2.newBest && r2.best === 5 && !r3.newBest && r3.best === 5, "최고 연속만 기억(내려가지 않음)");
assert.strictEqual(JSON.parse(store.sn_play).quiz.n, 3);

// ③ 뽑기 미션: 날짜마다 같은 미션, 여러 날이면 골고루, 기존 연습으로 연결
assert.strictEqual(P.missionOf(today).id, P.missionOf(today).id);
const seen = new Set(); for (let i = 0; i < 60; i++) { const d = new Date(2026, 11, 1 + i); seen.add(P.missionOf(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`).id); }
assert.ok(seen.size >= 5, "여러 미션이 돌아가며 나옴: " + seen.size);
assert.ok(P.MISSIONS.every((m) => /^(free|course|vib|scale|quiz)$/.test(m.go) && m.t && m.d && m.d.length < 30), "미션은 기존 연습으로");
assert.ok(!P.missionDone(today)); P.setMissionDone(today); assert.ok(P.missionDone(today) && !P.missionDone("2026-12-07"), "완료는 그날만");

// ④ 선생님 응원 해금
const lessons = [{ id: "L2", date: "2026-11-29", cheer: "  고음이 편해졌어요!  " }, { id: "L1", date: "2026-11-22", cheer: "좋아요" }, { id: "L3", date: "2026-12-03", cheer: "" }];
assert.strictEqual(J(P.cheerSrc(lessons, null)), J({ text: "고음이 편해졌어요!", from: "2026-11-29", own: false }), "최근 레슨 노트의 응원");
assert.ok(P.cheerSrc(lessons, { cheer_unlock: { text: "다음 레슨에서 만나요", date: "2026-12-04" } }).own, "전용 칸이 있으면 우선");
assert.strictEqual(P.cheerSrc([], {}), null, "응원 글이 없으면 카드 없음");
let p = P.cheerProgress(lessons, ["2026-12-02", "2026-12-04"], today);
assert.ok(p.since === "2026-12-03" && p.n === 1 && !p.open, "마지막 레슨 뒤 연습한 날만 셈");
p = P.cheerProgress(lessons, ["2026-12-04", "2026-12-05", today], today); assert.ok(p.open && p.n === 3);
assert.ok(J(P.actDays(D, { days: ["2026-12-02"] })).includes("2026-12-02") && J(P.actDays(D, {})).includes("2026-12-01"), "퀴즈·미션 한 날 + 자유 연습한 날");

// 카드 화면
store.vn_pitch_me = JSON.stringify(D); delete store.sn_play;
let h = P.cardHtml({ lessons: [{ id: "L9", date: "2026-12-05", cheer: "숨이 길어졌어요" }], status: null }, today);
assert.ok(h.includes("뮤지션 놀이터") && h.includes("오늘의 뽑기 미션") && h.includes('data-pl="mis-go"') && h.includes('data-pl="qm-fall"') && h.includes('data-pl="go-star"') && h.includes('data-pl="go-vdef"') && (h.indexOf('class="plCheer') < 0 || h.indexOf("plSec plEar") < h.indexOf('class="plCheer')) && (h.indexOf('class="plLock') < 0 || h.indexOf("plSec plEar") < h.indexOf('class="plLock')) && h.includes("보컬 드래곤") && h.includes("스페이스 스타") && !/qm-lv|qm-slide|높낮이 맞히기|음 맞추기 슬라이더/.test(h) && !h.includes("귀로 푸는"), "미션·게임(12/13 사용자 '저 두 게임은 삭제' — 스페이스소닉만)");
{ const P = require("fs").readFileSync(require("path").join(__dirname, "..", "play.js"), "utf8");
  assert.ok(P.includes('else if (a.startsWith("qm-")) quizOpen(false, a.slice(3));') && P.includes('if (go === "lv") { M.mode = "lv"; paint(); }') && P.includes('if (a === "home") { ui("uiBack"); fallStop(); return quizClose(); }') && P.includes('if (!M.mode) return quizClose();') && !P.includes("종목을 골라 주세요"), "카드 종목 → 바로 그 종목, 나가면 종목 고르기 창 없이 바로 닫힘(12/18 사용자)"); }
assert.ok(h.includes("선생님 응원 1/3") && h.includes("plPips") && !h.includes("숨이 길어졌어요"), "잠긴 응원은 글이 안 보임(오늘 연습 1일)");
assert.ok(h.includes("과거의 나와 한 판") && h.includes("한 달 전 11/4") && h.includes("오늘의 나") && h.includes("+2.5초"), "과거의 나 막대");
assert.ok(!/undefined|NaN|null/.test(h), "빈 값 없음");
store.sn_play = JSON.stringify({ days: ["2026-12-04", "2026-12-05"], mis: { day: today, done: true } });
h = P.cardHtml({ lessons: [{ id: "L9", date: "2026-12-03", cheer: "숨이 길어졌어요" }], status: null }, today);
assert.ok(h.includes("숨이 길어졌어요") && h.includes("선생님 응원이 열렸어요") && h.includes("오늘 미션 완료"), "3일 채우면 응원 열림 + 미션 완료 표시");
assert.ok(!P.cardHtml({ lessons: [], status: null }, today).includes("선생님 응원"), "응원 글 없으면 칸 숨김");

// 연결: 수강생 첫 화면 카드 · 연습 화면이 미션 표시를 받아 그 연습으로
const stu = fs.readFileSync(__dirname + "/../student/index.html", "utf8"), pit = fs.readFileSync(__dirname + "/../pitch/index.html", "utf8");
assert.ok(/<script src="\.\.\/play\.js\?v=[\w]+"><\/script>/.test(stu) && stu.includes('Play.cardHtml({ lessons: ls, status: data.status })'), "수강생 첫 화면");
assert.ok(stu.includes(': tab === "play" ? `${typeof Play !== "undefined" ? Play.cardHtml('), "놀이터 탭 맨 위(12/12 하단 탭)");
assert.ok(pit.includes("function goFromPlay()") && pit.includes("localStorage.removeItem('vn_pitch_go')") && pit.includes("< 30000") && pit.includes("else if (GO === 'game') gameOpenAuto(); else if (GO) setMode(GO); else resumeLast(); })"), "연습 화면: 30초 안 표시만, 한 번 쓰고 지움");
assert.ok(src.includes('LS.set("vn_pitch_go", { go, at: Date.now() })') && src.includes("G.Brand.layer("), "미션 → 연습 연결 · 퀴즈 창은 뒤로 가기 규칙");
console.log("play ok");
// (12/09 사용자) 다음 문제 → 바로 자동 재생, 버튼은 '다시 듣기'
assert.ok(/a === "next"\) \{[^}]*paint\(\); const pb = box\.querySelector\("\[data-q=play\]"\); if \(pb\) pb\.click\(\)/.test(src), "다음 문제 = 바로 재생");
// (12/09 사용자) 난이도 선택: 보통·어려움은 음 차이가 작음, 정답은 실제 음과 맞음, 난이도별 최고 점수
for (let seed = 1; seed < 200; seed++) for (const lv of ["l2", "mid", "l4", "hard", "l6", "l7", "l8"]) {
  const qs = P.quizQs(P.rng(seed), lv), lim = { l2: 5, mid: 3, l4: 1, hard: 0.75, l6: 0.5, l7: 0.3, l8: 0.2 }[lv];
  assert.strictEqual(qs.length, 5);
  for (const q of qs) { assert.ok(q.iv > 0 && q.iv <= lim, lv + " 음 차이"); if (q.t === "hi") assert.strictEqual(q.ans, q.notes[0] > q.notes[1] ? 0 : 1); else assert.strictEqual(q.ans, q.notes[2] > q.notes[0] ? 1 : 0); }   // (12/11) 0 = 내려가요(왼쪽) · 1 = 올라가요(오른쪽)
}
assert.strictEqual(J(P.quizQs(P.rng(9), "easy")), J(P.quizQs(P.rng(9))), "쉬움 = 예전 문제");
P.quizEnd(4, 4, today, "hard"); P.quizEnd(2, 2, today, "hard");
assert.strictEqual(JSON.parse(store.sn_play).quiz.lv.hard, 4, "난이도별 최고 점수");
assert.ok(/vibrate\(30\)/.test(src) && /data-q="lv-\$\{k\}"/.test(src), "창이 뜰 때 진동 · 시작 전 난이도 고르기");
// (12/09 사용자) 맞힘·마침 보상: 소리·진동·화면 효과
assert.ok(/if \(ok\) \{ fxOk\(b, S\.run\)/.test(src) && /fxEnd\(box\.querySelector\("\.plMedal"\)/.test(src) && /plStars/.test(src), "맞힘·마침 보상 효과");
assert.strictEqual(P.LEVELS.length, 8, "8단계");
{ const mx = (lv) => Math.max(...P.PLANS[lv].map((x) => x[2])); const ks = P.LEVELS.map((x) => x[0]); for (let k = 1; k < ks.length; k++) assert.ok(mx(ks[k]) <= mx(ks[k - 1]), "단계가 오를수록 음 차이가 작거나 같음"); }
// (12/09 사용자) 음감 고급 훈련 3종: ① 자동 난이도 ② 샵·플랫 ③ 슬라이더
{ const sv = P.stairNew(200); P.stairStep(sv, true); assert.strictEqual(sv.c, 200, "1번 맞힘은 그대로"); P.stairStep(sv, true); assert.strictEqual(sv.c, 140, "2연속 맞히면 ×0.7");
  P.stairStep(sv, false); assert.strictEqual(sv.c, 196, "틀리면 ×1.4"); assert.strictEqual(sv.rev.length, 1, "방향이 바뀌면 꺾임 기록");
  // 귀가 30센트까지 들리는 가상 사용자: 결과가 그 근처로 수렴
  const r = P.rng(5), s2 = P.stairNew(200); while (!P.stairDone(s2)) P.stairStep(s2, s2.c >= 30 ? r() < 0.97 : r() < 0.5);
  const v = P.stairResult(s2); assert.ok(v > 12 && v < 70, "가상 귀 30센트 → 결과 " + v);
  for (let k = 0; k < 40; k++) P.stairStep(s2, true); assert.ok(s2.c >= 3, "최소 3센트"); }
for (let seed = 1; seed < 100; seed++) { const q = P.droneQ(P.rng(seed), seed % 12); assert.ok([0, 1, 2].includes(q.ans) && q.cents === (q.ans - 1) * q.d && P.DRONE_D.includes(q.d)); }
for (let seed = 1; seed < 100; seed++) { const q = P.slideQ(P.rng(seed)); assert.ok(Math.abs(q.off) >= 40 && Math.abs(q.off) <= 90, "슬라이더 시작은 40~90센트 어긋남"); }
assert.strictEqual(P.slideGrade(4)[0], "👑"); assert.strictEqual(P.slideGrade(50)[0], "🎵");
// ④ 떨어지는 음 받기(12/12 6차): 스테이지 = 잔챙이 3 + 보스 · 보스 음 간격은 반음 정수(피아노 음정) · 단계마다 넓어지고 빨라짐
{ const foes = P.fallFoes(); assert.strictEqual(foes.length, 12); assert.deepStrictEqual(Array.from(foes.map((o) => o.boss)), [0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 3], "스테이지마다 잔챙이 3 + 보스");
  assert.deepStrictEqual(Array.from(foes.filter((o) => o.boss).map((o) => o.balls)), [1, 1, 1], "보스도 한 개만(사용자 12/12)");
  assert.ok(foes.filter((o) => o.boss).every((o) => o.ball >= 300 && o.hp == null), "몬스터 체력 없음(압살) · 보스 볼 에너지는 크게");
  assert.deepStrictEqual(Array.from(foes.filter((o) => !o.boss).map((o) => o.ball)), [70, 115, 110, 84, 138, 132, 98, 161, 154], "일반 몬스터 볼 에너지 = 스테이지(100/120/140) × 특성(0.7·1.15·1.1)");
  // 몬스터 특성(사용자 12/13): 👾 옆 음 1~2반음 · 👻 느리고 단단·다시 들어도 안 가까워짐 · 🛸 4~7반음 점프
  for (let d = 0; d < 6; d++) { const f = P.fallFoes(d), base = [11, 10.5, 10, 9.5, 9, 8.5, 8, 7.5, 7], mob = f.filter((o) => !o.boss), lo = Math.min(...mob.map((o, i) => base[i] * P.FALL_DIFF[d].t));
    assert.deepStrictEqual(Array.from(mob.map((o) => o.tr)), [1, 2, 3, 1, 2, 3, 1, 2, 3]); assert.ok(f.filter((o) => o.boss).every((o) => !o.tr), "보스는 특성 없음");
    mob.forEach((o) => { assert.ok(o.sec >= lo - 0.1, "전보다 빠른 몬스터는 없음(전체에서 가장 빠른 것보다)"); if (o.tr === 1) assert.deepStrictEqual(Array.from(o.iv), [1, 2]); if (o.tr === 3) assert.ok(o.iv.every((x) => x >= (d || o.stage > 1 ? 4 : 3) && x <= 7));
      const W = P.fallVolley(P.rng(3), o, 0.5); assert.strictEqual(W.safe, o.tr === 2); assert.strictEqual(W.tr, o.tr); }); }
  assert.deepStrictEqual(JSON.parse(JSON.stringify(P.trAvg([{ tr: 1, err: 10 }, { tr: 1, err: 21 }, { tr: 3, err: 60 }, { tr: 0, err: 99 }]))), { x1: 16, x3: 60 }, "종류별 평균 오차 · 안 쏜 종류는 칸 없음");
  assert.ok(foes.filter((o) => !o.boss).every((o) => o.sec >= 7), "기본 낙하가 느리게(7초 이상)");
  const bs = foes.filter((o) => o.boss); assert.ok(bs[0].sec > bs[1].sec && bs[1].sec > bs[2].sec && bs[0].ball < bs[2].ball, "보스: 갈수록 빠르고 단단");
  for (let seed = 1; seed < 200; seed++) { const r = P.rng(seed); foes.forEach((o) => { const c = P.fallShift(r, 0, o.iv); assert.ok(Number.isInteger(c) && o.iv.includes(Math.abs(c)), "공격 뒤 새 음 = 단계별 반음 정수(잔챙이도)"); }); assert.ok(P.fallShift(r, 7, [2]) === 5 && P.fallShift(r, -8, [3]) === -5, "멀어지면 되돌아옴"); for (let c = -7; c <= 7; c++) for (let t = 0; t < 30; t++) assert.ok(Math.abs(P.fallShift(r, c, [5, 7])) <= 7, "새 음은 ±7반음 안(막대 밖으로 안 나감)"); }
  for (let seed = 1; seed < 300; seed++) { const r = P.rng(seed);
    foes.forEach((o, i) => { const W = P.fallVolley(r, o, i / 11); assert.strictEqual(W.cums.length, o.balls);
      W.cums.forEach((c, j) => { assert.ok(Number.isInteger(c), "반음 정수만"); if (j) assert.ok(o.iv.includes(Math.abs(c - W.cums[j - 1])), "단계별 음정"); assert.ok(Math.abs(c * 100 - W.off) <= W.range - 50, "정답 자리가 막대 안"); });
      if (!o.boss) assert.ok(Math.abs(W.off) >= [0, 60, 60, o.stage === 1 ? 150 : 200][o.tr] && Math.abs(W.off) <= [0, 150, 250, o.stage === 1 ? 250 : 350][o.tr], "첫 정답 자리도 특성대로"); }); } }
assert.strictEqual(P.IV_NAME[2], "장2도"); assert.strictEqual(P.IV_NAME[7], "완전5도");
// 난이도 확장(사용자 12/12 '지금 난이도도 유지하고 더 어려운 난이도'): 보통 = 숫자 그대로 · 위로 3단계 · 앞 단계를 깨야 열림
{ const f0 = P.fallFoes(); assert.deepStrictEqual(JSON.parse(JSON.stringify(P.fallFoes(0))), JSON.parse(JSON.stringify(f0)), "보통 = 지금 그대로");
  assert.strictEqual(P.FALL_DIFF.length, 6); assert.deepStrictEqual(Array.from(P.FALL_DIFF.map((d) => d.mul)), [1, 1.3, 1.6, 2, 2.5, 3]); assert.deepStrictEqual(Array.from(P.FALL_DIFF.map((d) => d.name)), ["쉬움", "보통", "어려움", "전설", "신화", "초월"]); assert.deepStrictEqual(Array.from(P.FALL_DIFF.map((d) => d.cut)), [null, null, null, 25, 20, 15]); for (let d = 1; d < 6; d++) assert.ok(P.FALL_DIFF[d].t < P.FALL_DIFF[d - 1].t && P.FALL_DIFF[d].e > P.FALL_DIFF[d - 1].e, "갈수록 어려움");
  for (let d = 1; d < 6; d++) { const f = P.fallFoes(d), D = P.FALL_DIFF[d];
    f.forEach((o, i) => { assert.ok(o.sec < f0[i].sec && o.ball > f0[i].ball, "더 빠르고 단단"); assert.ok(o.iv.every((x) => Number.isInteger(x) && x >= 1 && x <= 7), "반음 정수 간격"); });
    for (let seed = 1; seed < 200; seed++) { const r = P.rng(seed); f.forEach((o, i) => { const W = P.fallVolley(r, o, i / 11); W.cums.forEach((c) => assert.ok(Math.abs(c * 100 - W.off) <= W.range - 50, "정답 자리가 막대 안(어려운 단계)"));
      if (!o.boss) assert.ok(Math.abs(W.off) >= D.off[0] && Math.abs(W.off) <= D.off[1] + (o.tr === 3 ? 50 : 0), "첫 정답 자리 더 멀리"); assert.ok(o.iv.includes(Math.abs(P.fallShift(r, 0, o.iv)))); }); } }
  assert.strictEqual(P.FALL_DIFF[3].cut, 25); assert.strictEqual(P.FALL_DIFF[3].heal, 0); assert.strictEqual(P.FALL_DIFF[3].tgt, false); assert.strictEqual(P.FALL_DIFF[2].heal, 0.5); assert.strictEqual(P.FALL_DIFF[0].cut, null);
  assert.strictEqual(P.difOpen({}), 1); assert.strictEqual(P.difOpen({ clear: { 0: true } }), 2); assert.strictEqual(P.difOpen({ clear: { 0: true, 2: true } }), 2, "건너뛰기 없음"); assert.strictEqual(P.difOpen({ clear: { 0: true, 1: true, 2: true } }), 4); assert.strictEqual(P.difOpen({ clear: { 0: true, 1: true, 2: true, 3: true } }), 5, "예전에 전설을 깬 사람은 신화가 바로 열림");
  assert.strictEqual(P.difPick({ sonic: { dif: 2, clear: { 0: true } } }), 0, "안 열린 단계는 못 고름"); assert.strictEqual(P.difPick({ sonic: { dif: 1, clear: { 0: true } } }), 1); assert.strictEqual(P.IV_NAME[6], "증4도"); }
assert.ok(/if \(won && D\.mul > 1\) F\.total = Math\.round\(raw \* D\.mul\)/.test(src) && /🔓 \$\{newDif\} 열림!/.test(src) && /data-q="dif-\$\{i\}"/.test(src) && /cut = D\.cut != null && err > D\.cut/.test(src) && !/`잔챙이/.test(src) && !/"잔챙이 3마리/.test(src) && /Void Interceptor/.test(src), "배율은 깬 판만 · 열림 알림 · 난이도 고르기 · 전설 판정 · 몬스터 영어 이름");
assert.ok(/if \(!F\.pick\) \{[^}]*막대를 움직여/.test(src) && /F\.pick = F\.v !== F\.pv/.test(src) && /F\.pick = false; F\.pv = F\.v;/.test(src) && /pick: false, pv: 0 \}\); pickSync\(\);/.test(src) && /if \(!dmg\) \{[^}]*음은 그대로/.test(src), "막대로 음을 골라야 공격 · 쏘면 다시 골라야 · 빗나가면 새 음 없음");
assert.strictEqual(P.fallJudge(10)[0], "perfect"); assert.strictEqual(P.fallJudge(25)[0], "great"); assert.strictEqual(P.fallJudge(50)[0], "good"); assert.strictEqual(P.fallJudge(51)[0], "miss");
assert.deepStrictEqual([0, 10, 11, 15, 16, 25, 26, 50, 51, -8].map((e) => P.GRADES[P.fallRank(e)]), ["EXCELLENT", "EXCELLENT", "GREAT", "GREAT", "GOOD", "GOOD", "OKAY", "OKAY", "BAD", "EXCELLENT"]); assert.strictEqual(P.fallPoints(20, 1), 70); assert.strictEqual(P.fallPoints(20, 3), 80, "3연속 +10"); assert.strictEqual(P.fallPoints(5, 1), 150, "반격 +50"); assert.strictEqual(P.fallPoints(40, 5), 40); assert.strictEqual(P.fallPoints(99, 0), 0);
// (12/14 사용자 '같은 몬스터에게 같은 제시음이 반복되지 않게') 모든 난이도·몬스터에서 연속 8음이 다 다름 · 막대 안 · 다 나온 뒤엔 가장 오래전 음
// (12/20 사용자 '계명식 제시음 구현해') 모든 볼 음 = 그 스테이지 '도'부터 높은 도까지 · 쉬움~어려움은 도레미파솔라시만, 전설부터 반음도
assert.deepStrictEqual([0, 4, 6, 7, 12, -5].map((x) => P.solName(52 + x, 52)), ["도", "미", "파♯", "솔", "높은 도", "낮은 솔"]);
{ const seen = [new Set(), new Set()]; let rep = 0, n = 0; for (let d = 0; d < 6; d++) for (let seed = 1; seed < 80; seed++) { const r = P.rng(seed), pool = [...P.solPool(d)]; let key = null; P.fallFoes(d).forEach((o, i) => { if (key == null || o.n === 1) { const k = P.solKey(r, key); assert.ok(k !== key && k >= 50 && k <= 55); key = k; }
  const W = P.fallVolley(r, o, i / 11, { key, pool }), ok = (c) => Math.abs(c * 100 - W.off) + 120 <= 900 && pool.includes(W.base + c - key), h = [0]; let c = 0; assert.ok(ok(0));
  for (let k = 0; k < 4; k++) { const x = P.fallFresh(r, c, o.iv, h, ok, 12); assert.ok(ok(x) && x !== c, "계명 밖의 음"); n++; if (h.includes(x)) rep++; h.push(x); c = x; seen[d < 3 ? 0 : 1].add(W.base + x - key); } }); }
  assert.deepStrictEqual([seen[0].size, seen[1].size], [8, 13]); assert.ok(rep / n < 0.03, "같은 음은 되도록 안 나옴 " + rep / n); }
{ let odd = 0, n = 0; for (let d = 0; d < 6; d++) for (let seed = 1; seed < 60; seed++) { const r = P.rng(seed); P.fallFoes(d).forEach((o, i) => { const W = P.fallVolley(r, o, i / 11), h = [0], ok = (c) => Math.abs(c * 100 - W.off) + 120 <= 900; let c = 0;
    for (let k = 0; k < 7; k++) { const x = P.fallFresh(r, c, o.iv, h, ok); assert.ok(Number.isInteger(x) && Math.abs(x) <= 7 && ok(x) && !h.includes(x), `난이도 ${d} 같은 음 반복`); n++; if (!o.iv.includes(Math.abs(x - c))) odd++; h.push(x); c = x; } }); }
  assert.ok(odd / n < 0.35, "간격 규칙도 되도록 지킴 " + odd / n); const all = []; for (let c = -7; c <= 7; c++) all.push(c); assert.strictEqual(P.fallFresh(P.rng(1), 7, [2], all, null), -7, "다 나왔으면 가장 오래전 음"); console.log("fresh note ok", (odd / n).toFixed(2));
  assert.ok(/F\.heard = \[\];/.test(src) && /F\.heard\.push\(W\.base \+ nc\)/.test(src) && /H_\.lastIndexOf\(W\.base\)/.test(src), "몬스터마다 새로 셈 · 다시 쏠 때도 피함"); assert.ok(/clearShow\(\{ all: last/.test(src) && /last \? 6200 : o\.boss \? 4000 : 1700/.test(src), "클리어 축하 장면"); }
// 정확도 → 볼 체력 깎임·밀려남(사용자 '정확도에 따라 밀려남 정도와 체력 깎임이 다르게')
assert.strictEqual(P.fallDmg(P.FALL_COUNTER), P.FALL_BALL, "반격 = 한 방에 깨짐"); assert.strictEqual(P.fallDmg(20), 70); assert.strictEqual(P.fallDmg(40), 40); assert.strictEqual(P.fallDmg(80), 0);
assert.strictEqual(P.fallKnock(0), 0.5); assert.strictEqual(P.fallKnock(50), 0.12); assert.strictEqual(P.fallKnock(51), 0); assert.ok(P.fallKnock(5) > P.fallKnock(30), "정확할수록 더 밀림");
assert.ok(P.FALL_ME > P.FALL_BALL * 3 && P.FALL_ME > Math.max(...P.FALL_STAGES.map((S) => S.boss.ball)), "볼 한 방에 죽지 않음(보스 볼도)");
assert.strictEqual(P.fallFoeHit, undefined, "몬스터 체력 피해 계산 없앰(압살)");
assert.ok(/class="plPlay"><div class="plFall">/.test(src) && /class="plTh"/.test(src) && /const vsSync = /.test(src) && /else if \(!\(b\.hold > Date\.now\(\)\)\) b\.p/.test(src), "게임판 아래까지 · 꾸민 세로 막대 · 새 음 듣는 동안 멈춤");
assert.ok(/<div class="plCtlR"><div class="plEg" role="img"/.test(src) && /const egSync = /.test(src) && /egSync\(b\); \};/.test(src) && /\.plEg\.boss \.plEgT u\{display:block\}/.test(src), "오른쪽 줄 위 = 볼 에너지 막대(보스 절반 빨간 줄)");
assert.ok(/wv\.addEventListener\("pointerdown"/.test(src) && /e\.detail !== 0 && Date\.now\(\) - \(F\.pdAt \|\| 0\) < 1000/.test(src) && /const reduceFx = false;/.test(src), "막대를 잡은 채 음파공격(pointerdown) · 애니메이션 줄이기 폰에서도 번개 효과");
assert.ok(/\.plFall \.plFb\{position:absolute;width:1px;height:1px/.test(src) && /const gradeShow = \(area, b, rank, diff, add, weak\) =>/.test(src) && /class="r"/.test(src), "(12/14) 긴 판정 글은 읽어 주기만 · 볼 옆에 음 차이와 등급");
{ const S = P.SHIPS; assert.ok(S.a.need === 0 && S.b.need === 10000 && S.c.need === 25000 && S.b.cd === 2200 && S.b.mul === 1.8 && S.b.miss === 30 && S.c.heal === 25 && S.c.mul === 0.8, "기체 특성(B 느린 차지·센 한 방 · C 회복)");
  assert.deepStrictEqual([...P.shipsOpen(0)], ["a"]); assert.deepStrictEqual([...P.shipsOpen(9999)], ["a"]); assert.deepStrictEqual([...P.shipsOpen(10000)], ["a", "b"]); assert.deepStrictEqual([...P.shipsOpen(25000)], ["a", "b", "c"]);
  assert.strictEqual(P.shipPick({}), "a"); assert.strictEqual(P.shipPick({ sonic: { pts: 12000, ship: "b" } }), "b"); assert.strictEqual(P.shipPick({ sonic: { pts: 12000, ship: "c" } }), "a", "잠긴 기체는 못 고름"); }
assert.ok(/Math\.round\(fallDmg\(err\) \* SH\.mul\)/.test(src) && /if \(SH\.miss && !dmg\)/.test(src) && /if \(SH\.heal && k === "perfect"/.test(src) && /so\.pts = \(\+so\.pts \|\| 0\) \+ F\.total/.test(src) && /data-q="hangar"/.test(src) && /🛸 새 기체 획득!/.test(src) && /SHIP_BOLT\[shp\]/.test(src), "기체: 세기·빗나감·회복·누적 점수·격납고·획득 알림·기체별 번개 색");
// 스페이스소닉 잠금(사용자 12/12): 높낮이 4단계↑ 4/5↑ + 슬라이더 평균 25센트↓
assert.ok(P.sonicOpen({}).ok && P.sonicOpen(null).ok, "(12/13) 해금 놀이가 없어져 처음부터 열림");
assert.ok(!/plLock" disabled/.test(src) && /gCard gSo/.test(src) && P.MISSIONS.every((m) => m.go !== "quiz") && !/🌠 떨어지는 음 받기/.test(src), "잠금 없음 · 없앤 퀴즈를 미션으로 내지 않음");
assert.ok(/G\.Brand\.layer\(\(\) => \{ F\.ly = null; if \(box\.querySelector\("\.plIntro"\)\)/.test(src) && /c\.inert = true/.test(src) && /introDrop\(\); \};/.test(src), "시작 안내: 뒤로 가기 층 · 뒤 화면 잠금");
assert.ok(/class="plShip s-\$\{F\.ship/.test(src) && /shipFx\("fire"\)/.test(src) && /shipFx\("hurt"\)/.test(src) && /H - G0 - SHIP - b\.sz - b\.top/.test(src), "내 우주선: 번개 발사·맞으면 흔들림·볼은 우주선에서 판정");
assert.strictEqual(P.semi(39), "약 1/3반음"); assert.strictEqual(P.semi(50), "약 1/2반음"); assert.strictEqual(P.semi(2), "거의 딱"); assert.strictEqual(P.semi(150), "약 1.5반음");
assert.strictEqual(P.fallGrade(1800, 18)[0], "👑"); assert.strictEqual(P.fallGrade(0, 18)[0], "🎵");
assert.ok(!/plTime/.test(src) && !/plDist/.test(src), "시간 막대 없앰(사용자)");
assert.ok(!/class="plBar foe"/.test(src) && /class="plProg"/.test(src) && /class="plBar me"[^`]*\n\s*<div class="plIntro"/.test(src) && /class="plHp"/.test(src) && /conic-gradient\(var\(--hc/.test(src), "맨 위 진행 표시 · 맨 아래 내 체력 · 볼 테두리 에너지 고리");
assert.ok(/data-q="fgo"/.test(src) && /막대를 밀어 <b>같은 높이<\/b>를/.test(src) && /a === "fgo"\) return goNow\(\);/.test(src) && /const goNow = [\s\S]{0,700}?introDrop\(\); goSnd\(\); gl\("begin", "fall", fallSnap\); fallFoeIn\(\); \};/.test(src) && !/plHint">/.test(src), "시작은 멈춘 채 안내 팝업");
assert.ok(/F\.me = Math\.max\(0, F\.me - dmg\)/.test(src) && /const dmg = b\.hp/.test(src) && /fallBolt\(area, b, lvl\)/.test(src) && /if \(dmg\) fallZap\(b, lvl\)/.test(src) && /fallCrush\(b\)/.test(src) && /fo\.className = "plFoe" \+ \(o\.boss \? " boss" : ""\) \+ " crush"/.test(src) && /b\.kick \+= knock/.test(src) && /fallNext\(W, b\); fb\.textContent \+= " · 🎵 새 음!"/.test(src) && /b\.hold > Date\.now\(\)/.test(src) && !/fallFoeDmg/.test(src), "땅에 닿으면 남은 에너지만큼 · 맞힐 때마다 몬스터로 전기(연출) · 에너지 0 = 압살 · 보스 볼 절반에서 음 바뀜");
assert.ok(/fo\.classList\.add\("wind"\)/.test(src) && /fo\.classList\.add\("fire"\)/.test(src) && /\.plFoe\.wind\{/.test(src), "쏘는 시늉(기 모으기 → 내지르기)");
assert.ok(/sfx\("spawn", o\.stage\)/.test(src) && /sfx\("bossIn", o\.boss\)/.test(src) && /\.plFoe\.bossIn\{/.test(src) && /plDark/.test(src), "몬스터 등장 효과·효과음 · 보스는 웅장하게");
assert.ok(/class="plBtns"><button type="button" class="plWave" data-q="fctr">⚡ 음파공격<\/button><\/div>/.test(src) && !/plRe\b/.test(src) && /el\.addEventListener\("pointerdown"[^\n]*tap\(\);/.test(src) && /if \(a === "fref"\) return;/.test(src) && /nw < \(b\.newAt \|\| 0\) \|\| nw - \(b\.tapAt \|\| 0\) < 500\) return; b\.tapAt = nw; holdStop\(\); fallReplay\(\);[^\n]*0\.95 - \(b\.p \+ b\.pull - b\.kick\)[^\n]*b\.pull \+= pl;/.test(src) && /PULL = 0\.12;/.test(src) && /if \(b\.pull > 0\) \{[^\n]*b\.p \+= d; b\.pull -= d;/.test(src) && (src.match(/<i class="plHit"><\/i>`/g) || []).length === 2 && /\.plVS\{flex:none;height:66%/.test(src) && /class="plCtlR"/.test(src), "아래 음파공격 · (12/13) 다시 듣기 단추 없이 볼 터치(누르면 볼이 12% 다가옴) · 긴 세로 막대(12/20 66%)");
assert.ok(/a === "close"\) \{ ui\("uiBack"\); fallStop\(\); return quizClose\(\); \}/.test(src), "게임에서 닫기 = 창을 닫고 게임 목록으로");
assert.ok(/function sfx\(name, lvl\)/.test(src) && /sfx\("zap", lvl\)/.test(src) && /tick\(F, F\.v\)/.test(src) && /tick\(L, L\.v\)/.test(src));
assert.ok(/const fallShoot = /.test(src) && /notesCut\(\); playSeq\(\[midi\], 0\.9, 0\);/.test(src) && !/SHOT_AT/.test(src) && !/playPair\(midi/.test(src) && /\.plNote\.chg\{/.test(src) && /playSeq\(W\.cums\.map/.test(src));
assert.ok(/const fallStop = \(\) => \{ dueRun\(\); if \(F\.W\) buzzOff\(\); F\.W = null; F\.tok\+\+; F\.live = false; fallClr\(\); holdStop\(\); sfxCut\(\); notesCut\(\)/ .test(src) && /classList\.remove\("chg", "zp"\)/.test(src) && /room \* 0\.3/.test(src) && /function rmSheet\(\) \{ dueRun\(\); gl\("quit"\); holdStop\(\); sfxCut\(\); notesCut\(\);/.test(src) && /src\.onended/.test(src) && /F\.shootTill > nw\)/.test(src));
assert.ok(/min-height:230px/.test(src) && /classList\.toggle\("plFull", M\.mode === "fall"\)/.test(src));
assert.ok(/"again-fall"/.test(src) && /keepHist\("earFall3"/.test(src) && /a === "home"\) \{ ui\("uiBack"\); fallStop\(\)/.test(src) && /a === "fctr"\) \{ if \(e\.detail !== 0 && Date\.now\(\) - \(F\.pdAt/.test(src));
assert.ok(src.includes('${at || "data-q"}="${at ? "qm" : "mode"}-fall"') && !/modeCard/.test(src) && require("fs").existsSync(require("path").join(__dirname, "../games/sonic_card.webp")) && require("fs").existsSync(require("path").join(__dirname, "../games/sonic_bg.webp")), "게임 카드는 스페이스소닉 하나 · 그림 있음");
{ const P = require("fs").readFileSync(require("path").join(__dirname, "../play.js"), "utf8"), a = require("assert");
  a.ok(P.includes('["⬇ 내려가요", "⬆ 올라가요"]'), "내려가요 왼쪽·올라가요 오른쪽");
  a.ok(!/setTimeout\(\(\) => \{ if \(!S\.answered\) x\.disabled = false; \}, ms\)/.test(P) && !/\(ms \|\| 0\) \* 0\.55/.test(P), "소리 중에도 답 받음");
  console.log("play order/answer-while-playing ok"); }
{ const P = require("fs").readFileSync(require("path").join(__dirname, "../play.js"), "utf8"), a = require("assert");
  const fn = new Function(P.slice(P.indexOf("const DRONE_D"), P.indexOf("// ③ 슬라이더")) + "; return droneQ;")();
  let r = 0; const rnd = () => { r = (r * 9301 + 49297) % 233280; return r / 233280; };
  for (let i = 0; i < 300; i++) { const q = fn(rnd, 6); a.ok(q.iv !== 4, "차이가 작을 땐 3도 안 냄"); }
  let saw3 = false; for (let i = 0; i < 300; i++) if (fn(rnd, 0).iv === 4) saw3 = true; a.ok(saw3, "큰 차이에선 장3도도 나옴");
  a.ok(P.includes("(장3도 위 · 도→미)"), "장3도 표시");
  console.log("drone third ok"); }
{ const src = require("fs").readFileSync(require("path").join(__dirname, "..", "play.js"), "utf8");
  require("assert").ok(/autoNext\(nx, ok\);   \/\/ \(12\/12/.test(src) && /box\.appendChild\(nx\); autoNext\(nx, ok\); return; \}/.test(src) && /if \(nx\.isConnected\) nx\.click\(\);/.test(src) && /AUTO_OK = 1000, AUTO_NO = 2000/.test(src), "답하면 저절로 다음 문제(정답 1초·오답 2초)");
  console.log("auto next ok"); }
{ const src = require("fs").readFileSync(require("path").join(__dirname, "..", "play.js"), "utf8"), a = require("assert");
  a.ok(/function sonicUnlock\(box, was\)/.test(src) && (src.match(/sonicUnlock\(box, so0\)/g) || []).length === 2 && (src.match(/const so0 = sonicOpen\(st\(\)\)\.ok/g) || []).length === 2 && /data-q="mode-fall">🚀 바로 출격/.test(src), "스페이스소닉 해금 순간 배너·효과(높낮이·슬라이더 결과 둘 다)");
  a.ok(/id="plSlide"[^>]*touch-action:none/.test(src), "음 맞추기 막대: 끄는 동안 화면이 안 움직여 칸마다 진동");
  console.log("sonic unlock ok"); }
{ const src = require("fs").readFileSync(require("path").join(__dirname, "..", "play.js"), "utf8"), a = require("assert");
  const calls = []; const vm = require("vm"), m = src.match(/const BUZZ_MIN = 35;\s*function buzz\(p\) \{[\s\S]*?catch \(e\) \{\} \}/); a.ok(m, "buzz 정의");
  const top = { navigator: { vibrate: (q) => { calls.push(["top", q]); return true; } } }, G = { navigator: { vibrate: (q) => { calls.push(["in", q]); return false; } }, top };
  const buzz = vm.runInNewContext(m[0] + "; buzz", { G }); buzz(6); buzz([25, 40, 5]);
  a.deepStrictEqual(JSON.parse(JSON.stringify(calls)), [["in", 35], ["top", 35], ["in", [35, 40, 35]], ["top", [35, 40, 35]]], "최소 35ms · iframe에서 막히면 바깥 창으로");
  a.ok(/if \(!noted\) \{ noted = true;/.test(src) && /sv\.sonicSeen = true; save\(sv\);/.test(src) && /nw - \(o\.bt \|\| 0\) < 90\)\) \{ o\.bt = nw; buzz\(40\);/.test(src) && /sfx\("heal"\); buzz\(/.test(src), "열림 배너·회복도 진동");
  console.log("buzz ok"); }
{ const src = require("fs").readFileSync(require("path").join(__dirname, "..", "play.js"), "utf8"), a = require("assert");
  a.ok(/gradeShow\(area, b, rank, diff, add, weak\);/.test(src) && /fallFx\(lvl, area, b, add, rank, diff, cut && rank \?/.test(src) && /const rank = fallRank\(err\), lvl = cut \? Math\.min\(1, rank\) : rank;/.test(src), "볼 왼쪽 음 차이 · 오른쪽 등급(빗나가도 표시)");
  const amp = src.match(/\[0, 2, 5, 9, 15\]\[lvl\]/), bz = JSON.parse(src.match(/buzz\((\[\[40\][^;]*?\]\])\[lvl\]\)/)[1]).map((q) => q.filter((x, i) => i % 2 === 0).reduce((s, x) => s + x, 0)); a.ok(amp); for (let i = 1; i < 5; i++) a.ok(bz[i] > bz[i - 1], "등급이 높을수록 진동이 셈 " + bz);
  console.log("dev tag ok");
{ // (12/13) 보스 등장·클리어 음악: 악보 길이와 나오는 자리
  const a = require("assert"), m = src.match(/const GOB_MU = [\s\S]*?(?=\n  function music\()/); a.ok(m, "악보");
  const { GOB_MU, DRA_MU, BOSS_MU, WIN_MU, ALL_MU } = require("vm").runInNewContext(m[0] + "\n; ({ GOB_MU, DRA_MU, BOSS_MU, WIN_MU, ALL_MU })", {});
  for (const M of [GOB_MU, DRA_MU, BOSS_MU, WIN_MU, ALL_MU]) for (const [at, len] of M.ch.concat(M.me, M.cr || [])) a.ok(at >= 0 && len > 0 && at + len <= M.len + 1e-9, "길이 안");
  a.ok(GOB_MU.len < DRA_MU.len && DRA_MU.len < BOSS_MU.len && [GOB_MU, DRA_MU, BOSS_MU].every((M) => M.ch.some((c) => c[0] === 1.58)), '보스마다 다른 음악 · 앞 두 보스는 더 짧게'); a.ok(BOSS_MU.len <= 4.4 && /bossMu\(o\.boss\)\[0\]\.len \* 1000\) \+ 100 : 1500/.test(src), "보스 음악이 끝난 뒤 쏨");
  a.ok(WIN_MU.len + 0.4 + 0.52 <= 3.4, "다음 몬스터 전에 끝남");
  a.ok(/sfx\("bossKill", F\.fi \+ 1 >= F\.foes\.length \? 1 : 0\)/.test(src) && /music\(B, lvl \? ALL_MU : WIN_MU, t \+ 0\.4, 0, true\)/.test(src) && /F\.res\.length\), won\)/.test(src) && /holdStop\(\); sfxCut\(\); F\.tok\+\+;/.test(src), "클리어 음악 이어짐 · 다시 시작하면 끊김");
  console.log("boss/win music ok"); }
{ // (12/13) 효과음 −4dB · 전체화면 안내는 시작 전 팝업에서만
  const a = require("assert");
  a.ok(/SFX_G = Math\.pow\(10, -4 \/ 20\)/.test(src) && /out\.gain\.value = SFX_G; out\.connect/.test(src) && /\(v \|\| 0\.18\) \* SFX_G/.test(src), "효과음 −4dB");
  a.ok(!/requestFullscreen\(/.test(src) && !/fullscreenElement/.test(src), "브라우저 전체화면을 안 씀 = '전체 화면을 종료하려면' 안내가 뜰 수 없음");
  const it = src.slice(src.indexOf("const introInner")), at = (x) => it.indexOf(x); a.ok(at('class="plHow"') > 0 && at('class="plHow"') < at('class="plDif"') && at('class="plDif"') < at('data-q="fgo"'), "시작 팝업: 게임 방법 → 난이도 → 맨 아래 시작");
  console.log("sfx -4dB / fullscreen notice ok"); } }
{ const src = require("fs").readFileSync(require("path").join(__dirname, "..", "play.js"), "utf8"), a = require("assert");
  a.ok(/"again-fall", \["fall-go", `▶ \$\{D\.name\}\$\{D\.ro\} 한 번 더`, "again-fall", "🚀 난이도 · 기체 고르기"\]\)/.test(src) && /if \(a === "fall-go"\) \{ if \(!sonicOpen\(st\(\)\)\.ok\) return; startMode\("fall"\);/.test(src), "스페이스소닉 결과: 바로 한 번 더 · 난이도·기체 고르기(종목 고르기 대신)");
  console.log("fall end buttons ok"); }
{ const fs = require("fs"), p = require("path"), a = require("assert"), src = fs.readFileSync(p.join(__dirname, "..", "play.js"), "utf8"), w = {}; new Function("window", fs.readFileSync(p.join(__dirname, "..", "game-snd.js"), "utf8"))(w);
  for (const k of ["sonicIn", "sonicGo", "uiOpen", "uiBack", 0, 1, 2, 3, 4, 5].map((k) => typeof k === "number" ? "uiPick" + k : k)) a.ok(w.GameSnd.S[k] && w.GameSnd.S[k].f, "소리 있음 " + k);
  a.ok(src.includes('goSnd("sonicIn")') && /const goSnd = \(k = "sonicGo"/.test(src), "(12/18 사용자) 난이도 화면 = 출동 팡파르, 시작 단추 = 레이저 발사 그대로"); console.log("sonic ui sound ok"); }
