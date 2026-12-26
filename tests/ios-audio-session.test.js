// (12/26 사용자 '왜 아이폰 사파리에서는 곡서랍 소리가 안 날까 · 보컬 그래프 소리는 나와') 아이폰 무음 스위치: 웹 오디오는 꺼지고 오디오 태그는 들림
// → 곡서랍(웹 오디오) 재생 때 navigator.audioSession.type = 'playback' · 닫으면 'auto' · 마이크 화면('play-and-record')은 건드리지 않음
const assert = require("assert"), vm = require("vm");
const T = require("./_teacher.js")();
const cut = (a, b) => { const i = T.indexOf(a), j = T.indexOf(b); assert.ok(i >= 0 && j > i, a); return T.slice(i, j); };
const code = "const SD_VENDOR = 'vendor/';" + cut("// <stem-engine>", "// </stem-engine>") + cut("// <stretch-engine>", "// </stretch-engine>");
const head = T.slice(T.indexOf("function musicSession(on)"), T.indexOf("function musicCtx(AC)"));
class Ctx { constructor() { this.state = "suspended"; this.destination = {}; this.audioWorklet = {}; } get currentTime() { return 0; } async resume() { this.state = "running"; } async close() {}
  createGain() { return { gain: { value: 1, cancelScheduledValues() {}, setTargetAtTime() {} }, connect() {}, disconnect() {} }; } createDynamicsCompressor() { return { threshold: {}, knee: {}, ratio: {}, attack: {}, release: {}, connect() {} }; }
  decodeAudioData() { const a = new Float32Array(100); return Promise.resolve({ duration: 10, numberOfChannels: 2, length: 100, getChannelData: () => a }); } }
(async () => {
  const sess = { type: "auto" }, ctx = { navigator: { audioSession: sess }, Blob, Date, Math, Promise, Error, setTimeout, clearTimeout, Float32Array, ArrayBuffer }; vm.createContext(ctx); ctx.globalThis = ctx; ctx.window = ctx;
  const Aud = class { constructor() { this.currentTime = 0; this.paused = true; this.readyState = 4; this.duration = 10; } play() { this.paused = false; return Promise.resolve(); } pause() {} removeAttribute() {} load() {} };
  ctx.Audio = Aud; ctx.URL = { createObjectURL: () => "blob:x", revokeObjectURL() {} };
  const mk = vm.runInContext("(function(){" + head + code + "; return { stretchEngine, musicSession }; })()", ctx);
  const timers = { set: () => 1, clear() {} };
  const e = mk.stretchEngine({ vol: 30, fetchBuf: async () => new ArrayBuffer(4000), timers, AC: Ctx, Audio: () => new Aud(), URL: ctx.URL, lib: async () => { throw new Error("no lib"); } });
  e.unlock(); assert.strictEqual(sess.type, "playback", "곡을 누르는 순간 '음악 재생'(무음 스위치와 상관없이 들림)");
  sess.type = "auto"; await e.play().catch(() => {}); assert.strictEqual(sess.type, "playback", "재생할 때도 다시 맞춤(다른 화면이 auto로 되돌렸어도)");
  e.destroy(); assert.strictEqual(sess.type, "auto", "곡 화면을 닫으면 원래대로");
  sess.type = "play-and-record"; mk.musicSession(true); assert.strictEqual(sess.type, "play-and-record", "마이크 쓰는 중이면 건드리지 않음");
  mk.musicSession(false); assert.strictEqual(sess.type, "play-and-record");
  delete ctx.navigator.audioSession; mk.musicSession(true);   // 예전 아이폰(iOS 16 이하)·다른 브라우저: 조용히 넘어감
  console.log("ios-audio-session ok");
})().catch((e) => { console.error(e); process.exit(1); });
