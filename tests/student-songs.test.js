// (12/13 사용자 '곡서랍을 원하는 수강생에게 사용권한 — 듣기·연습 + 곡 넣기') 원장 스위치 · 목록 올리기 · 수강생 곡서랍 화면
const fs = require("fs"), path = require("path"), assert = require("assert");
const T = fs.readFileSync(path.join(__dirname, "../teacher/index.html"), "utf8"), S = fs.readFileSync(path.join(__dirname, "../student/index.html"), "utf8");
assert.ok(T.includes('id="smSongs"') && T.includes('portal("t_songs_ok", { sid, on: want })') && T.includes("on = j.songs_ok[sid] === true;"), "원장 스위치(기본 꺼짐)");
assert.ok(T.includes('portal("t_song_cat", { items })') && T.includes("await openLink(id)") && T.includes("if (isStaffApp() || songLib.who) return null;"), "원장 곡서랍만 올리고 파일 열기");
assert.ok(S.includes("${data.songs_ok ? `<button class=\"card\" id=\"goSongs\"") && S.includes('call("songs")') && S.includes('call("song_add", { youtube: y, title: t, artist: a })'), "수강생 화면");
assert.ok(S.includes("Math.abs(voc.currentTime - mr.currentTime) > 0.08"), "보컬을 반주에 맞춤");
console.log("student-songs ok");
