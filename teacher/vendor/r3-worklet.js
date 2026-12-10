// (12/10 사용자 '키 바꿔 들을 땐 다른 부하가 없으니 폰에서도 R3를 쓰면 좋겠어') Rubber Band R3(Finer) 실시간 처리기 — AudioWorklet 안에서 돎.
// Signalsmith Stretch 노드와 같은 약속만 흉내: addBuffers(채널들) · schedule({output, active, input, rate, semitones, formantCompensation, loopStart, loopEnd})
//   output = 이 시각(ctx 초)부터 적용 · input = 그때 들릴 곡 안 위치(초). 엔진 지연은 여기서 맞춤(시작 패드 넣고 시작 지연만큼 버림).
// rubberband.wasm = rubberband-wasm 3.3.0(Rubber Band Library 3.3.0, GPLv2 — LICENSE-rubberband.txt). 소리 처리만 여기서, 앱 다른 코드와 섞지 않음.
/* global sampleRate, currentTime, registerProcessor, AudioWorkletProcessor */
const RB = { RealTime: 1, Finer: 536870912, FormantPreserved: 16777216, PitchHQ: 33554432, ThreadNever: 65536, ChannelsTogether: 268435456 };
async function rbLoad(bytes) {
  let mem = null; const err = () => 52;
  const inst = (await WebAssembly.instantiate(await WebAssembly.compile(bytes), {
    env: { emscripten_notify_memory_growth: () => {} },
    wasi_snapshot_preview1: { proc_exit: err, fd_read: err, fd_write: (fd, iov, n, pnum) => { new Uint32Array(mem.buffer)[pnum >> 2] = 0; return 0; }, fd_seek: err, fd_close: err, environ_sizes_get: () => 52, environ_get: err, clock_time_get: err },
  }));
  const X = inst.exports; mem = X.memory; X._initialize(); return X;
}
const BLK = 512;
class R3Proc extends AudioWorkletProcessor {
  constructor(o) {
    super(); this.X = null; this.st = 0; this.fm = null; this.ch = null; this.q = []; this.on = false; this.pos = 0; this.rd = 0; this.rate = 1; this.semis = 0; this.loop = null; this.drop = 0;
    this.busyMs = 0; this.blocks = 0; this.lastRep = 0; this.over = 0;
    this.port.onmessage = (e) => { const m = e.data || {};
      if (m.t === "buf") { this.ch = m.ch; this.n = Math.max(...m.ch.map((a) => a.length)); this.port.postMessage({ t: "ack", id: m.id }); }
      else if (m.t === "sch") { this.q.push(m.s); this.q.sort((a, b) => (+a.output || 0) - (+b.output || 0)); } };
    rbLoad(o.processorOptions.wasm).then((X) => { this.X = X; this.port.postMessage({ t: "ready" }); }, (e) => this.port.postMessage({ t: "fail", why: String(e && e.message || e) }));
  }
  mk(formant) {   // 상태는 포먼트 여부가 정해질 때 한 번
    const X = this.X; if (this.st) X.rb_delete(this.st);
    this.fm = !!formant; this.st = X.rb_new(sampleRate, 2, RB.RealTime | RB.Finer | RB.PitchHQ | RB.ThreadNever | (formant ? RB.FormantPreserved : 0), 1 / this.rate, 2 ** (this.semis / 12));
    X.rb_set_max_process_size(this.st, BLK);
    this.pp = X.wasm_malloc(8); this.bi = [X.wasm_malloc(BLK * 4), X.wasm_malloc(BLK * 4)]; this.bo = [X.wasm_malloc(BLK * 4), X.wasm_malloc(BLK * 4)];
    this.po = X.wasm_malloc(8);
  }
  f32(p, n) { return new Float32Array(this.X.memory.buffer, p, n); }
  u32() { return new Uint32Array(this.X.memory.buffer); }
  feed(n, zero) {   // 곡에서 n샘플(구간 반복이면 접어서) → 처리기
    const X = this.X, a = this.f32(this.bi[0], n), b = this.f32(this.bi[1], n), L = this.ch[0], R = this.ch[1] || this.ch[0];
    for (let i = 0; i < n; i++) {
      if (!zero && this.loop && this.rd >= this.loop[1]) this.rd = this.loop[0] + (this.rd - this.loop[0]) % Math.max(1, this.loop[1] - this.loop[0]);
      const k = this.rd | 0, ok = !zero && k >= 0 && k < this.n; a[i] = ok ? L[k] || 0 : 0; b[i] = ok ? R[k] || 0 : 0; if (!zero) this.rd++; }
    const u = this.u32(); u[this.pp >> 2] = this.bi[0]; u[(this.pp >> 2) + 1] = this.bi[1];
    X.rb_process(this.st, this.pp, n, 0);
  }
  pull(n) {   // 처리기에서 n샘플 꺼냄(시작 지연만큼은 버림)
    const X = this.X, u = this.u32(); u[this.po >> 2] = this.bo[0]; u[(this.po >> 2) + 1] = this.bo[1];
    let got = 0, out = [new Float32Array(n), new Float32Array(n)], guard = 0;
    while (got < n && guard++ < 64) {
      let av = X.rb_available(this.st);
      if (av <= 0) { const need = Math.max(1, Math.min(BLK, X.rb_get_samples_required(this.st) || BLK)); this.feed(need, false); continue; }
      if (this.drop > 0) { const d = Math.min(av, this.drop, BLK); X.rb_retrieve(this.st, this.po, d); this.drop -= d; continue; }
      const k = Math.min(av, n - got, BLK), r = X.rb_retrieve(this.st, this.po, k), A = this.f32(this.bo[0], r), B = this.f32(this.bo[1], r);
      out[0].set(A, got); out[1].set(B, got); got += r;
    }
    return out;
  }
  seek(sec) {   // 그 자리부터 새로: 처리기 비우고 시작 패드(0) 넣고 시작 지연만큼 버릴 준비
    const X = this.X; X.rb_reset(this.st); X.rb_set_time_ratio(this.st, 1 / this.rate); X.rb_set_pitch_scale(this.st, 2 ** (this.semis / 12));
    this.rd = Math.round(sec * sampleRate); this.pos = sec;
    let pad = X.rb_get_preferred_start_pad(this.st) | 0; while (pad > 0) { const k = Math.min(BLK, pad); this.feed(k, true); pad -= k; }
    this.drop = X.rb_get_start_delay(this.st) | 0;
  }
  apply(s) {
    if (!this.X || !this.ch) return;
    if (s.formantCompensation != null && (this.fm == null || !!s.formantCompensation !== this.fm)) { this.mk(!!s.formantCompensation); this.on = false; }
    if (!this.st) this.mk(false);
    const was = this.on; this.on = !!s.active;
    if (s.rate != null) this.rate = Math.max(0.25, Math.min(4, +s.rate || 1));
    if (s.semitones != null) this.semis = +s.semitones || 0;
    if (s.loopEnd != null) this.loop = +s.loopEnd > +s.loopStart ? [Math.round(+s.loopStart * sampleRate), Math.round(+s.loopEnd * sampleRate)] : null;
    if (!this.on) return;
    const inp = s.input != null ? +s.input : this.pos;
    if (!was || Math.abs(inp - this.pos) > 0.05) this.seek(inp);   // 멈췄다 다시·다른 자리 = 새로
    else { this.X.rb_set_time_ratio(this.st, 1 / this.rate); this.X.rb_set_pitch_scale(this.st, 2 ** (this.semis / 12)); }   // 같은 자리에서 키·속도만 = 끊김 없이
  }
  process(_in, outs) {
    const o = outs[0], n = o[0].length, t = currentTime;
    while (this.q.length && (+this.q[0].output || 0) <= t + n / sampleRate * 0.5) this.apply(this.q.shift());
    if (!this.on || !this.X || !this.st || !this.ch) { for (const c of o) c.fill(0); return true; }
    const t0 = Date.now(), r = this.pull(n);
    for (let c = 0; c < o.length; c++) o[c].set(r[Math.min(c, 1)]);
    this.pos += n / sampleRate * this.rate; if (this.loop && this.pos * sampleRate >= this.loop[1]) this.pos = (this.loop[0] + (this.pos * sampleRate - this.loop[0]) % Math.max(1, this.loop[1] - this.loop[0])) / sampleRate;
    this.busyMs += Date.now() - t0; this.blocks++;
    if (this.blocks >= 400) { const load = this.busyMs / (this.blocks * n / sampleRate * 1000); this.port.postMessage({ t: "load", load }); this.busyMs = 0; this.blocks = 0; }   // 처리에 쓴 시간 / 소리 길이(1을 넘으면 끊김)
    return true;
  }
}
registerProcessor("jk-r3", R3Proc);
