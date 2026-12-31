// (12/31 사용자 '업로드만 하면, 처리가 완료되면 자동으로 다운로드까지') 실제 선생님 화면: ① 켜 둔 채 완료 → 저절로 저장 ② 앱을 닫았다 다시 열어도 영상을 다시 고르지 않고 저장 ③ 취소·실패 처리
let chromium; try { ({ chromium } = require("playwright")); } catch { console.log("video-auto-e2e skip (playwright 없음)"); process.exit(0); }
const http = require("http"), fs = require("fs"), os = require("os"), path = require("path"), assert = require("assert"), { execFileSync } = require("child_process");
try { execFileSync("ffmpeg", ["-version"], { stdio: "ignore" }); } catch { console.log("video-auto-e2e skip (ffmpeg 없음)"); process.exit(0); }
const ROOT = path.join(__dirname, ".."), D = fs.mkdtempSync(path.join(os.tmpdir(), "vauto-")), ff = (...a) => execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...a], { maxBuffer: 1e9 });
ff("-f", "lavfi", "-i", "testsrc=s=320x240:r=30:d=12", "-f", "lavfi", "-i", "aevalsrc='0.4*sin(2*PI*(220+40*floor(mod(t*t*3,7)))*t)*(0.3+0.7*mod(floor(t*t*2),3)/2)':s=48000:d=12", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "libopus", path.join(D, "song.mp4"));
ff("-i", path.join(D, "song.mp4"), "-ac", "2", "-af", "volume=0.7", "-c:a", "pcm_s24le", path.join(D, "mix.wav"));
const raw = (f) => execFileSync("ffmpeg", ["-loglevel", "error", "-i", f, "-map", "0:v", "-c", "copy", "-f", "data", "-"], { maxBuffer: 1e9 });
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json" };
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split("?")[0]); const f = u.startsWith("/m/") ? path.join(D, path.basename(u)) : path.join(ROOT, u); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } if (u === "/teacher/index.html") { r.writeHead(200, { "Content-Type": "text/html" }); return r.end(fs.readFileSync(f, "utf8").replace(/const (readBlob|readJSON|list) =/g, "let $1 =")); }   /* 시험에서 드라이브 읽기만 바꿔 끼움 */ r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => srv.listen(0, ok));
  let b; try { b = await chromium.launch({ env: { ...process.env, LANG: "C.UTF-8", LC_ALL: "C.UTF-8" } }); } catch { console.log("video-auto-e2e skip (브라우저 없음)"); srv.close(); return; }
  try {
    const ctx = await b.newContext({ viewport: { width: 400, height: 800 }, userAgent: "Mozilla/5.0 (Linux; Android 16; SM-S936N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0 Mobile Safari/537.36", acceptDownloads: true, serviceWorkers: "block" }); await ctx.route(/^https?:\/\/(?!localhost)/, (q) => q.abort());
    const open = async (status) => { const p = await ctx.newPage(); p.on("pageerror", (e) => console.log("화면 오류", e.message)); await p.goto(`http://localhost:${srv.address().port}/teacher/index.html`);
      await p.evaluate((st) => { window.ST = st; readJSON = async () => ({ status: window.ST, title: "눈이 내리네" }); list = async () => [{ name: "mix.mp3", id: "x" }, { name: "mix.wav", id: "mix" }]; readBlob = async (id) => (await fetch("/m/" + id + ".wav")).blob();
        window.left = async () => { const o = []; for await (const k of (await vaDir()).keys()) if (k.startsWith("vnv-")) o.push(k); return [vaList().length, o.length]; };
        window.keep = async () => vaKeep({ reqId: "R1", sid: "S1", folder: { id: "F" }, req: { title: "눈이 내리네" } }, new File([await (await fetch("/m/song.mp4")).blob()], "song.mp4", { type: "video/mp4" })); }, status); return p; };
    const T = require("./_teacher.js")(); assert.ok(T.includes("vaKeep(job, it.one); vids++;") && T.includes("if (vids) vaPop(vids,"), "올린 뒤 안내창 연결");
    const check = async (d, w) => { assert.strictEqual(d.suggestedFilename(), "눈이 내리네_보정영상.mp4", w); const f = path.join(D, "out.mp4"); await d.saveAs(f); assert.ok(raw(f).equals(raw(path.join(D, "song.mp4"))), w + ": 화면 그대로"); assert.ok(/Audio:/.test(require("child_process").spawnSync("ffmpeg", ["-i", f]).stderr.toString()), w + ": 소리 있음"); };
    // ① 켜 둔 채
    let p = await open("working"); await p.evaluate(() => keep()); assert.deepStrictEqual(await p.evaluate(() => left()), [1, 1]); await p.evaluate(() => vaRun()); assert.deepStrictEqual(await p.evaluate(() => left()), [1, 1], "아직 처리 중이면 기다림");
    assert.ok((await p.textContent("#mkBar")).includes("앱을 종료하지 마세요"), "기다리는 동안 안내 줄");
    // 다 올린 순간 큰 안내창: 단추와 뒤로 가기 둘 다 그 창만 닫고 원래 화면에 남음
    for (const how of ["단추", "뒤로"]) { await p.evaluate(() => { window.AF = 0; window.U0 = location.href; vaPop(1, () => { window.AF++; }); }); assert.ok((await p.textContent("#vaPop")).includes("앱을 종료하지 마세요") && (await p.textContent("#vaPop")).includes("다른 앱은 사용하셔도 됩니다")); if (process.env.SHOT && how === "단추") await p.screenshot({ path: process.env.SHOT.replace(".png", "-pop.png") });
      if (how === "단추") await p.click("#vaPop button"); else await p.evaluate(() => history.back()); await p.waitForFunction(() => !document.getElementById("vaPop") && window.AF === 1); await p.waitForTimeout(200); assert.ok(await p.evaluate(() => location.href === window.U0), how); }
    // 뒤로 가면 들리지 않는 소리로 깨어 있음 · 앞에선 0
    assert.strictEqual(await p.evaluate(() => vaHumC.c.state + vaHumC.g.gain.value), "running0"); const hide = (v) => p.evaluate((v) => { Object.defineProperty(document, "visibilityState", { configurable: true, get: () => v }); document.dispatchEvent(new Event("visibilitychange")); }, v);
    await hide("hidden"); assert.ok(await p.evaluate(() => vaHumC.g.gain.value > 0.0003 && vaHumC.g.gain.value < 0.001), "뒤에 있을 때만 켬");   // 이 상태(뒤)에서 그대로 완료·저장
    // 진행 막대·예상 완료 시각(안내창·아래 줄) · 3분 곡 예상은 요청 시각 + 모형 시간 + 30초
    { const P = await p.evaluate(() => { mkEta.model = { queue_s: 60, sep: { n: 5, a: 200, b: 0.5 } }; mkEta.at = Date.now(); mkwData.R1 = { req: { mode: "single", dur: 180, status: "working", requested_at: new Date(Date.now() - 190e3).toISOString(), progress: { pct: 30 } } }; mkBarPaint(); return vaProg(); });
      assert.ok(P.pct === 54 && /(오전|오후) \d+:\d\d쯤 완료 예정 · 약 3분 남음/.test(P.txt), JSON.stringify(P)); const t = await p.textContent("#vaKeepOn"); assert.ok(t.includes("54%") && t.includes("쯤 완료 예정"));
      await p.evaluate(() => vaPop(1)); assert.ok((await p.textContent("#vaPopP")).includes("쯤 완료 예정")); if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT.replace(".png", "-prog.png") });
      await p.evaluate(() => { mkwData.R1.req.requested_at = new Date(Date.now() - 900e3).toISOString(); mkBarPaint(); }); assert.ok((await p.textContent("#vaPopP")).includes("마무리하는 중"), "예상 시간이 지나도 엉뚱한 시각을 안 보임"); }   // 안내창을 연 채 완료되면 완료 창으로 바뀜
    await p.evaluate(() => { window.NT = []; Object.defineProperty(Notification, "permission", { configurable: true, get: () => "granted" }); navigator.serviceWorker.getRegistration = async () => ({ showNotification: async (t, o) => NT.push([t, o]) }); const c0 = vaChime; vaChime = () => { window.CH = c0(); }; });
    let [d] = await Promise.all([p.waitForEvent("download", { timeout: 30000 }), p.evaluate(() => { window.ST = "done"; vaRun(); })]); await check(d, "켜 둠"); await p.waitForFunction(() => !vaBusy); assert.deepStrictEqual(await p.evaluate(() => left()), [0, 0], "저장 뒤 사본 지움"); assert.ok(await p.evaluate(() => vaHumC === null), "끝나면 끔"); await hide("visible");
    await p.waitForSelector("#vaFin");
    { const n = await p.evaluate(() => ({ nt: NT, ch: window.CH, pop: !!document.getElementById("vaPop"), fin: document.getElementById("vaFin")?.textContent || "" })); assert.ok(n.ch === true && n.nt.length === 1 && n.nt[0][1].body.includes("눈이 내리네") && n.nt[0][1].tag === "makeup", "소리·기기 알림"); assert.strictEqual(n.nt[0][1].data.url, "./?go=stu&sid=S1&tab=mk&mk=R1", "알림을 누르면 그 곡 화면"); assert.ok(!n.pop && n.fin.includes("영상이 저장됐어요"));
      if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT.replace(".png", "-fin.png") }); await p.waitForTimeout(300); await p.evaluate(() => history.back()); await p.waitForFunction(() => !document.getElementById("vaFin")); assert.ok(await p.evaluate(() => location.pathname.endsWith("/teacher/index.html"))); }
    assert.ok((await p.textContent("#mkBar")).includes("영상 저장됨")); if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
    // ② 닫았다 다시 열기 — 영상은 폰 안 사본에서
    await p.evaluate(() => { window.ST = "working"; return keep(); }); await p.close(); p = await open("done"); const w2 = p.waitForEvent("download", { timeout: 30000 }); d = await w2; await check(d, "다시 열기"); await p.waitForFunction(() => !vaBusy && !vaList().length);
    // ③ 취소하면 사본 삭제 · 실패는 '다시'를 위해 남김 · 사본이 없어지면 안내하고 그만둠
    await p.evaluate(async () => { window.ST = "working"; await keep(); window.ST = "error"; await vaRun(); }); assert.ok(await p.evaluate(() => !document.getElementById("vaKeepOn")), "실패한 곡은 켜 두라고 안 함"); assert.deepStrictEqual(await p.evaluate(() => left()), [1, 1]);
    await p.evaluate(async () => { window.ST = "canceled"; await vaRun(); }); assert.deepStrictEqual(await p.evaluate(() => left()), [0, 0]);
    await p.evaluate(async () => { window.ST = "done"; vaSave([{ reqId: "없음", folderId: "F", title: "곡", at: Date.now() }]); await vaRun(); }); assert.ok((await p.textContent("#mkBar")).includes("내 영상에 넣어 받기")); assert.strictEqual(await p.evaluate(() => vaList().length), 0);
    // 컴퓨터(맥북·노트북)에서는 컴퓨터 말로
    const pc = await b.newPage({ userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0 Safari/537.36" }); await pc.route(/^https?:\/\/(?!localhost)/, (q) => q.abort()); await pc.goto(`http://localhost:${srv.address().port}/teacher/index.html`);
    // 기기·허용 상태마다 실제로 되는 알림만 안내
    const say = (ua, perm) => pc.evaluate(([ua, perm]) => { Object.defineProperty(navigator, "userAgent", { configurable: true, get: () => ua }); Object.defineProperty(Notification, "permission", { configurable: true, get: () => perm }); return vaAlertTxt().replace(/<[^>]+>/g, ""); }, [ua, perm]), MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/143.0 Safari/537.36", WIN = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/143.0 Safari/537.36", AND = "Mozilla/5.0 (Linux; Android 16) Chrome/143.0 Mobile Safari/537.36";
    assert.ok((await say(WIN, "granted")).includes("윈도우 알림과 소리") && (await say(AND, "granted")).includes("폰 알림과 소리")); { const t = await say(WIN, "denied"); assert.ok(t.includes("소리로 알려") && t.includes("꺼져 있어요") && !t.includes("알림과 소리")); } assert.ok((await say(AND, "default")).includes("허용하시면")); assert.ok((await say(MAC, "granted")).includes("맥 알림과 소리"));
    await pc.evaluate(() => vaPop(1)); assert.ok((await pc.textContent("#vaPopN")).includes("맥 알림과 소리")); const pt = await pc.textContent("#vaPop"); assert.ok(pt.includes("이 창을 닫지 마세요") && pt.includes("이 컴퓨터에 저절로 저장") && !pt.includes("폰에"), pt); if (process.env.SHOT) await pc.screenshot({ path: process.env.SHOT.replace(".png", "-pc.png") });
    console.log("video auto e2e ok");
  } finally { await b.close(); srv.close(); fs.rmSync(D, { recursive: true, force: true }); }
})().catch((e) => { console.error(e); process.exit(1); });
