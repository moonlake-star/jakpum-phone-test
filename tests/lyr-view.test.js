// (12/14 사용자) 블록 위 가사 켜기/끄기 버튼(맨 위 줄) · '새 가사 자리' 버튼·기능 삭제
const fs = require("fs"), path = require("path"), assert = require("assert");
const T = fs.readFileSync(path.join(__dirname, "..", "tune.js"), "utf8").replace(/\r\n/g, "\n"), H = require("./_teacher.js")();
for (const s of ["tfAlt", "lyrAlt", "onLyrAlt", "새 가사 자리 보는 중"]) assert.ok(!T.includes(s) && !H.includes(s), "새 가사 자리 없음: " + s);
assert.ok(!H.includes("LYR_ALT") && !H.includes("vn_altall_1"), "일괄 적용도 없음");
const body = T.match(/    \{ const vb = wrap\.querySelector\("\.tfLyrV"\)[\s\S]*?\n(?=    \/\/ \(12\/11 사용자 '하나씩)/)[0];
const mk = (o, lines, mem) => { const cls = () => { const S = new Set(); return { toggle: (k, v) => v ? S.add(k) : S.delete(k), has: (k) => S.has(k) }; };
  const vb = { hidden: true, classList: cls(), at: {}, setAttribute(k, v) { this.at[k] = v; } }; let off = 0; const st = { lyrNote: true, lyrEd: null }, lb = { click() { off++; st.lyrEd = null; } };
  const ls = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
  new Function("wrap", "cv", "st", "o", "localStorage", body)({ querySelector: (q) => q === ".tfLyrV" ? vb : lb }, lines ? { lyr: { lines } } : {}, st, o, ls); return { vb, st, mem, off: () => off, tap: () => vb.onclick({ stopPropagation() {} }) }; };
const L = [[0, 1, [[0, "가"]]]]; let m = mk({}, L, {});
assert.ok(!m.vb.hidden && m.st.lyrNote && m.vb.textContent === "가사 켬", "처음엔 켬"); m.st._lyrBx = [1]; m.tap();
assert.ok(!m.st.lyrNote && m.vb.textContent === "가사 끔" && m.st._lyrBx === null && m.mem.tune_blk_lyr === "0" && m.vb.at["aria-pressed"] === "false", "끔 · 기억");
m = mk({}, L, { tune_blk_lyr: "0" }); assert.ok(!m.st.lyrNote, "다음에 열어도 끔"); m.st.lyrEd = {}; m.st.setLyrNote(true, true); assert.ok(m.st.lyrNote && m.st.lyrEd, "맞추기 켜면 가사도 켬"); m.tap(); assert.ok(m.off() === 1 && !m.st.lyrEd, "가사를 끄면 맞추기도 끔");
m = mk({ shareLay: true }, L, { tune_blk_lyr: "0" }); assert.ok(m.st.lyrNote, "공유 화면은 늘 켬으로 시작");
assert.ok(mk({}, null, {}).vb.hidden, "가사 없는 곡은 버튼 없음");
assert.ok(T.includes("if (st.lyrEd && !st.lyrNote) st.setLyrNote(true, true);"));
console.log("ok lyr-view");
