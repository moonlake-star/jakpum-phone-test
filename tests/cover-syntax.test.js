// (12/15) 노래 영상 앱 파일 문법 검사 — 한 줄 중간에 넣은 주석이 함수 끝을 가려 앱이 안 열린 일(#1470)이 다시 배포되지 않게
const { execFileSync } = require("child_process"), fs = require("fs"), path = require("path");
const dir = path.join(__dirname, "..", "cover"); let n = 0;
for (const f of fs.readdirSync(dir)) if (f.endsWith(".mjs")) { execFileSync(process.execPath, ["--check", path.join(dir, f)], { stdio: "inherit" }); n++; }
if (n < 5) throw new Error("cover/*.mjs가 너무 적음: " + n);
// (12/16) 줄 중간 '// 주석' 뒤에 코드가 붙어 묻힌 줄 찾기(문법은 맞아서 --check로는 못 잡음 — 사진 판정이 통째로 꺼졌던 일)
const bad = [];
for (const f of fs.readdirSync(dir)) if (f.endsWith(".mjs")) fs.readFileSync(path.join(dir, f), "utf8").split("\n").forEach((l, i) => {
  const m = l.match(/(?<![:"'`\/\\])\/\/\s(.*)$/); if (m && /\b(const|let|if|for|while|return)\b[^가-힣]*[;{]/.test(m[1])) bad.push(f + ":" + (i + 1) + " " + m[1].slice(0, 80));
});
if (bad.length) throw new Error("주석 뒤에 묻힌 코드:\n" + bad.join("\n"));
console.log("cover-syntax ok", n);
