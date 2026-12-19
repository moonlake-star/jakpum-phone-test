// 노래 영상 — 파일 보관(폰 안에만) · 장면 조각 · 저장(인코딩)
import * as MB from "./vendor/mediabunny.min.mjs";
import { layersAt, srcT, clipGain, kbOf, Limiter, TAIL, PICMAX, mEnd, musGain } from "./core.mjs";
import { compose } from "./draw.mjs";
import * as FX from "./beauty.mjs";
const SR = 48000, FPS = 30;

/* ── 편집 기록: IndexedDB · 원본: OPFS(브라우저가 폰 안에 따로 두는 자리) ── */
let db; const open = () => db || (db = new Promise((ok, no) => { const r = indexedDB.open("cover-video", 1); r.onupgradeneeded = () => { r.result.createObjectStore("proj", { keyPath: "id" }); r.result.createObjectStore("media", { keyPath: "id" }); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));
const tx = async (st, m, f) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction(st, m), r = f(t.objectStore(st)); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error); }); };
export const DB = { put: (s, v) => tx(s, "readwrite", (o) => o.put(v)), get: (s, k) => tx(s, "readonly", (o) => o.get(k)), all: (s) => tx(s, "readonly", (o) => o.getAll()), del: (s, k) => tx(s, "readwrite", (o) => o.delete(k)) };
const dir = () => navigator.storage.getDirectory();
export async function keep(id, file) {   // 원본 복사. 자리가 모자라면 false(이번에는 쓸 수 있지만 다시 열면 없음)
  try {
    const e = await navigator.storage.estimate(); if (e.quota - e.usage < file.size * 1.2 + 6e8) return false;
    const h = await (await dir()).getFileHandle("m-" + id, { create: true }), w = await h.createWritable(); try { await file.stream().pipeTo(w); } catch (x) { await drop("m-" + id); throw x; } return true;
  } catch { return false; }
}
export const drop = async (n) => { try { await (await dir()).removeEntry(n); } catch { /* 없으면 그만 */ } };
export const fetchFile = async (id, name, type) => { try { const f = await (await (await dir()).getFileHandle("m-" + id)).getFile(); return f.size ? new File([f], name, { type }) : null; } catch (e) { if (e.name === "NotFoundError") return null; throw e; } };
/* 안 쓰는 파일 정리. 다른 창에서 방금 넣은 것일 수 있어 새 파일은 남김(이름 앞 8자가 만든 시각) */
export async function sweep(used) { try { for await (const n of (await dir()).keys()) { const age = Date.now() - parseInt(n.replace(/^(out|m)-/, "").slice(0, 8), 36); if (n.startsWith("out-") ? age > 36e5 : n.startsWith("m-") && !used.has(n.slice(2)) && age > 864e5) await drop(n); } } catch { /* 다음에 */ } }

