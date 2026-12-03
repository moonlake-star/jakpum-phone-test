// (12/03) 새 보컬 메이크업 유튜브 링크: 붙여넣으면 곡명 칸에 유튜브 제목
const assert = require("assert"), T = require("fs").readFileSync(__dirname + "/../teacher/index.html", "utf8");
assert.ok(/yi\.oninput = async \(\) => \{ const p_ = ytParse/.test(T) && /await ytInfo\(p_\.url\)/.test(T), "붙여넣으면 제목 불러옴");
assert.ok(/!lt\.value\.trim\(\) \|\| lt\._auto/.test(T), "직접 쓴 곡명은 그대로");
assert.ok(/id="mkYtH"/.test(T));
console.log("mk-yt-title ok");
