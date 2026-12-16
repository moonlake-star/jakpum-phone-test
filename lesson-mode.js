/* 레슨 모드 (사용자 2026-12-16 '이어폰 기본, 윈드서버 분리는 예비로 레슨 모드 만들어줘 · 윈드서버 사용 버튼')
   - 간이·위안용: 부르는 동안 실시간 음정 그래프 → 멈추면 방금 구간을 폰 안에서 2~3초에 자동 보정 → 강사가 음표를 톡 눌러 목표 음을 고쳐 바로 들려줌
   - 기본(🎧 이어폰): MR은 이 앱이 틀고 학생은 이어폰으로 들음 → 마이크엔 목소리만 → 분리 없음. 다시 들을 땐 같은 MR을 그 자리에 맞춰 섞음(싱크 ± 기억)
   - 예비(🔊 스피커 MR): 녹음에 MR이 섞임 → '☁ 윈드 서버로 분리' 버튼 → _시스템/db_backup/레슨모드/ 에 올리면 윈드 서버가 가벼운 엔진으로 나눠 돌려줌(서버 lesson_mode.py)
   - 오늘의 베스트(최고 정확도 자동화)와는 섞지 않음(DECISIONS 2026-12-16). 녹음은 이 기기 메모리에만 — 윈드 서버 버튼을 누른 구간만 올라가고 하루 뒤 서버가 지움
   - 겉모습은 임시안: 시각 디자인은 코덱스 안이 오면 그대로 바꿈(CLAUDE.md 2026-12-16)
   host = { upload(folder, name, blob), writeJSON(folder, name, obj), readJSON(id), readBlob(id), lmFolder() → 레슨모드 폴더 id, toast(msg) } */