const input = (file) => new MB.Input({ source: new MB.BlobSource(file), formats: MB.ALL_FORMATS });
/* 영상 살펴보기: 첫 장면을 실제로 풀어 봄 */
export async function probe(file) {
  const inp = input(file); try {
    const v = await inp.getPrimaryVideoTrack(); if (!v) return { err: "영상이 없는 파일입니다" };
    if (!(await v.canDecode())) return { err: "이 폰에서 열 수 없는 영상입니다" };
    const s = await new MB.VideoSampleSink(v).getSample(await v.getFirstTimestamp()); if (!s) return { err: "영상을 읽지 못했습니다" }; s.close();
    const a = await inp.getPrimaryAudioTrack(); return { dur: Math.floor((await inp.computeDuration([v])) * 100) / 100, w: await v.getDisplayWidth(), h: await v.getDisplayHeight(), aud: !!a && await a.canDecode() };
  } catch { return { err: "영상을 읽지 못했습니다" }; } finally { inp.dispose(); }
}
export const isPic = (f) => /^image\//.test(f.type) || (!/^(video|audio)\//.test(f.type) && /\.(jpe?g|png|webp|gif|heic|heif|avif|bmp)$/i.test(f.name));
/* 크롬이 못 여는 HEIC는 앱이 직접 풀기. 사진 한 장마다 작업자를 새로 띄워 메모리를 바로 비움 */
const SHORT = 2240, LONG = 4096, isHeic = async (f) => /hei[cf]/i.test(f.type + f.name) || /^ftyp(hei[cxms]|hev[cxms]|mif1|msf1)/.test(new TextDecoder("latin1").decode(await f.slice(4, 12).arrayBuffer()));
async function heic(file) {
  const buf = await file.arrayBuffer(), w = new Worker(new URL("heic.js", import.meta.url), { type: "module" });
  try { return await new Promise((ok, no) => { const t = setTimeout(() => no(new Error("heic time")), 6e4); w.onmessage = ({ data }) => { clearTimeout(t); data.b ? ok(data.b) : no(new Error(data.err)); }; w.onerror = () => { clearTimeout(t); no(new Error("heic worker")); }; w.postMessage({ buf, short: SHORT, long: LONG }, [buf]); }); } finally { w.terminate(); }
}
/* 사진: 바로 세워서 알맞은 크기로 줄여 둠(요즘 폰 사진은 5천만 화소라 그대로 쓰면 느림) */
export async function photo(file) {
  let b; try {
    b = await createImageBitmap(file).catch(async (e) => { if (await isHeic(file)) return heic(file); throw e; }); const k = Math.min(1, SHORT / Math.min(b.width, b.height), LONG / Math.max(b.width, b.height)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(b.width * k)); c.height = Math.max(1, Math.round(b.height * k));
    const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(b, 0, 0, c.width, c.height); const o = await new Promise((r) => c.toBlob(r, "image/jpeg", .93)); if (!o) throw new Error("blob");
    return { file: new File([o], file.name, { type: "image/jpeg" }), kind: "img", dur: PICMAX, w: c.width, h: c.height, aud: false };
  } catch (e) { return { err: e?.message === "big" ? "사진이 너무 큽니다(6천만 화소까지). 작은 사진으로 넣어 주세요" : "사진을 읽지 못했습니다" }; } finally { b?.close(); }
}
export async function picThumb(file) { const b = await createImageBitmap(file), k = 150 / Math.min(b.width, b.height), c = document.createElement("canvas"); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(b, 0, 0, c.width, c.height); b.close(); return { t: 0, c }; }
export async function tags(file) { const inp = input(file); try { return await inp.getMetadataTags(); } catch { return null; } finally { inp.dispose(); } }
/* 장면 조각: 빨리 풀리는 자리(키프레임)만 골라 작은 그림으로 */
export async function thumbs(file, times, put, alive, exact = false) {
  const inp = input(file); try {
    const v = await inp.getPrimaryVideoTrack(), ps = new MB.EncodedPacketSink(v), W = await v.getDisplayWidth(), H = await v.getDisplayHeight(), k = 150 / Math.min(W, H), sink = new MB.VideoSampleSink(v), seen = new Set(), T = [];
    for (const t of times) { if (!alive()) return; const p = exact ? { timestamp: t } : await ps.getKeyPacket(t, { metadataOnly: true }) || await ps.getFirstPacket({ metadataOnly: true }); if (p && !seen.has(p.timestamp)) { seen.add(p.timestamp); T.push(p.timestamp); } }
    for await (const s of sink.samplesAtTimestamps(T)) { if (!s) continue; if (!alive()) { s.close(); return; } const c = document.createElement("canvas"); c.width = Math.round(W * k); c.height = Math.round(H * k); s.draw(c.getContext("2d"), 0, 0, c.width, c.height); put({ t: s.timestamp, c }); s.close(); }
  } catch { /* 조각 없이도 편집됨 */ } finally { inp.dispose(); }
}

/* 영상 소리를 48kHz 스테레오로 조금씩 꺼내기 */
async function clipAudio(file, from) {
  const inp = input(file), a = await inp.getPrimaryAudioTrack(); if (!a) { inp.dispose(); return null; }
  const it = new MB.AudioBufferSink(a).buffers(Math.max(0, from - .05)); let q = [], done = false;
  const at = (b, ch, x) => { const d = b.getChannelData(Math.min(ch, b.numberOfChannels - 1)), i = Math.floor(x), f = x - i; if (!f) return d[i] || 0; const p = d[i - 1] ?? d[i] ?? 0, y0 = d[i] ?? 0, y1 = d[i + 1] ?? y0, y2 = d[i + 2] ?? y1; return y0 + .5 * f * (y1 - p + f * (2 * p - 5 * y0 + 4 * y1 - y2 + f * (3 * (y0 - y1) + y2 - p))); };
  return {
    async add(L, R, off, n, t0, gain) {   // 원본 t0초부터 n표본을 L/R[off…]에 더함
      const end = t0 + n / SR; while (!done && (!q.length || q[q.length - 1].timestamp + q[q.length - 1].duration < end + .01)) { const r = await it.next(); if (r.done) done = true; else q.push(r.value); }
      while (q.length && q[0].timestamp + q[0].duration < t0 - .02) q.shift(); let k = 0;
      for (let i = 0; i < n; i++) { const t = t0 + i / SR; while (k < q.length && t >= q[k].timestamp + q[k].duration) k++; const b = q[k]; if (!b || t < b.timestamp) continue; const x = (t - b.timestamp) * b.buffer.sampleRate, rx = Math.abs(x - Math.round(x)) < 1e-3 ? Math.round(x) : x, g = gain(i); L[off + i] += at(b.buffer, 0, rx) * g; R[off + i] += at(b.buffer, 1, rx) * g; }
    }, async end() { await it.return?.(); inp.dispose(); },
  };
}
export const SIZE = { "16:9": [1920, 1080], "9:16": [1080, 1920], "1:1": [1080, 1080] };

