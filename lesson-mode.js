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
#lmBox .lmMode,#lmBox .lmHint{order:1}#lmBox .lmRow2,#lmBox .lmSetPane{order:2}#lmBox .lmGraph{order:3}#lmBox .lmAB{order:4}#lmBox .lmPlay{order:5}#lmBox .lmMix{order:6}#lmBox .lmWsCard{order:7}#lmBox .lmRec{order:8}
#lmBox .lmSeg2{display:flex;background:var(--chip,#2e343d);border-radius:12px;padding:4px;gap:4px}
#lmBox .lmSeg2 button{flex:1;border:0;background:transparent;min-height:46px;font-weight:700;font-size:17px}
#lmBox .lmMode button.on{background:var(--accent,#9cc3ff);color:var(--on-accent,#10141a)}
#lmBox .lmMode button.on::before{content:"✓ "}
#lmBox .lmHint{font-size:15px;color:var(--muted,#a9b1bc)}
#lmBox .lmRow2{display:flex;gap:8px}#lmBox .lmRow2>*{flex:1;min-width:0}
#lmBox .lmSetPane{display:flex;flex-direction:column;gap:6px;font-size:14px;color:var(--muted,#a9b1bc)}
#lmBox .lmGraph{display:flex;flex-direction:column;gap:6px}
#lmBox .lmStat{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:15px;min-height:40px}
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
#lmBox .lmRec.prep{background:#465466}
#lmBox .lmRec.stop{background:#fff;color:#a81724;box-shadow:inset 0 0 0 2px #a81724,0 6px 18px #0009}
#lmBox.rec .lmMode,#lmBox.rec .lmRow2,#lmBox.rec .lmSetPane,#lmBox.rec .lmAB,#lmBox.rec .lmPlay,#lmBox.rec .lmMix,#lmBox.rec .lmWsCard,#lmBox.rec .lmLeg{display:none!important}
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
#lmBox .lmMain>*,#lmBox .lmSide>*{width:100%}#lmBox .lmMode,#lmBox .lmRow2,#lmBox .lmAB,#lmBox .lmPlay{width:calc(50% - 8px)}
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
<section class="lmGraph"><div class="lmStat"><span class="lmClock" data-a="clock"></span><select data-a="seg" aria-label="구간" hidden></select><span class="lmLeg" data-a="leg" hidden><span><i style="background:${GC.pre}"></i>보정 전</span><span><i style="background:${GC.post}"></i>보정 후</span><button class="lmQ" data-a="unsure" hidden></button></span></div>
<div class="lmCv"><canvas></canvas></div><div class="lmMsg" role="status"></div></section>
<aside class="lmSide">
<div class="lmSeg2 lmMode" role="group" aria-label="녹음 방식"><button data-m="ear" aria-pressed="false">🎧 이어폰</button><button data-m="spk" aria-pressed="false">🔊 스피커 MR</button></div>
<div class="lmHint"></div>
<div class="lmRow2"><button data-a="mr">♫ MR 고르기</button><select data-a="key" aria-label="조"></select></div>
<div class="lmSetPane" hidden><select data-a="dev" aria-label="마이크"><option value="">기본 마이크</option></select><div class="lmInfo"></div></div>
<div class="lmSeg2 lmAB" role="group" aria-label="듣기" hidden><button data-ab="o">보정 전</button><button data-ab="p">보정 후</button></div>
<button class="lmPlay" data-a="play" hidden>▶ 듣기</button>
<div class="lmMix" data-a="mix" hidden><div><div class="lmMixH"><span>MR 음량</span><span data-a="mrvT"></span></div><input type="range" min="0" max="100" data-a="mrv" aria-label="MR 음량"></div>
<div data-a="syncBox"><div class="lmMixH"><span>반주 싱크</span></div><div class="lmSync"><button data-a="sm">−20ms<small>반주 앞당김</small></button><span class="lmSv"><span data-a="sv"></span><button data-a="s0">0으로</button></span><button data-a="sp">+20ms<small>반주 늦춤</small></button></div></div></div>
<div class="lmWsCard" hidden><div class="lmWsT">반주가 섞인 임시 보정</div><button data-a="ws">☁ 윈드 서버로 분리</button><div class="lmWsD" data-a="wsd"></div><button data-a="wsx" hidden>대기 그만하기</button></div>
<button class="lmRec" data-a="rec">● 녹음 시작</button>
</aside></div>
<input type="file" accept="audio/*" hidden>`;
    document.body.appendChild(box);
    const q = (s) => box.querySelector(s), cv = q("canvas"), g = cv.getContext("2d"), msg = q(".lmMsg"), info = q(".lmInfo"), file = q("input[type=file]");
    const say = (t) => { msg.textContent = t || ""; };
    const S = { mode: LS.get("lm_mode", "ear"), key: LS.get("lm_key", null), sync: LS.get("lm_sync", 0), mrv: LS.get("lm_mrv", 70), seg: LS.get("lm_seg", 20),
      ac: null, stream: null, node: null, mr: null, mrSrc: null, recMr: null, rec: false, starting: false, closed: false, runId: 0, takeId: 0, pcm: [], n: 0, fr: [], t0ctx: 0, mrAt0: 0,
      take: null, view: null, ab: "p", play: null, mg: null, pend: null, sel: null, pk: null, ring: new Float32Array(WIN), rp: 0, hopAcc: 0 };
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
    modeBtns.forEach(b => b.onclick = () => { if (!S.rec && !S.starting) setMode(b.dataset.m); });
    q("[data-a=set]").onclick = (e) => { const p = q(".lmSetPane"); p.hidden = !p.hidden; e.currentTarget.setAttribute("aria-expanded", !p.hidden); };
    // MR (녹음 중엔 못 바꿈 — 그 녹음의 MR은 take에 따로 보관)
    // (12/16 사용자 '곡서랍의 곡의 엠알도 쓸 수 있게') MR = 곡서랍 곡(서버가 나눈 반주) 또는 기기 파일
    q("[data-a=mr]").onclick = () => { if (S.rec || S.starting) return; if (typeof host.songs === "function") songSheet(); else file.click(); };
    async function useSongMr(it) { say(`곡서랍 ‘${it.title}’ MR 받는 중…`); try { await ensureAc(); const blob = await withTO(host.readBlob(it.mr), 60000, "MR 받기"); const buf = await S.ac.decodeAudioData(await blob.arrayBuffer()); if (S.closed) return;
      S.mr = buf; q("[data-a=mr]").textContent = "♫ " + it.title.slice(0, 16); LS.set("lm_song", { mr: it.mr, title: it.title }); say(`MR 준비됨 · ‘${it.title}’ · 녹음을 누르면 처음부터 같이 재생돼요`); } catch (e) { say("곡서랍 MR을 못 받았어요 — " + (e && e.message || e)); } }
    function songSheet() {
      if (document.querySelector(".lmSongSh")) return;
      const sh = document.createElement("div"); sh.className = "lmSongSh";
      sh.innerHTML = `<div class="lmShH"><b>MR 고르기</b><button data-k="x" aria-label="닫기">✕</button></div><button data-k="file" class="lmFile">📁 기기 파일에서 고르기</button>
