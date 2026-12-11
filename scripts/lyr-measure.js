#!/usr/bin/env node
// (12/11 사용자 '가사 블롭 매칭 정밀 측정') 블록 위 가사 글자 시각을 실제 앱 코드(tune.js)로 계산해 독립 증거와 대조
//  사용: node scripts/lyr-measure.js 곡선.json[::받아쓰기.json] … [--md 결과.md] [--top 20]
//   곡선.json = 앱이 받는 곡선(cv: pts·target·levels·lyr·env) · 받아쓰기.json = [[시작, 끝, 낱말], …] 또는 [{start, word}, …] (선택)
//  증거(앱 글자 계산과 독립): ① 원래 보컬 크기(cv.env) 골짜기 뒤 다시 커지는 곳 = 음절 시작 후보 ② 소리 시작(무음 0.1초 넘게 뒤 첫 점)
//   ③ 정음 반음 이상 바뀜 ④ 받아쓰기 낱말 시작(낱말 첫 글자만)
//  가사 본문은 출력하지 않음 — 줄 첫 낱말의 첫 글자와 글자 번호만
"use strict";
const fs = require("fs"), path = require("path");
const T = fs.readFileSync(path.join(__dirname, "..", "tune.js"), "utf8");
const grab = (re) => { const m = T.match(re); if (!m) throw new Error("tune.js에서 못 찾음: " + re); return m[0]; };
const src = grab(/  function lyrOnsets\(cv\) \{[\s\S]*?\n  \}\n/) + grab(/  function charBounds\(cv, a, b, n\) \{[\s\S]*?\n  \}\n/) + grab(/  function charBoundsX\(cv, a, b0, b, n\) \{[\s\S]*?\n  \}\n/)
  + grab(/  function songEnd\(cv\) \{[\s\S]*?\n  \}\n/) + grab(/  function wordLen\(cv, LN, j, ln, ws, k, a, nx\) \{[\s\S]*?\n  \}\n/) + grab(/  function lyrLines\(cv\) \{[\s\S]*?\n  \}\n/) + grab(/  function sylTimes\(cv\) \{[\s\S]*?\n  \}\n/) + grab(/  const lySig = [^\n]*\n/) + grab(/  const sylBd = [^\n]*\n/) + grab(/  function envCv\(cv\) \{[^\n]*\n/) + grab(/  function dipPick\(cv, on, n, part\) \{[\s\S]*?\n  \}\n/);
const tgCol = (cv) => cv.target ? 2 + (cv.levels || []).length : 0;
const [sylTimes, lyrLines] = new Function("tgCol", src + "return [sylTimes, lyrLines];")(tgCol);

const args = process.argv.slice(2); let md = null, top = 20; const files = [];
for (let i = 0; i < args.length; i++) { if (args[i] === "--md") md = args[++i]; else if (args[i] === "--top") top = +args[++i]; else files.push(args[i]); }
const mmss = (t) => Math.floor(t / 60) + ":" + (t % 60).toFixed(2).padStart(5, "0");

function voicedRuns(cv) {   // 소리 구간 [시작, 끝] (점 사이 0.1초 넘게 비면 끊김)
  const P = cv.pts || [], R = []; let s = null, l = null;
  for (const p of P) { const t = +p[0]; if (p[1] == null && p[2] == null) continue; if (s == null || t - l > 0.1) { if (s != null) R.push([s, l]); s = t; } l = t; }
  if (s != null) R.push([s, l]); return R;
}
function envOnsets(cv) {   // 보컬 크기 골짜기(앞뒤보다 15% 넘게 낮음) 뒤 다시 커지는 첫 프레임
  const e = cv.env; if (!e || !e.fps || !Array.isArray(e.v)) return [];
  const v = e.v.map(x => +x || 0), hop = 1 / e.fps, W = Math.max(2, Math.round(0.08 / hop)), out = [];
  for (let i = W; i < v.length - W; i++) {
    let m = true; for (let j = i - W; j <= i + W; j++) if (v[j] < v[i]) { m = false; break; } if (!m) continue;
    const L = Math.max(...v.slice(Math.max(0, i - 3 * W), i)), Rr = Math.max(...v.slice(i + 1, i + 1 + 3 * W));
    if (Math.min(L, Rr) > 8 && v[i] < 0.85 * Math.min(L, Rr)) { let k = i; while (k + 1 < v.length && v[k + 1] <= v[k] + 1) k++; out.push(i * hop); i += W; }
  }
  return out;
}
function noteOnsets(cv) {   // 정음 반음 이상 바뀜(원래 정음)
  const kt = tgCol(cv); if (!kt) return []; const out = []; let pg = null, pt = -9;
  (cv.pts || []).forEach((p, i) => { const t = +p[0], v = (cv._orig && i in cv._orig) ? cv._orig[i] : p[kt]; if (v == null) return; if (pg != null && (Math.abs(v - pg) >= 50 || t - pt > 0.1)) out.push(t); pg = +v; pt = t; });
  return out;
}
function asrWords(f) {
  if (!f || !fs.existsSync(f)) return [];
  const j = JSON.parse(fs.readFileSync(f, "utf8")), A = Array.isArray(j) ? j : (j.words || j.segments || []);
  return A.map(w => Array.isArray(w) ? +w[0] : +(w.start ?? w.s ?? w.t)).filter(isFinite).sort((a, b) => a - b);
}
const near = (arr, t) => { let b = null; for (const x of arr) if (b == null || Math.abs(x - t) < Math.abs(b - t)) b = x; return b; };

const ALL = [], CLIPS = [];
for (const spec of files) {
  const [cf, af] = spec.split("::"); let cv; try { cv = JSON.parse(fs.readFileSync(cf, "utf8")); } catch (e) { CLIPS.push({ clip: cf, err: e.message }); continue; }
  if (cv.curve && cv.curve.pts) cv = cv.curve;
  const S = sylTimes(cv); if (!S || !S.length) { CLIPS.push({ clip: path.basename(cf), err: "가사 글자 없음" }); continue; }
  const runs = voicedRuns(cv), EO = envOnsets(cv), NO = noteOnsets(cv), VO = runs.map(r => r[0]), AW = asrWords(af);
  const cand = [...EO, ...NO, ...VO].sort((a, b) => a - b);
  // 낱말 첫 글자 표시: lyr 낱말 시작과 같은 시각
  const LN = lyrLines(cv), wStart = new Map(); LN.forEach((ln, li) => (Array.isArray(ln[2]) ? ln[2] : []).forEach((w, k) => wStart.set(+(+w[0]).toFixed(3), { li, k, first: String(LN[li][2][0][1] || "")[0] || "", nw: ln[2].length })));
  const R = [];
  S.forEach((s, idx) => {
    const inRun = runs.find(r => s.t >= r[0] - 0.02 && s.t <= r[1] + 0.02), nextRun = runs.find(r => r[0] > s.t);
    const ws = wStart.get(+s.t.toFixed(3)), c = near(cand, s.t), d = c == null ? null : s.t - c;
    const silent = !inRun, early = silent && nextRun && nextRun[0] - s.t <= 0.6 ? s.t - nextRun[0] : null;
    let dA = null; if (ws && AW.length) { const a = near(AW, s.t); if (a != null && Math.abs(a - s.t) < 1.0) dA = s.t - a; }
    const tail = s.e - s.t;
    R.push({ clip: path.basename(cf), i: idx, t: s.t, e: s.e, d, silent, early, dA, wordInit: !!ws, line: ws ? ws.li + 1 : null, first: ws ? ws.first : null, tail });
  });
  // 줄 번호·첫 글자를 앞 낱말 기준으로 채움
  let cur = null; for (const r of R) { if (r.line != null) cur = r; else if (cur) { r.line = cur.line; r.first = cur.first; } }
  const n = R.length, ok = (lim) => R.filter(r => r.d != null && Math.abs(r.d) <= lim).length;
  CLIPS.push({ clip: path.basename(cf), n, lines: LN.length, in08: ok(0.08) / n, in15: ok(0.15) / n, bad30: R.filter(r => r.d == null || Math.abs(r.d) > 0.3).length,
    silent: R.filter(r => r.silent).length, early: R.filter(r => r.early != null).length, asrN: R.filter(r => r.dA != null).length,
    asrMed: (() => { const a = R.filter(r => r.dA != null).map(r => r.dA).sort((x, y) => x - y); return a.length ? a[a.length >> 1] : null; })() });
  ALL.push(...R);
}
// 나쁜 순: 소리 없는 곳에 놓임(앞서 붙음) > 증거와 0.3초 넘게 어긋남
const score = (r) => (r.silent ? 10 : 0) + (r.d == null ? 5 : Math.abs(r.d)) + (r.dA != null ? Math.abs(r.dA) * 0.5 : 0);
const worst = ALL.slice().sort((a, b) => score(b) - score(a)).slice(0, top);
const pct = (x) => (x * 100).toFixed(1) + "%";
const L = [];
L.push("## 클립별 요약", "", "| 클립 | 글자 | 줄 | 증거 ±0.08초 | ±0.15초 | 0.3초 넘게 어긋남 | 소리 없는 곳 | 그중 소리 직전(앞서 붙음) | 받아쓰기 대조 낱말 · 중앙값(글자−받아쓰기) |", "|---|---|---|---|---|---|---|---|---|");
for (const c of CLIPS) L.push(c.err ? `| ${c.clip} | — | — | ${c.err} | | | | | |` : `| ${c.clip} | ${c.n} | ${c.lines} | ${pct(c.in08)} | ${pct(c.in15)} | ${c.bad30} | ${c.silent} | ${c.early} | ${c.asrN} · ${c.asrMed == null ? "—" : c.asrMed.toFixed(2)} |`);
const tot = ALL.length; if (tot) { const ok = (lim) => ALL.filter(r => r.d != null && Math.abs(r.d) <= lim).length;
  L.push("", `- 전체 글자 ${tot}개: 증거 ±0.08초 ${pct(ok(0.08) / tot)} · ±0.15초 ${pct(ok(0.15) / tot)} · 0.3초 넘게 어긋남 ${ALL.filter(r => r.d == null || Math.abs(r.d) > 0.3).length} · 소리 없는 곳 ${ALL.filter(r => r.silent).length} (앞서 붙음 ${ALL.filter(r => r.early != null).length})`); }
L.push("", `## 나쁜 순 ${worst.length}개 (가사 본문 없음 — 줄 첫 글자·글자 번호만)`, "", "| 클립 | 시각 | 줄 | 줄 첫 글자 | 낱말 첫 글자? | 가장 가까운 증거와 차이 | 소리 없는 곳 | 앞서 붙음(소리 시작까지) | 받아쓰기와 차이 | 글자 길이 |", "|---|---|---|---|---|---|---|---|---|---|");
for (const r of worst) L.push(`| ${r.clip} | ${mmss(r.t)} | ${r.line ?? "—"} | ${r.first ?? "—"} | ${r.wordInit ? "예" : ""} | ${r.d == null ? "—" : r.d.toFixed(2)} | ${r.silent ? "예" : ""} | ${r.early == null ? "" : r.early.toFixed(2)} | ${r.dA == null ? "" : r.dA.toFixed(2)} | ${r.tail.toFixed(2)} |`);
const out = L.join("\n") + "\n"; if (md) fs.writeFileSync(md, out); process.stdout.write(out);
