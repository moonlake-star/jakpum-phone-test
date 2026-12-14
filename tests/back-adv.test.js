// (12/14 사용자 '화음 보정창도 메인과 똑같이 구현해') 화음 버튼을 켠 채 음을 누르면 메인과 같은 V4 창 · 타이밍·디테일이 화음에만 저장
const assert = require("assert"), fs = require("fs"), path = require("path"), { JSDOM } = require("jsdom");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8").replace(/\r\n/g, "\n"), T = require("./_teacher.js")().replace(/\r\n/g, "\n");
const dom = new JSDOM("<!doctype html><body></body>", { pretendToBeVisual: true, runScripts: "outside-only", url: "https://t.test/" }), w = dom.window, doc = w.document;
// 그림판 흉내: 그리기 호출은 모두 받아 주고 크기만 알려 줌
const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === "measureText" ? () => ({ width: 10 }) : /^create/.test(String(k)) ? () => ({ addColorStop() {} }) : k === "getImageData" ? () => ({ data: new Uint8ClampedArray(4) }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
w.HTMLCanvasElement.prototype.getContext = () => ctx; w.HTMLElement.prototype.getBoundingClientRect = function () { return { left: 0, top: 0, right: 412, bottom: 700, width: 412, height: 700, x: 0, y: 0 }; };
for (const [k, v] of [["clientWidth", 412], ["clientHeight", 700], ["offsetWidth", 412], ["offsetHeight", 60]]) Object.defineProperty(w.HTMLElement.prototype, k, { get: () => v, configurable: true });
w.PointerEvent = class extends w.MouseEvent { constructor(t, o) { super(t, o); this.pointerId = (o && o.pointerId) || 1; this.pointerType = (o && o.pointerType) || "touch"; this.isPrimary = true; } }; w.HTMLElement.prototype.setPointerCapture = () => {}; w.HTMLElement.prototype.animate = () => ({});
w.localStorage.setItem("tune_adv_pop_seen", "1"); w.localStorage.setItem("tune_adv_guide_v1", "1"); w.localStorage.setItem("tune_fix_tip", "9");
const warn = []; w.console.warn = (...a) => warn.push(a.map(String).join(" ")); w.addEventListener("error", (e) => warn.push(e.message));
w.eval(read("adv.js")); w.eval(read("tune.js")); const Tune = w.Tune;
const line = (notes) => { const P = []; for (let i = 0; i < 300; i++) { const t = +(i * 0.04).toFixed(2), n = notes.find((q) => t >= q[0] && t < q[1]); P.push(n ? [t, n[2] * 100 + 30, n[2] * 100] : [t, null, null]); } return P; };
const main = line([[1, 2, 60], [2.4, 3.4, 62], [4, 5, 64]]).map((p) => [p[0], p[1], p[2], p[2]]), back = line([[1, 2, 64], [2.4, 3.4, 65], [4, 5, 67]]);
const cv = { v: 2, fps: 25, key: { name: "C장조", tonic: 0, mode: "major" }, levels: [3], target: true, pts: main, back: { v: 2, fps: 25, levels: [], target: true, pts: back } };
const r = { fx: [], bk: [] }, drop = (l, f) => l.filter((x) => !(x.t0 < f.t1 - 0.02 && x.t1 > f.t0 + 0.02)), put = (l, f) => drop(l, f).concat(f.midi != null || f.off ? [JSON.parse(JSON.stringify(f))] : []);
const setB = (l, q) => { r.bk = l; if (!q) Tune.backFix(cv, l); }; let Tm = 1.5;
const o = { title: "x", teacher: true, paused: () => true, play() {}, mode: () => "p", setMode() {}, histEmpty: '{"fx":[],"te":[],"ne":null}',
  onFix: async (f) => { r.fx = put(r.fx, f); }, onFixMany: async () => {}, onTime: async () => {}, onAdv: async () => {}, advGet: () => ({ notes: [], global: {} }), onResetRange: async () => 0, countRange: () => 0,
  histGet: () => JSON.stringify({ fx: r.fx, te: [], ne: null, ...(r.bk.length ? { bk: r.bk } : {}), ...(r.bn ? { bn: r.bn } : {}) }), histSet: async (s) => { const h = JSON.parse(s); r.bn = h.bn; r.fx = h.fx; cv._fixes = h.fx; setB(h.bk || []); },
  back: { onFix: async (f) => setB(put(r.bk, f), true), onFixMany: async (l) => setB(l.reduce(put, r.bk)), onResetRange: (a, b) => { const n = r.bk.filter((x) => !(x.t0 < b && x.t1 > a)), k = r.bk.length - n.length; setB(n); return k; }, countRange: () => 0,
  onTime: async (f) => { r.bt = (r.bt || []).filter((x) => !(x.t0 < f.t1 && x.t1 > f.t0)).concat(f.reset ? [] : [{ t0: f.t0, t1: f.t1, nt0: f.nt0, nt1: f.nt1 }]); }, onAdv: async (ne) => { r.bn = ne; }, advGet: () => JSON.parse(JSON.stringify(r.bn || { notes: [], global: {} })), voice: () => null } };
r.main = []; o.onAdv = async (ne) => { r.main.push(ne); }; o.onTime = async (f) => { r.main.push(f); };
const W = (ms) => new Promise((f) => setTimeout(f, ms)), $ = (s) => doc.querySelector("#tuneFs " + s), st = () => doc.getElementById("tuneFs")._st, cvNow = () => doc.getElementById("tuneFs")._cv;
const hit = (s) => { const b = $(s); assert.ok(b, "버튼 " + s); for (const k of ["pointerdown", "pointerup"]) b.dispatchEvent(new w.PointerEvent(k, { bubbles: true, pointerId: 2 })); if (/data-(fit|cut|merge)|tfBackB/.test(s)) b.click(); };
const tap = async (midi) => { const b = (st().tbars || []).find((x) => Math.round(x.c / 100) === midi); assert.ok(b, "막대 " + midi + " " + JSON.stringify((st().tbars || []).map((x) => x.c))); const X = (b.x0 + b.x1) / 2, Y = b.y0 != null ? (b.y0 + b.y1) / 2 : b.y; for (const k of ["pointerdown", "pointerup"]) $(".tfCv").dispatchEvent(new w.PointerEvent(k, { bubbles: true, cancelable: true, clientX: X, clientY: Y })); await W(400); return b; };
const med = (a, b, k) => { const v = cv._bk.pts.filter((p) => p[0] >= a && p[0] < b && p[k] != null).map((p) => p[k]).sort((x, y) => x - y); return v[v.length >> 1]; };
(async () => {
  Tune.backFix(cv, []); Tune.openFull(null, cv, () => Tm, () => 3, (t) => { Tm = t; }, o); await W(400);
  const slots = () => [...doc.querySelectorAll("#tuneFs .tfV4 [data-v4a] > *, #tuneFs .tfV4 [data-v4b] > *")].map((e) => (e.querySelector("small") || e).textContent.trim());
  await tap(60); const mainS = slots(); assert.ok(mainS.length > 10, "메인 V4 " + mainS); const mainT = !!st().onTime;
  hit(".tfBackB"); await W(150); assert.ok(st().backE && st().advOn && st().onTime && st().onAdv && mainT, "화음도 고급");
  await tap(64); const backS = slots(); assert.deepEqual(backS, mainS.map((x) => (x === "원음" ? "맞춤" : x)).filter((x) => x !== "옥타브"), "같은 칸");
  const b = st().tbars.find((x) => Math.round(x.c / 100) === 64), P = (k) => w.TuneAdv.v4Param(st(), cvNow(), b, k);
  P("vib").set(0); P("gain_db").set(-6); await W(500); assert.equal(r.bn.notes.length, 1); assert.ok(r.bn.notes[0].vib === 0 && r.bn.notes[0].gain_db === -6); assert.equal(r.main.length, 0, "메인은 그대로");
  st().onBarDragX(0.2, null, true); st().onBarDragX(0.2, null); st().onBarDragXEnd && st().onBarDragXEnd(); await W(700); assert.ok(r.bt && r.bt.length === 1 && r.bt[0].nt0 > 1.1, "타이밍 " + JSON.stringify(r.bt)); assert.equal(r.main.length, 0); assert.ok(!(cv._tedits || []).length && cv._bk._tedits.length === 1);
  P("tilt").set(40); hit(".tfBackB"); assert.ok(!st().backE && st().onAdv && r.bn.notes[0].tilt === 40, "바로 메인으로 나와도 화음에 저장"); await W(500); assert.equal(r.main.length, 0, "메인에 섞이지 않음"); assert.ok(cv._bkO.tmap && cv._bkO.tmap.length > 2, "뒤 화음도 옮긴 자리"); assert.ok(!cv.pts.some((p) => p[1] != null && p[2] !== p[3] && Math.abs(p[2] - p[3]) > 1));
  hit(".tfBackB"); await W(150); assert.equal(P("tilt").get(), 40, "다시 열어도 남음"); assert.equal(cvNow()._tedits.length, 1);
  $(".advGlB").click(); await W(50); const g = doc.getElementById("advG"); assert.ok(g && /화음 보정 설정/.test(g.textContent) && !/자동 보정 강도/.test(g.textContent) && /포먼트/.test(g.textContent)); assert.ok(st().backE);
  g.remove(); doc.querySelectorAll("#advG").forEach((x) => x.remove());
  // (코덱스 12/14) 고친 직후 되돌리기: 늦은 저장이 되살리지 않음 · 메인에 안 섞임
  { const n0 = r.bn.notes[0].tilt; await W(600); P("tilt").set(-80); hit('[data-ur="-1"]'); await W(700); assert.equal(r.bn.notes[0].tilt, n0, "되돌린 값 그대로 " + JSON.stringify(r.bn)); assert.equal(r.main.length, 0); }
  // 전체 흐름: 안 고친 화음 음에도 · 닿는 자리
  { const q = { fps: 25, levels: [3], target: true, _raw: true, pts: Array.from({ length: 50 }, (_, i) => [i / 25, 6000 + 40 * Math.sin(i / 5), 6000 + 40 * Math.sin(i / 5), i > 4 && i < 45 ? 6000 : null]) }, A = w.TuneAdv; A.preview(q, { notes: [], global: { flat: 0 } });
    assert.ok(Math.abs(q.pts[20][2] - 6000) < Math.abs(q.pts[20][1] - 6000) * 0.8 || q.pts.some((p) => Math.abs(p[2] - p[1]) > 10), "전체 흐름"); assert.equal(q.pts[48][2], q.pts[48][1]);
    assert.ok(A.pitchSpans(q, { notes: [], global: { flat: 0 } }).length === 1); const sp = A.pitchSpans(q, { notes: [{ t0: 1, t1: 2, tr_ms: 800, tr_pos: "b" }], global: {} })[0]; assert.ok(sp[1] >= 2.8); }
  assert.deepEqual(warn, []); console.log("back-adv ok"); process.exit(0);
})().catch((e) => { console.error(e, warn); process.exit(1); });
