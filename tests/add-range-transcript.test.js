// (12/09) 구간 직접 추가: 전사본 줄을 눌러 시작→끝 고르기
const fs = require("fs"), assert = require("assert");
const H = fs.readFileSync(__dirname + "/../teacher/index.html", "utf8");
assert.ok(H.includes('id="addTr"') && H.includes("function addTrPaint(") && H.includes('$("addBox").addEventListener("toggle"'), "열면 전사본 그림");
assert.ok(H.includes("addPick.e = x.end;") && H.includes('$("addS").value = fmt(addPick.s)'), "시작·끝 줄 → 시간 채움");
console.log("add-range-transcript ok");
