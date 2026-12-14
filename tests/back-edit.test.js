// (12/14 사용자 '코러스 버튼을 누르면 코러스 라인만 보이고 수정 가능하게') 화음 버튼 = 화음 음 고치기: 실제 전체화면을 열어 눌러 봄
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
  histGet: () => JSON.stringify({ fx: r.fx, te: [], ne: null, ...(r.bk.length ? { bk: r.bk } : {}) }), histSet: async (s) => { const h = JSON.parse(s); r.fx = h.fx; cv._fixes = h.fx; setB(h.bk || []); },
  back: { onFix: async (f) => setB(put(r.bk, f), true), onFixMany: async (l) => setB(l.reduce(put, r.bk)), onResetRange: (a, b) => { const n = r.bk.filter((x) => !(x.t0 < b && x.t1 > a)), k = r.bk.length - n.length; setB(n); return k; }, countRange: (a, b) => r.bk.filter((x) => x.t0 < b && x.t1 > a).length } };
const W = (ms) => new Promise((f) => setTimeout(f, ms)), $ = (s) => doc.querySelector("#tuneFs " + s), st = () => doc.getElementById("tuneFs")._st, cvNow = () => doc.getElementById("tuneFs")._cv;
const hit = (s) => { const b = $(s); assert.ok(b, "버튼 " + s); for (const k of ["pointerdown", "pointerup"]) b.dispatchEvent(new w.PointerEvent(k, { bubbles: true, pointerId: 2 })); if (/data-(fit|cut|merge)|tfBackB/.test(s)) b.click(); };
const tap = async (midi) => { const b = (st().tbars || []).find((x) => Math.round(x.c / 100) === midi); assert.ok(b, "막대 " + midi + " " + JSON.stringify((st().tbars || []).map((x) => x.c))); const X = (b.x0 + b.x1) / 2, Y = b.y0 != null ? (b.y0 + b.y1) / 2 : b.y; for (const k of ["pointerdown", "pointerup"]) $(".tfCv").dispatchEvent(new w.PointerEvent(k, { bubbles: true, cancelable: true, clientX: X, clientY: Y })); await W(400); return b; };
const med = (a, b, k) => { const v = cv._bk.pts.filter((p) => p[0] >= a && p[0] < b && p[k] != null).map((p) => p[k]).sort((x, y) => x - y); return v[v.length >> 1]; };
(async () => {
  Tune.backFix(cv, []); assert.equal(med(1, 2, 2), 6430, "처음엔 부른 그대로"); assert.equal(med(1, 2, 3), 6400);
  Tune.openFull(null, cv, () => Tm, () => 3, (t) => { Tm = t; }, o); await W(400); assert.ok(st().advOn, "메인 = 고급");
  hit(".tfBackB"); await W(150); assert.ok(st().backE && !st().advOn && !st().onTime && cvNow() === cv._bk, "화음 = 고치는 대상");
  await tap(64); assert.ok($(".tfFix") && !$("[data-raw]"), "화음 음 창"); assert.equal(r.bk.length, 0, "열기만 해선 안 바뀜");
  hit("[data-fit]"); await W(550); assert.deepEqual(r.bk.map((f) => f.midi), [64], "이 음에 맞춤(같은 음도 기록)"); await W(50); assert.ok(Math.abs(med(1, 2, 2) - 6400) < 2, "선 = 맞춘 높이 " + med(1, 2, 2));
  hit('[data-d="1"]'); await W(550); assert.deepEqual(r.bk.map((f) => f.midi), [65]); assert.ok(Math.abs(med(1, 2, 2) - 6500) < 2); assert.equal(med(2.4, 3.4, 2), 6530, "다른 화음 음은 그대로"); assert.equal(r.fx.length, 0, "메인 고침 없음");
  hit('[data-d="-1"]'); await W(550); assert.deepEqual(r.bk.map((f) => f.midi), [64], "돌아와도 고침으로 남음");
  hit("[data-cut]"); await W(100); assert.equal(r.bk.length, 2, "나누기"); assert.ok(r.bk.every((f) => !f.cut && f.midi === 64)); hit("[data-merge]"); await W(100); assert.equal(r.bk.length, 1, "합치기");
  hit("[data-r]"); await W(50); $('.tfCfm [data-cf="1"]').click(); await W(100); assert.equal(r.bk.length, 0, "되돌리기 = 부른 그대로"); assert.equal(med(1, 2, 2), 6430);
  hit('[data-d="1"]'); await W(600); const keep = JSON.stringify(r.bk);
  hit(".tfBackB"); await W(150); assert.ok(!st().backE && st().advOn && st().onTime && cvNow() === cv, "메인으로"); assert.ok(cv._bkO.pts === cv._bk.pts, "핑크 줄 = 고친 화음"); assert.equal(JSON.stringify(r.bk), keep);
  await tap(62); st().stepSel(1); await W(600); assert.deepEqual(r.fx.map((f) => f.midi), [63]); assert.equal(JSON.stringify(r.bk), keep, "메인을 고쳐도 화음은 그대로");
  hit('[data-ur="-1"]'); await W(200); assert.ok(!st().backE && !r.fx.length && JSON.stringify(r.bk) === keep, "↶ = 메인 고침만");
  hit('[data-ur="-1"]'); await W(200); assert.ok(st().backE && !r.bk.length, "↶ = 화음 고침, 화음 화면으로"); assert.equal(med(1, 2, 2), 6430);
  hit('[data-ur="1"]'); await W(200); assert.ok(st().backE && JSON.stringify(r.bk) === keep, "↷"); assert.ok(Math.abs(med(1, 2, 2) - 6500) < 2);
  w.eval("document.querySelectorAll('#tuneFs .tfX').forEach((b) => b.isConnected && b.click())"); await W(100); assert.ok(!doc.getElementById("tuneFs"), "닫기"); assert.deepEqual(warn, []);
  // 지문: 화음 고침이 없으면 예전과 같은 값
  const g = T.slice(T.indexOf("const mkBackFx = "), T.indexOf("let mkLastGain = ")), S = new Function(g + "; return { mkEditsSig, mkFxKeys };")(), q = { target_fixes: [{ t0: 1, t1: 2, midi: 60 }] };
  const old = JSON.stringify({ f: q.target_fixes, t: [], n: null, o: [], e: null }).split("").reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7).toString(36); assert.equal(S.mkEditsSig(q), old); assert.notEqual(S.mkEditsSig({ ...q, backing: { target_fixes: q.target_fixes } }), old);
  // 미리듣기: 고친 자리만 바뀌고 나머지 화음은 샘플까지 그대로
  const cutT = (a, b) => { const i = T.indexOf(a), k = T.indexOf(b, i); assert.ok(i > 0 && k > i, a); return T.slice(i, k); }, sr = 8000, n = sr * 12, x = Float32Array.from({ length: n }, (_, i) => 0.3 * Math.sin(2 * Math.PI * 329.6 * i / sr));
  const api = new Function("Tune", "mkPv", cutT("function pvBins(", "// (11/03 13:08 사용자 승인) 타이밍·길이 미리듣기") + cutT("function pvRawPaste(", "\nfunction pvAdvPlan").replace(/const PVP = [\s\S]*/, "") + cutT("const PV_LK = ", "function pvExactAdv") + cutT("function mkBackCv(", "async function mkBackApply") + "; const PV_C2HZ = (c) => 440 * 2 ** ((c - 6900) / 1200), PVP = { state: 'fail' }; return { mkBackMake, mkBackCv };");
  const A = api(Tune, { adv: [], advG: {} }), src = { sampleRate: sr, length: n, getChannelData: () => x }, y = await A.mkBackMake(src, A.mkBackCv(cv._bk), [{ t0: 1, t1: 2, midi: 66 }], () => false);
  let out = 0, inn = 0; for (let i = 0; i < n; i++) { const d = Math.abs(y[i] - x[i]), t = i / sr; if (t < 0.91 || t > 2.09) out = Math.max(out, d); else inn = Math.max(inn, d); } assert.equal(out, 0); assert.ok(inn > 0.05, "고친 자리는 바뀜 " + inn);
  // (12/14 사용자 '화음 보정창도 메인과 똑같이') 타이밍·디테일: 옮긴 화음은 새 자리에서 들리고, 볼륨은 옮긴 자리에, 나머지는 샘플까지 그대로
  { const X2 = Float32Array.from({ length: n }, (_, i) => { const t = i / sr; return (t >= 1 && t < 2) || (t >= 2.4 && t < 3.4) || (t >= 4 && t < 5) ? 0.3 * Math.sin(2 * Math.PI * 329.6 * t) : 0; }), s2 = { sampleRate: sr, length: n, getChannelData: () => X2 };
    const full = new Function("Tune", "TuneAdv", "mkPv", cutT("function pvBins(", "// (11/03 13:08 사용자 승인) 타이밍·길이 미리듣기") + cutT("function pvWarp(", "// (11/06 사용자 '음색도 폰에서')") + cutT("function pvTimeRegs(", "// (11/03 03:00") + cutT("function pvRawPaste(", "\nfunction pvAdvPlan").replace(/const PVP = [\s\S]*/, "") + cutT("const PV_LK = ", "function pvExactAdv") + cutT("async function pvPostAudio(", "// ── 대기 없는") + cutT("function mkBackCv(", "async function mkBackApply") + "; const PV_C2HZ = (c) => 440 * 2 ** ((c - 6900) / 1200), PVP = { state: 'fail' }; return { mkBackMake, mkBackCv, mkBackKey };")(Tune, w.TuneAdv, { adv: [], advG: {} });
    const rms = (y, a, b) => { let e = 0; for (let i = Math.round(a * sr); i < b * sr; i++) e += y[i] * y[i]; return Math.sqrt(e / ((b - a) * sr)); }, E = { te: [{ t0: 2.4, t1: 3.4, nt0: 2.7, nt1: 3.7 }], ne: { notes: [{ t0: 2.4, t1: 3.4, gain_db: -12 }], global: {} } };
    const a1 = await full.mkBackMake(s2, full.mkBackCv(cv._bk), [], () => false, { te: E.te }), a2 = await full.mkBackMake(s2, full.mkBackCv(cv._bk), [], () => false, E);
    assert.ok(rms(a1, 2.42, 2.6) < 0.03 && rms(a1, 3.45, 3.65) > 0.15, "옮긴 자리 " + rms(a1, 2.42, 2.6) + " " + rms(a1, 3.45, 3.65)); assert.ok(Math.abs(20 * Math.log10(rms(a2, 2.85, 3.6) / rms(a1, 2.85, 3.6)) + 12) < 0.5, "볼륨은 옮긴 자리에"); for (let i = 0; i < 1.9 * sr; i++) assert.ok(a2[i] === X2[i] || Math.abs(a2[i] - X2[i]) < 1e-6);
    // 어택(서버와 같은 식) · 시간표가 조금만 달라도 다른 소리(캐시)
    const soft = await full.mkBackMake(s2, full.mkBackCv(cv._bk), [], () => false, { ne: { notes: [{ t0: 2.4, t1: 3.4, attack: -1 }], global: {} } }), hard = await full.mkBackMake(s2, full.mkBackCv(cv._bk), [], () => false, { ne: { notes: [{ t0: 2.4, t1: 3.4, attack: 1 }], global: {} } });
    assert.ok(rms(soft, 2.41, 2.45) < 0.4 * rms(X2, 2.41, 2.45) && rms(hard, 2.41, 2.44) > 1.3 * rms(X2, 2.41, 2.44) && Math.abs(rms(hard, 2.8, 3.2) - rms(X2, 2.8, 3.2)) < 1e-3, "어택");
    assert.equal(full.mkBackKey({ target_fixes: [{ midi: 60, t1: 2, t0: 1, _x: 3 }, { t0: 3, t1: 4, midi: 60, cut: true }] }), full.mkBackKey({ target_fixes: [{ t0: 1, t1: 2, midi: 60 }], note_edits: {} })); assert.notEqual(full.mkBackKey({ time_edits: E.te }), full.mkBackKey({})); }
  // 늦게 온 음정선·저장 순서·화음 파일 없음
  assert.ok(T.includes("gone = () => mkJob !== j || mkDuet !== duet0") && T.includes("if (gone()) return; const cv = JSON.parse(s);") && T.includes("if (gone()) return; const sumEl"));
  assert.ok(T.includes("while (j._wq && w_ !== j._wq)") && T.includes("const p = (j._wq || Promise.resolve()).then(() => mkSync())") && !/\bmkQ\.then/.test(T)); assert.ok(T.includes("duet.back_fixes && !mkDuet.back) { mkDuet = null;"));
  assert.ok(read("tune.js").includes("const O = (k && cv._bkO) || cv.back"), "보정 전 = 부른 화음 선");
  console.log("back-edit ok"); process.exit(0);
})().catch((e) => { console.error(e, warn); process.exit(1); });
