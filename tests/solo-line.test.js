// (12/14 사용자 '보정 후 버튼을 꾸욱 1초 누르면 보정 전 라인이 안 보이게 · 반대도') 글자 버튼 1초 = 그쪽 소리 + 그쪽 선만, 다시 1초 = 두 선, 짧은 톡은 그대로 전/후 바꾸기
const assert = require("assert"), fs = require("fs"), path = require("path"), T = fs.readFileSync(path.join(__dirname, "..", "tune.js"), "utf8").replace(/\r\n/g, "\n");
const { JSDOM } = require("jsdom"); const d = new JSDOM('<div id="w"><div class="tfCvBox"></div><div class="tfAb"><button data-m="o"></button><i class="tfSwap"></i><button data-m="p"></button></div></div>').window, doc = d.document, wrap = doc.getElementById("w");
const body = T.match(/    \{ const ab = wrap\.querySelector\("\.tfAb"\); if \(ab\)[\s\S]*?preventDefault\(\)\); \} \}/)[0];
const ab = wrap.querySelector(".tfAb"), B = { o: wrap.querySelector('[data-m="o"]'), p: wrap.querySelector('[data-m="p"]') };
let T_ = [], flips = 0, mode = "p"; const mem = {}, st = {}; B.o.onclick = B.p.onclick = () => flips++;
new Function("wrap", "st", "o", "localStorage", "document", "navigator", "setTimeout", "clearTimeout", body)(wrap, st, { mode: () => mode, setMode: (m) => { mode = m; } }, { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } }, doc, {}, (f, ms) => { T_.push({ f, ms }); return T_.length; }, (i) => { if (T_[i - 1]) T_[i - 1].off = 1; });
const ev = (b, k, x = 5) => { const e = new d.Event(k, { bubbles: true, cancelable: true }); Object.assign(e, { clientX: x, clientY: 5, pointerId: 1 }); b.dispatchEvent(e); };
const run = () => { const L = T_; T_ = []; L.forEach(t => { if (!t.off && t.ms === 1000) t.f(); }); }, hold = (b) => { ev(b, "pointerdown"); run(); ev(b, "pointerup"); ev(b, "click"); };
ev(B.p, "pointerdown"); assert.ok(B.p.classList.contains("hold")); run(); ev(B.p, "pointerup"); ev(B.p, "click");
assert.ok(st.solo && mode === "p" && mem.tune_solo === "1" && !ab.querySelector(".hold"), "보정 후 1초 = 보정 후 선만"); assert.equal(flips, 0, "길게 누른 뒤 전/후는 안 바뀜");
hold(B.o); assert.ok(st.solo && mode === "o", "보정 전 1초 = 보정 전 소리 + 보정 전 선만"); hold(B.o); assert.ok(!st.solo && mode === "o" && mem.tune_solo === "0", "같은 쪽 다시 1초 = 두 선");
ev(B.p, "pointerdown"); ev(B.p, "pointerup"); run(); ev(B.p, "click"); assert.ok(!st.solo && flips === 1, "짧은 톡 = 전/후만");
ev(B.p, "pointerdown"); ev(B.p, "pointermove", 40); run(); assert.ok(!st.solo, "밀면 취소");
assert.ok(T.includes("if (!(st && (st.noRaw || st.solo)))") && T.includes("if (kB && !(st && st.solo))"), "두 방향 모두"); console.log("solo-line ok");
