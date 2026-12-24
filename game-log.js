/* 🎮 게임 기록(2026-12-13 사용자 '게임 시간이랑 성적 기록해서 리포트에 나오게') — 음감 트레이닝 놀이·스페이스소닉 한 판마다 시간과 성적
   게임 화면의 성장표 = growth()·board() (12/18 사용자 '제목 아래에 성장표')
   폰: localStorage 'sn_games' = { cur: 하는 중인 판, days: { '계정|날짜': [판…] }, q: [보낼 '계정|날짜'] } · 최근 5주(보낼 것은 14일)
   서버: play_save {day, plays} → 시트 'play' · 선생님 앱은 t_pitch의 days[].g 로 읽음. 숫자와 종목·난이도 이름만(소리·글 없음)
   시간 = 화면을 보고 있고 마지막 터치가 90초 안인 동안만. 앱이 갑자기 꺼져도 5초마다 적어 둔 데까지 '도중에 그만둠'으로 남음
   ⚠ 게임 설계(종목·난이도·점수)가 바뀌면 여기 이름표와 line(), 서버 playClean_ 도 함께 고칠 것
   한 판: t 시작(초) · g 종목 · s 시간(초) · e 끝까지 1/그만둠 0 · v 성적 · n 문제 수 · i 푼 문제 · l 난이도(높낮이) · b 가장 좋은 값
          스페이스소닉: d 난이도 0~3 · r 배율 전 점수 · w 클리어 · sg 스테이지 · k 처치 · n 전체 몬스터 · a 평균 오차(센트) · h 공격 수 · p 완벽 · c 최고 연속 · x1·x2·x3 몬스터 종류별 평균 오차(👾 작은 차이 · 👻 정확히 · 🛸 큰 도약, 센트)
          스페이스 스타(보컬): v 모은 별 · n 전체 별(처음 판 9 → 일곱 음 판 30) · sh·sm·sl 높은·가운데·낮은 자리에서 모은 별 · c 최고 연속 · r 남은 HP · h 바위에 부딪힌 횟수 · w 끝까지 비행 · i 소리 내며 얻은 별
          보컬 드래곤(보컬): l 용(gold·blue·red) · d 난이도 0~2 · w 승리 · sg 웨이브 · v=k 정화한 요괴 · n 전체 · r 남은 체력% · c 최고 연쇄 · b 최장 유지(0.1초) · a 음정 정확도% · 청룡 p 비브라토 속도(0.1Hz)·h 규칙성% · 적룡 i 길게 이은 횟수 · sh 그날 편한 음(MIDI). 못 잰 값은 칸이 없음
   m = 평균 치우침(센트, + 높게 · − 낮게) — 스페이스소닉·슬라이더 */
