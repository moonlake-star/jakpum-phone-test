// (12/31 사용자 '노래 영상의 보컬 음정 보정만 빠르게') 영상은 폰에 둔 채
//   ① extractAudio: 영상에서 소리만 그대로 꺼냄(다시 압축 안 함) → 이것만 서버로
//   ② swap: 보정한 소리를 원래 영상에 넣은 새 mp4(화면은 다시 압축 안 함)
// 파일 읽기·쓰기는 mediabunny 1.66.8(MPL-2.0, 고치지 않은 원본 · MEDIABUNNY-LICENSE.txt)
const VideoSwap = (() => {
  const LIB = "../export/mediabunny.min.mjs?v=1.66.8", ENV = 100, SR = 8000;
  let M = null; const lib = () => (M ||= import(new URL(LIB, document.baseURI).href).catch((e) => { M = null; throw e; }));
  const isVideo = (f) => /^video\//.test(f?.type || "") || /\.(mp4|mov|m4v|webm|mkv)$/i.test(f?.name || "");
  const open = async (file) => { const L = await lib(); return { L, inp: new L.Input({ formats: L.ALL_FORMATS, source: new L.BlobSource(file) }) }; };

  async function extractAudio(file) {   // → {blob, ext} · 영상이 아니거나 꺼낼 수 없으면 null(부르는 쪽이 파일째 올림)
    const { L, inp } = await open(file);
    try {
      const v = await inp.getPrimaryVideoTrack(), a = await inp.getPrimaryAudioTrack();
      if (!a) throw new Error("이 영상에는 소리가 없어요");
      const pcm = /^pcm-(s16|s24|s32|f32)$/.test(a.codec || "");   // 편집 프로그램이 무압축 소리로 뽑은 mov → wav로 그대로
      if (!v || !(pcm || ["aac", "mp3", "opus"].includes(a.codec))) return null;
      const target = new L.BufferTarget(), out = new L.Output({ format: pcm ? new L.WavOutputFormat() : new L.Mp4OutputFormat({ fastStart: "in-memory" }), target }), src = new L.EncodedAudioPacketSource(a.codec);
      out.addAudioTrack(src); await out.start();
      const meta = { decoderConfig: await a.getDecoderConfig() }; let t0 = null;
      for await (const p of new L.EncodedPacketSink(a).packets()) { t0 ??= p.timestamp; await src.add(p.clone({ timestamp: Math.max(0, p.timestamp - t0) }), meta); }
      if (t0 == null) return null;
      await out.finalize(); return { blob: new Blob([target.buffer], { type: pcm ? "audio/wav" : "audio/mp4" }), ext: pcm ? ".wav" : ".m4a", dur: Math.round(await a.computeDuration()) };
    } finally { inp.dispose?.(); }
  }

  // ── 맞추기: 고른 영상이 이 곡인지 + 몇 초에서 시작하는지 ──
  function lowMono(chs, sr) {   // → 8kHz 한 채널(구간 평균)
    const n = Math.floor(chs[0].length * SR / sr), y = new Float32Array(n), k = sr / SR;
    for (let i = 0; i < n; i++) { const a = Math.floor(i * k), b = Math.min(chs[0].length, Math.max(a + 1, Math.floor((i + 1) * k))); let s = 0; for (const c of chs) for (let j = a; j < b; j++) s += c[j]; y[i] = s / ((b - a) * chs.length); }
    return y;
  }
  function env(y) { const h = SR / ENV, n = Math.floor(y.length / h), e = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < h; j++) s += y[i * h + j] ** 2; e[i] = Math.log10(Math.sqrt(s / h) + 1e-3); } return e; }
  function corr(a, b, lag, from = 0, to = a.length, step = 1) {   // a[i] ↔ b[i - lag]
    let n = 0, sa = 0, sb = 0, aa = 0, bb = 0, ab = 0; const i0 = Math.max(from, lag), i1 = Math.min(to, b.length + lag);
    for (let i = i0; i < i1; i += step) { const x = a[i], z = b[i - lag]; n++; sa += x; sb += z; aa += x * x; bb += z * z; ab += x * z; }
    if (n < 50) return -1; const d = Math.sqrt((aa - sa * sa / n) * (bb - sb * sb / n)); return d > 0 ? (ab - sa * sb / n) / d : -1;
  }
  function align(orig, mix) {   // 둘 다 8kHz 한 채널 → {t: 보정한 소리의 0초가 영상 소리의 몇 초인지, r}
    const eo = env(orig), em = env(mix), R = 5 * ENV; let best = -2, L = 0;
    for (let l = -R; l <= R; l++) { const c = corr(eo, em, l); if (c > best) { best = c; L = l; } }
    if (best < 0.6) return { t: 0, r: best, ok: false };
    const c0 = L * SR / ENV, W = 4 * SR, got = [];   // 파형으로 ±30ms 안에서 정밀하게 — 여러 곳이 같은 답일 때만 씀
    for (const q of [0.15, 0.3, 0.45, 0.6, 0.75]) { const a = Math.floor(orig.length * q); if (a + W > orig.length) continue; let b = -2, bl = c0;
      for (let l = c0 - 240; l <= c0 + 240; l++) { const c = corr(orig, mix, l, a, a + W, 3); if (c > b) { b = c; bl = l; } } if (b > 0.25) got.push(bl); }
    got.sort((x, y) => x - y); const m = got[got.length >> 1], near = got.filter((x) => Math.abs(x - m) <= 16).length;
    return { t: (near >= 2 && near * 2 > got.length ? m : c0) / SR, r: best, ok: true };
  }
  async function original(L, track) {   // 영상 안 소리 → 영상 시각에 맞춘 8kHz 한 채널
    const parts = []; let end = 0;
    for await (const { buffer: b, timestamp: t } of new L.AudioBufferSink(track).buffers()) { const y = lowMono(Array.from({ length: Math.min(2, b.numberOfChannels) }, (_, c) => b.getChannelData(c)), b.sampleRate), at = Math.round(t * SR); parts.push([at, y]); end = Math.max(end, at + y.length); }
    const o = new Float32Array(Math.max(0, end)); for (const [at, y] of parts) o.set(at < 0 ? y.subarray(Math.min(y.length, -at)) : y, Math.max(0, at)); return o;
  }

  async function sink(L) {   // 큰 영상도 되게 폰 저장 공간에 바로 씀(안 되면 메모리)
    try {
      const dir = await navigator.storage.getDirectory(), nm = `vn-video-swap-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}.mp4`;
      try { const old = []; for await (const [k, h] of dir.entries()) if (k.startsWith("vn-video-swap") && Date.now() - (await h.getFile()).lastModified > 30 * 60e3) old.push(k); for (const k of old) await dir.removeEntry(k); } catch {}   // 영상마다 다른 이름 — 연달아 만들 때 앞 영상이 저장되는 중에 지워지지 않게 · 30분 지난 것만 정리
      const h = await dir.getFileHandle(nm, { create: true }), w = await h.createWritable();
      return { target: new L.StreamTarget(w, { chunked: true }), blob: async () => new Blob([await h.getFile()], { type: "video/mp4" }) };
    } catch { const target = new L.BufferTarget(); return { target, blob: async () => new Blob([target.buffer], { type: "video/mp4" }) }; }
  }
  async function swap(file, ch, sr, say = () => {}) {   // ch: 보정한 소리(채널별 Float32Array) → {blob, offset, codec}
    const { L, inp } = await open(file); let out = null;
    try {
      const v = await inp.getPrimaryVideoTrack(), a = await inp.getPrimaryAudioTrack();
      if (!v) throw new Error("영상 파일이 아니에요"); if (!a) throw new Error("이 영상에는 소리가 없어서 맞출 수 없어요");
      const fmt = new L.Mp4OutputFormat({ fastStart: false });
      if (!fmt.getSupportedVideoCodecs().includes(v.codec)) throw new Error("이 영상 형식은 아직 안 돼요 · WAV로 받아 편집 앱에서 넣어 주세요");
      let codec = null; for (const c of ["aac", "opus"]) if (await L.canEncodeAudio(c, { numberOfChannels: ch.length, sampleRate: sr, bitrate: 256000 })) { codec = c; break; }
      if (!codec) throw new Error("이 기기(브라우저)는 영상에 소리 넣기를 지원하지 않아요 · 크롬에서 열거나 WAV로 받아 편집 앱에서 넣어 주세요");
      say("영상 소리와 맞추는 중…"); await new Promise((f) => setTimeout(f, 20));
      const al = align(await original(L, a), lowMono(ch, sr)); if (!al.ok) throw new Error("이 곡을 찍은 영상이 아닌 것 같아요 · 올렸던 영상을 골라 주세요");
      const dur = await v.computeDuration(), k = await sink(L); out = new L.Output({ format: fmt, target: k.target });
      const vs = new L.EncodedVideoPacketSource(v.codec), as = new L.AudioSampleSource({ codec, bitrate: 256000 });
      out.addVideoTrack(vs, { rotation: v.rotation }); out.addAudioTrack(as); await out.start();
      const pk = new L.EncodedPacketSink(v), first = await v.getFirstTimestamp(), base = Math.max(0, -first), meta = { decoderConfig: await v.getDecoderConfig() };
      let pos = Math.max(0, Math.round(-(al.t + base) * sr)); const at = al.t + base, stop = Math.min(ch[0].length, Math.round((dur + base - at) * sr));
      const audioTo = async (t) => { while (pos < stop && at + pos / sr <= t) { const n = Math.min(sr >> 1, stop - pos), d = new Float32Array(n * ch.length); ch.forEach((c, i) => d.set(c.subarray(pos, pos + n), i * n));
        const s = new L.AudioSample({ data: d, format: "f32-planar", numberOfChannels: ch.length, sampleRate: sr, timestamp: at + pos / sr }); await as.add(s); s.close(); pos += n; } };
      let shown = -1;
      for await (const p of pk.packets()) { await audioTo(p.timestamp + base + 0.5); await vs.add(base ? p.clone({ timestamp: p.timestamp + base }) : p, meta); const q = Math.min(99, Math.floor(100 * Math.max(0, p.timestamp) / dur)); if (q !== shown) say(`영상에 넣는 중… ${shown = q}%`); }
      await audioTo(Infinity); await out.finalize(); out = null; return { blob: await k.blob(), offset: al.t, r: al.r, codec };
    } finally { if (out) try { await out.cancel(); } catch {} inp.dispose?.(); }
  }
  return { isVideo, extractAudio, swap, align, lowMono };
})();
if (typeof module !== "undefined") module.exports = VideoSwap;
