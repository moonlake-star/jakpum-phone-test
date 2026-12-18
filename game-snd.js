/* 게임 소리(2026-12-14 사용자가 시안에서 고름 → '구현해'): 들어갈 때 '우주선 출발' · 결과 '통통 우주 댄스' · 스페이스 소닉 시작 '레이저 발사' · 별 게임 시작 '뿅뿅뿅'
   음원 파일 없이 합성(새 가락). 보컬 드래곤 시작 '용의 포효'는 그 게임의 소리통(vdef/sound.js go)에 있음. 고르지 않은 후보: jakpum-vocalnote docs/mockups/20261214_게임시작_소리
   play(ctx, 이름, 크기) → { ms 길이, stop() } — 마이크를 켜는 게임은 ms가 지난 뒤부터 들을 것(효과음이 첫 음으로 잡히면 '도'가 틀어짐) */
(function (G) {
  "use strict";
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function kit(x, vol) {
    const out = x.createGain(), comp = x.createDynamicsCompressor(), dry = x.createGain(), rev = x.createConvolver(), wet = x.createGain(), srcs = [];
    out.gain.value = vol; comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = .004; wet.gain.value = .3;
    const n = Math.floor(x.sampleRate * 1.3), ir = x.createBuffer(2, n, x.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.4) * .6; }
    rev.buffer = ir; dry.connect(comp); rev.connect(wet); wet.connect(comp); comp.connect(out); out.connect(x.destination);
    const nb = x.createBuffer(1, x.sampleRate, x.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const go = (s, t, e) => { s.start(t); s.stop(e); srcs.push(s); };
    const amp = (t, a, v, d, w) => { const g = x.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); g.connect(dry); if (w) { const s = x.createGain(); s.gain.value = w; g.connect(s); s.connect(rev); } return g; };
    const osc = (type, f, t, e, to, det) => { const o = x.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (det) o.detune.value = det; o.connect(to); go(o, t, e); return o; };
    const K = {
      out, srcs, end() { [dry, rev, wet, comp, out].forEach((n) => n.disconnect()); },
      bell(t, m, v = .16, d = 1.1) { [[1, 1, 1], [2, .35, .7], [5.4, .13, .18]].forEach(([k, a, l]) => osc("sine", hz(m) * k, t, t + d * l + .05, amp(t, .003, v * a, d * l, .7))); },
      pluck(t, m, v = .1, d = .32, type = "sawtooth") { const f = x.createBiquadFilter(); f.type = "lowpass"; f.Q.value = 2; f.frequency.setValueAtTime(4200, t); f.frequency.exponentialRampToValueAtTime(700, t + d); f.connect(amp(t, .005, v, d, .25)); osc(type, hz(m), t, t + d + .05, f, -5); osc(type, hz(m), t, t + d + .05, f, 6); },
      bass(t, m, v = .24, d = .28) { const g = amp(t, .008, v, d); osc("triangle", hz(m), t, t + d + .05, g); osc("sine", hz(m) * 2, t, t + d + .05, amp(t, .006, v * .4, d * .7)); },
      lead(t, m, v = .1, d = .3) { const f = x.createBiquadFilter(), g = x.createGain(); f.type = "lowpass"; f.frequency.value = 3400; f.connect(g); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .012); g.gain.setValueAtTime(v, t + Math.max(.02, d * .7)); g.gain.exponentialRampToValueAtTime(.0001, t + d + .05); g.connect(dry); const s = x.createGain(); s.gain.value = .5; g.connect(s); s.connect(rev); osc("square", hz(m), t, t + d + .08, f, -4); osc("sawtooth", hz(m), t, t + d + .08, f, 5); },
      noise(t, d, v, type, f0, f1, w, q = .8, a = .004) { const s = x.createBufferSource(), f = x.createBiquadFilter(); s.buffer = nb; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1 || f0, t + a + d); s.connect(f); f.connect(amp(t, a, v, d, w)); go(s, t, t + a + d + .05); },
      brass(t, ms, d, v) { const f = x.createBiquadFilter(), a = .012; f.type = "lowpass"; f.Q.value = 1.6; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(4200, t + a + .05); f.frequency.exponentialRampToValueAtTime(900, t + a + d); f.connect(amp(t, a, v, d, .35)); ms.forEach((m) => { [-8, 0, 7].forEach((k) => osc("sawtooth", hz(m), t, t + a + d, f, k)); osc("square", hz(m), t, t + d, amp(t, .01, v * .18, d, .2)); }); },
      kick(t, v = .5) { K.sweep(t, .2, v, "sine", 160, 48); K.noise(t, .02, v * .25, "lowpass", 3000); }, hat(t, v = .05) { K.noise(t, .035, v, "highpass", 8000); },
      sweep(t, d, v, type, f0, f1, w) { const o = osc(type, f0, t, t + d + .06, amp(t, .008, v, d, w)); o.frequency.exponentialRampToValueAtTime(f1, t + d); },
      clap(t, v = .16) { [0, .012, .024].forEach((k) => K.noise(t + k, .05, v * .6, "bandpass", 1700, 1300, 0, 1.2)); K.noise(t + .03, .13, v, "bandpass", 1600, 1200, .5, 1); }
    };
    return K;
  }
  /* 가락 적기: [[음(0=쉼), 박], …] */
  const line = (t, q, seq, f) => { let b = 0; seq.forEach(([m, d]) => { if (m) f(t + b * q, m, d * q); b += d; }); };
  const CH = { C: [60, 64, 67], Am: [60, 64, 69], F: [60, 65, 69], G: [59, 62, 67], G7: [59, 62, 65] }, RT = { C: 48, Am: 45, F: 41, G: 43, G7: 43 };
  const fin = (K, z) => { K.kick(z, .5); K.bass(z, 48, .28, .55); K.noise(z, .8, .06, "highpass", 6500, 9000, .6); };
  const S = {
    starIn: { len: 2.7, vol: 0.35, f(K, t) { const q = 60 / 132;   // 우주선 출발 · (12/18 사용자) 시작 음악 −6dB, '지금도 커' → 또 −6dB(1.4 → 0.7 → 0.35)
      line(t, q, [[67, .5], [72, .5], [76, .5], [79, .5], [81, .5], [79, .5], [83, .5], [86, .5], [84, 1]], (a, m, d) => K.lead(a, m, .085, d * .85));
      ["C", "F", "G"].forEach((c, i) => { const p = [0, 2, 3][i], n = [4, 2, 2][i]; for (let k = 0; k < n; k++) K.bass(t + (p + k * .5) * q, RT[c] + (k % 2 ? 12 : 0), .2, .16); CH[c].forEach((m) => K.pluck(t + (p + .5) * q, m, .04, .18)); });
      for (let i = 0; i < 4; i++) { K.kick(t + i * q, .32); K.hat(t + (i + .5) * q, .06); if (i % 2) K.clap(t + i * q, .1); } CH.C.concat(72).forEach((m) => K.pluck(t + 4 * q, m, .05, .7)); fin(K, t + 4 * q); } },
    starEnd: { len: 4.6, vol: 1.5, f(K, t) { const q = 60 / 128;   // 통통 우주 댄스
      [[41, [69, 72, 76]], [43, [71, 74, 77]], [45, [67, 72, 76]], [43, [71, 74, 77]]].forEach(([r, c], i) => { const b = t + i * 2 * q; for (let k = 0; k < 4; k++) K.bass(b + k * .5 * q, r + (k % 2 ? 12 : 0), .24, .17); [0, .75, 1.5].forEach((o) => c.forEach((m) => K.pluck(b + o * q, m - 12, .036, .14))); for (let k = 0; k < 2; k++) { K.kick(b + k * q, .4); K.hat(b + (k + .5) * q, .085); K.hat(b + (k + .75) * q, .03); } K.clap(b + q, .16); });
      line(t, q, [[0, .5], [84, .5], [84, .25], [81, .25], [84, .5], [86, .75], [83, .75], [79, .5], [0, .5], [84, .5], [84, .25], [86, .25], [88, .5], [86, .75], [88, .75], [86, .5]], (a, m, d) => K.lead(a, m, .07, Math.min(.3, d * .7)));
      const e = t + 8 * q; [60, 64, 67, 72].forEach((m) => K.pluck(e, m, .05, .7)); K.lead(e, 84, .08, .5); K.clap(e, .18); fin(K, e); } },
    sonicIn: { len: 1.5, vol: .66, f(K, t) { [[0, [60, 64, 67], .22, .1], [.13, [60, 64, 67], .22, .1], [.26, [62, 67, 71], .26, .11], [.42, [64, 67, 72, 76], 2, .09]].forEach(([o, ms, d, v]) => K.brass(t + o, ms, d, v));
      [0, .13, .26].forEach((o) => K.noise(t + o, .06, .16, "bandpass", 1900, 1500, .1, .9, .002)); K.sweep(t + .42, .5, .8, "sine", 120, 40, .15); K.noise(t + .42, .12, .4, "lowpass", 2400, 200); K.noise(t + .42, .55, .12, "highpass", 5000, 8000, .4, .7); K.out.gain.setValueAtTime(K.out.gain.value, t + 1.15); K.out.gain.linearRampToValueAtTime(0, t + 1.5); } },   // 출동 팡파르 · (12/18 사용자가 시안에서 고름) 난이도 고르는 화면이 열릴 때
    /* (12/18 사용자 '버튼 고르거나 누를 때 버튼음들도') 고르기 = 또롱(난이도·기체가 높을수록 높은 음) · 열기 = 톡↗ · 뒤로 = 톡↘ */
    ...Object.fromEntries([72, 74, 76, 79, 81, 84].map((m, i) => ["uiPick" + i, { len: .2, vol: 3.2, f(K, t) { K.pluck(t, m, .09, .12, "square"); K.bell(t + .055, m + 12, .1, .22); K.noise(t, .02, .1, "bandpass", 3000, 2400); } }])),
    uiOpen: { len: .15, vol: 5, f(K, t) { K.sweep(t, .07, .2, "triangle", 520, 980, .15); K.noise(t, .02, .12, "bandpass", 2600, 2200); } },
    uiBack: { len: .15, vol: 5, f(K, t) { K.sweep(t, .08, .22, "triangle", 760, 380, .15); K.noise(t, .02, .12, "bandpass", 2000, 1600); } },
    sonicGo: { len: 1, vol: 1.5, f(K, t) { [81, 81, 88].forEach((m, i) => { const a = t + i * .11; K.lead(a, m, .09, .05); K.noise(a, .02, .08, "highpass", 5000); }); const h = t + .36; [0, .07].forEach((d, i) => { K.sweep(h + d, .3, .13 - i * .05, "sawtooth", 3200, 160, .4); K.sweep(h + d, .3, .1, "square", 2100, 110, .2); }); K.sweep(h, .25, .5, "sine", 190, 45); K.noise(h, .22, .2, "bandpass", 6500, 900, .4, 1.5); } },   // 레이저 발사
    starGo: { len: 0.7, vol: 0.8, f(K, t) { [[420, 900], [560, 1200], [760, 2300]].forEach(([a, b], i) => { K.sweep(t + i * .12, i === 2 ? .3 : .09, .3, "sine", a, b, .3); K.sweep(t + i * .12, .05, .1, "triangle", a * 2, b * 2); }); K.noise(t + .26, .3, .1, "bandpass", 900, 6000, .3, 1.5, .05); } },   // 뿅뿅뿅 · (12/18 사용자 '지금도 커') −9dB(2.2 → 0.8): 시작 음악보다 5dB 크게 남아 있었음
  };
  function play(x, name, vol) {
    const s = S[name], K = kit(x, (vol == null ? .8 : vol) * s.vol); const w = /In$/.test(name) ? .5 : 0; s.f(K, x.currentTime + .03 + w); let off = false;   // (12/18 사용자) 게임에 들어갈 때 음악은 0.5초 뒤에 시작
   
    const drop = () => { try { K.end(); } catch (e) {} }; G.setTimeout(drop, (s.len + w + 1.5) * 1000);
    return { ms: Math.round((s.len + w + (Number(x.outputLatency) || 0)) * 1000), stop() { if (off) return; off = true; try { const t = x.currentTime; K.out.gain.cancelScheduledValues(t); K.out.gain.setTargetAtTime(0, t, .015); K.srcs.forEach((o) => { try { o.stop(t + .12); } catch (e) {} }); } catch (e) {} } };
  }
  G.GameSnd = { play, S };
})(typeof window !== "undefined" ? window : this);
