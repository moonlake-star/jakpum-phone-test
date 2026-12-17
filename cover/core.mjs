// 노래 영상 — 화면 없이 시험할 수 있는 계산: 시간표·가사·mp3 정보·리미터
export const XF = 2, TAIL = 7, FADE = 3, MIN = 1, PIC = 8, PICMAX = 600;   // PIC: 사진 기본 8초(12/17 사용자 '사진 기본 8초', 다음 것과 겹치는 시간은 따로 더해져 8초마다 넘어감)
export const cl = (v, a, b) => Math.max(a, Math.min(b, v));
/* 자동 맞춤에 걸리는 시간(초): 노래를 보내고 윈드 서버가 듣는 시간(4분짜리 75~100초 실측) × 이 폰에서 지난번들에 실제로 걸린 비율 */
export const fitEst = (dur, past = []) => { const a = past.filter((v) => v > 0), k = a.length ? a.reduce((x, y) => x + y, 0) / a.length : 1; return Math.round((40 + dur * .25) * cl(k, .4, 5) / 5) * 5; };
export const minSec = (s) => { s = Math.max(0, Math.round(s)); const m = Math.floor(s / 60), r = s % 60; return (m ? m + "분" : "") + (m && r ? " " : "") + (r || !m ? r + "초" : ""); };
/* 가사 글을 고쳤을 때: 같은 자리 줄은 시각을 그대로(글이 바뀌면 낱말 시각만 버림), 더한 줄은 앞 줄 4초 뒤부터 이어 붙임 */
/* 가사 글 고치기: 같은 줄은 시각 그대로, 글자만 고친 줄도 그 자리, 새로 더한 줄은 앞뒤 줄 사이에 두고 '확인 필요'(다섯째 칸 1) */
/* (12/17) 줄 글을 고쳐도 바뀌지 않은 낱말은 노래에 맞춘 시각 그대로, 새 낱말만 앞뒤 낱말 사이에 음절 수만큼 끼움.
   고친 줄은 '확인 필요'(5번째 칸)로 두어 노래에 다시 맞출 때 이 줄만 새 시각을 받음 */
