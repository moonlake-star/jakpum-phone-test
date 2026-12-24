/* 보컬 드래곤 — 용 모듈. 새 용은 VDef.dragon({...}) 하나만 더 쓰면 선택 화면·그래프·기록에 나타남(엔진·화면 코드는 안 고침)
   { id, name, skill, how, hint, graph: "pitch"|"red", window, range, colors, create(api) → { frame(f, live), step?(dt), fire?(), busy?()(여의주를 눌러도 안 끊을 때), reset?(), resume?(), pause?(), stop?(), view(), report() } }
   f = { t, dt, cents|null(기준음과의 차이), clip, lv, feat?(t0,t1,f0) }. live = 전투 중일 때만 충전·감소 */
(function (G) {
  "use strict";
  const VD = G.VDef = G.VDef || {}, { cl, med, mean } = VD.math, list = [];
  VD.dragon = (d) => { const i = list.findIndex((x) => x.id === d.id); if (i < 0) list.push(d); else list[i] = d; return d; };
  VD.dragons = () => list.slice(); VD.getDragon = (id) => list.find((d) => d.id === id) || null;

  /* 소리 이어짐 판정: 무음은 계속 세고, 다시 낸 소리가 confirm만큼 이어져야 0으로 되돌림 */
  function voiceGate(confirm) { const g = { on: false, run: 0, sil: 9, fresh: true };
    g.up = (v, dt) => { const was = g.sil; if (v) { g.run += dt; if (g.on) g.sil = 0; else { g.sil += dt; if (g.run >= confirm - 1e-9) { g.on = true; g.sil = 0; g.fresh = false; } } } else { g.run = 0; g.on = false; g.sil += dt; } return was; };
    g.reset = () => { g.on = false; g.run = 0; g.sil = 0; g.fresh = true; }; g.reset(); return g; }
  const silenceLoss = (D, was, now) => D.silenceLossPctPointsPerSecond * (Math.max(0, now - D.silenceGraceSeconds) - Math.max(0, was - D.silenceGraceSeconds));
  VD.voiceGate = voiceGate;

  /* 유지 시간·정확도 집계(금룡·청룡 공통) */
  function holdStat() { const h = { now: 0, segs: [], voiced: 0, good: 0 }; h.add = (dt) => { h.now += dt; }; h.end = () => { if (h.now >= .2) h.segs.push(h.now); h.now = 0; };
    h.report = () => { const a = h.segs.concat(h.now >= .2 ? [h.now] : []); return { bestHold: a.length ? Math.max(...a) : null, avgHold: a.length ? mean(a) : null, goodTime: h.good, voicedTime: h.voiced, accuracy: h.voiced > .5 ? h.good / h.voiced * 100 : null }; }; return h; }
  /* 멈추면 자동 발사(사용자 '숨이 짧은 사람은 자주, 긴 사람은 모아서'): 20% 이상이고 소리가 멈추면. 유예 동안엔 빛이 안 줄어 모은 만큼 그대로 나감
     아직 소리를 안 냈거나(fresh) 다시 내기 시작한 순간(run)엔 안 쏨 · 화면에 몬스터가 하나도 없을 때만 빛을 들고 있다가 나타나는 순간 쏨(헛발사 없음) */
  const streak = (T) => { let t = 0, off = 0; return { add(ok, dt) { if (ok) { t += dt; off = 0; } else { off += dt; if (off > T.grace) t = Math.max(0, t - dt * T.fade); } }, mul: () => 1 + Math.min(T.max, t * T.perSecond), reset() { t = off = 0; } }; };
  const nearest = (api) => Math.min(...api.enemies.map((e) => e.x)), inReach = (api) => api.enemies.length > 0;   // (12/18 사용자 '멈추면 바로 발사') 멀리 있어도 기다리지 않고 쏨: 사거리 밖이면 맨 앞의 적까지만 닿음
  VD.gap = (c) => c === 1 ? "반음" : c + "반음";
  const released = (api, g, q) => api.cfg.tune.release.auto && !g.fresh && !g.run && api.E >= api.cfg.common.minFireEnergyPct - 1e-9 && inReach(api) && g.sil >= (q ? api.cfg.tune.release.quietSeconds : Math.min(api.D.silenceGraceSeconds, api.cfg.tune.release.maxSeconds)) - 1e-9;
  function shoot(api, kind, o) {   // 그 순간의 충전량으로 위력이 정해지고 바로 0
    const { cfg } = api, E = api.E; if (api.phase !== "active") return null; if (E < cfg.common.minFireEnergyPct - 1e-9) { api.emit("weak", { E }); return { weak: true }; }
    const tier = VD.tierOf(cfg, E), t = cfg.attack.tiers[tier], A = cfg.tune.attack, base = VD.lerpKnots(cfg.attack.goldDamageKnots, E); api.setE(0);
    const n = api.attack(Object.assign({ range: Math.max(t.range, Math.min(1, nearest(api))), delay: A.startDelay, travel: A.travel, kind, E }, o(base, t))); api.emit("fire", { kind, E, tier, targets: n }); api.recover(); return { E, tier, targets: n }; }

  /* ═══ 금룡: 지속음 ═══ */
  VD.dragon({
    id: "gold", name: "금룡", skill: "지속음", how: "음정을 균일하게 이어 가면 여의주가 커져요", verb: "소리를 멈추면 발사! · 여의주를 누르면 제시음", graph: "pitch", window: (c) => c.analysis.goldGraphWindowSeconds, range: (c) => c.analysis.goldGraphRangeCents,
    tiers: ["황금 화염탄", "황룡파", "홍염폭", "천룡강림"], colors: { main: "#ffcf63", line: "#7dff5a", glow: "#ffb347" }, tol: (D) => D.goldToleranceCents,
    create(api) {
      const { D, cfg } = api, g = voiceGate(cfg.tune.voice.confirmMs / 1000), H = holdStat(), K = streak(cfg.tune.streak), shots = api.context.shots || []; let win = [], st = "wait", c = null, shown = false, fit = 0, over = 0;
      const O = cfg.tune.score.over, oMul = () => Math.round((1 + Math.min(1, over / O.sec) * (O.max - 1)) * 10) / 10;   // (12/24 사용자 '100% 뒤 더 길게 끌었다 쏠수록 점수') 가득 찬 채 맞는 음을 이은 시간
      return {
        frame(f, live) {
          const was = g.up(f.cents != null, f.dt);
          if (f.cents != null) { win.push([f.t, f.cents]); win = win.filter((x) => f.t - x[0] < cfg.tune.voice.goldSmoothMs / 1000); c = med(win.map((x) => x[1])); } else if (!g.on) { win = []; }
          if (!live) return;
          if (g.on) { const ok = Math.abs(c) <= D.goldToleranceCents; H.voiced += f.dt; st = ok ? "ok" : c > 0 ? "high" : "low";
            K.add(ok, f.dt); fit = ok ? 1 - Math.abs(c) / D.goldToleranceCents : 0; if (ok) { const [hi, lo] = cfg.tune.goldFit; const k = lo + (hi - lo) * fit; H.good += f.dt; H.add(f.dt); if (api.E >= 100) { api.heal(cfg.tune.goldHeal * k * f.dt); over += f.dt; } api.addE(100 * f.dt / D.goldChargeSeconds * k * K.mul()); } else api.addE(-D.pitchLossPctPointsPerSecond * f.dt); }
          else { K.add(false, f.dt); if (g.fresh) { st = "wait"; return; } if (released(api, g, f.quiet)) { this.fire(); return; } if (!cfg.tune.release.auto || api.E < cfg.common.minFireEnergyPct) api.addE(-silenceLoss(D, was, g.sil)); if (g.sil > D.silenceGraceSeconds) { H.end(); st = api.E > 0 ? "silent" : "wait"; } }
          if (api.E >= 100 && !shown) { shown = true; api.emit("full", {}); } else if (api.E < 99) { shown = false; over = 0; }
        },
        fire() { const m = api.E >= 99 ? oMul() : 1; over = 0; const r = shoot(api, "gold", (b) => ({ damage: () => b, mul: m })); if (r && !r.weak) { K.reset(); H.end(); shots.push(r.E); } return r; },
        reset() { K.reset(); H.end(); g.reset(); win = []; st = "wait"; over = 0; }, resume() { const o = over; this.reset(); over = o; }, stop() { H.end(); },
        view: () => ({ state: st, cents: g.on ? c : null, hold: H.now, bonus: K.mul(), full: api.E >= 100, over: oMul(), heal: g.on && st === "ok" && api.E >= 100, line: st === "wait" && api.E >= cfg.common.minFireEnergyPct ? "다시 소리 냈다가 멈추면 발사돼요" : st === "silent" && api.E >= cfg.common.minFireEnergyPct ? "몬스터가 나타나면 바로 발사!" : api.E >= 100 ? "가득 찼어요 · 소리를 멈추면 발사!" : st === "ok" ? (fit < .4 ? (c > 0 ? "조금만 낮추면 더 빨리 차요" : "조금만 높이면 더 빨리 차요") : api.E >= cfg.common.minFireEnergyPct ? "정확해요 · 멈추면 발사돼요" : "정확해요 · 빠르게 차고 있어요") : st === "high" ? "조금 높아요 · 살짝 내려요" : st === "low" ? "조금 낮아요 · 살짝 올려요" : st === "silent" ? "조금만 더 모아요 · 다시 소리 내요" : "편안하게 “아—” 소리 내요" }),
        report: () => Object.assign(H.report(), { shots: shots.slice() })
      };
    }
  });

  /* ═══ 청룡: 비브라토 ═══ (12/14 사용자) 한 음이 아니라 제시음 두 개(아래 음 ↔ 위 음)를 오감. 고르고 매끄럽게 오갈수록 빨리 참(12/18 사용자) */
  VD.dragon({
    id: "blue", name: "청룡", skill: "비브라토", pair: (c, d) => c.tune.blue.width[d] || 1, how: "위 음과 아래 음을 고르고 매끄럽게 오가요. 천천히 해도 돼요", verb: "소리를 멈추면 연발! · 여의주를 누르면 제시음", graph: "pitch", window: (c) => c.analysis.blueGraphWindowSeconds, range: (c) => c.analysis.blueGraphRangeCents,
    tiers: ["청파탄 3연사", "나선파 5연사", "뇌룡진 7연사", "창해회오리"], colors: { main: "#6fe6ff", line: "#5ff0ff", glow: "#38a8ff" }, tol: (D, c) => c.tune.blue.centerTol[0],
    create(api) {
      const { D, cfg } = api, B = cfg.tune.blue, wd = B.width[api.diff] || 1, mid = wd * 50, tolC = (B.centerTol[0] + B.centerTol[1] * wd) * ((B.tolMul || {})[api.diff] || 1), short = B.reach[0] + B.reach[1] * wd, minQ = B.minQuality[api.diff] || 60, VD2 = { blueCenterToleranceCents: tolC, blueRateHz: B.rateHz }, g = voiceGate(cfg.tune.voice.confirmMs / 1000), H = holdStat(), K = streak(cfg.tune.streak), shots = []; let buf = [], st = "wait", m = null, q = null, k = 0, rate = 5.5, on0 = null, valid = false, fit = 0, even = 0, ec = 1, ea = 1, form = [], keep = [], vt = 0, shown = false;
      function look(t) {
        const [w0, w1] = cfg.vibrato.analysisWindowSeconds, w = cl((B.minCycles + 1.2) / rate, w0, w1), s = buf.filter((p) => p.t > t - w), span = s.length > 1 ? t - s[0].t : 0;
        m = span > .45 ? VD.vibrato(s, B) : null; if (m && m.rate) rate += (cl(m.rate, 1.2, 9) - rate) * .2; else if (m) rate += (1.2 - rate) * .06;   /* 주기를 못 찾으면 느린 비브라토일 수 있어 보는 시간을 늘림(코덱스) */ if (m && m.center != null) m.center -= mid; q = m ? VD.vibScore(m, VD2, cfg.vibrato) : null;   // 여기부터 중심 = 두 음의 가운데와의 차이
        const near = buf.filter((p) => p.t > t - B.centerSeconds && p.c != null).map((p) => p.c), ctr = m && m.ok ? m.center : near.length > 12 ? mean(near) - mid : null, [a0, a1] = B.ampRatio.map((x) => x * mid), [r0, r1] = B.rateHz, flat = !!m && m.spread != null && m.spread < Math.max(B.straightMaxCents, a0 * .6);
        const up = !!m && m.ok && m.center + m.amp < mid - short, dn = !!m && m.ok && m.center - m.amp > short - mid;   // 위 음·아래 음에 못 미침
        valid = !!(m && m.ok && !up && !dn && Math.abs(m.center) <= tolC && m.rate >= r0 && m.rate <= r1 && m.amp >= a0 && m.amp <= a1 && m.cycles >= B.minCycles && q.total >= minQ);
        const part = m && m.amp >= a0 * .6 ? up && !dn ? "small" : dn && !up ? "deep" : "" : ""; st = valid ? "ok" : ctr != null && Math.abs(ctr) > (flat ? mid + 40 : m && m.ok ? tolC : tolC + mid) ? (ctr > 0 ? "high" : "low") : part ? part : !m || m.spread == null ? "form" : flat ? "straight" : m.ok && m.rate > r1 ? "fast" : m.ok && m.rate < r0 ? "slow" : m.ok && m.amp > a1 ? "wide" : m.ok && m.amp < a0 ? "small" : "form";
        /* (12/14 사용자 '음높이와 음간격에 잘 맞출수록 더 빨리 차게') 가운데 높이의 어긋남과 간격의 어긋남을 0~1로 */
        ec = valid ? cl(Math.abs(m.center) / tolC, 0, 1) : 1; ea = valid ? cl(Math.abs(m.amp - mid) / (mid * .6), 0, 1) : 1; fit += ((valid ? 1 - (ec + ea) / 2 : 0) - fit) * (valid ? .25 : 1); even += ((valid ? (q.regularity * .6 + q.amplitude * .4) / 100 : 0) - even) * (valid ? .25 : 1);   // 고르기: 한 번 오가는 길이(0.6) + 폭(0.4)이 얼마나 일정한가
        return ctr;
      }
      const tip = () => even < .55 ? "서두르지 말고 · 같은 간격으로 고르게 오가요" : fit >= .7 ? "아주 고르고 매끄러워요! 빠르게 차고 있어요" : ec >= ea ? (m.center > 0 ? "조금만 낮추면 더 빨리 차요" : "조금만 높이면 더 빨리 차요") : m.amp < mid ? "간격을 조금 넓히면 더 빨리 차요" : "간격을 조금 좁히면 더 빨리 차요";
      return {
        frame(f, live) {
          const was = g.up(f.cents != null, f.dt); buf.push({ t: f.t, c: f.cents }); while (buf.length && buf[0].t < f.t - cfg.vibrato.analysisWindowSeconds[1] - .1) buf.shift();
          if (g.on) { if (on0 == null) on0 = f.t; if (++k % 2 === 0) look(f.t); } else if (g.sil > .15) { buf = []; m = q = null; valid = false; on0 = null; }
          if (!live) return;
          if (g.on) { H.voiced += f.dt; if (st === "high" || st === "low") api.addE(-D.pitchLossPctPointsPerSecond * f.dt); else H.good += f.dt;
            K.add(valid, f.dt); if (valid) { if (on0 !== -1) { form.push(f.t - on0); on0 = -1; } H.add(f.dt); vt += f.dt; if (k % 5 === 0) keep.push({ rate: m.rate, amp: m.amp, center: m.center, reg: q.regularity, q: q.total });
              const mul = cl(B.slowdownFloor + (1 - B.slowdownFloor) * (q.total - minQ) / Math.max(1, (100 - minQ) * .5), B.slowdownFloor, 1) * cl(Math.pow(m.rate * Math.sqrt(1 + .25 * (wd - 1)) / B.rateRef, B.ratePow), B.rateMul[0], B.rateMul[1]) * (B.evenMul[0] + (B.evenMul[1] - B.evenMul[0]) * even * even) * (B.fitMul[0] + (B.fitMul[1] - B.fitMul[0]) * fit); api.addE(100 * f.dt / D.blueChargeSecondsAfterDetection * mul * (1 + B.widthEase * (wd - 1)) * K.mul()); } else if (H.now && st !== "form") H.end(); }
          else { K.add(false, f.dt); if (g.fresh) { st = "wait"; return; } if (released(api, g, f.quiet)) { this.fire(); return; } if (!cfg.tune.release.auto || api.E < cfg.common.minFireEnergyPct) api.addE(-silenceLoss(D, was, g.sil)); if (g.sil > D.silenceGraceSeconds) { H.end(); st = api.E > 0 ? "silent" : "wait"; } }
          if (api.E >= 100 && !shown) { shown = true; api.emit("full", {}); } else if (api.E < 99) shown = false;
        },
        fire() { const A = cfg.attack, r = shoot(api, "blue", (b, t) => ({ damage: (e) => Math.max(b * A.blueDamageMultiplier, e.max <= 25 ? A.blueSmallEnemyMinDamage : 0), pieces: t.blueHits, gap: cfg.tune.attack.blueGap, travel: cfg.tune.attack.travel * .8 })); if (r && !r.weak) { K.reset(); H.end(); shots.push(r.E); } return r; },
        reset() { K.reset(); H.end(); g.reset(); buf = []; st = "wait"; valid = false; on0 = null; m = q = null; }, resume() { this.reset(); }, stop() { H.end(); },
        view: () => ({ state: st, cents: g.on && m ? m.center : null, hold: H.now, bonus: K.mul(), full: api.E >= 100, rate: g.on && m && m.ok ? m.rate : null, reg: g.on && q ? q.regularity : null, valid, line: st === "wait" && api.E >= cfg.common.minFireEnergyPct ? "다시 소리 냈다가 멈추면 발사돼요" : st === "silent" && api.E >= cfg.common.minFireEnergyPct ? "몬스터가 나타나면 바로 발사!" : api.E >= 100 ? "가득 찼어요 · 소리를 멈추면 발사!" : ({ ok: m && valid ? tip() : "좋아요 · 그대로 이어 가요", high: "가운데 음이 조금 높아요", low: "가운데 음이 조금 낮아요", straight: "두 음을 번갈아 오가요", fast: "천천히 해도 좋아요 · 힘을 빼요", slow: "끊지 말고 두 음을 이어서 오가요", wide: "폭을 조금 줄여요", small: "위 음까지 조금 더 올려요", deep: "아래 음까지 조금 더 내려요", silent: "조금만 더 모아요 · 다시 소리 내요", form: "두 음을 오가는 중…", wait: "두 음을 번갈아 편안하게 오가요" })[st] }),
        report: () => Object.assign(H.report(), { shots: shots.slice(), formTime: form.length ? med(form) : null, vibTime: vt, vibRate: keep.length ? med(keep.map((x) => x.rate)) : null, vibAmp: keep.length ? med(keep.map((x) => x.amp)) : null, vibCenter: keep.length ? med(keep.map((x) => x.center)) : null, vibReg: keep.length ? med(keep.map((x) => x.reg)) : null })
      };
    }
  });

  /* ═══ 적룡: 짧게 세 번 → 길게 ═══ 짧은 소리 사이의 무음은 규칙의 일부라 공통 무음 감소를 쓰지 않음. 자동 발사
     (12/14 사용자 '단속음 중간에 숨쉬는 구간 없애') 틀려도·길게 뿜은 뒤에도 멈춰 쉬지 않고 바로 다음 “아!”로 이어짐 */
  VD.dragon({
    id: "red", name: "적룡", skill: "스타카토 → 지속음", how: "짧고 단단하게 “아! 아! 아!” 다음 같은 소리로 길게 “아—”", verb: "소리로 자동 발사 · 여의주를 누르면 제시음", auto: true, graph: "red", window: () => 5, range: (c) => c.analysis.goldGraphRangeCents,
    tiers: ["화염탄", "강화 화염탄", "화염 브레스", "화염 브레스"], colors: { main: "#ff8a5c", line: "#ffb25a", glow: "#ff4b2e" }, tol: (D, c, d) => c.red.difficulty[d].pitchToleranceCents,
    create(api) {
      const { cfg } = api, R = cfg.red, T = cfg.tune.red, X = R.difficulty[api.diff], G0 = cfg.difficulty[api.diff].silenceGraceSeconds, [pMin, pMax] = R.pulseSeconds, [sMin, sMax] = T.pulseSlackSeconds;
      let loud = 0, big = 0, n = 0, seg = null, sil = 9, beam = null, feats = [], ref = null, made = null, peak = 0, msg = null, q = null, fq = null, hiss = 0, qT = 0, log = { firm: [], air: 0, ok: 0, bad: 0, links: 0, beams: [], gaps: [], q: [], qNull: 0, qAll: 0, short: 0 }, pulses = [], voiced = 0, good = 0, miss = 0, lvs = [], skip = 0;
      /* (12/18 사용자 '인식이 안 되면 크게 내려다 목에 무리 — 절대 피해야') 처음 세 소리의 크기 = 내 편한 크기. 그보다 많이 크면 줄이라고 안내하고, 이어서 못 세면 애쓰지 말라고 말하고 넉넉히 받아 줌 */
      const EASY = "크게 낼 필요 없어요 · 편한 크기로 “아!”", SOFT = "크기는 작아도 돼요 · 편하게", tooLoud = (v) => lvs.length >= 3 && v > med(lvs.slice(0, 3)) * T.loudOver;
      /* 내 단단함: 이 판에서 낸 짧은 소리들의 위쪽 값. 아직 덜 배웠으면 null(거르지도 깎지도 않음) */
      const mine = [], late = []; let prev = null; const at = () => api.context.note == null ? 0 : api.context.note, near = () => mine.filter((x) => Math.abs(x.n - at()) <= T.firmNear), own = () => { if (mine.length < T.firmLearn) return null; const b = near(), a = (b.length >= T.firmLearn ? b : mine).map((x) => x.v).sort((x, y) => x - y);   // 비슷한 음에서 낸 것끼리(높이에 따라 또렷함이 달라짐). 모자라면 전부
        return Math.max(.05, a[Math.min(a.length - 1, Math.floor(a.length * T.firmTop))]); }, rel = (v) => { const o = own(); return v == null || o == null ? null : cl(1 - (o - v) / Math.min(1, o), 0, 1); };
      const saved = () => { const r = api.context.reference; return r && api.context.note != null && Math.abs(r.note - api.context.note) <= T.refSemitones && r.mic === api.context.mic && r.ref && r.ref.mid && Number.isFinite(r.ref.mid.hi) ? r : null;   /* (12/18) 옛 잣대로 저장한 기준은 안 쓰고 이 판에서 새로 잼 */ };
      const say = (id, text) => { msg = { id, text }; api.emit("say", msg); }, lights = () => { if (!beam) api.setE(n * 100 / 3); };
      function restart(id, text) { n = 0; skip = 0; feats = []; lights(); if (id) { log.bad++; say(id, text); } }
      function closePulse() {
        const s = seg, f1 = s.ear, d = s.t1 - s.t0, c = med(s.c); seg = null; const gap = s.gap;
        if (beam || s.long) return; if (d < pMin - sMin || (f1 && s.c.length < T.ear.minVoiced)) return;   // 클릭·받침처럼 아주 짧은 소리는 세지 않음
        if (d > pMax + sMax && n === 3) return;   // 길게 내려던 소리: 음 안내만 그대로 둠
        if (d > pMax + sMax) { log.bad++; say("long", "조금 더 짧게 끊어요 · “아 · 아 · 아”"); return; }   // 켜진 불씨는 안 끔
        if (n === 3) { say("four", "이제 그 소리 그대로 길게 “아—”"); return; }
        if (n > 0) log.gaps.push(gap); if (d < R.minUsableVowelSeconds) log.short++;
        if (s.feat && d < T.minPulseSeconds) { msg = { id: "short", text: "조금만 더 길게 “아!”" }; return; }   // (코덱스) 단단함을 잴 수 없게 짧은 소리는 벌점 없이 다시
        const trim = Math.min(R.trimBoundaryMsProposal / 1000, (d - T.minFeatureSeconds) / 2), fe = s.clip > T.clipRatio || s.lv < T.minSnr || trim < 0 ? null : VD.solid(s.feat, s.t0 + trim, s.t1 - trim, s.f0(), T), fm = VD.firmness(fe, T), fr = VD.firmRaw(fe, T); const r0 = rel(fr), r1 = prev && Math.abs(prev.n - at()) <= T.firmNear ? rel(prev.v) : null, known = near().length >= T.firmLearn;
        /* 지금 소리가 firmPair 이상이면 직전이 어땠든 통과(회복한 소리). 그 아래면 직전과의 평균으로 한 번 봐줌. 새 음높이에서 세 번 낼 때까지는 확 샌 소리만 거름 */
        if (fr != null) { if (fr >= T.firmAirNow || (late.length && Math.abs(late[0].n - at()) > T.firmNear)) late.length = 0; late.push({ v: fr, n: at() }); if (late.length > T.firmLate[1]) late.shift(); } const airy = fr != null && fr < T.firmAirNow && late.length >= T.firmLate[0] && mean(late.map((x) => x.v)) < T.firmAir;   // 또렷하게 돌아오거나 음이 바뀌면 새로 셈 · 처음부터 숨 섞인 소리: 내 소리를 배우기 전에도 거름
        const leak = airy || r0 != null && (r0 < T.firmOwn || (known && r0 < T.firmPair && (r0 + (r1 == null ? 1 : r1)) / 2 < T.firmPair)); if (fm != null) { fq = fr; log.firm.push(fm); prev = { v: fr, n: at() }; if (!leak || miss >= T.easeAfter) { mine.push(prev); if (mine.length > T.firmKeep) mine.shift(); } }   // 걸러진 소리는 내 기준에 안 넣음
        const help = miss >= T.easeAfter; if (!help && leak) { miss++; skip++; log.air++; const tx = miss >= T.easeAfter ? EASY : airy ? "숨이 섞여 나와요 · 크기는 그대로, 또렷하게 “아!”" : "방금 소리보다 공기가 새요 · 또렷하게 “아!”"; api.emit("air", { firm: fm }); log.bad++; say("air", tx); return; }   // 켜진 불씨는 그대로 두고 이 소리만 안 셈
        if (Math.abs(c) > (help ? T.easeCents : X.pitchToleranceCents)) { miss++; skip++; log.bad++; say("pitch", miss >= T.easeAfter ? EASY : c > 0 ? "단단해요! 음만 조금 낮춰요" : "단단해요! 음만 조금 높여요"); return; }   // 단단함을 먼저 보고, 음이 많이 벗어났을 때만 이 소리를 안 셈(켜진 불씨는 그대로)
        miss = 0; lvs.push(s.lv); feats.push(fe); n++; log.ok++; pulses.push({ t: s.t1, n }); msg = d < R.minUsableVowelSeconds ? { id: "short", text: "좋아요 · 조금만 더 길게 내도 돼요" } : tooLoud(s.lv) ? { id: "soft", text: SOFT } : null; lights(); api.emit("pulse", { n, usable: !!fe });
        const dmg = R.pulseDamage[n - 1]; if (dmg) { api.attack({ range: R.pulseRange, damage: () => dmg, delay: cfg.tune.attack.pulseDelay, travel: cfg.tune.attack.pulseTravel, kind: "pulse" + n, E: n * 100 / 3 }); api.emit("fire", { kind: "pulse", n, tier: n - 1 }); }
        if (n === 3) { const a = saved(); ref = a ? a.ref : VD.reference(feats, T); made = !a && ref ? { ref, note: api.context.note, mic: api.context.mic } : null; }   // 기준은 만든 순간의 음높이·마이크와 한 묶음
      }
      function startBeam(f) { beam = { t: 0, w: 0, tick: 0, off: 0 }; seg.long = true; log.links++; msg = null; q = null; fq = null; qT = 0; api.setE(100); api.emit("beam", { on: true }); }
      function endBeam(why) { if (!beam) return; log.beams.push(beam.t); const t = beam.t; beam = null; n = 0; skip = 0; feats = []; msg = null; q = null; fq = null; api.setE(0); api.emit("beam", { on: false, why, t }); }
      return {
        frame(f, live) {
          if (!live) return; const v = f.cents != null, held = !v && !!seg && !!f.hold && !f.quiet && seg.miss < T.ear.holdMax; loud = f.clip > T.clipRatio ? 1.2 : Math.max(0, loud - f.dt);
          if (v) peak = Math.max(f.lv, peak * .98); big = v && tooLoud(f.lv) ? big + f.dt : Math.max(0, big - f.dt);
          hiss = !v && !held && f.lv >= peak * T.hissRatio && !f.quiet && f.midi === null && f.lv >= T.minSnr && !(f.clip > T.clipRatio) ? hiss + f.dt : 0;   // 소리는 나는데 음이 안 잡힘 = 숨이 아주 많이 샘. 방금 낸 목소리보다 훨씬 작으면 들이쉬는 숨이라 탓하지 않음
          if (hiss >= T.minPulseSeconds && hiss - f.dt < T.minPulseSeconds && !beam) { log.air++; say("air", "공기가 많이 새요 · 크기는 그대로, 또렷하게 “아!”"); }
          if (v) { voiced += f.dt; const ok = Math.abs(f.cents) <= X.pitchToleranceCents; if (ok) good += f.dt;
            if (!seg) { const gap = sil; if (n > 0 && n < 3 && gap > X.pulseGapSeconds[1]) restart("gap", "다시 편하게 “아 · 아 · 아”"); else if (n === 3 && gap > X.connectGapSeconds[1]) restart("gap", "다시 편하게 “아 · 아 · 아”"); if (api.phase !== "active") return; seg = { t0: f.on != null ? Math.min(f.on, f.t - f.dt) : f.t - f.dt, t1: f.t, miss: 0, ear: f.on != null, c: [], m: [], clip: 0, lv: 99, gap, feat: f.feat, f0: () => med(seg0.m) }; const seg0 = seg; }
            seg.t1 = f.t; seg.miss = 0; seg.c.push(f.cents); seg.m.push(f.f0 || 0); seg.clip = Math.max(seg.clip, f.clip || 0); seg.lv = seg.lv === 99 ? f.lv : Math.max(seg.lv, f.lv); sil = 0;
            const d = seg.t1 - seg.t0; if (n === 3 && !beam && d >= T.connectConfirmSeconds) { const c3 = med(seg.c); if (Math.abs(c3) <= T.easeCents) startBeam(f); else if (!seg.off) { seg.off = true; say("pitch", c3 > 0 ? "좋아요! 음만 조금 낮춰서 길게" : "좋아요! 음만 조금 높여서 길게"); } }   // 길게 시작은 넉넉히(많이 벗어난 만큼은 세기만 조금 약함)
            /* (12/18 사용자 녹음) “아!”를 세 번 냈는데 하나를 못 셌으면, 이어지는 긴 소리까지 버리지 않고 그대로 길게로 넘어감 */
            if (!beam && n === 2 && skip > 0 && d > pMax + sMax && Math.abs(med(seg.c)) <= T.easeCents) { n = 3; const a = saved(); ref = a ? a.ref : VD.reference(feats, T); startBeam(f); }
            if (!beam && !seg.long && n < 3 && d > pMax + sMax && !seg.warn) { seg.warn = true; say("long", "조금 더 짧게 끊어요 · “아 · 아 · 아”"); }
          } else if (held) { seg.t1 = f.t; seg.miss += f.dt; sil = 0;   // 음은 놓쳤지만 소리는 그대로 이어짐
          } else { if (seg || !hiss) sil += f.dt; if (seg && sil >= T.segmentCloseSeconds - 1e-9) closePulse(); }
          if (beam && api.phase === "active") {
            beam.w += f.dt; if (v || held) { beam.t += f.dt; beam.off = 0; } else { beam.off += f.dt; if (beam.off >= (f.quiet ? T.segmentCloseSeconds + .02 : Math.max(G0, T.segmentCloseSeconds))) { endBeam("voice"); return; } }
            qT += f.dt; if (v && qT >= R.hopMs / 1000 - 1e-9 && beam.t >= R.analysisWindowSeconds[0]) { qT = 0; log.qAll++; const fe = f.clip > T.clipRatio || f.lv < T.minSnr || !f.feat ? null : VD.solid(f.feat, f.t - R.analysisWindowSeconds[0] - .05, f.t, f.f0, T), x = VD.similarity(fe, ref, R.qualityWeights, med(seg.c.slice(-8)), X.pitchToleranceCents, T), fm = VD.firmness(fe, T), fw = VD.firmRaw(fe, T); if (fm != null) { fq = fq == null ? fw : fq + (fw - fq) * .35; log.firm.push(fm); } else fq = null; if (x == null) { q = null; log.qNull++; } else { q = q == null ? x : q + (x - q) * .35; log.q.push(q); } }
            if (v) beam.tick += f.dt; while (beam.tick >= R.beamDamageTickSeconds - 1e-9) { beam.tick -= R.beamDamageTickSeconds; const pitchOk = v && Math.abs(med(seg.c.slice(-5))) <= X.pitchToleranceCents, [d0, d1] = R.beamDamagePerSecondRange, k0 = q == null ? 1 : cl(q / 100, 0, 1), o = own(), fr = fq == null || o == null ? null : cl(fq / o, 0, 1), air = fq == null ? 1 : Math.max(T.firmWeak, cl((fq - T.firmBeam[0]) / (T.firmBeam[1] - T.firmBeam[0]), 0, 1)), rp = X.beamRamp > 0 ? T.rampFrom + (1 - T.rampFrom) * cl(beam.t / X.beamRamp, 0, 1) : 1, k = fr == null ? k0 : fr * (1 - X.toneWeight) + k0 * X.toneWeight; api.tick((d0 + (d1 - d0) * k) * R.beamDamageTickSeconds * rp * air * (pitchOk ? 1 : T.beamPitchOffMultiplier), R.beamRange); }   // 측정이 안 되면(null) 품질로 깎지 않음
            if (beam.w >= X.beamMaxSeconds - 1e-9) endBeam("max");   // 상한은 실제 지난 시간(끊었다 이었다 해도 안 늘어남)
          } else if (!v && n > 0 && !seg && sil > (n === 3 ? X.connectGapSeconds[1] : X.pulseGapSeconds[1])) restart("gap", "다시 편하게 “아 · 아 · 아”");
        },
        busy: () => !!beam,
        reset() { miss = 0; skip = 0; big = 0; lvs = []; n = 0; seg = null; beam = null; feats = []; ref = null; sil = 9; msg = null; q = null; lights(); },
        resume(why) { if ((why !== "pause" && why !== "listen") || (made && made.mic !== api.context.mic)) { miss = 0; skip = 0; big = 0; lvs = []; n = 0; feats = []; ref = null; sil = 9; } else sil = 0; seg = null; q = null; lights(); },   // 일시정지였으면 켜진 불씨(1~3)는 그대로
        pause() { if (beam) { log.beams.push(beam.t); beam = null; n = 0; api.emit("beam", { on: false, why: "pause" }); } seg = null; lights(); },
        stop() { if (beam) { log.beams.push(beam.t); beam = null; api.emit("beam", { on: false, why: "stop" }); } },
        view: () => ({ state: beam ? "beam" : n === 3 ? "connect" : n ? "pulse" : "wait", n, beam: beam ? beam.w : 0, beamMax: X.beamMaxSeconds, quality: beam ? q : null, firm: rel(fq) == null ? null : rel(fq) * 100, tip: !!msg, refKind: saved() ? "saved" : ref ? "temp" : null, hold: beam ? beam.t : 0, cents: seg ? seg.c[seg.c.length - 1] : null, pulses: pulses.slice(-12), line: loud > 0 ? "소리가 너무 커요 · 크기는 줄이고 또렷하게" : beam ? (big > .3 ? SOFT : fq != null && (fq < T.firmAir || (rel(fq) != null && rel(fq) < T.firmWarn)) ? "공기가 조금 새요 · 크기는 그대로, 또렷하게" : q != null && q < T.warnBelow ? "처음 “아!”의 소리를 떠올려요 · 편하게" : own() != null && own() < T.firmTip ? "좋아요 · 숨을 조금만 아끼면 더 또렷해져요" : beam.t < X.beamRamp ? "길게 이을수록 불꽃이 세져요" : "좋아요 · 같은 소리로 이어 가요") : msg ? msg.text : n === 3 ? "방금 그 소리 그대로 길게 “아—”" : n ? `좋아요 ${n}/3 · 같은 소리로 한 번 더 · 천천히` : "편한 크기로 짧고 단단하게 “아! 아! 아!”" }),
        feats: () => feats.slice(), currentRef: () => made,
        report: () => ({ bestHold: log.beams.length ? Math.max(...log.beams) : null, avgHold: log.beams.length ? mean(log.beams) : null, goodTime: good, voicedTime: voiced, accuracy: voiced > .5 ? good / voiced * 100 : null, shots: [], pulsesOk: log.ok, pulsesBad: log.bad, links: log.links, gap: log.gaps.length ? med(log.gaps) : null, firm: log.firm.length ? med(log.firm) * 100 : null, air: log.air, timbre: log.q.length ? med(log.q) : null, timbreRef: saved() ? "saved" : ref ? "temp" : null, timbreNull: log.qAll ? log.qNull / log.qAll * 100 : null })
      };
    }
  });
  /* 백룡(음정 도약)은 WHITE_DRAGON_DRAFT.md 검토용 — 만들지 않음 */
})(typeof window !== "undefined" ? window : this);
