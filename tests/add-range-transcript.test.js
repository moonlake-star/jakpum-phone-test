// (12/09) 구간 직접 추가: 전사본 줄을 눌러 시작→끝 고르기
const fs = require("fs"), assert = require("assert");
const H = fs.readFileSync(__dirname + "/../teacher/index.html", "utf8");
assert.ok(H.includes('id="addTr"') && H.includes("function addTrPaint(") && H.includes('$("addBox").addEventListener("toggle"'), "열면 전사본 그림");
assert.ok(H.includes("addPick.e = x.end;") && H.includes('$("addS").value = fmt(addPick.s)'), "시작·끝 줄 → 시간 채움");
console.log("add-range-transcript ok");
// (12/09) 더 들어 보기 자동 추가: AI 후보·칭찬 있는 것만, 겹침 제거, 최대 2개
assert.ok(H.includes('if (c.kind !== "auto" || c.best) continue;') && H.includes("if (taken.some(t => ov(t, sp))) continue;") && H.includes("out.length >= 2"), "더 들어 보기 자동 추가 규칙");
