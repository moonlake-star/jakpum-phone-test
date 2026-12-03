// (12/03 사용자) 음정 판단 확인이 필요할 땐 피드백 검수 화면 맨 위에서 바로 듣고·고르고·확정
const assert = require("assert"), T = require("fs").readFileSync(__dirname + "/../teacher/index.html", "utf8");
const i1 = T.indexOf("${v3PjHTML(me)}"), i2 = T.indexOf('<span class="v3n">1</span> 💬 선생님 한마디');
assert.ok(i1 > 0 && i1 < i2, "1 한마디보다 위");
assert.ok(/function v3PjHTML\(me\) \{\s*const p = pjState\(\); if \(!p\) return "";/.test(T), "필요할 때만");
assert.ok(/data-pjp=/.test(T) && /data-pjd=/.test(T) && /id="v3PjOk"/.test(T), "▶·고르기·확정이 검수 화면 안에");
assert.ok(/writeJSON\(job\.folder\.id, MKREQ, r, job\.reqId\)/.test(T) && /sendPitchReview\(job\.sid \|\| cur\.sid/.test(T), "확정 = 완성본 다시 + 학습 기록");
assert.ok(/#v3 #todayCard \.pjCard \{ display:none; \}/.test(T), "검수 화면에선 베스트 안 작은 카드 숨김");
console.log("v3-pitch-judge ok");
