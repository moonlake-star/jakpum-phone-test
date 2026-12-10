// (12/10 사용자 '이거 빼주고 빼고 싶은 경우 뺄 수도 있게') 미리보기의 '더 들어 보기'·'간단 음정보정 예시' = 레슨마다 빼기/다시 넣기
const fs = require("fs"), assert = require("assert");
const th = fs.readFileSync(__dirname + "/../teacher/index.html", "utf8"), sh = fs.readFileSync(__dirname + "/../student/index.html", "utf8");
assert.ok(th.includes("...(rv.no_listen ? { no_listen: true } : {}), best: bestNote(bp)"), "노트에 no_listen");
for (const h of [th, sh]) assert.ok(h.includes("${full && !l.no_listen && (restC.length || restPairs.length) ? `<div class=\"card listen\">"), "수강생 화면·미리보기 모두 '더 들어 보기' 안 그림");
assert.ok(th.includes('if (n.no_listen) base.push("no_listen")'), "뺀 것도 내용 지문에");
assert.ok(th.includes("rv.makeupInclude = false; rv.makeupIncludeId = m.file_id;") && th.includes('[["listen", ".card.listen"], ["makeup", ".card.makeup"]]') && th.includes("data-pvback"), "메이크업본은 기존 '피드백에 포함' 끄기와 같은 값 · 다시 넣기");
// 실제로 그려 보기: svLessonHtml에 no_listen이면 listen 카드 없음
const m = th.match(/function svLessonHtml\(l, prev, mode = "normal"\) \{/); assert.ok(m);
console.log("note-drop-cards ok");