const wk = (w) => String(w).toLowerCase().replace(/[^0-9a-z\uac00-\ud7a3\u3040-\u30ff\u4e00-\u9fff]/g, "");
export function keepWords(o, x, lo = 0) { const pn = o[5] || "", r = keepW(o, x, lo); if (pn.includes("s") && Array.isArray(r[2])) { r[2][0] = o[0]; for (let j = 1; j < r[2].length; j++) r[2][j] = Math.max(r[2][j], r[2][j - 1]); } if (pn.includes("s")) r[0] = o[0]; if (pn.includes("e") && o[3]) r[3] = o[3]; return pn ? [...r, pn] : r; }   /* 손으로 정한 시작·끝(6번째 칸 "s"·"e")은 그대로 */
function keepW(o, x, lo) {
  const ow = String(o[1]).split(" "), nw = String(x).split(" "), ws = Array.isArray(o[2]) && o[2].length === ow.length && o[2].every((v) => typeof v === "number" && isFinite(v)) ? o[2] : null;
  if (!ws) return [o[0], x, 0, 0, 1];
  const n = ow.length, m = nw.length, D = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0)), t = new Array(m).fill(NaN);
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) D[i][j] = wk(ow[i]) && wk(ow[i]) === wk(nw[j]) ? D[i + 1][j + 1] + 1 : Math.max(D[i + 1][j], D[i][j + 1]);
  for (let i = 0, j = 0; i < n && j < m;) { if (wk(ow[i]) && wk(ow[i]) === wk(nw[j])) { t[j++] = ws[i++]; } else if (D[i + 1][j] >= D[i][j + 1]) i++; else j++; }
  if (t.every((v) => !isFinite(v))) return [o[0], x, 0, 0, 1];
  const sy = nw.map((w) => Math.max(1, sylOf(w))), rs = ws.slice(1).map((v, k) => (v - ws[k]) / Math.max(1, sylOf(ow[k]))).filter((v) => v > .05).sort((a, b) => a - b), rate = rs.length ? cl(rs[rs.length >> 1], .15, 1.2) : .4;
  if (!isFinite(t[0])) { const k = t.findIndex(isFinite), need = sy.slice(0, k).reduce((a, b) => a + b, 0) * rate * .6; t[0] = Math.max(lo, Math.min(o[0], t[k] - need)); }   // 앞에 새 낱말: 줄 시작(모자라면 조금 앞)부터
  for (let a = 0; a < m;) {
    let b = a + 1; while (b < m && !isFinite(t[b])) b++; if (b === a + 1) { a = b; continue; }
    const tot = sy.slice(a, b).reduce((x, y) => x + y, 0); let c = 0;
    for (let j = a + 1; j < b; j++) { c += sy[j - 1]; t[j] = b < m ? t[a] + (t[b] - t[a]) * c / tot : t[a] + c * rate; }
    a = b;
  }
  const e = o[3] && o[3] > t[m - 1] + .1 ? o[3] : 0; for (let j = 1; j < m; j++) t[j] = Math.max(t[j], t[j - 1]);
  return [t[0], x, t.map((v) => Math.round(v * 100) / 100), e, 1];
}
/* (12/17) 노래에 다시 맞춘 결과에서 '확인 필요' 줄만 새 시각을 받음(다른 줄은 손으로 맞춘 그대로). 글이 같은 줄끼리 순서대로 짝지음 · 앞뒤 줄 사이에 들어갈 때만 */
export function mergeFit(cur, got) {
  const a = cur.map((l) => wk(l[1])), b = got.map((l) => wk(l[1])), n = a.length, m = b.length, D = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0)); let k = 0;
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) D[i][j] = a[i] && a[i] === b[j] ? D[i + 1][j + 1] + 1 : Math.max(D[i + 1][j], D[i][j + 1]);
  for (let i = 0, j = 0; i < n && j < m;) {
    if (a[i] && a[i] === b[j]) { const l = cur[i], g = got[j], lo = i ? cur[i - 1][0] : -1, hi = i + 1 < n ? cur[i + 1][0] : Infinity;
      if (l[4] && !g[4] && isFinite(g[0]) && ((l[5] || "").includes("s") || g[0] > lo + .1) && g[0] < hi - .1) { const ok = Array.isArray(g[2]) && g[2].length === String(l[1]).split(" ").length; cur[i] = pinFit(l, g, ok, hi); k++; }
      i++; j++; } else if (D[i + 1][j] >= D[i][j + 1]) i++; else j++;
  }
  return k;
}
/* 다시 맞춘 결과를 넣되 손으로 정한 시작·끝은 그대로: 낱말은 그 안으로 */
function pinFit(l, g, ok, hi) {
  const pn = l[5] || "", pe = pn.includes("e") && l[3], a = pn.includes("s") || (pe && g[0] > l[3] - .3) ? l[0] : g[0], e = pe ? l[3] : ok && g[3] ? Math.min(g[3], hi) : 0;
  let w = ok ? g[2].slice() : null; if (w) { w[0] = a; for (let j = 1; j < w.length; j++) w[j] = Math.max(w[j], w[j - 1] + .05); if (e) for (let j = w.length - 1; j > 0; j--) w[j] = Math.min(w[j], (j + 1 < w.length ? w[j + 1] : e) - .05); if (w.some((v, j) => j && v <= w[j - 1]) || w[0] >= (e || 1e9)) w = null; }
  return pn ? [a, l[1], w, e, 0, pn] : [a, l[1], w, e];
}
/* (12/17 가사 화면) 시작만 옮김 — 끝은 그대로(e = 지금 보이는 실제 끝). 시작보다 앞에 있던 낱말만 새 시작~다음 낱말 사이에 음절 수로 다시 놓고, 뒤 낱말은 그대로 */
export function startAt(l, a, e) {
  const w = String(l[1]).split(" "), ws = Array.isArray(l[2]) && l[2].length === w.length ? l[2].slice() : null, sy = w.map((x) => Math.max(1, sylOf(x)));
  if (ws) { let j = ws.findIndex((v) => v > a + .15); if (j < 0) j = ws.length; if (!j) j = 1;   /* 첫 낱말은 언제나 새 시작부터(‘아~’를 앞에 더하고 당긴 경우) */ const b = j < ws.length ? ws[j] : e, tot = sy.slice(0, j).reduce((x, y) => x + y, 0) || 1; let c = 0; for (let k = 0; k < j; k++) { ws[k] = a + (b - a) * c / tot; c += sy[k]; } }
  const pn = l[5] || "";
  return [a, l[1], ws ? ws.map((v) => Math.round(v * 100) / 100) : null, Math.round(e * 100) / 100, l[4] ? 1 : 0, pn.includes("s") ? pn : pn + "s"];
}
/* 끝만 옮김 — 시작은 그대로. 끝 0.3초 안쪽을 넘는 낱말만 앞 낱말~끝 사이로 */
export function endAt(l, e) {
  const w = String(l[1]).split(" "), ws = Array.isArray(l[2]) && l[2].length === w.length ? l[2].slice() : null;
  if (ws) { const sy = w.map((x) => Math.max(1, sylOf(x))); let j = ws.findIndex((v) => v > e - .3); if (j === 0) j = 1; if (j > 0 && j < ws.length) { const a = ws[j - 1], tot = sy.slice(j - 1).reduce((x, y) => x + y, 0) || 1; let c = sy[j - 1]; for (let k = j; k < ws.length; k++) { ws[k] = a + (e - .2 - a) * c / tot; c += sy[k]; } } }
  const pn = l[5] || "";
  return [l[0], l[1], ws ? ws.map((v) => Math.round(v * 100) / 100) : null, Math.round(e * 100) / 100, l[4] ? 1 : 0, pn.includes("e") ? pn : pn + "e"];
}
export function editLines(old, texts, end = 0) {
  const n = old.length, m = texts.length, D = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) D[i][j] = old[i][1] === texts[j] ? D[i + 1][j + 1] + 1 : Math.max(D[i + 1][j], D[i][j + 1]);
  const out = []; let i = 0, j = 0, gi = [], gj = [];
  const flush = () => { gj.forEach((x, k) => { const o = gi[k]; out.push(o && isFinite(o[0]) ? keepWords(o, x, out.length && isFinite(out[out.length - 1][0]) ? out[out.length - 1][0] + .1 : 0) : [NaN, x, 0, 0, 1]); }); gi = []; gj = []; };
  while (i < n || j < m) {
    if (i < n && j < m && old[i][1] === texts[j]) { flush(); out.push(old[i]); i++; j++; } else if (j >= m || (i < n && D[i + 1][j] >= D[i][j + 1])) gi.push(old[i++]); else gj.push(texts[j++]);
  }
  flush(); return fillGaps(out);
}
/* 시간이 없는(NaN) 줄을 앞뒤 줄 사이에 고르게 채움. 맨 앞·맨 끝은 줄 간격 g초씩(lo~hi 안에서) */
export function fillGaps(out, g = 4, lo = 0, hi = Infinity) {
  for (let k = 0; k < out.length; k++) if (!isFinite(out[k][0])) {
    let e = k; while (e < out.length && !isFinite(out[e][0])) e++; const a = k ? out[k - 1][0] : null, b = e < out.length ? out[e][0] : null, c = e - k;
    for (let q = 0; q < c; q++) out[k + q][0] = a === null ? (b === null ? lo + g * q : b - g * c >= lo || b <= lo ? Math.max(0, b - g * (c - q)) : lo + (b - lo) * q / c)
      : b === null ? (a + g * c < hi || a >= hi ? a + g * (q + 1) : a + (hi - a) * (q + 1) / (c + 1)) : a + (b - a) * (q + 1) / (c + 1);
    k = e - 1;
  }
  return out;
}
/* (12/15) 서버가 노래에서 확인 못 한 줄(miss: [이 줄 앞에 올 맞춘 줄 번호, 글])도 순서대로 앞뒤 줄 사이에 노란 '확인 필요' 줄로 깔아 둠 → 막대만 끌어 맞추면 됨 */
export function fillMiss(lines, miss, lo = 0, hi = Infinity) {
  const ms = (miss || []).filter((x) => Array.isArray(x) && x[1]); if (!ms.length) return lines;
  const out = [], put = (k) => ms.filter((x) => (+x[0] || 0) === k || (k === lines.length && +x[0] > k)).forEach((x) => out.push([NaN, String(x[1]), 0, 0, 1]));
  lines.forEach((l, k) => { put(k); out.push(l); }); put(lines.length);
  const d = lines.slice(1).map((l, k) => l[0] - lines[k][0]).filter((x) => x > 0).sort((a, b) => a - b), g = d.length ? Math.min(10, Math.max(2, d[d.length >> 1])) : 4;
  return fillGaps(out, g, lo, hi);
}
export const ease = (x) => .5 - .5 * Math.cos(Math.PI * cl(x, 0, 1));

