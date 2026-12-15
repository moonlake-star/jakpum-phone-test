// 노래 영상 — 뷰티(12/15): 뽀샤시(화면 전체) · 피부 매끈하게 · 얼굴 갸름하게 · 눈 크게
// 얼굴 찾기는 구글 MediaPipe(폰 안에서만 계산, 영상은 어디에도 보내지 않음). 처음 켤 때 한 번 내려받음.
const VER = "1.4.0", CDN = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VER}`;
const MODEL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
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

let FL = null, RV = null, loading = null, broken = false, CPU = null, gpu = false, err = "", seen = -1, shown = "";
export const fxText = () => broken ? "이 폰에서는 얼굴 보정을 쓸 수 없습니다. 뽀샤시만 됩니다." : !FL ? "얼굴 찾기를 준비하는 중입니다(처음 한 번 약 18MB)." : seen > 0 ? `얼굴 ${seen}명을 찾아 보정하는 중입니다. 위 영상을 누르고 있으면 보정 전 모습이 보입니다.` : seen === 0 ? "지금 화면에서 얼굴을 못 찾았습니다." + (err ? ` (${err})` : "") : "위 영상을 누르고 있으면 보정 전 모습이 보입니다.";
/* 뷰티 창에 보여 줄 상태: 얼굴 몇 명 찾았는지·오류 */
export const info = () => ({ n: seen, err, gpu });
export const state = () => broken ? "fail" : FL ? "ok" : loading ? "load" : "";
/* 얼굴 찾기 준비(한 번만). 실패하면 얼굴 보정 없이 뽀샤시만 */
export function ready() {
  if (FL || broken) return Promise.resolve(!!FL);
  return loading ||= (async () => {
    try {
      const V = await import(`${CDN}/vision_bundle.mjs`), fs = await V.FilesetResolver.forVisionTasks(`${CDN}/wasm`);
      const mk = (d) => V.FaceLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: MODEL, delegate: d }, runningMode: "VIDEO", numFaces: 3, minFaceDetectionConfidence: .4, minTrackingConfidence: .4 });
      let d = "GPU"; try { FL = await mk(d); gpu = true; } catch (e) { err = "GPU: " + (e?.message || e); d = "CPU"; FL = await mk(d); }
      CPU = () => mk("CPU");
      mk(d).then((x) => { RV = x; }, () => {});   // 저장 때 거꾸로 따라가기용(따로)
      return true;
    } catch (e) { console.error(e); broken = true; return false; } finally { loading = null; }
  })();
}

const cvs = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
let dc = null, mk = null, gl = null, last = { at: 0, f: [] };
/* ── 얼굴 점 찾기(12/15 고침: 작은 얼굴) ──
   화면 전체를 작게 줄여 찾으면 얼굴이 화면 폭의 1/6보다 작을 때 못 찾음(실측: 폭 10% 얼굴 0/10).
   그래서 한 번 찾은 얼굴은 그 둘레만 잘라 크게 보고 따라감. 못 찾았으면 화면 전체 → 화면을 6칸으로 나눠 차례로 찾음 */
const ST = () => ({ roi: null, tile: 0, ts: 0 });
let FWL = ST(), FWX = ST(); const TSI = new WeakMap();   // 미리보기용·저장용 따로(서로 꼬이지 않게)
function crop(inst, st, src, r, side = 320) {   // r = 정규화 자리 {x,y,w,h}, 그 안에서 찾은 점을 화면 전체 기준으로 바꿔 돌려줌
  const SW = src.width, SH = src.height, pw = r.w * SW, ph = r.h * SH, s = Math.min(1, side / Math.max(pw, ph)), w = Math.max(16, Math.round(pw * s)), h = Math.max(16, Math.round(ph * s));
  dc ||= cvs(16, 16); if (dc.width !== w || dc.height !== h) { dc.width = w; dc.height = h; } dc.getContext("2d").drawImage(src, r.x * SW, r.y * SH, pw, ph, 0, 0, w, h);
  st.ts = Math.max(st.ts + 1, (TSI.get(inst) || 0) + 1, Math.round(performance.now())); TSI.set(inst, st.ts); let f = [];   /* (12/16) 시각은 '찾기 도구'마다 하나로 계속 늘어야 함 — 저장 때 미리보기보다 앞서 나간 시각 때문에 그다음 미리보기에서 MediaPipe 오류(Graph has errors)가 나던 문제 */
  try { f = inst.detectForVideo(dc, st.ts).faceLandmarks || []; } catch (e) { console.error("얼굴 찾기 오류", e); err = String(e?.message || e).slice(0, 300); f = [];
    if (gpu && inst === FL && CPU) { gpu = false; const old = FL; CPU().then((x) => { FL = x; try { old.close(); } catch { /* 닫힘 */ } dispatchEvent(new Event("fx-ready")); }, () => { broken = true; FL = null; dispatchEvent(new Event("fx-ready")); }); } }   // 폰 그래픽으로 안 되면 CPU로 바꿈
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
  for (let k = 0; k < (all ? TILES.length : 1); k++) { const t = TILES[st.tile++ % TILES.length], g = crop(inst, st, src, { x: t.x, y: t.y, w: Math.min(t.w, 1 - t.x), h: Math.min(t.h, 1 - t.y) }); if (g.length) { st.roi = roiOf(big(g), ar); return g; } }
  return [];
}
/* 미리보기(live)면 0.08초 안에는 지난 결과를 다시 씀(느린 폰이면 더 드물게) */
function find(src, live) {
  const now = performance.now(); if (live && now - last.at < Math.max(80, (last.ms || 0) * 4)) return last.f;
  const f = locate(FL, live ? FWL : FWX, src, true); last = { at: now, f, ms: performance.now() - now };   // 멈춘 화면은 한 번만 그리므로 6칸을 한 번에 다 찾아 봄
  if (live && (f.length !== seen || err !== shown)) { seen = f.length; shown = err; const e = document.getElementById("fxs"); if (e) e.textContent = fxText(); }
  return f;
}

/* ── (12/15) 저장 전 얼굴 미리 훑기 ──
   앞으로 한 장면씩 얼굴을 찾아 적어 둠. 얼굴이 새로 나타난 장면이면, 바로 앞 1초를 거꾸로 따라가며
   (얼굴이 다 보이는 장면 → 화면 밖으로 나가는 쪽) 반쯤 보이는 얼굴도 찾아 채움 = 캡컷 '리버스' 방법을 자동으로 */
const RING = 30; let SC = null, RS = ST();
/* 얼굴점을 작게 담아 둠(한 얼굴 478점 → 2KB; 4분 영상 ≈ 15MB) */
const pack = (f) => f.map((L) => { const a = new Int16Array(L.length * 2); L.forEach((q, i) => { a[i * 2] = Math.round(q.x * 8192); a[i * 2 + 1] = Math.round(q.y * 8192); }); return a; });
const unpack = (f) => f.map((a) => { const L = new Array(a.length / 2); for (let i = 0; i < L.length; i++) L[i] = { x: a[i * 2] / 8192, y: a[i * 2 + 1] / 8192 }; return L; });
export function scanStart(n) { SC = { raw: new Array(n), k: new Array(n), ring: [], on: true, fill: 0 }; FWX = { ...ST(), ts: Math.max(FWX.ts, FWL.ts) }; TRS.save = null; }
export function scanEnd() { if (SC) { SC.on = false; console.info("얼굴 미리 훑기", SC.raw.filter((f) => f && f.length).length + "/" + SC.raw.length, "거꾸로 채움", SC.fill); for (const r of SC.ring) r.c.width = 1; SC.ring = []; } TRS.save = null; }
export function scanClear() { SC = null; TRS.save = null; FWX.roi = null; }
export const scanFilled = () => SC ? SC.fill : 0;
function scanFrame(src, n, k) {
  const c = SC.ring.length >= RING ? SC.ring.shift().c : cvs(16, 16), s = Math.min(1, 720 / Math.max(src.width, src.height)), w = Math.round(src.width * s), h = Math.round(src.height * s);
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } c.getContext("2d").drawImage(src, 0, 0, w, h); SC.ring.push({ n, k, c });
  if (SC.k[n - 1] !== k) FWX.roi = null;   // 장면 바뀜
  const f = locate(FL, FWX, c, true); SC.raw[n] = pack(f); SC.k[n] = k;
  const pv = SC.raw[n - 1]; if (!f.length || (SC.k[n - 1] === k && pv && pv.length >= f.length)) return;
  /* 얼굴이 새로 나타남 → 거꾸로 따라가기(따로 쓰는 얼굴 찾기) */
  if (!RV) return;
  try {
    RS = { ...ST(), ts: RS.ts }; RS.roi = roiOf(big(f), w / h); locate(RV, RS, c, false);   // 다 보이는 장면부터 시작(시각 ts는 계속 늘어나야 함)
    for (let i = SC.ring.length - 2; i >= 0; i--) {
      const r = SC.ring[i]; if (r.k !== k || r.n !== n - (SC.ring.length - 1 - i)) break;
      if (!RS.roi) break; const g = crop(RV, RS, r.c, RS.roi); if (!g.length) break; RS.roi = roiOf(big(g), w / h);
      const have = SC.raw[r.n] || []; if (g.length <= have.length) break;   // 앞으로 찾은 게 이미 충분하면 그만
      SC.raw[r.n] = pack(g); SC.fill++;
    }
  } catch { /* 거꾸로 따라가기 실패해도 앞으로 찾은 것은 그대로 */ }
}

/* ── 얼굴 따라가기: 떨림 잡기 + 생기고 사라질 때 0.3초 동안 서서히 + 화면 끝에 걸친 얼굴은 약하게 ── */
const TRS = { live: null, save: null };
const ctr = (L) => [(L[234].x + L[454].x) / 2, (L[10].y + L[152].y) / 2], fwN = (L) => Math.hypot(L[454].x - L[234].x, L[454].y - L[234].y) || .01;
function edgeVis(L) { let n = 0; for (const i of OVAL) { const p = L[i]; if (p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1) n++; } return Math.min(1, Math.max(0, (n / OVAL.length - .6) / .35)); }
export function track(raw, t, k, w = "live") {
  let TR = TRS[w] || { k: undefined, t: -1, f: [] }; const go = TR.k === k && t >= TR.t - 1e-3 && t - TR.t < .5, dt = go ? t - TR.t : 0;   // 같은 장면에서 이어 재생 중일 때만 서서히
  if (!go) TR = { k, t, f: [] }; TR.t = t; const fade = (a, up) => up ? (go ? Math.min(1, a + dt / .3) : 1) : a - dt / .3;
  const used = new Set();
  for (const L of raw) {
    const c = ctr(L), w = fwN(L); let best = null, bd = 1e9;
    for (const o of TR.f) { if (used.has(o)) continue; const d = Math.hypot(o.c[0] - c[0], o.c[1] - c[1]); if (d < bd && d < Math.max(w, o.w) * .7) { bd = d; best = o; } }
    if (!best) { TR.f.push(best = { L: L.map((p) => ({ x: p.x, y: p.y })), c, w, v: [0, 0], a: go && dt > 0 ? 0 : 1 }); used.add(best); best.a = fade(best.a, true); best.e = edgeVis(L); continue; }
    used.add(best); const m = Math.min(1, Math.max(.3, bd / w * 8));   // 크게 움직이면 바로, 조금 움직이면 부드럽게(떨림 잡기)
    for (let i = 0; i < L.length; i++) { const p = best.L[i], q = L[i]; p.x += (q.x - p.x) * m; p.y += (q.y - p.y) * m; }
    const nc = ctr(best.L); if (dt > 0) best.v = [(nc[0] - best.c[0]) / dt, (nc[1] - best.c[1]) / dt]; best.c = nc; best.w = w; best.a = fade(best.a, true); best.e = edgeVis(best.L); best.miss = 0;
  }
  for (const o of TR.f) if (!used.has(o)) {   // 놓친 얼굴: 움직이던 쪽으로 조금 더 가며 서서히 사라짐
    if (dt > 0) { const dx = o.v[0] * dt, dy = o.v[1] * dt; for (const p of o.L) { p.x += dx; p.y += dy; } o.c = [o.c[0] + dx, o.c[1] + dy]; o.v = [o.v[0] * .8, o.v[1] * .8]; }
    o.a = go ? fade(o.a, false) : 0; o.e = edgeVis(o.L);
  }
  TR.f = TR.f.filter((o) => o.a > 0).slice(0, 3); TRS[w] = TR;
  return TR.f.map((o) => ({ L: o.L, a: o.a * o.e })).filter((o) => o.a > .01);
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
const FS = `precision highp float;varying vec2 uv;uniform sampler2D img,msk;uniform vec2 res;uniform int nf;uniform vec4 eye[3],chk[6];uniform float er[3],cr[3],es,sm,rr,wh,fs;uniform vec3 fc[3];uniform float fa[3];
float skin(vec3 c){float cb=.5-.1687*c.r-.3313*c.g+.5*c.b,cr=.5+.5*c.r-.4187*c.g-.0813*c.b;return (1.-smoothstep(0.,.06,max(.29-cb,cb-.51)))*(1.-smoothstep(0.,.05,max(.51-cr,cr-.69)));}
vec2 warp(vec2 p){for(int i=0;i<3;i++){if(i>=nf)break;
 {vec2 c=fc[i].xy;float R=fc[i].z;float d=distance(p,c);if(d<R){float x=d/R;p=c+(p-c)*(1.+fs*fa[i]*(1.-x*x));}}
 for(int k=0;k<2;k++){vec2 c=k==0?eye[i].xy:eye[i].zw;float R=er[i];float d=distance(p,c);if(d<R){float x=d/R;p=c+(p-c)*(1.-es*fa[i]*(1.-x*x));}}
 for(int k=0;k<2;k++){vec4 q=chk[i*2+k];float R=cr[i];float d=distance(p,q.xy);if(d<R){float w=1.-d*d/(R*R);p-=q.zw*w*w;}}}return p;}
