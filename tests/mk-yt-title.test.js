// (12/03) 새 보컬 메이크업 유튜브 링크: 붙여넣으면 곡명 칸에 유튜브 제목 · 여러 줄이면 곡마다 카드(최대 10)
const assert = require("assert"), T = require("fs").readFileSync(__dirname + "/../teacher/index.html", "utf8");
assert.ok(/yi\.oninput = async \(\) => \{ const L_ = ytList/.test(T) && /await ytInfo\(p_\.url\)/.test(T), "붙여넣으면 제목 불러옴");
assert.ok(/!lt\.value\.trim\(\) \|\| lt\._auto/.test(T), "직접 쓴 곡명은 그대로");
assert.ok(/<textarea id="mkYt"/.test(T) && /ytList\(\$\("mkYt"\)\.value\)\.slice\(0, 10\)/.test(T), "여러 줄 · 10곡");
// ytList 동작
const ytParse = new Function(T.slice(T.indexOf("function ytParse"), T.indexOf("\n}", T.indexOf("function ytParse")) + 2) + "\nreturn ytParse;")();
const ytList = new Function("ytParse", "return " + T.match(/const ytList = (\(v\) => \{[^\n]+\});/)[1])(ytParse);
const L = ytList("https://youtu.be/klHZaDRSX3g?si=x\nhttps://www.youtube.com/watch?v=abcdefghijk\nhttps://youtu.be/klHZaDRSX3g");
assert.strictEqual(L.length, 2, JSON.stringify(L));
console.log("mk-yt-title ok");
