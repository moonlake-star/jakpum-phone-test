// (11/30 사용자 '저장/취소 버튼을 눌렀을 때 피드백이 확실했으면 · 다른 버튼도 전수 조사') 모든 버튼 눌림 표시 + 저장류는 버튼 글자가 결과로
const fs = require("fs"), assert = require("assert");
const T = fs.readFileSync(__dirname + "/../teacher/index.html", "utf8"), S = fs.readFileSync(__dirname + "/../student/index.html", "utf8");
assert.ok(T.includes("button.tapFx:not(:disabled)") && T.includes('b.classList.add("tapFx")') && S.includes('b.classList.add("tapFx")'), "선생님·수강생 앱 모든 버튼 눌림 표시");
const fn = T.match(/function btnDone\(b, ok = true, label\) \{[^]*?\n\}/)[0];
const btnDone = new Function("setTimeout", "clearTimeout", fn + "; return btnDone;")((f) => 1, () => {});
const cls = new Set(), b = { innerHTML: "저장", set textContent(v) { this.innerHTML = v; }, classList: { add: (c) => cls.add(c), remove: (c) => cls.delete(c) } };
btnDone(b, true); assert.strictEqual(b.innerHTML, "✓ 저장됨"); assert.ok(cls.has("doneOk"));
const c = { innerHTML: "취소", set textContent(v) { this.innerHTML = v; }, classList: { add: () => {}, remove: () => {} } }; btnDone(c, "back"); assert.strictEqual(c.innerHTML, "↩ 취소됨");
// (12/07) 미리보기 칸 저장은 결과를 기다리지 않고 바로 ✓, 실패하면 같은 버튼에 실패 표시
assert.ok(T.includes('const sel = `[data-pvsave="${id}"]`') && T.includes("doneAt(sel, true);") && T.includes("pr.then((ok) => { if (!ok && cur === me) doneAt(sel, false); });"), "미리보기 저장: 즉시 ✓ + 실패 표시");
for (const k of [ "btnDone(b, \"back\")", 'btnDone(b, ok, ok ? "✓ 임시저장됨"', "btnDone(b2, true)"]) assert.ok(T.includes(k), k);
console.log("button-feedback OK");
