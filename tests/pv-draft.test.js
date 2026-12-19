// (12/19 사용자 '응원 메시지 엄청 많이 입력했는데 갑자기 날아갔어') 저장 안 한 칸 글: 다시 그려도 그대로 · 앱이 꺼져도 이 폰에서 되살림 · 주사위는 저장 전 긴 글을 묻고 바꿈
const assert = require("assert"), { JSDOM } = require("jsdom"), T = require("./_teacher.js")().replace(/\r\n/g, "\n");
assert.ok(T.includes('pvBox.querySelectorAll(".pvEd").forEach(t => { const E = PV_EDS[t.id]; if (E && t.value !== E.get(me.review)) pvKeep[t.id] = t.value; });') && T.includes("pvDraftRestore(me, pvKeep);"), "다시 그리기 전 붙잡기·뒤 돌려놓기");
assert.ok(T.includes("PV_EDS[id].set(me, el.value); pvDraftClear(me, id);") && T.includes("pvDraftClear(me, id); el.value = PV_EDS[id].get(me.review);"), "저장·취소하면 보관본 지움");
assert.ok(T.includes('!confirm("지금 쓰고 있는 응원 글이 저장 전이에요.'), "주사위가 긴 글을 덮기 전에 물음");
const grab = (a, b) => T.slice(T.indexOf(a), T.indexOf(b));
const code = grab("const pvDraftKey =", "const PV_EDS = {") + "const PV_EDS = { pvCheer: { get: (rv) => rv.cheer || \"\" } };";
const dom = new JSDOM(`<!doctype html><body><textarea id="pvCheer"></textarea></body>`, { runScripts: "outside-only" }), w = dom.window;
w.eval(`const store = {}; const LS = { get: (k) => store[k] ?? null, set: (k, v) => { store[k] = v; } }; const $ = (id) => document.getElementById(id); let toasts = []; const toast = (m) => toasts.push(m); function pvSetH() {}
let cur = null;\n${code}\nthis.X = { pvDraftRestore, pvDraftClear, store, get toasts() { return toasts; }, setCur: (m) => { cur = m; } };`);
const X = w.X, me = { folder: { id: "F" }, review: { cheer: "저장된 글" } }; X.setCur(me);
const el = w.document.getElementById("pvCheer"); el.value = "저장된 글";
X.pvDraftRestore(me, {}); el.value = "선생님이 길게 쓴 응원 글"; el.dispatchEvent(new w.Event("input"));
assert.strictEqual(X.store["pvDraft:F:pvCheer"].v, "선생님이 길게 쓴 응원 글", "입력하면 이 폰에 보관");
el.value = "저장된 글"; X.pvDraftRestore(me, { pvCheer: "선생님이 길게 쓴 응원 글" }); assert.strictEqual(el.value, "선생님이 길게 쓴 응원 글", "다시 그려도 그대로");
el.value = "저장된 글"; X.pvDraftRestore(me, {}); assert.ok(el.value === "선생님이 길게 쓴 응원 글" && X.toasts.length === 1, "앱을 다시 열어도 되살림");
X.pvDraftClear(me, "pvCheer"); el.value = "저장된 글"; X.pvDraftRestore(me, {}); assert.strictEqual(el.value, "저장된 글", "저장 뒤엔 되살리지 않음");
console.log("pv draft ok");
