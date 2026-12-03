// (12/03 사용자 '노래부분으로 점프하는 버튼 되살려') 아래 안내 칸(tfDock, 늘 있음)이 '노래 시작 1초 전으로' 버튼을 숨기면 안 됨 — 실제 고치기 창이 열렸을 때만 숨김
const fs = require("fs"), path = require("path"), assert = require("assert");
const src = fs.readFileSync(path.join(__dirname, "..", "tune.js"), "utf8");
assert(src.includes("#tuneFs:has(.tfFix:not(.tfDock)) .tfSkip{display:none}"), "고치기 창 열렸을 때만 숨김");
assert(!/#tuneFs:has\(\.tfFix\) \.tfSkip/.test(src), "안내 칸 때문에 늘 숨는 규칙이 남아 있음");
assert(src.includes('class="tfSkip off"') && src.includes("st.gapNext - t > 2"), "버튼·표시 조건");
console.log("skip-button OK");