/* 시간표. 영상끼리 2초(짧으면 길이의 절반) 겹침 · 내용 끝 C = 영상과 노래 중 먼저 끝나는 곳 · 그 뒤 검은 화면 7초 */
export function plan(S) {
  const G = [];
  S.clips.forEach((c, i) => {
    const p = S.clips[i - 1], g = G[G.length - 1];
    if (p && p.m === c.m && Math.abs(p.b - c.a) < .05) { g.q.push([c, i]); g.n += c.b - c.a; } else G.push({ q: [[c, i]], n: c.b - c.a, img: !!c.img });
  });
  /* 사진은 정한 길이만큼 보여 준 뒤에 다음 것과 겹침: 겹치는 만큼 뒤로 늘림 */
  G.forEach((g, k) => { const p = G[k - 1]; g.x = p ? Math.min(XF, g.img ? g.n : g.n / 4, p.img ? XF : p.n / 4) : 0; });   // (12/16) 짧은 영상이 앞뒤 겹침에 통째로 묻히지 않게: 겹침은 영상 길이의 1/4까지(가운데 절반은 그대로 보임)
  const o = []; let e = 0;
  G.forEach((g, k) => {
    const x = g.x, more = g.img && G[k + 1] ? G[k + 1].x : 0; let t = e - x; const gs = t, ge = t + g.n + more;
    g.q.forEach(([c, i], m) => { const len = c.b - c.a + more; o.push({ c, i, s: t, e: t + len, len, x: m ? 0 : x, gs, gx: x, ge, ox: 0 }); t += len; }); e = t;
  });
  o.forEach((q, j) => { const n = o.slice(j + 1).find((r) => r.gs > q.gs); q.nx = n ? n.gx : 0; });   // 뒤 영상과 겹치는 길이
  o.vend = e; o.mend = S.mus ? Math.max(0, mEnd(S.mus) - S.mus.from) : Infinity;
  o.C = Math.min(e, o.mend); o.end = o.C > 0 ? o.C + TAIL : 0; o.fade = Math.max(.01, Math.min(FADE, o.C / 2)); return o;
}
/* t초에 보이는 영상(아래→위)과 진하기 */
/* (12/15) 영상이 노래보다 짧을 때 뒤로 늘린 만큼은 '고른 시작 ~ 영상 끝(lp)'을 되풀이 */
export const srcT = (c, x) => { const a0 = c.la ?? c.a; return c.lp && x >= c.lp && c.lp - a0 > .1 ? a0 + (x - a0) % (c.lp - a0) : x; };   /* la: 나누기 전 처음 고른 시작(나눠도 되풀이 구간이 그대로) */
export const layersAt = (P, t) => t >= P.C ? [] : P.filter((q) => t >= q.s && t < q.e).map((q) => ({ q, al: q.gx ? cl((t - q.gs) / q.gx, 0, 1) : 1, t: srcT(q.c, q.c.a + t - q.s) }));
/* 사진은 켄 번스: 천천히 다가가거나 물러나며 옆으로 흐름. 사진마다 네 가지를 번갈아 씀. 돌려주는 값은 그릴 자리 [x, y, w, h](화면을 늘 꽉 채움) */
export const kbOf = (q, t) => q.c.img ? [q.c.kb || 0, cl((t - q.s) / q.len, 0, 1), Math.min(.14, q.len * .03)] : null;
export function kenBurns([n, p, amt], w, h, W, H, pan = 0) {
  const k = n % 4, [dx, dy] = [[1, -1], [-1, 1], [-1, -1], [1, 1]][k], z = 1.02 + amt * (k % 2 ? 1 - p : p), s = Math.max(W / w, H / h), go = (p - .5) * 1.4;
  const ax = (F, f, d) => { const full = f * s * z, sl = (full - F) / 2, s0 = (f * s - F) / 2; return [(F - full) / 2 + cl(pan * s0 + d * go * (Math.min(sl - s0, F * .08) + Math.min(s0 * .25, F * .1)), -sl, sl), full]; };
  const [x, ww] = ax(W, w, dx), [y, hh] = ax(H, h, dy); return [x, y, ww, hh];
}
/* 노래 끝에 딱 맞는 사진 한 장의 길이(모든 사진을 같은 길이로) */
export function picFit(S) {
  const end = (n) => plan({ ...S, clips: S.clips.map((c) => c.img ? { ...c, a: 0, b: n } : c) }).vend, goal = mEnd(S.mus) - S.mus.from; let a = MIN / 2, b = PICMAX;
  if (end(a) >= goal) return a; if (end(b) <= goal) return b; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (end(m) < goal) a = m; else b = m; } return Math.ceil(b * 100) / 100;
}
/* 영상 소리 크기: 겹치는 동안 교차(크기 합이 일정하게 들리도록 제곱근) · 화면이 어두워질 때 같이 작아짐 */
/* (12/16) 음악 끝 자르기(to)·소리(v 0~100, 기본 100)·서서히 커지기(fi)/작아지기(fo, 기본 3초). t는 영상 시각 */
export const mEnd = (m) => Math.min(m.dur, m.to ?? m.dur);
export function musGain(S, P, t) { const m = S.mus; if (!m) return 0; const E = Math.min(P.end || Infinity, P.mend), fi = Math.min(m.fi ?? 0, E / 3), fo = Math.min(m.fo ?? 3, E / 3); let g = (m.v ?? 100) / 100; if (fi > 0) g *= cl(t / fi, 0, 1); if (fo > 0) g *= cl((E - t) / fo, 0, 1); return t >= E ? 0 : g; }
export function clipGain(P, q, t, snd) {
  if (!snd.on || t < q.s || t >= q.e || t >= P.C) return 0;
  const i = q.gx ? cl((t - q.gs) / q.gx, 0, 1) : 1, o = q.nx ? cl((q.ge - t) / q.nx, 0, 1) : 1;
  return Math.pow(10, snd.db / 20) * Math.sqrt(i * o) * cl(t / P.fade, 0, 1) * cl((P.C - t) / P.fade, 0, 1);
}
/* 검은 화면 진하기: 맨 앞 3초 밝아짐 · 맨 끝 3초 어두워짐(노래 소리는 줄이지 않음) */
export const blackAt = (P, t) => t >= P.C ? 1 : 1 - Math.min(ease(t / P.fade), ease((P.C - t) / P.fade));

