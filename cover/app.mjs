// 노래 영상 — 화면과 조작
import { editLines, fillMiss, splitLong, keepWords, mergeFit, startAt, endAt, guessSong, plan, layersAt, srcT, clipGain, mEnd, musGain, lyricLines, cardEnd, cardStart, fetchLyrics, songFromTags, nfc, sameSong, kbOf, picFit, cl, MIN, TAIL, PIC, PICMAX, fitEst, minSec } from "./core.mjs";
import { compose, title, loadFonts, FONTS } from "./draw.mjs";
import * as GD from "./drive.mjs";
import * as FX from "./beauty.mjs";
import { DB, keep, drop, fetchFile, sweep, probe, photo, picThumb, isPic, tags, thumbs, render } from "./media.mjs";
const $ = (s) => document.querySelector(s), esc = (s) => String(s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";"), uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const IC = { fill: "M4 4h16v16H4z", fitall: "M4 4h16v16H4zM4 8.5h16M4 15.5h16", mfrom: "M8.5 7.5a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0zM8.5 16.5a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0zM8 9l12 8M8 15l12-8", fade: "M3 19L9 6h6l6 13", cut: "M12 3v18M9 7H4v10h5M15 7h5v10h-5", fx: "M12 3l1.8 4.7 4.7 1.8-4.7 1.8L12 16l-1.8-4.7-4.7-1.8 4.7-1.8zM19 14.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z", x: "M6 6l12 12M18 6L6 18", undo: "M9 6L4 11l5 5M4 11h10a6 6 0 010 12h-2", redo: "M15 6l5 5-5 5M20 11H10a6 6 0 000 12h2", set: "M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5a2.5 2.5 0 110 5 2.5 2.5 0 010-5zM9 14.5a2.5 2.5 0 110 5 2.5 2.5 0 010-5z", film: "M4 5h16v14H4zM8 5v14M16 5v14M4 10h4M4 14h4M16 10h4M16 14h4", mus: "M9 18V6l11-2v12M9 18a3 3 0 11-6 0 3 3 0 016 0zM20 16a3 3 0 11-6 0 3 3 0 016 0z", ly: "M4 6h16M4 11h10M4 16h16M4 21h7", snd: "M4 9v6h4l5 4V5L8 9zM16.5 9a4 4 0 010 6M19 6.5a8 8 0 010 11", mute: "M4 9v6h4l5 4V5L8 9zM17 9.5l5 5M22 9.5l-5 5", rng: "M6 4v16M18 4v16M6 8h12M6 16h12", l: "M14 6l-6 6 6 6M20 12H8", r: "M10 6l6 6-6 6M4 12h12", del: "M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13", play: "M8 5l11 7-11 7z", pause: "M7 5h3v14H7zM14 5h3v14h-3z", ok: "M5 12l5 5L20 7", pen: "M4 20l1-4.5L16 4.5a1.8 1.8 0 012.5 0l1 1a1.8 1.8 0 010 2.5L8.5 19zM14 6.5l3.5 3.5" };
const ic = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`, mm = (t) => { t = Math.max(0, t); return Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0"); }, m1 = (t) => { t = Math.round(t * 10) / 10; return Math.floor(t / 60) + ":" + (t % 60).toFixed(1).padStart(4, "0"); };
document.querySelectorAll("[data-i]").forEach((b) => b.innerHTML = ic(b.dataset.i));
const LS = { get: (k) => { try { return localStorage.getItem("cover." + k) || ""; } catch { return ""; } }, set: (k, v) => { try { localStorage.setItem("cover." + k, v); } catch { /* 이번만 */ } } };

/* ── 상태 ── */
const fresh = () => ({ font: FONTS[LS.get("font")] ? LS.get("font") : "dasi", song: null, clips: [], mus: null, ly: null, snd: { on: false, db: -12 }, ratio: "16:9" });
let rnV = "", lyTxt = "", lyBack = "sync", lyOpen = false, lyCur = -1; let SG = LS.get("singer"), PJ = null, S = fresh(), H = [], RD = [], T = 0, pps = 26, sel = -1, msel = false, playing = false, scr = "", R = null, shName = "", shArg = "", lyQ = "idle", lyI = 0, drag = null, stopAt = 0, tapQ = [], paste = "", saving = null, lyTry = 0, P = plan(S), L = [], V = null;
const M = new Map(), F = new Map(), TH = new Map(), URLS = new Map();   // 파일 정보 · 원본 · 장면 조각 · 주소
let MUS = { id: "", buf: null, pk: null };
const url = (id) => { if (!URLS.has(id) && F.has(id)) URLS.set(id, URL.createObjectURL(F.get(id))); return URLS.get(id); };
const unurl = (id) => { if (URLS.has(id)) { URL.revokeObjectURL(URLS.get(id)); URLS.delete(id); } }, tidy = () => { shutAll(); for (const id of [...URLS.keys()]) unurl(id); TH.clear(); };   // 다른 작업으로 바꿀 때 그림·주소 비우기
const sgOf = () => (PJ && PJ.sg) || SG;
const mOnly = () => !!S.mus && !S.clips.length;   /* (12/16) 음악만 넣은 단계: 음악부터 다듬기 */
const csOf = (s, l, p) => Math.min(cardStart(s, l), Math.max(0, p.C - 3.6));   // 짧은 영상은 제목을 앞당겨 꼭 보이게
const calc = () => { P = plan(S); if (mOnly()) { P.C = P.mend; P.end = P.mend; } L = lyricLines(S); V = { P, L, ce: cardEnd(S, L), cs: csOf(S, L, P), song: S.song, sg: sgOf(), font: S.font, fx: FX.any(S.fx) ? S.fx : null, live: true }; };
const snap = () => { RD = []; H.push(JSON.stringify(S)); if (H.length > 40) H.shift(); };
const ed = (f) => { snap(); f(); re(); keepPJ(); };
/* 영상 이름: 직접 붙인 이름이 먼저, 없으면 곡 제목 */
const nameOf = (p, s = p?.S) => p?.name || (s?.song ? s.song[0] : s?.mus ? s.mus.title : "새 영상");
let kt; const keepPJ = () => { clearTimeout(kt); kt = setTimeout(putPJ, 400); };
/* (12/15) 되돌리기 기록도 영상과 함께 폰에 남김(최근 20단계) → 앱을 닫거나 새로고침해도 되돌릴 수 있음. 기록 속 파일도 지우지 않음 */
const HK = 20, stIds = (s) => s ? [...(s.clips || []).map((c) => c.m), s.mus?.m].filter(Boolean) : [];
const hsOf = (a) => (a || []).flatMap((x) => { try { return [[x, JSON.parse(x)]]; } catch { return []; } });
const pjIds = (p) => [...stIds(p.S), ...hsOf(p.H).flatMap(([, s]) => stIds(s)), ...hsOf(p.RD).flatMap(([, s]) => stIds(s))];
/* 뷰티 설정 바꾸기: 얼굴 보정이 켜지면 얼굴 찾기를 준비하고 다 되면 다시 그림 */
function fxSet(v) { for (const k of Object.keys(v)) if (!v[k]) delete v[k]; ed(() => { S.fx = Object.keys(v).length ? v : null; }); if (FX.face(S.fx) && FX.state() !== "ok") FX.ready().then((ok) => { if (shName === "fx") sheet("fx"); if (!ok) toast("이 폰에서는 얼굴 보정을 쓸 수 없습니다."); frame(); }); if (shName === "fx") sheet("fx"); }
async function putPJ() { clearTimeout(kt); if (!PJ || !(S.clips.length || S.mus || PJ.t)) return; const p = plan(S); PJ.S = S; PJ.H = H.slice(-HK); PJ.RD = RD.slice(-HK); PJ.t = Date.now(); PJ.len = p.end; const c = S.clips[0], th = c && near(c.m, c.a + 1); if (th) try { PJ.img = th.toDataURL("image/jpeg", .7); } catch { /* 그림 없이 */ } if (!c) PJ.img = ""; try { await DB.put("proj", JSON.parse(JSON.stringify(PJ))); } catch { toast("자동 저장이 되지 않습니다. 폰 저장 공간이 모자랍니다."); } }
addEventListener("pagehide", putPJ);

/* ── 안내 ── */
let tt; const toast = (s) => { const e = $("#toast"); e.textContent = s; e.style.display = "block"; clearTimeout(tt); tt = setTimeout(() => e.style.display = "none", 3200); };
const busy = (s) => { $("#busy").textContent = s || ""; $("#busy").classList.toggle("on", !!s); };
const fonts = () => loadFonts([...(S.song || []), sgOf(), "곡 제목원곡가수"].join(""), L.map((l) => l.x).join("").slice(0, 4000), S.font).then(() => { if (scr === "edit") frame(); });

/* ── 소리: 음악은 풀어 둔 버퍼, 시계는 오디오 시계, 리미터는 저장과 같은 것 ── */
let ac = null, lim = null, mg = null, ms = null, t0 = 0, from = 0;
async function audioOn() { if (!ac) { ac = new AudioContext({ sampleRate: 48000, latencyHint: "interactive" }); mg = ac.createGain(); try { await ac.audioWorklet.addModule("limiter.js"); lim = new AudioWorkletNode(ac, "cover-limiter", { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2], channelCount: 2, channelCountMode: "explicit" }); } catch { lim = ac.createDynamicsCompressor(); } mg.connect(lim); lim.connect(ac.destination); } if (ac.state !== "running") await ac.resume(); }
async function loadMus(id) {
  if (!id) { MUS = { id: "", buf: null, pk: null }; return true; } if (MUS.id === id && MUS.buf) return true; const f = F.get(id); if (!f) { MUS = { id: "", buf: null, pk: null }; return false; }
  try { const buf = await new OfflineAudioContext(2, 1, 48000).decodeAudioData(await f.arrayBuffer()), a = buf.getChannelData(0), n = Math.floor(buf.duration * 50), pk = new Float32Array(n); for (let i = 0; i < n; i++) { let m = 0; for (let k = i * 960; k < i * 960 + 960; k += 7) { const v = Math.abs(a[k] || 0); if (v > m) m = v; } pk[i] = m; } MUS = { id, buf, pk }; return true; } catch { MUS = { id: "", buf: null, pk: null }; return false; }
}
/* (12/16) 음악 소리·서서히를 재생 시작 때 미리 예약(화면이 늦어도 저장본과 같게) */
function musEnv(w) { const m = S.mus, gn = mg.gain, E = Math.min(P.end || Infinity, P.mend), fi = Math.min(m.fi ?? 0, E / 3), fo = Math.min(m.fo ?? 3, E / 3); gn.cancelScheduledValues(0); gn.setValueAtTime(musGain(S, P, T), w);
  if (fi > 0 && T < fi) gn.linearRampToValueAtTime(musGain(S, P, fi), w + fi - T); if (fo > 0 && T < E) { const a = Math.max(T, E - fo); if (a > T) gn.setValueAtTime(musGain(S, P, a), w + a - T); gn.linearRampToValueAtTime(0, w + E - T); } }
let pid = 0;
async function play(on) {
  const my = ++pid; stopAt = 0; if (!on) { if (playing) { playing = false; try { ms?.stop(); } catch { /* 이미 끝남 */ } ms = null; for (const v of VD.values()) { v.el.pause(); v.el.playbackRate = 1; } pbtn(); } return; }
  if (!P.end) return; if (T >= P.end - .05) T = 0; if (S.mus) await loadMus(S.mus.m); await audioOn(); if (my !== pid) return;
  frame(); const act = layersAt(P, T).map((l) => VD.get(l.q.c.id)?.el).filter(Boolean); for (let i = 0; i < 45 && act.some((el) => el.seeking || el.readyState < 3); i++) await new Promise((r) => setTimeout(r, 20)); if (my !== pid) return;   // 첫 장면이 준비된 뒤에 시작
  try { ms?.stop(); } catch { /* 없음 */ } ms = null; const w = ac.currentTime + .03; t0 = w - T; from = T;
  if (S.mus && MUS.buf && MUS.id === S.mus.m) { const o = S.mus.from + T, me = Math.min(MUS.buf.duration, mEnd(S.mus)); if (o < me) { ms = ac.createBufferSource(); ms.buffer = MUS.buf; ms.connect(mg); musEnv(w); ms.start(w, o, me - o); } }   /* 끝 자른 곳에서 멈춤, 소리·서서히 */ playing = true; pbtn();
}
const raw = () => ac.currentTime - t0 - Math.min(.5, ac.outputLatency || 0), clock = () => Math.max(from, raw());   // 소리가 귀에 닿는 시각
/* (12/16) 창이 재생·되돌리기 줄을 가려도 쓸 수 있게, 창 제목 줄 빈 곳에 같은 버튼 */
const hctl = () => `<span class="hc"><button data-a="skip:-5" class="sk" aria-label="5초 뒤로">-5초</button><button data-a="play" id="hp" aria-label="${playing ? "멈춤" : "재생"}">${ic(playing ? "pause" : "play")}</button><button data-a="skip:5" class="sk" aria-label="5초 앞으로">+5초</button></span>`;   // (12/16) 창 안에선 재생/멈춤만 가운데
const pbtn = () => { const hp = $("#hp"); if (hp) { hp.innerHTML = ic(playing ? "pause" : "play"); hp.setAttribute("aria-label", playing ? "멈춤" : "재생"); } $("#pp").innerHTML = ic(playing ? "pause" : "play"); $("#pp").setAttribute("aria-label", playing ? "멈춤" : "재생"); const b = $("#mp"); if (b) b.textContent = playing ? "멈춤" : "들어 보기"; };

/* ── 미리보기 영상: 지금 보이는 것과 2초 안에 나올 것만 열어 둠 ── */
const VD = new Map();
const shut = (k) => { const v = VD.get(k); if (!v) return; VD.delete(k); v.el.pause(); v.src?.disconnect(); v.g?.disconnect(); v.el.removeAttribute("src"); v.el.load(); };
const shutAll = () => { [...VD.keys()].forEach(shut); [...IM.keys()].forEach(unpic); };
/* 사진도 지금 보이는 것과 바로 다음 것만 펼쳐 둠 */
const IM = new Map(), unpic = (id) => { const v = IM.get(id); IM.delete(id); v?.b?.close(); };
function pic(id) { if (IM.has(id)) return; const v = {}; IM.set(id, v); createImageBitmap(F.get(id)).then((b) => { if (IM.get(id) !== v) return b.close(); v.b = b; if (!playing && scr === "edit") frame(); }, () => setTimeout(() => { if (IM.get(id) === v) IM.delete(id); }, 1000)); }   // 못 펼치면 1초 뒤 다시
function videos() {
  const on = layersAt(P, T), soon = playing ? P.filter((q) => q.s > T && q.s < T + 2 && q.s < P.C).slice(0, 1) : [], need = new Set([...on.map((l) => l.q.c.id), ...soon.map((q) => q.c.id)]);
  for (const k of [...VD.keys()]) if (!need.has(k)) shut(k);
  const pics = new Set([...on.map((l) => l.q), ...soon].filter((q) => q.c.img && F.has(q.c.m)).map((q) => q.c.m)); for (const k of [...IM.keys()]) if (!pics.has(k)) unpic(k); pics.forEach(pic);
  for (const { q, t } of [...on, ...soon.map((q) => ({ q, t: q.c.a, w: 1 }))]) {
    if (q.c.img) continue;
    let v = VD.get(q.c.id); if (!v) { const u = url(q.c.m); if (!u) continue; const el = document.createElement("video"); el.playsInline = true; el.muted = true; el.preload = "auto"; el.src = u; v = { el }; VD.set(q.c.id, v); el.addEventListener("seeked", () => { if (!playing) { frame(); } }); el.addEventListener("loadeddata", () => { if (!playing) frame(); }); }
    const el = v.el, act = T >= q.s && (!playing || raw() > from - .06), d = el.currentTime - t;
    if (playing && act) { v.go = -1;
      if (S.snd.on && ac) { if (!v.src) { v.src = ac.createMediaElementSource(el); v.g = ac.createGain(); v.g.gain.value = 0; v.src.connect(v.g).connect(lim); } el.muted = false; v.g.gain.setTargetAtTime(clipGain(P, q, T, S.snd), ac.currentTime, .015); } else el.muted = true;
      if (el.paused) { if (Math.abs(d) > .08 && !el.seeking) el.currentTime = t; el.play().catch(() => {}); } else if (!el.seeking) { const a = Math.abs(d); if (a > 1.5) el.currentTime = t + .15; else el.playbackRate = a < .015 ? 1 : a < .08 ? 1 - d : cl(1 - d * 2.5, .5, 2); }
    } else { if (!el.paused) el.pause(); const g = Math.min(t, M.get(q.c.m).dur - .03); if (Math.abs(d) > .02 && v.go !== g && !el.seeking && el.readyState > 0) el.currentTime = v.go = g; }
  }
}

/* ── 그리기 ── */
const cv = $("#pv"), D = () => Math.min(2, devicePixelRatio || 1), RT = { "16:9": [16, 9], "9:16": [9, 16], "1:1": [1, 1] };
/* (12/16) 뷰티 창이 열린 동안만: 찾은 얼굴에 연한 초록 네모, 못 찾으면 화면 위에 안내(저장 영상에는 안 들어감) */
/* 얼굴 네모 자리(0~1, 화면 안까지만) */
const fxBox = (b) => { const [x0, y0, x1, y1] = b.r, px = (x1 - x0) * .06, py = (y1 - y0) * .06; return [Math.max(0, x0 - px), Math.max(0, y0 - py), Math.min(1, x1 + px), Math.min(1, y1 + py)]; };
function fxMarks(g, W, H) { const lb = FX.liveBoxes(), d = D(), fresh = lb && lb.on && performance.now() - lb.at < 1500; let msg = "";
  if (FX.state() === "fail") msg = ""; else if (FX.healing()) msg = "얼굴 찾기를 다시 준비하는 중…"; else if (!fresh) msg = FX.state() === "ok" ? "" : "얼굴 찾기 준비 중…"; else if (lb.g?.length) msg = "빨간 네모: 얼굴로 추측 · 저장할 때 앞뒤 장면을 보고 보정합니다"; else if (!lb.b.length) msg = "얼굴을 못 찾았습니다 · 얼굴을 누르면 보정합니다";
  g.save(); if (fresh) for (const b of lb.b) { const q = fxBox(b), [x0, y0] = zmTo(q[0], q[1]), [x1, y1] = zmTo(q[2], q[3]), m = 2 * d, bx = Math.max(m, x0 * W), by = Math.max(m, y0 * H), bx1 = Math.min(W - m, x1 * W), by1 = Math.min(H - m, y1 * H); if (bx1 - bx < 8 || by1 - by < 8) continue;
    const no = b.off || b.auto; g.globalAlpha = no ? .7 : .55 * Math.max(.3, b.a); g.strokeStyle = no ? "#c8c8c8" : "#5dff8a"; g.lineWidth = 2 * d; g.setLineDash(no || b.syn ? [6 * d, 5 * d] : []); g.beginPath(); g.roundRect(bx, by, bx1 - bx, by1 - by, 8 * d); g.stroke();
    if (no) { g.setLineDash([]); g.font = `700 ${12 * d}px sans-serif`; g.fillStyle = "#000a"; const t = b.auto ? "사진 같아 뺌" : "보정 안 함", tw = g.measureText(t).width + 12 * d; g.fillRect(bx + 4 * d, by + 4 * d, tw, 20 * d); g.fillStyle = "#fff"; g.textBaseline = "middle"; g.fillText(t, bx + 10 * d, by + 14 * d); } }
  if (fresh) for (const q of lb.g || []) { const [x0, y0] = zmTo(q[0], q[1]), [x1, y1] = zmTo(q[2], q[3]), m = 2 * d, bx = Math.max(m, x0 * W), by = Math.max(m, y0 * H), bx1 = Math.min(W - m, x1 * W), by1 = Math.min(H - m, y1 * H); if (bx1 - bx < 8 || by1 - by < 8) continue;   /* 빨간 점선: 얼굴로 추측(저장 때 보정) */
    g.globalAlpha = .85; g.strokeStyle = "#ff4d4d"; g.lineWidth = 2 * d; g.setLineDash([6 * d, 5 * d]); g.beginPath(); g.roundRect(bx, by, bx1 - bx, by1 - by, 8 * d); g.stroke(); g.setLineDash([]); g.font = `700 ${12 * d}px sans-serif`; g.fillStyle = "#c62828"; const t = "추측", tw = g.measureText(t).width + 12 * d; g.fillRect(bx + 4 * d, by1 - 24 * d, tw, 20 * d); g.fillStyle = "#fff"; g.textBaseline = "middle"; g.textAlign = "left"; g.fillText(t, bx + 10 * d, by1 - 14 * d); }   /* 글씨는 네모 아래쪽(위쪽 안내 문구와 안 겹치게) */
  if (msg) { g.setLineDash([]); g.globalAlpha = 1; g.font = `700 ${15 * d}px sans-serif`; const fz = Math.max(10, Math.min(15, 15 * (W - 40 * d) / g.measureText(msg).width)); g.font = `700 ${fz * d}px sans-serif`; const w = g.measureText(msg).width + 28 * d, h = 34 * d, x = (W - w) / 2, y = 12 * d; g.fillStyle = "#000b"; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill(); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(msg, W / 2, y + h / 2); }
  g.restore(); }
/* (12/16) 뷰티 창에서 영상을 짧게 누르면: 초록 네모 → 그 얼굴 보정 끄기, 회색(끈 얼굴) → 다시 켜기, '사진 같아 뺌' → 다시 켜기, 점선(누른 자리) → 빼기, 빈 곳 → 그 자리를 얼굴로 보고 보정 */
function fxTap(cx, cy) {
  const r = cv.getBoundingClientRect(), sx = (cx - r.left) / r.width, sy = (cy - r.top) / r.height, [x, y] = zmFrom(sx, sy), lb = FX.liveBoxes(); if (sx < 0 || sx > 1 || sy < 0 || sy > 1 || !lb || !lb.k) return;
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 5), f = { ...S.fx }, drop = (n, v) => { f[n] = (f[n] || []).filter((e) => e.id !== v); if (!f[n].length) delete f[n]; };
  const hit = lb.b.filter((b) => { const [x0, y0, x1, y1] = fxBox(b); return x >= x0 && x <= x1 && y >= y0 && y <= y1; }).sort((a, b) => a.w - b.w)[0];
  const red = !hit && (lb.g || []).some((q) => x >= q[0] && x <= q[2] && y >= q[1] && y <= q[3]);
  if (!hit) { f.add = [...(f.add || []), { id, k: lb.k, x, y, s: .2 }]; toast(red ? "이 자리를 얼굴로 보고 지금부터 보정합니다(저장할 때는 앞뒤 장면도 봅니다). 다시 누르면 뺍니다." : "이 자리를 얼굴로 보고 보정합니다. 다시 누르면 뺍니다."); }
  else if (hit.off) { drop("off", hit.off); toast("이 얼굴을 다시 보정합니다."); }
  else if (hit.add) { drop("add", hit.add); toast("누른 자리 보정을 뺐습니다."); }
  else if (hit.auto) { f.keep = [...(f.keep || []), { id, k: lb.k, x: hit.c[0], y: hit.c[1], s: hit.w, t: T }]; toast("사진처럼 보여 뺐던 얼굴을 다시 보정합니다."); }
  else { f.off = [...(f.off || []), { id, k: lb.k, x: hit.c[0], y: hit.c[1], s: hit.w, t: T }]; toast("이 얼굴은 보정하지 않습니다. 다시 누르면 켭니다."); }
  fxSet(f);
}
function frame() {
  const [rw, rh] = RT[S.ratio], vw = $("#vw"), k = Math.min((vw.clientWidth || 360) / rw, (vw.clientHeight || 200) / rh), w = Math.floor(rw * k), h = Math.floor(rh * k), d = D(), cw = Math.round(w * d), ch = Math.round(h * d);
  if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; cv.style.width = w + "px"; cv.style.height = h + "px"; }
  if (!saving) videos(); const g = cv.getContext("2d", { alpha: false });
  compose(g, cw, ch, T, V, layersAt(P, T).map(({ q, al, t }) => { const m = M.get(q.c.m); if (q.c.img) { const b = IM.get(q.c.m)?.b || near(q.c.m, 0); return { k: q.c.m + ":" + q.s, al, w: m?.w, h: m?.h, pan: q.c.ox, fit: q.c.fit, kb: kbOf(q, T), draw: b ? (g, x, y, w, h) => g.drawImage(b, x, y, w, h) : null }; } const el = VD.get(q.c.id)?.el, okv = el && el.readyState >= 2 && (playing || !el.seeking || Math.abs(el.currentTime - t) < .5), th = okv ? null : near(q.c.m, t); return { k: q.c.m + ":" + q.s, al, w: m?.w, h: m?.h, pan: q.c.ox, fit: q.c.fit, draw: okv ? (g, x, y, w, h) => g.drawImage(el, x, y, w, h) : th ? (g, x, y, w, h) => g.drawImage(th, x, y, w, h) : null }; }));
  if (ZM.z > 1) { const [ox, oy] = zmO(); ZC ||= document.createElement("canvas"); if (ZC.width !== cw || ZC.height !== ch) { ZC.width = cw; ZC.height = ch; } ZC.getContext("2d").drawImage(cv, 0, 0); g.drawImage(ZC, ox * cw, oy * ch, cw / ZM.z, ch / ZM.z, 0, 0, cw, ch); zmMap(ox, oy); }   /* 보기만 확대(저장 영상은 그대로) */
  if (shName === "fx" && !saving && FX.face(V.fx)) fxMarks(g, cw, ch);
  $("#now").textContent = m1(T); $("#tot").textContent = "/ " + mm(P.end); document.querySelectorAll(".ly").forEach((b) => { const l = L[b.dataset.n]; b.classList.toggle("now", !!l && T >= l.t && T < l.e); });
}
/* 장면 조각 */
function near(id, t) { const a = TH.get(id); if (!a || !a.length) return null; let b = a[0]; for (const x of a) if (Math.abs(x.t - t) < Math.abs(b.t - t)) b = x; return b.c; }
let rt; const refilm = () => { clearTimeout(rt); rt = setTimeout(() => { if (scr === "edit" && !drag) tl(playing); }, 250); };
let tq = Promise.resolve(); function mkThumbs(id) { if (TH.has(id)) return; TH.set(id, []); if (M.get(id).kind === "img") { const go = TH.get(id), f = F.get(id); tq = tq.then(() => picThumb(f)).then((x) => { go.push(x); refilm(); }).catch(() => {}); return; } const d = M.get(id).dur, n = Math.round(cl(d / 3, 8, 36)); const go = TH.get(id), f = F.get(id); tq = tq.then(() => thumbs(f, Array.from({ length: n }, (_, i) => d * (i + .5) / n), (x) => { go.push(x); refilm(); }, () => TH.get(id) === go)); }
function film(c, id, a, b, w, h, lp = 0) { const d = D(), m = M.get(id); c.width = Math.max(1, Math.min(6000, w * d)); c.height = h * d; c.style.width = w + "px"; const g = c.getContext("2d"), W = c.width, HH = c.height, tw0 = HH * cl(m.w / m.h, .6, 1.6), n = Math.max(1, Math.ceil(W / tw0)), tw = W / n; g.fillStyle = "#2b2e36"; g.fillRect(0, 0, W, HH); for (let i = 0; i < n; i++) { const t = near(id, srcT({ a, lp }, a + (b - a) * (i + .5) / n)); if (!t) continue; const s = Math.max(tw / t.width, HH / t.height); g.save(); g.beginPath(); g.rect(i * tw, 0, tw + 1, HH); g.clip(); g.drawImage(t, i * tw + (tw - t.width * s) / 2, (HH - t.height * s) / 2, t.width * s, t.height * s); g.restore(); } }

const dn = (q) => q.c.img ? q.c.b - q.c.a : q.len;   // 막대에 그리는 길이(사진은 다음 것과 겹치는 꼬리를 빼고 정한 초만큼)
function tl(hold) {
  const hw = $("#tl").clientWidth / 2 || 180, E = P.end, X = (t) => hw + t * pps; let h = ""; const st = pps < 4 ? 60 : pps < 9 ? 20 : pps < 16 ? 10 : pps < 40 ? 5 : 2, tail = P.C > 0 && S.clips.length ? P.C + TAIL : 0;
  for (let t = 0; t <= E; t += st) h += `<span class="tick" style="left:${X(t)}px">${mm(t)}</span>`;
  const box = P.map((q) => q.s >= P.C ? [q.s + TAIL, dn(q), 1] : [q.s, Math.min(q.s + dn(q), P.C) - q.s, 0]);
  /* (12/16) 고른 영상 양옆 손잡이가 옆 영상을 가리지 않게, 고른 동안에만 앞뒤 영상을 (겹침 + 손잡이 폭)만큼 벌려 보임. 고른 영상·눈금·재생 위치는 그대로 */
  let GL = 0, GR = 0; if (P[sel]) { const [s0, n0] = box[sel]; P.forEach((q, j) => { const [s, n] = box[j]; if (j < sel) GL = Math.max(GL, X(s + n) - (X(s0) - 36)); if (j > sel) GR = Math.max(GR, X(s0 + n0) + 36 - X(s)); }); }
  P.forEach((q, j) => { const [s, n, off] = box[j]; h += `<button class="clip${off ? " off" : ""}" data-a="clip:${q.i}" aria-label="${q.i + 1}번 영상" style="left:${X(s) + (j < sel ? -GL : j > sel ? GR : 0)}px;width:${Math.max(6, n * pps)}px;z-index:${q.i === sel ? 3 : 2}"><canvas></canvas><em style="left:${(q.x ? q.x * pps : 0) + 8}px">${off ? "노래가 먼저 끝남" : +n.toFixed(1) + "초"}</em></button>`; });
  P.forEach((q, j) => { if (q.x && !box[j][2] && sel < 0 && q.x * pps >= 24) h += `<button class="xf" data-a="xf:${q.i}" aria-label="겹치는 곳 미리보기" style="left:${X(q.s)}px;width:${q.x * pps}px"><svg viewBox="0 0 10 10" preserveAspectRatio="none"><path vector-effect="non-scaling-stroke" d="M0 0L10 10M0 10L10 0"/></svg>${pps > 14 ? `<b>${+q.x.toFixed(1)}초</b>` : ""}</button>`; });
  if (P[sel]) { const [s, n] = box[sel]; h += `<div class="sel" style="left:${X(s)}px;width:${n * pps}px"></div><div class="hd" data-h="a" style="left:${X(s) - 35}px"></div><div class="hd" data-h="b" style="left:${X(s + n) - 9}px"></div>`; }
  if (tail) h += `<div class="tail" style="left:${X(P.C) + GR}px;width:${TAIL * pps}px">${pps > 10 ? "감사합니다" : ""}</div>`;
  if (mOnly()) h += `<button class="add" data-a="pick" style="left:${hw + 10}px;top:40px">영상/사진 넣기</button>`;
  if (S.clips.length || mOnly()) {
    const ml = S.mus ? Math.min(E, P.mend) : 0;
    h += S.mus ? `<button class="mus${msel ? " on" : ""}" data-a="musSel" aria-label="음악 고르기" style="left:${X(0)}px;width:${ml * pps}px"><canvas></canvas><span>${esc(S.mus.title)}</span></button>${msel ? `<div class="hd mh" data-m="a" style="left:${X(0) - 35}px"></div><div class="hd mh" data-m="b" style="left:${X(ml) - 9}px"></div>` : ""}` : `<button class="add" data-a="mus" style="left:${hw + 10}px;top:109px">음악 넣기</button>`;
    const ce = V.ce, cs = ce ? V.cs || 0 : 0, f = L.find((l) => l.e > 0), w = ce ? (Math.min(ce, f ? Math.max(0, f.t) : ce) - cs) * pps - 3 : 0; if (S.mus || ce) h += `<button class="ttl${ce ? "" : " no"}" data-a="sheet:song" style="left:${X(cs)}px;width:${Math.max(ce || S.ly ? 48 : 86, w)}px">${ce || S.ly ? "제목" : "제목 넣기"}</button>`;
    if (S.ly) { for (const l of L) if (l.e > 0 && l.t < P.C) { const a = Math.max(0, l.t); h += `<button class="ly${l.q ? " q" : ""}" data-n="${l.i}" data-a="line:${l.i}" style="left:${X(a)}px;width:${Math.max(6, (Math.min(P.C, l.e) - a) * pps)}px">${esc(l.x)}</button>`; } } else h += `<button class="add" data-a="sheet:ly" style="left:${Math.max(X(ce), X(cs) + (ce ? 48 : S.mus ? 86 : 2)) + 8}px;top:163px">가사 자막 넣기</button>`;
  }
  const tk = $("#trk"), off = box.length ? Math.max(E, ...box.map((b) => b[0] + b[1])) : E; tk.style.width = hw * 2 + off * pps + "px"; tk.innerHTML = h;
  tk.querySelectorAll(".clip").forEach((b, j) => { const q = P[j]; film(b.firstChild, q.c.m, q.c.a, q.c.a + box[j][1], Math.max(6, box[j][1] * pps), 72, q.c.lp); });
  const mc = tk.querySelector(".mus canvas"); if (mc) { const w = mc.parentNode.clientWidth, k = Math.min(1, 6000 / Math.max(1, w)); mc.width = w * k; mc.height = 46; mc.style.width = w + "px"; const g = mc.getContext("2d"); g.fillStyle = "#39b3a0"; if (MUS.pk) for (let x = 0; x < mc.width; x += 3) { const v = MUS.pk[Math.floor((x / k / pps + S.mus.from) * 50)] || 0; g.fillRect(x, 23 - v * 21, 2, v * 42 + 1); }
    const E = Math.min(P.end || Infinity, P.mend), fi = Math.min(S.mus.fi ?? 0, E / 3) * pps * k, fo = Math.min(S.mus.fo ?? 3, E / 3) * pps * k, ex = E * pps * k; g.fillStyle = "#0009"; g.strokeStyle = "#fff"; g.lineWidth = 1.5;   /* 서서히 커지기·작아지기 표시(비스듬한 선) */
    if (fi > 0) { g.beginPath(); g.moveTo(0, 0); g.lineTo(fi, 0); g.lineTo(0, 46); g.fill(); g.beginPath(); g.moveTo(0, 46); g.lineTo(fi, 0); g.stroke(); }
    if (fo > 0) { g.beginPath(); g.moveTo(ex, 0); g.lineTo(ex - fo, 0); g.lineTo(ex, 46); g.fill(); g.beginPath(); g.moveTo(ex - fo, 0); g.lineTo(ex, 46); g.stroke(); } }
  if (!hold) { T = cl(T, 0, E); $("#tl").scrollLeft = T * pps; }
}
function tools() {
  const c = S.clips[sel], b = (a, i, t, o = "") => `<button data-a="${a}" ${o}>${ic(i)}${t}</button>`, left = P.mend - P.vend, m = c && M.get(c.m), [rw, rh] = RT[S.ratio];
  $("#tools").innerHTML = !c && msel && S.mus ? `<div class="tg">${b("musFrom", "mfrom", "앞 자르기")}${b("musTo", "mfrom", "뒤 자르기")}${b("sheet:musv", "fade", "서서히")}${mOnly() ? b("mus", "mus", "음악 바꾸기") : b("unsel", "ok", "완료")}</div>${mOnly() ? '<div class="lyst" role="status"></div>' : "<p>양끝 노란 손잡이를 끌거나, 빨간 선을 두고 ‘앞 자르기’·‘뒤 자르기’를 누르면 음악이 잘립니다. 가사 자막도 함께 맞춰집니다.</p>"}`
    : c ? `<div class="tg">${c.img ? b("sheet:len", "rng", "길이") : b("split", "cut", "분리", `aria-label="빨간 선 자리에서 둘로 나누기"`)}${b("move:-1", "l", "순서", `aria-label="앞 순서로"${sel ? "" : " disabled"}`)}${b("move:1", "r", "순서", `aria-label="뒤 순서로"${sel < S.clips.length - 1 ? "" : " disabled"}`)}${b("del", "del", "지우기")}${b("unsel", "ok", "완료")}</div>${m && (Math.abs(m.w / m.h - rw / rh) > .03 || c.fit === "all") ? `<div class="tg">${b("fit:fill", "fill", "꽉 채우기", c.fit === "all" ? "" : 'class="on"')}${b("fit:all", "fitall", "전체 보이기", c.fit === "all" ? 'class="on"' : "")}</div><p>${c.fit === "all" ? "영상 전체가 보이고 남는 곳은 흐린 배경으로 채웁니다." : "위 화면을 밀면 보이는 자리가 바뀝니다."}</p>` : ""}`
    : `<div class="tg">${b("pick", "film", "영상/사진")}${b(S.mus ? "sheet:mus" : "mus", "mus", "음악")}${b(L.length ? "fix" : "sheet:ly", "ly", "가사")}${b("sheet:snd", S.snd.on ? "snd" : "mute", "영상 소리", S.snd.on ? 'class="on"' : "")}${b("sheet:fx", "fx", "뷰티", FX.any(S.fx) ? 'class="on"' : "")}</div>${kn ? "<p>파일을 앱 안에 담는 중입니다. 잠시 이 앱을 켜 두세요.</p>"  : ["find", "send", "fit"].includes(lyS) || (["raw", "login", "seek"].includes(lyS) && S.mus && !GD.hasToken()) || qN() ? '<div class="lyst" role="status"></div>' : P.C && S.mus && left > TAIL ? `<p>노래가 ${mm(left)} 남습니다. 영상이나 사진을 더 넣으면 끝까지 나옵니다.</p>` : P.C && S.mus && left < -1 ? "<p>노래가 끝나는 곳에서 영상도 끝납니다.</p>" : ""}`;
  $("#undo").disabled = !H.length; $("#sv").disabled = !P.C || mOnly(); $("#redo").disabled = !RD.length; if ($("#hu")) { $("#hu").disabled = !H.length; $("#hr").disabled = !RD.length; } step(); lyst(); $("#pname").textContent = nameOf(PJ, S);
}
/* 처음 두 단계: 음악을 고르면 제목·가수를 알아내고, 영상/사진을 고르는 동안 가사를 찾아 노래에 맞춤 */
function step() {
  const on = !S.clips.length && !S.mus, ed0 = $("#s-edit"), e = $("#step"); ed0.classList.toggle("st", on); ed0.classList.toggle("mf", mOnly());   /* (12/16) 음악만 있어도 영상이 있을 때와 같은 틀 */
  if (mOnly() && !wasMF) { wasMF = true; queueMicrotask(fit); }   /* 음악 한 곡이 한눈에 */
  if (!on) { e.innerHTML = ""; e.dataset.k = ""; if (wasMF && !mOnly()) { wasMF = false; pps = 26; tl(); } return; }
  if (e.dataset.k !== "0") { e.dataset.k = "0"; e.innerHTML = '<h2>음악 파일을 골라 주세요</h2><p>제목과 가수는 자동으로 인식하고<br>가사도 알아서 찾아 둡니다</p><button class="pri" data-a="mus">음악 넣기</button>'; }
  lyst();
}
let wasMF = false;
/* (12/16) 가사가 음악 자른 곳에 걸려 빠진 줄 수 [앞, 뒤] (노래에 맞춘 가사만) */
const lyCut = () => { if (!S.mus || !S.ly?.lines?.length || S.ly.raw) return [0, 0]; const f = S.mus.from, e = mEnd(S.mus), a = S.ly.lines.filter((l) => isFinite(l[0])); return [a.filter((l) => l[0] < f - .05).length, S.mus.to == null ? 0 : L.filter((l) => l.e + f > e + .3).length]; };   /* 뒤: 끝을 자른 곳보다 늦게 끝나는 줄 */
const cutMsg = (d) => { const [a, b] = lyCut(); return a ? `첫 가사 ${a}줄이 잘렸습니다. 되돌리기로 돌아갈 수 있습니다.` : b ? `마지막 가사 ${b}줄이 잘렸습니다. 되돌리기로 돌아갈 수 있습니다.` : d; };
/* 가사 상태 한 줄 */
let lyS = ""; const LYS = { find: "가사를 찾는 중", send: "노래를 보내는 중", fit: "가사를 노래에 맞추는 중", who: "가수를 알 수 없습니다. 원곡가수를 넣으면 가사를 찾습니다", none: "맞는 가사를 찾지 못했습니다", off: "인터넷에 연결되면 가사를 찾습니다", raw: "가사를 찾았습니다", login: "로그인하면 이어서 맞춥니다", seek: "로그인하면 노래를 듣고 가사를 찾습니다", done: "가사를 노래에 맞췄습니다" };
/* 남은 시간까지 붙인 상태. 예상을 넘기면 지난 시간을, 10분이 넘으면 까닭도 알려 줌 */
const past3 = () => { try { return JSON.parse(LS.get("fit") || "[]"); } catch { return []; } };
function lyMsg() {
  const j = PJ?.job; if (!j || !["send", "fit"].includes(lyS)) return LYS[lyS] || ""; const s = (Date.now() - j.at) / 1000, e = j.est || fitEst(S.mus?.dur || 240, past3());
  return s < e ? `${LYS[lyS]} · 약 ${minSec(e - s)} 남음` : s < 600 ? `예상보다 오래 걸리고 있습니다 · ${minSec(s)}째` : "아직 기다리는 중입니다 · 윈드 서버가 바쁘거나 꺼져 있습니다";
}
setInterval(() => { if (document.hidden || !["send", "fit"].includes(lyS)) return; const t = lyMsg(); document.querySelectorAll(".lyst.run, .lyt").forEach((e) => { if (e.textContent !== t) e.textContent = t; }); }, 500);
function lyst() { const run = ["find", "send", "fit"].includes(lyS); document.querySelectorAll(".lyst").forEach((e) => { e.className = "lyst" + (run ? " run" : ""); const b = ["raw", "login", "seek"].includes(lyS) && S.mus && !GD.hasToken(); const k = !run && !b && S.ly ? qN() : 0; e.innerHTML = lyS === "who" && S.mus ? '<button class="chk" data-a="sheet:song">가수를 알 수 없습니다 · <b>원곡가수 넣기</b><em>›</em></button>' : b ? `<button class="sec" data-a="fitLy">${lyS === "seek" ? "구글 로그인하고 가사 찾기" : "구글 로그인하고 가사 맞추기"}</button>` : k ? `<button class="chk" data-a="fix">가사 ${S.ly.lines.length}줄 · <b>${k}줄 확인 필요</b><em>고치기 ›</em></button>` : esc(lyMsg()); }); }
/* 확인 필요한 줄(소리로 확인 못 한 줄·새로 더한 줄) */
/* 한 줄만 옮기기(앞뒤 줄은 그대로). 앞 줄보다 0.3초 뒤 ~ 다음 줄보다 0.3초 앞 사이에서만. 옮기면 '확인 필요'도 풀림 */
const lyLim = (i) => { const a = S.ly.lines; return [i ? a[i - 1][0] + .3 : 0, i + 1 < a.length ? a[i + 1][0] - .3 : 1e9]; };
function moveLy(i, want) { const [lo, hi] = lyLim(i), l = S.ly.lines[i], t = cl(want, lo, hi), d = t - l[0]; l[0] = t; if (l[3]) l[3] = Math.min(hi + .3, l[3] + d); if (l[2]) l[2] = l[2].map((v) => Math.min(v + d, (l[3] || 1e9) - .1)); l.length = Math.min(l.length, 4); l[4] = 0; l[5] = l[3] ? "se" : "s"; delete S.ly.raw; return t; }   /* 막대를 통째로 끌어 옮긴 것도 손으로 정한 것 */
/* (12/15) 자막 막대 양끝 끌기: 앞끝 = 시작 시각, 뒤끝 = 끝 시각(자막이 지나가는 빠르기). 낱말 시각은 새 길이에 맞춰 늘이고 줄임 */
/* 낱말 시각은 새 시작~끝 안에서 순서대로 */
function stretchLy(i, a, b, a0, b0) { const l = S.ly.lines[i]; if (l[2]) { let p = a; l[2] = l[2].map((v) => (p = cl(Math.max(p, a + (v - a0) * (b - a) / Math.max(.1, b0 - a0)), a, b - .1))); } l[0] = a; l[3] = b; if (l[2] === undefined) l[2] = null; l.length = 4; l[4] = 0; l[5] = "se"; delete S.ly.raw; }
/* (12/17) 가사 글을 고치면 고친 줄(확인 필요)만 노래에 다시 맞춤 — 자동. 이미 맞추는 중이면 그 결과가 올 때 다시 봄 */
function reFit() { if (!PJ || !S.ly || S.ly.raw || !qN() || !S.mus || !S.song || !F.get(S.mus.m) || !GD.hasToken()) return false; if (PJ.job) return true; fitLy(0, 1); return true; }
const qIdx = () => S.ly ? S.ly.lines.flatMap((l, i) => l[4] ? [i] : []) : [], qN = () => qIdx().length;
const setLy = (s) => { lyS = s; lyst(); if (scr === "edit" && (S.clips.length || mOnly())) tools(); if (shName === "ly" || shName === "sync") sheet(shName); };
/* 자동으로 들어온 제목·가사는 지난 기록에도 넣음 → 영상 편집을 되돌려도 사라지지 않음 */
const past = (f) => { for (const a of [H, RD]) a.forEach((t, i) => { const x = JSON.parse(t); if (x.mus?.m === S.mus?.m) { f(x); a[i] = JSON.stringify(x); } }); };
const putLy = (ly) => { const old = JSON.stringify(S.ly || null); S.ly = ly; past((x) => { if (!x.ly || x.ly.raw || JSON.stringify(x.ly) === old) x.ly = ly; }); };
const lyTx = () => nfc((S.ly?.lines || []).map((l) => l[1]).join("\n"));   /* 가사 글만(시각 빼고) — 다시 맞추는 사이에 글을 또 고쳤는지 */
const lySig = () => JSON.stringify([S.song, S.ly?.lines || 0]);
async function autoLy() {
  const pj = PJ, my = ++lyTry, m = S.mus; let q = S.song ? [...S.song] : null; if (!m) return setLy(""); if (!q || !q[0]) return setLy("who"); setLy("find");
  const same = () => my === lyTry && pj === PJ && S.mus?.m === m.m && S.song?.[0] === q[0] && (S.song[1] || "") === (q[1] || "");
  if (!q[1]) { const g = await guessSong(q[0], m.dur); if (!same()) return; if (!g) return setLy("who"); const o = q[0]; q = g; S.song = [...g]; past((x) => { if (x.song?.[0] === o && !x.song[1]) x.song = [...g]; }); keepPJ(); calc(); fonts(); const a = $("#na"), b = $("#nb"); if (a && b && document.activeElement !== a && document.activeElement !== b) { a.value = q[0]; b.value = q[1]; } tools(); }
  const r = await fetchLyrics(q[0], q[1], m.dur); if (!same()) return;
  if (r) { putLy({ title: q[0], artist: q[1], lines: r.lines, raw: 1, fit: r.fit }); keepPJ(); fonts(); if (scr === "edit") all(); setLy("raw"); } else setLy(r === null ? "seek" : "off"); if (r !== undefined) fitLy();   // 못 찾았어도(번안곡 등) 윈드 서버가 제목이 같은 가사들을 노래 소리로 확인해 넣음
}
/* 곡이나 음악이 바뀌면: 하던 검색·맞춤은 버리고 다시 찾음(직접 고친 가사는 그대로) */
const reLy = () => { lyTry++; if (PJ) PJ.job = null; if (!S.ly) return autoLy(); if (S.ly.raw) { S.ly = null; calc(); return autoLy(); } setLy(""); };
/* 윈드 서버에 맡기기: 줄 글만 보내고 낱말마다 시각을 받아 옴 */
const UPS = new Set();   // 지금 올리는 중인 것
async function fitLy(force, part) {
  const pj = PJ, m = S.mus, f = m && F.get(m.m), q = S.song; if (!f || !q) return; if (!GD.hasToken()) return lyst(); const id = uid(), job = pj.job = { id, m: m.m, at: Date.now(), force: !!force, ...(part ? { part: 1, tx: lyTx() } : {}), up: 1, sig: lySig(), est: fitEst(m.dur, past3()) }; UPS.add(id); setLy("send"); let err = null;
  try { await GD.send(id, f, { title: q[0], artist: q[1], dur: m.dur, lines: S.ly ? [...S.ly.lines.map((l) => l[1]), ...(S.ly.rest || [])] : null }); } catch (e) { err = e; } UPS.delete(id);
  if (PJ?.job?.id === id) { if (!err) { delete PJ.job.up; putPJ(); return waitLy(); } PJ.job = null; setLy(S.ly ? "raw" : GD.hasToken() ? "none" : "seek"); if (force || /[가-힣]/.test(err.message)) toast(/[가-힣]/.test(err.message) ? err.message : "노래를 보내지 못했습니다. 잠시 뒤 다시 눌러 주세요."); return; }
  if (PJ?.id !== pj.id) { const p = await DB.get("proj", pj.id).catch(() => null); if (p?.job?.id === id && PJ?.id !== pj.id) { if (err) p.job = null; else delete p.job.up; await DB.put("proj", p).catch(() => {}); } }   // 다른 영상을 연 사이에 다 올라감
}
let wt = 0, seen = [0, ""]; async function waitLy() {
  clearTimeout(wt); const pj = PJ, j = pj?.job; if (!j) return; if (S.mus?.m !== j.m || Date.now() - j.at > 864e5) { pj.job = null; return setLy(S.ly?.raw ? "raw" : ""); }
  if (j.up) { if (UPS.has(j.id)) return setLy("send"); pj.job = null; setLy(S.ly?.raw ? "raw" : ""); return fitLy(j.force, j.part); }   // 올리다 앱이 꺼진 것은 다시 보냄
  if (!GD.hasToken()) return setLy("login"); if (lyS !== "fit") setLy("fit");
  const near = seen[1] === j.id && Date.now() - seen[0] < 15e3; let r = null; if (!document.hidden) try { r = await GD.result(j.id); } catch { /* 다음에 다시 */ } if (PJ !== pj || pj.job !== j) return; if (S.mus?.m !== j.m) { pj.job = null; return; } if (!r) { if (!document.hidden) seen = [Date.now(), j.id]; wt = setTimeout(waitLy, Date.now() - j.at > 9e5 ? 3e4 : 5e3); return; }
  if (near) LS.set("fit", JSON.stringify([...past3(), (Date.now() - j.at) / 1000 / fitEst(S.mus.dur)].slice(-3)));   // 계속 지켜본 것만 실제 걸린 시간으로 셈
  pj.job = null; if (j.part && r.lines?.length && S.ly) { const more = j.tx !== lyTx(), c = S.ly.lines.map((l) => l.slice()), k = mergeFit(c, r.lines.filter((l) => Array.isArray(l) && l[1] && isFinite(l[0]))); if (k) { snap(); S.ly.lines = c; delete S.ly.raw; } setLy(""); if (scr === "edit") re(); keepPJ(); if (!(more && reFit())) toast(k ? `고친 줄 ${k}개를 노래에 맞췄습니다.` : "고친 줄은 노래에서 찾지 못했습니다. '가사 고치기'에서 맞춰 주세요."); return; }
  if (j.sig && nfc(j.sig) !== nfc(lySig())) { keepPJ(); setLy(""); if (reFit()) return; return toast("그사이 가사를 고쳐서 고친 가사를 그대로 두었습니다. 가사 창 ‘처음부터 다시 자동’으로 다시 맞출 수 있습니다."); }
  if (r.lines?.length) { const f = S.mus ? S.mus.from : 0, lines = splitLong(fillMiss(r.lines.map((l) => Array.isArray(l) ? l : [NaN, ""]), r.miss, f, S.mus ? S.mus.dur - 1 : Infinity).filter((l) => l[1] && isFinite(l[0]))),   /* 쉬는 곳이 있는 긴 줄은 둘로 */ ly = { title: S.song?.[0] || "", artist: S.song?.[1] || "", lines, sp: 1 }; if (j.force) { snap(); S.ly = ly; } else putLy(ly); setLy("done"); fonts(); const k = qN(); toast(k ? `가사를 맞췄습니다. ${k}줄은 확인이 필요합니다.` : "가사를 노래에 맞췄습니다."); if (scr === "edit") re(); keepPJ(); setTimeout(() => lyS === "done" && setLy(""), 8000); if (scr === "edit" && !shName && lyCut().some(Boolean)) setTimeout(() => PJ === pj && scr === "edit" && !shName && lyCut().some(Boolean) && sheet("lycut"), 1500); }
  else { if (S.ly?.raw && !S.ly.fit) putLy(null); setLy(S.ly ? "" : "none"); if (j.force || !S.ly) toast(S.ly ? "자동으로 맞추지 못했습니다. '가사 고치기'에서 줄마다 맞춰 주세요." : "이 노래에서는 가사를 맞추지 못했습니다."); if (scr === "edit") re(); keepPJ(); }
}
document.addEventListener("visibilitychange", () => { if (!document.hidden) waitLy(); });

const all = (hold) => { if (sel >= 0 || !S.mus) msel = false; if (mOnly()) msel = true; else if (wasMF) msel = false;   /* 영상을 넣으면 음악 고름은 풀림 */ calc(); tl(hold); tools(); frame(); };
const re = () => { all(); if (shName) sheet(shName, shArg); };
function show(n) { play(false); scr = n; queueMicrotask(hsync); if (n !== "edit") shutAll(); document.querySelectorAll(".scr").forEach((e) => e.classList.toggle("on", e.id === "s-" + n)); if (n === "edit") all(); if (n === "home") home(); if (n === "hello") hello(); if (n === "edit") waitLy(); }

/* ── 내 영상 · 첫 실행 ── */
async function home() {
  const a = (await DB.all("proj").catch(() => [])).sort((a, b) => b.t - a.t); if (scr !== "home") return;
  $("#s-home").innerHTML = `<div class="bar" style="height:84px;padding-left:18px"><strong style="font-size:24px;line-height:1.25">Music Video<small style="display:block;margin-top:2px;font-size:16px;font-weight:400;color:var(--m)">내 노래를 영상으로</small></strong><button data-a="sheet:set" style="width:auto;padding:0 14px;display:flex;align-items:center;gap:6px;font-size:16px;font-weight:700">${ic("set")}설정</button></div><div id="list">${a.map((p) => `<div class="pj"><button class="rowb" data-a="open:${p.id}">${p.img ? `<img src="${esc(p.img)}" alt="">` : "<i></i>"}<span><b>${esc(nameOf(p))}</b><small>${mm(p.len || 0)} · ${p.S.clips.every((c) => c.img) ? "사진" : p.S.clips.some((c) => c.img) ? "영상/사진" : "영상"} ${p.S.clips.length}개</small></span></button><button data-a="ren:${p.id}" aria-label="이름 바꾸기">${ic("pen")}</button><button data-a="sheet:gone:${p.id}" aria-label="지우기">${ic("del")}</button></div>`).join("") || '<p style="color:var(--m)">아직 만든 영상이 없습니다.</p>'}</div><div class="foot"><button class="pri" data-a="fresh">새로 만들기</button></div>`;
}
const demoCard = (c, n) => { if (!c) return; const g = c.getContext("2d"), W = c.width, HH = c.height, q = g.createLinearGradient(0, 0, 0, HH); q.addColorStop(0, "#4a5fa5"); q.addColorStop(.62, "#ffb27a"); q.addColorStop(.63, "#b9675f"); q.addColorStop(1, "#1f3a63"); g.fillStyle = q; g.fillRect(0, 0, W, HH); g.fillStyle = "#fff0c2"; g.beginPath(); g.arc(W * .66, HH * .44, HH * .12, 0, 7); g.fill(); title(g, W, HH, 3.4, 6, ["곡 제목", "원곡가수"], n); };
const card = (c, i) => { const d = () => demoCard($(c), $(i)?.value.trim()); d(); loadFonts("곡 제목원곡가수" + ($(i)?.value || "")).then(d); };
function hello() { $("#s-hello").innerHTML = `<div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:26px;padding:0 18px"><canvas id="hc" width="752" height="423" style="width:100%;border-radius:18px"></canvas><p style="margin:-8px 0 0;text-align:center;font-size:17px;line-height:1.6;color:var(--m)">제목과 가수는 자동으로 인식해요<br>직접 입력 수정도 가능해요</p><label for="hn" style="display:grid;gap:12px;font-size:24px;font-weight:800;text-align:center">커버가수 이름<input id="hn" type="text" maxlength="30" autocomplete="off" placeholder="노래한 사람" class="big"></label><p style="margin:-10px 0 0;text-align:center;font-size:17px;line-height:1.6;color:var(--m)">이름은 나중에 <b style="color:var(--t,#fff)">첫 화면 → 설정</b>에서<br>바꿀 수 있어요</p></div><div class="foot"><button class="pri" id="hg" data-a="helloGo" disabled>시작하기</button></div>`; card("#hc", "#hn"); }
async function openPJ(p) {
  busy("여는 중"); await putPJ(); const got = new Map(); const cur = new Set(stIds(p.S)); for (const id of new Set(pjIds(p))) if (!F.has(id) && !cur.has(id)) try { const m = await DB.get("media", id); got.set(id, [m, m && await fetchFile(id, m.name, m.type)]); } catch { /* 기록에만 있는 파일은 못 읽어도 열기는 계속 */ }
  try { for (const id of cur) if (!F.has(id)) { const m = await DB.get("media", id); got.set(id, [m, m && await fetchFile(id, m.name, m.type)]); } } catch { busy(); return toast("파일을 읽지 못했습니다. 잠시 뒤 다시 열어 주세요."); }   // 잠깐 못 읽은 것을 '없음'으로 저장하지 않음
  tidy(); PJ = p; S = JSON.parse(nfc(JSON.stringify({ ...fresh(), ...p.S }))); lyS = S.ly?.raw ? "raw" : ""; T = 0; sel = -1; let lost = 0; const ids = new Set([...S.clips.map((c) => c.m), ...(S.mus ? [S.mus.m] : [])]);
  for (const id of ids) { const [m, f] = got.get(id) || []; if (m) M.set(id, m); if (f) F.set(id, f); else if (!F.has(id)) lost++; }
  for (const [id, [m, f]] of got) if (!ids.has(id)) { if (m) M.set(id, m); if (f) F.set(id, f); }
  const ok = (a) => hsOf(a).filter(([, s]) => stIds(s).every((id) => F.has(id) && M.has(id))).map(([x]) => x); H = ok(p.H); RD = ok(p.RD);
  S.clips = S.clips.filter((c) => F.has(c.m)); if (S.mus && !F.has(S.mus.m)) S.mus = null; if (S.ly && !S.ly.raw && !S.ly.sp) { const n = S.ly.lines.length; S.ly.lines = splitLong(S.ly.lines); S.ly.sp = 1; if (S.ly.lines.length > n) { H = []; RD = []; keepPJ(); } }   /* (12/17) 예전 영상도 쉬는 곳 있는 긴 줄을 한 번 나눔(되돌리기 기록은 줄 번호가 달라져 비움) */ if (S.mus) await loadMus(S.mus.m); else loadMus("");
  busy(); show("edit"); fit(); for (const c of S.clips) mkThumbs(c.m); fonts(); if (lost) toast("폰에 남아 있지 않은 파일 " + lost + "개를 뺐습니다.");
}
const fit = () => { calc(); if (P.end) { pps = cl(($("#tl").clientWidth || 360) * (mOnly() ? .44 : .9) / P.end, mOnly() ? .5 : 2.5, 26); all(); } };   /* 음악만 있을 땐 한 곡이 한눈에 */

/* ── 파일 넣기 ── */
let kq = Promise.resolve(), kn = 0; addEventListener("beforeunload", (e) => { if (kn) e.preventDefault(); });
async function addMedia(file, info) { const id = uid(), m = { id, name: file.name, type: file.type, ...info }; M.set(id, m); F.set(id, file); const ok = await DB.put("media", m).then(() => 1, () => 0); kn++; kq = kq.then(async () => { const k = ok && await keep(id, file); kn--; if (scr === "edit") tools(); if (!k) toast("폰에 빈 자리가 모자라 이 파일은 앱을 닫기 전까지만 쓸 수 있습니다."); }); return id; }
$("#fv").addEventListener("change", async (e) => {
  const fs = [...e.target.files]; e.target.value = ""; if (!fs.length) return; const add = []; let bad = "", np = S.clips.filter((c) => c.img).length;
  for (const [i, f] of fs.entries()) { busy(fs.length > 1 ? `살펴보는 중 ${i + 1}/${fs.length}` : "살펴보는 중"); const im = isPic(f), r = await (im ? photo(f) : probe(f)); if (r.err || r.dur < MIN) { bad = `${f.name}: ${r.err || "1초보다 짧습니다"}`; continue; } if (im) { const { file, ...info } = r; add.push({ id: uid(), m: await addMedia(file, info), a: 0, b: PIC, ox: 0, img: 1, kb: np++ }); } else add.push({ id: uid(), m: await addMedia(f, r), a: 0, b: r.dur, ox: 0 }); }
  busy(); if (bad) toast(bad); if (!add.length) return; snap(); const n = S.clips.length;
  if (!n && !S.rset) { const m = M.get((add.find((c) => !c.img) || add[0]).m), r = m.w / m.h; S.ratio = r > 1.15 ? "16:9" : r < .87 ? "9:16" : "1:1"; }
  S.clips.push(...add); add.forEach((c) => mkThumbs(c.m)); sel = -1; calc(); T = n ? Math.min(P[n].s + P[n].x, P.C) : 0; show("edit"); fit(); fonts(); keepPJ();   // 고른 그대로 바로 들어감. 자를 곳은 손잡이로
});
/* 안드로이드 크롬은 accept에 audio가 있으면 '음성 녹음' 선택 창을 먼저 띄운다. 오디오 종류를 빼면 파일 창이 바로 열린다(못 여는 파일은 아래에서 안내). */
if (/Android.*Chrome\//.test(navigator.userAgent) && !/SamsungBrowser|Firefox/.test(navigator.userAgent)) $("#fm").accept = "application/octet-stream";
$("#fm").addEventListener("change", (e) => { const f = e.target.files[0]; e.target.value = ""; if (f) musFile(f); });
/* 다른 앱(내 파일·카톡)에서 공유로 받은 노래: sw.js가 잠시 보관 → 새 영상으로 바로 시작 */
let shared = null;
async function takeShare() { const k = new URLSearchParams(location.search).get("share"); if (!k) return; history.replaceState(null, "", location.pathname); const no = () => toast("공유받은 파일을 열지 못했습니다. 한 번 더 공유해 주세요."); if (!/^in-\d+$/.test(k)) return no();
  try { const c = await caches.open("cover-share"), r = await c.match(k); if (!r) return no(); const b = await r.blob(); shared = { f: new File([b], decodeURIComponent(r.headers.get("x-name") || "노래.mp3"), { type: b.type }), k }; for (const q of await c.keys()) if (!q.url.endsWith("/" + k)) c.delete(q); } catch { return no(); } if (SG) useShare(); }
function useShare() { const s = shared; shared = null; if (!s) return; A.fresh(); musFile(s.f).finally(() => caches.open("cover-share").then((c) => c.delete(s.k)).catch(() => {})); }
async function musFile(f) {
  busy("노래 여는 중"); const tg = await tags(f), id = await addMedia(f, { kind: "mus" }), old = MUS;
  if (!await loadMus(id)) { MUS = old; F.delete(id); busy(); return toast("이 파일은 열 수 없습니다."); } busy();
  const so = songFromTags(tg, f.name), mus = { m: id, file: nfc(f.name), title: so ? so[0] : nfc(f.name).replace(/\.[^.]+$/, ""), dur: MUS.buf.duration, from: 0 }, same = S.mus && sameSong(S.mus, S.song, mus, so), had = !!S.ly, rep = !!S.mus; sheet("");
  ed(() => { if (same) { mus.from = Math.min(S.mus.from, mus.dur - 1); for (const k of ["v", "fi", "fo"]) if (S.mus[k] != null) mus[k] = S.mus[k]; if (S.mus.to != null && S.mus.to <= mus.dur && S.mus.to - mus.from >= 10) mus.to = S.mus.to; } S.mus = mus; if (rep && !same) { S.ly = null; S.song = so; } else if (!S.song) S.song = so; if (S.song && !S.song[0]) S.song = null; if (same && S.ly) S.ly.lines = S.ly.lines.map((l) => [l[0], l[1]]); });
  fit(); fonts(); if (rep) toast(same ? "노래를 바꿨습니다. 제목과 가사는 그대로입니다." : had ? "다른 노래라 가사를 비웠습니다. 되돌릴 수 있습니다." : "노래를 바꿨습니다."); if (PJ && !same) PJ.job = null; if (!S.ly) autoLy(); else fitLy();
}

function setIO(c, k, v) { const d = M.get(c.m).dur; const mn = c.img ? MIN / 2 : MIN; v = Math.round(v * 10) / 10; if (k === "a") c.a = cl(v, c.img ? c.b - d : 0, (c.img ? c.b : Math.min(c.b, d)) - mn); else { c.b = cl(v, c.a + mn, c.img ? d : Math.max(d, 3600)); if (!c.img) { if (c.b > d + .05) c.lp = d; else { c.b = Math.min(c.b, d); delete c.lp; } } } }

/* ── 아래에서 올라오는 창 ── */
let inst = null; addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); inst = e; });
const BIG = 'style="min-height:56px;border-radius:28px"', HUGE = 'style="min-height:84px;border-radius:30px;font-size:19px"';
/* 가사 창 맨 위: 자동으로 맞추기 */
const autoB = () => { const run = ["send", "fit"].includes(lyS); return `<button class="pri" data-a="fitLy" ${BIG} ${run || !S.mus ? "disabled" : ""}>${run ? `<span class="lyt">${lyMsg()}</span>` : "자동으로 가사 자막 넣기"}</button>`; };
const SH = {
  set() { return ["설정", false, `<canvas id="sc" width="752" height="423" style="width:100%;border-radius:14px"></canvas><label for="sn">커버가수 이름<input id="sn" type="text" maxlength="30" autocomplete="off" value="${esc(SG)}"></label><p>앞으로 저장하는 영상에 이 이름이 들어갑니다.</p><button class="pri" data-a="setOk" ${BIG}>이름 바꾸기</button>${inst ? '<button class="sec" data-a="inst">홈 화면에 앱으로 넣기</button>' : ""}`]; },
  ren(id) { return ["영상 이름", false, `<input id="rn" type="text" maxlength="60" autocomplete="off" aria-label="영상 이름" value="${esc(rnV)}"><p>목록과 저장하는 파일의 이름입니다. 영상 속 곡 제목은 그대로입니다.</p><button class="pri" data-a="renOk:${id}" ${BIG}>이름 바꾸기</button>`]; },
  gone(id) { return ["지우기", false, `<p style="font-size:16px">편집하던 내용이 지워집니다. 이미 저장한 영상은 폰에 그대로 있습니다.</p><div class="grid2"><button class="sec" data-a="close">그만두기</button><button class="pri" data-a="gone:${id}">지우기</button></div>`]; },
  song() { const o = [S.song?.[0] || S.mus?.title || "", S.song?.[1] || ""];   /* 제목을 못 읽었으면 음악 이름을 미리 채움 */ return ["곡 제목", true, `<label for="st">제목<input id="st" type="text" value="${esc(o[0])}"></label><label for="sa">원곡가수 (리메이크면 그 가수)<input id="sa" type="text" value="${esc(o[1])}"></label><label for="sg">커버가수 (이 영상만)<input id="sg" type="text" maxlength="30" autocomplete="off" value="${esc(sgOf())}"></label><div class="grid2"><button class="sec" data-a="songDel" ${S.song ? "" : "disabled"}>제목 빼기</button><button class="pri" data-a="songOk">넣기</button></div>`]; },
  shape() { const o = (r, t, s, w, h) => `<button class="rowb" data-a="shape:${r}" style="min-height:96px;justify-content:flex-start;gap:16px;text-align:left;padding:12px 16px"><i style="flex:none;width:${w}px;height:${h}px;border:3px solid;border-radius:6px"></i><span><b style="font-size:19px">${t}</b><small>${s}</small></span></button>`;
    return ["어떤 모양으로 만들까요?", true, `${o("16:9", "가로 영상", "유튜브·TV로 볼 때 (16:9)", 64, 36)}${o("9:16", "세로 영상 (휴대폰용 쇼츠)", "유튜브 쇼츠·인스타 릴스·카톡 (9:16)", 34, 60)}<p style="margin:0">나중에 저장 화면에서 바꿀 수 있지만, 바꾸면 화면 구도가 달라집니다.</p>`]; },
  lycut() { const [a, b] = lyCut(); return ["가사가 잘렸어요", true, `<p style="font-size:17px;color:var(--t);margin:0;text-align:left">${a ? `음악 앞을 자른 곳에 첫 가사 ${a}줄이 걸려 빠졌습니다.` : ""}${a && b ? "<br>" : ""}${b ? `음악 끝을 자른 곳 뒤로 마지막 가사 ${b}줄이 빠졌습니다.` : ""}</p><div class="grid2"><button class="sec" data-a="close">그대로 두기</button><button class="pri" data-a="lyKeep">가사가 다 들어가게</button></div>`]; },
  musv() { const m = S.mus, ch = (a, v, cur) => `<button data-a="${a}:${v}" aria-pressed="${cur === v}" style="min-height:60px">${v ? v + "초" : "없음"}</button>`; return ["서서히", true, `<small class="fxh">처음에 서서히 커지기</small><div class="seg">${ch("musFi", 0, m.fi ?? 0)}${ch("musFi", 3, m.fi ?? 0)}</div><small class="fxh">끝에 서서히 작아지기</small><div class="seg">${ch("musFo", 0, m.fo ?? 3)}${ch("musFo", 3, m.fo ?? 3)}</div>${(m.v ?? 100) !== 100 ? '<button class="sec" data-a="musV:100">음악 소리 원래대로</button>' : ""}`]; },
  mus() { const m = S.mus; return ["음악", true, `<div class="rowb"><span><b>${esc(m.title)}</b><small>${esc(m.file)} · ${mm(m.dur)}</small></span><button class="sec" data-a="mus">교체</button></div><p id="mfv" style="margin:4px 0 0;text-align:center;font-size:19px;font-weight:800;color:var(--t)"></p><div class="wave"><canvas></canvas><i class="cut"></i><i class="now"></i><input id="mf" type="range" min="0" max="${m.dur}" step="0.1" value="${m.from}" aria-label="노래를 시작할 곳"></div><p style="margin:0;text-align:center">노란 손잡이를 끌면 그 앞부분은 빠집니다.</p><div style="display:grid;grid-template-columns:1fr 1.5fr 1fr;gap:8px"><button class="sec" data-a="mfBy:-0.5">0.5초 앞</button><button class="pri" data-a="mfPlay" id="mp" style="min-height:56px"></button><button class="sec" data-a="mfBy:0.5">0.5초 뒤</button></div>`]; },
  ly() {
    const run = ["find", "send", "fit"].includes(lyS);
    if (S.ly && lyQ === "idle") { const k = qN(), ms = S.ly.miss?.length || 0; return ["가사 전체", true, `${run ? autoB() : ""}<div class="rowb">${ic("ly")}<span><b>${esc(S.ly.title || "직접 넣은 가사")}</b><small>${esc(S.ly.artist)} ${S.ly.lines.length}줄${k ? ` · <span style="color:var(--q)">${k}줄 확인 필요</span>` : ""}</small></span></div>${S.ly.lines.length ? "" : `<button class="pri" data-a="lyEdit" ${BIG}>가사 글 넣기</button>`}${S.ly.rest?.length ? `<button class="sec" data-a="tapMore" ${BIG}>남은 ${S.ly.rest.length}줄 이어서 맞추기</button>` : ""}${ms ? `<button class="sec" data-a="sheet:miss" ${BIG}>넣지 못한 가사 ${ms}줄</button>` : ""}<div class="grid2"><button class="sec" data-a="lyEdit">전체 가사 수정</button><button class="sec" data-a="sheet:font">글꼴 바꾸기</button></div><p style="margin:2px 0 0">자막 전체 시각</p><div class="grid2"><button class="sec" data-a="lyAll:-0.1">0.1초 당기기</button><button class="sec" data-a="lyAll:0.1">0.1초 밀기</button></div><div class="grid2"><button class="sec" data-a="lyNew">다른 곡 가사 찾기</button><button class="sec" data-a="fitLy" ${S.mus ? "" : "disabled"}>처음부터 다시 자동</button></div><button class="sec" data-a="lyDel">전체 가사 삭제</button>`]; }
    const q = S.song || ["", ""], w = lyQ === "wait", nf = !S.ly && (lyS === "none" || lyQ === "none");
    return ["가사 자막", true, `${run ? autoB() : ""}${nf ? '<p style="font-size:17px;color:var(--t);margin:0"><b>인터넷에서 가사를 못 찾았어요</b></p>' : ""}${lyQ === "off" ? "<p>인터넷에 연결되지 않았습니다.</p>" : ""}<label for="lt">제목<input id="lt" type="text" value="${esc(R0[0] ?? q[0])}"></label><label for="la">원곡가수 (리메이크면 그 가수)<input id="la" type="text" value="${esc(R0[1] ?? q[1])}"></label><button class="${S.ly ? "pri" : "sec"}" data-a="lyFind" ${BIG} ${w ? "disabled" : ""}>${w ? "찾는 중" : "이 제목으로 가사 찾기"}</button>${lyQ === "none" && S.mus && !GD.hasToken() ? `<button class="pri" data-a="fitLy" ${BIG}>구글 로그인하고 노래로 가사 찾기</button>` : ""}${S.ly ? "" : `<label for="pt">또는 가사를 복사해 붙여 넣기 · 한 줄에 한 소절씩<textarea id="pt" rows="5">${esc(paste)}</textarea></label><button class="pri" data-a="pasteAuto" ${BIG} ${S.mus ? "" : "disabled"}>붙여 넣고 자동으로 맞추기</button><button class="sec" data-a="tapGo">재생하며 줄마다 직접 누르기</button>`}`];
  },
  miss() { const m = S.ly?.miss || []; return ["넣지 못한 가사", true, m.length ? `<p style="margin:0">노래에서 확인하지 못해 넣지 않은 줄입니다. 재생하다 그 줄을 부를 때 '지금 여기에'를 누르세요.</p>${m.map((x, k) => `<div class="rowb" style="padding:6px 0"><span><b>${esc(x)}</b></span><button class="sec" style="width:auto;padding:0 14px;flex:none" data-a="missIn:${k}">지금 여기에</button></div>`).join("")}` : "<p>모두 넣었습니다.</p>"]; },
  font() { return ["가사 글꼴", true, `<div class="fonts">${Object.entries(FONTS).map(([k, f]) => `<button data-a="font:${k}" aria-pressed="${S.font === k}" style="font:${f[2]} ${Math.round(23 * f[3])}px '${f[1]}',sans-serif">${f[0]}</button>`).join("")}</div>`]; },
  /* 가사 고치기: 확인 필요한 줄을 차례로 · 재생하다 부르기 시작할 때 큰 단추(그 줄만 옮김) */
  /* (12/17 사용자 '가사 고치기 ui 전체 다시 디자인 · 뎁스 너무 깊어') 가사 화면 = 줄 목록 한 화면. 줄을 누르면 그 자리에서 펼쳐 글·시작·끝을 고침. 지금 부르는 줄만 원래 크기, 나머지는 납작한 카드로 살짝 겹침 */
  sync() {
    lyI = cl(lyI, 0, L.length - 1); const Q = qIdx(), ms = S.ly.miss?.length || 0, run = ["find", "send", "fit"].includes(lyS), c = lyCur = curLine(), sec = (t) => { const m = Math.floor(t / 60); return m + ":" + (t - m * 60).toFixed(1).padStart(4, "0"); };
    const row = (l, i) => { const o = S.ly.lines[i] || [], pn = o[5] || "", q = !!o[4];
      if (lyOpen && i === lyI) return `<div class="lo${q ? " q" : ""}" id="lyo"><input id="lx" type="text" value="${esc(l.x)}" aria-label="이 줄 글 고치기"><div class="grid2"><button class="pri" data-a="lyStart" ${BIG}>빨간 선에서 시작<small>끝은 그대로</small></button><button class="sec" data-a="lyEnd">빨간 선에서 끝</button></div><div class="g3"><button class="sec" data-a="lyNudge:-0.2">시작 ◀ 0.2초</button><button class="sec" data-a="lyPlay">${playing ? "멈춤" : "▶ 이 줄 듣기"}</button><button class="sec" data-a="lyNudge:0.2">시작 0.2초 ▶</button></div><div class="g3">${q ? '<button class="sec ok" data-a="lyOk"><span aria-hidden="true">✔&#xFE0E;</span> 맞아요</button>' : `<button class="sec" data-a="lyAuto">${pn ? "다시 자동으로" : "자동 맞춤"}</button>`}<button class="sec" data-a="lyGone">이 줄 지우기</button><button class="sec" data-a="lyPick:${i}">접기</button></div></div>`;
      return `<button class="lr${q ? " q" : ""}${i === c ? " cur" : ""}" data-a="lyPick:${i}" data-n="${i}"><time>${sec(Math.max(0, l.t))}</time><span>${esc(l.x)}</span>${pn ? "<em>고정됨</em>" : q ? "<em>확인</em>" : ""}</button>`; };
    return [Q.length ? `가사 · 확인 필요 ${Q.length}줄` : "가사", true, `${run ? autoB() : ""}${ms ? `<button class="chk" data-a="sheet:miss">넣지 못한 가사 <b>${ms}줄</b><em>›</em></button>` : ""}${S.ly.rest?.length ? `<button class="chk" data-a="tapMore">남은 <b>${S.ly.rest.length}줄</b> 이어서 맞추기<em>›</em></button>` : ""}<div class="lyl" id="lyl">${L.map(row).join("")}</div>${lyOpen ? "" : '<div class="g3"><button class="sec" data-a="lyAdd">＋ 줄 넣기</button><button class="sec" data-a="sheet:ly">가사 전체 ⋯</button><button class="pri" data-a="close">닫기</button></div>'}`];
  },
  lyText() { return ["가사 글 고치기", true, `<label for="lx">한 줄에 한 소절씩 · 고치거나 더하거나 지우세요<textarea id="lx" rows="9">${esc(lyTxt)}</textarea></label><p>글자만 고친 줄은 시각이 그대로입니다. 새로 더한 줄은 노란색(확인 필요)으로 들어가고, 많이 바뀌면 노래에 다시 맞춥니다.</p><button class="pri" data-a="lyTextOk" ${BIG}>넣기</button>`]; },
  paste() { return ["가사 붙여 넣기", true, `<label for="pt">한 줄에 한 소절씩<textarea id="pt" rows="6">${esc(paste)}</textarea></label><div class="grid2"><button class="sec" data-a="tapGo" ${BIG}>들으며 직접 맞추기</button><button class="pri" data-a="pasteAuto" ${BIG} ${S.mus ? "" : "disabled"}>넣고 자동 싱크</button></div>`]; },
  tap() { const n = S.ly ? S.ly.lines.length : 0; return ["줄마다 맞추기", true, tapQ.length ? `<div class="rowb"><span style="text-align:center"><small>다음에 부를 줄 (${n + 1}/${n + tapQ.length})</small><b style="font-size:19px">${esc(tapQ[0])}</b><small>${esc(tapQ[1] || "마지막 줄입니다")}</small></span></div><button class="pri" data-a="tapHit" ${HUGE}>지금 부르기 시작</button><div class="grid2"><button class="sec" data-a="play">${playing ? "멈춤" : "재생"}</button><button class="sec" data-a="tapBack" ${n ? "" : "disabled"}>한 줄 되돌리기</button></div>` : `<p>${n}줄을 모두 맞췄습니다.</p><button class="pri" data-a="close" ${BIG}>끝</button><button class="sec" data-a="tapBack">한 줄 되돌리기</button>`]; },
  len() { const n = +(S.clips[sel].b - S.clips[sel].a).toFixed(1); return ["사진 길이", true, `<div class="seg" style="grid-template-columns:repeat(4,1fr)">${[3, 5, 8, 12].map((v) => `<button data-a="len:${v}" aria-pressed="${n === v}" style="min-height:64px">${v}초</button>`).join("")}</div>${S.mus ? `<button class="sec" data-a="lenFit" ${BIG}>노래 끝까지 사진 고르게 채우기<small style="display:block;margin-top:2px;font-size:13px;font-weight:400;opacity:.8">사진마다 ${+picFit(S).toFixed(1)}초씩</small></button>` : ""}`]; },
  fx() { const o = S.fx || {}, st = FX.state(), pr = FX.presetOf(o), it = (k, t) => `<button data-a="fxT:${k}" data-lv="${k}" aria-pressed="${!!o[k]}"><span>${o[k] ? "✓ " : ""}${t}</span>${o[k] ? `<i class="mb"><i style="width:${FX.lvOf(o, k)}%"></i></i>` : ""}</button>`;   // (12/16) 켠 버튼 아래 작은 막대 = 정도. 길게 누르면 정도 조절   // (12/15) 창을 반만: 위 영상이 다 보이게
    return ["뷰티", "half", `<small class="fxh">프리셋</small><div class="seg">${Object.entries(FX.PRESET).map(([k, [t]]) => `<button data-a="fxP:${k}" aria-pressed="${pr === k}">${t}</button>`).join("")}</div>
      <small class="fxh">입술·볼 화장</small><div class="seg">${[["", "없음"], ...Object.entries(FX.MAKEUP).map(([k, [t, l]]) => [k, `<i style="display:inline-block;width:12px;height:12px;border-radius:6px;background:${l};vertical-align:-1px"></i> ${t}`])].map(([k, t]) => `<button data-a="fxM:${k}" aria-pressed="${(o.mk || "") === k}">${t}</button>`).join("")}</div>
      <small class="fxh">얼굴</small><div class="fxg">${it("skin", "피부")}${it("wrinkle", "주름")}${it("white", "미백")}${it("slim", "갸름")}${it("small", "작은 얼굴")}${it("eye", "큰 눈")}</div>
      <small class="fxh">화면 전체</small><div class="fxg">${it("glow", "뽀샤시")}</div>
      ${fxK && o[fxK] ? `<label class="fxsl" id="fxpop"><span>${FXN[fxK]} 정도 <b id="fxv">${FX.lvOf(o, fxK)}</b></span><input id="fxr" type="range" min="0" max="100" step="5" value="${FX.lvOf(o, fxK)}"></label>` : ``}<small style="color:var(--m)">버튼을 길게 누르면 정도를 조절할 수 있습니다</small>
      <p id="fxs">${FX.fxText()}</p>`]; },
  snd() { const o = S.snd; return ["영상 소리", true, `<div class="rowb"><span><b>영상에 찍힌 소리도 넣기</b></span><button class="tog" role="switch" aria-checked="${o.on}" aria-label="영상에 찍힌 소리도 넣기" data-a="snd"></button></div>${o.on ? `<div class="seg">${[[-18, "작게"], [-12, "보통"], [-6, "크게"]].map(([d, t]) => `<button data-a="db:${d}" aria-pressed="${o.db === d}" style="min-height:72px">${t}<br><small>−${-d}dB</small></button>`).join("")}</div>` : ""}`]; },
  save() {
    const p = saving; if (p && p.done) return ["최종 내보내기", true, `<div class="rowb">${ic("ok")}<span><b>저장했습니다</b><small>갤러리의 다운로드 폴더에 있습니다</small></span></div>${p.info?.noFace ? `<p>얼굴 보정이 일부 빠졌을 수 있습니다. 앱을 닫았다 다시 열고 한 번 더 내보내 주세요.</p>` : ""}${navigator.canShare && navigator.canShare({ files: [p.file] }) ? `<button class="pri" data-a="share" ${BIG}>카톡·유튜브로 보내기</button>` : ""}<button class="sec" data-a="down">한 번 더 내려받기</button>`];
    if (p) return ["최종 내보내기", true, `<div class="mtr" style="grid-template-columns:minmax(0,1fr) 3.5em"><i id="pg" style="--v:0%;--c:var(--go)"></i><em id="pn">0%</em></div><p id="pl">저장이 끝날 때까지 이 화면을 켜 두세요.</p><button class="sec" data-a="saveX">그만두기</button>`];
    return ["최종 내보내기", true, `<div class="seg">${[["16:9", "가로", 44, 25], ["9:16", "세로", 25, 44], ["1:1", "정사각", 34, 34]].map(([r, t, w, h]) => `<button data-a="rat:${r}" aria-pressed="${S.ratio === r}" style="min-height:104px;display:grid;justify-items:center;align-content:center;gap:8px"><i style="width:${w}px;height:${h}px;border:2.5px solid;border-radius:5px"></i>${t}</button>`).join("")}</div>${qN() ? `<div class="rowb" style="padding:4px 0"><span style="color:var(--q)">확인하지 않은 가사 ${qN()}줄이 있습니다</span><button class="sec" style="width:auto;padding:0 14px;flex:none" data-a="fix">고치기</button></div>` : ""}${S.ratio === "9:16" && P.C + TAIL > 180 ? `<p style="margin:0">쇼츠에는 3분까지만 올릴 수 있습니다. 지금 영상은 ${mm(P.C + TAIL)}입니다.</p>` : ""}<button class="pri" data-a="save" ${P.C ? "" : "disabled"} ${BIG}>폰에 저장</button>`];
  },
};
let R0 = [];
/* 고칠 줄로: 2초 앞부터 들려줌 */
const lyF = () => S.mus ? S.mus.from : 0, curLine = () => { let c = -1; L.forEach((l, i) => { if (l.t <= T + .05) c = i; }); return c; };
/* 펼친 줄(없으면 지금 부르는 줄)을 목록 가운데로 */
function lyShow() { const box = $("#lyl"), el = $("#lyo") || box?.querySelector(`[data-n="${lyCur}"]`); if (box && el) box.scrollTop = el.offsetTop - box.clientHeight / 2 + el.offsetHeight / 2; }
/* 재생하거나 시간 막대를 밀면 지금 부르는 줄을 따라감. 줄을 펼친 채 재생하면 펼친 줄도 바뀜(12/19 사용자) — '이 줄 듣기'·글 고치는 중·단추를 누르고 있는 동안은 그대로 */
let lyHeld = false, lyHt = 0; $("#sheet").addEventListener("pointerdown", () => { clearTimeout(lyHt); lyHeld = true; }, true); for (const k of ["pointerup", "pointercancel"]) addEventListener(k, () => { clearTimeout(lyHt); lyHt = setTimeout(() => { lyHeld = false; }, 80); }, true);
function lyFollow() { const c = curLine(); if (lyOpen && playing && !stopAt && !lyHeld && c >= 0 && c !== lyI && document.activeElement?.id !== "lx") { lyI = c; lxSnap = false; sheet("sync"); return lyShow(); } if (c === lyCur) return; lyCur = c; $("#lyl")?.querySelectorAll(".lr").forEach((e) => e.classList.toggle("cur", +e.dataset.n === c)); if (!lyOpen) lyShow(); }
/* 펼친 줄의 시작(end=0) 또는 끝(end=1)만 빨간 선 자리로. 손으로 정한 것은 '고정됨' — 자동 맞춤이 바꾸지 않음 */
function lyTime(t, end) { const i = lyI, a = S.ly.lines, l = a[i], Li = L[i]; if (!l || !Li) return; const lo = i ? a[i - 1][0] + .2 : 0, nx = i + 1 < a.length ? a[i + 1][0] : Infinity, e0 = Math.min(Li.e + lyF(), nx);
  if (!end) { if (t < lo) { t = lo; toast("앞 줄보다 이를 수 없어 바로 뒤에 두었습니다."); } if (t > e0 - .3) return toast("끝보다 늦을 수 없습니다. 먼저 ‘빨간 선에서 끝’으로 끝을 옮겨 주세요."); snap(); a[i] = startAt(l, t, e0); const p = a[i - 1]; if (p && p[3] > t - .05) { p[3] = Math.max(p[0] + .3, t - .05); if (Array.isArray(p[2])) p[2] = p[2].map((v) => Math.min(v, p[3] - .1)); }   /* 앞 줄 끝이 새 시작을 넘으면 그 앞에서 끝나게 */ }
  else { if (t < l[0] + .3) return toast("시작보다 이를 수 없습니다."); if (t > nx - .05) { t = nx - .05; toast("다음 줄과 겹치지 않게 다음 줄 바로 앞에 두었습니다."); } snap(); a[i] = endAt(l, t); }
  delete S.ly.raw; keepPJ(); calc(); tl(true); frame(); sheet("sync"); reFit(); }