(function (G) {
  "use strict";
  const NN = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"], MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10];
  const HOP = 512, WIN = 2048, MAX_TAKE = 180, SEGS = [10, 20, 30, 60];
  const LS = { get: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
  const m2n = (m) => NN[((Math.round(m) % 12) + 12) % 12] + (Math.floor(Math.round(m) / 12) - 1);
  const f2m = (f) => 69 + 12 * Math.log2(f / 440);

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
      if (cur) { const ref = cur.ms.slice(-6).sort((a, b) => a - b)[Math.min(2, cur.ms.slice(-6).length - 1)];
        if (Math.abs(m - ref) > 0.75) { let k = 0; while (k < 3 && sm[i + k] != null && Math.abs(sm[i + k] - ref) > 0.75) k++; if (k >= 3) close(); } }
      if (!cur) cur = { a: i, b: i, ms: [] };
      cur.b = i + 1; cur.ms.push(m);
    }
    close();
    const sc = key && key.t != null ? (key.minor ? MIN : MAJ).map(x => (x + key.t) % 12) : null;
    return out.map((n) => { const s = n.ms.slice(Math.floor(n.ms.length * 0.2), Math.ceil(n.ms.length * 0.8)).sort((a, b) => a - b), c = s[s.length >> 1];
      let tg = Math.round(c);
      if (sc) { let best = null; for (let d = -2; d <= 2; d++) { const q = Math.round(c) + d; if (sc.includes(((q % 12) + 12) % 12) && (best == null || Math.abs(q - c) < Math.abs(best - c))) best = q; } if (best != null) tg = best; }
      const dev = c - tg, unsure = Math.abs(dev) > 0.35;   // 35센트 넘게 벗어나면(조 밖 음 포함) 기계가 정하지 않음
      return { a: n.a, b: n.b, c, auto: tg, tg: unsure ? null : tg, unsure, keep: unsure }; });
  }

  // ── 화면 ──
  const CSS = `#lmBox{position:fixed;inset:0;z-index:9000;background:#0f1318;color:#e8ecf2;display:flex;flex-direction:column;font:15px/1.4 system-ui,-apple-system,"Apple SD Gothic Neo",sans-serif}
#lmBox button,#lmBox select{font:inherit;color:inherit;border:0;border-radius:10px;background:#232a34;padding:8px 12px}
#lmBox .lmTop{display:flex;gap:8px;align-items:center;padding:10px 12px calc(6px) ;padding-top:calc(10px + env(safe-area-inset-top,0px));flex-wrap:wrap}
#lmBox .lmTop b{font-size:17px;margin-right:auto}
#lmBox .lmRow{display:flex;gap:6px;align-items:center;padding:4px 12px;flex-wrap:wrap}
#lmBox .lmMode button.on{background:#38bdf8;color:#05121c;font-weight:800}
#lmBox canvas{flex:1;min-height:200px;width:100%;touch-action:manipulation}
#lmBox .lmBot{display:flex;gap:8px;align-items:center;padding:8px 12px calc(10px + env(safe-area-inset-bottom,0px));flex-wrap:wrap}
#lmBox .lmRec{flex:1;font-size:18px;font-weight:800;padding:14px;background:#ef4444;color:#fff}
#lmBox .lmRec.stop{background:#e8ecf2;color:#0f1318}
#lmBox .lmAB button.on{background:#ffaa00;color:#1a1000;font-weight:800}
#lmBox .lmAB button.on.pre{background:#38bdf8;color:#05121c}
#lmBox .lmMsg{padding:2px 12px;color:#9aa4b2;font-size:13px;min-height:18px}
#lmBox .lmPop{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(120px + env(safe-area-inset-bottom,0px));background:#1b2129;border:1px solid #38414e;border-radius:14px;padding:10px;display:flex;gap:6px;flex-wrap:wrap;justify-content:center;box-shadow:0 8px 30px #0008;max-width:94vw}
#lmBox .lmPop b{width:100%;text-align:center;font-size:14px}
#lmBox .lmWs{background:#7c3aed;color:#fff;font-weight:700}
#lmBox input[type=range]{width:90px}`;

  function open(host) {
    host = host || {};
    if (document.getElementById("lmBox")) return;
    if (!document.getElementById("lmCss")) { const s = document.createElement("style"); s.id = "lmCss"; s.textContent = CSS; document.head.appendChild(s); }
    const box = document.createElement("div"); box.id = "lmBox";
    box.innerHTML = `<div class="lmTop"><b>🎙 레슨 모드</b><button data-a="mr">🎵 MR 고르기</button><select data-a="key" aria-label="조"></select><button data-a="x" aria-label="닫기">✕</button></div>
<div class="lmRow"><span class="lmMode" role="group" aria-label="녹음 방식"><button data-m="ear">🎧 이어폰(기본)</button> <button data-m="spk">🔊 스피커 MR</button></span><select data-a="dev" aria-label="마이크"><option value="">기본 마이크</option></select></div>
<div class="lmMsg"></div><canvas></canvas><div class="lmMsg lmInfo"></div>
<div class="lmBot"><button class="lmRec" data-a="rec">● 녹음 시작</button>
<span class="lmAB" role="group" aria-label="듣기" hidden><button data-ab="o" class="pre">🎤 보정 전</button><button data-ab="p">✨ 보정 후</button></span>
<button data-a="play" hidden>▶ 듣기</button><select data-a="seg" hidden aria-label="구간"></select>
<button data-a="ws" class="lmWs" hidden>☁ 윈드 서버로 분리</button>
<span data-a="mix" hidden>MR <input type="range" min="0" max="100" data-a="mrv" aria-label="MR 음량"> 싱크 <button data-a="sm">−</button><span data-a="sv"></span><button data-a="sp">+</button></span></div>
<input type="file" accept="audio/*" hidden>`;
    document.body.appendChild(box);
    const q = (s) => box.querySelector(s), cv = q("canvas"), g = cv.getContext("2d"), msg = q(".lmMsg"), info = q(".lmInfo"), file = q("input[type=file]");
    const say = (t) => { msg.textContent = t || ""; };
    const S = { mode: LS.get("lm_mode", "ear"), key: LS.get("lm_key", null), sync: LS.get("lm_sync", 0), mrv: LS.get("lm_mrv", 70), seg: LS.get("lm_seg", 20),
      ac: null, stream: null, node: null, mr: null, mrName: "", mrSrc: null, rec: false, pcm: [], n: 0, fr: [], t0ctx: 0, mrOff: 0, mrAt0: 0, view: null, ab: "p", play: null, pend: null, ring: new Float32Array(WIN), rp: 0, hopAcc: 0 };
    // 조 고르기
    const ks = q("[data-a=key]"); ks.innerHTML = `<option value="">조: 자동(가까운 반음)</option>` + NN.map((n, i) => `<option value="${i}">${n} 장조</option>`).join("") + NN.map((n, i) => `<option value="m${i}">${n} 단조</option>`).join("");
    ks.value = S.key == null ? "" : (S.key.minor ? "m" : "") + S.key.t;
    ks.onchange = () => { const v = ks.value; S.key = v === "" ? null : { t: +v.replace("m", ""), minor: v[0] === "m" }; LS.set("lm_key", S.key); if (S.view) { S.view.notes = notesOf(S.view.fr, S.key); rerender(); } draw(); };
    const modeBtns = box.querySelectorAll(".lmMode button");
    const setMode = (m) => { S.mode = m; LS.set("lm_mode", m); modeBtns.forEach(b => b.classList.toggle("on", b.dataset.m === m));
      say(m === "ear" ? "학생은 이어폰으로 MR을 들어요 · 마이크엔 목소리만 → 멈추면 바로 보정" : "스피커로 MR을 틀고 녹음 · 멈춘 뒤 '☁ 윈드 서버로 분리'를 누르면 목소리만 뽑아 와요(윈드 서버가 켜져 있어야 함)"); paintBot(); };
    modeBtns.forEach(b => b.onclick = () => { if (!S.rec) setMode(b.dataset.m); });
    // MR
    q("[data-a=mr]").onclick = () => file.click();
    file.onchange = async () => { const f = file.files[0]; if (!f) return; try { await ensureAc(); say("MR 읽는 중…"); S.mr = await S.ac.decodeAudioData(await f.arrayBuffer()); S.mrName = f.name; q("[data-a=mr]").textContent = "🎵 " + f.name.slice(0, 18); say("MR 준비됨 · 녹음을 누르면 처음부터 같이 재생돼요"); } catch (e) { say("이 MR 파일을 못 읽었어요"); } };
    // 마이크 목록
    const dev = q("[data-a=dev]"); dev.value = LS.get("lm_dev", "");
    const listDevs = async () => { try { const ds = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === "audioinput"); const cur = LS.get("lm_dev", ""); dev.innerHTML = `<option value="">기본 마이크</option>` + ds.map((d, i) => `<option value="${d.deviceId}">${(d.label || "마이크 " + (i + 1)).slice(0, 30)}</option>`).join(""); dev.value = ds.some(d => d.deviceId === cur) ? cur : ""; } catch {} };
    dev.onchange = () => LS.set("lm_dev", dev.value);
    listDevs();
    async function ensureAc() { if (!S.ac) S.ac = new (G.AudioContext || G.webkitAudioContext)({ latencyHint: "interactive" }); if (S.ac.state !== "running") try { await S.ac.resume(); } catch {} return S.ac; }

    // ── 녹음 ──
    async function start() {
      stopPlay(); await ensureAc(); const ac = S.ac, sr = ac.sampleRate;
      try { S.stream = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: dev.value ? { exact: dev.value } : undefined, echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: { ideal: 1 } } }); }
      catch (e) { say("마이크를 쓸 수 없어요 — 브라우저 주소창의 마이크 허용을 켜 주세요"); return; }
      listDevs();
      const tr = S.stream.getAudioTracks()[0], st = tr.getSettings ? tr.getSettings() : {};
      info.textContent = `${tr.label || "마이크"} · 자동 음량 ${st.autoGainControl === false ? "끔" : st.autoGainControl ? "켜짐(정확도↓)" : "확인 불가"} · 잡음 제거 ${st.noiseSuppression === false ? "끔" : st.noiseSuppression ? "켜짐" : "확인 불가"}`;
      tr.onended = () => { if (S.rec) { stop(); say("마이크 연결이 끊겼어요 — 여기까지만 남았어요"); } };
      const src = ac.createMediaStreamSource(S.stream), node = ac.createScriptProcessor(1024, 1, 1), mute = ac.createGain(); mute.gain.value = 0;
      S.pcm = []; S.n = 0; S.fr = []; S.rp = 0; S.hopAcc = 0; S.ring.fill(0); S.view = null; S.t0ctx = -1;
      node.onaudioprocess = (e) => { if (!S.rec) return; const x = e.inputBuffer.getChannelData(0); if (S.t0ctx < 0) S.t0ctx = e.playbackTime - x.length / sr;
        if (S.n + x.length > MAX_TAKE * sr) { stop(); say(`${MAX_TAKE / 60}분까지 녹음돼요 — 여기서 멈췄어요`); return; }
        S.pcm.push(new Float32Array(x)); S.n += x.length;
        for (let i = 0; i < x.length; i++) { S.ring[S.rp] = x[i]; S.rp = (S.rp + 1) % WIN; if (++S.hopAcc >= HOP) { S.hopAcc = 0; frame(sr); } } };
      src.connect(node); node.connect(mute); mute.connect(ac.destination); S.node = { src, node, mute };
      S.rec = true; S.mrOff = 0;
      if (S.mr && S.mode === "ear") { const b = ac.createBufferSource(), gn = ac.createGain(); b.buffer = S.mr; gn.gain.value = 1; b.connect(gn); gn.connect(ac.destination); S.mrAt0 = ac.currentTime + 0.05; b.start(S.mrAt0, 0); S.mrSrc = b; }
      else S.mrAt0 = null;
      paintBot(); loop();
    }
    const lin = new Float32Array(WIN);
    function frame(sr) { for (let i = 0; i < WIN; i++) lin[i] = S.ring[(S.rp + i) % WIN]; let e = 0; for (let i = 0; i < WIN; i += 4) e += lin[i] * lin[i]; const rms = Math.sqrt(e / (WIN / 4));
      const r = rms > 0.004 ? yin(lin, sr, 0.15) : null, m = r && r.clarity > 0.75 && r.freq > 70 && r.freq < 1100 ? f2m(r.freq) : null;
      S.fr.push({ t: (S.n - WIN / 2) / sr, m, rms }); }
    function stop() {
      if (!S.rec) return; S.rec = false;
      try { S.node.src.disconnect(); S.node.node.disconnect(); S.node.mute.disconnect(); } catch {}
      try { S.stream.getTracks().forEach(t => t.stop()); } catch {}
      if (S.mrSrc) { try { S.mrSrc.stop(); } catch {} S.mrSrc = null; }
      const sr = S.ac.sampleRate, all = new Float32Array(S.n); let o = 0; for (const c of S.pcm) { all.set(c, o); o += c.length; } S.pcm = [];
      // 녹음 0초 = MR 몇 초 지점인지(이어폰 모드): 마이크 첫 표본 시각 − MR 시작 시각
      S.take = { pcm: all, sr, fr: S.fr, mrOff: S.mrAt0 != null && S.t0ctx >= 0 ? S.t0ctx - S.mrAt0 : null, mode: S.mode, mr: S.mode === "ear" ? S.mr : null };
      if (S.n < sr * 1.5) { say("너무 짧아요 — 조금 더 불러 주세요"); paintBot(); draw(); return; }
      makeView(); paintBot();
    }
    // 멈춘 뒤: 마지막 N초 → 음표 → 보정
    function makeView(voc, mrBuf) {
      const T = S.take, sr = T.sr, segS = Math.min(S.seg, T.pcm.length / sr), a = Math.max(0, T.pcm.length - Math.round(segS * sr));
      let x = T.pcm.subarray(a), fr;
      if (voc) { x = voc; fr = trackOffline(voc, sr); } else fr = T.fr.filter(f => f.t >= a / sr).map(f => ({ ...f, t: f.t - a / sr }));
      const t0 = performance.now(), notes = notesOf(fr, S.key);
      S.view = { x, sr, fr, notes, a, segS, mrBuf: mrBuf || null, sep: !!voc, ms: 0 };
      rerender(); S.view.ms = performance.now() - t0;
      const unsure = notes.filter(n => n.unsure).length;
      say(`방금 ${segS.toFixed(0)}초 · 음표 ${notes.length}개${unsure ? ` · 확신 없는 음 ${unsure}개(노란 ?, 톡 눌러 정하기)` : ""} · 보정 ${(S.view.ms / 1000).toFixed(1)}초`);
      S.ab = "p"; paintBot(); draw();
    }
    function trackOffline(x, sr) { const fr = [], buf = new Float32Array(WIN); for (let i = 0; i + WIN <= x.length; i += HOP) { buf.set(x.subarray(i, i + WIN)); let e = 0; for (let k = 0; k < WIN; k += 4) e += buf[k] * buf[k]; const rms = Math.sqrt(e / (WIN / 4)), r = rms > 0.004 ? yin(buf, sr, 0.15) : null; fr.push({ t: (i + WIN / 2) / sr, m: r && r.clarity > 0.75 && r.freq > 70 && r.freq < 1100 ? f2m(r.freq) : null, rms }); } return fr; }
    function rerender() {
      const V = S.view; if (!V) return; const { x, sr, fr, notes } = V, n = x.length, f0 = new Float32Array(n), rat = new Float32Array(n).fill(1), dt = HOP / sr;
      for (let k = 0; k < fr.length; k++) { const f = fr[k].m == null ? 0 : 440 * 2 ** ((fr[k].m - 69) / 12), i0 = Math.max(0, Math.round((fr[k].t - dt / 2) * sr)), i1 = Math.min(n, Math.round((fr[k].t + dt / 2) * sr)); for (let i = i0; i < i1; i++) f0[i] = f; }
      const R = Math.round(0.03 * sr);
      for (const nt of notes) { if (nt.tg == null) continue; const sh = nt.tg - nt.c; if (Math.abs(sh) < 0.03) continue; const r0 = 2 ** (sh / 12), i0 = Math.max(0, Math.round(fr[nt.a].t * sr - dt / 2 * sr)), i1 = Math.min(n, Math.round(fr[Math.min(fr.length - 1, nt.b - 1)].t * sr + dt / 2 * sr));
        for (let i = i0; i < i1; i++) { const w = Math.min(1, (i - i0) / R, (i1 - i) / R); rat[i] = 2 ** (Math.log2(r0) * Math.max(0, w)); } }
      V.y = pvPsola(x, sr, f0, rat);
    }

    // ── 듣기: 보정 전/후 + MR(같은 자리) ──
    function stopPlay() { if (S.play) { S.play.forEach(s => { try { s.stop(); } catch {} }); S.play = null; } paintBot(); }
    async function play(from) {
      stopPlay(); const V = S.view; if (!V) return; const ac = await ensureAc(), sr = V.sr, T = S.take;
      const vb = ac.createBuffer(1, V.x.length, sr); vb.copyToChannel(S.ab === "p" ? V.y : V.x, 0);
      const at = ac.currentTime + 0.06, off = Math.max(0, from || 0), srcs = [];
      const v = ac.createBufferSource(); v.buffer = vb; v.connect(ac.destination); v.start(at, off); srcs.push(v);
      const mg = ac.createGain(); mg.gain.value = S.mrv / 100; mg.connect(ac.destination);
      if (V.mrBuf) { const m = ac.createBufferSource(); m.buffer = V.mrBuf; m.connect(mg); m.start(at, off); srcs.push(m); }
      else if (T.mr && T.mrOff != null) { const mo = T.mrOff + V.a / sr + off - S.sync / 1000; if (mo >= 0 && mo < T.mr.duration) { const m = ac.createBufferSource(); m.buffer = T.mr; m.connect(mg); m.start(at, mo); srcs.push(m); } }
      S.play = srcs; S.playAt = at - off; v.onended = () => { if (S.play === srcs) { S.play = null; paintBot(); } }; paintBot(); loop();
    }
    function paintBot() {
      const rec = q("[data-a=rec]"), has = !!S.view && !S.rec, T = S.take;
      rec.textContent = S.rec ? "■ 멈추고 보기" : has ? "● 다시 녹음" : "● 녹음 시작"; rec.classList.toggle("stop", S.rec);
      q(".lmAB").hidden = !has; q("[data-a=play]").hidden = !has; q("[data-a=play]").textContent = S.play ? "■ 멈춤" : "▶ 듣기";
      box.querySelectorAll(".lmAB button").forEach(b => b.classList.toggle("on", b.dataset.ab === S.ab));
      const segSel = q("[data-a=seg]"); segSel.hidden = !has || (T && T.pcm.length / T.sr <= 11) || (S.view && S.view.sep);
      q("[data-a=ws]").hidden = !(has && T && T.mode === "spk" && !S.view.sep); q("[data-a=ws]").disabled = !!S.pend;
      const showMix = has && ((S.view && S.view.mrBuf) || (T && T.mr && T.mrOff != null)); q("[data-a=mix]").hidden = !showMix;
      q("[data-a=sv]").textContent = (S.sync >= 0 ? "+" : "") + S.sync + "ms"; q("[data-a=mrv]").value = S.mrv;
      q("[data-a=sm]").hidden = q("[data-a=sp]").hidden = q("[data-a=sv]").hidden = !!(S.view && S.view.mrBuf);
    }
    { const segSel = q("[data-a=seg]"); segSel.innerHTML = SEGS.map(s => `<option value="${s}">최근 ${s}초</option>`).join(""); segSel.value = String(S.seg); segSel.onchange = () => { S.seg = +segSel.value; LS.set("lm_seg", S.seg); makeView(); }; }
    q("[data-a=rec]").onclick = () => S.rec ? stop() : start();
    q("[data-a=play]").onclick = () => S.play ? stopPlay() : play(0);
    box.querySelectorAll(".lmAB button").forEach(b => b.onclick = () => { const was = S.play ? S.ac.currentTime - S.playAt : null; S.ab = b.dataset.ab; if (was != null) play(was); else paintBot(); });
    q("[data-a=mrv]").oninput = (e) => { S.mrv = +e.target.value; LS.set("lm_mrv", S.mrv); };
    const syncBy = (d) => { S.sync = Math.max(-500, Math.min(500, S.sync + d)); LS.set("lm_sync", S.sync); paintBot(); if (S.play) play(S.ac.currentTime - S.playAt); };
    q("[data-a=sm]").onclick = () => syncBy(-20); q("[data-a=sp]").onclick = () => syncBy(20);
    q("[data-a=x]").onclick = close;

    // ── 윈드 서버 분리(예비) ──
    q("[data-a=ws]").onclick = async () => {
      const V = S.view, T = S.take; if (!V || S.pend) return;
      if (!host.lmFolder || !host.upload) { say("이 화면에선 윈드 서버에 보낼 수 없어요(선생님 앱에서 열어 주세요)"); return; }
      const rid = new Date().toISOString().replace(/\D/g, "").slice(2, 14) + Math.random().toString(36).slice(2, 5), t0 = Date.now();
      S.pend = rid; paintBot();
      try {
        say("윈드 서버로 올리는 중…"); const fd = await host.lmFolder();
        await host.upload(fd, `구간_${rid}.wav`, wav16(V.x, V.sr));
        const reqId = await host.writeJSON(fd, `요청_${rid}.json`, { v: 1, status: "queued", at: new Date().toISOString(), sec: +(V.x.length / V.sr).toFixed(1) });
        for (;;) {
          if (!document.getElementById("lmBox") || S.pend !== rid) return;
          await new Promise(r => setTimeout(r, 3000)); const r = await host.readJSON(reqId), el = Math.round((Date.now() - t0) / 1000);
          if (r.status === "done") { say(`윈드 서버 분리 끝(${el}초) · 목소리로 다시 보정 중…`); const ac = await ensureAc();
            const voc = await ac.decodeAudioData(await (await host.readBlob(r.vocal_id)).arrayBuffer()), mr = await ac.decodeAudioData(await (await host.readBlob(r.mr_id)).arrayBuffer());
            S.pend = null; makeView(voc.getChannelData(0).slice(), mr); say(msg.textContent + ` · 윈드 서버 ${el}초`); return; }
          if (r.status === "error") throw new Error(r.error || "윈드 서버 오류");
          say(r.status === "working" ? `윈드 서버가 목소리를 뽑는 중… ${el}초` : `윈드 서버가 받기를 기다리는 중… ${el}초${el > 60 ? " (윈드 서버가 꺼져 있거나 바쁠 수 있어요)" : ""}`);
          if (el > 240) throw new Error("4분 넘게 답이 없어요 — 윈드 서버가 꺼져 있는지 확인해 주세요");
        }
      } catch (e) { say("윈드 서버 분리 실패: " + (e && e.message || e)); S.pend = null; paintBot(); }
    };
    function wav16(x, sr) { const n = x.length, b = new ArrayBuffer(44 + n * 2), d = new DataView(b), w = (o, s) => { for (let i = 0; i < s.length; i++) d.setUint8(o + i, s.charCodeAt(i)); };
      w(0, "RIFF"); d.setUint32(4, 36 + n * 2, true); w(8, "WAVE"); w(12, "fmt "); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, sr, true); d.setUint32(28, sr * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); w(36, "data"); d.setUint32(40, n * 2, true);
      for (let i = 0; i < n; i++) d.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x[i])) * 32767, true); return new Blob([b], { type: "audio/wav" }); }

    // ── 그래프 ──
    let raf = 0, hit = [];
    function loop() { cancelAnimationFrame(raf); const step = () => { draw(); if (S.rec || S.play) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); }
    function draw() {
      const dpr = G.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight; if (cv.width !== W * dpr || cv.height !== H * dpr) { cv.width = W * dpr; cv.height = H * dpr; }
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = "#0f1318"; g.fillRect(0, 0, W, H); hit = [];
      const V = !S.rec && S.view, fr = V ? V.fr : S.fr, span = V ? V.segS : 8, tEnd = V ? V.segS : (S.n / (S.ac ? S.ac.sampleRate : 48000)), t0 = V ? 0 : Math.max(0, tEnd - span);
      const ms = fr.filter(f => f.m != null && f.t >= t0).map(f => f.m); let mid = ms.length ? ms.slice().sort((a, b) => a - b)[ms.length >> 1] : 64; mid = Math.round(mid);
      const lo = mid - 9, hi = mid + 9, L = 46, y = (m) => H - 8 - (m - lo) / (hi - lo) * (H - 16), x = (t) => L + (t - t0) / span * (W - L - 6), rowH = (H - 16) / (hi - lo);
      const sc = S.key ? (S.key.minor ? MIN : MAJ).map(k => (k + S.key.t) % 12) : null;
      g.font = "11px system-ui"; g.textBaseline = "middle";
      for (let m = lo; m <= hi; m++) { const inS = !sc || sc.includes(((m % 12) + 12) % 12); g.fillStyle = inS ? "#1a2028" : "#13171d"; g.fillRect(L, y(m) - rowH / 2, W - L, rowH); g.fillStyle = inS ? "#9aa4b2" : "#4b5563"; g.fillText(m2n(m), 4, y(m)); }
      if (V) for (const nt of V.notes) { const a = x(V.fr[nt.a].t), b = x(V.fr[Math.min(V.fr.length - 1, nt.b - 1)].t), tg = nt.tg != null ? nt.tg : Math.round(nt.c), yy = y(tg);
        g.fillStyle = nt.unsure && nt.tg == null ? "rgba(250,204,21,.28)" : Math.abs((nt.tg ?? nt.c) - nt.c) > 0.12 ? "rgba(244,114,182,.28)" : "rgba(74,222,128,.22)"; g.strokeStyle = nt.unsure && nt.tg == null ? "#facc15" : "transparent"; g.lineWidth = 1.5;
        g.beginPath(); g.roundRect ? g.roundRect(a, yy - rowH / 2, Math.max(4, b - a), rowH, 4) : g.rect(a, yy - rowH / 2, Math.max(4, b - a), rowH); g.fill(); g.stroke();
        if (nt.unsure && nt.tg == null) { g.fillStyle = "#facc15"; g.font = "bold 13px system-ui"; g.fillText("?", a + 3, yy); g.font = "11px system-ui"; }
        hit.push({ a, b, y0: yy - rowH, y1: yy + rowH, nt }); }
      const path = (col, wd, sh) => { g.strokeStyle = col; g.lineWidth = wd; g.lineJoin = g.lineCap = "round"; g.beginPath(); let on = false;
        for (let i = 0; i < fr.length; i++) { const f = fr[i]; if (f.t < t0 || f.m == null) { on = false; continue; } let m = f.m; if (sh) { const nt = sh(i); if (nt != null) m += nt; } const X = x(f.t), Y = y(m); if (on) g.lineTo(X, Y); else g.moveTo(X, Y); on = true; } g.stroke(); };
      if (V) { const shOf = (i) => { const nt = V.notes.find(n => i >= n.a && i < n.b); return nt && nt.tg != null ? nt.tg - nt.c : 0; };
        if (S.ab === "p") { path("#6fd0ff", 1.4); path("#071016", 4.5, shOf); path("#ffaa00", 2.6, shOf); } else { path("#ffaa00", 1.4, shOf); path("#071016", 4.5); path("#6fd0ff", 2.6); } }
      else { path("#071016", 4.5); path("#6fd0ff", 2.6); }
      if (S.play && V) { const pt = S.ac.currentTime - S.playAt, X = x(pt); g.fillStyle = "#e9ecf2"; g.fillRect(X - 1, 4, 2, H - 8); }
      if (!fr.length && !S.rec) { g.fillStyle = "#9aa4b2"; g.font = "15px system-ui"; g.textAlign = "center"; g.fillText(S.mode === "ear" ? "MR을 고르고(선택) 녹음을 누르면 여기에 음정 선이 그려져요" : "스피커로 MR을 틀고 녹음 → 멈춘 뒤 윈드 서버 분리", W / 2 + L / 2, H / 2); g.textAlign = "start"; }
    }
    cv.addEventListener("click", (e) => { if (!S.view || S.rec) return; const r = cv.getBoundingClientRect(), X = e.clientX - r.left, Y = e.clientY - r.top, h = hit.find(o => X >= o.a - 6 && X <= o.b + 6 && Y >= o.y0 && Y <= o.y1); if (h) pick(h.nt); });
    function pick(nt) {
      const old = box.querySelector(".lmPop"); if (old) old.remove();
      const p = document.createElement("div"); p.className = "lmPop"; const cur = nt.tg != null ? nt.tg : null;
      p.innerHTML = `<b>부른 음 ${m2n(nt.c)} ${((nt.c - Math.round(nt.c)) * 100 >= 0 ? "+" : "") + Math.round((nt.c - Math.round(nt.c)) * 100)}¢ → ${cur == null ? "원음 그대로" : m2n(cur)}</b>
<button data-d="-1">▼ 반음</button><button data-d="1">▲ 반음</button><button data-k="keep">원음 그대로</button><button data-k="auto">자동(${m2n(nt.auto)})</button><button data-k="ok">✓ 닫기</button>`;
      box.appendChild(p);
      const apply = () => { rerender(); draw(); const V = S.view; play(Math.max(0, V.fr[nt.a].t - 1)); pick(nt); };
      p.querySelectorAll("[data-d]").forEach(b => b.onclick = () => { nt.tg = (nt.tg != null ? nt.tg : Math.round(nt.c)) + +b.dataset.d; nt.unsure = false; apply(); });
      p.querySelector("[data-k=keep]").onclick = () => { nt.tg = null; nt.unsure = false; apply(); };
      p.querySelector("[data-k=auto]").onclick = () => { nt.tg = nt.auto; nt.unsure = false; apply(); };
      p.querySelector("[data-k=ok]").onclick = () => p.remove();
    }
    function close() { if (S.rec) stop(); stopPlay(); S.pend = null; cancelAnimationFrame(raf); try { S.ac && S.ac.close(); } catch {} box.remove(); G.removeEventListener("resize", draw); }
    G.addEventListener("resize", draw);
    setMode(S.mode); draw();
    return { close };
  }
  G.LessonMode = { open, _notesOf: notesOf, _yin: yin };
  if (typeof pvPsola === "function") G.LessonMode._psola = pvPsola;
})(typeof window !== "undefined" ? window : globalThis);
