// (12/17 사용자 '홈에도 곡서랍 입구 넣어' · '아래 탭도') 곡서랍 허용(또는 선생님이 보낸 곡)이 있는 수강생: 홈 카드 + 하단 '곡서랍' 탭 · 뒤로 = 들어오기 직전 탭
const fs = require("fs"), path = require("path"), assert = require("assert"), { JSDOM } = require("jsdom");
const S = fs.readFileSync(path.join(__dirname, "..", "student/index.html"), "utf8").replace(/\r\n/g, "\n");
assert.ok(/const songs = data\.songs_ok \|\| data\.songs_sent \? `<button class="card" id="goSongs"/.test(S) && S.includes("${songs}${grow}"), "홈 곡서랍 카드");
assert.ok(S.includes('["lib", "🎶", "곡서랍"]') && S.includes('SN_TABS.filter(([k]) => k !== "lib" || libOk)'), "하단 곡서랍 탭(허용된 수강생만)");
assert.ok(S.includes('SN.tab = SN.back || "songs"; timeline();') && S.includes('if (SN.tab !== "lib") SN.back = SN.tab; SN.tab = "lib";'), "뒤로 = 직전 탭");
// 탭 그리기 실제 실행
const grab = (a, b) => S.slice(S.indexOf(a), S.indexOf(b));
const code = grab("const SN = { tab:", "// (12/13 사용자 '곡서랍을 원하는");
const dom = new JSDOM("<!doctype html><body><div id='view'></div></body>", { runScripts: "outside-only" }), w = dom.window;
w.eval("let data = null; let opened = 0; function timeline(){} function songsView(){ opened++; document.getElementById('view').innerHTML = '<div id=\"sgList\"></div>'; }\n" + code + "\nthis.T = { SN, snTab, snTabsPaint, set d(v) { data = v; }, get opened() { return opened; } };");
const T = w.T;
T.d = { songs_ok: false, songs_sent: 0 }; T.snTabsPaint(); assert.ok(!w.document.querySelector('[data-tab="lib"]'), "권한 없으면 탭 없음");
T.d = { songs_ok: true }; T.SN.tab = "home"; T.snTabsPaint(); assert.ok(w.document.querySelector('[data-tab="lib"]'), "권한 있으면 탭");
T.snTab("lib"); assert.ok(T.opened === 1 && T.SN.tab === "lib" && T.SN.back === "home", "곡서랍 탭 → 곡서랍 화면");
assert.ok(w.document.querySelector('[data-tab="lib"]').classList.contains("on"), "곡서랍 탭 켜짐 표시");
// (12/17 사용자 '내 곡서랍 모든 곡이 열리면 안 되고, 직접 넣거나 공유한 곡만') 선생님 곡서랍 전체 칸은 받은 게 있을 때만(서버가 이제 비워 보냄) · 원장 앱은 목록을 안 올림
assert.ok(S.includes('${tch.length ? `<h3 style="margin:14px 2px 6px">선생님 곡서랍'), "선생님 곡서랍 칸 없음");
const TT = require("./_teacher.js")(); assert.ok(TT.includes("void list; void force; return null;"), "원장 곡서랍 목록 안 올림");
console.log("student lib tab ok");
