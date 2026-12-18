/* 보컬 드래곤 — 발성 그래프(음량이 아니라 기준음과의 센트 차이). 오른쪽이 지금. 무음·불확실한 곳은 선을 잇지 않고 비움
   색만으로 구분하지 않게 상태 글은 화면(game.js)이 함께 보여 줌 */
(function (G) {
  "use strict";
  const VD = G.VDef = G.VDef || {}, { cl } = VD.math;
  const C = { ok: null, warn: "#ffb13d", bad: "#ff5f6b", zone: "rgba(120,255,140,.13)" };
  VD.createGraph = function (canvas, o) {   // { kind: "pitch"|"red", window, range, tol, color }
    const X = canvas.getContext("2d"); let W = 10, H = 10, d = 1, pw = 10, cx = 10, U = 10, pts = [], qs = [], t = 0;
    const mid = (o.pair || 0) * 50, lines = o.pair ? [0, o.pair * 100] : [0];   // 청룡: 제시음 두 줄, 가운데가 두 음의 중간
    const y = (c, top, h) => top + h / 2 - cl((c - mid) / o.range, -1.06, 1.06) * h / 2, now = () => cx, x = (tt) => now() - (t - tt) / o.window * (now() - U * .24);
    return {
      size(w, h, r, p, c, u) { W = w; U = u || h; pw = p || w; cx = c || w; H = h; d = r; canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }, reset() { pts = []; qs = []; },
      push(f, v) { t = f.t; pts.push([f.t, f.cents, v && v.valid]); while (pts.length && pts[0][0] < t - o.window - .3) pts.shift(); if (o.kind === "red") { qs.push([f.t, v && v.state === "beam" ? v.firm : null]); while (qs.length && qs[0][0] < t - o.window - .3) qs.shift(); } },
      /* (12/18 사용자 '그래프가 그려지는 위치가 여의주의 중앙부면') 지금 소리 = 여의주 한가운데 세로줄 위의 빛나는 점(실제 음정 높이), 지나간 소리는 왼쪽으로 흐름. 다이아몬드 = 고정된 목표 자리 */
      draw(v) {
        X.setTransform(d, 0, 0, d, 0, 0); X.clearRect(0, 0, W, H); const ph = H - 10, cy = H / 2, yy = (c) => 5 + y(c, 0, ph), k = U / 54;   // U = 선·점 굵기의 기준(칸 높이를 키워도 굵기는 그대로 · 12/18 사용자 '상하 분해능 확대')
        X.lineCap = "round"; X.strokeStyle = "rgba(255,255,255,.38)"; X.lineWidth = 1.4; lines.forEach((n) => { const m = yy(n); X.beginPath(); X.moveTo(U * .22, m); X.lineTo(now(), m); X.stroke(); });   // (12/18 사용자) 기준음 = 희미한 흰 선만
        const blue = v && v.rate !== undefined, colOf = (p) => { const c = Math.abs(p[1]); if (blue) return v.state === "high" || v.state === "low" ? C.bad : p[2] ? o.color : C.warn; return c <= o.tol ? o.color : c <= o.tol * 1.8 ? C.warn : C.bad; };   // 청룡은 극점마다 빨갛게 하지 않음
        const firmAt = (i) => { const q = qs[i - pts.length + qs.length]; return q && q[1] != null ? .7 + Math.round(q[1] / 12.5) / 10 : 1; }, firm = firmAt(pts.length - 1), l = pts[pts.length - 1]; X.lineCap = "round"; X.lineJoin = "round";   // 적룡: 그때그때 단단할수록 굵은 선
        X.globalAlpha = 1; const r = U * .17, g = X.createRadialGradient(cx, cy, 0, cx, cy, r * 2.1); g.addColorStop(0, "rgba(255,190,70,.75)"); g.addColorStop(1, "rgba(255,150,40,0)"); X.fillStyle = g; X.fillRect(cx - r * 2.1, cy - r * 2.1, r * 4.2, r * 4.2); X.beginPath(); X.moveTo(cx, cy - r); X.lineTo(cx + r, cy); X.lineTo(cx, cy + r); X.lineTo(cx - r, cy); X.closePath(); const f = X.createLinearGradient(0, cy - r, 0, cy + r); f.addColorStop(0, "#fff0b0"); f.addColorStop(1, "#f0a63a"); X.fillStyle = f; X.fill(); X.lineWidth = Math.max(1.5, U * .03); X.strokeStyle = "#fffaf0"; X.stroke();
        for (const [w, a, hot] of [[7.5, .5, 2], [9, .2], [4.2, .95], [1.4, .9, 1]]) { X.globalAlpha = a; let col = null, pen = false, fw = 1; for (let i = 0; i < pts.length; i++) { const p = pts[i]; if (p[1] == null || p[0] < t - o.window) { if (pen) X.stroke(); pen = false; col = null; continue; } const c = colOf(p), px = x(p[0]), py = yy(p[1]), f = firmAt(i); if (!pen || c !== col || f !== fw) { if (pen) { X.lineTo(px, py); X.stroke(); } X.beginPath(); X.strokeStyle = hot === 2 ? "#060a28" : hot ? "#f2ffc0" : c; X.lineWidth = w * k * f; X.moveTo(px, py); pen = true; col = c; fw = f; } else X.lineTo(px, py); } if (pen) X.stroke(); }
        if (l && l[1] != null) { const py = yy(l[1]), c = colOf(l), r = U * .075 * firm, b = X.createRadialGradient(cx, py, 0, cx, py, r * 3); b.addColorStop(0, c); b.addColorStop(1, "rgba(255,255,255,0)"); X.globalAlpha = .7; X.fillStyle = b; X.fillRect(cx - r * 3, py - r * 3, r * 6, r * 6); X.globalAlpha = 1; X.beginPath(); X.arc(cx, py, r, 0, 6.3); X.fillStyle = "#fff"; X.fill(); X.lineWidth = Math.max(2, r * .55); X.strokeStyle = c; X.stroke(); }
        X.globalAlpha = 1;
      }
    };
  };
})(typeof window !== "undefined" ? window : this);
