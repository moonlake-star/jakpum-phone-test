// (11/05 사용자) 비브라토: 느리거나 음정이 흔들리는 초보도 콤보가 이어지게(가짜 목소리를 실제 판정 코드에 넣어 확인)
const fs = require("fs"), assert = require("assert");
const t = fs.readFileSync(__dirname + "/../pitch/index.html", "utf8");
assert.ok(t.includes("VIB_GRACE = 600") && t.includes("SLOW_Q = .5,") && t.includes("now - V.lastExtT > 500"), "느슨한 기준 상수");
const a = t.indexOf("const VLV = {"), b = t.indexOf("const VM = {");
const pre = `const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const mkEl=()=>new Proxy(function(){}, {get:(o,k)=>k==='classList'?{toggle(){},add(){},remove(){}}:k==='style'?{}:k==='querySelectorAll'?()=>[]:k==='textContent'?'':mkEl(), set:()=>true, apply:()=>mkEl()});
const $=()=>mkEl(); const document={querySelectorAll:()=>[]}; const CFG={vw:1,vgd:1,vstv:3,vst:{},vgr:{}}; const C={mode:'vib'}; let cur='practice'; const GAME=false;
const P={an:{fftSize:2048},ctx:{sampleRate:48000},sfxUntil:0,earphone:true,mon:true,cal:false,target:null,H:600,W:400,toneUntil:0,running:false,cues:[]};
const popBanner=()=>{}; const sfx=()=>{}; const saveCfg=()=>{}; const flash=()=>{}; const burst=()=>{}; const toast=()=>{}; function fireVib(){}
const VOICE_RC={}; const BREATH_MS=1300, SCOOP_MS=700; const scaleCfg=()=>({g:'m'}); const actx=()=>{throw 0}; const pianoOut=()=>{}; const PIANO_W=60; const renderCourseUI=()=>{}; const cache={};`;
const env = new Function(pre + "\n" + t.slice(a, b) + "\nreturn {V,vibTick,vibReset};")();
function run({ rate, ext, jit = 0, drift = 0, seed = 1 }) {
  const { V, vibTick, vibReset } = env; vibReset(); Object.assign(V, { root: 48, lastRoot: 48, cueUntil: 0, lastAn: 0, lastT: 0, tr: [], buf: [], s: { cyc: 0, ok: 0, best: 0, sR: 0, sE: 0, lv: {} } });
  let s = seed; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }, gauss = () => { let u = 0; for (let i = 0; i < 6; i++) u += rnd(); return (u - 3) / .7071; };
  let base = 60, now = 5000, mx = 0;
  for (let ms = 0; ms < 14000; ms += 1000 / 60) { now += 1000 / 60; base += gauss() * drift * Math.sqrt(1 / 60) / 100; vibTick(now, 1000 / 60, base + ext / 100 * Math.sin(2 * Math.PI * rate * ms / 1000) + gauss() * jit / 100); mx = Math.max(mx, V.streak); }
  return mx;
}
const med = (o) => [1, 2, 3, 4, 5].map(i => run({ ...o, seed: i * 11 + 3 })).sort((x, y) => x - y)[2];
// 느리거나 흔들려도 성공의 맛(이전 기준: 1·4·7·2·10)
assert.ok(med({ rate: 1.5, ext: 35, jit: 30 }) >= 5, "아주 느림(1.5Hz)·흔들림");
assert.ok(med({ rate: 2, ext: 35, jit: 30 }) >= 15, "느림(2Hz)·흔들림");
assert.ok(med({ rate: 3, ext: 35, jit: 30 }) >= 25, "3Hz·흔들림");
assert.ok(med({ rate: 3, ext: 25, jit: 15 }) >= 25, "폭이 좁은 초보");
assert.ok(med({ rate: 2, ext: 50, jit: 15, drift: 50 }) >= 15, "음정이 흘러가는 초보");
// 보통 실력은 그대로, 엉뚱한 소리는 여전히 안 됨
assert.ok(med({ rate: 5.5, ext: 50 }) >= 60, "보통 실력 그대로");
assert.strictEqual(med({ rate: 3, ext: 100 }), 0, "너무 넓음은 안 됨");
assert.strictEqual(med({ rate: 3, ext: 10 }), 0, "너무 좁음은 안 됨");
assert.strictEqual(med({ rate: 3, ext: 0, jit: 10 }), 0, "비브라토 없는 일정한 소리는 안 됨");
assert.ok(med({ rate: 3, ext: 0, jit: 20, drift: 30 }) <= 3, "조금 흘러가는 일정한 소리는 거의 안 됨");
assert.ok(med({ rate: .3, ext: 150, jit: 10 }) <= 1, "아주 느린 음정 오르내림은 비브라토 아님");
// (12/06 사용자 '비브라토에도 숨쉬기·첫음정 봐주기') 연속 중 숨(gap초) 쉬고, 다시 낼 때 scoop(아래에서 3반음 올라옴)
function breath(gap, scoop = true) {
  const { V, vibTick, vibReset } = env; vibReset(); Object.assign(V, { root: 48, lastRoot: 48, cueUntil: 0, lastAn: 0, lastT: 0, tr: [], buf: [], s: { cyc: 0, ok: 0, best: 0, sR: 0, sE: 0, lv: {} } });
  let now = 5000, before = 0, minAfter = 1e9, end = 0; const dt = 1000 / 60;
  for (let ms = 0; ms < 6000; ms += dt) { now += dt; vibTick(now, dt, 60 + .5 * Math.sin(2 * Math.PI * 5.5 * ms / 1000)); }
  before = V.streak;
  for (let ms = 0; ms < gap * 1000; ms += dt) { now += dt; vibTick(now, dt, null); }
  for (let ms = 0; ms < 4000; ms += dt) { now += dt; const sc = scoop && ms < 500 ? -3 * (1 - ms / 500) : 0; vibTick(now, dt, 60 + sc + .5 * Math.sin(2 * Math.PI * 5.5 * ms / 1000)); if (ms > 50) minAfter = Math.min(minAfter, V.streak); }
  end = V.streak; return { before, minAfter, end };
}
let b1 = breath(1.0);
assert.ok(b1.before >= 20 && b1.minAfter >= b1.before && b1.end > b1.before, "1초 숨 + 아래에서 올라오는 첫음: 연속 이어감 " + JSON.stringify(b1));
let b2 = breath(1.6);
assert.ok(b2.minAfter < b2.before, "1.3초 넘게 쉬면 새로 " + JSON.stringify(b2));
assert.ok(t.includes("if (V.streak > 0 && now - V.lastT < BREATH_MS) vibPause(now)") && t.includes("if (now - V.resumeAt < SCOOP_MS) { V.lastT = now; return; }") && t.includes("drawBreath(now, nowX);   // (12/06"), "숨쉬기·첫음 봐주기·고리 표시");
console.log("vib-lenient: ok");