/* 가사 맞추기 창은 아래에 붙고, 그 위에서 시간 막대를 그대로 밀 수 있음 */
const dock = () => $("#s-edit").classList.contains("dk");
/* (12/18 사용자 '가사 목록을 더 줄이고 위에 영상 화면은 원래 크기로') 가사 창을 연 동안에도 미리보기는 창 없을 때 크기 그대로 — 남는 높이만 가사 목록이 씀(아주 작은 폰은 목록 두세 줄이 먼저) */
let vh0 = 254;
function lyFit() { const e = $("#sheet"), box = $("#lyl"), vw = $("#vw"), w = vw.clientWidth, pv = $("#pv"); if (!box) return; if (!w) return void (box.style.maxHeight = "240px"); box.style.maxHeight = "0px";
  const want = Math.min(vh0, Math.ceil(w * pv.height / pv.width)), room = $("#phone").clientHeight - $("#s-edit .bar").offsetHeight - want - $("#s-edit .tr").offsetHeight - $("#tlw").offsetHeight - e.offsetHeight;
  box.style.maxHeight = Math.max($("#lyo") ? $("#lyo").offsetHeight + 4 : 110, room + box.offsetHeight) + "px"; lyShow(); }
const lyRefit = () => requestAnimationFrame(() => { if (shName === "sync" && $("#vw").clientWidth) { lyFit(); $("#s-edit").style.paddingBottom = $("#sheet").offsetHeight + "px"; } });   /* 화면 크기가 바뀌거나 키보드가 닫힌 뒤 */
/* (12/15) 창 안에서 연 창(하위 창)을 닫으면 직전 창으로 돌아감 */
let SB = [], sbNo = false;
function sheet(n, arg = "") { if (shName === "sync" && n !== "sync" && lxSnap) { lxSnap = false; queueMicrotask(reFit); }   /* 줄 글을 고치고 가사 화면을 떠나면 고친 줄을 노래에 다시 맞춤 */ if (!n) SB = []; else if (n === "sync" && !L.length || n === "mus" && !S.mus || n === "len" && !S.clips[sel]?.img) return sheet(n === "sync" ? "ly" : ""); else if (shName && n !== shName && !sbNo) { const k = SB.findIndex((x) => x[0] === n); if (k >= 0) SB.length = k; else SB.push([shName, shArg]); } shName = n; shArg = arg; queueMicrotask(hsync); const e = $("#sheet"); if (!n) { e.className = ""; $("#dim").classList.remove("on"); $("#s-edit").classList.remove("dk", "fxd"); $("#s-edit").style.paddingBottom = ""; return; } if (n === "sync" && !L.length || n === "mus" && !S.mus || n === "len" && !S.clips[sel]?.img) return sheet(n === "sync" ? "ly" : ""); const dk = n === "sync" || n === "tap" || n === "miss"; if (dk && sel >= 0) { sel = -1; all(); } if (n === "sync" && !dock() && pps < 26) { pps = 26; tl(); } const [t, low, b] = SH[n](arg), y = e.scrollTop; e.className = "on" + (low ? " low" : "") + (low === "half" ? " half" : "") + (dk ? " dock" : ""); $("#dim").classList.toggle("clear", low === "half"); $("#s-edit").classList.toggle("dk", dk); e.setAttribute("aria-label", t); $("#dim").classList.add("on"); $("#dim").style.background = low ? "transparent" : ""; e.innerHTML = `<header><strong${t.length > 5 ? ' class="sm"' : ""}>${t}</strong>${scr === "edit" && !dk && !["save", "set", "shape", "lycut"].includes(n) ? hctl() : ""}${saving && !saving.done ? "" : `<button data-a="close" aria-label="닫기">${ic("x")}</button>`}</header>${b}`; e.scrollTop = y; $("#dim").classList.toggle("on", !dk); if (n === "sync") lyFit(); $("#s-edit").style.paddingBottom = dk || n === "fx" ? e.offsetHeight + "px" : ""; $("#s-edit").classList.toggle("fxd", n === "fx");   /* (12/17 사용자 '화면 안 잘리게') 뷰티 창: 미리보기가 창 위에 다 보이게 */ if (n === "set") card("#sc", "#sn"); if (n === "fx") fxPop(); if (n === "mus") { wave(); pbtn(); } }
/* 음악 창: 노래 전체 모양 위에서 시작할 곳 고르기(빠지는 앞부분은 어둡게, 듣는 자리는 흰 줄) */
const mfMax = () => Math.max(0, mEnd(S.mus) - 10), mfSet = (v) => { S.mus.from = Math.round(cl(v, 0, mfMax()) * 10) / 10; };
function wave() {
  const c = $(".wave canvas"); if (!c) return; const w = c.clientWidth || 300, g = c.getContext("2d"), d = D(); c.width = w * d; c.height = 72 * d; g.scale(d, d); g.fillStyle = "#39b3a0"; const k = MUS.pk;
  if (k) for (let x = 0; x < w; x += 4) { let v = 0; for (let i = Math.floor(x / w * k.length), e = (x + 4) / w * k.length; i < e; i++) if (k[i] > v) v = k[i]; g.fillRect(x, 36 - v * 32, 2.5, v * 64 + 2); }
  waveAt();
}
function waveAt() {
  const c = $(".wave canvas"); if (shName !== "mus" || !c || !S.mus) return; const w = c.clientWidth, X = (t) => cl(t / S.mus.dur, 0, 1) * w, f = S.mus.from, i = $("#mf"); if (+i.value !== f) i.value = f;
  $(".wave .cut").style.width = X(f) + "px"; const n = $(".wave .now"); n.style.left = 13 + X(f + T) + "px"; n.style.display = T > 0 && T < P.C ? "" : "none"; $("#mfv").textContent = f ? `노래 ${m1(f)}부터 나와요` : "노래 처음부터 나와요";
}

