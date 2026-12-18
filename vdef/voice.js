/* 보컬 드래곤 — 소리 분석(순수 계산, 화면·게임과 분리). 녹음·저장·전송 없음
   createTracker: PCM 조각 → 20ms마다 { t, dt, rms, lv, midi|null, conf, clip }. 음정은 연습 천재의 yin·octFix를 host로 받아 그대로 씀
   vibrato: 음높이 시계열 → 속도·폭·규칙성·중심   timbre: 한 구간의 음색 특징(CPP·HNR·기울기·H1-H2) — '기준음색 유지도(추정)'에만 쓰고 건강·성대 상태를 뜻하지 않음 */
(function (G) {
  "use strict";
  const VD = G.VDef = G.VDef || {};
  const cl = (x, a, b) => Math.max(a, Math.min(b, x)), mean = (a) => a.reduce((s, x) => s + x, 0) / (a.length || 1);
  const med = (a) => { if (!a.length) return null; const v = a.slice().sort((x, y) => x - y), n = v.length >> 1; return v.length % 2 ? v[n] : (v[n - 1] + v[n]) / 2; };
  const cv = (a) => { const m = mean(a); return m ? Math.sqrt(mean(a.map((x) => (x - m) ** 2))) / Math.abs(m) : 1; };
  VD.math = { cl, mean, med, cv };
  /* (12/14 사용자 '멈추면 지체 없이 바로 발사') 소리가 '뚝 끊겼는지': 방금까지 크기의 1/5 아래로 떨어지면 조용함. (코덱스) 음이 또렷이 이어지면 1/10 아래로 더 엄격하게 — 여리게 이어 부르는 소리를 끊지 않게.
     방 울림 꼬리에 음이 잠깐 남아도 멈춘 것으로 봄.
     음만 잠깐 놓친 때(크기는 그대로)는 조용함이 아님 → 노래 중 잘못 쏘지 않음 */
  VD.stopSense = function (T) { let pk = 0, sh = 0, on = false; return { reset() { pk = sh = 0; on = false; }, step(f) {
    pk = Math.max(f.lv, pk * Math.exp(-f.dt / T.peakFade)); let q = f.lv < pk * (f.midi == null ? T.drop : T.drop / 2);
    if (f.now != null) { sh = Math.max(f.now, sh * Math.exp(-f.dt / T.nowFade)); on = f.now < sh * (on ? T.nowBack : T.nowDrop); q = q || on; }   /* (12/18 사용자 '멈추면 바로 발사') 가장 최근 0.03초의 낮은 소리가 방금 내던 크기에서 뚝 떨어지면 멈춘 것. 뒤에 남은 방 울림은 목소리로 보지 않음 */
    return q; } }; };

  /* (12/18 사용자 녹음 '짧은 아 인식이 잘 안돼') 적룡 전용 귀. 실제 “아!”는 0.16~0.2초인데 또렷한 음정은 그중 0.04~0.1초만 잡혀 ‘너무 짧은 소리’로 버려졌음(15번 중 0번 셈).
     softPitch: 한 장면의 음높이를 너그럽게(conf) 읽음. 단단한 소리에 섞이는 한 옥타브 아래 성분에 속지 않게, 가장 잘 맞는 주기와 비슷하게(near) 맞는 것 중 가장 짧은 주기를 고름
     shortEar: 음이 잡힌 장면을 증거로 삼고, 소리의 시작(on)·이어짐(hold)은 크기로 봄 */
  function softPitch(buf, sr, E) {
    const k = Math.max(1, Math.round(sr / 12000)), n = Math.floor(buf.length / k), r = sr / k, x = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let q = 0; q < k; q++) s += buf[i * k + q]; x[i] = s / k; }
    const half = n >> 1, L1 = Math.min(half - 1, Math.floor(r / E.hz[0])), L0 = Math.max(2, Math.floor(r / E.hz[1])), cm = new Float32Array(L1 + 2).fill(1); let run = 0, best = 1;
    for (let t = 1; t <= L1; t++) { let s = 0; for (let i = 0; i < half; i++) { const d = x[i] - x[i + t]; s += d * d; } run += s; cm[t] = run > 0 ? s * t / run : 1; if (t >= L0 && cm[t] < best) best = cm[t]; }
    if (best > 1 - E.conf) return null; const lim = Math.min(1 - E.conf, best + E.near);
    for (let t = L0; t < L1; t++) if (cm[t] <= lim && cm[t] <= cm[t - 1] && cm[t] <= cm[t + 1]) { const a = cm[t - 1], b = cm[t + 1], d = a + b - 2 * cm[t]; let up = 1; for (let q = Math.max(L0, Math.floor(t * .47)); q <= Math.ceil(t * .53); q++) up = Math.min(up, cm[q]); return { m: 69 + 12 * Math.log2(r / (t + (d ? cl((a - b) / (2 * d), -1, 1) : 0)) / 440), up }; }   // up = 반 주기(한 옥타브 위)로도 얼마나 맞나(0에 가까울수록 맞음). 정말 낮은 소리는 1 근처
    return null;
  }
  function shortEar(E) {
    let pk = 0, t0 = null, hit = -9;
    return { reset() { pk = 0; t0 = null; hit = -9; }, step(f, note) {
      pk = Math.max(f.lv, pk * Math.exp(-f.dt / E.fade)); const loud = f.lv >= 1 && f.lv >= pk * E.hold; if (loud) { if (t0 == null) t0 = f.t - f.dt; } else t0 = null;
      f.hold = loud; f.on = t0 == null ? f.t - f.dt : Math.max(t0, f.t - E.back);
      const low = f.soft != null && Math.abs(f.soft + 12 - note) <= E.sub && (f.t - hit <= E.subKeep || f.softUp < E.subUp); f.ear = low ? f.soft + 12 : f.soft; if (low || (f.soft != null && Math.abs(f.soft - note) <= E.sub)) hit = f.t; return f; } };   // 방금까지 제 높이로 내다가 딱 한 옥타브 아래로 읽히면 섞인 낮은 성분으로 봄. 처음부터 한 옥타브 낮게 부르면 그대로 낮은 음(코덱스)
  }

  function createTracker({ sr, yin, oct, gate, cfg, learn, hush, floor0, soft, room0 }) {
    const A = cfg.tune.analysis, win = sr > 30000 ? 2048 : 1024, hop = Math.round(sr * A.hopMs / 1000), size = Math.ceil(sr * 1.2), ring = new Float32Array(size), buf = new Float32Array(win);
    const M2 = Math.round(sr * A.nowMs / 1000), LP = 1 - Math.exp(-2 * Math.PI * 900 / sr); const room = room0 && room0.sr === sr ? room0 : roomTone(sr); let still = 0, n = 0, next = win, open = false, noise = [], floor = floor0 || 0, dropped = 0;
    const [lo, hi] = cfg.analysis.pitchRangeHz, conf = cfg.analysis.confidenceThresholdProposal;
    function frame(end) {
      let s = 0, clip = 0; for (let i = 0; i < win; i++) { const x = ring[(end - win + i) % size]; buf[i] = x; s += x * x; if (x > .985 || x < -.985) clip++; }
      const rms = Math.sqrt(s / win), g = Math.max(gate ? gate() : 0, floor, A.minGate); open = rms > g * (open ? A.gateOff : 1);   // 켜짐·꺼짐 기준을 달리해 깜빡임 방지
      let midi = null, c = 0; if (open) { const y = yin(buf, sr, 1 - conf); if (y && y.clarity >= conf && y.freq >= lo && y.freq <= hi) { midi = 69 + 12 * Math.log2(y.freq / cfg.referenceA4Hz); c = y.clarity; } }
      const sp = soft && open ? softPitch(buf, sr, cfg.tune.red.ear) : null;
      let y1 = 0, y2 = 0, e2 = 0; for (let i = Math.max(0, win - M2 - hop); i < win; i++) { y1 += (buf[i] - y1) * LP; y2 += (y1 - y2) * LP; if (i >= win - M2) e2 += y2 * y2; }   // 낮은 소리만(게임 효과음의 높은 소리는 거름)
      const t = end / sr; midi = oct ? oct(midi, t * 1000) : midi;
      if (midi == null && rms < .06 && (!learn || learn())) { noise.push(rms); if (noise.length >= 40) { noise.sort((a, b) => a - b); const w = Math.min(noise[10] * 3, .04); floor = floor ? cl(w, floor * .75, floor * 1.25) : w; noise = []; } }   // 조용한 순간에 맞춘 소음 기준
      return { t, dt: hop / sr, rms, lv: rms / g, now: Math.sqrt(e2 / M2), midi, soft: sp && sp.m, softUp: sp ? sp.up : 1, conf: c, clip: clip / win };
    }
    function slice(t0, t1) { const a = Math.max(Math.round(t0 * sr), n - size + 1, 0), b = Math.min(Math.round(t1 * sr), n); if (b <= a) return new Float32Array(0); const o = new Float32Array(b - a); for (let i = a; i < b; i++) o[i - a] = ring[i % size]; return o; }
    return {
      push(x) { const out = []; for (let i = 0; i < x.length; i++) ring[(n + i) % size] = x[i]; n += x.length;
        const max = sr * A.lagMs / 1000; if (n - next > max) { const k = Math.ceil((n - next - max) / hop); next += k * hop; dropped += k; }   // 화면이 잠깐 멈췄으면 밀린 만큼 건너뜀(수는 세어 둠)
        while (next <= n) { const f = frame(next); out.push(f); still = f.rms < f.rms / f.lv && !open ? still + 1 : 0; if (soft && still * hop >= ROOM.n + hop * 5) { still = 5;
          /* (코덱스) 소리가 재생 중일 땐 안 익힘. 노래 중에는 사람 음높이가 전혀 안 들릴 때만(작게 부르는 목소리를 방 소리로 익히지 않게) */
          const still1 = !learn || learn(), y = still1 || !hush || !hush(f.t) ? null : yin(buf, sr, .45); if (still1 || (hush && hush(f.t) && !(y && y.clarity >= .55))) room.hear(slice(next / sr - ROOM.n / sr, next / sr)); } next += hop; } return out; },
      room: () => room.get(), roomKeep: room, slice,
      get time() { return n / sr; }, get dropped() { return dropped; }, get floor() { return floor; }, sr
    };
  }

  /* 비브라토: s = [{ t, c(기준음과의 센트) | null }] 최근 창. 극점 하나가 아니라 한 주기 평균을 중심으로 봄. 큰 평활 필터는 안 씀 */
  function vibrato(s, o) {
    const v = s.filter((p) => p.c != null), span = s.length > 1 ? s[s.length - 1].t - s[0].t : 0, r = { ok: false, center: v.length ? med(v.map((p) => p.c)) : null, rate: null, amp: null, cycles: 0, gap: s.length ? 1 - v.length / s.length : 1, spread: null };
    if (v.length < 10 || r.gap > o.maxGapRatio) return r;
    const a = v.map((p) => p.c), sorted = a.slice().sort((x, y) => x - y); r.spread = (sorted[Math.floor(a.length * .95)] - sorted[Math.floor(a.length * .05)]) / 2;
    const dt = span / (s.length - 1), x = s.map((p) => p.c); for (let i = 0; i < x.length; i++) if (x[i] == null) { let j = i; while (j < x.length && x[j] == null) j++; const l = i ? x[i - 1] : x[j], h = j < x.length ? x[j] : l; for (let k = i; k < j; k++) x[k] = l + (h - l) * (k - i + 1) / (j - i + 1); }
    const n = x.length, mt = (n - 1) / 2, mx = mean(x); let num = 0, den = 0; for (let i = 0; i < n; i++) { num += (i - mt) * (x[i] - mx); den += (i - mt) ** 2; } const sl = num / den, d = x.map((q, i) => q - mx - sl * (i - mt));
    let best = 0, lag = 0; const e0 = d.reduce((q, y) => q + y * y, 0) / n, L0 = Math.max(2, Math.floor(1 / o.detectHz[1] / dt)), L1 = Math.min(n - 4, Math.ceil(1 / o.detectHz[0] / dt)), ac = [];
    for (let k = L0 - 1; k <= L1 + 1; k++) { let q = 0; for (let i = 0; i + k < n; i++) q += d[i] * d[i + k]; ac[k] = q / (n - k) / (e0 || 1); }
    for (let k = L0; k <= L1; k++) if (ac[k] > ac[k - 1] && ac[k] >= ac[k + 1] && ac[k] > best * 1.08 && ac[k] > .3) { best = ac[k]; lag = k; }   // 첫 주기를 우선(두 배 주기로 속지 않게)
    if (!lag) return r;
    const h = Math.max(1, Math.round(lag / 2)), y = x.map((q, i) => { const a0 = Math.max(0, i - h), b0 = Math.min(n - 1, i + h); if (i - h < 0 || i + h > n - 1) return d[i]; let z = 0; for (let k = a0; k <= b0; k++) z += x[k]; return q - z / (b0 - a0 + 1); });
    const up = []; let arm = false; const th = Math.max(3, r.spread * .25); for (let i = 1; i < n; i++) { if (y[i] < -th) arm = true; if (arm && y[i - 1] < 0 && y[i] >= 0) { up.push(i - 1 + y[i - 1] / (y[i - 1] - y[i])); arm = false; } }
    if (up.length < 3) return Object.assign(r, { rate: 1 / (lag * dt), cycles: Math.max(0, up.length - 1) });
    const T = [], P = [], C = []; for (let i = 1; i < up.length; i++) { T.push((up[i] - up[i - 1]) * dt); const a0 = Math.ceil(up[i - 1]), b0 = Math.floor(up[i]); let hi = -1e9, lo = 1e9, z = 0; for (let k = a0; k <= b0; k++) { hi = Math.max(hi, x[k]); lo = Math.min(lo, x[k]); z += x[k]; } P.push((hi - lo) / 2); C.push(z / (b0 - a0 + 1)); }
    return Object.assign(r, { ok: true, rate: 1 / mean(T), amp: mean(P), cycles: T.length + Math.max(0, (n - 1 - up[up.length - 1]) * dt / mean(T)) * .99, center: med(C), periodCv: cv(T), ampCv: cv(P) });
  }
  function vibScore(m, D, V) {   // 규칙성 35 + 중심음 30 + 진폭 안정 20 + 속도 적절 15. 빠를수록 높아지지 않음
    if (!m.ok) return null; const z = V.scoreProposal, w = V.weights, p = (x) => cl(x, 0, 1) * 100, q = { regularity: p(1 - m.periodCv / z.regularityCvZeroScore), center: p(1 - Math.abs(m.center) / (D.blueCenterToleranceCents * z.centerScoreZeroAtToleranceMultiple)), amplitude: p(1 - m.ampCv / z.amplitudeCvZeroScore), rate: m.rate >= D.blueRateHz[0] && m.rate <= D.blueRateHz[1] ? z.rateScoreInsideRange : z.rateScoreOutsideRange };
    q.total = (q.regularity * w.regularity + q.center * w.center + q.amplitude * w.amplitudeStability + q.rate * w.rate) / 100; return q;
  }

  /* ── 음색 특징 ── */
  function fft(re, im) { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
    for (let l = 2; l <= n; l <<= 1) { const g = -2 * Math.PI / l, wr = Math.cos(g), wi = Math.sin(g); for (let i = 0; i < n; i += l) { let cr = 1, ci = 0; for (let k = 0; k < l / 2; k++) { const a = i + k, b = a + l / 2, xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr; re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } } }
  /* (12/18 사용자 '적룡 단단함을 방 울림과 분리') 방 소리(룸톤): 목소리가 없는 순간의 소리를 주파수별로 익혀, 단단함을 잴 때 그만큼 뺌. 가장 조용한 절반만 써서 울림 꼬리·안내음이 섞이지 않게 */
  const ROOM = VD.ROOM = { keep: .05, snr: 1.6, n: 4096, most: 16, least: 3, over: 1.05 };   // over = 방 소리를 너무 많이 뺀 자리(1을 넘음)는 버림
  function roomTone(sr) {
    const N = ROOM.n, L = []; let made = null;
    return { sr, hear(x) { if (x.length < N) return; const re = new Float64Array(N), im = new Float64Array(N); let w2 = 0, e = 0; for (let i = 0; i < N; i++) { const w = .5 - .5 * Math.cos(2 * Math.PI * i / (N - 1)); re[i] = x[i] * w; w2 += w * w; e += x[i] * x[i]; } fft(re, im); const p = new Float64Array(N / 2); for (let i = 0; i < N / 2; i++) p[i] = (re[i] * re[i] + im[i] * im[i]) / w2; L.push({ e, p }); if (L.length > ROOM.most) L.shift(); made = null; },
      get() { if (made || L.length < ROOM.least) return made; const a = L.slice().sort((p, q) => p.e - q.e).slice(0, Math.max(ROOM.least, L.length >> 1)), raw = new Float64Array(N / 2), psd = new Float64Array(N / 2); a.forEach((s) => { for (let i = 0; i < N / 2; i++) raw[i] += s.p[i] / a.length; });
        for (let i = 0; i < N / 2; i++) { let s = 0, c = 0; for (let k = Math.max(0, i - 1); k <= Math.min(N / 2 - 1, i + 1); k++) { s += raw[k]; c++; } psd[i] = s / c; }
        const gain = (f, lo, hi) => { const h = (hi, fc) => { const A = 2 * Math.PI * fc / sr, c = Math.cos(A), al = Math.sin(A) / 1.414, w = 2 * Math.PI * f / sr, b0 = hi ? (1 + c) / 2 : (1 - c) / 2, b1 = hi ? -(1 + c) : 1 - c, m = (a, b, d) => (a + b * Math.cos(w) + d * Math.cos(2 * w)) ** 2 + (b * Math.sin(w) + d * Math.sin(2 * w)) ** 2; return m(b0, b1, b0) / m(1 + al, -2 * c, 1 - al); }; return (h(1, lo) * h(0, hi)) ** 2; }, kept = {};
        return made = { psd, df: sr / N, lags(n, lo, hi) { let lag = kept[lo]; if (lag && lag.length >= n) return lag; const re = new Float64Array(N), im = new Float64Array(N); for (let i = 1; i < N / 2; i++) { const f = i * sr / N; if (f > 150 && f < 9000) re[i] = re[N - i] = psd[i] * gain(f, lo, hi) / N; } fft(re, im); return kept[lo] = re; } }; } };   // 자기상관을 FFT 한 번으로(폰 부담)
  }
  function timbre(x, sr, f0, room) {   // 짧으면 null. 소리 크기에는 영향받지 않게 상대값만
    if (!f0 || x.length < sr * .085) return null;
    const N = 8192, re = new Float64Array(N), im = new Float64Array(N), n = Math.min(x.length, N), o = (x.length - n) >> 1; let e = 0; for (let i = 0; i < n; i++) { const y = x[o + i]; e += y * y; re[i] = y * (.5 - .5 * Math.cos(2 * Math.PI * i / (n - 1))); } if (e / n < 1e-9) return null;
    fft(re, im); const df = sr / N, H = N / 2, pw = new Float64Array(H); for (let i = 0; i < H; i++) pw[i] = re[i] * re[i] + im[i] * im[i];
    if (room) { let w2 = 0; for (let i = 0; i < n; i++) w2 += (.5 - .5 * Math.cos(2 * Math.PI * i / (n - 1))) ** 2; for (let i = 0; i < H; i++) pw[i] = Math.max(pw[i] - room.psd[Math.min(room.psd.length - 1, Math.round(i * df / room.df))] * w2, pw[i] * ROOM.keep); }   // 방 소리만큼 뺌
    const band = (a, b) => { let s = 0; for (let i = Math.max(1, Math.floor(a / df)); i < Math.min(H, b / df); i++) s += pw[i]; return s; }, db = (v) => 10 * Math.log10(v + 1e-20), pk = (f) => { let m = 0; for (let i = Math.floor((f - f0 * .2) / df); i <= (f + f0 * .2) / df; i++) m = Math.max(m, pw[i] || 0); return m; };
    const tilt = db(band(60, 1000)) - db(band(1000, 5000)), h1h2 = db(pk(f0)) - db(pk(f0 * 2));
    const L = Math.round(sr / f0); let bestR = 0; for (let l = Math.floor(L * .95); l <= Math.ceil(L * 1.05); l++) { let s = 0, p = 0, r = 0; for (let i = 0; i + l < x.length; i++) { s += x[i] * x[i + l]; p += x[i] * x[i]; r += x[i + l] * x[i + l]; } bestR = Math.max(bestR, s / Math.sqrt(p * r || 1)); }
    const R = cl(bestR, .001, .9995); return { hnr: 10 * Math.log10(R / (1 - R)), tilt, h1h2, ...bandHnr(x, sr, f0, room) };
  }
  /* (12/14 사용자 '공기 새는 톤이 아니라 단단한 톤인지 면밀하게') 높은 띠(900~3500Hz — 숨소리가 드러나는 곳)만 남겨 한 주기 뒤와 얼마나 같은지(dB). 방의 낮은 웅웅거림에 안 흔들림 */
  function bandHnr(x, sr, f0, room) {
    let y; const n = x.length, L = sr / f0, w = Math.round(Math.max(L * 1.5, sr * .012));
    let nz = null; const bq = (hi, fc) => { const a = 2 * Math.PI * fc / sr, c = Math.cos(a), al = Math.sin(a) / 1.414, a0 = 1 + al, b0 = hi ? (1 + c) / 2 : (1 - c) / 2, b1 = hi ? -(1 + c) : 1 - c; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < n; i++) { const v = y[i], u = (b0 * (v + x2) + b1 * x1 + 2 * c * y1 - (1 - al) * y2) / a0; x2 = x1; x1 = v; y2 = y1; y1 = u; y[i] = u; } };
    const r = () => { const out = []; for (let s = Math.round(sr * .005); s + w + L * 1.06 < n; s += Math.round(sr * .02)) { let best = -1; for (let l = Math.floor(L * .94); l <= L * 1.06; l++) { let a = 0, p = 0, q = 0; for (let i = s; i < s + w; i++) { a += y[i] * y[i + l]; p += y[i] * y[i]; q += y[i + l] * y[i + l]; } if (nz) { const k = w * nz[0]; if (p < k * ROOM.snr || q < k * ROOM.snr) continue; a -= w * nz[l]; p -= k; q -= k; } const v = a / Math.sqrt(p * q || 1); if (v <= ROOM.over) best = Math.max(best, v); } if (best >= 0) out.push(best); } if (!out.length) return null; const z = cl(med(out), .001, .999); return 10 * Math.log10(z / (1 - z)); };
    const cut = (lo, hi) => { y = Float64Array.from(x); nz = room ? room.lags(Math.ceil(L * 1.06) + 1, lo, hi) : null; bq(1, lo); bq(1, lo); bq(0, hi); bq(0, hi); return r(); }; return { band: cut(900, 3500), hi: cut(2000, 5000) };   // (코덱스) 전체도 짧은 구간마다 음높이를 따라가며 재서 비브라토를 새는 소리로 오해하지 않게
  }
  /* 단단함 0~1(추정) = 2~5kHz 띠가 한 주기 뒤와 얼마나 같은지. 못 재면 null(벌점 없음)
     (12/18 사용자 '방 울림과 분리') 전에 주로 보던 배음 또렷함(CPP)은 룸톤만으로 크게 떨어져 같은 소리도 공기 샌 소리로 보였음. 이 띠는 방 소리를 빼고 잴 수 있고 숨 섞인 소리도 더 잘 가름 */
  const firmness = (f, T) => !f || !Number.isFinite(f.hi) ? null : cl((f.hi - T.firmHi[0]) / (T.firmHi[1] - T.firmHi[0]), 0, 1);
  /* 자기 소리와 견줄 때 쓰는 값: 위가 100에서 막히지 않음(막히면 원래 또렷한 사람은 숨이 많이 섞여도 100이라 못 거름) */
  const firmRaw = (f, T) => !f || !Number.isFinite(f.hi) ? null : Math.max(0, (f.hi - T.firmHi[0]) / (T.firmHi[1] - T.firmHi[0]));
  /* (12/18 사용자 녹음) 단단히 낸 소리에는 한 옥타브 아래 성분이 섞여, 제 음의 주기로만 재면 0점이 나옴(같은 소리를 그 주기로 재면 0.9) → 낮게 나오면 아래 옥타브로도 재서 더 또렷한 쪽을 씀 */
  function solid(feat, a, b, hz, T) { const x = feat && feat(a, b, hz); if (!x) return x || null; const v = firmness(x, T); if (v == null || v >= T.ear.sure) return x; const y = feat(a, b, hz / 2), u = firmness(y, T); return u != null && u > v ? Object.assign({}, x, { band: y.band, hi: y.hi }) : x; }
  const FEATS = ["hi", "band", "tilt", "h1h2"];
  function reference(list, T) {   // 특징 여러 개의 가운데값과 평소 흔들림 폭
    const v = list.filter(Boolean); if (v.length < T.minReliable) return null; const r = { n: v.length, mid: {}, spread: {} };
    FEATS.forEach((k) => { const a = v.map((x) => x[k]).filter(Number.isFinite); if (!a.length) { r.mid[k] = null; return; } r.mid[k] = med(a); r.spread[k] = Math.max(T.spreadFloor[k], 1.48 * med(a.map((x) => Math.abs(x - r.mid[k])))); }); return r;
  }
  function similarity(f, ref, W, cents, tol, T) {   // 0~100. 값이 높다고 좋은 게 아니라 기준과 '같은지'만 봄(양쪽 다 벗어나면 낮아짐)
    if (!f || !ref) return null; const s = (k) => !Number.isFinite(f[k]) || !Number.isFinite(ref.mid[k]) ? null : 1 - cl((Math.abs(f[k] - ref.mid[k]) / ref.spread[k] - 1) / (T.zeroAtSpreads - 1), 0, 1), pitch = cents == null ? 0 : 1 - cl(Math.abs(cents) / (tol * 2), 0, 1);
    const pair = (a, b) => { const v = [s(a), s(b)].filter((x) => x != null); return v.length ? v.reduce((p, q) => p + q, 0) / v.length : null; }, parts = [[pair("tilt", "h1h2"), W.timbreSimilarity], [pair("hi", "band"), W.periodicityConsistency], [pitch, W.pitch]].filter((p) => p[0] != null);   // 방이 시끄러워 못 잰 것은 빼고 나머지로
    return 100 * parts.reduce((a, p) => a + p[0] * p[1], 0) / parts.reduce((a, p) => a + p[1], 0);
  }
  /* 편한 음 재기: 유효 소리의 가운데값. 많이 흔들리거나 짧으면 다시 */
  function calibrate(midis, dt, C) { const t = midis.length * dt; if (t < C.needVoicedSeconds) return { ok: false, why: "short", t }; const m = med(midis), near = midis.filter((x) => Math.abs(x - m) <= C.maxSpreadSemitones); if (near.length < midis.length * .7) return { ok: false, why: "spread", t }; return { ok: true, midi: med(near), note: Math.round(med(near)), t }; }
  const sexOf = (base) => base == null ? null : base >= VD.config.tune.notes.sexAt ? "f" : "m";
  /* 제시음 범위: 편한 음보다 위쪽. 청룡은 위 음(gap)까지 들어가게 */
  function noteRange(base, diff, gap, N) { const [a, b] = N.up[diff], hi = Math.min(base + b, N.cap[sexOf(base)][diff]), lo = Math.min(base + a, hi - N.span - (gap || 0)); return [lo, hi]; }
  /* 웨이브별 제시음: 첫 음은 음역의 아래쪽 절반(몸풀기), 다음부터는 앞 음과 2~7반음 떨어진, 아직 안 나온 음. 청룡은 위 음까지 음역 안(up) */
  function notePlan([lo, hi], n, up, rnd, last) {
    const all = []; for (let m = lo; m <= hi - (up || 0); m++) all.push(m); const pick = (a) => a[Math.floor(rnd() * a.length)], mid = lo + (hi - (up || 0) - lo) / 2, out = [pick(all.filter((m) => m <= mid && m !== last))];
    while (out.length < n) { const p = out[out.length - 1], far = all.filter((m) => Math.abs(m - p) >= 2 && Math.abs(m - p) <= 7), fresh = far.filter((m) => !out.includes(m)); out.push(pick(fresh.length ? fresh : far)); } return out;
  }
  Object.assign(VD, { notePlan, noteRange, sexOf, calibrate, createTracker, softPitch, shortEar, solid, vibrato, vibScore, timbre, firmness, firmRaw, reference, similarity, FEATS });

  /* ── 마이크: AudioWorklet로 PCM을 받아 화면 끊김과 따로 감(안 되면 AnalyserNode로) ── */
  const WK = "registerProcessor('vd-cap',class extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(960);this.n=0}process(i){const x=i[0]&&i[0][0];if(x){for(let k=0;k<x.length;k++){this.b[this.n++]=x[k];if(this.n===960){this.port.postMessage(this.b);this.b=new Float32Array(960);this.n=0}}}return true}})";
  VD.openMic = async function (ctx, onPcm, onEnd, live) {
    if (!G.navigator.mediaDevices || !G.navigator.mediaDevices.getUserMedia) throw Object.assign(new Error("mic"), { name: "insecure" });
    const st = await G.navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });   // 보정이 음정·비브라토를 바꾸지 않게
    const stop = []; let dead = false; const close = () => { if (dead) return; dead = true; stop.forEach((f) => { try { f(); } catch (e) {} }); st.getTracks().forEach((t) => { t.onended = t.onmute = null; t.stop(); }); };
    if (!live()) { close(); return null; }
    try {
      const src = ctx.createMediaStreamSource(st); stop.push(() => src.disconnect()); let kind = "worklet";
      try {
        if (!ctx.audioWorklet || !G.AudioWorkletNode) throw new Error("no worklet");
        if (!ctx.__vdCap) { const u = G.URL.createObjectURL(new G.Blob([WK], { type: "text/javascript" })); try { await ctx.audioWorklet.addModule(u); ctx.__vdCap = true; } finally { G.URL.revokeObjectURL(u); } }
        if (!live()) { close(); return null; }
        const nd = new G.AudioWorkletNode(ctx, "vd-cap", { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1, channelCountMode: "explicit" }), mute = ctx.createGain(); mute.gain.value = 0; nd.port.onmessage = (e) => { if (!dead) onPcm(e.data); }; src.connect(nd); nd.connect(mute); mute.connect(ctx.destination); stop.push(() => { nd.port.onmessage = null; nd.disconnect(); mute.disconnect(); });
      } catch (e) {
        kind = "analyser"; const an = ctx.createAnalyser(); an.fftSize = 8192; src.connect(an); const b = new Float32Array(8192); let last = ctx.currentTime;
        const tm = G.setInterval(() => { const now = ctx.currentTime, k = Math.min(8192, Math.round((now - last) * ctx.sampleRate)); if (k < 256 || dead) return; last = now; an.getFloatTimeDomainData(b); onPcm(b.slice(8192 - k)); }, 20); stop.push(() => { G.clearInterval(tm); an.disconnect(); });
      }
      st.getTracks().forEach((t) => { t.onended = () => { if (!dead) onEnd(); }; t.onmute = () => G.setTimeout(() => { if (!dead && t.muted) onEnd(); }, 400); });   // 통화·블루투스 전환으로 소리가 0만 들어오는 때도 무음 벌점 대신 멈춤
      const tr = st.getAudioTracks()[0]; return { close, kind, sr: ctx.sampleRate, label: tr && tr.label || "", get muted() { return !!(tr && tr.muted); } };
    } catch (e) { close(); throw e; }
  };
})(typeof window !== "undefined" ? window : this);
