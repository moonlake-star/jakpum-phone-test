// (12/10 사용자 '폰에서도 R3') R3 처리기(AudioWorklet)를 가짜 오디오 스레드에서 돌려 확인: 키 올림·자리 맞춤·키만 바꿀 땐 끊김 없이·멈춤
const fs = require("fs"), vm = require("vm"), assert = require("assert"), path = require("path");
const SR = 44100; let P = null;
const ctx = { console, Date, Math, WebAssembly, Float32Array, Uint32Array, Promise, sampleRate: SR, currentTime: 0,
  AudioWorkletProcessor: class { constructor() { this.port = { postMessage: (m) => (ctx.msgs.push(m)), onmessage: null }; } }, registerProcessor: (n, C) => { ctx.C = C; }, msgs: [] };
vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(__dirname, "../teacher/vendor/r3-worklet.js"), "utf8"), ctx);
(async () => {
  const wasm = fs.readFileSync(path.join(__dirname, "../teacher/vendor/rubberband.wasm"));
  P = new ctx.C({ processorOptions: { wasm } }); for (let i = 0; i < 100 && !ctx.msgs.some(m => m.t === "ready" || m.t === "fail"); i++) await new Promise(r => setTimeout(r, 20));
  assert.ok(ctx.msgs.some(m => m.t === "ready"), "wasm 준비 " + JSON.stringify(ctx.msgs));
  const N = SR * 6, L = new Float32Array(N); for (let i = 0; i < N; i++) L[i] = 0.4 * Math.sin(2 * Math.PI * 440 * i / SR);
  for (let i = SR * 3; i < SR * 3 + 200; i++) L[i] = 0.9;   // 3.000초에 딸깍
  P.port.onmessage({ data: { t: "buf", id: 1, ch: [L, L.slice()] } });
  const run = (sec) => { const o = [new Float32Array(128), new Float32Array(128)], got = []; for (let k = 0; k < Math.round(sec * SR / 128); k++) { P.process([], [o]); got.push(...o[0]); ctx.currentTime += 128 / SR; } return Float32Array.from(got); };
  const peak = (y) => { let best = 0, bf = 0; for (let f = 340; f < 560; f += 0.5) { let re = 0, im = 0; for (let i = 0; i < y.length; i++) { re += y[i] * Math.cos(2 * Math.PI * f * i / SR); im += y[i] * Math.sin(2 * Math.PI * f * i / SR); } const m = re * re + im * im; if (m > best) { best = m; bf = f; } } return bf; };
  P.port.onmessage({ data: { t: "sch", s: { output: 0, active: true, input: 1, rate: 1, semitones: 2, formantCompensation: false, loopStart: 0, loopEnd: 0 } } });
  const t0 = Date.now(), y = run(1.5), ms = Date.now() - t0;
  const f = peak(y.subarray(SR * 0.5, SR * 1.0)); assert.ok(Math.abs(f - 440 * 2 ** (2 / 12)) < 3, "2반음 올림: " + f);
  // 1초 자리에서 시작 → 딸깍(3초)은 출력 2초쯤
  const z = y.length; const rest = run(1.0); const all = Float32Array.from([...y, ...rest]); let ci = -1; for (let i = Math.round(SR * 1.8); i < all.length; i++) if (Math.abs(all[i]) > 0.75) { ci = i; break; }
  assert.ok(ci > 0 && Math.abs(ci / SR - 2.0) < 0.03, "자리 맞춤(딸깍 2.00초 근처): " + (ci / SR));
  // 같은 자리에서 키만 바꾸면 끊김(무음) 없이
  P.port.onmessage({ data: { t: "sch", s: { output: ctx.currentTime, active: true, input: P.pos, rate: 1, semitones: -3 } } });
  const w = run(0.6); let minRms = 1; for (let k = 0; k + 1024 <= w.length; k += 1024) { let s = 0; for (let i = k; i < k + 1024; i++) s += w[i] * w[i]; minRms = Math.min(minRms, Math.sqrt(s / 1024)); }
  assert.ok(minRms > 0.1, "키만 바꿀 땐 끊김 없음: " + minRms.toFixed(3));
  const f2 = peak(w.subarray(SR * 0.3, SR * 0.55)); assert.ok(Math.abs(f2 - 440 * 2 ** (-3 / 12)) < 3, "−3반음: " + f2);
  P.port.onmessage({ data: { t: "sch", s: { output: ctx.currentTime, active: false } } }); const s0 = run(0.1); assert.ok(s0.every(v => v === 0), "멈추면 무음");
  // (12/10 코덱스 P1) 재생 예약 직후 멈춤은 멈춤이 이김 · 구간 반복이 바뀌면 새로
  P.port.onmessage({ data: { t: "sch", s: { output: ctx.currentTime + 0.08, active: true, input: 2, rate: 1, semitones: 0 } } });
  P.port.onmessage({ data: { t: "sch", s: { output: ctx.currentTime, active: false } } });
  const s1 = run(0.3); assert.ok(s1.every(v => v === 0), "예약 직후 멈춤 = 무음 유지");
  P.port.onmessage({ data: { t: "sch", s: { output: ctx.currentTime, active: true, input: 1, rate: 1, semitones: 0, loopStart: 0, loopEnd: 0 } } }); run(0.2);
  const rd0 = P.rd; P.port.onmessage({ data: { t: "sch", s: { output: ctx.currentTime, active: true, input: P.pos, rate: 1, semitones: 0, loopStart: 4, loopEnd: 5 } } }); run(0.01);
  assert.ok(P.rd < rd0 + 44100 * 0.5 && P.loop && P.loop[0] === 4 * 44100, "구간 바뀌면 다시 시작(새 구간 기억)");
  console.log("r3-worklet ok · 이 컴퓨터 처리 부하(반주 한 트랙) " + (ms / 1.5 / 10).toFixed(1) + "%");
})().catch(e => { console.error(e); process.exit(1); });
