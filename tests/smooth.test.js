// (12/11 사용자 '재생 화면 스크롤 버벅임') 폰처럼 재생 시각이 띄엄띄엄(80~250ms) 들어와도 그림 시각은 멈추거나 뒤로 가지 않고 고르게
const fs = require("fs"), assert = require("assert"), path = require("path");
const T = fs.readFileSync(path.join(__dirname, "..", "tune.js"), "utf8"), m = T.match(/  function mkSmooth\(paused\) \{[\s\S]*?\n  \}\n/);
assert.ok(m, "mkSmooth");
function sim(src, rate = 1, seed = 7) { let now = 0; const perf = { now: () => now }; const mk = new Function("performance", src + "return mkSmooth;")(perf), f = mk(() => false);
  let r = seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  let raw = 0, nextUp = 0, prev = null, stalls = 0, back = 0, maxErr = 0; const steps = [];
  for (let k = 0; k < 60 * 20; k++) { now = k * 1000 / 60; const truth = now / 1000 * rate;
    if (now >= nextUp) { raw = Math.max(0, truth - rnd() * 0.06); nextUp = now + 80 + rnd() * 170; }
    const v = f(raw); if (prev != null) { const d = v - prev; if (d <= 1e-6) stalls++; if (d < -1e-6) back++; if (k > 120) steps.push(d); } prev = v; if (k > 120) maxErr = Math.max(maxErr, Math.abs(v - truth)); }
  const mean = steps.reduce((a, b) => a + b, 0) / steps.length, sd = Math.sqrt(steps.reduce((a, b) => a + (b - mean) ** 2, 0) / steps.length);
  return { stalls, back, cv: sd / mean, maxErr }; }
for (const rate of [1, 0.75]) { const x = sim(m[0], rate);
  assert.strictEqual(x.back, 0, "뒤로 안 감"); assert.strictEqual(x.stalls, 0, "멈춤 없음 " + JSON.stringify(x));
  assert.ok(x.cv < 0.25, "프레임마다 움직이는 양이 고름 " + JSON.stringify(x)); assert.ok(x.maxErr < 0.15, "실제 재생 위치와 0.15초 안 " + JSON.stringify(x)); }
// (코덱스 [27] P1) 재생 중 0.3초 뒤로 옮기면 바로 맞춤
{ let now = 0; const f = new Function("performance", m[0] + "return mkSmooth;")({ now: () => now })(() => false); let v = 0;
  for (let k = 0; k < 120; k++) { now = k * 1000 / 60; v = f(Math.floor(now / 100) * 0.1); }
  now += 17; v = f(1.7); assert.ok(Math.abs(v - 1.7) < 0.02, "뒤로 옮김 바로 반영 " + v); }
console.log("smooth OK");
