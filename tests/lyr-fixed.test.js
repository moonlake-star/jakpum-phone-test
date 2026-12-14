// (12/14 사용자 '블롭 위 가사가 화면이 스크롤됨에 따라 재정렬되지는 않게' · '이렇게 바닥에 붙지 않게')
const assert = require("assert"), fs = require("fs"), vm = require("vm"), path = require("path");
const g = new Proxy({}, { get: (o, k) => k === "measureText" ? (s) => ({ width: [...String(s)].length * (+(/(\d+(\.\d+)?)px/.exec(o.font || "") || [0, 12])[1]) * 0.6 }) : k in o ? o[k] : () => ({ addColorStop() {} }), set: (o, k, v) => { o[k] = v; return true; } });
const w = { localStorage: { getItem: () => null, setItem() {} }, document: { createElement: () => ({ style: {}, getContext: () => null }), getElementById: () => null, head: { appendChild() {} }, addEventListener() {} }, addEventListener() {}, navigator: {}, performance: { now: () => 0 }, requestAnimationFrame() {}, matchMedia: () => ({ matches: false, addEventListener() {} }), console };
w.window = w; vm.createContext(w); for (const f of ["adv.js", "tune.js"]) vm.runInContext(fs.readFileSync(path.join(__dirname, "..", f), "utf8"), w);
const el = { clientWidth: 380, clientHeight: 700, getContext: () => g, closest: () => null };
const make = () => { const pts = []; for (let i = 0; i < 900; i++) { const t = +(i * 0.04).toFixed(2), n = Math.floor(t / 0.4), c = 5600 + [0, 700, 200, 900, 400][n % 5], on = n % 12 < 10; pts.push(on ? [t, c + 60 * Math.sin(t * 20), c + 20 * Math.sin(t * 20), c] : [t, null, null, null]); }
  const ws = []; for (let i = 0; i < 60; i++) if (Math.floor(i * 0.55 / 0.4) % 12 < 10) ws.push([+(i * 0.55).toFixed(2), ["사랑", "shows", "나는", "beautiful"][i % 4]]);
  const lines = []; for (let i = 0; i < ws.length; i += 6) lines.push([ws[i][0], ws[Math.min(ws.length - 1, i + 5)][0] + 0.5, ws.slice(i, i + 6)]);
  return { v: 2, fps: 25, key: { tonic: 0, mode: "major" }, scale: [0, 2, 4, 5, 7, 9, 11], levels: ["표준"], pts, target: true, uv: lines.flatMap(l => l[2]).filter(q => q[1] === "shows").map(q => [q[0] - 0.02, q[0] + 0.1, "s"]), lyr: { lines } }; };
const mk = (o) => ({ full: true, advOn: true, ghostOn: true, lyrNote: true, light: true, notes: () => [], ...o });
// 1) 앞으로·뒤로 넘겨도 글자의 (곡 안) 자리가 그대로 · 건너뛰어 열어도 같은 자리
{ const cv = make(), st = mk(), P = new Map(); let n = 0; const see = (st, t) => { w.Tune.draw(el, cv, t, 0, st); const m = st.map, pps = (m.w - m.L) / m.W8; for (const b of st._lyrBx) { if (!b[4]) continue; const q = [b[0] - m.L + m.t0 * pps, b[2]], o = P.get(b[4]); if (o) { assert.ok(Math.abs(o[0] - q[0]) < 0.6 && Math.abs(o[1] - q[1]) < 0.6, `글자 자리가 바뀜 ${b[4].s} ${t}초 ${o} → ${q}`); n++; } else P.set(b[4], q); } };
  for (let t = 0; t < 33; t += 0.1) see(st, t); for (let t = 33; t > 0; t -= 0.13) see(st, t); for (const t of [20, 5, 28, 11]) see(mk(), t); assert.ok(P.size > 60 && n > 1000, "본 글자 " + P.size); }
// 2) 피드백 상자 자리를 비우느라 위아래 배율이 천천히 바뀌어도 가로 자리·음과의 간격 그대로
{ const cv = make(), st = mk(); w.Tune.draw(el, cv, 10, 0, st); const a = st._lyrBx.map(b => b[0]); st.resS = 600; w.Tune.draw(el, cv, 10, 0, st); st._lyrBx.forEach((b, i) => assert.ok(Math.abs(b[0] - a[i]) < 0.01));}
{ const cv = make(); for (const r of [0, 400, 1100]) for (let s = 1; s < 32; s += 1.5) { const st = mk(); st.resS = r; st.yz = 1.0001; st.yz = 1; w.Tune.draw(el, cv, s, 0, st); st.resS = r; w.Tune.draw(el, cv, s, 0, st); const B = st._lyrBx.filter(b => b[4]); for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const p = B[i], q = B[j]; assert.ok(!(p[0] < q[1] && q[0] < p[1] && Math.abs(p[2] - q[2]) < 18), `겹침 ${p[4].s}·${q[4].s} ${s}초 여백 ${r}`); } } }
// 3) 보정을 끈 음(정음 없음) 옆 치찰음 글자도 부른 음 위에 — 바닥에 안 붙음
{ const cv = make(), q = cv.lyr.lines.flatMap(l => l[2]).filter(q => q[1] === "shows")[3]; for (const p of cv.pts) if (Math.abs(p[0] - q[0]) < 1.5) p[3] = null; cv._fixes = [{ t0: q[0] - 1.5, t1: q[0] + 1.5, off: true, midi: 60 }];
  const st = mk(); w.Tune.draw(el, cv, q[0], 0, st); const b = st._lyrBx.find(b => b[4] && b[4].wd.q === q); assert.ok(b, "글자 있음"); const y = (c) => { const i0 = st.kb.inv(0), i1 = st.kb.inv(1); return (c - i0) / (i1 - i0); }; assert.ok(b[2] < y(5500), `음 위 ${b[2]} < ${y(5500)}`); assert.ok(st.uvbars.every(u => u.y < y(5400)), "치찰음 모양도 음 높이에"); }
// 4) 음을 고치면 그 묶음은 새 높이로
{ const cv = make(), st = mk(); w.Tune.draw(el, cv, 5, 0, st); const a = st._lyrBx.map(b => b[2]); for (const p of cv.pts) for (let c = 1; c < 4; c++) if (p[c] != null && p[0] > 4 && p[0] < 6) p[c] += 500; w.Tune.draw(el, cv, 5, 0, st); assert.ok(st._lyrBx.some((b, i) => Math.abs(b[2] - a[i]) > 20), "다시 놓음"); }
console.log("lyr-fixed ok");
