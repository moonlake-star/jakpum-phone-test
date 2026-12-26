// (12/26 사용자 '보컬 그래프 화면 하단에 로직프로12처럼 웨이브 파형이 계속 지나가면') 전체화면 그래프 아래 보컬 파형 띠
const fs = require("fs"), path = require("path"), assert = require("assert"), vm = require("vm");
const T = fs.readFileSync(path.join(__dirname, "..", "tune.js"), "utf8");
// 코덱스 [87] 안: 음정 칸과 따로 자리(H에서 뺌) · 불투명 배경 · 재생 전후 색 · 재생 세로줄이 띠까지
assert.ok(T.includes("WB = waveBand(h - lane, full, st, cv), H = h - lane - WB"), "파형 띠 자리를 음정 칸에서 따로 뺌");
assert.ok(T.includes("drawWave(g, cv, st, xs0, t0, W8, L, w, T + H, WB, t)"), "맨 아래 띠에 그림");
assert.ok(T.indexOf("drawWave(g, cv, st, xs0, t0, W8, L, w, T + H, WB, t)") < T.indexOf('if (!(st && st.noHead)) { g.fillStyle = TC("#e9ecf2", "#2a2f38")'), "재생 세로줄은 띠 위에 이어 그림");
assert.ok(T.includes('bg: "#10151D"') && T.includes('bg: "#E9EEF4"') && T.includes("x + 1 < PX ? C.played : C.upcoming"), "코덱스 색·재생 전후 구분");
const ctx = { window: {}, document: { addEventListener() {}, createElement: () => ({ style: {} }), fonts: { load: () => Promise.resolve([]) } }, navigator: {}, console, setTimeout, clearTimeout, performance: { now: () => 0 }, location: { search: "", hash: "" }, localStorage: { getItem: () => null, setItem() {} } };
ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx);
try { vm.runInContext(T, ctx); } catch (e) { /* 브라우저 전용 부분은 건너뜀 */ }
const Tu = ctx.Tune || (ctx.window && ctx.window.Tune);
if (Tu && Tu._peaksOf) {
  const sr = 1000, d = new Float32Array(sr * 2); for (let i = 0; i < d.length; i++) d[i] = i < sr ? 0.5 * Math.sin(i) : 0;
  const pk = Tu._peaksOf({ sampleRate: sr, length: d.length, getChannelData: () => d });
  assert.strictEqual(pk.hop, 0.01); assert.strictEqual(pk.e.length, 200);
  assert.ok(pk.e[10] > 0.8 && pk.e[150] === 0, "소리 있는 곳 크게, 조용한 곳 0");
  assert.strictEqual(Tu._waveBand(700, true, {}), 49); assert.strictEqual(Tu._waveBand(300, true, {}), 32); assert.strictEqual(Tu._waveBand(900, true, {}), 56);   // 7%, 32~56
  assert.strictEqual(Tu._waveBand(700, false, {}), 0); assert.strictEqual(Tu._waveBand(200, true, {}), 0); assert.strictEqual(Tu._waveBand(700, true, { waveOff: true }), 0);
  assert.strictEqual(Tu._waveBand(700, true, {}, { pts: [] }), 0, "파형 자료가 없으면 띠 숨김");
  assert.strictEqual(Tu._waveBand(700, true, {}, { env: { fps: 50, v: [1, 2, 3] } }), 49);
  assert.strictEqual(Tu._waveBand(700, true, {}, { env: { fps: 50, v: [1, 2, 3] }, _tedits: [{}] }), 0, "타이밍 고침 미리보기 중엔 숨김");
} else console.log("(Tune 불러오기 생략 — 글자 검사만)");
console.log("wave-strip OK");
