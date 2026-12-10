// (12/10 사용자 '폰에서도 R3') 이 폰 R3 속도 재기 → 감당되면 R3, 아니면 Signalsmith(저장해 두고 다음부턴 바로) · 재생 중 버거우면 Signalsmith로 이어 재생
const fs = require("fs"), path = require("path"), assert = require("assert");
const H = fs.readFileSync(path.join(__dirname, "../teacher/index.html"), "utf8");
const src = H.slice(H.indexOf('const R3_V = "r3v1"'), H.indexOf("let _r3Ctx = new WeakMap();"));
const store = {}, wasm = fs.readFileSync(path.join(__dirname, "../teacher/vendor/rubberband.wasm"));
const env = { localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } }, fetch: async () => ({ ok: true, arrayBuffer: async () => wasm.buffer.slice(wasm.byteOffset, wasm.byteOffset + wasm.byteLength) }), performance, WebAssembly, globalThis: null };
env.globalThis = env;
const f = new Function("E", "with (E) { " + src + " return { r3Bench, r3Ok, r3Pref }; }")(env);
(async () => {
  const x = await f.r3Bench(); assert.ok(x > 0 && x < 5, "속도 비율 " + x);
  const ok = await f.r3Ok(); assert.strictEqual(store.jk_r3v1, ok ? "1" : "0", "결과 저장");
  store.jk_r3v1 = "0"; assert.strictEqual(await f.r3Ok(), false, "저장된 값 그대로(다시 안 잼)");
  assert.ok(H.includes("if (lm + lv_ > 0.8) { if (++r3Hot >= 2) toSS(); }") && H.includes("if (m && (m.short >= 3 || m.spike >= 3)) return toSS();") && H.includes("try { await ssLoad(); return E; } catch (e2)"), "재생 중 버거우면·R3가 안 뜨면 Signalsmith로");
  assert.ok(H.includes('engine: () => (ss ? (R3 ? "R3" : "Signalsmith") : "파일")'));
  console.log("r3-pick ok · 이 컴퓨터 두 트랙 R3 비율 " + x.toFixed(2) + " → " + (ok ? "R3" : "Signalsmith"));
})().catch(e => { console.error(e); process.exit(1); });