/* 가사 한 줄 = [시작, 글, 낱말 시작들, 끝] (뒤 둘은 노래에 맞춘 것만). 줄 시작만 있으면 줄 안 차오름은 글자 수에 비례해 나눔 */
/* (12/15) 부르는 데 걸리는 소리 수: 한글은 글자마다, 영어·프랑스어 등은 모음 덩어리(음절)마다. 전에는 로마자도 글자마다 세어 자막이 너무 느렸음(26글자 줄 → 7.6초) */
export const sylOf = (x) => { let n = 0; for (const w of String(x).split(/\s+/)) { if (!w) continue; const h = (w.match(/[\uac00-\ud7a3]/g) || []).length, o = w.replace(/[\uac00-\ud7a3]/g, ""), v = (o.toLowerCase().match(/[aeiouyàáâãäåèéêëìíîïòóôõöùúûüýÿœæ]+/g) || []).length, c = o.replace(/[^\p{L}\p{N}]/gu, "").length; n += h + (c ? Math.max(1, v || Math.ceil(c / 2)) : 0); } return n || 1; };
/* (12/17) 긴 줄 안에 노래가 충분히 쉬는 곳이 있으면 거기서 두 줄로 나눔(노래에 맞춘 낱말 시각으로 판단).
   쉬는 길이 = 다음 낱말 시작 - 이 낱말 시작 - (이 낱말 음절 수 × 이 줄의 보통 음절 길이). 0.8초 넘게 쉬고, 나눈 양쪽이 낱말 2개·5음절 이상일 때만 */