/* ── 저장 ── */
const fname = () => ((PJ?.name || (S.song ? S.song[0] : S.mus ? S.mus.title : "노래 영상")) + (sgOf() ? " - Cover by " + sgOf() : "")).replace(/[\\/:*?"<>|\n]/g, " ").slice(0, 90) + ".mp4";
const down = (f) => { const a = document.createElement("a"), u = URL.createObjectURL(f); a.href = u; a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e5); };
let wl = null, lastOut = ""; const awake = async () => { try { if (saving && !saving.done && document.visibilityState === "visible") wl = await navigator.wakeLock?.request("screen"); } catch { /* 없는 폰 */ } };
document.addEventListener("visibilitychange", () => { if (document.hidden) { if (saving && !saving.done) saving.away = true; else if (playing) play(false); putPJ(); } else { awake(); newVer(); } });
/* (12/15) 앱으로 돌아왔을 때 새 버전이 올라와 있으면 저절로 새로고침 — 저장·파일 담기·가사 올리기·입력 중이면 다음에. 보던 영상과 자리는 그대로 다시 엶 */
const VF = ["index.html", "app.mjs", "core.mjs", "draw.mjs", "drive.mjs", "media.mjs", "sw.js", "beauty.mjs", "facew.mjs"]; let ver0 = null, verGo = false;
const verNow = async () => (await Promise.all(VF.map(async (f) => { const r = await fetch(f, { method: "HEAD", cache: "no-store" }); return r.ok ? r.headers.get("etag") || r.headers.get("last-modified") || "?" : "?"; }))).join("|");
async function newVer() {
  if (verGo || navigator.onLine === false) return; let v; try { v = await verNow(); } catch { return; } if (v.includes("?")) return; if (ver0 === null) { ver0 = v; return; } if (v === ver0 || document.hidden) return;
  const idle = () => !((saving && !saving.done) || kn || UPS.size || playing || drag || $("#busy").classList.contains("on") || (shName && $("#sheet input, #sheet textarea")) || document.hidden); if (!idle()) return;
  verGo = true; const k = JSON.stringify(S); try { await putPJ(); } catch { verGo = false; return; } if (!idle() || JSON.stringify(S) !== k) { verGo = false; return; } try { sessionStorage.setItem("cover.back", JSON.stringify({ id: scr === "edit" && PJ ? PJ.id : "", T })); } catch { /* 그냥 처음 화면 */ } location.reload();
}
async function save(size) {
  if (saving && !saving.done) return; play(false); calc(); const me = saving = { x: false }; sheet("save"); shutAll(); awake(); await fonts(); await putPJ(); if (lastOut) await drop(lastOut); const nm = lastOut = "out-" + uid(), st = Date.now(), s = JSON.parse(JSON.stringify(S)), p = plan(s), l = lyricLines(s);
  for (let k = 0; ; k++) try {
    me.away = false; if (s.mus && !await loadMus(s.mus.m)) throw new Error("노래를 열지 못했습니다");
    const r = await render({ S: s, P: p, V: { P: p, L: l, ce: cardEnd(s, l), cs: csOf(s, l, p), song: s.song, sg: sgOf(), font: s.font, fx: FX.any(s.fx) ? s.fx : null }, file: (id) => F.get(id), music: s.mus ? MUS.buf : null, name: nm, size, stop: () => me.x, onP: (f, c) => { const a = $("#pg"); if (a) { a.style.setProperty("--v", f * 100 + "%"); $("#pn").textContent = Math.round(f * 100) + "%"; const left = (Date.now() - st) / 1000 * (1 - f) / Math.max(.01, f); if (f > .04) $("#pl").textContent = `약 ${left > 50 ? Math.ceil(left / 60) + "분" : "1분 안쪽"} 남았습니다. 이 화면을 켜 두세요.`; } cv.getContext("2d").drawImage(c, 0, 0, cv.width, cv.height); } });
    me.done = true; me.file = new File([r.file], fname(), { type: "video/mp4" }); me.info = r; if (PJ && !PJ.sg) { PJ.sg = SG; putPJ(); } down(me.file); break;
  } catch (e) { if (e.message === "stop") { saving = null; break; } if (me.away && k < 2) { while (document.hidden) await new Promise((r) => setTimeout(r, 500)); toast("다른 앱에 다녀와 처음부터 다시 저장합니다."); await awake(); continue; } console.error(e); saving = null; toast(/[가-힣]/.test(e.message) ? e.message : e.name === "QuotaExceededError" ? "폰에 빈 자리가 모자랍니다." : "저장하지 못했습니다. 다시 눌러 주세요."); break; }
  try { await wl?.release(); } catch { /* 이미 풀림 */ } wl = null; if (shName === "save") sheet("save"); if (scr === "edit") all();
}

/* ── 단추 ── */
const A = {
  helloGo() { SG = $("#hn").value.trim(); LS.set("singer", SG); if (shared) useShare(); else A.fresh(); }, setOk() { const v = $("#sn").value.trim(); if (!v) return toast("이름을 넣어 주세요."); SG = v; LS.set("singer", v); sheet(""); toast("커버가수 이름을 바꿨습니다."); },
  async inst() { const e = inst; inst = null; sheet(""); await e.prompt(); },
  home() { sel = -1; show("home"); putPJ().then(home); }, fresh() { putPJ(); tidy(); PJ = { id: uid(), sg: "" }; S = fresh(); H = []; RD = []; T = 0; sel = -1; pps = 26; wasMF = false; lyS = ""; lyTry++; loadMus(""); show("edit"); fonts(); sheet("shape"); if (GD.known() && !GD.hasToken()) GD.login().then(lyst); }, async fitLy() { if (!S.song) { sheet("song"); return toast("제목을 넣으면 자동으로 맞출 수 있습니다."); } if (!GD.hasToken() && !await GD.login()) return toast("구글 로그인이 되지 않았습니다. 한 번 더 눌러 주세요."); sheet(""); if (PJ?.job && !PJ.job.up && PJ.job.m === S.mus?.m) return waitLy(); fitLy(1); if (PJ?.job) toast(`예상 시간은 약 ${minSec(PJ.job.est)}입니다.`); }, async open(id) { const p = await DB.get("proj", id); if (p) openPJ(p); },
  async ren(id) { const p = await DB.get("proj", id); if (!p || scr !== "home") return; rnV = nameOf(p); sheet("ren", id); const e = $("#rn"); if (e) { e.focus(); e.select(); } },
  async renOk(id) { const v = nfc($("#rn").value).trim(), p = await DB.get("proj", id); if (!v) return toast("이름을 넣어 주세요."); sheet(""); if (!p) return; delete p.name; if (v !== nameOf(p)) p.name = v; if (PJ?.id === id) { if (p.name) PJ.name = v; else delete PJ.name; } await DB.put("proj", p); home(); },
  async gone(id) { sheet(""); const p = await DB.get("proj", id); if (PJ?.id === id) { clearTimeout(kt); PJ = null; S = fresh(); H = []; calc(); } await DB.del("proj", id); const rest = new Set((await DB.all("proj")).flatMap(pjIds)); for (const m of new Set(p ? pjIds(p) : [])) if (m && !rest.has(m)) { F.delete(m); TH.delete(m); unurl(m); await drop("m-" + m); await DB.del("media", m); } home(); },
  songOk() { const v = [$("#st").value.trim(), $("#sa").value.trim()], g = nfc($("#sg").value).trim(); if (!v[0]) return toast("제목을 넣어 주세요."); if (PJ && g && g !== sgOf()) { PJ.sg = g; keepPJ(); } const ch = v.join("\n") !== (S.song || []).join("\n"); ed(() => S.song = v); sheet(""); T = Math.min(3.4, P.C); if (ch) reLy(); all(); fonts(); }, songDel() { ed(() => S.song = null); if (lyS === "find") { lyTry++; setLy(""); } sheet(""); },
  close() { if (saving && !saving.done) return; if (shName === "tap") { play(false); if (S.ly && !S.ly.lines.length) { paste = tapQ.join("\n"); S.ly = null; } tapQ = []; all(); keepPJ(); } if (shName === "save") saving = null; const b = SB.pop(); if (b && SH[b[0]]) { sbNo = true; try { sheet(b[0], b[1]); } finally { sbNo = false; } return; } if (lyQ === "wait") lyTry++; lyQ = "idle"; R0 = []; sheet(""); },
  mfPlay() { if (playing) return play(false); T = 0; all(); play(true); }, async mfBy(v) { const o = S.mus.from; await play(false); ed(() => mfSet(o + +v)); T = 0; all(); waveAt(); play(true); },
  async play() { await play(!playing); if (shName === "sync" || shName === "tap") sheet(shName); },
  async skip(d) { /* (12/16) 창 안 재생 버튼 양옆 5초 뒤로·앞으로 */ const on = playing; if (on) await play(false); T = cl(T + +d, 0, on ? Math.max(0, P.end - .1) : P.end);   /* 재생 중 끝을 넘기면 처음부터 다시 도는 것 막기 */ TL.scrollLeft = T * pps; frame(); if (on) await play(true); },
  redo() { if (RD.length) A.undo(RD, H); }, undo(from, to) { if (!Array.isArray(from)) { from = H; to = RD; } if (!from.length) return; play(false); const k = () => JSON.stringify([S.mus?.m, S.song]), k0 = k(); to.push(JSON.stringify(S)); S = JSON.parse(from.pop()); sel = -1; for (const c of S.clips) if (M.has(c.m)) mkThumbs(c.m); if (k() !== k0) { lyTry++; if (PJ) PJ.job = null; if (S.mus && (!S.ly || S.ly.raw) && S.song) autoLy(); else setLy(""); } loadMus(S.mus ? S.mus.m : "").then(() => { re(); fonts(); }); re(); keepPJ(); },
  pick() { play(false); $("#fv").click(); toast("사진·영상 목록을 여는 중입니다."); }, mus() { play(false); $("#fm").click(); toast("음악 목록을 여는 중입니다. 앱을 새로 켠 뒤엔 몇 초 걸릴 수 있습니다."); },   /* (12/16) 휴대폰 고르기 창이 늦게 떠도 눌린 걸 알게 */
  unsel() { sel = -1; msel = false; all(); },
  /* (12/16) 음악 막대를 누르면 음악 고름: 여기서 시작·여기서 끝·소리 */
  musSel() { sel = -1; msel = !msel; all(); },
  async musFrom() { const m = S.mus, nf = Math.round((m.from + T) * 10) / 10; if (T < .2) return toast("빨간 선을 음악이 시작될 곳으로 옮긴 뒤 눌러 주세요."); if (mEnd(m) - nf < 10) return toast("음악이 10초 넘게 남아야 합니다. 빨간 선을 앞으로 옮겨 주세요."); await play(false); ed(() => { m.from = nf; }); T = 0; all(); toast(cutMsg("여기부터 음악이 시작됩니다. 가사 자막도 같이 당겨집니다.")); },
  async musTo() { const m = S.mus, nt = Math.round((m.from + T) * 10) / 10; if (T >= P.mend - .2) return toast("빨간 선을 음악이 끝날 곳으로 옮긴 뒤 눌러 주세요."); if (nt - m.from < 10) return toast("음악이 10초 넘게 남아야 합니다. 빨간 선을 뒤로 옮겨 주세요."); await play(false); ed(() => { m.to = nt; }); all(); toast(cutMsg(mOnly() ? "여기서 음악이 끝납니다." : "여기서 음악이 끝나고, 이어서 마지막 인사 장면이 나옵니다.")); },
  lyKeep() { const [a, b] = lyCut(), m = S.mus, ls = S.ly.lines.filter((l) => isFinite(l[0])), z = L.at(-1), ze = z ? z.e + m.from : 0; ed(() => { if (a) m.from = Math.max(0, Math.floor((ls[0][0] - 1.5) * 10) / 10); if (b && z) { const e = Math.ceil((ze + 2) * 10) / 10; if (e >= m.dur - .1) delete m.to; else m.to = e; } }); sheet(""); T = 0; all(); toast("가사가 다 들어가게 음악을 늘렸습니다."); },
  musReset() { ed(() => { S.mus.from = 0; delete S.mus.to; }); toast("자른 것을 원래대로 돌렸습니다."); },
  musV(v) { ed(() => { S.mus.v = +v; }); }, musFi(v) { ed(() => { S.mus.fi = +v; }); }, musFo(v) { ed(() => { S.mus.fo = +v; }); },
  clip(i) { play(false); msel = false; sel = sel === +i ? -1 : +i; const q = P[sel]; if (q && (T < q.s || T > q.e)) T = Math.min(q.s + q.x + .3, P.C - .1); all(); }, async xf(i) { const q = P[i]; sel = -1; T = Math.max(0, q.s - 1); all(); await play(true); stopAt = q.s + q.x + 1; },
  len(v) { ed(() => { const c = S.clips[sel]; c.a = 0; c.b = +v; }); },
  lenFit() { const n = picFit(S); ed(() => { for (const c of S.clips) if (c.img) { c.a = 0; c.b = n; } }); sheet(""); sel = -1; fit(); toast(`사진을 ${+n.toFixed(1)}초씩으로 맞췄습니다.`); },
  split() { /* (12/16) 빨간 선 자리에서 고른 클립을 둘로 나누고 뒤쪽을 고름(같은 영상이 이어지므로 겹침 없이 그대로 이어 보임) */ const c = S.clips[sel], q = plan(S)[sel]; if (!c || !q) return; if (c.img) return toast("사진은 ‘길이’로 늘이거나 줄여 주세요."); const u = Math.round((c.a + T - q.s) * 10) / 10, mn = c.img ? MIN / 2 : MIN;
    if (T < q.s || T > q.s + (c.b - c.a) || u - c.a < mn || c.b - u < mn) return toast(`빨간 선을 이 클립 안쪽으로 옮긴 뒤 눌러 주세요. 앞뒤가 ${mn}초 넘게 남아야 나눌 수 있습니다.`);
    ed(() => { const k0 = c.m + ":" + q.s, n = structuredClone(c); n.id = uid(); n.a = u; c.b = u; S.clips.splice(sel + 1, 0, n); sel += 1; if (c.lp) n.la = c.la ?? c.a; const k1 = c.m + ":" + plan(S)[sel].s, F = S.fx; T = plan(S)[sel].s;   /* 빨간 선을 실제 나눈 자리(뒤쪽 시작)에 맞춤 */   /* 얼굴 끄기·직접 넣은 얼굴은 장면 시작 시각에 묶여 있어 뒤쪽에도 복사 */
      if (F) for (const nm of ["off", "keep", "add"]) if (Array.isArray(F[nm])) F[nm].push(...F[nm].filter((e) => String(e.k).startsWith(k0 + "|")).map((e) => ({ ...e, id: uid(), k: k1 + e.k.slice(k0.length) }))); }); toast("둘로 나눴습니다. 뒤쪽 클립이 골라져 있습니다."); },
  del() { ed(() => { S.clips.splice(sel, 1); sel = -1; }); toast("지웠습니다. 재생 단추 왼쪽 화살표로 되돌릴 수 있습니다."); },
  move(d) { const j = sel + +d; ed(() => { const [c] = S.clips.splice(sel, 1); S.clips.splice(j, 0, c); sel = j; T = plan(S)[j].s + .01; }); },
  sheet(n, arg) { if (n === "save" && (ZM.z > 1 || zmRun)) { const s0 = shName; play(false); return zmOut(() => scr === "edit" && shName === s0 && A.sheet("save", arg)); } if (n === "ly") lyQ = "idle"; if (n === "paste") R0 = [$("#lt")?.value, $("#la")?.value]; play(false); if (n === "save") { saving = null; sel = -1; all(); } if (n === "sync" && L.length) lyI = L.reduce((b, l, i) => Math.abs(l.t - T) < Math.abs(L[b].t - T) ? i : b, 0); sheet(n, arg); },
  async lyFind() {
    const q = [$("#lt").value.trim(), $("#la").value.trim()]; if (!q[0]) return toast("제목을 넣어 주세요."); if (!q[1]) return toast("가수도 넣어야 다른 곡 가사가 들어가지 않습니다."); R0 = q; lyQ = "wait"; const my = ++lyTry; sheet("ly"); const r = await fetchLyrics(q[0], q[1], S.mus ? S.mus.dur : 0); if (my !== lyTry) return;
    if (!r) { ed(() => S.song = q); fonts(); if (r === null && S.mus && PJ) { PJ.job = null; lyQ = "idle"; R0 = []; lyS = "seek"; if (!GD.hasToken()) { lyQ = "none"; all(); if (shName === "ly") sheet("ly"); return; } sheet(""); toast("노래를 듣고 가사를 찾는 중입니다."); return fitLy(1); } lyQ = r === null ? "none" : "off"; if (shName === "ly") sheet("ly"); return; }
    lyQ = "idle"; R0 = []; ed(() => { S.song = q; S.ly = { title: q[0], artist: q[1], lines: r.lines, raw: 1, fit: r.fit }; }); fonts(); if (S.mus && GD.hasToken()) { sheet(""); toast("가사를 찾았습니다. 노래에 맞추는 중입니다."); fitLy(); } else if (r.fit) { sheet(""); toast("가사 자막을 넣었습니다."); } else { lyI = 0; T = cl(L[0].t - 1, 0, P.C); all(); sheet("sync"); toast("노래 길이가 원곡과 다릅니다. 첫 줄 시작을 맞춰 주세요."); }
  },
  font(k) { LS.set("font", k); const l = L[0]; ed(() => S.font = k); if (l && !L.some((l) => T >= l.t - 1 && T < l.e + 2)) { T = cl(L[0].t + .6, 0, P.C); all(); } fonts(); },
  lyDel() { if (PJ) PJ.job = null; lyTry++; lyS = ""; ed(() => S.ly = null); },
  line(i) { if (shName) return; play(false); lyI = +i; lyOpen = true; lxSnap = false; T = cl(L[i].t - 1, 0, P.C); all(); sheet("sync"); lyShow(); },   /* 시간 막대의 가사 막대 → 가사 화면에서 그 줄을 펼침 */
  lyPick(i) { i = +i; if (lyOpen && lyI === i) { lyOpen = false; sheet("sync"); return lyShow(); } play(false); lyI = i; lyOpen = true; lxSnap = false; T = cl(L[i].t - 1, 0, P.C); tl(); frame(); sheet("sync"); lyShow(); },
  lyStart() { lyTime(T + lyF(), 0); }, lyNudge(d) { lyTime(S.ly.lines[lyI][0] + +d, 0); }, lyEnd() { lyTime(T + lyF(), 1); },
  async lyPlay() { if (playing) { await play(false); return sheet("sync"); } const i = lyI, l = L[i]; if (!l) return; T = cl(l.t - 1, 0, P.C); all(true); await play(true); if (!playing) return; stopAt = Math.min(P.C, l.e + .4); lyI = i; sheet("sync"); lyShow(); },   /* play()가 stopAt을 지우므로 그 뒤에 정함 */
  lyOk() { const l = S.ly.lines[lyI]; if (!l?.[4]) return; snap(); l[4] = 0; keepPJ(); calc(); tl(true); const Q = qIdx(), nx = Q.find((i) => i > lyI) ?? Q[0]; if (nx === undefined) { lyOpen = false; sheet("sync"); lyShow(); return toast("모두 확인했습니다."); } if (playing && !stopAt) { sheet("sync"); return lyShow(); } A.lyPick(nx); },   /* 재생하며 확인할 때는 멈추지 않음 */
  async lyAuto() { const l = S.ly.lines[lyI]; if (!l) return; snap(); S.ly.lines[lyI] = [l[0], l[1], l[2], l[3], 1]; keepPJ(); calc(); tl(true); sheet("sync"); if (!GD.hasToken() && !await GD.login()) return toast("구글 로그인이 되면 노래에 다시 맞춥니다."); if (!reFit()) toast("이 노래는 자동으로 맞출 수 없습니다(제목·음악 필요)."); else toast("이 줄을 노래에 다시 맞추는 중입니다."); },
  lyGone() { const i = lyI; lyOpen = false; ed(() => { if (S.ly.lines.length < 2) S.ly = null; else { S.ly.lines.splice(i, 1); delete S.ly.raw; } }); if (!S.ly) return sheet(""); lyI = Math.min(i, S.ly.lines.length - 1); sheet("sync"); toast("지웠습니다. 위의 되돌리기(↶)로 살릴 수 있습니다."); },
  lyAdd() { const t = T + lyF(), a = S.ly.lines; if (a.some((l) => Math.abs(l[0] - t) < .3)) return toast("다른 줄과 같은 자리입니다. 빨간 선을 조금 옮겨 주세요."); play(false); snap(); let i = a.findIndex((l) => l[0] > t); if (i < 0) i = a.length; a.splice(i, 0, [t, "새 줄", null, Math.min(i < a.length ? a[i][0] - .05 : t + 4, t + 4), 1, "s"]); delete S.ly.raw; keepPJ(); calc(); tl(true); frame(); lyI = i; lyOpen = true; lxSnap = false; sheet("sync"); lyShow(); const x = $("#lx"); if (x) { x.focus(); x.select(); } },
  fix() { if (!L.length) return A.sheet("ly"); play(false); const Q = qIdx(); lyOpen = false; lyI = Q.length ? (Q.find((i) => L[i].t >= T - 1) ?? Q[0]) : Math.max(0, curLine()); sheet("sync"); lyShow(); },
  lyAll(d) { snap(); for (const l of S.ly.lines) { l[0] = Math.max(0, l[0] + +d); if (l[2]) l[2] = l[2].map((v) => v + +d); if (l[3]) l[3] += +d; } delete S.ly.raw; calc(); all(); keepPJ(); toast(+d > 0 ? "0.1초 늦췄습니다." : "0.1초 당겼습니다."); },
  lyNew() { lyQ = "new"; R0 = []; sheet("ly"); },
  missIn(k) { const x = S.ly.miss[+k], t = T + (S.mus ? S.mus.from : 0), a = S.ly.lines; if (a.some((l) => Math.abs(l[0] - t) < .3)) return toast("다른 줄과 같은 자리입니다. 조금 옮겨서 눌러 주세요."); snap(); const i = a.findIndex((l) => l[0] > t); a.splice(i < 0 ? a.length : i, 0, [t, x]); S.ly.miss.splice(+k, 1); if (!S.ly.miss.length) delete S.ly.miss; delete S.ly.raw; calc(); tl(playing); frame(); fonts(); sheet("miss"); keepPJ(); toast("넣었습니다. 시각은 '가사 고치기'에서 고칠 수 있습니다."); },
  lyEdit() { lyBack = ["ly", "sync"].includes(shName) ? shName : "ly"; if (!S.ly) { lyQ = "idle"; return sheet("ly"); } lyTxt = [...S.ly.lines.map((l) => l[1]), ...(S.ly.rest || [])].join("\n"); sheet("lyText"); },
  /* 글만 고치면 시각 그대로 · 새 줄은 '확인 필요' · 많이 바뀌면(새 줄이 30% 넘게) 노래에 다시 맞춤 */
  lyTextOk() { const a = nfc($("#lx").value).split("\n").map((x) => x.replace(/\s+/g, " ").trim()).filter(Boolean); if (!a.length) return toast("가사를 한 줄 이상 넣어 주세요."); const old = S.ly.lines, nl = editLines(old, a, P.C), nw = nl.filter((l) => !old.includes(l)).length, again = S.mus && S.song && nw > Math.max(2, nl.length * .3); ed(() => { S.ly = { ...S.ly, lines: nl, raw: 0 }; delete S.ly.rest; }); lyI = cl(lyI, 0, a.length - 1); if (PJ) PJ.job = null; lyS = ""; fonts(); if (again) { toast("가사가 많이 바뀌어 노래에 다시 맞춥니다."); return A.fitLy(); } sheet(lyBack); toast(reFit() ? "가사를 고쳤습니다. 고친 줄을 노래에 다시 맞추는 중입니다." : qN() ? "가사를 고쳤습니다. 노란 줄은 '가사 고치기'에서 시각을 맞춰 주세요." : "가사를 고쳤습니다."); },
  pasteAuto() { const a = nfc($("#pt").value).split("\n").map((x) => x.replace(/\s+/g, " ").trim()).filter(Boolean); if (!a.length) return toast("가사를 붙여 넣어 주세요."); paste = ""; if ($("#lt")) R0 = [$("#lt").value, $("#la").value]; const q = R0[0] ? [R0[0].trim(), (R0[1] || "").trim()] : null; R0 = []; lyQ = "idle"; ed(() => { if (q && q[0]) S.song = q; S.ly = { title: S.song?.[0] || "", artist: S.song?.[1] || "", lines: editLines([], a, P.C).map((l) => [l[0] + (S.mus ? S.mus.from : 0), ...l.slice(1)]) }; }); if (PJ) PJ.job = null; lyS = ""; fonts(); A.fitLy(); },
  async tapGo() { const a = $("#pt").value.split("\n").map((x) => x.trim()).filter(Boolean); if (!a.length) return toast("가사를 붙여 넣어 주세요."); if (!S.clips.length) return toast("영상이나 사진을 먼저 넣어 주세요."); paste = ""; if ($("#lt")) R0 = [$("#lt").value, $("#la").value]; const q = R0[0] ? [R0[0].trim(), (R0[1] || "").trim()] : null; R0 = []; lyQ = "idle"; ed(() => { if (q && q[0]) S.song = q; S.ly = { title: S.song?.[0] || "", artist: S.song?.[1] || "", lines: [], rest: a }; }); tapQ = [...a]; T = 0; all(); sheet("tap"); fonts(); await play(true); if (shName === "tap") sheet("tap"); },
  tapHit() { const f = S.mus ? S.mus.from : 0, p = S.ly.lines[S.ly.lines.length - 1]; S.ly.lines.push([Math.max(T + f, p ? p[0] + .3 : 0), tapQ.shift()]); S.ly.rest = [...tapQ]; keepPJ(); calc(); tl(playing); sheet("tap"); frame(); if (!tapQ.length) fonts(); },
  async tapBack() { const l = S.ly.lines.pop(); if (!l) return; tapQ.unshift(l[1]); S.ly.rest = [...tapQ]; keepPJ(); const on = playing; await play(false); T = Math.max(0, l[0] - (S.mus ? S.mus.from : 0) - 3); all(); sheet("tap"); if (on) { await play(true); if (shName === "tap") sheet("tap"); } },
  async tapMore() { snap(); tapQ = [...S.ly.rest]; const l = S.ly.lines[S.ly.lines.length - 1]; lyQ = "idle"; T = l ? Math.max(0, l[0] - (S.mus ? S.mus.from : 0) - 3) : 0; all(); sheet("tap"); await play(true); if (shName === "tap") sheet("tap"); },
  fxP(k) { fxK = ""; const o = S.fx || {}; fxSet({ ...(FX.PRESET[k]?.[1] || {}), lv: o.lv, off: o.off, keep: o.keep, add: o.add }); }, fxM(k) { fxSet({ ...(S.fx || {}), mk: k || undefined }); },
  fxT(k) { if ((S.fx || {})[k] && fxK === k) fxK = ""; fxSet({ ...(S.fx || {}), [k]: (S.fx || {})[k] ? 0 : 1 }); },
  snd() { ed(() => S.snd.on = !S.snd.on); if (S.snd.on && !S.clips.some((c) => M.get(c.m).aud)) toast("넣은 영상에 소리가 없습니다."); }, db(v) { ed(() => S.snd.db = +v); }, rat(v) { ed(() => { S.ratio = v; S.rset = true; }); }, shape(r) { /* (12/16) 새로 만들 때 가로·세로 고르기(그다음은 원래대로 음악부터) */ S.ratio = r; S.rset = true; sheet(""); all(); toast(r === "9:16" ? "세로 영상으로 만듭니다." : "가로 영상으로 만듭니다."); }, fit(v) { ed(() => { const c = S.clips[sel]; if (v === "all") c.fit = "all"; else delete c.fit; }); }, save() { save(); }, saveX() { if (saving) saving.x = true; },
  down() { down(saving.file); }, async share() { try { await navigator.share({ files: [saving.file], title: saving.file.name }); } catch { /* 닫음 */ } },
};
document.addEventListener("click", (e) => { const b = e.target.closest("[data-a]"); if (!b || b.disabled) return; const a = b.dataset.a.split(":"), n = a.shift(); if (dock()) { if (b.closest("#tl") && n !== "line" || shName === "tap" && (n === "undo" || n === "redo")) return; if (!b.closest("#sheet,#tl") && !["play", "undo", "redo"].includes(n)) A.close(); } /* 맞추는 동안 시간 막대에서는 밀기와 가사 줄 고르기만 */ if (n === "sheet") A.sheet(a[0], a.slice(1).join(":")); else A[n](a.join(":")); queueMicrotask(hsync); });
let mf = 0; document.addEventListener("input", (e) => { const i = e.target.id; if (i === "hn") { $("#hg").disabled = !e.target.value.trim(); card("#hc", "#hn"); } if (i === "sn") card("#sc", "#sn"); if (i === "pt") paste = e.target.value; if (i === "mf") { if (!mf) { mf = 1; snap(); play(false); } mfSet(+e.target.value); T = 0; all(); waveAt(); } });
document.addEventListener("change", (e) => { if (e.target.id === "na" || e.target.id === "nb") { const v = [$("#na").value.trim(), $("#nb").value.trim()]; if (v.join("\n") === (S.song || []).join("\n")) return; S.song = v[0] ? v : null; S.ly = null; if (PJ) PJ.job = null; calc(); tools(); keepPJ(); fonts(); autoLy(); } if (e.target.id === "mf") { mf = 0; keepPJ(); T = 0; all(); waveAt(); play(true); } });
/* 뒤로 가기: 맨 위에 떠 있는 것 하나만 닫음 */
const back = () => { if (saving && !saving.done) { toast("저장하는 중입니다."); return true; } if (shName) { A.close(); return true; } if (scr === "edit" && sel >= 0) { sel = -1; all(); return true; } if (scr === "edit") { A.home(); return true; } return false; };
/* 열린 단계 수만큼 방문 기록을 맞춰 두어 연달아 눌러도 한 단계씩 닫힘 */
let hk = history.state?.k || 0, hb = false; const depth = () => { const w = shName ? 1 + SB.length : 0; return scr === "edit" ? 1 + (sel >= 0) + w : w; };
function hsync() { if (hb) return; const w = depth(); if (w > hk) while (hk < w) history.pushState({ k: ++hk }, ""); else if (w < hk) { const d = w - hk; hk = w; hb = true; history.go(d); } }
addEventListener("popstate", (e) => { if (hb) { hb = false; return hsync(); } hk = e.state?.k || 0; for (let n = 5; n-- && depth() > hk && back();); hsync(); });

/* 미리보기를 밀어 보이는 자리 옮기기 */
let pd = null; cv.style.touchAction = "none";
cv.addEventListener("pointerdown", (e) => { const c = S.clips[sel]; if (!c || saving || ZM.z > 1 || ZM.p.size > 1 || c.fit === "all") return; const m = M.get(c.m), W = cv.clientWidth, HH = cv.clientHeight, s = Math.max(W / m.w, HH / m.h), x = m.w * s - W, y = m.h * s - HH; if (Math.max(x, y) < 4) return; cv.setPointerCapture(e.pointerId); pd = { p: x > y ? e.clientX : e.clientY, h: x > y, o: c.ox || 0, w: Math.max(x, y) / 2 }; });
cv.addEventListener("pointermove", (e) => { if (pd && S.clips[sel]) { const d = (pd.h ? e.clientX : e.clientY) - pd.p; if (!pd.mv) { if (Math.abs(d) < 4) return; pd.mv = 1; snap(); } S.clips[sel].ox = cl(pd.o + ((pd.h ? e.clientX : e.clientY) - pd.p) / pd.w, -1, 1); frame(); } }); for (const n of ["pointerup", "pointercancel"]) cv.addEventListener(n, () => { if (pd) { const mv = pd.mv; pd = null; if (mv) { tools(); keepPJ(); } } });
/* 시간 막대 */
const TL = $("#tl");
TL.addEventListener("scroll", () => { if (playing || drag || scr !== "edit" || saving) return; T = cl(TL.scrollLeft / pps, 0, P.end); frame(); }, { passive: true });
TL.addEventListener("pointerdown", (e) => {
  if (e.isPrimary) { tp.clear(); pz = null; }   // 화면이 새로 그려져 놓친 손가락 비우기
  if (playing) { play(false); if (shName === "tap" || shName === "sync") sheet(shName); } const h = e.target.closest(".hd"); tp.set(e.pointerId, e.clientX);
  const lb = e.target.closest(".ly"); if (tp.size === 1 && lb && S.ly && !shName) { const r = lb.getBoundingClientRect(), z = Math.min(20, r.width / 3), ed = e.clientX - r.left < z ? "a" : r.right - e.clientX < z ? "b" : ""; drag = { ly: +lb.dataset.n, id: e.pointerId, x: e.clientX, y: e.clientY, el: lb, ed }; return; }   // 막대 양끝(20px)을 잡으면 시작·끝 조절   // 가사 막대를 잡고 옆으로 끌면 그 줄만 옮김(그냥 누르면 고치기 창)
  if (tp.size === 1 && h?.dataset.m && msel && S.mus) { e.preventDefault(); TL.setPointerCapture(e.pointerId); const m = S.mus, bar = TL.querySelector(".mus"); drag = { mk: h.dataset.m, id: e.pointerId, x: e.clientX, f0: m.from, t0: mEnd(m), tb: m.from + Math.min(P.end, P.mend), T0: T, el: h, bar, L0: bar.offsetLeft, W0: bar.offsetWidth, H0: h.offsetLeft }; return; }   /* 음악 막대 양끝 손잡이 */
  if (tp.size === 1) { if (h && sel >= 0) { e.preventDefault(); TL.setPointerCapture(e.pointerId); snap(); const c = S.clips[sel]; drag = { k: h.dataset.h, x: e.clientX, v: c[h.dataset.h], a: c.a, b: c.b, id: e.pointerId, sh: 0, cx: e.clientX }; } else grab(e.clientX, e.pointerId); return; }
  if (tp.size !== 2) return; if (drag?.mk) { T = drag.T0; all(true); } if (drag?.ly !== undefined && drag.mv) all(true); if (drag?.k) { const c = S.clips[sel]; c.a = drag.a; c.b = drag.b; H.pop(); $("#trk").style.transform = ""; all(); } drag = null;   // 손잡이를 잡은 채 두 손가락을 대면 자르기는 없던 일로
  const [a, b] = [...tp.values()]; pz = { d: Math.max(30, Math.abs(a - b)), p: pps, k: 1, r: 0 }; for (const i of tp.keys()) try { TL.setPointerCapture(i); } catch { /* 이미 뗌 */ }
});
const tp = new Map(); let pz = null, fl = 0; const grab = (x, id) => { cancelAnimationFrame(fl); drag = { pan: 1, id, x, s: TL.scrollLeft, v: 0, lx: x, lt: performance.now() }; };
/* 두 손가락 사이가 벌어진 만큼 빨간 줄 자리를 가운데로 늘이고 줄임 */
function zoom() { pz.r = 0; pps = cl(pz.p * pz.k, P.end ? Math.min(2.5, TL.clientWidth * .9 / P.end) : 2.5, 90); tl(); }
/* 손잡이로 길이 바꾸기. sh: 화면 끝에서 저절로 밀린 만큼 */
function trim() {
  const c = S.clips[sel], o = c[drag.k]; setIO(c, drag.k, drag.v + (drag.cx - drag.x + drag.sh) / pps); const q0 = P[sel]; if (drag.k === "b" && (c.img || c.lp) && c.b > o && q0.s + c.b - c.a > P.mend) c.b = Math.max(o, c.a + Math.floor((P.mend - q0.s) * 10) / 10);   // 사진·되풀이하는 영상은 노래 끝까지만
  if (drag.k === "b" && c.lp && o <= c.lp && !drag.lpT) { drag.lpT = 1; toast("영상 끝부터는 처음부터 되풀이합니다."); }
  if (o !== c[drag.k]) { calc(); tl(true); }
  $("#trk").style.transform = `translateX(${(drag.k === "a" ? (c.a - drag.v) * pps : 0) - drag.sh}px)`; if (o === c[drag.k]) return false;
  const q = P[sel]; T = cl(drag.k === "a" ? q.s : q.s + dn(q) - .05, 0, Math.max(0, P.C - .01)); frame(); $("#now").textContent = m1(c.b - c.a); $("#tot").textContent = "길이"; return true;
}
/* 손가락이 화면 끝에 닿으면 그쪽으로 계속 밀림(끝에 가까울수록 빠르게) */
let eg = 0; function edge() {
  if (eg) return; let lt = performance.now(); const go = (n) => {
    eg = 0; if (!drag?.k) return; const r = TL.getBoundingClientRect(), Z = 48, l = r.left + Z - drag.cx, m = drag.cx - (r.right - Z), f = m > 0 ? Math.min(1, m / Z) : l > 0 ? -Math.min(1, l / Z) : 0; if (!f || (f > 0 && drag.k === "b" && P[sel].s + dn(P[sel]) >= P.mend)) return;
    const d = f * cl(pps * 12, 120, 420) * Math.min(.05, (n - lt) / 1000); lt = n; drag.sh += d; const c = S.clips[sel], want = drag.v + (drag.cx - drag.x + drag.sh) / pps; trim(); if (Math.abs(want - c[drag.k]) > .11) drag.sh -= d; eg = requestAnimationFrame(go);
  }; eg = requestAnimationFrame(go);
}
TL.addEventListener("pointermove", (e) => {
  if (tp.has(e.pointerId)) tp.set(e.pointerId, e.clientX); if (pz) { if (tp.size < 2) return; const [a, b] = [...tp.values()]; pz.k = Math.max(30, Math.abs(a - b)) / pz.d; if (!pz.r) pz.r = requestAnimationFrame(() => pz && zoom()); return; }
  if (!drag || drag.id !== e.pointerId) return;
  if (drag.ly !== undefined) { const dx = e.clientX - drag.x, l = S.ly.lines[drag.ly]; if (!l) return; if (!drag.mv) { const dy = Math.abs(e.clientY - drag.y); if (dy > 10 && dy > Math.abs(dx)) { drag = null; return; } if (Math.abs(dx) < 8 || Math.abs(dx) < dy) return; drag.mv = 1; drag.t0 = l[0]; try { TL.setPointerCapture(e.pointerId); } catch { /* 뗌 */ } drag.el.classList.add("mv"); const f = S.mus ? S.mus.from : 0, o = L.find((x) => x.i === drag.ly); drag.b0 = o ? o.e + f : l[0] + 2; drag.L0 = drag.el.offsetLeft; drag.W0 = drag.el.offsetWidth; }
    if (drag.ed) { const f = S.mus ? S.mus.from : 0, [lo, hi] = lyLim(drag.ly), a = drag.ed === "a" ? cl(drag.t0 + dx / pps, lo, drag.b0 - .4) : drag.t0, b = drag.ed === "b" ? cl(drag.b0 + dx / pps, drag.t0 + .4, Math.min(hi + .3, S.mus ? S.mus.dur : 1e9)) : drag.b0;
      drag.a = a; drag.b = b; drag.el.style.left = drag.L0 + (a - drag.t0) * pps + "px"; drag.el.style.width = Math.max(6, drag.W0 + (b - drag.b0 - (a - drag.t0)) * pps) + "px"; T = cl((drag.ed === "a" ? a : b) - f - (drag.ed === "b" ? .05 : -.05), 0, P.C); frame(); $("#now").textContent = m1(T); return; }
    const [lo, hi] = lyLim(drag.ly); drag.t = cl(drag.t0 + dx / pps, lo, hi); drag.el.style.transform = `translateX(${(drag.t - drag.t0) * pps}px)`; T = cl(drag.t - (S.mus ? S.mus.from : 0) + .05, 0, P.C); frame(); $("#now").textContent = m1(T); return; }
  if (drag.mk) { const m = S.mus, dx = (e.clientX - drag.x) / pps; if (!drag.mv && Math.abs(e.clientX - drag.x) < 4) return; drag.mv = 1; if (!drag.el.isConnected) { drag.bar = TL.querySelector(".mus"); drag.el = TL.querySelector(`.mh[data-m="${drag.mk}"]`); if (!drag.bar || !drag.el) return; }   /* 화면이 다시 그려졌으면 새 막대를 잡음 */
    if (drag.mk === "a") { const nf = Math.max(0, Math.min(Math.round(cl(drag.f0 + dx, 0, drag.t0 - 10) * 10), Math.floor((drag.t0 - 10) * 10 + 1e-6)) / 10), d = (nf - drag.f0) * pps; drag.v = nf; drag.bar.style.left = drag.L0 + d + "px"; drag.bar.style.width = Math.max(6, drag.W0 - d) + "px"; drag.bar.firstChild.style.left = -d + "px"; drag.el.style.left = drag.H0 + d + "px"; $("#now").textContent = m1(nf); $("#tot").textContent = "음악 시작"; }
    else { const nt = Math.round(cl(drag.tb + dx, drag.f0 + 10, m.dur) * 10) / 10, d = (nt - drag.tb) * pps;   /* 영상보다 긴 음악은 보이는 막대 끝 기준 */ drag.v = nt; drag.bar.style.width = Math.max(6, drag.W0 + d) + "px"; drag.el.style.left = drag.H0 + d + "px"; T = cl(nt - drag.f0 - .05, 0, P.end); frame(); $("#now").textContent = m1(nt - drag.f0); $("#tot").textContent = "음악 길이"; } return; }
  if (drag.pan) { const d = drag.x - e.clientX, n = performance.now(); if (!drag.mv && Math.abs(d) < 6) return; if (!drag.mv) { drag.mv = 1; try { TL.setPointerCapture(e.pointerId); } catch { /* 뗌 */ } } if (n > drag.lt) { drag.v = drag.v * .6 + (drag.lx - e.clientX) / (n - drag.lt) * .4; drag.lx = e.clientX; drag.lt = n; } TL.scrollLeft = drag.s + d; T = cl(TL.scrollLeft / pps, 0, P.end); frame(); return; }
  drag.cx = e.clientX; trim(); edge();
});
const up = (e) => { tp.delete(e.pointerId); if (pz) { if (pz.r) { cancelAnimationFrame(pz.r); zoom(); } if (tp.size < 2) { pz = null; const [i, x] = [...tp][0] || []; if (x !== undefined) { grab(x, i); drag.mv = 1; } frame(); } return; } if (!drag || drag.id !== e.pointerId) return; const d = drag; drag = null;
  if (d.ly !== undefined) { if (!d.mv) return; const f = (x) => x.stopPropagation(); TL.addEventListener("click", f, { capture: true, once: true }); setTimeout(() => TL.removeEventListener("click", f, true), 0); if (e.type === "pointerup" && d.ed && d.a !== undefined && (Math.abs(d.a - d.t0) > .02 || Math.abs(d.b - d.b0) > .02)) { snap(); stretchLy(d.ly, d.a, d.b, d.t0, d.b0); keepPJ(); }
    else if (e.type === "pointerup" && d.t !== undefined && Math.abs(d.t - d.t0) > .02) { S.ly.lines[d.ly][0] = d.t0; snap(); moveLy(d.ly, d.t); keepPJ(); } all(true); return; }
  if (d.mk) { const m = S.mus; if (e.type === "pointerup" && d.mv && d.v !== undefined && m && Math.abs(d.v - (d.mk === "a" ? d.f0 : d.tb)) > .05) { play(false); ed(() => { if (d.mk === "a") m.from = d.v; else if (d.v >= m.dur - .05) delete m.to; else m.to = d.v; }); if (d.mk === "a") T = 0; all(); toast(cutMsg(d.mk === "a" ? "여기부터 음악이 시작됩니다. 가사 자막도 같이 당겨집니다." : mOnly() ? "여기서 음악이 끝납니다." : "여기서 음악이 끝나고, 이어서 마지막 인사 장면이 나옵니다.")); } else { T = d.T0; all(true); } return; }
  if (d.pan) { if (d.mv) { let v = e.type === "pointerup" && performance.now() - d.lt < 60 ? d.v : 0, lt = performance.now(); const go = (n) => { const dt = n - lt; lt = n; if (Math.abs(v) < .03 || drag || pz || playing || scr !== "edit") return; TL.scrollLeft += v * dt; v *= Math.pow(.996, dt); fl = requestAnimationFrame(go); }; fl = requestAnimationFrame(go); const f = (e) => e.stopPropagation(); TL.addEventListener("click", f, { capture: true, once: true }); setTimeout(() => TL.removeEventListener("click", f, true), 0); } return; } $("#trk").style.transform = ""; const c = S.clips[sel]; if (c?.img && c[d.k] !== d.v) { c.b = Math.round((c.b - c.a) * 10) / 10; c.a = 0; } all(); keepPJ(); };
TL.addEventListener("pointerup", up); TL.addEventListener("pointercancel", up);

FX.setOnFresh(() => { if (!playing && !saving && scr === "edit") frame(); });   // (12/29) 일꾼이 얼굴을 새로 찾아 오면, 멈춘 화면은 바로 다시 그림(재생 중엔 다음 장면에서 저절로)
function loop() {
  if (playing && scr === "edit") { T = Math.min(P.end, clock()); if ((stopAt && T >= stopAt) || T >= P.end) { stopAt = 0; play(false); if ((shName === "sync" && document.activeElement?.id !== "lx") || shName === "tap") sheet(shName); } TL.scrollLeft = T * pps; frame(); waveAt(); } if (shName === "sync") lyFollow(); if (depth() !== hk) hsync(); requestAnimationFrame(loop);
}
/* (12/15) 뷰티: 영상을 누르고 있는 동안 보정 전 모습 */
{ let eat = false, keep = null; const vw = $("#vw"), dm = $("#dim"), off = () => { setTimeout(() => { eat = false; }); if (!vw.classList.contains("raw")) return; vw.classList.remove("raw"); if (keep) { const g = cv.getContext("2d"); g.save(); g.globalCompositeOperation = "copy"; g.drawImage(keep, 0, 0); g.restore(); keep = null; } else { calc(); frame(); } },
    inV = (e) => { const r = vw.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; };
  /* (12/16) 창이 열려 영상만 보일 때: 영상을 좌우로 밀면 재생 위치 이동(왼쪽으로 밀면 앞으로, 타임라인과 같은 방향). 뷰티 창의 '누르고 있으면 보정 전'은 0.25초 그대로 누르고 있을 때만 */
  let sd = null, sw = false; const cmp = () => { if (shName !== "fx" || scr !== "edit" || !V.fx) return; vw.classList.add("raw"); const r = FX.lastRaw();
    if (!playing && r && r.width === cv.width && r.height === cv.height) { keep = document.createElement("canvas"); keep.width = cv.width; keep.height = cv.height; keep.getContext("2d").drawImage(cv, 0, 0); const g = cv.getContext("2d"); g.save(); g.globalCompositeOperation = "copy"; const [ox, oy] = ZM.z > 1 ? zmO() : [0, 0]; g.drawImage(r, ox * r.width, oy * r.height, r.width / ZM.z, r.height / ZM.z, 0, 0, cv.width, cv.height); g.restore(); }   /* 확대한 채 누르면 확대한 그대로(12/20) */   // 멈춘 화면: 다시 그리지 않고 방금 화면의 보정 전 모습을 그대로(폰에서 영상이 다시 안 그려져 빈 화면 되던 문제)
    else { V.fx = null; frame(); }   // 뷰티 창이 열려 있어도 영상 누르면 비교(창은 안 닫음)
    eat = true; };
  dm.addEventListener("pointerdown", (e) => { if (scr !== "edit" || !shName || saving || !inV(e)) return; if (sd) { clearTimeout(sd.h); sd.h = 0; sd.zm = true; sw = true; return; } sd = { id: e.pointerId, at: performance.now(), x: e.clientX, y: e.clientY, t0: T, mv: false, h: setTimeout(cmp, 250) }; });
  dm.addEventListener("pointermove", (e) => { if (!sd || e.pointerId !== sd.id) return; const dx = e.clientX - sd.x; if (ZM.z > 1 || ZM.p.size > 1 || sd.zm) { if (!sd.zm && (ZM.p.size > 1 || Math.hypot(dx, e.clientY - sd.y) > 10)) { sd.zm = true; sw = true; clearTimeout(sd.h); off(); } return; }   /* (12/16) 확대했을 땐 밀면 확대 화면만 움직이고 재생 위치는 그대로(손가락 둘=확대도 마찬가지). 뗄 때 창 닫힘·얼굴 누름·보정 전 비교 안 되게 */
    if (!sd.mv && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(e.clientY - sd.y)) { sd.mv = true; sw = true; clearTimeout(sd.h); off(); if (playing) play(false); }
    if (sd.mv) { T = cl(sd.t0 - dx / 40, 0, P.end); TL.scrollLeft = T * pps; frame(); } });
  for (const k of ["pointerup", "pointercancel", "pointerleave"]) dm.addEventListener(k, (e) => { if (sd && e.pointerId === sd.id) { clearTimeout(sd.h); if (!sd.mv && !sd.zm && k === "pointerup" && performance.now() - sd.at < 250 && shName === "fx" && FX.face(V.fx)) { sw = true; fxTap(e.clientX, e.clientY); } if (sd.mv || sw) setTimeout(() => { sw = false; }, 600); sd = null; } });
  dm.addEventListener("click", (x) => { if (eat || sw) { eat = sw = false; x.stopPropagation(); } });
  for (const k of ["pointerup", "pointercancel", "pointerleave"]) dm.addEventListener(k, off); }
addEventListener("fx-ready", () => { if (scr === "edit") { if (shName === "fx") sheet("fx"); frame(); } });   // 얼굴 찾기를 CPU로 바꾼 뒤 다시 그림
/* (12/15) 자막 고치기: '고치기' 버튼 없이 글을 고치는 대로 바로 반영(되돌리기는 한 번에) */
let lxSnap = false;
document.addEventListener("input", (e) => { if (e.target.id !== "lx" || shName !== "sync" || !lyOpen || !S.ly) return; const v = nfc(e.target.value).replace(/\s+/g, " ").trim(), l = S.ly.lines[lyI]; if (!v || !l || v === l[1]) return;
  if (!lxSnap) { snap(); lxSnap = [lyI, l.slice()]; } const o = lxSnap[0] === lyI ? lxSnap[1] : l;   // 처음 줄을 기준으로(한글 조합 중 낱말 수가 잠깐 바뀌어도 낱말 시각을 잃지 않게)
  S.ly.lines[lyI] = v.split(" ").length === o[1].split(" ").length ? [...o.slice(0, 1), v, ...o.slice(2)] : keepWords(o, v, lyI ? S.ly.lines[lyI - 1][0] + .1 : 0); delete S.ly.raw;   /* (12/17) 낱말을 더하거나 빼도 남은 낱말 시각은 그대로 */ calc(); tl(true); frame(); keepPJ(); fonts(); });
document.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229 && e.target.id === "lx" && shName === "sync") { e.preventDefault(); e.target.blur(); } });
document.addEventListener("focusout", (e) => { if (e.target.id === "lx" && shName === "sync" && lxSnap) { lxSnap = false; reFit(); } });   /* 줄 글을 다 고치면(칸을 벗어나면) 고친 줄만 노래에 다시 맞춤 */
/* (12/16) 뷰티 버튼 길게(0.7초) 누르면 그 버튼의 정도 막대가 나옴(꺼져 있으면 켬). 막대를 움직이면 바로 화면에 */
/* (12/16) 정도 막대는 그 버튼 바로 위에 작은 팝업으로(아래에서 올라오는 움직임) */
function fxPop() { const p = $("#fxpop"), b = fxK && document.querySelector(`#sheet [data-lv="${fxK}"]`), sh = $("#sheet"); if (!p || !b) return; const w = Math.min(sh.clientWidth - 24, 300);
  const x = Math.max(12, Math.min(sh.clientWidth - w - 12, b.offsetLeft + b.offsetWidth / 2 - w / 2)); p.style.width = w + "px"; p.style.left = x + "px"; p.style.setProperty("--ax", b.offsetLeft + b.offsetWidth / 2 - x + "px"); const up = b.offsetTop - p.offsetHeight - 8 >= sh.scrollTop + 4; p.classList.toggle("dn", !up); p.style.top = (up ? b.offsetTop - p.offsetHeight - 8 : b.offsetTop + b.offsetHeight + 8) + "px"; }
