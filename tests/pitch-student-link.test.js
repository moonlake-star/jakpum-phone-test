// 수강생 앱 '발성 연습' 진입 버튼 + 선생님 앱 '발성 연습' 카드(서버 t_pitch) + 개인정보 안내
const fs = require("fs"), assert = require("assert");
const stu = fs.readFileSync(__dirname + "/../student/index.html", "utf8"), tea = require("./_teacher.js")(), pri = fs.readFileSync(__dirname + "/../student/privacy.html", "utf8");
// 수강생 앱: 같은 사이트의 ../pitch/ 를 내 계정 모드(?from=student)로 연다. 첫 화면에 보인다
assert.ok(stu.includes('href="../pitch/?from=student"') && stu.includes("const pitchLinkHtml = ()"), "발성 연습 버튼");
// (11/16 S2) 연습 기록 있으면 목표곡·성장 위, 없으면 기존처럼 성장 아래 — 어느 쪽이든 '레슨 노트' 위(첫 화면)
// (12/12 하단 탭) 발성 연습 카드는 '레슨' 탭 맨 위(코덱스 검토)
assert.ok(stu.includes('const body = tab === "lesson" ? `${pitchLinkHtml()}<div class="card"><h2>${esc(data.name)}님의 레슨 노트</h2>'), "연습 카드: 레슨 탭 맨 위");
const emb = fs.readFileSync(__dirname + "/../pitch-embed.js", "utf8");
assert.ok(emb.includes(".pitchGo{display:block") && emb.includes("padding:14px 16px") && emb.includes("cardInner") && emb.includes("연속 ") && emb.includes("curveSvg") && emb.includes("최근 14일 정확도") && emb.includes("goal = 30"), "카드(시안 C): 마이크·파형·오늘 기록·연속 일수, 카드 모양은 pitch-embed.js 한 곳");
// 선생님 앱: 성장 탭에 발성 연습 카드. 서버에서 담당 수강생 것만 받아 온다
assert.ok(tea.includes('<div id="grPitch"></div><div id="grGame"></div>') && tea.includes('portal("t_pitch", { sid, days: 62 })'), "성장 탭 발성 연습 카드 자리·요청");
const pitchCard = new Function(tea.match(/function pitchCard\([\s\S]*?\n}\n/)[0] + "; return pitchCard;")();
const empty = pitchCard([]);
assert.ok(empty.includes("아직 기록이 없어요") && !empty.includes("undefined"), "기록 없을 때 안내");
const h = pitchCard([{ day: "2026-11-05", sec: 125, score: 88.6, hold: 12.3, co: [{ st: 1, s: 2, c: 71 }] }, { day: "2026-11-04", sec: 40, score: null, hold: 0, co: [] }]);
assert.ok(h.includes("11/5") && h.includes("2분") && h.includes("89점") && h.includes("최고 유지 12.3초") && h.includes("★★") && h.includes("평균 점수 89점") && h.includes("미션 제출"), "날짜별 줄·평균");
assert.ok(h.includes("11/4") && h.includes("40초") && !h.includes("null") && !h.includes("NaN"), "점수 없는 날");
assert.ok(!pitchCard(null).includes("NaN") && pitchCard(undefined).includes("아직 기록이 없어요"), "방어");
// 개인정보 안내
assert.ok(pri.includes("발성 연습") && pri.includes("날짜별 요약") && pri.includes("미션 제출"), "개인정보 안내");
console.log("pitch-student-link: 수강생 버튼·선생님 카드·개인정보 안내 ok");

// (11/05) 선생님 앱 목록 맨 위에도 발성 연습 입구(../pitch/, 수강생 연결 아님)
{
  const t = require("./_teacher.js")();
  require("assert").ok(t.includes('href="../pitch/" data-pitch-open="teacher" aria-label="연습 천재 열기"') && t.includes("${pitchLinkHtml()}<div id=\"pitchAll\"></div><div id=\"pitchRec\"></div></details>") && t.indexOf("segHtml + todoHtml") > 0 && !/href="\.\.\/pitch\/\?from=student"/.test(t), "선생님 앱 발성 연습 입구");
  console.log("pitch-student-link: 선생님 앱 입구 ok");
}

