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
export const any = (fx) => !!fx && !!(fx.glow || face(fx));
export const presetOf = (fx) => { const k = ["glow", "skin", "wrinkle", "white", "slim", "small", "eye", "mk"]; for (const [id, [, v]] of Object.entries(PRESET)) if (k.every((x) => (fx?.[x] || 0) == (v[x] || 0))) return id; return ""; };

let FL = null, loading = null, broken = false, ts = 0;
export const state = () => broken ? "fail" : FL ? "ok" : loading ? "load" : "";
/* 얼굴 찾기 준비(한 번만). 실패하면 얼굴 보정 없이 뽀샤시만 */
export function ready() {
  if (FL || broken) return Promise.resolve(!!FL);
  return loading ||= (async () => {
    try {
      const V = await import(`${CDN}/vision_bundle.mjs`), fs = await V.FilesetResolver.forVisionTasks(`${CDN}/wasm`);
      const mk = (d) => V.FaceLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: MODEL, delegate: d }, runningMode: "VIDEO", numFaces: 3, minFaceDetectionConfidence: .4, minTrackingConfidence: .4 });
      try { FL = await mk("GPU"); } catch { FL = await mk("CPU"); }
      return true;
    } catch (e) { console.error(e); broken = true; return false; } finally { loading = null; }
  })();
}

const cvs = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
let dc = null, mk = null, gl = null, last = { at: 0, f: [], n: 0 };
/* 얼굴 점 찾기: 작은 그림으로(빠르게). live(미리보기)면 0.08초 안에는 지난 결과를 다시 씀 */
function find(src, W, H, live) {
  const now = performance.now(); if (live ? now - last.at < Math.max(80, (last.ms || 0) * 4) : ++last.n % 2 === 0 && last.f.length) return last.f;   // 저장 때는 두 장면에 한 번(얼굴은 1/30초에 거의 안 움직임)
  const s = Math.min(1, 480 / Math.max(W, H)), w = Math.max(16, Math.round(W * s)), h = Math.max(16, Math.round(H * s));
  if (!dc) dc = cvs(w, h); if (dc.width !== w || dc.height !== h) { dc.width = w; dc.height = h; }
  dc.getContext("2d").drawImage(src, 0, 0, w, h); ts = Math.max(ts + 1, Math.round(now));
  let f = []; try { f = FL.detectForVideo(dc, ts).faceLandmarks || []; } catch { f = []; }
  last = { at: now, f, n: last.n || 0, ms: performance.now() - now }; return f;   // 느린 폰이면 미리보기에서 덜 자주 찾음
}

/* 피부 자리(얼굴 윤곽 - 눈·눈썹·입) 흐린 가장자리 그림 */
function skinMask(F, W, H, wr) {
  const s = .25, w = Math.max(8, Math.round(W * s)), h = Math.max(8, Math.round(H * s));
  if (!mk) mk = [cvs(w, h), cvs(w, h)]; for (const c of mk) if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const a = mk[0].getContext("2d"); a.clearRect(0, 0, w, h);
  const poly = (L, ix, grow = 1) => { let cx = 0, cy = 0; for (const i of ix) { cx += L[i].x; cy += L[i].y; } cx /= ix.length; cy /= ix.length; a.beginPath(); ix.forEach((i, k) => { const x = (cx + (L[i].x - cx) * grow) * w, y = (cy + (L[i].y - cy) * grow) * h; k ? a.lineTo(x, y) : a.moveTo(x, y); }); a.closePath(); a.fill(); };
  for (const L of F) {
    const fw = Math.hypot((L[454].x - L[234].x) * w, (L[454].y - L[234].y) * h);
    a.globalCompositeOperation = "source-over"; a.fillStyle = "#fff"; poly(L, OVAL, .86);
    a.globalCompositeOperation = "destination-out"; HOLES.forEach((ix, k) => poly(L, ix, k < 2 ? (wr ? 1.25 : 1.6) : k < 4 ? 1.3 : 1.15));
    a.globalCompositeOperation = "source-over"; mk.fw = fw;
  }
  const b = mk[1].getContext("2d"); b.clearRect(0, 0, w, h); b.filter = `blur(${Math.max(1, (mk.fw || w * .2) * .07).toFixed(1)}px)`; b.drawImage(mk[0], 0, 0); b.filter = "none";
  return mk[1];
}

