// (10/30 사용자) 튠 화면 — Waves Tune처럼 음정선이 재생 위치와 함께 오른쪽→왼쪽으로 흐름. 선생님 앱·수강생 노트 공용.
// curve = 메이크업 서버가 저장한 pitch_curve.json: { fps, scale:[음이름 번호], levels:[1,2,3], pts:[[초, 원음, 약, 중, 강], ...] } (값 = MIDI×100 센트)
// 노랑 = 실제로 부른 음, 하늘색 = 보정된 음, 주황 세로선 = 지금(10/31 사용자 C안 변형). 두 선 사이 노랑 = 고친 곳(진할수록 많이).
// 아래 줄 = 고친 양(위 = 올림 · 아래 = 내림, 끝까지 = 반음 ½ 이상). 확대(기본): 지금 음 근처 ±4반음, 전체: 곡 전체 음역.
// 음정 인식은 AI 추정(숨소리·자음에서 선이 튈 수 있음) — 참고용.

(function (G) {
  /* (12/06 사용자 '보정 페이지 피아노도 발성연습 피아노 톤으로') 발성연습(pitch/)과 같은 실제 피아노 녹음 16개를 씀 — 위치는 tune.js 옆 pitch/piano/ */
  const PIANO_BASE = (() => { try { return new URL("pitch/piano/", document.currentScript.src).href; } catch { return "../pitch/piano/"; } })();
  // (12/10) 가사 글꼴: 처음 가사를 그릴 때 한 번 받음(약 0.5MB) — 받기 전·실패하면 기본 글꼴로 그림
  const LYR_FONT_URL = (() => { try { const s = document.currentScript && document.currentScript.src; return s ? new URL("fonts/lyrics-dasi-sijaghae.woff2", s).href : ""; } catch (e) { return ""; } })();
  let _lyrF = 0;   // 0 = 아직 · 1 = 받는 중 · 2 = 됨 · 3 = 실패
  // (12/14 사용자 '가사 글꼴을 선택할 수 있으면') [번호, 이름, 글꼴, 굵기, 크기 배율] — 모두 OFL 무료(Google Fonts). 고른 것만 받고, 받는 동안·못 받으면 기본 손글씨. 고른 글꼴은 이 기기에 기억
  //  (같은 날 사용자가 상업무료 35개 중 고른 7개 · 고른 순서대로) 크기 배율 = 같은 문장의 길이가 기본 손글씨·동글과 같게(사용자 '1·3번 사이즈에 맞게')
  const LYR_FONTS = [["dasi", "기본 손글씨", "JkLyr", 400, 1.3], ["jua", "주아", "Jua", 400, 0.96], ["dongle", "동글", "Dongle", 700, 1.43], ["dokdo", "동해독도", "East Sea Dokdo", 400, 1.34], ["dodum", "고운돋움", "Gowun Dodum", 400, 0.94], ["serif", "본명조", "Noto Serif KR", 700, 0.85], ["noto", "본고딕", "Noto Sans KR", 700, 0.88]];
  const DASI = { id: "dasi", ff: "'JkLyr', system-ui, sans-serif", wt: "400", k: 1.3 }, _lyCss = {}; let _lyId = null;
  function lyrFontId() { if (_lyId == null) { let v = ""; try { v = localStorage.getItem("tune_lyr_font") || ""; } catch (e) {} _lyId = LYR_FONTS.some((f) => f[0] === v) ? v : "dasi"; } return _lyId; }
  function setLyrFont(id) { if (!LYR_FONTS.some((f) => f[0] === id)) return; _lyId = id; try { localStorage.setItem("tune_lyr_font", id); } catch (e) {} }
  function lyrCss(f) { return _lyCss[f[0]] || (_lyCss[f[0]] = new Promise((ok, no) => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = `https://fonts.googleapis.com/css2?family=${f[2].replace(/ /g, "+")}${f[3] === 700 ? ":wght@700" : ""}&display=swap`; l.onload = ok; l.onerror = () => { l.remove(); delete _lyCss[f[0]]; no(new Error("font")); }; document.head.appendChild(l); })); }
  function lyrTk(cv) { const L = cv.lyr.lines || [], n = Date.now(); if (cv._lyTk && cv._lyTk.L === L && n - cv._lyTk.at < 1000) return cv._lyTk.v; const v = [...new Set(JSON.stringify(L))].sort().join(""); cv._lyTk = { L, at: n, v }; return v; }   // 가사에 쓰인 글자(1초마다)
  function lyrFontOk(cv) {
    if (_lyrF === 0) { _lyrF = 3; try { if (LYR_FONT_URL && typeof FontFace === "function" && document.fonts) { _lyrF = 1; new FontFace("JkLyr", `url(${LYR_FONT_URL})`).load().then((f) => { document.fonts.add(f); _lyrF = 2; }, () => { _lyrF = 3; }); } } catch (e) { _lyrF = 3; } }
    const id = lyrFontId(), base = _lyrF === 2 ? DASI : null; if (id === "dasi" || !cv || !cv.lyr) return base;
    // 한글 글꼴은 글자 묶음별로 나뉘어 있어, 이 곡 가사 글자를 다 받은 뒤에 한꺼번에 바꿈(글자 폭이 중간에 달라지지 않게)
    let q = cv._lyFont; const tk = lyrTk(cv); if (!q || q.id !== id || q.tk !== tk) { const f = LYR_FONTS.find((x) => x[0] === id); q = cv._lyFont = { id, tk, ok: q && q.id === id ? q.ok : null };   // 글만 고쳤으면 지금 글꼴을 두고 새 글자만 더 받음
      try { const tx = tk + "가A"; lyrCss(f).then(() => document.fonts.load(`${f[3]} 30px "${f[2]}"`, tx)).then((r) => { if (r && r.length) q.ok = { id, ff: `'${f[2]}', 'JkLyr', system-ui, sans-serif`, wt: String(f[3]), k: f[4] }; }, () => {}); } catch (e) {} }
    return q.ok || base;
  }
  const BAR_GAP = 0.5;
  // (12/11 사용자 '아래 가사창은 타이밍이 맞는데 블롭에 나눠 붙이면 안 맞음') 글자를 블록(같은 음 덩어리)에 나눠 붙이지 않고
  //  아래 가사창이 글자를 채우는 바로 그 시각(charBounds — 낱말 안 실제 음 시작)에 놓음 → 두 곳이 늘 같은 순간을 가리킴
  //  곡 전체를 한 번 계산(가사·음 시작이 바뀌면 다시) · 기호(, . ! ?)는 앞 글자에 붙임 · 낱말 시각이 없는 줄은 비움
  // (12/11 사용자 '가끔 가사가 좀 앞서 붙음') 줄 마지막 낱말은 줄 끝(마지막 낱말 + 최대 1.6초)까지만 보던 탓에 길게 끄는 끝 낱말 글자가 앞에 몰렸음
  //  → 마지막 낱말은 그 뒤로 소리가 이어지는 동안(0.35초 넘게 끊기기 전까지 · 다음 줄 시작 앞까지 · 8초 안) 늘려 봄(줄이지는 않음) · 아래 가사창과 블록 위 글자가 같이 씀
  // (12/11 윈드 서버 [49] 실측 · 사용자 '노래 끝난 뒤 말소리에 가사') 노래 끝 E = 안정 정음(같은 목표 음 ±50센트 0.4초 이상)이 있는 마지막 소리 조각의 끝 — E+0.3초 뒤 조각은 말소리(글자 안 놓음·끝 낱말 안 늘림)
  function songEnd(cv) {
    if (cv._sE !== undefined) return cv._sE; const P = Array.isArray(cv.pts) ? cv.pts : [], kt = tgCol(cv); let E = null;
    if (kt && P.length) { let f0 = -1, last = -1e9, stab = false, rs = null, rt = null;
      const close = (i1) => { if (stab && f0 >= 0) E = +P[i1][0]; };
      let prevI = -1; for (let i = 0; i < P.length; i++) { const p = P[i]; if (p[1] == null) continue; const tt = +p[0];
        if (tt - last > 0.06 + 1e-6) { if (prevI >= 0) close(prevI); f0 = i; stab = false; rs = null; rt = null; }
        const tg = p[kt]; if (tg == null) { rs = null; rt = null; } else if (rt == null || Math.abs(+tg - rt) > 50) { rs = tt; rt = +tg; } else if (tt - rs >= 0.4 - 1e-6) stab = true;
        last = tt; prevI = i; }
      if (prevI >= 0) close(prevI);
      if (E != null) { let n = 0; for (const p of P) if (+p[0] > E + 0.3 && p[kt] != null) n++; if (n / (+cv.fps || 50) >= 0.8) E = null; } }   // 뒤에 정음(노래로 본 곳)이 0.8초 넘게 남으면 곡 중간에서 잘린 클립 — 노래 끝으로 안 봄
    cv._sE = E; return E;
  }
  function wordLen(cv, LN, j, ln, ws, k, a, nx) {
    const b0 = Math.min(nx, ln[1] + 0.3); let b = b0;
    if (k === ws.length - 1) { let ns_ = Infinity; for (const l of (cv.lyr && cv.lyr.lines) || []) if (Array.isArray(l) && +l[0] > +ln[0] + 1e-6 && +l[0] < ns_) ns_ = +l[0];   // (12/11 코덱스 [27] P2) 화면에서 뺀 줄도 경계로는 씀(말소리까지 늘지 않게)
      const sE_ = songEnd(cv), cap = Math.min(a + 8, ns_ - 0.05, sE_ != null && a < sE_ ? sE_ + 0.04 : Infinity), capN = ns_ - 0.05 <= a + 8;   // 노래 끝 뒤로는 안 늘림
      if (cap > b0) { const key = a + "|" + cap, C = cv._lyE || (cv._lyE = new Map()); let e = C.get(key);
        if (e == null) { const P = Array.isArray(cv.pts) ? cv.pts : []; let lo = 0, hi = P.length; while (lo < hi) { const m = (lo + hi) >> 1; if (+P[m][0] < a) lo = m + 1; else hi = m; }
          // (12/11 코덱스 [26] 실측) 끝 낱말 안 쉼은 0.8초까지 건너 이어 봄(한 번만) — 단 건너간 소리가 다음 줄 시작까지 이어지면(다음 줄 첫 소리를 먹는 레가토) 쉼 앞에서 끊음
          // (12/11 사용자 '노래 끝난 뒤 말소리에 가사가 붙음') 정음 있는 곡선에서는 정음 점(노래)만 이어 봄 — 말소리·잡음까지 늘지 않게
          const kt_ = tgCol(cv); let last = a, pend = null, run = false, br_ = -1e9, lg_ = null; for (let i = lo; i < P.length; i++) { const p = P[i], tt = +p[0]; if (tt >= cap) { run = capN && cap - last <= 0.35; break; } if (p[1] == null && p[2] == null) continue; if (kt_ && p[kt_] == null) { if (lg_ != null && p[1] != null && Math.abs(+p[1] - lg_) <= 200) br_ = tt; continue; }   /* (12/11 코덱스 [46] P1) 정음이 잠깐 빈 칸도 원음이 앞 정음 ±200센트 안이면 이어진 소리로(뒤 긴 음을 놓치지 않게) · 끝은 정음 점에서만 */
            const gp = tt - Math.max(last, br_); if (gp > 0.8) break; if (gp > 0.35) { if (pend != null) break; pend = last; } last = tt; if (kt_) lg_ = +p[kt_]; }
          if (pend != null && run) last = pend;
          e = Math.min(cap, last + 0.04); C.set(key, e); }
        b = Math.max(b0, e); } }
    return [Math.max(0.08, b - a), Math.max(0.08, b0 - a)];   // [늘린 길이, 원래 길이]
  }
  // (12/11 코덱스 [25] P1) 늘린 끝 낱말: 음 시작이 글자 수 − 1과 딱 맞으면 음마다 한 글자, 아니면 앞 글자들은 원래 길이 안에서 나누고 마지막 글자만 끄는 소리 끝까지(늘린 길이를 고르게 나눠 앞 글자까지 늦어지지 않게)
  function charBoundsX(cv, a, b0, b, n) {
    // (12/11 [36] 사용자 '없·다·는 0.05~0.1초 앞으로') 음 시작(목소리·음 바뀜)은 모음 쪽이라 자음보다 늦음 → 바로 앞 0.2초 안에 보컬 크기 골짜기가 있으면 골짜기에서 다시 커지는 곳 0.03초 앞으로(앞 경계 + 0.08초 뒤까지만 · 0.15초 안)
    //  아래 가사창과 블록 위 글자가 같이 씀 · 한 번 계산해 둠
    const key = a + "|" + b0 + "|" + b + "|" + n, C = cv._lyX || (cv._lyX = new Map()); let r = C.get(key); if (r) return r;
    r = bx0(); const EV = n > 1 ? envCv(cv) : null, P_ = Array.isArray(cv.pts) ? cv.pts : [];
    const vGap = (o) => { let lo = 0, hi = P_.length; while (lo < hi) { const m = (lo + hi) >> 1; if (+P_[m][0] < o - 0.1) lo = m + 1; else hi = m; } for (let i = lo; i < P_.length && +P_[i][0] < o - 0.01; i++) if (P_[i][1] != null || P_[i][2] != null) return false; return true; };
    if (EV) { const E = EV.e, f = (x) => Math.max(0, Math.min(E.length - 1, Math.round(x / EV.hop))); r = r.slice();
      for (let i = 1; i < n; i++) { const o = r[i]; let q = f(o - 0.2); for (let u = f(o - 0.2); u <= f(o); u++) if (E[u] < E[q]) q = u; let ref = 0; for (let u = f(o); u <= f(o + 0.2); u++) ref = Math.max(ref, E[u]);
        if (!(ref > 0.05 && E[q] < 0.6 * ref)) continue; const th = E[q] + 0.25 * (ref - E[q]); let x = null; for (let u = q; u <= f(o); u++) if (E[u] >= th) { x = u * EV.hop; break; }
        if (vGap(o)) { let lo_ = 1; for (let u = f(o - 0.2); u <= f(o - 0.04); u++) { if (E[u] < lo_) lo_ = E[u]; else if (lo_ < 0.3 * ref && E[u] >= 0.3 * ref && E[u] >= lo_ + 0.1 * ref) {   /* (12/11 [41]) '세 칸 연속' 조건은 사용자가 확인한 숨 섞인 시작(0.04초)까지 막아 되돌림 — 보컬 크기만으로는 숨과 구분 안 됨 */   /* (12/11 [39]) 조용히 꺼진 뒤 솟는 곳만 — 앞 음 꼬리가 줄어드는 중인 건 제외 */ x = Math.min(x == null ? 9e9 : x, u * EV.hop + 0.03); break; } } }   // (12/11 [38] '없') 소리 끊긴 뒤 첫 음이면 그 앞 무음 안에 숨 섞인 모음 시작(크기가 잠깐 솟음)이 있는지도 봄
        if (x == null) continue;
        const nb = Math.max(Math.min(o, x - 0.03), o - 0.15); if (nb < o && nb >= r[i - 1] + 0.12) r[i] = nb; } }   /* (12/11 [37]) 앞 글자를 0.12초 밑으로 찌그러뜨려야 하면(골짜기가 앞 글자 쪽) 안 앞당김 */
    C.set(key, r); return r;
    function bx0() {
    if (!(b > b0 + 1e-6) || n <= 1) return charBounds(cv, a, b, n);
    const on = lyrOnsets(cv).filter(o => o > a + 0.06 && o < b - 0.04);
    if (on.length === n - 1) return charBounds(cv, a, b, n);
    if (on.length > n - 1) { on.a = a; on.b = b; const dp = dipPick(cv, on, n, true); if (dp && dp.length === n - 1) return [a, ...dp, b];
      if (dp && dp.length && dp[0] > b0 - 0.3) { const k = dp.length, h = charBounds(cv, a, dp[0], n - k); return [...h.slice(0, n - k), ...dp, b]; } }   // 자음 자리가 일부만 뚜렷하면 뒤 글자들을 거기에(원래 길이 끝 근처 뒤부터) · 앞 글자들은 그 앞에서 나눔   // (12/11 사용자) 끄는 끝 낱말에 꾸밈음이 많아도 자음 자리로(마지막 글자가 앞 음에 붙지 않게)
    if (on.length >= 1 && on.length < n - 1) {   // (12/11 코덱스 [26]) 음 시작이 모자라면 둘째 글자부터 차례로 음 시작에 · 남은 글자는 마지막 음 안에서 고르게(추정)
      const bd = [a, ...on], r = n - 1 - on.length, lo = on[on.length - 1]; for (let i = 1; i <= r; i++) bd.push(lo + (b - lo) * i / (r + 1)); bd.push(b); return bd; }
    const bd = charBounds(cv, a, b0, n).slice(); bd[n] = b; return bd;
    }
  }
  // (12/11 사용자 '노래 끝난 뒤 얘기하는 부분에 가사가 들러붙음') 줄 시각 안(앞뒤 0.3초)에 정음(노래로 본 음)이 하나도 없는 줄 = 말소리·잡음에 붙은 것 → 아래 가사창·블록 위 글자 모두에서 뺌
  //  정음 열이 없는 옛 자료는 그대로 · 가사·점 수가 바뀌면 다시 계산
  function lyrLines(cv) { if (cv && cv._lyOf) cv = cv._lyOf;   // 화음 보기에서도 아래 가사창은 메인 노래 줄 그대로
    const ly = cv && cv.lyr; if (!ly || !Array.isArray(ly.lines)) return [];
    const P = Array.isArray(cv.pts) ? cv.pts : [], kt = tgCol(cv), key = lySig(ly) + "|" + P.length + "|" + kt; if (ly._ll && ly._ll.key === key) return ly._ll.L;
    const at = (x) => { let lo = 0, hi = P.length; while (lo < hi) { const m = (lo + hi) >> 1; if (+P[m][0] < x) lo = m + 1; else hi = m; } return lo; };
    const sung = (a, b) => { for (let i = at(a); i < P.length && +P[i][0] <= b; i++) if (P[i][kt] != null) return true; return false; };
    const L = ly.lines.filter(l => Array.isArray(l) && isFinite(+l[0])).slice().sort((a, b) => a[0] - b[0]).filter(l => !kt || !P.length || sung(+l[0] - 0.3, (isFinite(+l[1]) ? +l[1] : +l[0] + 2) + 0.3));
    // (12/11 [28]·[29] 실측 · 코덱스 P1·P2) 낱말 시작이 소리 없는 곳(앞 소리 끝 숨 자리)에 붙고 0.1~0.6초 뒤에야 목소리가 나면 그 낱말을 들리는 시작으로 옮김(줄 첫 낱말·줄 중간 낱말 모두)
    //  들리는 시작 = 낱말 자리~목소리 사이 보컬 크기(cv.env) 골짜기 뒤 처음 골짜기 + 25%×(최대 − 골짜기)를 넘는 곳(무성 자음 ㅎ·ㅊ·ㅅ 숨·터짐 포함) — 지금 자리가 이미 그 시작과 0.06초 안이면 그대로 · env가 없으면 목소리 0.06초 앞
    //  옮긴 뒤에도 낱말 순서(다음 낱말 −0.08초)를 지키고, 앞 낱말이 같이 이르면 함께 옮김 · 원본 가사는 안 바꾸고 화면용 사본만
    const vo = (p) => p[1] != null || p[2] != null, EV = envCv(cv);
    const heard = (a, t1) => { if (!EV) return t1 - 0.06; const f = (x) => Math.max(0, Math.min(EV.e.length - 1, Math.round(x / EV.hop))); let M = 0; for (let q = f(t1); q <= f(t1 + 0.2); q++) M = Math.max(M, EV.e[q]); if (!(M > 0)) return t1 - 0.06;
      let vq = f(a - 0.15); for (let q = f(a - 0.15); q <= f(t1); q++) if (EV.e[q] < EV.e[vq]) vq = q; const th = EV.e[vq] + 0.25 * (M - EV.e[vq]);   // (12/11 [30] 실측) 앞 소리 꼬리·숨(크기 9~20)이 '최대의 15%'를 넘어 이른 자리가 '들림'으로 잡히던 것 → 골짜기 뒤에서 골짜기 + 25%×(최대 − 골짜기)를 처음 넘는 곳
      for (let q = vq; q <= f(t1 + 0.1); q++) if (EV.e[q] >= th) return Math.min(t1, q * EV.hop); return t1 - 0.06; };   // (12/11 [31]) 크기가 목소리 첫 점 직후에야 넘으면 목소리 자리로
    if (P.length) for (let j = 0; j < L.length; j++) { const l = L[j], ws = Array.isArray(l[2]) && l[2].length ? l[2] : null; if (!ws) continue;
      const nw = ws.map(w => +w[0]); let ch = false;
      for (let k = 0; k < ws.length; k++) { const a = nw[k]; if (!isFinite(a) || Array.isArray(ws[k][2])) continue;   /* 엔진 글자 시각이 있는 낱말은 그대로 */ let i = at(a - 0.02), from = a; if (i < P.length && vo(P[i]) && +P[i][0] <= a + 0.02) {
          // (12/11 [32] 실측 · 코덱스 P1) 줄 첫 낱말이 앞 줄의 짧은 꼬리 소리(정음 없음 · 0.5초 안에 끝남) 위에 놓였으면 그 꼬리를 건너 정음 있는 노래 시작을 찾음
          if (k || !kt) continue; let r = i, tail = true; while (r < P.length && vo(P[r]) && (r === i || +P[r][0] - +P[r - 1][0] <= 0.1)) { if (P[r][kt] != null || +P[r][0] - a > 0.5) { tail = false; break; } r++; } if (!tail) continue;
          const te = +P[r - 1][0], tp = +P[r - 1][1], r0e = r; let nv = r; while (nv < P.length && !vo(P[nv])) nv++;
          while (r < P.length && P[r][kt] == null) r++; if (r >= P.length) continue;
          // (12/11 [33]·[34] 실측) 꼬리 = 외딴 점 1개(잡음)이거나, 첫 정음과 5반음 넘게 다른 높이이면서 다음 소리와 0.2초 넘게 떨어진 것(앞 줄 꼬리)만 — 정음 근처에서 바로 이어지는 시작음(스쿱·자기 첫소리)은 그대로
          const lone = r0e - i === 1 && (i === 0 || !vo(P[i - 1]) || +P[i][0] - +P[i - 1][0] > 0.1) && (nv >= P.length || +P[nv][0] - te > 0.1);   /* (12/11 [34]) 외딴 점 1개(잡음) 또는 5반음 넘게 다른 높이 + 0.2초 넘게 빔(앞 줄 꼬리) */
          if (!(lone || ((nv >= P.length || +P[nv][0] - te > 0.2) && !(isFinite(tp) && Math.abs(tp - +P[r][kt]) <= 500)))) continue; i = r; from = +P[r - 1][0]; }
        else while (i < P.length && !vo(P[i])) i++; if (i >= P.length) continue;
        const t1 = +P[i][0]; if (!(t1 - a > 0.105 && t1 - a <= 2)) continue;   /* (12/11 사용자 '가끔 가사를 생략') 0.6초보다 멀리 이른 낱말도(다음 낱말 앞까지만) — 이른 첫 글자가 소리 없는 곳에 놓여 안 그려지던 것 */ const hs = Math.max(from, heard(from, t1)); if (hs - a > 0.06) { nw[k] = hs; ch = true; } }
      if (!ch) continue;
      const end = isFinite(+l[1]) ? +l[1] : Infinity; for (let k = ws.length - 1; k >= 0; k--) { const lim = (k + 1 < ws.length ? nw[k + 1] : end) - 0.08; if (nw[k] > lim) nw[k] = Math.max(+ws[k][0], lim); }   // 순서 지킴(못 옮기면 덜 옮김)
      L[j] = Object.assign([nw[0] !== +ws[0][0] ? Math.max(+l[0], nw[0]) : l[0], l[1], ws.map((w, k) => nw[k] === +w[0] ? w : Object.assign([nw[k], w[1], ...w.slice(2)], { _o: w })), ...l.slice(3)], { _o: l }); }   // _o = 원본(글자 찍기가 원본을 고침)
    ly._ll = { key, L }; return L;
  }
  // (12/14 사용자 '새 곡에도 0.05초 늦추기' · '고친 걸 배워서 더 자동으로') 서버가 새 가사에 적어 준 늦추기 값(lyr.late: 첫 글자 "1"·안 글자 "0" + 첫소리 종류)을 자동 자리에 더함 · 손으로 맞춘 낱말("m")은 그대로
  const sndKind = (ch) => { const c = String(ch || "").charCodeAt(0); if (c >= 0xAC00 && c <= 0xD7A3) return "k" + "ptnptnnptssvpthhhhs"[Math.floor((c - 0xAC00) / 588)]; const e = String(ch || "").toLowerCase(); return /^[aeiou]$/.test(e) ? "ev" : /^[lmnrwy]$/.test(e) ? "en" : /^[bdgj]$/.test(e) ? "ep" : /^[fshvzx]$/.test(e) ? "es" : /^[ptkcq]$/.test(e) ? "eh" : ""; };
  function lateBd(cv, q, cs, bd) { const L = cv.lyr && cv.lyr.late; if (!L || typeof L !== "object" || !Array.isArray(bd) || (q && q[3] === "m")) return bd; const n = cs.length, r = bd.slice(), end = bd[n];
    for (let i = 0; i < n; i++) { const p = i ? "0" : "1", v = L[p + sndKind(cs[i])], d = +(v != null ? v : L[p]) || 0; r[i] = Math.max(i ? r[i - 1] + 0.01 : -1e9, Math.min(bd[i] + Math.max(0, Math.min(0.2, d)), Math.max(bd[i], end - 0.04 * (n - i)))); } return r; }
  // (12/14 사용자 '영어 가사는 음절로 묶어서 배치') 낱말 → 한 덩어리로 놓을 묶음의 시작 글자 순번들. 한글은 글자마다, 영어는 음절마다(beau·ti·ful)
  //  자주 나오는데 규칙으로 안 되는 낱말은 EN_SYL에 적어 둠 · 나머지는 모음 묶음 + 자음 나누기(자음 하나는 뒤로, 둘이면 사이 — 한소리 자음은 안 나눔)
  const EN_SYL = {}; "may·be ev·ery what·ev·er when·ev·er wher·ev·er how·ev·er who·ev·er fire·light fire·works eve·ning ev·ery·thing ev·ery·one ev·ery·bod·y ev·ery·where ev·ery·day some·thing some·one some·times some·where some·bod·y an·y·thing an·y·one an·y·more an·y·way an·y·where an·y·bod·y an·y man·y noth·ing no·bod·y with·out with·in in·side out·side be·side be·fore be·cause be·lieve be·tween be·hind be·yond be·gin be·long be·come be·ing a·way a·gain a·gainst a·bout a·bove a·cross a·fraid a·go a·live a·lone a·long al·ways al·read·y al·right al·most a·part a·round a·sleep a·wake to·day to·night to·geth·er to·mor·row for·ev·er for·get for·give nev·er ev·er ov·er o·ver un·der oth·er an·oth·er moth·er fa·ther broth·er sis·ter wheth·er ei·ther nei·ther bet·ter let·ter mat·ter ba·by la·dy cra·zy la·zy ti·ny ho·ly on·ly lone·ly love·ly mon·ey hon·ey stor·y sor·ry hap·py pret·ty beau·ti·ful beau·ty won·der·ful mem·o·ry mem·o·ries fam·i·ly fi·nal·ly real·ly real re·al·ize re·mem·ber re·mind re·turn re·gret i·de·a cre·ate po·em qui·et di·a·mond vi·o·let ra·di·o pi·an·o vid·e·o o·cean sci·ence li·on tri·al peo·ple lit·tle mid·dle sim·ple trou·ble dou·ble ta·ble ap·ple can·dle gen·tle bat·tle jun·gle sin·gle an·gel dan·ger stran·ger chang·es heav·en sev·en e·ven o·pen bro·ken to·ken spo·ken cho·sen fro·zen wom·an wom·en hu·man mo·ment mu·sic mag·ic mir·ror riv·er si·lence si·lent wait·ing heart·beat sun·shine sun·light moon·light mid·night rain·bow good·bye hel·lo heart·break sweet·heart dar·ling fire de·sire hour our flow·er pow·er show·er tow·er prayer world girl ooh yeah la·la na·ture pic·ture fu·ture se·cret per·fect prom·ise prob·lem ques·tion rea·son sea·son sum·mer win·ter au·tumn spring col·or shad·ow win·dow yel·low fol·low bod·y e·nough e·nerg·y eye eyes u·ni·verse dif·f'rent dif·fer·ent in·ter·est·ing choc·o·late tel·e·phone cam·er·a Sat·ur·day Sun·day Mon·day Fri·day li·ar i'm i'll i've you're they're we're you've they've could·n't would·n't should·n't did·n't does·n't is·n't was·n't have·n't has·n't had·n't are·n't weren't don't won't can't ain't gon·na wan·na got·ta 'cause sil·hou·ette sav·ior o·be·y cha·os he·ro po·et du·et ru·in flu·id go·ing do·ing see·ing cry·ing dy·ing ly·ing try·ing fly·ing play·ing say·ing know·ing grow·ing show·ing blow·ing some·how some·day home·town life·time time·less hope·less hope·ful care·ful care·less use·less love·less name·less place·es fac·es voic·es dance·floor base·ment state·ment move·ment".toLowerCase().split(" ").forEach(w => { const p = w.split("·"); EN_SYL[p.join("")] = p.map(x => x.length); });
  function enSyl(w0) { const w = w0.toLowerCase().replace(/’/g, "'"), n = w.length, own = Object.prototype.hasOwnProperty, cut = (L) => { const r = [0]; for (let i = 0; i < L.length - 1; i++) r.push(r[i] + L[i]); return r; };
    if (own.call(EN_SYL, w)) return cut(EN_SYL[w]); const sf = w.match(/^(.+)('s|s)$/); if (sf && own.call(EN_SYL, sf[1])) return cut(EN_SYL[sf[1]]);
    const V = (i) => /[aeiouy]/.test(w[i] || "") && !(w[i] === "y" && (i === 0 || /[aeiou]/.test(w[i + 1] || ""))) && !(w[i] === "u" && w[i - 1] === "q");
    let g = []; for (let i = 0; i < n; i++) { if (!V(i)) continue; const l = g[g.length - 1], two = l && l[1] === i - 1 && !(i - l[0] > 2) && !/^(ia|io|iu|eo|ua|uo|ue)$/.test(w.slice(i - 1, i + 1)); const keep = l && l[1] === i - 1 && (two || /^(tio|sio|cia|tia|cio|gio|gua|que|gue)$/.test(w.slice(i - 2, i + 1)) || (/(ue)$/.test(w.slice(0, i + 1)) && i === n - 1)); if (keep) l[1] = i; else g.push([i, i]); }
    if (!g.length) return [0]; const drop = (k) => { if (g.length > 1) g.splice(k, 1); }, last = () => g[g.length - 1];
    const body = w.replace(/'(s|ll|ve|re|d|m)$/, ""), m = body.length;   // 소리 없는 끝 e · -ed · -es
    { const l = last(); if (l[0] === l[1] && w[l[0]] === "e") { if (l[0] === m - 1 && !(w[m - 2] === "l" && m > 2 && !V(m - 3) && !/[lr]/.test(w[m - 3]))) drop(g.length - 1); else if (l[0] === m - 2 && w[m - 1] === "d" && !/[td]/.test(w[m - 3] || "")) drop(g.length - 1); else if (l[0] === m - 2 && w[m - 1] === "s" && !/(s|x|z|ch|sh|c|g)$/.test(w.slice(0, m - 2)) && !(w[m - 3] === "l" && !V(m - 4) && !/[lr]/.test(w[m - 4] || ""))) drop(g.length - 1); } }
    { const c = w.match(/^(.*[^aeiouy])e(ly|less|ness|ful|ment)(s?)$/); if (c) { const k = g.findIndex(x => x[0] === c[1].length && x[1] === x[0]); if (k > 0) drop(k); } }   // 낱말 속 소리 없는 e(lonely·hopeless)
    const r = [0]; for (let k = 1; k < g.length; k++) { const a = g[k - 1][1] + 1, b = g[k][0], c = w.slice(a, b); if (!c) { r.push(b); continue; } let s;
      if (c.length === 1) s = c === "x" || c === "y" || (c === "w" && w[a - 1] === "o") ? b : a; else if (/^(th|sh|ch|ph|wh|gh|ck)$/.test(c)) s = c === "ck" || c === "gh" ? b : a; else { const t2 = c.slice(-2); if (c.length === 2 && /^[bcdfgkpt]l$/.test(c) && b === n - 1 && w[b] === "e") s = a; else s = /^(th|sh|ch|ph|wh|bl|br|cl|cr|dr|fl|fr|gl|gr|pl|pr|sl|st|tr|tw|qu)$/.test(t2) && c.length > 2 ? b - 2 : /^(br|cr|dr|fr|gr|pr|tr|bl|cl|fl|gl|pl)$/.test(c) ? a : b - 1; }
      if (/^e(d|s|r|rs|st)?$|^ing(s)?$/.test(w.slice(b)) && c.length > 1 && !/^(.)\1$/.test(c) && /^(ng|th|sh|ch|ck|st|ld|nd|nt|rt|lt|rk|lk|nk|mp|sk|lp|rm|rn|lm)$/.test(c)) s = w.slice(b) === "e" ? s : b;   // sing·ing · hold·ing · want·ed
      if (s <= r[r.length - 1]) s = b > r[r.length - 1] ? b : r[r.length - 1] + 1; if (s < n) r.push(s); }
    return r; }
  // 묶음 시작 시각들 → 글자마다 시각(묶음 안은 고르게) · 저장 모양(글자 수만큼)은 그대로라 서버·옛 기록과 맞음
  const sylSpread = (us, ut, n, end) => { const r = []; for (let k = 0; k < us.length; k++) { const e = k + 1 < us.length ? us[k + 1] : n, b = k + 1 < us.length ? ut[k + 1] : end; for (let i = us[k]; i < e; i++) r.push(ut[k] + (b - ut[k]) * (i - us[k]) / (e - us[k])); } r.push(end); return r; };
  const EN_RE = /[A-Za-zÀ-ÖØ-öø-ÿ]/;
  // 영어가 든 낱말의 글자 경계: 음 시작은 묶음 수만큼만 찾음(늦추기 값이 있으면 묶음에 더함)
  function sylWord(cv, q, a, d0, d) { const cs = [...String(q[1])], n = cs.length, us = sylCut(q[1]), end = a + d, own = sylBd(q, n, end), u0 = own ? [...us.map(i => own[i]), end] : charBoundsX(cv, a, a + d0, end, us.length), u = cv.lyr.late ? lateBd(cv, q, us.map(i => cs[i]), u0) : u0;
    const b0 = own ? own.slice() : sylSpread(us, u0, n, end), bd = own ? b0.slice() : sylSpread(us, u, n, end);
    if (own) us.forEach((s, k) => { const e = k + 1 < us.length ? us[k + 1] : n, lim = u[k + 1]; for (let i = s; i < e; i++) bd[i] = Math.min(own[i] + u[k] - u0[k], Math.max(u[k], lim)); });   // (코덱스) 이미 있는 글자 시각은 다시 고르게 펴지 않고 늦추기만 더함
    return { us, u, bd, b0 }; }
  const _SY = new Map();
  function sylCut(word) { const w = String(word), h = _SY.get(w); if (h) return h; const cs = [...w], r = []; let i = 0; while (i < cs.length) { if (!/[A-Za-zÀ-ÖØ-öø-ÿ]/.test(cs[i])) { r.push(i++); continue; } let j = i; while (j < cs.length && /[A-Za-zÀ-ÖØ-öø-ÿ'’]/.test(cs[j])) j++; for (const x of enSyl(cs.slice(i, j).join(""))) r.push(i + x); i = j; }
    const out = []; let lead = -1; for (const x of r) { if (/[\p{L}\p{N}]/u.test(cs[x])) { out.push(lead >= 0 ? lead : x); lead = -1; } else if (!out.length && lead < 0) lead = x; } if (!out.length) out.push(0); out[0] = 0;   // 부호는 앞 덩어리에(맨 앞 부호는 뒤 덩어리에)
    if (_SY.size > 3000) _SY.clear(); _SY.set(w, out); return out; }
  // 자동이 처음 놓은 글자 자리(배움 자료): 사람이 처음 고치기 전에 한 번
  function lyrBase(cv) { const S = sylTimes(cv) || [], ly = cv.lyr, seen = new Set(), words = []; for (const x of S) { const wd = x.wd; if (seen.has(wd) || wd.m) continue; seen.add(wd); const li = ly.lines.indexOf(wd.ln); if (li < 0 || !Array.isArray(wd.ln[2])) continue; words.push([li, wd.ln[2].indexOf(wd.q), String(wd.q[1]), wd.b0.slice(0, wd.n).map(v => Math.round(v * 1000) / 1000), ...(wd.us ? [wd.us] : [])]); }
    return { v: ly.v || null, alt: !!ly.alt, late: ly.late || null, at: new Date().toISOString(), words }; }
  function sylTimes(cv) {
    const ly = cv && cv.lyr; if (!ly || !Array.isArray(ly.lines) || !ly.lines.length) return null;
    lyrOnsets(cv); const OFF_ = (Array.isArray(cv._fixes) ? cv._fixes : []).filter(f => f && f.off), key = lySig(ly) + "|" + cv._lyRev + "|" + OFF_.map(f => f.t0 + "~" + f.t1).join(); if (ly._st && ly._st.key === key) return ly._st.S;
    const LN = lyrLines(cv), S = [];
    LN.forEach((ln, j) => { const ws = Array.isArray(ln[2]) && ln[2].length ? ln[2] : null; if (!ws) return;
      ws.forEach((q, k) => { const a = +q[0]; if (!isFinite(a)) return; const nx = ws[k + 1] ? ws[k + 1][0] : ln[1], [d, d0] = wordLen(cv, LN, j, ln, ws, k, a, nx), cs = [...String(q[1])], W_ = /[A-Za-zÀ-ÖØ-öø-ÿ]/.test(String(q[1])) ? sylWord(cv, q, a, d0, d) : null, bd0 = W_ ? W_.b0 : sylBd(q, Math.max(1, cs.length), a + d) || charBoundsX(cv, a, a + d0, a + d, Math.max(1, cs.length)), bd = W_ ? W_.bd : ly.late ? lateBd(cv, q, cs, bd0) : bd0;
        const wd = Object.defineProperty({ q: q._o || q, ln: ln._o || ln, bd, b0: bd0, us: W_ ? W_.us : null, n: cs.length, m: q[3] === "m" }, "it", { value: [] });   // (12/11 사용자 '글자 시작 찍기') 강사가 손으로 맞춘 낱말(넷째 칸 "m")은 그린 자리 = 글자 시작 그대로
        if (W_) { W_.us.forEach((i, k) => { const nx_ = W_.us[k + 1], s = cs.slice(i, nx_).join("").trim(); if (!s) return; const x_ = { t: W_.u[k], e: W_.u[k + 1], s: nx_ != null && EN_RE.test(cs[nx_ - 1]) && EN_RE.test(cs[nx_]) ? s + "-" : s, wd, ci: i }; wd.it.push(x_); S.push(x_); }); return; }   // 영어 = 음절 묶음(악보처럼 beau- ti- ful)
        let first = true; cs.forEach((ch, i) => { if (/\s/.test(ch)) return; if (!first && !/[\p{L}\p{N}]/u.test(ch)) { S[S.length - 1].s += ch; return; } first = false; const x_ = { t: bd[i], e: bd[i + 1], s: ch, wd, ci: i }; wd.it.push(x_); S.push(x_); }); }); });
    // (12/11 사용자 '어·도가 제 위치보다 왼쪽') 블록 위 글자 자리(v): 앞 소리에서 이어 부르며 음이 바뀌는 글자는 음정선이 새 음에 닿는 곳(0.25초 안, 새 정음 ±60센트)
    //  소리 끊긴 뒤 시작하는 글자는 그대로 t(자음·숨부터 들림) · 아래 가사창 차오름(t)은 그대로
    { const P = Array.isArray(cv.pts) ? cv.pts : [], kt = tgCol(cv);
      const sE0_ = songEnd(cv), sEnd_ = sE0_ != null ? sE0_ + 0.3 : null;   // 노래 끝 0.3초 뒤부터는 말소리
      for (const x of S) { x.v = x.t; if (!kt) continue; let lo = 0, hi = P.length; while (lo < hi) { const m = (lo + hi) >> 1; if (+P[m][0] < x.t) lo = m + 1; else hi = m; }
        { let sg = false; for (let i = Math.max(0, lo - 6); i < P.length && +P[i][0] <= x.e; i++) if (+P[i][0] >= x.t - 0.1 && (P[i][kt] != null || (cv._orig && cv._orig[i] != null) || (P[i][1] != null && OFF_.some(f => +P[i][0] >= f.t0 - 0.001 && +P[i][0] <= f.t1 + 0.001)))) { sg = true; break; } x.ns = !sg; }   /* (12/14 사용자 '멀이 안 보여') 🎤원음으로 둔 음은 정음 칸이 비어도 노래 */ if (sEnd_ != null && x.t >= sEnd_) x.ns = x.end_ = true; if (x.wd.m) { x.ns = false; continue; }   // (12/11 사용자 '노래 끝난 뒤 말소리에 가사') 글자 구간에 정음(노래)이 하나도 없으면 블록 위에 안 그림(가사창은 그대로)
        if (!(lo > 0 && P[lo - 1][1] != null && x.t - +P[lo - 1][0] <= 0.06)) continue; const lim = Math.min(x.e, x.t + 0.35); let tg = null;
        const pt_ = P[lo - 1][kt] != null ? +P[lo - 1][kt] : null; { for (let i = lo; i < P.length && +P[i][0] < lim; i++) if (P[i][kt] != null && (pt_ == null || Math.abs(+P[i][kt] - pt_) >= 50)) { tg = +P[i][kt]; break; } }   /* 글자 시작이 앞 음 끝(슬로프 직전)에 걸려도 새 음을 찾음 */
        for (let i = lo; i < P.length && +P[i][0] < lim; i++) { if (tg == null && P[i][kt] != null) tg = +P[i][kt]; if (tg != null && P[i][1] != null && Math.abs(+P[i][1] - tg) <= 60 && P[i + 1] && P[i + 1][1] != null && Math.abs(+P[i + 1][1] - tg) <= 60) { x.v = +P[i][0]; break; }   /* (12/11 코덱스 [46] P2) 한 점 스침 말고 두 점 연속으로 닿은 곳 · (12/11 사용자 '슬로프 내려가기 직전 가사는 대부분 내려간 뒤가 맞음') 미끄러짐 끝(새 음 도착)에 그림 */ } } }
    // (12/14 사용자 "'And'가 사라졌어 · 'ly'를 옮기다 사라졌어") 정음이 안 정해진 짧은 글자까지 말소리로 보고 숨겼음 → 그 줄의 절반 넘게 부른 줄이면 다 보임 · 손으로 놓은 글자는 늘 보임
    { const C = new Map(); for (const x of S) { const c = C.get(x.wd.ln) || [0, 0]; c[0]++; if (!x.ns) c[1]++; C.set(x.wd.ln, c); } for (const x of S) if (x.ns && !x.end_) { const c = C.get(x.wd.ln); if (c[1] * 2 >= c[0]) x.ns = false; } }
    S.sort((x, y_) => x.t - y_.t); ly._st = { key, S }; return S;
  }
  // (12/11 사용자 '엔진이 직접 맞추면') 서버가 낱말에 글자(음절)별 시작 시각을 붙여 주면([시작, 낱말, [글자1, 글자2, …]]) 그 시각을 그대로 글자 경계로 — 아래 가사창·블록 위 글자 같이 씀 · 수·순서가 안 맞으면 앱 추정
  // (12/14 사용자 '4반음 이상 내려갔다가 2음 안에 다시 올라오면 글자를 앞뒤 글자 높이쯤에 두고 점선으로 이어 줘') 글자마다 부른 높이(센트) → 잠깐 내려간 글자면 앞뒤 중 낮은 쪽 높이, 아니면 null · 화면 이동과 무관하게 곡 시각으로만 정함
  function sylCent(cv, x) { const P = cv.pts || [], kt = tgCol(cv), a = x.v != null ? x.v : x.t, b = Math.min(x.e, a + 0.5), F = (cv._fixes || []).filter(f => f && f.off), v = []; let lo = 0, hi = P.length; while (lo < hi) { const m = (lo + hi) >> 1; if (+P[m][0] < a) lo = m + 1; else hi = m; }
    for (let i = lo; i < P.length && +P[i][0] < b; i++) { const p = P[i], off = F.some(f => p[0] >= f.t0 && p[0] <= f.t1), c = off || !kt || p[kt] == null ? p[1] : p[kt]; if (c != null) v.push(+c); } if (!v.length) return null; v.sort((p, q) => p - q); return v[v.length >> 1]; }
  function sylDip(S, k, H) { const ok = (a, b) => a >= 0 && b < S.length && !S[a].ns && !S[b].ns && S[b].t - S[a].e < 0.6 && S[b].t - S[a].t < 3; const c = H(k); if (c == null) return null;
    for (const s of [k, k - 1]) { if (s < 1 || !ok(s - 1, s) || (s < k && !ok(s, k))) continue; const p = H(s - 1), c0 = H(s); if (p == null || c0 == null || p - c0 < 400 || p - c < 400) continue;   // s = 처음 내려간 글자
      for (let n = k + 1; n <= s + 2; n++) { if (!ok(n - 1, n)) break; const u = H(n); if (u != null && u - c >= 400) return Math.min(p, u); } } return null; }
  // 글자 첫소리가 바람 소리(ㅅ·ㅆ·ㅈ·ㅉ·ㅊ, 영어 s·z·c·j·x·ts)이고 그 자리에 치찰음 모양이 있으면 그 모양(가장 가까운 것)
  function sibOf(UB, sy) { const s = String(sy.s || ""), h = s.charCodeAt(0) - 0xac00, on = h >= 0 && h < 11172 ? [9, 10, 12, 13, 14].includes(Math.floor(h / 588)) : /^[^a-z]*(s|z|c|j|x|ts)/i.test(s); if (!on) return null; const a = sy.t, b = Math.max(sy.t, sy.v != null ? sy.v : sy.t); let best = null, bd = 0.2;
    for (const u of UB || []) { if (u.k !== "s") continue; const d = Math.max(0, u.t0 - b, a - u.t1); if (d < bd) { bd = d; best = u; } } return best; }
  // (12/14 사용자 '블롭 위 가사가 화면이 스크롤됨에 따라 재정렬되지 않게') 글자 자리를 화면에 보이는 것만 보고 매번 잡던 탓에, 옆 글자가 들어오고 나갈 때마다 자리가 바뀌었음
  //  → 곡 시각으로 나눈 묶음(글자 사이가 넓게 빈 곳에서 끊음)마다 한 번만 정함: 가로 = 곡 처음부터의 거리 · 세로 = 그 아래 음 높이에서 몇 px 위. 화면 이동·재생·위 여백 변화는 자리를 안 바꿈(확대·음 고침·가사 고침 때만 다시)
  //  o = { kt, bh, HP, X(초→px, 스크롤 빼고), k(센트당 px), noRaw, uv, gain(음 → 크기 배율), mt(글, 크기 → 폭), H(글자 → 부른 높이), drag(글자 → 끄는 중) }
  function lyrGroups(S, D, X) {
    const I = []; S.forEach((sy, k) => { if (!sy.ns) I.push({ x: X(sy.v != null ? sy.v : sy.t), t: sy.v != null ? sy.v : sy.t, k, w: 13 * [...sy.s].length }); }); for (const d of D) I.push({ x: X(d.t), t: d.t, d, w: 22 }); I.sort((a, b) => a.x - b.x);
    const R = []; let g = null, e = 0; for (const i of I) { if (!g || i.x - e > 120) R.push(g = { it: [], x0: i.x, t0: i.t }); g.it.push(i); g.x1 = i.x; g.t1 = i.t; e = i.x + i.w; } return R;
  }
  function lyrObs(cv, o, a, b) {   // [a, b]초 안의 가릴 수 없는 것들: 막대 · 치찰음 모양 · 음정선
    const P = cv.pts || [], { kt, bh, X, k: K } = o, Y = (c) => -c * K, at = (q) => { let lo = 0, hi = P.length; while (lo < hi) { const m = (lo + hi) >> 1; if (+P[m][0] < q) lo = m + 1; else hi = m; } return lo; };
    const i0 = at(a), i1 = at(b), F = cv._fixes || [], fx = (q) => F.findIndex(f => q >= f.t0 - 1e-6 && q < f.t1 - 1e-6), AM = ambOf(cv), cOf = (p) => p[kt] != null ? p[kt] : p[kt + 1] != null && AM.some(r => p[0] >= r[0] - 0.01 && p[0] <= r[1] + 0.01) ? p[kt + 1] : null, bars = []; let r = null;
    for (let i = i0; i < i1; i++) { const p = P[i], c = cOf(p); if (c == null) { r = null; continue; } const f = fx(p[0]); if (!r || r.c !== c || r.f !== f || p[0] - r.l >= BAR_GAP) bars.push(r = { c, f, t0: p[0] }); r.l = p[0]; r.t1 = p[0] + 0.04; }
    const BA = bars.filter(q => q.f >= 0 || q.t1 - q.t0 >= 0.07).map(q => ({ t0: q.t0, x0: X(q.t0), x1: X(q.t1), y: Y(q.c), h: Math.max(bh, bh * o.gain((q.t0 + q.t1) / 2)) })), UA = [];
    for (const u of o.uv || []) { if (u[1] < a || u[0] > b) continue; const n = u[2] === "s" ? BA.find(q => q.t0 >= u[1] - 0.02 && q.t0 - u[1] <= SIB_GAP) : null, c = n ? null : uvAnchor(cv, kt, u[0], u[1]); if (!n && c == null) continue;   // 붙을 음이 없는 치찰음 = 자리로 안 삼음(바닥에 붙던 까닭)
      const w = Math.max(4, X(u[1]) - X(u[0])); UA.push({ x0: n ? n.x0 - w : X(u[0]), x1: n ? n.x0 : Math.max(X(u[0]) + 4, X(u[1])), y: n ? n.y : Y(c), h: Math.max(12, bh * 1.2), t0: u[0], t1: u[1], k: u[2] }); }
    const BD = badOf(cv), al = (p, q) => !!q && Math.abs(q[0] - p[0]) <= 0.06 && (q[1] == null || p[1] == null || Math.abs(q[1] - p[1]) <= 400), V = []; for (let i = i0; i < i1; i++) { const p = P[i]; if ((al(p, P[i - 1]) || al(p, P[i + 1])) && !BD.some(q => p[0] >= q[0] - 0.02 && p[0] <= q[1] + 0.02)) V.push(p); }   // 화면에 안 그리는 튄 점은 피하지 않음
    return { BA, UA, VL: V.length ? V : P.slice(i0, i1) };
  }
  // (11/26 사용자 '숨쉬는 음이 자꾸 상하로 왔다갔다') 앞뒤 0.6초 안 가장 가까운 정음 · (12/14 사용자 '이렇게 바닥에 붙지 않게') 보정을 끈 음 옆은 정음이 없어 맨 아래로 떨어졌음 → 그 음의 회색·분홍 막대 높이, 그것도 없으면 부른 높이
  function uvAnchor(cv, kt, a, b) { const P = cv.pts || [], near = (get) => { let lo = 0, hi = P.length, best = null, bd = 9; while (lo < hi) { const m = (lo + hi) >> 1; if (+P[m][0] < a) lo = m + 1; else hi = m; }
      for (let i = lo - 1; i >= 0 && a - P[i][0] <= 0.6; i--) if (get(P[i]) != null) { best = get(P[i]); bd = a - P[i][0]; break; } for (let i = lo; i < P.length && P[i][0] - b <= 0.6; i++) if (P[i][0] >= b && get(P[i]) != null) { if (P[i][0] - b < bd) best = get(P[i]); break; } return best; };
    const c = near(p => p[kt]); if (c != null) return c; let g = null, gd = 0.6; for (const q of ghostsOf(cv, kt)) { const d = Math.max(0, q.t0 - b, a - q.t1); if (d <= gd && (g == null || d < gd)) { g = q.c; gd = d; } } return g != null ? g : near(p => p[1]); }
  function lyrLay(cv, o, S, grp) {
    const { kt, bh, X, k: K, mt } = o, Y = (c) => -c * K, HX = hiTop(cv), OB = lyrObs(cv, o, grp.t0 - 1.5, grp.t1 + 2.5), { VL } = OB, VX = VL.map(p => X(p[0])), OUT = [], BXA = [];
    const vAt = (xa) => { let a = 0, b = VX.length; while (a < b) { const m = (a + b) >> 1; if (VX[m] < xa) a = m + 1; else b = m; } return a; };
    let UB = [], BR = [], BX = []; const aim = (c) => { const f = (q) => q.x1 > c - 400 && q.x0 < c + 400; UB = OB.UA.filter(f); BR = OB.BA.filter(f); BX = BXA.filter(q => Math.abs(q[0] - c) < 400); };
    const topIn = (xa, xb, nu) => { let tp = 1e9; if (!nu) for (const b of UB) if (b.x1 > xa && b.x0 < xb) tp = Math.min(tp, b.y - Math.max(b.h, bh) - 2); for (const b of BR) { if (b.x1 < xa || b.x0 > xb) continue; tp = Math.min(tp, b.y - Math.max(b.h * 1.1, 10) - 2); }
      for (let u = Math.max(0, vAt(xa) - 1); u < VL.length; u++) { const p = VL[u]; if (VX[u] < xa && !(VL[u + 1] && VL[u + 1][0] - p[0] <= 0.13)) continue; if (VX[u] > xb && !(u && VX[u - 1] <= xb && p[0] - VL[u - 1][0] <= 0.13)) break; const hx = HX ? HX.get(p) || 0 : 0; for (let c = 1; c < p.length; c++) { if ((c === 1 && o.noRaw) || p[c] == null) continue; tp = Math.min(tp, Y(p[c] + (c === kt ? 0 : hx)) - 6); } } return tp; };
    // (12/14 사용자 '그래프와 겹치지 않게') 말풍선 네모(반너비 hw·반높이 hh)가 선·블록·먼저 놓은 말풍선에 안 닿는 자리: 옆으로 24px까지 조금 비키거나 그만큼 위로 — 덜 움직이는 쪽
    const segHit = (xa, xb, ya, yb) => { for (let u = Math.max(1, vAt(xa)); u < VL.length; u++) { const p = VL[u - 1], q = VL[u], a = VX[u - 1], b = VX[u]; if (a > xb) break; if (q[0] - p[0] > 0.13) continue; const f0 = b > a ? Math.max(0, (xa - a) / (b - a)) : 0, f1 = b > a ? Math.min(1, (xb - a) / (b - a)) : 1;
        for (let c = o.noRaw ? 2 : 1; c < p.length; c++) { if (c === kt || p[c] == null || q[c] == null) continue; const y0 = Y(p[c]), y1 = Y(q[c]), u0 = y0 + (y1 - y0) * f0, u1 = y0 + (y1 - y0) * f1, up = HX ? K * Math.max(HX.get(p) || 0, HX.get(q) || 0) : 0; if (Math.min(u0, u1) - up < yb + 4 && Math.max(u0, u1) > ya - 4) return true; } }
      return UB.some(b => b.x1 > xa && b.x0 < xb && b.y - b.h < yb && b.y + b.h > ya) || BR.some(b => b.x1 > xa && b.x0 < xb && b.y - b.h * 0.8 < yb && b.y + b.h * 0.8 > ya); };
    // 겹침은 지금 배율과, 피드백 상자 자리를 비우느라 위아래가 0.65배까지 눌린 배율 둘 다에서 봄(그 사이에서도 안 겹침)
    const Z = 0.65, tops = new Map(), topAt = (cx, cy, hw, hh) => { const k = cx.toFixed(1) + "|" + hw.toFixed(1); let v = tops.get(k); if (v == null) { v = topIn(cx - hw - 3, cx + hw + 3); tops.set(k, v); } return v > 1e8 ? cy + hh + 3 : v; };
    const hit = (cx, cy, hw, hh, q) => { if (Math.abs(cx - q[0]) >= hw + q[2]) return false; const h = hh + q[3], d = cy - q[1]; if (Math.abs(d) < h) return true; const tp = topAt(cx, cy, hw, hh), d2 = (tp * Z - (tp - cy)) - q[4]; return d > 0 ? d2 < h : d2 > -h; };
    let OL = -1e9, OH = 1e9; const free = (cx, cy, hw, hh) => cx > OL + 5 && cx < OH - 5 && !BX.some(q => hit(cx, cy, hw, hh, q)),   // (12/15 사용자 '가사 순서가 바뀌는 현상') 이미 놓은 앞 글자보다 오른쪽 · 뒤 글자보다 왼쪽에만
      SH_ = [0, 4, -4, 8, -8, 12, -12, 16, -16, 20, -20, 24, -24];
    const spot = (c0, hw, hh, near, only, sib) => { const at = (cx) => { let v = topIn(cx - hw - 3, cx + hw + 3, !sib); if (v > 1e8 && near) v = topIn(cx - near - hw, cx + near + hw, !sib); if (!sib) v = Math.min(v, topIn(cx - hw - 3, cx + hw + 3));   /* 남의 치찰음 모양은 피하기만 하고 자기 자리로 삼지 않음 */ return v > 1e8 ? null : v - hh - 3; }; let best = null, bc = 1e9;
      for (const d of only ? [0] : SH_) { const cy = at(c0 + d); if (cy == null || !free(c0 + d, cy, hw, hh)) continue; const cost = cy0(cy) + Math.abs(d) * 1.3; if (cost < bc - 0.01) { bc = cost; best = [c0 + d, cy]; } } if (best) return best;
      let cx = c0, cy = at(cx); if (!only) for (const d of SH_) { if (cy != null) break; cy = at(c0 + d); } for (let it = 0; it < 6 && cy != null && !only; it++) { const h = BX.find(q => hit(cx, cy, hw, hh, q)); if (!h) break; const c2 = h[0] + h[2] + hw + 0.5; if (c2 >= OH - 5) break; cx = c2; cy = at(cx); } if (!only && (cx <= OL + 5 || cx >= OH - 5)) { if (OH - OL < 24) jam = true; cx = OH - OL < 12 ? (OL + OH) / 2 : Math.max(OL + 5.5, Math.min(OH - 5.5, cx)); OL = cx - 6; OH = cx + 6; const c3 = at(cx); if (c3 != null) cy = c3; }   /* 옆자리가 없으면 순서를 지키며 위로 */ if (cy == null) return null; for (let it = 0; it < 40 && !free(cx, cy, hw, hh); it++) cy -= 5; return [cx, cy]; }, cy0 = (cy) => -cy;
    const put = (cx, cy, hw, hh, q) => { const tp = topAt(cx, cy, hw, hh); BXA.push([cx, cy, hw, hh, tp * Z - (tp - cy)]); OUT.push({ cx, c: -tp / K, up: tp - cy, hw, hh, ...q }); };
    const G_ = grp.it.filter(i => !i.d).map(i => ({ ...i, sb: o.uv ? sibOf(OB.UA, S[i.k]) : null })).sort((a, b) => (b.sb ? 1 : 0) - (a.sb ? 1 : 0) || a.k - b.k);   // 치찰음 글자부터 제자리(그 모양 바로 위)를 잡고 나머지가 비킴
    let jam = false; for (let pass = 0; pass < 2; pass++) { if (pass) { if (!jam) break; OUT.length = BXA.length = 0; G_.sort((a, b) => a.k - b.k); }   // 앞뒤 글자 사이에 낄 자리가 없던 묶음 = 왼쪽부터 차례로 다시
    for (const { k, sb, x: x0 } of G_) { const sy = S[k], n = S[k + 1], nx = n ? X(n.v != null ? n.v : n.t) : x0 + 300; aim(x0);   /* (12/11) 소리 끊긴 뒤 글자는 가사창과 같은 t · 이어 부르며 음 바뀌는 글자만 새 음에 닿는 곳(v) */
      let fz = 22; const tw0 = mt(sy.s, 22), room = Math.max(nx - x0 + 10, 0); if (tw0 > room) fz = Math.max(13, Math.floor(22 * room / tw0));
      const tw = mt(sy.s, fz), near = Math.abs(X(sy.t + 0.5) - x0), pl = [...sy.s].length > 1 && !!sy.wd.us, hh = pl ? fz / 2 + 4 : Math.min(Math.max(tw, fz) / 2 + 5, Math.max(fz / 2 + 2, (nx - x0) / 2 + 3)), hw = pl ? tw / 2 + 5 : hh;   // 영어 음절 = 알약, 한 글자 = 동그라미(빠른 구간은 다음 글자까지 거리만큼 작게)
      const drag = o.drag(sy), s_ = drag ? null : sb; OL = -1e9; OH = 1e9; if (!drag) for (const q of BXA) if (q.k != null && Math.abs(q[0] - x0) < 300) { if (q.k < k) OL = Math.max(OL, q[0]); else OH = Math.min(OH, q[0]); }   // (12/14 사용자 '해당 시빌런스 블롭 위에 가사를 위치시켜') ㅅ·ㅊ·s로 시작하는 글자 = 그 치찰음 모양 바로 위(앞뒤 글자 높이로 올리지 않음)
      const sp = spot(s_ ? (s_.x0 + s_.x1) / 2 : x0 - 2 + tw / 2, hw, hh, near, drag, !!s_); if (!sp) continue; let [cx, cy] = sp, dy = null;
      if (s_) { const c0 = (s_.x0 + s_.x1) / 2, b0 = s_.y - Math.max(s_.h, bh) - 5 - hh; sib: for (let t_ = b0; t_ > cy; t_ -= 6) for (const d of SH_) { const c = c0 + d; if (free(c, t_, hw, hh) && !segHit(c - hw, c + hw, t_ - hh, t_ + hh)) { cx = c; cy = t_; break sib; } } }   // 옆 음이 높아도 선에 안 닿는 한 그 모양 바로 위
      { const dc = null; /* (12/14 사용자 '이렇게 하지는 말자') 잠깐 내려간 글자를 위로 띄우고 점선으로 잇던 것 끔 → 그 음 바로 위(보통 자리) · 예전: s_ ? null : sylDip(S, k, o.H) */ if (dc != null) { const b_ = topIn(x0 - 4, x0 + tw + 4), c0 = x0 - 2 + tw / 2; if (b_ < 1e8) dip: for (let t_ = Y(dc - 90); b_ - t_ > hh + 22; t_ += 10) for (const d of SH_) { const c = c0 + d; if (free(c, t_, hw, hh) && !segHit(c - hw - 3, c + hw + 3, t_ - hh, t_ + hh)) { cx = c; cy = t_; dy = -b_ / K; break dip; } } } }   // 잠깐 내려간 음: 앞뒤 글자 높이쯤 + 블록까지 점선(골이 좁아 선에 닿으면 조금 더 아래 · 그래도 닿으면 보통 자리)
      put(cx, cy, hw, hh, { sy, x0, tw, fz, pl, dy }); BXA[BXA.length - 1].k = k; } } OL = -1e9; OH = 1e9;
    const dw = Math.max(10, mt("-", 22)); for (const i of grp.it) { if (!i.d) continue; aim(i.x); let pv = null; for (const x of S) { if (x.ns) continue; if ((x.v != null ? x.v : x.t) > i.t + 0.02) break; pv = x; } const r = pv && /[a-z]/i.test(pv.s) ? 7.7 : 11,   /* (12/14 사용자 '영어 가사일 땐 ~를 70% 정도로 작게') 이어 부르는 앞 글자가 영어면 */ c0 = i.x + dw / 2; let sp = spot(c0, r, r, 0); if (!sp) continue; if (Math.abs(sp[0] - c0) > 24.5) { sp = null; lift: for (let u = 0; u <= 60; u += 4) for (const s of SH_) { const c = c0 + s, v = topIn(c - r - 3, c + r + 3); if (v < 1e8 && free(c, v - r - 3 - u, r, r)) { sp = [c, v - r - 3 - u]; break lift; } } if (!sp) continue; }   /* 옆 글자에 막히면 조금 위로 */ put(sp[0], sp[1], r, r, { d: i.d }); }   // 이어 부른 음의 '~'(글자와 겹치면 안 그림)
    return OUT;
  }
  // (12/14 사용자 '블롭 위 음표가 왼쪽에 걸리지 않고 바로 퇴장하게') 화면엔 잘려 보여도 그 음이 실제로 시작한 시각 — 이름표를 거기에 붙여 블록과 함께 흘러 나가게(이름표가 다 나갈 만큼인 4초까지만 거슬러 감)
  function runHead(cv, kt, t0, fxOf) { const P = cv.pts || []; let lo = 0, hi = P.length; while (lo < hi) { const m = (lo + hi) >> 1; if (+P[m][0] < t0 - 1e-6) lo = m + 1; else hi = m; } if (!P[lo]) return t0;
    const c = P[lo][kt], f = fxOf(+P[lo][0]); let i = lo; while (i > 0 && P[i - 1][kt] === c && P[i][0] - P[i - 1][0] < BAR_GAP && t0 - P[i - 1][0] < 4 && fxOf(+P[i - 1][0]) === f) i--; return +P[i][0]; }
  // (12/14 사용자 '이 음은 그 음의 연장선 — "-"가 들어가면') 새 글자 없이 앞 글자를 이어 부르며 높이만 바뀐 블록의 시작들 — 블록 위에만 '-'(아래 가사창·저장 자료에는 없음)
  //  조건: 앞 블록과 0.15초 안에 이어짐 · 다음 글자까지 0.2초 이상 남음 · 이음 자리에 자음(ㅅ·ㅊ 등) 소리 없음 · 앞 글자 구간 안
  function noteRuns(cv) { const kt = tgCol(cv), R = []; let r = null; if (kt) for (const p of cv.pts || []) { if (p[kt] == null) continue; const t = +p[0], c = +p[kt]; if (r && r.c === c && t - r.b < BAR_GAP) { r.b = t; r.n++; } else R.push(r = { a: t, b: t, c, n: 1 }); } return R; }
  // (12/14 사용자 '이런 구간에선 "-"가 더 나오게') 자동 보정이 정음을 안 정한 곳(회색 점선 블록)도 0.14초 넘게 머물렀으면 음 하나로 셈
  function sungRuns(cv) { const R = noteRuns(cv), kt = tgCol(cv), gh = typeof ghostsOf === "function" && kt ? ghostsOf(cv, kt) : []; return gh.filter(g => g.t1 - g.t0 >= 0.14).map(g => ({ a: g.t0, b: Math.max(g.t0, g.t1 - 0.04), c: g.c, n: 2 })).concat(R).sort((x, y) => x.a - y.a); }
  function melis(cv, S, R) { const out = [], P = cv.pts || [], joined = (a, b) => { let lo = 0, hi = P.length; while (lo < hi) { const m = (lo + hi) >> 1; if (+P[m][0] < a - 1e-6) lo = m + 1; else hi = m; } let q = a; for (; lo < P.length && +P[lo][0] <= b + 1e-6; lo++) { if (P[lo][1] == null) continue; if (P[lo][0] - q > 0.1) return false; q = +P[lo][0]; } return b - q <= 0.1; };   // 사이에 소리가 안 끊김
    const U = cv.uv || [], vt = (x) => x.v != null ? x.v : x.t; let k = 0;
    for (let i = 1; i < R.length; i++) { const b = R[i], p = R[i - 1]; const nb = R[i + 1], te = nb && nb.a - b.b < 0.2 ? nb.a : b.b + 0.04; if (b.n < 2 || p.n < 2 || b.a - p.b > 0.5) continue;
      while (k < S.length && vt(S[k]) <= b.a - 0.12) k++; const x = S[k - 1], n = S[k]; if (!x || x.ns || vt(x) > p.b) continue;
      // (12/14 사용자 '붙어 있던 음절을 이동시키면 그 사이에 "-"가 자동으로') 사람이 옮긴 글자 바로 앞의 빈 블록: 소리가 잠깐 끊겼거나 자음이 끼어도, 같은 높이여도 '-'(사람이 '여기가 글자 시작이 아님'을 정해 준 자리)
      const hm = (q) => !!(q && q.wd && q.wd.m), hand = (hm(n) || hm(x)) && ((n && x.wd === n.wd) || b.a - p.b <= 0.25), jo = b.a - p.b <= 0.15 || joined(p.b, b.a); if (!hand && (!jo || Math.abs(b.c - p.c) < 50)) continue;
      if (x.e < b.a && !hand && !(b.a - x.e < 1.5 && joined(Math.min(x.e, p.a), b.a))) continue;
      const end = Math.min(te, n ? Math.min(n.t, vt(n)) : 1e9); if (end - b.a < (hand ? 0.1 : 0.2)) continue;   // (12/21 사용자 '~가 조금 자주 나옴, 가까운 구간에선 안 나와도') 다음 글자까지 0.15→0.2초 이상 남아야
      if (!hand && U.some(u => +u[0] < b.a + 0.06 && +u[1] > p.b - 0.02)) continue;
      out.push({ t: b.a, c: b.c, p: x }); } return out; }
  // 사람이 넣고 뺀 '-'(cv.lyr.dash = [{t} 넣음 · {t, off:1} 자동을 뺌], t = 블록 시작 초)까지 합친 것
  // (12/14 사용자 '가사 교정 버튼을 끄면 팝업으로 몇 글자를 저장했다') 고치는 동안의 저장을 세어 둠: 같은 글자를 여러 번 옮겨도 1글자 · 되돌리면 뺌 · 저장 실패는 따로
  function lyrTally() { const M = new Map(), W = []; let bad = 0; const n = (c) => [...M].filter(([k, v]) => k[0] === c && v > 0).length;
    return { add(key, p, un) { M.set(key, (M.get(key) || 0) + (un ? -1 : 1)); W.push(Promise.resolve(p).then(r => { if (r === false) throw 0; }).catch(() => { bad++; M.set(key, (M.get(key) || 0) + (un ? 1 : -1)); })); }, used: () => W.length > 0, wait: () => Promise.all(W),
      text() { const a = [n("c") ? `${n("c")}글자` : "", n("d") ? `‘~’ ${n("d")}개` : "", n("t") ? `고친 글 ${n("t")}줄` : ""].filter(Boolean); return (a.length ? `가사 ${a.join(" · ")} 저장했어요` : bad ? "" : [...M.values()].some(v => v < 0) ? "되돌린 가사를 저장했어요" : "바뀐 글자가 없어요") + (bad ? `${a.length ? " · " : ""}${bad}번은 저장하지 못했어요` : ""); } }; }
  // 점(0.04초)마다 촘촘한 원음선(cv.hi)이 그 점보다 얼마나 더 높이 올라가는지(센트) — 말풍선이 뾰족한 꼭대기에 안 닿게
  function hiTop(cv) { const H = hiOf(cv), P = cv.pts || []; if (!H || !cv.hi) return null; if (cv._hiTop && cv._hiTop.P === P) return cv._hiTop.M; const M = new Map(), f = cv.hi.fps; for (const p of P) { if (p[1] == null) continue; let m = 0; for (let i = Math.floor((p[0] - 0.04) * f); i <= Math.ceil((p[0] + 0.04) * f); i++) { const v = H[i]; if (v != null && v - p[1] > m && v - p[1] <= 150) m = v - p[1]; } if (m) M.set(p, m); }
    Object.defineProperty(cv, "_hiTop", { value: { P, M }, configurable: true, writable: true, enumerable: false }); return M; }
  const DASH_NEAR = 0.06;
  function dashOp(L, t, m) { const r = (Array.isArray(L) ? L : []).filter(d => d && Math.abs(+d.t - t) >= DASH_NEAR); t = Math.round(t * 1000) / 1000; if (m === "add") r.push({ t }); else if (m === "off") r.push({ t, off: 1 }); return r.sort((a, b) => a.t - b.t); }
  function lyrDashes(cv, S) { const R = sungRuns(cv), M = (cv.lyr && Array.isArray(cv.lyr.dash) ? cv.lyr.dash : []).filter(d => d && isFinite(+d.t)), near = (a, b) => Math.abs(a - b) < DASH_NEAR;
    const out = melis(cv, S, R).filter(d => !M.some(m => near(+m.t, d.t))); for (const m of M) if (!m.off) { const r = R.filter(x => near(x.a, +m.t)).sort((a, b) => Math.abs(a.a - m.t) - Math.abs(b.a - m.t))[0]; out.push({ t: r ? r.a : +m.t, man: 1 }); }
    return { R, D: out.sort((a, b) => a.t - b.t) }; }
  // (12/21 사용자 '뒷부분에 노래 더 있는데 가사가 다 ~') 줄 끝 글자가 다음 가사 없는 뒤 노래로 끌려간 자료(0.3초 간격 글자 뒤 17초) → 그 글자부터는 앞 글자 바로 뒤로, 낱말 끝도 거기서 1.6초까지(서버 clip_lyrics.col_jump와 같은 기준)
  const sylBd = (q, n, b) => { const c = Array.isArray(q) ? q[2] : null; if (!Array.isArray(c) || c.length !== n) return null; const r = c.map(Number); for (let i = 0; i < n; i++) if (!isFinite(r[i]) || (i && r[i] < r[i - 1])) return null; if (n > 1) { const g = []; for (let k = 1; k < n - 1; k++) g.push(r[k] - r[k - 1]); g.sort((u, v) => u - v); const md = g.length ? g[g.length >> 1] : 0.35; if (r[n - 1] - r[n - 2] > Math.max(8, 10 * md)) { r[n - 1] = r[n - 2] + Math.min(0.6, Math.max(0.2, md)); b = Math.min(b, r[n - 1] + 1.6); } }   /* 끝 글자만 십몇 초 뒤로 끌려간 것 → 앞 글자 옆으로(앞 글자를 몇 초 끈 것은 그대로) */ return b > r[n - 1] ? [...r, b] : null; };
  // (12/11 사용자 '하나씩 제보·수동 수정은 힘듦 → 글자 시작 찍기') 글자 하나의 시작을 tn(초)으로: 그 낱말의 글자 시각을 셋째 칸에 모두 적고(안 건드린 글자는 지금 그려진 자리 그대로) 넷째 칸 "m"
  //  낱말이 줄 첫 낱말이면 줄 시작도 같이 · 원본 가사(cv.lyr.lines)를 고침 → 저장은 부르는 쪽 · 되돌리기용 이전 값을 돌려줌
  function lyrMove(cv, q, ci, tn) {
    const S = sylTimes(cv) || [], sy = S.find(x => x.wd.q === q && x.ci === ci); if (!sy) return null; const wd = sy.wd, ln = wd.ln, ly = cv.lyr;
    const before = { q: q.slice(), l0: ln[0] }, c = wd.bd.slice(0, wd.n).map(Number); for (const it of wd.it) c[it.ci] = it.t; c[ci] = tn;   /* (코덱스 [58] P2) 안 건드린 글자는 발음 시작(t) 그대로 */
    if (wd.us) { const us = wd.us, k = us.indexOf(ci), n = wd.n, en = (x) => x + 1 < us.length ? us[x + 1] : n, at = (x) => x < us.length ? c[us[x]] : Math.max(wd.bd[n], c[ci] + 0.01 * (n - ci));   // 음절을 옮기면 그 음절과 바로 앞 음절 안 글자만 다시 고르게(다른 음절은 그대로)
      for (const x of [k - 1, k]) if (x >= 0) { const a = c[us[x]], b = at(x + 1); for (let i = us[x] + 1; i < en(x); i++) c[i] = a + (b - a) * (i - us[x]) / (en(x) - us[x]); } }
    for (let i = 1; i < c.length; i++) if (!(c[i] >= c[i - 1] + 0.01)) c[i] = c[i - 1] + 0.01; for (let i = 0; i < c.length; i++) c[i] = Math.round(c[i] * 100) / 100;
    q[0] = c[0]; q[2] = c; q[3] = "m"; if (Array.isArray(ln[2]) && ln[2][0] === q) ln[0] = c[0]; ly._st = null; ly._ll = null;
    return { li: ly.lines.indexOf(ln), wi: Array.isArray(ln[2]) ? ln[2].indexOf(q) : -1, w: String(q[1]), c, before };
  }
  // (12/14 사용자 '가사수정 모드에서도 undo가 작동해야지') 가사 고침만의 되돌리기 줄: 글자 옮기기·'-'·글 고치기를 한 칸씩 · un/re가 false면 그 자리에 멈춤
  // 구간 고르기 가장자리 스크롤 빠르기(1초에 화면 몇 개): 0.4초까지 0.4 → 2.6초 동안 점점 빨라져 최대 2.5
  function edgeRate(ms) { const u = Math.max(0, Math.min(1, (ms - 400) / 2600)); return 0.4 + 2.1 * u * u; }
  function lyrHist() { const L = []; let p = 0; return { get n() { return p; }, canU: () => p > 0, canR: () => p < L.length, push(e) { L.length = p; L.push(e); p++; return e; }, isTop: (e) => p > 0 && L[p - 1] === e,
    go(d) { const e = d < 0 ? L[p - 1] : L[p]; if (!e) return null; if ((d < 0 ? e.un() : e.re()) === false) return false; p += d < 0 ? -1 : 1; return e.s; } }; }
  function lyrRestore(cv, q, before) { const ly = cv.lyr; q.length = 0; q.push(...before.q); for (const l of ly.lines) if (Array.isArray(l) && Array.isArray(l[2]) && l[2].includes(q)) { l[0] = before.l0; break; } ly._st = null; ly._ll = null; }
  // (12/14 사용자 '아래 가사 창을 누르면 가사를 타이핑해서 수정') 한 줄의 글을 바꿈: 그대로인 글자는 지금 시각 그대로, 바뀐 글자는 그 자리 글자의 시각, 새로 들어온 글자는 앞뒤 글자 사이에 고르게
  //  안 바뀐 낱말은 원본 그대로 두고, 바뀐 낱말만 글자 시각을 적음(넷째 칸 "m" = 자동이 다시 옮기지 않음) · 되돌리기용 이전 줄을 돌려줌
  function lyrRetext(cv, ln, text) {
    const ly = cv.lyr, li = ly.lines.indexOf(ln), nw = String(text || "").trim().split(/\s+/).filter(Boolean); if (li < 0 || !nw.length || !Array.isArray(ln[2])) return null;
    const from = ln[2].map(q => String(q[1])).join(" "); if (nw.join(" ") === from) return null;
    const S = sylTimes(cv) || [], A = []; ln[2].forEach((q, k) => { const sy = S.find(x => x.wd.q === q), cs = [...String(q[1])], a = +q[0], nx = ln[2][k + 1] ? +ln[2][k + 1][0] : Math.max(a + 0.3, +ln[1] || 0); cs.forEach((ch, i) => A.push({ ch, k, i, n: cs.length, t: sy ? +sy.wd.bd[i] : a + (nx - a) * i / cs.length })); });
    const B = []; nw.forEach((w, k) => [...w].forEach((ch, i) => B.push({ ch, k, i, a: -1, t: null }))); const n = A.length, m = B.length;
    const D = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => i ? (j ? 0 : i) : j));
    for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) D[i][j] = Math.min(D[i - 1][j - 1] + (A[i - 1].ch === B[j - 1].ch ? 0 : 1), D[i - 1][j] + 1, D[i][j - 1] + 1);
    for (let i = n, j = m; i > 0 && j > 0;) { const s = A[i - 1].ch === B[j - 1].ch ? 0 : 1; if (D[i][j] === D[i - 1][j - 1] + s) { i--; j--; B[j].t = A[i].t; B[j].a = s ? -1 : i; } else if (D[i][j] === D[i - 1][j] + 1) i--; else j--; }
    const pl = ly.lines[li - 1], pq = pl && Array.isArray(pl[2]) && pl[2].length ? pl[2][pl[2].length - 1] : null, pe = pq ? (Array.isArray(pq[2]) && pq[2].length ? +pq[2][pq[2].length - 1] : +pq[0]) + 0.1 : 0, nl = ly.lines[li + 1], cap = nl && isFinite(+nl[0]) && +nl[0] > +ln[0] ? +nl[0] - 0.05 : Infinity;
    for (let j = 0; j < m;) { if (B[j].t != null) { j++; continue; } let e = j; while (e < m && B[e].t == null) e++; const c = e - j, p = j ? B[j - 1].t : null, x = e < m ? B[e].t : null;
      if (p == null && x != null && x - pe < 0.08 * c) { const x2 = e + 1 < m && B[e + 1].t != null ? B[e + 1].t : x + 0.3; for (let r = 0; r <= c; r++) B[j + r].t = x + (x2 - x) * r / (c + 1); B[e].a = -1; j = e; continue; }   // 맨 앞에 넣었는데 앞자리가 없으면 첫 글자 자리를 나눠 씀
      for (let r = 0; r < c; r++) { let v; if (p != null && x != null) v = p + (x - p) * (r + 1) / (c + 1); else if (x != null) { const s0 = Math.max(Math.min(pe, x), x - 0.2 * c); v = s0 + (x - s0) * r / c; } else { const p_ = p == null ? +ln[0] : p, en = Math.min(cap, Math.max(+ln[1] || 0, p_ + 0.2 * (c + 1))); v = p_ + (en - p_) * (r + 1) / (c + 1); } B[j + r].t = v; } j = e; }
    const W = []; for (let k = 0, j = 0; k < nw.length; k++) { const cs = [...nw[k]], f = B.slice(j, j + cs.length); j += cs.length; const a0 = f[0].a >= 0 ? A[f[0].a] : null;
      if (a0 && a0.i === 0 && a0.n === cs.length && f.every((x, i) => x.a === f[0].a + i)) { W.push(JSON.parse(JSON.stringify(ln[2][a0.k]))); continue; }
      const c = f.map(x => Math.round(x.t * 100) / 100), lo = W.length ? (Array.isArray(W[W.length - 1][2]) ? W[W.length - 1][2].slice(-1)[0] : +W[W.length - 1][0]) + 0.01 : -1e9; c[0] = Math.max(c[0], lo); for (let i = 1; i < c.length; i++) if (!(c[i] >= c[i - 1] + 0.01)) c[i] = c[i - 1] + 0.01;
      W.push([Math.round(c[0] * 100) / 100, nw[k], c.map(x => Math.round(x * 100) / 100), "m"]); }
    for (let k = W.length - 1, lim = cap; k >= 0; k--) { const q = W[k]; if (q[3] === "m" && Array.isArray(q[2])) { for (let i = q[2].length - 1; i >= 0; i--) { if (q[2][i] > lim - 0.01) q[2][i] = Math.round((lim - 0.01) * 100) / 100; lim = q[2][i]; } q[0] = q[2][0]; } else lim = +q[0]; }   // (코덱스 P2) 좁은 곳에 여러 글자를 넣어도 다음 낱말·다음 줄을 넘지 않게
    const before = JSON.parse(JSON.stringify(ln)); ln[2] = W; ln[0] = W[0][0]; const lt = W[W.length - 1], le = Array.isArray(lt[2]) ? lt[2][lt[2].length - 1] : +lt[0]; if (!(+ln[1] > le + 0.05)) ln[1] = Math.round((le + 0.3) * 100) / 100; ly._st = null; ly._ll = null;
    return { li, from, to: nw.join(" "), t0: +before[0], before };
  }
  const lyrClean = (cv) => JSON.parse(JSON.stringify(cv.lyr.lines));
  const lySig = (ly) => { let h = ly.lines.length; for (const l of ly.lines) { if (!Array.isArray(l)) continue; h = (h * 31 + Math.round(+l[0] * 100) * 7 + Math.round(+l[1] * 100)) % 1000000007; for (const w of (Array.isArray(l[2]) ? l[2] : [])) if (Array.isArray(w)) { h = (h * 31 + Math.round(+w[0] * 100)) % 1000000007; for (const ch of String(w[1])) h = (h * 31 + ch.charCodeAt(0)) % 1000000007; if (Array.isArray(w[2])) for (const x of w[2]) h = (h * 31 + Math.round(+x * 100)) % 1000000007; if (w[3] === "m") h = (h * 31 + 7) % 1000000007; } } return h; };   // 가사 낱말·시각이 바뀌면 다시 계산

  // ↑ BAR_GAP 설명:   // 정음 막대 이어 붙이는 최대 틈(초) — 서버 pitch.BRIDGE_S와 같게
  const DT_JUMP = 5;   // (11/03 10:24 사용자) 그래프 두 번 톡 = 이동 · (11/18 18:23 사용자) ±5초 버튼을 없애며 5초로
  const HANDLE_R = 15;
  const LYR_HOLD = 1000;   // (12/14 사용자) 가사 모드에서만 구간 고르기 = 1초 꾹
  const LONG_MS = 500, FINE = 0.25;   // (11/12 17:55 사용자) 길이 손잡이·빈 곳 여러 음 고르기 꾹 = 둘 다 0.5초(0.6 → 0.5)   // (11/06 16:36 사용자) 꾹 0.6초가 지나면 켜지고 진동   // (11/06 16:13 사용자) 꾹 누르는 시간 · 미세 조절은 손가락 움직임의 1/4만큼
  const BEAT_SNAP = 0.12;   // (11/06) 박자 맞춤: 음 시작이 박에서 이만큼(초) 안이면 박에 붙임
  // (11/06 16:36 사용자) 다른 강사도 알 수 있게: 고른 음 둘레에 손짓 안내 글 — 손짓을 두 번 써 보면 그 글은 사라짐(이 기기 기억)
  const LEARN_KEY = "tune_learn_v1", LEARN_N = 2;
  const learnGet = () => { try { return JSON.parse(localStorage.getItem(LEARN_KEY) || "{}") || {}; } catch { return {}; } };
  const learned = (k) => (learnGet()[k] || 0) >= LEARN_N;
  const learn = (k) => { try { const o = learnGet(); o[k] = (o[k] || 0) + 1; localStorage.setItem(LEARN_KEY, JSON.stringify(o)); } catch {} };
  const learnReset = () => { try { localStorage.removeItem(LEARN_KEY); localStorage.removeItem("tune_adv_guide_v1"); } catch {} };
  const buzz = (ms) => { try { navigator.vibrate && navigator.vibrate(Array.isArray(ms) ? ms : Math.max(20, ms || 25)); } catch {} };
  const HOME_BUZZ = [90, 60, 90];   // (11/18 16:46 사용자) 원래 자리로 돌아오면 길게 두 번   // (11/06 22:09) 20ms보다 짧으면 갤럭시 등에서 거의 안 느껴짐   // 아이폰 사파리는 진동을 지원 안 함 → 대신 화면에 퍼지는 동그라미
  const beatNear = (cv, t) => { const B = cv && cv.beats && cv.beats.t; if (!B || !B.length) return null; let lo = 0, hi = B.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (B[m] <= t) lo = m; else hi = m; } return Math.abs(B[lo] - t) <= Math.abs(B[hi] - t) ? B[lo] : B[hi]; };   // (11/06) 보정 모드 큰 손잡이 반지름(px) — 손가락·펜으로 잡기 쉽게
  const WIN = 8, HEAD = 0.4, NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"], LANE = 34, ZOOM_HALF = 400;
  function range(cv) {
    if (cv._rng) return cv._rng;
    const a = (cv.pts || []).map(p => p[1]).filter(Number.isFinite).sort((x, y) => x - y);
    if (!a.length) return (cv._rng = [5700, 7200]);
    const lo = a[Math.floor(a.length * 0.03)], hi = a[Math.min(a.length - 1, Math.floor(a.length * 0.97))];
    return (cv._rng = [Math.floor(lo / 100) * 100 - 250, Math.ceil(hi / 100) * 100 + 250]);
  }
  // (11/14 22:28 사용자 '위아래 쓸데없는 공간') 위아래로 갈 수 있는 끝 = 부른 음 끝 ± 반 옥타브(C2~E6 밖으로는 더 안 늘림)
  const vBand = (cv) => { if (cv._vb) return cv._vb; const [lo, hi] = range(cv), a = (cv.pts || []).map(p => p[1]).filter(Number.isFinite).sort((x, y) => x - y);
    const mn = a.length ? a[Math.floor(a.length * 0.005)] : lo, mx = a.length ? a[Math.min(a.length - 1, Math.floor(a.length * 0.995))] : hi;   // (11/15 11:53 사용자 '위쪽도 6반음 맞아?') 예전엔 위 3%를 뺀 높이 기준이라 제일 높은 음 위 여유가 6반음보다 적었음 → 실제 제일 높은/낮은 음(튀는 0.5%만 뺌) 기준
    const r_ = [Math.min(lo, Math.max(3600, mn - 600)), Math.max(hi, Math.min(8800, mx + 600))]; if (a.length) cv._vb = r_; return r_; };   // (11/14 22:34 사용자 '너무 타이트, 1/2옥타브') 부른 음 끝에서 위아래 6반음(곡 음역 여유 2.5반음 + 3.5반음)
  function vClamp(st, cv) { const [lo, hi] = range(cv), [bl, bh] = vBand(cv);
    if ((st.yz || 1) > 1) { if (st.yc == null) return; const half = (hi - lo) / 2 / st.yz, a = bl + half, b = bh - half; st.yc = a > b ? (bl + bh) / 2 : Math.max(a, Math.min(b, st.yc)); }
    else st.yo = Math.max(bl - lo, Math.min(bh - hi, st.yo || 0)); }
  function col(cv, lv) { const L = cv.levels || [], i = L.indexOf(+lv); return lv > 0 ? (i >= 0 ? 2 + i : L.length ? 2 + L.length - 1 : 0) : 0; }   // (11/02 17:30) 새 음정선은 강[3]만 — 없는 단계를 찾으면 가장 센 단계   // pts 안 위치(0 = 없음)
  function fitAt(cv, t, k) {   // [가장 낮은 음, 가장 높은 음, 가운데] — 짧은 도약음도 포함, 앞뒤와 동떨어진 한 점(숨소리·자음)만 제외
    const P = cv.pts || [], idx = []; for (let i = 0; i < P.length; i++) { const p = P[i]; if (p[0] < t - WIN * HEAD) continue; if (p[0] > t + WIN * (1 - HEAD)) break; idx.push(i); }
    if (idx.length < 3) return null;
    let lo = Infinity, hi = -Infinity;
    for (const i of idx) {
      const a = P[i - 1], b = P[i + 1], p = P[i], near = (q) => q && Math.abs(q[0] - p[0]) < 0.13 && Math.abs(q[1] - p[1]) < 300;
      if (!near(a) && !near(b)) continue;   // 혼자 튄 점
      for (const v of k ? [p[1], p[k]] : [p[1]]) { if (v < lo) lo = v; if (v > hi) hi = v; }
    }
    return Number.isFinite(lo) ? [lo, hi, (lo + hi) / 2] : null;
  }
  // 고친 양을 반음 단위로: 51센트 → "↓ 0.5반음 내림"(반음 = 피아노 건반 한 칸)
  // (10/30 16:06 사용자 시안 승인) 수강생 기준 '내가 어떻게 불렀나': 고친 양의 반대 방향. d = 고친 양(센트)
  function sangLabel(d) { const s = (Math.abs(d) / 100).toFixed(1); return d < 0 ? { txt: `↑ ${s}반음 높게 불렀어요`, c: "#ff9f5a" } : { txt: `↓ ${s}반음 낮게 불렀어요`, c: "#9cc3ff" }; }
  function semiLabel(d) { const s = Math.abs(d) / 100; return `${d > 0 ? "↑" : "↓"} ${s >= 0.95 ? s.toFixed(1).replace(/\.0$/, "") : s.toFixed(1)}반음 ${d > 0 ? "올림" : "내림"}`; }
  function delta(cv, k, t) {   // 지금 위치의 고친 양(센트)
    if (!k) return null; let best = null;
    for (const p of cv.pts || []) { if (Math.abs(p[0] - t) < 0.06) { best = p[k] - p[1]; break; } if (p[0] > t + 0.06) break; }
    return best;
  }
  // ── 음정 주석(10/30 사용자 시안 승인): 초안 = 노란 점선, 확인 = 초록 실선. 그 구간을 지날 때만 말풍선 ──
  const SRC = { lesson: "이번 레슨", habit: "선생님 강조", knowledge: "보컬 지식", teacher: "선생님" };
  function wrapTxt(g, s, maxW) { const out = []; let line = ""; for (const ch of String(s)) { if (ch === "\n") { out.push(line); line = ""; continue; } if (g.measureText(line + ch).width > maxW && line) { out.push(line); line = ch.trim() ? ch : ""; } else line += ch; } if (line) out.push(line); return out.slice(0, 4); }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function noteBand(st, full) {   // 주석 칸 두 층 높이(drawNotes와 같은 계산)
    const stu = !st.teacher, fs = full ? (stu ? 17 : 14) : (stu ? 13.5 : 11.5), lh = fs + 5, pad = full ? 9 : 7, maxL = full ? 2 : 1;
    const sh = pad * 2 + (stu ? 2 : (fs - 1) + 4) + maxL * lh; return sh * 2 + 6 + 10;
  }
  function drawNotes(g, st, t, xs, L, w, T, H, full, top, occ, vis, yf) {
    let all = typeof st.notes === "function" ? (st.notes() || []) : []; const hits = []; st.hits = hits;
    if (st.editing) { const { d, n } = st.editing; all = all.includes(n) ? all.map(x => (x === n ? { ...n, ...d } : x)) : all.concat([{ ...d, status: d.status || "ok" }]); }   // 고치는 중: 바뀐 자리로 미리 보기
    if (!all.length) return;
    // (10/30 16:42 사용자 시안 승인) 세로 줄 대신 음정선 위 점 · 구간은 그 구간 음정선이 빛나게
    const pAt = (tt) => { let best = null, bd = 1e9; for (const p of vis || []) { if (p[1] == null) continue; const dd = Math.abs(p[0] - tt); if (dd < bd) { bd = dd; best = p; } } return best ? { y: yf(best[1]), on: bd < 0.1 } : null; };
    const dots = new Map();
    // (10/30 17:27 사용자 시안 승인) 주석마다 칸·색·번호 고정: 레슨 전체 시간 순 번호, 홀수 = 위 칸·민트, 짝수 = 아래 칸·라일락
    const kf = (n) => n.id || n.t0 + ":" + n.text, endT = (n) => Math.max(+n.t1, +n.t0 + 0.5), inWin = (n) => t >= +n.t0 - 1.5 && t <= endT(n) + 1.5;   // 1.5초 미리
    const allS = all.slice().sort((a, b) => (+a.t0 - +b.t0) || String(kf(a)).localeCompare(String(kf(b))));
    const gnum = new Map(allS.map((n, i) => [kf(n), i + 1])), slotOf = (n) => (gnum.get(kf(n)) - 1) % 2, byK = new Map(all.map(n => [kf(n), n]));
    const near = all.filter(inWin).sort((a, b) => Math.abs(t - a.t0) - Math.abs(t - b.t0));
    const now = performance.now(); st.fin = st.fin || {}; st.fout = st.fout || {};   // 0.15초 페이드 인·아웃
    let sl = st.slots || [null, null];
    for (const si of [0, 1]) { const cur = sl[si] && byK.get(sl[si]);
      const tgt = cur && inWin(cur) && slotOf(cur) === si ? cur : near.find(n => slotOf(n) === si) || null, tk = tgt ? kf(tgt) : null;   // 떠 있는 건 구간 안이면 그대로
      if (sl[si] === tk) { if (tk) delete st.fout[tk]; continue; }
      if (sl[si] && byK.has(sl[si])) { const ok0 = sl[si]; if (st.fout[ok0] == null) st.fout[ok0] = now; if (now - st.fout[ok0] < 150) continue; delete st.fout[ok0]; delete st.fin[ok0]; }
      sl[si] = tk; if (tk) st.fin[tk] = now; }
    st.slots = sl;
    const shown = sl.map(k => (k ? byK.get(k) || null : null)), numOf = (n) => gnum.get(kf(n)) || 0;
    const PAL = ["111,224,176", "196,163,255"], colOf = (n) => (shown.includes(n) ? PAL[slotOf(n)] : "150,158,170");
    g.save(); g.beginPath(); g.rect(L, T, w - L, H); g.clip();
    for (const n of all) { const a = xs(+n.t0), b = xs(+n.t1); if (b < L - 8 || a > w + 8) continue;
      const ok = n.status === "ok", c = colOf(n), ed = st.editing && (st.editing.n === n || (st.editing.d.t0 === n.t0 && st.editing.d.t1 === n.t1));
      if (+n.t1 - +n.t0 >= 0.35) {   // 구간: 그 구간 음정선을 두껍게 빛나게
        const seg = (vis || []).filter(p => p[1] != null && p[0] >= +n.t0 && p[0] <= +n.t1);
        for (const [wd, al, cc] of [[12, 0.22, c], [3.2, 1, "255,224,102"]]) { g.strokeStyle = `rgba(${cc},${al})`;   /* (10/31 15:43 사용자) 구간 안 음정선은 노랑 그대로 — 주석 색은 은은한 테두리와 ├─┤ 막대에만 */ g.lineWidth = wd; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); let prev = null;
          for (const p of seg) { const X = xs(p[0]), Y = yf(p[1]); if (prev != null && p[0] - prev < 0.13) g.lineTo(X, Y); else g.moveTo(X, Y); prev = p[0]; } g.stroke(); }
        // (10/30 16:48 사용자 시안 승인) 구간 = 음정선 바로 위 ├──┤ 괄호, 말풍선 화살표가 괄호 가운데를 가리킴
        let top = 1e9; for (const p of seg) { const Y = yf(p[1]); if (Y < top) top = Y; } if (top > 1e8) { const s0 = pAt(+n.t0); top = s0 ? s0.y : T + H / 2; }
        const yb = Math.max(T + 6, top - (full ? 14 : 10)), tk = full ? 5 : 4, xa = Math.max(L, a), xb = Math.min(w, b);
        g.strokeStyle = `rgb(${c})`; g.lineWidth = ed ? 2.6 : 2; g.lineCap = "butt"; g.beginPath(); g.moveTo(xa, yb); g.lineTo(xb, yb);
        if (a >= L) { g.moveTo(a, yb - tk); g.lineTo(a, yb + tk); } if (b <= w) { g.moveTo(b, yb - tk); g.lineTo(b, yb + tk); } g.stroke();
        dots.set(n, { x: (xa + xb) / 2, y: yb, c, r: 2 }); continue; }
      const s = pAt(+n.t0); if (!s) continue; const R = (full ? 7 : 5) * (ed ? 1.3 : 1);   // 시작 점 = 그 시간에 부른 음 위
      if (!s.on) { g.strokeStyle = `rgb(${c})`; g.lineWidth = 1.5; g.beginPath(); g.arc(a, s.y, 3.5, 0, Math.PI * 2); g.stroke(); }   // 소리 없는 곳 = 가까운 음 높이에 작은 빈 고리(10/31: 음정선 안 가리게 작게)
      dots.set(n, { x: a, y: s.y, c, r: R + 3 }); }
    g.restore();
    const stu = !st.teacher, fs = full ? (stu ? 17 : 14) : (stu ? 13.5 : 11.5), lh = fs + 5, pad = full ? 9 : 7, nr = full ? 11 : 9, xr = st.teacher && !st.noX ? (full ? 12 : 10) : 0;
    const maxL = full ? 2 : 1, sh = pad * 2 + (stu ? 2 : (fs - 1) + 4) + maxL * lh, x = L + 4, bw = w - L - 8, gap = 6, bot = (st._lyrTop != null ? Math.min(T + H, st._lyrTop) : T + H) - 6;   // (12/10) 가사 상자 위로
    const fmtT = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;
    for (const n of [...dots.keys()].sort((a, b) => shown.includes(a) - shown.includes(b))) { const dt = dots.get(n); const c = colOf(n);   // 모든 주석 점에 고정 번호(칸에 없는 건 회색)   // 음정선 위 번호 점(칸 아래에 깔리게 먼저)
      const k2 = kf(n), fa = (st.fin[k2] != null ? Math.min(1, (now - st.fin[k2]) / 150) : 1) * (st.fout[k2] != null ? Math.max(0, 1 - (now - st.fout[k2]) / 150) : 1);
      // (10/31 07:57 사용자) 번호가 음정선을 가리지 않게: 선 위엔 작은 점, 번호는 위로 띄운 작은 깃발
      const br = full ? 8.5 : 7, by = Math.max(T + br + 1, dt.y - (full ? 22 : 17));
      g.save(); g.globalAlpha = fa; g.strokeStyle = `rgb(${c})`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(dt.x, dt.y - 3); g.lineTo(dt.x, by + br); g.stroke();
      g.fillStyle = `rgb(${c})`; g.beginPath(); g.arc(dt.x, dt.y, 2.6, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(dt.x, by, br, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#10201a"; g.font = `900 ${full ? 11 : 9}px system-ui, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(numOf(n)), dt.x, by + 0.5); g.restore();
      dt.r = 4; }
    // (12/10 사용자 '같은 피드백 창이 아래에 떴다가 위에 떴다가 옮겨 다님') 번호(홀·짝)로 줄을 정하던 것 → 혼자면 늘 아랫줄, 떠 있는 동안은 처음 자리 그대로, 둘째는 빈 줄로
    const rows = st.rows || (st.rows = {}), shK = shown.filter(Boolean).map(kf);
    for (const k_ of Object.keys(rows)) if (!shK.includes(k_)) delete rows[k_];
    for (const k_ of shK) if (rows[k_] == null) { const used = Object.values(rows); rows[k_] = used.includes(1) ? 0 : 1; }
    const rowOf = (n) => rows[kf(n)];
    shown.forEach((n, i) => { if (!n) return;
      const k = kf(n), fi = st.fin[k] != null ? Math.min(1, (now - st.fin[k]) / 150) : 1, fo = st.fout[k] != null ? Math.max(0, 1 - (now - st.fout[k]) / 150) : 1;
      const ok = n.status === "ok", c = colOf(n), past = t > endT(n) + 0.15, al = fi * fo,   // (10/30 18:37 사용자) 지나간 주석도 흐려지지 않게 — 사라질 때만 0.15초 페이드
        num = numOf(n);
      const y = rowOf(n) === 1 ? bot - sh : bot - sh * 2 - gap;
      g.save(); g.globalAlpha = al;
      const dt = dots.get(n); if (dt) {   // 칸 → 번호 점 점선 화살표
        const sx = Math.max(x + 24, Math.min(x + bw - 24, dt.x + (num === 1 ? -14 : 14))), sy = y, tx = dt.x, ty = dt.y + dt.r + 2;
        if (sy - ty > 10) { const cy1 = sy - (sy - ty) * 0.45, hl = full ? 9 : 7;
          g.strokeStyle = `rgb(${c})`; g.fillStyle = `rgb(${c})`; g.lineWidth = 1.5; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(sx, cy1, tx, ty + hl * 0.7); g.stroke(); g.setLineDash([]);
          g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx - hl * 0.45, ty + hl); g.lineTo(tx + hl * 0.45, ty + hl); g.closePath(); g.fill(); } }
      g.fillStyle = "rgba(24,28,35,.95)"; rr(g, x, y, bw, sh, 10); g.fill();
      g.strokeStyle = `rgb(${c})`; g.lineWidth = 1.5; if (!ok) g.setLineDash([4, 3]); rr(g, x, y, bw, sh, 10); g.stroke(); g.setLineDash([]);
      g.fillStyle = `rgb(${c})`; g.beginPath(); g.arc(x + pad + nr, y + pad + nr, nr, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#10201a"; g.font = `900 ${full ? 13 : 11}px system-ui, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(num), x + pad + nr, y + pad + nr + 0.5); g.textAlign = "left";
      const tx0 = x + pad + nr * 2 + 8, tmax = bw - (tx0 - x) - pad - (xr ? xr * 2 + 6 : 0);
      const tag = (st.teacher ? (ok ? "✓ 확인" : "AI 초안" + (SRC[n.src] ? " · " + SRC[n.src] : "")) : "🎤 선생님 피드백") + " · " + fmtT(+n.t0);
      g.textBaseline = "top"; if (!stu) { g.font = `bold ${fs - 2}px system-ui, sans-serif`; g.fillStyle = `rgb(${c})`; g.fillText(tag, tx0, y + pad); }
      g.font = `${fs}px system-ui, sans-serif`; let lines = wrapTxt(g, n.text || "", tmax);
      if (lines.length > maxL) { const keep = lines.slice(0, maxL); let l2 = keep[maxL - 1]; while (l2 && g.measureText(l2 + "…").width > tmax) l2 = l2.slice(0, -1); keep[maxL - 1] = l2 + "…"; lines = keep; }   // 작은 화면 1줄·전체화면 2줄, 넘으면 … (눌러서 전체 보기)
      g.fillStyle = "#f1f1f1"; const ty0 = stu ? y + pad + 3 + (lines.length < maxL ? (maxL - lines.length) * lh / 2 : 0) : y + pad + fs + 2; lines.forEach((s2, j) => g.fillText(s2, tx0, ty0 + j * lh)); g.textBaseline = "middle";
      let xx = null; if (xr) { xx = { cx: x + bw - xr - 6, cy: y + xr + 6, r: xr };
        g.fillStyle = "#3a2a2a"; g.beginPath(); g.arc(xx.cx, xx.cy, xr, 0, Math.PI * 2); g.fill(); g.strokeStyle = "#ff9a9a"; g.lineWidth = 1.2; g.stroke();
        const q = xr * 0.42; g.lineWidth = 2; g.beginPath(); g.moveTo(xx.cx - q, xx.cy - q); g.lineTo(xx.cx + q, xx.cy + q); g.moveTo(xx.cx + q, xx.cy - q); g.lineTo(xx.cx - q, xx.cy + q); g.stroke(); }
      if (st.hold && kf(st.hold.n) === k) { const pr = Math.min(1, (now - st.hold.at) / 600);   // (10/30 17:34 사용자 시안 승인) 꾹 누르는 동안 1초 진행 바(칸 위쪽 테두리)
        g.save(); rr(g, x, y, bw, sh, 10); g.clip(); g.shadowColor = `rgba(${c},.8)`; g.shadowBlur = 8; g.fillStyle = `rgb(${c})`; g.fillRect(x, y, bw * pr, 4); g.restore(); }   // (10/30 17:39 사용자) 칸 위쪽 테두리
      g.restore();
      hits.push({ x, y, w: bw, h: sh, n, xx }); });
  }
  // (11/07 09:47 사용자 시안 고) 고급 모드: 한마디 칸은 숨긴 채 음표 옆에 번호(기본 모드와 같은 번호) — 보라 = 확인, 흐린 보라 = AI 초안 · 지나갈 때·번호 톡 = 말풍선 1.5초
  // (11/07 10:43 사용자 시안 고) 주석 = 음정선 위 번호 깃발 + 말풍선 — 고급(auto=false): 번호만, 톡 하면 말풍선 · 기본·수강생 전체화면(auto=true): 재생이 그 구간에 오면 저절로 말풍선
  // 겹치면(동시에 둘) 앞 것은 음정선 위, 뒤 것은 깃발·말풍선 모두 아래로
  const POP_MIN = 3;   // 짧은 주석도 말풍선 최소 3초
  // (12/11 사용자 '피드백 상자가 너무 늦게 등장 · 오른쪽에서 슬라이드') 전체화면은 1.5초 먼저 떠서 오른쪽에서 밀려 들어옴(.tfPop.slide)
  const POP_LEAD_FS = 1.5;
  const YZ_MIN = 0.6;   // (12/11 사용자) 전체화면 위아래 축소 한계 — 1 = 곡 전체 음역
  function popWin(n, t, lead) { return t >= +n.t0 - (lead || 0.3) && t <= Math.max(+n.t1 || 0, +n.t0 + POP_MIN); }
  function drawFlags(g, st, t, xs, L, w, T, HP, vis, yf, auto) {
    const all = typeof st.notes === "function" ? (st.notes() || []) : []; if (!all.length) return null;
    const kf = (n) => n.id || n.t0 + ":" + n.text, allS = all.slice().sort((a, b) => (+a.t0 - +b.t0) || String(kf(a)).localeCompare(String(kf(b))));
    const act = auto ? allS.filter(n => popWin(n, t, st.full ? POP_LEAD_FS : 0) && xs(+n.t0) >= L - 10 && xs(+n.t0) <= w + 10).sort((a, b) => Math.abs(t - a.t0) - Math.abs(t - b.t0)).slice(0, 2).sort((a, b) => +a.t0 - +b.t0) : [];
    const pin = st.popPin && st.popPin.k, hits = []; g.save(); g.beginPath(); g.rect(L, T, w - L, HP); g.clip();
    // (12/02 사용자 '구간이 길면 가로 라인이 오르락내리락·보기 불편') 구간 피드백은 그래프 위쪽 고정 줄(시간 막대, 맨 위 '몇 반음' 안내 바로 아래)에 — 음 높이를 따라가지 않음 · 겹치는 구간은 줄을 나눔(최대 3줄)
    const laneOf = new Map(), ends = []; for (const n of allS) { if (!(+n.t1 - +n.t0 >= 0.35)) continue; let l = ends.findIndex(e => e <= +n.t0 + 1e-6); if (l < 0) l = ends.length < 3 ? ends.length : ends.indexOf(Math.min(...ends)); ends[l] = +n.t1; laneOf.set(n, l); }
    allS.forEach((n, i) => { const rng = +n.t1 - +n.t0 >= 0.35, x1 = rng ? xs(+n.t1) : null, x0 = xs(+n.t0);   // (11/26 사용자 '구간은 구간으로 표시해 주길') 구간 피드백 = 시작~끝 띠 + ├──┤ 막대
      if ((rng ? x1 < L - 10 : x0 < L - 10) || x0 > w + 10) return;
      const x_ = rng ? Math.min(Math.max(x0, L + 10), x1) : x0;
      let best = null, bd = 1e9; for (const p of vis || []) { if (p[1] == null) continue; const dd = Math.abs(p[0] - +n.t0); if (dd < bd) { bd = dd; best = p; } }
      const k = kf(n), ai = act.indexOf(n), down = ai === 1, br = 8.5, py = best && bd < 0.6 ? yf(best[1]) : T + HP / 2;
      const OFF = 52, up_ = py - OFF >= T + br + 1, below = down || !up_, by = rng ? T + 58 + (laneOf.get(n) || 0) * (br * 2 + 4) : below ? Math.min(T + HP - br - 1, py + OFF) : py - OFF;
      // (12/11 사용자 '피드백 창이 위에 있으니 핸들은 위쪽 · 가사와 겹치지 않게 우측에') 핸들 동그라미가 블록 위 가사 글자와 겹치면 글자 오른쪽으로 비켜 그림(피드백 시각은 그대로 · 세로줄은 음 자리에서 비스듬히 이어 줌)
      let x = x_; if (!rng && Array.isArray(st._lyrBx)) for (let it = 0; it < 4; it++) { const hb = st._lyrBx.find(q => x + br > q[0] - 2 && x - br < q[1] + 2 && by + br > q[2] - q[3] - 2 && by - br < q[2] + 4); if (!hb) break; x = hb[1] + br + 3; }
      if (x > w - br - 2) { x = x_; const hb2 = Array.isArray(st._lyrBx) ? st._lyrBx.find(q => x + br > q[0] - 2 && x - br < q[1] + 2 && by + br > q[2] - q[3] - 2 && by - br < q[2] + 4) : null; if (hb2) x = Math.max(L + br + 2, hb2[0] - br - 3); }   // (12/11 코덱스 [27] P2) 오른쪽 끝이면 글자 왼쪽으로
      const c = n.status !== "ok" ? "150,158,170" : auto ? ((i + 1) % 2 ? "111,224,176" : "196,163,255") : "196,163,255";
      if (rng) {   // (12/11 사용자 '선택 구간 색이 세로로 통째로 들어가는 건 빼자') 세로 띠·시작·끝 점선 없이 위쪽 ├──┤ 막대만
        g.strokeStyle = `rgba(${c},.9)`; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x + br, by); g.lineTo(x1, by); g.moveTo(x1, by - 7); g.lineTo(x1, by + 7); g.stroke(); }
      if (!rng) { g.strokeStyle = `rgb(${c})`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x_, below ? py + 3 : py - 3); g.lineTo(x, below ? by - br : by + br); g.stroke();
        g.fillStyle = `rgb(${c})`; g.beginPath(); g.arc(x_, py, 2.6, 0, Math.PI * 2); g.fill(); }   // 구간은 음 높이 점·세로줄 없음(시작·끝 점선이 범위)
      g.fillStyle = `rgb(${c})`; g.beginPath(); g.arc(x, by, br, 0, Math.PI * 2); g.fill();
      if (ai >= 0 || pin === k) { g.strokeStyle = `rgba(${c},.5)`; g.lineWidth = 2; g.beginPath(); g.arc(x, by, br + 3.5, 0, Math.PI * 2); g.stroke(); }
      g.fillStyle = "#10201a"; g.font = "900 11px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(i + 1), x, by + 0.5);
      // (12/11 사용자 시안 A '말풍선을 빈 곳으로') 그 피드백 앞뒤 2초 음정선이 차지한 높이(깃발 포함) — 말풍선은 위·아래 남은 칸 중 넓은 쪽에
      let za = Math.min(by - br, py), zb = Math.max(by + br, py); const ta = +n.t0 - 2, tb = Math.max(+n.t1 || 0, +n.t0) + 2, needZ = ai >= 0 || pin === k;   // (12/11 코덱스 P2) 말풍선이 뜨는 깃발만 훑음
      if (needZ) for (const p of vis || []) { if (p[0] < ta || p[0] > tb) continue; for (let j = 1; j < p.length; j++) { const v = p[j]; if (typeof v !== "number" || !isFinite(v)) continue; const Y = yf(v); if (Y < za) za = Y; if (Y > zb) zb = Y; } }
      const zone = { a: Math.max(T, za), b: Math.min(T + HP, zb), top: T, bot: st._lyrTop != null ? Math.min(T + HP, st._lyrTop) : T + HP };
      const ed = st._popEdge && st._popEdge[k];   // 말풍선이 떨어져 있으면 깃발과 가는 점선으로 이어 줌
      if (ed != null && Math.abs(ed - by) > br + 14) { const y0 = ed > by ? by + br + 2 : by - br - 2, dir = ed > by ? -1 : 1;   // 상자 → 깃발 점선 화살표
        g.strokeStyle = `rgba(${c},.85)`; g.fillStyle = `rgba(${c},.95)`; g.lineWidth = 1.6; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(x, ed); g.lineTo(x, y0 - dir * 7); g.stroke(); g.setLineDash([]);
        g.beginPath(); g.moveTo(x, y0); g.lineTo(x - 5, y0 - dir * 8); g.lineTo(x + 5, y0 - dir * 8); g.closePath(); g.fill(); }
      hits.push({ x, y: by, n, num: i + 1, k, c, down: below, act: ai >= 0, zone: needZ ? zone : null }); });
    g.restore(); return hits;
  }
  function hitNote(st, x, y) {   // { n, del } — ✕ 둘레는 손가락 크기로 넉넉히
    for (const h of st.hits || []) { if (h.xx && Math.hypot(x - h.xx.cx, y - h.xx.cy) <= h.xx.r + 10) return { n: h.n, del: true };
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return { n: h.n, del: false }; } return null; }
  function undo(msg, onUndo, ms = 4000, label = "되돌리기") {   // 4초 동안 '되돌리기'(시간·이름은 바꿀 수 있음)
    document.getElementById("tuneUndo")?.remove();
    const el = document.createElement("div"); el.id = "tuneUndo"; el.setAttribute("role", "status");
    el.innerHTML = `<span></span><button type="button"></button>`; el.querySelector("span").textContent = msg; el.querySelector("button").textContent = label;
    (document.getElementById("tuneFs") || document.body).appendChild(el);
    const tm = setTimeout(() => el.remove(), ms);
    el.querySelector("button").onclick = () => { clearTimeout(tm); el.remove(); onUndo && onUndo(); };
  }
  function timeAt(st, x) { const m = st.map; return m ? Math.max(0, m.t0 + (x - m.L) / Math.max(1, m.w - m.L) * m.W8) : null; }
  // 주석 고치기 시트(선생님만). onSave(새 주석) / onDelete()
  let lastView = null;   // 마지막으로 주석을 누른 그래프(작은 화면/전체화면)
  function mkView(st, getPrev, setPrev, getT, seek) {
    let raf = 0;
    return {
      focus(tt) { cancelAnimationFrame(raf); const from = getPrev() ?? (+getT() || 0), to = Math.max(0, tt), t0 = performance.now();
        const step = (now) => { const k = Math.min(1, (now - t0) / 300), e = 1 - Math.pow(1 - k, 3); setPrev(from + (to - from) * e); if (k < 1) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); },
      edit(d, n) { st.editing = { d, n }; },
      done() { cancelAnimationFrame(raf); st.editing = null; const tt = getPrev(); setPrev(null); if (tt != null) try { seek(tt, true); } catch {} },
    };
  }
  function sheet(n, o) {
    document.getElementById("tuneSheet")?.remove();
    const fmt = (x) => `${Math.floor(x / 60)}:${(x % 60).toFixed(2).padStart(5, "0")}`, isNew = !n.id;
    const d = { ...n, t0: +n.t0, t1: +n.t1 };
    const el = document.createElement("div"); el.id = "tuneSheet"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "음정 주석");
    const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
    el.innerHTML = `<div class="tsBox"><div class="tsHead"><b class="tsRng"></b><span class="tsSrc">${isNew ? "새 주석" : n.status === "ok" ? "✓ 확인됨" : "AI 초안 · " + esc(SRC[n.src] || "AI")}</span></div>
      <div class="tsTxW"><textarea class="tsTx" rows="3" maxlength="80" placeholder="여기에 짧게 적어 주세요 (예: 끝음 내려갈 때 배 힘 유지)">${esc(n.text)}</textarea>${isNew ? "" : `<button type="button" class="tsClr">전체 지우기</button>`}</div>
      ${n.evidence ? `<div class="tsEv">근거 · ${esc(n.evidence)}</div>` : ""}
      <div class="tsAdj"><span>시작</span><button type="button" data-a="s-">−0.1초</button><button type="button" data-a="s+">+0.1초</button><span>끝</span><button type="button" data-a="e-">−0.1초</button><button type="button" data-a="e+">+0.1초</button></div>
      <div class="tsRow">${isNew ? `<button type="button" class="tsCancel">취소</button>` : `<button type="button" class="tsCancel">닫기</button><button type="button" class="tsDel">삭제</button>`}<button type="button" class="tsOk">${isNew ? "저장" : "✓ 확인"}</button></div></div>`;
    (document.getElementById("tuneFs") || document.body).appendChild(el);
    // (10/31 08:21 사용자) 새로 쓰는 주석도 '한 점' 또는 '구간'으로 — 위 칸에서 바꾸고, 구간이면 시작·끝을 0.1초씩
    let spot = d.t1 - d.t0 < 0.35;
    const adj = el.querySelector(".tsAdj"), kind = document.createElement("div"); kind.className = "tsKind";
    kind.innerHTML = `<button type="button" data-k="p">● 한 점</button><button type="button" data-k="r">├─┤ 구간</button>`; adj.parentNode.insertBefore(kind, adj);
    const V = lastView; V && V.edit(d, n); V && V.focus(d.t0);   // (10/30 16:41 사용자 시안 승인) 창을 열면 그래프가 그 자리로 스르륵
    const paint = () => { el.querySelector(".tsRng").textContent = spot ? fmt(d.t0) : `${fmt(d.t0)} ~ ${fmt(d.t1)}`;
      kind.querySelectorAll("[data-k]").forEach(b => { const on = (b.dataset.k === "p") === spot; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); }); };
    const R2 = (x) => Math.round(x * 100) / 100, MIN = 0.4;
    const renderAdj = () => {
      adj.innerHTML = spot ? `<span>위치</span><button type="button" data-a="p-">−0.1초</button><button type="button" data-a="p+">+0.1초</button>`
        : `<span>시작</span><button type="button" data-a="s-">−0.1초</button><button type="button" data-a="s+">+0.1초</button><span>끝</span><button type="button" data-a="e-">−0.1초</button><button type="button" data-a="e+">+0.1초</button>`;
      const stepBy = (a) => { const v = a[1] === "+" ? 0.1 : -0.1;   // (10/31 08:12 사용자) 0.1초 단위
        if (a[0] === "p") { d.t0 = Math.max(0, R2(d.t0 + v)); d.t1 = d.t0; } else if (a[0] === "s") d.t0 = Math.max(0, Math.min(R2(d.t1 - MIN), R2(d.t0 + v))); else d.t1 = Math.max(R2(d.t0 + MIN), R2(d.t1 + v));
        paint(); V && V.focus(a[0] === "e" ? d.t1 : d.t0); try { navigator.vibrate && navigator.vibrate(8); } catch {} };   // 바꾼 쪽 자리로 그래프가 따라감 · 살짝 진동
      // (10/31 08:30 사용자) 길게 누르고 있으면 진동과 함께 계속 눌리기: 0.4초 뒤부터 0.1초마다, 1.5초 넘으면 더 빠르게
      adj.querySelectorAll("[data-a]").forEach(b => { let tm = null, t0 = 0;
        const stop = () => { clearTimeout(tm); tm = null; };
        const tick = () => { stepBy(b.dataset.a); tm = setTimeout(tick, performance.now() - t0 > 1500 ? 50 : 100); };
        b.addEventListener("pointerdown", (e) => { e.preventDefault(); stop(); t0 = performance.now(); stepBy(b.dataset.a); tm = setTimeout(tick, 400); try { b.setPointerCapture(e.pointerId); } catch {} });
        ["pointerup", "pointercancel", "lostpointercapture"].forEach(ev => b.addEventListener(ev, stop));
        b.addEventListener("contextmenu", (e) => e.preventDefault());
        b.onclick = (e) => { if (e.detail === 0) stepBy(b.dataset.a); };   // 키보드(Enter)로 누른 경우만(손가락은 위에서 처리)
      });
    };
    kind.querySelectorAll("[data-k]").forEach(b => b.onclick = () => { const want = b.dataset.k === "p"; if (want === spot) return; spot = want;
      d.t1 = spot ? d.t0 : R2(d.t0 + 1.0); renderAdj(); paint(); V && V.focus(d.t0); });
    renderAdj(); paint();
    // (10/31 15:47 사용자) 폰 뒤로 버튼 = 주석 창만 닫기(오늘의 베스트 전체화면은 그대로)
    if (!sheetClose) try { history.pushState(Object.assign({}, history.state || {}, { tuneSheet: true }), ""); } catch {}
    let closed = false;
    const close = (fromPop) => { if (closed) return; closed = true; el.remove(); V && V.done(); if (lastView === V) lastView = null; if (sheetClose === close) sheetClose = null;
      if (fromPop !== true) try { if (history.state && history.state.tuneSheet) { const nl = dropL(); skipPop = true; history.go(-1 - nl); } } catch {} };
    sheetClose = close;
    // (10/31 08:09 버그) 위 칸을 톡 하면 창이 뜬 직후 같은 손가락의 'click'이 창 바깥(어두운 곳)에 떨어져 바로 닫혔음 → 뜬 뒤 0.45초 안의 바깥 클릭은 무시
    const openedAt = performance.now();
    el.onclick = (e) => { if (e.target === el && performance.now() - openedAt > 450) close(); };
    el.querySelector(".tsCancel").onclick = close;
    // (11/02 17:32 사용자 버그) 글을 쓰다 [취소]·[저장]을 누르면 키보드가 먼저 내려가며 창이 밑으로 움직여, 손을 뗄 때 버튼이 손가락 밑에 없어 '클릭'이 안 됐음
    // → 이 버튼들은 손을 떼는 순간(pointerup — 누른 버튼으로 옴) 바로 실행 · 누를 때 키보드를 내리지 않음
    const ACT = ".tsCancel,.tsOk,.tsDel";
    el.querySelectorAll(ACT).forEach(b => { let downAt = 0, firedAt = -1e9;
      b.addEventListener("pointerdown", () => { downAt = performance.now(); });
      b.addEventListener("pointerup", (e) => { if (!downAt || e.pointerType === "mouse") return; downAt = 0; firedAt = performance.now(); b.click(); });
      b.addEventListener("click", (e) => { if (e.isTrusted && performance.now() - firedAt < 700) { e.stopImmediatePropagation(); e.preventDefault(); } }, true); });   // 뒤따르는 진짜 클릭은 한 번 더 실행 안 함
    // (10/31 08:58 사용자) 글 칸에 커서가 있는 채로 미세 조정·한 점/구간 버튼을 누르면 키보드가 자꾸 올라옴 → 글 칸 밖 버튼을 누르는 순간 글 칸에서 커서를 빼서 키보드를 내림
    el.addEventListener("pointerdown", (e) => { const b = e.target.closest && e.target.closest("button"); if (!b || b.classList.contains("tsClr") || b.matches(ACT)) return;
      const ae = document.activeElement; if (ae && ae.classList && ae.classList.contains("tsTx")) ae.blur(); }, true);
    el.querySelector(".tsClr") && (el.querySelector(".tsClr").onclick = () => { const ta = el.querySelector(".tsTx"); ta.value = ""; ta.focus(); });
    // (10/30 17:38 사용자 시안 승인) 삭제 = 확인 팝업('다음부터 묻지 않기' 체크하면 이 폰에선 바로 삭제)
    const doDel = () => { close(); o.onDelete && o.onDelete(n); };
    el.querySelector(".tsDel") && (el.querySelector(".tsDel").onclick = () => {
      let skip = false; try { skip = localStorage.getItem("tune_del_noask") === "1"; } catch {}
      if (skip) return doDel();
      const cf = document.createElement("div"); cf.className = "tsCf";
      cf.innerHTML = `<div class="tsCfBox" role="alertdialog" aria-label="주석 삭제 확인"><b>이 주석을 정말 삭제할까요?</b><p></p><label class="tsCk"><input type="checkbox"> 다음부터 묻지 않기</label><div class="tsCfRow"><button type="button" class="cfNo">취소</button><button type="button" class="cfYes">삭제</button></div></div>`;
      cf.querySelector("p").textContent = "“" + String(n.text || "").slice(0, 60) + "”";
      el.querySelector(".tsBox").appendChild(cf);
      cf.querySelector(".cfNo").onclick = () => cf.remove();
      cf.querySelector(".cfYes").onclick = () => { if (cf.querySelector("input").checked) { try { localStorage.setItem("tune_del_noask", "1"); } catch {} } doDel(); };
    });
    el.querySelector(".tsOk").onclick = () => { const tx = el.querySelector(".tsTx").value.trim(); if (!tx) { el.querySelector(".tsTx").focus(); return; }
      close(); o.onSave && o.onSave({ ...d, text: tx, status: "ok", t0: Math.round(d.t0 * 100) / 100, t1: Math.round(d.t1 * 100) / 100 }); };
    // (11/02 17:32 사용자) 새 주석도 창이 뜨자마자 키보드를 올리지 않음(창과 키보드가 동시에 올라와 출렁였음) — 글 칸을 톡 하면 키보드
    // (10/31 09:04 사용자) 상자를 누른 손가락의 뒤따르는 클릭이 막 열린 글 칸에 떨어지면 키보드가 바로 올라옴 → 열고 0.45초 동안은 글 칸이 키보드를 못 띄움(글을 한 번 더 눌러야 올라옴, 새 주석은 예전처럼 바로)
    if (!isNew) { const ta = el.querySelector(".tsTx"); ta.readOnly = true;
      ta.addEventListener("focus", () => { if (performance.now() - openedAt < 450) ta.blur(); });
      setTimeout(() => { ta.readOnly = false; }, 450); }
  }
  // (11/02) 정음 막대 색 = 기준: 선생님 노랑 · MIDI 보라 · 악보 초록 · 원곡 하늘 · 키·스케일만 회색(기준 정보가 없는 예전 것은 초록)
  const SRC_C = { raw: "rgba(255,138,176,.34)", teacher: "rgba(255,210,122,.42)", midi: "rgba(199,164,255,.36)", sheet: "rgba(127,217,154,.52)", youtube: "rgba(127,217,255,.32)", scale: "rgba(127,217,154,.46)", amb: "rgba(255,122,69,.50)" };   // (11/06 22:05 사용자) 키·스케일만도 예전처럼 초록(회색은 흰색처럼 보여 덜 눈에 띔)
  function srcCol(cv, tt) {
    const fx_ = (cv._fixes || []).find(x => tt >= x.t0 && tt <= x.t1); if (fx_) return fx_.off ? SRC_C.raw : SRC_C.teacher;   // (11/11 08:22 사용자 '원음으로 보냈는데 갈색') 🎤 원음 = 분홍(선생님이 음을 바꾼 노랑과 구분)
    for (const r of ambOf(cv)) if (tt >= r[0] - 0.01 && tt <= r[1] + 0.01) return SRC_C.amb;   // 구분이 어려운 음(원음 그대로)
    if (!cv._src) return "rgba(127,217,154,.46)";   // (11/06 22:09 사용자) 초록 더 잘 보이게
    const s = cv._src.find(x => tt >= x[0] && tt <= x[1]); return s ? SRC_C[s[3]] || SRC_C.sheet : cv._midi ? SRC_C.midi : SRC_C.scale;
  }
  // ── (11/02 16:45 사용자 시안 승인) 전주·간주 화면: 카운트다운 · 반주 파형 · 박자 점 · 다가오는 멜로디 미리보기 · 첫 음 건반 ──
  function waveOf(buf) {   // AudioBuffer → 0.05초마다 크기 + 박자(주기·위상) 추정. 한 번만 계산해 둠
    if (!buf || !buf.getChannelData) return null; if (buf._jw) return buf._jw;
    const sr = buf.sampleRate, hop = Math.round(sr * 0.05), n = Math.floor(buf.length / hop), ch = [];
    for (let c = 0; c < Math.min(2, buf.numberOfChannels); c++) ch.push(buf.getChannelData(c));
    const pk = new Float32Array(n);
    for (let i = 0; i < n; i++) { let m = 0; for (const d of ch) for (let j = i * hop, e = j + hop; j < e; j += 8) { const v = Math.abs(d[j]); if (v > m) m = v; } pk[i] = m; }
    let mx = 0; for (const v of pk) if (v > mx) mx = v; if (mx > 0) for (let i = 0; i < n; i++) pk[i] /= mx;
    const on = new Float32Array(n); for (let i = 1; i < n; i++) on[i] = Math.max(0, pk[i] - pk[i - 1]);
    let bl = 0, bs = 0; for (let L = 7; L <= 20; L++) { let s = 0; for (let i = L; i < n; i++) s += on[i] * on[i - L]; if (s > bs) { bs = s; bl = L; } }   // 0.35~1초(60~170BPM)
    let ph = 0, pb = -1; if (bl) for (let p = 0; p < bl; p++) { let s = 0; for (let i = p; i < n; i += bl) s += on[i]; if (s > pb) { pb = s; ph = p; } }
    return (buf._jw = { pk, hop: 0.05, per: bl * 0.05, ph: ph * 0.05 });
  }
  // (11/14 17:11 사용자 시안 C) 멜로다인식 소리 덩어리: 보정 보컬의 0.02초 크기(곡 시간 = 화면 시간). 한 번만 계산
  function envOf(buf) {
    if (!buf || !buf.getChannelData) return null; if (buf._je) return buf._je;
    const sr = buf.sampleRate, hop = Math.round(sr * 0.02), n = Math.floor(buf.length / hop), d = buf.getChannelData(0), e = new Float32Array(n);
    for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let j = i * hop, z = j + hop; j < z; j += 6) { s += d[j] * d[j]; c++; } e[i] = Math.sqrt(s / Math.max(1, c)); }
    const so = Array.from(e).sort((a, b) => a - b), ref = so[Math.floor(so.length * 0.97)] || 1, sm = new Float32Array(n);
    for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let k = -2; k <= 2; k++) { const v = e[i + k]; if (v != null) { s += v; c++; } } sm[i] = Math.pow(Math.min(1, s / c / ref), 0.6); }
    return (buf._je = { e: sm, hop: 0.02 });
  }
  // (11/14 18:37 사용자 시안 B) 덩어리 색: 반투명 막대 색 → 어두운 바탕 위에서 같은 색이 나는 불투명 색 + 밝은 테두리
  function solidOf(c) { const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/.exec(c || ""); if (!m) return c; const a = Math.min(1, (m[4] == null ? 1 : +m[4]) * (LT ? 0.9 : 1.55)), bg = LT ? [201, 205, 211] : [17, 21, 28]; return `rgb(${[1, 2, 3].map((i, j) => Math.round(bg[j] + (+m[i] - bg[j]) * a * 0.82)).join(",")})`; }
  function edgeOf(c) { const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)/.exec(c || ""); return m ? `rgba(${m[1]},${m[2]},${m[3]},.85)` : c; }
  // (12/26 사용자 '보컬 그래프 화면 하단에 로직프로12처럼 웨이브 파형이 계속 지나가면 좋겠네') 그래프 맨 아래 전용 띠에 보컬 파형 — 그래프와 같은 시간 축이라 재생하면 함께 흘러감.
  //  디자인 = 코덱스 [87](docs/reviews/2026-12-26_87): 음정 칸과 따로 자리(불투명 배경, 격자 안 비침) · 높이 = 가용 높이 7%(32~56px) · 가운데 대칭 세로 막대(1.5px, 2px 간격, 최대 80%)
  //  · 재생한 왼쪽 진하게/오른쪽 흐리게 · 보정 전/후 전환에도 같은 원본 파형(다시 계산·배율 변경 없음) · 자료 없으면 띠 숨김 · 시간 대응을 모르는 타이밍 고침 미리보기 중엔 숨김
  const WAVE_TH = {
    dark: { bg: "#10151D", border: "rgba(148,163,184,0.24)", center: "rgba(148,163,184,0.22)", played: "rgba(168,200,236,0.82)", upcoming: "rgba(145,166,192,0.52)" },
    light: { bg: "#E9EEF4", border: "rgba(100,116,139,0.28)", center: "rgba(100,116,139,0.24)", played: "rgba(53,95,140,0.85)", upcoming: "rgba(88,118,148,0.58)" } };
  function peaksOf(buf) {
    if (!buf || !buf.getChannelData) return null; if (buf._jpk) return buf._jpk;
    const sr = buf.sampleRate, hop = Math.max(1, Math.round(sr * 0.01)), n = Math.floor(buf.length / hop), d = buf.getChannelData(0), e = new Float32Array(n);
    for (let i = 0; i < n; i++) { let m = 0; for (let j = i * hop, z = j + hop; j < z; j += 2) { const v = d[j] < 0 ? -d[j] : d[j]; if (v > m) m = v; } e[i] = m; }
    const so = Array.from(e).sort((x, y_) => x - y_), ref = so[Math.floor(so.length * 0.995)] || 1;
    for (let i = 0; i < n; i++) e[i] = Math.pow(Math.min(1, e[i] / ref), 0.75);
    return (buf._jpk = { e, hop: 0.01 });
  }
  function waveSrc(cv, st) { return (st && typeof st.vbuf === "function" ? peaksOf(st.vbuf()) : null) || envCv(cv); }   // 원본 보컬 봉우리 → 없으면 서버 원본 보컬 크기
  function waveBand(avail, full, st, cv) {
    if (!full || !st || st.waveOff || avail < 260 || (cv && cv._tedits && cv._tedits.length)) return 0;
    if (cv !== undefined && !waveSrc(cv, st)) return 0;
    return Math.round(Math.max(32, Math.min(56, avail * 0.07)));
  }
  function drawWave(g, cv, st, xs0, t0, W8, L, w, top, hh, tNow) {
    const S = waveSrc(cv, st); if (!S || !hh) return false;
    const C = LT ? WAVE_TH.light : WAVE_TH.dark, E = S.e, hop = S.hop, mid = Math.round(top + hh / 2), half = hh * 0.4, PX = xs0(tNow);
    g.save(); g.fillStyle = C.bg; g.fillRect(L, top, w - L, hh);
    g.fillStyle = C.border; g.fillRect(L, top, w - L, 1); g.fillStyle = C.center; g.fillRect(L, mid, w - L, 1);
    for (let x = L; x < w; x += 2) {
      const a = Math.floor((t0 + (x - L) / (w - L) * W8) / hop), b = Math.max(a + 1, Math.floor((t0 + (x + 2 - L) / (w - L) * W8) / hop));
      if (b <= 0 || a >= E.length) continue; let m = 0; for (let i = Math.max(0, a); i < Math.min(E.length, b); i++) if (E[i] > m) m = E[i];
      const hgt = m * half; if (hgt < 0.4) continue; g.fillStyle = x + 1 < PX ? C.played : C.upcoming; g.fillRect(x, mid - hgt, 1.5, hgt * 2);
    }
    g.restore(); return true;
  }
  function envCv(cv) { const e = cv && cv.env; if (!e || !e.fps || !e.v || !e.v.length) return null; if (e._ev) return e._ev; const f = new Float32Array(e.v.length); for (let i = 0; i < f.length; i++) f[i] = (e.v[i] || 0) / 99; return (e._ev = { e: f, hop: 1 / e.fps }); }
  function envAt(ev, t) { if (!ev) return 1; const i = Math.round(t / ev.hop); return i >= 0 && i < ev.e.length ? ev.e[i] : 0; }
  // (시안 C) 음정선 = 점 사이를 부드러운 곡선(카트멀-롬 → 베지어)으로. 실제 점은 그대로 지나감
  function smoothPath(g, P) {
    if (!P.length) return; g.moveTo(P[0][0], P[0][1]); if (P.length === 2) { g.lineTo(P[1][0], P[1][1]); return; }
    for (let i = 0; i < P.length - 1; i++) { const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2, k = 1 / 6;
      g.bezierCurveTo(p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k, p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k, p2[0], p2[1]); }
  }
  // 서버가 촘촘한(0.02초) 원음 높이(cv.hi)를 주면 그걸로 · 보정 후 선 = 촘촘한 원음 + (화면 점의 보정 − 원음)
  function hiOf(cv) {
    const h = cv && cv.hi; if (!h || !h.d || !h.fps) return null; if (h._a) return h._a;
    const out = new Array(h.d.length); let cur = null;
    for (let i = 0; i < h.d.length; i++) { const v = h.d[i]; if (v === null) { cur = null; out[i] = null; continue; } cur = cur == null ? v : cur + v; out[i] = cur; }
    return (h._a = out);
  }
  function introDraw(g, cv, st, t, nx, m) {
    const { L, w, T, HP, t0, W8, y, kt } = m, left = Math.max(0, nx[0] - t), sec = Math.ceil(left);
    const wv = typeof st.wave === "function" ? waveOf(st.wave()) : null, now = performance.now();
    g.save(); g.globalAlpha = Math.max(0, Math.min(1, (left - 0.4) / 2.6));   // (11/02 16:53 사용자) 노래 3초 전쯤부터 스르륵 사라짐
    if (g.globalAlpha <= 0) { g.restore(); return; }
    if (wv) {   // 반주 크기 파형(아래쪽, 흐리게)
      const bh = HP * 0.26, by = T + HP - 4, bw = Math.max(2, (w - L) / (W8 / wv.hop) - 1);
      for (let x = L; x < w; x += bw + 1) { const tt = t0 + (x - L) / (w - L) * W8, i = Math.floor(tt / wv.hop); if (i < 0 || i >= wv.pk.length) continue;
        const h = wv.pk[i] * bh; g.fillStyle = tt <= t ? "rgba(127,138,153,.55)" : "rgba(127,138,153,.3)"; g.fillRect(x, by - h, bw, h); }
      // (11/18 18:34 사용자 '간주 때 두 개가 뜸') 박자 점은 아래 늘 뜨는 것 하나만(그림 draw)
    }
    // 카운트다운
    const cx = L + (w - L) / 2, big = 48;
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffe066"; g.font = `900 ${big}px system-ui, sans-serif`; g.fillText(String(sec), cx, T + HP * 0.16 + 10);
    // 첫 음 건반 깜빡임
    const fm = Math.round((kt && nx[kt] != null ? nx[kt] : nx[1]) / 100), fy = y(fm * 100), blink = 0.45 + 0.55 * Math.abs(Math.sin(now / 380));
    g.fillStyle = `rgba(255,159,90,${blink.toFixed(2)})`; g.fillRect(0, fy - 9, L - 3, 18);
    // (11/02 16:52 사용자) 안내 글·미리보기 점선은 뺌 — 첫 음 건반 깜빡임만
    g.restore();
  }
  // (11/16 17:46 사용자 '2를 골랐는데 1과 함께 골라짐') 이웃 막대는 끝이 0.04초쯤 겹쳐 그려짐(마지막 점 + 한 칸) → 그만큼 겹친 이웃까지 고른 것으로 칠하던 것.
  //   고른 음 = 시작이 같거나, 짧은 쪽 길이의 절반 넘게 겹친 막대만
  // (11/17 08:59 사용자 '음표 막대가 사라지는 현상') 막대 끝이 옆 막대와 0.04초쯤 겹쳐 그려져서, 한 음을 고치거나 원음으로 바꾸면 '겹친 고침 지우기'에 옆 음 고침까지 지워졌음
  //   → 같은 음(시작이 같거나 절반 넘게 겹침)만 지우고, 끝만 살짝 겹친 옆 음은 겹친 만큼만 잘라 그대로 둠
  function fxDrop(list, t0, t1) { const out = []; for (const x of list || []) { if (!x) continue; const ov = Math.min(x.t1, t1) - Math.max(x.t0, t0); if (ov <= 0) { out.push(x); continue; }
      if (Math.abs(x.t0 - t0) < 0.02 || ov > 0.5 * Math.min(x.t1 - x.t0, t1 - t0)) continue; const y = { ...x }; if (y.t0 < t0) y.t1 = +t0.toFixed(4); else y.t0 = +t1.toFixed(4); if (y.t1 - y.t0 > 0.02) out.push(y); } return out; }
  // (11/24 사용자 '멜로다인처럼 음악적으로 중요한 지점(몸통)' · 코덱스·안티그라비티 검토 반영) 음표 몸통 = 실제로 부른 대표 높이
  //   ① ㅅ·ㅊ·숨(cv.uv)·높이 못 읽은 점·순간 옥타브 튐(앞뒤 중앙값에서 6반음↑) 뺌 ② 0.18초 평균선(비브라토 한 주기 ≈ 떨림 가운데)
  //   ③ 안정 구간 = 평균선 기울기 ≤250센트/초가 0.08초↑ 이어지고 10~90% 폭 ≤40센트 — 아래에서 올라와 늦게 자리 잡아도 그 자리
  //   ④ 대표 = 가중 중앙값, 가중 = 위치(0.25+0.75·sin²πu) × 안정성 1/(1+(속도/250)²) × √소리크기
  //   0.15초 미만 짧은 음 = 가운데 60%만(kind "short") · 몸통 없이 계속 미끄러지는 음 = kind "none"(보정 기준으로 쓰지 않음)
  //   숫자는 폰 녹음 검증 전 시작값. 반환 { c(센트), a, b(몸통 시각), kind: "body"|"short"|"none", n }
  function bodyOf(cv, t0, t1) {
    const P = (cv && cv.pts) || [], uv = (cv && cv.uv) || [], EV = envCv(cv);
    const inUv = (t) => uv.some(u => t >= u[0] - 0.01 && t <= u[1] + 0.01);
    let pts = []; for (const p of P) { if (p[0] < t0 - 1e-6) continue; if (p[0] > t1 + 1e-6) break; if (p[1] != null && !inUv(p[0])) pts.push(p); }
    if (pts.length >= 5) { const keep = pts.filter((p, i) => { const w = []; for (let d = -3; d <= 3; d++) { const q = pts[i + d]; if (q) w.push(q[1]); } w.sort((x, y) => x - y); return Math.abs(p[1] - w[w.length >> 1]) < 600; }); if (keep.length >= 3) pts = keep; }
    const n = pts.length; if (n < 3) return null;
    const tt = pts.map(p => p[0]), cc = pts.map(p => p[1]);
    const en = (t) => { if (!EV) return 1; const i = Math.round(t / EV.hop); return Math.sqrt(Math.max(1e-4, EV.e[Math.min(EV.e.length - 1, Math.max(0, i))] || 0)); };
    const wmed = (v, w) => { const o = v.map((x, i) => i).sort((a, b) => v[a] - v[b]); let s = 0; const tot = w.reduce((a, b) => a + b, 0); if (tot <= 0) return v[o[o.length >> 1]]; for (const i of o) { s += w[i]; if (s >= tot / 2) return v[i]; } return v[o[o.length - 1]]; };
    const dur = t1 - t0;
    if (dur < 0.15) {   // 짧은 음: 가운데 60%
      const a = t0 + dur * 0.2, b = t1 - dur * 0.2, iv = []; for (let i = 0; i < n; i++) if (tt[i] >= a && tt[i] <= b) iv.push(i);
      const use = iv.length >= 2 ? iv : cc.map((_, i) => i); return { c: Math.round(wmed(use.map(i => cc[i]), use.map(i => en(tt[i])))), a, b, kind: "short", n: use.length }; }
    const H = 0.09, m = cc.map((_, i) => { let s = 0, k = 0; for (let j = i; j >= 0 && tt[i] - tt[j] <= H; j--) { s += cc[j]; k++; } for (let j = i + 1; j < n && tt[j] - tt[i] <= H; j++) { s += cc[j]; k++; } return s / k; });
    const spd = m.map((_, i) => { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); return tt[b] > tt[a] ? Math.abs(m[b] - m[a]) / (tt[b] - tt[a]) : 0; });
    const runs = []; let s0 = -1;
    for (let i = 0; i <= n; i++) { const ok = i < n && spd[i] <= 250 && (i === 0 || tt[i] - tt[i - 1] < 0.06); if (ok && s0 < 0) s0 = i; if ((!ok || i === n) && s0 >= 0) { const e = (ok ? i : i - 1); runs.push([s0, e]); s0 = ok ? -1 : -1; if (!ok && i < n && spd[i] <= 250) s0 = i; } }
    let best = null;
    for (const [a, b] of runs) { const d_ = tt[b] - tt[a]; if (d_ < 0.08) continue; const sv = m.slice(a, b + 1).sort((x, y) => x - y), wd = sv[Math.floor((sv.length - 1) * 0.9)] - sv[Math.floor((sv.length - 1) * 0.1)]; if (wd > 40) continue;
      let e_ = 0; for (let i = a; i <= b; i++) e_ += en(tt[i]); const sc = d_ * (e_ / (b - a + 1)); if (!best || sc > best.sc) best = { a, b, sc }; }
    if (!best) return { c: Math.round(wmed(cc, cc.map((_, i) => 1 / (1 + (spd[i] / 250) ** 2)))), a: t0, b: t1, kind: "none", n };
    const v = [], w = [], A = tt[best.a], B = tt[best.b];
    for (let i = best.a; i <= best.b; i++) { const u = B > A ? (tt[i] - A) / (B - A) : 0.5; v.push(m[i]); w.push((0.25 + 0.75 * Math.sin(Math.PI * u) ** 2) / (1 + (spd[i] / 250) ** 2) * en(tt[i])); }
    return { c: Math.round(wmed(v, w)), a: A, b: B, kind: "body", n: best.b - best.a + 1 };
  }
  function selHit(sel, b) { if (Math.abs(b.t0 - sel.t0) < 0.02) return true; const ov = Math.min(sel.t1, b.t1) - Math.max(sel.t0, b.t0); return ov > 0.5 * Math.min(sel.t1 - sel.t0, b.t1 - b.t0); }
  function tgCol(cv) { return cv.target ? 2 + (cv.levels || []).length : 0; }   // 정음(목표음) 열(서버 v2부터)
  // (11/06 21:50 사용자) 음표를 위아래로 옮기면(반음·미세) 하늘색 '보정 후' 선도 바로 같이 움직이게: 그 구간 보정 후 음높이 = 서버 값 + (새 정음 − 서버가 고른 정음) (근사 · 정확한 건 완성본 다시 만들기 뒤)
  // 고친 음(cv._fixes, 🎤원음 제외)마다 점 번호 → 들리는 높이(센트). 폰 미리듣기(pvFixCenter)·서버(pitch.plan_targets)와 같은 규칙:
  //   그 음 안 '머문' 점(빠르기 400센트/초 미만 가중 0.5 초과)만 ±2점 가중 평균을 기준으로 정음까지 옮김 → 정음 + (부른 높이 − 기준)
  // 서버 bad = 높이 추적이 믿을 수 없는 구간(원래 보컬 시간) → 화면 시간(타이밍 고침 tmap [새 시간, 원래 시간])으로
  // (12/14 사용자 '메인음과 화음 구분이 어려운 음은 별도 색으로 · 자동 보정 안 함') 서버 amb [[시작, 끝]](원래 보컬 시간) → 화면 시간
  function ambOf(cv) { const A = (cv && cv.amb) || []; if (!A.length) return A; if (!cv._ambS || cv._ambS.src !== A || cv._ambS.tm !== cv.tmap) { const q = { bad: A, tmap: cv.tmap }; Object.defineProperty(cv, "_ambS", { value: { src: A, tm: cv.tmap, v: badOf(q) }, configurable: true, writable: true }); } return cv._ambS.v; }
  // 화음 버튼을 켰을 때 보는 자료: 코러스가 앞(색), 메인이 뒤(회색)
  function backView(cv) { const B = cv.back, q = { v: cv.v, fps: B.fps || cv.fps, key: cv.key, scale: cv.scale, beats: cv.beats, levels: B.levels || [], target: B.target, pts: B.pts, hi: B.hi, lyr: cv.lyr, env: null, back: { fps: cv.fps, levels: cv.levels, target: cv.target, pts: cv.pts, hi: cv.hi } }; Object.defineProperty(q, "_lyOf", { value: cv, enumerable: false }); if (B.tmap && B.tmap.length > 2) Object.defineProperty(q, "_tmv", { value: B.tmap, configurable: true }); return q; }
  // (12/14 사용자 '화음 음 직접 고치기') 고칠 수 있는 코러스 자료(곡마다 하나, 계속 씀): 점 [시각, 부른 높이, 고친 높이, 음]. 자동 보정은 안 하므로 처음엔 고친 높이 = 부른 높이, 음 = 고침 없는 정음
  //   _raw = 고치지 않으면 부른 그대로(같은 음을 골라도 '그 음에 맞춤'으로 기록)
  function backEdit(cv) { const M = { fps: cv.fps, levels: cv.levels, target: cv.target, pts: cv.pts, hi: cv.hi }; if (cv._bk) { cv._bk.back = M; return cv._bk; }
    const B = cv.back, kt = B.target ? 2 + (B.levels || []).length : 0, k = kt ? (B.base ? kt + 1 : kt) : 0, q = backView(cv);
    q.levels = [3]; q.target = true; q.back = M; q._fixes = []; delete q._tmv; q.pts = B.pts.map(p => [p[0], p[1], p[1], k && p[k] != null ? p[k] : null]); if (B.fix_ref) q.fix_ref = B.fix_ref; if (B.bad) q.bad = B.bad; if (B.bad_raw) q.bad_raw = B.bad_raw;
    Object.defineProperty(q, "_raw", { value: true }); Object.defineProperty(cv, "_bk", { value: q, configurable: true }); return q; }
  function backFix(cv, fixes, te, ne) {   // 고친 화음 음을 자료에 새로 얹음(열 때 · 되돌릴 때 · 여러 음) · te = 옮기는 음(화면용) · ne = 디테일 고침 — 안 주면 그대로
    const q = backEdit(cv), kt = tgCol(q), o_ = q._orig || (q._orig = {}); if (te !== undefined) q._tedits = te || []; if (ne !== undefined) Object.defineProperty(q, "_ne", { value: ne, configurable: true, writable: true }); for (const i in o_) if (q.pts[i]) q.pts[i][kt] = o_[i];
    q._fixes = (fixes || []).map(f => ({ ...f }));
    for (const f of q._fixes) if (!f.off && f.midi != null) q.pts.forEach((p, i) => { if (p[0] >= f.t0 - 0.001 && p[0] <= f.t1 + 0.001 && (p[kt] != null || p[1] != null)) { if (!(i in o_)) o_[i] = p[kt]; if (!(f.cut && p[kt] == null)) p[kt] = f.midi * 100; } });
    backShow(cv); return q; }
  function backShow(cv) { const q = cv._bk; if (!q) return; try { syncCorr(q); } catch {} if (q._ne || q._advBase) try { G.TuneAdv && G.TuneAdv.preview(q, q._ne || { notes: [], global: {} }); } catch {}
    const P = q.pts, te = q._tedits || []; Object.defineProperty(cv, "_bkO", { value: { fps: q.fps, levels: q.levels, target: q.target, pts: q.pts, hi: q.hi, tmap: te.length ? tmapOf(te, P.length ? +P[P.length - 1][0] + 2 : 600) : null }, configurable: true, writable: true }); }   // 메인 화면의 핑크 줄 = 고친 화음 높이
  function backShift(O) { if (O._sh !== undefined) return O._sh; const k = (O.levels || []).length ? 1 + O.levels.length : 0; let m = null;   // 칸마다 옮긴 양(센트)
    if (k) for (const p of O.pts) { const d = p[1] != null && p[k] != null ? p[k] - p[1] : 0; if (d) (m || (m = new Map())).set(Math.round(p[0] * (O.fps || 25)), d); } Object.defineProperty(O, "_sh", { value: m }); return m; }
  function hasBack(cv) { return !!(cv && cv.back && Array.isArray(cv.back.pts) && cv.back.pts.length > 2); }
  function badOf(cv) {
    const B = (cv && cv.bad) || []; if (!B.length) return B; const OS = typeof cv.octSpans === "function" ? cv.octSpans() || [] : [], ok_ = JSON.stringify(OS); if (cv._badS && cv._badS.src === B && cv._badS.ok === ok_) return cv._badS.v;
    const tm = cv.tmap && cv.tmap.length > 2 ? cv.tmap : null, toNew = (x) => { if (!tm) return x; let j = 1; while (j < tm.length - 1 && tm[j][1] < x) j++; const a = tm[j - 1], b = tm[j]; return b[1] > a[1] ? a[0] + (b[0] - a[0]) * (x - a[1]) / (b[1] - a[1]) : a[0]; };
    let v = B.filter(r => r && r.length >= 2).map(r => [toNew(+r[0]), toNew(+r[1])]);
    // (12/20 [76]) 선생님이 '인식 옥타브'로 직접 바로잡은 구간은 믿을 수 있는 높이 → 선을 숨기지 않음(자동 옥타브 바로잡기 구간이라 bad에 들어 있었음). OS = 화면 시간 [시작, 끝]
    for (const [a, b] of OS) { const nv = []; for (const [x, y] of v) { if (y <= a || x >= b) { nv.push([x, y]); continue; } if (x < a) nv.push([x, a]); if (y > b) nv.push([b, y]); } v = nv; }
    cv._badS = { src: B, ok: ok_, v }; return v;
  }
  function fixAbs(cv) {
    // (12/20 사용자 '피치 수정 시 수정 위치 시작 모양이 자연스럽지 않아') 서버 pitch._grow_fixes와 같은 규칙: 고친 음 앞뒤 0.15초 안, 같은 소리 덩어리에서
    //   그 음 부른 높이(가운데 값)와 70센트 안으로 이어 부른 점은 고친 음으로 이어 줌. 예전 앱은 이걸 안 해서 화면 선·미리듣기는 시작 직전이 다른 보정(꺾임),
    //   완성본은 이어진 모양 → 고친 직후 시작 모양이 달랐음. 다른 고침(🎤 원음·나누기만 한 조각 포함) 자리와 앞 음이 이미 가져간 점은 안 건드림
    const GROW_S = 0.15, GROW_C = 70;
    function fixGrow(P, F, all) {
      const out = new Map(), blk = (all || F).filter(f => f), inFix = (t) => blk.some(f => t >= f.t0 - 0.001 && t <= f.t1 + 0.001), took = new Set();
      for (const f of [...F].sort((a, b) => a.t0 - b.t0)) { let i0 = -1, i1 = -1; const v = [];
        for (let i = 0; i < P.length; i++) { const t = P[i][0]; if (t < f.t0 - 0.001) continue; if (t > f.t1 + 0.001) break; if (P[i][1] == null) continue; if (i0 < 0) i0 = i; i1 = i; v.push(P[i][1]); }
        if (i0 < 0) { out.set(f, [f.t0, f.t1]); continue; }
        v.sort((a, b) => a - b); const med = v.length % 2 ? v[v.length >> 1] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2; let g0 = f.t0, g1 = f.t1;
        for (let k = i0 - 1; k >= 0; k--) { const p = P[k], q = P[k + 1]; if (p[1] == null || q[0] - p[0] > 0.06 || inFix(p[0]) || took.has(k) || P[i0][0] - p[0] > GROW_S + 1e-6 || Math.abs(p[1] - med) > GROW_C) break; took.add(k); g0 = p[0]; }
        for (let k = i1 + 1; k < P.length; k++) { const p = P[k], q = P[k - 1]; if (p[1] == null || p[0] - q[0] > 0.06 || inFix(p[0]) || took.has(k) || p[0] - P[i1][0] > GROW_S + 1e-6 || Math.abs(p[1] - med) > GROW_C) break; took.add(k); g1 = p[0]; }
        out.set(f, [g0, g1]); }
      return out;
    }
    function wMed(v, w) { const o = v.map((x, i) => [x, w[i]]).filter(q => q[0] != null).sort((p, q) => p[0] - q[0]); const T = o.reduce((s_, q) => s_ + q[1], 0); let acc = 0; for (const q of o) { acc += q[1]; if (acc >= T / 2) return q[0]; } return o.length ? o[o.length >> 1][0] : 0; }
    const F = (cv._fixes || []).filter(f => f && !f.off && !f.cut && f.midi != null), P = cv.pts || [];   // (11/16 16:12 사용자 '쪼개기만 했는데 보정 라인이 바뀜') 나누기만 한 조각(cut)은 서버·미리듣기처럼 무시
    const LK = fixLinks(cv._fixes); let sig = P.length + "|" + F.map(f => f.t0 + ":" + f.t1 + ":" + f.midi + ":" + JSON.stringify(LK.get(f) || 0)).join(",");
    const FR = Array.isArray(cv.fix_ref) ? cv.fix_ref : null; sig += "|fr" + (FR ? FR.length : 0) + "|off" + (cv._fixes || []).filter(f => f && f.off).map(f => f.t0 + ":" + f.t1).join(",");
    { let h = 7; for (const p of P) if (p[1] != null) h = (h * 31 + Math.round(p[1])) | 0; sig += "|h" + h; }   // (12/20 독립 검토) 부른 높이가 바뀌면(옥타브 표시 등) 다시 셈 — 늘이기(fixGrow)가 높이에 따라 달라짐
    if (cv._fxAbs && cv._fxAbs.sig === sig) return cv._fxAbs.m;
    const m = new Map(), GR = fixGrow(P, F, (cv._fixes || []).filter(f => f));   // 다른 고침·🎤 원음·나누기만 한 조각 자리로는 안 이어 줌(서버 _grow_fixes block과 같음)
    for (const f of F) { const ids = [], lk = LK.get(f), ext = [], kOf = new Map(), [g0, g1] = GR.get(f) || [f.t0, f.t1]; for (let i = 0; i < P.length; i++) { const t = P[i][0]; if (t > Math.max(lk ? lk.e1 : f.t1, g1) + 0.001) break; if (P[i][1] == null) continue;
        if (t >= g0 - 0.001 && t <= g1 + 0.001) ids.push(i); else if (lk && t >= lk.e0 - 0.001 && t < f.t0) { ext.push(i); kOf.set(i, lk.kL); } else if (lk && t > f.t1 && t <= lk.e1 + 0.001) { ext.push(i); kOf.set(i, lk.kR); } }
      // (12/13 사용자 'C#5로 했는데 샵으로 들려' · [64]·[65]) 서버가 완성본을 만들 때 쓴 음별 기준(fix_ref)이 있으면 그대로 → 미리듣기 = 완성본
      //  같은 구간(±0.01초)이고 음 높이도 같을 때(옆 조각과 이어진 음은 꼭) · 옆과 안 이어진 음은 높이만 바꿔도 기준은 같음(부른 소리로만 정해짐)
      { const fr = FR && FR.find(x => x && Math.abs(+x.t0 - f.t0) <= 0.01 && Math.abs(+x.t1 - f.t1) <= 0.01 && (!lk || Math.abs(+x.midi - f.midi) <= 0.005) && Number.isFinite(+x.ref));
        if (fr) { for (const i of ids) { const k = Math.round(P[i][0] * 25) - (+fr.k0 || 0), has = Array.isArray(fr.r) && k >= 0 && fr.r[k] != null; if (!has && (P[i][0] < f.t0 - 0.001 || P[i][0] > f.t1 + 0.001)) continue;   // 늘인 자리는 서버도 그 음으로 본 점만
            const rv = has ? +fr.r[k] : +fr.ref; m.set(i, Math.max(f.midi * 100 - 1200, Math.min(f.midi * 100 + 1200, f.midi * 100 + (P[i][1] - rv)))); } continue; } }
      const W = new Map(); for (const i of ids.concat(ext)) { const a = P[i - 1] && P[i - 1][1] != null ? P[i - 1] : P[i], b = P[i + 1] && P[i + 1][1] != null ? P[i + 1] : P[i], dt = Math.max(1e-3, b[0] - a[0]);
        const v = a === b ? 0 : Math.abs(b[1] - a[1]) / dt, w = 1 / (1 + (v / 400) ** 2); if (w > 0.5) W.set(i, w * (kOf.has(i) ? kOf.get(i) : 1)); }   // 옆 조각 점 = 음 차이만큼 덜 봄
      // (11/16 14:50 사용자 '자른 뒤 뒤 음이 튀어 올라감') 미끄러짐의 꺾이는 꼭짓점 한 점(그 점만 느림)은 '머문' 점이 아님 → 앞뒤 점도 느려야 머문 점
      { const W0 = new Set(W.keys()), inI = new Set(ids.concat(ext)); for (const i of W0) if (!((W0.has(i - 1) || !inI.has(i - 1)) && (W0.has(i + 1) || !inI.has(i + 1)))) W.delete(i); }
      const cen = new Map(), got = [];
      // (11/26) 떨림이 큰 음(10~90% 폭 60센트↑, 40센트↑ 오르내림 3번↑, 0.3초↑): 머문 점이 떨림 꼭대기(또는 바닥)에만 몰려 기준이 치우침 → 그 음 전체 평균(떨림 한가운데) · 서버 plan_targets와 같은 규칙
      { const vv = ids.map(i => P[i][1]).sort((a, b) => a - b), dur = ids.length ? P[ids[ids.length - 1]][0] - P[ids[0]][0] : 0;
        let sw = 0, dir = 0, hi = ids.length ? P[ids[0]][1] : 0, lo = hi;   // 떨림 = 40센트 넘게 오르내린 횟수(잡음·미끄러짐 한 번은 떨림 아님)
        for (const i of ids) { const v = P[i][1]; hi = Math.max(hi, v); lo = Math.min(lo, v);
          if (dir >= 0 && hi - v >= 40) { if (dir > 0) sw++; dir = -1; hi = lo = v; } else if (dir <= 0 && v - lo >= 40) { if (dir < 0) sw++; dir = 1; hi = lo = v; } }
        if (vv.length > 5 && dur >= 0.3 && sw >= 3 && vv[Math.floor((vv.length - 1) * 0.9)] - vv[Math.floor((vv.length - 1) * 0.1)] >= 60) {
          const cMean = ids.reduce((s_, i) => s_ + P[i][1], 0) / ids.length;   // 그 음 전체 평균(떨림 한가운데) — 떨림 폭은 그대로
          for (const i of ids) m.set(i, Math.max(f.midi * 100 - 1200, Math.min(f.midi * 100 + 1200, f.midi * 100 + (P[i][1] - cMean))));
          continue; } }
      // (11/26 사용자 '여기는 왜 보정 후가 음이 더 내려가') 기준 높이 = 그 점 앞뒤 0.1초(서버 plan_targets와 같은 0.2초 창) 안 머문 점 평균 — 예전 ±2점(약 0.04초)은 큰 비브라토에서 떨림 꼭대기·바닥만 보고 떨림 전체를 아래·위로 밀었음
      for (const i of ids) { if (!W.size) break; let s_ = 0, c_ = 0, t0_ = P[i][0];
        for (let j = i; j >= 0 && t0_ - P[j][0] <= 0.1 + 1e-6; j--) { const w = W.get(j); if (w) { s_ += P[j][1] * w; c_ += w; } }
        for (let j = i + 1; j < P.length && P[j][0] - t0_ <= 0.1 + 1e-6; j++) { const w = W.get(j); if (w) { s_ += P[j][1] * w; c_ += w; } }
        if (c_ > 0) { cen.set(i, s_ / c_); got.push(i); } }
      // 머문 점이 없는 음(통째로 미끄러짐·떨림만) = 그 음 전체의 가운데(빠르기 가중 중앙값)를 기준으로
      // ([77] 코덱스·안티그라비티) 통째로 미끄러지는 짧은 음(0.15초 이하)이 바로 붙은 다음 고친 음과 끝점을 나눠 가지면, 끝점 하나(다음 음의 첫 점·느림)가
      //   무게를 독차지해 기준이 다음 음 높이가 되고 보정 방향까지 뒤집힘 → 좁은 조건에서만 그 끝점을 빼고 셈(서버는 촘촘한 점으로 음 앞쪽 느린 곳을 봄)
      let skipE = -1; if (!got.length && f.t1 - f.t0 <= 0.15 + 1e-6 && F.some(n => n !== f && Math.abs(n.t0 - f.t1) <= 0.001)) { const e_ = ids.filter(i => P[i][0] >= f.t1 - 0.001), rest = ids.filter(i => P[i][0] < f.t1 - 0.001), rv_ = rest.map(i => P[i][1]);
        if (e_.length === 1 && rest.length >= 3 && Math.max(...rv_) - Math.min(...rv_) >= 150) skipE = e_[0]; }
      const idC = skipE >= 0 ? ids.filter(i => i !== skipE) : ids;
      const cMed = got.length ? null : wMed(idC.map(i => P[i][1]), idC.map(i => { const a = P[i - 1] && P[i - 1][1] != null ? P[i - 1] : P[i], b = P[i + 1] && P[i + 1][1] != null ? P[i + 1] : P[i]; const v = a === b ? 0 : Math.abs(b[1] - a[1]) / Math.max(1e-3, b[0] - a[0]); return 1 / (1 + (v / 400) ** 2); }));
      for (const i of ids) { if (i === skipE) continue; let c = cMed; if (c == null) { c = cen.get(i); if (c == null) { let b = got[0]; for (const g of got) if (Math.abs(g - i) < Math.abs(b - i)) b = g; c = cen.get(b); } }
        m.set(i, Math.max(f.midi * 100 - 1200, Math.min(f.midi * 100 + 1200, f.midi * 100 + (P[i][1] - c)))); } }   // (11/16 16:04 사용자 '비브라토 진폭을 줄임'·'끝이 뿔처럼 튐') 14:59에 넣은 ±150센트 줄이기는 뺌 — 떨림·끝 처짐 모양은 그대로
    cv._fxAbs = { sig, m }; return m;
  }
  // (12/09 사용자 '음표를 자른 후 미세 음정 올리기를 하면 음 시작이 원래 자리가 아닌 아래에서 시작') 자른 조각을 옮기면 기준 높이를 '그 조각 안 머문 점'만으로 잡아
  //   자른 자리에서 올라가던(미끄러지던) 소리가 조각 첫머리에 그대로 남아 아래에서 출발했음(자르기 전엔 한 음이라 기준 창이 자른 자리를 넘어 봤음)
  //   → 바로 붙은 옆 조각(나누기만 한 조각·고친 조각)과 음 차이가 1반음 미만이면 기준 창이 경계를 넘어 옆 조각 0.1초까지 봄(차이가 클수록 덜 봄, 1반음↑ = 안 봄 = 다른 음)
  //   서버 pitch.plan_targets·폰 미리듣기 pvFixCenter와 같은 규칙(collector.fix_links)
  function fixLinks(fixes) {
    const LINK_GAP = 0.06, LINK_EXT = 0.1;
    const all = (fixes || []).filter(f => f && !f.off && f.midi != null), out = new Map();
    for (const f of all) { if (f.cut || !f.midi) continue; let L = null, R = null;
      for (const n of all) { if (n === f) continue; if (Math.abs(n.t1 - f.t0) < LINK_GAP && (!L || Math.abs(n.t1 - f.t0) < Math.abs(L.t1 - f.t0))) L = n; if (Math.abs(n.t0 - f.t1) < LINK_GAP && (!R || Math.abs(n.t0 - f.t1) < Math.abs(R.t0 - f.t1))) R = n; }
      const kL = L ? Math.max(0, 1 - Math.abs(L.midi - f.midi)) : 0, kR = R ? Math.max(0, 1 - Math.abs(R.midi - f.midi)) : 0;
      if (kL > 0 || kR > 0) out.set(f, { e0: kL > 0 ? Math.max(L.t0, f.t0 - LINK_EXT) : f.t0, kL, e1: kR > 0 ? Math.min(R.t1, f.t1 + LINK_EXT) : f.t1, kR }); }
    return out;
  }
  function syncCorr(cv) {
    const o_ = cv._orig, ks = cv._kShift || (cv._kShift = {}), kt = tgCol(cv); if (!kt || !cv.pts) return; const L = (cv.levels || []).length; if (!L) return;
    const fxA = fixAbs(cv);   // (11/16 사용자 '두 음을 C에 가깝게 고쳤는데 두번째는 B로 남') 고친 음 안은 소리(폰 미리듣기·서버)와 같은 식으로 그림: 정음 + (부른 높이 − 그 음 안 머문 칸 평균)
    // (11/16 18:19 사용자 '🎤 원음으로 했는데 실제 음이 다르잖아') 원음(보정 안 함)으로 둔 음은 소리가 부른 그대로인데 파란 선은 서버 보정선 그대로였음 → 그 음 안은 파란 선 = 부른 높이
    const offA = new Map(); { const OF = (cv._fixes || []).filter(f => f && f.off); if (OF.length) (cv.pts || []).forEach((p, i) => { if (p[1] != null && OF.some(f => p[0] >= f.t0 - 0.001 && p[0] <= f.t1 + 0.001)) offA.set(i, p[1]); }); }
    const idx = new Set([...Object.keys(o_ || {}), ...Object.keys(ks), ...fxA.keys(), ...offA.keys()].map(String)); if (!idx.size) return; const base = cv._advBase, kc = 2 + L - 1;
    // (11/09 14:45 사용자 '음표 높이를 바꾸면 파란선도') 서버가 정음을 안 줬던 곳(o0 없음)에 선생님이 음을 정하면: 그 음 덩어리의 부른 높이(중앙값)를 새 음으로 옮긴 만큼
    const nullMed = {}; { const ids = [...idx].map(Number).filter(i => cv.pts[i] && !(o_ && i in o_ && o_[i] != null) && cv.pts[i][kt] != null).sort((a, b) => a - b); let run = [];
      const flush = () => { if (!run.length) return; const v = run.map(i => cv.pts[i][1]).filter(x => x != null).sort((a, b) => a - b); const m = v.length ? v[v.length >> 1] : null; for (const i of run) nullMed[i] = m; run = []; };
      for (const i of ids) { if (run.length && (i !== run[run.length - 1] + 1 || cv.pts[i][kt] !== cv.pts[run[0]][kt])) flush(); run.push(i); } flush(); }
    const cutF = (cv._fixes || []).filter(f => f && f.cut && !f.off), inCut = (t) => cutF.some(f => t >= f.t0 - 0.001 && t <= f.t1 + 0.001);
    const rd_ = cv._rend, rk_ = cv._rendK || (cv._rendK = {});
    for (const si of idx) { const i = +si, p = cv.pts[i]; if (!p) continue; const o0 = o_ && si in o_ ? o_[si] : null;
      // (11/14 18:43 사용자 '자르고 음정 보정하면 그래프와 소리가 안 맞음') 서버가 처음엔 정음을 안 줬지만(o0 없음) 완성본에 이미 선생님 음(_rend)이 들어간 곳:
      //   서버 보정선은 이미 그 음으로 옮겨져 있음 → '이미 옮긴 양'으로 한 번만 기록(예전엔 한 번 더 옮겨 그래프가 실제 소리보다 그만큼 높게·낮게 그려졌음, ▲138 = 두 번)
      const fa = offA.has(i) ? offA.get(i) : fxA.get(i);
      if (fa == null && o0 == null && rd_ && rd_[i] != null && !rk_[si] && nullMed[i] != null) { rk_[si] = 1; if (!(si in ks)) ks[si] = rd_[i] - nullMed[i]; }
      let want;
      if (fa != null) { const ref = base && base[i] != null ? base[i] : p[kc]; if (ref == null) continue; want = fa - (ref - (ks[si] || 0)); }   // 서버가 그린 선과 상관없이 '들리는 높이'로
      // (11/16 16:32 사용자 '앞 조각만 내렸는데 뒤 음이 튐') 나누기만 한 조각(cut)은 서버·미리듣기처럼 아무것도 옮기지 않음 — 예전엔 옆 조각 음을 바꾸면 '같은 음 덩어리'가 갈라져
      //   이 조각만의 부른 높이 중앙값(급히 떨어지는 곳이라 낮음)으로 다시 계산돼 선이 2.5반음 위로 튀었음
      else if (inCut(p[0])) want = 0;
      else want = o0 != null && p[kt] != null ? p[kt] - o0 : p[kt] != null && nullMed[i] != null && o_ && si in o_ ? p[kt] - nullMed[i] : 0;   // (11/16 18:19) '서버가 정음을 안 준 곳'(o_에 null로 기록된 점)만 — 손댄 적 없는 점은 0
      const d = want - (ks[si] || 0); if (!d) continue;
      for (let c = 2; c < 2 + L; c++) if (p[c] != null) p[c] += d;
      if (base && base[i] != null) base[i] += d;   // 고급 보정 미리보기(adv.js)가 되돌릴 때 쓰는 기준도 같이
      if (want) ks[si] = want; else delete ks[si]; } }
  // (11/03 15:35 사용자) 정음 막대가 없는 곳(자음 뒤 모음·꺾기·짧은 음 등)의 회색 점선 막대 — 곡 전체를 한 번만 계산(11/18 17:25: 화면 끝에서 높이가 바뀌지 않게)
  // 규칙: 막대 없는 목소리 덩어리를 부른 높이 가운데 값의 반음에 · 1.5반음 넘게 벗어나 이어지면 나눔 · 0.1초 미만은 안 그림 · 옆 막대와 안 겹치게
  //   (11/18 17:25 사용자 '저 정도 음은 음이 잡혀야 해') 2.5반음 넘게 움직이는 덩어리(미끄러짐)도 버리지 않고, 그 안에서 0.06초 이상 머문 곳(±60센트)은 막대로
  function ghostsOf(cv, kt) {
    const P = cv.pts || [], fx = cv._fixes || [], key = P.length + "|" + kt + "|" + JSON.stringify(fx.map(f => [f.t0, f.t1, f.midi, f.off ? 1 : 0, f.cut ? 1 : 0, f.gcut ? 1 : 0]));
    if (cv._gh && cv._gh.key === key) return cv._gh.list;
    const fxOf = (tt) => fx.findIndex(x => tt >= x.t0 - 1e-6 && tt < x.t1 - 1e-6), runs = [], tiny = new Set(); let run = null;
    for (let i = 0; i < P.length; i++) { const p = P[i], q = P[i + 1]; if (p[kt] == null) { run = null; continue; }
      const cont = q && q[kt] === p[kt] && q[0] - p[0] < BAR_GAP && fxOf(q[0]) === fxOf(p[0]);
      if (!run) { run = { t0: p[0], t1: p[0], pts: [] }; runs.push(run); } run.pts.push(p); run.t1 = cont ? q[0] : p[0] + 0.04;
      if (!cont) { const fi = fxOf(run.t0); if (fi >= 0) { run.t0 = fx[fi].t0; run.t1 = fx[fi].t1; run.fx = true; } run = null; } }
    for (const r of runs) if (!r.fx && r.t1 - r.t0 < 0.1) r.pts.forEach(p => tiny.add(p));
    const real = runs.filter(r => r.fx || r.t1 - r.t0 >= 0.1), out = [];
    const gcB = fx.filter(f => f && (f.gcut || f.cut)).flatMap(f => [f.t0, f.t1]);
    const lmd = P.map((_, i) => { const w_ = []; for (let d = -2; d <= 2; d++) { const q = P[i + d]; if (q && q[1] != null) w_.push(q[1]); } w_.sort((x, y_) => x - y_); return w_.length ? w_[w_.length >> 1] : null; });
    const med = (v) => { const sv = v.slice().sort((x, y_) => x - y_); return sv[sv.length >> 1]; };
    const push = (t0, t1, v) => { for (const r of real) { if (r.t0 <= t0 && r.t1 > t0) t0 = r.t1; if (r.t0 > t0 && r.t0 < t1) t1 = r.t0; } if (t1 - t0 >= 0.06 && v.length >= 2) out.push({ t0, t1, c: Math.round(med(v) / 100) * 100 }); };
    let gr = null;
    const flush = () => { if (!gr) return; const g_ = gr; gr = null; if (g_.v.length < 3) return; const sv = g_.v.slice().sort((x, y_) => x - y_);
      if (sv[Math.floor(sv.length * 0.9)] - sv[Math.floor(sv.length * 0.1)] <= 250) { if (g_.t1 - g_.t0 >= 0.1) push(g_.t0, g_.t1, g_.v); return; }
      const s0 = med(g_.v.slice(0, 3)), s1 = med(g_.v.slice(-3));
      // (12/20 [78] 사용자 'D#4 음 부분은 블롭이 있어야 맞아') 앞뒤 높이 차이가 200 미만이면 예전엔 통째로 버림 — 양 끝 건너가는 점 두 개 때문에 폭이 넓어 보였을 뿐
      //   가운데 0.18초를 머문 음(D#4)도 사라졌음 → 버리지 않고 0.12초 이상 머문 조각만 막대로(13클립: 새 자리 20, 사라진 막대 0)
      let sw_ = 0; { let dir = 0, hi = g_.v[0], lo = hi; for (const v of g_.v) { hi = Math.max(hi, v); lo = Math.min(lo, v); if (dir >= 0 && hi - v >= 40) { if (dir > 0) sw_++; dir = -1; hi = lo = v; } else if (dir <= 0 && v - lo >= 40) { if (dir < 0) sw_++; dir = 1; hi = lo = v; } } }
      if (Math.abs(s1 - s0) < 200 && sw_ >= 3) return;   // (12/20 독립 검토) 크게 오르내리는 떨림(비브라토)은 예전처럼 쪼개지 않음
      const flat = Math.abs(s1 - s0) < 200, lo_ = flat ? -Infinity : Math.min(s0, s1) - 50, hi_ = flat ? Infinity : Math.max(s0, s1) + 50, minS = flat ? 0.12 : 0.06;
      let a = 0;   // 미끄러짐 안에서 머문 곳 찾기: 지금 조각 가운데 값에서 60센트 안에 머무는 동안 한 조각
      for (let k = 1; k <= g_.p.length; k++) { const seg = g_.p.slice(a, k).map(p => p[1]), m_ = med(seg);
        if (k === g_.p.length || Math.abs(g_.p[k][1] - m_) > 60) { const t0 = g_.p[a][0], t1 = g_.p[k - 1][0] + 0.04, sv2 = seg.slice().sort((x, y_) => x - y_);
          if (t1 - t0 >= minS - 1e-6 && seg.length >= 2 && sv2[sv2.length - 1] - sv2[0] <= 120 && m_ > lo_ && m_ < hi_) push(t0, t1, seg); a = k; } } };
    for (let vi = 0; vi < P.length; vi++) { const p = P[vi]; if ((p[kt] != null && !tiny.has(p)) || p[1] == null) { flush(); continue; }
      if (gr && (p[0] - gr.tl > 0.13 || gcB.some(x => x > gr.tl + 1e-6 && x <= p[0] + 1e-6))) flush();
      if (gr && gr.v.length >= 3 && lmd[vi] != null) { const gm = med(gr.v), l2 = lmd[vi + 2]; if (Math.abs(lmd[vi] - gm) > 150 && (l2 == null || Math.abs(l2 - gm) > 150)) flush(); }
      if (!gr) gr = { t0: p[0], t1: p[0], tl: p[0], v: [], p: [] }; gr.v.push(p[1]); gr.p.push(p); gr.tl = p[0]; gr.t1 = p[0] + 0.04; }
    flush();
    cv._gh = { key, list: out }; return out;
  }
  // (12/02 사용자 'D+C로 확정') 선 색은 모드와 상관없이 고정: 보정 후 = 앰버, 부른 음 = 청록(가는 쪽은 점선) · 라이트 모드(배경 연회색)는 격자·건반·막대만 바뀜
  const C_AFTER = "#ffaa00", C_RAW = "#29c9e6", C_RAW_LT = "#0090aa", C_FIX = "#f472b6", C_HALO = "#071016", C_RAW_SKY = "#6fd0ff", C_RAW_SKY_LT = "#38bdf8";
  let LT = false; const TC = (d, l) => (LT ? l : d);
  // (12/10 사용자 '올라오는 애니·그래프가 왼쪽으로 가는 게 버벅여(프레임이 적은 듯)') 폰 브라우저의 재생 시각은 띄엄띄엄(수십~백 ms마다) 바뀜 →
  //   그림용 시각만 화면 프레임마다 이어 그림(마지막 값 + 흐른 시간 × 재생 속도 추정) · 뒤로 살짝 가는 건 붙잡고 · 0.4초 넘게 어긋나면(이동·멈춤) 바로 맞춤
  const o_teacher = (st) => !!(st && st.teacher);
  // (12/11 사용자 '재생 화면 스크롤 버벅임 — 제안대로') 예전: 새 재생 시각이 올 때마다 그 값으로 다시 맞추고, 앞서 있으면 따라올 때까지 멈춤 → '멈췄다 가기'
  //   지금: 그림 시각은 흐른 시간 × 재생 속도로 늘 일정하게 앞으로 · 실제 재생 시각(마지막 값 + 그 뒤 흐른 시간)과의 차이는 속도를 0.5~1.5배 사이로만 바꿔 조금씩 따라잡음(뒤로 가거나 멈추지 않음)
  //   재생 속도는 1초 넘는 간격으로만 다시 잼(들쑥날쑥한 값에 흔들리지 않게) · 0.4초 넘게 어긋나면(이동·멈춤·끊김) 바로 맞춤
  function mkSmooth(paused) {
    let out = null, last = 0, rRaw = null, rAt = 0, aRaw = null, aAt = 0, rate = 1;
    return (raw) => { const now = performance.now();
      if (!isFinite(raw)) return raw;
      if (paused() || out == null) { out = raw; last = now; rRaw = aRaw = raw; rAt = aAt = now; return raw; }
      if (raw !== rRaw) { const ex = rRaw + Math.min(0.35, (now - rAt) / 1000) * rate;
        if (Math.abs(raw - ex) > 0.25) { out = raw; last = now; rRaw = aRaw = raw; rAt = aAt = now; return out; }   // (12/11 코덱스 [27] P1) 재생 중 짧게 앞뒤로 옮김·구간 반복 = 바로 맞춤
        rRaw = raw; rAt = now;
        if (now - aAt > 1000) { const e = (raw - aRaw) / ((now - aAt) / 1000); if (e > 0.2 && e < 2.5) rate += (e - rate) * 0.5; aRaw = raw; aAt = now; } }
      const est = rRaw + Math.min(0.35, (now - rAt) / 1000) * rate, dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
      const base = out + dt * rate, err = est - base;
      if (Math.abs(err) > 0.4) { out = est; aRaw = rRaw; aAt = rAt; return out; }
      const lim = dt * rate * 0.5; out = base + Math.max(-lim, Math.min(lim, err * Math.min(1, dt * 4)));
      return out; };
  }
  // (12/10) 가사 글자 차오름: 낱말 [a, b] 안의 음 시작(소리 끊긴 뒤 다시 남 · 정음이 반음 이상 바뀜)을 글자 경계로 — 음마다 한 글자씩이라 '미리 갔다 멈춤' 없음
  function lyrOnsets(cv) {
    // (12/11 코덱스 [22] P2) 글자 시각 = 실제로 부른 대로: 선생님이 고친 정음(cv._orig에 원래 값)이 아니라 원래 정음으로 셈 → 보정해도 가사 시각은 그대로(캐시도 안전)
    const P = Array.isArray(cv.pts) ? cv.pts : []; const nk_ = P.length + "|" + (P.length ? +P[0][0] + "|" + +P[P.length - 1][0] : ""); if (cv._lyOn && cv._lyOnN === nk_) return cv._lyOn;
    const ti = cv.target ? 2 + (cv.levels || []).length : -1, O = cv._orig || {}, out = []; let pt = -1, pg = null; cv._lyB = null; cv._lyX = null; cv._lyE = null; cv._sE = undefined; cv._lyRev = (cv._lyRev || 0) + 1; cv._lyOnN = nk_;
    for (let i = 0; i < P.length; i++) { const p = P[i], tt = +p[0]; if (!isFinite(tt)) continue; const v_ = ti >= 0 ? (i in O ? O[i] : p[ti]) : null, tg = v_ != null ? +v_ : null;
      if (pt < 0 || tt - pt > 0.1 || (tg != null && pg != null && Math.abs(tg - pg) >= 50)) out.push(tt); pt = tt; if (tg != null) pg = tg; }
    return (cv._lyOn = out);
  }
  // 음 시작마다 보컬 크기 움푹 깊이(자음·숨으로 소리가 잠깐 줄어드는 곳 = 새 글자) — 깊은 것 n−1개가 뚜렷하면 그 자리, 아니면 null
  function dipPick(cv, on, n, part) {   // part = 모자라도 찾은 움푹 자리를 돌려줌(늘린 끝 낱말 전용)
    const EV = envCv(cv); if (!EV) return null; const E = EV.e, f = (x) => Math.max(0, Math.min(E.length - 1, Math.round(x / EV.hop))), mx = (u, v) => { let m = 0; for (let q = f(u); q <= f(v); q++) m = Math.max(m, E[q]); return m; };
    const sc = on.map(o => { let mn = 1; for (let q = f(o - 0.08); q <= f(o + 0.04); q++) mn = Math.min(mn, E[q]); const ref = Math.min(mx(o - 0.3, o - 0.08), mx(o + 0.04, o + 0.3)); return { o, d: ref > 0.05 ? 1 - mn / ref : 0 }; });
    // (12/11 [36] 실측) 깊은 순으로 고르면 끝음 꾸밈의 숨 골짜기·다음 글자 바로 앞 끊김이 먼저 뽑혀 글자가 찌그러짐 → 시간 순으로 · 글자 길이 0.15초 넘게만
    const P = Array.isArray(cv.pts) ? cv.pts : [], kt = tgCol(cv), sung = (o) => { if (!kt) return true; let lo = 0, hi = P.length; while (lo < hi) { const m = (lo + hi) >> 1; if (+P[m][0] < o - 0.02) lo = m + 1; else hi = m; } for (let i = lo; i < P.length && +P[i][0] <= o + 0.1; i++) if (P[i][kt] != null) return true; return false; };   // (12/11 [37]) 정음(노래) 있는 자리만 — 긴 음 끝 뒤 숨·잡음 제외
    const quiet = (o) => { let lo = 0, hi = P.length; while (lo < hi) { const m = (lo + hi) >> 1; if (+P[m][0] < o - 0.25) lo = m + 1; else hi = m; } for (let i = lo; i < P.length && +P[i][0] < o - 0.02; i++) if (P[i][1] != null || P[i][2] != null) return false; return true; };   // (12/11 [38]) 0.25초 넘게 무음 뒤 새로 시작하는 소리(긴 음 끝난 뒤 앞소리·말소리)는 끝 낱말 글자로 안 씀
    const a = on.a, b = on.b, out = []; let last = a; for (const x of sc) { if (out.length >= n - 1) break; if (x.d >= 0.35 && x.o - last >= 0.15 && b - x.o >= 0.15 && sung(x.o) && !quiet(x.o)) { out.push(x.o); last = x.o; } }
    return out.length === n - 1 || (part && out.length) ? out : null;
  }
  function charBounds(cv, a, b, n) {   // 글자 경계 시각 [a, …, b] (n+1개) — 아래 가사창 차오름과 블록 위 글자가 같이 씀
    if (n <= 1 || b <= a) { const bd = [a]; for (let i = 1; i < n; i++) bd.push(a + (b - a) * i / n); bd.push(b); return bd; }
    const key = a + "|" + b + "|" + n, C = cv._lyB || (cv._lyB = new Map()); let bd = C.get(key);
    if (!bd) { const on = lyrOnsets(cv).filter(o => o > a + 0.06 && o < b - 0.04); bd = [a]; let lo = a;
      if (on.length === n - 1) { C.set(key, bd = [a, ...on, b]); return bd; }   // (12/11) 낱말 안 음 시작이 글자 수 − 1개와 딱 맞으면 음마다 한 글자(고르게 나눈 자리에 끌려 한 음을 건너뛰지 않게)
      for (let i = 1; i < n; i++) { const u = a + (b - a) * i / n, slot = (b - a) / n; let best = null;
        for (const o of on) if (o > lo + 0.04 && Math.abs(o - u) < slot * 0.75 && (best == null || Math.abs(o - u) < Math.abs(best - u))) best = o;
        const mg = Math.min(0.02, (b - a) / n); lo = Math.min(best != null ? best : Math.max(lo + mg, u), b - (n - i) * mg); bd.push(lo); }   // (12/11 코덱스 [22] P1) 남은 글자가 낱말 끝 안에 들어가게(경계 순서 역전 없음)
      bd.push(b); C.set(key, bd); }
    return bd;
  }
  function charProg(cv, a, b, n, t, b0, sy) {   // sy = 엔진이 준 글자 시각 경계(있으면 그대로)   // 0 … n (몇 글자째까지 찼나) · b0 = 끝 낱말을 늘리기 전 끝(있으면)
    if (n <= 1 || b <= a) return Math.max(0, Math.min(n, (t - a) / Math.max(0.08, b - a) * n));
    const bd = sy || (b0 != null ? charBoundsX(cv, a, b0, b, n) : charBounds(cv, a, b, n));
    if (t <= a) return 0; if (t >= b) return n;
    let i = 0; while (i < n - 1 && t >= bd[i + 1]) i++;
    return i + Math.min(1, (t - bd[i]) / Math.max(0.04, bd[i + 1] - bd[i]));
  }
  function draw(el, cv, t, lv, st) {   // 그릴 때만 1옥타브 도약·급꺾임 숨긴 사본으로 바꿔 끼웠다가 바로 원본으로(원본 자료는 그대로)
    const raw = cv && cv.pts, D = raw ? leapView(cv) : raw; if (D === raw) return draw0(el, cv, t, lv, st);
    cv.pts = D; try { return draw0(el, cv, t, lv, st); } finally { cv.pts = raw; } }
  function draw0(el, cv, t, lv, st) {
    // (12/11 사용자 '노래 시작 1초 전으로 누르면 블롭·그래프·가사가 오른쪽에서 스크롤해 도착한 것처럼 짧은 애니') 0.42초 동안 1.2초 앞 시각에서 미끄러져 옴(시간 글자는 실제 시각 그대로)
    if (st && st.slide) { const k_ = (performance.now() - st.slide.at) / 420; if (k_ >= 1 || st.dragging) st.slide = null; else t = Math.max(0, t - 1.2 * Math.pow(1 - k_, 3)); }
    LT = !!(st && st.light);
    if (!el || !el.getContext || !cv) return;
    const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
    const r = Math.min(2, G.devicePixelRatio || 1); if (el.width !== Math.round(w * r) || el.height !== Math.round(h * r)) { el.width = Math.round(w * r); el.height = Math.round(h * r); }   // 높이만 바뀌어도 다시 맞춤(옛 그림이 늘어나 터치 위치가 위로 어긋나던 버그)
    const g = el.getContext("2d"); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h);
    /* (12/31 사용자 '고친 양 다시 상단에 보여주자') 보정(고급) 모드에서도 맨 위 고친 양 줄 */ const full = !!(st && st.full), W8 = full ? (st.win || 6) / (st.xz || 1) : WIN, k = col(cv, lv), lane = k && h > 110 && !(st && st.noLane) ? (full ? 40 : LANE) : 0, WB = waveBand(h - lane, full, st, cv), H = h - lane - WB, T = lane, _ln = st ? (st._lane = lane) : 0, kt = tgCol(cv);   // WB = 맨 아래 파형 띠(음정 칸과 따로)   // (10/30 15:39 사용자) 고친 양 = 그래프 위
    if (cv._orig || cv._kShift) { try { syncCorr(cv); } catch {} }
    let [lo, hi] = range(cv);
    if (full && st && st.yAn) { const k_ = Math.min(1, (performance.now() - st.yAn.t) / 280), e_ = 1 - (1 - k_) ** 3; st[st.yAn.k] = st.yAn.a + (st.yAn.b - st.yAn.a) * e_; if (k_ >= 1) st.yAn = null; }   // (11/18 17:47) 고른 음으로 옮길 때 애니
    if (full && (st.yz || 1) > 1) {   // 전체화면 핀치 확대: 배율은 손가락으로만 바뀜. 가운데는 지금 음을 부드럽게 따라가고, 손으로 위아래로 밀면 그 자리에 머묾
      const half = (hi - lo) / 2 / st.yz, now = Date.now();
      if ((!st.panAt || now - st.panAt > 4000) && !st.sel && !st.dragging && !st.msel) {   // (11/06 21:48 사용자 '음표를 위아래로 옮길 때 화면이 엉뚱하게 움직임') 음을 고르거나 옮기는 중엔 따라가지 않음 · 재생 중엔 지금 부르는 음(노란선 근처)을 화면 가운데로 따라감 — 화면 밖 음도 들어오게
        const v = []; for (const p of cv.pts || []) { if (p[0] < t - 0.6) continue; if (p[0] > t + 1.2) break; v.push(p[1]); }
        let c = null; if (v.length) { v.sort((a, b) => a - b); c = v[Math.floor(v.length / 2)]; } else { const f = fitAt(cv, t, 0); if (f) c = f[2]; }
        // (12/10 사용자 '재생할 때 그리드가 울렁거림') 예전엔 매 순간 지금 음 가운데로 15%씩 따라가 음이 바뀔 때마다 화면 전체가 출렁였음 →
        //  지금 음이 화면 가운데 45% 띠 안이면 그대로 두고, 벗어날 때만 그 음으로 한 번 부드럽게 옮김(옮긴 뒤엔 다시 멈춤)
        if (c != null) { if (st.yc == null) st.yc = c; else if (Math.abs(c - st.yc) > half * 0.45) st.ycT = c;
          if (st.ycT != null) { st.yc += (st.ycT - st.yc) * 0.12; if (Math.abs(st.ycT - st.yc) < 3) { st.yc = st.ycT; st.ycT = null; } } } }
      vClamp(st, st.backV || cv); const c = st.yc ?? (lo + hi) / 2; lo = c - half; hi = c + half;
    } else if (full && st.yo) { vClamp(st, cv); lo += st.yo; hi += st.yo; }   // (11/02 19:48 사용자) 확대 안 해도 위아래로 밀어 보기
    if (full && st && (st.yz || 1) < 1) { const ex = (hi - lo) * (1 / st.yz - 1) / 2; lo -= ex; hi += ex; }   // (12/11 사용자 '상하 줌 한계 더 축소' · 코덱스 P1·P2) 오므리면 위아래 원래의 0.6배까지 — 그래프 높이와 상관없이, 가사 자리 계산 전에
    if (full && st.focusC != null) {   // 고치기 창이 뜨며 그래프가 줄어들 때 고른 막대가 화면 안(위아래 20% 안쪽)에 오게 한 번 옮김
      const fc = st.focusC, m = (hi - lo) * 0.2; st.focusC = null;
      const mn = st.focusMin; st.focusMin = false;
      if ((st.v4 && !mn) || fc < lo + m || fc > hi - m) { const sh = mn ? (fc < lo + m ? fc - (lo + m) : fc - (hi - m)) : st.v4 ? fc - (lo + (hi - lo) * 0.42) : fc - (lo + hi) / 2;   /* (11/18 17:32 사용자) V4: 고른 음은 그래프 아래쪽(바로 밑에 고치기 상자) */ /* 끄는 중(mn)엔 화면 안쪽으로 들어올 만큼만 살짝 */ if ((st.yz || 1) > 1) { const a_ = st.yc ?? (lo + hi) / 2; st.yAn = { k: "yc", a: a_, b: a_ + sh, t: performance.now() }; st.panAt = Date.now(); } else { const a_ = st.yo || 0; st.yAn = { k: "yo", a: a_, b: a_ + sh, t: performance.now() }; } }   /* (11/18 17:47 사용자) 순간이동 대신 0.28초 부드럽게(아래 st.yAn) */
    }
    if (st && st.zoom && !full) {   // 확대: 화면 안(지금 앞뒤 8초) 음이 모두 들어오게 — 기본 ±4반음, 크게 도약하면 그만큼 넓힘(10/30 13:28 사용자)
      const f = fitAt(cv, t, k);
      if (f) { const tl = Math.min(f[0] - 150, f[2] - ZOOM_HALF), th = Math.max(f[1] + 150, f[2] + ZOOM_HALF);
        // 넓힐 땐 빠르게(도약음이 화면 밖으로 안 나가게), 좁힐 땐 천천히(10/30 13:40 사용자)
        if (st.lo == null) { st.lo = tl; st.hi = th; } else { st.lo += (tl - st.lo) * (tl < st.lo ? 0.45 : 0.06); st.hi += (th - st.hi) * (th > st.hi ? 0.45 : 0.06); } }
      if (st.lo != null) { lo = st.lo; hi = st.hi; }
    }
    // (10/31 07:57 사용자) 주석 칸이 음정선을 가리지 않게: 주석이 있으면 아래쪽은 칸 자리로 비워 두고 음정선은 그 위에만 그림
    const popM = !!st && !st.advOn;   // (11/07 10:48 사용자) 작은 그래프도   // (11/07) 전체화면 기본·수강생도 말풍선 방식 → 아래 주석 칸 없음
    const hasN = !popM && full && !!(st && typeof st.notes === "function" && (st.notes() || []).length) && H > 200 && !(st && st.notesHidden);   // (11/03 16:55 사용자 시안 승인) 강사 화면 보정본 = 주석 숨김   // 작은 화면은 덮개(전체화면으로 보기) 아래라 그대로
    const RB0 = hasN ? noteBand(st, full) : 0; let RB = RB0;
    if (full && st) { if (st.rbS == null || Math.abs(st.rbS - RB0) < 0.6) st.rbS = RB0; else st.rbS += (RB0 - st.rbS) * 0.22; RB = Math.round(st.rbS); }   // (11/07 09:31 사용자 영상) 🎛 고급을 켜면 주석 칸이 없어지며 음정선이 툭 내려갔음 → 0.3초 동안 부드럽게 옮겨 가 보던 음을 눈으로 따라갈 수 있게
    const HP = H - RB;
    const L = full ? 36 : 30, y = (c) => T + HP - 6 - (c - lo) / (hi - lo) * (HP - 12);
    // (12/10 사용자 '아래 가사 상자만큼 그래프 아래쪽은 못 쓴다고 보고 그만큼 위에') 가사 상자가 있으면 음 간격은 그대로 두고 상자 높이의 절반만큼 위로 올려 그림(가운데 = 상자 위 남은 칸의 가운데)
    if (full && cv.lyr && Array.isArray(cv.lyr.lines) && cv.lyr.lines.length && !(st && st.lyrOff) && HP > 160) {
      const K_ = ((lyrFontOk(cv) || { k: 1 }).k) * 1.2, f1 = Math.max(15, Math.min(19, (w - L) / 22)) * K_, LB = f1 + Math.round(f1 * 0.72) + 28, sh = (LB / 2) / (HP - 12) * (hi - lo); lo -= sh; hi -= sh; }
    // (12/11 사용자 '기본 화면은 상하가 조금 축소 · 다음 피드백 상자가 나올 걸 감안해 그래프가 미리 조금씩 움직이게')
    //  확대 안 한 전체화면: 위아래 6%씩 여유 · 피드백 상자(그래프 맨 위 고정)가 지금 떠 있거나 1.2초 안에 뜰 때, 보이는 음정선 꼭대기가 상자 아래로 오도록 위쪽을 천천히 넓힘
    // (12/11 사용자 '피드백이 켜 있을 땐 그래프 스크롤이 미리 좀 내려와 있게') 피드백을 켜 두면(번호가 있으면) 상자가 아직 안 떠도 상자 하나 높이만큼 위를 늘 비워 둠 · 확대 중에도(화면을 그만큼 위로 밀어 음정선이 상자 아래로)
    let S0 = hi - lo;   // 글자 자리 잡기의 기준 세로 배율 — 피드백 상자 여백이 바뀌어도 그대로
    if (full && st && HP > 200) {
      const zm = (st.yz || 1) > 1; if (!zm) { const cmp = (hi - lo) * 0.06; lo -= cmp; hi += cmp; S0 = hi - lo; }
      const ns = !st.notesHidden && (popM || st.advNotes) && typeof st.notes === "function" ? (st.notes() || []) : [];
      const pinK = st.popPin && st.popPin.k, on = ns.length > 0, nS = Math.max(on ? 1 : 0, Math.min(2, ns.filter(n => popWin(n, t, POP_LEAD_FS) || popWin(n, t + 1.2, POP_LEAD_FS)).length + (pinK ? 1 : 0))), shown = st._popEdge ? Object.keys(st._popEdge).length : 0;   // (12/11 코덱스 P2) 번호 눌러 고정한 말풍선도 · 곧 들어올 둘째 상자 높이도 미리
      const RES = nS > 0 ? (st._popTop != null && st.map ? st._popTop - st.map.T : 0) + Math.max(0, Math.min(2, nS) - shown) * (popM && o_teacher(st) ? 118 : 96) + 10 : 0;
      let add = 0;
      if (RES > 0) { let mx = -1e9; const a_ = t - W8 * HEAD, b_ = t + W8 * (1 - HEAD);
        for (const p of cv.pts || []) { if (p[0] < a_) continue; if (p[0] > b_) break; for (let j = 1; j < p.length; j++) { const v = p[j]; if (typeof v === "number" && isFinite(v) && v > mx) mx = v; } }
        const f = (HP - 6 - RES) / (HP - 12); if (mx > -1e9 && f > 0.3) add = zm ? Math.max(0, (mx - lo) - (hi - lo) * f) : Math.max(0, lo + (mx - lo) / f - hi); }
      const hand = zm && (st.dragging || (st.panAt && Date.now() - st.panAt < 4000));   // (12/11 코덱스 [27] P1) 확대 중 손으로 위아래 미는 동안·직후엔 여백을 그대로 둠(손 이동과 싸우지 않게)
      if (!hand) { st.resS = st.resS == null ? add : st.resS + (add - st.resS) * 0.06; if (Math.abs(st.resS - add) < 1) st.resS = add; } else if (st.resS == null) st.resS = 0;
      if (zm) { lo += st.resS; hi += st.resS; } else hi += st.resS; }   // 확대 중 = 배율 그대로 화면만 위로 밂 · 기본 = 위쪽을 넓힘
    // (12/10 사용자 '가사창과 이 버튼도 겹치네') 가사 상자 윗변 — 아래쪽 단추(◀ 앞 음·지금 음, ✂, '5초 두 번 톡')는 이보다 위에
    const lyrTop = full && cv.lyr && Array.isArray(cv.lyr.lines) && cv.lyr.lines.length && !(st && st.lyrOff) ? (() => { const HW_ = lyrFontOk(cv), fs_ = Math.max(15, Math.min(19, (w - L) / 22)) * (HW_ ? HW_.k : 1) * 1.2; return T + HP - (fs_ + Math.round(fs_ * 0.72) + 22 - (HW_ ? 4 : 0)) - 6; })() : null;
    // (12/11 사용자 '이 버튼들 중첩되지 않게 배치') 아래에서부터 차례로: 가사 상자 → '방금 고친 곳 듣기'(가사 상자 바로 위) → ◀앞 음·지금 음 → ✂ · 5초 안내
    let floorY = lyrTop;
    { const box = full && st && el.closest ? el.closest(".tfCvBox") : null, pvE = box ? box.querySelector(".tfAdvPv") : null;
      if (pvE) { const off = Math.max(0, box.clientHeight - (el.offsetTop + h)), bt = lyrTop != null ? Math.round(h - lyrTop + 8 + off) : 58;
        if (pvE._bt !== bt) { pvE._bt = bt; pvE.style.bottom = bt + "px"; }
        const ph = pvE.hidden || pvE.classList.contains("gone") ? 0 : (pvE._ph || (pvE._ph = pvE.offsetHeight));   /* (12/11 코덱스 P2) 사라진 뒤엔 자리 안 잡음 · 높이는 내용 바뀔 때만 잼 */ if (ph) floorY = Math.min(floorY == null ? h : floorY, h + off - bt - ph - 4); } }
    { const box = full && st && el.closest ? el.closest(".tfCvBox") : null, ffE = box ? box.querySelector(".tfFirstF") : null;   // (12/11 사용자 그림) 공유 화면 '⏮ 처음' = 그래프 왼쪽 아래(가사 상자 바로 위)
      if (ffE) { const off = Math.max(0, box.clientHeight - (el.offsetTop + h)), bt = (floorY != null ? Math.round(h - floorY + 8) : 14) + off; const fp = st._ffAt; if (fp) { const fw = ffE.offsetWidth || 70, fh = ffE.offsetHeight || 40, lx = Math.round(el.offsetLeft + fp.x - fw / 2), ty = st.teacher ? Math.round(el.offsetTop + Math.min(T + HP * 0.35, fp.y - 40) - fh / 2) : Math.round(el.offsetTop + fp.y - 14 - fh);   /* (12/11 사용자 그림 '강사 화면 처음 = 정지 때만 · D4쯤(그래프 50% 높이 — 사용자 '좀만 더 위로')') */ if (ty < el.offsetTop + T + 4) { fp.no = 1; }   /* (12/11 코덱스 P2) 낮은 화면에서 위로 잘리면 예전 자리(왼쪽 아래) */ if (!fp.no && (ffE._lx !== lx || ffE._ty !== ty)) { ffE._lx = lx; ffE._ty = ty; ffE._bt = null; ffE.style.left = lx + "px"; ffE.style.top = ty + "px"; ffE.style.bottom = "auto"; } }
        if ((!fp || fp.no) && ffE._bt !== bt) { ffE._bt = bt; ffE._lx = ffE._ty = null; ffE.style.left = ""; ffE.style.top = ""; ffE.style.bottom = bt + "px"; }
        const pz = !st.isPaused || st.isPaused(), fa = pz && st._pzAt ? Math.min(1, (performance.now() - st._pzAt) / 400) : 0, op = (fa * (LT ? 0.6 : 0.2)).toFixed(3);   // (12/11 사용자 '정지했을 때만 · 5초 두 번 톡 안내와 같은 반투명 모양')
        if (ffE._op !== op) { ffE._op = op; ffE.style.opacity = op; ffE.style.pointerEvents = fa > 0.5 ? "auto" : "none"; ffE.disabled = !(fa > 0.5);   /* (12/11 코덱스 P2) 안 보일 땐 키보드로도 안 눌림 */ ffE.classList.toggle("lt", LT); } } }
    if (st) st._lyrTop = floorY;
    const CHIP_H = full && st && st.ghostOn ? 46 : 0;   // 앞 음·지금 음 단추 줄 높이 — ✂·5초 안내는 그 위로
    const abvL = (yy, hh) => floorY == null ? yy : Math.max(T + 4, Math.min(yy, floorY - hh - 8));   // (12/11 코덱스 P2) 낮은 화면에서도 그래프 윗변 위로는 안 넘어감
    const t0 = t - W8 * HEAD, xs0 = (tt) => L + (tt - t0) / W8 * (w - L), sc = cv.scale;
    // (11/18 18:20) 으뜸음 = 서버 키의 tonic(scale은 정렬돼 있어 sc[0]은 으뜸음이 아니었음 — G장조인데 C가 진하게 보이던 것) · 단조면 이끔음(으뜸음 반음 아래, 화성단음계)도 반쯤 강조
    const tnc = cv.key && Number.isFinite(+cv.key.tonic) ? ((+cv.key.tonic % 12) + 12) % 12 : (sc ? sc[0] : 0), lead = cv.key && cv.key.mode === "minor" ? (tnc + 11) % 12 : -1;
    // (11/09 11:18 사용자 '보컬은 한 음씩이라 뒤 음을 당기면 앞 음도 밀려야') 타이밍 고침(아직 완성본 전)이 있으면 그래프 전체를 서버와 같은 시간표로 미리 옮겨 그림
    //   → 당긴 음 앞의 음은 그만큼 짧아져(눌려) 보이고, 늘린 음 뒤의 음은 밀려 보임. 원래 자리 점선·새 자리 하늘색 막대는 원래 좌표(xs0)
    let xs = xs0; if (cv._tedits && cv._tedits.length) { const key = cv._tedits.map(e => `${e.t0},${e.t1},${e.nt0},${e.nt1}`).join(";");
      if (cv._twK !== key) { cv._twK = key; const P = cv.pts || [], dur = P.length ? +P[P.length - 1][0] + 2 : 600; cv._twM = tmapOf(cv._tedits, dur); }
      const M = cv._twM; if (M && M.length > 2) xs = (tt) => xs0(mapT(tt, M)); }
    else if (cv._tmv && k) xs = (tt) => xs0(mapT(tt, cv._tmv));   // 화음 보기(수강생·공유): 완성본에서 옮겨진 화음 자리
    g.font = (full ? "12px" : "10px") + " system-ui, sans-serif"; g.textBaseline = "middle";
    let lastY = -99;
    for (let m = Math.floor(hi / 100); m >= Math.ceil(lo / 100); m--) {
      const pc = ((m % 12) + 12) % 12, ins = !sc || sc.includes(pc), yy = Math.round(y(m * 100)) + 0.5;
      if (ins && sc) { g.fillStyle = TC("rgba(156,195,255,.06)", "rgba(40,70,120,.05)"); g.fillRect(L, yy - 4, w - L, 8); }
      if (full && st && (st.advOn || st.gridBg) && sc && ins) { const ya = y(m * 100 + 50), yb = y(m * 100 - 50); g.fillStyle = pc === tnc ? TC("rgba(255,255,255,.1)", "rgba(255,255,255,.7)") : TC("rgba(255,255,255,.05)", "rgba(255,255,255,.4)"); g.fillRect(L, ya + 0.5, w - L, Math.max(1, yb - ya - 1)); }
      if (full && st && (st.advOn || st.gridBg) && sc && !ins) { const ya = y(m * 100 + 50), yb = y(m * 100 - 50); g.fillStyle = pc === lead ? TC("rgba(0,0,0,.1)", "rgba(0,0,0,.02)") : TC("rgba(0,0,0,.3)", "rgba(0,0,0,.06)"); g.fillRect(L, ya + 0.5, w - L, Math.max(1, yb - ya - 1)); }   // (11/18 18:02 사용자) 키를 알면 음계 밖 줄은 더 어둡게   // (11/06) 보정 모드 음계 격자: 음계 음 = 줄 전체 띠(으뜸음은 진하게), 음계 밖 = 어두운 칸
      if (full && st && (st.advOn || st.gridBg) && sc) { if (ins) { g.fillStyle = pc === tnc ? TC("rgba(255,255,255,.42)", "rgba(30,40,55,.38)") : TC("rgba(255,255,255,.24)", "rgba(30,40,55,.2)"); g.fillRect(L, yy - (pc === tnc ? 0.75 : 0.5), w - L, pc === tnc ? 2 : 1.5); } else { g.fillStyle = pc === lead ? TC("rgba(255,255,255,.12)", "rgba(30,40,55,.12)") : TC("#1e232b", "#b9bdc4"); g.fillRect(L, yy, w - L, 1); } }   // (11/18 18:08 사용자 시안 '중간 정도만 밝게') 칸 가운데 = 정음 선
      else { g.fillStyle = ins ? TC("#2c3440", "#abb0b8") : TC("#1b1f26", "#babfc6"); g.fillRect(L, yy, w - L, 1); }
      if (yy > T + HP) continue;
      if (full && (HP - 12) / ((hi - lo) / 100) > 60) { g.fillStyle = TC("#171b21", "#c0c4cb"); for (const q of [25, 50, 75]) g.fillRect(L, Math.round(y(m * 100 - q)) + 0.5, w - L, 1); }   // 크게 확대하면 ¼반음 눈금
      if (full) continue;   // 전체화면은 아래에서 건반으로
      if (ins && yy - lastY >= 12) { g.fillStyle = sc && pc === tnc ? TC("#9cc3ff", "#2b5fb3") : TC("#6b7480", "#6b7280"); g.fillText(NAMES[pc] + (Math.floor(m / 12) - 1), 2, yy); lastY = yy; }   // 가까운 이름은 건너뜀
    }
    if (full) {   // (11/02 15:48 사용자) 왼쪽 음 이름 = 건반(누르는 동안 소리)
      const semi = (HP - 12) / ((hi - lo) / 100), KW = L - 3, fs = Math.max(8, Math.min(11, semi * 0.7));
      g.save(); g.beginPath(); g.rect(0, T, L, HP); g.clip(); g.font = fs + "px system-ui, sans-serif"; g.textBaseline = "middle";
      for (let m = Math.ceil(hi / 100) + 1; m >= Math.floor(lo / 100) - 1; m--) {
        const pc = ((m % 12) + 12) % 12, blk = [1, 3, 6, 8, 10].includes(pc), y0 = y(m * 100 + 50), y1 = y(m * 100 - 50), down = st && st.kbDown === m;
        const dia = !!sc && sc.includes(pc), out_ = !!sc && !dia && pc !== lead;   // 단조 이끔음은 흐리게 하지 않음(반쯤)   // (11/18 18:02 사용자 '곡의 키가 인식됐으면 다이어토닉 음을 알아보기 쉽게') (18:49 '파란색이라 안 보임' → 흰색·민트 띠, 으뜸음 주황) 음계 음 = 밝게 + 오른쪽 파란 띠 · 음계 밖 = 흐리게
        g.fillStyle = down ? "#ff9f5a" : blk ? (dia ? TC("#7a8494", "#5b6472") : TC("#16191e", "#2f343c")) : (out_ ? TC("#4b5059", "#aaafb7") : TC("#ffffff", "#f6f7f9")); g.fillRect(0, y0, blk ? KW * 0.62 : KW, Math.max(1, y1 - y0 - 0.6));
        if (dia && !down) { g.fillStyle = pc === tnc ? "#ff9f5a" : "#7fe3c0"; g.fillRect(KW - 4, y0 + 1, 4, Math.max(1, y1 - y0 - 2.6)); }
        if ((semi >= 9 && (!blk || semi >= 16)) || pc === 0) { g.font = (dia ? "bold " : "") + fs + "px system-ui, sans-serif"; g.fillStyle = down ? "#111" : blk ? (dia ? "#ffffff" : "#5d646e") : (sc && pc === tnc ? "#c2410c" : out_ ? "#8a909a" : "#111418"); g.fillText(NAMES[pc] + (Math.floor(m / 12) - 1), 3, (y0 + y1) / 2); }
      }
      g.restore();
      if (st) { st.kb = { L, inv: (Y) => lo + (T + HP - 6 - Y) / (HP - 12) * (hi - lo) }; }
    }
    if (st) st.map = { L, W8, t0, w, T, H };
    const vis = []; for (const p of cv.pts || []) { if (p[0] < t0 - 0.3) continue; if (p[0] > t0 + W8 + 0.3) break; vis.push(p); }
    if (RB) { g.fillStyle = TC("#0c0e12", "#bdc1c8"); g.fillRect(L, T + HP, w - L, RB); g.fillStyle = TC("#232a34", "#abb0b8"); g.fillRect(L, T + HP, w - L, 1); }   // 주석 칸 자리(음정선 아래)
    g.save(); g.beginPath(); g.rect(L, T, w - L, HP); g.clip();
    if (full && st && (st.advOn || st.beatsOn || st.gridBg) && cv.beats && cv.beats.t) {   // (12/10) 공유 화면(beatsOn)도 마디·박 세로줄   // (11/09 사용자) 박자 세로줄은 늘 켜짐(맞춤만 스위치)
       // (11/06) 🥁 반주 박자 격자: 박 = 옅은 세로줄, 마디 첫 박(추정) = 조금 진하게 + 마디 번호
      const B = cv.beats.t, dn = cv.beats.down || 0; g.font = "10px system-ui, sans-serif"; g.textBaseline = "top";
      const PS = cv.beats.pos && cv.beats.pos.length === B.length ? cv.beats.pos : null;   // (11/12 14:14 사용자 '마디 첫 박이 3박에') 서버가 음악 분석으로 찾은 박마다 마디 안 위치(0=첫 박) — 템포가 흔들리거나 3박자여도 맞게
      if (PS && !cv._barNo) { let n = 0; cv._barNo = PS.map(p => (p === 0 ? ++n : 0)); }
      for (let i = 0; i < B.length; i++) { if (B[i] < t0 - 0.1) continue; if (B[i] > t0 + W8 + 0.1) break; const X = Math.round(xs0(B[i])) + 0.5, bar = PS ? PS[i] === 0 : (i - dn) % 4 === 0;   // (11/09 19:52 사용자 '음 길이를 늘리면 왜 눈금도 같이 이동') 박자 눈금은 곡의 박이라 고정(원래 좌표)
        g.fillStyle = bar ? TC("rgba(255,207,153,.32)", "rgba(130,78,18,.55)") : TC("rgba(255,207,153,.12)", "rgba(130,78,18,.22)"); g.fillRect(X, T, 1, HP);   // (12/06 사용자 '라이트 모드에선 마디 세로선이 잘 안 보여') 밝은 배경엔 진한 갈색
        if (bar && (PS || i >= dn)) { g.fillStyle = TC("rgba(255,207,153,.6)", "rgba(110,62,10,.85)"); g.fillText(String(PS ? cv._barNo[i] : Math.floor((i - dn) / 4) + 1), X + 3, T + 3); } } }
    if (full && kt) {   // 정음(목표음) = 초록 막대: 보정이 맞추려는 바로 그 음
      const bh = Math.max(6, (HP - 12) / ((hi - lo) / 100) * 0.55), bars = []; let run = null;
      const fxOf = (tt) => (cv._fixes || []).findIndex(x => tt >= x.t0 - 1e-6 && tt < x.t1 - 1e-6);   // 나눈·고친 구간 경계에서 막대도 끊음
      // 1) 막대 조각 모으기 → 2) 아주 짧은 조각(0.1초 미만, 선생님이 안 고친 것)은 막대로 안 그리고 옆 회색 막대에 합침(11/03 15:52 사용자: 가는 막대 하나가 따로 보임)
      const runs = [];
      const AMB_ = ambOf(cv), VS_ = AMB_.length ? vis.map(p => (p[kt] == null && p[kt + 1] != null && AMB_.some(r => p[0] >= r[0] - 0.01 && p[0] <= r[1] + 0.01) ? Object.assign(p.slice(), { [kt]: p[kt + 1] }) : p)) : vis;   // 구분이 어려운 음도 막대로(톡 하면 직접 고칠 수 있음)
      for (let i = 0; i < VS_.length; i++) { const p = VS_[i], q = VS_[i + 1]; if (p[kt] == null) { run = null; continue; }
        // (11/03 15:21 사용자) 한 음인데 가운데서 소리 높이를 못 잡은 짧은 틈(숨·자음·작아진 소리)에서 막대가 끊김 → 같은 정음이고 사이에 다른 점이 없으면 0.5초까지 한 막대(서버 BRIDGE_S와 같음)
        const cont = q && q[kt] === p[kt] && q[0] - p[0] < BAR_GAP && fxOf(q[0]) === fxOf(p[0]), x0 = xs(p[0]), x1 = cont ? xs(q[0]) : x0 + 2;
        if (!run) { run = { x0, x1, t0: p[0], t1: p[0], c: p[kt], y: y(p[kt]), h: bh, seg: [] }; runs.push(run); }
        run.seg.push([p, x0, x1]); run.x1 = x1; run.t1 = cont ? q[0] : p[0] + 0.04;
        if (!cont) { const fi = fxOf(run.t0); if (fi >= 0) { run.t0 = cv._fixes[fi].t0; run.t1 = cv._fixes[fi].t1; run.fx = true; } run = null; } }
      const tiny = new Set();
      // (12/11 사용자 시안 A) 수강생·공유 화면: 블록 위 음 이름 대신 가사 글자 — 낱말 시간 안에 시작하는 블록에 글자를 차례로(남는 글자는 마지막 블록에 · 끌어 부른 블록은 비움)
      const SY_ = full && st && st.lyrNote && !st.lyrOff ? sylTimes(cv) : null, LYN_ = !!(SY_ && SY_.length);   // 가사 글자가 있으면 블록 위 음 이름은 안 씀(글자는 아래에서 시각대로)
      for (const r of runs) {
        if (!r.fx && r.t1 - r.t0 < 0.07) { r.seg.forEach(([p]) => tiny.add(p)); continue; }   // (11/25) 서버가 짧게 짚은 음(0.07초~)도 정음으로 줌 → 0.1초 미만이라고 회색에 합치지 않음
        // (11/09 01:21 사용자 A안) 음별 볼륨이 보이게: 키운 음 = 막대 두껍게 · 줄인 음 = 얇게 · 끈 음 = 흐리게+빗금 (꼬리표는 아래에서)
        const vn = ((st && st._adv && st._adv.ne && st._adv.ne.notes) || []).find(x => x.t0 <= (r.t0 + r.t1) / 2 && x.t1 >= (r.t0 + r.t1) / 2 && (x.mute || x.gain_db));
        r.gd = vn ? (vn.mute ? "m" : vn.gain_db) : 0; const rh = r.gd && r.gd !== "m" ? bh * Math.max(0.4, Math.min(1.8, Math.pow(10, r.gd / 40))) : bh; r.h = Math.max(rh, bh);
        const EV = (cv && cv.env && cv.env.src === "raw" ? envCv(cv) : null) || (st && typeof st.vbuf === "function" ? envOf(st.vbuf()) : null) || envCv(cv);   // (11/14 20:49) 원래 부른 보컬 크기(서버) 먼저 → 없으면 폰에서 받은 보컬   // (11/14 19:15) 서버가 준 보컬 크기(cv.env)도 — 레슨·미리보기 등 소리를 따로 안 받는 화면에서도 덩어리   // (11/14 시안 C) 소리 크기 모양 덩어리 — 굵은 곳 = 큰 소리
        const mvOf = (p) => (cv._tedits || []).some(x => p[0] >= x.t0 - 1e-6 && p[0] < x.t1 - 1e-6);
        if (EV && !r.seg.some(([p]) => mvOf(p))) {   // 한 음 = 한 덩어리(이음 자국 없게) · 색은 그 음 가운데 점 기준
          // (11/14 19:03 사용자 '덜 둥글둥글하게') 끝을 뾰족하게 줄이지 않음 · (19:41 '아직도 녹색 바') 굵기 변화는 다시 분명하게
          // (11/14 20:49 사용자 'C+B') 굵기 = 그 음이 곡 전체에서 얼마나 컸나(18dB 폭) × 음 안에서 커지고 작아지는 모양(12dB 폭) · 고급에서 바꾼 음 볼륨(dB)은 크기에 그대로 더함
          const dBo = (v) => 20 * Math.log10(Math.max(1e-4, v)) / 0.6, gdb = r.gd && r.gd !== "m" ? +r.gd : 0;
          const N = r.seg.length, dv = r.seg.map(([p]) => dBo(envAt(EV, p[0]))), pk = Math.max(...dv), g_ = Math.max(0, Math.min(1, (pk + gdb + 18) / 18));
          const raw = dv.map(v => 1.35 * bh * (0.35 + 1.25 * Math.pow(g_, 1.6) * Math.pow(Math.max(0, Math.min(1, (v - pk + 12) / 12)), 1.6)) / 2), hs = raw.map((_, i) => { let s_ = 0, c_ = 0; for (let j = Math.max(0, i - 3); j <= Math.min(N - 1, i + 3); j++) { s_ += raw[j]; c_++; } return Math.max(1.5, s_ / c_); });   // (11/14 21:27 사용자 시안 ①) 굵기 0.35~1.6배 · 0.12초로 매끄럽게
          const top = [], bot = [];
          r.seg.forEach(([p, x0, x1], si) => { const yy = y(p[kt]), h0 = hs[si]; top.push([x0, yy - h0]); bot.push([x0, yy + h0]);
            if (si === N - 1) { const xe = Math.max(x0 + 1, x1 + 0.5); top.push([xe, yy - h0]); bot.push([xe, yy + h0]); } });
          const cc_ = srcCol(cv, r.seg[N >> 1][0][0]); g.fillStyle = solidOf(cc_); if (r.gd === "m") g.globalAlpha = 0.28;
          g.beginPath(); g.moveTo(top[0][0], top[0][1]); for (const q of top) g.lineTo(q[0], q[1]); for (let q = bot.length - 1; q >= 0; q--) g.lineTo(bot[q][0], bot[q][1]); g.closePath(); g.fill();
          g.strokeStyle = edgeOf(cc_); g.lineWidth = 1.2; g.stroke(); g.globalAlpha = 1;   // (시안 B) 불투명한 색 + 밝은 테두리
          const nx0_ = !LYN_ && full ? xs(r.fx || r.seg[0][0] !== vis[0] ? r.t0 : runHead(cv, kt, r.t0, fxOf)) : 0; if (!LYN_ && full && r.x1 - nx0_ > 34) { const nm_ = NAMES[((Math.round(r.c / 100) % 12) + 12) % 12] + (Math.floor(Math.round(r.c / 100) / 12) - 1); g.font = "bold 10px system-ui, sans-serif"; g.textBaseline = "middle"; g.fillStyle = TC("rgba(240,255,245,.92)", "#1f3a2b"); g.fillText(nm_, nx0_ + 4, r.y - Math.max(rh * 0.95, 9)); } }
        else for (const [p, x0, x1] of r.seg) { g.fillStyle = solidOf(srcCol(cv, p[0])); const mv = mvOf(p); if (mv) g.globalAlpha = 0.22; if (r.gd === "m") g.globalAlpha = 0.28; g.fillRect(x0, y(p[kt]) - rh / 2, Math.max(1, x1 - x0 + 0.5), rh); g.globalAlpha = 1; }
        if (r.gd === "m") { g.save(); g.beginPath(); g.rect(r.x0, r.y - bh / 2, Math.max(2, r.x1 - r.x0), bh); g.clip(); g.strokeStyle = "rgba(220,224,232,.55)"; g.lineWidth = 1.5; for (let X = r.x0 - bh; X < r.x1 + bh; X += 6) { g.beginPath(); g.moveTo(X, r.y + bh / 2); g.lineTo(X + bh, r.y - bh / 2); g.stroke(); } g.restore(); }   // 옮기는 중인 음은 원래 자리를 흐리게
        delete r.seg; bars.push(r); }
      // (12/11 사용자 '가사가 블롭·그래프와 겹치지 않게 · 왼쪽에 걸쳐 있지 말고 그대로 퇴장 · 아래 가사창처럼 정밀하게') 글자 = 아래 가사창이 그 글자를 채우기 시작하는 시각
      //  그 글자 구간 안에서 처음 소리 나는 점에 붙임(소리 없는 구간 글자는 생략) · 블록과 음정선 둘 다 위 · 화면 왼쪽으로 그대로 사라짐 · 앞 글자와 위아래로도 겹칠 때만 오른쪽으로 밂
      if (st && st.advOn && G.TuneAdv && cv.uv) {   // (11/04 사용자) 치찰음(노란 빗금)·호흡(회색 빗금) — 고급 보정에서만, 가까운 음 막대 높이에
        const ub = [];
        for (const u of G.TuneAdv.uvList(cv, st)) { if (u[1] < t0 - 1.2 || u[0] > t0 + W8 + 1.2) continue;
          const nxt = u[2] === "s" ? bars.filter(x => !x.ghost && x.t0 >= u[1] - 0.02 && x.t0 - u[1] <= SIB_GAP).sort((p_, q_) => p_.t0 - q_.t0)[0] : null;   // (11/24) 치찰음 = 뒤 모음 음표의 왼쪽 앞에 붙임(그 음 높이·그 음 시작에 맞닿게)
          const w_ = Math.max(4, xs(u[1]) - xs(u[0])), x1 = nxt ? nxt.x0 : Math.max(xs(u[0]) + 4, xs(u[1])), x0 = nxt ? nxt.x0 - w_ : xs(u[0]), nb = nxt || null, ac_ = nb ? null : uvAnchor(cv, kt, u[0], u[1]), yy = nb ? nb.y : ac_ != null ? y(ac_) : T + HP - 14, hh = Math.max(12, bh * 1.2);
          { // (11/14 21:09 사용자 '멜로다인식 고고') 치찰음·숨 = 붙은 음 높이의 '잡음 덩어리' — 붙은 음 높이에, 모양 = 그 구간 소리 크기, 거친 점무늬
            const EVu = (st && typeof st.vbuf === "function" ? envOf(st.vbuf()) : null) || envCv(cv), isS = u[2] === "s";
            const N = Math.max(6, Math.round((x1 - x0) / 2)), top = [], bot = [];
            for (let q = 0; q <= N; q++) { const tt = u[0] + (u[1] - u[0]) * q / N, e = Math.min(1, q / 2, (N - q) / 2), v = EVu ? envAt(EVu, tt) : 0.6, h = Math.max(2, bh * (isS ? 1.5 : 1.0) * (0.35 + 0.9 * v) * Math.max(0.35, e) / 2); top.push([x0 + (x1 - x0) * q / N, yy - h]); bot.push([x0 + (x1 - x0) * q / N, yy + h]); }
            g.save(); g.beginPath(); g.moveTo(top[0][0], top[0][1]); top.forEach(pq => g.lineTo(pq[0], pq[1])); for (let q = bot.length - 1; q >= 0; q--) g.lineTo(bot[q][0], bot[q][1]); g.closePath();
            g.fillStyle = isS ? "rgba(214,206,190,.55)" : "rgba(140,170,210,.28)"; g.fill(); g.clip();
            let sd = Math.floor(u[0] * 1000) | 1; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
            const dots = Math.round((x1 - x0) * hh * (isS ? 0.35 : 0.12)); g.fillStyle = isS ? "rgba(255,248,230,.9)" : "rgba(200,220,245,.6)";
            for (let q = 0; q < dots; q++) { const dx = x0 + rnd() * (x1 - x0), dy = yy - hh + rnd() * hh * 2; g.fillRect(dx, dy, 1.6, 1.6); }
            g.restore(); g.strokeStyle = isS ? "rgba(240,232,215,.75)" : "rgba(160,190,230,.45)"; g.lineWidth = 1; g.beginPath(); g.moveTo(top[0][0], top[0][1]); top.forEach(pq => g.lineTo(pq[0], pq[1])); for (let q = bot.length - 1; q >= 0; q--) g.lineTo(bot[q][0], bot[q][1]); g.closePath(); g.stroke();
            if (u[3]) { g.strokeStyle = isS ? "#ffd27a" : "#9cc3ff"; g.lineWidth = 1.6; g.strokeRect(x0 - 1, yy - hh - 1, x1 - x0 + 2, hh * 2 + 2); }   // 고른·고친 것
            if (isS && x1 - x0 > 10 && !LYN_) { g.font = "bold 10px system-ui, sans-serif"; g.fillStyle = "#f3ead8"; g.textBaseline = "middle"; g.fillText("S", x0 + 2, yy - hh * 0.9 - 6); } }
          ub.push({ x0, x1, y: yy, h: hh, t0: u[0], t1: u[1], k: u[2], u }); }
        st.uvbars = ub;
      }
      if (st) st._lyrBx = st._dashBx = null;
      if (LYN_) {   // (12/11 코덱스 [22] P1) 글자 자리 = 곡 전체에서 정한 글자 시각(화면 이동과 무관) · 높이만 그 아래 블록·음정선으로 · 아래에 소리가 없으면 0.5초 안 가까운 소리 높이, 그것도 없으면 생략
        const ff_ = (lyrFontOk(cv) || { ff: "system-ui, sans-serif" }).ff, pps = (w - L) / W8, ox = xs0(0), K = (HP - 12) / S0, NG = ((st._adv && st._adv.ne && st._adv.ne.notes) || []).filter(x => x.gain_db && !x.mute), UV = st.advOn && G.TuneAdv && cv.uv ? G.TuneAdv.uvList(cv, st) : null;
        const hk_ = kt + "|" + (cv._fixes || []).map(f => [f.t0, f.t1, f.midi, f.off ? 1 : 0].join()).join(";"), HC_ = st._hc && st._hc.S === SY_ && st._hc.k === hk_ && !st.sel ? st._hc.m : new Map(); st._hc = { S: SY_, k: hk_, m: HC_ }; const H_ = (k) => { if (!HC_.has(k)) HC_.set(k, sylCent(cv, SY_[k])); return HC_.get(k); };
        const dk_ = hk_ + "|" + JSON.stringify(cv.lyr.dash || 0), DC = st._dc && st._dc.S === SY_ && st._dc.k === dk_ && !st.sel ? st._dc : (st._dc = { S: SY_, k: dk_, ...lyrDashes(cv, SY_) });
        const lk_ = [dk_, pps.toFixed(4), K.toFixed(4), ff_, st.noRaw ? 1 : 0, st._lyDrag ? 1 : 0, cv._tedits && cv._tedits.length ? cv._twK : "", NG.map(n => [n.t0, n.t1, n.gain_db].join()).join(";"), UV ? UV.map(u => [u[0], u[1], u[2]].join()).join(";") : ""].join("|");
        const X = (tt) => (xs === xs0 ? tt : mapT(tt, cv._twM)) * pps, LC = st._lay && st._lay.S === SY_ && st._lay.k === lk_ && st._lay.hi === cv.hi && st._lay.bad === cv.bad ? st._lay : (st._lay = { S: SY_, k: lk_, hi: cv.hi, bad: cv.bad, G: lyrGroups(SY_, DC.D, X), m: new Map() });
        const lo_ = { kt, bh, X, k: K, noRaw: !!st.noRaw, uv: UV, gain: (m) => { const n = NG.find(x => x.t0 <= m && x.t1 >= m); return n ? Math.max(0.4, Math.min(1.8, Math.pow(10, n.gain_db / 40))) : 1; }, mt: (s, f) => { g.font = "bold " + f + "px " + ff_; return g.measureText(s).width; }, H: H_, drag: (sy) => !!(st._lyDrag && st.lyrEd && st.lyrEd.q === sy.wd.q && st.lyrEd.ci === sy.ci) };
        const ptSig = (a, b) => { const P = cv.pts; let i = 0, j = P.length, h = 7; while (i < j) { const m = (i + j) >> 1; if (+P[m][0] < a) i = m + 1; else j = m; } for (; i < P.length && +P[i][0] < b; i++) { const p = P[i]; for (let c = 0; c < p.length; c++) h = (h * 31 + (p[c] == null ? 1 : Math.round(p[c] * 100))) | 0; } return h; };   // 끌어서 고치는 중처럼 음정선이 바뀌면 그 묶음만 다시
        const ring_ = () => { if (TC(1, 0)) { g.lineWidth = 1.2; g.strokeStyle = "rgba(190,198,210,.22)"; g.stroke(); } };   // (12/15 사용자 시안 A) 어두운 화면: 글자 바탕에 아주 약한 회색 테두리
        const PL = [], DB = []; g.save(); g.beginPath(); g.rect(L, T - 40, w - L + 40, HP + 80); g.clip(); g.textBaseline = "alphabetic"; g.textAlign = "left"; g.lineJoin = "round";
        LC.G.forEach((gr, gi) => { if (ox + gr.x0 > w + 60 + 0.6 * pps || ox + gr.x1 < L - 160) return;   /* 치찰음 모양 위로 앞당겨 놓인 첫 글자까지 */ const sg = ptSig(gr.t0 - 1.5, gr.t1 + 2.5); let e = LC.m.get(gi); if (!e || e.sg !== sg) LC.m.set(gi, e = { sg, L: lyrLay(cv, lo_, SY_, gr) });
          for (const q of e.L) { const cx_ = ox + q.cx, cy_ = y(q.c) - q.up, hw_ = q.hw, hh_ = q.hh; if (cx_ - hw_ > w + 40 || cx_ + hw_ < L - 60) continue;
            if (q.d) { const d = q.d, r_ = q.hh; g.save(); g.fillStyle = TC("rgba(30,34,42,.75)", "rgba(255,255,255,.5)"); g.beginPath(); g.arc(cx_, cy_, r_, 0, Math.PI * 2); g.fill(); if (st.lyrEd) { g.lineWidth = 2; g.strokeStyle = TC("#ffb86b", "#f08a1d"); g.stroke(); } else ring_(); g.restore();
              g.strokeStyle = d.man && st.lyrEd ? TC("#bfe9cd", "#1d6b3c") : TC("#fff", "#1f2530"); const z = r_ / 11; g.lineWidth = 2.4 * z; g.lineCap = "round"; g.beginPath(); g.moveTo(cx_ - 6 * z, cy_ + 1.6 * z); g.bezierCurveTo(cx_ - 3 * z, cy_ - 5.6 * z, cx_ + 3 * z, cy_ + 5.6 * z, cx_ + 6 * z, cy_ - 1.6 * z); g.stroke(); g.lineCap = "butt"; DB.push({ x: cx_, y: cy_, r: r_, d }); PL.push([cx_ - r_, cx_ + r_, cy_ + 8, 22, null, 2]); continue; }
            const { sy, tw, fz } = q, pl_ = q.pl && !!g.roundRect, x0_ = ox + q.x0, xs_ = cx_ - tw / 2, ys_ = cy_ + fz * 0.36; g.font = "bold " + fz + "px " + ff_; PL.push([xs_, xs_ + tw, ys_, fz, sy, q.pl ? 11 : 2]);
            if (q.dy != null) { g.save(); g.setLineDash([3, 4]); g.lineWidth = 2; g.strokeStyle = TC("rgba(236,239,243,.75)", "rgba(31,37,48,.6)"); g.beginPath(); g.moveTo(cx_, cy_ + hh_); g.lineTo(cx_, y(q.dy)); g.stroke(); g.restore(); }
            const ed_ = st.lyrEd, on_ = ed_ && ed_.q === sy.wd.q && ed_.ci === sy.ci;   // (12/11 사용자 '글자 시작 찍기') 찍기 모드: 글자 시작 자리에 눈금 · 고르는 글자는 주황
            if (ed_) { const ln_ = on_ ? Math.max(14, Math.min(T + HP - (cy_ + hh_), y(q.c) + bh / 2 + 6 - (cy_ + hh_))) : 14;   // (12/19 사용자 '라인이 아래로 길게 연결') 고르는 글자 눈금도 음 막대 아래까지만(예전: 그래프 바닥까지)
              g.fillStyle = on_ ? "#ffb86b" : TC("rgba(255,255,255,.55)", "rgba(31,37,48,.5)"); g.fillRect(Math.round(x0_) - (on_ ? 1 : 0.5), cy_ + hh_, on_ ? 2 : 1, ln_); }
            // (12/12 사용자 시안 E) 글자 뒤 바탕 · (12/14 사용자) 밝은 화면 50% · 어두운 화면 75%(비치니 그림자 없음) · '가사교정 버튼을 누르면 블롭 가사의 테두리 색이 변하게' 고치는 중 = 주황 테두리 · 영어 음절은 알약 모양
            g.save(); g.fillStyle = TC("rgba(30,34,42,.75)", "rgba(255,255,255,.5)"); g.beginPath(); if (pl_) g.roundRect(cx_ - hw_, cy_ - hh_, hw_ * 2, hh_ * 2, hh_); else g.arc(cx_, cy_, hh_, 0, Math.PI * 2); g.fill(); if (st.lyrEd) { g.lineWidth = on_ ? 3 : 2; g.strokeStyle = TC("#ffb86b", "#f08a1d"); g.stroke(); } else ring_(); g.restore();
            g.lineWidth = 3; g.strokeStyle = TC("rgba(20,24,30,.55)", "rgba(255,255,255,.85)"); g.strokeText(sy.s, xs_, ys_); g.fillStyle = on_ ? "#ffb86b" : sy.wd.m && ed_ ? TC("#bfe9cd", "#1d6b3c") : TC("#fff", "#1f2530"); g.fillText(sy.s, xs_, ys_); } });
        st._dashBx = DB; st._lyrBx = PL;
        g.restore(); g.textAlign = "center"; }
      // (11/03 15:35 사용자) 부른 음 선은 있는데 정음 막대가 없는 곳(ㅅ·ㅊ·ㅎ 뒤 모음, 꺾기·짧은 음 등 자동 보정이 일부러 안 건드린 곳)도 고칠 수 있게
      // → 선생님 화면에서만 회색 점선 막대(부른 높이에 가까운 음)로 보여 주고, 톡 하면 다른 막대처럼 고치기 창 — 고치기 전엔 자동 보정에 아무 영향 없음
      if (st && st.ghostOn) {   // (11/18 17:25 사용자 '처음 나온 위치에 고정 · 따로 연산할 필요 없잖아') 곡 전체를 한 번 계산해 두고(고침이 바뀔 때만 다시) 화면엔 그리기만
        for (const gb of ghostsOf(cv, kt)) { const gx0 = Math.max(L, xs(gb.t0)), gx1 = Math.min(w + 40, xs(gb.t1)); if (gx1 <= L || gx0 >= w) continue; const yy = y(gb.c);
          const rw_ = (cv._fixes || []).some(x => x.off && x.t0 < gb.t1 && x.t1 > gb.t0);   // (11/11) 🎤 원음으로 둔 음 = 분홍(점선 회색 '정음 없는 곳'과 구분)
          g.save(); g.fillStyle = rw_ ? SRC_C.raw : "rgba(160,168,180,.16)"; g.fillRect(gx0, yy - bh / 2, Math.max(3, gx1 - gx0), bh); if (!rw_) { g.setLineDash([3, 3]); g.strokeStyle = "rgba(205,210,218,.65)"; g.lineWidth = 1.2; g.strokeRect(gx0, yy - bh / 2, Math.max(3, gx1 - gx0), bh); } g.restore();
          bars.push({ x0: gx0, x1: gx1, t0: gb.t0, t1: gb.t1, c: gb.c, y: yy, h: bh, ghost: true }); } }
      for (const b of bars) { const f = (cv._fixes || []).find(x => selHit(x, b));   // 선생님이 고친 정음 = 노란 테두리(나누기만 한 조각은 경계 틈만)
        if (f && !f.cut) { g.strokeStyle = f.off ? TC("#cfd5de", "#6b7280") : C_FIX; g.lineWidth = 2; if (f.off) g.setLineDash([4, 3]); g.strokeRect(b.x0, b.y - b.h / 2, Math.max(4, b.x1 - b.x0), b.h); g.setLineDash([]);
          if (f.off && b.x1 - xs(b.t0) > 22) { g.font = "bold 10.5px system-ui, sans-serif"; g.textBaseline = "middle"; g.fillStyle = "#ffd3e2"; g.fillText("🎤 원음", xs(b.t0) + 3, b.y - b.h / 2 - 8); } }
        if (f && f.cut) { g.fillStyle = TC("#0f1115", "#c9cdd3"); g.fillRect(b.x0 - 1.5, b.y - b.h / 2 - 3, 3, b.h + 6); }
        if (st && st.sel && selHit(st.sel, b)) { g.save(); g.shadowColor = "#9cc3ff"; g.shadowBlur = 10; g.strokeStyle = "#9cc3ff"; g.lineWidth = 3; g.strokeRect(b.x0 - 2, b.y - b.h / 2 - 2, Math.max(6, b.x1 - b.x0 + 4), b.h + 4); g.restore(); } }
      for (const b of bars) { if (!b.gd) continue;   // (11/09 A안) 볼륨 꼬리표: +4dB(주황) · −6dB·무음(하늘)
        const s = b.gd === "m" ? "무음" : `${b.gd > 0 ? "+" : "−"}${Math.abs(Math.round(b.gd))}dB`; g.font = "bold 10.5px system-ui, sans-serif"; g.textBaseline = "middle";
        const tw = g.measureText(s).width + 10, tx = b.x0 + 2, ty = b.y - b.h / 2 - 10, up = b.gd !== "m" && b.gd > 0;
        g.fillStyle = "rgba(17,20,26,.92)"; g.strokeStyle = up ? "#ffb86b" : "#7fb8ff"; g.lineWidth = 1.2; g.beginPath(); (g.roundRect ? g.roundRect(tx, ty - 7.5, tw, 15, 7) : g.rect(tx, ty - 7.5, tw, 15)); g.fill(); g.stroke();
        g.fillStyle = up ? "#ffcf99" : "#b9dcff"; g.fillText(s, tx + 5, ty + 0.5); }
      if (st && st.advOn && st.sel) { const sb = bars.find(x => !x.ghost && selHit(st.sel, x));   // (11/24) 고른 음의 몸통(실제로 부른 대표 높이) = 흰 가는 선 + '부른 높이' 꼬리표
        if (sb) { const bk = sb.t0.toFixed(3) + "|" + sb.t1.toFixed(3) + "|" + (cv.pts || []).length; if (!cv._bodyK || cv._bodyK !== bk) { cv._bodyK = bk; try { cv._body = bodyOf(cv, sb.t0, sb.t1); } catch { cv._body = null; } }
          const bd = cv._body; if (bd) { const yb = y(bd.c), xa = Math.max(L, xs(bd.a)), xb = xs(bd.b), dv = Math.round(bd.c - sb.c);
            if (bd.kind !== "none") { g.save(); g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 2; if (bd.kind === "short") g.setLineDash([4, 3]); g.beginPath(); g.moveTo(xa, yb); g.lineTo(Math.max(xa + 6, xb), yb); g.stroke(); g.restore(); }
            const s = bd.kind === "none" ? "몸통 없음(미끄러지는 음)" : `부른 높이 ${dv === 0 ? "정음" : (dv > 0 ? "+" : "−") + Math.abs(dv) + "¢"}`; g.font = "bold 10.5px system-ui, sans-serif"; g.textBaseline = "middle";
            const tw = g.measureText(s).width + 10, tx = Math.max(L + 2, sb.x0), ty = sb.y + sb.h / 2 + 12;
            g.fillStyle = "rgba(17,20,26,.92)"; g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 1; g.beginPath(); (g.roundRect ? g.roundRect(tx, ty - 7.5, tw, 15, 7) : g.rect(tx, ty - 7.5, tw, 15)); g.fill(); g.stroke(); g.fillStyle = "#fff"; g.fillText(s, tx + 5, ty + 0.5); } } }
      if (st) st.tbars = bars;
      // (11/03 13:08 사용자 시안) 타이밍·길이 고친 음 = 새 자리에 하늘색 막대 + 원래 자리 점선
      const tb = [];
      for (const te of cv._tedits || []) { if (te.nt1 < t0 - 0.5 || te.nt0 > t0 + W8 + 0.5) continue; const yy = y(te.c);
        if (Math.abs(te.nt0 - te.t0) >= 0.03 || Math.abs(te.nt1 - te.t1) >= 0.03) { g.save(); g.setLineDash([4, 3]); g.strokeStyle = "rgba(230,233,238,.55)"; g.lineWidth = 1.5; g.strokeRect(xs0(te.t0), yy - bh / 2, Math.max(4, xs0(te.t1) - xs0(te.t0)), bh); g.restore(); }   // 점선 = 옮기기 전 원래 자리(거의 안 옮겼으면 안 그림 — 겹쳐 애매해 보임)
        const x0 = xs0(te.nt0), x1 = xs0(te.nt1); g.fillStyle = "#5fd4ff"; g.fillRect(x0, yy - bh / 2, Math.max(3, x1 - x0), bh);
        if (st && st.sel && Math.abs(st.sel.t0 - te.t0) < 0.02) { g.fillStyle = "#e8f8ff"; g.fillRect(x0, yy - bh / 2, 3, bh); g.fillRect(x1 - 3, yy - bh / 2, 3, bh); }   // 고른 음: 양 끝 손잡이
        tb.push({ x0, x1, y: yy, h: bh, t0: te.t0, t1: te.t1, c: te.c, te }); }
      if (st) st.tebars = tb;
      if (st && st.advOn && G.TuneAdv && cv.uv) {
        if (st.uvSel) { const a = xs(Math.min(st.uvSel[0], st.uvSel[1])), b2 = xs(Math.max(st.uvSel[0], st.uvSel[1])); g.fillStyle = "rgba(255,184,107,.16)"; g.fillRect(a, T, Math.max(2, b2 - a), HP); g.fillStyle = "#ffb86b"; g.fillRect(a, T, 2, HP); g.fillRect(b2 - 2, T, 2, HP); }
        for (const r of ((st._adv && st._adv.ne.global.uv_gain) || [])) { if (r.t1 < t0 || r.t0 > t0 + W8) continue; const a = xs(r.t0), b2 = xs(r.t1);
          g.fillStyle = "rgba(255,184,107,.07)"; g.fillRect(a, T, Math.max(2, b2 - a), HP); g.fillStyle = "#ffcf99"; g.font = "bold 11px system-ui, sans-serif"; g.textBaseline = "top";
          g.fillText([r.s_db ? `ㅅ ${r.s_db > 0 ? "+" : ""}${r.s_db}dB` : "", r.b_db ? `숨 ${r.b_db > 0 ? "+" : ""}${r.b_db}dB` : ""].filter(Boolean).join(" · "), Math.max(L + 2, a + 3), T + 4); }
      } else if (st) st.uvbars = null;
      if (st && st.v4 && st.sel) {   // (11/18 15:31 사용자 V4) 팝업이 뜨면 고른 음 둘레만 밝게, 나머지는 살짝 어둡게
        const sb_ = (st.tebars || []).find(x => Math.abs(x.t0 - st.sel.t0) < 0.02) || bars.find(x => selHit(st.sel, x));
        g.fillStyle = "rgba(4,6,9,.5)";
        if (sb_) { const a_ = Math.max(L, sb_.x0 - 10), c_ = Math.min(w, sb_.x1 + 10); if (a_ > L) g.fillRect(L, T, a_ - L, HP); if (c_ < w) g.fillRect(c_, T, w - c_, HP); }
        else g.fillRect(L, T, w - L, HP); }
      if (st) st.hdl = null;
      if (st) st.vhdl = st.v4 ? null : st.vhdl;   // (11/18 18:47 사용자 'V4에서 이 손잡이들이 의미가 있을까') V4는 팝업 칸(앞상하·뒤상하·앞길이·뒤길이)이 같은 일 → 그래프 손잡이 숨김(V3는 그대로)
      if (st && (st.advOn || st.buMode) && st.sel && !st.v4) {   // (11/06 16:20 사용자) 고른 음 양 끝 = 화살표 손잡이(꾹 누른 채 좌우로 = 길이 미세) · 음 가운데를 잡아 위아래 = 음정, 좌우 = 자리
        const sb = (st.tebars || []).find(x => Math.abs(x.t0 - st.sel.t0) < 0.02) || bars.find(x => Math.abs(x.t0 - st.sel.t0) < 0.02) || bars.find(x => selHit(st.sel, x));
        if (sb && sb.x1 > L && sb.x0 < w && typeof st.onBarDragX === "function") { const R = HANDLE_R, hh = 26, lx = sb.x0, rx = sb.x1;
          // (11/12 17:55 사용자) 손잡이는 음표 조금 아래(손가락이 음표 끝을 가리지 않게) · 아래 자리가 없으면 위로 · 음표 끝에서 가는 선으로 이어 줌
          // (11/13 18:34 사용자 C안) 음표 끝에서 가는 줄로 이어진 동그라미 손잡이 · 조금 더 아래 · 가운데 레일·시간 표시는 없음
          const CR = 13; let ay = sb.y + sb.h / 2 + 30; if (ay + CR > T + HP - 2) ay = sb.y - sb.h / 2 - 30;
          const arrow = (x, dir, on) => {
            g.fillStyle = on ? "rgba(255,184,107,.8)" : "rgba(159,215,255,.55)"; g.fillRect(x - 0.75, Math.min(sb.y, ay), 1.5, Math.abs(ay - sb.y));
            g.beginPath(); g.arc(x, ay, CR, 0, Math.PI * 2); g.fillStyle = on ? "#ffb86b" : "#e8f8ff"; g.fill(); g.lineWidth = 3; g.strokeStyle = on ? "#c06a10" : "#4c8dff"; g.stroke();
            g.fillStyle = "#0b0d11"; g.font = "bold 15px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(dir < 0 ? "‹" : "›", x, ay + 1); g.textAlign = "left"; };
          const nbH = (dir) => bars.some(x => x !== sb && Math.abs(x.y - ay) < hh && (dir < 0 ? x.x1 > lx - CR && x.x0 < lx - 1 : x.x0 < rx + CR && x.x1 > rx + 1));   // (11/09 00:21 사용자 '쪼갰더니 앞부분이 사라짐') 바로 옆 음(나눈 앞 조각)을 손잡이가 가렸음 → 그땐 반투명
          const drawA = (x, dir, on) => { const ga = g.globalAlpha; if (!on && nbH(dir)) g.globalAlpha = 0.42; arrow(x, dir, on); g.globalAlpha = ga; };
          if (lx >= L + 8) drawA(lx, -1, st.hdlArmed === "l"); if (rx <= w + 4) drawA(rx, 1, st.hdlArmed === "r");
          st.hdl = { l: { x: lx, y: ay, r: R + 8 }, r: { x: rx, y: ay, r: R + 8 } };
          st.vhdl = null;
          if (st.advOn && G.TuneAdv && G.TuneAdv.bendGet && rx - lx > 30) {   // (11/14 19:38 사용자) 위쪽 손잡이: 앞·뒤 부분 음정을 위아래로 구부림(위아래로만)
            let vy = sb.y - sb.h / 2 - 30; if (vy - CR < T + 2) vy = ay + 2 * CR + 10;
            const bb = { t0: st.sel.t0, t1: st.sel.t1 }, vI = G.TuneAdv.bendGet(st, bb, "tilt_in"), vO = G.TuneAdv.bendGet(st, bb, "tilt_out");
            const vh = (x, val, on) => { g.fillStyle = on ? "rgba(255,184,107,.8)" : "rgba(127,227,190,.55)"; g.fillRect(x - 0.75, Math.min(sb.y, vy), 1.5, Math.abs(vy - sb.y));
              g.beginPath(); g.arc(x, vy, CR, 0, Math.PI * 2); g.fillStyle = on ? "#ffb86b" : val ? "#a8f0cf" : "#e8fff6"; g.fill(); g.lineWidth = 3; g.strokeStyle = on ? "#c06a10" : "#1f9e6e"; g.stroke();
              g.fillStyle = "#0b0d11"; g.font = "bold 14px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("↕", x, vy + 1);
              if (val) { g.font = "bold 10.5px system-ui, sans-serif"; g.fillStyle = "#a8f0cf"; g.fillText((val > 0 ? "+" : "−") + Math.abs(Math.round(val)), x, vy - CR - 8); } g.textAlign = "left"; };
            const ix = lx + Math.min(18, (rx - lx) * 0.2), ox = rx - Math.min(18, (rx - lx) * 0.2);
            if (ix >= L + 8) vh(ix, vI, st.vAct === "i"); if (ox <= w + 4) vh(ox, vO, st.vAct === "o");
            st.vhdl = { i: { x: ix, y: vy, r: R + 8 }, o: { x: ox, y: vy, r: R + 8 }, b: bb }; }
          const tips = [["v", "↕ 잡자마자 끌기 = ", "반음씩"], ["fine", "꾹 0.5초 → 위아래 = ", "미세"], ["arr", "‹ › 꾹 0.5초 → 끌기 = ", "앞·뒤 길이"]].filter(q => !learned(q[0]) && (q[0] !== "dbl" || st.advOn));
          if (tips.length && !st.dragging && !st.coachOwn) {   // (11/12 18:06 사용자 고) 선생님 편집 화면은 위쪽 안내 띠로 옮김
            g.font = "11.5px system-ui, sans-serif"; g.textBaseline = "middle"; const cx = Math.max(L + 70, Math.min(w - 70, (Math.max(L, sb.x0) + Math.min(w, sb.x1)) / 2));
            const tag = (yy, a, b2) => { const wa = g.measureText(a).width; g.font = "bold 11.5px system-ui, sans-serif"; const wb = g.measureText(b2).width; g.font = "11.5px system-ui, sans-serif";
              const W_ = wa + wb + 14, X0 = Math.max(L + 2, Math.min(w - W_ - 2, cx - W_ / 2)); g.fillStyle = "rgba(24,29,37,.92)"; g.strokeStyle = "#3b4250"; g.lineWidth = 1;
              g.beginPath(); if (g.roundRect) g.roundRect(X0, yy - 10, W_, 20, 8); else g.rect(X0, yy - 10, W_, 20); g.fill(); g.stroke();
              g.fillStyle = "#cfd3da"; g.fillText(a, X0 + 7, yy); g.fillStyle = "#ffcf99"; g.font = "bold 11.5px system-ui, sans-serif"; g.fillText(b2, X0 + 7 + wa, yy); g.font = "11.5px system-ui, sans-serif"; };
            const up = tips.filter(q => q[0] === "v"), dn = tips.filter(q => q[0] !== "v"), top0 = Math.min(sb.y - sb.h / 2, ay - hh / 2) - 14, bot0 = Math.max(sb.y + sb.h / 2, ay + hh / 2) + 14;   // 손잡이(음표 아래)를 피해서
            up.forEach((q, i) => { if (top0 - i * 24 > T + 10) tag(top0 - i * 24, q[1], q[2]); });
            dn.forEach((q, i) => { const yy = bot0 + i * 24; if (yy < T + HP - 8) tag(yy, q[1], q[2]); }); } } }
      if (st) st.cutHit = null;
      // (11/13 18:45 사용자) 고급 모드에선 음을 안 골라도 세로줄이 음표 위에 있으면 ✂ — 톡 = 그 음을 골라 바로 나눔
      const tq_ = full && st && cv._tedits && cv._tedits.length ? unT(cv, t) : t, cutSel = full && st && st.sel && st.cutAtNow && tq_ > st.sel.t0 + 0.04 && tq_ < st.sel.t1 - 0.04;
      const cutFree = full && st && !cutSel && !st.lyrEd && st.advOn && !st.msel && !st.mMode && (st.tbars || []).find(x => tq_ > x.t0 + 0.04 && tq_ < x.t1 - 0.04 && !(st.sel && selHit(st.sel, x)));   // (11/18 18:20 사용자) 다른 음을 골라 둔 상태여도 세로줄이 걸친 음이면 ✂
      if ((cutSel || cutFree) && st.map && !st.dragging && (!st.isPaused || st.isPaused())) {   // (11/06 22:20 사용자) 고른 음 위에 세로줄이 오면 줄 위에 ✂ — 톡 = 그 자리에서 나누기
        const sb = cutSel ? (st.tbars || []).find(x => Math.abs(x.t0 - st.sel.t0) < 0.02) : cutFree, mp = st.map, X = mp.L + (t - mp.t0) / Math.max(1e-6, mp.W8) * (mp.w - mp.L);
        // (11/13 18:45 사용자 '쪼개기 버튼 조금만 더 아래로') 길이 손잡이(음표 끝 동그라미) 줄보다 조금 아래 — 손잡이 가까이면 더 아래
        const nearEnd = sb && (Math.abs(X - sb.x0) < 40 || Math.abs(X - sb.x1) < 40);
        if (sb && X > mp.L + 10 && X < mp.w - 10) { const R = 17, Y = abvL(Math.round(T + HP * 0.52) + 4, R + CHIP_H);   /* (12/27 사용자 스크린샷 '쪼개기 아이콘 위치 위로') 0.68 → 0.52 */   /* (12/03 사용자 '조금만 더 아래로') 0.62 → 0.68 */   /* (12/03 사용자 '쪼개기 버튼 좀만 더 올리자') 0.78 → 0.62 */   /* (11/18 18:40 사용자) ✂ 자리 고정 = 세로줄 아래쪽, '5초 두 번 톡' 표시와 같은 높이(엄지 자리) */ void nearEnd;   /* (11/13) 예전: 24·58px 아래 */
          g.beginPath(); g.arc(X, Y, R, 0, Math.PI * 2); g.fillStyle = "rgba(255,110,199,.92)"; g.fill(); g.lineWidth = 2; g.strokeStyle = "#1a0714"; g.stroke();
          g.fillStyle = "#1a0714"; g.font = "bold 18px system-ui,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("✂", X, Y + 1); g.textAlign = "left"; g.textBaseline = "alphabetic";
          st.cutHit = { x: X, y: Y, r: R + 8, bar: cutSel ? null : sb }; } }
      if (st) st.qHit = null;
      if (full && st && st.map) {   // (11/18 18:25 사용자 '간주 중일 때처럼 박자 비트가 계속') 세로줄 위쪽에 박마다 커졌다 작아지는 주황 점 — 서버 박자(cv.beats) 우선, 없으면 반주 파형 추정
        // (12/11 사용자 '박자 공 타이밍이 사알짝 느린 감') 박 계산만 0.07초 앞당김 — 공이 커지는 순간이 소리와 맞게(점 위치는 그대로)
        const B = cv.beats && cv.beats.t, a = ((t) => { let a = null;
        if (B && B.length > 1) { let lo_ = 0, hi_ = B.length - 1; if (t >= B[0]) { while (hi_ - lo_ > 1) { const md = (lo_ + hi_) >> 1; if (B[md] <= t) lo_ = md; else hi_ = md; } const b0 = B[t >= B[hi_] ? hi_ : lo_], b1 = B[Math.min(B.length - 1, (t >= B[hi_] ? hi_ : lo_) + 1)], per = Math.max(0.25, Math.min(1.5, (b1 - b0) || 0.5)); if (t - b0 < 2) a = Math.max(0, 1 - (t - b0) / (per * 0.6)); } }
        else { const wv = typeof st.wave === "function" ? waveOf(st.wave()) : null; if (wv && wv.per) { const ph = ((t - wv.ph) % wv.per + wv.per) % wv.per; a = Math.max(0, 1 - ph / (wv.per * 0.6)); } }
        return a; })(t + 0.07);
        if (a != null) { const X_ = Math.round(xs0(t)); g.fillStyle = `rgba(255,159,90,${(0.3 + 0.7 * a).toFixed(2)})`; g.beginPath(); g.arc(X_, T + HP * 0.1, 5 + 5 * a, 0, 7); g.fill(); } }
      if (full && st && (st.ghostOn || st.dblHint) && st.map && !st.dragging && !st.mMode) {   // (12/11 사용자 '좌우 더블 터치 반투명' — 수강생 화면도) (11/18 18:23 사용자) 세로줄 왼쪽·오른쪽 아래에 연하게 '두 번 톡 = 5초' 표시(버튼 아님)
        const pz_ = !st.isPaused || st.isPaused(); if (pz_) { if (!st._pzAt) st._pzAt = performance.now(); } else st._pzAt = 0;   // (11/18 18:35 사용자) 멈췄을 때만 0.4초 페이드인
        const fa_ = st._pzAt ? Math.min(1, (performance.now() - st._pzAt) / 400) : 0;
        const X_ = Math.round(xs0(t)), yh = abvL(T + HP * 0.78, 24 + CHIP_H); g.save(); g.globalAlpha = TC(0.2, 0.6) * fa_;   /* (12/11 코덱스 P2) 라이트 모드 대비 */ if (fa_ > 0) { g.fillStyle = TC("#cfd5de", "#3a4250");   /* (12/11 코덱스 P2) 라이트 모드는 진한 색 */ g.font = "bold 15px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
        if (X_ - L > 90) { g.fillText(`⏪ ${DT_JUMP}초`, (L + X_) / 2, yh); g.font = "11px system-ui, sans-serif"; g.fillText("두 번 톡", (L + X_) / 2, yh + 16); g.font = "bold 15px system-ui, sans-serif"; }
        if (w - X_ > 90) { g.fillText(`${DT_JUMP}초 ⏩`, (X_ + w) / 2, yh); g.font = "11px system-ui, sans-serif"; g.fillText("두 번 톡", (X_ + w) / 2, yh + 16); }
        if (st.dblHint) { const cE_ = g.canvas, pE_ = cE_ && cE_.parentElement, mY_ = pE_ && pE_.clientHeight ? pE_.clientHeight / 2 - (cE_.offsetTop || 0) : T + HP * 0.5;   /* (12/11 사용자 그림 '재생 버튼과 겹치지 않게') 가운데 ▶(지름 76px) 바로 아래에 · 자리가 없으면 ▶ 위에 */
          let ym = Math.round(mY_ + 38 + 22); if (ym + 24 > yh - 22) ym = Math.round(mY_ - 38 - 34); if (ym > T + 24 && ym + 24 < yh - 22) {   /* (12/11 폰 화면에서 안 보임) 자리 계산을 느슨하게: ▶ 아래 · 처음 버튼 위 */ g.font = "bold 15px system-ui, sans-serif"; g.fillText("↔ 밀어서 이동", X_, ym); g.font = "11px system-ui, sans-serif"; g.fillText("두 손가락 = 확대·축소", X_, ym + 16); } } }   // (12/11 사용자 그림) 멈췄을 때 기준선 위(▶와 5초 안내 사이)에 좌우 밀기·핀치 표시
        if (st.dblHint && fa_ > 0) { const yk = Math.round(T + HP * 0.2); if (yk < T + HP * 0.5 - 70) { g.textAlign = "left"; g.font = "bold 15px system-ui, sans-serif"; g.fillText("👈 피아노 톡", L + 10, yk); g.font = "11px system-ui, sans-serif"; g.fillText("그 음 소리", L + 40, yk + 16); g.textAlign = "center"; } else if (HP > 140) { g.textAlign = "left"; g.font = "bold 13px system-ui, sans-serif"; g.fillText("👈 피아노 톡", L + 8, Math.round(T + 20)); g.textAlign = "center"; } }   /* (12/11 코덱스 P2) 낮은 그래프는 한 줄로 */   // (12/11 사용자) 실제 화면: 반투명 글자 그대로 · 피아노만 왼쪽을 가리키는 손가락
        st._ffAt = X_ - L > 90 ? { x: (L + X_) / 2, y: yh } : null;   // (12/11 사용자 '처음 버튼은 5초 뒤 안내 위로 정렬')
        g.restore(); }
      // (11/18 17:51 사용자 '들어본 직후 손가락을 많이 안 움직이고 고르기') 멈춰 있을 때 세로줄 아래(엄지 자리)에 '방금 지나간 음'·'지금 음' 단추 — 톡 = 그 음 고르기
      if (full && st && st.ghostOn && st.map && st.sel && !st.dragging && !st.mMode && kt) {   // (11/18 18:06 사용자 시안 B) 음을 고른 동안 그래프 아래 양 끝 [◀ 앞 음] [뒤 음 ▶] — 톡 = 그 음 고르기
        // (11/18 18:18 사용자 '다음 음이 아주 멀리 떨어져 있어도') 곡 전체에서 찾음 — 고른 음·고침이 바뀔 때만 다시 계산
        const s0 = st.sel, nk_ = s0.t0 + "|" + s0.t1 + "|" + (cv._fixes || []).length + "|" + ((cv._gh && cv._gh.key) || "").length;
        if (st._navK !== nk_) { const all_ = barsIn(cv, -1, 1e9).map(r => ({ t0: r.t0, t1: r.t1, c: r.c })).concat(ghostsOf(cv, kt).map(q => ({ ...q, ghost: true }))).filter(r => !selHit(s0, r));
          st._navK = nk_; st._nav = [all_.filter(r => r.t1 <= s0.t0 + 0.03).sort((a_, b_) => b_.t1 - a_.t1)[0] || null, all_.filter(r => r.t0 >= s0.t1 - 0.03).sort((a_, b_) => a_.t0 - b_.t0)[0] || null]; }
        const [pv, nx] = st._nav || [];
        const nm = (b_) => NAMES[((Math.round(b_.c / 100) % 12) + 12) % 12] + (Math.floor(Math.round(b_.c / 100) / 12) - 1), H_ = 38, Y = abvL(T + HP - 46, H_), hits = [];
        g.save(); g.font = "bold 16px system-ui, sans-serif"; g.textBaseline = "middle";
        const chip = (b_, side) => { const tx = side < 0 ? "◀ " + nm(b_) : nm(b_) + " ▶", tw = g.measureText(tx).width + 28, PX = Math.round(xs0(t)), x0 = Math.max(L + 6, Math.min(w - 6 - tw, side < 0 ? PX - 10 - tw : PX + 10));   /* (11/18 18:09 사용자) 세로줄(재생 위치) 양옆 가운데 쪽 */
          g.fillStyle = b_.ghost ? "rgba(190,196,206,.95)" : "rgba(255,184,107,.96)"; g.beginPath(); if (g.roundRect) g.roundRect(x0, Y, tw, H_, 19); else g.rect(x0, Y, tw, H_); g.fill();
          g.fillStyle = "#1a1206"; g.fillText(tx, x0 + 14, Y + H_ / 2 + 1); hits.push({ x: x0, y: Y, w: tw, h: H_, bar: b_, nav: true }); };
        if (pv) chip(pv, -1); if (nx) chip(nx, 1); g.restore(); if (hits.length) st.qHit = hits; }
      else if (full && st && st.ghostOn && !st.lyrEd && st.map && !st.dragging && !st.mMode && (!st.isPaused || st.isPaused()) && (st.tbars || []).length) { const mp = st.map, X = mp.L + (t - mp.t0) / Math.max(1e-6, mp.W8) * (mp.w - mp.L);
        const tb_ = st.tbars, cur_ = tb_.find(x => t >= x.t0 + 0.02 && t <= x.t1 - 0.02), prv_ = tb_.filter(x => x !== cur_ && x.t1 <= t + 0.02 && t - x.t1 < 2.5).sort((a_, b_) => b_.t1 - a_.t1)[0];
        const nm = (b_) => NAMES[((Math.round(b_.c / 100) % 12) + 12) % 12] + (Math.floor(Math.round(b_.c / 100) / 12) - 1), H_ = 30, Y = abvL(T + HP - 42, H_), hits = [];
        g.save(); g.font = "bold 14px system-ui, sans-serif"; g.textBaseline = "middle";
        const chip = (b_, side) => { const sel_ = st.sel && selHit(st.sel, b_); if (sel_) return; const tx = side < 0 ? "◀ " + nm(b_) : nm(b_), tw = g.measureText(tx).width + 22, x0 = side < 0 ? X - 8 - tw : X + 8;
          if (x0 < mp.L + 2 || x0 + tw > mp.w - 2) return; g.fillStyle = side < 0 ? "rgba(255,184,107,.95)" : "rgba(127,217,154,.95)"; g.beginPath(); if (g.roundRect) g.roundRect(x0, Y, tw, H_, 15); else g.rect(x0, Y, tw, H_); g.fill();
          g.fillStyle = "#14100a"; g.fillText(tx, x0 + 11, Y + H_ / 2 + 1); hits.push({ x: x0, y: Y, w: tw, h: H_, bar: b_ }); };
        if (prv_) chip(prv_, -1); if (cur_) chip(cur_, 1); g.restore(); if (hits.length) st.qHit = hits; }
      if (st && st.pulse && performance.now() - st.pulse.at < 700) {   // (11/06 22:02 사용자) 꾹 켜짐 표시를 더 크고 확실하게: 안쪽 채운 원 + 두 겹 퍼지는 고리(최대 반지름 ~90px)
        const k_ = (performance.now() - st.pulse.at) / 700, e_ = 1 - (1 - k_) ** 3, X_ = st.pulse.x, Y_ = st.pulse.y;
        g.beginPath(); g.arc(X_, Y_, 18 + 20 * e_, 0, Math.PI * 2); g.fillStyle = `rgba(255,184,107,${0.32 * (1 - k_)})`; g.fill();
        g.beginPath(); g.arc(X_, Y_, 20 + 70 * e_, 0, Math.PI * 2); g.strokeStyle = `rgba(255,184,107,${0.95 * (1 - k_)})`; g.lineWidth = 5 * (1 - k_) + 1.5; g.stroke();
        if (k_ > 0.15) { const k2 = (k_ - 0.15) / 0.85, e2 = 1 - (1 - k2) ** 3; g.beginPath(); g.arc(X_, Y_, 20 + 50 * e2, 0, Math.PI * 2); g.strokeStyle = `rgba(255,226,191,${0.7 * (1 - k2)})`; g.lineWidth = 3; g.stroke(); } }   // 꾹 0.6초 켜짐 표시(진동 없는 기기용)
      if (st && st.advOn && st._adv) for (const d of st._adv.ne.global.draw || []) { if (d.t1 < t0 || d.t0 > t0 + W8) continue;   // 펜으로 그린 선(점선 주황) — 펜 도구로 톡 하면 지움
        g.save(); g.setLineDash([5, 4]); g.strokeStyle = "rgba(255,184,107,.9)"; g.lineWidth = 2; g.beginPath(); d.pts.forEach((q, i) => { const X = xs(q[0]), Y = y(q[1]); if (i) g.lineTo(X, Y); else g.moveTo(X, Y); }); g.stroke(); g.restore(); }
      if (st && st.penPts && st.penPts.length > 1) { g.save(); g.strokeStyle = "#ffb86b"; g.lineWidth = 3; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); st.penPts.forEach((q, i) => { const X = xs(q[0]), Y = y(q[1]); if (i) g.lineTo(X, Y); else g.moveTo(X, Y); }); g.stroke(); g.restore(); }
      if (st) st.mHdl = null;
      if (st && st.msel && st.advOn && st.mStr && !st.mSelecting) {   // (11/12 18:15~20:23 사용자 시안 고) 다 고른 뒤: 분홍 범위·세로선 없이 고른 음표 = 보라 · 손잡이 3개는 음표 아래(손가락이 음표를 안 가리게)
        const its = bars.filter(b => b.t0 < st.msel[1] && b.t1 > st.msel[0]).map(b => tb.find(q => Math.abs(q.t0 - b.t0) < 0.02) || b);
        for (const b of its) { g.fillStyle = "rgba(169,116,255,.88)"; g.fillRect(b.x0, b.y - b.h / 2, Math.max(3, b.x1 - b.x0), b.h); g.strokeStyle = "#e3d4ff"; g.lineWidth = 2; g.strokeRect(b.x0 - 1, b.y - b.h / 2 - 1, Math.max(4, b.x1 - b.x0 + 2), b.h + 2); }
        if (its.length) { const f_ = its.reduce((a_, b_) => (b_.x0 < a_.x0 ? b_ : a_)), l_ = its.reduce((a_, b_) => (b_.x1 > a_.x1 ? b_ : a_)), R = HANDLE_R, hh = 24, P = "#e3d4ff", PA = "#ffb86b";
          const below = (b) => { let y_ = b.y + b.h / 2 + 30; if (y_ + 13 > T + HP - 2) y_ = b.y - b.h / 2 - 30; return y_; };   // (11/13 C안) 단일 음 손잡이와 같은 모양·자리
          const yl = below(f_), yr = below(l_), lx = f_.x0, rx = l_.x1, act = st.mAct || "";
          const arrowP = (x, yy, dir, on, bx, by) => { g.fillStyle = on ? PA : "rgba(227,212,255,.6)"; g.fillRect(bx - 0.75, Math.min(by, yy), 1.5, Math.abs(yy - by));
            g.beginPath(); g.arc(x, yy, 13, 0, Math.PI * 2); g.fillStyle = on ? PA : P; g.fill(); g.lineWidth = 3; g.strokeStyle = on ? "#c06a10" : "#8f5cff"; g.stroke();
            g.fillStyle = "#2a1450"; g.font = "bold 15px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(dir < 0 ? "‹" : "›", x, yy + 1); g.textAlign = "left"; };
          arrowP(lx, yl, -1, act === "l", f_.x0, f_.y); arrowP(rx, yr, 1, act === "r", l_.x1, l_.y);
          const lo = its.reduce((a_, b_) => (b_.y > a_.y ? b_ : a_)), hi = its.reduce((a_, b_) => (b_.y < a_.y ? b_ : a_)), px_ = (f_.x0 + l_.x1) / 2;   // ↕ = 가장 낮은 음 아래(자리 없으면 가장 높은 음 위)
          let py = Math.max(yl, yr, lo.y + lo.h / 2 + hh / 2 + 10) + 4; if (py + 16 > T + HP - 2) py = Math.min(hi.y - hi.h / 2 - 26, yl - hh, yr - hh);
          g.fillStyle = act === "p" ? PA : P; g.beginPath(); const kw = 20, kh = 15; g.moveTo(px_ - kw + kh, py - kh); g.arcTo(px_ + kw, py - kh, px_ + kw, py + kh, kh); g.arcTo(px_ + kw, py + kh, px_ - kw, py + kh, kh); g.arcTo(px_ - kw, py + kh, px_ - kw, py - kh, kh); g.arcTo(px_ - kw, py - kh, px_ + kw, py - kh, kh); g.closePath(); g.fill(); g.lineWidth = 2; g.strokeStyle = "#0b0d11"; g.stroke();
          g.fillStyle = "#2a1450"; g.font = "bold 16px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("↕", px_, py + 1); g.textAlign = "left";
          st.mHdl = { l: { x: lx, y: yl, r: R + 9 }, r: { x: rx, y: yr, r: R + 9 }, p: { x: px_, y: py, r: 26 }, le: { x: f_.x0, y: f_.y, r: 16 }, re: { x: l_.x1, y: l_.y, r: 16 } }; } }
      else if (st && st.msel) { const a = xs(st.msel[0]), b2 = xs(st.msel[1]), gr_ = !st.advOn, MC = gr_ ? "#7fd99a" : "#ff6ec7";   // (11/06 22:54 사용자 시안 ③) 기본 모드 = 초록(한마디용) · 동그라미 손잡이 · 고급 = 분홍(고치기용) · ‖ 손잡이
        g.fillStyle = gr_ ? "rgba(127,217,154,.10)" : "rgba(255,110,199,.14)"; g.fillRect(a, T, Math.max(2, b2 - a), HP); g.fillStyle = MC; g.fillRect(a, T, 2, HP); g.fillRect(b2 - 2, T, 2, HP);
        if (gr_) { /* 손잡이·💬 표시는 맨 위에(노란 칠에 안 가리게) — 아래 '기본 모드 구간 손잡이' */ }
        else { const gy = T + HP / 2 - 15; g.fillRect(a - 5, gy, 12, 30); g.fillRect(b2 - 8, gy, 12, 30); g.fillStyle = "#1a0714"; for (const gx of [a + 1, b2 - 2]) { g.fillRect(gx - 2, gy + 7, 1.5, 16); g.fillRect(gx + 1, gy + 7, 1.5, 16); } }   // (손잡이: 잡고 끌면 범위 조절)
        for (const b of bars.concat(tb)) if (b.t0 < st.msel[1] && b.t1 > st.msel[0]) { g.strokeStyle = MC; g.lineWidth = 2; g.strokeRect(b.x0 - 1, b.y - b.h / 2 - 1, Math.max(4, b.x1 - b.x0 + 2), b.h + 2); }
        if (!gr_ && st.mStr) { const its = bars.filter(b => b.t0 < st.msel[1] && b.t1 > st.msel[0]).map(b => tb.find(q => Math.abs(q.t0 - b.t0) < 0.02) || b);   // (11/12 15:55 사용자) 첫 음 앞 끝·끝 음 뒤 끝 = 잡는 자리(밝은 막대)
          if (its.length) { const f_ = its.reduce((a_, b_) => (b_.x0 < a_.x0 ? b_ : a_)), l_ = its.reduce((a_, b_) => (b_.x1 > a_.x1 ? b_ : a_)); g.fillStyle = "#ffe3f1"; g.fillRect(f_.x0 - 2, f_.y - f_.h / 2 - 4, 6, f_.h + 8); g.fillRect(l_.x1 - 4, l_.y - l_.h / 2 - 4, 6, l_.h + 8); } } }
    }
    // (11/14 18:37 사용자 시안 B) 두 선 사이 노랑 칠은 없앰 — 많이 고친 음에만 ▲▼ 표시(아래)
    const HI = full ? hiOf(cv) : null, BAD = badOf(cv), inBad = (tt) => { for (const r of BAD) if (tt >= r[0] - 0.02 && tt <= r[1] + 0.02) return true; return false; };   // (12/02 사용자 '청감상 안 튀는데 선이 튐') 서버가 '추적 오류(튄 점)'로 판정한 구간은 선을 끊음
    const line = (kk, color, wd) => {
      g.strokeStyle = color; g.lineWidth = wd; g.lineJoin = "round"; g.lineCap = "round"; g.beginPath();
      const runs = []; let cur = null, prev = null, pv = 0;
      for (const p of vis) { if (p[kk] == null || p[1] == null || (BAD.length && inBad(p[0]))) { cur = null; prev = null; continue; } if (!cur || prev == null || p[0] - prev >= 0.13 || (p[0] - prev > 0.06 && Math.abs(p[1] - pv) > 250)) { cur = []; runs.push(cur); } cur.push(p); prev = p[0]; pv = p[1]; }   // (12/02 코덱스·안티그라비티 공통) 소리 끊긴 틈 양쪽 높이가 2.5반음 넘게 다르면 잇지 않음(없는 가시·경사 방지)
      // (12/02 코덱스·안티그라비티 검토 후) 끊긴 자리 바로 옆 끝 1~2점(0.08초 이하)이 안쪽 높이(5점 중앙값)보다 2.5반음 넘게 벗어나면 그리지 않음 — 숨·자음 직전 추적 흔들림(윈드 서버 실측: 그 자리 유성 확률 0.01~0.09). 화면만, 소리·자료는 그대로
      const md5 = (a_) => { const v = a_.map(q => q[1]).sort((x, y_) => x - y_); return v[v.length >> 1]; };
      for (const r of runs) for (let side = 0; side < 2; side++) for (let n = 0; n < 2 && r.length > 5; n++) {
        const e = side ? r[r.length - 1] : r[0], inner = side ? r.slice(-7, -2) : r.slice(2, 7), e2 = side ? r[r.length - 2] : r[1];
        if (inner.length < 3 || Math.abs(e[1] - md5(inner)) <= 250 || (!side && e[1] < md5(inner))) break;   // 시작 쪽은 위에서 떨어지는 것만(아래에서 긁어 올리는 시작은 진짜 습관이라 그대로)
        if (Math.abs(e2[1] - md5(inner)) > 250 && Math.abs(e2[0] - e[0]) <= 0.045) { if (side) r.splice(-2, 2); else r.splice(0, 2); break; }
        if (side) r.pop(); else r.shift(); }
      for (const r of runs) {
        let P = null;
        if (HI && r.length > 1) {   // 촘촘한 원음 높이로 같은 구간을 다시 그림(보정 후 = 그 자리 보정량을 더함)
          const fps = cv.hi.fps, a = Math.ceil(r[0][0] * fps), b = Math.floor(r[r.length - 1][0] * fps); P = []; let j = 0;
          for (let i = a; i <= b; i++) { const tt = i / fps, hv = HI[i]; if (hv == null || (BAD.length && inBad(tt))) continue; while (j < r.length - 2 && r[j + 1][0] < tt) j++;
            const p = r[j], q = r[j + 1], f = q[0] > p[0] ? Math.min(1, Math.max(0, (tt - p[0]) / (q[0] - p[0]))) : 0, sh = kk === 1 ? 0 : (p[kk] - p[1]) * (1 - f) + (q[kk] - q[1]) * f;
            const base = (p[1] * (1 - f) + q[1] * f), v = Math.abs(hv - base) > 150 ? base : hv;   // 촘촘한 값이 크게 다르면(옥타브 오인식 등) 화면 점을 따름
            P.push([xs(tt), y(v + sh), tt]); }
          if (P.length < 2) P = null; }
        const Q = P || r.map(p => [xs(p[0]), y(p[kk]), p[0]]);
        smoothPath(g, Q); }
      g.stroke();
    };
    if (full && cv.back && Array.isArray(cv.back.pts) && cv.back.pts.length) {   // (12/14 사용자 '코러스 라인은 반투명 회색 블롭과 회색 라인' → 선만 → '회색으로 · 선 35% · 블롭 다시 살리고 20%') → '핑크로 라인과 블롭 · 외곽선 없이' · 보기만 — 고르기·끌기 대상 아님
      const O = (k && cv._bkO) || cv.back /* 보정 전(p0)은 부른 그대로의 화음 */, a_ = t0 - 2, b_ = t0 + W8 + 2; g.save();
      const OM = cv._lyOf ? (() => { const L_ = cv._lyOf, e = L_._tedits; return e && e.length ? tmapOf(e, L_.pts.length ? +L_.pts[L_.pts.length - 1][0] + 2 : 600) : null; })() : k ? O.tmap : null, xg = OM && OM.length > 2 ? (tt) => xs0(mapT(tt, OM)) : xs0;   /* (12/14) 메인과 화음은 따로 옮겨짐 → 뒤에 깔린 쪽은 자기 시간표로 */
      const mn_ = !!cv._lyOf;   /* 화음 보기에서 뒤에 깔리는 건 메인 = 회색(핑크는 늘 화음) */ g.fillStyle = mn_ ? TC("rgba(205,211,220,.20)", "rgba(20,24,34,.20)") : TC("rgba(255,120,180,.12)", "rgba(225,40,125,.12)");
      for (const r of O._runs || (Object.defineProperty(O, "_runs", { value: noteRuns(O) }), O._runs)) { if (r.b < a_ || r.n < 3) continue; if (r.a > b_) break; const X0 = xg(r.a), Y0 = y(r.c + 50), W_ = Math.max(3, xg(r.b + 0.04) - X0), H_ = y(r.c - 50) - Y0;
        g.beginPath(); g.roundRect(X0, Y0, W_, H_, Math.min(5, W_ / 2, H_ / 2)); g.fill(); }
      g.strokeStyle = mn_ ? TC("rgba(205,211,220,.35)", "rgba(78,86,100,.35)") : TC("rgba(255,120,180,.25)", "rgba(225,40,125,.25)"); g.lineWidth = 2.2; g.lineJoin = "round"; g.lineCap = "round"; g.beginPath();
      const H = hiOf(O), f_ = H ? O.hi.fps : 0, Sh = cv._lyOf || !k ? null : backShift(O), sf_ = O.fps || 25; let run = []; const fl = () => { if (run.length > 1) smoothPath(g, run); run = []; }; let pc = 0;
      if (H) for (let i = Math.max(0, Math.floor(a_ * f_)); i < Math.min(H.length, b_ * f_); i++) { let c = H[i]; if (c == null) { fl(); continue; } if (Sh) c += Sh.get(Math.round(i / f_ * sf_)) || 0; if (run.length && Math.abs(c - pc) > 250) fl(); run.push([xg(i / f_), y(c), i / f_]); pc = c; }
      fl(); g.stroke(); g.restore(); }
    if (k) {   // (11/14 18:37 사용자 시안 B) 보정 후 = 굵게 + 검은 테두리 · 부른 음 = 가늘고 흐리게
      line(k, C_HALO, full ? 5.5 : 3.6); line(k, C_AFTER, full ? 3 : 2);
      // (12/03 사용자 '보정 전 라인이 너무 안 보임 · 적당히 보여야') 부른 음 점선을 보정 선 '위'에, 조금 굵게(1.8→2.0)·점선 사이 넓게(틈으로 주황이 보이게) — 겹친 곳에서도 보이되 보정 선을 가리지 않게
      /* (12/03 사용자 '반대편 라인도 잘 보이게' 시안 B) 반대편 = 동글 점 + 어두운 테두리 */ if (!(st && (st.noRaw || st.solo))) { g.globalAlpha = 0.8; line(1, TC(C_RAW, C_RAW_LT), full ? 1.7 : 1.3); g.globalAlpha = 1; }   /* (12/10 사용자 '보정 후는 주황') 공유(보정 후만)는 부른 음 자리도 보정 후 값이라 겹친 청록이 주황을 녹색으로 물들임 → 안 그림 */   /* (12/05 사용자 시안 A → 반투명 80%·굵기 85%) 반대편 = 테두리 없는 가는 일반 선 */   // 부른 음 = 점선(색 없이도 구분 — 코덱스·안티그라비티 공통 권고)
    } else {   // (11/14 18:41 사용자) 보정 전으로 들을 때 = 거꾸로: 부른 음 굵게 + 보정 후는 얇은 하늘선
      const kB = col(cv, (st && st.lvDef) || 2) || col(cv, (cv.levels || [])[0]);
      line(1, C_HALO, full ? 5.5 : 3.6); line(1, TC(C_RAW_SKY, C_RAW_SKY_LT), full ? 3 : 2);   /* (12/14 사용자 시안 B '보정 전으로 볼 때 굵은 선은 밝은 하늘') */
      if (kB && !(st && st.solo)) { g.globalAlpha = 0.8; line(kB, C_AFTER, full ? 1.7 : 1.3); g.globalAlpha = 1; } }   // (12/05 사용자 시안 A) 반대편 = 테두리 없는 가는 일반 선
    g.restore();
    if (lane) {   // 고친 양 줄
      const top = 2, mid = top + (lane - 4) / 2, half = (lane - 6) / 2;
      g.fillStyle = TC("#151920", "#bbbfc6"); g.fillRect(L, top, w - L, lane - 4); g.fillStyle = TC("#2c3440", "#979da7"); g.fillRect(L, Math.round(mid), w - L, 1);
      g.fillStyle = TC("#d6dde6", "#1f252d"); g.font = (full ? "800 12px" : "700 9px") + " system-ui, sans-serif"; g.textBaseline = "middle"; g.fillText("고친 양", 2, mid); g.textBaseline = "alphabetic";   // (12/31 사용자 '고친 양 글씨 좀 더 잘 보이게 다크/라이트') 흐린 회색 → 밝은/진한 글자·굵게
      if (full && lane >= 56) { g.fillText("높게", 4, top + 8); g.fillText("낮게", 4, top + lane - 12); }
      const bw = Math.max(1.5, (w - L) / (W8 * (cv.fps || 25)) * 0.8);
      for (const p of vis) { const X = xs(p[0]); if (X < L || X > w) continue; const d = p[k] - p[1]; if (Math.abs(d) < 2) continue;
        const hh = Math.max(-half, Math.min(half, -d / 50 * half)); g.fillStyle = Math.abs(d) <= 15 ? TC("#5b6573", "#9aa1ab") : hh > 0 ? TC("#ffd27a", "#e09a00") : TC("#9cc3ff", "#4f86d6"); g.fillRect(X, hh > 0 ? mid - hh : mid, bw, Math.abs(hh)); }   // 높게 부른 곳 = 위·노랑, 낮게 = 아래·파랑
    }
    // (10/31 15:38 사용자) 세로줄 오른쪽(아직 안 부른 쪽)도 어둡게 하지 않음 — 음정 선이 끝까지 같은 밝기
    if (WB && st) { if (drawWave(g, cv, st, xs0, t0, W8, L, w, T + H, WB, t)) st._waveAt = { top: T + H, h: WB }; }   // 파형 띠(재생 세로줄은 아래에서 띠 끝까지 이어 그림)
    if (!(st && st.noHead)) { g.fillStyle = TC("#e9ecf2", "#2a2f38"); g.fillRect(Math.round(xs0(t)) - 1, 2, 2.5, h - 4); }   /* noHead = 공유 로딩 화면 예시(세로 줄 없음) */   // 재생 시각은 이미 옮겨진 소리의 시각 → 고정 좌표   // (10/31 15:34 사용자) 지금 세로줄 = 주황
    // (12/10 사용자 '반음 높게/낮게 불렀어요는 아예 모든 곳에서 빼자 — 거추장스러움', 코덱스도 숨김 추천) 재생 중 말풍선 없음 — 아래 높게·낮게 막대로
    let tagB = T + 8 + (full ? 22 : 16) + (st && st.teacher ? (full ? 16 : 12) : 0);   // 말풍선 자리 고정: '높게/낮게' 표시가 떴다 사라져도 말풍선은 안 움직임(10/30 16:18 사용자)
    // (11/02 15:15 사용자 '왜 안 보여?') 지금 화면에 부른 음이 없으면(전주·간주) 다음 노래 시각을 알려 줌 — 작은 화면은 톡 하면 그 자리로
    if (st) st.gapNext = null;
    const kt_ = tgCol(cv), sung_ = (p) => p && (kt_ ? p[kt_] != null : (p[1] != null || p.slice(2).some(v => v != null)));   // (11/26 사용자 '아직 안 살아남') 전주·간주의 잡음(반주 새어 들어온 높이)은 정음이 없음 → 정음 있는 점만 노래로   // (11/25 사용자 '보컬 건너뛰는 버튼이 사라짐') 소리 높이 없는 점(무음 칸)까지 '노래'로 쳐서 전주·간주를 못 알아보던 것
    if (!vis.some(sung_) && (cv.pts || []).length) {
      const nx = (cv.pts || []).find(p => p[0] > t + 0.3 && sung_(p)), pv = nx ? null : (cv.pts || []).at(-1);
      if (nx && st) st.gapNext = nx[0];
      const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
      const msg = nx ? `♪ 노래는 ${mmss(nx[0])}부터${full ? "" : " · 톡 하면 그 자리로"}` : pv ? "♪ 노래가 끝났어요" : "";
      if (full && nx && st) { introDraw(g, cv, st, t, nx, { L, w, T, HP, t0, W8, y, kt }); }
      else if (msg) { g.save(); g.font = (full ? "bold 16px" : "bold 13px") + " system-ui, sans-serif"; g.textAlign = "center"; const mx = L + (w - L) / 2, my = T + HP / 2, tw = g.measureText(msg).width;
        g.fillStyle = "rgba(17,20,26,.88)"; g.fillRect(mx - tw / 2 - 10, my - 15, tw + 20, 30); g.fillStyle = "#ffe066"; g.fillText(msg, mx, my); g.restore(); }
    }
    // (12/10 사용자 '가사를 띄워 줄 수 있어?') 가사: 그래프 아래쪽에 지금 줄(부른 낱말 = 주황) + 다음 줄(흐리게) — cv.lyr.lines = [[시작, 끝, [[낱말 시작, 낱말], …]], …] (윈드 서버가 보컬에 맞춘 낱말 시각)
    if (full && cv.lyr && Array.isArray(cv.lyr.lines) && cv.lyr.lines.length && !(st && st.lyrOff) && lyrLines(cv).length) {
      // (12/10 사용자 '다음 줄이 미리 올라와 대기 · 윗줄은 끝나자마자 사라지지 않게 · 위아래 빈 텀 없이 · 흰 상자는 깜빡이지 않게')
      //  윗줄 = 시작(0.25초 앞)이 지난 마지막 줄 — 다음 줄이 시작할 때까지 그대로(다 부른 줄은 주황 그대로) · 아랫줄 = 그다음 줄 늘 대기
      //  첫 줄 전·긴 간주(윗줄 끝난 지 3초↑, 다음 줄까지 5초↑)는 다음 줄을 미리 윗줄 자리에(아직 안 부름 = 흰 글씨) · 상자는 가사가 있는 동안 늘 그대로
      // (12/10 사용자 '아래줄이 올라오는 타이밍을 0.5초 더 당겨 · 올라오는 애니') 줄 바뀜 = 시작 0.75초 앞 · 아랫줄이 0.28초 동안 윗자리로 미끄러져 커지고 옛 윗줄은 위로 흐려짐
      const LEAD = 1.3, TR = 0.6;   // (12/10 사용자 '좀 더 감성적인 애니') 0.6초 동안 낱말이 하나씩 부드럽게 떠오름(흐림→또렷)
      const LN = lyrLines(cv); let ci = -1;   /* (12/10 코덱스) 줄 시각이 뒤섞여 와도 시작 순서대로 */ 
      // (12/10 사용자 '타이밍이 제각각 — 어떤 데는 맞고 어떤 데는 너무 급하게') 줄 끝 시각(정렬이 들쭉날쭉)은 안 쓰고 늘 같은 규칙:
      //   다음 줄 첫 낱말 1.3초 앞 · 단 윗줄 마지막 낱말이 시작한 지 0.8초는 지나서 · 그래도 다음 줄 0.3초 앞보다 늦지 않게
      const LW = (l) => { const ws = Array.isArray(l[2]) && l[2].length ? l[2] : null, v = ws ? +ws[ws.length - 1][0] : +l[0]; return isFinite(v) ? v : +l[0]; };
      const ES = (j) => { const a = LN[j][0] - LEAD, p_ = LN[j - 1]; return p_ ? Math.min(LN[j][0] - 0.3, Math.max(a, LW(p_) + 0.8)) : a; };
      for (let j = 0; j < LN.length; j++) { if (t >= ES(j)) ci = j; else break; }
      // (12/19 사용자 '코덱스 안으로 바꿔' · [73] 코덱스) 첫 줄은 시작 1.3초 앞부터만 · 줄이 끝나고 3초 지나면(긴 간주·마지막 줄 뒤) 다음 줄 1.3초 앞까지 가사 숨김 — 상자는 그대로(깜빡임 없이)
      //   예전: 첫 줄 전·긴 간주에 다음 줄을 미리 띄움 → 앞부분 가사가 빠진 클립에서 아직 안 부른 줄이 30초 동안 떠 '엉뚱한 가사'로 보였음
      const early = false, hide = ci < 0 || t > LN[ci][1] + 3;
      const cur = hide ? null : LN[ci] || null, nxt = hide ? null : LN[ci + 1] || null, prv = !hide && ci > 0 ? LN[ci - 1] : null;
      const ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, x))), pr = prv && cur ? ease((t - ES(ci)) / TR) : 1;   // 0→1 줄 바뀜 애니
      {
        // (12/10 사용자 '44로 하고 조금만 테두리를 줘서 더 두껍게') 가사 글꼴 = 나눔손글씨 다시 시작해(OFL, 앱에 들어 있음 · 자주 쓰는 한글 2,350자만) · 같은 색 테두리로 굵게 · 손글씨라 1.3배
        const HW = lyrFontOk(cv), K = (HW ? HW.k : 1) * 1.2,   /* (12/10 사용자 '위아래 모두 120%') */ fs = Math.max(15, Math.min(19, (w - L) / 22)) * K, fs2 = Math.round(fs * 0.72), bh = fs + fs2 + 22 - (HW ? 4 : 0), by = T + HP - bh - 6, cx = (L + w) / 2;
        const y1 = by + 10 + fs / 2 - (HW ? 2 : 0), y2 = by + bh - 8 - fs2 / 2, FF = cv.lyrFont || (HW ? HW.ff : "system-ui, sans-serif"), WT = HW ? HW.wt : "800", WT2 = HW ? HW.wt : "600";
        const ink = (s_, x, yy, size) => { if (HW && (HW.id === "dasi" || HW.id === "dodum")) {   /* (12/14 사용자 '기본 손글씨·고운돋움 외의 글꼴은 테두리 강화 빼자') */ g.lineJoin = "round"; g.lineWidth = Math.max(0.8, size * 0.04); g.strokeStyle = g.fillStyle; g.strokeText(s_, x, yy); } g.fillText(s_, x, yy); };
        if (st) st._lyrBox = { x: L + 6, y: by, w: w - L - 12, h: bh, mid: (y1 + y2) / 2 + 2, cur, nxt }; if (st && st.lyrBoxAt) st.lyrBoxAt(st._lyrBox);   // 가사 모드에서 톡 = 글 고치기
        g.save(); g.fillStyle = TC("rgba(10,12,16,.78)", "rgba(255,255,255,.86)"); g.beginPath(); if (g.roundRect) g.roundRect(L + 6, by, w - L - 12, bh, 12); else g.rect(L + 6, by, w - L - 12, bh); g.fill();
        if (st && st.lyrMenu && !st.lyrEd) { g.fillStyle = TC("rgba(236,239,243,.75)", "rgba(28,32,39,.6)"); for (const q of [-6, 0, 6]) { g.beginPath(); g.arc(w - 13, by + bh / 2 + q, 1.8, 0, Math.PI * 2); g.fill(); } }   // 눌러서 메뉴(글자는 여기까지 안 옴)
        g.save(); g.beginPath(); g.rect(L + 6, by, w - L - 12, bh); g.clip();
        g.textBaseline = "middle"; g.textAlign = "left";
        const BL = false, STG = 0;   /* (12/10 버벅임) 흐림 필터는 폰에서 무거워 뺌 — 투명도로만 */   /* (12/10 사용자 '앞 글자부터 차례로 말고 줄이 동시에') */   // 흐림 효과(안 되는 기기는 그냥 흐려지기만) · 낱말 사이 시차
        const wave = (p0, k, n) => ease(p0 * (1 + STG * (n - 1)) - STG * k);   // 낱말 k의 진행(앞 낱말부터 차례로)
        const drawLine = (ln, yy, size, alpha, sung, wa) => {   // 낱말별로 부른 만큼 주황(낱말 안은 글자 단위 — 끝 글자가 길게 끄는 동안 천천히 차오름)
          const ws = Array.isArray(ln[2]) && ln[2].length ? ln[2] : [[ln[0], String(ln[2] || "")]]; g.font = `${WT} ${size}px ${FF}`; g.globalAlpha = alpha;
          const parts = ws.map(x => String(x[1])), mw = () => parts.reduce((a, s_) => a + g.measureText(s_).width, 0) + g.measureText(" ").width * (parts.length - 1), room = w - L - 32;
          let tw = mw(); if (tw > room) { size = size * room / tw; g.font = `${WT} ${size}px ${FF}`; tw = mw(); }   // 긴 줄은 상자에 맞게 줄임
          const sp = g.measureText(" ").width;
          let x = Math.max(L + 14, cx - tw / 2);
          ws.forEach((q, k) => { const s_ = parts[k], ww = g.measureText(s_).width, nx = ws[k + 1] ? ws[k + 1][0] : ln[1];
            const an = wa ? wa(k, ws.length) : null, yy0 = yy; if (an) { yy = yy0 + an[0]; g.globalAlpha = alpha * an[1]; if (BL) g.filter = an[2] > 0.05 ? `blur(${an[2].toFixed(2)}px)` : "none"; }
            g.fillStyle = TC("#eceff3", "#1c2027"); ink(s_, x, yy, size);
            if (sung && t >= q[0]) { const n = Math.max(1, [...s_].length), [d, d0] = wordLen(cv, LN, LN.indexOf(ln), ln, ws, k, +q[0], nx);
              const W_ = EN_RE.test(s_) ? sylWord(cv, q, +q[0], d0, d) : null, b_ = W_ ? W_.bd : cv.lyr.late ? lateBd(cv, q, [...s_], sylBd(q, n, q[0] + d) || charBoundsX(cv, q[0], q[0] + d0, q[0] + d, n)) : sylBd(q, n, q[0] + d);
              const ch = charProg(cv, b_ && cv.lyr.late ? b_[0] : q[0], q[0] + d, n, t, q[0] + d0, b_);   // (12/10 사용자 '그대만을이 미리 지나갔다 멈췄다 다시') 글자 경계 = 그 낱말 안 실제 음 시작(없으면 고르게)
              const cs = [...s_], ci2 = Math.min(n, Math.floor(ch)), wPre = g.measureText(cs.slice(0, ci2).join("")).width, wCh = ci2 < n ? g.measureText(cs[ci2]).width : 0, fw = Math.min(ww, wPre + wCh * (ch - ci2));
              g.save(); g.beginPath(); g.rect(x, yy - size, fw, size * 2); g.clip(); g.fillStyle = TC("#ffaa00", "#e07800"); ink(s_, x, yy, size); g.restore(); }   // 부른 곳은 따뜻하게 살짝 번짐
            if (an) yy = yy0; x += ww + sp; });
          g.globalAlpha = 1; if (BL) g.filter = "none"; };
        const lineTxt = (ln) => { const s2 = Array.isArray(ln[2]) ? ln[2].map(x => x[1]).join(" ") : String(ln[2] || ""); return s2.length > 40 ? s2.slice(0, 39) + "…" : s2; };
        const drawSmall = (ln, yy, alpha) => { g.font = `${WT2} ${fs2}px ${FF}`; g.textAlign = "center"; g.globalAlpha = alpha; g.fillStyle = TC("rgba(236,239,243,.55)", "rgba(28,32,39,.5)"); ink(lineTxt(ln), cx, yy, fs2); g.textAlign = "left"; g.globalAlpha = 1; };
        const p0 = prv && cur ? Math.max(0, Math.min(1, (t - ES(ci)) / TR)) : 1;
        // 옛 윗줄: 낱말마다 차례로 위로 날아가며 흐려지고 번짐 · 새 줄: 아랫자리에서 낱말마다 차례로 떠올라 커지고 진해짐 · 다음 줄: 아래에서 천천히 스며 나옴
        if (p0 < 1 && prv) drawLine(prv, y1, fs, 1, true, (k, n) => { const q = wave(p0, k, n); return [-(fs * 0.9) * q, 1 - q, 4 * q]; });
        if (cur) { if (p0 < 1) drawLine(cur, y1, fs2 + (fs - fs2) * pr, 1, true, (k, n) => { const q = wave(p0, k, n); return [(y2 - y1) * (1 - q), 0.55 + 0.45 * q, 0]; }); else drawLine(cur, y1, fs, 1, !early); }
        if (nxt) { if (BL && pr < 1) g.filter = `blur(${(3 * (1 - pr)).toFixed(2)}px)`; drawSmall(nxt, y2 + (bh * 0.3) * (1 - pr), pr); if (BL) g.filter = "none"; }
        g.restore();
        g.restore(); } }
    if (st && (st.notesHidden || popM)) { st.hits = []; st.popNH = (popM || (full && st.advOn)) ? drawFlags(g, st, t, xs, L, w, T, HP, vis, y, popM ? !st.notesHidden : !!st.advNotes) : null; }   // (11/26 사용자) 강사: 핸들은 늘 보임 · 💬 피드백 체크 = 내용(말풍선)도 · 수강생: 체크 없이 늘 둘 다
    else if (st) { let oy0 = 1e9, oy1 = -1e9; for (const p of vis) { for (const kk of [1, k]) { if (!kk || p[kk] == null) continue; const Y = y(p[kk]); if (Y < oy0) oy0 = Y; if (Y > oy1) oy1 = Y; } }   // 지금 화면의 음정선 높이 범위
      drawNotes(g, st, t, xs, L, w, T, H, full, tagB, oy0 <= oy1 ? [oy0, oy1] : null, vis, y); }
    if (full && st && st.msel && !st.advOn && st.map) {   // (11/07) 기본 모드 구간 손잡이(초록 동그라미)·💬 표시 = 다른 그림 위에
      const mp = st.map, xs2 = (tt) => mp.L + (tt - mp.t0) / Math.max(1e-6, mp.W8) * (mp.w - mp.L), a = xs2(st.msel[0]), b2 = xs2(st.msel[1]), MC = "#7fd99a", gy = T + HP / 2;
      for (const [gx, dir] of [[a + 1, -1], [b2 - 1, 1]]) { if (gx < mp.L - 14 || gx > mp.w + 14) continue; g.beginPath(); g.arc(gx, gy, 13, 0, Math.PI * 2); g.fillStyle = MC; g.fill(); g.lineWidth = 2; g.strokeStyle = "#0b1a10"; g.stroke();
        g.fillStyle = "#0b1a10"; g.beginPath(); g.moveTo(gx + dir * 5, gy); g.lineTo(gx - dir * 3, gy - 5); g.lineTo(gx - dir * 3, gy + 5); g.closePath(); g.fill(); }
      if (b2 - a > 40 && typeof st.onAddRange === "function") { const lab = b2 - a >= 120 ? "💬 톡 = 피드백" : "💬", cx = Math.max(mp.L + 30, Math.min(mp.w - 30, (a + b2) / 2)), ty = T + HP - 26; g.font = "bold 12.5px system-ui, sans-serif"; const tw = g.measureText(lab).width + 20;
        g.fillStyle = MC; g.beginPath(); if (g.roundRect) g.roundRect(cx - tw / 2, ty - 12, tw, 24, 12); else g.rect(cx - tw / 2, ty - 12, tw, 24); g.fill(); g.fillStyle = "#0b1a10"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(lab, cx, ty + 1); g.textAlign = "left"; g.textBaseline = "alphabetic"; } }
    if (full && st && st.kbDown != null) {   // (11/02 16:28 사용자) 누른 건반은 손가락에 가려서 → 오른쪽에 음 이름 말풍선
      const m = st.kbDown, yy = Math.max(T + 22, Math.min(T + HP - 22, y(m * 100))), txt = NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
      g.save(); g.font = "bold 22px system-ui, sans-serif"; g.textBaseline = "middle"; const tw = g.measureText(txt).width, bx = L + 14, bw = tw + 28, bh = 40;
      g.fillStyle = "#ff9f5a"; g.beginPath(); g.moveTo(L + 4, yy); g.lineTo(bx + 1, yy - 8); g.lineTo(bx + 1, yy + 8); g.closePath(); g.fill();
      g.beginPath(); if (g.roundRect) g.roundRect(bx, yy - bh / 2, bw, bh, 12); else g.rect(bx, yy - bh / 2, bw, bh); g.fill();
      g.fillStyle = "#111"; g.fillText(txt, bx + 14, yy + 1); g.restore();
    }
  }
  // (11/07 10:43) 주석 말풍선(DOM): 그릴 때 만든 st.popNH(번호 깃발 자리)를 보고 띄우고·옮기고·지움 — 기본·수강생은 재생 구간 안이면 저절로(최대 2개, 뒤 것은 아래), 고급은 번호 톡 한 것만 · (10:48) 작은 그래프도(보기만)
  const fmtP = (x) => `${Math.floor(x / 60)}:${(x % 60).toFixed(1).padStart(4, "0")}`;
  function popSyncF(P) {   // P = { host, cvEl, st, o, popEls, small, pause, edit }
      const { host, cvEl, st, o, popEls, small } = P, H_ = st.popNH || [], now = performance.now(), usedSide = new Set(); if (!host || !host.isConnected) return;
      let stackY = (st.map && st.map.T != null ? st.map.T : 0); if (!small) st._popTop = null;
      if (st._popEdge) for (const k of Object.keys(st._popEdge)) if (!popEls.has(k)) delete st._popEdge[k];
      if (st.popPin && !st.advOn && now > st.popPin.until) st.popPin = null;
      const want = H_.filter(h => h.act); if (st.popPin) { const h = H_.find(q => q.k === st.popPin.k); if (h && !want.includes(h)) want.push(h); }
      const keys = new Set(want.map(h => h.k));
      for (const [k, el] of popEls) if (keys.has(k) && el._side) usedSide.add(el._side);   // 이미 떠 있는 말풍선 쪽은 새 것이 피함
      const fade = st._popFade || (st._popFade = new Map());
      for (const [k, el] of popEls) if (!keys.has(k)) { popEls.delete(k); el.classList.add("out"); fade.set(k, el); el._fadeT = setTimeout(() => { el.remove(); if (fade.get(k) === el) fade.delete(k); }, 720); }
      for (const k of keys) if (!popEls.has(k) && fade.has(k)) { const el = fade.get(k); fade.delete(k); clearTimeout(el._fadeT); el.classList.remove("out"); popEls.set(k, el); }   // (12/11 코덱스 P2) 사라지는 중에 같은 상자가 다시 필요하면 새로 만들지 않고 되살림
      const tch = !!o.teacher || typeof o.onNote === "function", adv = !!st.advOn, hw = host.clientWidth, act = !small;   // 작은 그래프: 보기만(톡은 그래프로 → 전체화면)
      for (const h of want) { let el = popEls.get(h.k), n = h.n;
        if (!el || el._txt !== n.text + "|" + n.status + "|" + adv) {
          if (!el) { el = document.createElement("div"); el.className = "tfPop" + (small ? " sm" : " slide"); el.setAttribute("role", "note"); if (act) el.addEventListener("pointerdown", (e) => e.stopPropagation()); host.insertBefore(el, small ? host.querySelector(".tuneDim,.tuneHint,.svAb") : null);   /* 작은 그래프: 어둡게 덮는 칸·전체화면 안내 아래에 */ popEls.set(h.k, el); }
          el._txt = n.text + "|" + n.status + "|" + adv; el._n = n; el._eh = 0; const ok = n.status === "ok", txt = String(n.text || ""), long = act && !tch && txt.length > 46;
          el.classList.toggle("stu", !tch); el.classList.toggle("long", long);
          el.innerHTML = `<div class="pH">${h.num} · ${tch ? (ok ? "✓ 확인" : "AI 초안") + " · " + fmtP(+n.t0) : "선생님 피드백"}</div><div class="pT"></div>${long ? `<span class="pMore">…더보기</span>` : ""}`
            + (!act ? "" : tch && adv && typeof o.onNote === "function" ? `<div class="pEd"><button type="button" data-pe="edit">✎ 고치기</button>${typeof o.onDelNote === "function" ? `<button type="button" data-pe="del">✕ 지우기</button>` : ""}</div>`
              : tch && typeof o.onDelNote === "function" ? `<button type="button" class="pX" data-pe="del" aria-label="주석 지우기">✕</button>` : "");
          el.querySelector(".pT").textContent = txt;
          el.onclick = (e) => { const b = e.target.closest("[data-pe]"), nn = el._n;
            if (!act) return; if ((st.backV || st.backE) && tch) { st.setBack(false); return; }   /* 화음 보기 = 보기만: 첫 톡은 메인으로 돌아오기 */ if (b && b.dataset.pe === "del") { st.popPin = null; P.pause(); o.onDelNote(nn); return; }
            if ((b && b.dataset.pe === "edit") || (tch && !adv && typeof o.onNote === "function")) { st.popPin = null; P.pause(); P.edit(nn); return; }
            if (!tch) { el.classList.toggle("open"); el._eh = 0; } }; }   /* (12/11 코덱스 P2) 더보기로 커지면 높이 다시 재서 쌓기·점선·그래프 여유에 반영 */
        el.style.setProperty("--pc", `rgb(${h.c})`);
        const cx = cvEl.offsetLeft + h.x, ew = el.offsetWidth || 240, left = Math.max(4, Math.min(hw - ew - 4, cx - 28)), z = !small && h.zone;
        let dn = h.down, yy = h.y + (h.down ? 15 : -15);
        if (z) {   // (12/11 사용자 '피드백 상자는 위쪽에 고정 · 핸들이 아래쯤이면 예전처럼 점선 화살표') 늘 그래프 맨 위(둘이면 그 아래 차례로) — 그래프는 미리 내려가 자리를 비워 둠(draw의 topRes)
          const eh = el._eh || (el._eh = el.offsetHeight || 90); dn = false;
          yy = stackY + 6 + eh; stackY = yy; el._y = yy;
          (st._popEdge || (st._popEdge = {}))[h.k] = yy; st._popTop = yy; }
        el.classList.toggle("down", dn);
        el.style.left = left + "px"; el.style.top = (cvEl.offsetTop + yy) + "px"; el.style.setProperty("--ax", Math.max(10, Math.min(ew - 24, cx - left - 8)) + "px"); }
  }
  // 붙이기: getT()=지금 초, getLv()=보여 줄 보정 단계(0이면 원음만), seek(초). 화면에서 빠지면 저절로 멈춤.
  // 확대/전체 버튼: el 바로 앞에 붙임(Tune.controls). 기본 = 확대.
  // (11/09 12:59 사용자) 블루투스 이어폰 지연 보정: 재생 중(시각이 앞으로 가는 중)이면 그래프 시각 = 소리 시각 − 소리가 귀에 닿는 지연(Brand.outLat)
  // (11/13 13:40 사용자 '소리가 훨씬 먼저 나와') <audio>(레슨·오늘의 베스트·수강생 화면)는 브라우저가 이미 출력 지연을 빼고 시각을 알려 줌 → 또 빼면 화면이 늦음.
  //  웹오디오(메이크업 고치기 화면, opts.webAudio)만 지연을 뺀다
  function latWrap(getT, on, latFn) { if (!on) return getT; let lastRaw = null, lastMove = 0;
    return () => { const r = +getT() || 0, now = Date.now(); if (lastRaw != null && r > lastRaw + 1e-4 && r - lastRaw < 1) lastMove = now; lastRaw = r;
      let L = 0; try { if (now - lastMove < 400) { const man = G.Brand && G.Brand.outLatMode ? G.Brand.outLatMode() : "auto"; L = man !== "auto" ? man / 1000 : typeof latFn === "function" ? (+latFn() || 0) : G.Brand && G.Brand.outLat ? G.Brand.outLat() : 0; } } catch {} return L > 0 ? Math.max(0, r - L) : r; }; }   // (11/25 사용자 '폰 스피커인데 화면이 소리보다 조금 빠름') 그 화면 오디오의 실제 출력 지연(opts.latency) — 수동 설정이 있으면 그 값
  const themeLight = () => { try { return !!(G.document && G.document.documentElement && G.document.documentElement.getAttribute("data-theme") === "light"); } catch { return false; } };
  function wire(el, cv, getT, getLv, seek, opts) {
    if (!el || !cv) return; getT = latWrap(getT, !!(opts && opts.webAudio), opts && opts.latency);
    const st = { zoom: true, lo: null, hi: null, notes: opts && opts.notes, teacher: !!(opts && opts.teacher), lvDef: opts && opts.lvDef, noX: !!(opts && opts.tapFull), light: themeLight() }; if (opts && opts.stx) Object.assign(st, opts.stx);   // (12/10) 공유 화면 전용 표시 설정(stx)   // (12/06 사용자 '카드 안 음정 그래프도 라이트 모드') 앱이 라이트 모드면 전체화면 ☀와 같은 색
    const bar = document.createElement("div"); bar.className = "tuneZoom";
    // (10/30 14:20 사용자) 작은 화면은 확대(지금 음 근처)로 고정 — 버튼은 '전체화면' 하나만, 잘 보이게
    bar.innerHTML = `<button type="button" data-fs="1" class="tfOpen" aria-label="음정선 전체화면으로 크게 보기"><span class="ic" aria-hidden="true">⛶</span>전체화면으로 크게 보기</button>`;
    // 작은 화면에도 가운데 표시(10/30 14:29 사용자): 멈춰 있으면 반투명 ❚❚, 톡 하면 ▶가 잠깐 — 전체화면과 같은 조작
    let box = el.parentNode;
    if (box && !box.classList.contains("tuneWrap")) { box = document.createElement("div"); box.className = "tuneWrap"; el.parentNode.insertBefore(box, el); box.appendChild(el); }
    box && box.querySelectorAll(".tuneMid").forEach(x => x.remove());
    const mid = document.createElement("span"); mid.className = "tuneMid"; mid.setAttribute("aria-hidden", "true"); box && box.appendChild(mid);
    const o0 = opts || {};
    if (!o0.tapFull) box && box.parentNode && box.parentNode.insertBefore(bar, box);   // (10/30 17:43 사용자) tapFull: 전체화면 버튼 없이 그래프를 누르면 전체화면
    const o = opts || {}, ctl = typeof o.play === "function" && typeof o.paused === "function";
    // (11/13 13:39 사용자 '음표 고치기 버튼의 존재 의미 재고') 고치기 화면으로 가는 곳(오늘의 베스트)은 보기 전용 전체화면을 거치지 않고 바로 고치기 전체화면 —
    //  두 화면이 거의 똑같아 '음표 고치기' 버튼 하나 더 누르는 단계만 있었음(고치기 화면에도 듣기·보정 전/후·주석이 다 있음)
    const goFull = () => (o && typeof o.onEdit === "function" && typeof o.onFix !== "function" ? o.onEdit(+getT() || 0) : openFull(el, cv, getT, getLv, seek, o));
    bar.querySelector("[data-fs]").onclick = goFull;
    el._openFull = () => openFull(el, cv, getT, getLv, seek, o);   // (11/05) 다른 화면에서 바로 전체화면으로(오늘의 베스트 → ✏️ 음표 고치기)
    let drag = null, preview = null, shown = null;
    const view = mkView(st, () => preview, (v) => { preview = v; }, getT, seek);
    const showMid = (kind) => { mid.textContent = kind === "pause" ? "❚❚" : "▶"; mid.className = "tuneMid " + (kind === "pause" ? "stay" : "flash"); void mid.offsetWidth; mid.classList.add("go"); shown = kind; };
    const smPop = { host: box, cvEl: el, st, o: opts || {}, popEls: new Map(), small: true, pause: () => {}, edit: () => {} };
    const smT0 = mkSmooth(() => (ctl ? !!o.paused() : true));
    const loop = () => { if (!el.isConnected) { bar.remove(); return; } draw(el, cv, preview ?? smT0(+getT() || 0), +getLv() || 0, st);
      mid.style.visibility = st.hits && st.hits.length ? "hidden" : "";   // 말풍선이 떠 있으면 가운데 ❚❚는 숨김
      try { smPop.host = box; popSyncF(smPop); } catch {}   // (11/07 10:48) 작은 그래프도 말풍선(보기만)
      if (ctl) { const p = !!o.paused(); if (p && shown !== "pause" && !document.getElementById("tuneFs")) showMid("pause"); else if (!p && shown === "pause") showMid("play"); }
      requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    const span = () => (el.clientWidth - 30) || 1;
    el.style.touchAction = "pan-y";
    if (o.tapFull) {   // 작은 화면은 보기만 — 톡 하면 세로 전체화면(재생·이동·주석 고치기는 거기서)
      el.style.cursor = "pointer"; let d0 = null;
      el.addEventListener("pointerdown", (e) => { d0 = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
      el.addEventListener("pointerup", (e) => { const d = d0; d0 = null; if (!d || d.id !== e.pointerId) return; if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 10) return; goFull(); });
      el.addEventListener("pointercancel", () => { d0 = null; });
      mid.style.display = "none";
      return;
    }
    const canEdit = typeof o.onNote === "function";
    if (canEdit) el.addEventListener("contextmenu", (e) => e.preventDefault());
    el.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY, t: +getT() || 0, id: e.pointerId, moved: false };
      if (canEdit) { const d0 = drag, r0 = el.getBoundingClientRect(), h0 = hitNote(st, e.clientX - r0.left, e.clientY - r0.top); d0.h0 = h0;
        // (10/30 16:58 사용자) 주석 칸: 톡 하고 떼도, 0.6초 꾹 눌러도 고치기 · 누른 채 좌우로 밀면 화면 이동 / 빈 곳 0.39초 꾹 = 새 주석(11/03 13:10 사용자: 0.3→0.39)
        if (h0) { if (!h0.del) { st.hold = { n: h0.n, at: performance.now() }; d0.lp = setTimeout(() => { st.hold = null; if (drag !== d0 || d0.moved) return; d0.long = true; if (ctl && !o.paused()) o.play(); lastView = view; o.onNote(h0.n); }, 600); } }
        else if (typeof o.onAdd === "function") d0.lp = setTimeout(() => { if (drag !== d0 || d0.moved) return;
          d0.long = true; if (ctl && !o.paused()) o.play();
          const tt = timeAt(st, e.clientX - r0.left); if (tt != null) { lastView = view; o.onAdd(tt); } }, LONG_MS); } });   // (11/09) 0.39 → 0.6초
    el.addEventListener("pointermove", (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.x; if (!drag.moved && Math.abs(dx) < 8) return; clearTimeout(drag.lp); st.hold = null;
      if (!drag.moved && Math.abs(e.clientY - drag.y) > Math.abs(dx)) { drag = null; return; }   // 세로로 밀면 화면 스크롤
      if (!drag.moved && ctl && !o.paused()) o.play();   // 밀기 시작하면 멈춤(재생은 톡으로)
      drag.moved = true; try { el.setPointerCapture(e.pointerId); } catch {}
      preview = Math.max(0, drag.t - dx / span() * WIN);
    });
    const up = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const d = drag; drag = null; clearTimeout(d.lp); st.hold = null; if (d.long) return;
      if (d.moved) { const t = preview; preview = null; if (t != null) seek(t, ctl); return; }
      if (canEdit) { const r = el.getBoundingClientRect(), hn = d.h0 || hitNote(st, e.clientX - r.left, e.clientY - r.top); if (hn) { if (ctl && !o.paused()) o.play(); if (hn.del) { o.onDelNote && o.onDelNote(hn.n); } else { lastView = view; o.onNote(hn.n); } return; } }
      if (st.gapNext != null && o.paused && o.paused()) { st.slide = { at: performance.now() }; seek(Math.max(0, st.gapNext - 1), true); return; }   // 전주에서 멈춰 있을 때 톡 = 노래 시작 1초 전으로
      if (ctl) { const was = o.paused(); o.play(); showMid(was ? "play" : "pause"); return; }   // 톡 = 재생·멈춤
      const r = el.getBoundingClientRect(), x = e.clientX - r.left;
      if (x > 30) seek(Math.max(0, d.t - WIN * HEAD + (x - 30) / span() * WIN));   // 조작 정보가 없으면 예전처럼 그 자리부터
    };
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", () => { if (drag) clearTimeout(drag.lp); st.hold = null; drag = null; preview = null; });
  }
  // (11/02 15:48 사용자) 건반 소리: 누르는 동안 부드러운 피아노 비슷한 소리(사인파 + 약한 배음)
  let toneCtx = null, toneNow = null;
  // (11/03 15:48 사용자) 건반 소리 6dB 작게(0.28→0.14) · 가끔 두 번 눌린 듯 엄청 크게 나던 것: 같은 음이 아주 짧은 사이(80ms)에 또 불리면 무시 +
  //   소리가 겹쳐도 커지지 않게 끝에 제한기(리미터) 하나를 거쳐 나가게
  let toneOut = null;
  // (12/02 사용자 '피아노 3dB 더 크게 · 누를 때 가끔 틱') 0.39→0.55(+3dB, 한 음 최고 약 0.78 < 제한기 −1dB라 안 눌림) ·
  //   틱 원인 셋 막음: ① 쉬던 소리 장치를 깨운 직후 바로 울리면 첫 소리가 튐 → 깨어난 뒤 울림 ② 앞 음 끌 때 볼륨값을 잘못 읽어 순간 뚝 → 지금 값 그대로 잡고(cancelAndHold) 끔
  //   ③ 앞 음 꺼지는 중에 새 음이 겹쳐 제한기가 순간 눌림 → 앞 음이 다 꺼진 뒤(20ms) 새 음 시작
  const TONE_PK = 0.55, TONE_SUS = 0.236;
  const TONE_VOL = 0.708;   // (12/11 사용자 '왼쪽 피아노 소리 3dB 줄여 — 모든 왼쪽 피아노') 제한기 뒤 전체 볼륨 −3dB(녹음 피아노·합성음 모두 · 선생님·수강생·공유 화면 공통)
  function holdAt(pr, t) { if (pr.cancelAndHoldAtTime) { pr.cancelAndHoldAtTime(t); return; } const v = pr.value; pr.cancelScheduledValues(t); pr.setValueAtTime(v, t); }
  function tone(m) {
    try { toneCtx ??= new (G.AudioContext || G.webkitAudioContext)(); } catch { return; }
    const c = toneCtx; if (toneNow && toneNow.m === m && performance.now() - toneNow.at < 80) { toneQ = null; clearTimeout(toneQT); toneQT = null; return; }   // (12/10 코덱스 P1) 도→레→도로 빨리 돌아오면 대기 중인 레를 지움(화면과 소리가 다르던 것)
    // (12/10 사용자 '피아노를 빠르게 훑을 때 부딪히거나 깨지는 소리 안 나게') 빠르게 훑으면 20ms짜리 소리 조각이 연달아 생기고 제한기가 눌려 깨짐
    //  → 새 음은 앞 음 시작 뒤 최소 TONE_GAP(70ms) 지나서만 울림 · 그 사이 지나간 음은 건너뛰고 마지막 음만(화면의 누른 건반 표시는 그대로 바로 따라감)
    const el_ = toneNow ? performance.now() - toneNow.at : 1e9;
    if (el_ < TONE_GAP && c.state === "running") { toneQ = m; if (!toneQT) toneQT = setTimeout(() => { toneQT = null; const q = toneQ; toneQ = null; if (q != null) tone(q); }, Math.max(5, TONE_GAP - el_)); return; }
    toneQ = null; clearTimeout(toneQT); toneQT = null;
    clearTimeout(toneIdleT);
    if (c.state !== "running") { const at = performance.now(); toneWant = { m, at }; try { c.resume().then(() => { if (toneWant && toneWant.at === at) { toneWant = null; toneStart(m, 0.03); } }, () => {}); } catch {} return; }
    toneStart(m, 0);
  }
  let toneWant = null, toneQ = null, toneQT = null; const TONE_GAP = 70;
  /* 녹음 피아노(발성연습과 같은 파일: C·D#·F#·A, 2~5옥타브, 단3도마다 1개) — 가까운 녹음을 ±2반음 안에서 높이·낮춰 씀. 다 받기 전·범위 밖은 예전 합성음.
     소리 크기: 0~0.6초 세기가 합성음보다 약 4dB 작아 1.2배(봉우리 약 0.8 < 제한기 −1dB) · 녹음 앞 무음 약 25ms는 건너뜀(누르자마자 소리) */
  const SMP_PC = { C: 0, Ds: 3, Fs: 6, A: 9 }, SMP = {}, SMP_G = 1.2, SMP_SKIP = 0.02;
  let smpAsk = false;
  function smpLoad(c) {
    if (smpAsk || !c || !G.fetch) return; smpAsk = true;
    for (let o = 2; o <= 5; o++) for (const k in SMP_PC) { const mm = 12 * (o + 1) + SMP_PC[k];
      fetch(PIANO_BASE + k + o + ".mp3").then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => new Promise((ok, no) => c.decodeAudioData(b, ok, no))).then(buf => { SMP[mm] = buf; }).catch(() => {}); }
  }
  function smpNear(m) { let b = null; for (const k in SMP) { const km = +k; if (b == null || Math.abs(km - m) < Math.abs(b - m)) b = km; } return b != null && Math.abs(b - m) <= 2 ? b : null; }
  function tonePre() { try { toneCtx ??= new (G.AudioContext || G.webkitAudioContext)(); smpLoad(toneCtx); if (toneCtx.state !== "running") toneCtx.resume().catch(() => {}); toneIdle(); } catch {} }   // (12/09) 화면 여는 순간(누른 손길) 소리 장치를 미리 깨워 둠 → 첫 건반도 바로   /* 보정 화면을 열 때 미리 받아 둠(첫 건반부터 녹음 피아노) */
  function toneStart(m, lead) {
    const c = toneCtx; if (!c) return;
    if (!toneOut) { try { toneOut = c.createDynamicsCompressor(); toneOut.threshold.value = -1; toneOut.knee.value = 0; toneOut.ratio.value = 20; toneOut.attack.value = 0.002; toneOut.release.value = 0.1; const tv = c.createGain(); tv.gain.value = TONE_VOL; toneOut.connect(tv); tv.connect(c.destination); } catch { toneOut = c.destination; } }
    let now = c.currentTime + 0.005 + (lead || 0);
    if (toneNow) { const o_ = toneNow; toneNow = null; try { holdAt(o_.g.gain, now); o_.g.gain.linearRampToValueAtTime(0, now + 0.025); o_.os.forEach(o => o.stop(now + 0.05)); } catch {} now += 0.025; }   // (12/10) 18→25ms: 끊을 때 틱 줄임   // 앞 소리를 먼저 다 끈 뒤 새 소리
    const f = 440 * 2 ** ((m - 69) / 12), g = c.createGain();
    smpLoad(c);
    const sb = smpNear(m);
    if (sb != null) {   /* 녹음 피아노 + 길게 누를 때만 1초 뒤부터 합성음을 작게 깔아 계속 들리게(녹음은 실제 피아노처럼 3초 안에 사라짐) */
      g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(1, now + 0.005); g.connect(toneOut);   // (12/10) 3→5ms: 녹음 중간부터 시작할 때 틱 줄임
      const s_ = c.createBufferSource(), gs = c.createGain(); s_.buffer = SMP[sb]; s_.playbackRate.value = 2 ** ((m - sb) / 12); gs.gain.value = SMP_G; s_.connect(gs); gs.connect(g); s_.start(now, SMP_SKIP);
      const gl = c.createGain(); gl.gain.setValueAtTime(0, now); gl.gain.setValueAtTime(0, now + 1.0); gl.gain.linearRampToValueAtTime(0.09, now + 2.4); gl.connect(g);
      const os = [[1, 1], [2, 0.25]].map(([k, a]) => { const o = c.createOscillator(), ga = c.createGain(); o.type = "sine"; o.frequency.value = f * k; ga.gain.value = a; o.connect(ga); ga.connect(gl); o.start(now); return o; });
      toneNow = { g, os: [s_, ...os], m, at: performance.now(), t0: now };
      return;
    }
    g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(TONE_PK, now + 0.01); g.gain.exponentialRampToValueAtTime(TONE_SUS, now + 0.6);   /* (11/23) 제한기 문턱 −1(안전용만) · (11/16) +5dB · (12/02) +3dB */ g.connect(toneOut);
    const os = [[1, 1], [2, 0.3], [3, 0.12]].map(([k, a]) => { const o = c.createOscillator(), ga = c.createGain(); o.type = "sine"; o.frequency.value = f * k; ga.gain.value = a; o.connect(ga); ga.connect(g); o.start(now); return o; });
    toneNow = { g, os, m, at: performance.now(), t0: now };
  }
  // (12/09 사용자 '첫 음이 좀 늦게 나옴 → 지연 고쳐') 쉬던 소리 장치를 깨우는 데 0.1~0.3초(블루투스면 더) 걸려 쉬었다 누른 첫 음만 늦었음
  //   → 보정 화면(#tuneFs)이 열려 있는 동안엔 쉬게 하지 않고, 화면을 닫고 2초 뒤에 쉼(블루투스를 붙잡는 건 화면 연 동안만)
  let toneIdleT = null; const toneIdle = () => { clearTimeout(toneIdleT); toneIdleT = setTimeout(() => { try { if (typeof document !== "undefined" && document.getElementById("tuneFs")) { toneIdle(); return; } if (toneCtx && !toneNow && toneCtx.state === "running") toneCtx.suspend(); } catch {} }, 2000); };   // (11/05) 건반 소리를 다 쓰면 소리 장치를 쉬게(블루투스 연결을 붙잡지 않게)
  // (12/09 사용자 '피아노를 아주 짧게 눌렀다 떼도 조금 서스테인') 떼도 시작부터 최소 0.3초는 울리고, 그 뒤 실제 피아노 댐퍼처럼 0.12초 시정수로 부드럽게 사라짐(예전: 떼자마자 0.12초에 뚝)
  const TONE_MIN = 0.3, TONE_REL = 0.12;
  function toneOff() { toneWant = null; const q_ = toneQ; toneQ = null; clearTimeout(toneQT); toneQT = null; if (q_ != null && toneCtx && toneCtx.state === "running") toneStart(q_, 0);   /* (12/10 코덱스 P1) 훑다가 바로 떼도 마지막 음은 울림(짧게) */  if (!toneNow || !toneCtx) return; const { g, os, t0 } = toneNow, now = toneCtx.currentTime + 0.005, rs = Math.max(now, (t0 || 0) + TONE_MIN); toneNow = null; toneIdle();
    try { holdAt(g.gain, rs); g.gain.setTargetAtTime(0, rs, TONE_REL); os.forEach(o => o.stop(rs + TONE_REL * 7)); } catch {} }
  const noteName = (m) => NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
  // 정음 고치기 창: 초록 막대를 누르면(멈춘 상태) ▼▲로 고르고 저장 → onFix({t0,t1,midi}) · 원래대로 = midi:null
  // (11/02 17:02 사용자) 정음 고치기: 고른 막대는 파란 테두리 · ▼▲는 바로 저장(저장 버튼 없음) · 나누기는 ✂ 아이콘 하나 · 나눈 조각은 노란 테두리 없이 경계만
  // (11/03 02:54 사용자) 고친 정음은 바로바로 저장됨 — 창(고치기 창·전체화면)을 빠져나올 때 저장이 끝날 때까지 '저장 중…' → '✓ 저장됨' 잠깐 표시
  // (11/03 13:08 사용자 승인) 타이밍·길이 고치기 시간표 — ⚠ 서버 app/jakpum/timing.py clusters()/tmap()과 같은 규칙(시험 tests/time-edits.test.js가 같은 값인지 확인)
  // edits [{t0,t1,nt0,nt1}](원래 시간) → [[원래, 새], ...] (사이는 직선, 밖은 그대로)
  const TW = 0.4, TMIN = 0.03, TMAX = 4.0, TATT = 0.06;
  // (11/24 사용자 'ㅅ·ㅊ 치찰음은 모음 음표의 왼쪽 앞에 붙이기') 음 바로 앞(0.15초 안) 치찰음의 시작 — 음을 옮기면 그 치찰음도 같이 움직임(서버 timing.parse와 같은 규칙)
  const SIB_GAP = 0.15;
  function sibBefore(cv, st, t0) { let L = []; try { L = G.TuneAdv && G.TuneAdv.uvList ? G.TuneAdv.uvList(cv, st) : (cv.uv || []); } catch { L = cv.uv || []; }
    let best = null; for (const u of L) { if (u[2] !== "s") continue; if (u[1] <= t0 + 0.02 && t0 - u[1] <= SIB_GAP && u[0] < t0 - 0.02 && t0 - u[0] <= 0.6 && (best == null || u[0] > best)) best = u[0]; } return best == null ? null : Math.round(best * 1e4) / 1e4; }
  const upY = (el, par, k = "offsetTop") => { let x = el, y = 0; while (x && x !== par) { y += x[k] || 0; x = x.offsetParent; } return y; };   // el 위(왼쪽) 끝이 par 안에서 몇 px인지
  const unT = (cv, t) => { const M = cv && cv._tedits && cv._tedits.length ? tmapOf(cv._tedits, cv.pts && cv.pts.length ? +cv.pts[cv.pts.length - 1][0] + 2 : 600) : null; return M && M.length > 2 ? mapT(t, M, true) : t; };   // 화면 시각 → 음의 원래 자리(옮기는 중인 음 위에서 나누기)
  function tmapOf(edits, dur) {
    function sibEdits(es) { const out = []; for (const e of es) { out.push(e); const s = e[4]; if (s != null && Number.isFinite(s) && s < e[0] - 0.02 && e[0] - s <= 0.6) { const d = e[2] - e[0]; if (s + d >= 0) out.push([s, e[0], Math.round((s + d) * 1e4) / 1e4, e[2]]); } } return out; }
    const r4 = (x) => Math.round(x * 1e4) / 1e4;
    const eds = sibEdits((edits || []).map(e => [r4(+e.t0), r4(+e.t1), r4(+e.nt0), r4(+e.nt1), e.sib == null ? null : r4(+e.sib)])).map(e => e.slice(0, 4)).filter(e => e.every(Number.isFinite) && e[0] >= 0 && e[0] < e[1] && e[2] >= 0 && e[2] < e[3] && e[1] - e[0] <= 30 && !(Math.abs(e[2] - e[0]) < 0.005 && Math.abs(e[3] - e[1]) < 0.005))
      .sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3]);
    const groups = [];
    for (const e of eds) { const we = Math.max(TW, 1.5 * Math.max(Math.abs(e[2] - e[0]), Math.abs(e[3] - e[1]))), a = Math.max(0, Math.min(e[0], e[2]) - we), b = Math.min(dur, Math.max(e[1], e[3]) + we);
      const L = groups[groups.length - 1]; if (L && a <= L[1]) { L[1] = Math.max(L[1], b); L[2].push(e); } else groups.push([a, b, [e]]); }
    const ok = (P) => { for (let i = 0; i + 1 < P.length; i++) { const [o0, n0] = P[i], [o1, n1] = P[i + 1]; if (o1 - o0 < TMIN || n1 - n0 < TMIN) return false; const r = (n1 - n0) / (o1 - o0); if (r > TMAX || r < 1 / TMAX) return false; } return true; };
    // (12/20 사용자 '블롭 길이를 고치면 시작 모양이 자연스럽지 않아') 길이를 바꾼 음의 첫머리(0.06초, 짧은 음은 ¼)는 늘이지 않고 옮기기만 — 서버 timing._attack과 같은 규칙
    const att = (e) => { if (Math.abs((e[3] - e[2]) - (e[1] - e[0])) < 0.005 || e[1] - e[0] < 0.12) return []; const A = r4(Math.min(TATT, 0.25 * (e[1] - e[0]))); return [[r4(e[0] + A), r4(e[2] + A)]]; };
    const out = [[0, 0]];
    for (const [a, b, es0] of groups) { let es = es0.slice(), done = false;
      while (es.length && !done) { for (const wa of [true, false]) {   // 첫머리 기준점을 넣어 보고, 말이 안 되면 예전처럼 빼고
          let P = es.flatMap(e => [[e[0], e[2]], [e[1], e[3]]].concat(wa ? att(e) : [])).sort((x, y) => x[0] - y[0] || x[1] - y[1]); P = [[a, a], ...P, [b, b]];
          P = P.filter((q, i) => !(i > 0 && Math.abs(q[0] - P[i - 1][0]) < 1e-6 && Math.abs(q[1] - P[i - 1][1]) < 1e-6));   // (11/12) 붙은 음을 함께 옮기면 경계점이 똑같이 두 번 → 하나로(서버 timing.clusters와 같은 규칙)
          if (a <= 0 && P[1][0] <= TMIN && P[1][1] <= TMIN) P = P.slice(1);
          if (ok(P)) { out.push(...P); done = true; break; } }
        if (!done) es = es.slice(0, -1); } }
    out.push([dur, dur]);
    const seen = new Set(), res = [];
    for (const [o_, n_] of out.sort((x, y) => x[0] - y[0] || x[1] - y[1])) { const k = Math.round(o_ * 1e4); if (seen.has(k)) continue; seen.add(k); res.push([r4(o_), r4(n_)]); }
    return res;
  }
  function mapT(t, tm, inv) {   // 시간표로 원래 → 새(inv면 새 → 원래). 시간표가 없으면 그대로
    if (!tm || tm.length < 2) return t; const A = inv ? 1 : 0, B = inv ? 0 : 1;
    if (t <= tm[0][A]) return t - tm[0][A] + tm[0][B];
    for (let i = 1; i < tm.length; i++) if (t <= tm[i][A]) { const p = tm[i - 1], q = tm[i], d = q[A] - p[A]; return d > 0 ? p[B] + (t - p[A]) / d * (q[B] - p[B]) : q[B]; }
    const l = tm[tm.length - 1]; return t - l[A] + l[B];
  }
  const saving = new Set(); let savedAt = 0, saveEl = null, saveTm = null;
  function fxSave(fn, f) { savedAt = Date.now(); let p; try { p = fn(f); } catch {} if (p && typeof p.then === "function") { saving.add(p); p.then(() => {}, () => {}).then(() => { saving.delete(p); saveTick(); }); } }
  function saveTick() { if (!saveEl) return; if (saving.size) { saveEl.textContent = "💾 저장 중…"; return; } saveEl.textContent = "✓ 저장됨"; clearTimeout(saveTm); saveTm = setTimeout(() => { if (saveEl) { saveEl.remove(); saveEl = null; } }, 1200); }
  function saveToast() { if (!saving.size && Date.now() - savedAt > 4000) return;   // 고친 게 없으면 안 띄움
    if (!saveEl) { saveEl = document.createElement("div"); saveEl.className = "tuneSaveT"; saveEl.setAttribute("role", "status"); document.body.appendChild(saveEl); }
    saveEl.textContent = "💾 저장 중…"; clearTimeout(saveTm); setTimeout(saveTick, saving.size ? 0 : 450); }
  // (11/18 15:31 사용자) 고치기 창 V4(팝업) 기본 · V3(예전 창)로 바꿔 쓸 수 있게 — 이 폰에 기억
  function v4On() { return true; }   // (11/24 사용자 'V3·V4 고르기 필요 없음') 늘 V4
  function v4Set(on) { try { localStorage.setItem("tune_fix_v", on ? "4" : "3"); } catch {} }
  function fixSheet(host, cv, b, onFix, getT, st) {
    const kt = tgCol(cv), m0 = Math.round(b.c) / 100, tNow = typeof getT === "function" ? unT(cv, +getT() || 0) : -1; let m = m0;
    const fixed = (cv._fixes || []).find(x => selHit(x, b)), isCut = !!(fixed && fixed.cut), atHead = tNow > b.t0 + 0.08 && tNow < b.t1 - 0.08, canCut = atHead || b.t1 - b.t0 >= 0.3;   // (11/03 02:20 사용자) ✂는 늘 보이게: 세로줄이 막대 안이면 그 자리, 아니면 막대 가운데에서 나눔
    const T0 = +b.t0.toFixed(2), T1 = +b.t1.toFixed(2);
    // (11/05 사용자) 합치기: 나눈 조각이 붙어 있으면(앞뒤 0.06초 안) 하나로 다시 붙임 — 오른쪽 조각 먼저, 없으면 왼쪽
    const fxs = cv._fixes || [], mgNb = fixed ? (fxs.find(x => x !== fixed && Math.abs(x.t0 - T1) < 0.06) || fxs.find(x => x !== fixed && Math.abs(x.t1 - T0) < 0.06) || null) : null;
    if (st) { st.sel = { t0: b.t0, t1: b.t1 }; st.focusC = b.c; st._selBar = b; }
    const had = !!host.querySelector(".tfFix:not(.tfDock)"); host.querySelectorAll(".tfFix").forEach(x => x.remove());
    if (st && st.mMode) { st.mMode = false; st.msel = null; st.onMSel = null; st.mStr = null; }   // (11/12 15:54 사용자 사진) 여러 음 창이 사라졌는데 분홍 범위만 남던 문제
    const d = document.createElement("div"); d.className = "tfFix";
    const mm = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
    // (11/02 19:38 사용자 시안 승인) 다이어트: 첫 줄 = 원음/보정본 스위치 + 시간·저장 표시 / 둘째 줄 = 버튼 한 줄(▼ 음 ▲ ✂ ↺ ✓) + 작은 이름표
    // (11/03 13:08 사용자 시안 승인) 모드 [🎵 음정 | ⏱ 타이밍]: 타이밍 = ◀일찍·늦게▶(톡 0.02초, 꾹 계속) · 길이 −/+ · ↺ · 막대 가운데 끌기 = 옮기기, 끝 끌기 = 길이
    const tOn = !!(st && typeof st.onTime === "function"), tMode = tOn && st.fixMode === "t"; let tTm = null, tSave = () => {}, advBox = null, v4Paint = () => {};
    const uni = !!(tOn && st.advOn && st.onAdv && G.TuneAdv && G.TuneAdv.panel);   // (11/05 사용자 시안 승인) 보정 모드 = 탭 없는 한 창: 음정·타이밍·고급을 위에서 아래로, 창은 안 닫힘   // (닫을 때 쓰므로 먼저 둠)
    const rLab = (cv._raw ? "이 화음 음을 부른 그대로로" : "이 음 자동 보정으로") + "(선생님 고침 지움, 확인 창)";
    const raw = !!cv._raw, bu = !!((tOn || raw) && !uni);   // (11/06 22:54 사용자 시안 ① 승인) 기본 모드(전체화면)도 고급과 같은 한 창: ▼ 음 ▲ ✂ ↺ + 위치·길이 끌기 칸 · 탭 없음
    if (st) st.bu = bu;
    if (bu) { d.classList.add("tfUni", "tfBu");
      d.innerHTML = `<div class="tfFixBox"><div class="tfUniTop"><div class="tfStRow"><span class="tfFixSt"></span>${raw ? `<button type="button" class="tfRaw" data-fit aria-label="화음을 이 음에 딱 맞춤">🧲 이 음에 맞춤</button>` : `<button type="button" class="tfRaw" data-raw aria-label="이 음은 보정 안 함(부른 그대로)">🎤 원음</button>`}<button type="button" class="tfOrg" data-r aria-label="${raw ? "이 화음 음을 부른 그대로로" : "이 음 자동 보정으로"}(선생님 고침 지움, 확인 창)">↺ 되돌리기</button></div>
        <div class="tfFixRow tfP"><button type="button" data-d="-1" aria-label="반음 내림">▼</button><button type="button" class="tfFixN" data-p aria-label="누르면 소리 · 위아래로 밀면 반음 · 꾹 누른 뒤 밀면 미세"></button><button type="button" data-d="1" aria-label="반음 올림">▲</button>${canCut ? `<button type="button" class="tfCut tfIc" data-cut aria-label="두 음으로 나누기(세로줄 자리, 막대 밖이면 가운데)">✂</button>` : ""}${mgNb ? `<button type="button" class="tfCut tfIc" data-merge aria-label="옆 조각과 하나로 합치기">⇔</button>` : ""}${typeof cv.onOctave === "function" ? `<button type="button" class="tfIc tfOct" data-oct aria-label="인식 옥타브 바로잡기(소리는 그대로)">8va</button>` : ""}</div></div><div class="tfBuT"></div></div>`; }
    // (11/18 15:31~15:50 사용자 V4) 음표를 누르면 아래 팝업: 1줄 = 앞이어짐·앞상하·앞길이·전체상하·뒤길이·뒤상하·뒤이어짐 / 2줄 = 기울기·원음·자동·비브라토·자석·포먼트·게인 / 3줄 = ▼ 음 ▲ 8va
    //   제목 줄·닫기·확인/취소·듣기 버튼 없음(되돌리기·'방금 고친 곳 듣기'가 대신) · 자르기는 세로줄 위 ✂ · 위 그래프는 고른 음만 밝게(나머지 어둡게) · 팝업 밖 빈 곳 톡 = 닫힘
    const v4 = uni && !!(G.TuneAdv && G.TuneAdv.v4Param) && v4On();
    if (st) st.v4 = v4;
    if (v4) { d.classList.add("tfUni", "tfV4");
      d.innerHTML = `<div class="tfFixBox tfV4Box"><span class="tfFixSt tfV4St" aria-live="polite"></span><div class="tfV4R" data-v4a>${["tin", "bin", "lin", "fine", "lout", "bout", "tout"].map(k => `<i data-slot="${k}"></i>`).join("")}</div><div class="tfV4R" data-v4b><i data-slot="tilt"></i><i data-slot="vib"></i><i data-slot="gain"></i><i data-slot="atk"></i><i data-slot="fmt"></i>${typeof cv.onOctave === "function" ? `<button type="button" class="tfV4B tfOct" data-oct aria-label="인식 옥타브 바로잡기(소리는 그대로)"><i>8va</i><small>옥타브</small></button>` : ""}${raw ? `<button type="button" class="tfV4B tfRaw" data-fit aria-label="화음을 이 음에 딱 맞춤"><i>🧲</i><small>맞춤</small></button>` : `<button type="button" class="tfV4B tfRaw" data-raw aria-label="이 음은 보정 안 함(부른 그대로)"><i>🎤</i><small>원음</small></button>`}<button type="button" class="tfV4B tfOrg" data-r aria-label="${rLab}"><i>↺</i><small>되돌리기</small></button></div>
        <span class="tfFixN tfV4Hid" data-p hidden></span>${mgNb ? `<button type="button" class="tfV4Mg" data-merge aria-label="옆 조각과 하나로 합치기">⇔ 합치기</button>` : ""}</div>`; }
    else if (uni) { d.classList.add("tfUni");
      d.innerHTML = `<div class="tfFixBox"><div class="tfUniTop"><div class="tfStRow"><span class="tfFixSt"></span><button type="button" class="tfRaw" data-raw aria-label="이 음은 보정 안 함(부른 그대로)">🎤 원음</button><button type="button" class="tfOrg" data-r aria-label="이 음 자동 보정으로(선생님 고침 지움, 확인 창)">↺ 되돌리기</button>${G.TuneAdv && G.TuneAdv.v4Param ? `<button type="button" class="tfV4Sw" data-vsw aria-label="새 고치기 팝업(V4)으로">V4</button>` : ""}</div>
        <div class="tfFixRow tfP"><button type="button" data-d="-1" aria-label="반음 내림">▼</button><button type="button" class="tfFixN" data-p aria-label="누르는 동안 이 음 소리"></button><button type="button" data-d="1" aria-label="반음 올림">▲</button><button type="button" class="tfIc tfSnap" data-snap aria-label="가까운 음에 맞춤(두 번 톡과 같음)">🧲</button>${canCut ? `<button type="button" class="tfCut tfIc" data-cut aria-label="두 음으로 나누기(세로줄 자리, 막대 밖이면 가운데)">✂</button>` : ""}${mgNb ? `<button type="button" class="tfCut tfIc" data-merge aria-label="옆 조각과 하나로 합치기">⇔</button>` : ""}${typeof cv.onOctave === "function" ? `<button type="button" class="tfIc tfOct" data-oct aria-label="인식 옥타브 바로잡기(소리는 그대로)">8va</button>` : ""}</div></div><div class="tfUniAdv"></div></div>`; }
    else if (!raw) d.innerHTML = `<div class="tfFixBox"><div class="tfFixHd">${tOn ? `<span class="tfFixMd" role="group" aria-label="고칠 것"><button type="button" data-md="p">🎵 음정</button><button type="button" data-md="t">⏱ 타이밍</button>${st && st.onAdv && st.advOn ? `<button type="button" data-md="a">🎛 고급</button>` : ""}</span>` : "<b>정음</b>"}<span class="tfFixTm">${mm(b.t0)}~${mm(b.t1)}</span><span class="tfFixSt"></span></div>
      ${tOn ? `<div class="tfFixRow tfT"><button type="button" data-tm="-1" aria-label="일찍(앞으로)">◀</button><button type="button" class="tfFixN tfTN" data-tp aria-label="이 음 듣기"></button><button type="button" data-tm="1" aria-label="늦게(뒤로)">▶</button><button type="button" class="tfIc" data-tl="-1" aria-label="짧게">−</button><button type="button" class="tfIc" data-tl="1" aria-label="길게">+</button><button type="button" class="tfIc" data-tr aria-label="톡 = 직전 저장으로, 1초 꾹 = 원본으로">↺</button></div>
      <div class="tfFixLab tfT"><span>일찍</span><span class="n">누르면 듣기</span><span>늦게</span><span class="i">짧게</span><span class="i">길게</span><span class="i">되돌리기</span></div>` : ""}
      <div class="tfFixRow tfP"><button type="button" data-d="-1" aria-label="반음 내림">▼</button><button type="button" class="tfFixN" data-p aria-label="누르는 동안 이 음 소리"></button><button type="button" data-d="1" aria-label="반음 올림">▲</button>${canCut ? `<button type="button" class="tfCut tfIc" data-cut aria-label="두 음으로 나누기(세로줄 자리, 막대 밖이면 가운데)">✂</button>` : ""}${mgNb ? `<button type="button" class="tfCut tfIc" data-merge aria-label="옆 조각과 하나로 합치기">⇔</button>` : ""}${typeof cv.onOctave === "function" ? `<button type="button" class="tfIc tfOct" data-oct aria-label="인식 옥타브 바로잡기(소리는 그대로)">8va</button>` : ""}<button type="button" class="tfIc" data-r aria-label="이 음 원래대로(음정·타이밍·고급 모두, 확인 창)">↺</button></div>
      <div class="tfFixLab tfP"><span>톡 반음 · 꾹 미세</span><span class="n">누르면 소리</span><span>톡 반음 · 꾹 미세</span>${canCut ? `<span class="i">나누기</span>` : ""}${mgNb ? `<span class="i">합치기</span>` : ""}${typeof cv.onOctave === "function" ? `<span class="i">옥타브</span>` : ""}<span class="i">되돌리기</span></div></div>`;
    // (11/02 19:28 사용자 시안 승인) 전체화면이면 아래 이동 버튼·안내 문구 자리에(원음/보정본 큰 버튼은 그대로 위에)
    // (11/02 02:02 사용자 시안) 스위치 아래 칸(이동 버튼·안내)만 같은 높이의 고치기 창으로 바뀜 → 그래프·주석·스위치는 그대로
    const bot = host.querySelector(".tfBot");
    if (bot) { const h0 = had && bot._h0 ? bot._h0 : bot.offsetHeight; bot._h0 = h0; d.classList.add("inBot"); bot.appendChild(d);
      const gap = h0 - bot.offsetHeight; if (gap > 0) d.style.minHeight = (d.offsetHeight + gap) + "px"; }
    else host.appendChild(d);
    const prior = (cv._fixes || []).slice(), snap = {};
    (cv.pts || []).forEach((p, i) => { if (p[0] >= b.t0 - 0.001 && p[0] <= b.t1 + 0.001 && (p[kt] != null || (b.ghost && p[1] != null))) snap[i] = p[kt]; });   // 회색 막대(정음 없음)는 원래 값 = 없음(null)
    // (11/02 19:20 사용자) '처음 음으로' = 선생님이 고치기 전, 서버가 처음 고른 음(전에 고쳐 저장한 음이 아니라) — 서버 값은 cv._orig에 있음
    const o0 = cv._orig || {}, ov = Object.keys(snap).map(i => (i in o0 ? o0[i] : snap[i])).filter(v => v != null).sort((x, y) => x - y), mO = ov.length ? Math.round(ov[ov.length >> 1] / 100) : m0;
    // (11/03 10:50 사용자) 센트 단위 미세 조정: 음 이름 + ±센트 · 3반음 넘게 옮기면 소리 경고
    const nmC = (x) => { const r = Math.round(x), c = Math.round((x - r) * 100); return noteName(r) + (c ? `<small class="tfC">${c > 0 ? "+" : ""}${c}¢</small>` : ""); };
    const stEl = d.querySelector(".tfFixSt"), paint = () => { d.querySelector("[data-p]").innerHTML = `${nmC(m)}${Math.abs(m - mO) > 0.004 ? `<small>← ${noteName(mO)}</small>` : ""}`;
      if (Math.abs(m - mO) > 3) stEl.textContent = "⚠ 3반음 넘게 옮기면 소리가 어색할 수 있어요"; try { v4Paint(); } catch {} }; paint();
    // (11/03 11:13 사용자) 소리 = 멜로다인처럼 '목소리'로 그 음(보정 전 보컬이 있으면) · 없으면 사인파. 고르는 순간 1초, 음 이름 누르는 동안 계속
    let vh = null, vtm = null;
    const snd = (mm) => { clearTimeout(vtm); if (vh) { try { vh.stop(true); } catch {} vh = null; } toneOff(); if (st && st.voice) { try { vh = st.voice(b.t0, b.t1, mm); } catch { vh = null; } } if (!vh) tone(mm); };
    const sndOff = () => { clearTimeout(vtm); if (vh) { try { vh.stop(); } catch {} vh = null; } toneOff(); };
    const sndFor = (mm, ms) => { snd(mm); vtm = setTimeout(sndOff, ms); };
    if (!(st && st._quiet)) { try { sndFor(m, 1000); } catch {} }   // (11/06 18:02 사용자) 되돌리기·다시하기로 고를 땐 소리 안 냄
    if (st) st.selSnd = () => { try { sndFor(m, 1000); } catch {} };   // (11/03 15:30 사용자) 이미 고른 막대를 다시 톡 = 처음 고를 때처럼 1초 소리
    let touched = raw && !!(fixed && !fixed.cut && !fixed.off);   // 화음: 고치지 않으면 부른 그대로라, 서버가 고른 음과 같은 음을 골라도 고침으로 남김
    const same = () => !touched && Math.abs(m - mO) < 0.004, rnd = (x) => Math.round(x * 100) / 100;
    const keepFix = () => !!b.ghost || !(same() && !isCut);   // 회색 막대는 같은 음이어도 '이 음으로 맞춤' 기록   // 서버가 고른 음 그대로면 기록 없음(나눈 조각은 나눔 표시로 남김)
    const preview = () => { const o_ = cv._orig || (cv._orig = {}); for (const i in snap) { if (!(i in o_)) o_[i] = snap[i]; cv.pts[i][kt] = Math.round(m * 100); }
      for (const x of cv._tedits || []) if (Math.abs(x.t0 - b.t0) < 0.02 && Math.abs(x.t1 - b.t1) < 0.02) x.c = Math.round(m * 100);   // (11/06) 옮긴 음의 막대도 새 음 높이로
      cv._fixes = fxDrop(prior, b.t0, b.t1).concat(keepFix() ? [{ t0: T0, t1: T1, midi: rnd(m), ...(isCut && same() ? { cut: true } : {}) }] : []); };
    let tm = null;
    const persist = () => { clearTimeout(tm); stEl.textContent = "저장 중…"; tm = setTimeout(() => { tm = null; try { fxSave(onFix, { t0: T0, t1: T1, midi: keepFix() ? rnd(m) : null, ...(isCut && same() ? { cut: true } : {}) }); } catch {} commit(); stEl.textContent = "✓ 저장됨"; }, 450); };
    const core = () => { if (st) { st.v4 = false; st.selSnd = null; st.snapSel = null; st.stepSel = null; st.advRepaint = null; st.cutAtNow = null; } try { sndOff(); } catch {} if (tTm) { clearTimeout(tTm); tTm = null; tSave(); commit(); } if (st) { if (st._dragBase != null && Math.abs(m - st._dragBase) > 0.004) persist(); st._dragBase = null; st.onBarDrag = null; st.onBarDragX = null; st.onBarDragEnd = null; st.onBarDragXEnd = null; st.stopAt = 0; } if (tm) { clearTimeout(tm); tm = null; try { fxSave(onFix, { t0: T0, t1: T1, midi: keepFix() ? rnd(m) : null, ...(isCut && same() ? { cut: true } : {}) }); } catch {} commit(); } toneOff(); if (st) st.sel = null; d.remove(); };
    // (11/02 20:26 사용자) 폰 뒤로(갤럭시 뒤로 밀기) = 고치기 창만 닫기(전체화면은 그대로) — 주석 창과 같은 방식(기록 한 칸)
    const leave = () => { if (sheetClose === close_) sheetClose = null; try { if (history.state && history.state.tuneSheet) { const nl = dropL(); skipPop = true; history.go(-1 - nl); } } catch {} };
    const close_ = (fromPop) => { core(); saveToast(); if (bot) bot._h0 = 0; if (fromPop === true) { if (sheetClose === close_) sheetClose = null; } else leave(); if (st && st.dock) st.dock(); };
    if (!had && !sheetClose) try { history.pushState(Object.assign({}, history.state || {}, { tuneSheet: true }), ""); } catch {}
    sheetClose = close_; close_._fix = true;
    const shut = () => close_();
    { let n = 0; try { n = +(localStorage.getItem("tune_fix_tip") || 0); } catch {} if (n < 3 && !uni) { try { localStorage.setItem("tune_fix_tip", String(n + 1)); } catch {}
      const cb = host.querySelector(".tfCvBox"), tip = document.createElement("div"); tip.className = "tfFixTip"; tip.textContent = "빈 곳 톡 = 고치기 창 닫기"; if (cb) { cb.appendChild(tip); setTimeout(() => tip.remove(), 2600); } } }
    d.addEventListener("pointerdown", (e) => e.stopPropagation()); d.addEventListener("contextmenu", (e) => e.preventDefault());
   // 아래 큰 스위치(창이 뜨면 숨김)와 같은 동작 · 켜짐 표시는 그림 그릴 때 같이
    const step = (dm, beep) => { touched = raw; m = rnd(m + dm); paint(); preview(); persist(); if (beep) sndFor(m, 500); };
    if (st) { st.snapSel = (mm) => { const was = m; step(rnd(mm) - m, true); return was; }; st.stepSel = (dm) => step(dm, true); st._bt = Date.now(); }   // (11/06) 두 번 톡 맞춤 — 같은 단추(▼▲)와 같은 저장 길
    // (11/03 10:50 사용자) ▼▲ 톡 = 반음 · 꾹 누르고 있으면 5센트씩 조금씩(소리 따라감) · 반음 단위는 막대를 누른 채 위아래로도
    d.querySelectorAll("[data-d]").forEach(x => { let hold = null, rep_ = null, long = false;
      const stop = () => { clearTimeout(hold); clearInterval(rep_); hold = rep_ = null; if (long) sndOff(); };
      x.addEventListener("pointerdown", (e) => { e.preventDefault(); long = false; try { x.setPointerCapture(e.pointerId); } catch {}
        hold = setTimeout(() => { long = true; snd(m); rep_ = setInterval(() => { step(+x.dataset.d * 0.05, false); snd(m); }, 90); }, 380); });
      x.addEventListener("pointerup", () => { const wasLong = long; stop(); if (!wasLong) step(+x.dataset.d, true); });
      ["pointercancel", "lostpointercapture"].forEach(ev => x.addEventListener(ev, stop));
      x.onclick = (e) => { if (e.detail === 0) step(+x.dataset.d, true); };   // 키보드(Enter)
      x.addEventListener("contextmenu", (e) => e.preventDefault()); });
    // (11/06 16:02 사용자) 끄는 동안엔 저장 안 함 → 손을 뗄 때 한 번만(제자리로 돌아오면 기록 없음) — 되돌리기 기록에 중간 단계가 안 남게
    // (11/16 16:00 사용자 '음표를 잡고 미세하게 올리려 하면 음이 아래로 순간 점프한 뒤 움직임') 회색(자동 보정 안 한) 음은 막대가 가까운 반음에 그려져 있어
    //   끌기 시작하자마자 '그 반음'으로 고친 셈이 되어 소리·선이 부른 높이에서 그 반음으로 먼저 뛰었음 → 아직 안 고친 회색 음은 지금 부른 높이(머문 곳 기준)에서 시작
    // (11/16 17:09 사용자 '여전히 음 상하 조정 꾹 눌렀을 때 음이 아래에서 시작') 회색 음뿐 아니라 자동 보정 음도: 아직 선생님이 안 고친 음은 '지금 들리는 높이'(파란 선)에서 시작
    //   — 막대(서버가 고른 반음) 높이로 먼저 정해 버리면 파란 선·소리가 그 반음으로 먼저 뛰었다가 움직임
    const ghostBase = () => { if (Math.abs(m - m0) > 1e-6 || (cv._fixes || []).some(f => f && !f.off && !f.cut && f.midi != null && f.t0 < b.t1 - 0.001 && f.t1 > b.t0 + 0.001)) return null;
      try { const P = cv.pts || [], kc_ = 2 + (cv.levels || []).length - 1, mm = fixAbs({ pts: P, _fixes: [{ t0: b.t0, t1: b.t1, midi: 0 }] }); let s_ = 0, n_ = 0;
        for (const [i, v] of mm) { const p = P[i]; if (!p || p[1] == null) continue; const heard = !b.ghost && kc_ >= 2 && p[kc_] != null ? p[kc_] : p[1]; s_ += heard - v; n_++; }   // 들리는 높이 − (부른 높이 − 머문 곳 기준) = 이 음을 그대로 두는 정음
        return n_ ? Math.round(s_ / n_) / 100 : null; } catch { return null; } };
    if (st) { st.onBarDrag = (k, start) => { if (start) { st._dragBase = m; st._dragT = touched; }   /* (11/18 08:14 사용자 '여전히 음을 높이려 할 때 아래 음에서 출발') 잡은 막대 높이 그대로에서 출발(11/16 17:13 '지금 들리는 높이' 출발은 막대가 먼저 아래로 내려가 보여 되돌림) */ const nm_ = rnd(st._dragBase + k); if (nm_ !== m) { if (Math.abs(nm_ - m) > 0.5) buzz(20); else if (Math.floor(nm_ * 20 + 1e-6) !== Math.floor(m * 20 + 1e-6)) buzz(10);   /* (11/06 21:59 사용자) 반음 한 칸 = 진동 · 미세는 5센트마다 짧게 */ touched = raw; m = nm_; st.focusC = m * 100; st.focusMin = true; paint(); preview(); sndFor(m, 400); } }; /* 끄는 음이 화면 밖으로 나가면 그만큼만 따라감 */
      st.onBarDragEnd = () => { if (st._dragBase != null && Math.abs(m - st._dragBase) > 0.004) persist(); else if (raw && st._dragBase != null && touched !== st._dragT) { touched = st._dragT; preview(); } st._dragBase = null; }; }
    const nb = d.querySelector("[data-p]");   // 음 이름을 누르는 동안 그 음 소리
    // (11/06 22:54 사용자 시안 ② 승인) 음 이름 칸에서 바로 위아래로 밀기 · (11/07 09:39 뒤바꿈) 바로 밀면 미세(2px = 1센트) · 꾹 0.6초(진동) 뒤 밀면 반음씩(24px마다) · 톡 = 소리
    let nd = null; if (st && st.onBarDrag && !v4) nb.classList.add("tfNScr");   // (11/18 16:53 사용자 '전체상하와 같은 역할') V4는 음 이름 칸 = 표시 + 누르는 동안 듣기만(미세는 전체상하)
    nb.addEventListener("pointerdown", (e) => { e.preventDefault(); snd(m); if (!(st && st.onBarDrag) || v4) return; try { nb.setPointerCapture(e.pointerId); } catch {}
      const n_ = nd = { id: e.pointerId, y: e.clientY, fine: true, ax: false };   // (11/07 09:39 사용자) 이 칸은 ▼▲ 버튼이 옆에 있으니: 바로 밀면 미세(센트) · 꾹 0.6초(진동) 뒤 밀면 반음씩
      n_.lp = setTimeout(() => { if (nd !== n_ || n_.ax) return; n_.fine = false; buzz(40); nb.classList.remove("fineOn"); void nb.offsetWidth; nb.classList.add("fineOn"); }, LONG_MS); });
    nb.addEventListener("pointermove", (e) => { if (!nd || e.pointerId !== nd.id || !st || !st.onBarDrag) return; const dy = nd.y - e.clientY;
      if (!nd.ax) { if (Math.abs(dy) < 7) return; nd.ax = true; clearTimeout(nd.lp); st.onBarDrag(0, true); }
      st.onBarDrag(nd.fine ? Math.round(dy / 2) / 100 : Math.round(dy / 24), false); });
    const ndEnd = () => { if (!nd) return; const n_ = nd; nd = null; clearTimeout(n_.lp); nb.classList.remove("fineOn"); if (n_.ax && st && st.onBarDragEnd) { try { st.onBarDragEnd(); } catch {} } };
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(ev => nb.addEventListener(ev, ndEnd));
    nb.addEventListener("touchstart", (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });   // (11/03) 길게 눌러도 폰 진동(길게 누르기 반응) 안 나게 — 누르는 동안 소리만
    // (11/03 10:50 아이패드) 손을 떼도 소리가 안 멈추던 문제: 위 줄 주석에 떼기 처리가 묻혀 빠져 있었음 → 떼기·취소·터치 끝 모두에서 끔
    ["pointerup", "pointerleave", "pointercancel", "touchend", "touchcancel"].forEach(ev => nb.addEventListener(ev, sndOff));
    const cut = d.querySelector("[data-cut]");
    const doCut = (tAt) => {   // 세로줄 자리에서 나누기 → 두 조각(같은 음, 노란 테두리 없음) · 조각을 눌러 따로 고침
      clearTimeout(tm); tm = null;
      // (11/13 14:17 사용자 '쪼개기 했는데 세로줄보다 오른쪽에서 나뉨') 창을 연 순간의 세로줄 자리(tNow)가 아니라 ✂를 누른 지금 자리로
      const tc = typeof getT === "function" ? unT(cv, +getT() || 0) : -1, here = tc > b.t0 + 0.04 && tc < b.t1 - 0.04;
      // (11/16 사용자 '회색이었던 노트는 쪼개기가 안 될 때가 있음') 회색(정음 없는) 막대는 정음 칸이 비어 있어 나눠도 막대가 그대로 한 덩어리였고,
      //   '나누기만 함(cut)' 표시라 서버·미리듣기도 무시 → 회색 막대를 나누면 그 음으로 정한 두 조각(cut 아님)으로 만들고 정음 칸도 채움(서버에 정음 없던 곳 = _orig null)
      const gh = !!b.ghost;
      // (11/16 16:12 사용자 '쪼개기만 했는데 보정 라인이 이상하게 바뀜') 회색 막대를 나누면 그 반음으로 정한 두 조각이 되어 부른 선이 크게 끌려갔음
      //   → 회색 조각도 '나누기만 함'(cut, 서버·미리듣기·그래프 모두 무시) + gcut 표시(회색 막대를 그 자리에서 둘로 그림) · 음을 옮기면 그때 고친 음이 됨
      const ts = +(tAt != null ? tAt : here ? tc : atHead ? tNow : (b.t0 + b.t1) / 2).toFixed(2), a = { t0: T0, t1: ts, midi: rnd(m), cut: same() || gh, ...(gh ? { gcut: true } : {}) }, c = { t0: ts, t1: T1, midi: rnd(m), cut: same() || gh, ...(gh ? { gcut: true } : {}) };
      cv._fixes = fxDrop(prior, b.t0, b.t1).concat([a, c]);
      try { fxSave(onFix, a); fxSave(onFix, c); } catch {} sndOff();
      // (11/12 21:00 사용자 '두 군데 쪼갰는데 고르면 한 음으로 크게') 길이·타이밍을 고친 음을 쪼개면 그 고침도 같은 비율로 둘로 나눔 — 안 나누면 옛 한 덩어리 막대가 조각들을 덮어 통째로 골라졌음
      { const te = (cv._tedits || []).find(x => x.t0 < ts - 0.01 && x.t1 > ts + 0.01);
        if (te) { const r_ = (ts - te.t0) / Math.max(1e-6, te.t1 - te.t0), nts = Math.round((te.nt0 + (te.nt1 - te.nt0) * r_) * 100) / 100, A = { t0: te.t0, t1: ts, nt0: te.nt0, nt1: nts, c: te.c }, B_ = { t0: ts, t1: te.t1, nt0: nts, nt1: te.nt1, c: te.c };
          cv._tedits = cv._tedits.filter(x => x !== te).concat([A, B_]);
          if (st && typeof st.onTime === "function") try { fxSave(st.onTime, { t0: te.t0, t1: te.t1, nt0: te.t0, nt1: te.t1, reset: true }); fxSave(st.onTime, A); fxSave(st.onTime, B_); } catch {} } }
      fixSheet(host, cv, { t0: ts, t1: T1, c: Math.round(m * 100), ...(gh ? { ghost: true } : {}) }, onFix, getT, st); };   // (11/16 17:48 사용자 '회색 음 1/3 자르고 2/3 또 자르면 1/3이 붙어버림') 오른쪽 조각도 회색 그대로(예전엔 회색 표시가 빠져 두 번째 자르기가 첫 경계를 지웠음)
    if (cut) cut.onclick = () => doCut();
    if (st) st.cutAtNow = (tt) => { tt = unT(cv, tt); if (tt > b.t0 + 0.04 && tt < b.t1 - 0.04) { buzz(30); doCut(tt); } };   // (11/06 22:20 사용자) 세로줄 위 ✂ 톡 = 그 자리에서 나누기   // (11/03 08:14 사용자) 나누면 오른쪽 조각이 바로 골라진 채로(창은 그대로, 뒤로 가기 기록도 그대로)
    const mrg = d.querySelector("[data-merge]");
    if (mrg) mrg.onclick = () => {   // (11/05 사용자) 합치기: 나눈 조각 둘 → 한 음. 둘 다 '나누기만 한' 조각이고 음을 안 바꿨으면 고침 기록을 지워 서버가 처음 고른 한 음으로, 아니면 지금 고른 음으로 한 덩어리 고침
      clearTimeout(tm); tm = null;
      const o = mgNb, a0 = Math.min(T0, o.t0), a1 = Math.max(T1, o.t1), plain = isCut && !!o.cut && same(), f = { t0: a0, t1: a1, midi: plain ? null : rnd(m) };
      if (!plain) { const o_ = cv._orig || (cv._orig = {}); (cv.pts || []).forEach((p, i) => { if (p[0] >= a0 - 0.001 && p[0] <= a1 + 0.001 && p[kt] != null) { if (!(i in o_)) o_[i] = p[kt]; p[kt] = Math.round(m * 100); } }); }
      cv._fixes = prior.filter(x => !(x.t0 < a1 && x.t1 > a0)).concat(plain ? [] : [f]);
      try { fxSave(onFix, f); } catch {} sndOff();
      fixSheet(host, cv, { t0: a0, t1: a1, c: Math.round(m * 100) }, onFix, getT, st); };
    // (11/03 13:34 사용자) ↺ 톡 = 가장 최근에 저장했던 상태로(한 번씩 거꾸로) · 1초 꾹 = '원본으로 되돌릴까요?' 확인 → 이 음의 음정·타이밍 고침을 모두 지움(보컬 분리 + 기본 보정만 한 상태)
    let tGet = () => null, tSet = () => {}, tOrig = () => {};   // 타이밍 상태(타이밍 모드가 있을 때만 아래에서 채움)
    const H = st ? (st._hist || (st._hist = {})) : {}, hk = b.t0.toFixed(2) + "|" + b.t1.toFixed(2);   // 저장 기록(전체화면을 닫을 때까지)
    const curS = () => ({ m, t: tGet() }), eqS = (a, c) => !!a && !!c && Math.abs(a.m - c.m) < 0.004 && JSON.stringify(a.t) === JSON.stringify(c.t);
    let saved = null; const commit = () => { const c = curS(); if (saved && !eqS(saved, c)) (H[hk] || (H[hk] = [])).push(saved); saved = c; };
    const pSaveNow = () => { clearTimeout(tm); tm = null; preview(); try { fxSave(onFix, { t0: T0, t1: T1, midi: keepFix() ? rnd(m) : null, ...(isCut && same() ? { cut: true } : {}) }); } catch {} };
    const undo = () => { const L = H[hk] || []; if (tm || tTm) { clearTimeout(tm); clearTimeout(tTm); tm = tTm = null; commit(); }   // 아직 저장 대기 중인 것도 한 칸으로
      if (!L.length) { stEl.textContent = "되돌릴 저장이 없어요"; return; }
      const s_ = L.pop(); m = s_.m; paint(); pSaveNow(); if (s_.t) tSet(s_.t); saved = s_; stEl.textContent = "↺ 직전 저장으로 · 저장됨"; try { sndFor(m, 500); } catch {} };
    const toOrig = () => { clearTimeout(tm); tm = null; touched = false; m = mO; paint(); for (const i in snap) cv.pts[i][kt] = i in o0 ? o0[i] : snap[i];   // m = mO; paint(); — 처음(서버가 고른) 음
      cv._fixes = fxDrop(prior, b.t0, b.t1); try { fxSave(onFix, { t0: T0, t1: T1, midi: null }); } catch {}
      tOrig(); if (uni && advBox) { try { G.TuneAdv.resetNote(st, cv, b); G.TuneAdv.panel(advBox, b, st, cv); placeOrg(); } catch {} } else if (v4) { try { G.TuneAdv.resetNote(st, cv, b); } catch {} } H[hk] = []; saved = curS(); stEl.textContent = raw ? "↺ 되돌림 · 부른 그대로 · 저장됨" : "↺ 되돌림 · 자동 보정으로 · 저장됨"; };
    { const fb_ = d.querySelector("[data-fit]"); if (fb_) { fb_.addEventListener("pointerdown", (e) => e.stopPropagation()); fb_.onclick = (e) => { e.stopPropagation(); step(0, true); }; } }
    const askOrig = () => { const old = (host.querySelector(".tfCfm")); if (old) old.remove();
      const cf = document.createElement("div"); cf.className = "tfCfm"; cf.setAttribute("role", "dialog");
      cf.innerHTML = raw ? `<div class="tfCfmBox"><b>이 화음 음을 부른 그대로로 되돌릴까요?</b><p>이 음에 고친 것을 지워요. 메인 노래는 그대로예요.</p><div class="tfCfmRow"><button type="button" data-cf="0">취소</button><button type="button" class="pri" data-cf="1">확인</button></div></div>` : `<div class="tfCfmBox"><b>이 음을 자동 보정으로 되돌릴까요?</b><p>이 음의 ${uni ? "음정·타이밍·고급" : "음정·타이밍"} 고침을 모두 지우고, 서버가 자동으로 보정한 상태로 돌아가요. (보정 없이 부른 그대로는 '🎤 원음')</p><div class="tfCfmRow"><button type="button" data-cf="0">취소</button><button type="button" class="pri" data-cf="1">확인</button></div></div>`;
      cf.addEventListener("pointerdown", (e) => e.stopPropagation());
      const ly = G.Brand && G.Brand.layer ? G.Brand.layer(() => cf.remove()) : { close: () => cf.remove() };   // 뒤로 가기 = 이 확인 창만 닫힘
      cf.addEventListener("click", (e) => { if (e.target === cf) ly.close(); });
      cf.querySelectorAll("[data-cf]").forEach(x => x.onclick = (e) => { e.stopPropagation(); ly.close(); if (x.dataset.cf === "1") toOrig(); });
      host.appendChild(cf); };
    // (11/09 10:47 사용자 고) 인식 옥타브 바로잡기: 음 높이 추적이 한 옥타브 틀리게 읽은 음 → 인식만 한 옥타브(소리는 그대로) · 완성본 다시 만들기 때 서버도 같은 높이로 봄
    const octB = d.querySelector("[data-oct]"); if (octB) { const paintO = () => { const v = typeof cv.octOf === "function" ? cv.octOf(b.t0, b.t1) : 0; octB.classList.toggle("on", !!v); const tx_ = v > 0 ? "8va↑" : v < 0 ? "8va↓" : "8va"; if (v4) octB.innerHTML = `<i>${tx_}</i><small>옥타브</small>`; else octB.textContent = tx_; }; paintO();
      octB.addEventListener("pointerdown", (e) => e.stopPropagation());
      octB.onclick = (e) => { e.stopPropagation(); const old = host.querySelector(".tfCfm"); if (old) old.remove(); const cur = typeof cv.octOf === "function" ? cv.octOf(b.t0, b.t1) : 0;
        const cf = document.createElement("div"); cf.className = "tfCfm"; cf.setAttribute("role", "dialog");
        cf.innerHTML = `<div class="tfCfmBox"><b>이 음 높이를 한 옥타브 틀리게 읽었나요?</b><p>소리는 그대로 두고 <b>인식만</b> 한 옥타브 바꿔요. 그래프는 바로, 보정은 완성본 다시 만들기 뒤에 바뀐 높이로 해요.</p><div class="tfCfmRow"><button type="button" data-o="1"${cur > 0 ? " class=\"pri\"" : ""}>▲ 옥타브 위로</button><button type="button" data-o="-1"${cur < 0 ? " class=\"pri\"" : ""}>▼ 옥타브 아래로</button></div><div class="tfCfmRow" style="margin-top:8px">${cur ? `<button type="button" data-o="0">표시 지우기</button>` : ""}<button type="button" data-o="x">취소</button></div></div>`;
        cf.addEventListener("pointerdown", (e2) => e2.stopPropagation());
        const ly = G.Brand && G.Brand.layer ? G.Brand.layer(() => cf.remove()) : { close: () => cf.remove() };
        cf.addEventListener("click", (e2) => { if (e2.target === cf) ly.close(); });
        cf.querySelectorAll("[data-o]").forEach(x => x.onclick = (e2) => { e2.stopPropagation(); ly.close(); if (x.dataset.o === "x") return; const dd = +x.dataset.o;
          try { cv.onOctave(b.t0, b.t1, dd); } catch (e3) { console.warn("옥타브", e3); } paintO(); stEl.textContent = dd ? `🎚 인식 한 옥타브 ${dd > 0 ? "위" : "아래"} · 저장됨` : "🎚 옥타브 표시 지움 · 저장됨"; });
        host.appendChild(cf); }; }
    // (11/09 12:39 사용자 '자동 보정 선이 맘에 안 들어 원본으로 — 그런데 그대로') '↺ 자동' = 선생님 고침만 지움(자동 보정은 남음) · '🎤 원음' = 이 음은 보정 안 함(부른 그대로)
    const rawB = d.querySelector("[data-raw]"); if (rawB) { const isRaw = () => (cv._fixes || []).some(x => x.off && selHit(x, b)); rawB.classList.toggle("on", isRaw());
      rawB.addEventListener("pointerdown", (e) => e.stopPropagation());
      rawB.onclick = (e) => { e.stopPropagation(); clearTimeout(tm); tm = null; const was = isRaw(), f = was ? { t0: T0, t1: T1, midi: null } : { t0: T0, t1: T1, midi: null, off: true };
        cv._fixes = fxDrop(prior, b.t0, b.t1).concat(was ? [] : [{ t0: b.t0, t1: b.t1, midi: null, off: true }]); try { fxSave(onFix, f); } catch {}
        rawB.classList.toggle("on", !was); saved = curS(); stEl.textContent = was ? "🎤 원음 끔 · 자동 보정 · 저장됨" : "🎤 이 음은 보정 안 함(부른 그대로) · 저장됨"; }; }
    d.querySelectorAll("[data-r],[data-tr]").forEach(x => { let hold = null, fired = false;
      const stop = () => { clearTimeout(hold); hold = null; x.classList.remove("hold"); };
      x.addEventListener("pointerdown", (e) => { e.preventDefault(); fired = false; try { x.setPointerCapture(e.pointerId); } catch {} x.classList.add("hold"); hold = setTimeout(() => { fired = true; stop(); askOrig(); }, 1000); });
      x.addEventListener("pointerup", () => { const f_ = fired; stop(); if (!f_) askOrig(); });   // (11/09 10:47 사용자 고) 기본·고급 모두 톡 = 이 음 원래대로(확인 창) · 한 단계 되돌리기는 아래 ↶
      ["pointercancel", "lostpointercapture"].forEach(ev => x.addEventListener(ev, stop));
      x.onclick = (e) => { if (e.detail === 0) askOrig(); };
      x.addEventListener("contextmenu", (e) => e.preventDefault()); });
    // ── 타이밍·길이 ──
    const setMd = (md) => { if (!tOn) return; if (md === "a" && !(st.onAdv && st.advOn)) md = "p"; st.fixMode = md; d.classList.toggle("tmode", md === "t"); d.classList.toggle("amode", md === "a");
      if (md === "a") { try { G.TuneAdv.panel(d.querySelector(".tfFixBox"), b, st, cv); } catch (e) { console.warn("고급 보정", e); } }   /* (11/04 사용자) 고급 보정 모드: 원장(과 원장이 열어 준 강사)만 */ d.querySelectorAll("[data-md]").forEach(x => { const on = x.dataset.md === md; x.classList.toggle("on", on); x.setAttribute("aria-pressed", String(on)); }); if (md === "t") sndOff(); };
    const orgBtn = d.querySelector(".tfOrg"), placeOrg = () => {};   // (11/09 11:14 사용자) 원본 버튼 = 기본·고급 모두 창 맨 윗줄 오른쪽(상태 글 옆) — 탭 줄로 옮기지 않음   // (11/06 사용자) 원본 버튼 = 탭 줄(흐름·이어짐…) 오른쪽 빈 곳
    if (uni) { const sn = d.querySelector("[data-snap]"); if (sn) { sn.addEventListener("pointerdown", (e) => e.stopPropagation()); sn.onclick = () => { try { st.snapNote && st.snapNote(); } catch {} }; } }
    { const sw = d.querySelector("[data-vsw]"); if (sw) { sw.addEventListener("pointerdown", (e) => e.stopPropagation()); sw.onclick = (e) => { e.stopPropagation(); v4Set(!v4); core(); fixSheet(host, cv, b, onFix, getT, st); try { st.paintVTop && st.paintVTop(); } catch {} }; } }
    if (v4) { st.fixMode = "p"; st.advRepaint = () => { try { v4Paint(); } catch {} }; }
    else if (uni) { st.fixMode = "p"; advBox = d.querySelector(".tfUniAdv"); try { G.TuneAdv.panel(advBox, b, st, cv); placeOrg(); } catch (e) { console.warn("고급 보정", e); } st.advRepaint = () => { try { G.TuneAdv.panel(advBox, b, st, cv); placeOrg(); } catch {} }; }
    else if (tOn) { setMd(bu ? "p" : tMode ? "t" : "p");   /* (11/05 00:06 사용자 '음표 눌러도 나누기·위아래가 안 됨') 고급 보정을 켜도 음표를 누르면 늘 🎵 음정(기본)부터 — 🎛 고급은 탭 한 번 */ d.querySelectorAll("[data-md]").forEach(x => x.onclick = () => setMd(x.dataset.md)); }
    if (!tOn) { saved = curS(); return; }
    const L0 = b.t1 - b.t0, sameT = (x) => Math.abs(x.t0 - b.t0) < 0.02 && Math.abs(x.t1 - b.t1) < 0.02, te0 = (cv._tedits || []).find(sameT);
    let n0 = te0 ? te0.nt0 : b.t0, n1 = te0 ? te0.nt1 : b.t1;
    const r2 = (x) => Math.round(x * 100) / 100, tSame = () => Math.abs(n0 - b.t0) < 0.005 && Math.abs(n1 - b.t1) < 0.005;
    const tClamp = (edge) => {   // 옮기기 ±0.6초 · 길이 원래의 0.3~2배(최소 0.06초) — 서버가 받아들이는 범위(1/4~4배) 안
      // (12/21 사용자 'E4음의 뒷길이가 왜 더이상 줄어들지 않지') 예전: 뒤길이 막대 끝이 늘 −원래 길이×0.5로 고정 → 앞길이로 음을 앞으로 늘린 뒤엔 실제 길이가 길어도 거기서 멈춤 · 0.5배도 빡빡
      //   → 막대 범위는 넓게(앞길이로 늘린 만큼까지) 두고, 실제 한계는 여기서 지금 길이 기준으로
      const lo = Math.max(0.06, L0 * 0.3), hi = L0 * 2;
      if (edge === "l") { n0 = Math.max(0, b.t0 - 0.6, Math.min(b.t0 + 0.6, n0, n1 - lo)); n0 = Math.max(n0, n1 - hi); }
      else { n0 = Math.max(0, b.t0 - 0.6, Math.min(b.t0 + 0.6, n0)); n1 = Math.max(n0 + lo, Math.min(n0 + hi, n1)); }
      n0 = r2(n0); n1 = r2(n1); };
    const tn = d.querySelector("[data-tp]") || document.createElement("button"), tInfo = () => { const dt = n0 - b.t0, dl = (n1 - n0) - L0, f = (x) => (x > 0 ? "+" : "−") + Math.abs(x).toFixed(2) + "초"; return (Math.abs(dt) > 0.004 ? " · 앞뒤 " + f(dt) : "") + (Math.abs(dl) > 0.004 ? " · 길이 " + f(dl) : ""); }, tPaint0 = () => { const dt = n0 - b.t0, dl = (n1 - n0) - L0, sg = (x) => (x > 0.004 ? "+" : x < -0.004 ? "−" : "±") + Math.abs(x).toFixed(2);
      tn.innerHTML = `${sg(dt)}초<small>길이 ${Math.abs(dl) > 0.004 ? sg(dl) + "초" : "그대로"}</small>`; };
    let tPaint = tPaint0;   // (11/06) 기본 모드 위치·길이 칸도 같이 다시 그리도록 바꿔 끼울 수 있게
    const tPreview = () => { cv._tedits = (cv._tedits || []).filter(x => !sameT(x)).concat(tSame() ? [] : [{ t0: b.t0, t1: b.t1, nt0: n0, nt1: n1, c: Math.round(m * 100) }]); };   // 지금 음정 높이에(음정을 바꾼 뒤 옮겨도 막대가 제 높이)
    tSave = () => { try { const sb_ = sibBefore(cv, st, b.t0); fxSave(st.onTime, { t0: b.t0, t1: b.t1, nt0: n0, nt1: n1, ...(sb_ != null ? { sib: sb_ } : {}) }); } catch {} stEl.textContent = "✓ 저장됨" + (uni || bu ? tInfo() : ""); };
    const tPersist = () => { clearTimeout(tTm); stEl.textContent = "저장 중…" + (uni || bu ? tInfo() : ""); tTm = setTimeout(() => { tTm = null; tSave(); commit(); }, 450); };
    const tStep = (kind, dv) => { if (kind === "m") { n0 += dv; n1 += dv; tClamp("m"); } else { n1 += dv; tClamp("r"); } tPaint(); tPreview(); tPersist(); };
    tPaint();
    if (v4) v4Build();
    function v4Build() {   // (11/18 V4) 손잡이 칸 = 고급의 끌어서 조절하는 칸 · 길이·이어짐 = 좌우로(15:50 사용자) · 나머지 = 위아래로 · 톡 한 칸 · 두 번 톡 원래대로
      const TA = G.TuneAdv, ra = d.querySelector("[data-v4a]"), rb = d.querySelector("[data-v4b]"), cs = [];
      const sg_ = (x) => (Math.abs(x) < 0.005 ? "0" : (x > 0 ? "+" : "−") + Math.abs(x).toFixed(2));
      const cents_ = (v) => (Math.round(v) ? `${v > 0 ? "+" : "−"}${Math.abs(Math.round(v))}¢` : "0");
      const ms_ = (v) => (v ? `${Math.round(v)}ms` : "0");
      const P = (bb, k) => TA.v4Param(st, cv, bb, k);
      const sc = (lbl, gs, o) => { const c = TA.scrub(lbl, gs.get, gs.set, Object.assign({ dead: 14, noTap: true }, o), true); cs.push(c); return c; };   // (11/18 16:53 사용자 '미스터치에 덜 민감하게') 14px 무딘 구간 · 한 번 톡으로는 안 바뀜(두 번 톡 = 원래 값)
      // 앞 음(바로 붙은 음)이 있어야 앞이어짐 · 뒤 음이 붙어 있어야 뒤이어짐(서버 이어짐 규칙: 0.12초 안)
      // (11/18 17:15 사용자 '여기 음이 회색 막대마저 없네') 두 음 사이 미끄러지는 곳(막대 없음)도 이어짐으로 다듬게: 앞 음 끝 바로 뒤에 목소리가 이어지면(서버 규칙 0.12초) 막대 사이가 0.6초까지 떨어져도 OK
      const voicedAfter = (tt) => (cv.pts || []).some(p => p[0] > tt + 0.005 && p[0] - tt <= 0.12 && p[1] != null);
      const prevB = barsIn(cv, b.t0 - 3, b.t0 + 0.001).filter(x => x.t1 <= b.t0 + 0.02 && b.t0 - x.t1 < 0.6 && Math.abs(x.t0 - b.t0) > 0.02 && voicedAfter(x.t1)).pop() || null;
      const nextOk = voicedAfter(b.t1);
      const off_ = (c, ok, why) => { if (!ok) { c.classList.add("v4off"); c.title = why; } return c; };
      const fine = { get: () => m, set: (v) => { m = rnd(v); paint(); preview(); persist(); if (vh && vh.set) vh.set(m); else snd(m); } };   // (11/18 16:53 사용자) 전체상하를 움직이는 동안 그 음 목소리
      const tIn = { get: () => r2(n0 - b.t0), set: (v) => { n0 = b.t0 + v; tClamp("l"); tPaint(); tPreview(); tPersist(); } };
      const tOut = { get: () => r2(n1 - b.t1), set: (v) => { n1 = b.t1 + v; tClamp("r"); tPaint(); tPreview(); tPersist(); } };
      const noop = { get: () => 0, set: () => {} };
      const put_ = (k, c) => { const sl = d.querySelector(`[data-slot="${k}"]`); if (sl) sl.replaceWith(c); };
      // (11/24 사용자 C안) 전체상하 칸만 넓게 + 주황 테두리 + 굵은 아이콘
      const key_ = (c) => { c.classList.add("tfV4Key"); return c; };
      put_("tin", off_(sc("앞이어짐", prevB ? P({ t0: prevB.t0, t1: prevB.t1 }, "tr_in") : noop, { step: 20, min: -800, max: 800, def: 0, fmt: (v) => (v < 0 ? `+${Math.round(-v)}ms` : ms_(v)), ico: "trin", px: 10, inv: true }), !!prevB, "바로 앞에 붙은 음이 없어요"));
      put_("bin", sc("앞상하", P(b, "tilt_in"), { step: 5, min: -300, max: 300, def: 0, vert: true, fmt: cents_, ico: "bin", px: 6 }));
      put_("lin", sc("앞길이", tIn, { step: 0.02, min: -0.6, max: 0.6, def: 0, fmt: sg_, ico: "lenL", px: 10 }));
      put_("fine", key_(sc("전체상하", fine, { step: 0.01, min: m0 - 12, max: m0 + 12, def: mO, vert: true, fmt: (v) => { const r = Math.round(v), c = Math.round((v - r) * 100); return noteName(r) + (c ? (c > 0 ? "+" : "") + c : ""); }, ico: "pitch", px: 4, longStep: 1, longPx: 28, longLabel: "🎹 반음 단위", onLong: () => snd(m), onStart: () => snd(m), onEnd: () => { clearTimeout(vtm); vtm = setTimeout(sndOff, 250); } })));
      put_("lout", sc("뒤길이", tOut, { step: 0.02, min: -(L0 + 0.6), max: L0 + 0.6, def: 0, fmt: sg_, ico: "lenR", px: 10 }));
      put_("bout", sc("뒤상하", P(b, "tilt_out"), { step: 5, min: -300, max: 300, def: 0, vert: true, fmt: cents_, ico: "bout", px: 6 }));
      put_("tout", off_(sc("뒤이어짐", nextOk ? P(b, "tr_out") : noop, { step: 20, min: -800, max: 800, def: 0, fmt: (v) => (v < 0 ? `−${Math.round(-v)}ms` : ms_(v)), ico: "tr", px: 10 }), nextOk, "바로 뒤에 붙은 음이 없어요"));
      put_("tilt", sc("기울기", P(b, "tilt"), { step: 10, min: -300, max: 300, def: 0, vert: true, fmt: cents_, ico: "tilt", px: 8 }));
      put_("vib", sc("비브라토", P(b, "vib"), { step: 0.25, min: 0, max: 2, def: 1, vert: true, fmt: (v) => `${Math.round(v * 100)}%`, ico: "vib", px: 10 }));
      put_("fmt", sc("포먼트", P(b, "formant"), { step: 0.25, min: -3, max: 3, def: 0, vert: true, fmt: (v) => (v ? (v > 0 ? "+" : "−") + Math.abs(v) : "0"), ico: "fmt", px: 10 }));
      put_("gain", sc("볼륨", P(b, "gain_db"), { step: 1, min: -25, max: 12, def: 0, vert: true, fmt: (v) => (v <= -25 ? "무음" : v ? `${v > 0 ? "+" : ""}${Math.round(v)}dB` : "0"), ico: "gain", px: 10 }));
      put_("atk", sc("어택", P(b, "attack"), { step: 0.25, min: -1, max: 1, def: 0, vert: true, fmt: (v) => (v ? (v > 0 ? "단단 " : "부드 ") + Math.round(Math.abs(v) * 100) + "%" : "0"), ico: "attack", px: 10 }));   // (11/24 · 멜로다인 Attack Speed) 음 시작: + 단단 · − 부드럽게
      v4Paint = () => cs.forEach(c => c._paint && c._paint());
      const tp0 = tPaint; tPaint = () => { tp0(); v4Paint(); };
    }
    const buT = bu && d.querySelector(".tfBuT");
    if (buT && G.TuneAdv && G.TuneAdv.scrub) {   // 위치·길이 = 고급의 '끌어서 조절하는 칸'(좌우로 밀기 · 톡 한 칸 · 두 번 톡 원래대로)
      const sg_ = (x) => (Math.abs(x) < 0.005 ? "±0.00초" : (x > 0 ? "+" : "−") + Math.abs(x).toFixed(2) + "초");
      const cs = [G.TuneAdv.scrub("위치", () => r2(n0 - b.t0), (v) => { const L_ = n1 - n0; n0 = b.t0 + v; n1 = n0 + L_; tClamp("m"); tPaint(); tPreview(); tPersist(); }, { step: 0.02, min: -0.6, max: 0.6, def: 0, fmt: sg_ }, true),
        G.TuneAdv.scrub("길이", () => r2((n1 - n0) - L0), (v) => { n1 = n0 + L0 + v; tClamp("r"); tPaint(); tPreview(); tPersist(); }, { step: 0.02, min: -L0 * 0.7, max: L0, def: 0, fmt: (x) => (Math.abs(x) < 0.005 ? "그대로" : sg_(x)) }, true)];
      buT.className = "tfBuT advCells"; cs.forEach(c => buT.appendChild(c));
      tPaint = () => { tPaint0(); cs.forEach(c => c._paint && c._paint()); }; }
    d.querySelectorAll("[data-tm],[data-tl]").forEach(x => { let hold = null, rep_ = null, long = false; const kind = x.dataset.tm ? "m" : "l", dv = +(x.dataset.tm || x.dataset.tl) * 0.02;
      const stop = () => { clearTimeout(hold); clearInterval(rep_); hold = rep_ = null; };
      x.addEventListener("pointerdown", (e) => { e.preventDefault(); long = false; try { x.setPointerCapture(e.pointerId); } catch {}
        hold = setTimeout(() => { long = true; rep_ = setInterval(() => tStep(kind, dv), 90); }, 380); });
      x.addEventListener("pointerup", () => { const wasLong = long; stop(); if (!wasLong) tStep(kind, dv); });
      ["pointercancel", "lostpointercapture"].forEach(ev => x.addEventListener(ev, stop));
      x.onclick = (e) => { if (e.detail === 0) tStep(kind, dv); };
      x.addEventListener("contextmenu", (e) => e.preventDefault()); });
    tn.onclick = () => { if (tTm) { clearTimeout(tTm); tTm = null; tSave(); commit(); } setTimeout(() => { try { st.playSeg && st.playSeg(Math.max(0, Math.min(n0, b.t0) - 0.4), Math.max(n1, b.t1) + 0.3); } catch {} }, 60); };   // 고친 소리로 그 근처만 듣기
    tGet = () => [n0, n1];
    tSet = (t) => { n0 = t[0]; n1 = t[1]; tPaint(); tPreview(); clearTimeout(tTm); tTm = null; tSave(); };
    tOrig = () => { clearTimeout(tTm); tTm = null; n0 = b.t0; n1 = b.t1; tPaint(); tPreview(); try { fxSave(st.onTime, { t0: b.t0, t1: b.t1, nt0: b.t0, nt1: b.t1, reset: true }); } catch {} };   // 원래 녹음 시간으로(예전에 다시 만든 고침까지 지움)
    saved = curS();
    st.onBarDragX = (dt, edge, start) => { if (start) { st._tb = [n0, n1]; st._tbHome = true; st._tbAway = false; return; } const [a0, a1] = st._tb || [n0, n1];
      if (edge === "l") n0 = a0 + dt; else if (edge === "r") n1 = a1 + dt; else { n0 = a0 + dt; n1 = a1 + dt; }
      if (st.beatOn && edge !== "r") { const bt = beatNear(cv, n0); if (bt != null && Math.abs(bt - n0) <= BEAT_SNAP) { const dd = bt - n0; n0 = bt; if (edge === "c") n1 += dd; } }   // (11/06) 🥁 박자 맞춤: 음 시작을 가까운 박에 착(스마트 어택)
      // (11/06 17:59 사용자) 늘렸다 줄였다 하다 처음 자리(누르기 시작할 때 길이)로 돌아오면 진동 + 그 자리에 살짝 붙음(±0.015초)
      const DET = 0.015, home = Math.abs(n0 - a0) <= DET && Math.abs(n1 - a1) <= DET; if (home) { n0 = a0; n1 = a1; }
      if (home && !st._tbHome && st._tbAway) { buzz(HOME_BUZZ); st.pulse = st.hdl && st.hdl[edge] ? { x: st.hdl[edge].x, y: st.hdl[edge].y, at: performance.now() } : st.pulse; }
      st._tbHome = home; if (!home) st._tbAway = true;
      tClamp(edge === "c" ? "m" : edge); tPaint(); tPreview(); };
    st.onBarDragXEnd = () => { const b0 = st._tb; st._tb = null; if (b0 && (Math.abs(n0 - b0[0]) > 0.004 || Math.abs(n1 - b0[1]) > 0.004)) tPersist(); };   // 손 뗄 때 한 번만 저장
  }
  // (11/03 13:46 사용자 승인) 여러 음 고르기: 켜 둔 동안 그래프를 좌우로 끌면 그 구간의 음들이 골라짐(시간 이동은 두 손가락) → [↺ 원본으로] = 그 안의 음정·타이밍 고침만 지움(10초 되살리기)
  // (11/05 사용자 시안 승인 '다 고고') 얇은 도구줄: [☑ N음 · 구간 | ▼ ▲ ↺원본 ✕] + 안내 한 줄 · ▼▲ = 고른 음 전부 반음씩 한꺼번에(저장은 한 번에 묶어서)
  // barsIn = 화면에 그려지는 정음 막대(위 draw와 같은 규칙)를 시간 구간[a,b]로 모음 · 아주 짧은(0.1초 미만, 안 고친) 조각은 제외
  // (11/24) 박자 맞춤 계획: beats 박 시각, notes [[t0,t1],...](시간순), div 1|2(½박), k 0~1, all = 곡 전체 음(겹침 검사) → [[nt0,nt1] | null, ...]
  function quantPlan(beats, notes, div, k, all) {
    const G_ = []; for (let i = 0; i < beats.length; i++) { G_.push(beats[i]); if (div === 2 && i + 1 < beats.length) G_.push((beats[i] + beats[i + 1]) / 2); }
    const r4 = (x) => Math.round(x * 1e4) / 1e4, out = []; let prevEnd = -1;
    for (let i = 0; i < notes.length; i++) { const [t0, t1] = notes[i]; let lo = 0, hi = G_.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (G_[m] <= t0) lo = m; else hi = m; }
      const g = Math.abs(G_[lo] - t0) <= Math.abs(G_[hi] - t0) ? G_[lo] : G_[hi];
      const dt = (g - t0) * k; if (Math.abs(dt) < 0.005) { out.push(null); prevEnd = Math.max(prevEnd, t1); continue; }
      let n0 = t0 + dt, n1 = t1 + dt; const nxt = all.filter(x => x[0] > t0 + 0.01).sort((p, q) => p[0] - q[0])[0], nxtS = nxt ? nxt[0] : Infinity;
      if (n1 > nxtS - 0.02) n1 = nxtS - 0.02; if (n0 < prevEnd + 0.02 || n1 - n0 < 0.06) { out.push(null); prevEnd = Math.max(prevEnd, t1); continue; }
      out.push([r4(n0), r4(n1)]); prevEnd = n1; }
    return out;
  }
  const wrap_ = (h) => (h && h.closest ? h.closest("#tuneFs") : null);
  function barsIn(cv, a, b) {
    const kt = tgCol(cv); if (!kt) return [];
    const fx = cv._fixes || [], fxOf = (tt) => fx.findIndex(x => tt >= x.t0 - 1e-6 && tt < x.t1 - 1e-6), pts = cv.pts || [], runs = []; let run = null;
    for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[i + 1];
      if (p[0] > b + BAR_GAP) break;
      if (p[kt] == null) { run = null; continue; }
      const cont = q && q[kt] === p[kt] && q[0] - p[0] < BAR_GAP && fxOf(q[0]) === fxOf(p[0]);
      if (!run) { run = { t0: p[0], t1: p[0], c: p[kt], idx: [] }; runs.push(run); }
      run.idx.push(i); run.t1 = cont ? q[0] : p[0] + 0.04;
      if (!cont) { const fi = fxOf(run.t0); if (fi >= 0) { run.t0 = fx[fi].t0; run.t1 = fx[fi].t1; run.fx = fx[fi]; } run = null; } }
    return runs.filter(r => (r.fx || r.t1 - r.t0 >= 0.1) && r.t0 < b && r.t1 > a);
  }
  // (11/12 14:40) flexPlan = 여러 음 비율 늘이기: 고정점 F, 끄는 끝 E → nE. 모든 경계 x → F + (x − F)·r (r = (F − nE)/(F − E)) · 음마다 범위(길이 0.3~2배·원래 자리에서 1.5초 안) 밖이면 null
  // base = [[막대(원래 t0·t1), 지금 시작, 지금 끝], …]
  const STR_K = 0.25;   // (11/12 15:57 사용자) 분홍 선·음표 끝 끌기 = 손가락 움직임의 1/4
  function flexPlan(base, F, E, nE) { const r = (F - nE) / (F - E), r2 = (x) => Math.round(x * 100) / 100, plan = [];
    if (!(r > 0) || !Number.isFinite(r)) return null;
    for (const [b_, c0, c1] of base) { const n0 = r2(F + (c0 - F) * r), n1 = r2(F + (c1 - F) * r), L0 = b_.t1 - b_.t0;
      if (Math.abs(n0 - b_.t0) > 1.5 || Math.abs(n1 - b_.t1) > 1.5 || (n1 - n0) < Math.max(0.06, L0 * 0.3) || (n1 - n0) > L0 * 2 + 1e-9) return null;
      plan.push([b_, n0, n1]); }
    return plan; }
  // groupShift = 구간 안 정음 막대 전부를 semis 반음 옮김(화면·고침 기록 갱신) → 저장할 고침 목록을 돌려줌(서버 반영은 부른 쪽이 한 번에)
  function groupShift(cv, a, b, semis) {
    const kt = tgCol(cv), runs = barsIn(cv, a, b), out = [];
    if (!runs.length) return out;
    const o_ = cv._orig || (cv._orig = {}), r2 = (x) => Math.round(x * 100) / 100; let nf = (cv._fixes || []).slice();
    for (const r of runs) {
      const ov = r.idx.map(i => (i in o_ ? o_[i] : cv.pts[i][kt])).sort((x, y) => x - y), oC = ov[ov.length >> 1];   // 서버가 처음 고른 음
      const m = r2(r.c / 100 + semis), same = Math.abs(m * 100 - oC) < 0.4, isCut = !!(r.fx && r.fx.cut);
      for (const i of r.idx) { if (!(i in o_)) o_[i] = cv.pts[i][kt]; cv.pts[i][kt] = Math.round(m * 100); }
      const t0 = +r.t0.toFixed(2), t1 = +r.t1.toFixed(2), keep = !(same && !isCut), f = { t0, t1, midi: keep ? m : null, ...(isCut ? { cut: true } : {}) };   // 나눔 표시는 옮겨도 유지(서버는 이 표시를 안 봄 — 화면에서 나눈 조각을 계속 알아보기 위함)
      nf = nf.filter(x => !(x.t0 < t1 && x.t1 > t0)); if (keep) nf.push(f); out.push(f); }
    cv._fixes = nf.sort((x, y) => x.t0 - y.t0);
    return out;
  }
  // (12/27) 보정 모드 여러 음 창 = 한 음 창(tfV4)과 같은 칸 두 줄(가로로 넘치지 않음): 위 = 도구, 아래 = 고른 음 · 앞 끝 ◀▶ · 뒤 끝 ◀▶ · 볼륨 · ✕
  //   단추는 옮기기만(누르기·켜고 끄기 연결은 그대로) · 글자는 아이콘 + 작은 이름
  function v4Multi(d, gv) {
    const box = d.querySelector(".tfFixBox"), mb = d.querySelector(".tfMB"), ar = d.querySelector(".tfMAr"); if (!box || !mb) return;
    d.classList.add("tfV4", "tfMV4"); box.classList.add("tfV4Box");
    const q = (k) => d.querySelector(k), row = (k) => { const r = document.createElement("div"); r.className = "tfV4R"; r.dataset[k] = ""; return r; };
    const tile = (b, ic, lb) => { if (!b) return null; b.classList.add("tfV4B"); b.innerHTML = `<i>${ic}</i><small>${lb}</small>`; return b; };
    const ra = row("v4ma"), rbw = row("v4mb");
    for (const [k, ic, lb] of [["[data-uv]", "🌬", "치찰·호흡"], ["[data-mq]", "♩", "박자"], ["[data-mend]", "⇥", "끝까지"], ["[data-mlv]", "🔊", "고르게"], ["[data-mcp]", "🎯", "맞추기"], ["[data-mraw]", "🎤", "원음"], ["[data-mfit]", "🧲", "맞춤"], ["[data-mr]", "↺", "되돌리기"]]   /* (코덱스 [91]) 원음·되돌리기 = 한 음 창과 같은 6·7번째 */) { const b = tile(q(k), ic, lb); if (b) ra.appendChild(b); }
    const hd = document.createElement("div"); hd.className = "tfV4B tfMHd"; const nm = q("[data-mn]"), tm = q(".tfFixTm"); if (nm) hd.appendChild(nm); if (tm) hd.appendChild(tm); rbw.appendChild(hd);
    for (const [k, ic, lb] of [['[data-mf="0"][data-v="-1"]', "◀", "시작"], ['[data-mf="0"][data-v="1"]', "▶", "시작"], ['[data-mf="1"][data-v="-1"]', "◀", "끝"], ['[data-mf="1"][data-v="1"]', "▶", "끝"]]   /* (코덱스 [91]) '앞 끝·뒤 끝' → '시작·끝' */) { const b = tile(q(k), ic, lb); if (b) rbw.appendChild(b); }
    if (gv) { const sc = gv.querySelector(".advSc"); if (sc && !sc.querySelector(".advScL")) { const l = document.createElement("small"); l.className = "advScL"; l.textContent = "볼륨"; sc.appendChild(l); } rbw.appendChild(gv); }
    const x = tile(q("[data-mx]"), "✕", "끝내기"); if (x) rbw.appendChild(x);
    const fb = q("[data-mnote]"); if (fb) ra.appendChild(tile(fb, "💬", "피드백"));
    mb.replaceWith(ra); ra.after(rbw); if (ar) ar.remove();
  }
  function multiSheet(host, cv, st, keep, keepSel) {
    const o = st.o || {}, mm = (x) => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, "0")}`;
    const had = keep || !!host.querySelector(".tfFix:not(.tfDock)"); host.querySelectorAll(".tfFix").forEach(x => x.remove());
    const d = document.createElement("div"); d.className = "tfFix tfMulti" + (st.advOn ? " tfUni" : " tfMGr"); const uvOn = !!(st.advOn && st.onAdv && G.TuneAdv && G.TuneAdv.uvSheet);   // 🌬 치찰음·호흡 = 보정 모드에서 고른 구간의 도구
    d.innerHTML = `<div class="tfFixBox"><div class="tfMB"><span class="tfMI"><b data-mn>☑ 음을 골라 주세요</b><span class="tfFixTm">꾹 누른 채 끌어요</span></span>
      ${!st.advOn && st.onAddRange && !st.lyrEd ? `<button type="button" class="tfMNote" data-mnote disabled>💬 피드백</button>` : ""}      ${uvOn ? `<button type="button" data-uv aria-label="치찰음·호흡 크기 조절" disabled>🌬</button>` : ""}
      ${cv._raw ? `<button type="button" class="tfRaw" data-mfit disabled aria-label="고른 화음 음을 모두 그 음에 맞춤">🧲 맞춤</button>` : `<button type="button" class="tfRaw" data-mraw disabled aria-label="고른 음 모두 보정 안 함(부른 그대로)">🎤 원음</button>`}<button type="button" class="tfMr" data-mr disabled>↺ 되돌리기</button>${st.advOn && st.onTime && cv.beats && cv.beats.t && cv.beats.t.length > 3 ? `<button type="button" class="tfMr tfMCp" data-mq disabled aria-label="고른 음 박자에 맞추기(세기·격자)">♩ 박자</button>` : ""}${st.advOn ? `<button type="button" class="tfMr tfMCp" data-mend disabled aria-label="고른 곳부터 곡 끝까지 모두 고르기">⇥ 끝까지</button>` : ""}${st.advOn && G.TuneAdv && G.TuneAdv.groupGain ? `<button type="button" class="tfMr tfMCp" data-mlv disabled aria-label="고른 음 볼륨 고르게(작은 음 키우기·큰 음 줄이기)">🔊 고르게</button>` : ""}${st.advOn && G.TuneAdv && G.TuneAdv.groupSet ? `<button type="button" class="tfMr tfMCp" data-mcp disabled aria-label="고른 음 음정 맞추기(정음 쪽 %·느린 흔들림 줄이기 %)">🎯 맞추기</button>` : ""}<button type="button" class="tfIc" data-mx aria-label="여러 음 고르기 끝내기">✕</button></div>
      ${st.advOn && st.onTime ? `<style>#tuneFs .tfMulti .tfFixN,#tuneFs .tfMulti [data-mn]{color:#c9a6ff}</style><div class="tfMRd" data-mrd>⏱ 끝을 끌거나 화살표로 비율대로 늘이고 줄여요</div><div class="tfMAr"><small>앞<br>끝</small><button type="button" data-mf="0" data-v="-1" aria-label="첫 음 시작 앞으로" disabled>◀</button><button type="button" data-mf="0" data-v="1" aria-label="첫 음 시작 뒤로" disabled>▶</button><i></i><button type="button" data-mf="1" data-v="-1" aria-label="끝 음 끝 앞으로" disabled>◀</button><button type="button" data-mf="1" data-v="1" aria-label="끝 음 끝 뒤로" disabled>▶</button><small>뒤<br>끝</small></div>` : ""}
      <div class="tfMH tfFixSt">꾹 누른 채 끌어 고르기 · ${cv._raw ? "" : st.advOn ? (st.onTime ? "양 끝(손잡이·음표 끝)을 끌면 반대쪽 끝은 그대로 · " : "분홍 선을 잡아 끌면 범위 조절 · ") : "초록 동그라미를 잡아 끌면 범위 조절 · 구간 안 톡 또는 💬 = 한마디 · "}빈 곳 톡 = 끝</div></div>`;
    const bot = host.querySelector(".tfBot");
    if (bot) { const h0 = had && bot._h0 ? bot._h0 : bot.offsetHeight; bot._h0 = h0; d.classList.add("inBot"); bot.appendChild(d);
      const gap = h0 - bot.offsetHeight; if (gap > 0) d.style.minHeight = (d.offsetHeight + gap) + "px"; }
    else host.appendChild(d);
    d.addEventListener("pointerdown", (e) => e.stopPropagation());
    let gv = null;   // 여러 음 볼륨 칸(아래에서 만듦)
    const tmEl = d.querySelector(".tfFixTm"), stEl = d.querySelector(".tfFixSt"), nEl = d.querySelector("[data-mn]"), rb = d.querySelector("[data-mr]"), uvBtn = d.querySelector("[data-uv]"), rwB = d.querySelector("[data-mraw]"), HINT = st.coachOwn && st.advOn ? "" : stEl.textContent + (uvOn ? " · 🌬 = 치찰음·호흡" : "");   // (11/12 18:06) 보정 모드 손짓 안내는 위쪽 안내 띠로
    if (!HINT) stEl.textContent = "";
    st.mMode = true; if (!keepSel) st.msel = null; st.sel = null;
    // 묶어 저장: ▼▲를 연달아 눌러도 0.45초 쉬면 한 번에 서버(드라이브)로 — 같은 막대는 마지막 값만
    let pend = new Map(), ptm = null;
    const flush = () => { clearTimeout(ptm); ptm = null; if (!pend.size) return; const list = [...pend.values()]; pend = new Map();
      try { if (typeof o.onFixMany === "function") fxSave(o.onFixMany, list); else for (const f of list) fxSave(o.onFix, f); } catch {} stEl.textContent = "✓ 저장됨"; };
    const rawAll = (m_) => { const bs = m_ ? barsIn(cv, m_[0], m_[1]) : []; return bs.length > 0 && bs.every(r => (cv._fixes || []).some(x => x.off && x.t0 < r.t1 && x.t1 > r.t0)); };
    const paint = () => { const m_ = st.msel; let nb = 0, nf = 0;
      if (m_) { try { nb = barsIn(cv, m_[0], m_[1]).length; } catch {} try { nf = typeof o.countRange === "function" ? o.countRange(m_[0], m_[1]) : 0; } catch {} }
      if (!m_) { nEl.textContent = "☑ 음 고르기"; tmEl.textContent = "꾹 누른 채 끌어요"; }
      else { nEl.textContent = nb ? `☑ ${nb}음` : "☑ 0음"; tmEl.textContent = `${mm(m_[0])}~${mm(m_[1])}`; }
      { const mn_ = d.querySelector("[data-mnote]"); if (mn_) mn_.disabled = !(m_ && m_[1] - m_[0] >= 0.05); } if (uvBtn) uvBtn.disabled = !m_ || Math.abs(m_[1] - m_[0]) < 0.08; rb.disabled = !nf; if (!rb.classList.contains("tfV4B")) rb.textContent = "↺ 되돌리기"; { const f_ = d.querySelector("[data-mfit]"); if (f_) f_.disabled = !nb; } if (rwB) { const allRaw = nb > 0 && rawAll(m_); rwB.disabled = !nb; rwB.classList.toggle("on", allRaw); }
      if (gv) { gv.classList.toggle("off", !nb); try { gv._paint && gv._paint(); } catch {} }
      if (!pend.size && !stEl.textContent.startsWith("↺") && !stEl.textContent.startsWith("✓") && !stEl.textContent.startsWith("🎯") && !stEl.textContent.startsWith("🔊") && !stEl.textContent.startsWith("♩")) stEl.textContent = HINT; };
    // (11/13 18:45 사용자) 여러 음을 고른 뒤에도 볼륨 조절 — 고급 모드에서 두 줄 안에: [☑ 음·원음·자동·✕] / [앞끝 ◀▶ ◀▶ 뒤끝 · 볼륨]
    if (st.advOn && G.TuneAdv && typeof G.TuneAdv.groupVol === "function") { try {
      gv = G.TuneAdv.groupVol(st, cv, () => (st.msel ? barsIn(cv, st.msel[0], st.msel[1]) : []));
      const ar = d.querySelector(".tfMAr"); if (ar) ar.appendChild(gv); else { const row = document.createElement("div"); row.className = "tfMAr"; row.appendChild(gv); d.querySelector(".tfMB").after(row); }
      d.classList.add("tfMV"); } catch (e) { gv = null; } }
    if (st.advOn) { try { v4Multi(d, gv); } catch {} }   // (12/27 사용자 '다중 선택시 편집창도 한 음 보정창과 일관성 있게 · 버튼도 안 밀려가게')
    // (11/24 사용자 · 멜로다인 Correct Pitch) 🎯 맞추기: 고른 음마다 몸통(실제로 부른 대표 높이)을 정음 쪽으로 N% + 느린 흔들림 M% 줄이기
    //   손으로 고친 음·🎤 원음·몸통 없는 음(계속 미끄러짐)은 건너뜀 · 비브라토는 그대로(서버 drift는 느린 흐름만) · ㅅ·ㅊ은 원래 안 옮김
    const cpB = d.querySelector("[data-mcp]");
    if (cpB) { cpB.addEventListener("pointerdown", (e) => e.stopPropagation()); cpB.onclick = (e) => { e.stopPropagation(); const m_ = st.msel; if (!m_) return; const bs = barsIn(cv, m_[0], m_[1]); if (!bs.length) return;
      let pc = 100, dr = 0; const dl = document.createElement("div"); dl.className = "tfCfm tfCp"; dl.setAttribute("role", "dialog");
      dl.innerHTML = `<div class="tfCfmBox"><b>🎯 고른 ${bs.length}음 음정 맞추기</b><div class="tfCpR"><span>정음 쪽으로</span><span class="tfCpS" data-k="pc"></span></div><div class="tfCpR"><span>느린 흔들림 줄이기</span><span class="tfCpS" data-k="dr"></span></div><p>음마다 실제로 부른 대표 높이(몸통)를 기준으로 옮겨요 · 비브라토·ㅅ·ㅊ은 그대로 · 손으로 고친 음·🎤 원음은 건너뜀 · ↶로 되돌릴 수 있어요</p><div class="tfCfmRow"><button type="button" data-c="0">취소</button><button type="button" class="pri" data-c="1">✓ 적용</button></div></div>`;
      const ly = G.Brand && G.Brand.layer ? G.Brand.layer(() => dl.remove()) : { close: () => dl.remove() };
      const TA = G.TuneAdv, mkS = (k, get, set) => TA.scrub(k === "pc" ? "정음 쪽" : "흔들림↓", get, set, { step: 10, min: 0, max: 100, def: k === "pc" ? 100 : 0, fmt: (v) => `${Math.round(v)}%`, px: 8, dead: 10, noTap: true }, false);
      dl.querySelector('[data-k="pc"]').appendChild(mkS("pc", () => pc, (v) => { pc = v; })); dl.querySelector('[data-k="dr"]').appendChild(mkS("dr", () => dr, (v) => { dr = v; }));
      dl.addEventListener("pointerdown", (ev) => ev.stopPropagation());
      dl.querySelectorAll("[data-c]").forEach(x => x.onclick = (ev) => { ev.stopPropagation(); const ok = x.dataset.c === "1"; ly.close(); if (!ok) return;
        const fx = cv._fixes || [], list = [], used = []; let skip = 0;
        for (const b of bs) { if (fx.some(f => !f.cut && (f.off || f.midi != null) && selHit(f, b))) { skip++; continue; }
          let bd = null; try { bd = bodyOf(cv, b.t0, b.t1); } catch {} if (!bd || bd.kind === "none") { skip++; continue; }
          const c = bd.c + (b.c - bd.c) * pc / 100; list.push({ t0: +b.t0.toFixed(2), t1: +b.t1.toFixed(2), midi: Math.round(c) / 100 }); used.push(b); }
        if (list.length && pc > 0) { try { if (typeof o.onFixMany === "function") fxSave(o.onFixMany, list); else for (const f of list) fxSave(o.onFix, f); } catch {} }
        if (used.length) { try { TA.groupSet(st, cv, used, "drift", dr > 0 ? Math.round((1 - dr / 100) * 100) / 100 : null); } catch {} }
        stEl.textContent = `🎯 ${used.length}음 맞춤` + (skip ? ` · ${skip}음 건너뜀(손으로 고친 음·원음·몸통 없음)` : ""); paint(); }); (wrap_(host) || host).appendChild(dl); }; }
    // (11/24 · 멜로다인 Leveling) 🔊 고르게: 고른 음들의 평균 크기 쪽으로 — 작은 음은 N%만큼 키우고, 큰 음은 M%만큼 줄임(평균을 넘어가진 않음)
    //   크기 = 원래 부른 보컬 크기(서버 env)의 음 가운데 60% 평균(dB) · 0.12초 미만·무음 음은 빼고 · 한 번에 ±12dB까지 · 숨·ㅅ·ㅊ은 그대로(음표만)
    // (11/24 · 멜로다인 Select Special '이 뒤 전부') ⇥ 끝까지: 고른 구간 시작부터 곡 끝까지 모두 고르기 — 그다음 🎯·🔊·▼▲를 한꺼번에
    // (11/24 · 멜로다인 Quantize Time) ♩ 박자: 고른 음의 시작을 반주 박(1박·½박 격자) 쪽으로 N% — 길이는 그대로, 옆 음과 겹치면 끝을 줄이고 그래도 안 되면 그 음은 건너뜀
    //   바로 앞 ㅅ·ㅊ도 같이 옮김(sib) · ↶로 되돌림
    const qB = d.querySelector("[data-mq]");
    if (qB) { qB.addEventListener("pointerdown", (e) => e.stopPropagation()); qB.onclick = (e) => { e.stopPropagation(); const m_ = st.msel; if (!m_) return; const bs = barsIn(cv, m_[0], m_[1]).slice().sort((p, q) => p.t0 - q.t0); if (!bs.length) return;
      let k = 100, div = 2; const dl = document.createElement("div"); dl.className = "tfCfm tfCp"; dl.setAttribute("role", "dialog");
      dl.innerHTML = `<div class="tfCfmBox"><b>♩ 고른 ${bs.length}음 박자 맞추기</b><div class="tfCpR"><span>세기</span><span class="tfCpS" data-k="k"></span></div><div class="tfCpR"><span>격자</span><span class="advChips"><button type="button" data-dv="1">1박</button><button type="button" data-dv="2" class="on">½박</button></span></div><p>음 시작을 반주 박 쪽으로 옮겨요(길이는 그대로) · 바로 앞 ㅅ·ㅊ도 같이 · ↶로 되돌릴 수 있어요</p><div class="tfCfmRow"><button type="button" data-c="0">취소</button><button type="button" class="pri" data-c="1">✓ 적용</button></div></div>`;
      const ly = G.Brand && G.Brand.layer ? G.Brand.layer(() => dl.remove()) : { close: () => dl.remove() }, TA = G.TuneAdv;
      dl.querySelector('[data-k="k"]').appendChild(TA.scrub("세기", () => k, (v) => { k = v; }, { step: 10, min: 0, max: 100, def: 100, fmt: (v) => `${Math.round(v)}%`, px: 8, dead: 10, noTap: true }, false));
      dl.querySelectorAll("[data-dv]").forEach(x => x.onclick = (ev) => { ev.stopPropagation(); div = +x.dataset.dv; dl.querySelectorAll("[data-dv]").forEach(y => y.classList.toggle("on", y === x)); });
      dl.addEventListener("pointerdown", (ev) => ev.stopPropagation());
      dl.querySelectorAll("[data-c]").forEach(x => x.onclick = (ev) => { ev.stopPropagation(); const ok = x.dataset.c === "1"; ly.close(); if (!ok) return;
        const plan = quantPlan(cv.beats.t, bs.map(b => [b.t0, b.t1]), div, k / 100, barsIn(cv, -1, 1e9).map(b => [b.t0, b.t1]));
        let n = 0; plan.forEach((p, i) => { if (!p) return; const b = bs[i], [n0, n1] = p; const sb_ = sibBefore(cv, st, b.t0);
          cv._tedits = (cv._tedits || []).filter(y => !(Math.abs(y.t0 - b.t0) < 0.02 && Math.abs(y.t1 - b.t1) < 0.02)).concat([{ t0: b.t0, t1: b.t1, nt0: n0, nt1: n1, c: b.c }]);
          try { fxSave(st.onTime, { t0: b.t0, t1: b.t1, nt0: n0, nt1: n1, ...(sb_ != null ? { sib: sb_ } : {}) }); n++; } catch {} });
        stEl.textContent = `♩ ${n}음 박자 맞춤` + (bs.length - n ? ` · ${bs.length - n}음 그대로(이미 맞음·옆 음과 겹침)` : ""); paint(); }); (wrap_(host) || host).appendChild(dl); }; }
    const endB = d.querySelector("[data-mend]");
    if (endB) { endB.addEventListener("pointerdown", (e) => e.stopPropagation()); endB.onclick = (e) => { e.stopPropagation(); const m_ = st.msel; if (!m_) return; const P_ = cv.pts || [], end = P_.length ? P_[P_.length - 1][0] + 0.05 : m_[1];
      st.msel = [m_[0], Math.max(m_[1], end)]; const n_ = barsIn(cv, st.msel[0], st.msel[1]).length; if (st.onMSel) st.onMSel(); stEl.textContent = `🎯 ${mm(st.msel[0])}부터 끝까지 ${n_}음 골랐어요`; }; }
    const lvB = d.querySelector("[data-mlv]");
    if (lvB) { lvB.addEventListener("pointerdown", (e) => e.stopPropagation()); lvB.onclick = (e) => { e.stopPropagation(); const m_ = st.msel; if (!m_) return;
      const EV = envCv(cv); const bs = barsIn(cv, m_[0], m_[1]).filter(b => b.t1 - b.t0 >= 0.12);
      if (!EV) { stEl.textContent = "🔊 소리 크기 정보가 없어요(완성본을 한 번 만들면 생겨요)"; return; }
      const dbOf = (b) => { const a = b.t0 + (b.t1 - b.t0) * 0.2, z = b.t1 - (b.t1 - b.t0) * 0.2; let s = 0, k = 0; for (let t = a; t <= z; t += EV.hop) { const i = Math.round(t / EV.hop); if (i >= 0 && i < EV.e.length) { s += EV.e[i]; k++; } } return k ? 20 * Math.log10(Math.max(1e-3, s / k)) : null; };
      const L = bs.map(b => [b, dbOf(b)]).filter(x => x[1] != null); if (L.length < 2) { stEl.textContent = "🔊 두 음 넘게 골라 주세요(0.12초 넘는 음)"; return; }
      const mean = L.reduce((s, x) => s + x[1], 0) / L.length; let qv = 50, lv = 50;
      const dl = document.createElement("div"); dl.className = "tfCfm tfCp"; dl.setAttribute("role", "dialog");
      dl.innerHTML = `<div class="tfCfmBox"><b>🔊 고른 ${L.length}음 볼륨 고르게</b><div class="tfCpR"><span>작은 음 키우기</span><span class="tfCpS" data-k="q"></span></div><div class="tfCpR"><span>큰 음 줄이기</span><span class="tfCpS" data-k="l"></span></div><p>고른 음들의 평균 크기 쪽으로 모아요(평균을 넘지는 않음) · 숨·ㅅ·ㅊ은 그대로 · 음마다 볼륨 꼬리표로 보여요 · ↶로 되돌릴 수 있어요</p><div class="tfCfmRow"><button type="button" data-c="0">취소</button><button type="button" class="pri" data-c="1">✓ 적용</button></div></div>`;
      const ly = G.Brand && G.Brand.layer ? G.Brand.layer(() => dl.remove()) : { close: () => dl.remove() }, TA = G.TuneAdv;
      const mkS = (lab, get, set) => TA.scrub(lab, get, set, { step: 10, min: 0, max: 100, def: 50, fmt: (v) => `${Math.round(v)}%`, px: 8, dead: 10, noTap: true }, false);
      dl.querySelector('[data-k="q"]').appendChild(mkS("작은 음", () => qv, (v) => { qv = v; })); dl.querySelector('[data-k="l"]').appendChild(mkS("큰 음", () => lv, (v) => { lv = v; }));
      dl.addEventListener("pointerdown", (ev) => ev.stopPropagation());
      dl.querySelectorAll("[data-c]").forEach(x => x.onclick = (ev) => { ev.stopPropagation(); const ok = x.dataset.c === "1"; ly.close(); if (!ok) return;
        const vals = L.map(([b, db]) => { const d_ = mean - db, g = d_ > 0 ? d_ * qv / 100 : d_ * lv / 100; return [b, Math.round(Math.max(-12, Math.min(12, g)) * 10) / 10]; });
        try { TA.groupGain(st, cv, vals); } catch {} const nCh = vals.filter(v => Math.abs(v[1]) >= 0.05).length;
        stEl.textContent = `🔊 볼륨 고르게 ${nCh}음 (평균 ${Math.round(mean)}dB 쪽으로)`; paint(); }); (wrap_(host) || host).appendChild(dl); }; }
    st.onMSel = () => { if (pend.size) flush(); stEl.textContent = HINT; paint(); const en_ = !!(st.msel && barsIn(cv, st.msel[0], st.msel[1]).length); if (cpB) cpB.disabled = !en_; if (lvB) lvB.disabled = !en_; if (endB) endB.disabled = !st.msel; if (qB) qB.disabled = !en_; }; paint(); { const en_ = !!(st.msel && barsIn(cv, st.msel[0], st.msel[1]).length); if (cpB) cpB.disabled = !en_; if (lvB) lvB.disabled = !en_; if (endB) endB.disabled = !st.msel; if (qB) qB.disabled = !en_; }
    // (11/12 14:40 사용자 고) 여러 음 = 길이·타이밍 편집만: 분홍 손잡이를 끌면 반대쪽 끝은 그대로, 손잡이 쪽 끝이 가장 많이 · 안쪽 경계는 거리에 비례(로직 Flex·멜로다인 방식)
    //   음마다 서버 범위(길이 0.3~2배·1.5초 안) · 전체 길이 50~200% · 옆(고르지 않은) 음에 닿으면 거기서 멈춤 · 손을 떼면 저장(미리듣기는 기다림 없음)
    const rdEl = d.querySelector("[data-mrd]"); st.mStr = null;
    if (st.advOn && st.onTime) {
      const sameT = (b_) => (x) => Math.abs(x.t0 - b_.t0) < 0.02 && Math.abs(x.t1 - b_.t1) < 0.02;
      const cur = (b_) => { const e = (cv._tedits || []).find(sameT(b_)); return e ? [e.nt0, e.nt1] : [b_.t0, b_.t1]; };
      let S = null;
      st.mStr = {
        start(side) { const m_ = st.msel; const bs = m_ ? barsIn(cv, m_[0], m_[1]) : []; if (!bs.length) return false;
          const base = bs.map(b_ => [b_, ...cur(b_)]), F = side === 0 ? base[base.length - 1][2] : base[0][1], E = side === 0 ? base[0][1] : base[base.length - 1][2];
          const near = barsIn(cv, bs[0].t0 - 8, bs[bs.length - 1].t1 + 8).filter(x => !bs.some(y => Math.abs(y.t0 - x.t0) < 0.02));
          const prev = near.filter(x => x.t1 <= bs[0].t0 + 0.02).map(x => cur(x)[1]), next = near.filter(x => x.t0 >= bs[bs.length - 1].t1 - 0.02).map(x => cur(x)[0]);
          const lim = side === 0 ? (prev.length ? Math.max(...prev) + 0.02 : 0) : (next.length ? Math.min(...next) - 0.02 : Infinity);
          S = { side, base, F, E, lim, src: bs[bs.length - 1].t1 - bs[0].t0, srcE: side === 0 ? bs[0].t0 : bs[bs.length - 1].t1, plan: null, hit: "" }; nS = side;
          st.msel = [Math.min(m_[0], bs[0].t0), Math.max(m_[1], bs[bs.length - 1].t1)]; return true; },
        move(dt) { if (!S) return; let nE = S.E + dt, hit = "";
          if (S.side === 0 && nE < S.lim) { nE = S.lim; hit = "옆 음에 닿아서 여기까지"; } if (S.side === 1 && nE > S.lim) { nE = S.lim; hit = "옆 음에 닿아서 여기까지"; }
          const span = Math.abs(S.F - nE); if (span < S.src * 0.5 || span > S.src * 2 || (S.side === 0 ? nE >= S.F - 0.06 : nE <= S.F + 0.06)) { S.hit = "여기까지만 돼요(50~200%)"; paintR(); return; }
          const plan = flexPlan(S.base, S.F, S.E, nE); if (!plan) { S.hit = "한 음이 너무 많이 바뀌어서 여기까지만 돼요"; paintR(); return; }
          S.plan = plan; S.nE = nE; S.hit = hit;
          for (const [b_, n0, n1] of plan) { const same = Math.abs(n0 - b_.t0) < 0.005 && Math.abs(n1 - b_.t1) < 0.005;
            cv._tedits = (cv._tedits || []).filter(y => !sameT(b_)(y)).concat(same ? [] : [{ t0: b_.t0, t1: b_.t1, nt0: n0, nt1: n1, c: b_.c }]); }
          paintR(); },
        end() { if (!S) return; const P = S.plan; S = null; nS = -1; if (!P) { paintR(); return; }
          for (const [b_, n0, n1] of P) { const same = Math.abs(n0 - b_.t0) < 0.005 && Math.abs(n1 - b_.t1) < 0.005;
            try { fxSave(st.onTime, same ? { t0: b_.t0, t1: b_.t1, nt0: b_.t0, nt1: b_.t1, reset: true } : { t0: b_.t0, t1: b_.t1, nt0: n0, nt1: n1 }); } catch {} }
          stEl.textContent = `✓ ${P.length}음 타이밍 저장됨`; paintR(); },
        active: () => !!S,
        // (11/12 고) ↕ 여러 음 음정: 각 음의 지금 음에 같은 양(센트)을 더함 · 손을 떼면 한 번에 저장
        pitch(dc) { const m_ = st.msel; if (!m_ || !dc) return; const out = groupShift(cv, m_[0], m_[1], dc / 100); for (const f of out) pend.set(f.t0 + ":" + f.t1, f); pTot += dc; paintR(); },
        pitchEnd() { flush(); pTot = 0; paintR(); } };
      let pTot = 0;
      const sg = (x) => (x >= 0 ? "+" : "−") + Math.abs(x).toFixed(2);
      const paintR = () => { if (!rdEl) return; const m_ = st.msel, bs = m_ ? barsIn(cv, m_[0], m_[1]) : []; d.querySelectorAll("[data-mf]").forEach(x => { x.disabled = !bs.length; });
        if (!bs.length) { rdEl.textContent = "⏱ 끝을 끌거나 화살표로 비율대로 늘이고 줄여요"; return; }
        const a0 = cur(bs[0])[0], b1 = cur(bs[bs.length - 1])[1], src = bs[bs.length - 1].t1 - bs[0].t0, hit = S && S.hit ? " · " + S.hit : "";
        const pc_ = pTot ? `♪ ${bs.length}음 모두 ${pTot > 0 ? "+" : "−"}${[Math.abs(pTot) >= 100 ? Math.floor(Math.abs(pTot) / 100) + "반음" : "", Math.abs(pTot) % 100 ? (Math.abs(pTot) % 100) + "센트" : ""].filter(Boolean).join(" ")} · ` : "";
        rdEl.textContent = `${pc_}⏱ 앞 ${sg(a0 - bs[0].t0)}초 · 뒤 ${sg(b1 - bs[bs.length - 1].t1)}초 · ${Math.round((b1 - a0) / Math.max(1e-6, src) * 100)}%${hit}`; };
      // (11/12 15:55 사용자) 아래 화살표 한 줄: 앞 끝 ◀▶ = 첫 음 시작(맨 끝 음 끝 고정) · 뒤 끝 ◀▶ = 끝 음 끝(맨 앞 음 시작 고정) · 톡 0.02초 · 꾹 = 계속 · 0.45초 쉬면 저장
      let nS = -1, nAcc = 0, nTm = null, rep_ = null, rpT = null;
      const nudge = (side, dv) => { if (S && S.side !== side) { clearTimeout(nTm); st.mStr.end(); nS = -1; }
        if (nS !== side || !S) { if (!st.mStr.start(side)) return; nS = side; nAcc = 0; }
        nAcc = Math.round((nAcc + dv * 0.02) * 100) / 100; const was = S.plan; st.mStr.move(nAcc); if (S.plan === was && S.hit) nAcc = Math.round((nAcc - dv * 0.02) * 100) / 100;
        clearTimeout(nTm); nTm = setTimeout(() => { nTm = null; nS = -1; st.mStr.end(); paintR(); }, 450); };
      const stopRep = () => { clearTimeout(rpT); clearInterval(rep_); rpT = null; rep_ = null; };
      d.querySelectorAll("[data-mf]").forEach(x => { const sd = +x.dataset.mf, dv = +x.dataset.v;
        x.addEventListener("pointerdown", (e) => { e.stopPropagation(); if (x.disabled) return; stopRep(); nudge(sd, dv); rpT = setTimeout(() => { rep_ = setInterval(() => nudge(sd, dv), 70); }, 400); });
        ["pointerup", "pointerleave", "pointercancel"].forEach(ev => x.addEventListener(ev, stopRep));
        x.addEventListener("click", (e) => { if (e.detail === 0) nudge(sd, dv); }); });   // 키보드(Enter)
      const p0_ = st.onMSel; st.onMSel = () => { p0_ && p0_(); paintR(); }; paintR();
    }
    if (uvBtn) uvBtn.onclick = () => { const m_ = st.msel; if (!m_) return; flush(); try { G.TuneAdv.uvSheet(host.querySelector(".tfBox") || host, st, cv, m_.slice()); } catch (e) { console.warn("치찰음", e); } };
    rb.onclick = async () => { const m_ = st.msel; if (!m_) return; flush(); let n = 0; try { n = await o.onResetRange(m_[0], m_[1]); } catch {} st.msel = null; stEl.textContent = n ? `↺ ${n}곳 ${cv._raw ? "부른 그대로로" : "자동 보정으로"}` : HINT; paint(); };   // (11/11 사용자 고) 이름을 음표 창과 같게: 원본 → 자동
    // (11/11 01:07 사용자 고) 🎤 원음 = 고른 음 모두 보정 안 함(음표 창의 🎤 원음과 같은 뜻) · 다 원음이면 다시 누르면 자동으로
    const ftB = d.querySelector("[data-mfit]"); if (ftB) ftB.onclick = () => { const m_ = st.msel; if (!m_) return; const bars = barsIn(cv, m_[0], m_[1]).filter(b => b.c != null && !(cv._fixes || []).some(f => !f.cut && f.midi != null && selHit(f, b))); if (!bars.length) { stEl.textContent = "✓ 이미 다 맞췄어요"; return; }
      pend = new Map(bars.map(b => [b.t0 + "|" + b.t1, { t0: +b.t0.toFixed(2), t1: +b.t1.toFixed(2), midi: Math.round(b.c) / 100 }])); flush(); stEl.textContent = `✓ ${bars.length}음 맞춤 · 저장됨`; paint(); };
    if (rwB) rwB.onclick = () => { const m_ = st.msel; if (!m_) return; const bars = barsIn(cv, m_[0], m_[1]); if (!bars.length) return; const was = rawAll(m_);
      let nf = (cv._fixes || []).slice();
      for (const r of bars) { const t0 = +r.t0.toFixed(2), t1 = +r.t1.toFixed(2), f = was ? { t0, t1, midi: null } : { t0, t1, midi: null, off: true };
        nf = nf.filter(x => !(x.t0 < r.t1 && x.t1 > r.t0)); if (!was) nf.push({ t0: r.t0, t1: r.t1, midi: null, off: true }); pend.set(t0 + "|" + t1, f); }
      cv._fixes = nf.sort((x, y) => x.t0 - y.t0); clearTimeout(ptm); ptm = setTimeout(flush, 450);
      stEl.textContent = was ? `🎤 ${bars.length}음 원음 끔 · 자동 보정 · 저장 중…` : `🎤 ${bars.length}음 보정 안 함(부른 그대로) · 저장 중…`; paint();
      // (11/16 15:58 사용자 '구간 선택 후 원음 누르면 구간 선택이 풀리고, 창 스크롤 없이 그 자리에') 바로 저장하고 고르기를 끝냄 — 화면(창·그래프) 위치는 그대로 둠
      clearTimeout(ptm); const keep = [document.scrollingElement || document.documentElement, ...[...document.querySelectorAll("#tuneFs, #tuneFs *")].filter(el => el.scrollTop > 0 || el.scrollLeft > 0)].map(el => [el, el.scrollTop, el.scrollLeft]);
      const back = () => keep.forEach(([el, y, x]) => { if (el.isConnected) { el.scrollTop = y; el.scrollLeft = x; } });
      close_(); back(); requestAnimationFrame(() => { back(); requestAnimationFrame(back); }); setTimeout(back, 120); setTimeout(back, 350); };
    const core = () => { flush(); if (st.mStr && st.mStr.active()) st.mStr.end(); st.mMode = false; st.msel = null; st.onMSel = null; st.mStr = null; d.remove(); };
    const leave = () => { if (sheetClose === close_) sheetClose = null; try { if (history.state && history.state.tuneSheet) { const nl = dropL(); skipPop = true; history.go(-1 - nl); } } catch {} };
    const close_ = (fromPop) => { core(); saveToast(); if (bot) bot._h0 = 0; if (fromPop === true) { if (sheetClose === close_) sheetClose = null; } else leave(); if (st && st.dock) st.dock(); };
    if (!had && !sheetClose) try { history.pushState(Object.assign({}, history.state || {}, { tuneSheet: true }), ""); } catch {}
    sheetClose = close_;
    d.querySelector("[data-mx]").onclick = () => close_();
    { const mn_ = d.querySelector("[data-mnote]"); if (mn_) mn_.onclick = () => { const r_ = st.msel ? st.msel.slice() : null; if (!r_) return; close_(); try { st.onAddRange(r_[0], r_[1]); } catch {} }; }   // (11/06 22:54 시안 ③) 💬 = 고른 구간 한마디
  }
  // ── 전체화면: 카드에서 커지며 가로로 돌아 폰 화면 가득. 상하 배율 고정(곡 전체 음역), 정음·부른 음·보정 음을 크게 ──
  // (11/03 10:38 사용자) '소리 불러오는 중'에 이 화면에서 쓸 수 있는 기능 팁을 보여 줌.
  // ⚠ 기능을 바꾸거나 없애면 여기 문구도 같이 고칠 것 — need = 그 기능을 만드는 코드 조각(tests/loading-tips.test.js가 코드에 있는지 확인해서, 기능이 사라지면 시험이 실패함)
  // when(o) = 이 화면(선생님/수강생, 고치기·주석·원음/보정본 있음)에서만
  const FS_TIPS = [
    { text: () => `주황 기준선 왼쪽·오른쪽을 두 번 톡 하면 ${DT_JUMP}초씩 뒤로·앞으로 가요`, need: "const j = le.x < hx ? -DT_JUMP : DT_JUMP" },
    { text: () => "🎛 보정 설정에서 음표를 누르면 아래에 음정·타이밍을 고치는 창이 떠요", need: "음표를 누르면… 안내 막대는 튜토리얼에" },
    { text: () => "그래프를 한 번 톡 하면 재생·멈춤 — 멈추면 가운데에 ▶가 떠요", need: "const toggle = () =>" },
    { text: () => "그래프를 좌우로 밀면 시간이 이동해요(멈춘 채 옮겨져요)", need: 'drag.mode === "time"' },
    { text: () => "두 손가락으로 벌리면 확대, 오므리면 축소(위아래는 원래보다 조금 더 작게까지)예요", need: "st.yz = Math.max(YZ_MIN, Math.min(8, pinch.yz * r ** pinch.ep));" },
    { text: () => "그래프를 위아래로 밀면 화면 밖의 높은 음·낮은 음도 볼 수 있어요", need: "drag.yo + dB * per * (rot ? -1 : 1)" },
    { text: () => "왼쪽 건반을 누르고 있으면 그 음이 소리 나요 — 위아래로 밀면 따라 바뀌어요", need: "st.kbDown = m; tone(m);" },
    { text: () => "원음/보정본 스위치는 아무 쪽이나 톡 하면 바뀌어요 — 재생 중에도 같은 자리에서", need: 'want = b.dataset.m === cur ? (cur === "o" ? "p" : "o") : b.dataset.m', when: (o) => typeof o.setMode === "function" },
    { text: () => "맨 위 '고친 양' 막대: 위로 솟으면 높게 불러 내린 곳, 아래로 내려가면 낮게 불러 올린 곳이에요", need: 'g.fillText("높게", 4, top + 8)', when: (o) => !!o.teacher },
    { text: () => "맨 위 막대가 위로 솟은 곳은 높게, 아래로 내려간 곳은 낮게 부른 곳이에요", need: 'g.fillText("높게", 4, top + 8)', when: (o) => !o.teacher },
    { text: () => "폰의 뒤로 가기(갤럭시는 화면 가장자리 밀기)로도 닫혀요", need: "if (fsClose) { fsClose();" },
    { text: () => "노래가 없는 전주·간주에선 '⏩ 노래 시작 1초 전으로'로 바로 넘어가요", need: "⏩ 노래 시작 1초 전으로" },
    { text: () => "멈춘 뒤 초록 정음 막대를 톡 하면 그 음을 고칠 수 있어요(▼▲, 바로 저장)", need: "hb = hitT(le) || hitBar(le);", when: (o) => typeof o.onFix === "function" },
    { text: () => "빈 곳을 꾹 누른 채 좌우로 끌면 여러 음 고르기 · 그냥 떼면 새 주석", need: "d0.armed = { x: l0.x, t: tt }; st.msel = [tt, tt]; armTip(true);", when: (o) => typeof o.onResetRange === "function" },
    { text: () => "여러 음을 고른 뒤 분홍 손잡이를 끌면 반대쪽 끝은 그대로, 비율대로 늘거나 줄어요", need: "if (st.mStr.start(side)) { d0.stretch", when: (o) => typeof o.onResetRange === "function" && typeof o.onTime === "function" },
    { text: () => "↶ ↷ 되돌리기·다시하기 · 길게 누르면 작업 기록 창(원하는 시점으로 바로 이동)", need: 'data-ur="-1"', when: (o) => typeof o.histGet === "function" },
    { text: () => "위 🎛 고급: 켜면 음별 디테일 보정 · 고친 양·주석을 접어 그래프가 커져요", need: 'data-md2="1"', when: (o) => typeof o.onAdv === "function" },
    { text: () => "피드백 핸들(번호)은 늘 보여요 · 위 💬 피드백을 켜면 지나갈 때 내용도 떠요 · 번호 톡 = 그 피드백", need: "st.notesHidden = (pm && !st.noteShow)", when: (o) => !!o.teacher && typeof o.onNote === "function" },
    { text: () => "⏱ 타이밍: ◀▶ 일찍·늦게, −/+ 길이 · 막대 가운데를 끌면 옮기기, 끝을 끌면 길이", need: "st.onBarDragX = (dt, edge, start)", when: (o) => typeof o.onTime === "function" },
    { text: () => "타이밍 고친 음은 하늘색, 원래 자리는 점선 · 가운데 숫자를 누르면 그 근처만 들려요", need: 'g.fillStyle = "#5fd4ff"; g.fillRect(x0', when: (o) => typeof o.onTime === "function" },
    { text: () => "음 이름 칸: 누르면 소리 · 위아래로 밀면 미세(센트) · 꾹 누른 뒤 밀면 반음씩", need: 'n_.lp = setTimeout(() => { if (nd !== n_ || n_.ax) return; n_.fine = false; buzz(40);', when: (o) => typeof o.onFix === "function" },
    { text: () => "✂ 나누기: 세로줄이 막대 안이면 그 자리, 밖이면 가운데에서 나뉘고 오른쪽 조각이 골라져요", need: "fixSheet(host, cv, { t0: ts, t1: T1, c: Math.round(m * 100), ...(gh ? { ghost: true } : {}) }, onFix, getT, st)", when: (o) => typeof o.onFix === "function" },
    { text: () => "↺ 톡 = 이 음 원래대로(확인 후) · 한 단계 되돌리기는 아래 ↶", need: "hold = setTimeout(() => { fired = true; stop(); askOrig(); }, 1000)", when: (o) => typeof o.onFix === "function" },
    { text: () => "고치기 창은 그래프 빈 곳 톡·뒤로 가기로 닫혀요 — 고친 건 자동 저장돼요", need: "if (!onBar) { sheetClose(); lastTap = 0; return; }", when: (o) => typeof o.onFix === "function" },
    { text: () => "막대 색: 노랑 고친 음 · 분홍 원음 · 보라 MIDI · 하늘 원곡 · 초록 악보·키", need: "const SRC_C = {", when: (o) => typeof o.onFix === "function" },
    // (11/03 10:42 사용자) 수강생 화면은 보이는 것·할 수 있는 것이 달라서 팁도 따로
    { text: () => "청록 점선 = 내가 부른 음 · 주황 선 = 보정한 음 · 초록 막대 = 맞춰야 할 음이에요", need: '<i style="background:#29c9e6"></i>부른 음', when: (o) => !o.teacher },
    { text: () => "번호가 붙은 카드는 강사님 피드백이에요 — 그 자리를 들으며 하나씩 확인해 보세요", need: "function hitNote", when: (o) => !o.teacher && typeof o.notes === "function" },
    { text: () => "원음과 보정본을 번갈아 들어 보면 어느 음이 어긋났는지 귀로 바로 느껴져요", need: 'want = b.dataset.m === cur ? (cur === "o" ? "p" : "o") : b.dataset.m', when: (o) => !o.teacher && typeof o.setMode === "function" },
    { text: () => "그래프 빈 곳을 길게 누르면 그 자리에 주석을 달 수 있어요", need: 'typeof o.onAdd === "function") d0.lp = setTimeout', when: (o) => typeof o.onAdd === "function" },
    { text: () => "주석 칸을 0.6초 꾹 누르면 내용을 고치거나 지울 수 있어요", need: "주석 칸 0.6초 꾹 = 고치기", when: (o) => typeof o.onNote === "function" },
    { text: () => "🌬 치찰음·호흡: 보정 모드에서 구간을 고르면 나오는 🌬 버튼 → 그 구간의 ㅅ·ㅊ(숨소리) 크기 조절", need: "G.TuneAdv.uvSheet(host.querySelector", when: (o) => typeof o.onAdv === "function" },
    { text: () => "보정 모드: 고른 음을 잡고 위아래 = 반음 · 꾹 0.5초 누른 뒤 위아래 = 미세", need: "if (drag.fine) drag.axis = \"v\"", when: (o) => typeof o.onAdv === "function" },
    { text: () => "보정 모드: 음 양 끝 ‹ › 화살표를 꾹 누른 채 좌우로 = 길이 미세 조절", need: "d0.hArmed = true", when: (o) => typeof o.onAdv === "function" },
    { text: () => "보정 모드: 음을 두 번 톡 = 가까운 음계 음에 맞추고 흐름 평평하게", need: "const snapNote = () =>", when: () => false },
    { text: () => "✏️ 펜: 음정선 위에 그리면 그 구간 음높이가 그린 대로 · 선 톡 = 지우기", need: "drag = { pen: true", when: () => false },
    { text: () => "🥁 박자: 반주 박자 격자 · 음을 끌어 옮기면 시작이 가까운 박에 붙어요", need: "st.beatOn && edge !== \"r\"", when: () => false }
  ];
  const fsTips = (o) => FS_TIPS.filter(x => !x.when || x.when(o));
  // (11/05 사용자) 되돌리기·다시하기(↶ ↷) + 길게 누르면 작업 기록 창 — 음을 다시 찾지 않아도 순서대로 한 단계씩
  // 앱이 histGet()(지금 고침 전체를 글자로) · histSet(글자)(그 상태로 되돌려 저장)를 주면 켜짐. 고치는 함수(onFix·onFixMany·onTime·onAdv·onResetRange)를 감싸 부를 때마다 한 칸 기록(0.5초 안에 이어지면 한 칸으로 합침) · (11/06) 전체화면을 닫아도 곡마다 기록 보관(histKey)
  function mkHist(o, onChange) {
    const cur = o.histGet(), key = o.histKey || null, c0 = histLoad(key);
    const H = c0 && c0.S[c0.ptr] === cur ? { S: c0.S.slice(), L: c0.L.slice(), ptr: c0.ptr, t: 0 } : { S: [cur], L: ["처음 상태(전체화면 열 때)"], ptr: 0, t: 0 };
    // (12/21 사용자 '완전 되돌리기 해도 자르기까지는 되어 있네 · 자르기까지 안 된 상태로') 작업 기록은 최근 100칸만 남아서, 맨 처음까지 ↶ 해도 그보다 앞서 한 자르기·고침이 남았음
    //   → 기록 맨 아래엔 늘 '아무것도 안 고친 상태'(서버가 처음 인식한 상태 · 자르기·타이밍·디테일 없음)를 둠 · 오래된 칸을 버릴 때도 이 칸은 남김
    const E0 = typeof o.histEmpty === "string" ? o.histEmpty : null, E0L = "아무것도 안 고친 처음 상태(자르기도 없음)";
    if (E0 && H.S[0] !== E0) { H.S.unshift(E0); H.L.unshift(E0L); H.ptr++; } else if (E0) H.L[0] = E0L;
    H.base = cur; H.keep = (disk) => histKeep(key, H, disk);
    const mmss = (x) => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, "0")}`;
    // (12/21 사용자 '안대로 구현') 같은 음을 연달아 조절(뒤길이를 여러 번 당김 등)하면 기록도 한 칸 → ↶ 한 번에 그 음 조절 전으로. 맨 위 칸의 음 구간만 기억(다른 음을 고치면 새 칸)
    const sameR = (a, b) => !!(a && b) && Math.min(a[1], b[1]) - Math.max(a[0], b[0]) >= 0.5 * Math.max(0.02, a[1] - a[0], b[1] - b[0]);   // (독립 검토) 긴 쪽 기준 — 넓은 구간 안의 다른 음은 같은 음 아님
    const rec = (label, who, rg) => { if ((who || 0) !== (H.who || 0)) { H.t = 0; H.who = who || 0; H.top = null; } let post; try { post = o.histGet(); } catch { return; } if (post === H.S[H.ptr]) return; const now = performance.now();
      const same = !!(rg && H.top && H.top.s === H.S[H.ptr] && sameR(H.top.rg, rg)); if (same) rg = H.top.rg;   // 처음 고친 그 음 구간을 기억(넓히지 않음)
      if (H.ptr > 0 && H.ptr === H.S.length - 1 && H.S[H.ptr] !== H.base && (now - H.t < 500 || same)) { /* (독립 검토) '연 때 상태' 칸은 덮어쓰지 않음 */ if (post === H.S[H.ptr - 1]) { H.S.pop(); H.L.pop(); H.ptr--; H.top = null; H.t = now; H.keep(); onChange(); return; } else { H.S[H.ptr] = post; H.L[H.ptr] = label; } }
      else { H.S.length = H.ptr + 1; H.L.length = H.ptr + 1; H.S.push(post); H.L.push(label); H.ptr++; if (H.S.length > 101) { const d0 = E0 && H.S[0] === E0 ? 1 : 0; H.S.splice(d0, 1); H.L.splice(d0, 1); H.ptr--; } }
      H.top = rg ? { s: post, rg } : null; H.t = now; H.keep(); onChange(); };
    const wrapF = (fn, lab, rg, who, one) => (typeof fn === "function" ? (...a) => { const r = fn(...a); let l = ""; try { l = lab(...a); } catch {}
      let q2 = null; try { const q = rg && rg(...a); if (q && Number.isFinite(q[0]) && Number.isFinite(q[1])) { H.last = { t0: Math.min(q[0], q[1]), t1: Math.max(q[0], q[1]), at: performance.now() }; q2 = [H.last.t0, H.last.t1]; } } catch {}   // (11/07 09:16) '방금 고친 곳 듣기'용
      rec(l || "고침", who, one ? q2 : null); return r; } : fn), wrapB = (f, l, r, one) => wrapF(f, l, r, 1, one);   // one = 음 하나만 고치는 함수(같은 음 연달아 = 한 칸)   // wrapB = 화음(메인 고침과 한 칸으로 합치지 않음)
    const fr = (f) => [Math.min(f.t0, f.nt0 ?? f.t0), Math.max(f.t1 ?? f.t0, f.nt1 ?? f.t1 ?? f.t0)];
    H.o = Object.assign({}, o, {
      onFix: wrapF(o.onFix, (f) => `${mmss(f.t0)} · ${f.off ? "🎤 보정 안 함" : f.midi == null ? "음 자동 보정으로" : "음 → " + noteName(Math.round(f.midi))}`, fr, 0, 1),
      onFixMany: wrapF(o.onFixMany, (l) => `${mmss(l[0].t0)}~ · ${l.length}음 한꺼번에 옮김`, (l) => [Math.min(...l.map(x => x.t0)), Math.max(...l.map(x => x.t1 ?? x.t0))]),
      onTime: wrapF(o.onTime, (f) => `${mmss(f.t0)} · 타이밍${f.reset ? " 원본으로" : ""}`, fr, 0, 1),
      onAdv: wrapF(o.onAdv, () => "디테일 보정", () => (H.selGet ? H.selGet() : null)),
      onResetRange: wrapF(o.onResetRange, (a, b) => `${mmss(a)}~${mmss(b)} · 원본으로`, (a, b) => [a, b]) });
    if (o.back) { const B = o.back; H.o.back = Object.assign({}, B, {
      onFix: wrapB(B.onFix, (f) => `${mmss(f.t0)} · 화음 ${f.midi == null ? "부른 그대로로" : "음 → " + noteName(Math.round(f.midi))}`, fr, 1),
      onFixMany: wrapB(B.onFixMany, (l) => `${mmss(l[0].t0)}~ · 화음 ${l.length}음 맞춤`, (l) => [Math.min(...l.map(x => x.t0)), Math.max(...l.map(x => x.t1 ?? x.t0))]),
      onTime: wrapB(B.onTime, (f) => `${mmss(f.t0)} · 화음 타이밍${f.reset ? " 원본으로" : ""}`, fr, 1), onAdv: wrapB(B.onAdv, () => "화음 디테일 보정", () => (H.selGet ? H.selGet() : null)),
      onResetRange: wrapB(B.onResetRange, (a, b) => `${mmss(a)}~${mmss(b)} · 화음 부른 그대로로`, (a, b) => [a, b]) }); }
    H.go = async (i) => { if (i < 0 || i >= H.S.length || i === H.ptr) return false; H.ptr = i; H.keep(); onChange();   // (11/06 18:02) 화면 상태는 histSet이 바로 바꾸고, 인터넷 저장은 기다리지 않음(예전엔 저장 끝날 때까지 ~1초 기다린 뒤 음을 골랐음)
      try { const p = o.histSet(H.S[i]); if (p && typeof p.then === "function") p.catch((e) => console.warn("되돌리기", e)); } catch (e) { console.warn("되돌리기", e); } return true; };
    H.canU = () => H.ptr > 0; H.canR = () => H.ptr < H.S.length - 1; H.rec = rec;   // (12/13) 화면 밖에서 바뀐 고침(옥타브 표시 등)도 기록
    return H;
  }
  // (11/06 17:13 사용자) 전체화면을 닫았다 다시 열어도 되돌리기 기록이 남게: 곡(o.histKey)마다 메모리 + 이 기기(localStorage)에 보관
  // 다시 열 때 지금 고침이 기록의 마지막(현재) 상태와 같을 때만 이어 씀(다른 기기·다른 화면에서 바뀌었으면 새로 시작 — 엉뚱한 상태로 되돌리는 사고 방지)
  const HIST_KEY = "tune_hist_v1", HIST_N = 50, HIST_SONGS = 6, HIST_CHARS = 1500000, histMem = {};
  function histRead() { try { const v = JSON.parse(localStorage.getItem(HIST_KEY) || "{}"); return v && typeof v === "object" ? v : {}; } catch { return {}; } }
  function histLoad(key) { if (!key) return null; if (histMem[key]) return histMem[key]; const c = histRead()[key]; return c && Array.isArray(c.S) && Array.isArray(c.L) && c.S.length === c.L.length && c.ptr >= 0 && c.ptr < c.S.length ? c : null; }
  function histKeep(key, H, disk) { if (!key) return; let S = H.S.slice(), L = H.L.slice(), ptr = H.ptr; const cut = Math.max(0, S.length - HIST_N); if (cut) { S = S.slice(cut); L = L.slice(cut); ptr = Math.max(0, ptr - cut); }
    histMem[key] = { S, L, ptr, at: Date.now() }; if (!disk) return;
    try { const all = histRead(); all[key] = histMem[key]; let keys = Object.keys(all).sort((a, b) => (all[b].at || 0) - (all[a].at || 0)); for (const k of keys.slice(HIST_SONGS)) delete all[k];
      let js = JSON.stringify(all); const me = all[key];
      while (js.length > HIST_CHARS && me.S.length > 1) { const d = me.ptr > 0 ? 0 : me.S.length - 1; me.S.splice(d, 1); me.L.splice(d, 1); if (d === 0) me.ptr--; js = JSON.stringify(all); }   // 너무 크면 오래된 단계부터 버림
      localStorage.setItem(HIST_KEY, js); } catch {} }
  // 열었을 때(base)와 닫을 때(now) 고침을 비교해 몇 곳 바뀌었는지: 음정(fx) · 타이밍·길이(te) · 디테일(음별·곡 전체) · 펜(draw)
  function histCount(base, now) { const P = (js) => { try { return JSON.parse(js) || {}; } catch { return {}; } }; const a = P(base), b = P(now);
    const cnt = (A, B) => { const k = (x) => (x && Number.isFinite(+x.t0) ? Math.round(+x.t0 * 20) : JSON.stringify(x)), mA = new Map(), mB = new Map();
      for (const x of A || []) mA.set(k(x), (mA.get(k(x)) || "") + JSON.stringify(x)); for (const x of B || []) mB.set(k(x), (mB.get(k(x)) || "") + JSON.stringify(x));
      let n = 0; for (const key of new Set([...mA.keys(), ...mB.keys()])) if (mA.get(key) !== mB.get(key)) n++; return n; };
    const ga = (a.ne && a.ne.global) || {}, gb = (b.ne && b.ne.global) || {};
    let det = cnt(a.bk, b.bk) + cnt(a.ne && a.ne.notes, b.ne && b.ne.notes) + cnt(ga.uv_fix, gb.uv_fix) + cnt(ga.uv_gain, gb.uv_gain);
    for (const k of new Set([...Object.keys(ga), ...Object.keys(gb)])) if (!["draw", "uv_fix", "uv_gain"].includes(k) && JSON.stringify(ga[k]) !== JSON.stringify(gb[k])) det++;
    return { fx: cnt(a.fx, b.fx), te: cnt(a.te, b.te), det, pen: cnt(ga.draw, gb.draw) }; }
  // (11/06 사용자 시안 A·B 승인) 전체화면을 나올 때 카드: 고친 게 있으면 '자동 저장됐어요 + 고친 곳·되돌리기 기록·소리 반영 안내' 6초 · 고친 게 없으면 안 띄움 · 저장 실패면 빨간 카드 + 다시 저장
  let exitEl = null;
  function exitCard(o, hist) {
    const c = hist && hist.base != null ? histCount(hist.base, (() => { try { return o.histGet(); } catch { return hist.base; } })()) : null;
    const n = c ? c.fx + c.te + c.det + c.pen : 0, ss = () => { try { return typeof o.saveState === "function" ? o.saveState() || {} : {}; } catch { return {}; } };
    if (!c) { saveToast(); return; }   // 되돌리기를 안 쓰는 화면은 예전 짧은 알림
    if (!n && !ss().fail) return;
    if (exitEl) exitEl.remove();
    const el = exitEl = document.createElement("div"); el.className = "tuneExit"; el.setAttribute("role", "status");
    const chip = (ic, lab, v) => (v ? `<span>${ic} ${lab} <b>${v}곳</b></span>` : "");
    const steps = hist.S.length - 1;
    let tm = null; const close = () => { clearTimeout(tm); el.remove(); if (exitEl === el) exitEl = null; document.removeEventListener("pointerdown", outside, true); };
    const outside = (e) => { if (!el.contains(e.target)) close(); };
    const paint = () => { const s = ss();
      if (s.fail) { clearTimeout(tm); el.className = "tuneExit bad";
        el.innerHTML = `<div class="teHd">⚠ 저장 못 한 고침이 있어요</div><div class="teLn">인터넷이 끊겼거나 저장이 안 됐어요 · 고친 내용은 앱을 닫기 전까지 남아 있어요 · 연결되면 <b>다시 저장</b>을 눌러 주세요</div><div class="teActs"><button type="button" data-x>나중에</button><button type="button" class="pri" data-retry>다시 저장</button></div>`;
        el.querySelector("[data-retry]").onclick = async (e) => { const b = e.currentTarget; b.disabled = true; b.textContent = "저장 중…"; try { await o.saveRetry(); } catch {} paint(); if (!ss().fail) { el.className = "tuneExit"; el.innerHTML = `<div class="teHd">✓ 저장됐어요</div>`; tm = setTimeout(close, 1800); } };
        el.querySelector("[data-x]").onclick = close; if (typeof o.saveRetry !== "function") el.querySelector("[data-retry]").remove(); return; }
      el.className = "tuneExit";
      // (11/09 16:44 사용자 '버튼 의미를 모르겠다' → 시안 고) 이번에 고친 곳 / 곡 전체를 같이 · 되돌리기 기록 문구 뺌 · 버튼 이름은 곡 화면과 같게
      const ds = (() => { try { return typeof o.doneState === "function" ? o.doneState() || {} : {}; } catch { return {}; } })();
      // (11/11 01:07 사용자 고 · ChatGPT '닫기와 완성본 만들기는 따로') 화면을 막는 카드 → 한 줄 알림 + 작은 [만들기] · 3초 뒤 사라짐(곡 화면 완성본 카드가 '반영 전'으로 계속 알려 줌)
      el.className = "tuneExit slim";
      el.innerHTML = `<div class="teLn"><b>${s.busy ? "💾 저장 중…" : "✓ 저장됨"}</b> · 이번에 <b>${n}곳</b>${ds.total != null ? `(곡 전체 ${ds.total}곳)` : ""} · 완성본엔 아직 없음${typeof o.remake === "function" && !s.busy ? `<button type="button" class="pri" data-mk>🔊 만들기</button>` : ""}<button type="button" class="teX" data-x aria-label="닫기">✕</button></div><i class="teBar"></i>`;
      el.querySelector("[data-x]").onclick = close; const mk = el.querySelector("[data-mk]"); if (mk) mk.onclick = () => { close(); try { o.remake(); } catch {} }; };
    document.body.appendChild(el); paint();
    const t0 = Date.now(); let busyT = null;   // 저장이 끝날 때까지 지켜보다가(최대 15초) 실패면 빨간 카드로 · 끝나면 6초 뒤 닫힘
    const watch = () => { if (!el.isConnected) return; const s = ss(); if (s.busy && Date.now() - t0 < 15000) { busyT = setTimeout(watch, 250); return; } paint(); if (!s.fail) { const b = el.querySelector(".teBar"); if (b) b.classList.add("go"); tm = setTimeout(close, 3000); } };
    watch(); setTimeout(() => document.addEventListener("pointerdown", outside, true), 0);
    return el; }
  // (12/16 사용자 '한 번에 1옥타브 이상 도약 상승·하강은 불가능' · 코덱스 [70] 반영) 화면에서만 숨김 — 원본 cv.pts(미리듣기 보정·저장에 쓰임)는 절대 안 바꿈
  //   ① 앞뒤 1초 다른 부른 점 가운데값(짝수면 두 값 평균)과 1옥타브(OCT) 이상 떨어진 점 — 단 0.3초 넘게 이어진 덩어리는 진짜 음일 수 있어 그대로(두 번)
  //   ② 0.15초 미만 외딴 조각: 앞뒤 1초에 다른 부른 음이 있는데 1옥타브 안 이웃이 하나도 없을 때만(앞뒤가 다 조용한 짧은 음은 그대로)
  //   ③ steepCut: 0.12초 미만 · 3반음 넘게 벗어나며 1초에 100반음보다 빠르게 꺾이는 선
  function leapIdx(T, V0, OCT) {
    const n = V0.length, H = new Set(), W = V0.slice();
    for (let pass = 0; pass < 2; pass++) { const cand = new Uint8Array(n); let lo = 0, hi = 0;
      for (let i = 0; i < n; i++) { if (W[i] == null) continue; while (T[lo] < T[i] - 1) lo++; if (hi < i) hi = i; while (hi + 1 < n && T[hi + 1] <= T[i] + 1) hi++;
        const v = []; for (let j = lo; j <= hi; j++) if (j !== i && W[j] != null) v.push(W[j]); if (v.length < 4) continue; v.sort((a, b) => a - b);
        const h = v.length >> 1, m = v.length % 2 ? v[h] : (v[h - 1] + v[h]) / 2; if (Math.abs(W[i] - m) >= OCT) cand[i] = 1; }
      for (let i = 0; i < n;) { if (!cand[i]) { i++; continue; } let j = i; while (j + 1 < n && cand[j + 1] && T[j + 1] - T[j] < 0.06) j++;
        if (T[j] - T[i] < 0.3) for (let k = i; k <= j; k++) { W[k] = null; H.add(k); } i = j + 1; } }
    for (let i = 0; i < n;) { if (W[i] == null) { i++; continue; } let j = i; while (j + 1 < n && W[j + 1] != null && T[j + 1] - T[j] < 0.06) j++;
      if (T[j] - T[i] < 0.15) { const mid = (T[i] + T[j]) / 2; let any = false, near = false;
        for (let k = i - 1; k >= 0 && mid - T[k] <= 1 && !near; k--) if (W[k] != null) { any = true; if (Math.abs(W[k] - W[i]) < OCT) near = true; }
        for (let k = j + 1; k < n && T[k] - mid <= 1 && !near; k++) if (W[k] != null) { any = true; if (Math.abs(W[k] - W[i]) < OCT) near = true; }
        if (any && !near) for (let k = i; k <= j; k++) { W[k] = null; H.add(k); } }
      i = j + 1; }
    for (const k of steepCut(T, W, 1, OCT / 4, OCT * 100 / 12)) H.add(k);
    return H; }
  function steepCut(T, V, _u, DEV, RATE) {   // V = 값 배열(null = 소리 없음) · DEV = 벗어난 양 · RATE = 1초당 변화 한도(같은 단위)
    const n = V.length, out = [], dev = new Uint8Array(n); let lo = 0, hi = 0;
    for (let i = 0; i < n; i++) { if (V[i] == null) continue; while (T[lo] < T[i] - 0.5) lo++; if (hi < i) hi = i; while (hi + 1 < n && T[hi + 1] <= T[i] + 0.5) hi++;
      const v = []; for (let j = lo; j <= hi; j++) if (V[j] != null) v.push(V[j]); if (v.length < 6) continue; v.sort((a, b) => a - b); dev[i] = Math.abs(V[i] - v[v.length >> 1]) > DEV ? 1 : 0; }
    const rate = (i, j) => (V[i] != null && V[j] != null && T[j] - T[i] > 0 && T[j] - T[i] < 0.05) ? Math.abs(V[j] - V[i]) / (T[j] - T[i]) : 0;
    for (let i = 0; i < n;) { if (!dev[i]) { i++; continue; } let j = i; while (j + 1 < n && dev[j + 1]) j++;
      if (T[j] - T[i] < 0.12) { let r = Math.max(i > 0 ? rate(i - 1, i) : 0, j + 1 < n ? rate(j, j + 1) : 0); for (let k = i; k < j; k++) r = Math.max(r, rate(k, k + 1)); if (r > RATE) for (let k = i; k <= j; k++) out.push(k); }
      i = j + 1; }
    return out; }
  // 화면용 사본: 숨길 줄만 새 배열(값 없음), 나머지 줄은 원본 줄을 그대로 공유(고친 값이 바로 보임)
  function leapView(cv) {
    const P = cv && cv.pts; if (!Array.isArray(P) || P.length < 9) return P; const c = cv._lpV;
    // (12/19 사용자 '옥타브 낮게 인식 → 내가 옥타브 고쳤는데 라인이 없음') 옥타브 고치기(octShift)는 같은 배열의 값만 바꿈 → 값 묶음 지문까지 봐야 숨긴 줄이 다시 보임
    let hs = P.length; for (let i = 0; i < P.length; i++) { const v = P[i][1]; hs = (hs * 31 + (v == null ? 7 : Math.round(+v) | 0)) | 0; }
    if (c && c.P === P && c.n === P.length && c.hs === hs) return c.D;
    const H = leapIdx(P.map(p => +p[0]), P.map(p => (p[1] == null || !Number.isFinite(+p[1]) ? null : +p[1])), 1200);
    const D = H.size ? P.map((p, i) => (H.has(i) ? [p[0], ...p.slice(1).map(() => null)] : p)) : P;
    try { Object.defineProperty(cv, "_lpV", { value: { P, n: P.length, hs, D }, configurable: true, writable: true }); } catch {}
    return D; }
  function openFull(src, cv, getT, getLv, seek, o) {
    tonePre();
    if (document.getElementById("tuneFs")) return;
    if (o && typeof o.editLock === "function" && o.editLock()) return;   // (12/06 사용자 '만드는 동안엔 고치면 안 되지') 완성본을 만드는 중이면 고치기 화면을 열지 않음(안내는 부르는 쪽)
    let histUI = () => {}; const hist = typeof o.histGet === "function" && typeof o.histSet === "function" ? mkHist(o, () => histUI()) : null; if (hist) o = hist.o; if (cv) cv._histRec = hist ? (l) => hist.rec(l) : null;   // 되돌리기·다시하기
    // (12/11 사용자 그림 '하단 버튼: 처음 · 보정 전/후 · 팁 보기로 다이어트, 재생 버튼은 화면 가운데 반투명') 수강생 화면(고치기 없음) = ±5초·재생 버튼 없앰(두 번 톡 = 5초 이동, 그래프 톡 = 재생·멈춤)
    const stu = typeof o.onFix !== "function";
    const wrap = document.createElement("div"); wrap.id = "tuneFs"; if (stu) wrap.classList.add("tfStu"); wrap.setAttribute("role", "dialog"); wrap.setAttribute("aria-label", "음정선 전체화면");
    const hasAb = typeof o.setMode === "function";
    wrap.innerHTML = `<div class="tfBox"><div class="tfTop"><b class="tfTitle">${String(o.title || "음정선").replace(/[<>&]/g, "")}</b><span class="tfTime"></span><button type="button" class="tfTheme" aria-label="밝은 화면으로">☀</button><button type="button" class="tfLyrV tfBackB" hidden aria-pressed="false" aria-label="화음 줄 보기">화음</button>${typeof o.onLyrSave === "function" ? `<button type="button" class="tfLyrB" hidden aria-pressed="false" aria-label="가사 고치기(글자를 끌어 시작 옮기기 · 아래 가사 창을 눌러 글 고치기)">가사</button>` : ""}
      <button type="button" class="tfX tfXp" aria-label="닫기"><i>✕</i></button><span class="tfBr"></span><span class="tfLeg"><span><i style="background:rgba(127,217,154,.6);height:8px"></i>정음</span>${o.legOnlyTg ? "" : `<span><i style="background:#29c9e6"></i>부른 음</span><span><i style="background:#ffaa00"></i>보정 후</span>`}${ambOf(cv).length ? `<span class="tfLegA"><i style="background:rgba(255,122,69,.8);height:8px"></i>구분 어려움(원음)</span>` : ""}<span class="tfLegC"><i style="background:#f472b6"></i>고친 곳</span></span>
      <button type="button" class="tfNoteChip" hidden aria-label="선생님 피드백 보기"><span class="tfNcL">💬 피드백 켬</span> <b></b></button>
      <button type="button" class="tfX" aria-label="닫기"><i>✕</i></button></div>
      <div class="tfCvBox"><canvas class="tfCv"></canvas><button type="button" class="tfKey" hidden aria-label="곡의 키"></button>${stu ? `<button type="button" class="tfMid" aria-label="재생/일시정지"></button>` : `<span class="tfMid" aria-hidden="true"></span>`}<button type="button" class="tfSkip off" title="(12/03 사용자 '노래 부분으로 점프 버튼 되살려') 아래 안내 칸(tfDock)은 고치기 창이 아니므로 이 버튼을 숨기지 않음">⏩ 노래 시작 1초 전으로</button><span class="tfBye" aria-live="polite">닫을 때는 <b>✕</b> 또는 폰의 <b>뒤로 가기</b></span></div>
      <div class="tfBot"><span class="tfHint">톡 = 재생·멈춤 · 좌우로 밀면 이동<span class="tfSep"> · </span><br>두 손가락으로 벌리면 확대${o.noDbl ? "" : " · 기준선 왼쪽·오른쪽 두 번 톡 = 5초 뒤로·앞으로"}<span class="tfSep"> · </span><br>${typeof o.onFix === "function" ? "건반 = 그 음 소리 · 멈춘 뒤 초록 정음 막대 톡 = 정음 고치기" : "왼쪽 건반을 누르면 그 음 소리"}</span>
      <span class="tfCtl">${hasAb ? `<span class="tfAbW"><span class="tfAbL">듣는 소리</span><span class="tfAb" role="group" aria-label="듣는 소리: 보정 전·보정 후"><button type="button" data-m="o">🎤 보정 전</button><i class="tfSwap" aria-hidden="true">⇄</i><button type="button" data-m="p">✨ 보정 후</button></span></span>` : ""}<span class="tfNav"><button type="button" data-j="0" aria-label="처음으로">⏮ 처음</button>${stu ? "" : `<button type="button" data-j="-5" aria-label="5초 뒤로">-5초</button><button type="button" class="tfPP" data-pp="1" aria-label="재생/일시정지">▶</button><button type="button" data-j="5" aria-label="5초 앞으로">+5초</button>`}</span></span>
      <span class="tfNote">자동 단순 보정이라 정확하지 않을 수 있어요.<br>정식 음원은 전문 PD가 한 음씩 더 정밀하게 다듬어요.</span></div></div>`;
    document.body.appendChild(wrap);
    wrap.style.opacity = "0"; requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => { wrap.style.transition = "opacity .18s ease"; wrap.style.opacity = "1"; }, 120)));   // (11/07 09:31 사용자 영상) 처음 0.2초 그래프·버튼이 자리 잡으며 움찔하던 걸 안 보이게: 자리 잡은 뒤 나타남
    wrap.addEventListener("dblclick", (e) => e.preventDefault());   // (11/03 10:50 아이패드) 버튼을 연타해도 화면이 확대되지 않게(확대는 두 손가락으로만)
    const box = wrap.querySelector(".tfBox"), cvEl = wrap.querySelector(".tfCv"), st = { full: true, xz: 1, yz: 1, yc: null, panAt: 0, notes: o.notes, teacher: !!o.teacher, lvDef: o.lvDef, wave: o.wave, vbuf: o.vbuf }; if (o.stx) Object.assign(st, o.stx); if (stu) { st.gridBg = true; st.dblHint = !o.noDbl; } /* (12/11 사용자 '수강생 페이지에도 가로세로 배경 그대로') 건반 줄무늬·마디 세로줄 */ wrap._st = st; wrap._cv = cv; if (st.teacher) { const nt_ = wrap.querySelector(".tfNote"); if (nt_) nt_.remove(); }   /* (11/14 22:22 사용자 다이어트) 수강생용 안내 문구는 선생님 화면에선 뺌 */   /* 시험·점검용(화면 상태 읽기) */ wrap._multi = () => multiSheet(wrap, cv, st, false, true); wrap._fix = (b) => fixSheet(wrap, cv, b, o.onFix, getT, st);   /* 시험용: 한 음 고치기 창 */
    st.lyrNote = true;   // (12/11 사용자 '수강생·공유·강사/원장 화면 모두 블롭 가사 동일 적용') 가사가 있으면 어느 화면이든 블록 위 음 이름 대신 가사 글자
    const rot = false;   // (10/30 17:51 사용자) 가로도 남김 — 세로로 들면 세로, 폰을 돌리면 가로
    const layout = () => { const W = G.innerWidth, H = G.innerHeight, port = H > W;
      box.style.width = W + "px"; box.style.height = H + "px"; box.style.transform = "translate(-50%,-50%)";
      box.classList.toggle("port", port); st.win = port ? 3 : 6;
      // (11/03 17:49 사용자) 아이패드처럼 큰 화면에선 버튼이 너무 작음 → 화면 짧은 쪽 길이에 맞춰 위·아래 버튼 줄을 키움(폰 = 그대로, 최대 1.5배)
      box.style.setProperty("--ui", Math.min(1.5, Math.max(1, Math.min(W, H) / 480)).toFixed(3)); if (st.placeAdv) st.placeAdv(); fitTop(); };
    // (12/14 사용자 '각 버튼들 상하 폭 정렬 · 한 화면에 다 나오게') 위 줄 버튼은 높이가 같고 한 줄 — 폭이 모자라면 글자·여백을 같이 줄여(최소 70%) 모두 보이게
    const topEl = wrap.querySelector(".tfTop"), fitTop = () => { let f = 1; topEl.style.setProperty("--tf", "1"); while (f > 0.85 && topEl.scrollWidth > topEl.clientWidth + 1) { f = Math.round((f - 0.04) * 100) / 100; topEl.style.setProperty("--tf", String(f)); } };
    if (typeof MutationObserver === "function") new MutationObserver((ms) => { if (ms.some((m) => { const e = m.target.nodeType === 1 ? m.target : m.target.parentElement; return !(e && e.closest(".tfTime")); })) fitTop(); }).observe(topEl, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["hidden", "class"] });
    layout();
    try {   // 열 때: 카드 자리에서 커지며 돌아감
      const r = src.getBoundingClientRect(), W = parseFloat(box.style.width), s = Math.max(0.2, r.width / W);
      const dx = r.left + r.width / 2 - G.innerWidth / 2, dy = r.top + r.height / 2 - G.innerHeight / 2;
      box.animate([{ transform: `translate(-50%,-50%) translate(${dx}px,${dy}px) scale(${s})`, opacity: 0.6 }, { transform: box.style.transform, opacity: 1 }],
        { duration: 420, easing: "cubic-bezier(.3,.7,.2,1)" });
    } catch {}
    // 크롬 '진짜 전체화면'은 쓰지 않음(크롬 회색 안내가 뜨므로, 10/30 14:52 사용자) — 앱 화면 안에서 가득. 뒤로 가기 = 닫기
    G.addEventListener("resize", layout); G.addEventListener("orientationchange", layout);
    if (o.noClose) wrap.querySelectorAll(".tfX").forEach(b => b.remove());   // (12/10 사용자 공유 화면) 닫기 없음 · 뒤로 가기 기록도 안 남김(= 페이지 나가기)
    else try { history.pushState(Object.assign({}, history.state || {}, { tuneFs: true }), ""); } catch {}
    const bye = wrap.querySelector(".tfBye"); bye && bye.remove();   // (10/30 19:46 사용자) '닫을 때는…' 안내 없앰
    // (10/30 17:18 사용자) 가로 회전 안내는 없앰 — 주석 2층은 세로가 더 편함
    // (10/30 17:51 사용자 시안 승인) 수강생: 선생님이 확인한 주석이 있으면 열 때 2.5초 안내 — 레슨마다 처음 두 번만, 톡 하면 닫힘
    // (10/30 21:51 사용자) 원음/보정본 비교 안내도 같이 · 3.5초
    const tipN = o.tip && (typeof o.notes === "function" ? (o.notes() || []).length : 0), tipL = [tipN ? o.tip : "", o.tipAb || ""].filter(Boolean);
    if (tipL.length) { let n = 0; const key = "tune_tip_" + String(o.tipKey || o.title || "").slice(0, 80);
      try { n = +(localStorage.getItem(key) || 0); } catch {}
      if (n < 2) { try { localStorage.setItem(key, String(n + 1)); } catch {}
        const rp = document.createElement("div"); rp.className = "tfRot"; rp.setAttribute("role", "status");
        rp.innerHTML = `<div class="rpBox"><div style="font-size:38px;margin-bottom:6px" aria-hidden="true">🎤</div><p style="font-size:15px;color:#f1f1f1;line-height:1.5;word-break:keep-all"></p><div class="rpBar"><i style="animation-duration:3.5s"></i></div></div>`;
        const pe = rp.querySelector("p"); tipL.forEach((s, i) => { if (i) pe.appendChild(document.createElement("br")), pe.appendChild(document.createElement("br")); pe.appendChild(document.createTextNode(String(s))); });
        const shut = () => { if (!rp.isConnected) return; rp.classList.add("out"); setTimeout(() => rp.remove(), 300); };
        rp.addEventListener("pointerdown", (e) => { e.stopPropagation(); shut(); });
        bye && bye.remove();   // 안내가 겹치지 않게 '닫을 때는…'은 이번엔 생략
        setTimeout(() => { if (!wrap.isConnected) return; wrap.appendChild(rp); setTimeout(shut, 3500); }, 400); } }
    const done = () => { try { if (st.backE) { st._bkNoAdv = true; st.setBack(false); } } catch {} try { if (!isPaused() && typeof o.play === "function") o.play(); } catch {} /* (11/18 18:38 사용자) 전체화면을 닫고 곡 화면으로 나오면 재생 멈춤 */ if (hist) { hist.keep(true); try { document.removeEventListener("visibilitychange", hidKeep); } catch {} } exitCard(o, hist); try { document.removeEventListener("keydown", st.onKey); } catch {} G.removeEventListener("resize", layout); G.removeEventListener("orientationchange", layout); try { st.glideStop && st.glideStop(); } catch {} wrap.remove(); if (fsClose === done) fsClose = null; };
    fsClose = done;
    const hidKeep = () => { if (document.visibilityState === "hidden" && hist) hist.keep(true); };   // 앱을 내리거나 꺼도 기록 보관
    if (hist) document.addEventListener("visibilitychange", hidKeep);
    const close = () => { const sh = !!sheetClose, nl = dropL(); if (sh) sheetClose(true); done(); try { if (history.state && history.state.tuneFs) { skipPop = true; history.go(-1 - nl - (sh && history.state.tuneSheet ? 1 : 0)); } } catch {} };   // 주석 창·팁 목록이 열린 채 닫으면 그 기록까지 같이 정리
    wrap.querySelectorAll(".tfX").forEach(b => b.onclick = close);
    const tm = wrap.querySelector(".tfTime"), mid = wrap.querySelector(".tfMid"), skipB = wrap.querySelector(".tfSkip");
    // (11/18 13:00 사용자 '여기쯤에 key가 나오면 어떨까') 위 줄 시간 옆에 곡의 키(서버가 알아냈거나 선생님이 정한 키) — 톡 하면 무슨 뜻인지 한 줄
    { const thB = wrap.querySelector(".tfTheme");   // (12/02 사용자 'D+C로 확정') ☀ 밝은 화면(배경 연회색 · 눈부심 방지) / 🌙 어두운 화면 — 선 색은 그대로, 폰에 기억
      let lt0 = !!o.lightDef; if (!o.shareLay) try { const v_ = localStorage.getItem("tune_theme"); if (v_) lt0 = v_ === "light"; } catch {}   /* (12/11 사용자 '공유는 무조건 기본 라이트') 공유 화면은 고른 기억을 안 씀 */   // (12/10) 공유 화면은 기본 밝은 화면(lightDef) · 고른 적 있으면 그대로
      const thPaint = () => { wrap.classList.toggle("lt", !!st.light); if (thB) { thB.textContent = st.light ? "🌙" : "☀"; thB.setAttribute("aria-label", st.light ? "어두운 화면으로" : "밝은 화면으로"); thB.setAttribute("aria-pressed", st.light ? "true" : "false"); } };
      st.light = lt0; thPaint();
      if (thB) thB.onclick = (e) => { e.stopPropagation(); st.light = !st.light; if (!o.shareLay) try { localStorage.setItem("tune_theme", st.light ? "light" : "dark"); } catch {} thPaint(); }; }
    // (12/14 사용자 '블록 위에 가사 보기 온오프 버튼을 맨 위에') 끄면 글자 대신 음 이름(예전 모양) · 아래 가사창은 그대로 · 폰에 기억(공유 화면은 기억 안 씀)
    // (12/14 사용자 '화음이 있는 곡은 화음 버튼이 활성화') 켜면 코러스가 색, 메인이 회색 · 보기만(메인 음이 잘못 고쳐지지 않게 고르기·고치기는 쉼)
    { const bb = wrap.querySelector(".tfBackB"); if (bb && hasBack(cv)) { bb.hidden = false; let was = null;
        // (12/14 사용자 '화음 음 직접 고치기') 앱이 o.back(화음 저장)을 주면 켠 동안 화음이 고치는 대상: 같은 화면·같은 손짓 · 되돌리기 기록은 한 줄
        // (12/14 사용자 '화음 보정창도 메인과 똑같이 구현해') 앱이 o.back에 onTime·onAdv를 주면 타이밍·길이·디테일(볼륨·비브라토·기울기·이어짐…)까지 메인과 같은 창
        const canE = !!(o.back && typeof o.back.onFix === "function" && typeof o.onFix === "function"); let M = null;
        const setE = (on) => { if (!!on === !!st.backE) return; try { if (sheetClose) sheetClose(); } catch {} st.msel = null; st.mMode = false; st.mStr = null; st.sel = null;
          if (on) { if (st.lyrEd) wrap.querySelector(".tfLyrB")?.click(); const adv = !!st.advOn, full_ = typeof o.back.onAdv === "function" && !!G.TuneAdv; try { G.TuneAdv && G.TuneAdv.flush(st); } catch {} if (adv && !full_ && st.advSet) st.advSet(false); if (st.penTool) st.penTool = false;
            M = { cv, o, adv, s: {} }; for (const k of ["onTime", "onAdv", "advGet", "_adv", "voice", "onAddRange", "buMode", "lyrNote", "notes", "_hist", "vbuf", "o"]) M.s[k] = st[k];
            o = Object.assign({}, o, { onTime: undefined, onAdv: undefined, advGet: undefined, voice: undefined, onNote: undefined, onDelNote: undefined, onAdd: undefined, notes: undefined }, o.back); cv = backEdit(cv); st.o = o;
            Object.assign(st, { onTime: o.onTime || null, onAdv: full_ ? o.onAdv : null, advGet: o.advGet, _adv: null, voice: o.voice || null, onAddRange: null, buMode: typeof o.onTime === "function", lyrNote: false, notes: undefined, _hist: null, vbuf: o.vbuf, backE: true }); if (full_) try { G.TuneAdv.preview(cv, G.TuneAdv.state(st).ne); } catch {} }
          else { const m = M; M = null; try { G.TuneAdv && G.TuneAdv.flush(st); if (st._adv) Object.defineProperty(cv, "_ne", { value: st._adv.ne, configurable: true, writable: true }); } catch {} cv = m.cv; o = m.o; Object.assign(st, m.s); st.backE = false; backShow(cv); if (m.adv && !st.advOn && !st._bkNoAdv && st.advSet) st.advSet(true); }
          wrap._cv = cv; };
        st.setBack = (on) => { if (!!on === !!(st.backV || st.backE)) return; if (canE) setE(on); else if (on) { if (st.lyrEd) wrap.querySelector(".tfLyrB")?.click(); try { if (sheetClose) sheetClose(); } catch {} st.msel = null; st.mMode = false; st.mStr = null; was = st.lyrNote; st.lyrNote = false; st.backV = backView(cv); }
          else { st.backV = null; if (was != null) st.lyrNote = was; was = null; }
          wrap.classList.toggle("tfBackE", !!st.backE); if (on && canE && st.tip) st.tip("화음을 고치는 중 · 메인은 그대로예요"); wrap.classList.toggle("tfBackOn", !!on); bb.classList.toggle("on", !!on); bb.setAttribute("aria-pressed", on ? "true" : "false"); };
        bb.addEventListener("pointerdown", (e) => e.stopPropagation()); bb.onclick = (e) => { e.stopPropagation(); st.setBack(!(st.backV || st.backE)); }; } }
    // (12/15 사용자 '아래 가사창을 눌러서 가사 메뉴가 나오게 · 위 가사 버튼은 없애도') 아래 가사창 톡 = 그 바로 위로 메뉴. 고칠 수 없는 화면(수강생·공유)은 켜고 끄기만. 가사창은 음표 위 가사를 꺼도 늘 남음
    { const lb0 = wrap.querySelector(".tfLyrB"), has = !!(cv && cv.lyr && Array.isArray(cv.lyr.lines) && cv.lyr.lines.length); let dn = null, menu = null, dnY = "";
      const upTo = (par, k) => upY(cvEl, par, k);   // 캔버스 위 끝이 par 안에서 몇 px인지(돌린 화면도 그대로)
      st.lyrBoxAt = (b) => { if (dn) { const p_ = dn.parentNode, v = `${Math.round(p_.clientHeight - upTo(p_) - b.y + 8)}px`; if (v !== dnY) dn.style.bottom = dnY = v; } if (menu) menu._place(b); };   // 그릴 때마다: 글꼴을 바꿔 가사창 높이가 달라져도 따라감
      const paintV = () => { const ed = !!st.lyrEd; if (ed && !dn) { dn = document.createElement("button"); dn.type = "button"; dn.className = "tfLyrDn"; dn.textContent = "✓ 수정 끝"; dn.setAttribute("aria-label", "가사 수정 끝내기"); dnY = "";
          dn.addEventListener("pointerdown", (e) => e.stopPropagation()); dn.onclick = (e) => { e.stopPropagation(); if (st.lyrEd && lb0) lb0.click(); }; wrap.querySelector(".tfCvBox").appendChild(dn); if (st._lyrBox) st.lyrBoxAt(st._lyrBox); }
        else if (!ed && dn) { dn.remove(); dn = null; } }; st.paintLyr = paintV;
      st.setLyrNote = (on, keep) => { st.lyrNote = !!on; if (!on) { st._lyrBx = null; if (st.lyrEd) wrap.querySelector(".tfLyrB")?.click(); } if (keep && !o.shareLay) try { localStorage.setItem("tune_blk_lyr", on ? "1" : "0"); } catch {} paintV(); };
      if (has) { let on = true; if (!o.shareLay) try { on = localStorage.getItem("tune_blk_lyr") !== "0"; } catch {} st.setLyrNote(on); }
      if (has) {
        const tog = () => { const on = !st.lyrNote; if (st.backV || st.backE) st.setBack(false); st.setLyrNote(on, true); };   // 화음 보기에선 꺼진 채라, 메인으로 돌아가기 전에 바꿀 값을 정함
        st.lyrMenu = () => { if (menu || st.lyrEd) return;
          const m = document.createElement("div"), at = performance.now(); m.className = "tfLyrMn"; m.innerHTML = `<div role="menu" aria-label="가사"><button type="button" role="menuitem" data-a="v">음표 위 가사 ${st.lyrNote ? "끄기" : "켜기"}</button>${lb0 ? `<button type="button" role="menuitem" data-a="e">가사 수정</button><button type="button" role="menuitem" data-a="f">가사 글꼴</button>` : ""}</div>`;
          const off = () => { m.remove(); if (menu === m) menu = null; }, ly = G.Brand && G.Brand.layer ? G.Brand.layer(off) : { close: off }, shut = () => ly.close();   // 뒤로 가기 = 이 팝업만 닫힘
          let pk = ""; m._place = (b) => { const d = m.firstElementChild, y = upTo(m.offsetParent || wrap) + b.y - 8, k = y + "|" + m.clientHeight; if (k === pk) return; pk = k; d.style.bottom = `${Math.round(m.clientHeight - y)}px`; d.style.left = `${Math.round(upTo(m.offsetParent || wrap, "offsetLeft") + b.x + b.w / 2)}px`; d.style.maxHeight = `${Math.max(60, Math.min(480, Math.round(y - 10)))}px`; };
          let own = false; m.addEventListener("pointerdown", (x) => { own = true; x.stopPropagation(); }); m.onclick = (x) => { x.stopPropagation(); if (!own && performance.now() - at < 250) return;   /* 여는 톡이 폰에서 새로 뜬 메뉴까지 눌리는 것 막음 */ const b = x.target.closest("button");
            // 글꼴 목록: 이름이 그 글꼴 모양 · 톡 = 아래 가사에 바로 적용(목록은 그대로 두고 비교) · 목록 밖 톡 = 닫기
            if (b && b.dataset.a === "f") { const d = m.firstElementChild; d.className = "tfLyF"; d.setAttribute("aria-label", "가사 글꼴");
              d.innerHTML = LYR_FONTS.map((f) => `<button type="button" role="menuitemradio" aria-checked="${f[0] === lyrFontId()}" data-f="${f[0]}" style="font-family:'${f[2]}',system-ui;font-weight:${f[3]};font-size:${Math.round(17 * f[4])}px">${f[1]}</button>`).join(""); LYR_FONTS.slice(1).forEach((f) => lyrCss(f).catch(() => {})); const on = d.querySelector("[aria-checked=true]"); if (on && on.focus) on.focus(); return; }
            if (b && b.dataset.f) { if (st.backV || st.backE) st.setBack(false); if (!st.lyrNote) st.setLyrNote(true, true); setLyrFont(b.dataset.f); m.querySelectorAll("[data-f]").forEach((y) => y.setAttribute("aria-checked", String(y === b))); return; }
            shut(); if (!b) return; if (b.dataset.a === "v") tog(); else lb0.click(); };
          (wrap.querySelector(".tfBox") || wrap).appendChild(m); menu = m; if (st._lyrBox) m._place(st._lyrBox); }; } }
    // (12/11 사용자 '하나씩 제보·수동 수정은 너무 힘듦 → 획기적 방식' · 글자 시작 찍기) 강사: '가사위치'를 켜고 블록 위 글자를 좌우로 끌면 그 글자 시작이 바뀜(곧바로 저장 = 이 클립 고침 + 정답 자료)
    //  글자만 톡 = 그 글자 0.8초 앞부터 재생(들어 보고 맞추기) · 앞뒤 글자를 넘지 않음 · 4초 되돌리기 · 끄면 원래 손짓(밀기·확대)
    { const lb = wrap.querySelector(".tfLyrB"), hasLy = !!(cv && cv.lyr && Array.isArray(cv.lyr.lines) && cv.lyr.lines.length);
      if (lb && hasLy) { /* 버튼은 숨김 — 아래 가사창 메뉴의 ‘가사 수정’이 누름 */ let hint = null; st._lyH = lyrHist();
        const paintL = () => { const on = !!st.lyrEd; wrap.classList.toggle("lyrEdOn", on); lb.classList.toggle("on", on); lb.setAttribute("aria-pressed", on ? "true" : "false"); if (st.paintLyr) st.paintLyr();
          if (on && !hint) { hint = document.createElement("div"); hint.className = "tfLyrH"; hint.textContent = "글자 끌기 = 위치 · 블록 톡 = ‘~’ · 아래 가사 톡 = 글 고치기"; wrap.querySelector(".tfCvBox").appendChild(hint); }
          if (!on && hint) { hint.remove(); hint = null; } if (!on) { const x_ = wrap.querySelector(".tfLyrT"); if (x_) x_.remove(); } };
        lb.onclick = (e) => { e.stopPropagation(); if (st.backV || st.backE) st.setBack(false); st.lyrEd = st.lyrEd ? null : {}; if (st.lyrEd && !st.lyrNote) st.setLyrNote(true, true);
          // (12/14 사용자 '교정 모드에서는 음표가 선택이 안 되게 · 가사만 터치로 이동') 고르던 음·구간·창을 닫고 시작
          if (st.lyrEd) { if (sheetClose) { try { sheetClose(); } catch {} } st.sel = null; st.msel = null; st.mMode = false; st.mStr = null; st.qHit = null; st.cutHit = null; st.popPin = null; }
          paintL();
          if (st.lyrEd) st._tally = lyrTally(); else if (st._tally && st._tally.used()) { const T_ = st._tally; st._tally = null; wrap.querySelectorAll(".tfLyrP").forEach(x => x.remove()); const p_ = document.createElement("div"); p_.className = "tfLyrP"; p_.setAttribute("role", "status"); p_.textContent = "저장하는 중…"; wrap.querySelector(".tfCvBox").appendChild(p_); T_.wait().then(() => { p_.textContent = T_.text(); setTimeout(() => p_.remove(), 2600); }); } };   // 가사를 꺼 둔 채 맞추기를 켜면 가사도 켬
        let ld = null; const pxs = () => { const m = st.map; return m ? Math.max(1, m.w - m.L) / Math.max(0.1, m.W8) : 0; };
        const hitL = (x, y) => (Array.isArray(st._lyrBx) ? st._lyrBx : []).filter(q => q[4] && x >= q[0] - 12 && x <= q[1] + 12 && y >= q[2] - q[3] - 14 && y <= q[2] + 14).sort((p, q) => Math.abs((p[0] + p[1]) / 2 - x) - Math.abs((q[0] + q[1]) / 2 - x))[0];   // 촘촘하면 손가락에 가장 가까운 글자
        wrap.addEventListener("pointerdown", (e) => { if (ld && e.pointerId !== ld.id) { st._lyDrag = false; if (ld.before) lyrRestore(cv, ld.q, ld.before); ld = null; return; }   /* (코덱스 [51] P1) 두 번째 손가락 = 확대 → 글자 옮기기 취소(저장 안 함) */ if (!st.lyrEd || e.target !== cvEl || ld) return; const r = cvEl.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, h = hitL(x, y); if (!h) return;
          e.stopPropagation(); e.preventDefault(); const sy = h[4], S = sylTimes(cv) || [], k = S.indexOf(sy), last = sy.wd.it[sy.wd.it.length - 1] === sy;
          let hi = k + 1 < S.length ? S[k + 1].t - 0.04 : 1e9; if (last) hi = Math.min(hi, sy.wd.bd[sy.wd.n] - 0.04);
          ld = { id: e.pointerId, x0: x, t0: sy.v != null ? sy.v : sy.t, q: sy.wd.q, ci: sy.ci, lo: k > 0 ? S[k - 1].t + 0.04 : 0, hi, moved: false, tn: null, before: null, s: sy.s };
          st.lyrEd = { q: ld.q, ci: ld.ci }; try { cvEl.setPointerCapture(e.pointerId); } catch {} }, true);
        wrap.addEventListener("pointermove", (e) => { if (!ld || e.pointerId !== ld.id) return; e.stopPropagation(); const r = cvEl.getBoundingClientRect(), dx = e.clientX - r.left - ld.x0, p_ = pxs(); if (!p_) return;
          if (!ld.moved && Math.abs(dx) < 4) return; ld.moved = st._lyDrag = true; const tn = Math.max(ld.lo, Math.min(ld.hi, ld.t0 + dx / p_)); if (ld.hi < ld.lo) return;
          if (!st._lyrBase) st._lyrBase = lyrBase(cv);   // 배움 자료(자동이 처음 놓은 자리)
          const rs = lyrMove(cv, ld.q, ld.ci, tn); if (rs) { if (!ld.before) ld.before = rs.before; ld.tn = tn; ld.rs = rs; } }, true);
        const lup = (e) => { if (!ld || e.pointerId !== ld.id) return; e.stopPropagation(); const d = ld; ld = null; st._lyDrag = false;
          if (!d.moved) { try { seek(Math.max(0, d.t0 - 0.8), false); } catch {} return; }
          if (!d.rs) return; const ws_ = (cv.lyr.lines[d.rs.li] || [])[2] || [], rec = { li: d.rs.li, wi: d.rs.wi, w: d.rs.w, ci: d.ci, old: Math.round(d.t0 * 100) / 100, t: d.rs.c[d.ci], c: d.rs.c, a0: +d.before.q[0], pw: ws_[d.rs.wi - 1] ? String(ws_[d.rs.wi - 1][1]) : null, nw: ws_[d.rs.wi + 1] ? String(ws_[d.rs.wi + 1][1]) : null, at: new Date().toISOString() };   /* (코덱스 [51] P1) 다시 만든 가사에서 같은 낱말을 하나로 찾도록 편집 전 시작·앞뒤 낱말 */
          const tk_ = `c${rec.li}.${rec.wi}.${rec.ci}`, after = { q: JSON.parse(JSON.stringify(d.q)), l0: (cv.lyr.lines[rec.li] || [])[0] }, bef = JSON.parse(JSON.stringify(d.before));
          const put = (un, v) => { if (v) { const q = ((cv.lyr.lines[rec.li] || [])[2] || [])[rec.wi]; if (!q || String(q[1]) !== rec.w) return false; lyrRestore(cv, q, JSON.parse(JSON.stringify(v))); } const p_ = Promise.resolve(o.onLyrSave({ lines: lyrClean(cv), base: st._lyrBase, rec: { ...rec, ...(v ? { at: new Date().toISOString() } : {}), ...(un ? { undo: true } : {}) } })); if (st._tally) st._tally.add(tk_, p_, un); p_.catch(() => {}); };
          put(false); const he = st._lyH.push({ s: `‘${d.s}’ 옮기기`, un: () => put(true, bef), re: () => put(false, after) });
          undo(`‘${d.s}’ 시작을 ${rec.old.toFixed(2)} → ${rec.t.toFixed(2)}초로 옮겼어요`, () => { if (st._lyH.isTop(he)) st._lyH.go(-1); }); };
        wrap.addEventListener("pointerup", lup, true); wrap.addEventListener("pointercancel", (e) => { if (ld && e.pointerId === ld.id) { e.stopPropagation(); st._lyDrag = false; if (ld.before) lyrRestore(cv, ld.q, ld.before); ld = null; } }, true); } }
    { const kb = wrap.querySelector(".tfKey"), kn = cv && cv.key && cv.key.name ? String(cv.key.name).replace(/\s+/g, "") : "";
      if (kb && kn) { kb.hidden = false; kb.addEventListener("pointerdown", (e) => e.stopPropagation()); kb.textContent = kn;   /* (11/23) 좁은 위 줄에서 키 이름이 잘리지 않게 🎼 뺌 */ kb.onclick = (e) => { e.stopPropagation(); const t = document.createElement("div"); t.className = "tfKeyTip"; t.textContent = `이 곡의 키 ${cv.key.name} · 악보·원곡이 없는 음은 이 키의 음 중 가장 가까운 음으로 맞춰요 · 바꾸려면 곡 화면 ‘정음 기준’에서`; wrap.appendChild(t); setTimeout(() => t.remove(), 4200); }; } }
    skipB.addEventListener("pointerdown", (e) => e.stopPropagation());
    skipB.onclick = () => { if (st.gapNext != null) { st.panAt = 0; st.slide = { at: performance.now() }; try { seek(Math.max(0, st.gapNext - 1), typeof o.paused === "function" ? o.paused() : true); } catch {} } };
    const isPaused = () => (typeof o.paused === "function" ? o.paused() : true); st.isPaused = isPaused; const smT = mkSmooth(isPaused); st.onAddRange = typeof o.onAdd === "function" ? (a, b) => { if (!st.lyrEd) o.onAdd(a, b); } : null; st.buMode = typeof o.onTime === "function" && typeof o.onFix === "function";   // (11/06 22:54) 기본 모드도 음표 손잡이·잡고 끌기·꾹 미세(고급과 같은 손짓)
    // 가운데 표시: 멈추면 ❚❚가 살짝 튀어나와 머묾, 재생하면 ▶가 잠깐 떴다가 사라짐(10/30 14:27 사용자)
    const showMid = (kind) => { mid.textContent = kind === "pause" ? (stu ? "▶" : "❚❚") : kind === "back" ? "⏪" + DT_JUMP : kind === "fwd" ? DT_JUMP + "⏩" : "▶"; mid.className = "tfMid " + (kind === "pause" ? "stay" : "flash"); void mid.offsetWidth; mid.classList.add("go"); st._midAt = performance.now(); };
    st.voice = typeof o.voice === "function" ? o.voice : null;
    st.onTime = typeof o.onTime === "function" ? o.onTime : null;
    // (11/04 17:41 사용자) 기본 = '기본 보정 모드'. '고급 보정 모드'는 원장·원장이 열어 준 강사에게만 버튼이 보이고, 눌러야 켜짐(adv.js)
    st.onAdv = typeof o.onAdv === "function" && G.TuneAdv ? o.onAdv : null; st.advGet = o.advGet; st.engGet = typeof o.engGet === "function" ? o.engGet : null; st.engSet = o.engSet; st.engPlay = o.engPlay; st.title = o.title; st.advOn = false; if (st.fixMode === "a") st.fixMode = "p";
    st.ghostOn = typeof o.onFix === "function";   // 회색 막대는 고칠 수 있는 화면(선생님)에서만
    const fbTch = !!(o && (o.teacher || typeof o.onNote === "function"));   // (12/11 사용자) 수강생은 피드백 늘 켜진 채로 시작 · 강사는 직전 설정 기억
    st.fbLab = () => (st.noteShow ? "💬 피드백 켬" : "💬 피드백 끔");   /* (12/11 사용자) 지금 상태를 글자로: 켬 = 피드백 보임 */ st.fbSave = () => { if (fbTch) { try { localStorage.setItem("tune_adv_notes", st.noteShow ? "1" : "0"); } catch {} } };
    try { st.noteShow = fbTch ? localStorage.getItem("tune_adv_notes") !== "0" : true; } catch { st.noteShow = true; }   // (11/14 22:22 사용자) 일반·고급 피드백 체크 하나로 연동(저장됨) · 보정본에서 [💬 주석]으로 켜 둔 동안은 계속 보임(이 화면을 닫을 때까지)
    st.o = o; st.mMode = false; st.msel = null;   // (11/03 13:08) 타이밍·길이 고치기(선생님 메이크업 화면만)
    const popP = { host: null, cvEl, st, o, popEls: new Map(), pause: () => pauseNow(), edit: (nn) => { lastView = view; o.onNote(nn); } };
    const popSync = () => { popP.host = wrap.querySelector(".tfCvBox"); popSyncF(popP); };
    st.playSeg = (t0, t1) => { st.panAt = 0; try { seek(Math.max(0, t0 - 0.05), true); } catch {} if (isPaused()) toggle(); st.stopAt = t1 + 0.05; };   // (11/03 10:50 사용자) 멜로다인처럼 그 음 구간만 듣기
    const toggle = () => { st.stopAt = 0; const was = isPaused(); try { o.play && o.play(); } catch {} showMid(was ? "play" : "pause"); if (was) { st.panAt = 0; st.waitAt = performance.now(); } else st.waitAt = 0; };   // (11/02 20:31) 눌렀는데 아직 안 나오면 '불러오는 중' 표시
    const pauseNow = () => { if (!isPaused()) { try { o.play && o.play(); } catch {} } showMid("pause"); };
    st.snapNote = () => snapNote();   // 고치기 창 🧲 단추
    const snapNote = () => {   // 부른 음(가운데값)에 가장 가까운 음계 음으로 정음을 맞추고, 그 음 흐름을 평평하게(멜로다인 두 번 클릭처럼)
      const b = st.sel; if (!b || !st.snapSel) return; const sung = (cv.pts || []).filter(p => p[0] >= b.t0 && p[0] <= b.t1 && p[1] != null).map(p => p[1]).sort((x, y) => x - y);
      if (sung.length < 3) { undo("부른 음이 너무 짧아 맞출 수 없어요"); return; }
      const med = sung[sung.length >> 1] / 100, sc = cv.scale, c = [Math.floor(med) - 1, Math.floor(med), Math.ceil(med), Math.ceil(med) + 1].filter(x => !sc || sc.includes(((x % 12) + 12) % 12));
      const mm = (c.length ? c : [Math.round(med)]).sort((x, y) => Math.abs(x - med) - Math.abs(y - med))[0];
      const was = st.snapSel(mm); try { if (G.TuneAdv && G.TuneAdv.flatNote) { G.TuneAdv.flatNote(st, cv, b); if (st.advRepaint) st.advRepaint(); } } catch {}   // 아래 '흐름' 칸도 0%로 다시 그림
      undo(`${noteName(mm)}에 맞추고 흐름을 평평하게 했어요`, () => { try { if (st.snapSel) st.snapSel(was); G.TuneAdv.undoLast(st, cv); } catch {} }); };
    const showUv = (k) => { try { undo(`이 자리 = ${({ s: "치찰음(ㅅ·ㅊ)", b: "호흡", n: "아님(보통 소리)" })[k] || k} · 한 번 더 톡 = 다음 이름`, () => { try { G.TuneAdv.undoLast(st, cv); } catch {} }); } catch {} };
    let lastTap = 0;
    if (isPaused()) setTimeout(() => { if (isPaused() && !st.waitAt) showMid("pause"); }, 430);   // (12/11 코덱스 P2) 0.43초 안에 재생했으면 안 띄움
    if (stu && mid.tagName === "BUTTON") { mid.addEventListener("pointerdown", (e) => e.stopPropagation()); mid.onclick = (e) => { e.stopPropagation(); toggle(); }; }   // (12/11 코덱스 P1) 가운데 ▶ = 진짜 버튼(키보드·화면 낭독기로도 재생·멈춤)   // 처음 열었을 때 멈춰 있으면 ❚❚ 대기
    const resetZoom = () => { st.xz = 1; st.yz = 1; st.yc = null; st.ycT = null; st.yo = 0; st.panAt = 0; };
    const endT = () => { const p = cv && cv.pts; return p && p.length ? +p[p.length - 1][0] || 0 : 1e9; };
    // (12/11 사용자 그림 '처음 톡 글씨 빼고 파형 좌우에 처음·끝 아이콘만' · '강사·수강생·공유받은 화면 동일하게') ⏮ = 파형 왼쪽 · ⏭ = 파형 오른쪽
    const ovEnds = (fb) => { const ovB = wrap.querySelector(".tfOvB"); if (!fb || !ovB) return false; if (fb.classList.contains("inOv")) return true;
      fb.classList.remove("tfFirstF"); fb.classList.add("tfFirst", "inOv"); fb.textContent = "⏮"; fb.setAttribute("aria-label", "처음으로"); fb.addEventListener("pointerdown", (e) => e.stopPropagation()); ovB.insertBefore(fb, ovB.firstChild);
      const eb = document.createElement("button"); eb.type = "button"; eb.className = "tfFirst inOv tfLastB"; eb.textContent = "⏭"; eb.setAttribute("aria-label", "끝으로"); eb.addEventListener("pointerdown", (e) => e.stopPropagation());
      eb.onclick = () => { st.panAt = 0; st.stopAt = 0; st.pvJ = 0; try { seek(Math.max(0, endT() - 0.05), true); } catch {} }; ovB.appendChild(eb);
      const nv = wrap.querySelector(".tfNav"); if (nv && !nv.children.length) nv.remove(); return true; };
    // (11/13 18:57 사용자) 1분이 넘는 곡: 맨 위에 가는 전체 타임라인 — 톡·끌기 = 그 자리로 이동 · 지금 보이는 구간(옅은 칸)과 재생 위치(점)
    if (endT() > 0 && endT() < 1e8) {   /* (12/11 사용자 '모든 길이 곡에 파형 막대') 예전: 1분 넘는 곡만(11/13) */ const cb0 = wrap.querySelector(".tfCvBox"); if (cb0) {
      // (11/18 17:15 사용자 시안 B) 곡 전체 소리 모양(파형) 30px + 지나온 부분 주황 + 지금 보이는 구간 파란 칸 + 재생 세로줄 + 양옆 시간
      const ov = document.createElement("div"); ov.className = "tfOv tfOvB"; ov.setAttribute("aria-label", "전체 타임라인 — 눌러서 이동"); ov.innerHTML = `<b class="tfOvT">0:00</b><canvas class="tfOvC"></canvas><b class="tfOvT tfOvE"></b>`; cb0.appendChild(ov);
      const oc = ov.querySelector(".tfOvC"), oT = ov.querySelector(".tfOvT"), D = endT(), mmss = (x) => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, "0")}`; ov.querySelector(".tfOvE").textContent = mmss(D); cb0.classList.add("hasOv"); { const tT = wrap.querySelector(".tfTop .tfTime"); if (tT) tT.style.display = "none"; }   /* (11/18 23:43 사용자) 시각은 타임라인에만 */   // 그래프는 타임라인 아래부터(가리지 않게)
      const go = (e) => { const r = oc.getBoundingClientRect(), f = Math.min(1, Math.max(0, (e.clientX - r.left) / Math.max(1, r.width))); st.panAt = 0; st.stopAt = 0; st.pvJ = 0; try { seek(f * D, isPaused()); } catch {} };
      ov.addEventListener("pointerdown", (e) => { e.stopPropagation(); e.preventDefault(); try { ov.setPointerCapture(e.pointerId); } catch {} ov._dn = true; go(e); });
      ov.addEventListener("pointermove", (e) => { if (ov._dn) { e.stopPropagation(); go(e); } });
      const up = (e) => { ov._dn = false; e.stopPropagation(); }; ov.addEventListener("pointerup", up); ov.addEventListener("pointercancel", up);
      let colA = null, colW = 0, last = "";
      const cols = (n) => {   // 칸마다 소리 크기(0~1) — 서버 크기 정보 → 폰 보컬 → 음 높이 있는 곳
        const EV = envCv(cv) || (typeof st.vbuf === "function" ? envOf(st.vbuf()) : null), a = new Float32Array(n);
        if (EV && EV.e && EV.e.length) { for (let c = 0; c < n; c++) { const i0 = Math.floor(c * D / n / EV.hop), i1 = Math.max(i0 + 1, Math.floor((c + 1) * D / n / EV.hop)); let m = 0; for (let i = i0; i < i1 && i < EV.e.length; i++) if (EV.e[i] > m) m = EV.e[i]; a[c] = m; } a._ok = true; }
        else for (const p of cv.pts || []) { if (p[1] == null) continue; const c = Math.min(n - 1, Math.floor(p[0] / D * n)); a[c] = 0.6; }
        let mx = 0; for (const v of a) mx = Math.max(mx, v); if (mx > 0) for (let c = 0; c < n; c++) a[c] /= mx; return a; };
      const paintOv = (t, mp) => { const r = oc.getBoundingClientRect(), dpr = Math.min(2, G.devicePixelRatio || 1), W = Math.max(10, Math.round(r.width)), Hh = Math.max(10, Math.round(r.height));
        if (oc.width !== W * dpr || oc.height !== Hh * dpr) { oc.width = W * dpr; oc.height = Hh * dpr; colA = null; }
        const n = Math.max(20, Math.floor(W / 3)); if (!colA || colW !== n || (!colA._ok && typeof st.vbuf === "function" && st.vbuf())) { colA = cols(n); colW = n; }
        const g = oc.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, Hh); const cw = W / n, xp = Math.min(1, t / D) * W;
        for (let c = 0; c < n; c++) { const h = Math.max(2, colA[c] * (Hh - 4)), x = c * cw; g.fillStyle = x + cw / 2 < xp ? "rgba(255,154,61,.9)" : "rgba(255,255,255,.26)"; g.fillRect(x + 0.5, (Hh - h) / 2, Math.max(1, cw - 1), h); }
        if (mp && mp.W8) { const a0 = Math.max(0, mp.t0) / D * W, a1 = Math.min(W, (mp.t0 + mp.W8) / D * W); g.strokeStyle = "rgba(156,195,255,.95)"; g.lineWidth = 1.5; g.strokeRect(a0 + 0.75, 0.75, Math.max(3, a1 - a0 - 1.5), Hh - 1.5); }
        g.fillStyle = "#ff9a3d"; g.fillRect(Math.round(xp) - 1.5, 0, 3, Hh); oT.textContent = mmss(t); };
      const tick = () => { if (!wrap.isConnected) return; try { const mp = st.map, t = +getT() || 0, k = Math.round(t * 20) + "|" + (mp ? Math.round(mp.t0 * 20) + "|" + Math.round(mp.W8 * 20) : "") + "|" + Math.round(oc.getBoundingClientRect().width); if (k !== last) { last = k; paintOv(t, mp); } } catch {} requestAnimationFrame(tick); };
      requestAnimationFrame(tick); } }
    wrap.querySelectorAll("[data-j]").forEach(b => b.onclick = () => {   // 처음 / -5초 / +5초(10/30 14:49 사용자) — 재생 중이면 계속, 멈춰 있으면 멈춘 채
      const j = +b.dataset.j, now = +getT() || 0, t = j === 0 ? 0 : Math.max(0, Math.min(endT(), now + j));
      st.panAt = 0; st.stopAt = 0; st.pvJ = 0; try { seek(t, isPaused()); } catch {} });   // (11/12 21:00 사용자) 고친 곳 들어보기 뒤 -5초로 들어도 그 자리에서 멈추던 것 — 옮기면 멈춤 자리 지움
    wrap.querySelectorAll("[data-m]").forEach(b => b.onclick = () => { try { const cur = o.mode ? o.mode() : "p", want = b.dataset.m === cur ? (cur === "o" ? "p" : "o") : b.dataset.m; o.setMode(want); } catch {} });   // (11/02 19:30) 켜진 쪽을 눌러도 바뀜(진짜 스위치)
    // (12/14 사용자 '보정 후 버튼을 꾸욱 1초 누르면 보정 전 라인이 안 보이게 · 반대도 마찬가지') 글자 버튼 1초 = 그쪽 소리 + 그쪽 선만(이 기기에 기억) · 그 상태에서 다시 1초 = 두 선 · 짧게 톡 = 지금처럼 전/후 바꾸기
    { const ab = wrap.querySelector(".tfAb"); if (ab) {
      const paint = () => ab.classList.toggle("solo", !!st.solo); if (!o.shareLay) try { st.solo = localStorage.getItem("tune_solo") === "1"; } catch {} paint();
      let h = null, eat = 0; const stop = () => { if (h) { clearTimeout(h.tm); h = null; } ab.classList.remove("hold"); ab.querySelectorAll(".hold").forEach(x => x.classList.remove("hold")); };
      const say = (t) => { const cb = wrap.querySelector(".tfCvBox"); if (!cb) return; cb.querySelectorAll(".tfUTip").forEach(x => x.remove()); const el = document.createElement("div"); el.className = "tfFixTip tfUTip"; el.textContent = t; cb.appendChild(el); setTimeout(() => el.remove(), 1700); };
      ab.addEventListener("pointerdown", (e) => { stop(); eat = 0; const hb = e.target.closest && e.target.closest("[data-m]"); if (!hb) return; const side = hb.dataset.m; ab.classList.add("hold"); hb.classList.add("hold");
        h = { x: e.clientX, y: e.clientY, id: e.pointerId, tm: setTimeout(() => { stop(); eat = 1; const cur = o.mode ? o.mode() : "p"; st.solo = !(st.solo && cur === side); if (cur !== side) { try { o.setMode(side); } catch {} } if (!o.shareLay) try { localStorage.setItem("tune_solo", st.solo ? "1" : "0"); } catch {} paint(); try { navigator.vibrate && navigator.vibrate(30); } catch {} say(st.solo ? (side === "p" ? "보정 후 선만 보여요 · 다시 1초 누르면 둘 다" : "보정 전 선만 보여요 · 다시 1초 누르면 둘 다") : "두 선 모두 보여요"); }, 1000) }; });
      ab.addEventListener("pointermove", (e) => { if (h && e.pointerId === h.id && Math.hypot(e.clientX - h.x, e.clientY - h.y) > 14) stop(); });
      for (const k of ["pointerup", "pointercancel", "pointerleave"]) ab.addEventListener(k, stop);
      ab.addEventListener("click", (e) => { if (eat) { eat = 0; e.stopPropagation(); e.preventDefault(); } }, true);   // 길게 누른 뒤 손을 뗄 때 전/후가 바뀌지 않게
      ab.addEventListener("contextmenu", (e) => e.preventDefault()); } }
    const nChip = wrap.querySelector(".tfNoteChip");
    if (st.onAdv) {   // 위 줄: [🎛 고급 보정] → 켜면 [🎛 곡 전체][기본으로]
      try { G.TuneAdv.preview(cv, G.TuneAdv.state(st).ne); } catch {}
      const xb = wrap.querySelector(".tfTop .tfX:not(.tfXp)") || wrap.querySelector(".tfTop .tfX"), mk = (cls, txt) => { const b = document.createElement("button"); b.type = "button"; b.className = "tfAdvG " + cls; b.textContent = txt; b.addEventListener("pointerdown", (e) => e.stopPropagation()); xb.parentNode.insertBefore(b, xb); return b; };
      // (11/05 사용자 '추천모드로 진행') [👂 확인 | 🎛 보정] 두 칸 토글 · 보정 모드에서만 일괄 보정·치찰음/호흡 · 원음/보정본 스위치는 두 모드 모두 그대로 · 모드를 바꿔도 재생 위치·확대·선택은 그대로
      const advRow = document.createElement("div"); advRow.className = "tfAdvRow"; advRow.addEventListener("pointerdown", (e) => e.stopPropagation());
      const seg = document.createElement("span"); seg.className = "tfModeSeg"; seg.setAttribute("role", "group"); seg.setAttribute("aria-label", "고급 보정");
      seg.innerHTML = `<button type="button" data-md2="1" class="tfAdvOne" aria-label="고급 보정 켜기·끄기" hidden style="display:none">🎛 고급</button><button type="button" class="tfAdvOne tfVTop" data-vtop aria-label="고치기 창 V3·V4 바꾸기" hidden style="display:none"></button>`;   /* (11/18 18:02 사용자) V3·V4는 보정 설정 안으로 */ seg.style.display = "none";   /* (11/18 16:30 사용자 '기본 보정은 없애고 V3·V4로만') 늘 고급 · 위 버튼 = V3/V4 바꾸기 */ /* (11/06 22:49 사용자) [확인|보정] 두 칸 → [🎛 고급] 한 개(누르면 켜짐·다시 누르면 기본) */ seg.addEventListener("pointerdown", (e) => e.stopPropagation()); xb.parentNode.insertBefore(seg, xb);   /* (11/18 16:20 사용자) 고급 버튼은 다시 위 줄로 */   /* (11/09 사용자) 고급 버튼은 아래쪽 줄로(세로) · 가로 화면은 위 줄 그대로(placeAdv) */   /* (11/07 09:43 사용자) 세로 고급: 위 줄 [고급] … [닫기] · 아래 줄 [일괄 보정][펜][박자] · 시간·배율 글자 없앰 */
      const gl = mk("advGlB", "🎛 보정 설정"), pen = mk("advPenB", "✏️ 펜"), bt = mk("advBeatB", "🥁 박자"); xb.parentNode.insertBefore(gl, xb); pen.remove(); bt.remove();   /* (11/18 16:30 사용자) 보정 설정도 위 줄로 */   // (11/18 16:20 사용자) 펜·박자 버튼 없앰   // (11/10 19:03 사용자) 일괄 보정·펜도 위 → 아래 줄로   // (11/09 사용자) 박자 버튼 → 아래 줄 '박자 맞춤' 스위치(기본 꺼짐)
      st.placeAdv = () => { const botEl = wrap.querySelector(".tfBot"); if (!botEl || !gl.parentNode) return; if (box.classList.contains("port")) { if (advRow.parentNode !== botEl) botEl.appendChild(advRow); } else if (advRow.nextSibling !== xb || advRow.parentNode !== xb.parentNode) xb.parentNode.insertBefore(advRow, xb); }; st.placeAdv();   // 가로(그리드 레이아웃)에선 아래 줄이 칸을 늘려 그래프를 누르므로 위 줄
      const nbB = typeof o.notes === "function" ? mk("advNoteB", "💬 피드백") : null;
      Object.defineProperty(st, "advNotes", { get: () => st.noteShow, set: (v) => { st.noteShow = !!v; }, configurable: true }); st.nbB = nbB;   // (11/14 22:22 사용자) 일반 보정도 이 버튼(같은 자리·같은 체크값)
      if (nbB) { nbB.textContent = st.fbLab(); nbB.classList.add("fbTxt"); nbB.onclick = () => { st.advNotes = !st.advNotes; st.fbSave(); if (!st.advNotes) st.popPin = null; paintAdv(); }; }   // (12/11 사용자) 체크 상자 없이 '피드백 끄기/켜기' 글자로
      bt.onclick = () => { if (!(cv.beats && cv.beats.t && cv.beats.t.length)) { undo("이 곡은 아직 박자 정보가 없어요 · 완성본을 다시 만들면 생겨요(반주가 있는 곡)", null, 4500, "확인"); return; }
        st.beatOn = !st.beatOn; if (st.beatOn) undo(`박자 맞춤 켜짐 · ${Math.round(cv.beats.bpm)}BPM · 음을 끌어 옮기면 시작이 가까운 박에 붙어요${cv.beats.conf < 0.3 ? " · 박 찾기가 불확실한 곡이에요" : ""}`, null, 4500, "확인"); paintAdv(); };   // (11/06) 박자 격자·맞춤
      pen.setAttribute("aria-pressed", "false");
      const paintAdv = () => { gl.hidden = !st.advOn; pen.hidden = true; bt.hidden = true; st.beatOn = false; st.penTool = false;   /* (11/18 16:20 사용자) 펜·박자 기능·버튼 없앰 */ if (nbB) { nbB.hidden = !((o.notes() || []).length) || !(st.advOn || st._chipOn); nbB.classList.toggle("on", !!st.advNotes); nbB.setAttribute("aria-pressed", st.advNotes ? "true" : "false"); if (nbB.textContent !== st.fbLab()) nbB.textContent = st.fbLab(); } bt.classList.toggle("on", !!st.beatOn); bt.setAttribute("aria-pressed", st.beatOn ? "true" : "false"); if (!st.advOn) st.penTool = false; pen.classList.toggle("on", !!st.penTool); pen.setAttribute("aria-pressed", st.penTool ? "true" : "false"); pen.textContent = st.penTool ? "✏️ 그리는 중 · 끝" : "✏️ 펜"; wrap.classList.toggle("advOn", st.advOn);
        seg.querySelectorAll("[data-md2]").forEach(x => { const on_ = !!st.advOn; x.classList.toggle("on", on_); x.setAttribute("aria-pressed", on_ ? "true" : "false"); x.textContent = "🎛 고급"; /* (11/10 19:42 사용자 고) 켜짐 글자 대신 밝게 빛남 */ }); };
      st.dock = () => { if (!st.advOn || typeof st.onTime !== "function" || !st.onAdv || !G.TuneAdv || wrap.querySelector(".tfFix")) return;   // (11/05 사용자) 보정 모드 = 늘 떠 있는 고치기 창(음을 안 골랐으면 안내만)
        return;   // (12/11 사용자 '음표를 누르면… 안내 막대는 튜토리얼에 있어도 되니 늘 자리를 차지할 필요 없음 · 상하 다이어트') 안내만 있는 빈 창은 안 띄움 — 그 자리만큼 그래프가 큼(문구는 튜토리얼 팁으로)
      };
      const advGuide = (force) => {   // (11/06 16:36 사용자) 보정 모드 처음 들어오면 손짓 안내 한 번(⋯ 곡 메뉴에서 다시 보기)
        try { if (!force && localStorage.getItem("tune_adv_guide_v1") === "1") return; } catch {}
        wrap.querySelectorAll(".tfGuide").forEach(x => x.remove()); const gd = document.createElement("div"); gd.className = "tfRot tfGuide"; gd.setAttribute("role", "dialog"); gd.setAttribute("aria-label", "보정 모드 손짓");
        gd.innerHTML = `<div class="rpBox gdBox"><b style="font-size:16px">🎛 보정 모드 손짓</b><ol class="gdL"><li><span>초록 음 톡</span><em>음 고르기</em></li><li><span>↕ 잡자마자 위아래</span><em>반음씩</em></li><li><span>꾹 0.5초(진동) → 위아래</span><em>미세 조절</em></li><li><span>양 끝 ‹ › 꾹 0.5초 → 좌우</span><em>앞·뒤 길이</em></li><li><span>두 손가락</span><em>확대 · 이동</em></li></ol><p class="gdS">고른 음 옆에도 안내가 떠요 · 두 번씩 써 보면 사라져요</p><button type="button" class="rpOk">알겠어요</button></div>`;
        const gone = () => { try { localStorage.setItem("tune_adv_guide_v1", "1"); } catch {} gd.classList.add("out"); setTimeout(() => gd.remove(), 300); };
        const ly = G.Brand && G.Brand.layer ? G.Brand.layer(gone) : { close: gone };   // 뒤로 가기 = 이 안내만 닫기
        gd.addEventListener("pointerdown", (e) => e.stopPropagation()); gd.addEventListener("click", (e) => { if (e.target === gd || e.target.closest(".rpOk")) ly.close(); }); wrap.appendChild(gd); };
      st.advGuide = () => { learnReset(); advGuide(true); };
      const landTip = () => { try { if (localStorage.getItem("tune_adv_default") === "1" || localStorage.getItem("tune_adv_pop_seen") === "1") return; } catch {}   // (11/09 사용자) 가로 안내는 없앰 · 고급을 처음 눌렀을 때 한 번만 '다음부터 고급으로 시작' 체크 팝업
        wrap.querySelectorAll(".tfLandTip").forEach(x => x.remove()); const rp = document.createElement("div"); rp.className = "tfRot tfLandTip"; rp.setAttribute("role", "dialog");
        rp.innerHTML = `<div class="rpBox"><p style="font-size:16px;color:#f1f1f1;line-height:1.5;word-break:keep-all;font-weight:800">고급 모드를 켰어요</p><label class="rpNo" style="margin-top:6px"><input type="checkbox" class="rpAdvCk"> 다음부터 고급 모드로 바로 시작</label><button type="button" class="rpOk">확인</button></div>`;
        const shut = () => { if (!rp.isConnected) return; try { localStorage.setItem("tune_adv_pop_seen", "1"); if (rp.querySelector(".rpAdvCk").checked) localStorage.setItem("tune_adv_default", "1"); } catch {} rp.classList.add("out"); setTimeout(() => rp.remove(), 300); };
        rp.addEventListener("pointerdown", (e) => { e.stopPropagation(); }); rp.addEventListener("click", (e) => { if (e.target === rp || e.target.closest(".rpOk")) shut(); }); wrap.appendChild(rp); };
      st.advSet = (v) => { st.advOn = v; paintAdv(); };   // 안내 없이 바꿈(화음 고치기를 켜고 끌 때)
      seg.querySelectorAll("[data-md2]").forEach(x => x.onclick = () => { if (st.backE) { st._bkNoAdv = true; st.setBack(false); st._bkNoAdv = false; } const v = !st.advOn; st.advOn = v; if (st.fixMode === "a") st.fixMode = "p";
        if (!v) { try { if (localStorage.getItem("tune_adv_default") === "1") undo("다음에도 고급으로 시작해요", () => { try { localStorage.removeItem("tune_adv_default"); } catch {} }, 5000, "기본으로 시작"); } catch {} }
        // (11/06 15:32 사용자) 음을 고른 채 확인↔보정을 바꾸면 그 음의 고치기 창이 새 모드로 바로 열림(다른 음을 눌렀다 다시 누를 필요 없이)
        const keep = st.sel && st._selBar && typeof o.onFix === "function" && wrap.querySelector(".tfFix:not(.tfDock):not(.tfMulti)") ? st._selBar : null;
        paintAdv(); if (sheetClose && (keep || wrap.querySelector(".tfMulti"))) { try { sheetClose(); } catch {} } wrap.querySelectorAll(".tfFix").forEach(y => y.remove());
        if (keep) { try { fixSheet(wrap, cv, keep, o.onFix, getT, st); } catch (e) { console.warn("고치기 창", e); } if (v) { landTip(); if (!wrap.querySelector(".tfLandTip")) advGuide(); } } else if (v) { landTip(); if (!wrap.querySelector(".tfLandTip")) advGuide(); st.dock && st.dock(); } });
      try { localStorage.setItem("tune_adv_default", "1"); localStorage.setItem("tune_adv_pop_seen", "1"); } catch {}   // (11/18 16:30 사용자) 기본 보정 없앰 → 열면 늘 고급(V3·V4)
      { const vb = seg.querySelector("[data-vtop]"), paintV = () => { const on4 = v4On(); vb.textContent = on4 ? "🎛 V4" : "🎛 V3"; vb.classList.add("on"); vb.setAttribute("aria-pressed", "true"); };
        paintV(); vb.onclick = () => { v4Set(!v4On()); paintV(); const keep = st.sel && st._selBar && wrap.querySelector(".tfFix:not(.tfDock):not(.tfMulti)") ? st._selBar : null;
          if (keep) { try { fixSheet(wrap, cv, keep, o.onFix, getT, st); } catch (e) { console.warn("고치기 창", e); } }
          undo(v4On() ? "V4 팝업으로 고쳐요" : "V3(예전 창)으로 고쳐요", null, 2500, "확인"); }; st.paintVTop = paintV; }
      st.fixVGet = () => v4On(); st.fixVSet = (on) => { if (on === v4On()) return; const vb_ = seg.querySelector("[data-vtop]"); if (vb_) vb_.click(); };
      try { if (localStorage.getItem("tune_adv_default") === "1") setTimeout(() => { if (wrap.isConnected && !st.advOn) { const b0 = seg.querySelector("[data-md2]"); if (b0) b0.click(); } }, 80); } catch {}   // (11/09 사용자) 기본 모드 = 고급
      pen.onclick = () => { st.penTool = !st.penTool; st.penPts = null; if (st.penTool) { pauseNow(); undo("음정선 위에 그리면 그 구간 음높이가 그린 대로 · 그린 선을 톡 = 지우기", null, 4500, "확인"); } paintAdv(); };   // (11/06) 펜으로 그리기
      gl.onclick = () => { if (st.backV || (st.backE && !st.onAdv)) st.setBack(false); try { if (st.backE) G.TuneAdv.globalSheet(wrap.querySelector(".tfBox") || wrap, st, cv); /* 화음을 고치는 중 = 화음 전체 값 */ else if (typeof st.songMenu === "function") st.songMenu(); else G.TuneAdv.globalSheet(wrap.querySelector(".tfBox") || wrap, st, cv); } catch (e) { console.warn("고급 보정", e); } };   // (11/24) 보정 설정 = 곡 메뉴와 한 창
      paintAdv(); }
    const editGo = typeof o.onFix !== "function" && typeof o.onEdit === "function" ? () => { const t = +getT() || 0; close(); try { o.onEdit(t); } catch (e) { console.warn("편집", e); } } : null;
    if (editGo) {   // (11/05 00:14 사용자 '고급 버튼이 어디 있냐') 고치기 기능이 없는 전체화면(레슨 '오늘의 베스트')에서 → 음표 고치기 화면으로
      const xb = wrap.querySelector(".tfTop .tfX:not(.tfXp)") || wrap.querySelector(".tfTop .tfX"), b = document.createElement("button");
      b.type = "button"; b.className = "tfAdvG tfEditB"; b.textContent = "✏️ 보컬 그래프"; b.addEventListener("pointerdown", (e) => e.stopPropagation()); b.onclick = editGo;
      if (xb && xb.parentNode) xb.parentNode.insertBefore(b, xb); }
    if (hist) {   // ↶ ↷ (톡 = 한 단계, 길게 = 작업 기록 창)
      const xb = wrap.querySelector(".tfTop .tfX:not(.tfXp)") || wrap.querySelector(".tfTop .tfX"), ur = document.createElement("span"); ur.className = "tfUR"; ur.setAttribute("role", "group"); ur.setAttribute("aria-label", "되돌리기·다시하기");
      ur.innerHTML = `<button type="button" data-ur="-1" aria-label="되돌리기">↶</button><button type="button" data-ur="1" aria-label="다시하기">↷</button>`; ur.addEventListener("pointerdown", (e) => e.stopPropagation());
      const ub = ur.querySelector('[data-ur="-1"]'), rb = ur.querySelector('[data-ur="1"]'), abw = wrap.querySelector(".tfAbW");
      // (11/07 09:16 사용자) '고친 곳 미리듣기 (근사) ⓘ' 안내 팝업 대신 → 고치고 나면 바로 들어 보는 버튼: 마지막으로 고친 곳 1.5초 앞부터 보정본으로, 그 음 끝 1초 뒤 멈춤
      hist.selGet = () => (st.sel && Number.isFinite(st.sel.t0) ? [st.sel.t0, st.sel.t1 ?? st.sel.t0] : null);
      const PV_PRE = 1.5, PV_POST = 1, PV_SHOW = 6000;
      st.advBadge = () => { const L = hist.last, n = hist.ptr, host = wrap.querySelector(".tfCvBox"); let el = wrap.querySelector(".tfAdvPv");
        if (!L || n < 1 || !host) { if (el) el.remove(); return; }
        if (!el) { el = document.createElement("button"); el.type = "button"; el.className = "tfAdvPv"; el.setAttribute("aria-live", "polite"); el.addEventListener("pointerdown", (e) => e.stopPropagation()); host.appendChild(el); el.onclick = () => st.pvJump(); }
        const on = !!st.pvJ && !isPaused(), wt = st.pvWait != null;
        el.classList.toggle("play", on); el.classList.toggle("wait", wt);
        el._ph = 0; el.innerHTML = wt ? `<span class="ic">⏳</span>고친 소리 만드는 중<small>되면 바로 재생</small>` : on ? `<span class="ic">❚❚</span>고친 곳 듣는 중` : `<span class="ic">▶</span>방금 고친 곳 듣기<small>${PV_PRE}초 전부터</small>`;
        if (L.at !== el._at) { el._at = L.at; el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop"); clearTimeout(st.pvHideT); st.pvHideT = setTimeout(() => { try { st.advBadge(); } catch {} }, PV_SHOW + 50); }
        el.classList.toggle("gone", !on && !wt && performance.now() - L.at > PV_SHOW); };   // (11/09 00:40 사용자 '거의 계속 떠 있음') 고친 뒤 6초만 보이고 사라짐 · 다시 고치면 또 나옴
      // (12/03 사용자 '마지막 음의 끝까지는 들려주고 멈추게') 멈출 자리(고친 음 끝 1초 뒤)가 음 한가운데면 그 음이 끝날 때까지 — 음 막대 끝, 막대가 없으면 소리 높이가 이어지는 동안(최대 4초 더)
      const pvEnd = (t) => { const B = (st.tbars || []).find(b => b.t0 <= t + 1e-3 && b.t1 > t); if (B) return Math.min(B.t1, t + 4) + 0.12;
        const P = cv.pts || []; let i = P.findIndex(q => q[0] >= t - 0.02); if (i < 0 || P[i][1] == null || Math.abs(P[i][0] - t) > 0.06) return t;
        let e = P[i][0]; for (let j = i + 1; j < P.length; j++) { const q = P[j]; if (q[0] - e > 0.1 || q[1] == null || q[0] > t + 4) break; e = q[0]; } return e + 0.12; };
      // (12/21 사용자 '방금 고친 곳 듣기를 누를 때 바로 재생하지 말고, 소리 반영까지 시간이 걸리는 경우 모래시계') 고친 소리가 아직이면 ⏳ → 다 되는 순간 재생(최대 PV_WAIT)
      //   예전: 바로 틀어서 옛 소리가 나오다 중간에 바뀜 · 다시 누르면 기다리기 취소
      const PV_WAIT = 8000;
      const pvGo = () => { const L = hist.last; if (!L) return;
        st.playSeg(Math.max(0, L.t0 - PV_PRE) + 0.05, pvEnd(L.t1 + PV_POST)); st.pvJ = 1; st.advBadge();
        clearInterval(st.pvJT); st.pvJT = setInterval(() => { if (!wrap.isConnected || isPaused()) { clearInterval(st.pvJT); st.pvJ = 0; try { st.advBadge(); } catch {} } }, 200); };
      st.pvJump = () => { const L = hist.last; if (!L) return;
        if (st.pvWait != null) { clearInterval(st.pvWT); st.pvWait = null; st.advBadge(); return; }   // 기다리는 중 다시 누르면 취소
        if (st.pvJ && !isPaused()) { st.pvJ = 0; st.stopAt = 0; pauseNow(); st.advBadge(); return; }   // 듣는 중 다시 누르면 멈춤
        try { if (typeof o.mode === "function" && typeof o.setMode === "function" && o.mode() !== "p") o.setMode("p"); } catch {}   // 원음이었으면 보정본으로
        const a = Math.max(0, L.t0 - PV_PRE), b = pvEnd(L.t1 + PV_POST);
        const rdy = () => { try { return typeof o.pvReady !== "function" || o.pvReady(a, b) !== false; } catch { return true; } };
        if (rdy()) { pvGo(); return; }
        if (!isPaused()) pauseNow();
        st.pvWait = performance.now(); st.advBadge(); clearInterval(st.pvWT);
        st.pvWT = setInterval(() => { if (!wrap.isConnected || st.pvWait == null) { clearInterval(st.pvWT); st.pvWait = null; return; }
          if (rdy() || performance.now() - st.pvWait > PV_WAIT) { const late = !rdy(); clearInterval(st.pvWT); st.pvWait = null; if (late) { try { o.pvNoWait && o.pvNoWait(); } catch {} } pvGo(); } }, 40); };   // 8초를 다 기다렸으면 재생 쪽에서 또 기다리지 않음
      { const onPv = () => { if (!wrap.isConnected) { document.removeEventListener("advpv", onPv); return; } st.advBadge(); }; document.addEventListener("advpv", onPv); st.advBadge(); }
      if (abw) { const row = document.createElement("span"); row.className = "tfAbRow"; abw.before(row); row.append(ub, abw, rb);
        // (11/18 17:17 사용자 그림) 재생·±5초 버튼 없앰(그래프 톡 = 재생·멈춤) · ⏮ 처음은 ↶ 옆으로 올려 한 줄
        if (typeof o.onFix === "function") { const fb = wrap.querySelector('[data-j="0"]'); if (fb) { fb.classList.add("tfFirst"); const ovB = wrap.querySelector(".tfOvB"); const cvB = wrap.querySelector(".tfCvBox"); if (ovEnds(fb)) {} else if (cvB) { fb.classList.add("tfFirstF"); fb.innerHTML = "<b>⏮ 처음</b><small>톡</small>"; fb.addEventListener("pointerdown", (e) => e.stopPropagation()); cvB.appendChild(fb); } else ub.after(fb); }   /* (12/11 사용자 그림 '강사 화면 처음으로 가기 버튼 — 그래프 왼쪽 위에') */   /* (11/18 17:28 사용자 그림) 처음 = 위 타임라인 왼쪽 */ wrap.querySelectorAll('[data-j="-5"],[data-j="5"],[data-pp]').forEach(x => x.remove()); const nv = wrap.querySelector(".tfNav"); if (nv && !nv.children.length) nv.remove(); } [ub, rb].forEach(x => x.addEventListener("pointerdown", (e) => e.stopPropagation())); }   // (11/05 사용자) 원음|보정본은 붙인 채 폭만 줄이고, 좌 ↶ · 우 ↷
      else { const sg = wrap.querySelector(".tfModeSeg"); if (sg) sg.after(ur); else xb.parentNode.insertBefore(ur, xb); }
      const tip = (t) => { const cb = wrap.querySelector(".tfCvBox"); if (!cb) return; cb.querySelectorAll(".tfUTip").forEach(x => x.remove()); const el = document.createElement("div"); el.className = "tfFixTip tfUTip"; el.textContent = t; cb.appendChild(el); setTimeout(() => el.remove(), 1700); };
      let histEl = null;
      // (11/06 17:03 사용자) 되돌리기·다시하기 = 바뀐 음을 바로 골라 보여 줌(한 음 = 고치기 창, 여러 음 = 여러 음 고르기)
      // (11/16 16:00 사용자 '되돌리기 한 번에 전전 편집 음으로 화면이 감') 폰 미리듣기가 고친 음에 붙여 두는 계산용 값(_cen 등, 밑줄로 시작)까지 비교해서
      //   되돌린 뒤 모든 고친 음이 '바뀐 것'으로 잡혀 가장 앞 음으로 갔음 → 밑줄 값은 빼고 비교
      const histSnap = () => ({ fx: (cv._fixes || []).map(x => JSON.stringify(x, (k, v) => (k && k[0] === "_" ? undefined : v))), te: (cv._tedits || []).map(x => JSON.stringify({ t0: x.t0, t1: x.t1, nt0: x.nt0, nt1: x.nt1 })),
        ne: ((st._adv && st._adv.ne.notes) || (typeof st.advGet === "function" ? ((st.advGet() || {}).notes || []) : [])).map(x => JSON.stringify(x)) });
      const histDiff = (a, b) => { const out = []; for (const k of ["fx", "te", "ne"]) { const A_ = new Set(a[k]), B_ = new Set(b[k]);
        for (const x of [...a[k].filter(v => !B_.has(v)), ...b[k].filter(v => !A_.has(v))]) { try { const o_ = JSON.parse(x); if (Number.isFinite(o_.t0) && Number.isFinite(o_.t1)) out.push([o_.t0, o_.t1]); } catch {} } }
        out.sort((x, y) => x[0] - y[0]); const m_ = []; for (const r of out) { const L_ = m_[m_.length - 1]; if (L_ && r[0] <= L_[1] + 0.02) L_[1] = Math.max(L_[1], r[1]); else m_.push(r.slice()); } return m_; };
      const selectChanged = (rs) => { if (!rs.length) return; const a = rs[0][0], b = rs[rs.length - 1][1], vis = st.map ? st.map.W8 : 6;
        if (!(st.map && a >= st.map.t0 + 0.4 && b <= st.map.t0 + st.map.W8 - 0.4)) { try { seek(Math.max(0, a - Math.min(1, vis * 0.2) + vis * HEAD), true); } catch {} }   // 바뀐 음이 화면 안에 다 들어오게(가장자리에서 잘리면 일부만 골라짐)
        // (11/06 18:02 사용자) 바로 고르기: 저장(인터넷)을 기다리지 않고 다음 그림 두 장(약 0.03초) 뒤 — 막대가 새 음 높이로 다시 그려진 뒤에 고름 · 소리 없이
        const raf = G.requestAnimationFrame ? (f) => G.requestAnimationFrame(f) : (f) => setTimeout(f, 16);
        raf(() => raf(() => { const bars = (st.tbars || []).filter(x => x.t1 > a + 0.005 && x.t0 < b - 0.005); st._quiet = true;
          try { if (rs.length === 1 && bars.length === 1 && typeof o.onFix === "function") { try { fixSheet(wrap, cv, bars[0], o.onFix, getT, st); } catch {} return; }
          // (11/10 08:34 사용자 '길이 조정 후 되돌리기를 눌렀더니 구간 주석 창·구간 선택 창이 뜸') 여러 음·길이가 바뀐 되돌리기는 그 자리로 화면만 옮기고 창은 안 띄움
          } finally { st._quiet = false; } })); };
      const paintHist = () => { if (!histEl) return; const ol = histEl.querySelector("ol"); ol.innerHTML = ""; for (let i = hist.S.length - 1; i >= 0; i--) { const li = document.createElement("li"), b = document.createElement("button"); b.type = "button"; b.dataset.i = i;
          b.className = i === hist.ptr ? "cur" : i > hist.ptr ? "fut" : ""; b.textContent = (i === hist.ptr ? "✓ " : "") + hist.L[i]; li.appendChild(b); ol.appendChild(li); } };
      const lyOn = () => !!(st.lyrEd && !st.mMode && st._lyH); let urK = ""; st.urTick = () => { const k = lyOn() ? "L" + st._lyH.canU() + st._lyH.canR() : ""; if (k !== urK) { urK = k; histUI(); } };
      histUI = () => { const H_ = lyOn() ? st._lyH : hist; ub.disabled = !H_.canU(); rb.disabled = !H_.canR(); paintHist(); try { st.advBadge(); } catch {} };
      const closeHist = () => { if (histEl) { histEl.remove(); histEl = null; } };
      const openHist = () => { if (lyOn()) { tip("가사 고치는 중엔 ↶ ↷ 톡으로 한 칸씩 되돌려요"); return; } closeHist(); histEl = document.createElement("div"); histEl.className = "tfHist"; histEl.setAttribute("role", "dialog"); histEl.setAttribute("aria-label", "작업 기록");
        histEl.innerHTML = `<div class="tfHistBox"><div class="tfHistHd"><b>작업 기록</b><span>누르면 그 시점으로</span><button type="button" class="tfHistX" aria-label="닫기">✕</button></div><ol></ol></div>`;
        histEl.addEventListener("pointerdown", (e) => e.stopPropagation()); (wrap.querySelector(".tfBox") || wrap).appendChild(histEl);
        const ly = G.Brand && G.Brand.layer ? G.Brand.layer(() => { if (histEl) { histEl.remove(); histEl = null; } }) : { close: closeHist };
        histEl.addEventListener("click", (e) => { if (e.target === histEl || e.target.closest(".tfHistX")) { ly.close(); return; } const b = e.target.closest("[data-i]"); if (b) step(+b.dataset.i, true); });
        paintHist(); const cur = histEl.querySelector(".cur"); if (cur) cur.scrollIntoView({ block: "nearest" }); };
      st.tip = tip;
      const step = async (i, note) => { if (st.backV) st.setBack(false);
        if (st._adv && st._adv.tm && G.TuneAdv) { const p_ = hist.ptr; hist.t = 0; hist.top = null; try { G.TuneAdv.flush(st); } catch {} hist.t = 0; hist.top = null; if (!note && hist.ptr !== p_ && i < p_) i = hist.ptr - 1; }   // 0.4초 모으던 디테일 저장을 먼저 한 칸으로 남김(되돌린 뒤 늦게 저장돼 되살아나지 않게)
        if (o.back || st.backE) { try { if (sheetClose) { const p_ = hist.ptr; hist.t = 0; hist.top = null; sheetClose(); hist.t = 0; hist.top = null; if (hist.ptr !== p_ && i < p_) i = hist.ptr - 1; } const bk = (k) => { const h = JSON.parse(hist.S[k]); return JSON.stringify([h.bk || [], h.bt || [], h.bn || null]); }; if (hist.S[i] != null && i !== hist.ptr) st.setBack(bk(i) !== bk(hist.ptr)); } catch (e) { console.warn("화음 되돌리기", e); } }   // 바뀌는 쪽(메인·화음)을 보여 주며 되돌림   // 화음을 보는 중 되돌리기 = 메인으로 돌아와 바뀐 음을 보여 줌
        hist.t = 0; hist.top = null; const p0 = hist.ptr; if (lyOn() && !note) { const d = i < p0 ? -1 : 1; document.getElementById("tuneUndo")?.remove(); if (st._lyDrag) return; const s = st._lyH.go(d); tip(s === null ? "되돌릴 가사 고침이 없어요" : s === false ? "그 사이 가사가 바뀌어 되돌릴 수 없어요" : d < 0 ? `↶ ${s} 취소` : `↷ ${s} 다시`); histUI(); return; }   /* (12/14) 가사 고치는 중 ↶ ↷·Ctrl+Z = 가사 고침만 한 칸씩(음표는 안 바뀜 · 구간을 골라 쓰는 동안은 음표) */ try { if (sheetClose) sheetClose(); } catch {} hist.t = 0; hist.top = null; if (hist.ptr !== p0 && i < p0) i = hist.ptr - 1;   // (11/12 21:00 사용자 '되돌리기가 가끔 두 단계 전으로') 창을 닫으며 저장된 고침은 앞 칸에 합치지 않고 따로 한 칸 → ↶는 그것 하나만 되돌림 if (i > hist.S.length - 1) i = hist.S.length - 1;   // 열린 고치기 창이 있으면 먼저 닫음(대기 중인 저장도 기록에 들어감)
        const from = hist.ptr, snap0 = histSnap(); if (!(await hist.go(i))) return;
        if (st.onAdv && G.TuneAdv) { st._adv = null; try { G.TuneAdv.preview(cv, G.TuneAdv.state(st).ne); } catch {} }
        st.sel = null; tip(i < from ? `↶ ${hist.L[from]} 취소` : `↷ ${hist.L[i]} 다시`);
        try { selectChanged(histDiff(snap0, histSnap())); } catch (e) { console.warn("되돌린 음 고르기", e); } };
      // (11/09 01:47 사용자 고) ↺ 곡 전체 처음으로: 음높이·쪼개기·타이밍·디테일·펜·일괄 보정 값을 모두 지움 = 서버가 처음 인식한 상태. 작업 기록에 한 칸 → ↶ 한 번이면 복구
      st.resetAll = () => { if (typeof o.histEmpty !== "string") return false; const old = wrap.querySelector(".tfCfm.all"); if (old) old.remove();
        const cf = document.createElement("div"); cf.className = "tfCfm all"; cf.setAttribute("role", "dialog");
        const canMk = typeof o.remake === "function";   // (11/11 01:07 사용자 고) 지우기와 완성본 만들기를 따로 고를 수 있게(전엔 지우면 바로 다시 만들기)
        cf.innerHTML = `<div class="tfCfmBox"><b>모든 고침을 지우고 처음 상태로 돌릴까요?</b><p>음높이·쪼개기·타이밍·디테일·펜·보정 설정까지 모두 지우고, 서버가 처음 인식한 상태로 돌아가요. 원래 녹음은 그대로예요. 고침은 ↶로 다시 살릴 수 있어요.${canMk ? " 그래프·완성본 소리는 <b>완성본 새로 만들기</b>를 해야 처음 상태로 바뀌어요(몇 분)." : ""}</p><div class="tfCfmCol">${canMk ? `<button type="button" class="pri" data-cf="2">지우고 완성본도 새로 만들기</button>` : ""}<button type="button" class="${canMk ? "" : "pri"}" data-cf="1">${canMk ? "고침만 지우기" : "처음 상태로"}</button><button type="button" data-cf="0">취소</button></div></div>`;
        cf.addEventListener("pointerdown", (e) => e.stopPropagation());
        const ly = G.Brand && G.Brand.layer ? G.Brand.layer(() => cf.remove()) : { close: () => cf.remove() };
        cf.addEventListener("click", (e) => { if (e.target === cf) ly.close(); });
        cf.querySelectorAll("[data-cf]").forEach(x => x.onclick = async (e) => { e.stopPropagation(); ly.close(); const k = x.dataset.cf; if (k === "0") return; hist.t = 0; hist.top = null; try { G.TuneAdv && G.TuneAdv.flush(st); } catch {} hist.t = 0; hist.top = null;
          let now_ = hist.S[hist.ptr]; try { if (typeof o.histGet === "function") now_ = o.histGet(); } catch {} if (now_ === o.histEmpty) { tip("이미 처음 상태예요"); return; }
          hist.S.length = hist.ptr + 1; hist.L.length = hist.ptr + 1; hist.S.push(o.histEmpty); hist.L.push("🗑 모든 고침 지움"); hist.keep(); await step(hist.S.length - 1, true);
          if (k === "2" && canMk) { tip("🗑 모든 고침 지움 · 완성본 새로 만드는 중"); try { close(); } catch {} setTimeout(() => { try { o.remake(); } catch (e2) { console.warn("다시 만들기", e2); } }, 250); }
          else tip(canMk ? "🗑 모든 고침 지움 · 완성본엔 아직 반영 안 됨(⋯ 곡 메뉴)" : "🗑 모든 고침 지움"); });
        (wrap.querySelector(".tfBox") || wrap).appendChild(cf); return true; };
      st.openHist = openHist;
      [ub, rb].forEach(b => { let tm_ = null, fired = false; const stop = () => { clearTimeout(tm_); tm_ = null; };
        b.addEventListener("pointerdown", (e) => { e.preventDefault(); fired = false; try { b.setPointerCapture(e.pointerId); } catch {} tm_ = setTimeout(() => { fired = true; tm_ = null; try { navigator.vibrate && navigator.vibrate(15); } catch {} openHist(); }, 500); });
        b.addEventListener("pointerup", () => { const f_ = fired; stop(); if (!f_ && !b.disabled) step(hist.ptr + +b.dataset.ur); });
        ["pointercancel", "lostpointercapture"].forEach(ev => b.addEventListener(ev, stop)); b.onclick = (e) => { if (e.detail === 0 && !b.disabled) step(hist.ptr + +b.dataset.ur); }; b.addEventListener("contextmenu", (e) => e.preventDefault()); });
      histUI(); }
    // (11/11 01:07 사용자 고 · ChatGPT 협의) ⋯ 곡 메뉴: 곡 단위 일(완성본·작업 기록·보정 엔진·기타 설정·초기화)을 한 곳에 · 편집 화면 버튼은 고치는 것만
    // (11/12 17:58 사용자 · 18:06 고) 설명글: 흩어진 회색 말풍선 대신 그래프 위쪽 안내 띠 하나 — 지금 상황(안 고름·음 하나·여러 음)에 맞는 손짓만, 큰 아이콘 + '무엇을 → 결과'
    //   💬 설명 켬/끔(이 기기 기억, 기본 켬) · 꾹 = 처음 안내 다시 보기 · 띠 ✕ = 이번만 접기 · 손가락이 닿는 동안 흐려짐 · 저절로 사라지지 않음(다른 강사도 보이게)
    const HELP_KEY = "tune_help_off";
    function coachRows() { const adv = st.advOn || st.buMode, R = [];
      if (st.mMode && st.msel) {
        if (st.advOn && st.onTime) { R.push(["‹›", "아래 ‹ › 끌기", "비율로 늘이기 (꾹 0.5초 = 미세)"], ["↕", "아래 둥근 손잡이 위아래", "미세 음정 (꾹 0.5초 = 반음)"], ["✋", "빈 곳 톡", "고르기 끝"]); return R; }   // 띠가 음표를 덜 가리게 3줄
        else if (st.advOn) R.push(["⇔", "분홍 선 끌기", "범위 조절"]);
        else if (typeof o.onAdd === "function") R.push(["👆", "고른 구간 안 톡", "피드백 달기"]);
        R.push(["👆", "음표 톡", "그 음 고치기"], ["✋", "빈 곳 톡", "고르기 끝"]); return R; }
      if (st.sel && st.v4) return R;   // (11/18 16:10 사용자 '이거 이제 필요할까?') V4 팝업 손잡이에 다 있으니 음 고른 동안 손짓 띠 없음
      if (st.sel) {
        if (adv) { R.push(["↕", "음표 잡고 위아래", "반음씩"], ["✊", "꾹 0.5초 → 위아래", "미세"]);
          if (typeof st.onBarDragX === "function") R.push(["‹›", "아래 ‹ › 꾹 0.5초 → 좌우", "길이"]); R.push(["✋", "빈 곳 톡", "선택 해제"]);
          }
        else R.push(["👆", "다른 음표 톡", "그 음으로"], ["✋", "빈 곳 톡", "창 닫기"]);
        return R; }
      R.push(["👆", "음표 톡", "그 음 고치기"]);
      if (typeof o.onResetRange === "function") R.push(["✊", "빈 곳 꾹 0.5초 → 좌우", "여러 음 고르기"]);
      R.push(["🤏", "두 손가락 벌리기", "확대"], ["↔", "빈 곳 좌우로 밀기", "이동"]); return R; }
    function coachInit(mb) { st.coachOwn = true; try { st.helpOff = localStorage.getItem(HELP_KEY) === "1"; } catch { st.helpOff = false; }
      const hb = document.createElement("button"); hb.type = "button"; hb.className = "tfAdvG tfHelpB"; hb.addEventListener("pointerdown", (e) => e.stopPropagation());
      const paintB = () => { hb.textContent = st.helpOff ? "💬 끔" : "💬 설명"; hb.setAttribute("aria-label", st.helpOff ? "설명 끔 — 누르면 켬, 꾹 = 처음 안내" : "설명 켬 — 누르면 끔, 꾹 = 처음 안내"); hb.classList.toggle("off", !!st.helpOff); hb.setAttribute("aria-pressed", st.helpOff ? "false" : "true"); wrap.classList.toggle("helpOff", !!st.helpOff); };
      let lpT = null, lpDone = false;
      hb.addEventListener("pointerdown", () => { lpDone = false; clearTimeout(lpT); lpT = setTimeout(() => { lpDone = true; try { buzz(30); } catch {} if (st.advGuide) st.advGuide(); }, LONG_MS); });
      ["pointerup", "pointerleave", "pointercancel"].forEach(ev => hb.addEventListener(ev, () => clearTimeout(lpT)));
      hb.addEventListener("click", () => { if (lpDone) { lpDone = false; return; } st.helpOff = !st.helpOff; st.coachHide = null; if (!st.helpOff) { coachSeen({}); st._coachSess = {}; } try { localStorage.setItem(HELP_KEY, st.helpOff ? "1" : "0"); } catch {} paintB(); coachUpd(true); });
      paintB();   // (11/18 16:10 사용자) 💬 설명 버튼은 뺌(안내는 처음 한 번만 뜸) · 다시 보기 = ⋯ 곡 메뉴 '사용법 다시 보기'
      st.helpAgain = () => { st.helpOff = false; st.coachHide = null; coachSeen({}); st._coachSess = {}; try { localStorage.setItem(HELP_KEY, "0"); } catch {} coachUpd(true); };
      const ivC = setInterval(() => { if (!wrap.isConnected) { clearInterval(ivC); return; } coachUpd(); }, 200); coachUpd(true); }
    let coachEl = null, coachK = "";
    function coachSeen(v) { try { if (v) { localStorage.setItem("tune_coach_seen", JSON.stringify(v)); return v; } return JSON.parse(localStorage.getItem("tune_coach_seen") || "{}") || {}; } catch { return v || {}; } }
    function coachUpd(force) { const cb = wrap.querySelector(".tfCvBox"); if (!cb) return;
      let rows = st.helpOff ? [] : coachRows(); const k0 = rows.map(r => r[1]).join("|"); if (st.coachHide && st.coachHide === k0) rows = [];
      // (11/14 19:38 사용자 '설명 창은 처음에만') 같은 안내는 한 번(6초 넘게 보였으면) 본 걸로 기억 → 다음에 열 땐 안 띄움 · 💬 버튼으로 켜면 다시 처음부터
      if (rows.length) { const sn = coachSeen(); st._coachSess = st._coachSess || {}; if (sn[k0] && !st._coachSess[k0]) rows = []; else { const t0 = st._coachSess[k0] || (st._coachSess[k0] = Date.now()); if (!sn[k0] && Date.now() - t0 > 6000) { sn[k0] = 1; coachSeen(sn); } } } const k = rows.length ? k0 : "";   // ✕ = 이 상황에서만 접기(상황이 바뀌면 다시)
      if (!force && k === coachK && (!rows.length || (coachEl && coachEl.isConnected))) return; coachK = k;
      if (!rows.length) { if (coachEl) { coachEl.remove(); coachEl = null; } return; }
      if (!coachEl || !coachEl.isConnected) { coachEl = document.createElement("div"); coachEl.className = "tfCoach"; coachEl.setAttribute("role", "note"); cb.appendChild(coachEl);
        coachEl.addEventListener("pointerdown", (e) => { if (e.target.closest(".tfCoX")) { e.stopPropagation(); st.coachHide = coachRows().map(r => r[1]).join("|"); coachUpd(true); } }); }
      const esc = (x) => String(x).replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
      coachEl.innerHTML = `<button type="button" class="tfCoX" aria-label="안내 접기(이번만)">✕</button>` + rows.map(r => `<div class="tfCoR"><span class="tfCoI">${esc(r[0])}</span><span><b>${esc(r[1])}</b> → <em>${esc(r[2])}</em></span></div>`).join(""); }
    if (typeof o.remake === "function" || hist || st.onAdv) {
      const xb = wrap.querySelector(".tfTop .tfX:not(.tfXp)") || wrap.querySelector(".tfTop .tfX"), mb = document.createElement("button");
      mb.type = "button"; mb.className = "tfAdvG tfSongMB"; mb.textContent = "⋯ 곡 메뉴"; mb.setAttribute("aria-label", "곡 메뉴: 완성본·작업 기록·보정 엔진·설정"); mb.addEventListener("pointerdown", (e) => e.stopPropagation());
      if (xb && xb.parentNode) xb.parentNode.insertBefore(mb, xb);
      if (typeof o.onFix === "function") coachInit(mb);
      { const tmE = wrap.querySelector(".tfTop .tfTime"), xv = wrap.querySelector(".tfTop .tfXp") || wrap.querySelector(".tfTop .tfX"); if (tmE && xv && xv.parentNode) { xv.parentNode.insertBefore(tmE, xv); tmE.classList.add("tfTimeR"); } }   // (11/12 20:58 사용자) 시간 = 닫기 버튼 바로 옆
      // (11/24 사용자 '보정 설정·곡 메뉴 두 창 통합') 아래 칸 = 완성본·작업 기록·사용법 다시 보기·기타(MIDI·소리 지연)·초기화 — 보정 엔진·A/B·진동 시험·손짓 안내(사용법과 겹침) 없앰
      const songSecs = (holder, shut) => { const ds = (() => { try { return typeof o.doneState === "function" ? o.doneState() || {} : {}; } catch { return {}; } })();
        const T = typeof G.TuneAdv === "object" && G.TuneAdv ? G.TuneAdv : null;
        // (12/06 사용자 시안 C → '고음질 완성본(4분)·빠른 완성본(1분)으로 단순화') 버튼 둘 · 상태는 눈에 띄게 · 음질 차이는 폰이 부득이 다를 때만(phoneDiff)
        const phW = (() => { try { const w_ = typeof o.phoneDiff === "function" ? o.phoneDiff() : ""; return w_ ? `<br><b class="tfSMw">⚠ ${String(w_).replace(/[<>&]/g, "")}</b>` : ""; } catch { return ""; } })(), hasPh = typeof o.phoneMix === "function";
        const done = typeof o.remake === "function" ? `<h4>완성본</h4><p class="tfSMst${ds.dirty === true ? " warn" : ""}">${ds.dirty === true ? "✏️ 고친 내용이 아직 완성본에 안 들어갔어요" : ds.dirty === false ? "✅ 최신 · 고친 내용이 모두 들어가 있어요" : "고친 내용을 완성본에 넣으려면 새로 만들어요"}</p>
          <button type="button" class="tfSMb pri" data-sm="mk">🔊 고음질 완성본 (약 4분)</button>${hasPh ? `<button type="button" class="tfSMb" data-sm="ph">⚡ 빠른 완성본 (약 1분)${phW ? `<small>${phW.replace(/^<br>/, "")}</small>` : ""}</button>` : ""}<p class="tfSMn">📤 수강생에게 보내기: 곡 화면 → '완성본' 카드 → 보내기</p>` : "";
        holder.classList.add("tfSMIn"); holder.innerHTML = `${done}
          ${hist ? `<h4>작업 기록</h4><button type="button" class="tfSMb" data-sm="hist">🕘 작업 기록 보기 <small>누른 시점으로 돌아가요</small></button>` : ""}
          <button type="button" class="tfSMb" data-sm="help">💬 사용법 다시 보기 <small>처음 안내와 손짓 안내를 다시 띄워요</small></button>
          ${T && T.toolsBox ? `<h4>기타 설정</h4><div class="tfSMt"></div>` : ""}
          ${st.resetAll || (st.onAdv && T) ? `<div class="tfSMd"><button type="button" data-sm="rst">🗑 모든 고침 지우고 처음 상태로</button><p>누르면 확인 창이 떠요 · ↶로 되살릴 수 있어요</p></div>` : ""}`;
        if (T && T.toolsBox) { try { holder.querySelector(".tfSMt").appendChild(T.toolsBox(st, cv, shut)); } catch (e) { console.warn("설정 칸", e); } }
        holder.querySelectorAll("[data-sm]").forEach(x => x.onclick = (e) => { e.stopPropagation(); const k = x.dataset.sm;
          if (k === "mk" || k === "ph") { shut(); try { close(); } catch {} setTimeout(() => { try { (k === "mk" ? o.remake : o.phoneMix)(); } catch (e2) { console.warn("완성본", e2); } }, 250); return; }   // 편집을 닫고 곡 화면 완성본 카드에서 진행 상황이 보이게
          if (k === "help") { shut(); setTimeout(() => { try { st.helpAgain && st.helpAgain(); st.advGuide && st.advGuide(); } catch {} }, 60); return; }
          if (k === "hist") { shut(); setTimeout(() => { try { st.openHist && st.openHist(); } catch {} }, 60); return; }
          if (k === "rst") { shut(); setTimeout(() => { if (!(typeof st.resetAll === "function" && st.resetAll()) && T) { try { T.resetDetail(st, cv); } catch {} } }, 60); } }); };
      st.songMenu = () => { wrap.querySelectorAll(".tfSM").forEach(x => x.remove()); try { pauseNow(); } catch {}
        const TA = typeof G.TuneAdv === "object" && G.TuneAdv ? G.TuneAdv : null;
        if (st.onAdv && TA && TA.globalSheet) { TA.globalSheet(wrap.querySelector(".tfBox") || wrap, st, cv, songSecs); return; }   // 고급(보정) 화면: 한 창
        const d = document.createElement("div"); d.className = "tfSM"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "곡 메뉴");
        d.innerHTML = `<div class="tfSMBox"><div class="tfSMHd"><b>⋯ 곡 메뉴</b><button type="button" class="tfSMx" aria-label="닫기">✕</button></div><div class="tfSMBody"></div></div>`;
        const ly = G.Brand && G.Brand.layer ? G.Brand.layer(() => d.remove()) : { close: () => d.remove() }, shut = () => ly.close();
        d.addEventListener("pointerdown", (e) => e.stopPropagation()); d.addEventListener("click", (e) => { if (e.target === d || e.target.closest(".tfSMx")) shut(); });
        songSecs(d.querySelector(".tfSMBody"), shut);
        (wrap.querySelector(".tfBox") || wrap).appendChild(d); };
      if (wrap.querySelector(".tfTop .advGlB")) mb.style.display = "none";   // 고급 화면은 '🎛 보정 설정' 하나로(같은 창)
      mb.onclick = () => st.songMenu(); }
    if (nChip) { nChip.addEventListener("pointerdown", (e) => e.stopPropagation()); nChip.onclick = () => { st.noteShow = !st.noteShow; st.fbSave(); }; }
    if (o.shareLay) {   // (12/11 사용자 그림 '공유된 페이지의 배열은 이렇게') 위 = 사용법 한 줄(색 설명 자리) · '⏮ 처음' = 그래프 왼쪽 아래 · 좌우 두 번 톡 = 5초
      const hint = wrap.querySelector(".tfHint"), leg = wrap.querySelector(".tfLeg"); if (o.shareLay === "leg") { if (hint) hint.remove(); }   // (12/11 사용자) 보정 전도 함께 공유한 링크 = 위 색 설명(정음·부른 음·보정 후) 그대로, 사용법 문구는 뺌
      else if (leg) { const nt = wrap.querySelector(".tfNote"); if (hint) hint.remove(); if (nt) { nt.classList.add("tfHintTop", "tfNoteTop"); leg.replaceWith(nt); const fit = () => { nt.style.fontSize = ""; let f = 11.5; while (nt.scrollWidth > nt.clientWidth + 1 && f > 8) { f -= 0.5; nt.style.fontSize = f + "px"; } }; requestAnimationFrame(fit); G.addEventListener && G.addEventListener("resize", fit); }   /* (12/11 사용자 '줄바꿈 생기지 않게') 두 줄 그대로 · 폭에 맞춰 글자 크기만 줄임 */ else leg.remove(); }   // (12/11 사용자 그림) 위 사용법 문구 삭제 → 아래 '자동 단순 보정…' 안내를 그 자리로
      const fb = wrap.querySelector('[data-j="0"]'), cb = wrap.querySelector(".tfCvBox"); if (ovEnds(fb)) {} else if (fb && cb) { fb.classList.add("tfFirstF"); fb.innerHTML = "<b>⏮ 처음</b><small>톡</small>"; fb.addEventListener("pointerdown", (e) => e.stopPropagation()); cb.appendChild(fb); const nv = wrap.querySelector(".tfNav"); if (nv && !nv.children.length) nv.remove(); } }
    ovEnds(wrap.querySelector('[data-j="0"]'));   // 수강생 화면도 같은 자리(긴 곡 파형이 있을 때)
    const ppB = wrap.querySelector("[data-pp]"); if (ppB) ppB.onclick = () => toggle();   // (10/31 08:11 사용자) 재생/일시정지 버튼
    const fmt = (x) => `${Math.floor((x || 0) / 60)}:${String(Math.floor((x || 0) % 60)).padStart(2, "0")}`;
    // 손가락: 한 손가락 좌우 = 시간 이동(재생은 멈춤, 가운데 ▶로 다시), 위아래 = 음 높이 이동(확대했을 때), 두 손가락 = 핀치 확대, 톡 = 재생/멈춤
    const hitBar = (le) => { if (!st.tbars || !st.tbars.length) return null; let best = null, bd = 1e9;   // 가장 가까운 정음 막대(위아래 22px·좌우 8px 안)
      for (const b of st.tbars) { if (le.x < b.x0 - 8 || le.x > b.x1 + 8) continue; const dy = Math.abs(le.y - b.y); if (dy <= Math.max(22, b.h) && dy < bd) { bd = dy; best = b; } } return best; };
    let armEl = null; const armTip = (on) => { if (armEl) { armEl.remove(); armEl = null; } if (!on || st.helpOff) return; const cb = wrap.querySelector(".tfCvBox"); if (!cb) return;
      armEl = document.createElement("div"); armEl.className = "tfFixTip"; armEl.textContent = st.lyrEd ? "그대로 좌우로 끌면 구간 고르기" : "떼면 새 주석 · 그대로 좌우로 끌면 여러 음 고르기"; cb.appendChild(armEl); };
    const hitT = (le) => { for (const b of st.tebars || []) if (le.x >= b.x0 - 8 && le.x <= b.x1 + 8 && Math.abs(le.y - b.y) <= Math.max(22, b.h)) return b; return null; };   // 타이밍 고친 막대(새 자리)
    const loc = (cx, cy, r) => (rot ? { x: cy - r.top, y: r.right - cx } : { x: cx - r.left, y: cy - r.top });   // 돌린 화면에서도 캔버스 안 좌표
    const along = (e) => (rot ? e.clientY : e.clientX), across = (e) => (rot ? e.clientX : e.clientY);
    const span = () => (cvEl.clientWidth - 44) || 1, tall = () => cvEl.clientHeight || 1;
    // (12/14 사용자 '아래에 가사 창을 누르면 가사를 타이핑해서 수정할 수 있는 조그마한 창') 윗줄·아랫줄 중 누른 줄을 고침 · 창은 위쪽(자판에 안 가리게) · 저장 4초 안 되돌리기
    // (12/14 사용자 '가사 수정 모드에서 "-"를 블롭 위에 간단히') 글자 없는 블록 톡 = '-' 넣기 · '-' 톡 = 빼기
    const dashAt = (p) => { if (!st.lyrEd || typeof o.onLyrSave !== "function" || !cv.lyr) return false; const S = sylTimes(cv) || [], set = (t, m, msg) => { const L = Array.isArray(cv.lyr.dash) ? cv.lyr.dash : [], w = L.find(d => Math.abs(+d.t - t) < DASH_NEAR), back = w ? (w.off ? "off" : "add") : "del";
        const go = (k, un, at_) => { const t_ = at_ ?? t; cv.lyr.dash = dashOp(cv.lyr.dash, t_, k); const p_ = Promise.resolve(o.onLyrSave({ dash: { t: Math.round(t_ * 1000) / 1000, m: k, ...(un ? { undo: true } : {}), at: new Date().toISOString() } })); if (st._tally) st._tally.add("d" + t.toFixed(2), p_, un); p_.catch(() => {}); }; go(m); lastTap = 0; const he = st._lyH.push({ s: m === "add" ? "‘~’ 넣기" : "‘~’ 빼기", un: () => go(back, true, w ? +w.t : t), re: () => go(m) }); undo(msg, () => { if (st._lyH.isTop(he)) st._lyH.go(-1); }); return true; };
      const h = (st._dashBx || []).filter(q => Math.hypot(p.x - q.x, p.y - q.y) <= 20).sort((a, b) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(p.x - b.x, p.y - b.y))[0];
      if (h) { const auto = melis(cv, S, sungRuns(cv)).some(d => Math.abs(d.t - h.d.t) < DASH_NEAR); return set(h.d.t, auto ? "off" : "del", "‘~’를 뺐어요"); }
      const b = hitT(p) || hitBar(p); if (!b) return false; const r = sungRuns(cv).find(q => Math.abs(q.c - b.c) < 1 && q.a <= b.t0 + 0.02 && q.b >= b.t0 - 0.02), t = r ? r.a : b.t0;
      if (S.some(x => !x.ns && ((x.v != null && Math.abs(x.v - t) < 0.15) || Math.abs(x.t - t) < 0.12)) || lyrDashes(cv, S).D.some(d => Math.abs(d.t - t) < DASH_NEAR)) return false; return set(t, "add", "‘~’를 넣었어요"); };
    const inLyr = (p) => { const b = st._lyrBox; return !!(b && st.lyrMenu && !st.lyrEd && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h); };
    const lyrTextAt = (p) => { const b = st._lyrBox; if (!b || typeof o.onLyrText !== "function" || p.x < b.x || p.x > b.x + b.w || p.y < b.y || p.y > b.y + b.h) return false;
      const l_ = p.y > b.mid && b.nxt ? b.nxt : b.cur || b.nxt, ln = l_ && (l_._o || l_); if (!ln || !Array.isArray(ln[2]) || !ln[2].length) return false; lyrText(ln); return true; };
    const lyrText = (ln) => { const old = wrap.querySelector(".tfLyrT"); if (old) old.remove(); pauseNow(); lastTap = 0; const d = document.createElement("div"); d.className = "tfLyrT"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "가사 고치기");
      d.innerHTML = `<input type="text" maxlength="120" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" aria-label="가사 한 줄"><div class="r"><button type="button" data-c="0">취소</button><button type="button" data-c="1">저장</button></div>`;
      const ip = d.querySelector("input"), ly = G.Brand && G.Brand.layer ? G.Brand.layer(() => d.remove()) : { close: () => d.remove() }; ip.value = ln[2].map(q => String(q[1])).join(" ");
      const save = () => { const tx = ip.value; if (!tx.trim()) { ip.focus(); return; } ly.close(); if (!st._lyrBase) st._lyrBase = lyrBase(cv); const r = lyrRetext(cv, ln, tx); if (!r) return; const now = JSON.parse(JSON.stringify(ln));
        const put = (back) => { const p_ = Promise.resolve(o.onLyrText({ li: r.li, from: back ? r.to : r.from, to: back ? r.from : r.to, t0: r.t0, line: JSON.parse(JSON.stringify(ln)), prev: back ? now : r.before, base: st._lyrBase, at: new Date().toISOString(), ...(back ? { undo: true } : {}) })); if (st._tally) st._tally.add("t" + r.li, p_, back); p_.catch(() => {}); }; put(false);
        const set = (v, back) => { const l = cv.lyr.lines[r.li]; if (!l || l !== ln || l[2].map(q => String(q[1])).join(" ") !== (back ? r.to : r.from)) return false; ln.length = 0; ln.push(...JSON.parse(JSON.stringify(v))); cv.lyr._st = null; cv.lyr._ll = null; put(back); }, he = st._lyH.push({ s: "가사 글 고치기", un: () => set(r.before, true), re: () => set(now, false) });
        undo("가사를 고쳤어요", () => { if (st._lyH.isTop(he)) st._lyH.go(-1); }); };
      ["pointerdown", "pointerup", "click"].forEach(v => d.addEventListener(v, (e) => e.stopPropagation())); d.querySelectorAll("button").forEach(b => b.onclick = () => (b.dataset.c === "1" ? save() : ly.close()));
      ip.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.isComposing) return; if (e.key === "Enter") { e.preventDefault(); save(); } else if (e.key === "Escape") ly.close(); });
      const bx = wrap.querySelector(".tfCvBox"); d.style.opacity = "0"; bx.appendChild(d); ip.focus({ preventScroll: true });
      // (12/15 사용자 '키보드 바로 위로 이동') 보이는 영역(키보드 위)의 맨 아래에 붙임 — 키보드가 없으면 아래 가사창 바로 위. 키보드가 올라온 뒤 자리를 잡음(먼저 아래에 두면 폰이 화면을 통째로 밀어 올림)
      const vv = G.visualViewport, put_ = () => { if (!d.isConnected) { if (vv) ["resize", "scroll"].forEach(v => vv.removeEventListener(v, put_)); return; }
        const r = bx.getBoundingClientRect(), see = vv ? vv.offsetTop + vv.height : G.innerHeight, low = Math.min(see, r.top + (st._lyrBox ? upY(cvEl, bx) + st._lyrBox.y : r.height)); d.style.top = `${Math.round(Math.max((vv ? vv.offsetTop : 0) + 6, low - d.offsetHeight - 8) - r.top)}px`; d.style.opacity = ""; };
      if (vv) ["resize", "scroll"].forEach(v => vv.addEventListener(v, put_)); setTimeout(put_, 350); };
    const tapPlay = (e) => { const now = Date.now();   // 톡 = 재생/멈춤 · 기준선 왼쪽 두 번 톡 = 2초 뒤로, 오른쪽 = 2초 앞으로(11/03 10:24)
        if (!o.noDbl && now - lastTap < 320) { toggle(); lastTap = 0;   // 첫 톡의 재생/멈춤은 되돌리고 · (12/10 사용자) 공유 화면(noDbl)은 두 번 톡 이동 없음
          const r0 = cvEl.getBoundingClientRect(), le = loc(e.clientX, e.clientY, r0), L = (st.kb && st.kb.L) || 44, hx = L + HEAD * ((rot ? r0.height : r0.width) - L);
          const j = le.x < hx ? -DT_JUMP : DT_JUMP, nt = Math.max(0, Math.min(endT(), (+getT() || 0) + j)); st.panAt = 0; try { seek(nt, isPaused()); } catch {} showMid(j < 0 ? "back" : "fwd"); }
        else { toggle(); lastTap = now; } };   // 빈 곳 톡 = 재생/멈춤(음표를 고른 상태면 위에서 선택 해제만)
    const pts = new Map(); let drag = null, pinch = null, preview = null, tGlide = null, vGlide = null;
    st.glideStop = () => { tGlide = null; vGlide = null; };   // 화면을 닫을 때 미끄러지는 중이면 멈춤(닫힌 화면에서 늦게 seek가 불리지 않게)
    const vTrack = (d, k, pv, nv, per) => { const nw = performance.now(); if (d.vtm) { const dt_ = Math.max(1, nw - d.vtm); d.vv = 0.7 * (d.vv || 0) + 0.3 * ((nv - pv) / dt_); } d.vtm = nw; d.vk = k; d.vper = per; };   // 위아래 밀기 빠르기(센트/ms)
    const view = mkView(st, () => preview, (v) => { preview = v; }, getT, seek);
    cvEl.style.touchAction = "none"; cvEl.addEventListener("contextmenu", (e) => e.preventDefault());
    cvEl.style.webkitTouchCallout = "none"; cvEl.style.userSelect = "none"; cvEl.style.webkitUserSelect = "none";
    cvEl.addEventListener("touchstart", (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });   // (11/06 16:13 사용자) 건반 등 꾹 눌러도 폰 진동(길게 누르기 반응) 없게
    // 여러 음 고르기 중 가장자리 자동 스크롤: 끝 44px 안에 손가락이 있으면 시간을 밀고(끝에 가까울수록 빠르게 · 12/14 사용자 "밀고 있으면 점점 가속, 최대 속도는 있게" = edgeRate), 고른 구간을 그만큼 늘림 · 뗄 때 그 자리로 이동(재생은 안 함)
    const edgeAuto = (d) => { const mp = st.map; if (!mp) return; const ZN = 44, x = d.lx;
      d.v = x > mp.w - ZN ? Math.min(1, (x - (mp.w - ZN)) / ZN) : x < mp.L + ZN ? -Math.min(1, (mp.L + ZN - x) / ZN) : 0;
      if (!d.v) { clearInterval(d.auto); d.auto = null; return; }
      const dir_ = Math.sign(d.v); if (d.auto && d.vDir === dir_) return; clearInterval(d.auto); d.vDir = dir_; d.vAt = d.vTk = performance.now();   // 반대쪽 끝으로 가면 처음 속도부터
      d.auto = setInterval(() => { const m2 = st.map; if (drag !== d || !m2 || !d.v) { clearInterval(d.auto); d.auto = null; return; }
        const nw_ = performance.now(), dt_ = Math.min(0.1, (nw_ - d.vTk) / 1000); d.vTk = nw_; const cur = preview ?? (+getT() || 0); preview = Math.max(0, Math.min(endT(), cur + Math.sign(d.v) * (0.35 + 0.65 * Math.abs(d.v)) * m2.W8 * edgeRate(nw_ - d.vAt) * dt_));
        const x2 = Math.max(m2.L, Math.min(m2.w, d.lx)), b2 = m2.t0 + (x2 - m2.L) / Math.max(1, m2.w - m2.L) * m2.W8, a2 = d.armed.t;
        st.msel = [Math.max(0, Math.min(a2, b2)), Math.max(a2, b2)]; if (st.onMSel) st.onMSel(); }, 40); };
    cvEl.addEventListener("pointerdown", (e) => {
      vGlide = null;
      if (tGlide) { tGlide = null; if (preview != null) { const t = preview; preview = null; st.stopAt = 0; try { seek(t, true); } catch {} } }   // 미끄러지는 중 다시 잡으면 그 자리에서 멈추고 이어서
      if (pts.size === 0 && st.qHit && !st.lyrEd) { const lc = loc(e.clientX, e.clientY, cvEl.getBoundingClientRect()), q_ = st.qHit.find(q => lc.x >= q.x - 6 && lc.x <= q.x + q.w + 6 && lc.y >= q.y - 8 && lc.y <= q.y + q.h + 8);
        if (q_) { e.preventDefault(); st.qHit = null; const mp_ = st.map; if (q_.nav && mp_ && (q_.bar.t0 < mp_.t0 + 0.2 || q_.bar.t1 > mp_.t0 + mp_.W8 - 0.2)) { try { seek(Math.max(0, q_.bar.t0 - 0.3), true); } catch {} }   // 화면 밖 음이면 그 음으로 화면 이동
          try { fixSheet(wrap, cv, q_.bar, o.onFix, getT, st); } catch {} return; } }   // (11/18) 세로줄 아래 음 단추 톡 = 그 음 고르기
      if (pts.size === 0 && st.cutHit && !st.lyrEd && (st.cutAtNow || st.cutHit.bar)) { const lc = loc(e.clientX, e.clientY, cvEl.getBoundingClientRect()); if (Math.hypot(lc.x - st.cutHit.x, lc.y - st.cutHit.y) <= st.cutHit.r) { e.preventDefault();
        try { if (!st.cutAtNow || st.cutHit.bar) { const hb_ = st.cutHit.bar; st.cutHit = null; fixSheet(wrap, cv, hb_, o.onFix, getT, st); } if (st.cutAtNow) st.cutAtNow(+getT() || 0); } catch {} return; } }   // ✂ 톡 (안 고른 음이면 먼저 고르고 나눔)
      pts.set(e.pointerId, { a: along(e), b: across(e) }); try { cvEl.setPointerCapture(e.pointerId); } catch {}
      if (pts.size === 2) { const [p1, p2] = [...pts.values()]; drag = null; preview = null;
        // (11/06 19:59 사용자 B) 어느 방향으로 벌려도 위아래·좌우 똑같은 비율(사진 확대처럼)
        const h_ = Math.cos(Math.atan2(Math.abs(p1.b - p2.b), Math.abs(p1.a - p2.a))) ** 2;   // (11/06 20:07 사용자 A·B 절충) 1 = 좌우로 벌림 · 0 = 위아래
        pinch = { d: Math.hypot(p1.a - p2.a, p1.b - p2.b), et: 0.5 + 0.5 * h_, ep: 1 - 0.5 * h_, xz: st.xz, yz: st.yz, mid: (p1.a + p2.a) / 2, t: +getT() || 0 }; return; }
      if (e.pointerType === "pen") st.penSeen = true;
      wrap.classList.add("tfTouch");
      if (pts.size === 1 && st.kb) { const lk = loc(e.clientX, e.clientY, cvEl.getBoundingClientRect());   // (11/14 21:57 사용자 '건반을 눌렀는데 아래 가려진 손잡이·음표가 눌림') 건반 자리는 늘 건반이 먼저
        if (lk.x < st.kb.L) { const m = Math.round(st.kb.inv(lk.y) / 100); st.kbDown = m; tone(m); drag = { kb: true, id: e.pointerId }; return; } }
      // (12/14 사용자) 가사위치 모드: 음표·✂ 없이 화면 밀기와 톡(재생/멈춤)만 — 글자는 위 wrap에서 먼저 잡음 · 피드백 달기 없음 · 구간 고르기는 1초 꾹 누른 뒤 끌기
      const onHd = st.lyrEd && st.mMode && st.msel && st.mHdl && pts.size === 1 ? (() => { const l0 = loc(e.clientX, e.clientY, cvEl.getBoundingClientRect()), H = st.mHdl; return ["l", "r", "p", "le", "re"].some(k => H[k] && Math.hypot(l0.x - H[k].x, l0.y - H[k].y) <= H[k].r); })() : false;   // 구간을 고른 동안엔 그 구간 손잡이는 그대로 씀
      if (pts.size === 1 && (st.lyrEd || st.backV) && !onHd) { const d0 = drag = { lyr: true, a: along(e), b: across(e), t: +getT() || 0, id: e.pointerId, mode: null, yc: st.yc, cx: e.clientX, cy: e.clientY };
        if (typeof o.onResetRange === "function" && st.map && !st.backV) d0.lp = setTimeout(() => { if (drag !== d0 || d0.mode || !st.lyrEd) return; const l0 = loc(d0.cx, d0.cy, cvEl.getBoundingClientRect()), tt = timeAt(st, l0.x); if (tt == null) return;
          pauseNow(); d0.armed = { x: l0.x, t: tt }; st.msel = [tt, tt]; armTip(true); buzz(40); }, LYR_HOLD); return; }
      if (pts.size === 1 && st.penTool && st.advOn && st.map && st.kb && !inLyr(loc(e.clientX, e.clientY, cvEl.getBoundingClientRect())) && (e.pointerType === "pen" || e.pointerType === "mouse" || !st.penSeen)) {   // (11/06) ✏️ 펜으로 그리기 — 애플펜슬을 한 번 쓰면 그 뒤로 손가락은 이동·확대만
        const l0 = loc(e.clientX, e.clientY, cvEl.getBoundingClientRect()); if (l0.x >= st.kb.L) { pauseNow(); const mp = st.map, tq = mp.t0 + (l0.x - mp.L) / Math.max(1, mp.w - mp.L) * mp.W8;
          st.penPts = [[tq, st.kb.inv(l0.y)]]; drag = { pen: true, id: e.pointerId, cx: e.clientX, cy: e.clientY, x0: l0.x, moved: false }; return; } }
      if (pts.size === 1 && (st.advOn || st.buMode) && st.sel && st.kb && st.map) { const l0 = loc(e.clientX, e.clientY, cvEl.getBoundingClientRect()), H_ = st.hdl, hit = (c) => c && Math.hypot(l0.x - c.x, l0.y - c.y) <= c.r;
        // (11/06 16:20 사용자) ① 양 끝 화살표: 바로 끌면 안 움직임 — 꾹(0.35초) 누른 뒤 좌우로 = 길이 미세
        const VH = st.vhdl, ve = VH ? (hit(VH.i) ? "i" : hit(VH.o) ? "o" : null) : null;
        if (ve && G.TuneAdv && G.TuneAdv.bendSet) { const key = ve === "i" ? "tilt_in" : "tilt_out"; pauseNow();   // 위쪽 ↕ 손잡이: 바로 위아래로만(좌우는 무시)
          drag = { vBend: true, key, b: VH.b, y0: l0.y, v0: G.TuneAdv.bendGet(st, VH.b, key), cpp: st.kb.inv(l0.y) - st.kb.inv(l0.y + 1), id: e.pointerId, cx: e.clientX, cy: e.clientY, first: true }; st.vAct = ve; buzz(15); return; }
        const ed = H_ ? (hit(H_.l) ? "l" : hit(H_.r) ? "r" : null) : null;
        if (ed && st.onBarDragX) { const d0 = drag = { hArm: true, edge: ed, x0: l0.x, y0: l0.y, id: e.pointerId, cx: e.clientX, cy: e.clientY };
          const armH = () => { if (drag !== d0 || d0.cancel) return; d0.hArmed = true; st.hdlArmed = ed; st.onBarDragX(0, ed, true); if (e.pointerType !== "mouse") { buzz(50); st.pulse = { x: l0.x, y: l0.y, at: performance.now() }; } };
          if (e.pointerType === "mouse") armH(); else d0.lp = setTimeout(armH, LONG_MS); return; }   // (11/06 ③) 마우스는 정확하니 꾹 없이 바로
        // ② 고른 음 가운데: 바로 위아래 = 반음씩 · 바로 좌우 = 자리 옮기기 · 꾹 누른 뒤 = 둘 다 미세 · 두 번 톡 = 가까운 음에 착
        const hb0 = hitBar(l0);
        if (hb0 && Math.abs(hb0.t0 - st.sel.t0) < 0.02 && l0.x >= st.kb.L && st.onBarDrag) { const d0 = drag = { selBody: true, x0: l0.x, y0: l0.y, axis: null, fine: false, id: e.pointerId, cx: e.clientX, cy: e.clientY, a: along(e), b: across(e), t: +getT() || 0, mode: null };
          if (e.pointerType === "mouse" && e.altKey) d0.fine = true;   // (11/06 ③) 마우스: Alt(Option)+끌기 = 미세
          else d0.lp = setTimeout(() => { if (drag !== d0 || d0.axis) return; d0.fine = true; buzz(40); st.pulse = { x: l0.x, y: l0.y, at: performance.now() }; }, LONG_MS); return; } }
      if (pts.size === 1 && e.pointerType === "mouse" && e.button === 0 && st.advOn && typeof o.onResetRange === "function" && st.map && st.kb) {   // (11/06 ③) 마우스: 빈 곳 끌기 = 여러 음 고르기(이동은 휠)
        const l0 = loc(e.clientX, e.clientY, cvEl.getBoundingClientRect());
        const mp_ = st.map, pxE = (t) => mp_.L + ((cv._tedits && cv._tedits.length && cv._twM && cv._twM.length > 2 ? mapT(t, cv._twM) : t) - mp_.t0) / Math.max(1e-6, mp_.W8) * (mp_.w - mp_.L), onEdge = st.mHdl ? Object.values(st.mHdl).some(h => Math.hypot(l0.x - h.x, l0.y - h.y) <= h.r) : !!(st.mMode && st.msel && st.mStr && Math.min(Math.abs(l0.x - pxE(st.msel[0])), Math.abs(l0.x - pxE(st.msel[1]))) <= 22);   // (11/12) 마우스도 분홍 손잡이 = 비율 늘이기
        if (!onEdge && l0.x >= st.kb.L && !hitT(l0) && !hitBar(l0)) { const tt = timeAt(st, l0.x); drag = { a: along(e), b: across(e), t: +getT() || 0, id: e.pointerId, mode: null, cx: e.clientX, cy: e.clientY, armed: { x: l0.x, t: tt, mouse: true } }; return; } }
      if (pts.size === 1 && st.onBarDragX && st.fixMode === "t" && st.sel && st.kb && st.map) { const r0 = cvEl.getBoundingClientRect(), l0 = loc(e.clientX, e.clientY, r0);   // (11/03 13:08) 타이밍 모드: 고른 막대 가운데 끌기 = 옮기기, 양 끝 = 길이
        const tb = (st.tebars || []).find(x => Math.abs(x.t0 - st.sel.t0) < 0.02) || (st.tbars || []).find(x => Math.abs(x.t0 - st.sel.t0) < 0.02);
        if (tb && l0.x >= st.kb.L && Math.abs(l0.y - tb.y) <= Math.max(22, tb.h) && l0.x >= tb.x0 - 16 && l0.x <= tb.x1 + 16) {
          const E = Math.min(14, (tb.x1 - tb.x0) / 3), edge = l0.x <= tb.x0 + E ? "l" : l0.x >= tb.x1 - E ? "r" : "c";
          drag = { barX: true, x0: l0.x, edge, id: e.pointerId, cx: e.clientX, cy: e.clientY }; st.onBarDragX(0, edge, true); return; } }
      if (pts.size === 1 && st.onBarDrag && st.sel && st.kb && st.fixMode !== "t") { const r0 = cvEl.getBoundingClientRect(), l0 = loc(e.clientX, e.clientY, r0), hb0 = hitBar(l0);   // (11/03 10:50 사용자) 고른 막대를 누른 채 위아래 = 반음씩
        if (hb0 && Math.abs(hb0.t0 - st.sel.t0) < 0.02 && l0.x >= st.kb.L) { drag = { bar: true, y0: l0.y, k: 0, id: e.pointerId, cx: e.clientX, cy: e.clientY, a: along(e), b: across(e), t: +getT() || 0, mode: null }; st.onBarDrag(0, true); return; } }
      if (pts.size === 1 && st.kb) { const r0 = cvEl.getBoundingClientRect(), l0 = loc(e.clientX, e.clientY, r0);   // 건반: 누르는 동안 그 음 소리
        if (l0.x < st.kb.L) { const m = Math.round(st.kb.inv(l0.y) / 100); st.kbDown = m; tone(m); drag = { kb: true, id: e.pointerId }; return; } }
      if (pts.size === 1) { drag = { a: along(e), b: across(e), t: +getT() || 0, id: e.pointerId, mode: null, yc: st.yc, cx: e.clientX, cy: e.clientY };
        // (11/05 사용자) 고른 구간의 분홍 세로선(양 끝)을 바로 잡아 좌우로 끌면 범위 조절(꾹 누를 필요 없음, 스크롤한 뒤에도) — 반대쪽 끝은 고정 · 가장자리에 닿으면 자동 스크롤
        if (st.mMode && st.msel && st.mHdl && st.mStr && st.advOn) { const d0 = drag, l0 = loc(d0.cx, d0.cy, cvEl.getBoundingClientRect()), H = st.mHdl;   // (11/12 고) 보라 상태 손잡이
          const hit = ["l", "r", "p", "le", "re"].find(k => Math.hypot(l0.x - H[k].x, l0.y - H[k].y) <= H[k].r);
          if (hit === "p") { d0.edgeLp = true; pauseNow(); d0.gp = { y: l0.y, base: 0, ap: 0, semi: false, cpp: st.kb ? st.kb.inv(l0.y) - st.kb.inv(l0.y + 1) : 2 }; st.mAct = "p"; buzz(15);
            d0.lp = setTimeout(() => { if (drag !== d0 || d0.moved) return; d0.gp.semi = true; d0.gp.base = d0.gp.ap; d0.gp.y = d0.gp.ly ?? d0.gp.y; buzz(40); st.pulse = { x: H.p.x, y: H.p.y, at: performance.now() }; }, LONG_MS); }
          else if (hit) { const side = hit === "l" || hit === "le" ? 0 : 1; d0.edgeLp = true; pauseNow();
            if (st.mStr.start(side)) { d0.stretch = { x: l0.x, base: 0, k: STR_K }; st.mAct = side ? "r" : "l"; buzz(15);
              d0.lp = setTimeout(() => { if (drag !== d0 || d0.moved) return; const s_ = d0.stretch; s_.base = s_.last || 0; s_.x = s_.lx ?? s_.x; s_.k = STR_K / 3; buzz(40); st.pulse = { x: H[hit].x, y: H[hit].y, at: performance.now() }; }, LONG_MS); } } }
        else if (st.mMode && st.msel && st.map && typeof o.onResetRange === "function") { const d0 = drag, mp = st.map, l0 = loc(d0.cx, d0.cy, cvEl.getBoundingClientRect()), px = (t) => mp.L + ((cv._tedits && cv._tedits.length && cv._twM && cv._twM.length > 2 ? mapT(t, cv._twM) : t) - mp.t0) / Math.max(1e-6, mp.W8) * (mp.w - mp.L),   // 늘인 뒤에도 그려진 손잡이 자리
            dl = Math.abs(l0.x - px(st.msel[0])), dr = Math.abs(l0.x - px(st.msel[1])), side = Math.min(dl, dr) <= 22 ? (dl <= dr ? 0 : 1) : -1;
          if (side >= 0 && st.advOn && st.mStr) { d0.edgeLp = true; pauseNow(); if (st.mStr.start(side)) { d0.stretch = { x: l0.x }; buzz(20); } }   // (11/12 14:40) 고급 모드 손잡이 = 비율 늘이기
          else if (side >= 0) { d0.edgeLp = true; pauseNow(); d0.armed = { x: l0.x, t: st.msel[1 - side], keep: true }; } }
        if (typeof o.onNote === "function" && !drag.edgeLp) { const d0 = drag, r0 = cvEl.getBoundingClientRect(), l0 = loc(d0.cx, d0.cy, r0), h0 = hitNote(st, l0.x, l0.y);
          d0.h0 = h0;
          if (h0) { if (!h0.del) { st.hold = { n: h0.n, at: performance.now() }; d0.lp = setTimeout(() => { st.hold = null; if (drag !== d0 || d0.mode) return; d0.long = true; pauseNow(); lastView = view; o.onNote(h0.n); }, 600); } }   // 주석 칸 0.6초 꾹 = 고치기(10/30 19:48 사용자)
          else if (typeof o.onAdd === "function") d0.lp = setTimeout(() => { if (drag !== d0 || d0.mode) return;
            const tt = timeAt(st, l0.x);
            // (11/03 13:53 사용자) 꾹 누른 뒤: 그냥 떼면 새 주석 · 떼지 않고 좌우로 끌면 여러 음 고르기(따로 버튼 없이) — 선생님 화면만
            if (st.kb && (hitT(l0) || hitBar(l0))) return;   // (11/06 22:18 사용자) 여러 음 고르기·새 주석은 빈 곳 꾹에서만 — 음표 위 꾹은 아무것도 안 함(보정 모드는 미세 음정)
            if (typeof o.onResetRange === "function" && st.map && tt != null) { pauseNow(); d0.armed = { x: l0.x, t: tt }; st.msel = [tt, tt]; armTip(true); buzz(40); return; }   // (11/06 21:59) 구간 고르기 시작 = 진동
            d0.long = true; pauseNow();
            if (tt != null) { lastView = view; o.onAdd(tt); } }, LONG_MS); } }   // (11/09 00:21 사용자) 빈 곳 꾹 0.39초 → 0.6초
        // (11/06 21:47 사용자) 보정 모드: 고르지 않은 음표도 꾹(0.6초) 누르면 그 음을 고르면서 바로 미세 음정(위아래) + 진동
        if ((st.advOn || st.buMode) && typeof o.onFix === "function" && e.pointerType !== "mouse" && st.kb && st.map && !drag.edgeLp && !drag.h0) { const d0 = drag, l0 = loc(d0.cx, d0.cy, cvEl.getBoundingClientRect()), hb = hitBar(l0);
          if (hb && l0.x >= st.kb.L && !(st.sel && Math.abs(hb.t0 - st.sel.t0) < 0.02)) { clearTimeout(d0.lp); d0.lp = setTimeout(() => { if (drag !== d0 || d0.mode) return; pauseNow();
            st._quiet = true; try { fixSheet(wrap, cv, hb, o.onFix, getT, st); } catch {} st._quiet = false; if (!st.onBarDrag) return;
            const l1 = loc(d0.cx, d0.cy, cvEl.getBoundingClientRect());   // 고치기 칸이 열리며 그래프가 움직였을 수 있어 다시 잼
            drag = { selBody: true, fine: true, axis: null, x0: l1.x, y0: l1.y, id: d0.id, cx: d0.cx, cy: d0.cy, a: d0.a, b: d0.b, t: d0.t, mode: null, lp: null };
            buzz(40); st.pulse = { x: l1.x, y: l1.y, at: performance.now() }; }, LONG_MS); } }   // 음표 위 꾹은 여러 음 고르기보다 이것이 먼저
    });
    cvEl.addEventListener("pointermove", (e) => {
      if (!pts.has(e.pointerId)) { if (e.pointerType === "mouse") mouseHover(e); return; } pts.set(e.pointerId, { a: along(e), b: across(e) });
      if (pinch && pts.size >= 2) { const [p1, p2] = [...pts.values()], r = pinch.d > 30 ? Math.hypot(p1.a - p2.a, p1.b - p2.b) / pinch.d : 1;   // (11/06 B) 위아래·좌우 같은 비율 r
        if (st.mMode) { preview = Math.max(0, pinch.t - ((p1.a + p2.a) / 2 - pinch.mid) / span() * ((st.win || 6) / st.xz)); return; }   // 여러 음 고르기 중엔 두 손가락 = 시간 이동
        st.yz = Math.max(YZ_MIN, Math.min(8, pinch.yz * r ** pinch.ep)); st.xz = Math.max(1, Math.min(8, pinch.xz * r ** pinch.et));   // 둘 다 커지되 벌린 방향 쪽이 더: 좌우로 벌리면 시간 r배·음 높이 √r배, 위아래면 반대, 대각선은 둘 다 r^0.75
        if (st.yz > 1 && st.yc == null) { const f = fitAt(cv, +getT() || 0, 0); st.yc = f ? f[2] : null; }
        return; }
      if (!drag || drag.id !== e.pointerId) return;
      if (drag.armed && st.mMode) st.mSelecting = true;   // 고르는 동안은 분홍 범위
      if (drag.vBend) { const l0 = loc(e.clientX, e.clientY, cvEl.getBoundingClientRect()), c = (drag.y0 - l0.y) * drag.cpp, v = Math.max(-300, Math.min(300, Math.round((drag.v0 + c) / 5) * 5));
        if (v !== drag.last) { drag.last = v; drag.moved = true; st.dragging = true; G.TuneAdv.bendSet(st, cv, drag.b, drag.key, v, drag.first); drag.first = false; if (v === 0) buzz(HOME_BUZZ); } return; }
      if (drag.hArm) { const l0 = loc(e.clientX, e.clientY, cvEl.getBoundingClientRect()), mp = st.map;
        if (!drag.hArmed) { if (Math.hypot(l0.x - drag.x0, l0.y - drag.y0) > 8) { clearTimeout(drag.lp); drag.cancel = true; } return; }
        if (!mp || drag.cancel) return; drag.moved = true; st.onBarDragX(Math.round((l0.x - drag.x0) / Math.max(1, mp.w - mp.L) * mp.W8 * FINE * 100) / 100, drag.edge, false); return; }
      if (drag.selBody) { const l0 = loc(e.clientX, e.clientY, cvEl.getBoundingClientRect()), mp = st.map, dx = l0.x - drag.x0, dy = l0.y - drag.y0;
        if (!drag.axis) { if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return; clearTimeout(drag.lp);
          // (11/06 17:03 사용자) 음 자체 좌우 옮기기는 뺌 — 꾹 누른 뒤엔 위아래 미세만, 그냥 좌우로 밀면 평소처럼 화면 이동
          if (drag.fine) drag.axis = "v"; else if (Math.abs(dy) >= Math.abs(dx)) drag.axis = "v"; else { drag.selBody = false; drag.mode = "time"; pauseNow(); return; }
          st.onBarDrag(0, true); }
        drag.moved = true; st.dragging = true;
        if (drag.axis === "v") { if (drag.cpp == null) drag.cpp = st.kb.inv(drag.y0) - st.kb.inv(drag.y0 + 1); const c = (drag.y0 - l0.y) * drag.cpp / 100; /* (11/06) 누를 때의 눈금으로 계산(끄는 중 화면이 움직여도 값이 튀지 않게) */ st.onBarDrag(drag.fine ? Math.round(c * FINE * 100) / 100 : Math.round(c), false); }
        return; }
      if (drag.pen) { const l0 = loc(e.clientX, e.clientY, cvEl.getBoundingClientRect()), mp = st.map; if (!mp || !st.kb || !st.penPts) return; if (Math.abs(l0.x - drag.x0) >= 4) drag.moved = true;
        st.penPts.push([mp.t0 + (Math.max(mp.L, Math.min(mp.w, l0.x)) - mp.L) / Math.max(1, mp.w - mp.L) * mp.W8, st.kb.inv(l0.y)]); return; }
      if (drag.msel) { const l0 = loc(e.clientX, e.clientY, cvEl.getBoundingClientRect()), mp = st.map; if (!mp) return; if (Math.abs(l0.x - drag.x0) >= 4) drag.moved = true;
        if (drag.moved) { const tx = (x) => mp.t0 + (Math.max(mp.L, Math.min(mp.w, x)) - mp.L) / Math.max(1, mp.w - mp.L) * mp.W8, a = tx(drag.x0), b = tx(l0.x); st.msel = [Math.max(0, Math.min(a, b)), Math.max(a, b)]; if (st.onMSel) st.onMSel(); } return; }
      if (drag.stretch) { const l0 = loc(e.clientX, e.clientY, cvEl.getBoundingClientRect()), mp = st.map, s_ = drag.stretch; if (!mp || !st.mStr) return; s_.lx = l0.x; if (Math.abs(l0.x - s_.x) >= 3) drag.moved = true;   // (11/12 14:40) 여러 음 비율 늘이기 · 꾹 0.5초 뒤 = 더 미세(1/12)
        if (drag.moved || s_.base) { s_.last = (s_.base || 0) + (l0.x - s_.x) / Math.max(1, mp.w - mp.L) * mp.W8 * (s_.k || STR_K); st.mStr.move(s_.last); } return; }
      if (drag.gp) { const l0 = loc(e.clientX, e.clientY, cvEl.getBoundingClientRect()), G = drag.gp; G.ly = l0.y; if (Math.abs(l0.y - G.y) >= 3) drag.moved = true; if (!drag.moved && !G.semi) return;   // ↕ 바로 = 센트(손가락 1/4) · 꾹 0.5초 뒤 = 반음씩
        let c = (G.y - l0.y) * G.cpp; c = G.semi ? G.base + Math.round(c / 100 / 1) * 100 * 1 : G.base + c * STR_K; c = Math.round(Math.max(-1200, Math.min(1200, c)));
        if (!G.semi) c = Math.max(-100, Math.min(100, c));
        if (c !== G.ap && st.mStr && st.mStr.pitch) { const was = G.ap; st.mStr.pitch(c - was); G.ap = c; if (G.semi && c !== was) buzz(12); } return; }   // (11/12 15:57 사용자) 손가락의 1/4만큼만 — 세밀하게
      if (drag.barX) { const l0 = loc(e.clientX, e.clientY, cvEl.getBoundingClientRect()), mp = st.map; if (Math.abs(l0.x - drag.x0) >= 3) drag.moved = true;
        if (drag.moved && mp && st.onBarDragX) st.onBarDragX(Math.round((l0.x - drag.x0) / Math.max(1, mp.w - mp.L) * mp.W8 * 100) / 100, drag.edge, false); return; }
      if (drag.bar) { const r0 = cvEl.getBoundingClientRect(), l0 = loc(e.clientX, e.clientY, r0); if (drag.cpp == null) drag.cpp = st.kb.inv(drag.y0) - st.kb.inv(drag.y0 + 1); const k = Math.round((drag.y0 - l0.y) * drag.cpp / 100);
        if (k !== drag.k) { drag.k = k; drag.moved = true; if (st.onBarDrag) st.onBarDrag(k, false); } return; }
      if (drag.kb) { const r0 = cvEl.getBoundingClientRect(), l0 = loc(e.clientX, e.clientY, r0), m = Math.round(st.kb.inv(l0.y) / 100); if (m !== st.kbDown) { st.kbDown = m; tone(m); } return; }   // 건반 위로 밀면 따라 바뀜
      const dA = along(e) - drag.a, dB = across(e) - drag.b;
      if (drag.armed && drag.armed.mouse && !drag.moved) { const l0 = loc(e.clientX, e.clientY, cvEl.getBoundingClientRect()); if (Math.abs(l0.x - drag.armed.x) < 6) return; pauseNow(); st.msel = [drag.armed.t, drag.armed.t]; }
      if (drag.armed) { const l0 = loc(e.clientX, e.clientY, cvEl.getBoundingClientRect()), mp = st.map; if (!mp) return;   // 꾹 누른 채 끌기 = 여러 음 고르기
        if (!drag.moved && Math.abs(l0.x - drag.armed.x) < 12) return; drag.moved = true; armTip(false);
        const tx = (x) => mp.t0 + (Math.max(mp.L, Math.min(mp.w, x)) - mp.L) / Math.max(1, mp.w - mp.L) * mp.W8, a = drag.armed.t, b = tx(l0.x); st.msel = [Math.max(0, Math.min(a, b)), Math.max(a, b)];
        drag.lx = l0.x; edgeAuto(drag);   // (11/05 사용자) 손가락이 화면 가장자리에 닿으면 그래프가 저절로 밀려서 더 멀리까지 고를 수 있게
        if (!wrap.querySelector(".tfMulti")) multiSheet(wrap, cv, st, false, true); else if (st.onMSel) st.onMSel(); return; }
      // (11/13 19:28 사용자 '태블릿에서 가로로 쓸었는데 비스듬하면 세로로도 움직여 불편') 가로 이동을 우선: 세로가 가로의 2배 넘게 분명할 때만 위아래 이동 · 정하기 전 12px까지 지켜봄
      if (!drag.mode) { if (Math.max(Math.abs(dA), Math.abs(dB)) < 12) return; clearTimeout(drag.lp); st.hold = null; drag.mode = Math.abs(dB) > 1.35 * Math.abs(dA) ? "pitch" : "time"; if (drag.mode === "time") pauseNow(); }   // (11/26 사용자) 밀면 일시정지(11/25 '이어서 재생'은 되돌림)   // (11/14 19:38 사용자 '좌우 우선이 너무 강함 — 조금만 풀자') 2배 → 1.35배
      if (drag.mode === "time") { const nv = Math.max(0, drag.t - dA / span() * ((st.win || 6) / st.xz)), nw = performance.now();   // (11/14 22:14 사용자) 놓은 뒤 살짝 미끄러지게 — 빠르기(초/ms) 기록
        if (preview != null && drag.tm) { const dt_ = Math.max(1, nw - drag.tm); drag.tv = 0.7 * (drag.tv || 0) + 0.3 * ((nv - preview) / dt_); } drag.tm = nw; preview = nv; }
      else if (st.yz > 1) { const [lo, hi] = range(cv), per = (hi - lo) / st.yz / tall(), pv = st.yc; st.yc = (drag.yc ?? (lo + hi) / 2) + dB * per * (rot ? -1 : 1); { const c0 = st.yc; vClamp(st, st.backV || cv); if (st.yc !== c0) drag.yc = (drag.yc ?? (lo + hi) / 2) + (st.yc - c0); } st.panAt = Date.now(); st.ycT = null; vTrack(drag, "yc", pv, st.yc, per); }
      else { const [lo, hi] = range(cv), per = (hi - lo) / Math.min(1, st.yz || 1) / tall(), pv = st.yo || 0;   /* (12/11 코덱스 P2) 축소 땐 손가락만큼 따라오게 */ if (drag.yo == null) drag.yo = st.yo || 0; st.yo = drag.yo + dB * per * (rot ? -1 : 1); { const o0 = st.yo; vClamp(st, st.backV || cv); drag.yo += st.yo - o0; } vTrack(drag, "yo", pv, st.yo, per); }   // 확대 안 했을 때도 위아래로(곡 음역의 60%까지)
    });
    const end = (e) => { if (pts.size <= 1) wrap.classList.remove("tfTouch");
      if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId);
      if (pinch) { st.hold = null; if (pts.size === 0) { pinch = null; if (st.mMode && preview != null) { const t_ = preview; preview = null; try { seek(t_, true); } catch {} } } return; }
      if (!drag || drag.id !== e.pointerId) return; const d = drag; drag = null; clearTimeout(d.lp); st.hold = null;
      st.mSelecting = false; if (d.lp) clearTimeout(d.lp); st.mAct = "";
      if (d.stretch) { if (st.mStr) st.mStr.end(); return; }
      if (d.gp) { if (st.mStr && st.mStr.pitchEnd) st.mStr.pitchEnd(); return; }
      if (d.armed && d.armed.mouse && !d.moved) delete d.armed;   // 마우스로 빈 곳을 그냥 누름 = 평소처럼 재생/멈춤
      if (d.armed) { armTip(false); clearInterval(d.auto); d.auto = null; if (preview != null) { const t_ = preview; preview = null; try { seek(t_, true); } catch {} } if (d.moved) { if (st.advOn && st.mStr && st.msel) { const bs_ = barsIn(cv, st.msel[0], st.msel[1]); if (bs_.length) st.msel = [bs_[0].t0, bs_[bs_.length - 1].t1]; } if (st.onMSel) st.onMSel(); return; } if (d.armed.keep) return; st.msel = null; if (e.type === "pointerup" && !st.lyrEd) { if (st.notesHidden) st.noteShow = true; lastView = view; o.onAdd(d.armed.t); } return; }   // 숨긴 채 새 주석 = 주석 칸 보이기   // 끌지 않고 뗌 = 새 주석(예전과 같음)
      if (d.long) return;
      if (d.vBend) { st.vAct = null; st.dragging = false; if (!d.moved && e.type === "pointerup") { const now_ = Date.now(); if (st._vTap && st._vTap.k === d.key && now_ - st._vTap.at < 320) { G.TuneAdv.bendSet(st, cv, d.b, d.key, 0, true); st._vTap = null; } else st._vTap = { k: d.key, at: now_ }; } return; }   // 두 번 톡 = 구부림 없앰
      if (d.hArm) { clearTimeout(d.lp); st.hdlArmed = null; if (d.hArmed) { if (d.moved) learn("arr"); if (st.onBarDragXEnd) try { st.onBarDragXEnd(); } catch {} } else if (!d.cancel && e.type === "pointerup") undo("‹ › 화살표는 꾹 누른 채 좌우로 끌면 길이가 바뀌어요", null, 2500, "확인"); return; }
      if (d.selBody) { clearTimeout(d.lp); st.dragging = false;
        if (d.axis) learn(d.fine ? "fine" : "v");
        if (d.axis === "v" && st.onBarDragEnd) { try { st.onBarDragEnd(); } catch {} return; }
        if (d.axis || d.fine || e.type !== "pointerup") return;
        // (11/18 16:54 사용자) 두 번 톡 = 가까운 음에 착 없앰(자동 보정이 이미 함 · 필요하면 🧲 자석)   // 두 번 톡 = 가까운 음에 착
        st._bt = Date.now(); if (st.selSnd) st.selSnd(); return; }
      if (d.pen) { const raw = st.penPts || []; st.penPts = null;
        if (d.moved) { const dd = G.TuneAdv.addDraw(st, cv, raw); if (dd) undo(`그린 선으로 바꿨어요(${(dd.t1 - dd.t0).toFixed(1)}초) · ▶로 들어 보세요`, () => { try { G.TuneAdv.undoLast(st, cv); } catch {} }); else undo("조금 더 길게 그려 주세요(0.05초 넘게)"); }
        else if (raw[0]) { const hit = G.TuneAdv.drawAt(st, raw[0][0]); if (hit) { G.TuneAdv.removeDraw(st, cv, hit); undo("그린 선을 지웠어요", () => { try { G.TuneAdv.undoLast(st, cv); } catch {} }); } }
        return; }
      if (st.advOn && G.TuneAdv && st.uvbars && !d.mode && e.type === "pointerup" && isPaused()) {   // 고급 보정: 빗금 톡 = 이름 바꾸기(치찰음 → 호흡 → 아님)
        const le = loc(d.cx ?? e.clientX, d.cy ?? e.clientY, cvEl.getBoundingClientRect()), u = st.uvbars.find(x => le.x >= x.x0 - 4 && le.x <= x.x1 + 4 && Math.abs(le.y - x.y) <= x.h / 2 + 4);
        if (u && !(hitT(le) || hitBar(le))) { const k = G.TuneAdv.relabel(st, cv, u.u); showUv(k); return; } }
      if (d.kb) { toneOff(); st.kbDown = null; return; }
      if (!d.mode && !d.moved && e.type === "pointerup" && inLyr(loc(d.cx ?? e.clientX, d.cy ?? e.clientY, cvEl.getBoundingClientRect())) && inLyr(loc(e.clientX, e.clientY, cvEl.getBoundingClientRect()))) { lastTap = 0;   // 아래 가사창 톡 = 가사 메뉴(고르던 음·구간이 있으면 그것만 닫음)
        if (st.msel || st.mMode || (sheetClose && wrap.querySelector(".tfFix:not(.tfDock)"))) { if (sheetClose) sheetClose(); st.msel = null; st.mMode = false; st.mStr = null; return; } st.lyrMenu(); return; }
      if (d.lyr && !d.mode) { if (e.type === "pointerup") { if (st.mMode || st.msel) { if (sheetClose) sheetClose(); st.msel = null; st.mMode = false; st.mStr = null; lastTap = 0; } else { const p_ = loc(e.clientX, e.clientY, cvEl.getBoundingClientRect()); if (!lyrTextAt(p_) && !dashAt(p_)) tapPlay(e); } } return; }   // 구간을 골라 둔 채 톡 = 구간 해제만 · 아래 가사 톡 = 글 고치기
      if (st.mMode && !d.mode && e.type === "pointerup" && sheetClose && !st.advOn && st.msel && typeof o.onAdd === "function" && st.map) {   // (11/06 22:49 사용자) 기본 모드: 고른 구간 안을 톡 = 그 구간에 한마디(주석) 창 — 구간이 자동으로 들어감
        const lt = loc(d.cx ?? e.clientX, d.cy ?? e.clientY, cvEl.getBoundingClientRect()), tq = timeAt(st, lt.x), [ra, rb] = st.msel;
        if (tq != null && rb - ra >= 0.05 && tq >= ra && tq <= rb) { sheetClose(); lastTap = 0; pauseNow(); lastView = view; try { o.onAdd(ra, rb); } catch {} return; } }
      if (st.mMode && !d.mode && e.type === "pointerup" && sheetClose) { const le = loc(d.cx ?? e.clientX, d.cy ?? e.clientY, cvEl.getBoundingClientRect()), hb = st.tbars && typeof o.onFix === "function" ? (hitT(le) || hitBar(le)) : null;
        sheetClose(); lastTap = 0; if (hb) { st.msel = null; st.mMode = false; pauseNow(); fixSheet(wrap, cv, hb, o.onFix, getT, st); } return; }   // (11/12 16:06 사용자) 범위 고른 상태에서 음을 톡 = 범위 해제 + 그 음 바로 고르기
      if (st.msel && !wrap.querySelector(".tfMulti") && !d.mode && e.type === "pointerup") { st.msel = null; st.mMode = false; st.mStr = null; }   // (11/12 15:56 사용자) 범위 고른 뒤 빈 곳 톡 = 바로 해제(창이 없어도)   // (11/03 13:58 사용자) 여러 음 고르기 중 빈 곳 톡 = 끝내기 · (13:59) 끌기는 평소처럼 화면 이동, 다시 고르기는 꾹 누른 채 끌기
      if ((d.bar || d.barX) && !d.moved && e.type === "pointerup") st._bt = Date.now();
      if ((d.bar || d.barX) && !d.moved && e.type === "pointerup" && st.selSnd) { st.selSnd(); return; }   // 고른 막대 다시 톡 = 소리
      if (d.bar && st.onBarDragEnd) { try { st.onBarDragEnd(); } catch {} }
      if (d.barX && st.onBarDragXEnd) { try { st.onBarDragXEnd(); } catch {} }
      if (d.bar || d.barX || d.msel) return;   // 고른 막대를 위아래(음정)·좌우(타이밍)로 옮긴 것(재생/멈춤 아님)
      const onFlag_ = (() => { if (d.mode || e.type !== "pointerup" || !st.popNH || !st.popNH.length) return false; const lf = loc(e.clientX, e.clientY, cvEl.getBoundingClientRect()); return st.popNH.some(q => Math.hypot(lf.x - q.x, lf.y - q.y) <= 16); })();   // (11/26) 피드백 번호 위 톡은 번호가 먼저
      if (!onFlag_ && !d.mode && e.type === "pointerup" && typeof o.onFix === "function" && isPaused() && st.tbars) {   // 멈춘 상태에서 초록 정음 막대 톡 = 정음 고치기
        const le = loc(d.cx ?? e.clientX, d.cy ?? e.clientY, cvEl.getBoundingClientRect()), hb = hitT(le) || hitBar(le);   // (11/03 10:31 아이패드) 누른 자리(뗀 자리 아님) + 손가락 크기만큼 넉넉하게
        if (hb) { fixSheet(wrap, cv, hb, o.onFix, getT, st); return; } }
      if (editGo && !d.mode && e.type === "pointerup" && isPaused() && st.tbars) { const le = loc(d.cx ?? e.clientX, d.cy ?? e.clientY, cvEl.getBoundingClientRect()); if (hitT(le) || hitBar(le)) { editGo(); return; } }   // 멈춘 채 초록 막대 톡 = 음표 고치기 화면으로
      if (!d.mode && e.type === "pointerup" && wrap.querySelector(".tfFix:not(.tfDock)") && sheetClose && sheetClose._fix) {   // (11/23 사용자 '2') 고급 모드도 음표 고른 채 빈 곳 톡 = 선택 해제만(재생은 다음 톡부터) — 11/09 '다시 재생' 되돌림   // (11/03 02:02 사용자) 고치기 창이 떠 있으면 빈 곳 톡 = 창 닫기(재생/멈춤 아님) · 다른 막대는 위에서 바로 바뀜
        const le = loc(d.cx ?? e.clientX, d.cy ?? e.clientY, cvEl.getBoundingClientRect()), onBar = hitT(le) || hitBar(le);
        if (!onBar) { sheetClose(); lastTap = 0; return; } }
      if (!d.mode && e.type === "pointerup" && st.popNH && st.popNH.length) { const le = loc(e.clientX, e.clientY, cvEl.getBoundingClientRect()), h = st.popNH.find(q => Math.hypot(le.x - q.x, le.y - q.y) <= 16);   // 번호 톡 = 그 말풍선(고급은 고치기·지우기 버튼)
        if (h) { lastTap = 0; if (typeof o.onNote === "function") { pauseNow(); st.popPin = null; lastView = view; o.onNote(h.n); return; }   // (11/26 사용자 '핸들을 누르면 피드백 수정') 고칠 수 있는 화면이면 바로 고치기 창
          st.popPin = st.popPin && st.popPin.k === h.k ? null : { k: h.k, until: performance.now() + 4000 }; return; } }
      if (!d.mode && e.type === "pointerup" && st.popPin) { st.popPin = null; lastTap = 0; return; }   // 떠 있는 말풍선은 빈 곳 톡으로 닫기
      if (!d.mode && e.type === "pointerup" && typeof o.onNote === "function") { const r = cvEl.getBoundingClientRect(), le = loc(e.clientX, e.clientY, r), hn = d.h0 || hitNote(st, le.x, le.y);   /* 누를 때 맞은 칸 우선(떼는 사이 칸이 바뀌어도) */ if (hn) { pauseNow(); if (hn.del) { o.onDelNote && o.onDelNote(hn.n); } else { lastView = view; o.onNote(hn.n); } return; } }
      if (d.mode === "pitch" && d.vk && d.vtm && performance.now() - d.vtm < 80 && Math.abs(d.vv || 0) > 0.06 * d.vper) {   // (11/14 22:19 사용자) 위아래 밀기도 곡 서랍 정도의 관성(놓을 때 빠르기의 절반)
        const gl = vGlide = { k: d.vk, v: d.vv * 0.5, per: d.vper, last: performance.now() };
        const step = () => { if (vGlide !== gl) return; const n = performance.now(), dt = Math.min(50, n - gl.last); gl.last = n; let nv = (st[gl.k] || 0) + gl.v * dt;
          if (gl.k === "yc") st.panAt = Date.now();
          st[gl.k] = nv; vClamp(st, st.backV || cv); if (st[gl.k] !== nv) gl.v = 0; gl.v *= Math.pow(0.94, dt / 16); if (Math.abs(gl.v) < 0.015 * gl.per) { vGlide = null; return; } requestAnimationFrame(step); }; requestAnimationFrame(step); return; }
      if (d.mode === "time") {   // 이동만, 재생은 안 함 · (11/14 22:14 사용자 '곡 서랍 정도의 관성') 놓을 때 빠르기의 절반으로 미끄러지다 멈춘 자리로
        const spp = ((st.win || 6) / st.xz) / Math.max(1, span()), fresh = d.tm && performance.now() - d.tm < 80;
        if (fresh && Math.abs(d.tv || 0) > 0.06 * spp && preview != null) { const gl = tGlide = { v: d.tv * 0.5, last: performance.now() };
          const step = () => { if (tGlide !== gl) return; const n = performance.now(), dt = Math.min(50, n - gl.last); gl.last = n; preview = Math.max(0, preview + gl.v * dt); gl.v *= Math.pow(0.94, dt / 16);
            if (Math.abs(gl.v) < 0.015 * spp || preview <= 0) { tGlide = null; const t = preview; preview = null; st.stopAt = 0; seek(t, true); return; } requestAnimationFrame(step); }; requestAnimationFrame(step); return; }
        const t = preview; preview = null; if (t != null) { st.stopAt = 0; seek(t, true); } return; }
      if (!d.mode && e.type === "pointerup") tapPlay(e);
    };
    // ── (11/06 사용자 '고급 보정 ③ 마우스 모드') 블루투스 마우스·트랙패드: 따로 켜지 않고 마우스를 쓰면 바로 ──
    let mouseHi = false;
    const mouseHello = () => { if (mouseHi) return; mouseHi = true; try { if (localStorage.getItem("tune_mouse_tip_v1") === "1") return; localStorage.setItem("tune_mouse_tip_v1", "1"); } catch {}
      undo("🖱 마우스: 휠 = 앞뒤 이동 · Ctrl+휠 = 확대 · 빈 곳 끌기 = 여러 음 고르기 · 우클릭 = 메뉴 · Alt+끌기 = 미세 · ↑↓ 반음 · 스페이스 = 재생", null, 7000, "확인"); };
    cvEl.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse") mouseHello(); }, true);
    cvEl.addEventListener("wheel", (e) => { e.preventDefault(); mouseHello();
      if (e.ctrlKey || e.metaKey) { st.xz = Math.max(1, Math.min(4, (st.xz || 1) * Math.exp(-e.deltaY * 0.004))); return; }   // 트랙패드 꼬집기도 여기로 옴
      if (e.altKey) { st.yz = Math.max(YZ_MIN, Math.min(12, (st.yz || 1) * Math.exp(-e.deltaY * 0.004))); if (st.yz > 1 && st.yc == null) { const f = fitAt(cv, +getT() || 0, 0); st.yc = f ? f[2] : null; } return; }
      const dd = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY, W = (st.win || 6) / (st.xz || 1), px = e.deltaMode === 1 ? dd * 16 : dd;
      // (11/10 12:44 사용자 '맥북 크롬에서 오늘의 베스트 전체화면이 왼쪽으로만 스크롤') 재생기가 옮긴 시각을 조금 앞쪽으로 맞추면(mp3 찾기) 다음 휠이 그 값에서 다시 더해 오른쪽은 제자리·왼쪽만 감 → 휠이 이어지는 동안엔 내가 가려던 시각을 기준으로 더함
      const now_ = Date.now(), base = st.wheelT != null && now_ - (st.wheelAt || 0) < 400 ? st.wheelT : (+getT() || 0);
      const nt = Math.max(0, Math.min(endT(), base + px / span() * W)); st.wheelT = nt; st.wheelAt = now_; st.panAt = 0; try { seek(nt, isPaused()); } catch {} }, { passive: false });
    const mouseHover = (e) => { if (!st.map || !st.kb) return; const l0 = loc(e.clientX, e.clientY, cvEl.getBoundingClientRect()), H_ = st.hdl, onH = H_ && [H_.l, H_.r].some(c => c && Math.hypot(l0.x - c.x, l0.y - c.y) <= c.r);
      const hb = l0.x >= st.kb.L ? (hitT(l0) || hitBar(l0)) : null, onSel = hb && st.sel && Math.abs(hb.t0 - st.sel.t0) < 0.02;
      cvEl.style.cursor = inLyr(l0) ? "pointer" : st.penTool ? "crosshair" : onH ? "ew-resize" : onSel ? "grab" : hb ? "pointer" : l0.x < st.kb.L ? "pointer" : st.advOn ? "text" : "default"; };
    cvEl.addEventListener("contextmenu", (e) => { if (st.backV) return;   // 우클릭: 음 위면 그 음을 고르고 작은 메뉴(가까운 음에 맞춤·나누기·원본으로)
      if (st.lyrEd || !st.advOn || typeof o.onFix !== "function") return; const l0 = loc(e.clientX, e.clientY, cvEl.getBoundingClientRect()), hb = hitT(l0) || hitBar(l0); if (!hb) return;
      pauseNow(); if (!(st.sel && Math.abs(hb.t0 - st.sel.t0) < 0.02)) { try { fixSheet(wrap, cv, hb, o.onFix, getT, st); } catch {} }
      wrap.querySelectorAll(".tfCtx").forEach(x => x.remove()); const mn = document.createElement("div"); mn.className = "tfCtx"; mn.setAttribute("role", "menu");
      const r0 = wrap.getBoundingClientRect(); mn.style.left = Math.min(r0.width - 190, e.clientX - r0.left) + "px"; mn.style.top = Math.min(r0.height - 150, e.clientY - r0.top) + "px";
      mn.innerHTML = `<button type="button" data-c="snap">🧲 가까운 음에 맞춤</button><button type="button" data-c="cut">✂ 여기서 나누기</button><button type="button" data-c="org">원본으로</button>`;
      const shut = () => { mn.remove(); document.removeEventListener("pointerdown", away, true); }, away = (ev) => { if (!mn.contains(ev.target)) shut(); };
      mn.querySelectorAll("[data-c]").forEach(b => b.onclick = () => { const c = b.dataset.c; shut(); setTimeout(() => { const fx = wrap.querySelector(".tfFix:not(.tfDock)"); if (!fx) return;
        if (c === "snap") { try { st.snapNote && st.snapNote(); } catch {} } else if (c === "cut") { const tt = timeAt(st, l0.x); try { seek(tt, true); } catch {} setTimeout(() => fx.querySelector("[data-cut]")?.click(), 60); } else fx.querySelector("[data-r]")?.click(); }, 30); });
      wrap.appendChild(mn); setTimeout(() => document.addEventListener("pointerdown", away, true), 0); });
    st.onKey = (e) => { if (st.backV && e.key !== " " && e.code !== "Space" && e.key !== "Escape") return;   // 키보드(블루투스 키보드·맥): 스페이스 재생 · ↑↓ 반음(Alt면 미세) · ←→ 2초 · Ctrl+Z 되돌리기 · Esc 창 닫기
      if (!wrap.isConnected) return; const tg = e.target; if (tg && (tg.tagName === "INPUT" || tg.tagName === "TEXTAREA" || tg.isContentEditable)) return;
      const fx = wrap.querySelector(".tfFix:not(.tfDock):not(.tfMulti)"), k = e.key;
      if (k === " ") { e.preventDefault(); toggle(); return; }
      if ((k === "ArrowUp" || k === "ArrowDown") && fx && st.stepSel) { e.preventDefault(); st.stepSel((k === "ArrowUp" ? 1 : -1) * (e.altKey ? 0.05 : 1)); return; }
      if (k === "ArrowLeft" || k === "ArrowRight") { e.preventDefault(); const nt = Math.max(0, Math.min(endT(), (+getT() || 0) + (k === "ArrowLeft" ? -DT_JUMP : DT_JUMP))); try { seek(nt, isPaused()); } catch {} return; }
      if ((e.ctrlKey || e.metaKey) && (k === "z" || k === "Z" || k === "y")) { const redo = k === "y" || e.shiftKey; const b = wrap.querySelector(`[data-ur="${redo ? 1 : -1}"]`); if (b && !b.disabled) { e.preventDefault(); b.click(); } return; }
      if (k === "Escape" && sheetClose) { e.preventDefault(); try { sheetClose(); } catch {} } };
    document.addEventListener("keydown", st.onKey);
    cvEl.addEventListener("pointerup", end); cvEl.addEventListener("pointercancel", (e) => { preview = null; end(e); });
    const ldEl = document.createElement("div"); ldEl.className = "tfLoad"; ldEl.setAttribute("aria-live", "polite"); ldEl.innerHTML = `<div class="tfTipH"><span class="tfHg" aria-label="소리 불러오는 중">⏳</span><span>[Tip]</span><span class="tfPn">톡 하면 닫혀요</span></div><p class="tfTip"></p>`;   // (11/03 11:39 사용자) 큰 돌림표·💡 빼고 작은 모래시계 + [Tip](11/03 11:40)
    const ldTips = fsTips(o); let tipI = -1, ldOn = false; wrap.querySelector(".tfCvBox").appendChild(ldEl);
    // (11/03 14:47 사용자) 팁 창이 떠 있는 동안(사라지는 중 포함) 아래 화면은 눌리지 않음 · 창이든 바깥이든 톡 = 바로 닫힘(페이드 없이)
    //   누른 채 끌기(창이 따라 움직임)·0.6초 넘게 꾹 = 붙잡음(저절로 안 사라짐) · 안 건드리면 다 불러온 뒤 2초 보이고 1.8초 페이드 · 팁은 한 번에 하나, 아무거나
    const LD_LINGER = 1000, LD_LONG = 600, LD_FADE = 1300;   /* (11/03 15:02 사용자) 대기 1초 · (15:13) 전체화면 팁 창만 페이드 1.3초 */
    let ldPin = false, ldDown = 0, ldShown = false, ldLinger = 0, ldWas = false, ldG = null, ldFadeTo = 0, ldDis = false, ldEat = 0;
    const ldShut = () => { ldPin = false; ldLinger = 0; ldFadeTo = 0; ldDown = 0; ldG = null; ldDis = true; ldEl.classList.add("now"); ldEl.classList.remove("fd"); setTimeout(() => ldEl.classList.remove("now"), 80); };
    ldEl.addEventListener("pointerdown", (e) => { e.stopPropagation(); e.preventDefault(); const fading = !ldShown && performance.now() < ldFadeTo; if (!ldShown && !fading) return; ldDown = performance.now();   // (11/03 14:57 사용자) 사라지는 중에 팁 창을 누르면 다시 또렷해지며 고정
      ldG = { x: e.clientX, y: e.clientY, dx: +ldEl.dataset.dx || 0, dy: +ldEl.dataset.dy || 0, moved: false, fading }; if (fading) { ldPin = true; ldFadeTo = 0; } ldLinger = 0; try { ldEl.setPointerCapture(e.pointerId); } catch {} });
    ldEl.addEventListener("pointermove", (e) => { if (!ldDown || !ldG) return; e.stopPropagation(); const ax = e.clientX - ldG.x, ay = e.clientY - ldG.y; if (!ldG.moved && Math.hypot(ax, ay) < 6) return; ldG.moved = true;
      const dx = ldG.dx + (rot ? ay : ax), dy = ldG.dy + (rot ? -ax : ay); ldEl.dataset.dx = dx; ldEl.dataset.dy = dy; ldEl.style.setProperty("--dx", dx + "px"); ldEl.style.setProperty("--dy", dy + "px"); });   // 돌린 화면에서도 손가락 방향대로
    const ldUp = (e) => { e.stopPropagation(); if (!ldDown) return; const long = performance.now() - ldDown >= LD_LONG, moved = !!(ldG && ldG.moved), fromFade = !!(ldG && ldG.fading); ldDown = 0; ldG = null;
      if (moved || long || fromFade) { ldPin = true; return; } ldShut(); };   // 톡 = 바로 닫기
    ldEl.addEventListener("pointerup", ldUp); ldEl.addEventListener("pointercancel", (e) => { ldDown = 0; ldG = null; ldPin = true; e.stopPropagation(); });
    // 창이 떠 있으면 아래 화면 터치는 '창 닫기'로만(버튼·그래프에 안 닿음)
    let ldQ = null, ldRe = false;   // (11/03 15:04 사용자) 소리 불러오는 중에 아래를 누르면: 기억해 뒀다가 다 불러오는 순간 창을 닫고 그 자리를 대신 눌러 줌
    const ldReplay = (q) => { const t = q && q.t; if (!t || !t.isConnected) return; const o = { bubbles: true, cancelable: true, clientX: q.x, clientY: q.y, pointerId: 9999, pointerType: q.pt || "touch", isPrimary: true }; ldRe = true;
      try { t.dispatchEvent(new PointerEvent("pointerdown", o)); t.dispatchEvent(new PointerEvent("pointerup", o)); } catch {} try { t.dispatchEvent(new MouseEvent("click", o)); } catch {} ldRe = false; };
    // (11/03 15:10 사용자) 창이 떠 있어도 끌기(시간 이동·스크롤)는 그대로 됨 · 톡(누르고 바로 뗌)만 붙잡음:
    //   불러오는 중 톡 = 기억했다가 다 불러오는 순간 창을 닫고 그 자리를 대신 눌러 줌 · 다 불러온 뒤 톡 = 창만 닫힘 · 사라지는 동안은 아래가 그대로 눌림
    // (11/03 17:23 사용자 C안) 전체화면에선 팁을 그래프 위 박스 대신 아래 안내 문구 자리에 한 줄로 — 그래프를 가리지 않고 터치도 막지 않음
    const TIP_LINE = true; let tlOn = false, tlEl = null;
    // (11/03 18:06 사용자) 이 화면은 팁 UI 전의 '소리 불러오는 중…' 표시로 되돌림(돌림표 + 문구, 터치 안 막음, 소리가 나오면 바로 사라짐) — 팁은 아래 [💡 팁 보기]로만
    const OLD_LOAD = true, ldOld = document.createElement("div"); ldOld.className = "tfLoadOld"; ldOld.setAttribute("aria-live", "polite"); ldOld.innerHTML = `<i></i><b>노래 불러오는 중…</b><small>긴 곡은 처음 한 번 조금 걸려요</small>`;
    { const cb = wrap.querySelector(".tfCvBox"); if (cb) cb.appendChild(ldOld); }
    const openTips = (k) => { const L = ldTips.map(t => t.text()); if (!L.length) return; if (G.Brand && G.Brand.tipSheet) G.Brand.tipSheet(L, k >= 0 ? k : 0, wrap.querySelector(".tfBox") || wrap); };   // 돌린 화면 안에 띄워 같은 방향으로
    { const hint = wrap.querySelector(".tfHint"); if (hint && ldTips.length && G.Brand && G.Brand.tipSheet) { const tb = document.createElement("button"); tb.type = "button"; tb.className = "tfTipsBtn"; tb.textContent = "💡 팁 보기"; tb.addEventListener("pointerdown", (e) => e.stopPropagation()); tb.onclick = () => openTips(-1); const ctl = stu && wrap.querySelector(".tfCtl"); if (ctl) { ctl.appendChild(tb); hint.remove(); } else hint.appendChild(tb); } }   // (12/11) 수강생 화면: 설명 글은 팁 보기로 갈음 — 버튼은 보정 전/후 옆 한 줄   // 언제든 팁 목록 · (12/10 사용자 '공유 화면 팁 보기는 기능이 없어 삭제') 팁 창(Brand.tipSheet)이 없는 화면(공유 링크)은 버튼을 안 만듦
    const tipLine = (v) => { const bot = wrap.querySelector(".tfBot"), hint = bot && bot.querySelector(".tfHint"); if (!bot || !hint) return;
      if (!tlEl) { tlEl = document.createElement("span"); tlEl.className = "tfTipLine"; tlEl.setAttribute("aria-live", "polite"); tlEl.setAttribute("role", "button"); tlEl.innerHTML = "<b>⏳ [Tip]</b> <span></span>"; bot.appendChild(tlEl);
        tlEl.addEventListener("pointerdown", (e) => e.stopPropagation()); tlEl.onclick = () => openTips(tipI); }   // (11/03 17:28 사용자) 아래 팁 한 줄 톡 = 팁 목록
      if (v && !tlOn) { const rb = bot.getBoundingClientRect(), rh = hint.getBoundingClientRect(); const R = rot ? { left: rh.top - rb.top, top: rb.right - rh.right, width: rh.height, height: rh.width } : { left: rh.left - rb.left, top: rh.top - rb.top, width: rh.width, height: rh.height };
        Object.assign(tlEl.style, { left: R.left + "px", top: R.top + "px", width: Math.max(R.width, 200) + "px", minHeight: R.height + "px" }); }
      if (v !== tlOn) { tlOn = v; tlEl.classList.toggle("on", v); bot.classList.toggle("tipOn", v); } };
    let ldTap = null;
    wrap.addEventListener("pointerdown", (e) => { if (ldRe || !ldShown || ldEl.contains(e.target)) { ldTap = null; return; } ldTap = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.target, pt: e.pointerType, moved: false }; }, true);
    wrap.addEventListener("pointermove", (e) => { if (ldTap && e.pointerId === ldTap.id && Math.hypot(e.clientX - ldTap.x, e.clientY - ldTap.y) > 8) ldTap.moved = true; }, true);
    wrap.addEventListener("pointerup", (e) => { const q = ldTap; if (ldRe || !q || e.pointerId !== q.id) return; ldTap = null; if (q.moved || !ldShown) return;
      // (11/03 17:22 사용자) 그래프 빈 곳·재생 버튼 톡 = 창은 바로 사라지고 재생은 막지 않음: 불러오는 중이면 이미 재생이 시작되는 중이라 창만 닫고(멈춤으로 안 바뀜), 다 불러온 뒤면 원래대로 재생/멈춤
      const main = q.t === cvEl || (ppB && ppB.contains(q.t));
      if (main && !ldWas) { ldShut(); return; }
      e.stopPropagation(); ldEat = performance.now() + 700;   // 톡: 아래에는 '취소'로 알려 정리(재생/멈춤 안 됨)
      try { q.t.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true, pointerId: e.pointerId, clientX: e.clientX, clientY: e.clientY })); } catch {}
      if (ldWas && !main) { ldQ = q; return; } ldShut(); }, true);   // (11/03 15:18 사용자) 불러오는 중 그래프 빈 곳 톡 = 창만 닫고 재생은 그대로 이어짐(재생/멈춤을 다시 누른 걸로 치지 않음)
    wrap.addEventListener("click", (e) => { if (!ldRe && performance.now() < ldEat) { e.stopPropagation(); e.preventDefault(); } }, true);
    const loop = () => { if (!wrap.isConnected) return;
      if (stu && !st.waitAt && performance.now() - (st._midAt || 0) > 700) { const pz = isPaused(); if (pz !== mid.classList.contains("stay")) { if (pz) showMid("pause"); else mid.className = "tfMid"; } }   // (12/11 코덱스 P2) 곡이 저절로 끝나 멈춤 등 — 가운데 ▶를 실제 재생 상태에 맞춤
      if (st.urTick) st.urTick();
      if (st.stopAt && !isPaused() && (+getT() || 0) >= st.stopAt) { st.stopAt = 0; toggle(); }   // 🎤 목소리 듣기: 그 음 끝에서 멈춤
      { const w = st.waitAt ? performance.now() - st.waitAt : 0, on = !!st.waitAt && isPaused() && w > 350 && w < 45000; if (st.waitAt && (!isPaused() || w >= 45000)) st.waitAt = 0; if (!on) { if (ldQ && ldWas) { const q = ldQ; ldQ = null; ldShut(); ldDis = false; setTimeout(() => ldReplay(q), 0); } else if (ldWas && (ldShown || tlOn) && !ldPin && !ldDis) ldLinger = performance.now() + LD_LINGER; ldDis = false; } else ldLinger = 0; ldWas = on; const vis = (on && !ldDis) || ldPin || ldDown > 0 || performance.now() < ldLinger;
        if (vis && !ldShown && !ldEl.classList.contains("on")) { ldEl.dataset.dx = ldEl.dataset.dy = 0; ldEl.style.setProperty("--dx", "0px"); ldEl.style.setProperty("--dy", "0px"); }   /* 새로 뜰 땐 제자리 */ if (ldShown && !vis && !ldEl.classList.contains("now")) ldFadeTo = performance.now() + LD_FADE; ldEl.classList.toggle("on", vis && !TIP_LINE); ldEl.classList.toggle("pin", ldPin); ldEl.classList.toggle("fd", !TIP_LINE && !vis && performance.now() < ldFadeTo); ldEl.classList.toggle("tipOnly", !on); ldShown = vis && !TIP_LINE;
        if (TIP_LINE && !OLD_LOAD) tipLine(vis);
        if (OLD_LOAD) ldOld.classList.toggle("on", on); if (ppB) ppB.classList.toggle("ld", on);
        if (vis && ldTips.length && !ldOn) {   // 새로 뜰 때 팁 하나(아무거나, 바로 전 것과는 다르게) — 떠 있는 동안엔 안 바뀜
          let k = Math.floor(Math.random() * ldTips.length); if (ldTips.length > 1 && k === tipI) k = (k + 1 + Math.floor(Math.random() * (ldTips.length - 1))) % ldTips.length; tipI = k;
          ldEl.querySelector(".tfTip").textContent = ldTips[k].text(); if (tlEl) tlEl.querySelector("span").textContent = ldTips[k].text(); } ldOn = vis; }
      if (nChip) {   // 강사 화면 + 보정본 + 주석 있음 → 주석 칸 숨기고 [💬 주석 N] · 숨긴 주석 자리를 지날 때 버튼이 반짝(11/03 16:55 사용자)
        const ns = typeof o.notes === "function" ? (o.notes() || []) : [], tNow = +getT() || 0, pm = !!o.teacher && ns.length > 0 && (typeof o.mode === "function" ? o.mode() === "p" : false);
        st.notesHidden = (pm && !st.noteShow) || (!!st.advOn && ns.length > 0); const chipOn0 = pm && !st.advOn, nb_ = st.nbB, chipOn = chipOn0 && !nb_; st._chipOn = chipOn0; if (nChip.hidden === chipOn) nChip.hidden = !chipOn;
        if (nb_) { const sh = ns.length > 0 && (!!st.advOn || chipOn0); if (nb_.hidden === sh) nb_.hidden = !sh; nb_.classList.toggle("on", !!st.noteShow); nb_.setAttribute("aria-pressed", st.noteShow ? "true" : "false"); if (nb_.textContent !== st.fbLab()) nb_.textContent = st.fbLab(); nb_.classList.toggle("blink", chipOn0 && st.notesHidden && ns.some(n => tNow >= +n.t0 - 0.3 && tNow <= Math.max(+n.t1 || 0, +n.t0 + 1.5))); }   // (11/05 사용자 '확인|보정') 보정 모드 = 주석·고친 양 줄을 접어 그래프를 크게
        if (chipOn) { const cnt = String(ns.length), bE = nChip.querySelector("b"); if (bE.textContent !== cnt) bE.textContent = cnt; nChip.classList.toggle("on", st.noteShow); const lE = nChip.querySelector(".tfNcL"); if (lE && lE.textContent !== st.fbLab()) lE.textContent = st.fbLab();
          nChip.classList.toggle("blink", st.notesHidden && ns.some(n => tNow >= +n.t0 - 0.3 && tNow <= Math.max(+n.t1 || 0, +n.t0 + 1.5))); }
        else nChip.classList.remove("blink"); }
      try { popSync(); } catch (e) { console.warn("주석 말풍선", e); }
      { const kx = st.map && st.map.L ? Math.round(st.map.L) + 8 : 0; if (kx && st._kx !== kx) { st._kx = kx; const kb = wrap.querySelector(".tfKey"); if (kb) kb.style.left = kx + "px"; } }
      { const ln_ = st._lane || 0; if (st._lnK !== ln_) { st._lnK = ln_; const kb = wrap.querySelector(".tfKey"); if (kb) kb.style.marginTop = ln_ + "px"; } }   // (12/31) 고친 양 줄이 위에 있으면 키 단추는 그 아래   // (12/14 사용자 '키와조는 왼쪽 상단 피아노 옆')
      if (ppB) { const s = ppB.classList.contains("ld") ? "⏳" : isPaused() ? "▶" : "❚❚"; if (ppB.textContent !== s) { ppB.textContent = s; ppB.setAttribute("aria-label", isPaused() ? "재생" : "일시정지"); } } const t = preview ?? smT(+getT() || 0); if (st.backV) { draw(cvEl, st.backV, t, (st.backV.levels || []).length ? +getLv() || 0 : 0, st); st.tbars = []; st.tebars = []; st.uvbars = []; st.qHit = null; st.cutHit = null; } else draw(cvEl, cv, t, +getLv() || 0, st); mid.style.visibility = st.hits && st.hits.length ? "hidden" : "";
      tm.textContent = fmt(t);   // (11/11 사용자) 현재 위치 시간은 기본·고급 모두 보임 · 배율(×1.4) 표시는 뺌
      { const show = st.gapNext != null && st.gapNext - t > 2; if (skipB.classList.contains("off") === show) skipB.classList.toggle("off", !show); }   // (11/03 16:19 사용자) 사라질 땐 1.8초 페이드
      if (hasAb) { const m = o.mode ? o.mode() : "p"; wrap.querySelectorAll("[data-m]").forEach(b => b.classList.toggle("on", b.dataset.m === m)); const pe = wrap.querySelector(".tfAdvPv"); if (pe && pe.hidden !== (m === "o")) pe.hidden = m === "o"; }   // 원음을 듣는 중엔 미리듣기 표시 숨김
      requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  // 뒤로 가기: 열린 전체화면만 닫고, 앱 쪽 뒤로 가기 처리는 건너뛰게 e.tuneClosed 표시(선생님 앱 popstate가 확인)
  let fsClose = null, skipPop = false, sheetClose = null;
  const dropL = () => { try { return G.Brand && G.Brand.dropLayers ? G.Brand.dropLayers() : 0; } catch { return 0; } };
  if (typeof G.addEventListener === "function") G.addEventListener("popstate", (e) => {
    if (e && (e.layerClosed || e.jkSkip)) return;   // 맨 위 작은 창(Brand.layer)만 닫힘 · 칸 비우기(11/09) — 고치기 창·전체화면은 그대로
    if (skipPop) { skipPop = false; try { e.tuneClosed = true; } catch {} return; }
    if (sheetClose) { sheetClose(true); try { e.tuneClosed = true; } catch {} return; }   // 주석 창이 열려 있으면 그것만 닫음
    if (fsClose) { fsClose(); try { e.tuneClosed = true; } catch {} }
  });
  async function load(url) { const r = await fetch(url); if (!r.ok) throw new Error("음정선을 못 불러왔어요"); const j = await r.json(); return j && Array.isArray(j.pts) ? j : null; }
  const legend = (withCorr) => `<div class="tuneLeg"><span><i style="background:#29c9e6"></i>부른 음정</span>${withCorr ? `<span><i style="background:#ffaa00"></i>보정 후</span><span><i style="background:#f472b6"></i>고친 곳</span>` : ""}<span><i style="background:#ff9f5a;width:3px;height:11px"></i>지금</span></div>`;
  const css = `#tuneFs{position:fixed;inset:0;z-index:9999;background:rgba(8,10,13,.96)}#tuneFs .tfBox{position:absolute;left:50%;top:50%;display:flex;flex-direction:column;background:#0e1116;color:#eceff3;box-sizing:border-box;padding:8px 12px calc(8px + env(safe-area-inset-bottom))}
#tuneFs .tfTop .tfKey{order:3}#tuneFs .tfTop .tfTheme{order:3}#tuneFs .tfTop .tfBackB.on{background:#6d4bd8!important;border-color:#8f74f0!important;color:#fff!important}#tuneFs.tfBackOn:not(.tfBackE) .tfMulti,#tuneFs.tfBackOn:not(.tfBackE) .tfFix{display:none}#tuneFs .tfTop .tfLyrV{order:3;flex:none;margin:0 0 0 6px;min-height:0;height:30px;padding:0 9px;border-radius:15px;border:1px solid #3a3f49;background:#1b1f27;color:#9aa3b2;font-size:12.5px;font-weight:700;white-space:nowrap}#tuneFs .tfTop .tfLyrV.on{color:#eceff3;border-color:#8fd3a8}#tuneFs.lt .tfTop .tfLyrV{background:#e3e6ea;color:#6a7280;border-color:#b4bac4}#tuneFs.lt .tfTop .tfLyrV.on{background:#fff;color:#1f2530;border-color:#3f9a63}#tuneFs .tfLyrDn{position:absolute;right:8px;bottom:90px;z-index:6;width:auto;flex:none;min-height:0;height:40px;margin:0;padding:0 16px;border:0;border-radius:20px;background:#ffb86b;color:#1a1206;font-size:15px;font-weight:800;white-space:nowrap;box-shadow:0 3px 12px rgba(0,0,0,.3)}#tuneFs .tfLyrMn{position:absolute;inset:0;z-index:32}#tuneFs .tfLyrMn>div{position:absolute;transform:translateX(-50%);box-sizing:border-box;overflow-y:auto;min-width:188px;padding:6px;border-radius:14px;background:#1d2330;border:1px solid #3b4250;box-shadow:0 8px 26px rgba(0,0,0,.4)}#tuneFs .tfLyrMn button{display:block;width:100%;height:46px;min-height:0;margin:0;padding:0 14px;border:0;border-radius:10px;background:transparent;color:#eceff3;font-size:16px;font-weight:700;text-align:left;white-space:nowrap}#tuneFs .tfLyrMn button+button{border-top:1px solid #3b4250;border-radius:0 0 10px 10px}#tuneFs.lt .tfLyrMn>div{background:#fff;border-color:#b4bac4}#tuneFs.lt .tfLyrMn button{color:#1f2530}#tuneFs.lt .tfLyrMn button+button{border-color:#dfe2e6}#tuneFs .tfTop .tfLyrB{order:3;flex:none;margin:0 0 0 6px;min-height:0;height:30px;padding:0 9px;border-radius:15px;border:1px solid #3a3f49;background:#1b1f27;color:#eceff3;font-size:12.5px;font-weight:700}#tuneFs .tfTop .tfLyrB.on{background:#ffb86b;color:#1a1206;border-color:#ffb86b}#tuneFs.lt .tfTop .tfLyrB:not(.on){background:#fff;color:#1f2530;border-color:#c9ced8}#tuneFs.lyrEdOn .tfPop{display:none!important}#tuneFs.lyrEdOn:has(.tfMulti) .tfLyrH{display:none}#tuneFs .tfLyrT{position:absolute;left:50%;top:50px;transform:translateX(-50%);z-index:8;width:min(92%,440px);box-sizing:border-box;padding:10px;border-radius:14px;background:#171b22;border:1.5px solid #ffb86b;box-shadow:0 8px 26px rgba(0,0,0,.4)}#tuneFs .tfLyrT input{width:100%;box-sizing:border-box;height:44px;margin:0;padding:0 12px;border-radius:10px;border:1px solid #3b4250;background:#0f1218;color:#fff;font-size:17px}#tuneFs .tfLyrT .r{display:flex;gap:8px;margin-top:8px}#tuneFs .tfLyrT button{flex:1;height:40px;min-height:0;margin:0;border-radius:10px;border:1px solid #3b4250;background:#232936;color:#eceff3;font-size:15px;font-weight:700}#tuneFs .tfLyrT button[data-c="1"]{background:#ffb86b;border-color:#ffb86b;color:#1a1206}#tuneFs.lt .tfLyrT{background:#fff}#tuneFs.lt .tfLyrT input{background:#f4f5f7;color:#1c2027;border-color:#b4bac4}#tuneFs.lt .tfLyrT button[data-c="0"]{background:#e3e6ea;color:#1f2530;border-color:#b4bac4}#tuneFs .tfLyrP{position:absolute;left:50%;top:42%;transform:translate(-50%,-50%);z-index:31;max-width:86%;padding:14px 20px;border-radius:16px;background:rgba(24,29,37,.95);color:#fff;font-size:16px;font-weight:700;text-align:center;word-break:keep-all;width:max-content;box-shadow:0 6px 24px rgba(0,0,0,.35);pointer-events:none}#tuneFs .tfLyrH{position:absolute;left:50%;top:56px;white-space:nowrap;transform:translateX(-50%);z-index:6;max-width:92%;padding:6px 12px;border-radius:12px;background:rgba(255,184,107,.95);color:#1a1206;font-size:12.5px;font-weight:700;text-align:center;pointer-events:none}#tuneFs .tfTheme{flex:none;margin:0 0 0 6px;min-height:0;height:30px;width:34px;padding:0;border-radius:15px;border:1px solid #3a3f49;background:#141821;color:#ffd27a;font-size:15px;line-height:1}/* (12/02 사용자 '라이트모드 배경 좀 더 짙은 회색') 한 단계 짙게 */#tuneFs.lt{background:rgba(168,174,182,.96)}#tuneFs.lt .tfBox{background:#b9bec5;color:#1c2027}#tuneFs.lt .tfCv{background:#c9cdd3}#tuneFs.lt .tfBot button,#tuneFs.lt .tfCtl .tfAb,#tuneFs.lt .tfKey,#tuneFs.lt .tfTheme,#tuneFs.lt .tfNoteChip{background:#dfe2e6;color:#1c2027;border-color:#959ba5}#tuneFs.lt .tfAb button{background:transparent;color:#4a515c}#tuneFs.lt .tfAb button.on{background:#9cc3ff;color:#10141a}#tuneFs.lt .tfAb button[data-m=p].on{background:#c9a6ff}#tuneFs.lt .tfNav .tfPP{background:#9cc3ff;color:#10141a;border-color:#7fa9e6}#tuneFs.lt .tfX{background:#dfe2e6;color:#1c2027;border-color:#2a2f37}#tuneFs.lt .tfTheme{color:#5b4bd6}#tuneFs.lt .tfTitle,#tuneFs.lt .tfTime,#tuneFs.lt .tfLeg{color:#2a2f37}#tuneFs.lt .tfHint,#tuneFs.lt .tfTipLine{color:#3c434d}#tuneFs.lt .tfTipLine{background:#b9bec5}#tuneFs .tfKey{flex:none;margin:0 0 0 6px;min-height:0;height:30px;padding:0 10px;border-radius:15px;border:1px solid #3a3f49;background:#141821;color:#cfe3ff;font-size:13.5px;font-weight:700;white-space:nowrap}#tuneFs .tfKeyTip{position:absolute;top:58px;left:12px;right:12px;z-index:30;background:#1d2330;border:1px solid #9cc4ff66;border-radius:12px;padding:10px 12px;color:#e8eef8;font-size:14px;line-height:1.5}#tuneFs .tfTop .tfTimeR{order:3!important;margin-left:auto!important}#tuneFs .tfTop .tfTimeR ~ .tfX{margin-left:0!important}#tuneFs .tfTop,#tuneFs .tfBot{display:flex;align-items:center;gap:8px;flex:none}#tuneFs .tfTop{margin-bottom:6px}#tuneFs .tfTitle{font-size:15px}#tuneFs .tfTime{color:#a9b1bc;font-size:13px;font-variant-numeric:tabular-nums}
#tuneFs .tfAb{display:flex;margin-left:auto;border:1px solid #363c45;border-radius:10px;overflow:hidden}#tuneFs .tfAb button{border:0;border-radius:0;margin:0;background:#11141a;color:#a9b1bc;font-weight:800;min-height:34px;padding:0 14px}#tuneFs .tfAb button.on{background:#9cc3ff;color:#10141a}#tuneFs .tfAb button[data-m=p].on{background:#c9a6ff}
#tuneFs .tfX{margin-left:8px;display:flex;align-items:center;gap:6px;height:46px;padding:0 16px;border-radius:24px;border:2px solid #eceff3;background:#2a2f38;color:#fff;font-weight:800;font-size:15px;flex:none}#tuneFs .tfX i{font-style:normal;font-size:20px;line-height:1;margin-right:2px}#tuneFs .tfCv{flex:1;min-height:0;width:100%;display:block;border-radius:10px;background:#11141a}
#tuneFs .tfCvBox{position:relative;flex:1;min-height:0;display:flex}#tuneFs .tfAdvPv{position:absolute;left:50%;bottom:58px;transform:translateX(-50%);z-index:5;pointer-events:auto;cursor:pointer;white-space:nowrap;display:flex;align-items:center;gap:8px;font:800 16px/1.1 system-ui,sans-serif;color:#f6f0ff;background:linear-gradient(90deg,#8e6cf0,#b48cff);border:0;border-radius:24px;padding:6px 16px 6px 6px;min-height:0!important;box-shadow:0 4px 14px rgba(150,110,255,.45);transition:opacity .35s}#tuneFs .tfAdvPv.gone{opacity:0;pointer-events:none}#tuneFs .tfAdvPv .ic{width:30px;height:30px;border-radius:50%;background:#fff;color:#6b4fd6;display:grid;place-items:center;font-size:14px}#tuneFs .tfAdvPv small{font-weight:600;opacity:.85;font-size:13px}/* (11/13 14:45 사용자 '고친 부분 듣기 버튼 더 크게') */#tuneFs .tfAdvPv.play{background:rgba(40,30,70,.92);box-shadow:inset 0 0 0 2px #b48cff}#tuneFs .tfAdvPv.play .ic{background:#b48cff;color:#1b1430}#tuneFs .tfAdvPv.wait{background:rgba(40,30,70,.92);box-shadow:inset 0 0 0 2px #b48cff}#tuneFs .tfAdvPv.wait .ic{animation:tfPvTurn 1.2s ease-in-out infinite}@keyframes tfPvTurn{0%,40%{transform:rotate(0)}60%,100%{transform:rotate(180deg)}}#tuneFs .tfAdvPv.pop{animation:tfPvPop .45s cubic-bezier(.3,1.6,.5,1)}@keyframes tfPvPop{0%{transform:translateX(-50%) scale(.7);opacity:.3}100%{transform:translateX(-50%) scale(1);opacity:1}}#tuneFs .tfSkip{position:absolute;left:50%;transform:translateX(-50%);bottom:16%;z-index:5;white-space:nowrap;opacity:1;transition:opacity .2s ease;border:0;border-radius:12px;background:#9cc3ff;color:#111;font-weight:800;font-size:14px;padding:10px 14px}#tuneFs .tfSkip.off{opacity:0;visibility:hidden;pointer-events:none;transition:opacity 1.8s ease,visibility 0s linear 1.8s}/* (11/03 16:19 사용자) 그래프 가운데 아래쪽으로 */#tuneFs .tfMid{position:absolute;left:50%;top:9%;width:48px;height:48px;margin:-24px 0 0 -24px;border-radius:50%;background:rgba(156,195,255,.12);color:rgba(255,255,255,.55);font-size:18px;display:grid;place-items:center;pointer-events:none;opacity:0;transform:scale(.6)}
#tuneFs .tfMid.stay.go{animation:tfPop .22s cubic-bezier(.3,1.5,.5,1) forwards}#tuneFs .tfMid.flash.go{animation:tfFlash .3s ease-out forwards}
@keyframes tfPop{from{opacity:0;transform:scale(.6)}to{opacity:.8;transform:scale(1)}}@keyframes tfFlash{0%{opacity:0;transform:scale(.7)}25%{opacity:.8;transform:scale(1.05)}100%{opacity:0;transform:scale(1.2)}}
#tuneFs .tfBot{justify-content:space-between;align-items:flex-end;gap:16px}#tuneFs .tfHint{font-size:11.5px;color:#7d8590;line-height:1.4;word-break:keep-all;text-wrap:balance;max-width:34%}
#tuneFs .tfTop .tfNoteTop{max-width:none!important;text-align:left;font-size:11.5px;line-height:1.4;white-space:nowrap;overflow:hidden}#tuneFs.lt .tfTop .tfNoteTop{color:#1d5bc4;font-weight:600}#tuneFs .tfNote{font-size:11.5px;color:#c9b98f;text-align:right;line-height:1.45;word-break:keep-all;text-wrap:balance;max-width:36%}#tuneFs.lt .tfNote{color:#1d5bc4;font-weight:600}/* (12/10 사용자 "글씨 잘 안 보여"·"밝은 파랑?") 라이트: 회색 배경에서 읽히는 진한 파랑(연한 하늘색은 배경에 묻힘) */
#tuneFs .tfSMw{color:#ffb35c;font-weight:700}#tuneFs.lt .tfSMw{color:#9a4a00}#tuneFs .tfTop .tfLeg{margin-left:10px}#tuneFs .tfNoteChip{margin:0 0 0 auto!important;min-height:0!important;height:26px!important;padding:0 10px!important;border-radius:13px!important;border:1.5px solid #4a505c;background:#11141a;color:#e8e8ea;font-size:12.5px!important;font-weight:800;white-space:nowrap}#tuneFs .tfNoteChip[hidden]{display:none}#tuneFs .tfNoteChip+.tfX{margin-left:8px!important}#tuneFs .port .tfNoteChip{order:3;margin-left:auto!important}#tuneFs .port .tfTop .tfXp{order:4!important}#tuneFs .port .tfNoteChip:not([hidden]){margin-right:6px!important}#tuneFs .port .tfTop:has(.tfNoteChip:not([hidden])) .tfLeg span{white-space:nowrap;font-size:11px}#tuneFs .port .tfTop:has(.tfNoteChip:not([hidden])) .tfLeg{gap:6px}#tuneFs .port .tfTop .tfLeg span{white-space:nowrap}#tuneFs .tfNoteChip.on{background:#c7a4ff;color:#1a1030;border-color:#c7a4ff}#tuneFs .tfNoteChip{display:inline-flex;align-items:center;gap:5px}#tuneFs .tfNoteChip .tfCk{width:14px;height:14px;border-radius:4px;border:1.5px solid #b48cff;display:grid;place-items:center;font-style:normal;font-size:10px;line-height:1;flex:none}#tuneFs .tfNoteChip.on .tfCk{background:#1a1030;border-color:#1a1030;color:#c7a4ff}#tuneFs .tfNoteChip.on .tfCk:after{content:"✓"}   /* (11/07 10:04 사용자) 💬 한마디 버튼에 체크 상자 */#tuneFs .tfNoteChip.blink{animation:tfChipBlink .55s ease-in-out infinite alternate}#tuneFs .advNoteB.blink{animation:tfChipBlink .55s ease-in-out infinite alternate}@keyframes tfChipBlink{from{box-shadow:0 0 0 0 rgba(199,164,255,0);border-color:#4a505c;background:#11141a}to{box-shadow:0 0 14px 3px rgba(199,164,255,.9);border-color:#c7a4ff;background:#2a2140;color:#fff}}#tuneFs .tfXp,#tuneFs .tfBr{display:none}
#tuneFs .tfBye{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);background:rgba(30,34,42,.85);border:1px solid rgba(255,255,255,.18);padding:8px 16px;border-radius:20px;font-size:14px;white-space:nowrap;pointer-events:none;opacity:0}#tuneFs .tfBye b{color:#ffd27a}#tuneFs .tfRot{position:absolute;inset:0;z-index:5;background:rgba(8,10,13,.45);display:flex;align-items:center;justify-content:center;animation:rpIn .25s ease-out}#tuneFs .tfRot.out{opacity:0;transition:opacity .3s}
#tuneFs .rpBox{color:#f1f1f1;width:min(260px,80vw);background:rgba(24,28,35,.97);border:1px solid rgba(255,210,122,.45);border-radius:18px;padding:18px 16px 14px;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.5)}#tuneFs .rpBox b{display:block;font-size:16px;margin-bottom:4px}#tuneFs .rpBox p{margin:0;font-size:13.5px;color:#b9bec7}
#tuneFs .rpIc{width:60px;height:56px;margin:0 auto 10px;position:relative}#tuneFs .rpIc i{position:absolute;left:18px;top:4px;width:22px;height:40px;border:3px solid #ffd27a;border-radius:6px;animation:rpTurn 1.4s ease-in-out infinite}#tuneFs .rpIc span{position:absolute;right:0;top:-6px;font-size:22px;color:#ffd27a}
#tuneFs .rpBar{height:3px;background:#2a2f38;border-radius:2px;margin-top:12px;overflow:hidden}#tuneFs .rpBar i{display:block;height:100%;width:100%;background:#ffd27a;animation:rpBar 2s linear forwards}
@keyframes rpIn{from{opacity:0}to{opacity:1}}@keyframes rpBar{to{width:0}}@keyframes rpTurn{0%,20%{transform:rotate(0)}60%,100%{transform:rotate(-90deg)}}
#tuneFs .tfBye.go{animation:tfBye 1.9s ease forwards}
@keyframes tfBye{0%{opacity:0}12%{opacity:1}80%{opacity:1}100%{opacity:0}}
#tuneFs .tfBox.port{padding-top:calc(10px + env(safe-area-inset-top))}#tuneFs .port .tfTop{flex-wrap:wrap;row-gap:8px}#tuneFs .port .tfTitle{font-size:17px}
#tuneFs .port .tfXp{display:block;margin-left:auto}#tuneFs .port .tfX:not(.tfXp){display:none}#tuneFs .port .tfBr{display:block;flex-basis:100%;height:0}
#tuneFs .port .tfLeg{margin-left:0}#tuneFs .port .tfLegC{display:none}#tuneFs .port .tfAb{margin-left:auto}
#tuneFs .port .tfBot{flex-direction:column;align-items:stretch;gap:10px;margin-top:10px}#tuneFs .tfCtl{display:flex;align-items:center;gap:10px;flex:none;align-self:center}#tuneFs .tfCtl .tfAb{margin:0;border-radius:22px;padding:3px;background:#11141a}#tuneFs .tfCtl .tfAb button{border:0;height:auto;min-width:0;border-radius:18px;min-height:38px;padding:0 16px;font-size:14px}#tuneFs .port .tfCtl{order:-1;flex-direction:column;gap:10px}#tuneFs .port .tfCtl .tfAb button{min-height:46px;padding:0 28px;font-size:16px}#tuneFs .port .tfNav{justify-content:center;gap:10px}#tuneFs .port .tfNav button{min-width:84px;height:46px;font-size:15px}
#tuneFs .port .tfHint,#tuneFs .port .tfNote{max-width:none;text-align:left}#tuneFs .port .tfHint br{display:none}#tuneFs .tfSep{display:none}#tuneFs .port .tfSep{display:inline}
#tuneFs .tfBot{margin-top:6px}#tuneFs .tfNav{display:flex;gap:8px;flex:none;align-self:center}#tuneFs .tfNav button{min-width:64px;padding:0 12px;font-size:14px;background:rgba(30,34,42,.75)}#tuneFs .tfNav .tfPP{min-width:58px;background:#9cc3ff;color:#10141a;border-color:#9cc3ff;font-size:16px;font-weight:900}#tuneFs .tfBot button{min-width:52px;height:38px;border-radius:10px;border:1px solid #363c45;background:#11141a;color:#eceff3;font-weight:800;margin:0}#tuneFs .tfBot .tfPP{background:#9cc3ff;color:#10141a;border:0;min-width:64px}
#tuneFs .tfLeg{display:flex;gap:12px;margin-left:auto;font-size:12px;color:#a9b1bc;flex-wrap:wrap}#tuneFs .tfLeg i{display:inline-block;width:16px;height:3px;border-radius:2px;vertical-align:middle;margin-right:4px}
@media (prefers-reduced-motion: reduce){#tuneFs .tfBox{animation:none}}
.tuneWrap{position:relative}.tuneMid{position:absolute;left:50%;top:44%;width:60px;height:60px;margin:-30px 0 0 -30px;border-radius:50%;background:rgba(156,195,255,.18);color:rgba(255,255,255,.8);font-size:22px;display:grid;place-items:center;pointer-events:none;opacity:0;transform:scale(.6)}
.tuneMid.stay.go{animation:tfPop .22s cubic-bezier(.3,1.5,.5,1) forwards}.tuneMid.flash.go{animation:tfFlash .3s ease-out forwards}
/* (11/02 20:26 사용자) '듣는 소리' 빼고 아래 버튼 높이만 70%로(46→32) */#tuneFs .tfAbL{display:none}#tuneFs,#tuneFs button,#tuneFs .tfFix,#tuneFs .tfFix *{touch-action:pan-x pan-y}#tuneFs .tfCv{touch-action:none}#tuneFs .tfBot .tfVoice{height:28px;min-height:0;padding:0 10px;margin:0 0 0 8px;border-radius:14px;border:1.5px solid #3b4250;background:#11141a;color:#eceff3;font-size:12.5px;font-weight:800}#tuneFs .tfC{font-size:12px;color:#ffd27a;margin-left:3px}.tuneExit{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);max-height:calc(100vh - 40px);overflow-y:auto;width:min(420px,calc(100vw - 28px));box-sizing:border-box;z-index:10003;background:#1b2028;border:1.5px solid #3c7a4f;border-radius:18px;padding:14px 14px 12px;box-shadow:0 0 0 100vmax rgba(0,0,0,.45),0 12px 30px rgba(0,0,0,.55);color:#e8e8ea;animation:tfTipIn .25s ease}   /* (11/07 09:22 사용자) 화면 가운데 + 뒤를 살짝 어둡게 */.tuneExit.bad{border-color:#a34b4b}.tuneExit .teHd{display:flex;align-items:center;gap:8px;font-weight:800;font-size:16px;color:#8fe3a8}.tuneExit.bad .teHd{color:#ff9a9a}.tuneExit .teHd small{margin-left:auto;color:#8d96a3;font-weight:600;font-size:12px}.tuneExit .teChips{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 8px}.tuneExit .teChips:empty{display:none}.tuneExit .teChips span{padding:5px 10px;border-radius:12px;background:#11141a;border:1px solid #3b4250;font-size:13px}.tuneExit .teChips b{color:#ffcf99}.tuneExit .teLn{font-size:13px;color:#b6bdc7;margin:4px 0;line-height:1.45;word-break:keep-all}.tuneExit .teLn b{color:#e8e8ea}.tuneExit .teActs{display:flex;gap:8px;margin-top:10px}.tuneExit .teActs button{flex:1;margin:0;min-height:0!important;height:42px!important;border-radius:12px;border:1.5px solid #3b4250;background:#11141a;color:#cfd3da;font-weight:800;font-size:14px}.tuneExit .teActs button.pri{background:#9cc3ff;color:#0b0d11;border:0}.tuneExit.bad .teActs button.pri{background:#ffb86b}.tuneExit .teBar{position:absolute;left:0;bottom:0;height:3px;width:100%;background:#3c7a4f;transform-origin:left}.tuneExit .teBar.go{animation:teBar 6s linear forwards}.tuneExit.slim{top:auto;bottom:calc(18px + env(safe-area-inset-bottom));transform:translateX(-50%);box-shadow:0 8px 24px rgba(0,0,0,.5);padding:9px 10px 10px 14px;border-radius:14px}.tuneExit.slim .teLn{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:0}.tuneExit.slim .teLn button{margin:0 0 0 auto;min-height:0!important;height:32px!important;padding:0 12px;border-radius:16px;border:0;background:#9cc3ff;color:#0b0d11;font-weight:800;font-size:13px}.tuneExit.slim .teLn button.teX{margin-left:4px;background:transparent;color:#8d96a3;padding:0 6px}.tuneExit.slim .teLn button.pri+button.teX{margin-left:4px}.tuneExit.slim .teBar.go{animation-duration:3s}#tuneFs .tfSM{position:absolute;inset:0;z-index:31;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center}#tuneFs .tfSMBox{width:min(560px,100%);max-height:88%;overflow:auto;box-sizing:border-box;background:#1a1e25;border:1.5px solid #3b4250;border-radius:18px 18px 0 0;padding:12px 14px calc(14px + env(safe-area-inset-bottom));color:#e8e8ea}#tuneFs .tfSMHd{display:flex;align-items:center;justify-content:space-between;font-size:16px}#tuneFs .tfSMx{width:40px;height:40px;min-height:0!important;margin:0;border-radius:20px;border:1.5px solid #3b4250;background:#11141a;color:#cfd3da;font-size:15px}#tuneFs .tfSM h4{margin:14px 0 6px;font-size:12.5px;color:#ffb36b}#tuneFs .tfCp .tfCpR{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:10px 0 0}#tuneFs .tfCp .tfCpR>span:first-child{font-weight:700;color:#e8eaf0}#tuneFs .tfCp .tfCpS .advSc{width:150px}#tuneFs .tfSMIn{margin-top:10px;border-top:1px solid #2c3340;padding-top:2px}#tuneFs .tfSMIn h4{margin:14px 0 6px;font-size:12.5px;color:#ffb36b}#tuneFs .tfSMst{margin:0 0 6px;font-size:13px;color:#c9cfdb;word-break:keep-all}#tuneFs .tfSMst.warn{background:#3a2f17;border:1px solid #7a5a1c;color:#ffd99a;border-radius:10px;padding:7px 10px;font-size:13.5px}#tuneFs.lt .tfSMst.warn{background:#fff1d6;border-color:#d9a24a;color:#6b4300}#tuneFs .tfSMtb{width:100%;border-collapse:collapse;font-size:12px;margin:2px 0 10px;word-break:keep-all}#tuneFs .tfSMtb td,#tuneFs .tfSMtb th{border:1px solid #3a404c;padding:5px 4px;text-align:center}#tuneFs .tfSMtb th{background:#232833}#tuneFs .tfSMtb td:first-child{color:#aab0bb}#tuneFs.lt .tfSMtb td,#tuneFs.lt .tfSMtb th{border-color:#9aa1ab}#tuneFs.lt .tfSMtb th{background:#d4d8de}#tuneFs.lt .tfSMtb td:first-child{color:#4a515c}#tuneFs .tfSMb{display:block;width:100%;min-height:46px;margin:6px 0 0;border-radius:12px;border:1.5px solid #3b4250;background:#262c3a;color:#e8eaf0;font-weight:800;font-size:14.5px;text-align:center}#tuneFs .tfSMb small{display:block;font-weight:500;font-size:11.5px;color:#9aa3b5}#tuneFs .tfSMb.pri{background:#9cc4ff;color:#0b1220;border:0}#tuneFs .tfSMb.pri small{color:#26344d}#tuneFs .tfSMn{margin:6px 0 0;font-size:11.5px;color:#8d96a3}#tuneFs .tfSMe{margin-top:14px;border-top:1px solid #2a3040;padding-top:10px}#tuneFs .tfSMe summary{cursor:pointer;font-size:13.5px;font-weight:800;color:#ffb36b}#tuneFs .tfSMe summary small{color:#8d96a3;font-weight:500}#tuneFs .tfSMd{margin-top:18px;padding-top:12px;border-top:1px solid #3b425066}#tuneFs .tfSMd button{width:100%;height:46px;min-height:0!important;margin:0;border-radius:12px;border:1.5px dashed #ff8a8a88;background:transparent;color:#ff9a9a;font-weight:800;font-size:14px}#tuneFs .tfSMd p{margin:6px 0 0;font-size:11.5px;color:#8d96a3;text-align:center}#tuneFs .tfCoach{position:absolute;left:8px;right:8px;top:8px;z-index:4;background:rgba(13,38,50,.94);border:1.5px solid rgba(95,212,255,.55);border-radius:12px;padding:6px 30px 6px 8px;display:flex;flex-direction:column;gap:4px;font-size:12.5px;line-height:1.3;color:#d9e6ee;pointer-events:none;transition:opacity .15s}#tuneFs .tfCoR{display:flex;align-items:center;gap:8px}#tuneFs .tfCoI{flex:none;width:26px;height:26px;border-radius:8px;background:#1d4454;display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:900;color:#bfefff}#tuneFs .tfCoach b{color:#fff}#tuneFs .tfCoach em{font-style:normal;font-weight:800;color:#7fe0ff}#tuneFs .tfCoX{pointer-events:auto;position:absolute;right:4px;top:4px;width:24px;height:24px;min-height:0!important;padding:0;border:0;background:none;color:#7d8590;font-size:13px}#tuneFs.tfTouch .tfCoach{opacity:.18}#tuneFs .tfTop .tfHelpB,#tuneFs .tfHelpB{flex:none;border-color:#5fd4ff!important;color:#5fd4ff!important;background:#0f2a36!important}#tuneFs .tfTop .tfHelpB.off,#tuneFs .tfHelpB.off{border-color:#3b4250!important;color:#7d8590!important;background:none!important}#tuneFs.helpOff .tfDockMsg,#tuneFs.helpOff .tfHint{visibility:hidden}#tuneFs.helpOff .tfHint,#tuneFs.helpOff .tfFix.tfDock{display:none!important}#tuneFs:has(.tfHelpB) .port .tfLeg{display:none}#tuneFs .tfMAr{display:flex;align-items:center;gap:5px;margin:4px 0 2px}#tuneFs .tfMAr button{flex:1;min-height:0!important;height:42px!important;margin:0;border-radius:12px;border:1.5px solid #3b4250;background:#1a1e26;color:#e8eaf0;font-weight:900;font-size:16px;touch-action:none}#tuneFs .tfMAr button:disabled{opacity:.4}#tuneFs .tfMAr small{width:22px;font-size:11px;line-height:1.2;color:#9aa3b5;text-align:center}#tuneFs .tfMAr i{width:1px;height:30px;background:#3b4250;margin:0 2px}#tuneFs .tfMRd{margin:8px 0 2px;text-align:center;font-weight:800;font-size:14.5px;color:#5fd4ff}#tuneFs .tfMTabs{display:flex;gap:6px;margin:6px 0 2px}#tuneFs .tfMTabs button{flex:1;min-height:0!important;height:34px!important;margin:0;border-radius:17px;border:1.5px solid #3b4250;background:#141820;color:#c9cfdb;font-weight:800;font-size:13px}#tuneFs .tfMTabs button.on{background:#2a1a0c;border-color:#c6803f;color:#ffcf99}#tuneFs .tfMT{display:none}#tuneFs .tfMulti.tmode .tfMT{display:block}#tuneFs .tfMulti.tmode .tfMB>button[data-gd],#tuneFs .tfMulti.tmode .tfMB>.tfRaw,#tuneFs .tfMulti.tmode .tfMB>[data-uv],#tuneFs .tfMulti.tmode .tfMB>[data-mnote]{display:none}#tuneFs .tfMTr{display:flex;align-items:center;gap:6px;margin:6px 0}#tuneFs .tfMTr b{width:46px;font-size:12.5px;color:#9aa3b5;flex:none}#tuneFs .tfMTr button{flex:1;min-height:0!important;height:40px!important;margin:0;border-radius:12px;border:1.5px solid #3b4250;background:#1a1e26;color:#e8eaf0;font-weight:800;font-size:13.5px}#tuneFs .tfMTr span{flex:1.1;text-align:center;font-weight:800;font-size:15px;color:#5fd4ff}#tuneFs .tfCfmCol{display:flex;flex-direction:column;gap:8px;margin-top:12px}#tuneFs .tfCfmCol button{width:100%;margin:0;min-height:44px;border-radius:12px;border:1.5px solid #3b4250;background:#11141a;color:#e8e8ea;font-weight:800;font-size:14px}#tuneFs .tfCfmCol button.pri{background:#9cc3ff;color:#0b0d11;border:0}@keyframes teBar{from{transform:scaleX(1)}to{transform:scaleX(0)}}.tuneSaveT{position:fixed;left:50%;bottom:calc(28px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:10003;background:rgba(24,28,35,.96);border:1.5px solid #3b4250;color:#eceff3;font-weight:800;font-size:14px;border-radius:20px;padding:10px 18px;box-shadow:0 6px 20px rgba(0,0,0,.5);pointer-events:none;white-space:nowrap}/* (11/03 02:13 사용자) 앱 전체 button 최소 높이(52px)가 덮어써서 줄인 게 안 보였음 → 높이를 직접 고정: 닫기 28 · 스위치 46 · 재생 버튼 40(지금 스위치 높이) */#tuneFs .port .tfXp{height:28px!important;min-height:0!important;padding:0 10px!important;font-size:12.5px!important}#tuneFs .port .tfXp i{font-size:13px!important}#tuneFs .port .tfCtl .tfAb{height:60px;box-sizing:border-box}#tuneFs .port .tfCtl .tfAb button{min-height:0!important;height:50px!important;font-size:16px}#tuneFs .port .tfNav button{min-height:0!important;height:40px!important}#tuneFs .tfCtl .tfAb .tfSwap{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:2;width:24px;height:24px;border-radius:50%;background:#1a1e25;border:1.5px solid #3b4250;color:#cfd3da;font-style:normal;font-size:13px;font-weight:900;display:grid;place-items:center;pointer-events:none;box-shadow:0 1px 4px rgba(0,0,0,.6)}#tuneFs .tfCtl .tfAb button[data-m="o"]{padding-right:16px!important}#tuneFs .tfCtl .tfAb button[data-m="p"]{padding-left:16px!important}#tuneFs .tfLoad.now{transition:none!important}#tuneFs .tfLoadOld{position:absolute;left:50%;top:42%;transform:translate(-50%,-50%);z-index:6;display:none;flex-direction:column;align-items:center;gap:6px;background:rgba(17,20,26,.92);border:1px solid #3b4250;border-radius:16px;padding:16px 20px;pointer-events:none;text-align:center;color:#eceff3}#tuneFs .tfLoadOld.on{display:flex}#tuneFs .tfLoadOld i{width:30px;height:30px;border-radius:50%;border:3px solid #3b4250;border-top-color:#9cc3ff;animation:tfSpin .9s linear infinite}#tuneFs .tfLoadOld b{font-size:15px}#tuneFs .tfLoadOld small{font-size:12px;color:#9aa3ad;white-space:nowrap}#tuneFs.lt .tfLoadOld{background:rgba(255,255,255,.96);border-color:#c3c8cf;color:#1c2027;box-shadow:0 4px 18px rgba(0,0,0,.12)}#tuneFs.lt .tfLoadOld small{color:#5b6573}#tuneFs.lt .tfLoadOld i{border-color:#d5d9df;border-top-color:#4f86d6}#tuneFs .tfTop,#tuneFs .tfBot{zoom:var(--ui,1)}#tuneFs .tfBot{position:relative}#tuneFs .tfTipsBtn{display:inline-flex;align-items:center;margin:6px 0 0 4px!important;min-height:0!important;height:30px!important;padding:0 13px!important;border-radius:15px!important;border:0!important;background:#ffd27a!important;color:#1d1606!important;font-size:13px!important;font-weight:800;box-shadow:0 2px 10px rgba(255,210,122,.35)}#tuneFs .tfTipLine{position:absolute;z-index:3;pointer-events:none;font-size:12px;line-height:1.45;color:#ffd27a;word-break:keep-all;background:#0b0d11;opacity:0;transition:opacity 1.3s ease}#tuneFs .tfTipLine b{color:#c9b58a}#tuneFs .tfTipLine.on{opacity:1;transition:opacity .2s ease;pointer-events:auto;cursor:pointer}#tuneFs .tfBot .tfHint{transition:opacity 1.3s ease}#tuneFs .tfBot.tipOn .tfHint{opacity:0;transition:opacity .2s ease}#tuneFs:has(.tfFix) .tfTipLine{display:none}#tuneFs .tfLoad.fd{pointer-events:auto}#tuneFs .tfLoad .tfPn{display:inline-block;margin-left:6px;font-size:11.5px;font-weight:700;color:#5fd4ff;background:rgba(95,212,255,.12);border-radius:8px;padding:1px 7px}#tuneFs .tfLoad.pin .tfPn{display:inline-block}#tuneFs .tfLoad{position:absolute;left:50%;top:36%;transform:translate(calc(-50% + var(--dx,0px)),calc(-50% + var(--dy,0px)));z-index:6;display:flex;flex-direction:column;align-items:flex-start;gap:4px;padding:12px 16px!important;width:min(300px,78%);box-sizing:border-box;background:rgba(17,20,26,.92);border:1px solid #3b4250;border-radius:16px;padding:16px 20px;pointer-events:none;text-align:center;opacity:0;visibility:hidden;transition:opacity 1.3s ease,visibility 0s linear 1.3s;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;touch-action:none}#tuneFs .tfLoad.on{opacity:1;visibility:visible;pointer-events:auto;transition:opacity .2s ease}#tuneFs .tfLoad.tipOnly .tfHg{display:none}#tuneFs .tfTipH{display:flex;align-items:center;gap:6px;font-size:12.5px;font-weight:800;color:#9aa3ad;align-self:flex-start}#tuneFs .tfHg{display:inline-block;font-size:14px;animation:tfHg 1.6s ease-in-out infinite}@keyframes tfHg{0%,40%{transform:rotate(0)}50%,90%{transform:rotate(180deg)}100%{transform:rotate(360deg)}}#tuneFs .tfLoad i{width:30px;height:30px;border-radius:50%;border:3px solid #3b4250;border-top-color:#9cc3ff;animation:tfSpin .9s linear infinite}#tuneFs .tfLoad b{font-size:15px}#tuneFs .tfLoad .tfTip{margin:2px 0 0;max-width:280px;font-size:14px;line-height:1.55;color:#ffd27a;word-break:keep-all;text-align:left}#tuneFs .tfLoad .tfTip:empty{display:none}#tuneFs .tfLoad small{font-size:12px;color:#9aa3ad}@keyframes tfSpin{to{transform:rotate(360deg)}}#tuneFs .port .tfCtl .tfAb button{min-height:32px}#tuneFs .port .tfNav button{height:32px}#tuneFs .port .tfCtl{gap:7px}#tuneFs:has(.tfFix:not(.tfUni)) .tfNav,#tuneFs:has(.tfFix) .tfAbH,#tuneFs:has(.tfFix) .tfHint,#tuneFs:has(.tfFix) .tfNote,#tuneFs:has(.tfFix:not(.tfDock)) .tfSkip{display:none}#tuneFs .tfFix.inBot{display:flex!important;flex-direction:column}#tuneFs .tfFix.inBot .tfFixBox{flex:1;display:flex;flex-direction:column;justify-content:center}#tuneFs .tfFixHd b{font-size:14px}#tuneFs .tfFixTm{margin-left:8px!important}#tuneFs .tfFixSt{margin-left:auto}#tuneFs .tfFixTip{position:absolute;left:50%;top:14px;transform:translateX(-50%);z-index:7;background:rgba(17,20,26,.92);border:1.5px dashed #ffd27a;color:#ffd27a;font-size:12.5px;font-weight:700;border-radius:12px;padding:6px 12px;pointer-events:none;white-space:nowrap;animation:tfTipIn .25s ease}@keyframes tfTipIn{from{opacity:0}to{opacity:1}}#tuneFs .tfTitle{display:none}#tuneFs .port .tfBr{display:none!important}#tuneFs .port .tfTop{flex-wrap:nowrap}#tuneFs .port .tfLeg{order:1;flex-wrap:nowrap;gap:10px}#tuneFs .port .tfTime{order:2;font-size:12px}#tuneFs .port .tfXp{order:3;margin-left:auto;height:32px;padding:0 12px;font-size:13px;border-width:1.5px;border-radius:16px}#tuneFs .port .tfXp i{font-size:15px}#tuneFs .tfX:not(.tfXp){height:34px;padding:0 12px;font-size:13px;border-width:1.5px}#tuneFs .tfFixHd{display:flex;align-items:center;gap:8px}#tuneFs .tfFixTm{margin-left:auto;font-size:12.5px;color:#9aa3ad;white-space:nowrap}#tuneFs .tfFixSt{color:#7fd99a;font-size:12px;white-space:nowrap}#tuneFs .tfFixAb{position:relative;display:flex;width:178px;flex:none;border-radius:20px;background:#0b0d11;border:1.5px solid #3b4250;padding:3px;box-shadow:inset 0 2px 5px rgba(0,0,0,.7);box-sizing:border-box;overflow:visible}#tuneFs .tfFixAb::before{content:"";position:absolute;top:3px;bottom:3px;left:3px;width:calc(50% - 3px);border-radius:17px;background:#e8e8ea;transition:left .22s ease,background .22s}#tuneFs .tfFixAb:has([data-m="p"].on)::before{left:50%;background:linear-gradient(135deg,#c7a4ff,#8f6cf0)}#tuneFs .tfBot .tfFixAb button{position:relative;flex:1;height:auto;min-width:0;min-height:36px;padding:0 4px;border:0;border-radius:17px;background:transparent;color:#7d8590;font-size:13.5px;font-weight:800;white-space:nowrap}#tuneFs .tfBot .tfFixAb button.on{color:#111}#tuneFs .tfBot .tfFixRow{gap:6px;margin-top:8px}#tuneFs .tfBot .tfFixRow button{flex:1;padding:0;min-height:48px;font-size:17px}#tuneFs .tfMulti .tfMNote{background:#7fd99a!important;color:#0b1a10!important;border:0!important;font-weight:900}#tuneFs .tfMulti .tfMNote:disabled{opacity:.4}#tuneFs .tfMulti.tfMGr [data-mn]{color:#7fd99a!important}#tuneFs .tfBot .tfFixRow button.tfFixN.tfNScr{position:relative;touch-action:none!important;cursor:ns-resize}#tuneFs .tfFixN.tfNScr::after{content:"";position:absolute;right:9px;top:9px;bottom:9px;width:8px;background:repeating-linear-gradient(180deg,rgba(127,217,154,.55) 0 1px,transparent 1px 5px);border-radius:2px;pointer-events:none}#tuneFs .tfFixN.tfNScr::before{content:"▴\A▾";white-space:pre;position:absolute;left:8px;top:50%;transform:translateY(-50%);font-size:10px;line-height:1.5;color:rgba(127,217,154,.6);pointer-events:none}#tuneFs .tfFixN.fineOn{animation:tfNFine .7s ease}@keyframes tfNFine{0%{box-shadow:0 0 0 0 rgba(255,184,107,.9)}100%{box-shadow:0 0 0 22px rgba(255,184,107,0)}}#tuneFs .tfFix.tfBu .tfBuT{margin-top:8px}#tuneFs .tfBot .tfFixRow button.tfFixN{flex:2.1;font-size:21px}#tuneFs .tfBot .tfFixRow button.tfIc{flex:.9;font-size:20px}.tfFix .tfT{display:none}.tfFix.tmode .tfT{display:flex}.tfFix.tmode .tfP{display:none}.tfFixMd{display:inline-flex;border:1px solid #363c45;border-radius:14px;padding:2px;background:#11141a;margin-right:8px}.tfFixMd button{border:0;margin:0;border-radius:12px;background:transparent;color:#a9b1bc;font-weight:800;font-size:12.5px;min-height:0!important;height:26px;padding:0 9px;white-space:nowrap}.tfFixMd button.on{background:#7fd99a;color:#10201a}.tfFixMd button[data-md="t"].on{background:#5fd4ff;color:#06222c}.tfFixRow button.tfTN{color:#5fd4ff;background:#0d1a20;border-color:#2b5566;font-size:19px;line-height:1.1}.tfTN small{display:block;font-size:11px;margin:2px 0 0}#tuneFs .tfMm{margin:0 0 0 6px!important;min-height:0!important;height:26px!important;padding:0 9px!important;border-radius:13px!important;border:1.5px solid #4a505c!important;background:#11141a!important;color:#e8e8ea!important;font-size:12px!important;font-weight:800;white-space:nowrap}#tuneFs .tfBot .tfFixRow button.tfMr{flex:3;font-size:15px;background:#ff6ec7;color:#1a0714;border:0}#tuneFs .tfBot .tfFixRow button.tfMr:disabled{background:#2a2f38;color:#8b939e}.tfFixRow button[data-r],.tfFixRow button[data-tr]{position:relative;overflow:hidden}.tfFixRow button.hold::after{content:"";position:absolute;left:0;bottom:0;height:4px;width:100%;background:#ffd27a;transform-origin:left;animation:tfHold 1s linear forwards}@keyframes tfHold{from{transform:scaleX(0)}to{transform:scaleX(1)}}.tfCfm{position:absolute;inset:0;z-index:40;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px}.tfCfmBox{background:#1a1e25;border:1.5px solid #3b4250;border-radius:16px;padding:16px 18px;width:min(340px,100%);color:#e8e8ea;box-shadow:0 8px 30px rgba(0,0,0,.6)}.tfCfmBox b{font-size:16px}.tfCfmBox p{font-size:13.5px;color:#b6bdc7;line-height:1.5;margin:8px 0 14px;word-break:keep-all}.tfCfmRow{display:flex;gap:8px}.tfCfmRow button{flex:1;min-height:0!important;height:44px!important;border-radius:12px;border:1.5px solid #3b4250;background:#11141a;color:#e8e8ea;font-weight:800;font-size:15px;margin:0}.tfCfmRow button.pri{background:#ffd27a;color:#111;border:0}#tuneFs .tfFix .tfT{display:none!important}#tuneFs .tfFix.tmode .tfT{display:flex!important}#tuneFs .tfFix.tmode .tfP{display:none!important}#tuneFs .tfFixMd button{min-height:0!important;height:28px!important;padding:0 10px!important;background:transparent!important;color:#a9b1bc!important;border:0!important;font-size:12.5px!important}#tuneFs .tfFixMd button.on{background:#7fd99a!important;color:#10201a!important}#tuneFs .tfFixMd button[data-md="t"].on{background:#5fd4ff!important;color:#06222c!important}#tuneFs .tfBot .tfFixRow button.tfTN{color:#5fd4ff!important;background:#0d1a20!important;border-color:#2b5566!important;font-size:18px;line-height:1.1}#tuneFs .tfTN small{display:block;font-size:10.5px!important;margin:2px 0 0!important;color:#9aa3ad}#tuneFs .tfFixLab{display:flex;gap:6px;margin-top:3px;font-size:10.5px;color:#7d8590;line-height:1.2}#tuneFs .tfFixLab span{flex:1;text-align:center;white-space:nowrap;overflow:hidden}#tuneFs .tfFixLab .n{flex:2.1}#tuneFs .tfFixLab .i{flex:.9}#tuneFs .tfFix.inBot .tfFixBox{padding:8px 10px}#tuneFs .tfFix.inBot{position:static;padding:0;display:block;flex:1 1 auto}#tuneFs .tfFix.inBot .tfFixBox{width:100%;box-sizing:border-box;box-shadow:none}#tuneFs .tfBot .tfFixRow button{height:auto;min-width:0;min-height:46px;border:1.5px solid #3b4250;border-radius:12px;background:#11141a;color:#e8e8ea;font-size:16px}#tuneFs .tfBot .tfFixRow button.pri{background:#9cc3ff;color:#111;border:none}#tuneFs .tfBot .tfFixRow button.tfFixN{font-size:22px;font-weight:900;color:#7fd99a;background:#0f1a14;border-color:#2f5a40}#tuneFs .tfBot .tfFixRow button.tfCut{font-size:20px}
#tuneFs .tfAbW{display:flex;flex-direction:column;align-items:center;gap:5px}#tuneFs .tfAbL,#tuneFs .tfAbH{font-size:12px;color:#9aa3ad;line-height:1}#tuneFs .tfAbH{font-size:11.5px;color:#7d8590}#tuneFs:not(:has(.port)) .tfAbL,#tuneFs:not(:has(.port)) .tfAbH{display:none}
#tuneFs .tfCtl .tfAb{position:relative;display:flex;width:250px;max-width:70vw;border-radius:26px;background:#0b0d11;border:1.5px solid #3b4250;padding:4px;box-shadow:inset 0 2px 6px rgba(0,0,0,.7);box-sizing:border-box}
#tuneFs .tfCtl .tfAb::before{content:"";position:absolute;top:4px;bottom:4px;left:4px;width:calc(50% - 4px);border-radius:22px;background:#e8e8ea;box-shadow:0 3px 8px rgba(0,0,0,.6);transition:left .22s ease,background .22s}
#tuneFs .tfCtl .tfAb:has([data-m="p"].on)::before{left:50%;background:linear-gradient(135deg,#c7a4ff,#8f6cf0)}
#tuneFs .tfCtl .tfAb button,#tuneFs .tfCtl .tfAb button.on,#tuneFs .port .tfCtl .tfAb button{position:relative;flex:1;padding:0 6px;white-space:nowrap;background:transparent;color:#7d8590;transition:color .22s}#tuneFs .tfCtl .tfAb button.on{color:#111}
#tuneFs .tfAb,#tuneFs .tfAb *{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}#tuneFs .tfCtl .tfAb button::after{content:"";position:absolute;left:14%;right:14%;bottom:5px;height:3px;border-radius:2px;background:#ffaa00;transform:scaleX(0);transition:transform .15s}#tuneFs .tfCtl .tfAb button.hold::after{transform:scaleX(1);transition:transform 1s linear}#tuneFs .tfCtl .tfAb.solo::before{box-shadow:0 0 0 3px #ffaa00,0 0 12px 2px rgba(255,170,0,.55)}#tuneFs.lt .tfCtl .tfAb.solo::before{box-shadow:0 0 0 3px #f07a00,0 0 10px 1px rgba(240,122,0,.5)}
@media (prefers-reduced-motion: reduce){#tuneFs .tfCtl .tfAb::before{transition:none}}
.tfFixAb{display:flex;border:1px solid #363c45;border-radius:16px;overflow:hidden;padding:2px;background:#11141a;flex:none}.tfFixAb button{border:0;margin:0;border-radius:14px;background:transparent;color:#a9b1bc;font-weight:800;font-size:12.5px;min-height:30px;padding:0 10px;white-space:nowrap}.tfFixAb button.on{background:#c7a4ff;color:#1a1030}.tfFixAb button[data-m="o"].on{background:#e8e8ea;color:#111}.tfFix{position:absolute;left:0;right:0;bottom:0;z-index:30;display:flex;justify-content:center;padding:12px}.tfFixBox{background:#1a1e25;border:1.5px solid #3b4250;border-radius:16px;padding:12px 14px;width:min(420px,100%);color:#e8e8ea;box-shadow:0 -6px 24px rgba(0,0,0,.5)}.tfFixRow{display:flex;gap:8px;align-items:center;margin-top:10px}.tfFixRow button{flex:1;min-height:46px;border:1.5px solid #3b4250;border-radius:12px;background:#11141a;color:#e8e8ea;font-weight:800;font-size:16px}.tfFixRow button.pri{background:#9cc3ff;color:#111;border:none}.tfFixRow button.tfCut{flex:0 0 52px;font-size:20px}.tfFixRow button.tfFixN{flex:2;white-space:nowrap;font-size:22px;font-weight:900;color:#7fd99a;background:#0f1a14;border-color:#2f5a40;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;touch-action:manipulation}.tfFixN small{font-size:13px;color:#9aa3ad;font-weight:700;margin-left:6px}.tfFix,.tfFix *{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}.tuneZoom{display:flex;gap:6px;margin:8px 0 4px}.tuneZoom .tfOpen{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:44px;margin:0;border:0;border-radius:12px;background:linear-gradient(135deg,#ffd27a,#c8912e);color:#1a1307;font-weight:800;font-size:.95rem;box-shadow:0 2px 12px rgba(255,190,90,.25)}.tuneZoom .tfOpen .ic{display:grid;place-items:center;width:26px;height:26px;border-radius:8px;background:rgba(26,19,7,.15);font-size:15px}.tuneZoom button{border:1px solid #363c45;border-radius:10px;background:#11141a;color:#a9b1bc;font-weight:700;font-size:.8rem;min-height:32px;padding:0 12px;margin:0}.tuneZoom button.on{background:#9cc3ff;color:#10141a;border-color:#9cc3ff}
/* (12/14 사용자) 키·조 = 그래프 왼쪽 위 피아노 옆(피드백 상자 z6보다 아래) · 닫기 = ✕만, 맨 오른쪽 · 위 줄 버튼 높이 통일·한 줄 */
#tuneFs .tfCvBox .tfKey{position:absolute;left:48px;top:8px;z-index:4;margin:0;height:28px;padding:0 10px;font-size:13px;opacity:.92}#tuneFs .tfCvBox.hasOv .tfKey{top:46px}
#tuneFs .tfBox.tfBox .tfTop.tfTop .tfX{position:sticky!important;right:0!important;top:auto!important;z-index:3;order:9!important;width:36px!important;height:32px!important;min-height:0!important;padding:0!important;margin:0 0 0 auto!important;justify-content:center;align-items:center;gap:0;border-width:1.5px!important;border-radius:16px!important}#tuneFs .tfBox.tfBox .tfTop.tfTop .tfX i{font-size:16px!important;margin:0}
#tuneFs .tfBox.port .tfTop.tfTop .tfXp{display:flex!important}#tuneFs .tfTop.tfTop .tfTheme{height:32px;border-radius:16px}
#tuneFs.advOn .tfBox.tfBox .tfTop.tfTop{flex-wrap:nowrap!important;padding-right:0!important;gap:calc(6px*var(--tf,1))!important}
#tuneFs.advOn .tfBox.tfBox .tfTop.tfTop>button:not(.tfX){flex:none;height:32px!important;min-height:0!important;margin:0!important;padding:0 calc(10px*var(--tf,1))!important;border-radius:16px!important;font-size:calc(13px*var(--tf,1))!important;line-height:1!important;white-space:nowrap;box-sizing:border-box}
#tuneFs.advOn .tfBox.tfBox .tfTop.tfTop>.tfTheme{width:calc(34px*var(--tf,1));padding:0!important}
/* (12/14 사용자 '버튼이 많아져 화면 밖으로 넘어가면 좌우로 스크롤') 조금 줄여도 안 들어가면 옆으로 밀기 · ✕는 늘 오른쪽에 고정 */#tuneFs .tfBox.port .tfTop.tfTop,#tuneFs.advOn .tfBox.tfBox .tfTop.tfTop{flex-wrap:nowrap!important;overflow-x:auto;overflow-y:hidden;overscroll-behavior-x:contain;scrollbar-width:none;touch-action:pan-x}#tuneFs .tfTop::-webkit-scrollbar{display:none}#tuneFs .tfBox.port .tfTop.tfTop>button,#tuneFs .tfBox.port .tfTop.tfTop>.tfLeg{flex:none}#tuneFs .tfTop.tfTop button{touch-action:pan-x}#tuneFs .tfBox.tfBox .tfTop.tfTop .tfX{box-shadow:0 0 0 6px #0e1116}#tuneFs.lt .tfBox.tfBox .tfTop.tfTop .tfX{box-shadow:0 0 0 6px #b9bec5}
#tuneFs .tfLyrMn>.tfLyF{width:210px;overflow-y:auto;overscroll-behavior:contain;box-sizing:border-box}#tuneFs .tfLyrMn .tfLyF button{height:48px;line-height:1;position:relative;padding-right:34px;border-radius:0;touch-action:pan-y}#tuneFs .tfLyrMn .tfLyF button[aria-checked=true]{background:#2f8f57;color:#fff;border-radius:10px}#tuneFs .tfLyrMn .tfLyF button[aria-checked=true]:after{content:"✓";position:absolute;right:12px;top:50%;transform:translateY(-50%);font:800 16px system-ui}
`;
  const css2 = `#tuneSheet{position:fixed;inset:0;z-index:10001;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center}#tuneSheet .tsBox{width:min(520px,100%);box-sizing:border-box;background:#171a20;color:#eceff3;border:1px solid #363c45;border-radius:16px 16px 0 0;padding:14px 14px calc(14px + env(safe-area-inset-bottom))}
#tuneSheet .tsHead{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;font-size:14px}#tuneSheet .tsSrc{font-size:12px;color:#ffd27a}#tuneSheet .tsTx{width:100%;box-sizing:border-box;background:#0f1116;color:#f1f1f1;border:1px solid #3a3f49;border-radius:10px;padding:10px;font-size:16px;line-height:1.5;font-family:inherit;resize:none}
#tuneSheet .tsTxW{position:relative}#tuneSheet .tsTxW .tsTx{padding-right:104px}#tuneSheet .tsClr{position:absolute;right:8px;top:8px;margin:0;border:0;border-radius:12px;background:#2a2f38;color:#eceff3;font-weight:700;font-size:12.5px;min-height:30px;padding:0 10px}
#tuneUndo{position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:10002;display:flex;align-items:center;gap:14px;background:#2a2f38;color:#eceff3;border-radius:14px;padding:10px 12px 10px 16px;font-size:14px;box-shadow:0 4px 18px rgba(0,0,0,.4)}#tuneUndo button{margin:0;border:0;background:transparent;color:#ffd27a;font-weight:800;font-size:14px;min-height:34px;padding:0 6px}
#tuneSheet .tsBox{position:relative}#tuneSheet .tsCf{position:absolute;inset:0;background:rgba(0,0,0,.55);border-radius:16px 16px 0 0;display:flex;align-items:flex-start;justify-content:center;padding-top:30px}
#tuneSheet .tsCfBox{width:calc(100% - 40px);box-sizing:border-box;background:#1e2229;border:1px solid #3a3f49;border-radius:16px;padding:16px;box-shadow:0 10px 30px rgba(0,0,0,.6)}#tuneSheet .tsCfBox b{display:block;font-size:16px;margin-bottom:6px}#tuneSheet .tsCfBox p{margin:0 0 12px;font-size:13.5px;color:#b9bec7;word-break:keep-all}
#tuneSheet .tsCk{display:flex;align-items:center;gap:8px;font-size:14px;margin-bottom:14px}#tuneSheet .tsCk input{width:20px;height:20px;margin:0;accent-color:#7fd99a}
#tuneSheet .tsCfRow{display:flex;gap:8px}#tuneSheet .tsCfRow button{flex:1;min-height:46px;border-radius:22px;border:1px solid #3a3f49;background:#11141a;color:#eceff3;font-weight:800;font-size:15px;margin:0}#tuneSheet .tsCfRow .cfYes{background:#ff8a8a;color:#2a1010;border:0}
#tuneSheet .tsAdj button{touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}#tuneSheet .tsKind{display:flex;gap:0;margin:8px 0 2px;border:1px solid #3a3f49;border-radius:12px;overflow:hidden}#tuneSheet .tsKind button{flex:1;min-height:40px;margin:0;border:0;border-radius:0;background:#11141a;color:#a9b1bc;font-weight:800;font-size:14px}#tuneSheet .tsKind button.on{background:#7fd99a;color:#0f1a14}
#tuneSheet .tsEv{font-size:12px;color:#a9b1bc;margin:8px 0;line-height:1.5;background:#11141a;border-radius:8px;padding:7px 9px}#tuneSheet .tsAdj{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:8px 0;font-size:12.5px;color:#a9b1bc}#tuneSheet .tsAdj button{border:1px solid #363c45;background:#11141a;color:#eceff3;border-radius:8px;min-height:34px;padding:0 10px;margin:0;font-weight:700}
#tuneSheet .tsRow{display:flex;gap:8px;margin-top:10px}#tuneSheet .tsRow button{flex:1;min-height:46px;border-radius:22px;border:1px solid #3a3f49;background:#11141a;color:#eceff3;font-weight:800;font-size:15px;margin:0}#tuneSheet .tsRow .tsOk{background:#7fd99a;color:#10201a;border:0}#tuneSheet .tsRow .tsDel{color:#ff9a9a}#tuneFs .tfMulti .tfMB{display:flex;align-items:center;gap:6px}#tuneFs .tfMulti .tfMI{flex:1;min-width:0;line-height:1.25}#tuneFs .tfMulti .tfMI b{display:block;font-size:14px;color:#ff8fd6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#tuneFs .tfMulti .tfMI .tfFixTm{display:block;margin:0!important;font-size:12px;color:#a9b1bc}#tuneFs .tfMulti .tfMB button{flex:none;min-width:40px;height:44px;margin:0;padding:0 6px;border-radius:22px;border:1.5px solid #4a505c;background:#11141a;color:#eceff3;font-weight:800;font-size:18px}#tuneFs .tfMulti .tfMB button:disabled{opacity:.4}#tuneFs .tfMulti .tfMB button.tfMr{background:#ff6ec7;color:#1a0714;border:0;font-size:14px;padding:0 12px}#tuneFs .tfMulti .tfMB button.tfMr:disabled{background:#2a2f38;color:#8b939e;opacity:1}#tuneFs .tfMulti .tfMH{white-space:normal!important;margin:6px 0 0!important;font-size:11.5px;line-height:1.3;color:#8b939e;text-align:center}#tuneFs .tfModeSeg{display:inline-flex;flex:none;border:1.5px solid #4a505c;border-radius:18px;padding:2px;background:#11141a;margin-right:4px}#tuneFs .tfModeSeg button{border:0;margin:0;border-radius:15px;background:transparent;color:#a9b1bc;font-weight:800;font-size:13px;min-height:0!important;height:30px;padding:0 12px;white-space:nowrap}#tuneFs .tfModeSeg button.on{background:#ffd27a;color:#1d1405}#tuneFs .tfModeSeg button[data-md2="1"].on{background:#ffb86b}#tuneFs.advOn .tfHint,#tuneFs.advOn .tfNote{display:none}#tuneFs.advOn .tfCtl .tfAb button,#tuneFs.advOn .port .tfCtl .tfAb button{min-height:0!important;height:34px!important;font-size:13px!important;padding:0 10px!important}#tuneFs.advOn .port .tfCtl .tfAb{height:auto!important}#tuneFs.advOn .tfLeg{display:none}#tuneFs.advOn .port .tfTop{flex-wrap:wrap;row-gap:6px}#tuneFs.advOn .port .tfModeSeg{order:0}#tuneFs.advOn .port .tfTime{order:1;margin-left:6px}#tuneFs.advOn .port .tfTop{position:relative;padding-right:60px}#tuneFs.advOn .port .tfModeSeg{margin-right:0}#tuneFs.advOn .port .tfTime{margin-left:0!important}#tuneFs.advOn .port .tfTop .tfX{position:absolute;right:0;top:4px;margin:0}#tuneFs.advOn .port .tfTop .tfAdvG{order:2}#tuneFs .tfBrk{display:none}#tuneFs .tfAdvRow{display:flex;align-items:center;gap:8px;flex:none}/* (11/10 19:42 사용자 고) 아래 줄: 일괄 보정·펜·박자·고급 같은 크기 한 줄 · 고급 켜지면 주황으로 밝게 */#tuneFs .port .tfBot .tfAdvRow{flex-wrap:nowrap!important;width:100%;gap:6px;justify-content:flex-end}#tuneFs .port .tfBot .tfAdvRow>*{flex:1 1 0;min-width:0;max-width:25%}#tuneFs .port .tfBot .tfAdvRow .tfAdvG{height:40px!important;min-height:0!important;margin:0!important;padding:0 4px!important;font-size:13px!important;border-radius:20px!important;justify-content:center;display:inline-flex;align-items:center;white-space:nowrap;overflow:hidden}#tuneFs .port .tfBot .tfAdvRow .tfModeSeg{display:flex;padding:0;border:0;background:none}#tuneFs .port .tfBot .tfAdvRow .tfModeSeg button{flex:1;height:40px;border-radius:20px;border:1.5px solid #3b4250;background:#141820;color:#c9cfdb;font-size:13px;padding:0 4px}#tuneFs .tfModeSeg button[data-md2="1"].on{background:#ff9f43!important;border-color:#ffd29a!important;color:#1b1206!important;box-shadow:0 0 0 3px rgba(255,159,67,.35),0 0 14px rgba(255,159,67,.6)}#tuneFs .tfAdvG.advBeatB.on{background:#ff9f43!important;border-color:#ffd29a!important;color:#1b1206!important;box-shadow:0 0 0 3px rgba(255,159,67,.3),0 0 12px rgba(255,159,67,.5)}#tuneFs .port .tfBot .tfAdvRow{justify-content:flex-end;order:99;flex-wrap:wrap;row-gap:6px}#tuneFs .tfAdvRow .tfModeSeg{margin-right:0}#tuneFs.advOn .port .tfTop .tfAdvG{margin-left:0!important;padding:0 9px!important}#tuneFs.advOn .port .tfTop{padding-right:0!important;column-gap:6px}#tuneFs .tfAdvG.advNoteB.on{background:#2a2145!important;color:#efe6ff!important;border-color:#b48cff!important}#tuneFs .tfAdvG.advNoteB{display:inline-flex;align-items:center;gap:5px;border-color:#6d5bb0!important;color:#d9c8ff!important;background:#1e1830!important}#tuneFs .advNoteB i{width:14px;height:14px;border-radius:4px;border:1.5px solid #b48cff;display:grid;place-items:center;font-style:normal;font-size:10px;line-height:1}#tuneFs .advNoteB.on i{background:#b48cff;color:#1b1430}#tuneFs .advNoteB.on i:after{content:"✓"}#tuneFs .advNoteB.on{box-shadow:0 0 10px rgba(180,140,255,.4)}#tuneFs .advNoteB[hidden]{display:none}.tfPop.sm{pointer-events:none;z-index:auto;font-size:12.5px;max-width:min(230px,calc(100% - 8px));padding:5px 9px 6px;border-radius:12px}.tfPop.sm.stu{font-size:14px;max-width:min(240px,calc(100% - 8px))}.tfPop.sm .pH{font-size:10.5px;padding-right:0}.tfPop{position:absolute;z-index:6;width:max-content;max-width:min(280px,calc(100% - 8px));transform:translateY(-100%);background:rgba(58,63,85,.97);border:1.8px solid var(--pc,#c4a3ff);border-radius:14px;padding:7px 11px 8px;box-shadow:0 8px 22px rgba(0,0,0,.55);color:#eceff3;font:600 13.5px/1.4 system-ui,sans-serif;animation:tfPopIn .18s ease;cursor:pointer}.tfPop.down{transform:none}.tfPop.slide{animation:tfPopSl .42s cubic-bezier(.2,.85,.3,1)}@keyframes tfPopSl{from{opacity:0;translate:70vw 0}60%{opacity:1}to{opacity:1;translate:0 0}}.tfPop.out{opacity:0;transition:opacity .7s ease;pointer-events:none}/* (12/11 사용자 '피드백 박스 사라질 때 페이드 0.7초') */.tfPop .pH{font-size:11.5px;font-weight:800;color:var(--pc,#c4a3ff);margin-bottom:1px;padding-right:26px}.tfPop .pT{white-space:pre-wrap;word-break:keep-all}.tfPop.stu{max-width:min(320px,calc(100% - 8px));font-size:16px}.tfPop.stu .pH{padding-right:0;font-size:12.5px}.tfPop.long:not(.open) .pT{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}.tfPop.open .pMore{display:none}.tfPop .pMore{color:#9cc3ff;font-size:12.5px;font-weight:700}.tfPop .pX{position:absolute;right:7px;top:6px;width:24px;height:24px;min-height:0!important;padding:0!important;border-radius:50%;border:1.5px solid #e07a7a;background:transparent;color:#e07a7a;font-size:12px;line-height:1}.tfPop .pEd{display:flex;gap:6px;margin-top:7px}.tfPop .pEd button{flex:1;min-height:0!important;height:30px;border-radius:9px;border:0;font-size:12.5px;font-weight:700;background:#4b5170;color:#f4f2ff}.tfPop .pEd [data-pe=del]{background:#5a3040;color:#ffb3b3}#tuneFs.lt .tfPop{background:#fff;color:#222;box-shadow:0 6px 18px rgba(80,60,140,.25)}#tuneFs.lt .tfPop .pH{filter:brightness(.62) saturate(1.5)}#tuneFs.lt .tfPop .pMore{color:#2f6fd6}#tuneFs.lt .tfPop .pEd button{background:#f0ebff;color:#5a3cc0}#tuneFs.lt .tfPop .pEd [data-pe=del]{background:#ffecec;color:#d23c3c}#tuneFs.lt .tfPop .pX{border-color:#d23c3c;color:#d23c3c}.tfPop:after{content:"";position:absolute;left:var(--ax,16px);bottom:-8px;border:8px solid transparent;border-bottom:0;border-top-color:var(--pc,#c4a3ff)}.tfPop.down:after{bottom:auto;top:-8px;border-top:0;border-bottom:8px solid var(--pc,#c4a3ff)}@keyframes tfPopIn{from{opacity:0}to{opacity:1}}#tuneFs.advOn .port .tfTop .tfBrk{display:block;flex-basis:100%;height:0;order:1}#tuneFs .tfBox:not(.port) .tfTop .tfX{height:36px!important;min-height:0!important;padding:0 12px!important;font-size:13px!important;border-width:1.5px!important;border-radius:18px!important}#tuneFs .tfBox:not(.port) .tfTop .tfX i{font-size:16px}#tuneFs .tfUR{display:inline-flex;gap:4px;flex:none;margin:0 4px}#tuneFs .tfUR button{width:36px;height:36px;min-height:0!important;padding:0;margin:0;border-radius:18px;border:1.5px solid #4a505c;background:#11141a;color:#eceff3;font-size:19px;font-weight:800;line-height:1}#tuneFs .tfUR button:disabled{opacity:.35}#tuneFs .tfHist{position:absolute;inset:0;z-index:40;background:rgba(0,0,0,.5);display:flex;align-items:flex-end;justify-content:center}#tuneFs .tfHistBox{width:100%;max-width:520px;max-height:62%;display:flex;flex-direction:column;background:#161a21;border:1px solid #363c45;border-radius:18px 18px 0 0;padding:12px 12px 14px}#tuneFs .tfHistHd{display:flex;align-items:center;gap:8px;margin-bottom:8px}#tuneFs .tfHistHd b{font-size:15px}#tuneFs .tfHistHd span{font-size:12px;color:#8b939e;flex:1}#tuneFs .tfHistX{width:36px;height:36px;min-height:0!important;padding:0;border-radius:18px;border:1.5px solid #4a505c;background:#11141a;color:#eceff3;font-size:16px}#tuneFs .tfHist ol{list-style:none;margin:0;padding:0;overflow:auto;display:flex;flex-direction:column;gap:6px}#tuneFs .tfHist li{margin:0}#tuneFs .tfHist li button{width:100%;min-height:0!important;height:42px;text-align:left;padding:0 14px;border-radius:12px;border:1px solid #363c45;background:#11141a;color:#e8e8ea;font-size:14px;font-weight:700;margin:0}#tuneFs .tfHist li button.cur{border-color:#7fd99a;background:#14231b;color:#c9f5d6}#tuneFs .tfHist li button.fut{opacity:.5;border-style:dashed}#tuneFs.advOn .port .tfUR{order:0}#tuneFs .rpNo{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:12px;font-size:14px;color:#cfd5dd;min-height:40px}#tuneFs .rpNo input{width:20px;height:20px;margin:0;accent-color:#ffd27a}#tuneFs .rpOk{margin:6px 0 0;width:100%;min-height:42px;border-radius:21px;border:0;background:#ffd27a;color:#2a1a00;font-weight:800;font-size:15px}/* (11/05 사용자 스크린샷) 가로 + 🎛 고급 창: 그래프가 얇은 띠로 눌리지 않게 — 창을 오른쪽 전체 높이 패널로, 그래프·원음/보정본은 왼쪽 */#tuneFs .tfBox:not(.port):has(.tfFix.inBot.tfUni){display:grid;grid-template-columns:minmax(0,1fr) min(360px,48vw);grid-template-rows:auto minmax(0,1fr) auto;column-gap:10px}#tuneFs .tfBox:not(.port):has(.tfFix.inBot.tfUni)>.tfTop{grid-column:1/-1;grid-row:1}#tuneFs .tfBox:not(.port):has(.tfFix.inBot.tfUni)>.tfCvBox{grid-column:1;grid-row:2;min-height:0;height:auto}#tuneFs .tfBox:not(.port):has(.tfFix.inBot.tfUni)>.tfBot{display:contents}#tuneFs .tfBox:not(.port):has(.tfFix.inBot.tfUni) .tfCtl{grid-column:1;grid-row:3;justify-self:center;margin-top:6px}#tuneFs .tfBox:not(.port) .tfFix.inBot.tfUni{grid-column:2;grid-row:2/4;min-height:0!important;max-height:100%;overflow-y:auto;margin:0}/* (11/05 사용자 시안 승인) 보정 모드 한 창: 위(시간·✂·↺ / 음정 / 타이밍)는 고정, 아래 고급만 스크롤 */#tuneFs .tfFix.inBot.tfUni{display:flex!important;flex-direction:column;height:clamp(190px,36vh,260px);flex:none;min-height:0!important;padding:0;margin:0}#tuneFs .tfFix.tfUni .tfFixBox{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;justify-content:flex-start!important;padding:0 8px 6px!important;display:block!important}#tuneFs .tfFix.tfUni .tfUniTop{position:sticky;top:0;z-index:2;background:#1a1e25;padding:6px 0 4px}#tuneFs .tfFix.tfUni .tfFixHd{display:flex;align-items:center;gap:8px;margin-bottom:4px;min-height:34px}#tuneFs .tfFix.tfUni .tfFixTm{font-size:12px;color:#9aa3ad}#tuneFs .tfFix.tfUni .tfFixSt{display:block;font-size:11.5px;color:#7fd99a;min-height:14px;line-height:14px;margin:0 0 2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#tuneFs .tfFix.tfUni .tfFixSt:empty{display:none}#tuneFs .tfBot .tfFix.tfUni .tfFixRow button.tfIc{flex:.9;font-size:19px}#tuneFs .tfFix.tfUni .tfOrgRow{display:flex;align-items:center;gap:8px;margin-top:10px;padding-top:8px;border-top:1px solid #2c3038;font-size:12px;color:#9aa3ad;line-height:1.4}#tuneFs .tfFix.tfUni .tfOrgRow span{flex:1}#tuneFs .tfFix.tfUni .tfOrgRow button{flex:none;height:36px;min-height:0!important;padding:0 14px;margin:0;border-radius:12px;border:1.5px solid #6b3a58;background:#11141a;color:#ffb3dd;font-size:13.5px;font-weight:800}#tuneFs .tfUniIc{margin-left:auto;display:flex;gap:6px;flex:none}#tuneFs .tfUniIc button{position:relative;overflow:hidden;width:40px;height:34px;min-height:0!important;padding:0;margin:0;border-radius:12px;border:1.5px solid #4a505c;background:#11141a;color:#eceff3;font-size:17px;font-weight:800;line-height:1}#tuneFs .tfUniIc button.hold::after{content:"";position:absolute;left:0;bottom:0;height:4px;width:100%;background:#ffd27a;transform-origin:left;animation:tfHold 1s linear forwards}#tuneFs .tfFix.tfUni .tfT{display:flex!important;margin-top:4px}#tuneFs .tfFix.tfUni .tfP{gap:4px}#tuneFs .tfBot .tfFix.tfUni .tfP button{flex:none;width:34px;min-width:0;min-height:0;height:44px;padding:0;font-size:15px}#tuneFs .tfBot .tfFix.tfUni .tfP button.tfTm{width:30px;font-size:14px;color:#5fd4ff;background:#0d1a20;border-color:#2b5566}#tuneFs .tfBot .tfFix.tfUni .tfP button.tfFixN{flex:1;width:auto;font-size:19px}#tuneFs .tfBot .tfFix.tfUni .tfP button.tfLen{font-size:12.5px;font-weight:800;color:#ffd27a;background:#1d1a0d;border-color:#5a4a1f}#tuneFs .tfFix.tfUni .tfFixLab{display:none!important}#tuneFs .tfBot .tfFix.tfUni .tfFixRow button{min-height:40px;height:40px;font-size:16px}#tuneFs .tfBot .tfFix.tfUni .tfP button.tfFixN{font-size:19px}#tuneFs .tfFix.tfUni .tfLb{flex:none;font-size:12px;color:#9aa3ad;padding:0 2px}#tuneFs .tfFix.tfUni .tfA{display:block}#tuneFs .tfFix.tfUni .tfFixTm,#tuneFs .tfFix.tfUni .tfFixSt{font-family:inherit}#tuneFs .port .tfNav{width:100%;box-sizing:border-box}#tuneFs .port .tfNav button{min-width:0;flex:1}#tuneFs .tfFix.tfUni .advPanel{margin-top:6px;border-top:1px solid #2c3038;padding-top:6px}#tuneFs .tfFix.tfUni .advPanel .advBody{max-height:none;overflow:visible}#tuneFs .tfFix.tfUni .advRst{display:none!important}#tuneFs .tfFix.tfUni .advTabs{flex-wrap:nowrap;overflow-x:auto}#tuneFs .tfFix.tfUni .advTabs{gap:3px}#tuneFs .tfFix.tfUni .advTabs button{flex:none;min-width:0!important;padding:0 8px!important;font-size:13px!important}#tuneFs .tfFix.tfUni .advTabs button.tfOrg{position:sticky;right:0;margin:0 0 0 auto!important;padding:0 9px!important;border:1.5px solid #6b3a58!important;background:#1a1218!important;color:#ffb3dd!important;font-weight:800}#tuneFs .tfDockMsg{margin:auto;text-align:center;color:#9aa3ad;font-size:14px;line-height:1.6}#tuneFs .tfFix.tfDock .tfFixBox{display:flex!important;align-items:center;justify-content:center}#tuneFs .tfBox:not(.port) .tfFix.inBot.tfUni{height:auto}#tuneFs .tfBox:not(.port):has(.tfUni) .tfNav{display:flex;gap:6px}#tuneFs .tfBox:not(.port):has(.tfUni) .tfNav button{min-width:0;padding:0 10px;height:40px!important;min-height:0!important;font-size:13px}/* (11/13 18:36 사용자 '가로 모드일 땐 트랜스포트 버튼이 없네') 가로에서도 처음·-5초·▶·+5초 */#tuneFs .tfFix.tfUni .tfStRow .tfRaw{flex:none;height:24px!important;min-height:0!important;padding:0 10px!important;margin:0 0 0 auto!important;border-radius:12px;border:1.5px solid #3b5a7a!important;background:#121a24!important;color:#9cc3ff!important;font-size:12.5px!important;font-weight:800}#tuneFs .tfFix.tfUni .tfStRow .tfRaw.on{background:#9cc3ff!important;color:#0d1622!important;border-color:#9cc3ff!important}#tuneFs .tfFix.tfUni .tfStRow .tfRaw+.tfOrg{margin-left:6px!important}#tuneFs .tfFix.tfUni .tfStRow{display:flex;align-items:center;gap:8px;min-height:24px;margin:0 0 4px}#tuneFs .tfFix.tfUni .tfStRow .tfFixSt{flex:1;margin:0!important;min-width:0}#tuneFs .tfFix.tfUni .tfStRow .tfOrg{flex:none;height:24px!important;min-height:0!important;padding:0 11px!important;margin:0 0 0 auto!important;border-radius:12px;border:1.5px solid #6b3a58!important;background:#1a1218!important;color:#ffb3dd!important;font-size:12.5px!important;font-weight:800}#tuneFs .tfOct{font-size:12px!important;font-weight:800;letter-spacing:-.3px}#tuneFs .tfOct.on{color:#ffcf99;border-color:#ffb86b!important;box-shadow:0 0 10px rgba(255,184,107,.35)}/* (11/09 01:04 사용자 시안 승인) 고급 창 세로 다이어트 — 그림·눈금은 그대로, 버튼 안팎 위아래 여백만 */#tuneFs .port .tfFix.inBot.tfUni{height:auto!important;max-height:260px}#tuneFs .tfFix.tfUni .tfUniTop{padding:4px 0 2px!important}#tuneFs .tfBot .tfFix.tfUni .tfP button,#tuneFs .tfBot .tfFix.tfUni .tfFixRow button{height:36px!important;min-height:0!important}#tuneFs .tfFix.tfUni .advPanel{margin-top:4px!important;padding-top:5px!important}#tuneFs .tfFix.tfUni .advTabs button{height:28px!important}#tuneFs .tfFix.tfUni .advCells{margin:0!important}#tuneFs .tfFix.tfUni .advBody{margin-top:-1px}#tuneFs .tfFix.tfUni .advCells+.advCells{margin-top:5px!important}#tuneFs .tfFix.tfUni .advCells .advSc{height:46px!important;gap:0!important}#tuneFs .tfFix.tfUni .advScI{inset:4px 18px!important;height:calc(100% - 8px)!important}#tuneFs .tfFix.tfUni .advSc.vert .advScT{top:13px!important;bottom:13px!important}#tuneFs .tfFix.tfUni .advSc.vert .advScA.a1{top:1px!important}#tuneFs .tfFix.tfUni .advSc.vert .advScA.a2{bottom:1px!important}#tuneFs .tfFix.tfUni .advTip{margin:4px 2px 0!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.3!important}#tuneFs .port .tfNav button{height:32px!important;font-size:14px!important}#tuneFs .port .tfCtl{row-gap:4px!important}
#tuneFs .tfFix.tfMulti.tfUni .tfMH{white-space:normal;flex:none;margin-top:6px}#tuneFs .tfFix.tfMulti.tfUni .tfFixBox{padding-top:8px!important}/* (11/05 사용자) 가로 모드 안내: 폰이 세로 → 가로로 돌아가는 움직임 */#tuneFs .rpPh{position:relative;width:72px;height:72px;margin:0 auto 8px}#tuneFs .rpPh b{position:absolute;left:50%;top:50%;width:30px;height:52px;margin:-26px 0 0 -15px;box-sizing:border-box;border:3px solid #ffd27a;border-radius:8px;background:#232a35;animation:rpTurn 2.6s ease-in-out infinite}#tuneFs .rpPh b i{position:absolute;left:50%;top:4px;width:8px;height:2px;margin-left:-4px;border-radius:1px;background:#ffd27a}#tuneFs .rpPh u{position:absolute;right:-2px;top:-2px;text-decoration:none;font-size:20px;line-height:1;color:#ffd27a;animation:rpArrow 2.6s ease-in-out infinite}@keyframes rpTurn{0%,18%{transform:rotate(0)}48%,76%{transform:rotate(-90deg)}100%{transform:rotate(0)}}@keyframes rpArrow{0%,18%{opacity:1}30%,76%{opacity:0}100%{opacity:1}}@media (prefers-reduced-motion:reduce){#tuneFs .rpPh b,#tuneFs .rpPh u{animation:none}#tuneFs .rpPh b{transform:rotate(-90deg)}#tuneFs .rpPh u{display:none}}
#tuneFs .tfMulti.tfMV .tfMRd,#tuneFs .tfMulti.tfMV .tfMH{display:none}#tuneFs .tfMulti .tfMAr{display:flex;align-items:center;gap:6px;flex-wrap:nowrap}#tuneFs .tfMulti .tfMAr .advGVol{margin-left:auto;flex:0 1 auto;min-width:0;padding:0;border:0;background:none}#tuneFs .tfMulti .tfMAr .advGVol .advL{font-size:12px;margin-right:4px;white-space:nowrap}#tuneFs .tfMulti .tfMAr .advGVol.off{opacity:.4;pointer-events:none}/* (11/13 18:45) 여러 음 볼륨 · 두 줄 */#tuneFs .tfOv{position:absolute;left:8px;right:8px;top:0;height:16px;z-index:6;cursor:pointer;touch-action:none}
#tuneFs .tfTop .tfHintTop{order:1;flex:1;min-width:0;max-width:none!important;font-size:11.5px;line-height:1.35;text-align:left;color:#8d96a3}#tuneFs.lt .tfTop .tfHintTop{color:#4a515c}#tuneFs .tfFirstF{position:absolute;left:44px;bottom:14px;z-index:5;margin:0;display:flex;flex-direction:column;align-items:center;gap:1px;min-height:0!important;height:auto!important;min-width:0!important;padding:4px 8px!important;border:0!important;border-radius:10px!important;background:transparent!important;box-shadow:none!important;color:#cfd5de!important;opacity:0;pointer-events:none;transition:opacity .15s}#tuneFs .tfFirstF b{font:bold 15px system-ui,sans-serif}#tuneFs .tfCvBox .tfFirst.tfFirstT{position:absolute;left:44px;top:10px;z-index:7;flex:none;width:auto;min-width:0;min-height:0;height:auto;margin:0;padding:5px 11px;border-radius:10px;border:1px solid rgba(255,255,255,.18);background:rgba(21,25,34,.72);color:#ffb86b;font:bold 13px system-ui,sans-serif;line-height:1.2;white-space:nowrap}#tuneFs.lt .tfCvBox .tfFirst.tfFirstT{background:rgba(255,255,255,.85);border-color:rgba(30,40,60,.18);color:#c05a00}#tuneFs .tfFirstF small{font:11px system-ui,sans-serif;letter-spacing:2px}#tuneFs .tfFirstF.lt{color:#3a4250!important}#tuneFs.tfStu .port .tfBot .tfNote{order:200!important;margin:2px 0 0;font-size:11.5px;line-height:1.4}/* (12/11 사용자) 안내 문구는 맨 아래 */#tuneFs.tfStu .tfMid{min-height:0!important;padding:0;box-sizing:border-box;z-index:4}#tuneFs.tfStu .tfMid.stay{pointer-events:auto;cursor:pointer}#tuneFs.tfStu .tfMid:focus-visible{outline:2px solid #9cc3ff;opacity:1}@media (max-height:560px){#tuneFs.tfStu .tfBox:not(.port) .tfHint{display:block!important;max-width:40%}}#tuneFs.tfStu .tfMid{top:50%;width:76px;height:76px;margin:-38px 0 0 -38px;font-size:30px;background:rgba(20,24,32,.42);border:1.5px solid rgba(255,255,255,.22);color:rgba(255,255,255,.72)}#tuneFs.tfStu.lt .tfMid{background:rgba(255,255,255,.5);border-color:rgba(0,0,0,.15);color:rgba(30,30,40,.6)}#tuneFs.tfStu .tfCtl,#tuneFs.tfStu .port .tfCtl{flex-direction:row!important;align-items:center;gap:6px!important}#tuneFs.tfStu .tfNav,#tuneFs.tfStu .port .tfNav{order:-1;flex:none;width:auto!important}#tuneFs.tfStu .port .tfNav button{flex:none}#tuneFs.tfStu .tfNav button{min-width:0!important;min-height:0!important;height:36px!important;padding:0 10px!important;font-size:13px!important}#tuneFs.tfStu .tfAbW{flex:1;min-width:0;display:flex;justify-content:center}#tuneFs.tfStu .tfCtl .tfAb,#tuneFs.tfStu .port .tfCtl .tfAb{width:100%;max-width:260px;height:42px;padding:3px}#tuneFs.tfStu .tfCtl .tfAb button,#tuneFs.tfStu .port .tfCtl .tfAb button{min-height:0!important;height:34px!important;font-size:14px!important;padding:0 4px!important}#tuneFs.tfStu .tfCtl .tfTipsBtn{flex:none;margin:0!important;height:36px!important;padding:0 10px!important}#tuneFs.tfStu .port .tfBot{gap:6px}#tuneFs .tfAbRow .tfFirst{flex:none!important;width:auto!important;min-width:0!important;margin:0 6px 0 0!important;padding:0 10px!important;font-size:13px!important;white-space:nowrap}.port .tfBot .tfCtl{order:100!important}#tuneFs .tfFix.tfV4{border-radius:16px;box-shadow:0 8px 24px rgba(0,0,0,.55)}#tuneFs .tfOvB .tfFirst.inOv{flex:none;width:30px;height:26px;min-height:0;margin:0;padding:0;border-radius:8px;border:1px solid #3a3f49;background:#151922;color:#ffb86b;font-size:13px;line-height:1}#tuneFs .tfCvBox.hasOv .tfCoach{top:46px}#tuneFs.advOn .port .tfTop{padding-right:54px!important;flex-wrap:nowrap!important}#tuneFs.advOn .port .tfTop .tfBrk{display:none!important}#tuneFs.advOn .port .tfTop>button:not(.tfX):not(.tfKey){flex-shrink:0}#tuneFs.advOn .port .tfTop .tfX{width:46px!important;padding:0!important;justify-content:center;font-size:0!important;gap:0}#tuneFs.advOn .port .tfTop .tfX i{font-size:20px;font-style:normal}#tuneFs.advOn .port .tfTop .tfTime{display:none!important}#tuneFs.advOn .port .tfTop .tfNoteChip{font-size:0!important;padding:0 7px!important;flex:none;gap:4px;margin-left:0!important}#tuneFs.advOn .port .tfTop .tfNoteChip::after{content:"💬";font-size:16px}#tuneFs.advOn .port .tfTop .tfNoteChip b{font-size:12px;margin-left:3px}#tuneFs.advOn .port .tfTop .tfNoteChip .tfCk{font-size:12px}#tuneFs.advOn .port .tfTop{column-gap:5px!important}#tuneFs.advOn .port .tfTop .tfKey{padding:0 8px!important;margin-left:0!important;min-width:0;max-width:none!important;flex:0 1 auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#tuneFs .tfBox:has(.tfOvB) .tfTop .tfTime{display:none}#tuneFs .tfCvBox.hasOv{padding-top:38px;box-sizing:border-box}#tuneFs .tfOv.tfOvB{height:34px;top:2px;display:flex;align-items:center;gap:6px;padding:0 6px;border-radius:9px;background:rgba(11,13,17,.82);box-sizing:border-box}#tuneFs .tfOvB::before{display:none}#tuneFs .tfOvC{flex:1;min-width:0;height:26px;display:block}#tuneFs .tfOvT{flex:none;font-size:11px;font-weight:800;color:#ffb86b;font-variant-numeric:tabular-nums}#tuneFs .tfOvT.tfOvE{color:#a9b1bc}#tuneFs .tfOv::before{content:"";position:absolute;left:0;right:0;top:6px;height:4px;border-radius:2px;background:rgba(255,255,255,.14)}#tuneFs .tfOvW{position:absolute;top:5px;height:6px;border-radius:3px;background:rgba(156,195,255,.45)}#tuneFs .tfOvP{position:absolute;top:3px;width:10px;height:10px;margin-left:-5px;border-radius:50%;background:#ff9a3d;box-shadow:0 0 0 2px #0b0d11}/* (11/13 18:57) 1분 넘는 곡 전체 타임라인 */#tuneFs .tfAbRow{display:flex;align-items:center;justify-content:center;gap:8px;max-width:100%}#tuneFs .tfAbRow>button{width:44px;height:44px;min-height:0!important;flex:none;padding:0;margin:0;border-radius:22px;border:1.5px solid #4a505c;background:#11141a;color:#eceff3;font-size:21px;font-weight:800;line-height:1}#tuneFs .tfAbRow>button:disabled{opacity:.35}/* (11/06 18:13 사용자 '버튼 정렬') 세로: ↶ 스위치 ↷ 줄 · 처음 -5 ▶ +5 줄 · 아래 고치기 칸의 좌우 끝을 같게 */#tuneFs .port .tfCtl{align-self:stretch}#tuneFs .port .tfAbRow{width:100%;justify-content:space-between}#tuneFs .port .tfAbRow .tfAbW{flex:1;min-width:0}#tuneFs .port .tfAbRow .tfAb{width:100%!important;max-width:none!important}#tuneFs .port .tfNav{margin-left:0!important;margin-right:0!important;padding-left:0!important;padding-right:0!important;width:100%}#tuneFs .port .tfNav button{flex:1;min-width:0!important}#tuneFs .port .tfFix.inBot,#tuneFs .port .tfFix.inBot .tfFixBox{margin-left:0!important;margin-right:0!important}/* (11/06 18:13 사용자) 폰 가로(높이 낮음): 긴 안내 글이 좁은 기둥으로 찌그러져 음정선을 밀어냄 → 안내 글 숨김(💡 팁 보기로 볼 수 있음) */@media (max-height:560px){#tuneFs .tfBox:not(.port) .tfHint,#tuneFs .tfBox:not(.port) .tfNote:not(.tfNoteTop){display:none!important}#tuneFs .tfBox:not(.port) .tfBot{justify-content:center}}/* (11/06 17:35 사용자) ↶ ↷ 더 크게 — 원음|보정본 스위치와 같은 높이(스위치 높이를 따라감) */#tuneFs .tfAbRow>button{height:auto!important;align-self:stretch;width:58px;border-radius:16px;font-size:26px}#tuneFs .tfAbRow .tfAb,#tuneFs .port .tfAbRow .tfAb{width:min(190px,calc(100vw - 150px))}#tuneFs .port .tfAbRow .tfAb button{padding:0 8px;font-size:15px}`;
  const css3 = `/* (11/18 V4 팝업) */#tuneFs .tfFix.tfV4{border-radius:16px 16px 0 0;box-shadow:0 -8px 24px rgba(0,0,0,.55);background:#151922;border-top:1px solid #2c3340}
#tuneFs .tfFix.tfV4 .tfV4Box{display:flex;flex-direction:column;gap:6px;padding:8px 8px 6px!important;position:relative}
#tuneFs .tfV4R{display:flex;gap:4px}#tuneFs .tfV4R>*{flex:1 1 0!important;min-width:0!important}#tuneFs .tfV4B.tfOct i{font-size:14px;font-weight:800}#tuneFs .tfV4R .advSc .advScB.semi{background:#ffb86b!important;color:#1a1206!important;font-weight:900}#tuneFs .tfV4R .advSc.semi{border-color:#ffb86b!important;box-shadow:0 0 0 2px rgba(255,184,107,.35)}#tuneFs .tfV4Mg{position:absolute;left:10px;top:-30px;height:26px;padding:0 10px;border-radius:13px;border:1px solid #3b4250;background:#151922;color:#eceff3;font-size:12px;margin:0}
#tuneFs .tfV4R .advSc,#tuneFs .tfV4R .tfV4B{width:auto!important;min-width:0;height:48px;margin:0;padding:0;border-radius:10px;box-sizing:border-box}
#tuneFs .tfV4R .advSc .advScI{position:absolute!important;inset:auto!important;left:10%!important;top:4px!important;width:80%!important;height:15px!important;opacity:.5!important;pointer-events:none}
#tuneFs .tfV4R .advSc .advScL{position:absolute;left:0;right:0;bottom:4px;margin:0!important;font-size:9.5px!important;font-weight:700!important;line-height:1;letter-spacing:-.4px;white-space:nowrap;overflow:hidden;color:#a9b1bc!important;text-align:center}
#tuneFs .tfV4R .advSc.on .advScL{color:#ffb86b!important}
#tuneFs .tfV4R .advSc .advScL em{display:none}
#tuneFs .tfV4R .advSc .advV{position:absolute;left:0;right:0;top:20px;margin:0!important;font-size:11px!important;font-weight:800;line-height:1;text-align:center;white-space:nowrap;overflow:hidden;letter-spacing:-.3px}
#tuneFs .tfV4R .advSc .advScA{display:none}
#tuneFs .tfV4R .advSc.v4off{opacity:.35;pointer-events:none}
/* (11/24 사용자 C안 · 살구 주황) 아이콘 또렷하게 + 가운데 전체상하 패드 */#tuneFs .tfV4R .advSc .advScI{opacity:.85!important}#tuneFs .tfV4R .advSc .advScI path{stroke:#ffb86b}#tuneFs .tfV4B i{color:#ffb86b}
#tuneFs .tfV4R>.tfV4Key{flex:1.35 1 0!important;border:2px solid #ffb86b!important;background:#1b1a14!important}#tuneFs .tfV4R>.tfV4Key .advScI{height:17px!important;top:3px!important}#tuneFs .tfV4R>.tfV4Key .advScI path{stroke-width:3.2}
#tuneFs .tfV4R>.tfV4Key .advScL{color:#ffb86b!important;font-size:10.5px!important;bottom:2px}#tuneFs .tfV4R>.tfV4Key .advV{font-size:12px!important;color:#fff;top:19px}
#tuneFs .tfV4B{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;border:1.5px solid #3b4250;background:#11141a;color:#eceff3}
#tuneFs .tfV4B i{font-style:normal;font-size:17px;line-height:1}#tuneFs .tfV4B small{font-size:9.5px;color:#a9b1bc;line-height:1}
#tuneFs .tfV4B.on{border-color:#7fd99a;background:#16261c}#tuneFs .tfV4B.hold{border-color:#ffb86b}#tuneFs .tfMulti.tfMV4 .tfFixBox{display:flex!important;flex-direction:column;gap:6px;padding:8px 8px 6px!important;overflow:visible!important}#tuneFs .tfMulti.tfMV4 .tfV4B{font-weight:800}#tuneFs .tfMulti.tfMV4 .tfV4B:disabled{opacity:.4}#tuneFs .tfMulti.tfMV4 .tfV4B.on{border-color:#7fd99a;background:#16261c}#tuneFs .tfMulti.tfMV4 .tfMHd{flex:1.35 1 0!important;border:2px solid #b48cff;background:#1e1830;gap:3px}#tuneFs .tfMulti.tfMV4 .tfMHd b{display:block;font-size:13px;color:#e4d4ff;line-height:1;white-space:nowrap}#tuneFs .tfMulti.tfMV4 .tfMHd .tfFixTm{display:block;margin:0!important;font-size:9.5px;color:#a9b1bc;line-height:1;white-space:nowrap}#tuneFs .tfMulti.tfMV4 .tfV4R>.advGVol{position:relative;display:block;margin:0!important;padding:0!important;border:0!important;background:none!important}#tuneFs .tfMulti.tfMV4 .advGVol .advL{display:none}#tuneFs .tfMulti.tfMV4 .advGVol .advSc{width:100%!important;border:1.5px solid #3b4250;background:#11141a;position:relative}#tuneFs .tfMulti.tfMV4 .advGVol.off .advSc{opacity:.35;pointer-events:none}#tuneFs .tfMulti.tfMV4 .tfV4R>[data-mx] i{color:#e07a7a}#tuneFs .tfMulti.tfMV4 .tfV4R>[data-mf="1"][data-v="-1"]{margin-left:4px!important}#tuneFs .tfMulti.tfMV4 .advGVol .advScB{left:auto;right:-60px;transform:none;bottom:calc(100% + 62px);white-space:normal;width:max-content;max-width:min(300px,calc(100vw - 24px));display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;line-height:1.3}#tuneFs.lt .tfBot .tfV4B,#tuneFs.lt .tfV4B{background:#11141a;color:#eceff3;border-color:#3b4250}#tuneFs.lt .tfBot .tfV4B.on,#tuneFs.lt .tfV4B.on{border-color:#7fd99a;background:#16261c}#tuneFs.lt .tfBot .tfV4B.hold{border-color:#ffb86b}
#tuneFs .tfV4P{display:flex;gap:6px;align-items:stretch;margin:0}#tuneFs .tfV4P>button{min-height:40px;margin:0}
#tuneFs .tfV4P .tfFixN{flex:1 1 auto!important}#tuneFs .tfV4P>[data-d]{flex:none!important;width:56px!important;min-width:0!important}#tuneFs .tfV4P .tfV4O{flex:none!important;width:44px!important;min-width:0!important;padding:0!important;font-size:12px}#tuneFs .tfV4P .tfV4Sw{flex:none!important}
#tuneFs .tfV4Sw{flex:none;width:34px;min-width:0;padding:0;font-size:10px;border-radius:10px;border:1px dashed #3b4250;background:transparent;color:#7f8794}
#tuneFs .tfStRow .tfV4Sw{height:28px;margin-left:4px}
#tuneFs .tfV4St{position:absolute;right:10px;top:-22px;font-size:11px;color:#9cc3ff;pointer-events:none;white-space:nowrap;text-shadow:0 1px 3px #000}
#tuneFs .tfV4St:empty{display:none}`;
  if (typeof document !== "undefined" && document.head) { const s2 = document.createElement("style"); s2.textContent = css2; document.head.appendChild(s2); }
  if (typeof document !== "undefined" && document.head) { const s = document.createElement("style"); s.textContent = css; document.head.appendChild(s); }
  if (typeof document !== "undefined" && document.head) { const s3 = document.createElement("style"); s3.textContent = css3; document.head.appendChild(s3); }
  G.Tune = { popSync: popSyncF, fixLinks, fixAbs, tone, toneOff, draw, wire, load, legend, range, col, tgCol, fitAt, delta, semiLabel, sangLabel, sheet, undo, openFull, noteName, WIN, HEAD, ZOOM_HALF, tmapOf, mapT, backFix, hasBack, bodyOf, quantPlan, lyrMove, lyrRestore, lyrRetext, lyrBase, sylCut, sylTimes, lyrDashes, dashOp }; G.Tune._leapIdx = leapIdx; G.Tune._peaksOf = peaksOf; G.Tune._waveBand = waveBand; G.Tune._leapView = leapView; G.Tune._steepCut = steepCut;
})(typeof window !== "undefined" ? window : globalThis);
