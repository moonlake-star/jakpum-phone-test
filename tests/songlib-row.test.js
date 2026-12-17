// (12/17 사용자) 곡서랍 줄: 듣기 삭제(제목 누르면 펼침) · 목록은 ⋯(보내기·수정)·🗑만 · 펼치면 모두 · 길게 눌러 여러 곡 고르기(수강생 초록·강사 보라·지우기 빨강)
const assert = require("assert"), T = require("./_teacher.js")();
assert.ok(!T.includes('"▶ 듣기"}</button>') && T.includes('(op ? `<button type="button" class="small" data-slp>접기</button>` : "")'), "듣기 버튼 없음 · 펼친 곡만 접기");
assert.ok(T.includes(`<span \${op ? 'style="display:contents"' : "hidden"}>`) && T.includes('${op ? "" : `<button type="button" class="ghost small" data-slmore'), "목록: ⋯·🗑만 / 펼침: 모두");
assert.ok(!T.includes("data-slsend"), "보내기 버튼은 ⋯ 안으로");
assert.ok(T.includes('o.push(["🎓 수강생에게 보내기"') && T.includes('o.push(["👥 강사에게 보내기"') && T.includes('o.push(["✎ 제목·가수 고치기"'), "⋯ 메뉴: 보내기·수정");
assert.ok(T.includes("function songSelWire(row, x)") && T.includes("}, 500); }, { passive: true });") && T.includes('btn("stu", "#2fbf71"') && T.includes('btn("tch", "#9b5cff"') && T.includes('btn("del", "#ff5c5c"'), "길게 누르기 · 색 구분");
assert.ok(/bar\._ly = typeof Brand !== "undefined" && Brand\.layer \? Brand\.layer\(/.test(T), "고르기 띠: 닫기·뒤로 = 고르기 끝(직전 화면)");
assert.ok(T.includes("async function songShareMany(xs)") && T.includes("function songDeleteMany(xs)") && T.includes("for (const y of xs) { const sy = y.d.stems"), "여러 곡: 강사·수강생·지우기");
assert.ok(/function songRowSheet\(title, items\) \{[^]*?Brand\.layer\(\(\) => sh\.remove\(\)\)[^]*?ly\.close\(\); setTimeout\(f, 250\)/.test(T), "고르는 창: Brand.layer");
assert.ok(T.includes('flex-wrap:${op ? "wrap" : "nowrap"}') && T.includes('flex:${op ? "1 1 100%" : "1"}'), "(12/17 다이어트) 목록은 한 줄 · 펼친 곡만 버튼 아랫줄");
console.log("songlib row ok");
