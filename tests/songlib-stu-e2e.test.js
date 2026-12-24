// (12/24 사용자 '수강생의 곡서랍 내역은 왜 안 보이지 · 잘 작동하는지 확실히 체크') 선생님 앱 실제 브라우저: 🎓 수강생이 넣은 곡 칸 · 수강생 메뉴 → 그 수강생 곡
let chromium; try { ({ chromium } = require("playwright")); } catch { console.log("songlib-stu-e2e skip (playwright 없음)"); process.exit(0); }
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const ROOT = path.join(__dirname, "..");
const CFG = { system: { db_backup: "DB" }, students: { S_A: { name: "테스트가", folder: "F1", sub: {} }, S_B: { name: "테스트나", folder: "F3", sub: {} } } };
const SONG = (sid, t, a, st) => ({ id: "s" + t, title: t, artist: a, status: st, by: "student", sid, youtube: "https://youtu.be/x", stems: st === "done" ? { mr: "MR1", voc: "VO1" } : {}, dur: 200, updated: "2026-12-24T11:00:00Z" });
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/json" };
(async () => {
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => srv.listen(0, ok)); const B = `http://localhost:${srv.address().port}/teacher/`;
  let b; try { b = await chromium.launch(); } catch (e) { console.log("songlib-stu-e2e skip (브라우저 없음)"); srv.close(); return; }
  const ctx = await b.newContext(), p = await ctx.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await ctx.route(/^https?:\/\/(?!localhost)/, async (r) => { const u = decodeURIComponent(r.request().url());
    if (!/googleapis\.com/.test(u)) return r.abort();
    if (/files\/CFG\?alt=media/.test(u)) return r.fulfill({ json: CFG });
    if (/name='작품보컬노트_수강생곡서랍' and 'root' in parents/.test(u)) return r.fulfill({ json: { files: [{ id: "STUR" }] } });
    if (/'STUR' in parents/.test(u)) return r.fulfill({ json: { files: [{ id: "SF1", name: "S_A_유튜브", mimeType: "application/vnd.google-apps.folder" }, { id: "SF2", name: "S_B_곡", mimeType: "application/vnd.google-apps.folder" }] } });
    if (/name='song.json' and trashed=false/.test(u)) return r.fulfill({ json: { files: [{ id: "J1", parents: ["SF1"], modifiedTime: "t1" }, { id: "J2", parents: ["SF2"], modifiedTime: "t2" }] } });
    if (/files\/J1\?alt=media/.test(u)) return r.fulfill({ json: SONG("S_A", "노래제목", "가수이름", "done") });
    if (/files\/J2\?alt=media/.test(u)) return r.fulfill({ json: SONG("S_B", "Hello", "Adele", "home_wait") });
    return r.fulfill({ json: /files\?/.test(u) ? { files: [] } : {} }); });
  await p.goto(B + "index.html");
  await p.evaluate(() => { localStorage.clear(); const S = (k, v) => localStorage.setItem(k, JSON.stringify(v)); S("vn_tok", { t: "x", exp: Date.now() + 3e6 }); S("vn_hint", "a@b"); S("vn_cfg_id", "CFG"); });
  await p.goto(B); await p.waitForTimeout(2000);
  await p.evaluate(() => openSongs()); await p.waitForTimeout(1500);
  assert.ok(await p.$('[data-who="stu"]'), "원장 곡서랍에 '🎓 수강생이 넣은 곡' 버튼(강사가 없어도)");
  await p.click('[data-who="stu"]'); await p.waitForTimeout(2500);
  let txt = await p.$eval("#slList", (e) => e.innerText);
  assert.ok(/노래제목/.test(txt) && /테스트가/.test(txt) && /Hello/.test(txt) && /테스트나/.test(txt), "수강생 곡 두 곡 + 수강생 이름: " + txt.slice(0, 200));
  assert.strictEqual(await p.$eval("#slAdd", (e) => e.closest(".card").style.display), "none", "수강생 곡 칸에선 곡 넣기 숨김");
  assert.strictEqual(await p.$$eval("#slList [data-sld]", (x) => x.length), 0, "지우기 버튼 없음");
  // 수강생 메뉴 → 그 수강생 곡만
  await p.evaluate(() => { renderList(); }); await p.waitForTimeout(800);
  await p.evaluate(() => { songLib.who = ""; songLib.q = ""; stuMenu("S_B"); }); await p.waitForTimeout(500);
  assert.ok(await p.$("#smSongList"), "수강생 메뉴에 '이 수강생이 넣은 곡 보기'");
  await p.click("#smSongList"); await p.waitForTimeout(2500);
  txt = await p.$eval("#slList", (e) => e.innerText);
  assert.ok(/Hello/.test(txt) && !/노래제목/.test(txt), "그 수강생 곡만: " + txt.slice(0, 200));
  await p.evaluate(() => goBack()); await p.waitForTimeout(800);
  assert.deepStrictEqual(await p.evaluate(() => [songLib.who, songLib.q]), ["", ""], "나가면 내 곡서랍·검색어 원래대로");
  await b.close(); srv.close();
  const bad = errs.filter((e) => !/Failed to fetch|net::|NetworkError|드라이브/.test(e)); assert.deepStrictEqual(bad, [], "화면 오류 없음");
  console.log("songlib-stu-e2e ok");
})().catch((e) => { console.error(e); process.exit(1); });