// (11/05) 앱 안에서 열기: 두 앱 모두 data-pitch-open + pitch-embed.js, 닫기는 Brand.layer, 선생님은 as=teacher(수강생 서버 연결 없음)
{
  const fs = require("fs"), assert = require("assert"), r = (f) => fs.readFileSync(__dirname + "/../" + f, "utf8");
  const t = r("teacher/index.html"), st = r("student/index.html"), em = r("pitch-embed.js"), pg = r("pitch/index.html");
  assert.ok(t.includes('data-pitch-open="teacher"') && t.includes('<script src="../pitch-embed.js'), "선생님 앱 앱 안 열기");
  assert.ok(st.includes('data-pitch-open="student"') && st.includes('<script src="../pitch-embed.js'), "수강생 앱 앱 안 열기");
  assert.ok(em.includes("Brand.layer") && em.includes('allow", "microphone; autoplay"') && em.includes("e.origin !== location.origin") && em.includes('f.src = "about:blank"'), "뒤로 가기·마이크 끄기·같은 출처 메시지만");
  assert.ok(pg.includes("TM = EMB &&") && pg.includes("'vn_pitch_teacher'") && pg.includes("parent.postMessage({ vnPitch: 'close' }, location.origin)") && pg.includes("addEventListener('pagehide'"), "발성 연습 쪽 앱 안 모드");
  assert.ok(!/TM[^\n]*pitch_save|if \(SN\) \{ DB\.sync/.test(pg.split("function stopSession")[0]) , "선생님 모드는 서버 전송 없음");
  console.log("pitch-student-link: 앱 안에서 열기 ok");
}

// (11/05) 제출된 녹음 듣기(원장·담당 강사)·원장 녹음 관리(그만둬도 자동 삭제 없음, 직접 삭제)·강사 점수 전달
{
  const fs = require("fs"), assert = require("assert"), tea = require("./_teacher.js")();
  assert.ok(tea.includes('portal("t_pitch_rec", { sid, _nb: true })') && tea.includes('portal("t_pitch_rec_get", { sid, take, _nb: true })') && tea.includes("recListInto(pr, sid, !isStaffApp())"), "성장 탭 제출 녹음 듣기, 삭제 버튼은 원장 앱만");
  assert.ok(tea.includes("function paintRecMgr()") && tea.includes('t_pitch_rec_all') && tea.includes('t_pitch_rec_purge') && tea.includes('t_pitch_rec_del') && tea.includes("if (!box || isStaffApp()"), "원장 녹음 관리 메뉴(강사 앱엔 없음)");
  assert.ok(tea.includes("전체 삭제") && tea.includes("confirm(`${r.st?.name || sid} 수강생이 제출한 녹음"), "삭제 전 확인");
  assert.ok(tea.includes('t_pitch_self') && tea.includes('vnPitch: "sum_ok"') && tea.includes("e.source !== f.contentWindow"), "앱 안 연습 점수 → 서버, 같은 사이트 iframe만");
  const f = new Function(tea.match(/const recMd = [^\n]*\n/)[0] + "; return { recMd, recMb };")();
  assert.strictEqual(f.recMd("2026-11-05"), "11/5"); assert.strictEqual(f.recMb(43000), "43KB"); assert.strictEqual(f.recMb(2500000), "2.5MB"); assert.strictEqual(f.recMb(0), "1KB");
  console.log("pitch-student-link: 제출 녹음 듣기·원장 관리 ok");
}

// (12/18 사용자 '발성연습과 게임까지 다 포함한 성장데이터 · 게임도 연습인 셈') 카드 = 기록 도전 + 발성 스케일 + 자유 연습 + 게임
{
  const vm = require("vm"), r = (f) => fs.readFileSync(__dirname + "/../" + f, "utf8"), day = (n) => { const d = new Date(Date.now() - n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }, sec = (n) => Math.floor(Date.now() / 1000) - n * 86400;
  const store = { vn_pitch_teacher: JSON.stringify({ me: "t", sessions: [{ uid: "t", day: day(3), activeSec: 60, vms: 30000, sfs: 18000 }, { uid: "t", day: day(2), activeSec: 60, vms: 0, sfs: 0, vocal: 1, avms: 20000, asfs: 14000 }], free: { [day(1)]: 45000 } }), sn_games: JSON.stringify({ q: [], days: { ["here|" + day(0)]: [{ t: sec(0), g: "fall", s: 120, e: 1, d: 0, h: 9, a: 20, v: 5 }], ["u2|" + day(0)]: [{ t: sec(0), g: "star", s: 900, e: 1, v: 1, n: 30 }] } }) };
  const w = { localStorage: { getItem: (k) => store[k] ?? null, setItem() {} }, addEventListener() {}, document: { addEventListener() {}, visibilityState: "visible", getElementById: () => 1 }, setInterval, clearInterval, setTimeout, location: { origin: "x" } }; w.window = w; vm.createContext(w); vm.runInContext(r("game-log.js"), w); vm.runInContext(r("pitch-embed.js"), w);
  const s = w.PitchEmbed.statText("teacher"); assert.deepStrictEqual(Array.from(s.pts, (p) => p.v), [60, 70, 80], "기록 도전 60 · 발성 70 · 게임 80"); assert.strictEqual(s.l, "오늘 2분 연습 · 게임 2분 포함"); assert.strictEqual(s.r, "연속 4일", "자유 연습만 한 날·게임만 한 날도 이어짐"); assert.ok(s.lb.includes("60% → 80%"));
  delete store.vn_pitch_teacher; assert.strictEqual(w.PitchEmbed.statText("teacher").pts.length, 1, "게임만 해도 보임");
  const pg = r("pitch/index.html"); assert.ok(pg.includes("d.sec - (d.gsec || 0) + fr"), "서버 연습 요약에는 게임 시간을 두 번 안 셈");
  console.log("pitch-student-link: 연습+발성+게임 성장 ok");
}