export function splitLong(lines, gap = .8, minCh = 12) {
  const out = [], go = (l) => {
    const w = String(l[1]).split(" "), ws = l[2], n = w.length, sy = w.map((x) => Math.max(1, sylOf(x)));
    if (l[5] || !Array.isArray(ws) || ws.length !== n || n < 4 || String(l[1]).replace(/\s/g, "").length < minCh || !ws.every((v, i) => typeof v === "number" && isFinite(v) && (!i || v >= ws[i - 1]))) return out.push(l);
    const r = []; for (let k = 1; k < n; k++) r.push((ws[k] - ws[k - 1]) / sy[k - 1]); const o = [...r].sort((x, y) => x - y), m = o.length >> 1, b = o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2;
    let bk = 0, bg = gap; for (let k = 2; k <= n - 2; k++) { const g = ws[k] - ws[k - 1] - sy[k - 1] * b, L = sy.slice(0, k).reduce((x, y) => x + y, 0), R = sy.slice(k).reduce((x, y) => x + y, 0); if (g >= bg && L >= 5 && R >= 5) { bg = g; bk = k; } }
    if (!bk) return out.push(l);
    const e = Math.round((ws[bk] - .1) * 100) / 100;   /* 앞줄은 다음 줄 직전까지 보임(끝음을 길게 끌어도 자막이 먼저 사라지지 않게) */
    go([l[0], w.slice(0, bk).join(" "), ws.slice(0, bk), e, ...(l[4] ? [l[4]] : [])]); go([ws[bk], w.slice(bk).join(" "), ws.slice(bk), l[3] || 0, ...(l[4] ? [l[4]] : [])]);
  }; lines.forEach(go); return out;
}
export function lyricLines(S) {
  if (!S.ly) return [];
  const f = S.mus ? S.mus.from : 0, L = S.ly.lines.map((l, i) => ({ i, t: l[0] - f, x: l[1], ws: l[2] && l[2].length === l[1].split(" ").length ? l[2].map((v) => v - f) : null, z: l[3] ? l[3] - f : 0, q: !!l[4] }));
  /* (12/17) 이 곡의 실제 부르는 빠르기(음절당 초): 노래에 맞춘 줄들의 중앙값. 시각 없는 줄(확인 필요 등)도 이 빠르기로 자막이 지나감 */
  const rs = L.filter((l) => l.ws && l.ws.length > 1).map((l) => { const w = l.x.split(" "), n = w.slice(0, -1).reduce((a, x) => a + Math.max(1, sylOf(x)), 0); return (l.ws.at(-1) - l.ws[0]) / n; }).filter((v) => v > .1 && v < 2).sort((a, b) => a - b),
    m = rs.length >> 1, rate = rs.length >= 3 ? cl(rs.length % 2 ? rs[m] : (rs[m - 1] + rs[m]) / 2, .25, 1.2) : .36;
  L.forEach((l, i) => {
    const n = L[i + 1], su = (w) => w ? sylOf(w) : 0, ch = l.x.split(" ").reduce((a, w) => a + su(w), 0) || 1;
    if (l.ws) { l.e = Math.min(n ? n.t : 1e9, Math.max(l.t + .3, l.z || l.ws.at(-1) + .8)); l.w = l.x.split(" ").map((w, k) => [l.ws[k], w, Math.min(l.ws[k + 1] ?? l.e, l.ws[k] + Math.max(.4, [...w].length * .6))]); return; }   // 노래 소리에 맞춘 낱말 시각
    l.e = l.z ? Math.min(n ? n.t : 1e9, Math.max(l.t + .3, l.z)) : Math.min(n ? n.t : 1e9, Math.max(l.t + .5, Math.min(n ? n.t - .25 : 1e9, l.t + ch * rate))); let t = l.t;   // 끝을 끌어 정했으면 그대로
    l.w = l.x.split(" ").map((w) => { const d = (l.e - l.t) * su(w) / ch, r = [t, w, t + d]; t += d; return r; });
  });
  return L;
}
/* 제목 화면이 끝나는 때: 첫 가사 직전까지 3~6초 */
export function cardStart(S, L) { if (!S.song || !S.song[0]) return 0; const l = L.find((l) => l.t > 0); return cl(l ? l.t - .2 - 3.6 : 3, 0, 3); }   // (12/17) 제목은 영상 3초 뒤부터(가사가 일찍 시작하면 그만큼 앞당김)
export function cardEnd(S, L) { if (!S.song || !S.song[0]) return 0; const l = L.find((l) => l.t > 0), s = cardStart(S, L); return cl(l ? l.t - .2 : s + 10.8, s + 3.6, s + 10.8); }   // (12/17) 최대 10.8초(이전 9초의 1.2배), 가사가 먼저 시작하면 그 직전까지   // (12/15) 제목은 최대 9초(이전 6초의 1.5배), 가사가 먼저 시작하면 그 직전까지

