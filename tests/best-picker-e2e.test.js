// (12/24 사용자 '베스트 구간 직접 선택 — 들어보고 시작과 끝 고르는 걸 더 효율적이고 편리하게') 실제 브라우저 시험
// 지금을 시작으로 · ▶시작/▶끝 미리듣기(끝은 잘리는 곳에서 멈춤) · ±초 멈추면 그 자리 미리듣기 · 🎵 길게 누르면 노래 덩어리 통째로 · 막대 위 노래 표시
let chromium; try { ({ chromium } = require("playwright")); } catch { console.log("best-picker-e2e skip (playwright 없음)"); process.exit(0); }
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const ROOT = path.join(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/json" };
(async () => {
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => srv.listen(0, ok));
  let b; try { b = await chromium.launch(); } catch { console.log("best-picker-e2e skip (브라우저 없음)"); srv.close(); return; }
  const ctx = await b.newContext({ hasTouch: true, viewport: { width: 400, height: 800 } }), p = await ctx.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await ctx.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await p.goto(`http://localhost:${srv.address().port}/teacher/index.html`); await p.waitForTimeout(800);
  await p.evaluate(() => {
    window.__plays = [];
    playAt = async (t) => { window.__plays.push({ t: Math.round(t * 10) / 10, end: hlPlay && hlPlay.end != null ? Math.round(hlPlay.end * 10) / 10 : null }); };
    const S = (a, b, sp, tx) => ({ start: a, end: b, speaker: sp, text: tx });
    cur = { review: { speakers: { T: "teacher", M: "singing", S: "student" }, manual: [] }, segs: [
      S(0, 5, "T", "자 이번엔 처음부터 끝까지 한 번 불러 볼게요"), S(6, 12, "M", "사랑한다는 말은"), S(13, 20, "M", "하지 않아도 그대"), S(21, 30, "M", "눈빛만으로 알 수 있어요"),
      S(31, 35, "T", "좋아요 근데 고음에서 조금 더 열어 볼게요"), S(36, 44, "M", "바람이 불어오는 곳"), S(45, 52, "M", "그곳으로 가네")], clips: [] };
    cur.summary = { duration_sec: 60 };
    openBestPicker({ a: 6, b: 30 });
  });
  await p.waitForTimeout(300);
  const st = () => p.evaluate(() => [document.getElementById("mbA").textContent, document.getElementById("mbB").textContent]);
  assert.deepStrictEqual(await st(), ["0:06", "0:30"]);
  // ▶ 끝: 3초 전부터 끝에서 멈춤 · ▶ 시작: 4초
  await p.click('[data-mbpk="b"]'); await p.click('[data-mbpk="a"]');
  let pl = await p.evaluate(() => window.__plays.splice(0));
  assert.deepStrictEqual(pl, [{ t: 27, end: 30 }, { t: 6, end: 10 }], "끝 미리듣기 = 27~30초(잘리는 곳에서 멈춤) · 시작 미리듣기 = 6~10초: " + JSON.stringify(pl));
  // 막대 위 노래 표시(초록)
  assert.ok(await p.$$eval(".mbRg .mbRgB", (x) => x.length) >= 3, "노래 줄이 막대 위에 보임");
  // ±1초 누르고 떼면 0.55초 뒤 그 자리 미리듣기
  const nb = await p.$('[data-mbn="b+"]'), bx = await nb.boundingBox();
  await p.mouse.move(bx.x + 5, bx.y + 5); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(900);
  assert.deepStrictEqual((await st())[1], "0:31"); pl = await p.evaluate(() => window.__plays.splice(0));
  assert.deepStrictEqual(pl, [{ t: 28, end: 31 }], "끝 +1초 뒤 끝 미리듣기: " + JSON.stringify(pl));
  // 🎵 줄 길게 누르기 → 노래 덩어리 통째로(선생님 말에서 끊김)
  const seg = await p.$('.mbSeg[data-i="5"]'); const sb = await seg.boundingBox();
  await p.evaluate(({ x, y }) => { const el = document.elementFromPoint(x, y); const t = new Touch({ identifier: 1, target: el, clientX: x, clientY: y });
    el.dispatchEvent(new TouchEvent("touchstart", { touches: [t], changedTouches: [t], bubbles: true })); setTimeout(() => el.dispatchEvent(new TouchEvent("touchend", { touches: [], changedTouches: [t], bubbles: true })), 650); }, { x: sb.x + 20, y: sb.y + sb.height / 2 });
  await p.waitForTimeout(900);
  assert.deepStrictEqual(await st(), ["0:36", "0:52"], "두 번째 노래 덩어리 36~52초");
  pl = await p.evaluate(() => window.__plays.splice(0)); assert.strictEqual(pl[0].t, 36, "고르면 처음부터 들려줌");
  // 지금을 시작으로(듣는 중)
  await p.evaluate(() => { chunkStart = 0; Object.defineProperty(full, "currentTime", { configurable: true, get: () => 40.26 }); Object.defineProperty(full, "paused", { configurable: true, get: () => false }); });
  await p.click('[data-mb="hereA"]'); assert.deepStrictEqual((await st())[0], "0:40.3", "듣는 중 누른 곳이 시작");
  assert.deepStrictEqual(await p.evaluate(() => window.__plays.length), 0, "듣는 중이면 재생은 그대로 이어감");
  await b.close(); srv.close();
  assert.deepStrictEqual(errs.filter((e) => !/Failed to fetch|net::|NetworkError/.test(e)), [], "화면 오류 없음");
  console.log("best-picker-e2e ok");
})().catch((e) => { console.error(e); process.exit(1); });
