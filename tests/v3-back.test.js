// (12/09 사용자 '수강생 피드백 페이지에서 뒤로 가기 하면 왜 이 페이지로') 검수(피드백) 화면에서 폰 뒤로 가기 = 화면 '← 뒤로'와 같이 레슨 목록으로
const assert = require("assert"), fs = require("fs"), path = require("path");
const H = fs.readFileSync(path.join(__dirname, "..", "teacher", "index.html"), "utf8");
const f = H.match(/function v3Open\(me\) \{[\s\S]*?\n\}\n/)[0];
assert.ok(f.includes('Brand.layer((fromBack) => { v3Close(true); if (fromBack === true) setTimeout(() => { try { if (cur === me && !document.getElementById("v3")) $("btnBack").click(); } catch {} }, 0); })'), "뒤로 가기면 목록까지");
assert.ok(H.includes('$("v3Old").onclick = () => { v3Close(); setTimeout(() => { try { $("btnBack").click(); } catch {} }, 0); };'), "화면 ← 뒤로 = 목록(그대로)");
assert.ok(/function v3Detail\(me\) \{\n  v3Close\(\);/.test(H), "자세히 보기로 갈 땐 버튼 닫기(뒤로 가기 아님) → 목록으로 안 감");
console.log("v3-back ok");