/* ── 가사 찾기(songdeck.js 규칙 + 서버 song_extras 가수 확인) ── */
export function parseLrc(txt) {
  const out = [];
  for (const ln of String(txt || "").split(/\r?\n/)) {
    const ts = [...ln.matchAll(/\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g)]; if (!ts.length) continue;
    const tx = ln.replace(/\[[^\]]*\]/g, "").replace(/<[\d:.]+>/g, "").replace(/\s+/g, " ").trim(); if (!tx) continue;
    for (const m of ts) out.push([Math.round((+m[1] * 60 + +m[2] + (m[3] ? +("0." + m[3]) : 0)) * 100) / 100, tx]);
  }
  return out.sort((a, b) => a[0] - b[0]);
}
export function cleanTitle(t) { t = String(t || "").normalize("NFC"); const s = t.replace(/[(\[（【][^)\]）】]*[)\]）】]/g, " ").replace(/\b(official|lyrics?|lyric video|audio|mv|m\/v|live|karaoke|instrumental|inst|mr|cover|remaster(?:ed)?)\b/gi, " ").replace(/\s+/g, " ").trim(); return s || String(t || "").trim(); }
const norm = (t) => String(t || "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""), hg = (t) => /[가-힣]/.test(t);
/* 괄호 안에 다른 글자로 적은 같은 제목도 같은 곡(Through the Night (밤편지)) */
const names = (t) => { const s = String(t || ""), hk = hg(s); return new Set([cleanTitle(s), ...[...s.matchAll(/[(\[（]([^)\]）]+)[)\]）]/g)].map((m) => m[1]).filter((x) => hk && hg(x) !== hg(cleanTitle(s)) && !/ver|버전|live|feat|with|prod|inst|remaster|mr|ost|acoustic|remix/i.test(x))].map(norm).filter(Boolean)); };
export const sameTitle = (a, b) => { const y = names(b); for (const x of names(a)) if (y.has(x)) return true; return false; };
/* 1 같은 가수 · 0 글자가 달라 비교 못 함(아이유 ↔ IU) · −1 다른 가수 */
export function artistMatch(cand, want) {
  let cmp = false;
  /* 함께 부른 사람·괄호 속 다른 표기·한글/영문 병기를 나눠 이름 전체로 비교(일부만 같으면 다른 사람) */
  const parts = (s) => { const o = []; for (const p of String(s || "").split(/[,&\/;()（）\[\]·]|\s(?:feat\.?|ft\.?|with|x)\s/i)) o.push(p, p.replace(/[^가-힣]/g, ""), p.replace(/[가-힣]/g, "")); return [...new Set([s, ...o].map(norm))].filter(Boolean); };
  for (const c of parts(cand)) for (const w of parts(want)) { if (hg(c) !== hg(w)) continue; cmp = true; if (c === w) return 1; }
  return cmp ? -1 : 0;
}
/* 후보 고르기. 길이 ±6초면 그대로(fit), 길이가 달라도 가수까지 확실히 같으면 첫 줄만 맞추게(fit=false) */
export function pickLyrics(list, title, artist, dur) {
  let best = null;
  for (const it of Array.isArray(list) ? list : []) {
    if (!it || it.instrumental || !it.syncedLyrics || !sameTitle(it.trackName, title)) continue;
    const am = artistMatch(it.artistName, artist); if (am < 0) continue;
    const df = dur > 0 && it.duration > 0 ? Math.abs(it.duration - dur) : 99, fit = df <= 6; if (!fit && am < 1) continue;
    const lines = parseLrc(it.syncedLyrics); if (lines.filter((l) => String(l[1]).trim()).length < 4) continue;
    const sc = (fit ? 0 : 1000) + (am ? 0 : 100) + df; if (!best || sc < best.sc) best = { sc, fit, lines, title: it.trackName, artist: it.artistName };
  }
  return best;
}
/* 찾으면 {lines,fit} · 없으면 null · 인터넷이 안 되면 undefined */
export async function fetchLyrics(title, artist, dur, F = fetch) {
  const tl = cleanTitle(title), ar = String(artist || "").normalize("NFC").trim(); if (!tl || !ar) return null;
  const B = "https://lrclib.net/api/search?", qs = (o) => new URLSearchParams(o).toString(); let reached = false, best = null;
  const j = async (u) => { const c = new AbortController(), tm = setTimeout(() => c.abort(), 9000); try { const r = await F(u, { signal: c.signal }); reached = true; return r.ok ? await r.json() : null; } catch { return null; } finally { clearTimeout(tm); } };
  for (const q of [{ track_name: tl, artist_name: ar }, { q: ar + " " + tl }, { track_name: tl }]) {
    const p = pickLyrics(await j(B + qs(q)), tl, ar, dur); if (p && (!best || p.sc < best.sc)) best = p; if (best && best.fit) return best;
  }
  return best || (reached ? null : undefined);
}

