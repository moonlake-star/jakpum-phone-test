/* 보컬 드래곤 — 발성 그래프(음량이 아니라 기준음과의 센트 차이). 오른쪽이 지금. 무음·불확실한 곳은 선을 잇지 않고 비움
   색만으로 구분하지 않게 상태 글은 화면(game.js)이 함께 보여 줌 */
(function (G) {
  "use strict";
  const VD = G.VDef = G.VDef || {}, { cl } = VD.math;
  const C = { ok: null, warn: "#ffb13d", bad: "#ff5f6b", zone: "rgba(120,255,140,.13)" };
  VD.createGraph = function (canvas, o) {   // { kind: "pitch"|"red", window, range, tol, color }
    const X = canvas.getContext("2d"); let W = 10, H = 10, d = 1, pw = 10, cx = 10, pts = [], qs = [], t = 0;
    const mid = (o.pair || 0) * 50, lines = o.pair ? [0, o.pair * 100] : [0];   // 청룡: 제시음 두 줄, 가운데가 두 음의 중간
    const y = (c, top, h) => top + h / 2 - cl((c - mid) / o.range, -1.06, 1.06) * h / 2, now = () => pw - H * .1, x = (tt) => now() - (t - tt) / o.window * (now() - H * .24);
    return {
      size(w, h, r, p, c) { W = w; pw = p || w; cx = c || w; H = h; d = r; canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }, reset() { pts = []; qs = []; },
      push(f, v) { t = f.t; pts.push([f.t, f.cents, v && v.valid]); while (pts.length && pts[0][0] < t - o.window - .3) pts.shift(); if (o.kind === "red") { qs.push([f.t, v && v.state === "beam" ? v.firm : null]); while (qs.length && qs[0][0] < t - o.window - .3) qs.shift(); } },
      /* (12/18 사용자 시안) 판 안의 선은 실제 음정 그대로, 판 오른쪽 끝(지금)에서 여의주 한가운데 다이아몬드까지 이어짐. 다이아몬드 = 고정된 목표 자리 */
      draw(v) {
        X.setTransform(d, 0, 0, d, 0, 0); X.clearRect(0, 0, W, H); const ph = H - 10, cy = H / 2, yy = (c) => 5 + y(c, 0, ph), k = H / 54;
        lines.forEach((n) => { const z = yy(n + o.tol), z2 = yy(n - o.tol), m = yy(n), e = Math.max(4, (z2 - z) / 2), xl = H * .22, xr = now() + 2; X.beginPath(); X.moveTo(xl, m); X.lineTo(xl + e, m - e); X.lineTo(xr, m - e); X.lineTo(xr, m + e); X.lineTo(xl + e, m + e); X.closePath(); X.fillStyle = "rgba(10,16,60,.42)"; X.fill(); X.strokeStyle = "rgba(6,10,40,.55)"; X.lineWidth = 3; X.stroke(); X.strokeStyle = "rgba(96,255,214,.85)"; X.lineWidth = 1.2; X.stroke(); });
        const blue = v && v.rate !== undefined, colOf = (p) => { const c = Math.abs(p[1]); if (blue) return v.state === "high" || v.state === "low" ? C.bad : p[2] ? o.color : C.warn; return c <= o.tol ? o.color : c <= o.tol * 1.8 ? C.warn : C.bad; };   // 청룡은 극점마다 빨갛게 하지 않음
        const firm = qs.length && qs[qs.length - 1][1] != null ? .7 + qs[qs.length - 1][1] / 100 * .8 : 1, l = pts[pts.length - 1]; X.lineCap = "round"; X.lineJoin = "round";   // 적룡: 단단할수록 굵은 선
        for (const [w, a, hot] of [[7.5, .5, 2], [9, .2], [4.2, .95], [1.4, .9, 1]]) { X.lineWidth = w * k * firm; X.globalAlpha = a; let col = null, pen = false; for (let i = 0; i < pts.length; i++) { const p = pts[i]; if (p[1] == null || p[0] < t - o.window) { if (pen) X.stroke(); pen = false; col = null; continue; } const c = colOf(p), px = x(p[0]), py = yy(p[1]); if (!pen || c !== col) { if (pen) { X.lineTo(px, py); X.stroke(); } X.beginPath(); X.strokeStyle = hot === 2 ? "#060a28" : hot ? "#f2ffc0" : c; X.moveTo(px, py); pen = true; col = c; } else X.lineTo(px, py); } if (pen) X.stroke(); }
        if (l && l[1] != null) { const x0 = x(l[0]), y0 = yy(l[1]), c = colOf(l); for (const [w, a, hot] of [[7.5, .5, 2], [9, .25], [4.2, .95], [1.4, .9, 1]]) { X.lineWidth = w * k * firm; X.globalAlpha = a; X.strokeStyle = hot === 2 ? "#060a28" : hot ? "#f2ffc0" : c; X.beginPath(); X.moveTo(x0, y0); X.bezierCurveTo(x0 + (cx - x0) * .4, y0, x0 + (cx - x0) * .55, cy, cx, cy); X.stroke(); } }
        X.globalAlpha = 1; const r = H * .19, g = X.createRadialGradient(cx, cy, 0, cx, cy, r * 2.1); g.addColorStop(0, "rgba(255,190,70,.75)"); g.addColorStop(1, "rgba(255,150,40,0)"); X.fillStyle = g; X.fillRect(cx - r * 2.1, cy - r * 2.1, r * 4.2, r * 4.2); X.beginPath(); X.moveTo(cx, cy - r); X.lineTo(cx + r, cy); X.lineTo(cx, cy + r); X.lineTo(cx - r, cy); X.closePath(); const f = X.createLinearGradient(0, cy - r, 0, cy + r); f.addColorStop(0, "#fff0b0"); f.addColorStop(1, "#f0a63a"); X.fillStyle = f; X.fill(); X.lineWidth = Math.max(1.5, H * .03); X.strokeStyle = "#fffaf0"; X.stroke();
      }
    };
  };
})(typeof window !== "undefined" ? window : this);
