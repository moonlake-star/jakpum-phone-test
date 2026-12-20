// (12/20 사용자 '음을 고치고 바로 재생하면 고치기 전 소리, 7초쯤 뒤에야 고친 소리') 전체 보정 미리듣기:
//   음 하나를 고치면 그 조각만 다시 만들고(나머지는 그대로), 고친 조각을 재생 자리보다 먼저 만듦 · 이미 만든 소리를 되돌리지 않음
const assert = require("assert"), H = require("./_teacher.js")();
const cut = (a, b) => H.slice(H.indexOf(a), H.indexOf(b));
const code = cut("function pvProgStart(", "function pvSibP90(");
const made = [];
const S = { len: 40 * 100 };   // 표본 100Hz짜리 40초 가짜 소리
function mkBuf(n) { const d = new Float32Array(n); return { numberOfChannels: 1, length: n, sampleRate: 100, getChannelData: () => d }; }
const p0 = mkBuf(S.len), p1 = mkBuf(S.len);
let fixes = [{ t0: 30, t1: 31, midi: 60 }];
const env = {
  mkPv: { orig: {}, prog: null, cv: { fps: 25 }, advG: {}, adv: [] }, mkTracks: { p0: { buf: p0 }, p1: { buf: p1 } }, Tune: { col: () => 2 },
  PVP: { an: new Map(), state: "ready" }, PVP_CTX: 0.3, PV_PROG_CH: 2, mkPhone: null, mkPlaying: false, mkNow: () => 0,
  pvPraatLoad: async () => {}, pvOffExt: () => fixes, pvClusters: (f) => f, pvAdvPlan: () => null, pvAdvMaps: () => null,
  pvTotalBins: (cv, l, cls) => { const m = new Map(); for (const f of cls) for (let k = Math.round(f.t0 * 25); k < Math.round(f.t1 * 25); k++) m.set(k, f.midi); return m; },
  pvBadSpans: () => [], pvTimePlan: () => ({ sig: "", regs: [] }), pvSibP90: () => null, pvLevelRuns: () => [], pvSrc: (b, c, a, z) => new Float64Array(z - a),
  pvFtrue: () => undefined, pvGainRange: () => null, pvShiftAt: () => 0, pvAud: () => 0,
  PraatCore: { analyze: async (x) => ({ t: [0], f: [0] }), apply: async (x, sr, t, f, sh) => { made.push(1); return Float64Array.from(x); } },
};
const run = new Function(...Object.keys(env), code + "; return { pvProgStart, pvProgRun };")(...Object.values(env));
const tick = () => new Promise((f) => setTimeout(f, 20));
(async () => {
  run.pvProgStart("p1", "A"); await tick(); await tick();
  const n1 = made.length; assert.ok(n1 >= 20, "처음엔 곡 전체 조각을 만듦: " + n1);
  const j1 = env.mkPv.prog.p1; assert.ok(j1.fin, "다 만듦");
  // 15초 자리 음 하나 고침 → 그 조각(그리고 겹치는 이웃)만
  fixes = [{ t0: 30, t1: 31, midi: 60 }, { t0: 15, t1: 15.5, midi: 62 }];
  made.length = 0; const order = []; const ap0 = env.PraatCore.apply; env.PraatCore.apply = async (x, sr, t, f, sh) => { order.push(1); return ap0(x, sr, t, f, sh); };
  run.pvProgStart("p1", "B"); const j2 = env.mkPv.prog.p1; await tick(); await tick();
  assert.ok(j2.fin, "두 번째 작업 끝");
  assert.ok(made.length >= 1 && made.length <= 2, "고친 조각만 다시 만듦(1~2개): " + made.length);
  const c15 = j2.chunks.findIndex(([a, b]) => a <= 1500 && b > 1500); assert.ok(j2.done.has(c15), "고친 조각 완성");
  assert.ok(j2.done.size === j2.chunks.length, "나머지 조각도 완성 상태로 이어받음");
  // [검토] 구간 작업 끝에 표시가 '?'로 지워져도(같은 작업 다시 부름) 다음 고침은 여전히 그 조각만
  env.mkPv.orig.p1.sig = "?"; run.pvProgStart("p1", "B"); assert.ok(env.mkPv.orig.p1.sig === "FULLB", "같은 작업이면 표시 되살림");
  fixes = fixes.concat([{ t0: 5, t1: 5.4, midi: 64 }]); made.length = 0; run.pvProgStart("p1", "C"); await tick(); await tick();
  assert.ok(made.length >= 1 && made.length <= 2, "표시가 지워졌다 되살아난 뒤에도 고친 조각만: " + made.length);
  console.log("pv-prog-reuse ok", n1, made.length);
})().catch((e) => { console.error(e); process.exit(1); });
