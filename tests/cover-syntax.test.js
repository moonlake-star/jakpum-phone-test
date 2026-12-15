// (12/15) 노래 영상 앱 파일 문법 검사 — 한 줄 중간에 넣은 주석이 함수 끝을 가려 앱이 안 열린 일(#1470)이 다시 배포되지 않게
const { execFileSync } = require("child_process"), fs = require("fs"), path = require("path");
const dir = path.join(__dirname, "..", "cover"); let n = 0;
for (const f of fs.readdirSync(dir)) if (f.endsWith(".mjs")) { execFileSync(process.execPath, ["--check", path.join(dir, f)], { stdio: "inherit" }); n++; }
if (n < 5) throw new Error("cover/*.mjs가 너무 적음: " + n);
console.log("cover-syntax ok", n);
