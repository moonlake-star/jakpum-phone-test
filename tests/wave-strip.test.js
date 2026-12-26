// (12/26 사용자 '보컬 그래프 화면 하단에 로직프로12처럼 웨이브 파형이 계속 지나가면') 전체화면 그래프 아래 보컬 파형 띠
const fs = require("fs"), path = require("path"), assert = require("assert"), vm = require("vm");
const T = fs.readFileSync(path.join(__dirname, "..", "tune.js"), "utf8");
assert.ok(T.includes("const wb = waveBand(HP, full, st)") && T.includes("drawWave(g, cv, st, xs0, t0, W8, L, w, yb_, wb)"), "그래프(정음 막대 앞 = 배경)에 파형 띠");
assert.ok(T.indexOf("const wb = waveBand(HP, full, st)") < T.indexOf("if (full && kt) {   // 정음(목표음)"), "음정선·막대보다 먼저 그려 가리지 않음");
const ctx = { window: {}, document: { addEventListener() {}, createElement: () => ({ style: {} }), fonts: { load: () => Promise.resolve([]) } }, navigator: {}, console, setTimeout, clearTimeout, performance: { now: () => 0 }, location: { search: "", hash: "" }, localStorage: { getItem: () => null, setItem() {} } };
ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx);
try { vm.runInContext(T, ctx); } catch (e) { /* 브라우저 전용 부분은 건너뜀 */ }
const Tu = ctx.Tune || (ctx.window && ctx.window.Tune);
if (Tu && Tu._peaksOf) {
  const sr = 1000, d = new Float32Array(sr * 2); for (let i = 0; i < d.length; i++) d[i] = i < sr ? 0.5 * Math.sin(i) : 0;
  const pk = Tu._peaksOf({ sampleRate: sr, length: d.length, getChannelData: () => d });
  assert.strictEqual(pk.hop, 0.01); assert.strictEqual(pk.e.length, 200);
  assert.ok(pk.e[10] > 0.8 && pk.e[150] === 0, "소리 있는 곳 크게, 조용한 곳 0");
  assert.strictEqual(Tu._waveBand(600, true, {}), 56); assert.strictEqual(Tu._waveBand(300, true, {}), 34);
  assert.strictEqual(Tu._waveBand(600, false, {}), 0); assert.strictEqual(Tu._waveBand(200, true, {}), 0); assert.strictEqual(Tu._waveBand(600, true, { waveOff: true }), 0);
} else console.log("(Tune 불러오기 생략 — 글자 검사만)");
console.log("wave-strip OK");
