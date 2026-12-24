/* 보컬 드래곤 — 전투 엔진(순수 계산: 화면·소리·마이크를 모름). 용의 발성 규칙은 dragons.js 모듈이 api로만 손댐
   좌표 x: 1 = 나타나는 곳, 0 = 방어선(여의주 표시 크기와 무관하게 고정). 시계는 active에서만 감 — recovery(숨 쉬기)·일시정지에서는 이동·스폰·충전 모두 멈춤
   phase: ready → active ⇄ recovery → clear → (다음 wave) … → won | lost */
(function (G) {
  "use strict";
  const VD = G.VDef = G.VDef || {}, cl = (x, a, b) => Math.max(a, Math.min(b, x));
  const lerpKnots = (K, x) => { if (x <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (x <= K[i][0]) { const a = K[i - 1], b = K[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return K[K.length - 1][1]; };
  const tierOf = (cfg, E) => { let t = -1; cfg.attack.tiers.forEach((x, i) => { if (E >= x.minEnergy - 1e-9) t = i; }); return t; };
  function spawnList(W, rnd) {   // 작은 것과 중간 것을 섞고, 보스는 맨 끝
    const a = []; Object.keys(W.counts).forEach((k) => { if (k !== "boss") for (let i = 0; i < W.counts[k]; i++) a.push(k); });
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    for (let i = 0; i < Math.min(2, a.length); i++) if (a[i] !== "wisp") { const j = a.findIndex((k, n) => n > i && k === "wisp"); if (j > 0) [a[i], a[j]] = [a[j], a[i]]; }   // 처음 둘은 가벼운 적
    for (let i = 0; i < W.counts.boss; i++) a.push("boss"); return a;
  }
  /* (12/15 사용자 '난이도 추천대로 몬스터 몰려오는 양으로') 난이도 = 몰려오는 양. waves의 수에 count를 곱하고, pack마리씩 떼로 나옴. 한 웨이브가 나오는 시간은 어느 난이도나 비슷함 */
  const stageMul = (cfg, k, st) => { const [a, m] = cfg.tune.stage[k]; return Math.min(m, 1 + a * ((st || 1) - 1)); };
  function waveOf(cfg, diff, n, id, st) { const W = cfg.waves[n - 1], Q = cfg.tune.swarm[diff], more = Q.count * ((Q.by || {})[id] || 1) * stageMul(cfg, "count", st), counts = {}; let a = 0, b = 0; Object.keys(W.counts).forEach((k) => { const c = W.counts[k]; counts[k] = k === "boss" || !c ? c : Math.max(1, Math.round(c * more)); a += c; b += counts[k]; }); return { counts, total: b, pack: Math.min(Q.pack[1], Q.pack[0] + Math.floor((n - 1) / 2)), gap: W.spawnIntervalSeconds * a / b }; }
  VD.waveOf = waveOf; VD.lerpKnots = lerpKnots; VD.tierOf = tierOf; VD.spawnList = spawnList;

  VD.createEngine = function ({ cfg, diff, dragon, rnd, context, stage }) {
    const spd = stageMul(cfg, "speed", stage), bossHp = stageMul(cfg, "bossHp", stage);
    const walk = dragon.id === "red" ? cfg.tune.red.walk : cfg.difficulty[diff].enemySpeedMultiplier * spd;   // 적룡은 어느 난이도·스테이지에서도 걸음이 안 빨라짐(재촉하면 목에 힘이 들어감)
    const tough = ((cfg.tune[dragon.id] || {}).tough || cfg.tune.tough)[diff] || 1;
    const C = cfg.common, D = cfg.difficulty[diff], T = cfg.tune, out = [], R = rnd || Math.random, emit = (type, o) => { out.push(Object.assign({ type }, o)); };
    const most = (T.swarm.most || {})[dragon.id] || Infinity, front = (range) => api.enemies.filter((e) => e.x <= range + 1e-9).sort((a, b) => a.x - b.x).slice(0, most);   // 한 번에 맞히는 수: 앞에 온 것부터. 화면 전체를 한꺼번에 맞히면 아무리 몰려와도 어려워지지 않음
    let lanes = []; const laneOf = () => { if (!S.inPack || !lanes.length) { lanes = Array.from({ length: S.pack }, (_, i) => S.pack < 2 ? R() * 2 - 1 : -1 + 2 * i / (S.pack - 1)); for (let i = lanes.length - 1; i > 0; i--) { const k = Math.floor(R() * (i + 1)); [lanes[i], lanes[k]] = [lanes[k], lanes[i]]; } } return lanes.pop(); };   // 한 떼는 높이를 고르게 나눠 겹쳐 보이지 않게
    const S = { phase: "ready", wave: 0, waves: cfg.waves.length, hp: D.dragonHp, maxHp: D.dragonHp, E: 0, clock: 0, waveT: 0, rec: 0, recFull: C.recoverySeconds, enemies: [], queue: [], next: 0, spawned: 0, total: 0, paused: false,
      stats: { kills: 0, seen: 0, all: cfg.waves.reduce((a, w, i) => a + waveOf(cfg, diff, i + 1, dragon.id, stage).total, 0), bestChain: 0, shots: [], contacts: 0, dealt: 0 }, score: 0 };
    let id = 0, hits = [], atk = 0; const atks = {};
    const api = {
      cfg, D, diff, context: context || {}, get E() { return S.E; }, get phase() { return S.phase; }, get enemies() { return S.enemies.filter((e) => e.hp > 0); },
      setE(v) { S.E = cl(v, 0, C.maxEnergyPct); }, addE(v) { if (v < 0 && S.guard) return; S.E = cl(S.E + v, 0, C.maxEnergyPct); }, heal(p) { if (S.hp > 0 && S.phase === "active") S.hp = Math.min(S.maxHp, S.hp + S.maxHp * p / 100); }, emit,
      recover(sec) { S.why = null; S.phase = "recovery"; S.rec = S.recFull = sec || C.recoverySeconds; emit("recover", { sec: S.rec }); },
      /* 관통 공격: 사거리 안의 적이(앞에서부터 most마리까지) 각자 한 번(청룡은 여러 타로 나눔). 가까운 적부터 차례로 터짐 */
      attack({ range, damage, pieces = 1, gap = 0, delay = 0, travel = .4, kind, E = 0, mul = 1 }) {
        const k = ++atk, list = front(range); atks[k] = { kills: 0, left: list.length * pieces, kind, n: list.length, mul };
        list.forEach((e) => { const d = damage(e); for (let i = 0; i < pieces; i++) hits.push({ t: delay + e.x * travel + i * gap, e, d: d / pieces, push: E / 100 * T.boss.push / pieces, knock: (T.knock.base + T.knock.perE * E / 100) * ((T.knock.by || {})[dragon.id] || 1) / pieces, sum: d, k, last: i === pieces - 1 }); });
        if (!list.length) delete atks[k]; return list.length; },
      tick(damage, range = 1) { const k = ++atk, list = front(range); atks[k] = { kills: 0, left: list.length, kind: "beam", n: list.length, quiet: true }; list.forEach((e) => hits.push({ t: 0, e, d: damage, push: T.boss.push * T.boss.beamPush, knock: T.knock.beam, k, last: true, beam: true })); if (!list.length) delete atks[k]; return list.length; }
    };
    const M = dragon.create(api);
    const alive = () => S.enemies.some((e) => e.hp > 0);
    const P = T.score, dMul = P.diff[diff] || 1;   // 점수(config tune.score)
    function strike(h) {
      const e = h.e, a = atks[h.k]; let pts = 0; if (a) a.left--;
      if (e.hp > 0 && !e.gone) { const d = Math.min(e.hp, h.d); e.hp -= h.d; if (e.hp < 1e-6) e.hp = 0; S.stats.dealt += d; e.hurt = .25; const kill = e.hp <= 0; if (!kill) { const B = e.kind === "boss"; e.push = (e.push || 0) + (B ? h.push || 0 : h.knock || 0); if (!h.beam) e.stun = Math.max(e.stun || 0, B ? T.boss.stun : T.knock.stun); }   /* (12/18 사용자) 보스 용은 맞으면 여의주 에너지에 비례해 뒤로 밀림 */
        if (kill) { e.gone = true; S.stats.kills++; const up = T.killHeal[e.kind] || 0; if (up && S.hp > 0 && S.hp < S.maxHp) { S.hp = Math.min(S.maxHp, S.hp + S.maxHp * up / 100); emit("heal", {}); } if (a) a.kills++; pts = Math.round((P.kill[e.kind] || 100) * (a && a.mul || 1) * (1 + P.chain * Math.max(0, (a ? a.kills : 1) - 1)) * dMul); S.score += pts; if (e.kind === "boss") { if (S.phase === "active") { if (M.pause) M.pause(); S.phase = "recovery"; S.rec = 0; } S.why = null; S.dying = true; S.rec = Math.max(S.rec, T.boss.dying); S.recFull = Math.max(S.recFull, S.rec); emit("dying", {}); } }   /* (12/18 사용자 '죽을 때 비명이 중간에 끊긴다') 비명이 끝날 때까지 다음 노래 차례·승리 화면을 미룸 */ emit("hit", { e, dmg: d, sum: h.sum || h.d, kill, pts, n: a ? a.kills : 0, kind: a && a.kind, beam: !!h.beam, last: h.last }); }
      if (a && a.left <= 0) { S.stats.bestChain = Math.max(S.stats.bestChain, a.kills); if (a.kills >= 3) emit("chain", { n: a.kills, kind: a.kind }); delete atks[h.k]; }
    }
    function contact(e) {   // 여의주 충전량은 그대로, 용의 체력만 줄어듦
      const d = cfg.enemies[e.kind].contactDamage; S.hp = Math.max(0, S.hp - d); S.stats.contacts++; emit("contact", { e, dmg: d });
      if (e.kind === "boss") { e.push = 0; e.x = T.boss.knockbackTo; e.hold = C.bossReapproachDelaySeconds; } else { e.hp = 0; e.gone = true; }
      if (S.hp <= 0) finish("lost");
    }
    function finish(p) { let bonus = 0; if (p === "won" && S.phase !== "won") { bonus = Math.round((P.win + P.hp * S.hp / S.maxHp * 100) * dMul); S.score += bonus; } S.phase = p; hits = []; if (M.stop) M.stop(); emit(p, { bonus }); }
    const E = {
      S, api, module: M, events() { return out.splice(0); },
      startWave(n) { lanes = []; S.wave = n; const W = waveOf(cfg, diff, n, dragon.id, stage); S.queue = spawnList(W, R); S.total = S.queue.length; S.spawned = 0; S.waveT = 0; S.next = C.waveStartDelaySeconds; S.gap = W.gap; S.pack = W.pack; S.inPack = 0; S.enemies = []; hits = []; S.phase = "active"; S.dying = false; if (M.reset) M.reset(); emit("wave", { n, total: S.total }); },
      pause(v) { S.paused = !!v; if (v && M.pause) M.pause(); },
      feed(f) { if (S.paused) return; M.frame(f, S.phase === "active"); },   // 소리 한 장면(20ms). 충전·감소는 오디오 시간 기준이라 화면이 느려도 같음
      /* 여의주 누르기 = 제시음 다시 듣기. 대신 몬스터가 앞으로 순간이동. 듣는 동안 판정·몬스터가 멈추고 모은 빛은 그대로(스피커 소리가 내 소리로 세어지지 않게) */
      touch(sec) { if (S.paused || S.dying || (M.busy && M.busy()) || (S.phase !== "active" && S.phase !== "recovery")) return null; if (S.phase === "active") { S.phase = "recovery"; S.rec = 0; S.why = "listen"; } S.rec = Math.max(S.rec, sec);
        let moved = 0; for (const e of api.enemies) { const x = Math.max(Math.min(e.x, T.prompt.jumpStop), e.x - T.prompt.jump); if (x < e.x - 1e-9) { e.from = e.x; e.warp = .5; e.x = x; moved++; } }   // (12/14 사용자) 다시 듣는 대가: 몬스터가 앞으로 순간이동(용 코앞에서는 멈춤 — 누르자마자 맞지는 않게)
        emit("listen", { sec, moved }); return { listen: true, moved }; },
      step(dt) {
        if (S.paused || !(dt > 0)) return; dt = Math.min(dt, .1);
        if (S.phase === "active" || S.phase === "recovery") { hits.forEach((h) => { h.t -= dt; }); const now = hits.filter((h) => h.t <= 0).sort((a, b) => a.t - b.t); hits = hits.filter((h) => h.t > 0); now.forEach(strike); S.enemies.forEach((e) => { if (e.push > 0 && e.hp > 0) { const m = e.push < .002 ? e.push : e.push * (1 - Math.exp(-dt * 8)); e.push -= m; if (e.x < T.boss.pushMax) e.x = Math.min(T.boss.pushMax, e.x + m); } }); }
        S.enemies.forEach((e) => { if (e.stun > 0) e.stun -= dt; if (e.hurt > 0) e.hurt -= dt; if (e.warp > 0) e.warp -= dt; });
        if (S.phase === "recovery") { S.rec -= dt; if (S.rec <= 0 && !hits.length) { S.phase = "active"; S.dying = false; const why = S.why; S.why = null; if (M.resume) M.resume(why); emit("resume", {}); } }
        else if (S.phase === "active") {
          S.clock += dt; S.waveT += dt; if (M.step) M.step(dt); if (S.phase !== "active") return;
          const full = () => S.enemies.filter((e) => e.hp > 0).length >= T.swarm.screen; if (S.queue.length && S.waveT >= S.next && full()) S.next = S.waveT + T.swarm.stagger;   // (12/18 사용자 '한 화면에 최대 8개') 자리가 나면 하나씩 이어 나옴
          while (S.queue.length && S.waveT >= S.next && !full()) { const kind = S.queue.shift(), hp = cfg.enemies[kind].hp * tough * (kind === "boss" ? bossHp : 1), e = { id: ++id, kind, hp, max: hp, x: 1, lane: laneOf(), hold: 0, hurt: 0, seed: R() * 100 }; S.enemies.push(e); S.spawned++; S.stats.seen++; if (++S.inPack < S.pack && S.queue[0] !== "boss") S.next += T.swarm.stagger; else { S.next += Math.max(T.swarm.stagger, S.gap * S.inPack - T.swarm.stagger * (S.inPack - 1)); S.inPack = 0; } emit("spawn", { e }); }
          for (const e of S.enemies) { if (e.hp <= 0) continue; if (e.hold > 0) { e.hold -= dt; continue; } if (e.stun > 0) continue;   /* 맞은 보스: 밀리고 고개가 돌아온 뒤에 다시 전진 */
            const c = cfg.enemies[e.kind]; e.x -= dt / c.baseTravelSeconds * c.speedMultiplier * walk; if (e.x <= 0) { e.x = 0; contact(e); if (S.phase === "lost") return; } }
        }
        if (S.enemies.length > 80 || (S.enemies.length && !alive())) S.enemies = S.enemies.filter((e) => e.hp > 0);
        if ((S.phase === "active" || S.phase === "recovery") && !S.queue.length && !alive() && !hits.length) { if (S.phase === "recovery" && S.rec > 0) return;   // 마지막 폭발이 끝난 뒤에
          if (M.stop) M.stop(); if (S.wave >= S.waves) finish("won"); else { S.phase = "clear"; emit("clear", { n: S.wave }); } }
      }
    };
    return E;
  };
})(typeof window !== "undefined" ? window : this);
