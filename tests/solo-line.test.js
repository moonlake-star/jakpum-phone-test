// (12/14 사용자 '이 버튼을 꾸욱 1초간 누르면 반대편 라인이 안 보이게') 가운데 ⇄ 1초 = 반대편 선 숨김/보임, 짧은 톡은 그대로 전/후 바꾸기
const assert = require("assert"), fs = require("fs"), path = require("path"), T = fs.readFileSync(path.join(__dirname, "..", "tune.js"), "utf8").replace(/\r\n/g, "\n");
const { JSDOM } = require("jsdom"); const d = new JSDOM('<div id="w"><div class="tfCvBox"></div><div class="tfAb"><button data-m="o"></button><i class="tfSwap"></i><button data-m="p"></button></div></div>').window, doc = d.document, wrap = doc.getElementById("w");
const body = T.match(/    \{ const ab = wrap\.querySelector\("\.tfAb"\)[\s\S]*?preventDefault\(\)\); \} \}/)[0];
const ab = wrap.querySelector(".tfAb"), b = wrap.querySelector('[data-m="o"]'); wrap.querySelector(".tfSwap").getBoundingClientRect = () => ({ left: 100, right: 124 });
let T_ = [], flips = 0; const mem = {}, st = {}; b.onclick = () => flips++;
new Function("wrap", "st", "o", "localStorage", "document", "navigator", "setTimeout", "clearTimeout", body)(wrap, st, {}, { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } }, doc, {}, (f, ms) => { T_.push({ f, ms }); return T_.length; }, (i) => { if (T_[i - 1]) T_[i - 1].off = 1; });
const ev = (k, x, y = 5) => { const e = new d.Event(k, { bubbles: true, cancelable: true }); Object.assign(e, { clientX: x, clientY: y, pointerId: 1 }); b.dispatchEvent(e); };
const run = () => { const L = T_; T_ = []; L.forEach(t => { if (!t.off && t.ms === 1000) t.f(); }); };
ev("pointerdown", 112); assert.ok(ab.classList.contains("hold")); run(); ev("pointerup", 112); ev("click", 112); assert.ok(st.solo && mem.tune_solo === "1" && ab.classList.contains("solo") && !ab.classList.contains("hold"), "1초 = 숨김"); assert.equal(flips, 0, "길게 누른 뒤 전/후는 안 바뀜");
ev("pointerdown", 112); ev("pointerup", 112); run(); ev("click", 112); assert.ok(st.solo && flips === 1, "짧은 톡 = 전/후만");
ev("pointerdown", 112); ev("pointermove", 140); run(); assert.ok(st.solo, "밀면 취소"); ev("pointerdown", 40); run(); assert.ok(st.solo, "가운데가 아니면 그대로");
ev("pointerdown", 112); run(); assert.ok(!st.solo && mem.tune_solo === "0", "다시 1초 = 보임");
assert.ok(T.includes("if (!(st && (st.noRaw || st.solo)))") && T.includes("if (kB && !(st && st.solo))"), "두 방향 모두"); console.log("solo-line ok");
