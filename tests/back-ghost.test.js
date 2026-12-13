// (12/13 사용자 '뒤로 밀었는데 가끔 그대로 — 근본 해결') 닫아도 화면이 안 바뀌는 칸(이미 끝난 창의 남은 기록)은 건너뛰고 한 칸 더 뒤로
const fs = require("fs"), path = require("path"), assert = require("assert");
let JSDOM; try { ({ JSDOM } = require("jsdom")); } catch { console.log("back-ghost: jsdom 없음(건너뜀)"); process.exit(0); }
const br = fs.readFileSync(path.join(__dirname, "../brand.js"), "utf8"), P = fs.readFileSync(path.join(__dirname, "../pitch/index.html"), "utf8");
assert.ok(P.includes("if (n === 0) { try { history.back(); } catch (e) {} }"), "연습 천재(앱 안 창)도 같은 규칙");
const dom = new JSDOM("<!doctype html><body><div id=a>A</div></body>", { url: "https://x.test/student/", runScripts: "outside-only", pretendToBeVisual: true });
const w = dom.window; w.eval(br);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const log = [];
  w.Brand.layer(() => { log.push("real"); w.document.getElementById("a").textContent = "B"; });   // 진짜 창(닫으면 화면이 바뀜)
  w.Brand.layer(() => { log.push("ghost"); });                                                  // 이미 사라진 창의 남은 칸(닫아도 그대로)
  const len0 = w.history.length; w.history.back(); await wait(400);
  assert.deepStrictEqual(log, ["ghost", "real"], "빈 칸을 건너뛰고 진짜 창까지 한 번의 뒤로로 닫힘: " + log);
  assert.strictEqual(w.document.getElementById("a").textContent, "B");
  log.length = 0; w.Brand.layer(() => { log.push("real2"); w.document.body.append("x"); }); w.history.back(); await wait(400);
  assert.deepStrictEqual(log, ["real2"], "보이는 변화가 있으면 한 칸만");
  console.log("back-ghost ok", len0);
})().catch((e) => { console.error(e); process.exit(1); });
