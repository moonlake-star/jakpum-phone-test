// (12/14 사용자) 블록 위 가사 켜기/끄기 버튼(맨 위 줄) · '새 가사 자리' 버튼·기능 삭제
const fs = require("fs"), path = require("path"), assert = require("assert");
const T = fs.readFileSync(path.join(__dirname, "..", "tune.js"), "utf8").replace(/\r\n/g, "\n"), H = require("./_teacher.js")();
for (const s of ["tfAlt", "lyrAlt", "onLyrAlt", "새 가사 자리 보는 중"]) assert.ok(!T.includes(s) && !H.includes(s), "새 가사 자리 없음: " + s);
assert.ok(!H.includes("LYR_ALT") && !H.includes("vn_altall_1"), "일괄 적용도 없음");
const body = T.match(/    \{ const vb = wrap\.querySelector\("\.tfLyrV"\)[\s\S]*?\n(?=    \/\/ \(12\/11 사용자 '하나씩)/)[0];
const mk = (o, lines, mem, ed) => { const cls = () => { const S = new Set(); return { toggle: (k, v) => v ? S.add(k) : S.delete(k), has: (k) => S.has(k) }; };
  const vb = { hidden: true, classList: cls(), at: {}, setAttribute(k, v) { this.at[k] = v; } }; let off = 0; const st = { lyrNote: true, lyrEd: null }, lb = { click() { off++; st.lyrEd = null; } };
  const ls = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
  new Function("wrap", "cv", "st", "o", "localStorage", body)({ querySelector: (q) => q === ".tfLyrV" ? vb : q === ".tfLyrB" && ed ? lb : null }, lines ? { lyr: { lines } } : {}, st, o, ls); return { vb, st, mem, off: () => off, tap: () => vb.onclick({ stopPropagation() {} }) }; };
const L = [[0, 1, [[0, "가"]]]]; let m = mk({}, L, {});
assert.ok(!m.vb.hidden && m.st.lyrNote && m.vb.textContent === "가사" && m.vb.classList.has("on"), "처음엔 켬(초록)"); m.st._lyrBx = [1]; m.tap();
assert.ok(!m.st.lyrNote && m.vb.textContent === "가사" && !m.vb.classList.has("on") && m.st._lyrBx === null && m.mem.tune_blk_lyr === "0" && m.vb.at["aria-pressed"] === "false", "끔 · 기억");
m = mk({}, L, { tune_blk_lyr: "0" }, true); assert.ok(!m.st.lyrNote, "다음에 열어도 끔"); m.st.lyrEd = {}; m.st.setLyrNote(true, true); assert.ok(m.st.lyrNote && m.st.lyrEd, "맞추기 켜면 가사도 켬"); assert.ok(m.vb.textContent === "✓ 수정 끝" && m.vb.classList.has("ed"), "수정 중 표시"); m.tap(); assert.ok(m.off() === 1 && !m.st.lyrEd && m.st.lyrNote, "수정 끝 = 수정만 끝내고 가사는 그대로");
assert.ok(T.includes('data-a="e">가사 수정<') && T.includes('"가사 안 보기" : "가사 보기"') && !T.includes("글자 켬<"), "가사 팝업");
m = mk({ shareLay: true }, L, { tune_blk_lyr: "0" }); assert.ok(m.st.lyrNote, "공유 화면은 늘 켬으로 시작");
assert.ok(mk({}, null, {}).vb.hidden, "가사 없는 곡은 버튼 없음");
assert.ok(T.includes("if (st.lyrEd && !st.lyrNote) st.setLyrNote(true, true);"));
console.log("ok lyr-view");
// (12/14 사용자 '가사 타이밍 교정 모드에서는 음표가 선택이 안 되게 · 가사만 터치로 이동')
{ const pd = T.slice(T.indexOf('    cvEl.addEventListener("pointerdown", (e) => {\n      vGlide = null;')), a = pd.indexOf("if (pts.size === 1 && (st.lyrEd || st.backV) && !onHd) { const d0 = drag = { lyr: true"), tw = pd.indexOf("if (pts.size === 2)");
  assert.ok(a > 0 && tw > 0 && tw < a, "두 손가락 확대는 그대로"); for (const s of ["st.penTool", "hitBar(l0)", "hitNote(st", "o.onAdd", "st.onBarDrag"]) assert.ok(a < pd.indexOf(s), "음표·꾹 누르기보다 먼저 끝냄: " + s);
  assert.ok(/st\.qHit && !st\.lyrEd/.test(pd) && /st\.cutHit && !st\.lyrEd/.test(pd), "앞뒤 음 단추·✂ 안 눌림");
  const en = T.indexOf('if (d.lyr && !d.mode) { if (e.type === "pointerup")'); assert.ok(en > 0 && en < T.indexOf("const onFlag_ = "), "톡 = 재생/멈춤만(음·피드백 번호 안 고름)");
  assert.ok(T.includes("if (st.lyrEd || !st.advOn || typeof o.onFix") && T.includes("!cutSel && !st.lyrEd && st.advOn") && T.includes("#tuneFs.lyrEdOn .tfPop{display:none!important}"), "우클릭·✂ 그림·피드백 상자도 잠김"); }
assert.ok(T.includes("if (lyOn() && !note) { const d = i < p0 ? -1 : 1;") && T.includes("const lyOn = () => !!(st.lyrEd && !st.mMode && st._lyH)"), "되돌리기도 음표를 안 바꿈");
// (12/14 사용자 '피드백 달기는 막고 · 구간 선택은 길게 누른 지 1초 뒤')
assert.ok(/LYR_HOLD = 1000/.test(T) && /buzz\(40\); \}, LYR_HOLD\); return; \}/.test(T), "구간 고르기 1초"); assert.ok(/LONG_MS = 500/.test(T), "다른 모드는 0.5초 그대로");
assert.ok(T.includes('if (e.type === "pointerup" && !st.lyrEd) { if (st.notesHidden)') && T.includes("(a, b) => { if (!st.lyrEd) o.onAdd(a, b); }") && T.includes("st.onAddRange && !st.lyrEd ?"), "모드 중 피드백 달기 없음(그냥 뗌·구간 톡·💬 단추)");
console.log("ok lyr-view 2");
