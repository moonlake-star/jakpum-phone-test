// (12/25 사용자 영상 '드래곤 누르면 게임 모드로 다시 들어가 한 번 더 눌러야 · 나갈 땐 또 이 모드 — NG · 놀이터 누르면 응원 메시지가 먼저')
// 실제 브라우저: 놀이터 게임 카드 → 그 게임이 바로 열림 · 게임을 닫으면 연습 창째 닫히고 놀이터로 · 놀이터는 게임이 응원보다 위
let chromium; try { ({ chromium } = require("playwright")); } catch { console.log("play-direct-game-e2e skip (playwright 없음)"); process.exit(0); }
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const ROOT = path.join(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".png": "image/png" };
const HARNESS = `<!doctype html><meta charset="utf-8"><body><div id="view"></div><script src="/brand.js"></script><script src="/play.js"></script><script src="/pitch-embed.js"></script>
<script>document.getElementById("view").innerHTML = Play.cardHtml({ lessons: [{ id: "L1", date: "2026-12-20", cheer: "응원합니다 오늘도 화이팅" }], status: null });</script>`;
(async () => {
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]);
    if (p === "/student/__h.html") { r.writeHead(200, { "Content-Type": "text/html" }); return r.end(HARNESS); }
    if (p.endsWith("/")) p += "index.html"; const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => srv.listen(0, ok)); const O = `http://localhost:${srv.address().port}`;
  let b; try { b = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"] }); } catch { console.log("play-direct-game-e2e skip (브라우저 없음)"); srv.close(); return; }
  const ctx = await b.newContext({ viewport: { width: 400, height: 800 } }); await ctx.grantPermissions(["microphone"], { origin: O });
  await ctx.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  const errs = []; ctx.on("weberror", (e) => errs.push(String(e.error()).slice(0, 200)));
  const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(O + "/student/__h.html");
  await p.evaluate(() => { const enc = (o) => btoa(JSON.stringify(o)).replace(/=+$/, ""); localStorage.setItem("sn_tok", JSON.stringify("x." + enc({ exp: Math.floor(Date.now() / 1000) + 3600, name: "t" }) + ".y")); localStorage.setItem("vn_me_notice2", "1"); });
  await p.reload(); await p.waitForTimeout(300);
  // 놀이터 순서: 게임(🎮)이 응원보다 위 · 응원은 접혀 있음(새로 열린 날만 펼침)
  const order = await p.evaluate(() => { const c = document.getElementById("playCard"), g = c.querySelector(".plEar"), ch = c.querySelector(".plCheer"); return { gameFirst: !ch || !!(g.compareDocumentPosition(ch) & Node.DOCUMENT_POSITION_FOLLOWING), details: !ch || ch.tagName === "DETAILS" }; });
  assert.ok(order.gameFirst && order.details, "놀이터: 게임이 응원보다 위, 응원은 접기: " + JSON.stringify(order));
  assert.deepStrictEqual(await p.$$eval("#playCard .gCard[data-pl^='go-']", (x) => x.map((e) => e.dataset.pl)), ["go-star", "go-vdef"], "카드마다 그 게임");
  // 스페이스 스타 카드 → 연습 창이 열리며 스타가 바로 시작(게임 목록에서 한 번 더 누를 필요 없음)
  await p.click("#playCard .gCard[data-pl='go-star']");
  const fr = await (await p.waitForSelector("#pitchEmb iframe")).contentFrame();
  for (let k = 0; k < 3; k++) { await fr.waitForTimeout(1200); const b0 = await fr.$("#voicePop button"); if (!b0) break; await b0.click(); }   // 처음 쓰는 폰: 목소리 고르기 창(고른 뒤 바로 게임)
  await fr.waitForFunction(() => window.StarVoice && StarVoice.isOpen(), null, { timeout: 15000 });
  assert.ok(await fr.evaluate(() => StarVoice.isOpen()), "스페이스 스타가 바로 열림");
  // 게임의 뒤로 → 연습 창째 닫히고 놀이터(직전 화면)
  await fr.click('[data-sv="back"]').catch(async () => { await fr.evaluate(() => document.querySelector('[data-sv="back"]').click()); });
  await p.waitForFunction(() => !document.getElementById("pitchEmb"), null, { timeout: 5000 });
  assert.ok(await p.$("#playCard"), "놀이터가 그대로 보임");
  // 보컬 드래곤도 같은 흐름(본체는 누를 때 내려받음)
  await p.click("#playCard .gCard[data-pl='go-vdef']");
  const fr2 = await (await p.waitForSelector("#pitchEmb iframe")).contentFrame();
  await fr2.waitForFunction(() => window.VocalDefense && VocalDefense.isOpen(), null, { timeout: 20000 });
  await fr2.waitForSelector('[data-v="back"]', { timeout: 10000 }); await fr2.evaluate(() => document.querySelector('[data-v="back"]').click());
  await p.waitForFunction(() => !document.getElementById("pitchEmb"), null, { timeout: 5000 });
  assert.ok(await p.$("#playCard"), "드래곤에서 나가도 놀이터");
  await b.close(); srv.close();
  assert.deepStrictEqual(errs.filter((e) => !/Failed to fetch|net::|NetworkError|AudioContext|NotAllowed/.test(e)), [], "화면 오류 없음");
  console.log("play-direct-game-e2e ok");
})().catch((e) => { console.error(e); process.exit(1); });
