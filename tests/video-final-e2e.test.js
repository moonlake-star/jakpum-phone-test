// (12/31 사용자 '최종 렌더링 파일을 한 개건 여러 개건 업로드만 하면 자동으로 보정된 사운드가 영상에 넣어져 나오게') 실제 선생님 화면: 완성 영상 칸에 두 개 → 소리만 올라감 → 완성되면 '음정만 바꾼 소리'로 각각 저장
let chromium; try { ({ chromium } = require("playwright")); } catch { console.log("video-final-e2e skip (playwright 없음)"); process.exit(0); }
const http = require("http"), fs = require("fs"), os = require("os"), path = require("path"), assert = require("assert"), { execFileSync } = require("child_process");
try { execFileSync("ffmpeg", ["-version"], { stdio: "ignore" }); } catch { console.log("video-final-e2e skip (ffmpeg 없음)"); process.exit(0); }
const ROOT = path.join(__dirname, ".."), D = fs.mkdtempSync(path.join(os.tmpdir(), "vfin-")), ff = (...a) => execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...a], { maxBuffer: 1e9 });
const song = (k) => `aevalsrc='0.4*sin(2*PI*(200+${k}*floor(mod(t*t*3,7)))*t)*(0.3+0.7*mod(floor(t*t*${k}/20),3)/2)':s=48000:d=10`;
ff("-f", "lavfi", "-i", "testsrc=s=320x240:r=30:d=10", "-f", "lavfi", "-i", song(40), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "libopus", path.join(D, "A.mp4"));
ff("-f", "lavfi", "-i", "testsrc2=s=320x240:r=30:d=10", "-f", "lavfi", "-i", song(57), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-ac", "2", "-c:a", "pcm_s16le", path.join(D, "B.mov"));   // 편집 프로그램의 무압축 소리 mov
for (const [v, w] of [["A.mp4", "A"], ["B.mov", "B"]]) { ff("-i", path.join(D, v), "-vn", "-ac", "2", "-af", "volume=0.8", "-c:a", "pcm_s24le", path.join(D, `${w}_mix_final.wav`)); }
ff("-f", "lavfi", "-i", "anoisesrc=d=10:a=0.1", "-ac", "2", path.join(D, "fx.wav"));   // EQ·리버브가 들어간 메이크업 완성본 자리 — 완성 영상엔 쓰면 안 됨
const raw = (f) => execFileSync("ffmpeg", ["-loglevel", "error", "-i", f, "-map", "0:v", "-c", "copy", "-bsf:v", "h264_mp4toannexb", "-f", "h264", "-"], { maxBuffer: 1e9 });
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json" };
(async () => {
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split("?")[0]), f = u.startsWith("/m/") ? path.join(D, path.basename(u)) : path.join(ROOT, u); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    if (u === "/teacher/index.html") { r.writeHead(200, { "Content-Type": "text/html" }); return r.end(fs.readFileSync(f, "utf8").replace(/const (readBlob|readJSON|list) =/g, "let $1 =")); } r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => srv.listen(0, ok));
  let b; try { b = await chromium.launch({ env: { ...process.env, LANG: "C.UTF-8", LC_ALL: "C.UTF-8" } }); } catch { console.log("video-final-e2e skip (브라우저 없음)"); srv.close(); return; }
  try {
    const ctx = await b.newContext({ viewport: { width: 400, height: 860 }, acceptDownloads: true, serviceWorkers: "block" }); await ctx.route(/^https?:\/\/(?!localhost)/, (q) => q.abort());
    const p = await ctx.newPage(); p.on("pageerror", (e) => console.log("화면 오류", e.message)); await p.goto(`http://localhost:${srv.address().port}/teacher/index.html`);
    await p.evaluate(() => { window.ST = "queued"; window.REQ = {}; window.UP = []; let n = 0; cfg = { students: { S: { name: "시험" } } }; mkFolder = async () => "f"; newFolder = async (nm) => "F" + (++n); kick = () => {}; mkWatch = () => {}; guessTitle = (x) => x.replace(/\.wav$/, "");
      uploadFile = async (d, nm, f, on) => { on?.(1); UP.push([nm, f.size, f.type]); return "u" + UP.length; }; writeJSON = async (d, nm, q) => { const id = "R" + d; REQ[id] = { ...q, _f: d }; return id; };
      readJSON = async (id) => ({ ...REQ[id], status: window.ST }); list = async (d) => { const w = Object.values(REQ).findIndex(q => q._f === d) ? "B" : "A"; return [{ name: "mix.wav", id: "fx" }, { name: "mix.mp3", id: "fx" }, { name: "mix_final.wav", id: w + "_mix_final" }]; }; readBlob = async (id) => (await fetch("/m/" + id + ".wav")).blob();
      for (const e of [...document.body.children]) if (/splash|load/i.test(e.id + e.className) || e.querySelector?.("[id^=v]")) e.style.display = "none"; for (const i of ["mkQ", "mkRun"]) { document.getElementById(i)?.remove(); const d = document.createElement("div"); d.id = i; document.body.prepend(d); } mkQPaint("S"); });
    await p.click('[data-mkm="final"]'); assert.ok((await p.textContent("#mkQ")).includes("노래 음정만")); assert.strictEqual(await p.evaluate(() => { const k = document.querySelector(".mkqSeg"); return k.scrollWidth <= k.clientWidth && [...k.children].every(b => b.scrollWidth <= b.clientWidth + 1); }), true, "폰 폭에서 단추 글자가 안 잘림");
    fs.writeFileSync(path.join(D, "메모.txt"), "x"); await p.setInputFiles("#mkPick", [path.join(D, "A.mp4"), path.join(D, "B.mov"), path.join(D, "메모.txt")]); assert.strictEqual(await p.locator(".mkqC").count(), 2, "영상이 아닌 파일은 뺌"); if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
    await p.click("#mkGoAll"); await p.waitForSelector("#vaPop", { timeout: 20000 });
    const R = await p.evaluate(() => ({ req: Object.values(REQ), up: UP, va: vaList(), pop: document.getElementById("vaPop").textContent }));
    assert.ok(R.req.length === 2 && R.req.every(q => q.video_final === true && q.mode === "single" && q.source_video.dur === 10), JSON.stringify(R.req)); assert.ok(R.up[0][0].endsWith(".m4a") && R.up[1][0].endsWith(".wav") && R.up[1][1] > 1.9e6 && R.up[1][1] < 2e6, "무압축 소리는 wav로 그대로 " + JSON.stringify(R.up)); assert.ok(R.pop.includes("2개"));
    const got = []; p.on("download", (d) => got.push(d)); await p.evaluate(() => { window.ST = "done"; vaRun(); }); for (let i = 0; i < 80 && got.length < 2; i++) await p.waitForTimeout(250);
    assert.deepStrictEqual(got.map(d => d.suggestedFilename()), ["A_음정보정.mp4", "B_음정보정.mp4"]);   // 맞추기(align)가 통과했다 = 잡음(fx)이 아니라 음정만 바꾼 소리를 씀
    for (const [i, v] of ["A.mp4", "B.mov"].entries()) { const f = path.join(D, i + ".mp4"); await got[i].saveAs(f); assert.ok(raw(f).equals(raw(path.join(D, v))), v + " 화면 그대로"); }
    await p.waitForFunction(() => !vaBusy && !vaList().length);
    assert.strictEqual(await p.evaluate(() => { MKQ.S = undefined; return mkQOf("S").mode; }), "final", "다음에도 완성 영상 칸으로");
    console.log("video final e2e ok");
  } finally { await b.close(); srv.close(); fs.rmSync(D, { recursive: true, force: true }); }
})().catch((e) => { console.error(e); process.exit(1); });
