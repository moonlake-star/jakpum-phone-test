// (12/10 사용자 '피아노를 빠르게 훑을 때 부딪히거나 깨지는 소리 안 나게(보정 페이지도)') 70ms 안에 들어온 음은 건너뛰고 마지막 음만
const fs = require("fs"), vm = require("vm"), assert = require("assert");
let starts = [], nowMs = 0; const timers = [];
const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {}, cancelAndHoldAtTime() {} });
const node = () => ({ gain: param(), frequency: param(), playbackRate: param(), threshold: param(), knee: param(), ratio: param(), attack: param(), release: param(), connect() {}, start() { starts.push(this.frequency.value); }, stop() {} });
class AC { constructor() { this.state = "running"; this.currentTime = 0; this.destination = {}; } createGain() { return node(); } createOscillator() { return node(); } createBufferSource() { return node(); } createDynamicsCompressor() { return node(); } resume() { return Promise.resolve(); } suspend() {} }
const ctx = { window: {}, AudioContext: AC, document: { createElement: () => ({ style: {} }), head: { appendChild() {} }, getElementById: () => null, addEventListener() {} }, console,
  setTimeout: (f, ms) => { timers.push([nowMs + ms, f]); return timers.length; }, clearTimeout: (i) => { if (timers[i - 1]) timers[i - 1][1] = null; }, devicePixelRatio: 1,
  performance: { now: () => nowMs }, localStorage: { getItem: () => null, setItem() {} } };
ctx.globalThis = ctx; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(__dirname + "/../tune.js", "utf8"), ctx);
const T = ctx.Tune, run = (ms) => { nowMs += ms; for (const x of timers) if (x[1] && x[0] <= nowMs) { const f = x[1]; x[1] = null; f(); } };
const fund = () => starts.filter((_, i) => i % 3 === 0).map(f => Math.round(12 * Math.log2(f / 440) + 69)), notes = () => fund().length;   // 합성음 = 음마다 배음 3개
T.tone(60); const n1 = notes(); assert.strictEqual(n1, 1, "첫 음은 바로");
for (let m = 61; m <= 72; m++) { run(10); T.tone(m); }   // 12음을 120ms에 훑음
run(100);
assert.ok(notes() <= 3, "빠르게 훑어도 소리 조각은 몇 개만: " + notes());
assert.ok(fund().includes(72), "마지막 음은 울림");
starts = []; run(200); T.tone(50); run(80); T.tone(52); run(80); T.tone(54);
assert.strictEqual(notes(), 3, "천천히 누르면 다 울림");
T.toneOff(); run(400); starts = []; T.tone(40); run(5); T.tone(41); T.toneOff(); run(200); assert.ok(fund().includes(41), "훑다가 바로 떼도 마지막 음은 울림");
T.toneOff(); run(400); starts = []; T.tone(60); run(10); T.tone(62); run(10); T.tone(60); run(200); assert.ok(!fund().includes(62), "도→레→도 빨리 돌아오면 레는 안 울림");
console.log("kb-glide ok");
