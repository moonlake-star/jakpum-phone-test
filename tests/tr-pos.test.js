// (12/05 사용자 '뒤이어짐 마이너스·앞이어짐 플러스') 이어짐을 앞 음 안(일찍)·뒤 음 안(늦게)으로 옮기는 값 — 서버 note_edits tr_pos와 같은 규칙
const fs = require("fs"), assert = require("assert"), vm = require("vm");
const T = fs.readFileSync(__dirname + "/../tune.js", "utf8"), A = fs.readFileSync(__dirname + "/../adv.js", "utf8");
assert.ok(/sc\("앞이어짐", prevB \? P\(\{ t0: prevB\.t0, t1: prevB\.t1 \}, "tr_in"\)[^\n]*min: -800/.test(T), "앞이어짐: 음수(오른쪽으로 끎)까지");
assert.ok(/sc\("뒤이어짐", nextOk \? P\(b, "tr_out"\)[^\n]*min: -800/.test(T), "뒤이어짐: 음수까지");
const win = { document: { addEventListener() {}, createElement: () => ({ style: {}, classList: { add() {} }, appendChild() {}, addEventListener() {}, setAttribute() {} }), querySelector: () => null, body: { appendChild() {} } }, setTimeout: () => 0, clearTimeout() {}, console };
win.window = win; vm.createContext(win);
try { vm.runInContext(A, win); } catch (e) {}
const TA = win.TuneAdv || (win.window && win.window.TuneAdv);
assert.ok(TA && TA.v4Param, "adv.js 불러옴");
{
  const st = {}, cv = { pts: [], levels: [] }, b = { t0: 1, t1: 2 };
  const out = TA.v4Param(st, cv, b, "tr_out"), inn = TA.v4Param(st, cv, b, "tr_in");
  out.set(-200); let n = TA.state(st).ne.notes[0]; assert.ok(n.tr_ms === 200 && n.tr_pos === "a", "뒤이어짐 −200 = 200ms, 앞 음 안");
  assert.strictEqual(out.get(), -200); assert.strictEqual(inn.get(), 200, "같은 경계를 앞이어짐 칸에서 보면 길이만(가운데 아님 표시 없음)");
  inn.set(-300); n = TA.state(st).ne.notes[0]; assert.ok(n.tr_ms === 300 && n.tr_pos === "b", "앞이어짐 + = 뒤 음 안");
  inn.set(100); n = TA.state(st).ne.notes[0]; assert.ok(n.tr_ms === 100 && !("tr_pos" in n), "양수 = 예전처럼 경계 가운데");
  out.set(0); assert.ok(!TA.state(st).ne.notes.length, "0 = 고침 없음");
}
assert.ok(A.includes('n.tr_pos === "a" ? after[0] - w'), "미리보기도 서버와 같은 자리 규칙");
console.log("ok");