document.addEventListener("pointerdown", (e) => { if (!fxK || shName !== "fx" || e.target.closest("#fxpop") || e.target.closest("[data-lv]")) return; fxK = ""; $("#fxpop")?.remove(); }, true);
let fxK = "", fxLp = null, fxEat = false, fxSnap = false; const FXN = { skin: "피부", wrinkle: "주름", white: "미백", slim: "갸름", small: "작은 얼굴", eye: "큰 눈", glow: "뽀샤시" };
document.addEventListener("pointerdown", (e) => { fxEat = false; const b = e.target.closest("[data-lv]"); if (!b || shName !== "fx") return; const k = b.dataset.lv, x = e.clientX, y = e.clientY; clearTimeout(fxLp?.t);
  fxLp = { x, y, t: setTimeout(() => { fxLp = null; fxEat = true; fxK = k; navigator.vibrate?.(20); if (!(S.fx || {})[k]) fxSet({ ...(S.fx || {}), [k]: 1 }); else sheet("fx"); }, 700) }; });
for (const k of ["pointerup", "pointercancel"]) document.addEventListener(k, () => { if (fxLp) { clearTimeout(fxLp.t); fxLp = null; } });
document.addEventListener("pointermove", (e) => { if (fxLp && Math.hypot(e.clientX - fxLp.x, e.clientY - fxLp.y) > 10) { clearTimeout(fxLp.t); fxLp = null; } });
document.addEventListener("click", (e) => { const b = e.target.closest("[data-lv]"), k = b?.dataset.lv;
  if (b && !fxEat && fxK && shName === "fx" && $("#fxpop") && k !== fxK) { e.stopPropagation(); e.preventDefault(); fxK = k; if (!(S.fx || {})[k]) fxSet({ ...(S.fx || {}), [k]: 1 }); else sheet("fx"); return; }   /* (12/29 사용자) 정도 막대가 떠 있을 때 다른 단추를 누르면 그 단추의 막대로 바꿔 띄움(켜고 끄기 대신) */
  if (fxEat && b) { fxEat = false; e.stopPropagation(); e.preventDefault(); } else fxEat = false; }, true);   // 길게 누른 뒤 손을 뗄 때 켜고 끄기로 바뀌지 않게
