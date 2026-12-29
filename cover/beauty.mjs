// 노래 영상 — 뷰티(12/15): 뽀샤시(화면 전체) · 피부 매끈하게 · 얼굴 갸름하게 · 눈 크게
// 얼굴 찾기는 구글 MediaPipe(폰 안에서만 계산, 영상은 어디에도 보내지 않음). 처음 켤 때 한 번 내려받음.
import { TPL } from "./facetpl.mjs";
const VER = "1.4.0", CDN = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VER}`;
export const MODEL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
const HOLES = [
  [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246], [263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466],
  [70, 63, 105, 66, 107, 55, 65, 52, 53, 46], [300, 293, 334, 296, 336, 285, 295, 282, 283, 276],
  [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185],
];
const LIPO = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185], LIPI = [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308, 415, 310, 311, 312, 13, 82, 81, 80, 191];
/* 메이크업(50~70대가 쓰기 좋은 자연스러운 최근 색): [이름, 입술, 볼] */
export const MAKEUP = { coral: ["코랄", "#e0645a", "#f2a08a"], rose: ["로즈", "#c84a6c", "#ea8fa3"], mauve: ["말린 장미", "#a9555f", "#d39490"], peach: ["피치", "#e8806a", "#f7b493"] };
/* 한 번에 고르는 묶음 */
export const PRESET = { none: ["없음", {}], natural: ["자연스럽게", { skin: 1, white: 1 }], bright: ["화사하게", { glow: 1, skin: 1, white: 1, mk: "coral" }], young: ["젊어 보이게", { skin: 1, wrinkle: 1, white: 1, slim: 1, small: 1, eye: 1, mk: "rose" }] };
export const face = (fx) => !!fx && !!(fx.skin || fx.wrinkle || fx.white || fx.slim || fx.small || fx.eye || MAKEUP[fx.mk]);
/* (12/16) 버튼마다 정도(0~100, 기본 50 = 지금 세기). 세기 배수 0~2 */
export const LV0 = 50;
export const lvOf = (fx, k) => Math.min(100, Math.max(0, fx?.lv?.[k] ?? LV0));
const mul = (fx, k) => lvOf(fx, k) / LV0;
export const any = (fx) => !!fx && !!(fx.glow || face(fx));
export const presetOf = (fx) => { const k = ["glow", "skin", "wrinkle", "white", "slim", "small", "eye", "mk"]; for (const [id, [, v]] of Object.entries(PRESET)) if (k.every((x) => (fx?.[x] || 0) == (v[x] || 0))) return id; return ""; };

let FL = null, RV = null, loading = null, broken = false, MKL = null, gpu = false, err = "", seen = -1, shown = "";
export const fxText = () => broken ? "이 폰에서는 얼굴 보정을 쓸 수 없습니다. 뽀샤시만 됩니다." : HEAL ? "얼굴 찾기를 다시 준비하는 중입니다. 잠시만 기다려 주세요." : !FL ? "얼굴 찾기를 준비하는 중입니다(처음 한 번 약 18MB)." : seen > 0 ? `얼굴 ${seen}명을 찾아 보정하는 중입니다. 위 영상을 누르고 있으면 보정 전 모습이 보입니다.` : seen === 0 ? "지금 화면에서 얼굴을 못 찾았습니다." : "위 영상을 누르고 있으면 보정 전 모습이 보입니다.";
/* 뷰티 창에 보여 줄 상태: 얼굴 몇 명 찾았는지·오류 */
export const info = () => ({ n: seen, err, gpu });
export const state = () => broken ? "fail" : FL ? "ok" : loading ? "load" : "";
/* 얼굴 찾기 준비(한 번만). 실패하면 얼굴 보정 없이 뽀샤시만 */
export function ready() {
  if (FL || broken) return Promise.resolve(!!FL);
  return loading ||= (async () => {
    try {
      const V = await import(`${CDN}/vision_bundle.mjs`), fs = await V.FilesetResolver.forVisionTasks(`${CDN}/wasm`);
      MKL = async (d) => { const canvas = document.createElement("canvas"), x = await V.FaceLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: MODEL, delegate: d }, runningMode: "VIDEO", numFaces: 3, minFaceDetectionConfidence: .4, minTrackingConfidence: .4, canvas }); x.cpu = d === "CPU"; x.cv = canvas; return x; };
      try { FL = await MKL("GPU"); gpu = true; } catch (e) { err = "GPU: " + (e?.message || e); FL = await MKL("CPU"); }
      wStart(); return true;
    } catch (e) { console.error(e); broken = true; return false; } finally { loading = null; }
  })();
}

/* ── (12/20 사용자 '아까는 잘 보정되던 얼굴을 왜 못 찾겠다고 하지') 얼굴 찾기 도구가 고장 나면 스스로 새로 만듦 ──
   다른 앱에 다녀오거나 메모리가 모자라 폰 그래픽이 끊기면, 도구는 오류를 내거나 엉터리 자리를 내거나 조용히 '0명'만 돌려줌(재현: 그래픽을 끊으면 그 뒤 140번 모두 0명) */
let HEAL = null, gpuBad = 0, healAt = -1e9, HT = [], healN = 0;   // healN = 고친 뒤에도 한 번도 제대로 못 찾고 이어진 횟수
export const healing = () => HEAL;
const dead = (x) => { try { const c = x?.cv && !x.cpu && (x.cv.getContext("webgl2") || x.cv.getContext("webgl")); return !!c && c.isContextLost(); } catch { return false; } };
const shutFL = (x) => { try { x?.close(); } catch { /* 이미 닫힘 */ } };
function heal(why) {
  if (HEAL || !MKL) return HEAL; console.warn("얼굴 찾기 다시 준비:", why); healAt = performance.now(); if (FL && !FL.cpu) gpuBad++; const old = FL; if (old) old.bad = true; const stop = ++healN > 6;
  const now = healAt, many = !stop && (HT = HT.filter((t) => now - t < 6e4)).length >= 4; HT.push(now);
  return HEAL = (async () => { shutFL(old); if (many) await new Promise((r) => setTimeout(r, 8000)); let x = null;   // 1분에 네 번 넘게 고장 나면 쉬었다가
    for (let i = 0; i < 4 && !x && !stop; i++) try { x = await MKL(gpuBad < 3 && i < 1 ? "GPU" : "CPU"); } catch (e) { err = String(e?.message || e); await new Promise((r) => setTimeout(r, 700 * (i + 1))); }   // 그래픽으로 한 번, 안 되면(또는 세 번 고장 나면) 느려도 튼튼한 쪽으로
    if (x) { FL = x; gpu = !x.cpu; err = ""; } else { broken = true; FL = null; }
    for (const k of [...MEM.keys()]) if (k[0] === "L") MEM.delete(k); for (const k of [...TRS.keys()]) if (k.startsWith("live")) TRS.delete(k); })().finally(() => { HEAL = null; dispatchEvent(new Event("fx-ready")); });
}
/* 사람 얼굴일 수 있는 점인가(찾은 칸 안 기준 0~1). 순수 함수 */
export function sane(L) { if (!L || L.length < 468) return false; for (const p of L) if (!(p.x > -1 && p.x < 2 && p.y > -1 && p.y < 2)) return false; return Math.hypot(L[454].x - L[234].x, L[454].y - L[234].y) > .01 && Math.hypot(L[152].x - L[10].x, L[152].y - L[10].y) > .01; }
/* 거꾸로 따라가기 도구는 저장할 때만 만들고 끝나면 닫음(평소 그래픽 메모리를 절반으로) */
export const backOn = () => !!RV;
export async function readyBack() { if (!RV && MKL) try { RV = await MKL(gpu && gpuBad < 3 ? "GPU" : "CPU"); } catch { RV = null; } }
const cvs = (w, h) => { if (typeof document === "undefined") return new OffscreenCanvas(w, h); const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };   // 일꾼(facew.mjs)에선 화면 밖 그림판
let dc = null, mk = null, gl = null;
/* ── 얼굴 점 찾기(12/15 고침: 작은 얼굴) ──
   화면 전체를 작게 줄여 찾으면 얼굴이 화면 폭의 1/6보다 작을 때 못 찾음(실측: 폭 10% 얼굴 0/10).
   그래서 한 번 찾은 얼굴은 그 둘레만 잘라 크게 보고 따라감. 못 찾았으면 화면 전체 → 화면을 6칸으로 나눠 차례로 찾음 */
const PAD = { x: -.3, y: -.3, w: 1.6, h: 1.6 };
const ST = () => ({ roi: null, tile: 0, ts: 0 });
const TSI = new WeakMap();
/* 찾기 기억은 미리보기(L)·저장(S)마다, 또 장면마다 따로 — 장면이 겹칠 때 두 장면을 번갈아 봐도 꼬이지 않게(12/19) */
const MEM = new Map(), mem = (live, k) => { const id = (live ? "L" : "S") + k; let m = MEM.get(id); if (!m) m = { st: ST(), last: { at: 0, f: [] }, ac: { at: 0, n: -1, f: [] } }; MEM.delete(id); MEM.set(id, m); if (MEM.size > 8) MEM.delete(MEM.keys().next().value); return m; };
const memClear = () => { for (const k of [...MEM.keys()]) if (k[0] === "S") MEM.delete(k); for (const k of [...TRS.keys()]) if (k.startsWith("save")) TRS.delete(k); };
const sick = (x, why) => { if (x === RV) { x.bad = true; RV = null; shutFL(x); } else if (x === FL) heal(why); else if (x) x.bad = why || true; return []; };   // 그 밖(일꾼의 도구)은 고장 표시 → 일꾼이 알려 예전 방식으로
function crop(inst, st, src, r, side = 320) { if (!inst || inst.bad) return [];   // r = 정규화 자리 {x,y,w,h}, 그 안에서 찾은 점을 화면 전체 기준으로 바꿔 돌려줌
  const SW = src.width, SH = src.height, pw = r.w * SW, ph = r.h * SH, s = Math.min(1, side / Math.max(pw, ph)), w = Math.max(16, Math.round(pw * s)), h = Math.max(16, Math.round(ph * s));
  dc ||= cvs(16, 16); if (dc.width !== w || dc.height !== h) { dc.width = w; dc.height = h; } const dg = dc.getContext("2d"); if (r.x < 0 || r.y < 0 || r.x + r.w > 1 || r.y + r.h > 1) { dg.fillStyle = "#000"; dg.fillRect(0, 0, w, h); const x0 = Math.max(0, r.x), y0 = Math.max(0, r.y), x1 = Math.min(1, r.x + r.w), y1 = Math.min(1, r.y + r.h); dg.drawImage(src, x0 * SW, y0 * SH, (x1 - x0) * SW, (y1 - y0) * SH, (x0 - r.x) / r.w * w, (y0 - r.y) / r.h * h, (x1 - x0) / r.w * w, (y1 - y0) / r.h * h); } else dg.drawImage(src, r.x * SW, r.y * SH, pw, ph, 0, 0, w, h);   // 범위 밖은 검은 여백
  st.ts = Math.max(st.ts + 1, (TSI.get(inst) || 0) + 1, Math.round(performance.now())); TSI.set(inst, st.ts); let f = [];   /* (12/16) 시각은 '찾기 도구'마다 하나로 계속 늘어야 함 — 저장 때 미리보기보다 앞서 나간 시각 때문에 그다음 미리보기에서 MediaPipe 오류(Graph has errors)가 나던 문제 */
  try { f = inst.detectForVideo(dc, st.ts).faceLandmarks || []; } catch (e) { console.error("얼굴 찾기 오류", e); return sick(inst, String(e?.message || e).slice(0, 200)); }
  if (dead(inst)) return sick(inst, "그래픽 끊김"); const n = f.length, nan = f.some((L) => !L.every((p) => isFinite(p.x) && isFinite(p.y))); f = f.filter(sane); if (f.length < n) { inst.odd = (inst.odd || 0) + 1; if (nan || inst.odd > 2) return sick(inst, "엉터리 자리"); } else if (n) { inst.odd = 0; if (inst === FL) healN = 0; }   // 어쩌다 한 번은 그 얼굴만 버림
  return f.map((L) => L.map((q) => ({ x: r.x + q.x * r.w, y: r.y + q.y * r.h })));
}
const FULL = { x: 0, y: 0, w: 1, h: 1 }, TILES = [[0, 0], [.35, 0], [.7, 0], [0, .4], [.35, .4], [.7, .4]].map(([x, y]) => ({ x, y, w: .3 * 1.35, h: .6 }));
function roiOf(L, ar) {   // 얼굴 폭의 2.8배 정사각형(화면 안으로)
  let x0 = 1, x1 = 0, y0 = 1, y1 = 0; for (const i of OVAL) { const q = L[i]; x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, sp = Math.max((x1 - x0) * ar, y1 - y0) * 2.2, w = Math.min(1, sp / ar), h = Math.min(1, sp);
  return { x: Math.min(1 - w, Math.max(0, cx - w / 2)), y: Math.min(1 - h, Math.max(0, cy - h / 2)), w, h };
}
const big = (f) => f.reduce((a, L) => !a || fwN(L) > fwN(a) ? L : a, null);
function locate(inst, st, src, all) {
  const ar = src.width / src.height;
  if (st.roi) { const f = crop(inst, st, src, st.roi); if (f.length) { st.roi = roiOf(big(f), ar); return f; } st.roi = null; }
  const f = crop(inst, st, src, FULL, 480); if (f.length) { const b = big(f); st.roi = fwN(b) < .22 ? roiOf(b, ar) : null; return f; }   // 큰 얼굴(여럿 가능)은 전체로, 작은 얼굴은 다음부터 둘레만
  if (all) { const p = crop(inst, st, src, PAD, 480); if (p.length) { st.roi = null; return p; } }   // (12/16) 얼굴이 가장자리에 붙어 이마·턱이 잘린 경우: 둘레에 여백을 붙이면 찾음
  for (let k = 0; k < (all ? TILES.length : 1); k++) { const t = TILES[st.tile++ % TILES.length], g = crop(inst, st, src, { x: t.x, y: t.y, w: Math.min(t.w, 1 - t.x), h: Math.min(t.h, 1 - t.y) }); if (g.length) { st.roi = roiOf(big(g), ar); return g; } }
  return [];
}
/* (12/16) 화면 비율에 맞춰 잘린 영상·사진은 잘리기 전 원본(맨 위 장면)에서 얼굴을 찾고 화면 자리로 옮김.
   이마·눈이 화면 밖으로 잘려 코·입만 보여도 원본에는 얼굴이 다 있으므로 찾을 수 있음 */
let SRC = null;
function view(g, W, H, o) {
  const t = o.top, r = t && t.r, key = (o.k ?? "") + "|"; if (!t || !t.draw || !r || !t.w) return { c: g.canvas, map: null, key: key + "s" };
  const [x, y, w, h] = r; if (x >= -2 && y >= -2 && x + w <= W + 2 && y + h <= H + 2) return { c: g.canvas, map: null, key: key + "s" };   // 잘린 곳이 없으면 화면 그대로
  const s = Math.min(1, 720 / Math.max(t.w, t.h)), cw = Math.max(16, Math.round(t.w * s)), ch = Math.max(16, Math.round(t.h * s)); let drawn = false;
  return { key: key + "o" + cw + "x" + ch, get c() { if (!drawn) { drawn = true; SRC ||= cvs(16, 16); if (SRC.width !== cw || SRC.height !== ch) { SRC.width = cw; SRC.height = ch; } const q = SRC.getContext("2d"); q.globalAlpha = 1; q.fillStyle = "#000"; q.fillRect(0, 0, cw, ch); t.draw(q, 0, 0, cw, ch); } return SRC; },   // 원본은 정말 찾을 때만 그림(느린 폰)
    map: (L) => L.map((p) => ({ x: (x + p.x * w) / W, y: (y + p.y * h) / H })), inv: (fx, fy) => [(fx * W - x) / w, (fy * H - y) / h], sw: w / W, sh: h / H };
}
const onScr = (L) => OVAL.some((i) => L[i].x >= 0 && L[i].x <= 1 && L[i].y >= 0 && L[i].y <= 1);   // 윤곽이 조금이라도 화면에 보이면 씀(세기는 edgeVis가)
const mapF = (f, v) => v.map ? f.map(v.map).filter(onScr) : f;
/* (12/16) 사용자가 '여기가 얼굴'이라고 누른 자리: 그 둘레를 크게 잘라 다시 찾고, 그래도 없으면 기본 얼굴 모양을 그 자리에 놓아 피부 보정만 */
function addFaces(raw, adds, v, live, W, H, n = 0, M) {
  if (!adds.length) return raw; const c = M.ac, now = performance.now();
  if (c.key === v.key && (live ? now - c.at < 150 : n - c.fn < 3 && n >= c.fn) && c.n === adds.length) return raw.concat(c.f.filter((L) => !raw.some((q) => Math.hypot(ctr(q)[0] - ctr(L)[0], ctr(q)[1] - ctr(L)[1]) < fwN(L) * .6)));
  const out = []; for (const a of adds) {
    const near = raw.find((L) => Math.hypot(ctr(L)[0] - a.x, ctr(L)[1] - a.y) < a.s * .6); if (near) { near.add = a.id; continue; }   // 이미 찾은 얼굴이면 '사용자가 고른 얼굴' 표시만
    const st = M.st, keep = st.roi, [u, w0] = v.inv ? v.inv(a.x, a.y) : [a.x, a.y], sx = a.s / (v.sw || 1), sy = sx * v.c.width / v.c.height;
    let f = mapF(crop(FL, st, v.c, { x: u - sx * 1.4, y: w0 - sy * 1.4, w: sx * 2.8, h: sy * 2.8 }, 320), v); st.roi = keep;
    let L = f.length ? f.reduce((b, q) => Math.hypot(ctr(q)[0] - a.x, ctr(q)[1] - a.y) < Math.hypot(ctr(b)[0] - a.x, ctr(b)[1] - a.y) ? q : b) : null;
    if (!L) { L = []; for (let i = 0; i < TPL.length; i += 2) L.push({ x: a.x + TPL[i] / 1000 * a.s, y: a.y + TPL[i + 1] / 1000 * a.s * W / H }); L.syn = true; }
    L.add = a.id; out.push(L);
  }
  c.at = now; c.fn = n; c.key = v.key; c.n = adds.length; c.f = out; return raw.concat(out);
}
/* 미리보기(live)면 0.08초 안에는 지난 결과를 다시 씀(느린 폰이면 더 드물게) */
let fresh = false;
function find(v, live, M, main, cut = false) {
  const last = M.last, st = M.st, now = performance.now(); fresh = false; if (HEAL) return last.key === v.key ? last.f : []; if (cut) st.roi = null;
  if (live && W8.ok) {   /* 일꾼이 찾음: 화면은 기다리지 않음 */
    if (last.nf && last.key === v.key) { last.nf = false; fresh = true; if (main && (last.f.length !== seen || err !== shown)) { seen = last.f.length; shown = err; const e = document.getElementById("fxs"); if (e) e.textContent = fxText(); } }
    if (cut && W8.busy && W8.p) W8.p.stale = true;   // 찾는 중에 컷: 늦게 오는 그 결과는 버리고 다시
    if (cut) M.cw = true; const want = M.cw || last.key !== v.key || now - last.at >= 66;
    if (W8.ok && !W8.busy && want) wAsk(v, M, !!M.cw, now);
    return last.key === v.key && !M.cw ? last.f : [];   // 컷 뒤 새 결과 전엔 지난 장면 얼굴 안 씀
  } if (live && !cut && last.key === v.key && now - last.at < Math.max(80, Math.min(400, (last.ms || 0) * 4))) return last.f;   // 장면·원본이 바뀌면 지난 결과를 쓰지 않음, 오래 걸린 한 번 때문에 너무 오래 쉬지 않게(최대 0.4초)
  if (live && last.key !== v.key) st.roi = null;
  const f = locate(FL, st, v.c, true); if (HEAL) return last.key === v.key ? last.f : []; M.last = { at: now, f, ms: performance.now() - now, key: v.key }; fresh = true;   // 멈춘 화면은 한 번만 그리므로 6칸을 한 번에 다 찾아 봄
  if (live && main && (f.length !== seen || err !== shown)) { seen = f.length; shown = err; const e = document.getElementById("fxs"); if (e) e.textContent = fxText(); }
  return f;
}

/* ── (12/15) 저장 전 얼굴 미리 훑기 ──
   앞으로 한 장면씩 얼굴을 찾아 적어 둠. 얼굴이 새로 나타난 장면이면, 바로 앞 1초를 거꾸로 따라가며
   (얼굴이 다 보이는 장면 → 화면 밖으로 나가는 쪽) 반쯤 보이는 얼굴도 찾아 채움 = 캡컷 '리버스' 방법을 자동으로 */
/* ── 미리보기 얼굴 찾기 일꾼(facew.mjs) — 안 되는 폰이면 예전처럼 화면에서 바로 찾음 ── */
const W8 = { w: null, ok: false, busy: false, id: 0, fail: 0, at: 0, p: null, tm: 0 };
let onFresh = null; export const setOnFresh = (fn) => { onFresh = fn; };
export const wState = () => ST(); export const wFind = (inst, st, src) => locate(inst, st, src, true); export { CDN };
function wStart() {
  if (W8.w || W8.fail > 1 || typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined" || typeof createImageBitmap === "undefined") return;
  try {
    const w = W8.w = new Worker(new URL("facew.mjs", import.meta.url));
    w.onmessage = ({ data: m }) => {
      if (m.t === "ready") { W8.ok = true; return; } if (m.t === "fail") return wDown(m.e);
      if (m.t !== "res" || !W8.p || m.id !== W8.id) return; const p = W8.p; W8.busy = false; W8.p = null; clearTimeout(W8.tm); if (m.bad) return wDown(m.bad);
      if (p.stale) { onFresh?.(); return; }   // 컷 전에 부탁한 결과 → 버리고 새로(멈춘 화면이면 다시 그려 다시 부탁)
      if (p.cut) p.M.cw = false;
      const f = m.f.map((a) => { const L = new Array(a.length / 2); for (let i = 0; i < L.length; i++) L[i] = { x: a[i * 2], y: a[i * 2 + 1] }; return L; });   // 화면 자리로 옮기기는 쓰는 쪽(mapF)에서
      p.M.last = { at: performance.now(), f, ms: m.ms, key: p.key, nf: true }; onFresh?.();   // 받은 시각 기준(멈춘 화면에서 같은 그림을 끝없이 다시 찾지 않게)
    };
    w.onerror = () => wDown("일꾼 오류"); w.postMessage({ t: "init", gpu: gpuBad < 3 });
  } catch { W8.fail++; W8.w = null; }
}
function wStop() { try { W8.w?.terminate(); } catch { /* 이미 끝남 */ } clearTimeout(W8.tm); W8.w = null; W8.ok = false; W8.busy = false; W8.p = null; for (const m of MEM.values()) m.cw = false; }
function wDown(why) { wStop(); W8.fail++; if (why) console.warn("얼굴 찾기 일꾼 멈춤 → 화면에서 찾음", why); if (W8.fail < 2) setTimeout(wStart, 2000); }
function wAsk(v, M, cut, now) {
  W8.busy = true; W8.at = now; const id = ++W8.id; W8.p = { M, key: v.key, at: now, cut }; clearTimeout(W8.tm); W8.tm = setTimeout(() => { if (W8.busy && W8.id === id) wDown("응답 없음"); }, 3000);   // 멈춘 화면에서도 따로 잼
  let b; try { b = createImageBitmap(v.c); } catch { return wDown("그림 사본 실패"); }
  b.then((bmp) => { if (!W8.ok || W8.id !== id) { bmp.close(); return; } try { W8.w.postMessage({ t: "find", b: bmp, id, key: v.key, cut }, [bmp]); } catch { try { bmp.close(); } catch { /* 이미 닫힘 */ } wDown("넘기기 실패"); } }).catch(() => { if (W8.id === id) wDown("그림 사본 실패"); });
}
const RING = 90, GUESS = 15, HOLD = 9; let SC = null, SX = null, SON = false, RS = ST();   /* SX = 장면마다 훑은 기록(겹치는 두 장면을 따로), SC = 지금 보는 장면의 것 */   /* (12/16) 거꾸로 3초까지, 놓친 옆얼굴은 바로 옆 장면 얼굴 모양으로 0.5초까지 추측(앞으로 사라질 땐 0.3초) */
/* 얼굴점을 작게 담아 둠(한 얼굴 478점 → 2KB; 4분 영상 ≈ 15MB) */
const pack = (f) => f.map((L) => { const a = new Int16Array(L.length * 2); L.forEach((q, i) => { a[i * 2] = Math.round(q.x * 8192); a[i * 2 + 1] = Math.round(q.y * 8192); }); return a; });
const unpack = (f) => f.map((a) => { const L = new Array(a.length / 2); for (let i = 0; i < L.length; i++) L[i] = { x: a[i * 2] / 8192, y: a[i * 2 + 1] / 8192 }; return L; });
const scn = (k, mk) => { let s = SX?.get(k) || null; if (!s && mk && SX) SX.set(k, s = { raw: [], k: [], t: [], cw: [], gs: [], ring: [], fill: 0, guess: 0, nl: -1 }); return s; };
const unring = (s) => { for (const r of s.ring) r.c.width = 1; s.ring = []; };
export function scanStart() { wStop(); SX = new Map(); SC = null; SON = true; memClear(); for (const k of [...CUTS.keys()]) if (k[0] !== "L") CUTS.delete(k); }
export function scanEnd() { if (SX) { SON = false; let a = 0, b = 0; for (const s of SX.values()) { s.raw.forEach((f) => { b++; if (f && f.length) a++; }); unring(s); } console.info("얼굴 미리 훑기", a + "/" + b, "거꾸로 채움", scanFilled(), "추측", [...SX.values()].reduce((x, s) => x + s.guess, 0)); } memClear(); }
export function scanClear() { SX = SC = null; SON = false; memClear(); if (FL) setTimeout(wStart, 500); if (RV) { shutFL(RV); RV = null; } }
/* (12/16) 저장 때: 미리 훑은 얼굴을 장면 안에서 앞뒤로 이어(같은 사람) 사용자가 끈·켠 얼굴을 그 사람이 나오는 처음부터 끝까지 적용 — 미리보기와 같은 결과 */
function tagScan(fx) {
  SC.tagged = true; const ent = [...(fx.off || []).map((e) => ["off", e]), ...(fx.keep || []).map((e) => ["keep", e])].filter(([, e]) => e.t !== undefined); if (!ent.length) return;
  const N = SC.raw.length, cid = new Array(N); let nx = 1;
  for (let n = 0; n < N; n++) { const cur = SC.cw[n] || [], prev = n && SC.k[n - 1] === SC.k[n] && !SC.cut?.[n] ? SC.cw[n - 1] || [] : [], pid = cid[n - 1] || [];
    const tk = new Set(); cid[n] = cur.map(([x, y, w]) => { let bi = -1, bd = 1e9; prev.forEach(([px, py, pw], j) => { const d = Math.hypot(px - x, py - y); if (!tk.has(j) && d < bd && d < Math.max(w, pw) * .7) { bd = d; bi = j; } }); if (bi >= 0) tk.add(bi); return bi >= 0 && pid[bi] ? pid[bi] : nx++; }); }   /* 앞 얼굴 하나엔 한 얼굴만 이음 */
  SC.tg = new Array(N);
  for (const [kind, e] of ent) {
    let bn = -1, bt = .5; for (let n = 0; n < N; n++) if (SC.k[n] === e.k && SC.t[n] !== undefined && Math.abs(SC.t[n] - e.t) < bt) { bt = Math.abs(SC.t[n] - e.t); bn = n; } if (bn < 0) continue;
    const i = (SC.cw[bn] || []).findIndex(([x, y, w]) => same({ c: [x, y], w }, e)); if (i < 0) continue; const ch = cid[bn][i];
    for (let n = 0; n < N; n++) (cid[n] || []).forEach((c, j) => { if (c === ch) (SC.tg[n] ||= [])[j] = { ...(SC.tg[n]?.[j] || {}), [kind]: e.id }; });
  }
}
export const scanFilled = () => SX ? [...SX.values()].reduce((x, s) => x + s.fill, 0) : 0;
const cwOf = (f) => f.map((L) => [...ctr(L), fwN(L)]);
const wide = (r) => { const w = Math.min(1, r.w * 1.6), h = Math.min(1, r.h * 1.6); return { x: Math.min(1 - w, Math.max(0, r.x + r.w / 2 - w / 2)), y: Math.min(1 - h, Math.max(0, r.y + r.h / 2 - h / 2)), w, h }; };
/* (12/29 사용자 '최대한 얼굴인식 튀지 않게 특히 장면 바뀔 때') 한 영상 안에서 카메라 장면이 바뀌는 순간(컷)을 알아챔.
   32×18로 줄인 그림의 밝기 차이(dy)와 색 분포 차이(dh)로 봄. 실측(뮤직비디오·쇼츠 4개 4,400장): 진짜 컷 dy .20~.36·dh .15~.67,
   빠른 카메라 움직임·손 흔들림은 dy .15 이하 → dy>.18·dh>.12면 컷. 비슷한 두 화면 사이 컷(dy .068·dh .20)은 '평소 변화의 4배'로 잡음. 16곳 다 잡고 잘못 잡은 곳 0.
   컷이면: 지난 장면 얼굴을 바로 버리고(옮겨 가며 사라지기·0.3초 추측 금지), 새 장면은 기다리지 않고 바로 다시 찾아 처음부터 제 세기로 */
const CUTS = new Map(); let cutC = null; const CUTN = {};   // 미리보기는 두 장에 한 번만 봄(그림 읽기가 폰 그래픽을 멈춰 세움, 12/29 측정) — 한 장 건너뛰어도 판정은 같았음
function cutChk(src, id) {
  cutC ||= cvs(32, 18); const c = cutC.getContext("2d", { willReadFrequently: true }); let d; try { c.drawImage(src, 0, 0, 32, 18); d = c.getImageData(0, 0, 32, 18).data; } catch { return false; }
  const y = new Float32Array(576), h = new Float32Array(64); for (let i = 0; i < 576; i++) { const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2]; y[i] = (.299 * r + .587 * g + .114 * b) / 255; h[(r >> 6) * 16 + (g >> 6) * 4 + (b >> 6)]++; }
  const p = CUTS.get(id); CUTS.delete(id); if (CUTS.size > 8) CUTS.delete(CUTS.keys().next().value); if (!p) { CUTS.set(id, { y, h, avg: .01 }); return false; }
  let dy = 0, dh = 0; for (let i = 0; i < 576; i++) dy += Math.abs(y[i] - p.y[i]); for (let i = 0; i < 64; i++) dh += Math.abs(h[i] - p.h[i]); dy /= 576; dh /= 1152;
  const cut = (dy > .18 && dh > .12) || (dh > .15 && dy > .05 && dy > 4 * p.avg); CUTS.set(id, { y, h, avg: cut ? p.avg : p.avg * .8 + Math.min(dy, .1) * .2 }); return cut;
}
/* 추측 얼굴: 기억해 둔 번호(SC.gs)로 표시 — 피부만 보정 */
function put(n, f, gs) { SC.raw[n] = pack(f); SC.cw[n] = cwOf(f); SC.gs[n] = gs && gs.length ? gs : undefined; }
function scanFrame(src, n, k, map, t, cut0 = false) {
  SC = scn(k, true); SC.nl = n; if (SC.ring.length && SC.ring[SC.ring.length - 1].n === n) SC.ring.pop().c.width = 1;   /* 도구를 다시 만든 뒤 같은 장면을 한 번 더 */
  for (const s of SX.values()) if (s.nl < n - 1 && s.ring.length) unring(s); const FWX = mem(false, k).st;   // 지난 장면의 거꾸로 보기 그림은 바로 비움
  const all = [...SX.values()], from = all.reduce((x, s) => x + s.ring.length, 0) < RING ? null : all.find((s) => s !== SC && s.ring.length) || SC, c = from ? from.ring.shift().c : cvs(16, 16),   /* 겹치는 장면을 합쳐 90장까지만(메모리) — 먼저 나온 장면 것부터 다시 씀 */
     s = Math.min(1, 480 / Math.max(src.width, src.height)), w = Math.round(src.width * s), h = Math.round(src.height * s);
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } c.getContext("2d").drawImage(src, 0, 0, w, h); SC.ring.push({ n, k, c, map });   // 거꾸로 따라가기용은 작게(3초 = 90장)
  const cut = SC.k[n - 1] === k && cut0; (SC.cut ||= [])[n] = cut || undefined; if (cut) SC.cuts = (SC.cuts || 0) + 1;
  const same = SC.k[n - 1] === k && !cut; if (!same) FWX.roi = null;   // 장면 바뀜(다른 장면이거나 같은 영상 안의 컷)
  const keep = FWX.roi; let f = locate(FL, FWX, src, true);   // 앞으로 찾기는 원본 크기로(작은 얼굴)
  if (same && keep && SC.cw[n - 1] && f.length < SC.cw[n - 1].length) { const g = crop(FL, FWX, src, wide(keep)); if (g.length > f.length) { f = g; FWX.roi = roiOf(big(g), src.width / src.height); } }   // 얼굴이 사라지면(고개 돌림) 넓게 한 번 더
  let fm = mapF(f, { map }), gs = [];
  if (same && SC.raw[n - 1] && fm.length < SC.raw[n - 1].length) {   /* 그래도 없으면 바로 앞 얼굴 모양을 0.3초까지 추측으로 */
    const pv = unpack(SC.raw[n - 1]), pg = SC.gs[n - 1] || [];
    pv.forEach((L, i) => { const age = pg.includes(i) ? (SC.ga?.[n - 1]?.[i] || 1) : 0; if (age >= HOLD) return; const c0 = ctr(L); if (fm.some((q) => Math.hypot(ctr(q)[0] - c0[0], ctr(q)[1] - c0[1]) < fwN(L) * .6)) return; gs.push(fm.length); ((SC.ga ||= [])[n] ||= [])[fm.length] = age + 1; fm.push(L); SC.guess++; });
  }
  put(n, fm, gs); SC.k[n] = k; SC.t[n] = t;
  /* 얼굴이 새로 나타남(바로 앞 장면 그 자리에 얼굴이 없던 것) → 그 얼굴만 거꾸로 따라가기(따로 쓰는 얼굴 찾기) */
  if (!RV) return; const near = (L, set) => { const c0 = ctr(L); return set.some((q) => Math.hypot(ctr(q)[0] - c0[0], ctr(q)[1] - c0[1]) < Math.max(fwN(L), fwN(q)) * .7); };
  const prev = same && SC.raw[n - 1] ? unpack(SC.raw[n - 1]) : [], nu = f.filter((L, i) => !gs.includes(i) && !near(mapF([L], { map })[0] || L, prev)).slice(0, 2);
  if (!nu.length || (same && n - (SC.bt?.[k] ?? -99) < 15)) return; (SC.bt ||= {})[k] = n;   // 같은 장면에서 0.5초 안에 또 하진 않음(느린 폰 발열)
  const ar = w / h;
  for (const b of nu) try {
    RS = { ...ST(), ts: RS.ts }; RS.roi = roiOf(b, src.width / src.height); locate(RV, RS, src, false);   // 다 보이는 장면부터 시작(시각 ts는 계속 늘어나야 함)
    let lastL = mapF([b], { map })[0] || b, miss = 0;
    for (let i = SC.ring.length - 2; i >= 0; i--) {
      const r = SC.ring[i]; if (r.k !== k || r.n !== n - (SC.ring.length - 1 - i) || SC.cut?.[r.n + 1]) break;   // 컷 앞 장면으로는 넘어가지 않음
      if (!RS.roi || !RV) break; let g = crop(RV, RS, r.c, RS.roi); if (!g.length && RV) g = crop(RV, RS, r.c, wide(RS.roi));   /* RV가 오류로 바뀌는 중이면 멈춤 */   // 놓치면 넓게 한 번 더(옆얼굴)
      const have = SC.raw[r.n] ? unpack(SC.raw[r.n]) : [], hg = SC.gs[r.n] || [];
      const pr = g.map((L) => [L, mapF([L], { map: r.map })[0]]).filter((x) => x[1]), gm = pr.map((x) => x[1]), c0 = ctr(lastL), m = gm.length ? gm.reduce((a, q) => Math.hypot(ctr(q)[0] - c0[0], ctr(q)[1] - c0[1]) < Math.hypot(ctr(a)[0] - c0[0], ctr(a)[1] - c0[1]) ? q : a) : null;   // 따라가던 그 얼굴만
      if (m && Math.hypot(ctr(m)[0] - c0[0], ctr(m)[1] - c0[1]) < fwN(lastL) * 1.2) {
        miss = 0; RS.roi = roiOf(pr[gm.indexOf(m)][0], ar); lastL = m;
        const j = have.findIndex((q, x) => near(m, [q]) && hg.includes(x)); if (j < 0 && near(m, have)) break;   // 앞으로 이미 찾은 얼굴이면 그만
        if (j >= 0) { have[j] = m; put(r.n, have, hg.filter((x) => x !== j)); } else put(r.n, [...have, m], hg); SC.fill++; continue;   // 기존 얼굴은 그대로 두고 더함
      }
      if (++miss > GUESS || near(lastL, have)) break;
      put(r.n, [...have, lastL], [...hg, have.length]); SC.guess++;   // 찾지 못한 옆얼굴: 바로 뒤 얼굴 모양으로 추측(피부만)
    }
  } catch { /* 거꾸로 따라가기 실패해도 앞으로 찾은 것은 그대로 */ }
}

/* ── 얼굴 따라가기: 떨림 잡기 + 생기고 사라질 때 0.3초 동안 서서히 + 화면 끝에 걸친 얼굴은 약하게 ── */
const TRS = new Map();   // 미리보기·저장마다, 장면마다
const ctr = (L) => [(L[234].x + L[454].x) / 2, (L[10].y + L[152].y) / 2], fwN = (L) => Math.hypot(L[454].x - L[234].x, L[454].y - L[234].y) || .01;
function edgeVis(L) { let n = 0; for (const i of OVAL) { const p = L[i]; if (p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1) n++; } return Math.min(1, Math.max(0, (n / OVAL.length - .15) / .25)); }   // (12/16) 잘리기 전 원본에서 찾아 점이 정확하므로, 윤곽이 15%만 보여도 보정(이마·눈이 잘려 코·입만 보이는 화면)
/* (12/16) 사용자가 고른 얼굴 목록과 맞는지: 같은 장면, 가운데가 가깝고 크기가 비슷하면 같은 얼굴 */
const same = (o, e) => Math.hypot(o.c[0] - e.x, o.c[1] - e.y) < Math.max(o.w, e.s) * .5 && o.w / e.s > .6 && o.w / e.s < 1.6;
/* (12/16) 영상 속 사진·그림 얼굴: 4초 동안 입·눈 모양이 거의 그대로면(눈 깜빡임도 없으면) 사진으로 보고 보정 안 함(확실할 때만, 사진 장면엔 안 씀) */
const MOVE = .03, dd = (a, b, ar) => Math.hypot((a.x - b.x) * ar, a.y - b.y), sig = (L, ar) => { const w = dd(L[234], L[454], ar) || .01; return [dd(L[13], L[14], ar) / w, (dd(L[159], L[145], ar) + dd(L[386], L[374], ar)) / 2 / w]; };   // 화면 가로세로 비율을 맞춰 잼
function still(o, L, t, opt) {
  if (opt.img) { o.poster = false; return; } if (!opt.fresh) return; (o.hs ||= []).push([t, ...sig(L, opt.ar || 1)]);   /* 새로 찾은 결과만 셈 */ while (o.hs.length && t - o.hs[0][0] > 4) o.hs.shift();
  if (o.hs.length < 8 || t - o.hs[0][0] < 3.5) return; const rg = (j) => { let a = 9, b = -9; for (const h of o.hs) { a = Math.min(a, h[j]); b = Math.max(b, h[j]); } return b - a; }, m = Math.max(rg(1), rg(2));
  if (m < MOVE) o.poster = true; else if (m > MOVE * 1.5) o.poster = false;   /* 실측(12/16): 움직이는 사진도 0.009~0.022 흔들림, 눈 깜빡임 한 번이 약 0.05 */
}
export function track(raw, t, k, w = "live", opt = {}) {
  const id = w + "|" + k; let TR = TRS.get(id) || { k: undefined, t: -1, f: [] }; const go = TR.k === k && !opt.cut && t >= TR.t - 1e-3 && t - TR.t < .5, dt = go ? t - TR.t : 0;   // 같은 장면에서 이어 재생 중일 때만 서서히
  if (!go) TR = { k, t, f: [] }; TR.t = t; const fade = (a, up) => up ? (go ? Math.min(1, a + dt / .3) : 1) : a - dt / .3;
  const used = new Set();
  for (const L of raw) {
    const c = ctr(L), w = fwN(L); let best = null, bd = 1e9;
    for (const o of TR.f) { if (used.has(o)) continue; const d = Math.hypot(o.c[0] - c[0], o.c[1] - c[1]); if (d < bd && d < Math.max(w, o.w) * .7) { bd = d; best = o; } }
    if (!best) { TR.f.push(best = { L: L.map((p) => ({ x: p.x, y: p.y })), c, w, v: [0, 0], a: go && dt > 0 ? 0 : 1, syn: !!L.syn, add: L.add, tg: L.tg }); used.add(best); best.a = fade(best.a, true); best.e = edgeVis(L); still(best, L, t, opt); continue; }
    used.add(best); const m = Math.min(1, Math.max(.3, bd / w * 8));   // 크게 움직이면 바로, 조금 움직이면 부드럽게(떨림 잡기)
    for (let i = 0; i < L.length; i++) { const p = best.L[i], q = L[i]; p.x += (q.x - p.x) * m; p.y += (q.y - p.y) * m; }
    const nc = ctr(best.L); if (dt > 0) best.v = [(nc[0] - best.c[0]) / dt, (nc[1] - best.c[1]) / dt]; best.c = nc; best.w = w; best.a = fade(best.a, true); best.e = edgeVis(best.L); best.miss = 0; best.syn = !!L.syn; best.add = L.add || best.add; if (L.tg) best.tg = L.tg; if (!best.syn && go) still(best, L, t, opt);
  }
  for (const o of TR.f) if (!used.has(o)) {   // 놓친 얼굴: 움직이던 쪽으로 조금 더 가며 서서히 사라짐
    if (dt > 0) { const dx = o.v[0] * dt, dy = o.v[1] * dt; for (const p of o.L) { p.x += dx; p.y += dy; } o.c = [o.c[0] + dx, o.c[1] + dy]; o.v = [o.v[0] * .8, o.v[1] * .8]; }
    o.a = go ? fade(o.a, false) : 0; o.e = edgeVis(o.L);
  }
  for (const o of TR.f) {   // 끈 얼굴·다시 켠 얼굴(사용자 지정이 자동 판정보다 먼저)
    if (o.off && !(opt.off || []).some((e) => e.id === o.off)) o.off = 0; if (!o.off) o.off = (o.tg?.off && (opt.off || []).some((e) => e.id === o.tg.off) && o.tg.off) || (opt.tagged ? 0 : (opt.off || []).find((e) => same(o, e))?.id) || 0;
    if (o.keep && !(opt.keep || []).some((e) => e.id === o.keep)) o.keep = 0; if (!o.keep) o.keep = (o.tg?.keep && (opt.keep || []).some((e) => e.id === o.tg.keep) && o.tg.keep) || (opt.tagged ? 0 : (opt.keep || []).find((e) => same(o, e))?.id) || 0;   /* 저장 때 이어 붙인 결과가 있으면 자리만 보고 넘겨짚지 않음 */
    const no = !!o.off || (o.poster && !o.keep && !o.syn && !o.add), sl = go && dt > 0; o.oa = no ? (sl ? Math.max(0, (o.oa ?? 1) - dt / .3) : 0) : (sl ? Math.min(1, (o.oa ?? 1) + dt / .3) : 1);   // 멈춘 화면에서 끄고 켜면 바로
  }
  const ids = new Set((opt.add || []).map((e) => e.id)); for (const o of TR.f) if (o.add && !ids.has(o.add)) { if (o.syn) o.a = 0; o.add = undefined; }   /* 지운 '누른 자리'는 바로 뺌 */
  TR.f = TR.f.filter((o) => o.a > 0).slice(0, 3); TRS.delete(id); TRS.set(id, TR); if (TRS.size > 8) TRS.delete(TRS.keys().next().value);
  return TR.f.map((o) => ({ L: o.L, a: o.a * o.e * (o.oa ?? 1), v: o.a * o.e, c: o.c, w: o.w, off: o.off, keep: o.keep, auto: !o.off && !o.keep && !!o.poster && !o.syn && !o.add, syn: o.syn, add: o.add })).filter((o) => o.v > .01);
}

/* (12/29 사용자 '화이트닝은 머리카락을 잘 피해서') 미백은 이 사람 실제 피부색과 비교해 확 어둡거나 색이 다른 곳(머리카락)엔 안 넣음.
   예전엔 모든 사람에 같은 피부색 범위를 써서 갈색 머리가 다 '피부'로 들어갔음(실측: 앞머리·옆머리·어두운 머리결 모두 피부 판정).
   기준점: 미간·콧등·코끝·턱·양 볼 위·이마 — 볼 터치가 덜 닿는 곳. 머리카락에 가린 점은 어두워 평균에서 빠짐.
   코덱스 [12/29]: 픽셀마다 읽지 말고 얼굴마다 0.25초에 한 번만(폰 GPU) · 잠깐 추적이 끊긴 얼굴은 마지막 기준색 유지 */
const RP = [168, 195, 4, 199, 50, 280, 151]; let RFC = { at: -1e9, v: [] };
const ycc = (r, g, b) => [.299 * r + .587 * g + .114 * b, .5 - .1687 * r - .3313 * g + .5 * b, .5 + .5 * r - .4187 * g - .0813 * b];
function skinRef(g, W, H, F, SY) {
  const now = performance.now(), keep = now - RFC.at < 250, out = [];
  for (let i = 0; i < Math.min(3, F.length); i++) {
    if (SY[i] || (keep && RFC.v[i])) { out[i] = RFC.v[i]; continue; }
    const L = F[i], xs = RP.map((j) => L[j].x * W), ys = RP.map((j) => L[j].y * H), x0 = Math.max(0, Math.floor(Math.min(...xs)) - 2), y0 = Math.max(0, Math.floor(Math.min(...ys)) - 2), x1 = Math.min(W, Math.ceil(Math.max(...xs)) + 3), y1 = Math.min(H, Math.ceil(Math.max(...ys)) + 3);
    if (x1 - x0 < 2 || y1 - y0 < 2) { out[i] = RFC.v[i]; continue; }
    let d; try { d = g.getImageData(x0, y0, x1 - x0, y1 - y0).data; } catch { out[i] = RFC.v[i]; continue; }
    const s = RP.map((_, k) => { let r = 0, gg = 0, b = 0, n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = Math.min(x1 - x0 - 1, Math.max(0, Math.round(xs[k]) - x0 + dx)), y = Math.min(y1 - y0 - 1, Math.max(0, Math.round(ys[k]) - y0 + dy)), p = (y * (x1 - x0) + x) * 4; r += d[p]; gg += d[p + 1]; b += d[p + 2]; n++; } return ycc(r / n / 255, gg / n / 255, b / n / 255); });
    const m = s.reduce((a, v) => a + v[0], 0) / s.length, ok = s.filter((v) => v[0] >= m * .85);
    out[i] = [0, 1, 2].map((c) => ok.reduce((a, v) => a + v[c], 0) / ok.length);
  }
  if (!keep && out.some(Boolean)) RFC = { at: now, v: out.map((v, i) => v || RFC.v[i]) };
  return out;
}
/* 피부 자리(얼굴 윤곽 - 눈·눈썹·입) 흐린 가장자리 그림 */
function skinMask(F, W, H, wr, A = []) {
  const s = .25, w = Math.max(8, Math.round(W * s)), h = Math.max(8, Math.round(H * s));
  if (!mk) mk = [cvs(w, h), cvs(w, h)]; for (const c of mk) if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const a = mk[0].getContext("2d"); a.clearRect(0, 0, w, h);
  const poly = (L, ix, grow = 1) => { let cx = 0, cy = 0; for (const i of ix) { cx += L[i].x; cy += L[i].y; } cx /= ix.length; cy /= ix.length; a.beginPath(); ix.forEach((i, k) => { const x = (cx + (L[i].x - cx) * grow) * w, y = (cy + (L[i].y - cy) * grow) * h; k ? a.lineTo(x, y) : a.moveTo(x, y); }); a.closePath(); a.fill(); };
  for (const [fi, L] of F.entries()) {
    a.globalAlpha = A[fi] ?? 1; const fw = Math.hypot((L[454].x - L[234].x) * w, (L[454].y - L[234].y) * h);
    a.globalCompositeOperation = "source-over"; a.fillStyle = "#fff"; poly(L, OVAL, .86);
    a.globalCompositeOperation = "destination-out"; HOLES.forEach((ix, k) => poly(L, ix, k < 2 ? (wr ? 1.25 : 1.6) : k < 4 ? 1.3 : 1.15));
    a.globalCompositeOperation = "source-over"; mk.fw = fw;
  }
  a.globalAlpha = 1;
  const b = mk[1].getContext("2d"); b.clearRect(0, 0, w, h); b.filter = `blur(${Math.max(1, (mk.fw || w * .2) * .07).toFixed(1)}px)`; b.drawImage(mk[0], 0, 0); b.filter = "none";
  return mk[1];
}

const VS = "attribute vec2 p;varying vec2 uv;void main(){uv=vec2((p.x+1.)*.5,(1.-p.y)*.5);gl_Position=vec4(p,0.,1.);}";
const FS = `precision highp float;varying vec2 uv;uniform sampler2D img,msk;uniform vec2 res;uniform int nf;uniform vec4 eye[3],fe[3];uniform vec2 fq[3];uniform float er[3],es,sm,rr,wh,fs,sl;uniform vec3 fc[3];uniform float fa[3];uniform vec3 rf[3];uniform float rv[3];
float skin(vec3 c){float cb=.5-.1687*c.r-.3313*c.g+.5*c.b,cr=.5+.5*c.r-.4187*c.g-.0813*c.b;return (1.-smoothstep(0.,.06,max(.29-cb,cb-.51)))*(1.-smoothstep(0.,.05,max(.51-cr,cr-.69)));}
vec3 ycc(vec3 c){return vec3(dot(c,vec3(.299,.587,.114)),.5-.1687*c.r-.3313*c.g+.5*c.b,.5+.5*c.r-.4187*c.g-.0813*c.b);}
float hair(vec2 sp,vec3 c){float best=1e9,g=1.;vec3 q=ycc(c);for(int i=0;i<3;i++){if(i>=nf)break;float d=distance(sp,fc[i].xy);if(d<best){best=d;
 g=mix(1.,smoothstep(.5,.72,q.x/max(rf[i].x,.02))*(1.-smoothstep(.03,.065,distance(q.yz,rf[i].yz))),rv[i]);}}return g;}
