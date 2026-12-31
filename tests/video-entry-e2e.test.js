// (12/31 사용자 '영상 편집자가 김재우 강사야') teacher/?go=video → 원장은 원장 칸, 강사는 그 강사 본인 칸의 '완성 영상'이 바로 열림 · 더보기 메뉴에서도 · 뒤로 = 목록
let chromium; try { ({ chromium } = require("playwright")); } catch { console.log("video-entry-e2e skip (playwright 없음)"); process.exit(0); }
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const ROOT = path.join(__dirname, "..");
const CFG = { students: { S1: { name: "가", folder: "F1", sub: { "02_레슨": "L1" } }, S2: { name: "나", folder: "F2", sub: { "02_레슨": "L2" } }, K1: { name: "강사(선생님)", folder: "F3", status: "teacher", teacher_id: "T1", sub: {} }, O1: { name: "원장(선생님)", folder: "F4", status: "teacher", sub: {} } } };
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/json" };
(async () => {
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => srv.listen(0, ok)); const B = `http://localhost:${srv.address().port}/teacher/`;
  let b; try { b = await chromium.launch(); } catch (e) { console.log("video-entry-e2e skip (브라우저 없음)", e.message.slice(0, 80)); srv.close(); return; }
  const errs = [];
  async function app({ expire = false } = {}) {
    const ctx = await b.newContext(), p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message));
    await ctx.route(/^https?:\/\/(?!localhost)/, async (r) => { const u = decodeURIComponent(r.request().url());
      if (!/googleapis\.com/.test(u)) return r.abort();
      if (/files\/CFG\?alt=media/.test(u)) return r.fulfill({ json: CFG });
      if (/'L1' in parents/.test(u)) return r.fulfill({ json: { files: [{ id: "LES1", name: "2026-12-20_레슨", mimeType: "application/vnd.google-apps.folder", modifiedTime: "2026-12-20T00:00:00Z" }] } });
      return r.fulfill({ json: /files\?/.test(u) ? { files: [] } : {} }); });
    // 나중에 등록한 길이 먼저 — 구글 로그인 가짜는 맨 뒤에
    await ctx.route(/accounts\.google\.com/, (r) => r.fulfill({ contentType: "text/javascript", body: "window.google={accounts:{oauth2:{initTokenClient:(c)=>({requestAccessToken(){setTimeout(()=>c.callback({access_token:'y',expires_in:3600}),50)}})}}};" }));
    await p.goto(B + "index.html");
    await p.evaluate(() => { localStorage.clear(); const S = (k, v) => localStorage.setItem(k, JSON.stringify(v)); S("vn_tok", { t: "x", exp: Date.now() + 3e6 }); S("vn_hint", "a@b"); S("vn_cfg_id", "CFG"); });
    await p.goto(B); await p.waitForTimeout(2000);   // 한 번 열어 저장본(목록·수강생 자료) 만들기
    if (expire) await p.evaluate(() => localStorage.setItem("vn_tok", JSON.stringify({ t: "x", exp: Date.now() - 1000 })));
    return { ctx, p };
  }
  const W = async (p) => { await p.waitForFunction(() => typeof stuCur !== "undefined" && stuCur && stuCur.tab === "mk" && document.querySelector('#mkQ [data-mkm="final"].on'), null, { timeout: 20000 }); return p.evaluate(() => stuCur.sid); };
  { const { ctx, p } = await app(); await p.goto(B + "?go=video"); assert.strictEqual(await W(p), "O1", "원장 → 원장 칸(강사 칸이 아님)"); if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT }); await ctx.close(); }
  { const { ctx, p } = await app({ expire: true }); await p.goto(B + "?go=video"); await p.waitForTimeout(800); await p.mouse.click(200, 300); assert.strictEqual(await W(p), "O1", "로그인이 끝난 상태에서도"); await ctx.close(); }
  { const { ctx, p } = await app(); await p.evaluate(() => { const s = cfg.students; cfg = { ...cfg, role: "teacher", staff_id: "T1", students: { S1: s.S1, K1: s.K1 } }; openVideoFix(); }); assert.strictEqual(await W(p), "K1", "강사 → 본인 칸");
    await p.evaluate(() => { delete cfg.students.K1; openVideoFix(); }); await p.waitForTimeout(500); assert.ok((await p.textContent("body")).includes("강사 관리에서"), "작업칸이 없으면 안내"); await ctx.close(); }
  { const { ctx, p } = await app(); await p.evaluate(() => { LS.set("vn_tab", "more"); renderList(); }); await p.waitForTimeout(800); await p.click("#vidFixBtn"); assert.strictEqual(await W(p), "O1"); await ctx.close(); }
  assert.strictEqual(await (async () => { const { ctx, p } = await app(); const v = await p.evaluate(() => { cfg.system = null; mkEta.model = null; return mkEstimate({ mode: "single", dur: 180 }); }); await ctx.close(); return v > 300 && v < 400; })(), true, "강사 화면 예상 시간도 길이를 반영");
  await b.close(); srv.close(); console.log("video entry e2e ok");
})().catch((e) => { console.error(e); process.exit(1); });