document.addEventListener("contextmenu", (e) => { if (e.target.closest("[data-lv]")) e.preventDefault(); });
document.addEventListener("input", (e) => { if (e.target.id !== "fxr" || shName !== "fx" || !S.fx || !fxK) return; const v = +e.target.value; if (!fxSnap) { snap(); fxSnap = true; } S.fx.lv = { ...(S.fx.lv || {}), [fxK]: v };
  $("#fxv").textContent = v; const m = document.querySelector(`[data-lv="${fxK}"] .mb i`); if (m) m.style.width = v + "%"; calc(); frame(); keepPJ(); });
document.addEventListener("change", (e) => { if (e.target.id === "fxr") fxSnap = false; });
/* (12/16) 영상을 고른 상태에서 타임라인 빈 곳(영상·막대가 아닌 곳)을 톡 누르면 고르기 풀림 */
{ let d0 = null; TL.addEventListener("pointerdown", (e) => { d0 = [e.clientX, e.clientY]; }, true);
  TL.addEventListener("click", (e) => { if (sel < 0 || !d0 || Math.hypot(e.clientX - d0[0], e.clientY - d0[1]) > 8 || e.target.closest("button,.hd,.sel")) return; sel = -1; all(); }); }
/* (12/16) 미리보기 두 손가락 벌려 크게 보기. 보기만 커지고 영상(자르기)은 그대로. 커진 동안 한 손가락으로 밀어 보기, '확대해서 보는 중 ✕'로 돌아감 */
let ZC = null; const ZM = { z: 1, x: 0, y: 0, p: new Map(), d0: 0, z0: 1, m0: null };
/* 확대해 보이는 부분의 왼쪽 위(0~1), 화면 자리 ↔ 영상 자리 바꾸기 */
const zmO = () => { const W = cv.clientWidth || 1, H = cv.clientHeight || 1; const e = 1 - 1 / ZM.z; return [cl(.5 - (.5 + ZM.x / W) / ZM.z, 0, e), cl(.5 - (.5 + ZM.y / H) / ZM.z, 0, e)]; };   /* 화면 크기가 바뀌어도 영상 밖으로 안 나가게 */
const zmTo = (u, v) => { if (ZM.z <= 1) return [u, v]; const [ox, oy] = zmO(); return [(u - ox) * ZM.z, (v - oy) * ZM.z]; }, zmFrom = (x, y) => { if (ZM.z <= 1) return [x, y]; const [ox, oy] = zmO(); return [ox + x / ZM.z, oy + y / ZM.z]; };
function zmSet(z, x, y) { const W = cv.clientWidth, H = cv.clientHeight; ZM.z = cl(z, 1, 5); const mx = W * (ZM.z - 1) / 2, my = H * (ZM.z - 1) / 2; ZM.x = cl(x, -mx, mx); ZM.y = cl(y, -my, my); if (ZM.z < 1.03) { ZM.z = 1; ZM.x = ZM.y = 0; }
  /* (12/16) 틀(영상 크기)은 그대로, 그 안의 영상 그림만 확대(frame에서 다시 그림) — 틀 밖으로 넘치거나 안내 글이 커지지 않게 */
  let b = $("#zm0"); if (ZM.z > 1 && !b) { b = document.createElement("button"); b.id = "zm0"; b.setAttribute("aria-label", "확대해서 보는 중. 누르면 전체 보기"); b.innerHTML = `<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg>확대해서 보는 중<i>✕</i>`; b.onclick = (e) => { e.stopPropagation(); zmSet(1, 0, 0); }; const c = document.createElement("canvas"); c.id = "zmap"; $("#vw").append(b, c); } else if (ZM.z === 1 && b) { b.remove(); $("#zmap")?.remove(); } if (!playing) frame(); }
