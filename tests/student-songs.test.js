// (12/13 사용자 '곡서랍을 원하는 수강생에게 사용권한 — 듣기·연습 + 곡 넣기') 원장 스위치 · 목록 올리기 · 수강생 곡서랍 화면
const fs = require("fs"), path = require("path"), assert = require("assert");
const T = require("./_teacher.js")(), S = fs.readFileSync(path.join(__dirname, "../student/index.html"), "utf8");
assert.ok(T.includes('id="smSongs"') && T.includes('portal("t_songs_ok", { sid, on: want })') && T.includes("on = j.songs_ok[sid] === true;"), "원장 스위치(기본 꺼짐)");
assert.ok(T.includes('portal("t_song_cat", { items })') && !T.slice(T.indexOf("async function songCatPush("), T.indexOf("async function songCatPush(") + 3000).includes("openLink(") && T.includes("if (isStaffApp() || songLib.who) return null;"), "원장 곡서랍만 올리고 파일 열기");
assert.ok(S.includes("${data.songs_ok || data.songs_sent ? `<button class=\"card\" id=\"goSongs\"") && S.includes('call("songs")') && S.includes('call("song_add", { youtube: y, title: t, artist: a })'), "수강생 화면");
// (12/13 코덱스 P1) 허용한 수강생이 모두 꺼지면 열어 둔 링크를 거둠 · 못 연 파일이 있으면 다음에 다시
assert.ok(T.includes("async function songCatUnpublish()") && T.includes("permissions/anyoneWithLink") && T.includes('if ((LS.get("vn_songcat_pub") || []).length) await songCatUnpublish()'), "(12/13 사용자 \'링크 공개 수정해\') 공개 안 함 · 예전에 연 링크는 닫음 · 모두 꺼지면 링크 닫기");
assert.ok(S.includes('call("song_file", { id, ...(src.share ? { share: src.share } : src.folder ? { folder: src.folder } : { f: src.f }) })') && !/fetch\(driveUrl\(x\.sj\)/.test(S), "음원·곡 정보는 서버(권한 확인)를 거쳐서만");
assert.ok(S.includes('call("song_get", SG.src)'), "(코덱스 P1) 내 곡 song.json은 공개 안 하고 서버가 읽어 줌");
// (12/13 사용자 '선생님 앱의 곡서랍 기능을 그대로, 권한만 온/오프') 곡 화면 = 선생님 앱과 같은 songdeck.js
assert.ok(/<script src="\.\.\/songdeck\.js\?v=[\w-]+"><\/script>/.test(S) && /<script src="\.\.\/songdeck\.js\?v=[\w-]+"><\/script>/.test(fs.readFileSync(path.join(__dirname, "../teacher/index.html"), "utf8")), "두 앱 모두 같은 songdeck.js");
{ const a = S.indexOf("const toast = (m) => snToast(m);"), b = S.indexOf("function timeline() {"); assert.ok(a > 0 && b > a);
  const els = {}, ls = {}, calls = [], fetched = [];
  const mkEl = (id) => ({ id, innerHTML: "", style: {}, children: [], appendChild(c) { this.children.push(c); }, scrollIntoView() {}, querySelector: () => null, set onchange(f) { this._oc = f; }, get onchange() { return this._oc; } });
  els.sgPl = mkEl("sgPl");
  const ctx = { console, JSON, Date, Number, String, Promise, setTimeout, clearTimeout, URL: { createObjectURL: () => "", revokeObjectURL() {} }, Error, TypeError,
    HTMLMediaElement: class {}, snToast() {}, esc: (x) => String(x), SG: { cur: null }, driveUrl: (id) => "https://d/" + id + "?alt=media&key=K",
    localStorage: { getItem: (k) => ls[k] ?? null, setItem: (k, v) => { ls[k] = String(v); } },
    document: { getElementById: (id) => els[id] || null, querySelectorAll: () => [], addEventListener() {}, createElement: () => mkEl("x"), documentElement: { getAttribute: () => null }, head: { appendChild() {} }, body: { appendChild() {} } },
    fetch: async (u) => { throw new Error("공개 링크로 받으면 안 됨: " + u); },
    call: async (a, x) => { fetched.push([a, x]); if (a === "song_get") return x.f || x.share ? { d: { title: "봄날", stems: { mr: "M1", voc: "V1", orig: "O1" }, lyrics: [{ t: 1, s: "가사" }], analysis: { chords: [] }, bpm: 90, dur: 200 } } : { d: {} };
      if (a === "song_file") return { b64: Buffer.from("abc").toString("base64"), mime: "audio/mpeg" }; return {}; },
    atob: (b) => Buffer.from(b, "base64").toString("binary"), Uint8Array, Blob: class { constructor(p, o) { this.p = p; this.type = o.type; } },
    caches: { open: async () => ({ match: async () => null, put: async () => {} }), delete: async () => true }, Response: class { constructor(b) { this.b = b; } },
    songDeck: (el, ids, o) => calls.push({ ids, o }) };
  ctx.$ = (id) => ctx.document.getElementById(id); ctx.window = ctx;
  const vm = require("vm"); vm.createContext(ctx); vm.runInContext(S.slice(a, b) + "; this.songsPlay = songsPlay; this.readBlob = readBlob;", ctx);
  (async () => {
    await ctx.songsPlay({ f: "F1", t: "봄날", a: "BTS", mr: "M1", voc: "V1", sj: "J1", mrb: "MB", vl: "VL" }, false);
    assert.ok(fetched[0][0] === "song_get" && fetched[0][1].f === "F1", "선생님 앱이 쓰는 song.json을 서버가 읽어 줌(곡 폴더로 확인)");
    let c = calls.pop(); assert.strictEqual(JSON.stringify(c.ids), JSON.stringify({ mr: "M1", voc: "V1", orig: "O1" })); assert.ok(c.o.lyrics.length === 1 && c.o.analysis && c.o.bpm === 90 && c.o.name === "봄날", "가사·코드·박자 그대로");
    assert.ok(c.o.lyricsTry && !c.o.onKeyReq && !c.o.onWebUser && !c.o.onLyrics, "수강생은 서버 곡 파일을 안 바꿈(가사 자동 찾기·키 파일 요청·악보 넣기 없음)");
    c.o.onVol(40); c.o.onEdits({ 3: "Am" }); assert.deepStrictEqual(JSON.parse(ls.sgx_x_F1), { vol: 40, edits: { 3: "Am" } }, "내 설정은 이 폰에만");
    ls.sgx_x_F1 = JSON.stringify({ vol: 40, edits: { 3: "Am" }, bv: true });
    await ctx.songsPlay({ f: "F1", t: "봄날", mr: "M1", voc: "V1", sj: "J1", mrb: "MB", vl: "VL" }, false);
    c = calls.pop(); assert.ok(c.ids.mr === "MB" && c.ids.voc === "VL" && c.o.bv === true && c.o.vol === 40 && c.o.edits[3] === "Am", "코러스 남기기·내 설정 다시 적용");
    await ctx.songsPlay({ f: "F2", t: "x", mr: "M2", voc: "V2" }, true); c = calls.pop(); assert.ok(c.ids.mr === "M2" && !c.o.bv && !/sgBvC/.test(c.o.head), "song.json·코러스 파일이 없으면 기본 재생만");
    ctx.SG.src = { f: "F1" }; const bl = await ctx.readBlob("X9"); const fc = fetched.pop();
    assert.ok(fc[0] === "song_file" && fc[1].id === "X9" && fc[1].f === "F1" && bl.type === "audio/mpeg" && bl.p[0].length === 3, "음원은 서버가 권한 확인 뒤 넘겨 줌");
    // (12/13 곡 공유) 선생님이 보낸 곡: 보낸 기록(share)으로만 곡 정보·파일을 받음
    await ctx.songsPlay({ share: "h1", t: "보낸 곡", by: "원장님" }, "share"); c = calls.pop(); const g2 = fetched.filter(z => z[0] === "song_get").pop();
    assert.ok(g2[1].share === "h1" && c.ids.mr === "M1", "보낸 곡 열기");
    const bl2 = await ctx.readBlob("Y1"), fc2 = fetched.pop(); assert.ok(fc2[0] === "song_file" && fc2[1].share === "h1", "보낸 곡 파일도 share로");
    console.log("student-songs ok");
  })().catch((e) => { console.error(e); process.exit(1); });
}

// (12/13 사용자 '역할 간 곡 공유 — 모두 구현 · 취소 기능은 필요 없음')
{ const T = require("./_teacher.js")(), S = require("fs").readFileSync(__dirname + "/../student/index.html", "utf8"), assert = require("assert");
  assert.ok(T.includes('portal("t_song_send", { sids: pick') && T.includes("data-slst") && T.includes('portal("t_song_inbox")') && T.includes("readBlob: rb"), "선생님: 수강생에게 보내기 · 수강생이 보낸 곡(서버 경유 듣기)");
  assert.ok(!/t_song_unsend|보낸 것 취소/.test(T), "보낸 걸 취소하는 기능 없음(사용자)");
  assert.ok(S.includes('call("song_send", { folder: b.dataset.sgs') && S.includes('call("song_hide", { share: b.dataset.sgh })') && S.includes("🎓 선생님이 보낸 곡"), "수강생: 선생님께 보내기 · 보낸 곡 목록·빼기");
  assert.ok(require("fs").readFileSync(__dirname + "/../songdeck.js", "utf8").includes("(o.readBlob || readBlob)(ids[k], false, true)"), "곡 화면이 받은 곡은 서버로 받기");
  assert.ok(T.includes(">🎵 곡서랍 기능 사용 허용 <span"), "버튼 이름(사용자)");
  console.log("song-share ok"); }

// (12/13) 수강생이 보낸 곡 = 레슨 전 브리핑 '하고 싶은 곡'(접힌 한 줄 안 · 목록 위 높이 안 바뀜)
{ const T = require("./_teacher.js")(), assert = require("assert");
  assert.ok(T.includes('<div id="stuBrief"></div><div id="stuWish"></div></details>') && T.includes("async function paintWish(sid)") && T.includes("paintWish(sid).catch(() => {});"), "브리핑 안 하고 싶은 곡");
  console.log("brief-wish ok"); }
// (12/14 사용자 '레슨 과제에 곡 붙이기') 추천 곡을 곡서랍에서 고르면 노트 공개·예약 때 그 수강생에게 곡도 함께 · 수강생 노트에서 바로 MR 연습
{ const T = require("./_teacher.js")(), S = require("fs").readFileSync(__dirname + "/../student/index.html", "utf8"), assert = require("assert"), vm = require("vm");
  assert.ok(T.includes("data-pvlib") && T.includes("function noteSongPick(me, done)") && T.includes('...(rv.song.lib?.mr ? { lib: true } : {})'), "선생님: 곡서랍에서 고르기 · 노트엔 표시만(파일 id 안 실음)");
  assert.strictEqual((T.match(/typeof noteSongShare === "function"\) noteSongShare\(/g) || []).length, 2, "지금 공개·예약 공개 둘 다");
  const a = T.indexOf("function noteSongShare("), b = T.indexOf("async function songSendSheet(");
  const sent = []; const ctx = { portal: async (act, body) => (sent.push([act, body]), { n: 1 }), isStaffApp: () => false, cfg: {}, toast() {}, errMsg: String };
  vm.createContext(ctx); vm.runInContext(T.slice(a, b), ctx);
  ctx.noteSongShare("S1", { song: { title: "봄날", artist: "BTS", lib: { sj: "J", mr: "M", voc: "V" } } }, { song: { title: "봄날" }, date: "2026-12-14" });
  ctx.noteSongShare("S1", { no_song: true, song: { title: "x", lib: { mr: "M" } } }, { song: null });
  assert.ok(sent.length === 1 && sent[0][0] === "t_song_send" && sent[0][1].sids[0] === "S1" && sent[0][1].item.mr === "M" && /레슨 과제/.test(sent[0][1].note), "공개 때 한 번 · 추천 곡 뺐으면 안 보냄");
  assert.ok(S.includes('data-songlib="${esc(song.title)}"') && S.includes("function songsWant(j)"), "수강생: 노트에서 '앱에서 MR로 연습' → 그 곡 바로");
  console.log("note-song ok"); }
