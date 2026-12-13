/* 보컬 드래곤 — 발성 그래프(음량이 아니라 기준음과의 센트 차이). 오른쪽이 지금. 무음·불확실한 곳은 선을 잇지 않고 비움
   색만으로 구분하지 않게 상태 글은 화면(game.js)이 함께 보여 줌 */
(function (G) {
  "use strict";
  const VD = G.VDef = G.VDef || {}, { cl } = VD.math;
  const C = { ok: null, warn: "#ffb13d", bad: "#ff5f6b", zone: "rgba(120,255,140,.13)" };
  VD.createGraph = function (canvas, o) {   // { kind: "pitch"|"red", window, range, tol, color }
    const X = canvas.getContext("2d"); let W = 10, H = 10, d = 1, pts = [], qs = [], t = 0;
    const mid = (o.pair || 0) * 50, lines = o.pair ? [0, o.pair * 100] : [0];   // 청룡: 제시음 두 줄, 가운데가 두 음의 중간
    const y = (c, top, h) => top + h / 2 - cl((c - mid) / o.range, -1.06, 1.06) * h / 2, x = (tt) => W - 8 - (t - tt) / o.window * (W - 10);
    return {
      size(w, h, r) { W = w; H = h; d = r; canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }, reset() { pts = []; qs = []; },
      push(f, v) { t = f.t; pts.push([f.t, f.cents, v && v.valid]); while (pts.length && pts[0][0] < t - o.window - .3) pts.shift(); if (o.kind === "red") { qs.push([f.t, v && v.state === "beam" ? v.firm : null]); while (qs.length && qs[0][0] < t - o.window - .3) qs.shift(); } },
      draw(v) {
        X.setTransform(d, 0, 0, d, 0, 0); X.clearRect(0, 0, W, H); const red = o.kind === "red", ph = red ? H * .56 : H;
        lines.forEach((n) => { const z = y(n + o.tol, 0, ph), z2 = y(n - o.tol, 0, ph), c = y(n, 0, ph); X.fillStyle = C.zone; X.fillRect(0, z, W, z2 - z); X.strokeStyle = "rgba(255,255,255,.16)"; X.lineWidth = 1; X.setLineDash([3, 5]); [z, z2].forEach((a) => { X.beginPath(); X.moveTo(0, a); X.lineTo(W, a); X.stroke(); }); X.strokeStyle = "rgba(255,255,255,.55)"; X.setLineDash([6, 5]); X.beginPath(); X.moveTo(0, c); X.lineTo(W, c); X.stroke(); }); X.setLineDash([]);
        const blue = v && v.rate !== undefined, colOf = (p) => { const c = Math.abs(p[1]); if (blue) return v.state === "high" || v.state === "low" ? C.bad : p[2] ? o.color : C.warn; return c <= o.tol ? o.color : c <= o.tol * 1.8 ? C.warn : C.bad; };   // 청룡은 극점마다 빨갛게 하지 않음
        X.lineCap = "round"; X.lineJoin = "round"; for (const [w, a] of [[7, .22], [2.6, 1]]) { X.lineWidth = w; X.globalAlpha = a; let col = null, pen = false; for (let i = 0; i < pts.length; i++) { const p = pts[i]; if (p[1] == null) { if (pen) X.stroke(); pen = false; col = null; continue; } const k = colOf(p), px = x(p[0]), py = y(p[1], 0, ph); if (!pen || k !== col) { if (pen) { X.lineTo(px, py); X.stroke(); } X.beginPath(); X.strokeStyle = k; X.moveTo(px, py); pen = true; col = k; } else X.lineTo(px, py); } if (pen) X.stroke(); } X.globalAlpha = 1;
        const l = pts[pts.length - 1]; if (l && l[1] != null) { const g = X.createRadialGradient(x(l[0]), y(l[1], 0, ph), 0, x(l[0]), y(l[1], 0, ph), 9); g.addColorStop(0, "#fff"); g.addColorStop(.35, colOf(l)); g.addColorStop(1, "rgba(255,255,255,0)"); X.fillStyle = g; X.fillRect(x(l[0]) - 9, y(l[1], 0, ph) - 9, 18, 18); }
        if (red) { const t0 = H * .64, h = H * .36; X.fillStyle = "rgba(255,255,255,.05)"; X.fillRect(0, t0, W, h); X.fillStyle = "rgba(255,255,255,.2)"; X.fillRect(0, H * .6, W, 1); X.lineWidth = 3; X.strokeStyle = "#ffd98a"; let pen = false; X.beginPath(); qs.forEach((q) => { if (q[1] == null) { pen = false; return; } const px = x(q[0]), py = t0 + h - cl(q[1], 0, 100) / 100 * (h - 3) - 1; pen ? X.lineTo(px, py) : X.moveTo(px, py); pen = true; }); X.stroke(); }
      }
    };
  };
})(typeof window !== "undefined" ? window : this);
