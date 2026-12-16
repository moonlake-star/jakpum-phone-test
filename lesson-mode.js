/* 레슨 모드 (사용자 2026-12-16 '이어폰 기본, 윈드서버 분리는 예비로 레슨 모드 만들어줘 · 윈드서버 사용 버튼')
   - 간이·위안용: 부르는 동안 실시간 음정 그래프 → 멈추면 방금 구간을 폰 안에서 2~3초에 자동 보정 → 강사가 음표를 톡 눌러 목표 음을 고쳐 바로 들려줌
   - 기본(🎧 이어폰): MR은 이 앱이 틀고 학생은 이어폰으로 들음 → 마이크엔 목소리만 → 분리 없음. 다시 들을 땐 같은 MR을 그 자리에 맞춰 섞음(싱크 ± 기억)
   - 예비(🔊 스피커 MR): 녹음에 MR이 섞임 → '☁ 윈드 서버로 분리' 버튼 → _시스템/db_backup/레슨모드/ 에 올리면 윈드 서버가 가벼운 엔진으로 나눠 돌려줌(서버 lesson_mode.py)
   - 오늘의 베스트(최고 정확도 자동화)와는 섞지 않음(DECISIONS 2026-12-16). 녹음은 이 기기 메모리에만 — 윈드 서버 버튼을 누른 구간만 올라가고 하루 뒤 서버가 지움
   - 겉모습 = 코덱스 [67] 디자인 안(docs/reviews/2026-12-16_codex_67_lesson_mode.md, vocalnote) · 고친 점: 마이크 준비 중 닫기, 분석 시각, MR 끝 맞춤, 윈드 서버 결과 섞임, 뒤로 가기, 고친 음 보존
   host = { upload(folder, name, blob), writeJSON(folder, name, obj), readJSON(id), readBlob(id), lmFolder() → 레슨모드 폴더 id, songs() → [{title, artist, mr(파일 id)}] 곡서랍, toast(msg) } */