const VS = "attribute vec2 p;varying vec2 uv;void main(){uv=vec2((p.x+1.)*.5,(1.-p.y)*.5);gl_Position=vec4(p,0.,1.);}";
const FS = `precision highp float;varying vec2 uv;uniform sampler2D img,msk;uniform vec2 res;uniform int nf;uniform vec4 eye[3],chk[6];uniform float er[3],cr[3],es,sm,rr,wh,fs;uniform vec3 fc[3];
float skin(vec3 c){float cb=.5-.1687*c.r-.3313*c.g+.5*c.b,cr=.5+.5*c.r-.4187*c.g-.0813*c.b;return (1.-smoothstep(0.,.06,max(.29-cb,cb-.51)))*(1.-smoothstep(0.,.05,max(.51-cr,cr-.69)));}
vec2 warp(vec2 p){for(int i=0;i<3;i++){if(i>=nf)break;
 {vec2 c=fc[i].xy;float R=fc[i].z;float d=distance(p,c);if(d<R){float x=d/R;p=c+(p-c)*(1.+fs*(1.-x*x));}}
 for(int k=0;k<2;k++){vec2 c=k==0?eye[i].xy:eye[i].zw;float R=er[i];float d=distance(p,c);if(d<R){float x=d/R;p=c+(p-c)*(1.-es*(1.-x*x));}}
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
      const U = (n) => g.getUniformLocation(pr, n); gl = { c, g, t0: tx(), t1: tx(), U: Object.fromEntries(["img", "msk", "res", "nf", "eye", "chk", "er", "cr", "es", "sm", "rr", "wh", "fs", "fc"].map((n) => [n, U(n)])) };
      g.uniform1i(gl.U.img, 0); g.uniform1i(gl.U.msk, 1);
    } catch (e) { console.error(e); gl = false; return null; }
  }
  gl.c.width = W; gl.c.height = H; gl.W = W; gl.H = H; gl.g.viewport(0, 0, W, H); return gl;
}

let gw = null, mu = null;
/* 메이크업: 입술(안쪽 입은 빼고)·볼에 색을 부드럽게. 얼굴 보정 전에 그려 피부 보정과 자연스럽게 섞임 */
function makeup(g, W, H, F, [, lip, blush]) {
  if (!mu) mu = cvs(W, H); if (mu.width !== W || mu.height !== H) { mu.width = W; mu.height = H; } const a = mu.getContext("2d"); a.clearRect(0, 0, W, H);
  for (const L of F) {
    const P = (i) => [L[i].x * W, L[i].y * H], fw = Math.hypot(P(454)[0] - P(234)[0], P(454)[1] - P(234)[1]);
    a.save(); a.filter = `blur(${Math.max(1, fw * .01).toFixed(1)}px)`; a.fillStyle = lip; a.beginPath(); LIPO.forEach((i, k) => k ? a.lineTo(...P(i)) : a.moveTo(...P(i))); a.closePath(); LIPI.forEach((i, k) => k ? a.lineTo(...P(i)) : a.moveTo(...P(i))); a.closePath(); a.fill("evenodd"); a.restore();
    for (const j of [205, 425]) { const [x, y] = P(j), r = fw * .16, gr = a.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, blush + "b3"); gr.addColorStop(1, blush + "00"); a.fillStyle = gr; a.fillRect(x - r, y - r, r * 2, r * 2); }
  }
  g.save(); g.globalCompositeOperation = "soft-light"; g.globalAlpha = .6; g.drawImage(mu, 0, 0); g.globalCompositeOperation = "multiply"; g.globalAlpha = .05; g.drawImage(mu, 0, 0); g.restore();
}
/* 그린 그림(g) 위에 뷰티를 입힘. 자막보다 먼저 부름. live = 미리보기 */
export function apply(g, W, H, fx, live = false) {
  if (!any(fx)) return;
  if (face(fx) && !FL && !broken) ready();
  const F = face(fx) && FL ? find(g.canvas, W, H, live) : [];
  if (F.length && MAKEUP[fx.mk]) makeup(g, W, H, F.slice(0, 3), MAKEUP[fx.mk]);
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
        const push = fw * .05 * (fx.slim ? 1 : 0); [[132, 172], [361, 397]].forEach(([u, v], s) => { const a = P(L, u), b = P(L, v), p = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], dx = mid[0] - p[0], dy = (mid[1] - p[1]) * .15, d = Math.hypot(dx, dy) || 1; chk.set([p[0], p[1], dx / d * push, dy / d * push], (i * 2 + s) * 4); });
        cr[i] = fw * .42; const top = P(L, 10), chin = P(L, 152); fc.set([(top[0] + chin[0]) / 2, (top[1] + chin[1]) / 2, Math.hypot(chin[0] - top[0], chin[1] - top[1]) * .9], i * 3);
      }
      q.activeTexture(q.TEXTURE0); q.bindTexture(q.TEXTURE_2D, G.t0); q.texImage2D(q.TEXTURE_2D, 0, q.RGBA, q.RGBA, q.UNSIGNED_BYTE, g.canvas);
      q.activeTexture(q.TEXTURE1); q.bindTexture(q.TEXTURE_2D, G.t1); q.texImage2D(q.TEXTURE_2D, 0, q.RGBA, q.RGBA, q.UNSIGNED_BYTE, fx.skin || fx.wrinkle || fx.white ? skinMask(F.slice(0, n), W, H, !!fx.wrinkle) : cvs(1, 1));
      const U = G.U; q.uniform2f(U.res, W, H); q.uniform1i(U.nf, n); q.uniform4fv(U.eye, eye); q.uniform4fv(U.chk, chk); q.uniform1fv(U.er, er); q.uniform1fv(U.cr, cr);
      q.uniform1f(U.es, fx.eye ? .16 : 0); q.uniform1f(U.sm, fx.wrinkle ? .95 : fx.skin ? .8 : 0); q.uniform1f(U.rr, Math.max(1.5, fwm * (fx.wrinkle ? .016 : .011))); q.uniform1f(U.wh, fx.white ? .55 : 0); q.uniform1f(U.fs, fx.small ? .06 : 0); q.uniform3fv(U.fc, fc);
      q.drawArrays(q.TRIANGLE_STRIP, 0, 4); if (q.isContextLost() || q.getError() === q.CONTEXT_LOST_WEBGL) { gl = false; return; } g.save(); g.globalAlpha = 1; g.globalCompositeOperation = "copy"; g.drawImage(G.c, 0, 0, W, H); g.restore();
    }
  }
  if (fx.glow) {   // 뽀샤시: 작게 줄여 흐린 그림을 '스크린'으로 살짝 겹침 + 아주 조금 밝게
    const w = Math.max(8, Math.round(W / 6)), h = Math.max(8, Math.round(H / 6)); if (!gw) gw = cvs(w, h); if (gw.width !== w || gw.height !== h) { gw.width = w; gw.height = h; }
    const b = gw.getContext("2d"); b.filter = "blur(3px)"; b.drawImage(g.canvas, 0, 0, w, h); b.filter = "none";
    g.save(); g.globalCompositeOperation = "screen"; g.globalAlpha = .2; g.imageSmoothingQuality = "high"; g.drawImage(gw, 0, 0, W, H); g.globalCompositeOperation = "soft-light"; g.globalAlpha = .08; g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.restore();
  }
}
