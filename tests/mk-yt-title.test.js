// (12/03) 새 보컬 메이크업 유튜브 링크: 곡서랍처럼 주소 하나 → 곡 이름 칸에 유튜브 제목(여러 줄 없음)
const assert = require("assert"), T = require("fs").readFileSync(__dirname + "/../teacher/index.html", "utf8");
assert.ok(/yi\.oninput = async \(\) => \{ const p_ = ytParse/.test(T) && /await ytInfo\(p_\.url\)/.test(T), "붙여넣으면 제목 불러옴");
assert.ok(/!lt\.value\.trim\(\) \|\| lt\._auto/.test(T), "직접 쓴 곡명은 그대로");
assert.ok(/<input id="mkYt" placeholder="유튜브 주소 — 넣으면 곡 이름이 저절로"/.test(T) && !/최대 10곡/.test(T) && !/ytList/.test(T), "한 곡씩");
console.log("mk-yt-title ok");