<input data-k="q" placeholder="🔍 곡서랍에서 찾기"><div class="lmSL"><small>곡서랍 목록 불러오는 중…</small></div>`;
      document.body.appendChild(sh);
      const ly = BR ? BR.layer(() => sh.remove()) : null, shut = () => ly ? ly.close() : sh.remove();
      sh.querySelector("[data-k=x]").onclick = shut;
      sh.querySelector("[data-k=file]").onclick = () => { shut(); file.click(); };
      let L = [];
      const last = LS.get("lm_song", null), paint_ = () => { const qq = sh.querySelector("[data-k=q]").value.trim().toLowerCase(), F = L.filter(x => !qq || `${x.title} ${x.artist}`.toLowerCase().includes(qq)).slice(0, 80);
        sh.querySelector(".lmSL").innerHTML = F.length ? F.map(x => `<button data-i="${L.indexOf(x)}"${last && last.mr === x.mr ? ' class="on"' : ""}>${last && last.mr === x.mr ? "<em>✓ 최근 고른 곡</em>" : ""}<b>${esc(x.title)}</b>${x.artist ? `<small>${esc(x.artist)}</small>` : ""}</button>`).join("") : `<small>${L.length ? "찾는 곡이 없어요" : "곡서랍에 MR이 준비된 곡이 없어요 · 곡서랍 탭을 한 번 열면 목록이 생겨요"}</small>`;
        sh.querySelectorAll("[data-i]").forEach(b => b.onclick = () => { const it = L[+b.dataset.i]; shut(); useSongMr(it); }); };
      sh.querySelector("[data-k=q]").oninput = paint_;
      Promise.resolve().then(() => host.songs()).then((r) => { L = (r || []).filter(x => x && x.mr); if (last) L.sort((a, b) => (b.mr === last.mr) - (a.mr === last.mr)); paint_(); }).catch(() => { sh.querySelector(".lmSL").innerHTML = "<small>곡서랍 목록을 못 불러왔어요 · 기기 파일로 골라 주세요</small>"; });
    }
    file.onchange = async () => { const f = file.files[0]; if (!f) return; try { await ensureAc(); say("MR 읽는 중…"); S.mr = await S.ac.decodeAudioData(await f.arrayBuffer()); q("[data-a=mr]").textContent = "♫ " + f.name.slice(0, 16); say("MR 준비됨 · 녹음을 누르면 처음부터 같이 재생돼요"); } catch (e) { say("이 MR 파일을 못 읽었어요"); } };
    // 마이크 목록
    const dev = q("[data-a=dev]");
    const listDevs = async () => { try { const ds = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === "audioinput"); const cur = LS.get("lm_dev", ""); dev.innerHTML = `<option value="">기본 마이크</option>` + ds.map((d, i) => `<option value="${d.deviceId}">${(d.label || "마이크 " + (i + 1)).slice(0, 30)}</option>`).join(""); dev.value = ds.some(d => d.deviceId === cur) ? cur : ""; } catch {} };
    dev.onchange = () => LS.set("lm_dev", dev.value);
    listDevs();
    async function ensureAc() { if (!S.ac) S.ac = new (G.AudioContext || G.webkitAudioContext)({ latencyHint: "interactive" }); if (S.ac.state !== "running") try { await S.ac.resume(); } catch {} return S.ac; }

    // ── 녹음 ── (P1-1: 마이크 허용을 기다리는 동안 닫거나 연달아 눌러도 마이크가 남지 않게)
    async function start() {
      if (S.starting || S.rec || S.closed) return;
      S.starting = true; const id = ++S.runId; closePicker(); stopPlay(); S.pend = null; S.take = null; S.view = null; S.sel = null; paint();
      let stream = null;
      try {
        await ensureAc(); if (S.closed || id !== S.runId) return;
        stream = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: dev.value ? { exact: dev.value } : undefined, echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: { ideal: 1 } } });
        if (S.closed || id !== S.runId) { stream.getTracks().forEach(t => t.stop()); return; }
        const ac = S.ac, sr = ac.sampleRate; S.stream = stream; listDevs();
        const tr = stream.getAudioTracks()[0], st = tr.getSettings ? tr.getSettings() : {};
        info.textContent = `${tr.label || "마이크"} · 자동 음량 ${st.autoGainControl === false ? "끔" : st.autoGainControl ? "켜짐(정확도↓)" : "확인 불가"} · 잡음 제거 ${st.noiseSuppression === false ? "끔" : st.noiseSuppression ? "켜짐" : "확인 불가"}`;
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
        if (S.recMr) { const b = ac.createBufferSource(); b.buffer = S.recMr; b.connect(ac.destination); S.mrAt0 = ac.currentTime + 0.05; b.start(S.mrAt0, 0); S.mrSrc = b; }
        else S.mrAt0 = null;
        say(""); loop();
      } catch (e) { try { stream && stream.getTracks().forEach(t => t.stop()); } catch {} S.stream = null; if (!S.closed) say("마이크를 쓸 수 없어요 — 브라우저 주소창의 마이크 허용을 켜 주세요"); }
      finally { S.starting = false; paint(); }
    }
    const lin = new Float32Array(WIN);
    function frame(sr, end) { if (end < WIN) return;   // 창이 다 차기 전엔 건너뜀(윈드 서버 분리 뒤 다시 잰 것과 시간 기준이 같게)
      for (let i = 0; i < WIN; i++) lin[i] = S.ring[(S.rp + i) % WIN]; let e = 0; for (let i = 0; i < WIN; i += 4) e += lin[i] * lin[i]; const rms = Math.sqrt(e / (WIN / 4));
      const r = rms > 0.004 ? yin(lin, sr, 0.15) : null, m = r && r.clarity > 0.75 && r.freq > 70 && r.freq < 1100 ? f2m(r.freq) : null;
      S.fr.push({ t: (end - WIN / 2) / sr, m, rms }); }
    function stopMic() { try { S.node && (S.node.src.disconnect(), S.node.node.disconnect(), S.node.mute.disconnect()); } catch {} S.node = null; try { S.stream && S.stream.getTracks().forEach(t => t.stop()); } catch {} S.stream = null;
      if (S.mrSrc) { try { S.mrSrc.stop(); } catch {} S.mrSrc = null; } }
    function stop() {
      if (!S.rec) return; S.rec = false; stopMic(); if (S.closed) return;
      const sr = S.ac.sampleRate, all = new Float32Array(S.n); let o = 0; for (const c of S.pcm) { all.set(c, o); o += c.length; } S.pcm = [];
      // 녹음 0초 = MR 몇 초 지점인지(이어폰 모드): 마이크 첫 표본 시각 − MR 시작 시각(음수면 마이크가 먼저)
      S.take = { id: S.takeId, pcm: all, sr, fr: S.fr, mrOff: S.mrAt0 != null && S.t0ctx >= 0 ? S.t0ctx - S.mrAt0 : null, mode: S.mode, mr: S.recMr || null, edits: [] };
      S.recMr = null;
      if (S.n < sr * 1.5) { S.take = null; say("너무 짧아요 — 조금 더 불러 주세요"); paint(); draw(); return; }
      makeView(); paint();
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
      const t0 = performance.now();
      S.view = { x, sr, fr, notes: [], a, segS, mrBuf: mrBuf || null, sep: !!voc, ms: 0 };
      S.view.notes = applyEdits(notesOf(fr, S.key), S.view); S.sel = null;
      rerender(); S.view.ms = performance.now() - t0;
      const notes = S.view.notes, unsure = notes.filter(n => n.unsure && n.tg == null).length;
      say(!notes.length ? "목소리가 잘 안 들렸어요 — 기기 설정에서 마이크를 확인하거나 조금 가까이에서 불러 주세요"
        : `방금 ${segS.toFixed(0)}초 · 음표 ${notes.length}개${unsure ? ` · 확인할 음 ${unsure}개(노란 ?를 눌러 정하기)` : ""} · 보정 ${(S.view.ms / 1000).toFixed(1)}초${T.mode === "spk" && !voc ? " · 반주가 섞인 임시 보정" : ""}`);
      S.ab = "p"; paint(); draw();
    }
    function trackOffline(x, sr) { const fr = [], buf = new Float32Array(WIN); for (let i = 0; i + WIN <= x.length; i += HOP) { buf.set(x.subarray(i, i + WIN)); let e = 0; for (let k = 0; k < WIN; k += 4) e += buf[k] * buf[k]; const rms = Math.sqrt(e / (WIN / 4)), r = rms > 0.004 ? yin(buf, sr, 0.15) : null; fr.push({ t: (i + WIN / 2) / sr, m: r && r.clarity > 0.75 && r.freq > 70 && r.freq < 1100 ? f2m(r.freq) : null, rms }); } return fr; }
    function rerender() {   // 항상 원본(V.x)에서 다시 — 여러 번 고쳐도 소리가 닳지 않음
      const V = S.view; if (!V) return; const { x, sr, fr, notes } = V, n = x.length, f0 = new Float32Array(n), rat = new Float32Array(n).fill(1), dt = HOP / sr;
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
      v.onended = () => { if (S.play === srcs) { srcs.forEach(s => { try { s.stop(); } catch {} }); S.play = null; S.mg = null; paint(); draw(); } };
      paint(); loop();
    }
    function paint() {
      if (S.closed) return;
      const rec = q("[data-a=rec]"), has = !!S.view && !S.rec && !S.starting, T = S.take, V = S.view;
      box.classList.toggle("rec", S.rec || S.starting);
      rec.textContent = S.starting ? "마이크 준비 중…" : S.rec ? "■ 멈추고 보정하기" : has || T ? "● 다시 녹음" : "● 녹음 시작";
      rec.classList.toggle("stop", S.rec); rec.classList.toggle("prep", S.starting); rec.disabled = S.starting;
      q("[data-a=mr]").disabled = q("[data-a=set]").disabled = S.rec || S.starting;
      q(".lmHint").textContent = S.rec ? (S.mode === "ear" ? (S.recMr ? "🎧 이어폰 · MR 재생 중" : "🎧 이어폰 · MR 없이 녹음 중") : "🔊 스피커 MR · 반주와 함께 녹음 중")
        : S.mode === "ear" ? "반주는 이어폰으로, 목소리만 녹음해요." : "반주가 함께 녹음돼요. 필요하면 서버에서 분리하세요.";
      q(".lmAB").hidden = !has; q("[data-a=play]").hidden = !has; q("[data-a=play]").textContent = S.play ? "■ 멈춤" : "▶ 듣기";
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
    function clock() { const c = q("[data-a=clock]"); c.classList.toggle("rec", S.rec); c.textContent = S.rec && S.ac ? `● 녹음 중 ${mmss(S.n / S.ac.sampleRate)} / ${mmss(MAX_TAKE)}` : ""; }
    { const segSel = q("[data-a=seg]"); segSel.onchange = () => { S.seg = +segSel.value; LS.set("lm_seg", S.seg); closePicker(); stopPlay(); S.pend = null; makeView(); }; }
    q("[data-a=rec]").onclick = () => S.rec ? stop() : start();
    q("[data-a=play]").onclick = () => S.play ? stopPlay() : play(0);
    box.querySelectorAll(".lmAB button").forEach(b => b.onclick = () => { const was = S.play ? S.ac.currentTime - S.playAt : null, until = S.play ? S.playEnd : null; S.ab = b.dataset.ab; if (was != null) play(was, until); else paint(); draw(); });
    q("[data-a=mrv]").oninput = (e) => { S.mrv = +e.target.value; LS.set("lm_mrv", S.mrv); q("[data-a=mrvT]").textContent = S.mrv + "%"; if (S.mg) try { S.mg.gain.setTargetAtTime(S.mrv / 100, S.ac.currentTime, 0.02); } catch {} };
    const syncSet = (v) => { S.sync = Math.max(-500, Math.min(500, v)); LS.set("lm_sync", S.sync); paint(); if (S.play) play(S.ac.currentTime - S.playAt, S.playEnd); };
    q("[data-a=sm]").onclick = () => syncSet(S.sync - 20); q("[data-a=sp]").onclick = () => syncSet(S.sync + 20); q("[data-a=s0]").onclick = () => syncSet(0);
    q("[data-a=unsure]").onclick = () => { const V = S.view; if (!V) return; const L = V.notes.filter(n => n.unsure && n.tg == null); if (!L.length) return; const i = S.sel ? L.findIndex(n => n.a > S.sel.a) : 0; pick(L[i < 0 ? 0 : i]); };
    q("[data-a=x]").onclick = () => closeLesson();

    // ── 윈드 서버 분리(예비) — 요청마다 녹음·구간을 묶어 두고, 다른 녹음이 되면 결과를 버림(P1-5) · 단계별 시간 제한(P1-8) ──
    q("[data-a=wsx]").onclick = () => { S.pend = null; say("기다리기를 그만뒀어요 — 이 기기의 녹음은 그대로예요"); paint(); };
    q("[data-a=ws]").onclick = async () => {
      const V = S.view, T = S.take; if (!V || !T || S.pend) return;
      if (!host.lmFolder || !host.upload) { say("이 화면에선 윈드 서버에 보낼 수 없어요(선생님 앱에서 열어 주세요)"); return; }
      const rid = new Date().toISOString().replace(/\D/g, "").slice(2, 14) + Math.random().toString(36).slice(2, 5), t0 = Date.now(), deadline = t0 + 240000;
      const job = { rid, takeId: T.id, a: V.a, len: V.x.length }; S.pend = job; paint();
      const alive = () => !S.closed && S.pend === job && S.take && S.take.id === job.takeId && S.view && S.view.a === job.a && S.view.x.length === job.len && !S.view.sep;
      const left = (ms) => Math.min(ms, deadline - Date.now()), el = () => Math.round((Date.now() - t0) / 1000);
      try {
        say(`녹음 ${Math.round(V.segS)}초를 보내고 있어요`);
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
          if (r.status === "done") { say("분리한 소리를 가져오고 있어요"); const ac = await ensureAc();
            const [vb, mb] = await Promise.all([withTO(host.readBlob(r.vocal_id), left(45000), "목소리 받기"), withTO(host.readBlob(r.mr_id), left(45000), "반주 받기")]); if (!alive()) return;
            const voc = await ac.decodeAudioData(await vb.arrayBuffer()), mr = await ac.decodeAudioData(await mb.arrayBuffer()); if (!alive()) return;
            closePicker(); stopPlay(); S.pend = null; makeView(voc.getChannelData(0).slice(), mr); say(msg.textContent + ` · 분리 완료 ${el()}초 · 목소리만 보정했어요`); return; }
          if (r.status === "error") throw new Error(r.error || "윈드 서버 오류");
          say(r.status === "working" ? `목소리와 반주를 나누고 있어요 · ${el()}초` : `윈드 서버 응답 대기 · ${el()}초${el() > 60 ? " (윈드 서버가 꺼져 있거나 바쁠 수 있어요)" : ""}`);
        }
      } catch (e) { if (S.pend === job && !S.closed) say("분리에 실패했어요. 기기의 녹음은 그대로 있어요 — " + (e && e.message || e)); }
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
      const V = !S.rec && S.view, fr = V ? V.fr : S.fr, span = V ? V.segS : 8, tEnd = V ? V.segS : (S.n / (S.ac ? S.ac.sampleRate : 48000)), t0 = V ? 0 : Math.max(0, tEnd - span);
      const ms = fr.filter(f => f.m != null && f.t >= t0).map(f => f.m); let mid = ms.length ? ms.slice().sort((a, b) => a - b)[ms.length >> 1] : 64; mid = Math.round(mid);
      const pad = W >= 700, L = pad ? 52 : 44, B = 20, top = 18, lo = mid - 9, hi = mid + 9, y = (m) => H - B - (m - lo) / (hi - lo) * (H - B - top), x = (t) => L + (t - t0) / span * (W - L - 8), rowH = (H - B - top) / (hi - lo);
      const sc = S.key ? (S.key.minor ? MIN : MAJ).map(k => (k + S.key.t) % 12) : null;
      g.font = `${pad ? 16 : 13}px system-ui`; g.textBaseline = "middle";
      for (let m = lo; m <= hi; m++) { const inS = !sc || sc.includes(((m % 12) + 12) % 12); g.fillStyle = inS ? GC.row : GC.rowOut; g.fillRect(L, y(m) - rowH / 2 + 0.5, W - L, rowH - 1); g.fillStyle = inS ? GC.name : GC.nameOut; g.fillText(m2n(m), 4, y(m)); }
      g.strokeStyle = GC.hline; g.lineWidth = 1; g.beginPath(); g.moveTo(L, H - B + 0.5); g.lineTo(W, H - B + 0.5); g.stroke();
      { const stp = span > 30 ? 10 : 5; g.font = "12px system-ui"; g.fillStyle = GC.name; g.textBaseline = "alphabetic";
        for (let s = Math.ceil(t0 / stp) * stp; s <= t0 + span + 1e-6; s += stp) { const X = x(s); g.strokeStyle = GC.vline; g.beginPath(); g.moveTo(X + 0.5, top); g.lineTo(X + 0.5, H - B); g.stroke(); g.fillText(`${Math.round(s)}초`, Math.min(W - 30, X + 2), H - 5); } g.textBaseline = "middle"; }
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
      if (!fr.length && !S.rec) { g.fillStyle = GC.name; g.font = `${pad ? 17 : 15}px system-ui`; g.textAlign = "center"; g.fillText(S.mode === "ear" ? "녹음을 누르면 여기에 음정 선이 그려져요" : "스피커로 MR을 틀고 녹음 → 멈춘 뒤 윈드 서버 분리", (W + L) / 2, H / 2); g.textAlign = "start"; }
    }
    // 짧은 음표도 누르기 쉽게: 최소 44×44 범위, 겹치면 손가락에 가장 가까운 음표
    cv.addEventListener("click", (e) => { if (!S.view || S.rec) return; const r = cv.getBoundingClientRect(), X = e.clientX - r.left, Y = e.clientY - r.top;
      let best = null, bd = 1e9; for (const o of hit) { const cx = (o.a + o.b) / 2, hw = Math.max(22, (o.b - o.a) / 2); if (Math.abs(X - cx) > hw || Math.abs(Y - o.yy) > 22) continue; const d = Math.hypot(X < o.a ? o.a - X : X > o.b ? X - o.b : 0, Y - o.yy); if (d < bd) { bd = d; best = o; } }
      if (best) pick(best.nt); });

    // ── 음표 고치기 시트(폰: 아래에서 올라옴 · 패드·노트북: 음표 옆 말풍선) — 뒤로 가기 기록 칸은 시트 하나에 하나 ──
    function closePicker() { const p = S.pk; S.pk = null; document.querySelectorAll(".lmSheet").forEach(x => x.remove()); if (p && p.ly) p.ly.close(); }   // (12/16 사용자 '버튼은 눌리는데 반응이 없어') 화면의 시트는 항상 같이 지움 — 연결 끊긴 시트가 남지 않게
    function pick(nt) {
      const V = S.view; if (!V || S.rec || !V.notes.includes(nt)) return;
      let ly = null; if (S.pk) ly = S.pk.ly; document.querySelectorAll(".lmSheet").forEach(x => x.remove());
      S.sel = nt; draw();
      const el = document.createElement("div"); el.className = "lmSheet"; const cur = nt.tg, cents = Math.round((nt.c - Math.round(nt.c)) * 100);
      el.innerHTML = `<div class="lmGrab"></div><div class="lmShH"><b>음표 고치기</b><button data-k="x" aria-label="닫기">✕</button></div>
