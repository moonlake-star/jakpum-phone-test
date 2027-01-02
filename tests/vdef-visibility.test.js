// 보컬 드래곤 렌더러를 실행해 공격·요괴·이름표 순서를 확인한다. 그림의 실제 대비는 별도 화면 검수.
const assert = require("node:assert/strict"), fs = require("node:fs"), vm = require("node:vm"), path = require("node:path");
const calls = [], bolts = [];
function canvas() {
  const c = {}, gradient = () => ({ addColorStop() {} });
  const pixels = (w, h) => ({ data: new Uint8ClampedArray(4 * w * h) });
  const ctx = new Proxy({
    createRadialGradient: gradient, createLinearGradient: gradient,
    createImageData: pixels, getImageData: (x, y, w, h) => pixels(w, h),
    fillText(name) { c.label = name; },
    drawImage(im) {
      if (c === screen && im.art === "bolt") bolts.push({ index: calls.length, alpha: ctx.globalAlpha, mode: ctx.globalCompositeOperation });
      if (c === screen) calls.push(im.label || im.art || "effect");
      else if (im.art) c.art = im.art;
    },
    fillRect(x, y, w, h) {
      if (c === screen) calls.push(w === 900 && h === 412 ? "overlay" : "rect");
    }
  }, { get: (obj, key) => obj[key] ?? (() => {}) });
  c.getContext = () => ctx;
  return c;
}
const screen = canvas();
class Picture {
  set src(url) { this.art = path.basename(url.split("?")[0], ".webp"); this.width = this.height = 20; this.onload(); }
}
const w = { document: { createElement: canvas }, Image: Picture };
w.window = w;
vm.createContext(w);
for (const file of ["config", "voice", "render"]) vm.runInContext(fs.readFileSync(path.join(__dirname, "../vdef", file + ".js"), "utf8"), w);

(async () => {
  for (const id of ["red", "gold", "blue"]) {
    const scene = w.VDef.createScene(screen, { base: "", ver: 1 });
    scene.setHero(false); scene.setDragon(id);
    await scene.loadPlay(id);
    const mob = { kind: "wisp", seed: 0, lane: 0, x: .45, hp: 20, max: 25, knock: .16 };
    const boss = { ...mob, kind: "boss", x: .65 };
    const eng = { S: { enemies: [mob, boss, { ...mob, hp: 0 }] } };
    const beam = id === "red";
    scene.on(beam ? { type: "beam", on: true } : { type: "fire", kind: id, tier: 3 });
    calls.length = bolts.length = 0;
    scene.frame(.18, { eng, E: 0, beam, low: true });
    const body = calls.indexOf("e_boss"), note = calls.lastIndexOf("e_note");
    const bolt = calls.lastIndexOf("bolt"), overlay = calls.lastIndexOf("overlay");
    assert.ok(body >= 0 && note > body && bolts.some(b => b.index < body && b.alpha > .5), id + " 주 공격은 요괴 뒤");
    if (!beam) {
      const strength = id === "gold" ? .8 : .68;
      assert.ok(Math.abs(Math.max(...bolts.map(b => b.alpha)) - strength) < 1e-6, id + " 발사 광량");
    }
    const front = bolts.filter(b => b.index > note);
    assert.ok(front.some(b => b.alpha > 0), id + " 요괴 위로 불꽃 결이 지나감");
    assert.ok(front.every(b => b.mode === "source-over" && b.alpha <= (id === "blue" ? .052 : id === "gold" ? .12 : .16)), id + " 앞쪽 결은 옅게");
    assert.ok(overlay > bolt && calls.indexOf("무대공포") > overlay && calls.indexOf("음정불안") > overlay, id + " 화면 효과 앞에 이름");
    assert.equal(calls.filter(k => k === "음정불안").length, 1, "처치한 요괴 이름은 숨김");
    assert.ok(Math.abs(mob.knock - .144) < 1e-9, "반동은 한 프레임에 한 번만 적용");
    calls.length = bolts.length = 0;
    eng.S.enemies.length = 0;
    scene.frame(.02, { eng, E: 0 });
    assert.ok(!calls.includes("무대공포") && !calls.includes("음정불안"), "이전 프레임의 이름표가 남지 않음");
    scene.clear();
    calls.length = bolts.length = 0;
    eng.S.enemies.push(mob);
    scene.frame(.02, { eng, E: 0 });
    assert.equal(bolts.length, 0, "장면 초기화 뒤 불꽃 잔상이 남지 않음");
  }
  console.log("vdef-visibility ok");
})().catch(e => { console.error(e); process.exitCode = 1; });