/* (12/20 사용자 '확대는 보기만이라는 걸 자연스럽게 알게') 확대 중 구석에 전체 장면을 작게, 지금 보는 곳은 노란 네모 */
function zmMap(ox, oy) { const c = $("#zmap"); if (!c || !ZC) return; const d = D(), m = Math.min(92, $("#vw").clientHeight * .42), k = m / Math.max(ZC.width, ZC.height), w = Math.round(ZC.width * k), h = Math.round(ZC.height * k);
  if (c.width !== w * d || c.height !== h * d) { c.width = w * d; c.height = h * d; c.style.width = w + "px"; c.style.height = h + "px"; } const g = c.getContext("2d"), W = c.width, H = c.height, l = 2 * d, x = ox * W, y = oy * H, rw = W / ZM.z, rh = H / ZM.z;
  g.globalAlpha = 1; g.drawImage(ZC, 0, 0, W, H); g.fillStyle = "#0008"; g.beginPath(); g.rect(0, 0, W, H); g.rect(x, y, rw, rh); g.fill("evenodd"); g.strokeStyle = "#ffd54a"; g.lineWidth = l; g.strokeRect(x + l / 2, y + l / 2, rw - l, rh - l); }
/* 최종 내보내기를 누르면 확대가 스르르 풀린 뒤 창이 열림 — 실제로 나갈 전체 장면을 보게 됨 */
let zmRun = false; function zmOut(then) { if (zmRun) return; zmRun = true; const z = ZM.z, x = ZM.x, y = ZM.y, t0 = performance.now(); ZM.p.clear(); ZM.m0 = null;
  const step = () => { const p = Math.min(1, (performance.now() - t0) / 400), e = 1 - (1 - p) ** 3, n = 1 + (z - 1) * (1 - e); if (p < 1) { zmSet(Math.max(1.031, n), x * (1 - e), y * (1 - e)); requestAnimationFrame(step); } else { zmSet(1, 0, 0); setTimeout(() => { zmRun = false; then(); }, 250); } }; step(); }
{ const vw = $("#vw"), mid = () => { const a = [...ZM.p.values()]; return [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2, Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1])]; };
  vw.style.overflow = "hidden"; vw.style.touchAction = "none";
  /* (12/16) 창이 열리면 영상 위를 덮개(#dim)가 가려서 확대 손가락이 재생 위치 밀기로 가던 문제: 덮개에서도 영상 자리면 확대·이동 */ const dmz = $("#dim"), onV = (e) => { if (e.currentTarget !== dmz) return true; if (scr !== "edit") return false; const r = vw.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; };
  dmz.style.touchAction = "none";   /* 덮개 위 두 손가락을 브라우저 화면 확대로 뺏기지 않게 */
  let zEat = false; dmz.addEventListener("click", (e) => { if (zEat) { zEat = false; e.stopImmediatePropagation(); e.stopPropagation(); } }, true);
  for (const el of [vw, dmz]) el.addEventListener("pointerdown", (e) => { if (e.target.id === "zm0" || !onV(e) || shName === "save" || zmRun) return; const zb = el === dmz && $("#zm0")?.getBoundingClientRect(); if (zb && e.clientX >= zb.left && e.clientX <= zb.right && e.clientY >= zb.top && e.clientY <= zb.bottom) { zEat = true; setTimeout(() => { zEat = false; }, 600); e.stopImmediatePropagation(); zmSet(1, 0, 0); return; }   /* 창이 열려 덮개가 '원래 크기'를 가려도 그 자리를 누르면 원래 크기(창은 안 닫힘) */ ZM.p.set(e.pointerId, [e.clientX, e.clientY]); if (ZM.p.size === 2) { pd = null; const [x, y, d] = mid(); ZM.d0 = d; ZM.z0 = ZM.z; ZM.m0 = [x, y, ZM.x, ZM.y]; } else if (ZM.p.size === 1 && ZM.z > 1) ZM.m0 = [e.clientX, e.clientY, ZM.x, ZM.y]; }, true);
  for (const el of [vw, dmz]) el.addEventListener("pointermove", (e) => { if (!ZM.p.has(e.pointerId)) return; ZM.p.set(e.pointerId, [e.clientX, e.clientY]); if (ZM.p.size === 2 && ZM.d0 > 10) { const [x, y, d] = mid(), z = ZM.z0 * d / ZM.d0; zmSet(z, ZM.m0[2] * z / ZM.z0 + x - ZM.m0[0], ZM.m0[3] * z / ZM.z0 + y - ZM.m0[1]); } else if (ZM.p.size === 1 && ZM.z > 1 && ZM.m0) zmSet(ZM.z, ZM.m0[2] + e.clientX - ZM.m0[0], ZM.m0[3] + e.clientY - ZM.m0[1]); }, true);
  for (const el of [vw, dmz]) for (const k of ["pointerup", "pointercancel", "pointerleave"]) el.addEventListener(k, (e) => { ZM.p.delete(e.pointerId); ZM.m0 = null; if (ZM.p.size === 1 && ZM.z > 1) { const [q] = ZM.p.values(); ZM.m0 = [q[0], q[1], ZM.x, ZM.y]; } }, true); }
