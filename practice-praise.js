/* 🔥 연습 칭찬(2026-12-16 사용자 '발성 연습뿐만 아니라 게임도 연습 참여로 보고, 자꾸 칭찬해 줄 수 있는 느낌으로 성장 그래프·UI·칭찬 시스템') — 수강생 앱 전용.
   자료(이 폰에만 있는 것, 서버로 보내는 것 없음):
     · 연습 천재 기록 vn_pitch_me(Play.pitchDays: 날짜별 초 — 기록 도전·발성 스케일·자유 연습)
     · 게임 기록 sn_games(GameLog: '계정|날짜' → 판마다 s 초·성적) — 높낮이 맞히기·귀 측정·스페이스소닉·스페이스 스타·보컬 드래곤 등 모두 '연습'
   원칙(장기 수강생 원칙): 남과 비교 없음 · 못 한 것·줄어든 것은 말하지 않음 · 사실인 숫자만 · 쌓이는 값(누적 시간·연습한 날)을 주인공으로(줄지 않으니 늘 칭찬할 거리)
   칭찬 고르기: ① 게임 개인 최고 ② 연속 일수 이정표 ③ 연습한 날 이정표 ④ 누적 시간 이정표 ⑤ 방금 더 한 만큼 ⑥ 오늘 한 것 ⑦ 지금까지 쌓은 것(+ 부드러운 권유)
   새 칭찬이 생기면(①~⑤) 아래쪽 작은 축하 카드 한 장(4초, 눌러 닫기) — 하루 6장까지, 처음 켤 땐 띄우지 않고 기준만 저장 */
