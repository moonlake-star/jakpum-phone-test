// 노래 영상 — 한 장면 그리기. 미리보기와 저장이 같은 함수를 써서 똑같이 나옴
import { cl, ease, blackAt, TAIL, kenBurns } from "./core.mjs";
import * as FX from "./beauty.mjs";
const fl = (t, a, d) => ease((t - a) / d), TF = (w, z) => `${w} ${z}px "Gowun Batang",serif`;

/* 가사 글꼴: 맨 앞이 보컬 그래프 글꼴(기본) · 나머지 6가지는 OFL(상업적으로도 무료). [이름, 글꼴, 굵기, 크기 배율, 테두리 굵기] */
export const FONTS = { dasi: ["보컬 그래프", "JkLyr", 400, 1, .04], jua: ["주아", "Jua", 400, .92, 0], dohyeon: ["도현", "Do Hyeon", 400, .95, 0], dodum: ["고운돋움", "Gowun Dodum", 400, .86, .03], batang: ["고운바탕", "Gowun Batang", 700, .86, 0], pen: ["나눔펜", "Nanum Pen Script", 400, 1.22, .02], yeonsung: ["연성", "Yeon Sung", 400, 1, 0], gamja: ["감자꽃", "Gamja Flower", 400, 1.08, .03] };

