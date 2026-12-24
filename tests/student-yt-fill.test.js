// (12/24 사용자 '수강생 곡서랍 곡 입력이 강사랑 다른거야? 유튜브 링크를 붙여 넣으면 제목과 가수 인식') 수강생 앱도 선생님 앱과 같은 제목·가수 채우기
const fs = require("fs"), vm = require("vm"), assert = require("assert");
const R = (f) => fs.readFileSync(__dirname + "/../" + f, "utf8"), T = R("teacher/index.html"), S = R("student/index.html");
const fn = (src) => { const i = src.indexOf("function ytTitle(t, ch) {"); return src.slice(i, src.indexOf("\n}\n", i) + 3); };
assert.ok(fn(S).length > 500 && fn(S).replace(/\r/g, "") === fn(T).replace(/\r/g, ""), "수강생 앱 ytTitle = 선생님 앱 ytTitle(규칙이 갈라지지 않게)");
(async () => {
  const code = S.slice(S.indexOf("function ytTitle(t, ch) {"), S.indexOf("// (12/14 레슨 과제 곡) 노트의"));
  const el = {}; const $ = (id) => (el[id] = el[id] || { value: "", textContent: "" });
  let calls = 0, resp = { title: "가수이름 - 노래제목", author_name: "업로드채널" };
  const C = { $, SG: {}, URL, encodeURIComponent, console, fetch: async (u) => { calls++; assert.ok(u.startsWith("https://www.youtube.com/oembed?format=json&url=")); return { ok: !!resp, status: resp ? 200 : 404, json: async () => resp }; } };
  vm.createContext(C); vm.runInContext(code, C);
  $("sgY").value = "https://youtu.be/CCCCCCCCCCC?si=abcDEF123"; await C.sgYtFill();
  assert.deepStrictEqual([$("sgT").value, $("sgA").value], ["노래제목", "가수이름"], "youtu.be 공유 주소(?si=)도 제목·가수 채움");
  assert.ok(/채웠어요/.test($("sgYh").textContent));
  await C.sgYtFill(); assert.strictEqual(calls, 1, "같은 주소는 다시 안 물음");
  $("sgT").value = "내가 쓴 제목"; $("sgA").value = ""; $("sgY").value = "https://www.youtube.com/watch?v=AAAAAAAAAAA&t=3"; resp = { title: "Adele - Hello (Official Music Video)", author_name: "AdeleVEVO" }; await C.sgYtFill();
  assert.deepStrictEqual([$("sgT").value, $("sgA").value], ["내가 쓴 제목", "Adele"], "직접 쓴 칸은 그대로, 빈 칸만");
  $("sgT").value = $("sgA").value = ""; $("sgY").value = "https://m.youtube.com/shorts/BBBBBBBBBBB"; resp = null; await C.sgYtFill();
  assert.ok(/못 가져왔어요/.test($("sgYh").textContent) && !$("sgT").value, "못 가져오면 안내만(서버가 받은 뒤 채움)");
  $("sgY").value = "https://example.com/x"; await C.sgYtFill(); assert.ok(/유튜브 영상 주소가 아니에요/.test($("sgYh").textContent));
  assert.ok(S.includes('$("sgY").oninput = () => { clearTimeout(SG.ytT); SG.ytT = setTimeout(() => sgYtFill(), 400); };') && S.includes('<div id="sgYh"'), "입력·붙여넣기에 연결");
  // 선생님 앱: 수강생이 넣은 곡 보기
  assert.ok(T.includes('data-who="stu">🎓 수강생이 넣은 곡</button>') && T.includes('if (songLib.who === "stu") { const r = await (await api(') && T.includes("name='${STU_SONG_ROOT}' and 'root' in parents"), "원장 곡서랍에 '수강생이 넣은 곡' 칸(수강생노트 서버 폴더)");
  assert.ok(T.includes('id="smSongList">🎓 이 수강생이 넣은 곡 보기') && T.includes("songStuOpen(sid)"), "수강생 메뉴 → 그 수강생 곡");
  assert.ok(T.includes('${songLib.who === "stu" ? "" : `<button type="button" class="ghost small" data-sld'), "수강생 곡은 선생님 앱에서 안 지움(수강생 목록과 어긋나지 않게)");
  assert.ok(T.includes("${songStuName(d) ? ` · 🎓 ${esc(songStuName(d))}` : \"\"}"), "곡 줄에 수강생 이름");
  console.log("student-yt-fill ok");
})().catch((e) => { console.error(e); process.exit(1); });
