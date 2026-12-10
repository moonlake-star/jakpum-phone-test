// (12/09 사용자 '첫 음이 좀 늦게 나옴 → 지연 고쳐 · 피아노를 아주 짧게 눌렀다 떼도 조금 서스테인')
const assert = require("assert"), fs = require("fs"), path = require("path");
const U = fs.readFileSync(path.join(__dirname, "..", "tune.js"), "utf8");
assert.ok(U.includes('document.getElementById("tuneFs")) { toneIdle(); return; }'), "보정 화면이 열려 있는 동안 소리 장치를 쉬게 하지 않음");
assert.ok(U.includes('if (toneCtx.state !== "running") toneCtx.resume().catch(() => {}); toneIdle();'), "화면 열 때 미리 깨움");
// 서스테인: 가짜 오디오로 toneOff 일정 확인
const src = U.match(/  function holdAt\(pr, t\) \{[^\n]*\n/)[0] + U.match(/  const TONE_MIN = [\s\S]*?\n  function toneOff\(\) \{[^\n]*\n[^\n]*\n/)[0];
const ev = [], gain = { cancelAndHoldAtTime: (t) => ev.push(["hold", t]), setTargetAtTime: (v, t, k) => ev.push(["target", v, t, k]) }, os = [{ stop: (t) => ev.push(["stop", t]) }];
const env = { toneWant: null, toneNow: { g: { gain }, os, t0: 10 }, toneCtx: { currentTime: 10.05 }, toneIdle: () => {} };
new Function("E", "let { toneWant, toneNow, toneCtx, toneIdle } = E; let toneQ = null, toneQT = null;" + src + "toneOff();")(env);
assert.deepStrictEqual(ev[0], ["hold", 10.3], "아주 짧게 눌러도 시작부터 0.3초는 울림");
assert.ok(ev[1][0] === "target" && ev[1][1] === 0 && ev[1][3] === 0.12, "그 뒤 부드럽게 사라짐");
assert.ok(ev[2][1] > 10.3 + 0.7, "소리 끝까지 멈추지 않음");
assert.ok(U.includes("toneNow = { g, os: [s_, ...os], m, at: performance.now(), t0: now };") && U.includes("toneNow = { g, os, m, at: performance.now(), t0: now };"));
console.log("tone-latency-sustain ok");
