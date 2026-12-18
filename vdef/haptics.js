/* 보컬 드래곤 — 진동(12/13 사용자 '에너지 차오를 때·발사·히트에 진동을 적극적으로')
   폰은 한 번에 진동 하나만 돼서 나중 것이 앞의 것을 끊음 → 같은 순간에는 센 것만(pr). 아이폰 브라우저는 진동을 지원하지 않아 조용히 넘어감
   충전 진동은 맞는 소리를 내는 동안에만: 짧게 끊어 치고, 빛이 찰수록 길고 촘촘하게 */
(function (G) {
  "use strict";
  const VD = G.VDef = G.VDef || {};
  const FIRE = [[60, 20, 160, 25, 90], [70, 20, 220, 25, 140], [80, 20, 280, 25, 180, 25, 110], [90, 20, 380, 25, 260, 25, 220]], KILL = { wisp: 32, swift: 32, armored: 60, giant: [90, 25, 110], boss: [160, 30, 160, 30, 320] };
  VD.createHaptics = function (on, now) {
    const clock = now || (() => G.performance.now()); let en = on, until = 0, pr = 0, next = 0, stage = 0; const n = G.navigator;
    function go(p, level) { if (!en || !n || !n.vibrate) return false; const t = clock(), a = (Array.isArray(p) ? p : [p]).map((x, i) => i % 2 ? x : Math.max(35, x)); if (t < until && level < pr) return false; pr = level; until = t + a.reduce((x, y) => x + y, 0); try { n.vibrate(a); } catch (e) {} return true; }
    return {
      set(v) { en = v; if (!v) this.stop(); }, stop() { until = 0; try { if (n && n.vibrate) n.vibrate(0); } catch (e) {} },
      charge(E, good) {   // 매 장면 부름. 20·50·75·100%를 넘을 때 한 번 더 세게
        const s = E >= 100 ? 4 : E >= 75 ? 3 : E >= 50 ? 2 : E >= 20 ? 1 : 0, up = s > stage; stage = s; if (!good) return 0; const t = clock();
        if (up && s === 4) return s;   // 100%는 full()이 맡음
        if (up) { go([30 + s * 18], 2); next = t + 340; return s; }
        if (t >= next && s === 4) { go([150, 45, 70], 2); next = t + 400; return 0; }   // 가득 찬 동안 심장처럼 세게
        if (t >= next) { go(Math.round(26 + E * .3), 1); next = t + 390 - E * 2.3; } return 0; },
      full() { stage = 4; go([240, 45, 240, 45, 700], 7); next = clock() + 1500; },   // (12/14·12/18 사용자 '100% 때 진동 확실하게') 쿵! 쿵! 쿠우우웅 — 가득 찬 순간 반드시 한 번
      fire(tier) { stage = 0; go(FIRE[tier], 8); until = Math.min(until, clock() + 420); }, pulse(k) { go(k === 3 ? [50, 30, 80] : 45 + k * 15, 3); }, beam() { go([60, 25, 40, 25, 40, 25, 40, 25, 40], 2); },
      kill(kind) { const big = kind === "giant" || kind === "boss"; go(KILL[kind] || 32, kind === "boss" ? 7 : big ? 6 : 5); }, hit() { go(22, 4); }, contact() { go([120, 40, 120], 6); },
      tick() { go(18, 1); }, tap() { go(14, 1); }, won() { go([80, 60, 80, 60, 80, 60, 300], 8); }, lost() { go([260, 80, 160], 8); }
    };
  };
})(typeof window !== "undefined" ? window : this);