(function (G) {
  "use strict";
  const KEY = "sn_games", KEEP = 14, HOLD = 35, MAX = 100, IDLE = 90000;
  const NAME = { quiz: "높낮이 맞히기", auto: "내 귀 측정", drone: "샵·플랫 판별", slide: "음 맞추기 슬라이더", fall: "스페이스소닉", star: "스페이스 스타", vdef: "보컬 드래곤" };
  const LV = { easy: "1 새싹", l2: "2 입문", mid: "3 보통", l4: "4 숙련", hard: "5 어려움", l6: "6 고수", l7: "7 달인", l8: "8 절대귀" };
  const DIF = ["쉬움", "보통", "어려움", "전설", "신화", "초월"], DRG = { gold: "금룡", blue: "청룡", red: "적룡" }, VDIF = ["쉬움", "보통", "어려움", "달인", "전설", "신화", "초월"];
  const pad = (n) => String(n).padStart(2, "0"), dk = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const read = () => { let s = null; try { s = JSON.parse(G.localStorage.getItem(KEY)); } catch (e) {} s = s && typeof s === "object" ? s : {}; s.days = s.days && typeof s.days === "object" ? s.days : {}; s.q = Array.isArray(s.q) ? s.q : []; return s; };
  const write = (s) => { try { G.localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} };
  let host = null, cur = null, tm = null, last = 0, touch = 0, busy = false, more = false;
  const who = () => { try { return (host && host.who()) || null; } catch (e) { return null; } };
  const now = () => Date.now(), hid = () => !!(G.document && G.document.visibilityState === "hidden");
  const snap = () => { try { return (cur && cur.snap && cur.snap()) || {}; } catch (e) { return {}; } };
  const rec = (e, x) => Object.assign({ t: cur.t, g: cur.g, s: Math.round(cur.ms / 1000), e }, snap(), x || {});
  function put(s, w, day, p) {   // 같은 판(t)은 바꿔 넣음
    const k = w + "|" + day, a = (Array.isArray(s.days[k]) ? s.days[k] : []).filter((x) => x && x.t !== p.t); a.push(p); s.days[k] = a.sort((x, y) => x.t - y.t).slice(-MAX);
    if (!s.q.includes(k)) s.q.push(k);
    const ok = (n) => (q) => q.slice(q.lastIndexOf("|") + 1) >= dk(now() - n * 864e5); Object.keys(s.days).forEach((q) => { if (!ok(HOLD)(q)) delete s.days[q]; }); s.q = s.q.filter(ok(KEEP));   // 보낼 것은 14일, 폰에는 5주(게임 화면 성장표)
  }
  function hold(dead) { if (!cur) return; const s = read(); s.cur = { w: cur.w, day: cur.day, hb: dead ? 0 : now(), p: rec(0) }; write(s); }
  function recover(force) { const s = read(), c = s.cur; if (!c || !c.p || (cur && cur.t === c.p.t) || (!force && now() - c.hb < 15000)) return;   // 새 판을 시작할 땐 바로(다른 탭에서 하는 중이었어도 끝나면 같은 t로 바뀜)
    delete s.cur; if (c.p.s >= 3) put(s, c.w, c.day, c.p); write(s); }
  function beat() { if (!cur) return; const n = now(), dt = n - last; last = n; if (!hid() && n - touch < IDLE) cur.ms += Math.max(0, Math.min(2000, dt)); if (++cur.k % 5 === 0) hold(); }
  function begin(g, sn) { quit(); recover(true); const w = who(); if (!w || !NAME[g]) return; const n = now(); last = touch = n; cur = { w, g, snap: sn, t: Math.floor(n / 1000), day: dk(n), ms: 0, k: 0 }; clearInterval(tm); tm = setInterval(beat, 1000); hold(); }
  function close(e, x) { if (!cur) return; beat(); const p = rec(e, x), c = cur; cur = null; clearInterval(tm); const s = read(); delete s.cur; if (e || p.s >= 3) put(s, c.w, c.day, p); write(s); flush(); }
  const end = (x) => close(1, x), quit = () => close(0);
  async function flush() {
    const w = who(); if (busy) { more = true; return; } if (!w || !host || !host.send) return; busy = true; more = false;
    try { recover();
      for (const k of read().q.filter((q) => q.startsWith(w + "|"))) { if (who() !== w) break;   // 보내는 사이 다른 계정으로 바뀌면 멈춤(남의 기록으로 안 들어가게)
        const a = read().days[k], sent = JSON.stringify(a || []);
        if (a && a.length) { const r = await host.send(k.slice(w.length + 1), a); if (!r || typeof r.saved !== "number") break; if (r.saved < a.length) continue; }   // 옛 서버는 saved가 없음 → 그대로 두고 다음에 · (12/13) 새 게임을 모르는 옛 서버가 일부만 받았으면 지우지 않고 다음에 다시
        const s = read(); if (JSON.stringify(s.days[k] || []) === sent) { s.q = s.q.filter((q) => q !== k); write(s); } }
    } catch (e) {} finally { busy = false; if (more) { more = false; setTimeout(flush, 0); } }   // 보내는 동안 끝난 판
  }
  if (G.document && G.addEventListener) {
    ["pointerdown", "pointermove", "keydown"].forEach((ev) => G.addEventListener(ev, () => { touch = now(); }, { capture: true, passive: true }));
    G.document.addEventListener("visibilitychange", () => { if (hid()) hold(); else { last = touch = now(); flush(); } });
    G.addEventListener("pagehide", () => hold(true));
  }
  // 구글 로그인 증명에서 계정 번호만(만료돼도 누구 기록인지는 앎) — 한 폰을 여럿이 써도 섞이지 않게
  function sub(tok) { try { const b = String(tok).split(".")[1].replace(/-/g, "+").replace(/_/g, "/"), p = JSON.parse(G.atob(b + "===".slice((b.length + 3) % 4))); return p.sub ? String(p.sub) : null; } catch (e) { return null; } }

  /* ── 리포트 글(선생님 앱) ── */
  const N = (v) => { v = Number(v); return Number.isFinite(v) ? v : 0; };
  const dur = (s) => { s = Math.round(N(s)); return s >= 3600 ? `${Math.floor(s / 3600)}시간 ${Math.floor(s % 3600 / 60)}분` : s >= 60 ? `${Math.floor(s / 60)}분${s < 600 && s % 60 ? ` ${s % 60}초` : ""}` : `${s}초`; };
  const num = (v) => Math.round(N(v)).toLocaleString("ko-KR");
  const plays = (days) => (Array.isArray(days) ? days : []).flatMap((d) => (Array.isArray(d && d.g) ? d.g : []).filter((p) => p && NAME[p.g]).map((p) => Object.assign({ day: d.day }, p)));
  const secs = (days) => plays(days).reduce((a, p) => a + N(p.s), 0);
  const label = (p) => p.g === "vdef" ? `${NAME.vdef} ${DRG[p.l] || ""}·${VDIF[N(p.d)] || VDIF[0]}` : p.g === "fall" ? `${NAME.fall} ‘${DIF[N(p.d)] || DIF[0]}’` : p.g === "star" && p.d != null ? `${NAME.star} ‘${DIF[N(p.d)] || DIF[0]}’` : p.g === "quiz" && LV[p.l] ? `${NAME.quiz} ${LV[p.l]}` : NAME[p.g];
  const lean = (p) => Math.abs(N(p.m)) >= 5 ? ` (${num(Math.abs(N(p.m)))}센트 ${N(p.m) > 0 ? "높은" : "낮은"} 쪽으로 치우침)` : "";
  const ear = (p) => { const a = [["x1", "작은 차이"], ["x2", "정확히 맞추기"], ["x3", "큰 도약"]].filter(([k]) => p[k] != null).map(([k, n]) => `${n} ${num(p[k])}`); return a.length ? ` · 몬스터별 오차(센트): ${a.join(" / ")}` : ""; };   // 스페이스소닉 👾·👻·🛸
  function score(p) {   // 성적 한 토막
    if (p.g === "fall") return `${p.w ? "🏆 전체 클리어" : `${N(p.sg) || 1}스테이지까지`} · ${num(p.v)}점${p.w && N(p.r) && N(p.r) !== N(p.v) ? `(배율 전 ${num(p.r)})` : ""} · 처치 ${N(p.k)}/${N(p.n)}${N(p.h) ? ` · 평균 오차 ${num(p.a)}센트${lean(p)} · 공격 ${N(p.h)}번 중 완벽 ${N(p.p)} · 최고 연속 ${N(p.c)}` : ""}${ear(p)}`;
    if (p.g === "quiz") return `${N(p.v)}/${p.e ? N(p.n) : N(p.i)} 맞힘`;
    if (p.g === "drone") return `${N(p.v)}/${p.e ? 10 : N(p.i)} 맞힘${N(p.b) ? ` · 가장 작게 ${N(p.b)}센트` : ""}`;
    if (p.g === "auto") return p.e ? `${N(p.v)}센트까지 구분` : `${N(p.i)}문제`;
    if (p.g === "vdef") return `${N(p.sm) > 1 ? `스테이지 ${N(p.sm)} · ` : ""}${p.w ? "수호 성공" : `${N(p.sg) || 1}웨이브까지`} · 정화 ${N(p.v)}/${N(p.n)}${p.b != null ? ` · 최장 유지 ${(N(p.b) / 10).toFixed(1)}초` : ""}${p.a != null ? ` · 음정 정확도 ${N(p.a)}%` : ""}${p.l === "blue" && p.p != null ? ` · 비브라토 ${(N(p.p) / 10).toFixed(1)}Hz 규칙성 ${N(p.h)}%` : ""}${p.l === "red" && p.i != null ? ` · 길게 이음 ${N(p.i)}번${p.h != null ? ` · 단단함 ${N(p.h)}%` : ""}` : ""}${N(p.c) >= 3 ? ` · 최고 연쇄 ${N(p.c)}` : ""}${p.r != null ? ` · 남은 체력 ${N(p.r)}%` : ""}${N(p.sh) > 20 ? ` · 편한 음 ${["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"][N(p.sh) % 12]}${Math.floor(N(p.sh) / 12) - 1}` : ""}`;
    if (p.g === "star") return `별 ${N(p.v)}/${N(p.n) || 9}${N(p.v) ? `(소리 내며 ${N(p.i)} · 쉬면서 ${Math.max(0, N(p.v) - N(p.i))})` : ""} · ${N(p.n) > 9 ? `높은 ${N(p.sh)} · 가운데 ${N(p.sm)} · 낮은 ${N(p.sl)}${N(p.c) >= 3 ? ` · 최고 ${N(p.c)}연속` : ""}${p.r != null ? ` · ${p.w ? "끝까지 비행" : "도중 착륙"} · HP ${N(p.r)} · 부딪힘 ${N(p.h)}번` : ""}${N(p.b) ? ` · 용암 ${N(p.b)}번` : ""}${p.k != null ? ` · 레이저 격파 ${N(p.k)}` : ""}${p.p != null ? ` · 고르게 낸 소리 ${(N(p.p) / 10).toFixed(1)}초` : ""}` : `높은 ${N(p.sh)}/3 · 가운데 ${N(p.sm)}/4 · 낮은 ${N(p.sl)}/2`}`;
    return N(p.i) ? `평균 오차 ${N(p.v)}센트${lean(p)} · 가장 정확 ${N(p.b)}센트` : "맞춘 음 없음";
  }
  const line = (p) => `${label(p)} — ${(p.g === "star" || p.g === "vdef") && p.pt != null ? `${num(p.pt)}점 · ` : ""}${score(p)} · ${dur(p.s)}${p.e ? "" : " · 도중에 그만둠"}`;
  const starPct = (p) => Math.min(100, Math.round(100 * N(p.v) / (N(p.n) || 9)));   // 판 길이가 바뀌어도(12/20 80→60초) 예전 판과 견줄 수 있게 모은 별은 비율로
  const key = (p) => p.g + (p.g === "fall" || p.g === "star" ? N(p.d) : p.g === "vdef" ? (p.l || "") + N(p.d) : p.g === "quiz" ? p.l || "" : "");
  function groups(days) {   // 종목·난이도별: 판 수·시간·처음→최근·최고(끝까지 한 판만)
    const m = new Map(); plays(days).sort((a, b) => a.t - b.t).forEach((p) => { const k = key(p); if (!m.has(k)) m.set(k, { p, n: 0, s: 0, done: [] }); const o = m.get(k); o.n++; o.s += N(p.s); if (p.e) o.done.push(p); });
    return [...m.values()].map((o) => { const low = o.p.g === "auto" || o.p.g === "slide", v = o.done.map((p) => p.g === "star" ? starPct(p) : N(p.v)), u = low ? "센트" : o.p.g === "star" ? "%" : o.p.g === "fall" ? "점" : o.p.g === "vdef" ? "마리" : "개";
      const er = o.done.filter((p) => N(p.h));   // 스페이스소닉은 배율·클리어에 따라 점수가 크게 달라 '평균 오차'로 변화를 봄
      return { name: label(o.p.g === "star" ? Object.assign({}, o.p, { d: N(o.p.d) }) : o.p), e0: er.length ? N(er[0].a) : null, e1: er.length ? N(er[er.length - 1].a) : null, en: er.length, n: o.n, s: o.s, u, low, done: v.length, wins: o.done.filter((p) => p.w).length, first: v[0], last: v[v.length - 1], best: v.length ? (low ? Math.min(...v) : Math.max(...v)) : null, g: o.p.g }; }).sort((a, b) => b.s - a.s);
  }
  function card(days) {
    const all = plays(days), hm = (t) => { const d = new Date(N(t) * 1000); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; }, md = (d) => `${+String(d).slice(5, 7)}/${+String(d).slice(8, 10)}`;
    if (!all.length) return `<div class="card gameCard"><b>🎮 게임</b><p class="muted" style="margin:4px 0 0">아직 기록이 없어요 · 수강생이 게임을 하면 시간과 성적이 판마다 쌓여요(12/13부터)</p></div>`;
    const by = {}; all.forEach((p) => { (by[p.day] = by[p.day] || []).push(p); }); const ds = Object.keys(by).sort().reverse();
    const row = (o) => `<p style="margin:6px 0 0"><b>${o.name}</b> · ${o.n}판 · ${dur(o.s)}${o.done ? ` · 최고 ${num1(o.best)}${o.u}${o.g === "fall" ? (o.en ? ` · 평균 오차 ${o.en > 1 ? `처음 ${num(o.e0)} → 최근 ` : ""}${num(o.e1)}센트` : "") : o.done > 1 ? ` · 처음 ${num1(o.first)} → 최근 ${num1(o.last)}${o.u}` : ""}` : " · 끝까지 한 판 없음"}${o.g === "fall" && o.wins ? ` · 🏆 클리어 ${o.wins}번` : o.g === "vdef" && o.wins ? ` · 수호 성공 ${o.wins}번` : ""}</p>`;
    return `<div class="card gameCard"><b>🎮 게임</b> <span class="muted" style="font-size:.85rem">최근 14일 중 ${ds.length}일 · ${all.length}판 · 합계 ${dur(secs(days))}</span>${groups(days).map(row).join("")}
      <details style="margin-top:8px"><summary class="muted">날짜별 자세히</summary>${ds.map((d) => `<p style="margin:8px 0 0"><b>${md(d)}</b> · ${by[d].length}판 · ${dur(by[d].reduce((a, p) => a + N(p.s), 0))}</p>${by[d].sort((a, b) => b.t - a.t).map((p) => `<p class="muted" style="margin:2px 0 0 10px;font-size:.85rem">${hm(p.t)} ${line(p)}</p>`).join("")}`).join("")}</details>
      <p class="muted" style="margin:8px 0 0;font-size:.85rem">시간은 화면을 켜고 실제로 하는 동안만 · 최고·처음 → 최근은 끝까지 한 판만 · 센트는 작을수록 정확(반음 = 100센트)</p></div>`;
  }
  const num1 = (v) => (Math.round(N(v) * 10) / 10).toLocaleString("ko-KR");
  function month(days, ym) {   // 월간 성장 리포트 한 줄(수강생에게도 보낼 수 있음 — 사실만)
    const d = (Array.isArray(days) ? days : []).filter((x) => x && String(x.day).slice(0, 7) === ym), all = plays(d); if (!all.length) return null;
    const win = all.filter((p) => p.g === "fall" && p.w).reduce((a, p) => Math.max(a, N(p.d)), -1), f = groups(d).filter((o) => o.g === "fall" && o.done).sort((a, b) => b.best - a.best)[0];
    return `게임 ${all.length}판 · ${dur(secs(d))}${win >= 0 ? ` · 스페이스소닉 ‘${DIF[win]}’ 클리어` : f ? ` · 스페이스소닉 최고 ${num(f.best)}점` : ""}`;
  }
  /* ── 게임 화면 성장표(12/18 사용자): 이번 주 얼마나 · 무엇이 늘었나 · 게임마다 어디까지. 폰에 있는 기록만 씀 ── */
  const VK = ["easy", "normal", "hard", "master", "legend", "myth", "beyond"], store = (k) => { try { const s = JSON.parse(G.localStorage.getItem(k)); return s && typeof s === "object" ? s : {}; } catch (e) { return {}; } };
  /* 이 계정의 판들 + 기록을 안 남기던 때의 드래곤 판(이 폰의 sn_vdef). 12/16 원칙: 게임도 연습 */
  function mineOf(w) {
    const s = read(), V = store("sn_vdef"), P = w ? Object.keys(s.days).filter((k) => k.startsWith(w + "|")).flatMap((k) => plays([{ day: k.slice(w.length + 1), g: s.days[k] }])) : [];
    if (!P.some((p) => p.g === "vdef")) (Array.isArray(V.runs) ? V.runs : []).forEach((r) => { if (r && DRG[r.dragon] && N(r.at)) P.push({ t: N(r.at) / 1000, day: dk(N(r.at)), g: "vdef", l: r.dragon, d: Math.max(0, VK.indexOf(r.diff)), a: r.acc, w: r.won ? 1 : 0, e: 1, s: 0, vs: N(r.voicedTime) }); });
    return P.sort((a, b) => a.t - b.t);
  }
  /* 한 판의 정확도 0~100: 드래곤 = 음정 정확도, 소닉 = 100 − 평균 오차(센트), 스타 = 얻은 별 비율, 맞히기 = 맞힌 비율. 못 재면 null */
  const right = (p) => { const c = (v) => Math.max(0, Math.min(100, v)); return p.g === "vdef" ? (p.a == null ? null : c(N(p.a))) : p.g === "fall" ? (N(p.h) && p.a != null ? c(100 - N(p.a)) : null) : p.g === "star" ? (p.e && N(p.n) ? c(100 * N(p.v) / N(p.n)) : null) : p.g === "quiz" || p.g === "drone" ? (N(p.i) >= 3 ? c(100 * N(p.v) / N(p.i)) : null) : null; };
  function daily(w) {   // 날짜 → { sec 게임한 시간, w·ok 정확도 무게와 합 } — 연습 천재 카드·연습 기록이 씀
    const by = {}; mineOf(w).forEach((p) => { const d = by[p.day] || (by[p.day] = { sec: 0, w: 0, ok: 0 }), q = right(p), s = N(p.s) || N(p.vs); d.sec += s; if (q != null) { const k = Math.max(5, s / 2); d.w += k; d.ok += k * q; } }); return by;
  }
  function growth() {
    const w = who(), P = mineOf(w), V = store("sn_vdef"), so = store("sn_play").sonic || {}, t0 = now() / 1000;
    const wk = P.filter((p) => p.t > t0 - 7 * 86400), had = (g) => wk.filter((p) => p.g === g).length;
    /* 무엇이 늘었나: 같은 게임·같은 난이도끼리만 비교(난이도가 바뀌면 숫자가 달라지므로). 가장 많이 한 것 */
    const M = new Map(); P.filter((p) => p.t > t0 - HOLD * 86400).forEach((p) => { const v = p.g === "fall" && N(p.h) && p.a != null ? N(p.a) : p.g === "vdef" && p.a != null ? N(p.a) : p.g === "star" && p.e && N(p.n) ? starPct(p) : null; if (v == null) return; const k = key(p); if (!M.has(k)) M.set(k, { p, v: [] }); M.get(k).v.push(v); });
    const top = [...M.values()].sort((a, b) => b.v.length - a.v.length)[0]; let main = null;
    if (top && top.v.length > 1) { const v = top.v, k = Math.min(3, v.length >> 1), av = (a) => Math.round(a.reduce((x, y) => x + y, 0) / a.length), low = top.p.g === "fall", a = av(v.slice(0, k)), b = av(v.slice(-k));
      main = { name: top.p.g === "fall" ? `소닉 ${DIF[N(top.p.d)] || DIF[0]}` : top.p.g === "star" ? `스타 ${DIF[N(top.p.d)] || DIF[0]}` : `${DRG[top.p.l] || "드래곤"} ${VDIF[N(top.p.d)] || VDIF[0]}`, what: low ? "음정 차이" : top.p.g === "star" ? "모은 별" : "음정 정확도", u: low ? "센트" : "%", a, b, up: low ? b < a : b > a, n: v.length, line: v.slice(-12).map((x) => low ? -x : x) }; }
    const c = so.clear || {}, son = DIF.map((x, i) => i).filter((i) => c[i] === true || c[i] === 1).pop(), bs = Math.max(0, ...Object.values(so.best || {}).map(N)), sp = Math.max(0, ...P.filter((p) => p.g === "star").map(starPct)), sb = N((store("sn_play").star || {}).best), star = sp ? `별 최고 ${sp}%` : sb ? `최고 별 ${sb}개` : "";
    const won = (d) => Math.max(-1, ...VK.map((k, i) => (V.clear || {})[d + "|" + k] ? i : -1), ...P.filter((p) => p.g === "vdef" && p.l === d && p.w).map((p) => N(p.d))), rank = (i) => i < 3 ? i : i === 3 ? 2.5 : i, dr = Object.keys(DRG).map((d) => [d, won(d)]).sort((a, b) => rank(b[1]) - rank(a[1]))[0];
    return { n: wk.length, s: wk.reduce((a, p) => a + N(p.s), 0), all: P.length, main, tiles: [["fall", "소닉", son != null ? `${DIF[son]} 클리어` : bs ? `최고 ${num(bs)}점` : "", had("fall")], ["star", "스타", star, had("star")], ["vdef", "드래곤", dr[1] >= 0 ? `${DRG[dr[0]]} ${VDIF[dr[1]]} 승리` : P.some((p) => p.g === "vdef") ? "도전 중" : "", had("vdef")]] };
  }
  function board() {
    const g = growth(), m = g.main, any = g.all || g.tiles.some((t) => t[2]); if (!any) return `<div class="gmGr non">🌱 한 판만 해도 여기에 내 성장이 쌓여요</div>`;
    let svg = ""; if (m) { const v = m.line, lo = Math.min(...v), hi = Math.max(...v), X = (i) => 6 + i * 148 / (v.length - 1), Y = (x) => hi > lo ? 40 - (x - lo) / (hi - lo) * 30 : 25, pt = v.map((x, i) => `${X(i).toFixed(1)} ${Y(x).toFixed(1)}`); svg = `<svg viewBox="0 0 160 48" preserveAspectRatio="none" aria-hidden="true"><path d="M${pt.join(" L")} V48 H6Z" fill="#e07bff" fill-opacity=".14"/><path d="M${pt.join(" L")}" fill="none" stroke="#e58be8" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`; }
    return `<div class="gmGr"><div class="grH"><b>내 음감 성장</b><small>이번 주 ${g.n}판${g.s >= 60 ? ` · ${dur(g.s >= 600 ? g.s : Math.floor(g.s / 60) * 60)}` : ""}</small></div>${m ? `<div class="grM"><p>${m.name} · ${m.what}<b>${num(m.a)} → ${num(m.b)}${m.u}</b><em class="${m.up ? "up" : ""}">${m.up ? (m.u === "개" ? "▲ 별을 더 많이 모아요" : "▲ 처음보다 정확해졌어요") : `${m.n}판째 이어 가는 중`}</em></p>${svg}</div>` : `<p class="grW">같은 게임을 두 판 하면 얼마나 늘었는지 보여요</p>`}<div class="grT">${g.tiles.map(([k, n, t]) => `<div class="${k}"><b>${n}</b><span>${t || "아직"}</span></div>`).join("")}</div></div>`;
  }
  G.GameLog = { growth, board, daily, init: (h) => { host = h; flush(); }, on: () => !!(who() && host.send), begin, end, quit, flush, sub, NAME, LV, DIF, plays, secs, dur, line, card, month, groups, _read: read };
})(typeof window !== "undefined" ? window : this);
