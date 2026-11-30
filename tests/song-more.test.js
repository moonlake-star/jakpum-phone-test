// (11/30 사용자 'AI 추천곡을 다른 곡으로 다시 추천받고 싶은데 눌러도 안 바뀌네') 누르면 바로 바뀜 · 넘긴 곡은 다시 안 나옴 · 후보가 적으면 새 추천 요청
const fs = require("fs"), assert = require("assert");
const T = fs.readFileSync(__dirname + "/../teacher/index.html", "utf8");
const pick = (re) => T.match(re)[0];
const code = pick(/const songKey = [^\n]*\n/) + pick(/function songCands\(me\) \{[^]*?\n\}/) + "\n" + pick(/function songSwitch\(me, x, save\) \{[^]*?\n\}/);
let asked = 0;
const F = new Function("songMoreRequest", code + "; return { songCands, songSwitch };")(() => asked++);
const me = { review: { song: { title: "언젠가는" } }, ana: { song_ideas: [{ title: "언젠가는" }, { title: "사랑했지만", artist: "김광석" }, { title: "거리에서" }], song_more: [{ title: "사랑했지만" }, { title: "새 곡" }] } };
assert.deepStrictEqual(F.songCands(me).map(x => x.title), ["사랑했지만", "거리에서", "새 곡"], "지금 곡·중복 빼고");
let saved = 0; F.songSwitch(me, F.songCands(me)[0], () => saved++);
assert.strictEqual(me.review.song.title, "사랑했지만"); assert.ok(me.review.song_skip.includes("언젠가는")); assert.strictEqual(saved, 1, "바로 저장");
F.songSwitch(me, F.songCands(me)[0], () => saved++);
assert.strictEqual(me.review.song.title, "거리에서"); assert.deepStrictEqual(F.songCands(me).map(x => x.title), ["새 곡"], "넘긴 곡은 다시 안 나옴");
assert.ok(asked >= 1, "남은 후보가 2개 아래면 새 추천 요청");
assert.ok(T.includes('data-pvmore') && T.includes('"추천곡요청.json"'));
console.log("song-more OK");