/* 저장. P 시간표, V 그리기 재료, file(id), music AudioBuffer(48k)|null */
export async function render({ S, P, V, file, music, name, size, onP, stop }) {
  V.pre = 0; if (V.fx && FX.face(V.fx)) await Promise.race([FX.ready(), new Promise((r) => setTimeout(r, 30000))]);   // 30초 안에 준비 안 되면 얼굴 보정 없이   // 얼굴 보정: 얼굴 찾기를 먼저 준비(실패하면 뽀샤시만)
  let [W, H] = size || SIZE[S.ratio], br = 8e6; const ok = () => MB.canEncodeVideo("avc", { width: W, height: H, bitrate: br, frameRate: FPS });
  if (!(await ok())) { W = W * 2 / 3 & ~1; H = H * 2 / 3 & ~1; br = 5e6; if (!(await ok())) throw new Error("이 폰의 크롬은 영상 저장을 지원하지 않습니다"); }
  if (!(await MB.canEncodeAudio("aac", { numberOfChannels: 2, sampleRate: SR, bitrate: 192e3 }))) (await import("./vendor/mediabunny-aac-encoder.min.mjs")).registerAacEncoder();
  const h = await (await dir()).getFileHandle(name, { create: true }), ws = await h.createWritable();
  const out = new MB.Output({ format: new MB.Mp4OutputFormat({ fastStart: false }), target: new MB.StreamTarget(ws, { chunked: true, chunkSize: 4 << 20 }) });
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d", { alpha: false });
  const vs = new MB.CanvasSource(cv, { codec: "avc", bitrate: br, keyFrameInterval: 1, latencyMode: "quality" }), as = new MB.AudioSampleSource({ codec: "aac", bitrate: 192e3 });
  out.addVideoTrack(vs, { frameRate: FPS }); out.addAudioTrack(as); if (V.song) out.setMetadataTags({ title: V.song[0], artist: V.sg || V.song[1] });
  const run = new Map(), F = Math.round(P.end * FPS), N = Math.round(P.end * SR), lim = new Limiter(SR), au = new Map(); let wrote = 0;
  const reader = async (q) => {   // 이 영상에서 쓸 장면만 차례로
    if (q.c.img) { const b = await createImageBitmap(file(q.c.m)), s = { displayWidth: b.width, displayHeight: b.height, draw: (g, x, y, w, h) => g.drawImage(b, x, y, w, h) }; return { at: async () => s, end: async () => b.close() }; }
    const inp = input(file(q.c.m)), v = await inp.getPrimaryVideoTrack(), n0 = Math.ceil(q.s * FPS - 1e-6), n1 = Math.ceil(Math.min(q.e, P.C) * FPS - 1e-6), T = []; for (let n = n0; n < n1; n++) T.push(srcT(q.c, q.c.a + n / FPS - q.s));
    const it = new MB.VideoSampleSink(v).samplesAtTimestamps(T); let cur = null, n = n0;
    return { async at(m) { while (n <= m) { const r = await it.next(); n++; if (r.done) break; if (r.value) { cur?.close(); cur = r.value; } } return cur; }, async end() { await it.return?.(); cur?.close(); cur = null; inp.dispose(); } };
  };
  const audio = async (n) => {   // n표본을 섞어 리미터를 지나 저장. 리미터가 늦는 만큼은 맨 앞에서 버림
    const s0 = audio.p || 0, L = new Float32Array(n), R = new Float32Array(n);
    if (music) { const a = music.getChannelData(0), b = music.getChannelData(Math.min(1, music.numberOfChannels - 1)), o = Math.round(S.mus.from * SR) + s0, lim2 = Math.min(a.length, Math.round(mEnd(S.mus) * SR)); for (let i = 0; i < n && o + i < lim2; i++) { const k = musGain(S, P, (s0 + i) / SR); L[i] = a[o + i] * k; R[i] = b[o + i] * k; }   /* 끝 자른 곳까지만, 소리·서서히 */ const e = N - s0; if (e < n + 1440) for (let i = Math.max(0, e - 1440); i < n; i++) { const k = Math.max(0, (e - i) / 1440); L[i] *= k; R[i] *= k; } }   // 파일 맨 끝 0.03초만 정리('딱' 소리 방지)
    if (S.snd.on) for (const q of P) { if (q.c.img) continue;
      const a = Math.max(s0, Math.round(q.s * SR)), b = Math.min(s0 + n, Math.round(Math.min(q.e, P.C) * SR)); if (b <= a) { if (au.get(q) && s0 > q.e * SR) { await au.get(q).end(); au.set(q, null); } continue; }
      if (!au.has(q)) au.set(q, await clipAudio(file(q.c.m), q.c.a + a / SR - q.s)); const r = au.get(q); if (r) await r.add(L, R, a - s0, b - a, q.c.a + a / SR - q.s, (i) => clipGain(P, q, (a + i) / SR, S.snd));
    }
    audio.p = s0 + n; lim.process(L, R); const skip = Math.max(0, lim.lat - s0), m = Math.min(n - skip, N - wrote); if (m <= 0) return;
    const d = new Float32Array(m * 2); d.set(L.subarray(skip, skip + m), 0); d.set(R.subarray(skip, skip + m), m);
    const x = new MB.AudioSample({ data: d, format: "f32-planar", numberOfChannels: 2, sampleRate: SR, timestamp: wrote / SR }); wrote += m; await as.add(x); x.close();
  };
  audio.p = 0;
  try {
    if (V.fx && FX.face(V.fx) && FX.state() === "ok") {   // (12/15) 얼굴 미리 훑기: 앞으로 한 번 + 얼굴이 새로 나타난 곳은 거꾸로 따라가 화면 끝까지(캡컷 '리버스' 방법을 자동으로)
      let back = 0; await FX.readyBack(); FX.scanStart(F); const sv = { ...V, scan: true }; V.pre = 0;
      for (let n = 0; n < F; n++) {
        if (stop()) throw new Error("stop"); const t = n / FPS;
        const ls = []; for (const l of layersAt(P, t)) { let r = run.get(l.q); if (!r) run.set(l.q, r = await reader(l.q)); const s = await r.at(n); if (s) ls.push({ k: l.q.c.m + ":" + l.q.s, al: l.al, w: s.displayWidth, h: s.displayHeight, pan: l.q.c.ox, fit: l.q.c.fit, kb: kbOf(l.q, t), draw: (g, x, y, w, h) => s.draw(g, x, y, w, h) }); }
        for (const [q, r] of run) if (r && t >= Math.min(q.e, P.C)) { await r.end(); run.set(q, null); }
        sv.n = n; compose(g, W, H, t, sv, ls); while (FX.healing()) { await FX.healing(); compose(g, W, H, t, sv, ls); } if (!FX.backOn() && back++ < 3) await FX.readyBack();   /* 얼굴 찾기가 고장 나 다시 만들었으면 이 장면부터 다시 */
        if (n % 6 === 0) { onP(n / F * .4, cv, "얼굴 찾는 중"); await new Promise((r) => setTimeout(r)); }
      }
      for (const r of run.values()) await r?.end(); run.clear(); FX.scanEnd(); V.pre = .4;
    }
    await out.start();
    for (let n = 0; n < F; n++) {
      if (stop()) throw new Error("stop"); const t = n / FPS; if (n % FPS === 0) await audio(SR);
      const ls = []; for (const l of layersAt(P, t)) { let r = run.get(l.q); if (!r) run.set(l.q, r = await reader(l.q)); const s = await r.at(n); if (s) ls.push({ k: l.q.c.m + ":" + l.q.s, al: l.al, w: s.displayWidth, h: s.displayHeight, pan: l.q.c.ox, fit: l.q.c.fit, kb: kbOf(l.q, t), draw: (g, x, y, w, h) => s.draw(g, x, y, w, h) }); }
      for (const [q, r] of run) if (r && t >= Math.min(q.e, P.C)) { await r.end(); run.set(q, null); }
      V.n = n; compose(g, W, H, t, V, ls); await vs.add(t, 1 / FPS); if (n % 6 === 0) { onP((V.pre || 0) + n / F * (1 - (V.pre || 0)), cv); await new Promise((r) => setTimeout(r)); }
    }
    while (wrote < N) await audio(Math.min(SR, N - wrote + lim.lat)); await out.finalize();
  } catch (e) { try { await out.cancel(); } catch { /* 이미 멈춤 */ } await ws.abort().catch(() => {}); await drop(name); throw e; } finally { FX.scanClear(); for (const r of [...run.values(), ...au.values()]) try { await r?.end(); } catch { /* 이미 닫힘 */ } }
  onP(1, cv); return { file: await h.getFile(), min: lim.min, W, H, noFace: !!V.fx && FX.face(V.fx) && FX.state() !== "ok" };
}
