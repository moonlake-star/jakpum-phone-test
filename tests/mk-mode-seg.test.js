// (12/03 사용자 '한 파일·보컬+MR·유튜브 링크 버튼 작동 안 함') 곡 목록 ⋯ 연결이 같은 data-mkm 이름의 방식 버튼까지 덮어쓰던 것
const assert = require("assert"), T = require("fs").readFileSync(__dirname + "/../teacher/index.html", "utf8");
assert.ok(!/\$\("stuTab"\)\.querySelectorAll\("\[data-mkm\]"\)/.test(T), "⋯ 연결은 .mkMore만");
assert.ok(/querySelectorAll\("\.mkMore\[data-mkm\]"\)/.test(T));
console.log("mk-mode-seg ok");
