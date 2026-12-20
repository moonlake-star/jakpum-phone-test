// (12/20 사용자 '여전히 수정 후 들어볼 때 소리 반영이 느려') 미리듣기 소리 만들기 줄: 지나간 상태는 건너뛰고, 듣는 트랙·방금 고친 음 먼저,
//   듣는 트랙이 다 되면 다른 트랙을 기다리지 않고 바로 반영
const assert = require("assert"), H = require("./_teacher.js")();
const code = H.slice(H.indexOf("function pvLiveKey("), H.indexOf("function pvPraatJob("));
const env = { PVP: { pend: new Map(), jobs: [], cache: new Map(), live: {}, flush() { env.flushed++; } }, mkPv: { orig: {}, focusT: null, focusAt: 0 }, mkLastGain: { p1: 0, p2: 1, p3: 0 }, mkNow: () => 0, applied: 0, flushed: 0 };
const pvApplyAll = () => { env.applied++; };
const f = new Function("PVP", "mkPv", "mkLastGain", "mkNow", "pvApplyAll", code + "; return { pvQueue, pvRunQ };")(env.PVP, env.mkPv, env.mkLastGain, env.mkNow, pvApplyAll);
const ran = [], job = (k) => async () => { ran.push(k); await new Promise((r) => setTimeout(r, 5)); };
(async () => {
  // 처음 작업 하나가 도는 사이에, ▲를 세 번 눌러 생긴 작업들 + 세 트랙
  env.PVP.live = { p1: ["a"], p2: ["a"], p3: ["a"] };
  f.pvQueue("a", "p2", 1, job("a"));
  env.PVP.live = { p1: ["p1-3"], p2: ["p2-1"], p3: ["p3-3"] };   // 중간 상태(p2-1)
  f.pvQueue("p1-1", "p1", 10, job("p1-1")); f.pvQueue("p2-1", "p2", 10, job("p2-1")); f.pvQueue("p3-1", "p3", 10, job("p3-1"));
  env.PVP.live = { p1: ["p1-3"], p2: ["p2-3"], p3: ["p3-3"] };   // 마지막 상태
  env.mkPv.focusT = 10; env.mkPv.focusAt = Date.now();
  f.pvQueue("p1-3", "p1", 10, job("p1-3")); f.pvQueue("p3-3", "p3", 10, job("p3-3")); f.pvQueue("far", "p2", 90, job("far")); f.pvQueue("p2-3", "p2", 10, job("p2-3"));
  env.PVP.live.p2.push("far");
  await new Promise((r) => setTimeout(r, 200));
  assert.deepStrictEqual(ran, ["a", "p2-3", "far", "p1-3", "p3-3"], "지나간 상태 건너뜀 · 듣는 트랙(p2)의 고친 음 먼저: " + ran);
  assert.ok(!ran.includes("p2-1") && !ran.includes("p1-1"), "중간 상태는 안 만듦");
  assert.strictEqual(env.PVP.pend.size, 0, "기다리는 일 없음");
  assert.ok(env.applied >= 2, "듣는 트랙이 끝나자마자 반영(다른 트랙 기다리지 않음)");
  console.log("pv-queue ok");
})().catch((e) => { console.error(e); process.exit(1); });
