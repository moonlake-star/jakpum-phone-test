// (12/24 사용자 '여전히 알림을 누르면 해당 페이지로 안 열림 — 모두 세세하게 찾아서 다 연결해놔') 실제 브라우저 재현 시험
// 선생님 앱을 실제 크롬에 띄우고 구글 드라이브를 가짜로 붙여, 알림이 열 수 있는 모든 경우(첫 실행·열린 앱·출입증 끝남·아이폰 우편함)에 그 화면이 보이는지 확인
// playwright가 없는 곳(CI 등)에서는 건너뜀 — 클라우드 세션·윈드 서버에서 실행
let chromium; try { ({ chromium } = require("playwright")); } catch { console.log("push-e2e skip (playwright 없음)"); process.exit(0); }
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const ROOT = path.join(__dirname, "..");
const CFG = { students: { S1: { name: "가", folder: "F1", sub: { "02_레슨": "L1" } }, S2: { name: "나", folder: "F2", sub: { "02_레슨": "L2" } } } };
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/json" };
(async () => {
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => srv.listen(0, ok)); const B = `http://localhost:${srv.address().port}/teacher/`;
  let b; try { b = await chromium.launch(); } catch (e) { console.log("push-e2e skip (브라우저 없음)", e.message.slice(0, 80)); srv.close(); return; }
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
  const st = (p) => p.evaluate(() => ({ v: [...document.querySelectorAll("[id^=v]")].filter((e) => /^v[A-Z]/.test(e.id) && !e.classList.contains("hidden") && e.offsetParent !== null).map((e) => e.id).join(","),
    stu: typeof stuCur !== "undefined" && stuCur ? stuCur.sid + "/" + stuCur.tab : "", bar: document.getElementById("resumeBar")?.textContent || "" }));
  const W = (p, ms = 2500) => p.waitForTimeout(ms);
  const cold = [["?go=stu&sid=S1&tab=subs", "vStu", "S1/subs"], ["?go=lesson&sid=S1&lesson=LES1", "vLesson", "S1/lesson"], ["?brief=S1", "vStu", "S1/lesson"], ["?go=cal", "vCal", ""], ["?go=songs", "vSongs", ""], ["?go=stu&sid=S2&tab=mk", "vStu", "S2/mk"]];
  for (const expire of [false, true]) for (const [q, v, s] of cold) {
    const { ctx, p } = await app({ expire }); await p.goto(B + q); await W(p); const r = await st(p);
    assert.strictEqual(r.v, v, `첫 실행 ${q} (출입증 ${expire ? "끝남" : "있음"}) → ${v}: ${JSON.stringify(r)}`); if (s) assert.strictEqual(r.stu, s, q);
    if (expire) assert.ok(/알림 화면/.test(r.bar), "출입증 끝남: 그 화면 + 연결 안내 띠");
    await ctx.close(); }
  { const { ctx, p } = await app({ expire: true }); await p.goto(B + "?go=stu&sid=S1&tab=subs"); await W(p); await p.mouse.click(200, 300); await p.waitForFunction(() => !document.getElementById("resumeBar"), null, { timeout: 15000 }).catch(() => {}); await W(p, 1500);
    const r = await st(p); assert.deepStrictEqual([r.v, r.stu, r.bar], ["vStu", "S1/subs", ""], "출입증 끝남 → 한 번 누르면 연결 뒤에도 그 화면"); await ctx.close(); }
  const send = (p, q, id) => p.evaluate(([q, id]) => navigator.serviceWorker.dispatchEvent(new MessageEvent("message", { data: { type: "vn-open", id, url: location.origin + "/teacher/" + q + "&nid=" + id } })), [q, id]);
  { const { ctx, p } = await app(); await send(p, "?go=stu&sid=S2&tab=lesson", "m1"); await W(p); assert.deepStrictEqual((await st(p)).stu, "S2/lesson", "열린 앱(목록) → 그 수강생");
    await p.evaluate(() => openSongs()); await W(p, 800); await send(p, "?go=stu&sid=S1&tab=subs", "m2"); await W(p); let r = await st(p); assert.deepStrictEqual([r.v, r.stu], ["vStu", "S1/subs"], "열린 앱(곡서랍) → 그 화면");
    await send(p, "?go=cal", "m2"); await W(p, 800); r = await st(p); assert.strictEqual(r.v, "vStu", "같은 알림 번호는 한 번만"); await ctx.close(); }
  { const { ctx, p } = await app(); await p.evaluate(() => localStorage.setItem("vn_tok", JSON.stringify({ t: "x", exp: Date.now() - 1000 })));
    await send(p, "?go=stu&sid=S1&tab=growth", "m3"); await W(p); const r = await st(p); assert.deepStrictEqual([r.v, r.stu], ["vStu", "S1/growth"], "열린 앱 + 출입증 끝남 → 저장본으로 그 화면"); assert.ok(/알림 화면/.test(r.bar)); await ctx.close(); }
  const post = (p, q, id, ago = 0) => p.evaluate(async ([q, id, ago]) => { const c = await caches.open("vn-deep"); await c.put("./__deep", new Response(JSON.stringify({ url: location.origin + "/teacher/" + q + "&nid=" + id, id, at: Date.now() - ago }))); }, [q, id, ago]);
  { const { ctx, p } = await app(); await post(p, "?go=stu&sid=S1&tab=growth", "u1"); await p.goto(B); await W(p); let r = await st(p);
    assert.deepStrictEqual([r.v, r.stu], ["vStu", "S1/growth"], "우편함: 아이폰이 주소 없이 첫 화면으로 열어도 그 화면");
    await p.evaluate(() => renderList()); await post(p, "?go=cal", "u2"); await p.evaluate(() => document.dispatchEvent(new Event("visibilitychange"))); await W(p); r = await st(p); assert.strictEqual(r.v, "vCal", "우편함: 앱이 다시 보일 때(메시지 사라짐)");
    await p.evaluate(() => renderList()); await W(p, 500); await post(p, "?go=songs", "u3", 5 * 60e3); await p.evaluate(() => document.dispatchEvent(new Event("visibilitychange"))); await W(p, 1500); r = await st(p); assert.strictEqual(r.v, "vList", "3분 지난 우편은 안 엶");
    await ctx.close(); }
  { const { ctx, p } = await app({ expire: true }); await post(p, "?go=stu&sid=S2&tab=lesson", "u4"); await p.goto(B); await W(p); const r = await st(p);
    assert.deepStrictEqual([r.v, r.stu], ["vStu", "S2/lesson"], "출입증 끝남 + 우편함"); assert.ok(/알림 화면/.test(r.bar)); await ctx.close(); }
  await b.close(); srv.close();
  const bad = errs.filter((e) => !/Failed to fetch|net::|NetworkError|드라이브|연결 대기/.test(e)); assert.deepStrictEqual(bad, [], "화면 오류 없음");
  console.log("push-e2e ok");
})().catch((e) => { console.error(e); process.exit(1); });
