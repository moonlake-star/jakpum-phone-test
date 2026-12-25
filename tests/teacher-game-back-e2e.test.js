// (12/25 사용자 '강사 앱에서도 게임에서 나가면 놀이터가 아닌 다른 화면으로 가는 문제 해결') 실제 브라우저: 선생님 앱에서 연습 천재(게임 목록 자동) → 게임 → 뒤로
// 기대: 게임 → 게임 목록(놀이터) → 선생님 앱(연습 화면을 거치지 않음) · 직접 게임 탭을 누른 경우는 예전처럼 게임 목록 → 연습 화면
let chromium; try { ({ chromium } = require("playwright")); } catch { console.log("teacher-game-back-e2e skip (playwright 없음)"); process.exit(0); }
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const ROOT = path.join(__dirname, ".."), TYPES = { ".html": "text/html", ".js": "text/javascript", ".webp": "image/webp" };
const H = `<!doctype html><meta charset="utf-8"><body><div id="app">선생님 화면</div><script src="/brand.js"></script><script src="/pitch-embed.js"></script>`;
(async () => {
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/teacher/__h.html") { r.writeHead(200, { "Content-Type": "text/html" }); return r.end(H); }
    if (p.endsWith("/")) p += "index.html"; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => srv.listen(0, ok)); const O = `http://localhost:${srv.address().port}`;
  let b; try { b = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"] }); } catch { console.log("teacher-game-back-e2e skip (브라우저 없음)"); srv.close(); return; }
  const ctx = await b.newContext({ viewport: { width: 400, height: 800 } }); await ctx.grantPermissions(["microphone"], { origin: O }); await ctx.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  const errs = []; ctx.on("weberror", (e) => errs.push(String(e.error()).slice(0, 150)));
  const p = await ctx.newPage(); await p.goto(O + "/teacher/__h.html"); await p.evaluate(() => localStorage.setItem("vn_me_notice2", "1"));
  const st = () => p.evaluate(() => { const f = document.querySelector("#pitchEmb iframe"), w = f && f.contentWindow; return { emb: !!f, list: w ? !w.document.getElementById("gameBox")?.hidden : null, vd: !!(w && w.VocalDefense && w.VocalDefense.isOpen()) }; });
  const open = async () => { await p.evaluate(() => PitchEmbed.open("teacher")); const fr = await (await p.waitForSelector("#pitchEmb iframe")).contentFrame(); await fr.waitForTimeout(2500);
    for (let k = 0; k < 3; k++) { const b0 = await fr.$("#voicePop button"); if (!b0) break; await b0.click(); await fr.waitForTimeout(800); } return fr; };
  // ① 직접 게임 탭을 누른 경우: 게임 목록에서 뒤로 = 연습 화면(예전 그대로)
  let fr = await open();
  await fr.evaluate(() => document.querySelector('#segMode [data-v="game"]').click()); await fr.waitForTimeout(800);
  assert.deepStrictEqual(await st(), { emb: true, list: true, vd: false });
  await p.evaluate(() => history.back()); await fr.waitForTimeout(1200); assert.deepStrictEqual(await st(), { emb: true, list: false, vd: false }, "직접 누른 게임 탭은 뒤로 = 연습 화면");
  // 게임을 하던 채로 연습 창을 닫음(다음엔 게임 목록이 자동으로 열림)
  await fr.evaluate(() => document.querySelector('#segMode [data-v="game"]').click()); await fr.waitForTimeout(600);
  await fr.evaluate(() => document.getElementById("userBtn").click()); await p.waitForFunction(() => !document.getElementById("pitchEmb"), null, { timeout: 5000 });   // 게임 탭에서 '← 닫기'
  // ② 다시 열면 게임 목록 자동 → 드래곤 → 뒤로 → 게임 목록 → 뒤로 → 선생님 화면
  fr = await open();
  assert.deepStrictEqual(await st(), { emb: true, list: true, vd: false }, "직전에 게임 → 게임 목록이 자동으로");
  await fr.evaluate(() => document.querySelector("#gameBox [data-vdef]").click()); await fr.waitForFunction(() => window.VocalDefense && VocalDefense.isOpen(), null, { timeout: 20000 });
  await p.evaluate(() => history.back()); await fr.waitForTimeout(1500);
  assert.deepStrictEqual(await st(), { emb: true, list: true, vd: false }, "게임에서 뒤로 = 게임 목록(놀이터)");
  await p.evaluate(() => history.back()); await p.waitForTimeout(1500);
  assert.strictEqual((await st()).emb, false, "게임 목록에서 뒤로 = 연습 화면을 거치지 않고 선생님 화면");
  assert.ok(await p.$("#app"));
  await b.close(); srv.close();
  assert.deepStrictEqual(errs, [], "화면 오류 없음");
  console.log("teacher-game-back-e2e ok");
})().catch((e) => { console.error(e); process.exit(1); });
