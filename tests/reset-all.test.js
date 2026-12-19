// (11/09 01:47 사용자 고) 되돌리기 버튼 2개로 정리: 음표 창 '↺ 이 음' · 일괄 보정 '↺ 곡 전체 처음으로'(확인 창 + 작업 기록 한 칸 → ↶로 복구)
const assert = require("assert"), fs = require("fs"), path = require("path");
const T = fs.readFileSync(path.join(__dirname, "..", "tune.js"), "utf8"), A = fs.readFileSync(path.join(__dirname, "..", "adv.js"), "utf8"), H = require("./_teacher.js")();
assert.ok(T.includes('class="tfOrg" data-r') && T.includes(">↺ 되돌리기</button>") && T.includes(">🎤 원음</button>") && !T.includes(">↺ 이 음"), "음표 창 버튼 이름(11/09 11:14 \'이 음\'→\'원본\')");
assert.ok(T.includes("st.resetAll = () =>") && T.includes('hist.S.push(o.histEmpty); hist.L.push("🗑 모든 고침 지움")') && T.includes("await step(hist.S.length - 1, true)"), "기록 한 칸 + 같은 되돌리기 길로 적용");
assert.ok(T.includes("<b>모든 고침을 지우고 처음 상태로 돌릴까요?</b>") && T.includes('if (now_ === o.histEmpty) { tip("이미 처음 상태예요")'), "확인 창 · 이미 처음이면 안 쌓음");
// histEmpty는 앱 histGet이 아무 고침 없을 때 내는 글자와 같아야 함(같아야 '이미 처음' 판단·↶ 복구가 맞음)
const r = {}; const histGet = () => JSON.stringify({ fx: r.target_fixes || [], te: r.time_edits || [], ne: r.note_edits || null });
assert.ok(H.includes('const histGet = () => JSON.stringify({ fx: r.target_fixes || [], te: r.time_edits || [], ne: r.note_edits || null, ...((r.octave_marks || []).length ? { om: r.octave_marks } : {}), ...(mkBackFx(r).length ? { bk: mkBackFx(r) } : {}), ...(mkBackTe(r).length ? { bt: mkBackTe(r) } : {}), ...(r.backing?.note_edits ? { bn: r.backing.note_edits } : {}), ...(tc && tnSnap() !== tn0 ? { tn: JSON.parse(tnSnap()) } : {}) }, (k_, v_) => (k_ && k_[0] === "_" ? undefined : v_));'), "옥타브 표시 없으면 예전과 같은 글자(12/13)");
assert.strictEqual(histGet(), JSON.stringify({ fx: [], te: [], ne: null })); assert.ok(H.includes("histEmpty: JSON.stringify({ fx: [], te: [], ne: null })"));
assert.ok(T.includes('if (k === "rst") { shut(); setTimeout(() => { if (!(typeof st.resetAll === "function" && st.resetAll()) && T) { try { T.resetDetail(st, cv); }'), "곡 메뉴 → 처음 상태로(기록 없는 화면은 디테일만)");
assert.ok(T.includes('data-cf="2">지우고 완성본도 새로 만들기') && T.includes('if (k === "2" && canMk) {') && T.includes("고침만 지우기"), "(11/11) 지우기만 / 지우고 완성본도 새로 — 고를 수 있게");
console.log("reset-all ok");

// (12/19 사용자 'ai 주석 지운 것도 undo 히스토리에') 주석은 처음 연 상태와 다를 때만 기록 글자에 들어감(예전 기록과 그대로 이어짐) · 지움·고침·추가 = ↶ 한 칸
{ const H2 = require("fs").readFileSync(require("path").join(__dirname, "..", "teacher", "index.html"), "utf8");
  assert.ok(H2.includes("tn0 = tnSnap()") && H2.includes('hr_(`💬 주석 지움') && H2.includes('cv._histRec("💬 주석 고침")') && H2.includes('cv._histRec("💬 주석 추가")'), "주석 기록");
  assert.ok(H2.includes(`js !== '{"fx":[],"te":[],"ne":null}'`), "'모든 고침 지움'은 주석을 안 건드림"); console.log("note hist ok"); }
