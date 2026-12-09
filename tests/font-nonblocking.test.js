// (12/09) 외부 글꼴 CSS가 첫 화면 그리기를 막지 않아야 함(글꼴 서버가 늦으면 앱이 로고 화면에서 멈춤)
const fs = require("fs"), assert = require("assert");
for (const f of ["teacher", "student"]) {
  const h = fs.readFileSync(__dirname + `/../${f}/index.html`, "utf8");
  for (const m of h.matchAll(/<link[^>]+fonts\.googleapis\.com[^>]*>/g)) assert.ok(/media="print"/.test(m[0]) && /onload=/.test(m[0]), f + ": " + m[0]);
}
console.log("font-nonblocking ok");
