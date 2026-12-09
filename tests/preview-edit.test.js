// (12/09) 미리보기에서 글 칸을 누르면 그 칸만 고치는 창(v3Edit) → 저장하면 미리보기 다시 그림
const fs = require("fs"), assert = require("assert");
const H = fs.readFileSync(__dirname + "/../teacher/index.html", "utf8");
assert.ok(H.includes("if (typeof pvEditArm === \"function\") pvEditArm(d);"), "미리보기 열 때 연결");
assert.ok(/tag\("#pvFullBody \.card\.letter", "fb"\)/.test(H) && H.includes('tag("#pvFullBody ol.pts", "points")'), "한마디·포인트 칸 표시");
assert.ok(H.includes("v3Changed(me); if (typeof pvRefresh === \"function\") pvRefresh(); };"), "저장 뒤 미리보기 갱신");
assert.ok(H.includes("body.pvOpen .v3sheet { z-index:95; }"), "고치기 창이 미리보기 위에");
assert.ok(/button, a, audio[^"]*\.lp, \.pill/.test(H), "재생·버튼은 고치기로 안 넘어감");
console.log("preview-edit ok");
