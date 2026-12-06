// (12/06 에이 공통) 레슨 이동은 후보가 여럿일 때만 확인 — 서버가 queue에 move_unsure, 날짜엔 unsure 표시
const fs = require("fs"), assert = require("assert");
const T = fs.readFileSync(__dirname + "/../teacher/index.html", "utf8");
assert.ok(T.includes('move_unsure: { t: "레슨 이동 확인", btn: [["move_ok", "↪ 이동 맞아요", 1], ["move_no", "취소 + 따로 추가된 레슨", 0]] }'), "확인 버튼 둘");
assert.ok(T.includes('x.q.kind === "move_unsure" ? `${attWhen(x.q.at || "")} 레슨이 ${attWhen(x.q.to_at || "")}로 옮겨진 건가요?'), "설명");
assert.ok(T.includes('${x.unsure ? \' <span class="chip todo">확인 필요</span>\' : ""}'), "캘린더 날짜 칸 표시");
console.log("move-unsure ok");