float fall(float r){float t=clamp((r-1.)*2.,0.,1.);return 1.-t*t*t*(t*(t*6.-15.)+10.);}
vec2 warp(vec2 p){for(int i=0;i<3;i++){if(i>=nf)break;
 {vec4 e=fe[i];if(e.z>0.){vec2 cs=fq[i],d=p-e.xy,l=vec2(cs.x*d.x+cs.y*d.y,cs.x*d.y-cs.y*d.x),n=l/e.zw;float g=fall(length(n));
  if(g>0.){vec2 m=l+(l-vec2(0.,-.3*e.w))*fs*fa[i]*g;m.x+=l.x*sl*fa[i]*g*smoothstep(-.3,.7,n.y);p=e.xy+vec2(cs.x*m.x-cs.y*m.y,cs.y*m.x+cs.x*m.y);}}}
 for(int k=0;k<2;k++){vec2 c=k==0?eye[i].xy:eye[i].zw;float R=er[i];float d=distance(p,c);if(d<R){float x=d/R;p=c+(p-c)*(1.-es*fa[i]*(1.-x*x));}}
 }return p;}
void main(){vec2 sp=warp(uv*res);vec2 t=sp/res;vec3 c0=texture2D(img,t).rgb;vec3 co=c0;float mk=texture2D(msk,uv).a*skin(c0);float m=mk*sm;
 if(m>.01){vec3 acc=c0;float ws=1.;for(int r=1;r<=2;r++){for(int k=0;k<8;k++){float a=float(k)*.7854+float(r)*.39;vec2 o=vec2(cos(a),sin(a))*rr*float(r);vec3 c=texture2D(img,(sp+o)/res).rgb;vec3 dc=c-c0;float w=exp(-dot(dc,dc)*28.)*(r==1?1.:.6);acc+=c*w;ws+=w;}}
  vec3 b=acc/ws;c0=mix(c0,b,m);c0=mix(c0,c0*1.03+.015,m*.6);}
 float hw=mk*wh;if(hw>.01)hw*=hair(sp,co);
 if(hw>.01){float l=dot(c0,vec3(.299,.587,.114));vec3 w=mix(c0,vec3(l),.2);w=w+(1.-w)*.16;c0=mix(c0,w,hw);}
 gl_FragColor=vec4(c0,1.);}`;
let glNo = 0, glN = 0; const glMiss = () => { gl = null; glNo = performance.now() + Math.min(1e4, 500 * ++glN); };   // 바로는 안 만들어질 수 있어 잠깐 뒤 다시
function glInit(W, H) {
  if (performance.now() < glNo) return null; if (gl && gl.W === W && gl.H === H) return gl;
  if (!gl) {
    const c = cvs(W, H), g = c.getContext("webgl", { premultipliedAlpha: false, preserveDrawingBuffer: true }); if (!g || g.isContextLost()) { glMiss(); return null; }
    const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o)); return o; };
    try { const pr = g.createProgram(); g.attachShader(pr, sh(g.VERTEX_SHADER, VS)); g.attachShader(pr, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(pr)); g.useProgram(pr); c.addEventListener("webglcontextlost", () => { if (gl && gl.c === c) gl = null; });   /* 끊기면 다음에 새로 만듦(예전엔 영영 꺼짐) */
      const bf = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, bf); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW); const lp = g.getAttribLocation(pr, "p"); g.enableVertexAttribArray(lp); g.vertexAttribPointer(lp, 2, g.FLOAT, false, 0, 0);
      const tx = () => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v); return t; };
      const U = (n) => g.getUniformLocation(pr, n); gl = { c, g, t0: tx(), t1: tx(), U: Object.fromEntries(["img", "msk", "res", "nf", "eye", "er", "es", "sm", "rr", "wh", "fs", "sl", "fe", "fq", "fc", "fa", "rf", "rv"].map((n) => [n, U(n)])) };
      g.uniform1i(gl.U.img, 0); g.uniform1i(gl.U.msk, 1);
    } catch (e) { console.error(e); glMiss(); return null; }
  }
  gl.c.width = W; gl.c.height = H; gl.W = W; gl.H = H; gl.g.viewport(0, 0, W, H); return gl;
}

let gw = null, mu = null, rawC = null;
export const lastRaw = () => rawC;
/* (12/16) 미리보기에서 찾은 얼굴 자리(0~1)와 세기 — 뷰티 창이 열렸을 때 연한 초록 네모로 보여 줌 */
let LB = null; export const liveBoxes = () => LB;
/* 메이크업: 입술(안쪽 입은 빼고)·볼에 색을 부드럽게. 얼굴 보정 전에 그려 피부 보정과 자연스럽게 섞임 */
function makeup(g, W, H, F, [, lip, blush], A = []) {
  if (!mu) mu = cvs(W, H); if (mu.width !== W || mu.height !== H) { mu.width = W; mu.height = H; } const a = mu.getContext("2d"); a.clearRect(0, 0, W, H);
  for (const [fi, L] of F.entries()) {
    a.globalAlpha = A[fi] ?? 1; const P = (i) => [L[i].x * W, L[i].y * H], fw = Math.hypot(P(454)[0] - P(234)[0], P(454)[1] - P(234)[1]);
    a.save(); a.filter = `blur(${Math.max(1, fw * .01).toFixed(1)}px)`; a.fillStyle = lip; a.beginPath(); LIPO.forEach((i, k) => k ? a.lineTo(...P(i)) : a.moveTo(...P(i))); a.closePath(); LIPI.forEach((i, k) => k ? a.lineTo(...P(i)) : a.moveTo(...P(i))); a.closePath(); a.fill("evenodd"); a.restore();
    for (const j of [205, 425]) { const [x, y] = P(j), r = fw * .16, gr = a.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, blush + "b3"); gr.addColorStop(1, blush + "00"); a.fillStyle = gr; a.fillRect(x - r, y - r, r * 2, r * 2); }
  }
  g.save(); g.globalCompositeOperation = "soft-light"; g.globalAlpha = .6; g.drawImage(mu, 0, 0); g.globalCompositeOperation = "multiply"; g.globalAlpha = .05; g.drawImage(mu, 0, 0); g.restore();
}
/* 그린 그림(g) 위에 뷰티를 입힘. 자막보다 먼저 부름. live = 미리보기 */
/* (12/16) 편집 화면 '빨간 네모': 미리보기에서 찾은 얼굴을 시간별로 기억해, 지금 못 찾은 자리에 3초 안 뒷장면(또는 0.5초 앞)에 얼굴이 있었으면 '추측'으로 표시 — 저장 때 거꾸로 따라가며 보정 */
const LH = new Map(), HAD = new Set();   /* HAD = 얼굴을 찾았던 장면·시각 */
function hist(k, t, raw) {
  let a = LH.get(k); if (!a) { if (LH.size > 40) LH.delete(LH.keys().next().value); LH.set(k, a = []); }
  const q = Math.round(t * 10) / 10, b = raw.map((L) => { let x0 = 1, y0 = 1, x1 = 0, y1 = 0; for (const i of OVAL) { const p = L[i]; x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); } return [x0, y0, x1, y1]; });
  let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m].t < q) lo = m + 1; else hi = m; }
  if (a[lo]?.t === q) a[lo].b = b; else { a.splice(lo, 0, { t: q, b }); if (a.length > 1200) a.splice(lo > 600 ? 0 : a.length - 1, 1); }   // 넘치면 지금 자리에서 먼 쪽부터 버림
}
function guessBoxes(k, t, now) {
  const a = LH.get(k); if (!a) return []; const out = [], hit = (r) => [...now, ...out].some((q) => Math.max(0, Math.min(q[2], r[2]) - Math.max(q[0], r[0])) * Math.max(0, Math.min(q[3], r[3]) - Math.max(q[1], r[1])) > (r[2] - r[0]) * (r[3] - r[1]) * .2);
  let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m].t <= t + .05) lo = m + 1; else hi = m; }
  let nx = null, pv = null; for (let i = lo; i < a.length && a[i].t <= t + 3; i++) if (a[i].b.length) { nx = a[i]; break; } for (let i = lo - 1; i >= 0 && a[i].t >= t - .5; i--) if (a[i].t < t - .05 && a[i].b.length) { pv = a[i]; break; }
  for (const r of (nx || pv)?.b || []) if (!hit(r)) out.push(r);   /* 가장 가까운 뒷장면 하나(없으면 방금 장면) — 같은 사람 네모가 둘 생기지 않게 */
  return out.slice(0, 3);
}
/* 미리보기 '보정 전' 비교용 */
export function snap(g) { const W = g.canvas.width, H = g.canvas.height; if (!rawC) rawC = cvs(W, H); if (rawC.width !== W || rawC.height !== H) { rawC.width = W; rawC.height = H; } const r = rawC.getContext("2d"); r.globalCompositeOperation = "copy"; r.drawImage(g.canvas, 0, 0); }
/* o.part = 겹치는 장면 중 하나(보정 전 그림은 따로 담음) · o.main = 얼굴 네모·안내에 쓸 장면 */
export function apply(g, W, H, fx, live = false, o = {}) {
  if (!any(fx)) return; const main = o.main !== false;
  if (face(fx) && !FL && !broken) ready();
  if (o.scan) { if (SX && SON && FL && face(fx)) { const v = view(g, W, H, o), cut = !o.top?.kb && cutChk(g.canvas, "S" + o.k); scanFrame(v.c, o.n, o.k, v.map, o.t, cut); } return; }   // 컷은 미리보기와 같은 화면 그림으로(코덱스 [12/29]), 첫 장부터 매번 기록
  if (live && !o.part) snap(g); SC = live ? null : scn(o.k); const M = mem(live, o.k);
  const pre = !!(SC && !SON && o.n !== undefined && SC.raw[o.n]), cut = face(fx) && FL && !o.top?.kb ? (pre ? !!SC.cut?.[o.n] : (live && (CUTN[o.k] = (CUTN[o.k] || 0) + 1) % 2 ? false : cutChk(g.canvas, (live ? "L" : "R") + o.k))) : false; if (cut) M.ac = { at: 0, n: -1, f: [] };   // 사진 장면은 컷 없음 · 컷이면 누른 얼굴 기억도 비움   // 컷(미리 훑었으면 그 판정)
  const v = face(fx) && FL ? view(g, W, H, o) : null, raw = v ? (pre ? (SC.tagged || tagScan(fx), unpack(SC.raw[o.n]).map((L, i) => { L.tg = SC.tg?.[o.n]?.[i]; if (SC.gs[o.n]?.includes(i)) L.syn = true; return L; })) : mapF(find(v, live, M, main, cut), v)) : [];
  const pick = (q) => (q || []).filter((e) => e.k === o.k), raw2 = v ? addFaces(raw, pick(fx.add), v, live, W, H, o.n || 0, M) : raw;
  const T = face(fx) && FL ? track(raw2, o.t ?? performance.now() / 1000, o.k, live ? "live" : "save", { off: pick(fx.off), keep: pick(fx.keep), add: pick(fx.add), tagged: !live && !!SC?.tg, img: !!o.top?.kb, ar: W / H, fresh: live ? fresh : true, cut }) : [], U = T.filter((x) => x.a > .01), F = U.map((x) => x.L), A = U.map((x) => x.a), SY = U.map((x) => x.syn);
  if (live && v && fresh && o.t !== undefined) { const id = o.k + (o.top?.kb ? "" : "@" + Math.round(o.t * 10)); if (raw.length) { if (HAD.size > 4000) HAD.clear(); HAD.add(id); } else if (HAD.has(id) && !FL.cpu && performance.now() - healAt > 2e4 && HAD.delete(id)) { if (W8.ok) { healAt = performance.now(); wDown("같은 장면에서 아까 찾은 얼굴이 없어짐"); } else heal("같은 장면에서 아까 찾은 얼굴이 없어짐"); } }   // 일꾼이 찾는 중이면 일꾼을 새로
  if (live && v && fresh && o.t !== undefined && !o.top?.kb) hist(o.k, o.t, raw);   /* 사진 장면(움직임 없음)은 뺌 */
  if (live && main) { const BX = T.map((x) => { let x0 = 1, y0 = 1, x1 = 0, y1 = 0; for (const p of x.L) { if (p.x < x0) x0 = p.x; if (p.x > x1) x1 = p.x; if (p.y < y0) y0 = p.y; if (p.y > y1) y1 = p.y; } return [x0, y0, x1, y1]; });
    LB = { at: performance.now(), on: face(fx) && !!FL, k: o.k, g: v && o.t !== undefined ? guessBoxes(o.k, o.t, BX) : [], b: T.map((x, i) => { return { r: BX[i], a: x.v, off: x.off, keep: x.keep, auto: x.auto, syn: x.syn, add: x.add, c: x.c, w: x.w }; }) }; }
  const RF = fx.white && F.length ? skinRef(g, W, H, F, SY) : [];
  if (F.length && MAKEUP[fx.mk]) makeup(g, W, H, F.filter((_, i) => !SY[i]).slice(0, 3), MAKEUP[fx.mk], A.filter((_, i) => !SY[i]));   // 기본 얼굴 모양(누른 자리)엔 화장 안 함
  if (F.length) for (let go = 0; go < 2; go++) {   /* 그리다 그래픽이 끊기면 새로 만들어 한 번 더 */
    const G = glInit(W, H); if (!G) break;
    {
      const q = G.g, n = Math.min(3, F.length), rf = new Float32Array(9), rv = new Float32Array(3), eye = new Float32Array(12), er = new Float32Array(3), fe = new Float32Array(12), fq = new Float32Array(6), fc = new Float32Array(9); let fwm = 0;
      const P = (L, i) => [L[i].x * W, L[i].y * H];
      for (let i = 0; i < n; i++) {
        const L = F[i], fw = Math.hypot(...[0, 1].map((k) => P(L, 454)[k] - P(L, 234)[k])), mid = P(L, 1); fwm = Math.max(fwm, fw);
        const ec = (ix) => ix.map((j) => P(L, j)).reduce((a, b) => [a[0] + b[0] / ix.length, a[1] + b[1] / ix.length], [0, 0]), l = ec([33, 133, 159, 145]), r = ec([362, 263, 386, 374]);
        eye.set([...l, ...r], i * 4); er[i] = SY[i] ? 0 : Math.hypot(P(L, 33)[0] - P(L, 133)[0], P(L, 33)[1] - P(L, 133)[1]) * 1.25;   // 기본 얼굴 모양엔 눈·갸름·작은 얼굴 안 함(진짜 눈 자리를 모름)
        /* (12/29 사용자 '캡컷처럼 얼굴을 줄이거나 모양을 바꿔도 배경 왜곡 최소') 작은 얼굴·갸름은 얼굴 윤곽에 맞춘 타원 안에서만:
           안쪽은 통째로 같은 비율로 줄여(눈·코·입 모양 그대로), 윤곽 밖 50% 띠(머리카락·목)에서만 부드럽게(5차 곡선) 늘려 메우고 그 밖 배경은 0.
           예전: 얼굴 중심에서 얼굴 키 0.9배 반지름 원으로 당김(문틀·벽 직선까지 휨) · 볼 아래를 둥근 범위로 밀기(턱 밖 배경도 밀림).
           줄이는 기준점은 눈 높이 쪽(가운데에서 키의 15% 위) — 이마·머리 선은 덜, 턱은 더 올라옴. 갸름은 볼 아래~턱만 가로로 좁힘 */
        const top = P(L, 10), chin = P(L, 152), lf = P(L, 234), rt = P(L, 454), fh = Math.hypot(chin[0] - top[0], chin[1] - top[1]) || 1, vx = (chin[0] - top[0]) / fh, vy = (chin[1] - top[1]) / fh, hw = Math.abs((rt[0] - lf[0]) * vy - (rt[1] - lf[1]) * vx) / 2;   // 세로축 = 이마→턱, 폭은 그에 수직으로 잰 값(옆얼굴·기울어진 얼굴도 윤곽에 맞게, 코덱스 [12/29])
        fe.set([(top[0] + chin[0]) / 2, (top[1] + chin[1]) / 2, SY[i] || hw < 2 ? 0 : hw, fh / 2], i * 4); fq.set([vy, -vx], i * 2);
        if (RF[i]) { rf.set(RF[i], i * 3); rv[i] = 1; }
        fc.set([(top[0] + chin[0]) / 2, (top[1] + chin[1]) / 2, SY[i] ? 0 : Math.hypot(chin[0] - top[0], chin[1] - top[1]) * .9], i * 3);
      }
      q.activeTexture(q.TEXTURE0); q.bindTexture(q.TEXTURE_2D, G.t0); q.texImage2D(q.TEXTURE_2D, 0, q.RGBA, q.RGBA, q.UNSIGNED_BYTE, g.canvas);
      q.activeTexture(q.TEXTURE1); q.bindTexture(q.TEXTURE_2D, G.t1); q.texImage2D(q.TEXTURE_2D, 0, q.RGBA, q.RGBA, q.UNSIGNED_BYTE, fx.skin || fx.wrinkle || fx.white ? skinMask(F.slice(0, n), W, H, !!fx.wrinkle, A) : cvs(1, 1));
      const U = G.U; q.uniform2f(U.res, W, H); q.uniform1i(U.nf, n); q.uniform4fv(U.eye, eye); q.uniform4fv(U.fe, fe); q.uniform2fv(U.fq, fq); q.uniform1fv(U.er, er);
      q.uniform1f(U.es, fx.eye ? .16 * mul(fx, "eye") : 0); q.uniform1f(U.sm, Math.min(1, Math.max(fx.wrinkle ? .95 * mul(fx, "wrinkle") : 0, fx.skin ? .8 * mul(fx, "skin") : 0))); q.uniform1f(U.rr, Math.max(1.5, fwm * Math.max(fx.wrinkle ? .016 * Math.sqrt(mul(fx, "wrinkle")) : 0, fx.skin ? .011 * Math.sqrt(mul(fx, "skin")) : 0))); q.uniform1f(U.wh, fx.white ? Math.min(1, .55 * mul(fx, "white")) : 0); q.uniform1f(U.fs, fx.small ? .04 * mul(fx, "small") : 0); q.uniform1f(U.sl, fx.slim ? .02 * mul(fx, "slim") : 0); q.uniform3fv(U.fc, fc); q.uniform3fv(U.rf, rf); q.uniform1fv(U.rv, rv); q.uniform1fv(U.fa, new Float32Array([A[0] || 0, A[1] || 0, A[2] || 0]));
      q.drawArrays(q.TRIANGLE_STRIP, 0, 4); if (q.isContextLost() || q.getError() === q.CONTEXT_LOST_WEBGL) { gl = null; continue; } glN = 0; g.save(); g.globalAlpha = 1; g.globalCompositeOperation = "copy"; g.drawImage(G.c, 0, 0, W, H); g.restore(); break;
    }
  }
  if (fx.glow) {   // 뽀샤시: 작게 줄여 흐린 그림을 '스크린'으로 살짝 겹침 + 아주 조금 밝게
    const w = Math.max(8, Math.round(W / 6)), h = Math.max(8, Math.round(H / 6)); if (!gw) gw = cvs(w, h); if (gw.width !== w || gw.height !== h) { gw.width = w; gw.height = h; }
    const b = gw.getContext("2d"); b.filter = "blur(3px)"; b.drawImage(g.canvas, 0, 0, w, h); b.filter = "none";
    g.save(); const gm = mul(fx, "glow"); g.globalCompositeOperation = "screen"; g.globalAlpha = Math.min(1, .2 * gm); g.imageSmoothingQuality = "high"; g.drawImage(gw, 0, 0, W, H); g.globalCompositeOperation = "soft-light"; g.globalAlpha = Math.min(1, .08 * gm); g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.restore();
  }
}