<div class="lmNotes"><div><small>부른 음</small><span class="lmSung">${m2n(nt.c)}</span><span class="lmCent">${cents >= 0 ? "+" : ""}${cents}¢</span></div><span class="lmArr">→</span><div><small>목표 음</small><span class="lmTgt">${cur == null ? "원음" : m2n(cur)}</span><span class="lmCent">${cur == null ? "그대로" : "&nbsp;"}</span></div></div>
<div class="lmGrid semi"><button data-d="-1">▼ 반음 내림</button><button data-d="1">▲ 반음 올림</button></div>
<div class="lmGrid alt"><button data-k="keep"${cur == null ? ' class="on"' : ""}>원음 유지</button><button data-k="auto"${cur === nt.auto ? ' class="on"' : ""}>자동으로 ${m2n(nt.auto)}</button></div>
<div class="lmNav"><button data-k="prev">◀ 이전 음</button><button data-k="hear">▶ 다시 듣기</button><button data-k="next">다음 ▶</button></div>`;
      document.body.appendChild(el);
      const pk = { el, nt, ly: null }; S.pk = pk;
      pk.ly = ly || (BR ? BR.layer(() => { S.pk = null; document.querySelectorAll(".lmSheet").forEach(x => x.remove()); S.sel = null; draw(); }) : null);
      if (G.innerWidth >= 700) { const h = hit.find(o => o.nt === nt), r = cv.getBoundingClientRect(); el.classList.add("pop");
        const w = G.innerWidth >= 1100 ? 350 : 380, gap = G.innerWidth >= 1100 ? 12 : 16, ph = el.offsetHeight || 330;
        const cx = r.left + (h ? (h.a + h.b) / 2 : r.width / 2), ny = r.top + (h ? h.yy : r.height / 2);
        el.style.left = Math.max(8, Math.min(G.innerWidth - w - 8, cx - w / 2)) + "px";
        el.style.top = Math.max(8, ny - ph - gap > 8 ? ny - ph - gap : Math.min(G.innerHeight - ph - 8, ny + gap)) + "px"; }
      const owner = V, idx = V.notes.indexOf(nt);
      const valid = () => S.pk === pk && S.view === owner && !S.rec && owner.notes.includes(nt);
      const preview = () => { const t0 = owner.fr[nt.a].t, t1 = owner.fr[Math.min(owner.fr.length - 1, nt.b - 1)].t; play(Math.max(0, t0 - 1), t1 + 1); };   // 음표 앞 1초 ~ 뒤 1초만
      const apply = () => { if (!valid()) return closePicker(); remember(nt); S.ab = "p"; rerender(); paint(); draw(); preview(); pick(nt); };   // P1-7: 고치면 보정 후 소리로
      el.querySelectorAll("[data-d]").forEach(b => b.onclick = () => { if (!valid()) return closePicker(); const nx = (nt.tg != null ? nt.tg : Math.round(nt.c)) + +b.dataset.d; if (Math.abs(nx - nt.c) > 12) return; nt.tg = nx; nt.unsure = false; apply(); });
      el.querySelector("[data-k=keep]").onclick = () => { nt.tg = null; nt.unsure = false; apply(); };
      el.querySelector("[data-k=auto]").onclick = () => { nt.tg = nt.auto; nt.unsure = false; apply(); };
      el.querySelector("[data-k=hear]").onclick = () => { if (!valid()) return closePicker(); preview(); };
      el.querySelector("[data-k=prev]").onclick = () => { if (!valid()) return closePicker(); if (idx > 0) pick(owner.notes[idx - 1]); };
      el.querySelector("[data-k=next]").onclick = () => { if (!valid()) return closePicker(); if (idx < owner.notes.length - 1) pick(owner.notes[idx + 1]); };
      el.querySelector("[data-k=x]").onclick = () => { closePicker(); S.sel = null; draw(); };
    }
    // 닫기: ✕ = 시트부터 닫고 레슨 창(기록 칸도 정리) · 뒤로 밀기 = Brand가 맨 위 하나만 닫음
    function closeLesson() { closePicker(); if (lessonLy) lessonLy.close(); else dispose(); }
    function dispose() {
      if (S.closed) return; S.closed = true; ++S.runId; S.pend = null; S.rec = false;
      S.pk = null; document.querySelectorAll(".lmSheet").forEach(x => x.remove());
      stopMic();
      if (S.play) { S.play.forEach(s => { try { s.onended = null; s.stop(); } catch {} }); S.play = null; }
      document.querySelectorAll(".lmSongSh").forEach(x => x.remove()); cancelAnimationFrame(raf); try { S.ac && S.ac.close(); } catch {} box.remove(); G.removeEventListener("resize", draw);
    }
    G.addEventListener("resize", draw);
    setMode(S.mode); draw();
    return { close: closeLesson };
  }
  G.LessonMode = { open, _notesOf: notesOf, _yin: yin };
  if (typeof pvPsola === "function") G.LessonMode._psola = pvPsola;
})(typeof window !== "undefined" ? window : globalThis);
