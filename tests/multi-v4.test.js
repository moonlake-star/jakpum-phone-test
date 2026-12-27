// (12/27 사용자 '다중 선택시 편집창도 한 음 보정창과 일관성 있게 · 버튼도 안 밀려가게') 보정 모드 여러 음 창 = 한 음 창 칸 두 줄
const fs = require("fs"), assert = require("assert");
const T = fs.readFileSync(__dirname + "/../tune.js", "utf8");
assert.ok(T.includes("if (st.advOn) { try { v4Multi(d, gv); } catch {} }"), "보정 모드에서 칸 두 줄로");
const f = T.slice(T.indexOf("  function v4Multi("), T.indexOf("  function multiSheet("));
for (const k of ["[data-uv]", "[data-mraw]", "[data-mr]", "[data-mq]", "[data-mend]", "[data-mlv]", "[data-mcp]", '[data-mf="0"][data-v="-1"]', '[data-mf="1"][data-v="1"]', "[data-mx]"]) assert.ok(f.includes(k), "옮기는 단추 " + k);
assert.ok(f.includes('d.classList.add("tfV4", "tfMV4")') && f.includes("mb.replaceWith(ra)") && f.includes("if (ar) ar.remove()"), "옛 한 줄(가로 넘침) 대신 두 줄");
assert.ok(T.includes('if (!rb.classList.contains("tfV4B")) rb.textContent'), "되돌리기 칸 글자가 다시 칠할 때 지워지지 않음");
assert.ok(T.includes("#tuneFs .tfMulti.tfMV4 .tfFixBox{display:flex!important"), "칸 줄 모양");
assert.ok(T.includes("Y = abvL(Math.round(T + HP * 0.52) + 4, R + CHIP_H)"), "✂ 위로(12/27)");
console.log("multi-v4 ok");
