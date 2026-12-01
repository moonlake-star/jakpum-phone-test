// (12/01 사용자 '일반 앱처럼 foreground는 바로') 결제·수강 상태·목표곡·성장 공유·리포트 '맞아요'는 화면 먼저, 저장은 배경(실패하면 되돌림)
const fs = require("fs"), assert = require("assert");
const s = fs.readFileSync(__dirname + "/../teacher/index.html", "utf8");
assert(/function cfgOpt\(fn, onFail\)/.test(s), "cfgOpt 있음");
const body = s.slice(s.indexOf("function cfgOpt("), s.indexOf("function cfgOpt(") + 600);
assert(/fn\(cfg\)/.test(body) && /bgWrite\(\(\) => cfgUpdate\(fn\)\)/.test(body) && /되돌렸어요/.test(body), "먼저 반영·배경 저장·실패 시 되돌림");
for (const k of ["x.payments = paySort", "x.enroll = JSON.parse", "x.growth_show = show", "x.goal = goal"]) {
  const i = s.indexOf(k); assert(i > 0, k);
  const pre = s.slice(Math.max(0, i - 400), i);
  assert(/cfgOpt\(|const fn = \(l\)/.test(pre) && !/await cfgUpdate\(l => \{[^]*$/.test(pre.slice(pre.lastIndexOf("cfgOpt") > 0 ? pre.lastIndexOf("cfgOpt") : 0)), k + " 는 cfgOpt로");
}
assert(/b\.textContent = "✓ 확인됨"; if \(badge\)/.test(s), "리포트 맞아요 즉시 표시");
// cfgOpt 동작: 로컬 먼저 바뀌고, 실패하면 되돌림
global.cfg = { students: { A: { n: 1 } } }; Object.defineProperty(cfg, "_configId", { value: "C", enumerable: false });
let msgs = []; global.toast = (m) => msgs.push(m); global.errMsg = (e) => e.message; global.__quiet = 0;
const src = body.slice(0, body.indexOf("\nif (typeof addEventListener"));
const bg = s.slice(s.indexOf("let bgPending = 0;"), s.indexOf("if (typeof addEventListener"));
const mk = new Function("cfgUpdate", bg + src + "; return { cfgOpt, get cfg() { return cfg; } };");
(async () => {
  const fail = mk(async () => { throw new Error("네트워크"); });
  const p = fail.cfgOpt(l => { l.students.A.n = 2; });
  assert.strictEqual(cfg.students.A.n, 2, "누르는 즉시 반영");
  await p.catch(() => {});
  assert.strictEqual(cfg.students.A.n, 1, "실패하면 되돌림"); assert.strictEqual(cfg._configId, "C");
  assert(msgs.some(m => /되돌렸어요/.test(m)));
  console.log("cfg-optimistic ok");
})().catch(e => { console.error(e); process.exit(1); });