/* ── mp3 정보 → [제목, 가수]. 엉터리면 비움 ── */
const junk = (s) => { const t = String(s || "").replace(/\0/g, "").trim(); return !t || /^(unknown|untitled|no title|track\s*\d*|audio\s*track|알 ?수 ?없음|제목 ?없음|<.*>|various artists?|녹음.*|음성.*|recording.*|\d+)$/i.test(t) || /https?:|www\.|\.(com|net|org|kr|co)\b/i.test(t) || /�|[ÃÂÀ-ÿ]{3}/.test(t) ? "" : t; };
const split = (s) => { const m = /^(.+?)\s+[-–—]\s+(.+)$/.exec(s); return m ? [m[2].trim(), m[1].trim()] : null; };   // '가수 - 제목'
export const nfc = (t) => String(t ?? "").normalize("NFC");   // 맥·아이폰에서 온 파일 이름은 한글이 자음·모음으로 풀려 있음
export function songFromTags(tags, fileName) {
  fileName = nfc(fileName); const t = junk(tags && tags.title && nfc(tags.title)), a = junk(tags && tags.artist && nfc(tags.artist));
  if (t) { const p = split(t); return p && (!a || norm(p[1]) === norm(a)) ? p.map(cleanTitleKeep) : [cleanTitleKeep(t), a]; }
  const p = split(String(fileName || "").replace(/\.[a-z0-9]{2,4}$/i, "").replace(/_/g, " ").replace(/^\d{1,3}[.)]\s*/, "")); if (p && junk(p[0]) && junk(p[1])) return p.map(cleanTitleKeep);
  const n = cleanTitle(nameOf(fileName)); return junk(n) && (/[가-힣]/.test(n) || /\p{L}.*\p{L}.*\p{L}/u.test(n)) ? [n, ""] : null;
}
/* 파일 이름에서 곡과 상관없는 말 빼기: 빗속에서_MR(1).mp3 → 빗속에서 */
export const nameOf = (f) => String(f || "").replace(/\.[a-z0-9]{2,4}$/i, "").replace(/[_+]+/g, " ").replace(/^\d{1,3}[.)\s-]+(?=\D)/, "").replace(/\b\d{6,14}\b|\b\d{2,3}\s*kbps\b/gi, " ").replace(/(^|\s)((?:녹음|최종|완성본?|믹스|믹싱|마스터링?|반주|보컬|커버|원곡|노래방|남자키|여자키|mix|master|final|vocal|vox|bounce|demo|key|mr|audio|song|노래)+\d*|[+-]\d{1,2}(?:키|key)?|ver\.?\s*\d*)(?=\s|$)/gi, " ").replace(/\s+/g, " ").trim();
/* 제목만 알거나 '이문세 빗속에서'처럼 붙어 있을 때 가수 유추: 이름에 가수가 들어 있으면 그 사람, 아니면 제목이 똑같은 곡 중 길이가 비슷하고 많이 나오는 가수. 못 찾으면 null */
export function pickSong(list, text, dur) {
  const t = norm(text), W = new Map(); let hit = null;
  for (const it of Array.isArray(list) ? list : []) {
    const ti = cleanTitle(it?.trackName), n = norm(ti), ar = String(it?.artistName || "").trim(), a = norm(ar); if (!n || !a) continue;
    const ps = [a, ...ar.split(/[,&\/()（）]|\s(?:feat\.?|ft\.?|with|x)\s/i).map(norm)].filter((x) => x.length > 1);
    if (n.length > 1 && t !== n && ps.some((p) => t === p + n || t === n + p)) { const s = n.length; if (!hit || s > hit.s) hit = { s, v: [ti, ar] }; }
    if (!names(it.trackName).has(t)) continue; const k = norm(ar.replace(/[(（].*$/, "")) || a, w = W.get(k) || { n: 0, ar: ar.replace(/\s*[(（].*$/, "") || ar }; w.n += dur > 0 && it.duration > 0 && Math.abs(it.duration - dur) <= 30 ? 3 : 1; if (hg(text) && hg(ar)) w.n += .5; W.set(k, w);
  }
  if (hit) return hit.v; const b = [...W.values()].sort((x, y) => y.n - x.n)[0]; return b ? [cleanTitle(text), b.ar] : null;
}
async function ask(q, F) { const c = new AbortController(), tm = setTimeout(() => c.abort(), 9000); try { const r = await F("https://lrclib.net/api/search?" + new URLSearchParams(q), { signal: c.signal }); return r.ok ? await r.json() : []; } catch { return []; } finally { clearTimeout(tm); } }
export async function guessSong(text, dur, F = fetch) {
  const out = []; for (const q of [{ track_name: text }, { q: text }]) { out.push(...await ask(q, F)); const g = pickSong(out, text, dur); if (g) return g; }
  const w = text.split(" "); if (w.length > 1) for (const [a, t] of [[w[0], w.slice(1).join(" ")], [w[w.length - 1], w.slice(0, -1).join(" ")]]) { const g = pickSong(await ask({ track_name: t }, F), t, dur); if (g) return artistMatch(g[1], a) === 1 || (await ask({ q: a + " " + t }, F)).some((x) => norm(x.artistName).includes(norm(a))) ? [t, a] : g; }   // '아이유 밤편지'(표기가 IU)는 그대로, 실제 가수로 확인되지 않는 이름(부른 사람)은 원곡가수로 쓰지 않음
  return null;
}
const cleanTitleKeep = (t) => cleanTitle(t);
/* 교체한 노래가 같은 곡인가: 길이 ±6초이고, 정보가 있으면 제목·가수도 맞아야 함 */
export const sameSong = (old, oldSong, neu, neuSong) => Math.abs(old.dur - neu.dur) <= 6 && (!neuSong || !oldSong || (sameTitle(neuSong[0], oldSong[0]) && artistMatch(neuSong[1], oldSong[1]) >= 0));

/* ── 리미터: 5ms 미리 보기 · 표본 사이 봉우리(4배)까지 −1dB 아래 ── */
export class Limiter {
  constructor(sr = 48000, db = -1.2) {   // 표본 사이 봉우리를 어림하는 오차 0.2dB만큼 낮게
    this.c = Math.pow(10, db / 20); this.N = Math.max(8, Math.round(sr * .005)); this.rel = 1 - Math.exp(-1 / (sr * .08));
    this.H = [1, 2, 3].map((p) => { const h = []; let s = 0; for (let i = 0; i < 12; i++) { const x = i - 5 - p / 4, v = (x ? Math.sin(Math.PI * x) / (Math.PI * x) : 1) * (.5 + .5 * Math.cos(Math.PI * x / 6.5)); h.push(v); s += v; } return h.map((v) => v / s); });
    const D = this.D = this.N + 5; this.lat = D; this.bl = new Float32Array(D + 1); this.br = new Float32Array(D + 1); this.w = 0;
    this.hl = new Float32Array(24); this.hr = new Float32Array(24); this.hp = 0;
    this.q = new Float64Array(this.N + 2); this.qi = new Float64Array(this.N + 2); this.a = 0; this.z = 0; this.n = 0;   // 창 안 가장 작은 값
    this.box = new Float64Array(this.N).fill(1); this.sum = this.N; this.bi = 0; this.env = 1; this.min = 1;
  }
  peak(h) { const p = this.hp, H = this.H; let m = Math.max(Math.abs(h[p + 5]), Math.abs(h[p + 6])); if (m < this.c * .5) return m; for (let k = 0; k < 3; k++) { const c = H[k]; let s = 0; for (let i = 0; i < 12; i++) s += c[i] * h[p + i]; s = Math.abs(s); if (s > m) m = s; } return m; }
  /* 제자리에서 바꿈(출력은 lat 표본 늦음) */
  process(L, R) {
    const N = this.N, cap = N + 2, D1 = this.D + 1;
    for (let i = 0; i < L.length; i++) {
      const l = L[i], r = R[i]; this.hp = (this.hp + 1) % 12; const p = this.hp; this.hl[(p + 11) % 12] = this.hl[(p + 11) % 12 + 12] = l; this.hr[(p + 11) % 12] = this.hr[(p + 11) % 12 + 12] = r;
      const pk = Math.max(this.peak(this.hl), this.peak(this.hr)), g = pk > this.c ? this.c / pk : 1, n = this.n++;
      while (this.z > this.a && this.q[(this.z - 1) % cap] >= g) this.z--; this.q[this.z % cap] = g; this.qi[this.z % cap] = n; this.z++; while (this.qi[this.a % cap] <= n - N) this.a++;
      const mn = this.q[this.a % cap]; this.env = mn < this.env ? mn : this.env + (mn - this.env) * this.rel;
      this.sum += this.env - this.box[this.bi]; this.box[this.bi] = this.env; this.bi = (this.bi + 1) % N; const k = Math.min(1, this.sum / N); if (k < this.min) this.min = k;
      this.bl[this.w] = l; this.br[this.w] = r; this.w = (this.w + 1) % D1; L[i] = this.bl[this.w] * k; R[i] = this.br[this.w] * k;
    }
  }
}
