// (12/09 사용자 '베스트 구간 직접 지정할 때 분 초를 입력할 수 있게 연필 버튼 · 해당 구간의 가로 슬라이드 · +1 -1 버튼 길게 누르면 자동으로')
const assert = require("assert"), fs = require("fs"), path = require("path");
const H = fs.readFileSync(path.join(__dirname, "..", "teacher", "index.html"), "utf8");
const fmt = (sec) => { sec = Math.max(0, Math.round(sec)); const m = Math.floor(sec / 60), s = sec % 60; return `${m}:${String(s).padStart(2, "0")}`; };
const fa = H.match(/function mbFmt\(t\) \{[^\n]*/)[0].replace(/\}   \/\/.*$/, "}"), fp = H.match(/function mbParseT\(x\) \{[\s\S]*?\n\}\n/)[0];
const L = new Function("fmt", fa + "\n" + fp + "; return { mbFmt, mbParseT };")(fmt);
const P = L.mbParseT;
assert.strictEqual(P("34:20"), 2060); assert.strictEqual(P("34:20.5"), 2060.5); assert.strictEqual(P("1:02:03"), 3723);
assert.strictEqual(P("34 20"), 2060); assert.strictEqual(P("34분 20초"), 2060); assert.strictEqual(P("2060"), 2060);
assert.strictEqual(P("34:61"), null); assert.strictEqual(P("abc"), null); assert.strictEqual(P(""), null);
assert.strictEqual(L.mbFmt(2060.5), "34:20.5"); assert.strictEqual(L.mbFmt(2060), "34:20");
// 화면: 연필 버튼 · 가로 슬라이드 · 꾹 누르기
assert.ok(H.includes('data-mbed="a" aria-label="시작 시각 직접 입력">✏️') && H.includes('data-mbed="b" aria-label="끝 시각 직접 입력">✏️'));
assert.ok(H.includes('class="mbRg" id="mbRg"') && H.includes("function rgPaint()") && H.includes("try { rgNow(t); } catch {}"), "가로 슬라이드 + 재생 위치");
assert.ok(H.includes('data-mbn="a-"') && H.includes("iv = setInterval(() => { one(); if (++n === 12)") && !H.includes('data-mb="a-"'), "±1초 꾹 = 계속");
console.log("best-pick-input ok");
// (12/09) '구간만 듣기' = 구간 안 재생 위치 막대가 나옴(끌면 그 자리부터 구간 끝까지)
assert.ok(H.includes('<div class="mbPb" id="mbPb" hidden>') && H.includes('if (k === "play") { pbShow();') && H.includes("try { pbNow(t); } catch {}") && H.includes("hlPlay = { end: st.b, queue: null, mb: true }; miniLabel(`직접 고른 구간 ${fmt(st.a)}~${fmt(st.b)}`); playAt(t, true, false)"));
console.log("best-pick-input pb ok");
