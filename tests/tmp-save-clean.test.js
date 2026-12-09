// (12/09 사용자 '임시저장을 방금 눌렀거나 저장할 것이 없을 땐 임시저장 버튼이 비활성으로')
const assert = require("assert"), fs = require("fs"), path = require("path");
const H = fs.readFileSync(path.join(__dirname, "..", "teacher", "index.html"), "utf8");
const sig = H.match(/function tmpSaveSig\(me\) \{[^\n]*\n[^\n]*\n/)[0];
const vals = { fb: { value: "안녕" }, ck: { value: "" } };
const tmpSaveSig = new Function("$", sig + "; return tmpSaveSig;")((id) => vals[id]);
const me = { review: { feedback: "a", decisions: { x: 1 }, reviewed_at: "t1" } }, s0 = tmpSaveSig(me);
me.review.reviewed_at = "t2"; assert.strictEqual(tmpSaveSig(me), s0, "저장 시각만 바뀐 건 저장할 것 아님");
me.review.decisions.x = 2; assert.notStrictEqual(tmpSaveSig(me), s0, "검수 기록이 바뀌면 저장할 것 있음");
me.review.decisions.x = 1; vals.fb.value = "안녕하세요"; assert.notStrictEqual(tmpSaveSig(me), s0, "피드백 글이 바뀌면 저장할 것 있음");
assert.ok(H.includes("try { me._savedSig = tmpSaveSig(me); tmpSavePaint(); } catch {}") && H.includes('b.disabled = same; b.classList.toggle("tsClean", same)') && H.includes("#v2Save.tsClean, #v3Save.tsClean"));
assert.ok(H.includes('try { me._savedSig = ""; tmpSavePaint(); } catch {}'), "저장 실패면 다시 누를 수 있게");
console.log("tmp-save-clean ok");