(function (G) {
  "use strict";
  const NN = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"], MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10];
  const HOP = 512, WIN = 2048, MAX_TAKE = 180, SEGS = [10, 20, 30, 60];
  const LS = { get: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
  const m2n = (m) => NN[((Math.round(m) % 12) + 12) % 12] + (Math.floor(Math.round(m) / 12) - 1);
  const f2m = (f) => 69 + 12 * Math.log2(f / 440);
  const FLAT = { DB: 1, EB: 3, GB: 6, AB: 8, BB: 10, CB: 11, FB: 4 };
  const keyOfName = (k, mode) => { if (!k) return null; const s = String(k).trim(), mm = /m$|min/i.test(s) && !/maj/i.test(s), r = s.replace(/(maj|min|m)$/i, "").replace("♯", "#").replace("♭", "b"); let t = NN.indexOf(r.toUpperCase().replace("B", r.length > 1 ? "B" : "B")); if (t < 0) t = FLAT[r.toUpperCase()] ?? -1; if (t < 0) { const u = r[0] && r[0].toUpperCase(), b = NN.indexOf(u); if (b < 0) return null; t = (b + (r[1] === "#" ? 1 : r[1] === "b" ? 11 : 0)) % 12; } return { t, minor: mode ? /min/i.test(mode) : mm }; };
  // (12/16 사용자 'MR을 고르는 화면에서 이미 자동으로 키가 인식') MR 소리에서 조 추정 — 음 높이별 세기(괴르첼) → 템펄리 조 모양과 비교 · 대략(나란한조 헷갈림 있음)
  const KP = { maj: [0.748, 0.06, 0.488, 0.082, 0.67, 0.46, 0.096, 0.715, 0.104, 0.366, 0.057, 0.4], min: [0.712, 0.084, 0.474, 0.618, 0.049, 0.46, 0.105, 0.747, 0.404, 0.067, 0.133, 0.33] };   // 템펄리 조 모양(합성 곡 8/8 · 크룸한슬은 나란한조 혼동 3/8)
  function detectKey(buf) {
    if (!buf || !buf.getChannelData) return null; const sr = buf.sampleRate, D = Math.max(1, Math.round(sr / 11025)), fs = sr / D, N = 4096, ch = [];
    for (let c = 0; c < Math.min(2, buf.numberOfChannels); c++) ch.push(buf.getChannelData(c));
    const chroma = new Float64Array(12), win = new Float32Array(N), x = new Float32Array(N); for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1));
    const co = []; for (let m = 45; m <= 88; m++) co.push([m, 2 * Math.cos(2 * Math.PI * 440 * 2 ** ((m - 69) / 12) / fs)]);
    const total = buf.length / sr, step = Math.max(0.5, total / 70);
    for (let t = Math.min(5, total * 0.1); t + N * D / sr < total; t += step) {
      const i0 = Math.round(t * sr); let e = 0; for (let i = 0; i < N; i++) { let v = 0; for (const d of ch) for (let k = 0; k < D; k++) v += d[i0 + i * D + k] || 0; x[i] = v * win[i]; e += x[i] * x[i]; }
      if (e < 1e-4) continue; const fr = new Float64Array(12);
      for (const [m, cf] of co) { let s1 = 0, s2 = 0; for (let i = 0; i < N; i++) { const s0 = x[i] + cf * s1 - s2; s2 = s1; s1 = s0; } fr[m % 12] += Math.log1p(100 * Math.sqrt(Math.max(0, s1 * s1 + s2 * s2 - cf * s1 * s2)) / N); }
      for (let k = 0; k < 12; k++) chroma[k] += fr[k]; }
    if (!chroma.some(v => v > 0)) return null;
    const corr = (a, b) => { const ma = a.reduce((p, v) => p + v, 0) / 12, mb = b.reduce((p, v) => p + v, 0) / 12; let n = 0, da = 0, db = 0; for (let i = 0; i < 12; i++) { n += (a[i] - ma) * (b[i] - mb); da += (a[i] - ma) ** 2; db += (b[i] - mb) ** 2; } return n / Math.sqrt(da * db || 1); };
    let best = null; const all = []; for (let t = 0; t < 12; t++) for (const minor of [false, true]) { const prof = (minor ? KP.min : KP.maj).map((_, i) => (minor ? KP.min : KP.maj)[(i - t + 12) % 12]), r = corr(Array.from(chroma), prof); all.push({ t, minor, r }); if (!best || r > best.r) best = { t, minor, r }; }
    if (!best || best.r <= 0.3) return null;
    // (코덱스 [70] P1) 1위와 음계가 다른 조(나란한조 = 같은 음계라 제외) 중 2위와 점수 차가 작으면 '조 미확정' — 피아노로 한 코드만 반복할 때 등
    const pcs = (k) => new Set((k.minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]).map(x => (x + k.t) % 12)), bs = [...pcs(best)].sort().join(), r2 = Math.max(-1, ...all.filter(k => [...pcs(k)].sort().join() !== bs).map(k => k.r));
    return { t: best.t, minor: best.minor, auto: true, amb: best.r - r2 < 0.05 };
  }
  function pkOf(buf) {   // MR 크기 파형(0.05초) — 보컬 그래프 화면과 같은 반투명 막대
    if (!buf || !buf.getChannelData) return null; if (buf._lmw) return buf._lmw; const sr = buf.sampleRate, hop = Math.round(sr * 0.05), n = Math.floor(buf.length / hop), d = buf.getChannelData(0), pk = new Float32Array(n); let mx = 0;
    for (let i = 0; i < n; i++) { let m = 0; for (let j = i * hop, e = j + hop; j < e; j += 8) { const v = Math.abs(d[j]); if (v > m) m = v; } pk[i] = m; if (m > mx) mx = m; } if (mx > 0) for (let i = 0; i < n; i++) pk[i] /= mx;
    return (buf._lmw = { pk, hop: 0.05 }); }
  // (12/16 사용자 '한 번에 1옥타브 이상 도약 상승·하강은 불가능') 앞뒤 1초 안의 부른 음(가운데값)과 12반음 넘게 떨어진 점 = 잘못 잡은 음(숨·잡음·배음) → 지움
  // (12/16 사용자 '한 번에 1옥타브 이상 도약은 불가능' · 코덱스 [70]) 규칙은 tune.js leapIdx와 같음(보컬 그래프 화면과 똑같이 보이게)
  const LEAP = 12, CTX = 1.0;
  function leapOk(fr, i, t, m) { const v = []; for (let j = i - 1; j >= 0 && t - fr[j].t <= CTX; j--) if (fr[j].m != null) v.push(fr[j].m); if (v.length < 4) return true; v.sort((a, b) => a - b); const h = v.length >> 1; return Math.abs(m - (v.length % 2 ? v[h] : (v[h - 1] + v[h]) / 2)) < LEAP; }   // 녹음 중 화면만(원래 높이는 m0에 보관)
  function despike(fr) {   // 멈춘 뒤: 원래 높이(m0)로 다시 판정
    const out = fr.map(f => ({ ...f, m: f.m0 !== undefined ? f.m0 : f.m })); const TU = G.Tune;
    if (TU && TU._leapIdx) for (const k of TU._leapIdx(out.map(f => f.t), out.map(f => f.m), LEAP)) out[k].m = null;
    return out; }
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  // ── 음정(연습 천재 yin 그대로) ──
  let cmBuf = null;
  function yin(buf, sr, thr) {
    thr = thr || 0.15;
    const half = buf.length >> 1, maxLag = Math.min(half - 1, Math.floor(sr / 70)), minLag = Math.max(2, Math.floor(sr / 1100));
    if (!cmBuf || cmBuf.length < maxLag + 2) cmBuf = new Float32Array(maxLag + 2);
    const cm = cmBuf; cm[0] = 1; let run = 0;
    for (let tau = 1; tau <= maxLag; tau++) { let s = 0; for (let i = 0; i < half; i++) { const x = buf[i] - buf[i + tau]; s += x * x; } run += s; cm[tau] = run > 0 ? s * tau / run : 1; }
    let tau = -1;
    for (let t = minLag; t <= maxLag; t++) if (cm[t] < thr) { while (t + 1 <= maxLag && cm[t + 1] < cm[t]) t++; tau = t; break; }
    if (tau < 0) return null;
    const x0 = cm[tau - 1], x1 = cm[tau], x2 = tau + 1 <= maxLag ? cm[tau + 1] : x1, den = x0 + x2 - 2 * x1, sh = den ? (x0 - x2) / (2 * den) : 0;
    return { freq: sr / (tau + Math.max(-1, Math.min(1, sh))), clarity: 1 - x1 };
  }
  // ── 보정 렌더(앱 pvMarks·pvPsola 그대로) ──
  function pvMarks(x, sr, f0) {   // 분석 표시: 주기마다 봉우리 [자리, 주기, 소리 있음]
    const n = x.length, U = Math.round(sr * 0.005);
    const per = (i) => { const f = f0[Math.min(n - 1, Math.max(0, i | 0))]; return f > 50 ? sr / f : 0; };
    const mk = []; let i = 0;
    while (i < n) { const T = per(i); if (!T) { mk.push([i, U, false]); i += U; continue; }
      const prevV = mk.length && mk[mk.length - 1][2], lo = prevV ? Math.max(0, Math.round(i - T * 0.25)) : i, hi = Math.min(n - 1, Math.round(prevV ? i + T * 0.25 : i + T));
      let b = lo, bv = -1; for (let k = lo; k <= hi; k++) { const v = Math.abs(x[k]); if (v > bv) { bv = v; b = k; } }
      if (mk.length && b <= mk[mk.length - 1][0]) b = mk[mk.length - 1][0] + 1;
      mk.push([b, Math.max(8, Math.round(T)), true]); i = b + Math.round(T); }
    for (let k = 0; k + 1 < mk.length; k++) if (mk[k][2] && mk[k + 1][2]) { const g = mk[k + 1][0] - mk[k][0]; if (g > mk[k][1] * 0.6 && g < mk[k][1] * 1.6) mk[k][1] = g; }   // 실제 봉우리 간격 = 주기(비율 1이면 원래 소리 그대로 → 구간 경계도 매끄럽게)
    return mk;
  }
  function pvPsola(x, sr, f0, rat) {   // TD-PSOLA: 분석 표시(주기마다 봉우리) → 새 간격(T/비율)으로 2주기 한(Hann) 창을 겹쳐 붙임 · 길이 그대로
    const n = x.length, R = (i) => typeof rat === "number" ? rat : rat[Math.min(n - 1, Math.max(0, i | 0))], mk = pvMarks(x, sr, f0);
    const y = new Float32Array(n), ws = new Float32Array(n); let ts = mk.length ? mk[0][0] : n, j = 0;
    while (ts < n) {
      while (j + 1 < mk.length && Math.abs(mk[j + 1][0] - ts) <= Math.abs(mk[j][0] - ts)) j++;
      const [c, L, v] = mk[j], o0 = Math.round(ts);
      for (let k = -L; k <= L; k++) { const s_ = c + k, o = o0 + k; if (s_ < 0 || s_ >= n || o < 0 || o >= n) continue; const w = 0.5 + 0.5 * Math.cos(Math.PI * k / L); y[o] += x[s_] * w; ws[o] += w; }
      ts += v ? L / R(ts) : L;
    }
    const out = new Float32Array(n); for (let k = 0; k < n; k++) out[k] = ws[k] > 0.05 ? y[k] / ws[k] : x[k];
    return out;
  }

  // ── 음표 나누기·목표 음 (간이) ──
  // frames: [{t, m(반음 실수|null), rms}] → 노래 구간을 음표로. 목표 = 조성 음계(조 고르면) 또는 가까운 반음. 중간(35~65센트)은 '확신 없음' → 원음 유지 + 표시
  function notesOf(fr, key) {
    const sm = fr.map((f, i) => { const w = []; for (let k = i - 2; k <= i + 2; k++) if (fr[k] && fr[k].m != null) w.push(fr[k].m); return f.m == null || w.length < 3 ? null : w.sort((a, b) => a - b)[w.length >> 1]; });
    const out = []; let cur = null;
    const close = () => { if (cur && cur.b - cur.a >= 3) out.push(cur); cur = null; };
    for (let i = 0; i < fr.length; i++) {
      const m = sm[i];
      if (m == null) { close(); continue; }
      if (cur) { const r6 = cur.ms.slice(-6).sort((a, b) => a - b), ref = r6[r6.length >> 1];   // 최근 6칸 가운데값(코덱스 [67] P2)
        if (Math.abs(m - ref) > 0.75) { let k = 0; while (k < 3 && sm[i + k] != null && Math.abs(sm[i + k] - ref) > 0.75) k++; if (k >= 3) close(); } }
      if (!cur) cur = { a: i, b: i, ms: [] };
      cur.b = i + 1; cur.ms.push(m);
    }
    close();
    const sc = key && key.t != null ? (key.minor ? MIN : MAJ).map(x => (x + key.t) % 12) : null;
    return out.map((n) => { const s = n.ms.slice(Math.floor(n.ms.length * 0.2), Math.ceil(n.ms.length * 0.8)).sort((a, b) => a - b), c = s[s.length >> 1];
      let tg = Math.round(c);
      if (sc) { let best = null; for (let d = -2; d <= 2; d++) { const q = Math.round(c) + d; if (sc.includes(((q % 12) + 12) % 12) && (best == null || Math.abs(q - c) < Math.abs(best - c))) best = q; } if (best != null) tg = best; }
      const dev = c - tg, unsure = Math.abs(dev) > 0.35 + 1e-9;   // 35센트 넘게 벗어나면(조 밖 음 포함) 기계가 정하지 않음
      return { a: n.a, b: n.b, c, auto: tg, tg: unsure ? null : tg, unsure, keep: unsure }; });
  }

  // ── 화면 ── (겉모습 = 코덱스 [67] 안: 폰 세로·패드·노트북 배치, 그래프는 두 테마 모두 어둡게, 음표 고치기 = 폰 하단 시트·큰 화면 말풍선)
  const CSS = `#lmBox{position:fixed;inset:0;z-index:9000;background:var(--bg,#17191d);color:var(--fg,#eceff3);display:flex;flex-direction:column;font:17px/1.4 system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;overflow:auto;-webkit-overflow-scrolling:touch}
#lmBox *,.lmSheet *{box-sizing:border-box}
#lmBox [hidden],.lmSheet [hidden]{display:none!important}
#lmBox button,#lmBox select,.lmSheet button{font:inherit;color:inherit;border:1px solid var(--line,#363c45);border-radius:12px;background:var(--card,#22262c);min-height:48px;padding:0 14px;cursor:pointer;touch-action:manipulation}
#lmBox button:disabled{opacity:.45;cursor:default}
#lmBox .lmHead{display:flex;align-items:center;gap:8px;padding:calc(8px + env(safe-area-inset-top,0px)) 12px 2px}
#lmBox .lmTitle{margin-right:auto;display:flex;flex-direction:column;min-width:0}
#lmBox .lmTitle b{font-size:21px;font-weight:750}
#lmBox .lmTitle small{font-size:15px;color:var(--muted,#a9b1bc)}
#lmBox .lmX{width:48px;padding:0;font-size:20px}
#lmBox .lmMain{display:flex;flex-direction:column;gap:10px;padding:6px 12px calc(12px + env(safe-area-inset-bottom,0px));flex:1}
#lmBox .lmSide{display:contents}
#lmWsBadge{flex:0 0 36px;align-self:center;width:100%;max-width:520px;box-sizing:border-box;margin:0 auto 4px;padding:0 12px;border-radius:9px;font:700 15px/36px system-ui,sans-serif;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none;animation:lmWsIn .15s ease-out;transition:opacity .25s}#lmWsBadge.out{opacity:0}#lmWsBadge.run{background:#342653;color:#E5D5FF}#lmWsBadge.ok{background:#163D31;color:#A7F3D0}#lmWsBadge.err{background:#51252C;color:#FFD0D3}#tuneFs.lt #lmWsBadge.run{background:#EDE4FF;color:#50258C}#tuneFs.lt #lmWsBadge.ok{background:#D9F7E7;color:#11613E}#tuneFs.lt #lmWsBadge.err{background:#FFE0E2;color:#991B2C}#lmWsBadge.run .ic{display:inline-block;animation:lmWsP 1.4s ease-in-out infinite alternate}@keyframes lmWsP{from{opacity:.55}to{opacity:1}}@keyframes lmWsIn{from{opacity:0}to{opacity:1}}@media (min-width:700px){#lmWsBadge{flex-basis:40px;font-size:16px;line-height:40px}}#lmBox.spk .lmRow2,#lmBox.spk .lmKeyRow,#lmBox.spk .lmSkip{display:none!important}#lmBox .lmMode,#lmBox .lmHint{order:1}#lmBox .lmRow2,#lmBox .lmSetPane{order:2}#lmBox .lmGraph{order:3}#lmBox .lmAB{order:4}#lmBox .lmPlay{order:5}#lmBox .lmMix{order:6}#lmBox .lmWsCard{order:7}#lmBox .lmRec{order:8}#lmBox .lmSkip{order:2}#lmBox .lmPB{order:5}
#lmBox .lmSeg2{display:flex;background:var(--chip,#2e343d);border-radius:12px;padding:4px;gap:4px}
#lmBox .lmSeg2 button{flex:1;border:0;background:transparent;min-height:46px;font-weight:700;font-size:17px}
#lmBox .lmMode button.on{background:var(--accent,#9cc3ff);color:var(--on-accent,#10141a)}
#lmBox .lmMode button.on::before{content:"✓ "}
#lmBox .lmHint{font-size:15px;color:var(--muted,#a9b1bc)}
#lmBox .lmRow2,#lmBox .lmKeyRow{display:grid;grid-template-columns:minmax(0,1fr) 116px;gap:8px}#lmBox .lmRow2>*,#lmBox .lmKeyRow>*{min-width:0;min-height:48px}#lmBox .lmRow2{grid-template-columns:1fr}#lmBox .lmKeyRow:has(.lmKey[hidden]){grid-template-columns:1fr}#lmBox .lmKeyRow>select[hidden]+.lmKey{grid-column:1/-1}   /* 코덱스 [69] ② */
#lmBox .lmKeyRow{order:2}
#lmBox .lmKey{display:flex;align-items:center;background:var(--card,#22262c);border:1px solid var(--line,#363c45);border-radius:12px;padding:2px 4px;cursor:pointer}#lmBox .lmKey>button{display:none}
#lmBox .lmKey button{min-width:48px;min-height:44px;padding:0;font-size:22px;font-weight:800;border:0}
#lmBox .lmKey span{flex:1;text-align:center;display:flex;flex-direction:column;line-height:1.15;font-weight:750;font-variant-numeric:tabular-nums}
#lmBox .lmKey small{font-size:12px;font-weight:500;color:var(--muted,#a9b1bc)}
#lmBox .lmSetPane{position:fixed;z-index:9002;width:min(348px,calc(100vw - 24px));max-height:70dvh;overflow:auto;display:flex;flex-direction:column;gap:10px;padding:16px;font-size:15px;color:var(--muted,#a9b1bc);background:var(--card,#22262c);border:1px solid var(--line,#424b58);border-radius:14px;box-shadow:0 8px 28px #0004}
#lmBox .lmSetPane[hidden]{display:none}#lmBox .lmSetPane .lmShH{display:flex;align-items:center;justify-content:space-between;color:var(--fg,#eceff3)}#lmBox .lmSetPane .lmShH b{font-size:18px}#lmBox .lmSetPane .lmShH button{width:44px;min-height:44px;padding:0}
#lmBox .lmSetPane select,#lmBox .lmSetPane button{width:100%}#lmBox .lmSetPane small{display:block}
#lmBox .lmGraph{display:flex;flex-direction:column;gap:6px}
#lmBox .lmStat{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:15px;min-height:40px}#lmBox .lmRecV{flex:1;min-width:150px;display:flex;align-items:center;gap:8px;font-weight:700}#lmBox .lmRecV[hidden]{display:none}#lmBox .lmRecV input{flex:1;min-width:0;height:40px;margin:0;accent-color:#6fd0ff}#lmBox .lmRecV b{min-width:40px;text-align:right;font-variant-numeric:tabular-nums}
#lmBox .lmStat select{min-height:40px}
#lmBox .lmClock{font-variant-numeric:tabular-nums;font-weight:700}
#lmBox .lmClock.rec{color:#ff6b6b}
#lmBox .lmLeg{margin-left:auto;display:flex;gap:10px;align-items:center;color:var(--muted,#a9b1bc)}
#lmBox .lmLeg i{display:inline-block;width:18px;height:4px;border-radius:2px;vertical-align:middle;margin-right:4px}
#lmBox .lmQ{min-height:36px;padding:0 10px;background:#ffe34d;color:#302500;border:0;font-weight:800}
#lmBox .lmCv{position:relative;height:clamp(240px,38dvh,400px);border-radius:14px;overflow:hidden;background:#10161e}
#lmBox .lmCv canvas{width:100%;height:100%;display:block;touch-action:manipulation}
#lmBox .lmMsg{font-size:15px;color:var(--muted,#a9b1bc);min-height:20px}
#lmBox .lmAB button{min-height:52px;font-size:18px}
#lmBox .lmAB button[data-ab=o].on{background:#6fd0ff;color:#05121c}
#lmBox .lmAB button[data-ab=p].on{background:#ffaa00;color:#1a1000}
#lmBox .lmPlay{min-height:54px;font-size:19px;font-weight:800}
#lmBox .lmMix{display:flex;flex-direction:column;gap:10px}
#lmBox .lmMix>div{background:var(--card,#22262c);border:1px solid var(--line,#363c45);border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:6px}
#lmBox .lmMixH{display:flex;justify-content:space-between;font-weight:700}
#lmBox .lmMix input[type=range]{width:100%;height:48px;margin:0;accent-color:var(--accent,#9cc3ff)}
#lmBox .lmSync{display:flex;align-items:center;justify-content:space-between;gap:8px}
#lmBox .lmSync button{min-width:72px;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.15;padding:4px 10px}
#lmBox .lmSync button small{font-size:12px;color:var(--muted,#a9b1bc)}
#lmBox .lmSv{min-width:86px;text-align:center;font-size:19px;font-weight:750;font-variant-numeric:tabular-nums;display:flex;flex-direction:column;align-items:center}
#lmBox .lmSv button{min-height:30px;font-size:13px;padding:0 8px;margin-top:2px}
#lmBox .lmWsCard{background:#262237;border:1px solid #685292;border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:8px}
#lmBox .lmWsT{font-weight:700}
#lmBox .lmWsCard button[data-a=ws]{background:#7041c8;color:#fff;border:0;min-height:54px;font-size:17px;font-weight:750}
#lmBox .lmWsD{font-size:15px;color:#d2c4ed}
html[data-theme=light] #lmBox .lmWsCard{background:#f4f0ff;border-color:#c7b5ee}html[data-theme=light] #lmBox .lmWsCard button[data-a=ws]{background:#6333bc}html[data-theme=light] #lmBox .lmWsD{color:#574174}
#lmBox .lmRec{min-height:62px;border-radius:16px;font-size:21px;font-weight:800;letter-spacing:-.3px;background:#c62832;color:#fff;border:0}
#lmBox .lmRec{position:sticky;bottom:calc(8px + env(safe-area-inset-bottom,0px));z-index:2;box-shadow:0 6px 18px #0009}
#lmBox.has .lmCv,#lmBox.has .lmLeg{display:none}#lmBox.has .lmPB{order:3;grid-template-columns:1fr}#lmBox.has .lmBig{font-size:19px;min-height:60px;white-space:nowrap;padding:0 8px}   /* 녹음 뒤 확인은 보컬 그래프 화면에서만 */
#lmBox.has .lmRec{position:static;box-shadow:none;min-height:50px;background:transparent;border:2px solid #c62832;color:#ff7a82;font-size:18px}html[data-theme=light] #lmBox.has .lmRec{color:#b3202a}
#lmBox{padding-bottom:calc(12px + env(safe-area-inset-bottom,0px))}   /* (12/16 사용자 '버튼 겹치지 않게') 녹음이 끝난 뒤엔 아래 버튼과 겹치지 않게 제자리 */
#lmBox .lmSkip{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:48px;text-align:left}#lmBox .lmSkip::after{content:"";flex:none;width:52px;height:30px;border-radius:15px;background:#465466;box-shadow:inset -22px 0 0 2px #465466,inset 0 0 0 30px #8a94a3;transition:box-shadow .15s}
#lmBox .lmSkip.on{border-color:#ffaa00;color:#ffcf73}#lmBox .lmSkip.on::after{background:#ffaa00;box-shadow:inset 22px 0 0 2px #ffaa00,inset 0 0 0 30px #fff}
#lmBox .lmPB{display:grid;grid-template-columns:1fr 1fr;gap:8px}#lmBox .lmPB>*{min-height:52px;min-width:0}#lmBox .lmBig{background:#1d3446;border-color:#6fd0ff;color:#cfefff;font-weight:750}
#lmBox .lmSync2{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px}#lmBox .lmSync2 small{color:var(--muted,#a9b1bc);font-size:14px;flex:1;min-width:140px}
#lmBox .lmRec.prep{background:#465466}
#lmBox .lmRec.stop{background:#fff;color:#a81724;box-shadow:inset 0 0 0 2px #a81724,0 6px 18px #0009}
#lmBox.rec .lmSkip,#lmBox.rec .lmPB,#lmBox.rec .lmMode,#lmBox.rec .lmRow2,#lmBox.rec .lmKeyRow,#lmBox.rec .lmSetPane,#lmBox.rec .lmAB,#lmBox.rec .lmPlay,#lmBox.rec .lmMix,#lmBox.rec .lmWsCard,#lmBox.rec .lmLeg{display:none!important}
#lmBox.rec .lmGraph{flex:1}#lmBox.rec .lmCv{flex:1;height:auto;min-height:240px}
.lmSheet{position:fixed;left:0;right:0;bottom:0;z-index:9001;background:var(--card,#22262c);color:var(--fg,#eceff3);border-top:1px solid var(--line,#363c45);border-radius:22px 22px 0 0;padding:10px 16px calc(16px + env(safe-area-inset-bottom,0px));max-height:min(420px,60dvh);overflow:auto;box-shadow:0 -8px 30px #0008;font:17px/1.35 system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif}
.lmSongSh{position:fixed;left:0;right:0;bottom:0;z-index:9001;display:flex;flex-direction:column;gap:10px;background:var(--card,#22262c);color:var(--fg,#eceff3);border-top:1px solid var(--line,#424b58);border-radius:24px 24px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom,0px));max-height:85dvh;box-shadow:0 -8px 30px #0008;font:17px/1.35 system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif}
.lmSongSh *{box-sizing:border-box}.lmSongSh button,.lmSongSh input{font:inherit;color:inherit;border:1px solid var(--line,#424b58);border-radius:14px;background:var(--bg,#17191d);width:100%}
.lmSongSh .lmShH{display:flex;align-items:center;justify-content:space-between;gap:8px}.lmSongSh .lmShH b{font-size:22px;font-weight:750}.lmSongSh .lmShH button{width:48px;height:48px;padding:0;flex:none;border-radius:12px}
.lmSongSh .lmFile{min-height:56px;background:#6fd0ff;color:#102431;border:0;font-size:18px;font-weight:750}
.lmSongSh input{min-height:54px;font-size:18px;padding:0 16px}
.lmSongSh .lmSL{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:8px;-webkit-overflow-scrolling:touch}
.lmSongSh .lmSL button{min-height:68px;text-align:left;padding:10px 16px;display:flex;flex-direction:column;justify-content:center;gap:2px;flex:none}
.lmSongSh .lmSL b{font-size:18px;font-weight:700}.lmSongSh .lmSL small{font-size:16px;color:var(--muted,#b5bec9)}
.lmSongSh .lmSL button.on{background:#382e1c;border:2px solid #ffaa00}.lmSongSh .lmSL em{font-style:normal;font-size:14px;font-weight:750;color:#ffaa00}
html[data-theme=light] .lmSongSh .lmSL button.on{background:#fff3d8}html[data-theme=light] .lmSongSh .lmSL em{color:#895000}
.lmTune .lmTT{display:flex;flex-direction:column;gap:2px}.lmTune .lmTT b{font-size:19px}.lmTune .lmTT small,.lmTune .lmTR small{font-size:15px;color:var(--muted,#b5bec9)}
.lmTune .lmTR{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}.lmTune .lmTR>span{font-size:16px;color:var(--muted,#b5bec9);min-width:44px}.lmTune .lmTR>b{font-size:20px}
.lmTune select{font:inherit;color:inherit;min-height:52px;border:1px solid var(--line,#424b58);border-radius:14px;background:var(--bg,#17191d);padding:0 12px;width:100%}
.lmTune{max-height:88dvh;overflow:auto}.lmTune .lmTR>b{font-size:24px;font-weight:700}.lmTune .lmStep{display:grid;grid-template-columns:44px 56px 1fr 56px;align-items:center;gap:8px}.lmTune .lmStep>div b{font-size:23px;font-weight:700}
.lmTune [data-k=go]{position:sticky;bottom:0;min-height:56px;font-size:19px;font-weight:700;flex:none}.lmTune .lmStep>span{min-width:44px;font-size:16px;color:var(--muted,#b5bec9)}.lmTune .lmStep button{width:56px;min-height:52px;font-size:24px;font-weight:800;flex:none}
.lmTune .lmStep>div{flex:1;text-align:center;display:flex;flex-direction:column}.lmTune .lmStep>div b{font-size:20px}.lmTune .lmStep>div small{font-size:14px;color:var(--muted,#b5bec9)}
.lmTune .lmFile:disabled{opacity:.5}
.lmCalB p{margin:0;font-size:17px;line-height:1.5}.lmCalB .lmCalR{font-size:17px;font-weight:700;min-height:24px}
@media (min-width:700px){.lmSongSh{left:50%;right:auto;bottom:auto;top:50%;transform:translate(-50%,-50%);width:min(560px,92vw);max-height:78dvh;border-radius:20px;border:1px solid var(--line,#424b58);padding:24px}.lmSongSh .lmSL button{min-height:64px}}
.lmSheet .lmGrab{width:44px;height:5px;border-radius:3px;background:var(--line,#363c45);margin:0 auto 8px}
.lmSheet .lmShH{display:flex;align-items:center;justify-content:space-between}.lmSheet .lmShH b{font-size:20px;font-weight:750}.lmSheet .lmShH button{width:48px;padding:0}
.lmSheet .lmNotes{display:flex;align-items:flex-end;justify-content:center;gap:18px;margin:4px 0 10px}
.lmSheet .lmNotes>div{display:flex;flex-direction:column;align-items:center}.lmSheet .lmNotes small{font-size:14px;color:var(--muted,#a9b1bc)}
.lmSheet .lmSung{font-size:30px;font-weight:800;color:#6fd0ff}.lmSheet .lmTgt{font-size:36px;font-weight:850;color:#ffaa00}.lmSheet .lmCent{font-size:16px;color:var(--muted,#a9b1bc)}.lmSheet .lmArr{font-size:24px;padding-bottom:8px;color:var(--muted,#a9b1bc)}
html[data-theme=light] .lmSheet .lmSung{color:#00658f}html[data-theme=light] .lmSheet .lmTgt{color:#965000}
.lmSheet .lmGrid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px}
.lmSheet .lmGrid.semi button{min-height:60px;font-size:18px;font-weight:750}.lmSheet .lmGrid.alt button{min-height:50px;font-size:17px}
.lmSheet .lmGrid button.on{background:var(--accent,#9cc3ff);color:var(--on-accent,#10141a)}
.lmSheet .lmNav{display:grid;grid-template-columns:1fr 1.3fr 1fr;gap:10px}.lmSheet .lmNav button{min-height:50px;font-size:16px;white-space:nowrap;padding:0 8px}
@media (min-width:700px){#lmBox{font-size:18px}#lmBox .lmHead{padding-left:24px;padding-right:24px}#lmBox .lmTitle b{font-size:26px}
#lmBox .lmMain{flex-direction:row;flex-wrap:wrap;align-content:flex-start;gap:16px;padding:8px 24px calc(16px + env(safe-area-inset-bottom,0px))}
#lmBox .lmMain>*,#lmBox .lmSide>*{width:100%}#lmBox .lmMode,#lmBox .lmRow2,#lmBox .lmKeyRow,#lmBox .lmAB,#lmBox .lmPB{width:calc(50% - 8px)}
#lmBox .lmRow2 button,#lmBox .lmRow2 select{min-height:54px}#lmBox .lmCv{height:clamp(360px,48dvh,650px)}
#lmBox .lmAB button,#lmBox .lmPlay{min-height:60px}#lmBox .lmMix{flex-direction:row}#lmBox .lmMix>div{flex:1;min-height:100px}
#lmBox .lmRec{min-height:72px;font-size:23px}#lmBox.rec .lmCv{min-height:360px}
.lmSheet.pop{left:auto;right:auto;bottom:auto;width:380px;border-radius:18px;border:1px solid var(--line,#363c45);padding:20px;max-height:none}.lmSheet.pop .lmGrab{display:none}.lmSheet.pop .lmGrid.semi button{min-height:56px}}
@media (min-width:1100px){#lmBox{font-size:17px}#lmBox .lmTitle b{font-size:25px}
#lmBox .lmMain{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:20px;padding:8px 24px 24px;align-items:start}
#lmBox .lmGraph{grid-column:1;grid-row:1;width:auto}#lmBox .lmSide{grid-column:2;grid-row:1;display:flex;flex-direction:column;gap:12px}
#lmBox .lmSide>*{width:100%!important}#lmBox .lmCv{height:min(72dvh,760px)}#lmBox.rec .lmCv{height:min(72dvh,760px);flex:none}
#lmBox button,#lmBox select{min-height:50px}#lmBox .lmAB button,#lmBox .lmPlay{min-height:58px}#lmBox .lmMix{flex-direction:column}#lmBox .lmMix>div{min-height:0}#lmBox .lmRec{min-height:64px;font-size:21px}
.lmSheet.pop{width:350px;padding:16px}.lmSheet.pop .lmGrid.semi button{min-height:50px}}`;

  const GC = { bg: "#10161e", row: "#18222e", rowOut: "#121a24", hline: "#2c3948", vline: "#344456", name: "#d0dae6", nameOut: "#5f6f82", pre: "#6fd0ff", post: "#ffaa00", unsure: "#ffe34d", halo: "#071016", play: "#ffffff" };
  const withTO = (p, ms, what) => Promise.race([p, new Promise((_, j) => setTimeout(() => j(new Error(`${what} — 응답이 없어요`)), Math.max(1000, ms)))]);
  const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

  function open(host) {
    host = host || {};
    if (document.getElementById("lmBox")) return;
    if (!document.getElementById("lmCss")) { const s = document.createElement("style"); s.id = "lmCss"; s.textContent = CSS; document.head.appendChild(s); }
    const box = document.createElement("div"); box.id = "lmBox";
    box.innerHTML = `<div class="lmHead"><div class="lmTitle"><b>레슨 모드</b><small>방금 부른 구간 · 즉석 보정</small></div><button data-a="set" aria-expanded="false">기기 설정</button><button class="lmX" data-a="x" aria-label="닫기">✕</button></div>
<div class="lmMain">
<section class="lmGraph"><div class="lmStat"><span class="lmClock" data-a="clock"></span><label class="lmRecV" hidden>🎧 MR<input type="range" min="0" max="100" data-a="recv" aria-label="녹음 중 MR 음량"><b data-a="recvT"></b></label><select data-a="seg" aria-label="구간" hidden></select><span class="lmLeg" data-a="leg" hidden><span><i style="background:${GC.pre}"></i>보정 전</span><span><i style="background:${GC.post}"></i>보정 후</span><button class="lmQ" data-a="unsure" hidden></button></span></div>
<div class="lmCv"><canvas></canvas></div><div class="lmMsg" role="status"></div></section>
<aside class="lmSide">
<div class="lmSeg2 lmMode" role="group" aria-label="녹음 방식"><button data-m="ear" aria-pressed="false">🎧 이어폰</button><button data-m="spk" aria-pressed="false">🔊 스피커·라이브</button></div>
<div class="lmHint"></div>
<div class="lmRow2"><button data-a="mr">♫ MR 고르기</button><select data-a="key" aria-label="조" hidden></select></div>
<div class="lmKeyRow" hidden><select data-a="stu" aria-label="수강생" hidden></select><div class="lmKey" data-a="keyBox" hidden><button data-a="km" aria-label="MR 키 내리기">−</button><span><b data-a="kv"></b><small data-a="kn"></small></span><button data-a="kp" aria-label="MR 키 올리기">+</button></div></div>
<button class="lmSkip" data-a="skip" hidden aria-pressed="false">⏩ 노래 시작 5초 전부터</button>
<div class="lmSetPane" role="dialog" aria-label="기기 설정" hidden><div class="lmShH"><b>기기 설정</b><button data-a="setx" aria-label="닫기">✕</button></div><label>마이크<select data-a="dev" aria-label="마이크"><option value="">기본 마이크</option></select></label><div class="lmInfo"></div><div><small data-a="latT2"></small><button data-a="cal2">🎯 싱크 자동 맞추기</button></div></div>
<div class="lmSeg2 lmAB" role="group" aria-label="듣기" hidden><button data-ab="o">보정 전</button><button data-ab="p">보정 후</button></div>
<div class="lmPB" hidden><button class="lmPlay" data-a="play" hidden>▶ 듣기</button><button class="lmBig" data-a="big" hidden>🔍 보컬 그래프 화면에서 확인</button></div>
<div class="lmMix" data-a="mix" hidden><div><div class="lmMixH"><span>MR 음량</span><span data-a="mrvT"></span></div><input type="range" min="0" max="100" data-a="mrv" aria-label="MR 음량"></div>
<div data-a="syncBox"><div class="lmMixH"><span>반주 싱크</span></div><div class="lmSync"><button data-a="sm">−10ms<small>반주 앞당김</small></button><span class="lmSv"><span data-a="sv"></span><button data-a="s0">0으로</button></span><button data-a="sp">+10ms<small>반주 늦춤</small></button></div><div class="lmSync2"><small data-a="latT"></small><button data-a="cal">🎯 싱크 자동 맞추기</button></div></div></div>
<div class="lmWsCard" hidden><div class="lmWsT">반주가 섞여 있어요 · 분리 전엔 보정 소리 꺼짐</div><button data-a="ws">☁ 윈드 서버로 분리</button><div class="lmWsD" data-a="wsd"></div><button data-a="wsx" hidden>대기 그만하기</button></div>
<button class="lmRec" data-a="rec">● 녹음 시작</button>
</aside></div>
<input type="file" accept="audio/*" hidden>`;
    document.body.appendChild(box);
    const q = (s) => box.querySelector(s), cv = q("canvas"), g = cv.getContext("2d"), msg = q(".lmMsg"), info = q(".lmInfo"), file = q("input[type=file]");
    const say = (t) => { msg.textContent = t || ""; };
    const S = { mode: LS.get("lm_mode", "ear"), key: null,   /* (12/16 사용자 그림) 조 고르기 칸 없앰 — 조 = 고른 MR의 원키 + 키 조절(MR이 없으면 자동) */ sync: LS.get("lm_sync", 0), mrv: LS.get("lm_mrv", 70), recv: LS.get("lm_recv", 100), recG: null, seg: LS.get("lm_seg", 20),
      ac: null, stream: null, node: null, mr: null, mrSrc: null, recMr: null, rec: false, starting: false, closed: false, runId: 0, takeId: 0, pcm: [], n: 0, fr: [], t0ctx: 0, mrAt0: 0,
      semi: 0, rate: 1, mrOfs: 0, skip: LS.get("lm_skip", true), lat: (() => { const v = LS.get("lm_lat", null); return v && typeof v === "object" && Number.isFinite(v.ms) ? v : null; })(), tuneReq: 0, inLat: 0, tPos: 0, mrBase: null, mrCache: {}, song: null, songKey: null, stu: LS.get("lm_stu", ""), keyBusy: 0, keyMem: null, take: null, view: null, ab: "p", play: null, mg: null, pend: null, sel: null, pk: null, ring: new Float32Array(WIN), rp: 0, hopAcc: 0 };
    if (G.__lmDebug) G.__lmS = S;   // 시험용(브라우저 시험에서만 켬)
    // 뒤로 가기(갤럭시 뒤로 밀기)는 맨 위 하나만: 음표 시트 → 레슨 모드 → 아래 화면 (AGENTS.md 규칙, 코덱스 [67] P1-9)
    const BR = typeof Brand !== "undefined" && Brand.layer ? Brand : null;
    const lessonLy = BR ? BR.layer(() => dispose()) : null;

    // 조 고르기 — 바꾸면 자동 음표만 다시, 강사가 고친 음은 그대로(P1-10)
    const ks = q("[data-a=key]"); ks.innerHTML = `<option value="">조: 자동</option>` + NN.map((n, i) => `<option value="${i}">${n} 장조</option>`).join("") + NN.map((n, i) => `<option value="m${i}">${n} 단조</option>`).join("");
    ks.value = S.key == null ? "" : (S.key.minor ? "m" : "") + S.key.t;
    ks.onchange = () => { const v = ks.value; S.key = v === "" ? null : { t: +v.replace("m", ""), minor: v[0] === "m" }; LS.set("lm_key", S.key); closePicker();
      if (S.view) { S.view.notes = applyEdits(notesOf(S.view.fr, S.key), S.view); rerender(); paint(); } draw(); };
    const modeBtns = box.querySelectorAll(".lmMode button");
    const setMode = (m) => { S.mode = m; LS.set("lm_mode", m); modeBtns.forEach(b => { b.classList.toggle("on", b.dataset.m === m); b.setAttribute("aria-pressed", b.dataset.m === m); }); paint(); };
    modeBtns.forEach(b => b.onclick = () => { if (!S.rec && !S.starting) { setMode(b.dataset.m); if (b.dataset.m === "spk") say("🔊 스피커·라이브 — 반주는 다른 스피커·피아노·기타로 · 녹음 시작만 누르세요"); draw(); } });
    // (12/16 사용자 '기기 설정 버튼에서 바로 풀다운되거나 팝업으로') 버튼 바로 아래 팝업 · ✕·바깥 톡·뒤로 = 닫기
    let setLy = null; const setB = q("[data-a=set]"), setP = q(".lmSetPane");
    const setClose = () => { if (setLy) setLy.close(); else { setP.hidden = true; setB.setAttribute("aria-expanded", "false"); } };
    setB.onclick = () => { if (!setP.hidden) return setClose(); const r = setB.getBoundingClientRect(); setP.style.top = Math.round(r.bottom + 8) + "px"; setP.style.bottom = ""; setP.style.right = Math.max(12, Math.round(G.innerWidth - r.right)) + "px"; setP.hidden = false; setB.setAttribute("aria-expanded", "true"); listDevs(); paint();
      setLy = BR ? BR.layer(() => { setP.hidden = true; setB.setAttribute("aria-expanded", "false"); setLy = null; }) : null; };
    q("[data-a=setx]").onclick = setClose;
    box.addEventListener("pointerdown", (e) => { if (!setP.hidden && !setP.contains(e.target) && !setB.contains(e.target) && !(e.target.closest && e.target.closest(".lmSongSh"))) setClose(); });
    // MR (녹음 중엔 못 바꿈 — 그 녹음의 MR은 take에 따로 보관)
    // (12/16 사용자 '곡서랍의 곡의 엠알도 쓸 수 있게') MR = 곡서랍 곡(서버가 나눈 반주) 또는 기기 파일
    // (12/16 사용자 'MR을 고르는 화면에서 이미 키가 자동 인식 · 거기서 트랜스포즈 키, 템포 조절') 곡을 고르면 설정 창(원키 · 수강생 · 키 · 템포) → '이 설정으로 쓰기'
    q("[data-a=mr]").onclick = () => { if (S.rec || S.starting) return; if (typeof host.songs === "function") songSheet(); else file.click(); };
    let listShut = null;
    function songSheet() {
      if (document.querySelector(".lmSongSh:not(.lmTune)")) return;
      const sh = document.createElement("div"); sh.className = "lmSongSh";
      sh.innerHTML = `<div class="lmShH"><b>MR 고르기</b><button data-k="x" aria-label="닫기">✕</button></div><button data-k="file" class="lmFile">📁 기기 파일에서 고르기</button>
<input data-k="q" placeholder="🔍 곡서랍에서 찾기"><div class="lmSL"><small>곡서랍 목록 불러오는 중…</small></div>`;
      document.body.appendChild(sh);
      const ly = BR ? BR.layer(() => { sh.remove(); if (listShut === shut) listShut = null; }) : null, shut = () => ly ? ly.close() : (sh.remove(), listShut = null);
      listShut = shut;
      sh.querySelector("[data-k=x]").onclick = shut;
      sh.querySelector("[data-k=file]").onclick = () => file.click();   // (12/16 사용자 '닫기 = 직전 화면') 목록은 그대로 두고 그 위에 MR 설정 창 → ✕ 하면 목록으로
      let L = [];
      const last = LS.get("lm_song", null), paint_ = () => { const qq = sh.querySelector("[data-k=q]").value.trim().toLowerCase(), F = L.filter(x => !qq || `${x.title} ${x.artist}`.toLowerCase().includes(qq)).slice(0, 80);
        sh.querySelector(".lmSL").innerHTML = F.length ? F.map(x => { const k = keyOfName(x.key, x.mode); return `<button data-i="${L.indexOf(x)}"${last && last.mr === x.mr ? ' class="on"' : ""}>${last && last.mr === x.mr ? "<em>✓ 최근 고른 곡</em>" : ""}<b>${esc(x.title)}</b><small>${esc([x.artist, k ? "원키 " + keyLabel(k) : ""].filter(Boolean).join(" · "))}</small></button>`; }).join("") : `<small>${L.length ? "찾는 곡이 없어요" : "곡서랍에 MR이 준비된 곡이 없어요 · 곡서랍 탭을 한 번 열면 목록이 생겨요"}</small>`;
        sh.querySelectorAll("[data-i]").forEach(b => b.onclick = () => tuneSheet(L[+b.dataset.i])); };
      sh.querySelector("[data-k=q]").oninput = paint_;
      Promise.resolve().then(() => host.songs()).then((r) => { L = (r || []).filter(x => x && x.mr); if (last) L.sort((a, b) => (b.mr === last.mr) - (a.mr === last.mr)); paint_(); }).catch(() => { sh.querySelector(".lmSL").innerHTML = "<small>곡서랍 목록을 못 불러왔어요 · 기기 파일로 골라 주세요</small>"; });
    }
    file.onchange = () => { const f = file.files[0]; file.value = ""; if (!f) return; tuneSheet({ title: f.name.replace(/\.[^.]+$/, ""), file: f }); };
    // 설정 창: 목록 위에 겹쳐 열림 — 닫기·뒤로 = 목록으로(직전 화면) · 쓰기 = 둘 다 닫고 레슨 화면
    function tuneSheet(it) {
      document.querySelectorAll(".lmTune").forEach(x => x.remove());
      const sh = document.createElement("div"); sh.className = "lmSongSh lmTune";
      sh.innerHTML = `<div class="lmShH"><b>MR 설정</b><button data-k="x" aria-label="닫기">✕</button></div>
<div class="lmTT"><b>${esc(it.title)}</b><small data-k="st">${it.buf ? "" : it.file ? "MR 읽는 중…" : "곡서랍에서 MR 받는 중…"}</small></div>
<div class="lmTR"><span>원키</span><b data-k="ok">…</b><small data-k="os"></small></div>
${stuList.length ? `<select data-k="stu" aria-label="수강생"><option value="">수강생: 고르지 않음</option>${stuList.map(x => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join("")}</select>` : ""}
${canKey ? `<div class="lmStep"><span>키</span><button data-k="km" aria-label="키 내리기">−</button><div><b data-k="kv"></b><small data-k="kn"></small></div><button data-k="kp" aria-label="키 올리기">+</button></div>
<div class="lmStep"><span>템포</span><button data-k="tm" aria-label="느리게">−</button><div><b data-k="tv"></b><small data-k="tn"></small></div><button data-k="tp" aria-label="빠르게">+</button></div>` : ""}
<button class="lmFile" data-k="go" disabled>이 설정으로 쓰기</button>`;
      document.body.appendChild(sh);
      const ly = BR ? BR.layer(() => sh.remove()) : null, shut = () => ly ? ly.close() : sh.remove(), $ = (k) => sh.querySelector(`[data-k=${k}]`);
      $("x").onclick = shut;
      const id = it.file ? "f:" + it.file.name : it.mr, same = !!(S.song && S.song.id === id && S.mrBase),
        T = { semi: same ? S.semi : 0, rate: same ? S.rate : 1, buf: null, key: same ? S.songKey : keyOfName(it.key, it.mode), src: same ? (S.song.keySrc || "") : it.key ? "곡서랍 분석" : "", stu: S.stu, touched: same };   // 코덱스 [69]: 같은 곡은 지금 값으로 · 수강생은 '쓰기'에서 확정
      const show = () => { if (!sh.isConnected) return; $("ok").textContent = T.key ? keyLabel(T.key) : T.buf ? "알 수 없음" : "인식 중…"; $("os").textContent = T.key ? `(${T.src})` : "";
        if (canKey) { $("kv").textContent = T.semi ? `${T.semi > 0 ? "+" : ""}${T.semi} 반음` : "원키 그대로"; $("kn").textContent = T.key && T.semi ? `${keyLabel(T.key)} → ${keyLabel(shiftKey(T.key, T.semi))}` : "";
          $("tv").textContent = T.rate === 1 ? "원래 빠르기" : `${Math.round(T.rate * 100)}%`; $("tn").textContent = it.bpm ? `약 ${Math.round(it.bpm * T.rate)} BPM` : "";
          $("km").disabled = T.semi <= -12; $("kp").disabled = T.semi >= 12; $("tm").disabled = T.rate <= 0.7 + 1e-9; $("tp").disabled = T.rate >= 1.3 - 1e-9; }
        $("go").disabled = !T.buf; };
      const loadMem = async () => { const who = T.stu, m = who ? (await memLoad()).data[`${who}|${id}`] : null; if (!sh.isConnected || who !== T.stu || T.touched) return;   // 늦게 온 기억이 강사가 고른 값을 덮지 않게
        T.semi = m && Number.isFinite(m.semi) ? m.semi : 0; T.rate = m && Number.isFinite(m.rate) ? m.rate : 1; show(); if (m) $("st").textContent = `${(stuList.find(x => x.id === who) || {}).name || ""} · 지난번 설정을 불러왔어요`; };
      if ($("stu")) { $("stu").value = T.stu; $("stu").onchange = () => { T.stu = $("stu").value; T.touched = false; loadMem(); }; }
      const touch = (f) => () => { T.touched = true; f(); show(); };
      if (canKey) { $("km").onclick = touch(() => { T.semi = Math.max(-12, T.semi - 1); }); $("kp").onclick = touch(() => { T.semi = Math.min(12, T.semi + 1); });
        $("tm").onclick = touch(() => { T.rate = Math.max(0.7, Math.round((T.rate - 0.05) * 100) / 100); }); $("tp").onclick = touch(() => { T.rate = Math.min(1.3, Math.round((T.rate + 0.05) * 100) / 100); }); }
      show(); if (!same) loadMem();
      (async () => { try { await ensureAc(); const buf = it.buf || await S.ac.decodeAudioData(it.file ? await it.file.arrayBuffer() : await (await withTO(host.readBlob(it.mr), 60000, "MR 받기")).arrayBuffer()); if (!sh.isConnected || S.closed) return;
          T.buf = buf; $("st").textContent = `MR ${mmss(buf.duration)}${it.vstart > 6 ? ` · 노래 시작 ${mmss(it.vstart)}` : ""}`;
          if (!T.key) { show(); await new Promise(r => setTimeout(r, 30)); T.key = detectKey(buf); T.src = "MR에서 자동 인식 · 대략"; }
          show(); } catch (e) { if (sh.isConnected) $("st").textContent = "MR을 못 받았어요 — " + (e && e.message || e); } })();
      $("go").onclick = async () => { if (!T.buf) return; shut(); if (listShut) listShut();
        if (T.stu !== S.stu) { S.stu = T.stu; LS.set("lm_stu", S.stu); stuSel.value = S.stu; }
        q("[data-a=mr]").textContent = "♫ " + it.title.slice(0, 16); if (!String(id).startsWith("f:")) LS.set("lm_song", { mr: it.mr, title: it.title });
        await setMrBase(T.buf, { id, title: it.title, key: T.key, keySrc: T.src, vstart: +it.vstart || 0, bpm: +it.bpm || 0 }, { semi: T.semi, rate: T.rate }); };
    }
    // ── MR 키(트랜스포즈)·템포 — 수강생마다 다른 키 · 곡 원키와 연동 · 수강생×곡별로 기억 (사용자 12/16 '수강생에 따라 트랜스포즈') ──
    //   MR만 옮김(반주는 포먼트 보정 없음 — AGENTS.md 키 규칙) · 곡서랍과 같은 엔진(songdeck songRenderKey) · 녹음 최대 길이만큼만 만들어 빠르게
    const canKey = typeof host.renderKey === "function";
    const keyLabel = (k) => k ? `${NN[((k.t % 12) + 12) % 12]} ${k.minor ? "단조" : "장조"}` : "";
    const shiftKey = (k, d) => k ? { t: (((k.t + d) % 12) + 12) % 12, minor: k.minor } : k;
    const memKey = () => S.stu && S.song ? `${S.stu}|${S.song.id}` : "";
    let memP = null;   // 코덱스 [69] P1: 드라이브에서 한 번만 읽고 모두 같은 결과를 기다림
    function memLoad() { return memP || (memP = (async () => { const loc = LS.get("lm_keys", {}) || {}; let K = { data: loc };
      if (host.keyMem && host.keyMem.load) try { const r = await host.keyMem.load(); if (r && r.data) K = { id: r.id, data: Object.assign({}, loc, r.data) }; } catch {}
      if (S.keyMem) Object.assign(K.data, S.keyMem.data); S.keyMem = K; LS.set("lm_keys", K.data); return K; })()); }
    let memT = 0;
    function memSave() { const k = memKey(); if (!k) return; if (!S.keyMem) S.keyMem = { data: LS.get("lm_keys", {}) || {} }; if (S.semi || S.rate !== 1) S.keyMem.data[k] = { semi: S.semi, rate: S.rate, at: new Date().toISOString().slice(0, 10) }; else delete S.keyMem.data[k];
      LS.set("lm_keys", S.keyMem.data); clearTimeout(memT); if (host.keyMem && host.keyMem.save) memT = setTimeout(memFlush, 1500); }
    let memQ = Promise.resolve();   // 저장은 차례로(같은 파일을 두 번 만들지 않게) · 실패하면 알리고 30초 뒤 한 번 더
    function memFlush(retry) { memQ = memQ.then(() => host.keyMem.save(S.keyMem.data, S.keyMem.id)).then((id) => { if (id) S.keyMem.id = id; }, () => { if (S.closed) return; if (!retry) { say("수강생 키 기억을 드라이브에 못 저장했어요 — 이 기기엔 남아 있고 30초 뒤 다시 저장해요"); setTimeout(() => memFlush(true), 30000); } }); }
    const skipFrom = () => S.skip && S.song && S.song.vstart > 6 ? +Math.max(0, S.song.vstart - 5 * S.rate).toFixed(2) : 0;   // 노래 시작 실제 5초 전(템포 반영 · 원곡 초)
    async function setMrBase(buf, song, tune) {
      S.mrBase = buf; S.mr = null; S.mrCache = {}; S.song = song; S.songKey = song.key || null; S.semi = 0; S.rate = 1;
      let t = tune; if (!t) { t = { semi: 0, rate: 1 }; if (S.stu) { const m = (await memLoad()).data[memKey()]; if (m) t = { semi: Number.isFinite(m.semi) ? m.semi : 0, rate: Number.isFinite(m.rate) ? m.rate : 1 }; } }
      if (S.songKey) { S.key = S.songKey; LS.set("lm_key", S.key); syncKeySel(); }
      await applyTune(t.semi, t.rate, !tune);
      if (!S.keyBusy) say(`MR 준비됨 · ‘${song.title}’${S.songKey ? ` · 원키 ${keyLabel(S.songKey)}` : ""}${S.semi ? ` · 키 ${S.semi > 0 ? "+" : ""}${S.semi}` : ""}${S.rate !== 1 ? ` · 템포 ${Math.round(S.rate * 100)}%` : ""} · ${S.mode === "ear" ? "녹음을 누르면 같이 재생돼요" : "🎧 이어폰 모드에서 재생돼요"}`);
    }
    // 키·템포·시작점을 바꾸면 그 MR을 만듦(원래 그대로면 원본을 그 자리부터 재생)
    // 코덱스 [69] P1: 요청 번호(tuneReq)는 늘기만 · 성공한 뒤에만 기억 저장 · 실패하면 조·음표·MR 모두 이전으로
    function setKeyBy(dd) { if (!dd || !S.key) return; S.key = shiftKey(S.key, dd); LS.set("lm_key", S.key); syncKeySel(); if (S.view) { closePicker(); S.view.notes = applyEdits(notesOf(S.view.fr, S.key), S.view); rerender(); } }
    function cachePut(k, b) { delete S.mrCache[k]; S.mrCache[k] = b; const ks_ = Object.keys(S.mrCache); while (ks_.length > 3) delete S.mrCache[ks_.shift()]; }   // 만든 MR은 최근 3개만
    async function applyTune(n, r, quiet) {
      n = Math.max(-12, Math.min(12, n | 0)); r = Math.max(0.7, Math.min(1.3, +r || 1)); const pS = S.semi, pR = S.rate, pMr = S.mr, pOfs = S.mrOfs;
      S.semi = n; S.rate = r; setKeyBy(n - pS); const my = ++S.tuneReq;
      const done = (buf, ofs) => { S.mr = buf; S.mrOfs = ofs; S.keyBusy = 0; if (!quiet) memSave(); paint(); draw(); };
      if (!S.mrBase) return done(null, 0);
      const from = skipFrom(), ck = `${n}|${r}|${from}`;
      if ((!n && r === 1) || !canKey) return done(S.mrBase, from);
      if (S.mrCache[ck]) { const b_ = S.mrCache[ck]; cachePut(ck, b_); return done(b_, 0); }
      S.keyBusy = 1; S.mr = null; paint(); draw(); say(`MR 만드는 중… (키 ${n > 0 ? "+" : ""}${n} · 템포 ${Math.round(r * 100)}%)`);
      const base = S.mrBase;
      try { const sr = base.sampleRate, i0 = Math.min(base.length - 1, Math.round(from * sr)), L = Math.min(base.length - i0, Math.round((MAX_TAKE + 5) * r * sr));
        let src = base; if (i0 > 0 || L < base.length) { await ensureAc(); src = S.ac.createBuffer(base.numberOfChannels, L, sr); for (let c = 0; c < base.numberOfChannels; c++) src.copyToChannel(base.getChannelData(c).subarray(i0, i0 + L), c); }
        const t0 = performance.now(), out = await withTO(host.renderKey(src, n, r), 120000, "MR 만들기"); if (S.closed || my !== S.tuneReq || S.mrBase !== base) return;
        cachePut(ck, out); done(out, 0); say(`MR 준비됨(${((performance.now() - t0) / 1000).toFixed(1)}초) · 키 ${n > 0 ? "+" : ""}${n} · 템포 ${Math.round(r * 100)}%${S.key ? ` · 조 ${keyLabel(S.key)}` : ""}`);
      } catch (e) { if (S.closed || my !== S.tuneReq || S.mrBase !== base) return;
        S.semi = pS; S.rate = pR; setKeyBy(pS - n); if (!pMr) { setKeyBy(-pS); S.semi = 0; S.rate = 1; } S.mr = pMr || S.mrBase; S.mrOfs = pMr ? pOfs : skipFrom(); S.keyBusy = 0; paint(); draw();
        say("MR을 못 바꿨어요 — 그 전 설정 그대로예요 · " + (e && e.message || e)); }
    }
    // 지금 음표를 맞출 조: 이어폰 = 고른 MR의 조 · 스피커·라이브 = 그 녹음에서 자동 인식한 조(곡서랍 MR과 무관)
    function kNow() { const T = S.take; return T && T.mode === "spk" ? (S.view && S.view.key) || null : S.mode === "spk" ? null : S.key; }
    function syncKeySel() { ks.value = S.key == null ? "" : (S.key.minor ? "m" : "") + S.key.t; }
    const stuSel = q("[data-a=stu]"), stuList = typeof host.students === "function" ? (host.students() || []) : [];
    const stuName = () => (stuList.find(x => x.id === S.stu) || {}).name || "";
    if (stuList.length) { stuSel.hidden = false; stuSel.innerHTML = `<option value="">수강생: 고르지 않음</option>` + stuList.map(x => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join(""); if (!stuList.some(x => x.id === S.stu)) S.stu = ""; stuSel.value = S.stu; }
    stuSel.onchange = async () => { S.stu = stuSel.value; LS.set("lm_stu", S.stu); if (!S.song) return paint(); const m = S.stu ? (await memLoad()).data[memKey()] : null; await applyTune(m && Number.isFinite(m.semi) ? m.semi : 0, m && Number.isFinite(m.rate) ? m.rate : 1, true);
      say(S.stu ? `${stuName()} · ‘${S.song.title}’ 키 ${S.semi > 0 ? "+" : ""}${S.semi}${S.rate !== 1 ? ` · 템포 ${Math.round(S.rate * 100)}%` : ""}${m ? " (지난번 기억)" : ""}` : ""); };
    q("[data-a=km]").onclick = () => { if (!S.keyBusy && !S.rec) applyTune(S.semi - 1, S.rate); };
    q("[data-a=kp]").onclick = () => { if (!S.keyBusy && !S.rec) applyTune(S.semi + 1, S.rate); };
    q("[data-a=kv]").parentNode.onclick = () => { if (S.rec || !S.song || !S.mrBase) return; tuneSheet({ title: S.song.title, mr: S.song.id, key: S.songKey ? NN[S.songKey.t] + (S.songKey.minor ? "m" : "") : "", vstart: S.song.vstart, bpm: S.song.bpm, buf: S.mrBase }); };
    q("[data-a=skip]").onclick = () => { if (S.rec || S.keyBusy) return; S.skip = !S.skip; LS.set("lm_skip", S.skip); applyTune(S.semi, S.rate, true); };
    if (S.stu) memLoad();
    // 마이크 목록
    const dev = q("[data-a=dev]");
    const listDevs = async () => { try { const ds = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === "audioinput"); const cur = LS.get("lm_dev", ""); dev.innerHTML = `<option value="">기본 마이크</option>` + ds.map((d, i) => `<option value="${d.deviceId}">${(d.label || "마이크 " + (i + 1)).slice(0, 30)}</option>`).join(""); dev.value = ds.some(d => d.deviceId === cur) ? cur : ""; } catch {} };
    dev.onchange = () => LS.set("lm_dev", dev.value);
    listDevs();
    // 지연(초): 자동 맞추기로 잰 값 > 앱 설정의 출력 지연(수동) > 기기가 알려 주는 값(출력 + 마이크)
    // 코덱스 [69] P1: 자동 맞춤 값은 그때의 마이크·출력 지연(50ms 단위)과 함께 기억 — 이어폰을 바꾸면 기기 값으로 돌아가고 다시 맞추라고 안내
    const latSig = () => `${dev.value || "기본"}|${S.ac ? Math.round(((+S.ac.outputLatency || 0) + (+S.ac.baseLatency || 0)) * 20) : "?"}`;
    const latOk = () => !!(S.lat && (!S.ac || S.lat.sig === latSig()));
    const latS = () => { if (latOk()) return S.lat.ms / 1000; let o = 0; try { const m = BR && BR.outLatMode ? BR.outLatMode() : "auto"; if (m !== "auto") o = m / 1000; } catch {} if (!o && S.ac) o = (+S.ac.outputLatency || 0) + (+S.ac.baseLatency || 0); return Math.min(0.8, o + S.inLat); };
    async function ensureAc() { if (!S.ac) S.ac = new (G.AudioContext || G.webkitAudioContext)({ latencyHint: "interactive" }); if (S.ac.state !== "running") try { await S.ac.resume(); } catch {} return S.ac; }

    // ── 녹음 ── (P1-1: 마이크 허용을 기다리는 동안 닫거나 연달아 눌러도 마이크가 남지 않게)
    async function start() {
      if (S.starting || S.rec || S.closed) return;
      S.starting = true; const id = ++S.runId; closePicker(); setClose(); const tf = document.getElementById("tuneFs"); if (tf) { const x = tf.querySelector(".tfX"); if (x) x.click(); } stopPlay(); S.pend = null; S.take = null; S.view = null; S.sel = null; paint();
      let stream = null;
      try {
        await ensureAc(); if (S.closed || id !== S.runId) return;
        stream = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: dev.value ? { exact: dev.value } : undefined, echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: { ideal: 1 } } });
        if (S.closed || id !== S.runId) { stream.getTracks().forEach(t => t.stop()); return; }
        const ac = S.ac, sr = ac.sampleRate; S.stream = stream; listDevs();
        const tr = stream.getAudioTracks()[0], st = tr.getSettings ? tr.getSettings() : {};
        info.textContent = `${tr.label || "마이크"} · 자동 음량 ${st.autoGainControl === false ? "끔" : st.autoGainControl ? "켜짐(정확도↓)" : "확인 불가"} · 잡음 제거 ${st.noiseSuppression === false ? "끔" : st.noiseSuppression ? "켜짐" : "확인 불가"}`;
        S.inLat = st.latency > 0 && st.latency < 1 ? st.latency : 0;
        tr.onended = () => { if (S.rec) { stop(); say("마이크 연결이 끊겼어요 — 여기까지만 남았어요"); } };
        const src = ac.createMediaStreamSource(stream), node = ac.createScriptProcessor(1024, 1, 1), mute = ac.createGain(); mute.gain.value = 0;
        S.pcm = []; S.n = 0; S.fr = []; S.rp = 0; S.hopAcc = 0; S.ring.fill(0); S.t0ctx = -1; S.takeId++;
        node.onaudioprocess = (e) => { if (!S.rec) return; const x = e.inputBuffer.getChannelData(0); if (S.t0ctx < 0) S.t0ctx = e.playbackTime - x.length / sr;
          if (S.n + x.length > MAX_TAKE * sr) { stop(); say(`${MAX_TAKE / 60}분까지 녹음돼요 — 여기서 멈췄어요`); return; }
          const base = S.n; S.pcm.push(new Float32Array(x));
          for (let i = 0; i < x.length; i++) { S.ring[S.rp] = x[i]; S.rp = (S.rp + 1) % WIN; if (++S.hopAcc >= HOP) { S.hopAcc = 0; frame(sr, base + i + 1); } }   // P1-2: 칸마다 실제 표본 자리로 시각
          S.n += x.length; };
        src.connect(node); node.connect(mute); mute.connect(ac.destination); S.node = { src, node, mute };
        S.rec = true; S.recMr = S.mode === "ear" ? S.mr : null;
        S.recOfs = S.recMr && S.mrOfs < S.recMr.duration - 1 ? S.mrOfs : 0;   // 노래 시작 5초 전부터(원본 MR일 때 그 자리부터)
        if (S.recMr) { const b = ac.createBufferSource(); b.buffer = S.recMr; const rg = ac.createGain(); rg.gain.value = S.recv / 100; b.connect(rg); rg.connect(ac.destination); S.recG = rg; S.mrAt0 = ac.currentTime + 0.05; b.start(S.mrAt0, S.recOfs); S.mrSrc = b; }
        else S.mrAt0 = null;
        say(""); loop();
      } catch (e) { try { stream && stream.getTracks().forEach(t => t.stop()); } catch {} S.stream = null; if (!S.closed) say("마이크를 쓸 수 없어요 — 브라우저 주소창의 마이크 허용을 켜 주세요"); }
      finally { S.starting = false; paint(); }
    }
    const lin = new Float32Array(WIN);
    function frame(sr, end) { if (end < WIN) return;   // 창이 다 차기 전엔 건너뜀(윈드 서버 분리 뒤 다시 잰 것과 시간 기준이 같게)
      for (let i = 0; i < WIN; i++) lin[i] = S.ring[(S.rp + i) % WIN]; let e = 0; for (let i = 0; i < WIN; i += 4) e += lin[i] * lin[i]; const rms = Math.sqrt(e / (WIN / 4));
      const r = rms > 0.004 ? yin(lin, sr, 0.15) : null, m = r && r.clarity > 0.75 && r.freq > 70 && r.freq < 1100 ? f2m(r.freq) : null;
      const t = (end - WIN / 2) / sr; S.fr.push({ t, m: m == null ? null : leapOk(S.fr, S.fr.length, t, m) ? m : null, m0: m, rms }); }
    function stopMic() { try { S.node && (S.node.src.disconnect(), S.node.node.disconnect(), S.node.mute.disconnect()); } catch {} S.node = null; try { S.stream && S.stream.getTracks().forEach(t => t.stop()); } catch {} S.stream = null;
      if (S.mrSrc) { try { S.mrSrc.stop(); } catch {} S.mrSrc = null; } S.recG = null; }
    function stop() {
      if (!S.rec) return; S.rec = false; stopMic(); if (S.closed) return;
      const sr = S.ac.sampleRate, all = new Float32Array(S.n); let o = 0; for (const c of S.pcm) { all.set(c, o); o += c.length; } S.pcm = [];
      // 녹음 0초 = MR 몇 초 지점인지(이어폰 모드): 마이크 첫 표본 시각 − MR 시작 시각(음수면 마이크가 먼저)
      // (12/16 사용자 '반주랑 싱크가 너무 멀어') 학생 귀에 MR이 닿는 지연(이어폰·블루투스) + 목소리가 마이크로 들어오는 지연만큼 MR을 앞당겨 맞춤
      const lat = latS();
      S.take = { id: S.takeId, pcm: all, sr, fr: S.fr, mrOff: S.mrAt0 != null && S.t0ctx >= 0 ? S.t0ctx - S.mrAt0 + S.recOfs - lat : null, lat, mode: S.mode, mr: S.recMr || null, edits: [] };
      S.recMr = null;
      // (12/16 사용자 '곡서랍 MR 안 쓰고 다른 스피커로 틀거나 피아노·기타를 직접 치면서') 스피커·라이브 = 곡서랍 MR·키와 무관 → 조는 이번 녹음(반주가 섞인 소리)에서 자동 인식

      if (S.n < sr * 1.5) { S.take = null; say("너무 짧아요 — 조금 더 불러 주세요"); paint(); draw(); return; }
      makeView(); paint();
      if (S.take && S.take.mode === "spk" && S.view && !S.view.sep && host.lmFolder && host.upload) setTimeout(() => { if (S.view && !S.rec && !S.closed && !S.pend) { q("[data-a=ws]").click(); if (S.view.notes.length) openBig(); } }, 60);   // (12/16 사용자 '분리 기다리는 동안 그래프 볼 수 있게') 분리 전 그래프(대략)를 바로 띄우고, 분리가 끝나면 목소리만의 그래프로 바꿔 띄움 · 그 사이 고친 음은 그대로 옮겨 붙음   // 스피커·라이브: 멈추면 바로 윈드 서버 분리 → 끝나면 보컬 그래프 화면
      else if (S.view && S.view.notes.length && G.Tune && G.Tune.openFull) setTimeout(() => { if (S.view && !S.rec && !S.closed) openBig(); }, 60);   // (12/16 사용자 '확인할 땐 보컬 그래프와 같은 화면') 멈추면 바로 그 화면 · ✕·뒤로 = 레슨 화면
    }
    // 강사가 고친 음표 = 녹음 전체 기준 표본 자리로 기억 → 구간·조를 바꿔도 다시 붙임(P1-10)
    const absOf = (V, nt) => [V.a + Math.round(V.fr[nt.a].t * V.sr), V.a + Math.round(V.fr[Math.min(V.fr.length - 1, nt.b - 1)].t * V.sr)];
    function applyEdits(notes, V) { const E = S.take ? S.take.edits : []; if (!E.length) return notes;
      for (const nt of notes) { const [s0, s1] = absOf(V, nt), c = (s0 + s1) / 2; for (let k = E.length - 1; k >= 0; k--) { const e = E[k]; if (c >= e.s0 && c <= e.s1) { nt.tg = e.tg; nt.unsure = false; nt.edited = true; break; } } }
      return notes; }
    function remember(nt) { const V = S.view, T = S.take; if (!V || !T) return; const [s0, s1] = absOf(V, nt); T.edits = T.edits.filter(e => e.s1 < s0 || e.s0 > s1); T.edits.push({ s0, s1, tg: nt.tg }); nt.edited = true; }
    // 멈춘 뒤: 마지막 N초 → 음표 → 보정
    function makeView(voc, mrBuf) {
      const T = S.take; if (!T) return; const sr = T.sr, segS = Math.min(S.seg, T.pcm.length / sr), a = Math.max(0, T.pcm.length - Math.round(segS * sr));
      let x = T.pcm.subarray(a), fr;
      if (voc) { x = voc; fr = trackOffline(voc, sr); } else fr = T.fr.filter(f => f.t >= a / sr).map(f => ({ ...f, t: f.t - a / sr }));
      fr = despike(fr);
      const t0 = performance.now();
      // (12/16 사용자 '피아노·기타를 직접 치면서' · 코덱스 [70] P1) 스피커·라이브 = 이 구간 소리(분리됐으면 반주)에서 조를 따로 인식 · 애매하면 '조 미확정'(가까운 반음으로만 맞춤)
      let vk = null; if (T.mode === "spk") { const src = mrBuf && mrBuf.getChannelData ? mrBuf : { sampleRate: sr, numberOfChannels: 1, length: x.length, duration: x.length / sr, getChannelData: () => x }; const k = detectKey(src); vk = k && !k.amb ? k : null; }
      S.view = { x, sr, fr, notes: [], a, segS, mrBuf: mrBuf || null, sep: !!voc, ms: 0, key: vk };
      S.view.notes = applyEdits(notesOf(fr, kNow()), S.view); S.sel = null;
      rerender(); S.view.ms = performance.now() - t0;
      const notes = S.view.notes, unsure = notes.filter(n => n.unsure && n.tg == null).length;
      say(!notes.length ? "목소리가 잘 안 들렸어요 — 기기 설정에서 마이크를 확인하거나 조금 가까이에서 불러 주세요"
        : `방금 ${segS.toFixed(0)}초 · 음표 ${notes.length}개${unsure ? ` · 확인할 음 ${unsure}개(보컬 그래프 화면에서 정하기)` : ""} · 보정 ${(S.view.ms / 1000).toFixed(1)}초${T.mode === "spk" && !voc ? " · 반주가 섞인 임시 보정" : ""}`);
      S.ab = "p"; paint(); draw();
    }
    function trackOffline(x, sr) { const fr = [], buf = new Float32Array(WIN); for (let i = 0; i + WIN <= x.length; i += HOP) { buf.set(x.subarray(i, i + WIN)); let e = 0; for (let k = 0; k < WIN; k += 4) e += buf[k] * buf[k]; const rms = Math.sqrt(e / (WIN / 4)), r = rms > 0.004 ? yin(buf, sr, 0.15) : null; fr.push({ t: (i + WIN / 2) / sr, m: r && r.clarity > 0.75 && r.freq > 70 && r.freq < 1100 ? f2m(r.freq) : null, rms }); } return fr; }
    function rerender() {   // 항상 원본(V.x)에서 다시 — 여러 번 고쳐도 소리가 닳지 않음
      const V = S.view; if (!V) return;
      // (12/16 사용자 '반주 소리도 떨려 · 스피커일 땐 분리 없이 보정?') 스피커·라이브는 마이크에 반주가 섞임 → 분리 전엔 소리를 고치지 않음(반주까지 음이 바뀌므로) · 분리되면 목소리만 보정
      if (S.take && S.take.mode === "spk" && !V.sep) { V.y = V.x; return; }
      const { x, sr, fr, notes } = V, n = x.length, f0 = new Float32Array(n), rat = new Float32Array(n).fill(1), dt = HOP / sr;
      for (let k = 0; k < fr.length; k++) { const f = fr[k].m == null ? 0 : 440 * 2 ** ((fr[k].m - 69) / 12), i0 = Math.max(0, Math.round((fr[k].t - dt / 2) * sr)), i1 = Math.min(n, Math.round((fr[k].t + dt / 2) * sr)); for (let i = i0; i < i1; i++) f0[i] = f; }
      const R = Math.round(0.03 * sr);
      for (const nt of notes) { if (nt.tg == null) continue; const sh = nt.tg - nt.c; if (Math.abs(sh) < 0.03) continue; const r0 = 2 ** (sh / 12), i0 = Math.max(0, Math.round(fr[nt.a].t * sr - dt / 2 * sr)), i1 = Math.min(n, Math.round(fr[Math.min(fr.length - 1, nt.b - 1)].t * sr + dt / 2 * sr));
        for (let i = i0; i < i1; i++) { const w = Math.min(1, (i - i0) / R, (i1 - i) / R); rat[i] = 2 ** (Math.log2(r0) * Math.max(0, w)); } }
      V.y = pvPsola(x, sr, f0, rat);
    }

    // ── 듣기: 보정 전/후 + MR(같은 자리) — 목소리와 반주를 같은 끝 시각에 멈춤(P1-3·4) ──
    function stopPlay() { if (S.play) { S.play.forEach(s => { try { s.onended = null; s.stop(); } catch {} }); S.play = null; S.mg = null; } if (!S.closed) paint(); }
    async function play(from, until) {
      stopPlay(); const V = S.view, T = S.take; if (!V || !T) return; const ac = await ensureAc(); if (S.view !== V || S.closed) return;
      const sr = V.sr, dur = V.x.length / sr, off = Math.max(0, Math.min(dur, from || 0)), end = Math.min(dur, until != null ? until : dur), remain = end - off; if (remain <= 0.02) return;
      const vb = ac.createBuffer(1, V.x.length, sr); vb.copyToChannel(S.ab === "p" ? V.y : V.x, 0);
      const at = ac.currentTime + 0.06, endAt = at + remain, srcs = [];
      const v = ac.createBufferSource(); v.buffer = vb; v.connect(ac.destination); v.start(at, off); v.stop(endAt); srcs.push(v);
      const mg = ac.createGain(); mg.gain.value = S.mrv / 100; mg.connect(ac.destination);
      const mrPlay = (buf, mo) => { const delay = Math.max(0, -mo), mOff = Math.max(0, mo); if (mOff >= buf.duration || at + delay >= endAt) return; const m = ac.createBufferSource(); m.buffer = buf; m.connect(mg); m.start(at + delay, mOff); m.stop(endAt); srcs.push(m); };
      if (V.mrBuf) mrPlay(V.mrBuf, off);
      else if (T.mr && T.mrOff != null) mrPlay(T.mr, T.mrOff + V.a / sr + off - S.sync / 1000);
      S.play = srcs; S.mg = mg; S.playAt = at - off; S.playEnd = end;
      v.onended = () => { if (S.play === srcs) { S.tPos = 0; srcs.forEach(s => { try { s.stop(); } catch {} }); S.play = null; S.mg = null; paint(); draw(); } };
      paint(); loop();
    }
    function paint() {
      if (S.closed) return;
      const rec = q("[data-a=rec]"), has = !!S.view && !S.rec && !S.starting, T = S.take, V = S.view;
      box.classList.toggle("rec", S.rec || S.starting); box.classList.toggle("spk", S.mode === "spk"); box.classList.toggle("has", has);
      { const sk = q("[data-a=skip]"); sk.hidden = !(S.song && S.song.vstart > 6 && S.mode === "ear" && S.mrBase); sk.classList.toggle("on", !!S.skip); sk.setAttribute("aria-pressed", !!S.skip);
        sk.textContent = `노래 시작 5초 전부터${S.skip ? ` (${mmss(skipFrom())})` : ""}`;
        q("[data-a=big]").hidden = !has || !(G.Tune && G.Tune.openFull); q(".lmPB").hidden = !has;
        q("[data-a=latT2]").textContent = `이어폰 지연 보정: ${Math.round(latS() * 1000)}ms${latOk() ? "(자동 맞춤)" : S.lat ? "(이어폰이 바뀐 것 같아요 — 다시 맞춰 주세요)" : "(기기 값)"} — MR과 목소리가 어긋나면 한 번 맞춰 주세요`;
        q("[data-a=latT]").textContent = `MR 지연 보정 ${Math.round(((T && T.lat != null) ? T.lat : latS()) * 1000)}ms${latOk() ? "(자동 맞춤)" : S.lat ? "(이어폰이 바뀐 듯 — 다시 맞추기)" : "(기기 값)"}`; }
      rec.textContent = S.starting ? "마이크 준비 중…" : S.rec ? "■ 멈추고 보정하기" : has || T ? "● 다시 녹음" : "● 녹음 시작";
      rec.classList.toggle("stop", S.rec); rec.classList.toggle("prep", S.starting); rec.disabled = S.starting;
      q("[data-a=mr]").disabled = q("[data-a=set]").disabled = S.rec || S.starting;
      { const kb = q("[data-a=keyBox]"), row = q(".lmKeyRow"); kb.hidden = !(canKey && S.mrBase); row.hidden = kb.hidden && q("[data-a=stu]").hidden;
        q("[data-a=kv]").textContent = S.keyBusy ? "만드는 중…" : `MR 키 ${S.semi > 0 ? "+" : ""}${S.semi}`;
        q("[data-a=kn]").textContent = S.rate !== 1 ? `템포 ${Math.round(S.rate * 100)}%` : S.songKey ? `원키 ${keyLabel(S.songKey).replace(" ", "")}` : "";
        
        q("[data-a=km]").disabled = q("[data-a=kp]").disabled = !!S.keyBusy || S.rec || S.starting; }
      if (!S.rec) rec.disabled = S.starting || !!S.keyBusy;
      q(".lmHint").textContent = S.rec ? (S.mode === "ear" ? (S.recMr ? "🎧 이어폰 · MR 재생 중" : "🎧 이어폰 · MR 없이 녹음 중") : "🔊 스피커·라이브 · 반주와 함께 녹음 중")
        : S.mode === "ear" ? "반주는 이어폰으로, 목소리만 녹음해요." : "다른 스피커·피아노·기타 반주와 함께 녹음해요. 조는 녹음에서 자동으로 알아내요.";
      q(".lmAB").hidden = true;   /* (12/16 사용자 '이 버튼 삭제') 보정 전/후는 보컬 그래프 화면에서만 — 듣기는 그 화면에서 고른 쪽 */ q("[data-a=play]").hidden = true;   /* (12/16 사용자 '듣기 버튼도 삭제 · 무조건 그래프 화면에 들어가서 확인') */ q("[data-a=play]").textContent = S.play ? "■ 멈춤" : "▶ 듣기";
      box.querySelectorAll(".lmAB button").forEach(b => b.classList.toggle("on", b.dataset.ab === S.ab));
      const segSel = q("[data-a=seg]"), len = T ? T.pcm.length / T.sr : 0, opts = SEGS.filter(s => s < len + 0.5);
      segSel.hidden = !has || opts.length < 2 || !!(V && V.sep);
      if (!segSel.hidden) { const want = opts.map(s => `<option value="${s}">최근 ${s}초</option>`).join(""); if (segSel.innerHTML !== want) segSel.innerHTML = want; segSel.value = String(opts.includes(S.seg) ? S.seg : opts[opts.length - 1]); }
      const un = has ? V.notes.filter(n => n.unsure && n.tg == null).length : 0;
      q("[data-a=leg]").hidden = !has; q("[data-a=unsure]").hidden = !un; q("[data-a=unsure]").textContent = `? 확인할 음 ${un}개`;
      const wsShow = has && T && T.mode === "spk" && !V.sep; q(".lmWsCard").hidden = !wsShow;
      q("[data-a=ws]").disabled = !!S.pend; q("[data-a=wsx]").hidden = !S.pend;
      if (wsShow && !S.pend) q("[data-a=wsd]").textContent = `선택한 ${Math.round(V.segS)}초 녹음만 전송해요 · 하루 뒤 서버에서 지워요`;
      const showMix = has && ((V && V.mrBuf) || (T && T.mr && T.mrOff != null)); q("[data-a=mix]").hidden = !showMix;
      q("[data-a=sv]").textContent = (S.sync > 0 ? "+" : "") + S.sync + "ms"; q("[data-a=mrv]").value = S.mrv; q("[data-a=mrvT]").textContent = S.mrv + "%";
      q("[data-a=syncBox]").hidden = !!(V && V.mrBuf);   // 서버가 나눈 반주는 이미 같은 자리 — 싱크 글자까지 숨김
      clock();
    }
    // (12/16 사용자 '여기에 엠알 볼륨 조절 슬라이더') 녹음 중 이어폰 MR 음량 — 바로 바뀜 · 기억(다시 듣기 MR 음량과는 따로)
    q("[data-a=recv]").oninput = (e) => { S.recv = +e.target.value; LS.set("lm_recv", S.recv); q("[data-a=recvT]").textContent = S.recv + "%"; if (S.recG) try { S.recG.gain.setTargetAtTime(S.recv / 100, S.ac.currentTime, 0.02); } catch {} };
    function clock() { { const rv = q(".lmRecV"), on = !!(S.rec && S.recMr); if (rv.hidden === on) { rv.hidden = !on; q("[data-a=recv]").value = S.recv; q("[data-a=recvT]").textContent = S.recv + "%"; } } const c = q("[data-a=clock]"); c.classList.toggle("rec", S.rec); c.textContent = S.rec && S.ac ? `● 녹음 중 ${mmss(S.n / S.ac.sampleRate)} / ${mmss(MAX_TAKE)}` : ""; }
    { const segSel = q("[data-a=seg]"); segSel.onchange = () => { S.seg = +segSel.value; LS.set("lm_seg", S.seg); closePicker(); stopPlay(); S.pend = null; makeView(); }; }
    q("[data-a=rec]").onclick = () => S.rec ? stop() : start();
    q("[data-a=play]").onclick = () => S.play ? stopPlay() : play(0);
    box.querySelectorAll(".lmAB button").forEach(b => b.onclick = () => { const was = S.play ? S.ac.currentTime - S.playAt : null, until = S.play ? S.playEnd : null; S.ab = b.dataset.ab; if (was != null) play(was, until); else paint(); draw(); });
    q("[data-a=mrv]").oninput = (e) => { S.mrv = +e.target.value; LS.set("lm_mrv", S.mrv); q("[data-a=mrvT]").textContent = S.mrv + "%"; if (S.mg) try { S.mg.gain.setTargetAtTime(S.mrv / 100, S.ac.currentTime, 0.02); } catch {} };
    const syncSet = (v) => { S.sync = Math.max(-500, Math.min(500, v)); LS.set("lm_sync", S.sync); paint(); if (S.play) play(S.ac.currentTime - S.playAt, S.playEnd); };
    q("[data-a=sm]").onclick = () => syncSet(S.sync - 10); q("[data-a=sp]").onclick = () => syncSet(S.sync + 10); q("[data-a=s0]").onclick = () => syncSet(0);
    // (12/16 사용자 '반주랑 싱크가 너무 멀어') 싱크 자동 맞추기: 이어폰의 딸깍 소리에 맞춰 '따!' 8번 → 소리를 낸 시각 − 딸깍 시각의 중앙값 = 이 기기·이어폰의 지연(노래할 때와 같은 조건)
    q("[data-a=cal]").onclick = () => calib(); q("[data-a=cal2]").onclick = () => calib();   // 코덱스 [69] P1: 기기 설정 위에 쌓음(✕ = 기기 설정으로)
    function calib() {
      if (S.rec || S.starting || document.querySelector(".lmCalB")) return; stopPlay();
      const sh = document.createElement("div"); sh.className = "lmSongSh lmTune lmCalB";
      sh.innerHTML = `<div class="lmShH"><b>싱크 자동 맞추기</b><button data-k="x" aria-label="닫기">✕</button></div>
<p>노래할 때 쓰는 <b>이어폰을 낀 채</b>, 딸깍 소리에 맞춰 <b>‘따!’</b> 하고 짧게 소리 내 주세요(10번 · 약 8초).</p><div class="lmCalR" data-k="r" role="status">${latOk() ? `지금: ${S.lat.ms}ms(자동 맞춤)` : `지금: ${Math.round(latS() * 1000)}ms(기기 값)`}</div>
<button class="lmFile" data-k="go">▶ 시작</button><button data-k="rs"${S.lat ? "" : " hidden"}>기기 값으로 되돌리기</button>`;
      document.body.appendChild(sh);
      let run = 0; const ly = BR ? BR.layer(() => { run++; sh.remove(); }) : null, shut = () => ly ? ly.close() : (run++, sh.remove()), $ = (k) => sh.querySelector(`[data-k=${k}]`);
      $("x").onclick = shut; $("rs").onclick = () => { const was = latS(); S.lat = null; LS.set("lm_lat", null); if (S.take && S.take.mrOff != null) { S.take.mrOff += S.take.lat - latS(); S.take.lat = latS(); } void was; $("r").textContent = `기기 값으로 돌렸어요: ${Math.round(latS() * 1000)}ms`; $("rs").hidden = true; paint(); };
      $("go").onclick = async () => {
        const my = ++run; $("go").disabled = true; let stream = null, node = null, srcN = null;
        try { const ac = await ensureAc(), sr = ac.sampleRate;
          stream = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: dev.value ? { exact: dev.value } : undefined, echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); if (my !== run) return;
          const tr = stream.getAudioTracks()[0], stt = tr.getSettings ? tr.getSettings() : {}; S.inLat = stt.latency > 0 && stt.latency < 1 ? stt.latency : 0;
          srcN = ac.createMediaStreamSource(stream); node = ac.createScriptProcessor(1024, 1, 1); const mute = ac.createGain(); mute.gain.value = 0; const pcm = []; let t0 = -1;
          node.onaudioprocess = (e) => { const x = e.inputBuffer.getChannelData(0); if (t0 < 0) t0 = e.playbackTime - x.length / sr; pcm.push(new Float32Array(x)); };
          srcN.connect(node); node.connect(mute); mute.connect(ac.destination);
          const N = 10, gap = 0.75, c0 = ac.currentTime + 1, clicks = [];
          for (let i = 0; i < N; i++) { const at = c0 + i * gap, o = ac.createOscillator(), gn = ac.createGain(); o.frequency.value = i % 4 ? 1200 : 1800; gn.gain.setValueAtTime(0, at); gn.gain.linearRampToValueAtTime(0.6, at + 0.003); gn.gain.exponentialRampToValueAtTime(0.001, at + 0.06); o.connect(gn); gn.connect(ac.destination); o.start(at); o.stop(at + 0.08); clicks.push(at); }
          for (let i = 0; i < N; i++) { await new Promise(r => setTimeout(r, i ? gap * 1000 : 1000)); if (my !== run) return; $("r").textContent = `딸깍에 맞춰 ‘따!’ · ${i + 1} / ${N}`; }
          await new Promise(r => setTimeout(r, 900)); if (my !== run) return;
          const n = pcm.reduce((a, c) => a + c.length, 0), x = new Float32Array(n); let o_ = 0; for (const c of pcm) { x.set(c, o_); o_ += c.length; }
          const H = 128, E = new Float32Array(Math.floor(n / H)); for (let i = 0; i < E.length; i++) { let s2 = 0; for (let k = 0; k < H; k++) s2 += x[i * H + k] ** 2; E[i] = Math.sqrt(s2 / H); }
          // 코덱스 [69] P1: 딸깍마다 따로 찾으면 지연이 클 때(블루투스 0.45초+) 앞 '따'를 다음 딸깍에 씀 → 소리 시작점을 모두 찾고, 모든 딸깍에 가장 잘 맞는 한 지연을 고름
          const so = Array.from(E).sort((a, b) => a - b), floor = so[Math.floor(so.length * 0.2)] || 1e-4, th = Math.max(floor * 5, (so[Math.floor(so.length * 0.98)] || 0) * 0.3), on = []; let lastJ = -1e9;
          for (let j = 1; j < E.length; j++) if (E[j] >= th && E[j - 1] < th && (j - lastJ) * H / sr > 0.25) { on.push(t0 + j * H / sr); lastJ = j; }
          const near = (tg) => { let m = null; for (const o of on) if (m == null || Math.abs(o - tg) < Math.abs(m - tg)) m = o; return m; };
          let best = null; for (let L = -0.1; L <= 0.8 + 1e-9; L += 0.005) { let c = 0, er = 0; for (let i = 2; i < N; i++) { const o = near(clicks[i] + L); if (o != null && Math.abs(o - clicks[i] - L) < 0.06) { c++; er += Math.abs(o - clicks[i] - L); } } if (!best || c > best.c || (c === best.c && er < best.er)) best = { L, c, er }; }
          const offs = []; if (best) for (let i = 2; i < N; i++) { const o = near(clicks[i] + best.L); if (o != null && Math.abs(o - clicks[i] - best.L) < 0.06) offs.push(o - clicks[i]); }
          if (offs.length < 5) throw new Error("소리가 잘 안 들렸어요 — 조금 더 크게 ‘따!’ 해 주세요");
          offs.sort((a, b) => a - b); const med = offs[offs.length >> 1], mad = offs.map(v => Math.abs(v - med)).sort((a, b) => a - b)[offs.length >> 1];
          if (mad > 0.06) throw new Error("박자가 조금 고르지 않았어요 — 한 번 더 해 주세요");
          S.lat = { ms: Math.round(Math.max(0, Math.min(0.8, med)) * 1000), sig: latSig() }; LS.set("lm_lat", S.lat); S.sync = 0; LS.set("lm_sync", 0);
          if (S.take && S.take.mrOff != null) { S.take.mrOff += S.take.lat - S.lat.ms / 1000; S.take.lat = S.lat.ms / 1000; }   // 방금 녹음도 바로 다시 맞춤
          $("r").textContent = `✓ 맞췄어요: ${S.lat.ms}ms · 다음 녹음부터 MR이 목소리에 맞춰져요`; $("rs").hidden = false; paint();
        } catch (e) { if (my === run) $("r").textContent = (e && e.message) || "마이크를 쓸 수 없어요"; }
        finally { try { srcN && srcN.disconnect(); node && node.disconnect(); } catch {} try { stream && stream.getTracks().forEach(t => t.stop()); } catch {} if (my === run && sh.isConnected) { $("go").disabled = false; $("go").textContent = "▶ 다시 하기"; } }
      };
    }
    q("[data-a=unsure]").onclick = () => openBig();
    q("[data-a=x]").onclick = () => closeLesson();

    // ── 윈드 서버 분리(예비) — 요청마다 녹음·구간을 묶어 두고, 다른 녹음이 되면 결과를 버림(P1-5) · 단계별 시간 제한(P1-8) ──
    q("[data-a=wsx]").onclick = () => { S.pend = null; say("기다리기를 그만뒀어요 — 이 기기의 녹음은 그대로예요"); paint(); };
    // (12/16 사용자 '그래프 화면에도 분리 진행 상황') 보컬 그래프 화면(#tuneFs)이 떠 있으면 위쪽 가운데에 같은 진행 글을 띄움 · 끝나면 사라짐
    // 코덱스 [71] 디자인: 파형 띠 바로 아래·그래프 위에 가로 띠 한 줄(그래프를 가리지 않음) · 진행=보라 · 완료=초록 3초 · 실패=빨강 8초 · 구름 아이콘만 천천히 깜빡
    //   st = "run"|"ok"|"err" · 숫자 = 걸린 초 · 좁은 화면(380px 미만)은 줄인 글
    let wsBT = 0;
    function wsBadge(st, sec, note) { const tf = document.getElementById("tuneFs"); let b = document.getElementById("lmWsBadge"); clearTimeout(wsBT);
      if (!tf || st == null) { if (b) b.remove(); return; }
      const box = tf.querySelector(".tfBox"), cvb = tf.querySelector(".tfCvBox");
      if (!b || !tf.contains(b)) { if (b) b.remove(); b = document.createElement("div"); b.id = "lmWsBadge"; b.setAttribute("role", "status"); b.setAttribute("aria-live", "polite");
        if (box && cvb && cvb.parentNode === box) box.insertBefore(b, cvb); else tf.appendChild(b); try { G.dispatchEvent(new Event("resize")); } catch {} }
      const nar = (G.innerWidth || 400) < 380, s_ = Math.max(0, Math.round(sec || 0));
      const [ic, tx] = st === "ok" ? ["✓", nar ? `분리 완료 · ${s_}초` : `분리 완료 · ${s_}초 걸렸어요`] : st === "err" ? ["⚠", "분리 실패 · 녹음은 그대로 있어요"] : ["☁", (nar ? `분리 중 · ${s_}초` : `목소리와 반주 분리 중 · ${s_}초`) + (note ? ` · ${note}` : "")];
      b.className = st; b.innerHTML = ""; const i_ = document.createElement("span"); i_.className = "ic"; i_.textContent = ic; b.append(i_, document.createTextNode(" " + tx));
      if (st !== "run") wsBT = setTimeout(() => { const x = document.getElementById("lmWsBadge"); if (x) { x.classList.add("out"); setTimeout(() => { if (x.classList.contains("out")) { x.remove(); try { G.dispatchEvent(new Event("resize")); } catch {} } }, 260); } }, st === "ok" ? 3000 : 8000); }
    let wsT0 = 0; const sayW = (t, note) => { say(t); wsBadge("run", (Date.now() - wsT0) / 1000, note); };
    q("[data-a=ws]").onclick = async () => {
      const V = S.view, T = S.take; if (!V || !T || S.pend) return;
      if (!host.lmFolder || !host.upload) { sayW("이 화면에선 윈드 서버에 보낼 수 없어요(선생님 앱에서 열어 주세요)"); return; }
      const rid = new Date().toISOString().replace(/\D/g, "").slice(2, 14) + Math.random().toString(36).slice(2, 5), t0 = Date.now(), deadline = t0 + 240000;
      const job = { rid, takeId: T.id, a: V.a, len: V.x.length }; S.pend = job; wsT0 = t0; paint();
      const alive = () => !S.closed && S.pend === job && S.take && S.take.id === job.takeId && S.view && S.view.a === job.a && S.view.x.length === job.len && !S.view.sep;
      const left = (ms) => Math.min(ms, deadline - Date.now()), el = () => Math.round((Date.now() - t0) / 1000);
      try {
        sayW(`녹음 ${Math.round(V.segS)}초를 보내고 있어요`);
        const fd = await withTO(host.lmFolder(), left(15000), "레슨모드 폴더 찾기"); if (!alive()) return;
        const wavId = await withTO(host.upload(fd, `구간_${rid}.wav`, wav16(V.x, V.sr)), left(60000), "녹음 올리기"); if (!alive()) return;
        const reqId = await withTO(host.writeJSON(fd, `요청_${rid}.json`, { v: 1, status: "queued", at: new Date().toISOString(), sec: +(V.x.length / V.sr).toFixed(1), wav_id: wavId || null }), left(15000), "요청 쓰기");
        let miss = 0;
        for (;;) {
          if (!alive()) return;
          if (Date.now() > deadline) throw new Error("4분 넘게 답이 없어요 — 윈드 서버가 켜져 있는지 확인해 주세요");
          await new Promise(r => setTimeout(r, 3000)); if (!alive()) return;
          let r; try { r = await withTO(host.readJSON(reqId), left(15000), "상태 확인"); miss = 0; } catch (e) { if (++miss >= 4 || Date.now() > deadline) throw e; continue; }   // 잠깐 끊긴 건 다시
          if (!alive()) return;
          if (r.status === "done") { sayW("분리한 소리를 가져오고 있어요"); const ac = await ensureAc();
            const [vb, mb] = await Promise.all([withTO(host.readBlob(r.vocal_id), left(45000), "목소리 받기"), withTO(host.readBlob(r.mr_id), left(45000), "반주 받기")]); if (!alive()) return;
            const voc = await ac.decodeAudioData(await vb.arrayBuffer()), mr = await ac.decodeAudioData(await mb.arrayBuffer()); if (!alive()) return;
            closePicker(); stopPlay(); S.pend = null; makeView(voc.getChannelData(0).slice(), mr); say(msg.textContent + ` · 분리 완료 ${el()}초 · 목소리만 보정했어요`);
            { const tf = document.getElementById("tuneFs"), x_ = tf && tf.querySelector(".tfX"); if (x_) x_.click(); const sec_ = el(); setTimeout(() => { if (!S.closed && S.view && S.view.sep && !S.rec) { openBig(); setTimeout(() => wsBadge("ok", sec_), 50); } }, x_ ? 400 : 60); }   // 완료 띠는 새 화면이 열린 뒤(코덱스 [71])   // 분리 전 화면이 열려 있으면 닫고 분리된 목소리로 다시
            return; }
          if (r.status === "error") throw new Error(r.error || "윈드 서버 오류");
          sayW(r.status === "working" ? `목소리와 반주를 나누고 있어요 · ${el()}초` : `윈드 서버 응답 대기 · ${el()}초${el() > 60 ? " (윈드 서버가 꺼져 있거나 바쁠 수 있어요)" : ""}`, r.status !== "working" && el() > 60 ? "윈드 서버 꺼짐?" : "");
        }
      } catch (e) { if (S.pend === job && !S.closed) { const t = "분리에 실패했어요. 기기의 녹음은 그대로 있어요 — " + (e && e.message || e); say(t); wsBadge("err"); } }
      finally { if (S.pend === job) { S.pend = null; paint(); } }
    };
    function wav16(x, sr) { const n = x.length, b = new ArrayBuffer(44 + n * 2), d = new DataView(b), w = (o, s) => { for (let i = 0; i < s.length; i++) d.setUint8(o + i, s.charCodeAt(i)); };
      w(0, "RIFF"); d.setUint32(4, 36 + n * 2, true); w(8, "WAVE"); w(12, "fmt "); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, sr, true); d.setUint32(28, sr * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); w(36, "data"); d.setUint32(40, n * 2, true);
      for (let i = 0; i < n; i++) d.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x[i])) * 32767, true); return new Blob([b], { type: "audio/wav" }); }

    // ── 그래프 ──
    let raf = 0, hit = [];
    function loop() { cancelAnimationFrame(raf); const step = () => { if (S.closed) return; draw(); if (S.rec) clock(); if (S.rec || S.play) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); }
    function draw() {
      if (S.closed) return;
      const dpr = G.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight, cw = Math.round(W * dpr), ch = Math.round(H * dpr); if (!W || !H) return; if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = GC.bg; g.fillRect(0, 0, W, H); hit = [];
      const V = !S.rec && S.view, fr = V ? V.fr : S.fr, span = V ? V.segS : 8, tEnd = V ? V.segS : (S.n / (S.ac ? S.ac.sampleRate : 48000)), t0 = V ? 0 : S.rec && S.recMr ? tEnd - 6 : Math.max(0, tEnd - span);   // MR과 녹음할 땐 앞으로 나올 2초의 MR 파형도 보이게
      const ms = fr.filter(f => f.m != null && f.t >= t0).map(f => f.m); let mid = ms.length ? ms.slice().sort((a, b) => a - b)[ms.length >> 1] : 64; mid = Math.round(mid);
      const pad = W >= 700, L = pad ? 52 : 44, B = 20, top = 18, lo = mid - 9, hi = mid + 9, y = (m) => H - B - (m - lo) / (hi - lo) * (H - B - top), x = (t) => L + (t - t0) / span * (W - L - 8), rowH = (H - B - top) / (hi - lo);
      const K_ = kNow(), sc = K_ ? (K_.minor ? MIN : MAJ).map(k => (k + K_.t) % 12) : null;
      g.font = `${pad ? 16 : 13}px system-ui`; g.textBaseline = "middle";
      for (let m = lo; m <= hi; m++) { const inS = !sc || sc.includes(((m % 12) + 12) % 12); g.fillStyle = inS ? GC.row : GC.rowOut; g.fillRect(L, y(m) - rowH / 2 + 0.5, W - L, rowH - 1); g.fillStyle = inS ? GC.name : GC.nameOut; g.fillText(m2n(m), 4, y(m)); }
      g.strokeStyle = GC.hline; g.lineWidth = 1; g.beginPath(); g.moveTo(L, H - B + 0.5); g.lineTo(W, H - B + 0.5); g.stroke();
      { const stp = span > 30 ? 10 : 5; g.font = "12px system-ui"; g.fillStyle = GC.name; g.textBaseline = "alphabetic";
        for (let s = Math.ceil(t0 / stp) * stp; s <= t0 + span + 1e-6; s += stp) { if (s < 0) continue; const X = x(s); g.strokeStyle = GC.vline; g.beginPath(); g.moveTo(X + 0.5, top); g.lineTo(X + 0.5, H - B); g.stroke(); g.fillText(`${Math.round(s)}초`, Math.min(W - 30, X + 2), H - 5); } g.textBaseline = "middle"; }
      { const mw = mrWave(V, tEnd); if (mw) { const wv = pkOf(mw.buf), bh = Math.max(32, Math.min(56, (H - B - top) * 0.18)), by = H - B - 6, LT = document.documentElement.dataset.theme === "light", n8 = span / wv.hop, bw = Math.max(2, (W - L - 8) / n8 - 1);   // (12/16 사용자 '보컬 그래프 화면처럼 MR 파형이 아래쪽에 반투명으로')
        for (let X = L; X < W - 8; X += bw + 1) { const tt = t0 + (X - L) / (W - L - 8) * span, i = Math.floor(mw.pos(tt) / wv.hop); if (i < 0 || i >= wv.pk.length) continue; const h = wv.pk[i] * bh; g.fillStyle = LT ? (tt <= mw.now ? "rgba(75,85,100,.4)" : "rgba(75,85,100,.26)") : (tt <= mw.now ? "rgba(200,205,215,.5)" : "rgba(200,205,215,.32)"); g.fillRect(X, by - h, bw, h); } } }
      if (V) for (const nt of V.notes) { const a = x(V.fr[nt.a].t), b = x(V.fr[Math.min(V.fr.length - 1, nt.b - 1)].t), qq = nt.unsure && nt.tg == null, tg = nt.tg != null ? nt.tg : Math.round(nt.c), yy = y(tg), w = Math.max(4, b - a);
        g.fillStyle = qq ? "rgba(255,227,77,.14)" : Math.abs((nt.tg ?? nt.c) - nt.c) > 0.12 ? "rgba(244,114,182,.28)" : "rgba(74,222,128,.22)";
        g.beginPath(); g.roundRect ? g.roundRect(a, yy - rowH / 2, w, rowH, 4) : g.rect(a, yy - rowH / 2, w, rowH); g.fill();
        if (qq || nt === S.sel) { g.strokeStyle = nt === S.sel ? GC.play : GC.unsure; g.lineWidth = 2; g.stroke(); }
        if (qq) { const cx = Math.min(W - 13, a + 12), cy = Math.max(13, yy - rowH / 2 - 13); g.fillStyle = GC.unsure; g.beginPath(); g.arc(cx, cy, 12, 0, Math.PI * 2); g.fill(); g.fillStyle = "#302500"; g.font = "900 17px system-ui"; g.textAlign = "center"; g.fillText("?", cx, cy + 1); g.textAlign = "start"; }
        hit.push({ a, b, yy, nt }); }
      const wSel = pad && W < 1100 ? 3.5 : 3, wCmp = pad && W < 1100 ? 2 : 1.8;
      const path = (col, wd, sh) => { g.strokeStyle = col; g.lineWidth = wd; g.lineJoin = g.lineCap = "round"; g.beginPath(); let on = false, pm = 0;
        for (let i = 0; i < fr.length; i++) { const f = fr[i]; if (f.t < t0 || f.m == null) { on = false; continue; } let m = f.m; if (sh) { const d = sh(i); if (d != null) m += d; } const X = x(f.t), Y = y(m); if (on && Math.abs(m - pm) < 1.5) g.lineTo(X, Y); else g.moveTo(X, Y); on = true; pm = m; } g.stroke(); };
      if (V) { const shOf = (i) => { const nt = V.notes.find(n => i >= n.a && i < n.b); return nt && nt.tg != null ? nt.tg - nt.c : 0; };
        if (S.ab === "p") { path(GC.pre, wCmp); path(GC.halo, wSel + 3, shOf); path(GC.post, wSel, shOf); } else { path(GC.post, wCmp, shOf); path(GC.halo, wSel + 3); path(GC.pre, wSel); } }
      else { path(GC.halo, wSel + 3); path(GC.pre, wSel); }
      if (S.play && V) { const pt = S.ac.currentTime - S.playAt, X = x(pt); g.fillStyle = GC.play; g.fillRect(X - 1, top - 6, 2, H - B - top + 6); }
      if (!fr.length && !S.rec) { g.fillStyle = GC.name; g.font = `${pad ? 17 : 15}px system-ui`; g.textAlign = "center"; g.fillText(S.mode === "ear" ? "녹음을 누르면 여기에 음정 선이 그려져요" : "반주와 함께 녹음 → 멈춘 뒤 확인", (W + L) / 2, H / 2); g.textAlign = "start"; }
    }
    function mrWave(V, tEnd) {   // 그래프 시각 t → MR 버퍼 안 자리
      if (S.rec) return S.recMr && S.t0ctx >= 0 ? { buf: S.recMr, pos: (t) => t + S.t0ctx - S.mrAt0 + S.recOfs - latS(), now: tEnd } : null;
      const now = S.play && S.ac ? S.ac.currentTime - S.playAt : -1;
      if (V) { if (V.mrBuf) return { buf: V.mrBuf, pos: (t) => t, now }; const T = S.take; return T && T.mr && T.mrOff != null ? { buf: T.mr, pos: (t) => T.mrOff + V.a / V.sr + t - S.sync / 1000, now } : null; }
      return S.mode === "ear" && S.mr ? { buf: S.mr, pos: (t) => S.mrOfs + t, now: -1 } : null; }
    // 짧은 음표도 누르기 쉽게: 최소 44×44 범위, 겹치면 손가락에 가장 가까운 음표
    cv.addEventListener("click", (e) => { if (!S.view || S.rec) return; const r = cv.getBoundingClientRect(), X = e.clientX - r.left, Y = e.clientY - r.top;
      let best = null, bd = 1e9; for (const o of hit) { const cx = (o.a + o.b) / 2, hw = Math.max(22, (o.b - o.a) / 2); if (Math.abs(X - cx) > hw || Math.abs(Y - o.yy) > 22) continue; const d = Math.hypot(X < o.a ? o.a - X : X > o.b ? X - o.b : 0, Y - o.yy); if (d < bd) { bd = d; best = o; } }
      if (best) pick(best.nt); });

    // ── 확인 = 보컬 그래프 화면 그대로(tune.js 전체화면) — (12/16 사용자 '보컬 그래프에서 그대로 따오면 · 블롭 가사·하단 가사만 빼고
    //    왼쪽 피아노·다크/라이트·음정 보정창·박자 도트는 다 살려') 가사는 넘기지 않음 · 고친 음은 이 녹음의 음표(T.edits)에 그대로 반영 ──
    const curT = () => S.play && S.ac ? Math.max(0, S.ac.currentTime - S.playAt) : S.tPos;
    // 코덱스 [69] P1: 고침·개수·되돌리기 모두 같은 구간 판정(음표와 0.02초 넘게 겹치면) · 고친 뒤 그래프 점(보정·목표)도 다시 계산
    const ntIn = (V, nt, a, b) => Math.min(b, V.fr[Math.min(V.fr.length - 1, nt.b - 1)].t) - Math.max(a, V.fr[nt.a].t) > 0.02;
    function bigPts(V) { return V.fr.map((f, i) => { const nt = V.notes.find(n => i >= n.a && i < n.b), sh = nt && nt.tg != null ? nt.tg - nt.c : 0, tg = nt ? (nt.tg != null ? nt.tg : Math.round(nt.c)) : null;
      return [+f.t.toFixed(4), f.m == null ? null : Math.round(f.m * 100), f.m == null ? null : Math.round((f.m + sh) * 100), f.m == null || tg == null ? null : Math.round(tg * 100)]; }); }
    function bigSync() { const V = S.view; rerender(); big.vb = null; if (big.cv && big.V === V) big.cv.pts = bigPts(V); paint(); draw(); if (S.play) play(curT()); }
    function lmFix(list) { const V = S.view; if (!V) return; let n = 0;
      for (const f of list) for (const nt of V.notes) { if (!ntIn(V, nt, f.t0, f.t1)) continue;
        nt.tg = f.off ? null : f.midi == null ? nt.auto : Math.round(+f.midi * 100) / 100; nt.unsure = false; remember(nt); n++; }
      if (n) bigSync(); }
    const big = { vb: null };
    function openBig() {
      const V = S.view, Tu = G.Tune; if (!V || S.rec || !Tu || !Tu.openFull || document.getElementById("tuneFs")) return; closePicker(); stopPlay(); S.tPos = 0;
      const pts = bigPts(V);
      const cv = { v: 2, fps: V.sr / HOP, levels: [3], target: true, pts, dur: V.segS, ...(kNow() ? { key: { name: keyLabel(kNow()).replace(" ", ""), tonic: kNow().t, mode: kNow().minor ? "minor" : "major" } } : {}) };
      big.cv = cv; big.V = V;
      let wave = null; const mw = mrWave(V, 0);
      if (mw && S.ac) { const n = V.x.length, sr = V.sr, src = mw.buf, s0 = Math.round(mw.pos(0) * src.sampleRate); wave = S.ac.createBuffer(1, n, sr); const d = wave.getChannelData(0), a = src.getChannelData(0), k = src.sampleRate / sr;
        for (let i = 0; i < n; i++) { const j = s0 + Math.round(i * k); d[i] = j >= 0 && j < a.length ? a[j] : 0; } }
      const vbuf = () => { if (big.vb && big.vb.y === V.y) return big.vb.b; const b = S.ac.createBuffer(1, V.y.length, V.sr); b.copyToChannel(V.y, 0); big.vb = { y: V.y, b }; return b; };
      const o = { title: `레슨 모드 · 방금 ${Math.round(V.segS)}초${S.take && S.take.mode === "spk" && !V.sep ? " · 분리 전(대략 · 보정 소리 꺼짐)" : ""}`, teacher: true, notes: () => [],
        paused: () => !S.play, play: () => { if (S.play) { S.tPos = curT(); stopPlay(); } else play(S.tPos >= V.segS - 0.05 ? 0 : S.tPos); },
        mode: () => S.ab, setMode: (m) => { const t = S.play ? curT() : null; S.ab = m === "o" ? "o" : "p"; if (t != null) play(t); else paint(); draw(); },
        onFix: (f) => lmFix([f]), onFixMany: (l) => lmFix(l || []),
        onResetRange: (a, b) => { let n = 0; for (const nt of V.notes) if (ntIn(V, nt, a, b) && nt.edited) { nt.tg = nt.auto; nt.edited = false; S.take.edits = S.take.edits.filter(e => { const [s0, s1] = absOf(V, nt); return e.s1 < s0 || e.s0 > s1; }); n++; } if (n) bigSync(); return n; },
        countRange: (a, b) => V.notes.filter(nt => nt.edited && ntIn(V, nt, a, b)).length,
        wave: () => wave, vbuf };
      try { Tu.openFull(null, cv, curT, () => (S.ab === "p" ? 3 : 0), (t) => { S.tPos = Math.max(0, Math.min(V.segS, +t || 0)); if (S.play) play(S.tPos); }, o); }
      catch (e) { say("보컬 그래프 화면을 못 열었어요 — " + (e && e.message || e)); }
      if (S.pend) wsBadge("run", (Date.now() - wsT0) / 1000);   // 분리 기다리는 중에 열면 진행 띠도 바로
    }
    q("[data-a=big]").onclick = () => openBig();
    // ── 음표 고치기 시트(폰: 아래에서 올라옴 · 패드·노트북: 음표 옆 말풍선) — 뒤로 가기 기록 칸은 시트 하나에 하나 ──
    function closePicker() { const p = S.pk; S.pk = null; document.querySelectorAll(".lmSheet").forEach(x => x.remove()); if (p && p.ly) p.ly.close(); }   // (12/16 사용자 '버튼은 눌리는데 반응이 없어') 화면의 시트는 항상 같이 지움 — 연결 끊긴 시트가 남지 않게
    // (12/16 사용자 그림 · '음표 고치기는 보컬 그래프 화면 진입해서 할 거야') 레슨 화면의 작은 그래프·음표 고치기 창은 쓰지 않음 → 보컬 그래프 화면으로
    function pick(nt) { void nt; openBig(); }
    // 닫기: ✕ = 시트부터 닫고 레슨 창(기록 칸도 정리) · 뒤로 밀기 = Brand가 맨 위 하나만 닫음
    function closeLesson() { closePicker(); if (lessonLy) lessonLy.close(); else dispose(); }
    function dispose() {
      if (S.closed) return; S.closed = true; ++S.runId; S.pend = null; S.rec = false;
      S.pk = null; document.querySelectorAll(".lmSheet").forEach(x => x.remove());
      stopMic();
      if (S.play) { S.play.forEach(s => { try { s.onended = null; s.stop(); } catch {} }); S.play = null; }
      document.querySelectorAll(".lmSongSh").forEach(x => x.remove()); { const tf = document.getElementById("tuneFs"); if (tf) { const x = tf.querySelector(".tfX"); if (x) try { x.click(); } catch {} } } cancelAnimationFrame(raf); try { S.ac && S.ac.close(); } catch {} box.remove(); G.removeEventListener("resize", draw);
    }
    G.addEventListener("resize", draw);
    setMode(S.mode); draw();
    return { close: closeLesson };
  }
  G.LessonMode = { open, _notesOf: notesOf, _yin: yin, _despike: despike };
  if (typeof pvPsola === "function") G.LessonMode._psola = pvPsola;
})(typeof window !== "undefined" ? window : globalThis);