/* V = {P 시간표, L 가사 줄, ce 제목 끝, song, sg}. layers = [{al, w, h, pan, draw(g,x,y,w,h)}] */
/* (12/16) 전체 보이기: 영상을 다 보이게 놓고 남는 곳은 같은 영상을 아주 작게 줄였다 키운 흐린 배경(블러 필터 없이 가볍게) */
let BG = null, FA = null;
function fitAll(g0, W, H, l) {   /* 겹칠 때(al<1)는 한 장으로 다 그린 뒤 한 번에 흐리게(배경이 비치거나 빨리 사라지지 않게) */
  let g = g0; if (l.al < 1) { FA ||= typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(W, H) : Object.assign(document.createElement("canvas"), { width: W, height: H }); if (FA.width !== W || FA.height !== H) { FA.width = W; FA.height = H; } g = FA.getContext("2d"); }
  const bw = 24, bh = Math.max(8, Math.round(bw * H / W)); BG ||= typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(bw, bh) : Object.assign(document.createElement("canvas"), { width: bw, height: bh }); if (BG.width !== bw || BG.height !== bh) { BG.width = bw; BG.height = bh; }
  const b = BG.getContext("2d"), s0 = Math.max(bw / l.w, bh / l.h); b.globalAlpha = 1; b.fillStyle = "#000"; b.fillRect(0, 0, bw, bh); b.imageSmoothingQuality = "low"; l.draw(b, (bw - l.w * s0) / 2, (bh - l.h * s0) / 2, l.w * s0, l.h * s0);
  g.globalAlpha = 1; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(BG, 0, 0, W, H); g.globalAlpha = .45; g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
  const s = Math.min(W / l.w, H / l.h), w = l.w * s, h = l.h * s; g.globalAlpha = 1; l.r = [(W - w) / 2, (H - h) / 2, w, h]; l.draw(g, ...l.r); g.imageSmoothingQuality = "low";
  if (g !== g0) { g0.globalAlpha = l.al; g0.drawImage(FA, 0, 0); }
}
/* 장면 하나 그리기. l.r: 화면에 놓인 자리(뷰티가 잘리기 전 원본에서 얼굴을 찾을 때 씀) */
let LC = null;
function put(g, W, H, l) {
  if (l.fit === "all") return fitAll(g, W, H, l); g.globalAlpha = l.al;
  if (l.kb) { g.imageSmoothingQuality = "high"; l.r = kenBurns(l.kb, l.w, l.h, W, H, l.pan); l.draw(g, ...l.r); g.imageSmoothingQuality = "low"; return; }
  const s = Math.max(W / l.w, H / l.h), w = l.w * s, h = l.h * s, p = l.pan || 0; l.r = [(W - w) / 2 + p * (w - W) / 2, (H - h) / 2 + p * (h - H) / 2, w, h]; l.draw(g, ...l.r);
}
export function compose(g, W, H, t, V, layers) {
  g.globalAlpha = 1; g.fillStyle = "#000"; g.fillRect(0, 0, W, H); if (!(V.P.C > 0)) return;
  const ok = layers.filter((l) => l.draw && l.w), vis = ok.slice(Math.max(0, ok.findLastIndex((l) => l.al >= 1)));   // 완전히 덮인 장면은 뺌
  const two = vis.length > 1 && V.fx && FX.face(V.fx), live = !!V.live; if (!two || live) for (const l of vis) put(g, W, H, l);
  g.globalAlpha = 1; if (two) {   /* (12/19 사용자 '맨얼굴이 나오다가 순간 짠 하고 보정') 장면이 겹칠 때: 섞은 그림에서 한쪽 얼굴만 찾으면 새 장면은 겹침이 끝나는 순간 보정이 켜짐 → 장면마다 따로 보정한 뒤 섞음 */
    if (live) FX.snap(g); const main = vis.findLast((l) => l.al >= .5) || vis[0]; LC ||= document.createElement("canvas"); if (LC.width !== W || LC.height !== H) { LC.width = W; LC.height = H; } const q = LC.getContext("2d"), fx = { ...V.fx, glow: 0 };
    g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
    for (const l of vis) { const m = { ...l, al: 1 }; q.globalAlpha = 1; q.fillStyle = "#000"; q.fillRect(0, 0, W, H); put(q, W, H, m); q.globalAlpha = 1; FX.apply(q, W, H, fx, live, { t, k: l.k, n: V.n, scan: V.scan, top: m, part: true, main: l === main }); if (!V.scan) { g.globalAlpha = l.al; g.drawImage(LC, 0, 0); g.globalAlpha = 1; } }
    if (V.scan) return; if (V.fx.glow) FX.apply(g, W, H, { glow: V.fx.glow, lv: V.fx.lv });
  } else if (V.fx) { const top = vis.length ? vis.reduce((a, l) => l.al >= a.al ? l : a) : null; FX.apply(g, W, H, V.fx, live, { t, k: top ? top.k : null, n: V.n, scan: V.scan, top }); if (V.scan) return; }   // 뷰티는 영상에만(자막·제목 전)
  const b = blackAt(V.P, t); if (b > 0) { g.globalAlpha = b; g.fillStyle = "#000"; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  if (t < V.P.C) {
    const f = V.L.find((l) => l.t > 0); if (V.ce) title(g, W, H, t - (V.cs || 0), Math.min(V.ce, V.P.C) - (V.cs || 0), V.song, V.sg, !!f && f.t - 1.3 < V.ce);
    if (!(V.ce && t >= (V.cs || 0) && t < V.ce && f && t < f.t - 1.3 && f.i === 0)) { g.save(); lyrics(g, W, H, t, V.L, cl((V.P.C - t) / .8, 0, 1), V.font); g.restore(); }
  } else thanks(g, W, H, t - V.P.C);
}

/* 가사창: 보컬 그래프(tune.js) 규칙 — 1.3초 앞 줄 바뀜 · 0.6초 떠오름 · 주황 차오름 */
let lay = null;
export let BOXA = 0; export const setBox = (v) => { BOXA = v; };   // 가사 박스 진하기(12/15 사용자: 배경 없앰, 글자 그림자로 읽힘)
export function lyrics(g, W, HH, t, LN, al0 = 1, font = "dasi", raw = false) {
  const FT = FONTS[font] || FONTS.dasi;
  if (!LN.length || al0 <= 0) return; const LEAD = 1.3, TR = .6, ES = (j) => { const a = LN[j].t - LEAD, p = LN[j - 1]; return p ? Math.min(LN[j].t - .3, Math.max(a, p.w[p.w.length - 1][0] + .8)) : a; };
  /* (12/15) 전주·간주(줄 사이 4초 넘게 빔)에는 가사를 숨김: 줄이 끝나면 천천히 사라지고, 다음 줄 1.5초 전에 천천히 나타남. 마지막 줄도 끝나면 사라짐 */
  const GAP = 4, FIN = 1.5, FD = .6, gapB = (j) => j <= 0 || LN[j].t - LN[j - 1].e > GAP;
  if (t < LN[0].t - FIN) return;
  let ci = -1, early = false, a = 1; for (let j = 0; j < LN.length; j++) if (t >= ES(j)) ci = j; else break;
  if (ci < 0) { ci = 0; early = true; }
  if (LN[ci + 1] && gapB(ci + 1) && t > LN[ci].e && !early) { if (t < LN[ci + 1].t - FIN) { a = 1 - fl(t, LN[ci].e + .3, FD); if (a <= 0) return; } else { ci++; early = true; } }
  const cur = LN[ci], nxt = LN[ci + 1]; if (!cur) return; const fresh = gapB(ci), prv = !early && !fresh && ci > 0 ? LN[ci - 1] : null;
  if (fresh) a = Math.min(a, fl(t, cur.t - FIN, FD));
  if (!nxt) { if (t > cur.e + .3 + FD) return; a = Math.min(a, 1 - fl(t, cur.e + .3, FD)); }
  if (a <= 0) return;
  if (!raw && al0 * a < 1) { if (!lay) lay = document.createElement("canvas"); if (lay.width !== W || lay.height !== HH) { lay.width = W; lay.height = HH; } const q = lay.getContext("2d"); q.clearRect(0, 0, W, HH); lyrics(q, W, HH, t, LN, 1, font, true); g.globalAlpha = al0 * a; g.drawImage(lay, 0, 0); g.globalAlpha = 1; return; }
  const u = W / 412, v = W < HH, fs = Math.max(13 * u, Math.min((v ? 33 : 27) * u, W / (v ? 12.5 : 15))), f2 = fs * .72, bh = fs + f2 + 18 * u, m = 6 * u, by = HH - bh - (v ? HH * .07 : 8 * u), y1 = by + 9 * u + fs / 2, y2 = by + bh - 7 * u - f2 / 2, cx = W / 2, ft = (z) => g.font = `${FT[2]} ${z * FT[3]}px "${FT[1]}","Gothic A1",sans-serif`;
  g.save(); g.textAlign = "left"; if (BOXA > 0) { g.fillStyle = `rgba(10,12,16,${BOXA})`; g.beginPath(); g.roundRect(m, by, W - 2 * m, bh, 12 * u); g.fill(); } if (BOXA < .5) { g.shadowColor = "rgba(0,0,0,.85)"; g.shadowBlur = 6 * u; g.shadowOffsetY = 1 * u; }   // 박스가 옅으면 글자 그림자로 읽히게
  g.beginPath(); g.rect(0, by, W, bh); g.clip(); g.textBaseline = "middle"; g.lineJoin = "round";
  const ink = (s, x, y, z) => { if (FT[4]) { g.lineWidth = Math.max(.8, z * FT[4]); g.strokeStyle = g.fillStyle; g.strokeText(s, x, y); } g.fillText(s, x, y); };
  const line = (l, y, z, al, fill) => {
    ft(z); const mw = g.measureText(l.x).width, rm = W - 4 * m; if (mw > rm) { z *= rm / mw; ft(z); } const sp = g.measureText(" ").width; let x = cx - g.measureText(l.x).width / 2; g.globalAlpha = al;
    for (const [a, w, e] of l.w) { const ww = g.measureText(w).width; g.fillStyle = "#eceff3"; ink(w, x, y, z); if (fill && t >= a) { g.save(); g.beginPath(); g.rect(x - z * .04, y - z, ww * cl((t - a) / Math.max(.08, e - a), 0, 1) + z * .06, z * 2); g.clip(); g.fillStyle = "#ffaa00"; ink(w, x, y, z); g.restore(); } x += ww + sp; } g.globalAlpha = 1;
  };
  const p = prv ? ease((t - ES(ci)) / TR) : 1;
  if (p < 1) line(prv, y1 - fs * .9 * p, fs, 1 - p, true);
  line(cur, p < 1 ? y1 + (y2 - y1) * (1 - p) : y1, f2 + (fs - f2) * p, .55 + .45 * p, !early);
  if (nxt) line(nxt, y2 + bh * .3 * (1 - p), f2, .55 * p, false);
  g.restore();
}

/* 글자를 하나씩 스며 나오게 */
function letters(g, x, y, z, w, tx, sp, alphaAt, rise) { g.font = TF(w, z); const C = [...tx.normalize("NFC")], ws = C.map((c) => g.measureText(c).width + z * sp), tw = ws.reduce((a, b) => a + b, 0) - z * sp; let X = x - tw / 2; C.forEach((c, i) => { const a = alphaAt(i, C.length); if (a > .003) { g.globalAlpha = a; g.fillText(c, X, y + rise(a)); } X += ws[i]; }); }

/* 곡 제목 화면 */
export function title(g, W, HH, t, end, so, sg, low) {
  if (t < 0 || t > end) return; const out = fl(t, end - 1.2, 1.2); let sh = 0; const v = W < HH, al = 1 - out; g.save();   // (12/18 사용자 '페이드 아웃 2배') 0.6 → 1.2초
  g.globalAlpha = fl(t, 0, .9) * al; g.fillStyle = "rgba(8,8,14,.42)"; g.fillRect(0, 0, W, HH);
  g.textBaseline = "middle"; g.textAlign = "left"; g.shadowColor = "rgba(0,0,0,.55)"; g.shadowBlur = W * .02; g.fillStyle = "#fffaf0";
  const put = (x, y, z, w, tx, sp, al0, each) => letters(g, x, y, z, w, tx, sp, (i, n) => (each ? fl(t, each + i * Math.min(.12, 1 / n), .9) : al0) * al, (a) => (1 - a / Math.max(.01, al)) * z * .28 - out * z * .12);
  const wid = (tx, z, w, sp) => { g.font = TF(w, z); return [...tx].reduce((a, c) => a + g.measureText(c).width + z * sp, 0); }, fit = (tx, z, w, sp) => { const k = wid(tx, z, w, sp); return k > W * .86 ? z * W * .86 / k : z; };
  let z = W * (v ? .125 : W === HH ? .1 : .088), L = [so[0]];
  if (wid(so[0], z, 700, .05) > W * .86) { const w = so[0].split(" "); if (w.length > 1) { let b = 1, m = 1e9; for (let i = 1; i < w.length; i++) { const d = Math.max([...w.slice(0, i).join(" ")].length, [...w.slice(i).join(" ")].length); if (d < m) { m = d; b = i; } } L = [w.slice(0, b).join(" "), w.slice(b).join(" ")]; } z = Math.min(...L.map((x) => fit(x, z, 700, .05))); }
  let u = W * (v ? .052 : .034); const bh = () => z * (1.45 + (L.length - 1) * 1.25) + u * ((so[1] ? 3 : 1.25) + (sg ? .5 : 0)), k = Math.min(1, HH * .56 / bh()); z *= k; u *= k;
  // (12/18 사용자 '제목이 2줄일때 차례로') 둘째 줄은 첫 줄 글자가 다 나온 뒤 — 뒤 순서(밑줄·가수·Cover by)도 그만큼 뒤로
  if (L.length > 1) { const n0 = [...L[0]].length; sh = (n0 - 1) * Math.min(.12, 1 / n0) + .5; }
  // (12/18 사용자 '제목 나오고 난 후 약간 텀을 두고 아래 바 이후가') 밑줄은 제목 마지막 글자가 다 나온 0.5초 뒤, 가수·Cover by는 그 뒤로 같은 간격
  const nl = [...L[L.length - 1]].length, b = .4 + sh + (nl - 1) * Math.min(.12, 1 / nl) + .9 + .5;
  t /= Math.min(1, (end - 1.2) / (b + 3.2));   // 짧은 제목 화면이면 빨리 — 사라지기 전에 모두 나오게
  const y0 = (low && !v ? HH * .64 - bh() : HH * (v ? .42 : .48) - bh() / 2) + z / 2; L.forEach((x, i) => put(W / 2, y0 + i * z * 1.25, z, 700, x, .05, 1, .4 + (i ? sh : 0)));
  let y = y0 + (L.length - 1) * z * 1.25 + z * .95; const lw = W * .17 * fl(t, b, .9); g.globalAlpha = .85 * al; g.fillRect(W / 2 - lw, y, lw * 2, Math.max(1, W * .002));
  y += u * 1.25; if (so[1]) { put(W / 2, y, fit(so[1], u * 1.12, 400, .08), 400, so[1], .08, fl(t, b + .4, .8)); y += u * 1.75; }
  if (sg) { const c = `Cover by ‘${sg}’`; put(W / 2, y, fit(c, u, 400, .04), 400, c, .04, fl(t, b + 2.2, 1)); }   // (12/17) Cover by는 가수 이름보다 한참 뒤에
  g.restore();
}

/* 끝 인사: 검은 화면 7초 동안 따뜻한 빛과 함께 한 글자씩 스며 나왔다 사라짐 */
export function thanks(g, W, HH, t) {
  const v = W < HH, out = fl(t, TAIL - 1.9, 1.4), z = W * (v ? .105 : .062), y = HH * .49; g.save();
  const a = fl(t, .4, 2.4) * (1 - out), R = W * (v ? .62 : .36), q = g.createRadialGradient(W / 2, y, 0, W / 2, y, R); q.addColorStop(0, "rgba(255,196,120,.17)"); q.addColorStop(.5, "rgba(255,170,96,.06)"); q.addColorStop(1, "rgba(255,160,90,0)"); g.globalAlpha = a; g.fillStyle = q; g.fillRect(0, 0, W, HH);
  g.textBaseline = "middle"; g.textAlign = "left"; g.fillStyle = "#fff4e2"; g.shadowColor = "rgba(255,190,120,.55)"; g.shadowBlur = W * .022;
  letters(g, W / 2, y, z, 400, "감사합니다", .16 + .05 * cl(t / TAIL, 0, 1), (i) => fl(t, .7 + i * .26, 1.3) * (1 - out), (a) => (1 - a) * z * (out > 0 ? -.12 : .22));
  const lw = W * (v ? .13 : .07) * fl(t, 2.2, 1.4); g.shadowBlur = 0; g.globalAlpha = .55 * (1 - out); g.fillRect(W / 2 - lw, y + z * 1.15, lw * 2, Math.max(1, W * .0015)); g.restore();
}
/* 그리기 전에 글꼴을 불러 둠(없는 글자는 나중에 바뀌어 보이지 않게) */
export const loadFonts = (txt, ly = "가", font = "dasi") => Promise.all([document.fonts.load('400 40px "Gowun Batang"', txt + "감사합니다Cover by ‘’"), document.fonts.load('700 40px "Gowun Batang"', txt + "가"), document.fonts.load(`${(FONTS[font] || FONTS.dasi)[2]} 40px "${(FONTS[font] || FONTS.dasi)[1]}"`, ly || "가")]).catch(() => {});