/* (12/18 지우기 창 버튼 잘림) 앱 틀이 실제로 보이는 화면보다 크게 잡히는 폰(크롬 글자 확대 등)에선 보이는 높이로 줄임. 손가락 확대 중엔 그대로 */
const vv = window.visualViewport; if (vv) { const vfit = () => { const ph = $("#phone"); ph.style.height = ph.style.bottom = ""; if (Math.abs(vv.scale - 1) > .01) return; if (ph.getBoundingClientRect().height - vv.height > 2) { ph.style.height = vv.height + "px"; ph.style.bottom = "auto"; } }; vv.addEventListener("resize", vfit); addEventListener("load", vfit); vfit(); }
addEventListener("resize", lyRefit); window.visualViewport?.addEventListener("resize", lyRefit); document.addEventListener("focusout", (e) => { if (e.target.id === "lx") lyRefit(); });
let rw = ""; new ResizeObserver(() => { if (!shName && scr === "edit" && $("#vw").clientHeight > 100) vh0 = $("#vw").clientHeight; const w = $("#vw").clientWidth + "x" + $("#vw").clientHeight; if (w !== rw && !saving) { rw = w; if (scr === "edit") { if (playing) frame(); else all(); } } }).observe($("#vw"));

/* 시작 */
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {}); navigator.storage?.persist?.().catch(() => {}); pbtn();
if (!window.VideoEncoder || !navigator.storage?.getDirectory) busy("이 브라우저에서는 쓸 수 없습니다. 크롬 최신 버전으로 열어 주세요.");
DB.all("proj").then((a) => sweep(new Set(a.flatMap(pjIds)))).catch(() => {});
const shareIn = /[?&]share=/.test(location.search); show(SG ? "home" : "hello"); takeShare(); loop(); newVer();
{ let b = null; try { b = JSON.parse(sessionStorage.getItem("cover.back") || "null"); sessionStorage.removeItem("cover.back"); } catch { /* 없음 */ } if (b?.id && SG && !shareIn) DB.get("proj", b.id).then((p) => p && openPJ(p)).then(() => { if (scr === "edit" && PJ?.id === b.id) { T = cl(+b.T || 0, 0, P.C); all(); } }); } GD.ready().catch(() => {});   // 로그인 창은 미리 준비돼 있어야 누를 때 바로 열림
export { A };
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__cv = { clock: () => clock(), lat: () => ac?.outputLatency, A, save, get: () => ({ S, P, L, V, T, H: H.length, M, F, saving, playing, MUS, VD, scr, shName }), set: (f) => { f(S); re(); }, seek: (t) => { T = t; all(); } };