void main(){vec2 sp=warp(uv*res);vec2 t=sp/res;vec3 c0=texture2D(img,t).rgb;float mk=texture2D(msk,uv).a*skin(c0);float m=mk*sm;
 if(m>.01){vec3 acc=c0;float ws=1.;for(int r=1;r<=2;r++){for(int k=0;k<8;k++){float a=float(k)*.7854+float(r)*.39;vec2 o=vec2(cos(a),sin(a))*rr*float(r);vec3 c=texture2D(img,(sp+o)/res).rgb;vec3 dc=c-c0;float w=exp(-dot(dc,dc)*28.)*(r==1?1.:.6);acc+=c*w;ws+=w;}}
  vec3 b=acc/ws;c0=mix(c0,b,m);c0=mix(c0,c0*1.03+.015,m*.6);}
 if(mk*wh>.01){float l=dot(c0,vec3(.299,.587,.114));vec3 w=mix(c0,vec3(l),.2);w=w+(1.-w)*.16;c0=mix(c0,w,mk*wh);}
 gl_FragColor=vec4(c0,1.);}`;
function glInit(W, H) {
  if (gl === false) return null; if (gl && gl.W === W && gl.H === H) return gl;
  if (!gl) {
    const c = cvs(W, H), g = c.getContext("webgl", { premultipliedAlpha: false, preserveDrawingBuffer: true }); if (!g) { gl = false; return null; }
    const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o)); return o; };
    try { const pr = g.createProgram(); g.attachShader(pr, sh(g.VERTEX_SHADER, VS)); g.attachShader(pr, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(pr)); g.useProgram(pr); c.addEventListener("webglcontextlost", () => { gl = false; });
      const bf = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, bf); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW); const lp = g.getAttribLocation(pr, "p"); g.enableVertexAttribArray(lp); g.vertexAttribPointer(lp, 2, g.FLOAT, false, 0, 0);
      const tx = () => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v); return t; };
      const U = (n) => g.getUniformLocation(pr, n); gl = { c, g, t0: tx(), t1: tx(), U: Object.fromEntries(["img", "msk", "res", "nf", "eye", "chk", "er", "cr", "es", "sm", "rr", "wh", "fs", "fc", "fa"].map((n) => [n, U(n)])) };
      g.uniform1i(gl.U.img, 0); g.uniform1i(gl.U.msk, 1);
    } catch (e) { console.error(e); gl = false; return null; }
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
export function apply(g, W, H, fx, live = false, o = {}) {
  if (!any(fx)) return;
  if (face(fx) && !FL && !broken) ready();
  if (o.scan) { if (SC && FL && face(fx)) scanFrame(g.canvas, o.n, o.k); return; }
  if (live) { if (!rawC) rawC = cvs(W, H); if (rawC.width !== W || rawC.height !== H) { rawC.width = W; rawC.height = H; } const r = rawC.getContext("2d"); r.globalCompositeOperation = "copy"; r.drawImage(g.canvas, 0, 0); }   // 미리보기 '보정 전' 비교용
  const raw = face(fx) && FL ? (SC && !SC.on && o.n !== undefined && SC.raw[o.n] ? unpack(SC.raw[o.n]) : find(g.canvas, live)) : [];
  const T = face(fx) && FL ? track(raw, o.t ?? performance.now() / 1000, o.k, live ? "live" : "save") : [], F = T.map((x) => x.L), A = T.map((x) => x.a);
  if (live) LB = { at: performance.now(), on: face(fx) && !!FL, b: T.map((x) => { let x0 = 1, y0 = 1, x1 = 0, y1 = 0; for (const p of x.L) { if (p.x < x0) x0 = p.x; if (p.x > x1) x1 = p.x; if (p.y < y0) y0 = p.y; if (p.y > y1) y1 = p.y; } return [x0, y0, x1, y1, x.a]; }) };
  if (F.length && MAKEUP[fx.mk]) makeup(g, W, H, F.slice(0, 3), MAKEUP[fx.mk], A);
  if (F.length) {
    const G = glInit(W, H);
    if (G) {
      const q = G.g, n = Math.min(3, F.length), eye = new Float32Array(12), chk = new Float32Array(24), er = new Float32Array(3), cr = new Float32Array(3), fc = new Float32Array(9); let fwm = 0;
      const P = (L, i) => [L[i].x * W, L[i].y * H];
      for (let i = 0; i < n; i++) {
        const L = F[i], fw = Math.hypot(...[0, 1].map((k) => P(L, 454)[k] - P(L, 234)[k])), mid = P(L, 1); fwm = Math.max(fwm, fw);
        const ec = (ix) => ix.map((j) => P(L, j)).reduce((a, b) => [a[0] + b[0] / ix.length, a[1] + b[1] / ix.length], [0, 0]), l = ec([33, 133, 159, 145]), r = ec([362, 263, 386, 374]);
        eye.set([...l, ...r], i * 4); er[i] = Math.hypot(P(L, 33)[0] - P(L, 133)[0], P(L, 33)[1] - P(L, 133)[1]) * 1.25;
        // 갸름하게: 왼·오른쪽 볼 아래(광대 아래와 턱 사이 가운데)를 코 쪽으로 살짝 당김
        const push = fw * .025 * (fx.slim ? mul(fx, "slim") : 0) * A[i];   /* (12/16) 갸름이 너무 세다 해서 절반(기본 .025, 막대 끝 .05) */ [[132, 172], [361, 397]].forEach(([u, v], s) => { const a = P(L, u), b = P(L, v), p = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], dx = mid[0] - p[0], dy = (mid[1] - p[1]) * .15, d = Math.hypot(dx, dy) || 1; chk.set([p[0], p[1], dx / d * push, dy / d * push], (i * 2 + s) * 4); });
        cr[i] = fw * .42; const top = P(L, 10), chin = P(L, 152); fc.set([(top[0] + chin[0]) / 2, (top[1] + chin[1]) / 2, Math.hypot(chin[0] - top[0], chin[1] - top[1]) * .9], i * 3);
      }
      q.activeTexture(q.TEXTURE0); q.bindTexture(q.TEXTURE_2D, G.t0); q.texImage2D(q.TEXTURE_2D, 0, q.RGBA, q.RGBA, q.UNSIGNED_BYTE, g.canvas);
      q.activeTexture(q.TEXTURE1); q.bindTexture(q.TEXTURE_2D, G.t1); q.texImage2D(q.TEXTURE_2D, 0, q.RGBA, q.RGBA, q.UNSIGNED_BYTE, fx.skin || fx.wrinkle || fx.white ? skinMask(F.slice(0, n), W, H, !!fx.wrinkle, A) : cvs(1, 1));
      const U = G.U; q.uniform2f(U.res, W, H); q.uniform1i(U.nf, n); q.uniform4fv(U.eye, eye); q.uniform4fv(U.chk, chk); q.uniform1fv(U.er, er); q.uniform1fv(U.cr, cr);
      q.uniform1f(U.es, fx.eye ? .16 * mul(fx, "eye") : 0); q.uniform1f(U.sm, Math.min(1, Math.max(fx.wrinkle ? .95 * mul(fx, "wrinkle") : 0, fx.skin ? .8 * mul(fx, "skin") : 0))); q.uniform1f(U.rr, Math.max(1.5, fwm * Math.max(fx.wrinkle ? .016 * Math.sqrt(mul(fx, "wrinkle")) : 0, fx.skin ? .011 * Math.sqrt(mul(fx, "skin")) : 0))); q.uniform1f(U.wh, fx.white ? Math.min(1, .55 * mul(fx, "white")) : 0); q.uniform1f(U.fs, fx.small ? .06 * mul(fx, "small") : 0); q.uniform3fv(U.fc, fc); q.uniform1fv(U.fa, new Float32Array([A[0] || 0, A[1] || 0, A[2] || 0]));
      q.drawArrays(q.TRIANGLE_STRIP, 0, 4); if (q.isContextLost() || q.getError() === q.CONTEXT_LOST_WEBGL) { gl = false; return; } g.save(); g.globalAlpha = 1; g.globalCompositeOperation = "copy"; g.drawImage(G.c, 0, 0, W, H); g.restore();
    }
  }
  if (fx.glow) {   // 뽀샤시: 작게 줄여 흐린 그림을 '스크린'으로 살짝 겹침 + 아주 조금 밝게
    const w = Math.max(8, Math.round(W / 6)), h = Math.max(8, Math.round(H / 6)); if (!gw) gw = cvs(w, h); if (gw.width !== w || gw.height !== h) { gw.width = w; gw.height = h; }
    const b = gw.getContext("2d"); b.filter = "blur(3px)"; b.drawImage(g.canvas, 0, 0, w, h); b.filter = "none";
    g.save(); const gm = mul(fx, "glow"); g.globalCompositeOperation = "screen"; g.globalAlpha = Math.min(1, .2 * gm); g.imageSmoothingQuality = "high"; g.drawImage(gw, 0, 0, W, H); g.globalCompositeOperation = "soft-light"; g.globalAlpha = Math.min(1, .08 * gm); g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.restore();
  }
}
