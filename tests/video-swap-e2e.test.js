// (12/31 사용자 '노래 영상의 보컬 음정 보정만 빠르게') 실제 브라우저: 영상에서 소리만 꺼내기 · 보정한 소리를 같은 자리에 넣기(화면 그대로) · 다른 영상은 거절
let chromium; try { ({ chromium } = require("playwright")); } catch { console.log("video-swap-e2e skip (playwright 없음)"); process.exit(0); }
const http = require("http"), fs = require("fs"), os = require("os"), path = require("path"), assert = require("assert"), { execFileSync } = require("child_process");
const T = require("./_teacher.js")();
assert.ok(T.includes('id="mkVid"') && T.includes("VideoSwap.swap(f, o.ch, o.sr") && T.includes("VideoSwap.extractAudio(it.one)") && T.includes("source_video: srcVideo"), "화면 연결"); assert.ok(T.includes("화질은 원본 그대로입니다."), "받는 곳에 화질 안내");
try { execFileSync("ffmpeg", ["-version"], { stdio: "ignore" }); } catch { console.log("video-swap-e2e skip (ffmpeg 없음)"); process.exit(0); }
const ROOT = path.join(__dirname, ".."), D = fs.mkdtempSync(path.join(os.tmpdir(), "vswap-")), ff = (...a) => execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...a], { maxBuffer: 1e9 });
const SR = 48000, N = 14 * SR, wav = (f, x) => { const b = Buffer.from(Float32Array.from(x).buffer); ff("-f", "f32le", "-ar", SR, "-ac", "1", "-i", path.join(D, "raw"), "-c:a", "pcm_f32le", f); };
const make = (seed) => { let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647 - 0.5, x = new Float32Array(N); let fq = 220, g = 1, ph = 0; for (let i = 0; i < N; i++) { if (i % 12000 === 0) { fq = 180 * 2 ** (Math.floor((rnd() + 0.5) * 18) / 12); g = 0.15 + (rnd() + 0.5) * 0.8; } ph += 2 * Math.PI * fq / SR; const k = i % 12000; x[i] = g * (0.3 * Math.sin(ph) + 0.15 * Math.sin(2 * ph) + 0.4 * rnd() * Math.exp(-k / 1500)); } return x; };
const put = (f, x) => { fs.writeFileSync(path.join(D, "raw"), Buffer.from(x.buffer)); wav(path.join(D, f), x); };
const A = make(7), B = make(991), SHIFT = 1500;   // 보정한 소리는 앞에 31ms가 더 붙어 있음(폰 소리 압축 여유 흉내)
put("a.wav", A); put("b.wav", B);
const fixed = new Float32Array(N + SHIFT); for (let i = 0; i < N; i++) fixed[i + SHIFT] = 0.7 * A[i] + 0.02 * Math.sin(i * 0.09); fs.writeFileSync(path.join(D, "fixed.f32"), Buffer.from(fixed.buffer));
const vid = (out, a, ...c) => ff("-f", "lavfi", "-i", "testsrc=s=320x240:r=30:d=14.5", "-itsoffset", "0.3", "-i", path.join(D, a), "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-bf", "2", "-pix_fmt", "yuv420p", ...c, path.join(D, out));
vid("song.mp4", "a.wav", "-c:a", "libopus"); vid("other.mp4", "b.wav", "-c:a", "libopus"); vid("phone.mp4", "a.wav", "-c:a", "aac"); ff("-f", "lavfi", "-i", "testsrc=s=64x64:d=1", "-pix_fmt", "yuv420p", path.join(D, "mute.mp4"));
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript" };
(async () => {
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split("?")[0]); if (u === "/teacher/t.html") { r.writeHead(200, { "Content-Type": "text/html" }); return r.end('<meta charset=utf-8><script src="../export/video-swap.js"></script>'); }
    const f = u.startsWith("/m/") ? path.join(D, path.basename(u)) : path.join(ROOT, u); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => srv.listen(0, ok));
  let b; try { b = await chromium.launch(); } catch { console.log("video-swap-e2e skip (브라우저 없음)"); srv.close(); return; }
  try {
    const p = await b.newPage(); await p.goto(`http://localhost:${srv.address().port}/teacher/t.html`);
    await p.evaluate(() => { window.F = async (n) => new File([await (await fetch("/m/" + n)).blob()], n, { type: "video/mp4" }); window.B64 = async (bl) => { const u = new Uint8Array(await bl.arrayBuffer()); let s = ""; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
      window.S = async (n) => { const x = new Float32Array(await (await fetch("/m/fixed.f32")).arrayBuffer()), r = await VideoSwap.swap(await F(n), [x, x], 48000); return { offset: r.offset, codec: r.codec, d: await B64(r.blob) }; }; });
    const ex = await p.evaluate(async () => { const r = await VideoSwap.extractAudio(await F("phone.mp4")); return { ext: r.ext, d: await B64(r.blob) }; });
    fs.writeFileSync(path.join(D, "ex.m4a"), Buffer.from(ex.d, "base64")); const h = (f, m) => execFileSync("ffmpeg", ["-loglevel", "error", "-i", path.join(D, f), "-map", m, "-c", "copy", "-f", "data", "-"], { maxBuffer: 1e9 });
    assert.strictEqual(ex.ext, ".m4a"); assert.ok(h("ex.m4a", "0:a").equals(h("phone.mp4", "0:a")), "소리는 다시 압축하지 않고 그대로"); assert.ok(fs.statSync(path.join(D, "ex.m4a")).size < fs.statSync(path.join(D, "phone.mp4")).size);
    const r = await p.evaluate(() => S("song.mp4")); fs.writeFileSync(path.join(D, "out.mp4"), Buffer.from(r.d, "base64"));
    const pts = (f) => execFileSync("ffprobe", ["-v", "error", "-select_streams", "v", "-show_entries", "packet=pts_time,size", "-of", "csv=p=0", path.join(D, f)]).toString();
    assert.strictEqual(pts("out.mp4"), pts("song.mp4"), "화면은 시각·크기까지 원본 그대로"); assert.ok(h("out.mp4", "0:v").equals(h("song.mp4", "0:v")), "화면 자료 그대로");
    const dec = (f) => { const o = execFileSync("ffmpeg", ["-loglevel", "error", "-i", path.join(D, f), "-map", "0:a", "-af", "aresample=async=1:first_pts=0", "-ac", "1", "-ar", "48000", "-f", "f32le", "-"], { maxBuffer: 1e9 }); return new Float32Array(o.buffer.slice(o.byteOffset, o.byteOffset + (o.length & ~3))); };
    const x = dec("song.mp4"), y = dec("out.mp4"); let best = -1, lag = 0; for (let l = -2400; l <= 2400; l += 4) { let s = 0, xx = 0, yy = 0; for (let i = 5 * SR; i < 8 * SR; i += 5) { const q = x[i], z = y[i + l]; s += q * z; xx += q * q; yy += z * z; } const c = s / Math.sqrt(xx * yy); if (c > best) { best = c; lag = l; } }
    console.log("맞춘 자리", r.offset.toFixed(4), "초 · 소리 어긋남", (lag / 48).toFixed(2), "ms · 닮음", best.toFixed(3), r.codec);
    assert.ok(best > 0.9 && Math.abs(lag) <= 240, "원래 소리와 5ms 안");
    for (const [f, w] of [["other.mp4", /이 곡을 찍은 영상이 아닌/], ["mute.mp4", /소리가 없/]]) { const e = await p.evaluate((n) => S(n).then(() => "", (e) => e.message), f); assert.ok(w.test(e), f + ": " + e); }
    // 실제 선생님 화면: 노래 영상을 담으면 소리만 올라가고 요청에 원래 영상 이름이 남음 · 못 꺼내면 예전처럼 파일째
    await p.route(/^https?:\/\/(?!localhost)/, (q) => q.abort()); await p.goto(`http://localhost:${srv.address().port}/teacher/index.html`); await p.waitForTimeout(600);
    const up = await p.evaluate(async () => { const F = async (n, m) => new File([await (await fetch("/m/" + n)).blob()], n, { type: m }), ups = []; cfg = { students: { S: { name: "시험" } } }; let req = null;
      mkFolder = async () => "f"; newFolder = async () => "f"; uploadFile = async (d, n, f) => { ups.push([n, f.size]); return "id"; }; writeJSON = async (a, b, q) => { req = q; return "r"; };
      const go = async (f) => { await mkUploadOne("S", { mode: "single", one: f, title: "곡" }, { id: "b" }, () => {}); return { n: ups.pop(), v: req.source_video || null, sn: req.source_name, size: f.size }; };
      return [await go(await F("phone.mp4", "video/mp4")), await go(await F("ex.m4a", "audio/mp4")), await go(new File(["엉뚱한 자료"], "깨진.mp4", { type: "video/mp4" }))]; });
    assert.ok(up[0].sn === "곡_원본녹음.m4a" && up[0].v.name === "phone.mp4" && up[0].n[1] < up[0].size, JSON.stringify(up[0]));
    assert.ok(up[1].v === null && up[1].n[1] === up[1].size, "소리 파일은 그대로"); assert.ok(up[2].sn === "곡_원본녹음.mp4" && up[2].n[1] === up[2].size, "못 꺼내면 파일째");
    if (process.env.SHOT) { const lab = T.match(/<div class="mkdPh"[\s\S]*?id="mkPhoneT"><\/div><\/div>/)[0].replace(/\$\{r\.mode[\s\S]*?`(<label[\s\S]*?<\/p>)` : ""\}/, "$1").replace(/\$\{r\.source_video[^}]*\}/, "눈이내리네.mp4"); await p.setViewportSize({ width: 400, height: 300 });
      await p.evaluate((h) => { document.body.innerHTML = `<div class="card mkDone" style="margin:16px"><h3>완성본</h3>${h}</div>`; }, lab); await p.screenshot({ path: process.env.SHOT }); }
    console.log("video swap e2e ok");
  } finally { await b.close(); srv.close(); fs.rmSync(D, { recursive: true, force: true }); }
})().catch((e) => { console.error(e); process.exit(1); });
