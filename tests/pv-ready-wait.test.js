// (12/21) '방금 고친 곳 듣기' — 고친 소리가 아직이면 ⏳ 후 재생 · 듣는 트랙 우선 · 뒤길이 막대 범위
const assert = require("assert"), fs = require("fs"), path = require("path");
const T = fs.readFileSync(path.join(__dirname, "..", "tune.js"), "utf8"), H = fs.readFileSync(path.join(__dirname, "..", "teacher", "index.html"), "utf8");
// 1) pvReadyRange 동작 — 함수만 떼어 가짜 상태로 실행
const grab = (src, name) => { const i = src.indexOf("function " + name + "("); assert.ok(i >= 0, name); let d = 0, j = src.indexOf("{", i); for (; j < src.length; j++) { if (src[j] === "{") d++; else if (src[j] === "}" && --d === 0) break; } return src.slice(i, j + 1); };
const mk = (st) => new Function("PVP", "mkTracks", "mkPv", "mkLastGain", grab(H, "pvLiveKey") + grab(H, "pvAud") + grab(H, "pvReadyRange") + "; return pvReadyRange;")(st.PVP, st.mkTracks, st.mkPv, st.mkLastGain);
const base = () => ({ PVP: { state: "ready", wait: [], cur: null, live: { p2: ["k1"] } }, mkTracks: { p1: { buf: 1 }, p2: { buf: 1 } }, mkPv: { prog: {}, fixes: [{}] }, mkLastGain: { p1: 0, p2: 1 } });
{ const s = base(); assert.strictEqual(mk(s)(10, 12), true, "할 일 없음 = 준비됨"); }
{ const s = base(); s.PVP.wait.push({ key: "k1", name: "p2", t0: 11, t1: 11.5 }); assert.strictEqual(mk(s)(10, 12), false, "듣는 트랙 구간 작업이 줄에 있음"); }
{ const s = base(); s.PVP.wait.push({ key: "k1", name: "p2", t0: 20, t1: 21 }); assert.strictEqual(mk(s)(10, 12), false, "듣는 트랙 줄이 다 끝나야 소리에 들어감(자리 상관없이)"); }
{ const s = base(); s.PVP.apPend = 1; assert.strictEqual(mk(s)(10, 12), false, "다 만들고 반영 직전"); }
{ const s = base(); s.mkPv.prog.p2 = { sr: 10, chunks: [[0, 100], [100, 200]], done: new Set([0]), fin: true, err: true }; assert.strictEqual(mk(s)(12, 13), true, "실패한 작업은 기다리지 않음"); }
{ const s = base(); s.PVP.wait.push({ key: "k1", name: "p1", t0: 11, t1: 11.5 }); s.PVP.live.p1 = ["k1"]; assert.strictEqual(mk(s)(10, 12), true, "안 듣는 트랙 작업은 기다리지 않음"); }
{ const s = base(); s.PVP.wait.push({ key: "old", name: "p2", t0: 11, t1: 11.5 }); assert.strictEqual(mk(s)(10, 12), true, "지나간(계획에 없는) 작업은 기다리지 않음"); }
{ const s = base(); s.PVP.cur = { key: "k1", name: "p2", t0: 11, t1: 11.5 }; assert.strictEqual(mk(s)(10, 12), false, "만드는 중"); }
{ const s = base(); s.mkPv.prog.p2 = { sr: 10, chunks: [[0, 100], [100, 200]], done: new Set([0]) }; assert.strictEqual(mk(s)(12, 13), false, "곡 전체 조각 남음"); assert.strictEqual(mk(s)(2, 3), true); }
{ const s = base(); s.PVP.state = "loading"; assert.strictEqual(mk(s)(10, 12), false, "엔진 불러오는 중 + 고친 것 있음"); s.mkPv.fixes = []; assert.strictEqual(mk(s)(10, 12), true, "고친 게 없으면 기다리지 않음"); }
// 2) 연결
assert.ok(H.includes("pvReady: (a, b) => pvReadyRange(a, b)"), "전체화면에 준비 확인 넘김");
assert.ok(H.includes("if (!pvReadyRange(at, at + 3))"), "재생도 구간 준비를 기다림");
assert.ok(H.includes("while (pvAud(name) && pvAudBusy(name))"), "안 듣는 트랙은 비켜 줌");
assert.ok(T.includes("o.pvReady(a, b)") && T.includes("고친 소리 만드는 중") && T.includes("PV_WAIT = 8000"), "듣기 버튼 ⏳");
// 3) 뒤길이 막대 범위: 앞길이로 늘린 만큼까지
assert.ok(T.includes('sc("뒤길이", tOut, { step: 0.02, min: -(L0 + 0.6), max: L0 + 0.6,'));
assert.ok(T.includes("const lo = Math.max(0.06, L0 * 0.3), hi = L0 * 2;"));
assert.ok(H.includes("job.fin = true; job.err = true;") && H.includes("pvNoWait: () => { mkPlay._w0 = 1; }") && T.includes("o.pvNoWait && o.pvNoWait()"));
console.log("pv-ready-wait ok");
// (12/21 사용자 '수정 후 처음 재생할 때 음이 끊기고 튐') 작업이 끝난 트랙만 다시 계산 · 바뀐 트랙만 갈아 끼움
assert.ok(H.includes("function pvStale(n) { const o = mkPv.orig[n]; if (o) o.sig = \"?\"; }"));
assert.ok(!/setTimeout\(\(\) => \{[^}]*for \(const o of Object\.values\(mkPv\.orig\)\) o\.sig = "\?"/.test(H.slice(H.indexOf("async function pvRunQ("), H.indexOf("function pvReadyRange("))), "다른 트랙까지 다시 쓰지 않음");
assert.ok(H.includes("if (ch && mkPlaying) for (const t of chT) mkSwapTracks(t);"), "바뀐 트랙만 갈아 끼움");
console.log("pv-stale ok");
