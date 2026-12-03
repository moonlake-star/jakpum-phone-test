// (12/03) 메이크업 곡 ⋯ 에서 제목 바꾸기 · 제목 없이 맡긴 유튜브 곡은 끝난 뒤 유튜브 제목으로
const assert = require("assert"), T = require("fs").readFileSync(__dirname + "/../teacher/index.html", "utf8");
assert.ok(/id="mkRenT"/.test(T) && /mkReqSaveBg\(j, \(r\) => \{ r\.title = t; \}/.test(T), "⋯ 제목 바꾸기");
assert.ok(/function mkAutoTitle\(sid, jobs\)/.test(T) && /\["done", "error"\]\.includes\(r\.status\)/.test(T) && /x\.title === "유튜브곡"/.test(T), "자동 제목(끝난 곡만, 직접 쓴 제목은 그대로)");
console.log("mk-rename ok");