(function (G) {
  "use strict";
  const SNAP = "sn_praise", DAY_CAP = 6, MIN_DAY = 30;   // 하루 30초 넘게 하면 '연습한 날'
  const pad = (n) => String(n).padStart(2, "0");
  const dk = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const isDay = (k) => /^\d{4}-\d{2}-\d{2}$/.test(String(k || ""));
  const dnum = (k) => Math.floor(Date.parse(k + "T12:00:00Z") / 864e5);   // 날짜 번호(dstr과 짝)
  const dstr = (n) => { const d = new Date(n * 864e5); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const LS = { get(k) { try { return JSON.parse(G.localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { G.localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const N = (v) => (Number.isFinite(+v) ? +v : 0);
  const fmt = (sec) => { sec = Math.round(N(sec)); if (sec < 60) return sec + "초"; const m = Math.round(sec / 60); return m < 60 ? m + "분" : Math.floor(m / 60) + "시간" + (m % 60 ? " " + (m % 60) + "분" : ""); };
  const HI = { quiz: 1, star: 1, vdef: 1, fall: 1, drone: 1 };   // 클수록 좋은 성적(개인 최고 칭찬) — 귀 측정·슬라이더(작을수록 좋음)는 '최고'를 따로 셈
  const UNIT = { quiz: "개 맞힘", star: "개 별", vdef: "마리 정화", fall: "점", drone: "개 맞힘", auto: "센트까지 구분", slide: "센트 오차" };

  function gamePlays(who, store) {   // 이 계정의 게임 판들(오래된 순)
    const s = store || LS.get("sn_games") || {}, days = s.days && typeof s.days === "object" ? s.days : {}, out = [];
    if (!who) return out;
    for (const k of Object.keys(days)) { const i = k.lastIndexOf("|"); if (k.slice(0, i) !== String(who) || !isDay(k.slice(i + 1))) continue;
      for (const p of Array.isArray(days[k]) ? days[k] : []) if (p && N(p.s) > 0) out.push({ ...p, day: k.slice(i + 1) }); }
    return out.sort((a, b) => N(a.t) - N(b.t));
  }
  function gameSecs(who, store) {   // 날짜 → { sec } (배지 계산용)
    const by = {}; for (const p of gamePlays(who, store)) (by[p.day] = by[p.day] || { sec: 0 }).sec += N(p.s); return by;
  }
  function collect(o) {   // 날짜 → { v: 발성 초, g: 게임 초, n: 게임 판 수 }
    o = o || {}; const by = {}, day = (k) => by[k] || (by[k] = { v: 0, g: 0, n: 0 });
    const vb = o.voice || (G.Play && G.Play.pitchDays && o.pitch ? G.Play.pitchDays(o.pitch) : {});
    for (const k in vb) if (isDay(k) && N(vb[k].sec) > 0) day(k).v += N(vb[k].sec);
    for (const p of o.plays || gamePlays(o.who, o.store)) { const d = day(p.day); d.g += N(p.s); d.n++; }
    return by;
  }
  const gkey = (p) => p.g + (p.g === "fall" || p.g === "star" ? N(p.d) : p.g === "vdef" ? (p.l || "") + N(p.d) : p.g === "quiz" ? p.l || "" : "");
  function bests(plays) {   // 끝까지 한 판이 같은 종목·난이도의 예전 기록을 넘은 것(첫 판은 제외 — 비교할 '나'가 있어야)
    const top = {}, out = [];
    for (const p of plays) { if (!p.e || p.v == null) continue; const k = gkey(p), v = N(p.v), hi = !!HI[p.g];
      if (k in top && (hi ? v > top[k] : v < top[k]) && (hi ? v > 0 : true)) out.push({ t: N(p.t), day: p.day, g: p.g, v, name: (G.GameLog && G.GameLog.NAME && G.GameLog.NAME[p.g]) || "게임" });
      top[k] = k in top ? (hi ? Math.max(top[k], v) : Math.min(top[k], v)) : v; }
    return out;
  }
  function summary(o) {
    o = o || {}; const today = o.today || dk(), by = o.by || collect(o), td = dnum(today);
    const act = (k) => by[k] && by[k].v + by[k].g >= MIN_DAY;
    const keys = Object.keys(by).filter(isDay).sort(), on = keys.filter(act);
    let streak = 0; for (let n = act(today) ? td : td - 1; act(dstr(n)) && streak < 999; n--) streak++;   // 오늘 아직이면 어제까지 이어진 것
    const wk0 = td - ((new Date(today + "T12:00:00Z").getUTCDay() + 6) % 7);   // 이번 주 월요일
    const inWk = (a) => on.filter((k) => dnum(k) >= a && dnum(k) < a + 7).length;
    const total = keys.reduce((a, k) => a + by[k].v + by[k].g, 0), voice = keys.reduce((a, k) => a + by[k].v, 0), game = total - voice;
    let cum = keys.filter((k) => dnum(k) <= td - 14).reduce((a, k) => a + by[k].v + by[k].g, 0);
    const last14 = []; for (let n = td - 13; n <= td; n++) { const k = dstr(n), d = by[k] || { v: 0, g: 0, n: 0 }; cum += d.v + d.g; last14.push({ day: k, v: d.v, g: d.g, n: d.n, cum, on: act(k) }); }
    const t = by[today] || { v: 0, g: 0, n: 0 };
    return { today, total, voice, game, dayN: on.length, streak, todaySec: t.v + t.g, todayV: t.v, todayG: t.g, todayN: t.n, week: inWk(wk0), lastWeek: inWk(wk0 - 7), last14,
      bests: bests(o.plays || gamePlays(o.who, o.store)), plays: (o.plays || gamePlays(o.who, o.store)).length };
  }
  const MS = { streak: [2, 3, 5, 7, 10, 14, 21, 30, 50, 100], days: [1, 3, 5, 7, 10, 15, 20, 30, 50, 75, 100, 150, 200, 365], mins: [5, 10, 30, 60, 120, 180, 300, 600, 1200, 1800, 3000, 6000] };
  const crossed = (arr, a, b) => arr.filter((m) => a < m && m <= b).pop();
  const pick = (arr, seed) => arr[Math.abs(String(seed).split("").reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7)) % arr.length];
  function praise(s, prev) {   // → { line, fresh: 새로 생긴 칭찬들(축하 카드용) }
    const fresh = [], p = prev || null;
    if (p) {
      const nb = s.bests.filter((b) => b.t > N(p.bt)); if (nb.length) { const b = nb[nb.length - 1]; fresh.push({ ic: "🏅", t: `${b.name} 개인 최고 기록!`, d: `${b.v.toLocaleString("ko-KR")}${UNIT[b.g] || ""} — 지난번의 나를 넘었어요` }); }
      const st = crossed(MS.streak, N(p.streak), s.streak); if (st) fresh.push({ ic: "🔥", t: `${s.streak}일 연속 연습!`, d: pick(["꾸준함이 제일 큰 재능이에요", "매일 조금씩, 목소리가 기억하고 있어요", "이 흐름 정말 멋져요"], s.today) });
      const dn = crossed(MS.days, N(p.dayN), s.dayN); if (dn) fresh.push({ ic: "🌱", t: dn === 1 ? "첫 연습 완료!" : `연습한 날 ${s.dayN}일째!`, d: dn === 1 ? "시작이 반이에요 — 게임 한 판도 연습이에요" : "띄엄띄엄이어도 다 쌓이고 있어요" });
      const mn = crossed(MS.mins, Math.floor(N(p.total) / 60), Math.floor(s.total / 60)); if (mn) fresh.push({ ic: "⏱", t: `모두 ${fmt(mn * 60)} 연습 돌파!`, d: "쌓인 시간만큼 귀와 목소리가 자라요" });
      const add = s.total - N(p.total); if (add >= 30 && !fresh.length) fresh.push({ ic: "👏", t: `방금 ${fmt(add)} 더 연습했어요!`, d: s.todayG > 0 && s.todayV > 0 ? "발성 연습에 게임까지 — 완벽한 하루예요" : s.todayG > 0 ? "게임도 귀 훈련이에요 — 오늘 연습 인정!" : `오늘 모두 ${fmt(s.todaySec)}이에요` });
    }
    let line;
    if (fresh.length) line = `${fresh[0].ic} ${fresh[0].t} ${fresh[0].d}`;
    else if (s.todaySec >= MIN_DAY) line = pick([`👍 오늘 ${fmt(s.todaySec)} 연습 완료! 오늘의 나, 칭찬해요`, `✨ 오늘도 했어요! ${fmt(s.todaySec)} — 이렇게 쌓이는 거예요`, `🎉 오늘 ${fmt(s.todaySec)}${s.todayN ? ` · 게임 ${s.todayN}판` : ""} — 대단해요`], s.today + s.todaySec);
    else if (!s.dayN) line = "🎤 첫 연습을 기다리고 있어요 — 놀이터 게임 한 판도 연습으로 쳐요";
    else if (s.streak > 0) line = `🔥 ${s.streak}일째 이어지는 중! 오늘 한 판이면 ${s.streak + 1}일 연속이에요`;
    else if (s.week > 0) line = `🌟 이번 주 벌써 ${s.week}일 연습했어요 — 오늘도 가볍게 한 판 어때요?`;
    else line = pick([`🌱 지금까지 ${s.dayN}일 · 모두 ${fmt(s.total)} 쌓았어요. 오늘 1분만 해 볼까요?`, `💪 쌓아 온 ${fmt(s.total)}, 목소리는 기억하고 있어요. 오늘 다시 이어 가요`], s.today);
    return { line, fresh };
  }
  function chartSvg(s) {   // 14일: 하루 막대(발성 파랑 + 게임 보라) + 지금까지 쌓인 시간 선(초록, 줄지 않음)
    const L = s.last14, W = 320, H = 118, top = 14, base = H - 20, bw = (W - 16) / 14;
    const mx = Math.max(60, ...L.map((d) => d.v + d.g)), c0 = L[0].cum - (L[0].v + L[0].g), c1 = Math.max(c0 + 1, L[L.length - 1].cum);
    const y = (sec) => base - (Math.min(sec, mx) / mx) * (base - top - 8), yc = (c) => base - ((c - c0) / (c1 - c0)) * (base - top - 8);
    const bars = L.map((d, i) => { const x = 8 + i * bw + bw * 0.18, w = bw * 0.64, hv = base - y(d.v), hg = base - y(d.g);
      return `${d.v ? `<rect x="${x.toFixed(1)}" y="${(base - hv).toFixed(1)}" width="${w.toFixed(1)}" height="${hv.toFixed(1)}" rx="2" fill="#6fb3ff"/>` : ""}${d.g ? `<rect x="${x.toFixed(1)}" y="${(base - hv - hg).toFixed(1)}" width="${w.toFixed(1)}" height="${hg.toFixed(1)}" rx="2" fill="#c49bff"/>` : ""}${d.on ? `<text x="${(x + w / 2).toFixed(1)}" y="${(base - hv - hg - 4).toFixed(1)}" font-size="9" text-anchor="middle">⭐</text>` : ""}`; }).join("");
    const line = L.map((d, i) => `${i ? "L" : "M"}${(8 + i * bw + bw / 2).toFixed(1)} ${yc(d.cum).toFixed(1)}`).join(" ");
    const md = (k) => `${+k.slice(5, 7)}/${+k.slice(8, 10)}`;
    return `<svg class="ppChart" viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img" aria-label="최근 14일 연습 막대와 지금까지 쌓인 연습 시간 선"><line x1="4" x2="${W - 4}" y1="${base}" y2="${base}" stroke="#363c45"/>${bars}
      <path d="${line}" fill="none" stroke="#6fe0a0" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" opacity=".9"/>
      <text x="8" y="${H - 5}" fill="#8b93a0" font-size="10">${md(L[0].day)}</text><text x="${W - 8}" y="${H - 5}" fill="#8b93a0" font-size="10" text-anchor="end">오늘</text></svg>`;
  }
  const CSS = `.ppCard h2{margin:0;display:flex;align-items:center;gap:8px;flex-wrap:wrap}.ppCard .ppChip{font-size:.75rem;font-weight:600;padding:2px 8px;border-radius:999px;background:rgba(196,155,255,.16);color:#d8c2ff}
.ppSay{margin:10px 0 8px;padding:10px 12px;border-radius:12px;background:linear-gradient(135deg,rgba(255,199,94,.16),rgba(255,140,90,.10));border:1px solid rgba(255,199,94,.28);font-weight:600;line-height:1.45}
.ppNums{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:4px 0}.ppNums div{text-align:center;padding:8px 2px;border-radius:12px;background:rgba(255,255,255,.04)}.ppNums b{display:block;font-size:1.35rem}.ppNums span{font-size:.78rem;color:#a9b1bc}
.ppLeg{display:flex;gap:12px;flex-wrap:wrap;font-size:.78rem;color:#a9b1bc;margin:2px 0 0}.ppLeg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:4px;vertical-align:-1px}
.ppToast{position:fixed;left:50%;bottom:calc(84px + env(safe-area-inset-bottom));transform:translate(-50%,24px);opacity:0;z-index:10040;width:min(420px,calc(100% - 32px));padding:14px 16px;border-radius:16px;background:#1f2430;border:1px solid rgba(255,199,94,.4);box-shadow:0 10px 30px rgba(0,0,0,.45);transition:transform .3s,opacity .3s;display:flex;gap:12px;align-items:center}
.ppToast.on{transform:translate(-50%,0);opacity:1}.ppToast .ic{font-size:2rem;animation:ppPop .6s ease}.ppToast b{display:block}.ppToast small{color:#c9ced6}
@keyframes ppPop{0%{transform:scale(.3)}60%{transform:scale(1.25)}100%{transform:scale(1)}}@media (prefers-reduced-motion:reduce){.ppToast,.ppToast .ic{transition:none;animation:none}}`;
  function css() { if (!G.document || G.document.getElementById("ppCss")) return; const c = G.document.createElement("style"); c.id = "ppCss"; c.textContent = CSS; G.document.head.appendChild(c); }
  function cardHtml(s, line) {
    css();
    const nums = `<div class="ppNums"><div><b>${s.dayN}일</b><span>연습한 날</span></div><div><b>${s.streak ? s.streak + "일" : "–"}</b><span>${s.streak ? "연속 중 🔥" : "연속"}</span></div><div><b>${fmt(s.total)}</b><span>모두 쌓은 시간</span></div></div>`;
    return `<div class="card ppCard" role="region" aria-label="나의 연습"><h2>🔥 나의 연습 <span class="ppChip">🎮 게임도 연습이에요</span></h2>
      <div class="ppSay" id="ppSay">${esc(line)}</div>${nums}${chartSvg(s)}
      <p class="ppLeg"><span><i style="background:#6fb3ff"></i>발성 연습</span><span><i style="background:#c49bff"></i>게임</span><span><i style="background:#6fe0a0;height:3px"></i>쌓인 시간</span><span>⭐ 연습한 날</span></p>
      ${s.week ? `<p class="muted" style="margin:6px 0 0;font-size:.85rem">이번 주 ${s.week}일 연습${s.week >= s.lastWeek && s.lastWeek ? " · 지난주만큼 해냈어요!" : ""}</p>` : ""}</div>`;
  }
  function toast(f, more) {
    if (!G.document) return; css(); const d = G.document.createElement("div"); d.className = "ppToast"; d.setAttribute("role", "status");
    d.innerHTML = `<span class="ic" aria-hidden="true">${esc(f.ic)}</span><span><b>${esc(f.t)}</b><small>${esc(f.d)}${more ? ` · 칭찬 ${more}개 더` : ""}</small></span>`;
    G.document.body.appendChild(d); requestAnimationFrame(() => d.classList.add("on"));
    try { if (G.navigator && G.navigator.vibrate) G.navigator.vibrate([20, 40, 20]); } catch (e) {}
    const close = () => { d.classList.remove("on"); setTimeout(() => d.remove(), 320); }; d.onclick = close; setTimeout(close, 4200);
  }
  function check(o, opt) {   // 지금 상태 → 칭찬 한 줄(+ 새 칭찬이면 축하 카드) · 기준(sn_praise) 저장
    opt = opt || {}; const s = summary(o), key = SNAP + (o.who ? ":" + o.who : ""), prev = LS.get(key);
    const r = praise(s, prev && typeof prev === "object" ? prev : null);
    const cnt = prev && prev.cd === s.today ? N(prev.cn) : 0, show = r.fresh.length && opt.toast !== false && cnt < DAY_CAP;
    if (show) toast(r.fresh[0], r.fresh.length - 1);
    const lastB = s.bests.length ? s.bests[s.bests.length - 1].t : N(prev && prev.bt);
    LS.set(key, { total: s.total, dayN: s.dayN, streak: s.streak, bt: lastB, cd: s.today, cn: cnt + (show ? 1 : 0), line: r.fresh.length ? r.line : (prev && prev.cd === s.today && prev.line) || "", at: Date.now() });
    const keep = !r.fresh.length && prev && prev.cd === s.today && prev.line && s.todaySec >= MIN_DAY ? prev.line : "";   // 오늘 받은 칭찬은 그날 카드에 남김
    return { s, line: keep || r.line, fresh: r.fresh };
  }
  G.PracticePraise = { collect, summary, praise, cardHtml, chartSvg, check, gamePlays, gameSecs, bests, fmt, MIN_DAY };
})(typeof window !== "undefined" ? window : this);
