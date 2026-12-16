// (12/17 사용자 '이 버튼들을 기능을 보고 잘 통합') 곡서랍 줄: ▶ 듣기 · 📤 보내기(강사·수강생) · ⋯(고치기·지우기) — 원래 버튼은 숨겨 두고 그대로 누름
const assert = require("assert"), T = require("./_teacher.js")();
assert.ok(/<span hidden>\$\{!isStaffApp\(\) && !songLib\.who && !x\.ref[^]*?data-sld aria-label="곡 지우기"[^]*?<\/span>/.test(T), "👥·🎓·✎·🗑 숨김");
assert.ok(T.includes("data-slsend aria-label=") && T.includes("📤 보내기</button>") && T.includes("data-slmore aria-label="), "보내기·더보기 버튼");
assert.ok(T.includes('if (o.length === 1) return o[0][1]();') && T.includes('["🗑 곡 지우기", () => row.querySelector("[data-sld]").click()]'), "보내기 한 가지면 바로 · 더보기 → 원래 동작");
assert.ok(/function songRowSheet\(title, items\) \{[^]*?Brand\.layer\(\(\) => sh\.remove\(\)\)[^]*?ly\.close\(\); setTimeout\(f, 250\)/.test(T), "닫기·뒤로 = 곡서랍(Brand.layer) · 닫힌 뒤 다음 창");
assert.ok(/flex-wrap:wrap;align-items:center;justify-content:flex-end"><div style="flex:1 1 100%/.test(T), "제목 윗줄 · 버튼 아랫줄");
console.log("songlib row ok");
