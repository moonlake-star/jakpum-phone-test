// (12/11 사용자) '💬 피드백' 체크 상자 → '피드백 끄기 / 켜기' 글자 · 수강생은 늘 켜진 채 시작 · 강사는 직전 설정 기억
const fs = require("fs"), path = require("path"), assert = require("assert");
const U = fs.readFileSync(path.join(__dirname, "../tune.js"), "utf8");
assert.ok(U.includes('st.fbLab = () => (st.noteShow ? "💬 피드백 끄기" : "💬 피드백 켜기")'), "글자 바뀜");
assert.ok(!U.includes('<i class="tfCk" aria-hidden="true"></i>💬 피드백') && !U.includes('nbB.innerHTML = `<i aria-hidden="true"></i>💬 피드백`'), "체크 상자 없음");
assert.ok(U.includes('st.noteShow = fbTch ? localStorage.getItem("tune_adv_notes") !== "0" : true'), "수강생 늘 켜짐 · 강사 기억");
assert.ok(U.includes('if (fbTch) { try { localStorage.setItem("tune_adv_notes"'), "수강생 조작은 강사 설정을 안 바꿈");
const init = new Function("o", "localStorage", "const st = {}; " + U.slice(U.indexOf("    const fbTch = "), U.indexOf("\n", U.indexOf('st.noteShow = fbTch ?'))) + "\n; return st;");
const LS = (v) => ({ getItem: () => v, setItem() {} });
assert.strictEqual(init({ teacher: true }, LS("0")).noteShow, false, "강사: 껐으면 꺼진 채");
assert.strictEqual(init({ teacher: true }, LS(null)).noteShow, true, "강사: 처음엔 켜짐");
assert.strictEqual(init({}, LS("0")).noteShow, true, "수강생: 늘 켜짐");
console.log("fb-toggle ok");
