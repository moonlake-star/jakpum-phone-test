// (12/10 사용자 '강사의 피드백 페이지에도 공유 및 다운로드 창') 검수 화면 공유·받기
const assert = require("assert"), fs = require("fs"), path = require("path");
const src = fs.readFileSync(path.join(__dirname, "..", "teacher", "index.html"), "utf8");
for (const k of ['${v3ShareHTML(me, note, fbSentOrPub(rv))}', 'v3ShareWire(me, note);', 'portal("t_share_make", { sid, lesson, before: !!me._v3ShBf })', 'if (me._v3ShLoad) return me._v3ShLoad', 'if (me._v3ShMk) return;', '!(Date.parse(x.exp) <= Date.now())',
  'portal("t_share_revoke", { sid, token: b.dataset.v3shx })', 'portal("t_share_list", { sid })', 'const bl = await readBlob(id, false, true)', '/[\\\\/:*?"<>|]/g'])
  assert.ok(src.includes(k), k);
// 함수만 떼어 실행: 베스트 없으면 칸 없음 · 공개 전엔 공유 단추 잠김 · 보정본 있을 때만 '보정 전 화면도'
const a = src.indexOf("function v3ShareHTML("), b = src.indexOf("function v3ShareWire(");
const H = new Function(src.slice(a, b) + "; return v3ShareHTML;")();
assert.strictEqual(H({}, { best: null }, true), "");
assert.ok(/id="v3ShGo"[^>]*disabled/.test(H({}, { best: { file_id: "x" } }, false)));
assert.ok(!/id="v3ShGo"[^>]*disabled/.test(H({}, { best: { file_id: "x" } }, true)));
assert.ok(H({}, { best: { file_id: "x" }, makeup: { file_id: "y" } }, true).includes('id="v3ShBf"'));
assert.ok(!H({}, { best: { file_id: "x" } }, true).includes('id="v3ShBf"'));
console.log("v3 share ok");
