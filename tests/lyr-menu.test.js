// (12/15 사용자 '아래 가사창을 눌러서 가사 메뉴가 나오게 · 위의 가사 버튼은 없애도') 가사창 톡 = 메뉴 · 수정 끝 단추 · 수강생은 켜고 끄기만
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
const vv = w.visualViewport = { offsetTop: 0, height: 700, l: [], addEventListener(k, f) { this.l.push([k, f]); }, removeEventListener(k, f) { this.l = this.l.filter((x) => x[0] !== k || x[1] !== f); }, fire() { for (const x of this.l.slice()) if (x[0] === "resize") x[1](); } };
const P = Array.from({ length: 300 }, (_, i) => { const t = +(i * 0.04).toFixed(2), on = t >= 1 && t < 5; return [t, on ? 6030 : null, on ? 6000 : null, on ? 6000 : null]; });
const mkCv = () => ({ v: 2, fps: 25, key: { name: "C장조", tonic: 0, mode: "major" }, levels: [3], target: true, pts: P.map((p) => p.slice()), lyr: { lines: [[1, 3, [[1, "가나"], [2, "다라"]]], [3.2, 5, [[3.2, "마바"], [4, "사아"]]]] } });
const W = (ms) => new Promise((f) => setTimeout(f, ms)), $ = (s) => doc.querySelector("#tuneFs " + s), st = () => doc.getElementById("tuneFs")._st; let plays = 0, paused = true;
const tapAt = (x, y) => { for (const k of ["pointerdown", "pointerup"]) $(".tfCv").dispatchEvent(new w.PointerEvent(k, { bubbles: true, cancelable: true, clientX: x, clientY: y })); };
const tapLy = () => { const b = st()._lyrBox; assert.ok(b, "가사창"); tapAt(b.x + b.w / 2, b.y + b.h / 2); }, items = () => [...doc.querySelectorAll("#tuneFs .tfLyrMn button")].map((b) => b.textContent);
const base = { title: "x", paused: () => paused, play() { plays++; paused = false; }, pause() { plays++; paused = true; }, toggle() { plays++; }, mode: () => "p", setMode() {} };
(async () => {
  // 선생님
  let texts = 0; Tune.openFull(null, mkCv(), () => 1.5, () => 3, () => {}, { ...base, teacher: true, onFix: async () => {}, onLyrSave: async () => ({}), onLyrText: async () => { texts++; } }); await W(400);
  assert.ok(![...doc.querySelectorAll("#tuneFs .tfTop button")].some((b) => !b.hidden && b.textContent === "가사" && !b.classList.contains("tfLyrB")), "위 가사 버튼 없음"); assert.ok(st().lyrNote);
  plays = 0; tapLy(); assert.deepEqual(items(), ["음표 위 가사 끄기", "가사 수정", "가사 글꼴"]); assert.equal(plays, 0, "재생·멈춤 아님");
  $('[data-a="v"]').click(); assert.ok($(".tfLyrMn") && st().lyrNote, "여는 톡의 두 번째 신호는 무시"); await W(280); $('[data-a="v"]').click(); assert.ok(!$(".tfLyrMn") && !st().lyrNote && w.localStorage.getItem("tune_blk_lyr") === "0", "끔 · 기억");
  await W(60); tapLy(); assert.equal(items()[0], "음표 위 가사 켜기", "꺼도 가사창에서 다시 켬"); await W(280);
  $('[data-a="f"]').click(); assert.equal(items().length, 7); $('[data-f="jua"]').click(); assert.ok($(".tfLyrMn") && st().lyrNote && $('[data-f="jua"]').getAttribute("aria-checked") === "true", "글꼴은 목록을 둔 채 바뀜"); $(".tfLyrMn").click(); assert.ok(!$(".tfLyrMn"), "밖 톡 = 닫기");
  tapLy(); await W(280); $('[data-a="e"]').click(); await W(60); assert.ok(st().lyrEd && $(".tfLyrDn").textContent === "✓ 수정 끝" && $(".tfCvBox .tfLyrDn"), "수정 끝 단추"); tapLy(); await W(30); assert.ok($(".tfLyrT") && !$(".tfLyrMn"), "수정 중 가사창 톡 = 글 고치기"); 
  { const T_ = $(".tfLyrT"); assert.equal(T_.style.opacity, "0"); vv.height = 380; vv.fire(); assert.ok(T_.style.opacity === "" && parseInt(T_.style.top) + 60 + 8 === 380, "키보드 바로 위 " + T_.style.top); vv.height = 700; vv.fire(); assert.ok(parseInt(T_.style.top) + 68 <= st()._lyrBox.y + 1, "키보드가 없으면 가사창 위"); }
  $('.tfLyrT [data-c="0"]').click(); vv.fire(); assert.equal(vv.l.length, 0, "닫으면 듣기 끝");
  $(".tfLyrDn").click(); assert.ok(!st().lyrEd && !$(".tfLyrDn") && st().lyrNote, "수정 끝 = 수정만 끝");
  // 음을 고른 채 톡 = 고른 것만 닫음
  { const b = st().tbars[0], X = (b.x0 + b.x1) / 2, Y = b.y0 != null ? (b.y0 + b.y1) / 2 : b.y; await W(60); tapAt(X, Y); await W(100); assert.ok($(".tfFix"), "음 고름"); tapLy(); await W(50); assert.ok(!$(".tfFix:not(.tfDock)") && !$(".tfLyrMn")); tapLy(); assert.ok($(".tfLyrMn")); await W(280); $(".tfLyrMn").click(); }
  // 끌면 메뉴가 아님 · 가사창 밖 톡 = 메뉴 아님
  { const b = st()._lyrBox, f = $(".tfCv"), y = b.y + 10; for (const [k, x] of [["pointerdown", 300], ["pointermove", 200], ["pointerup", 200]]) f.dispatchEvent(new w.PointerEvent(k, { bubbles: true, cancelable: true, clientX: x, clientY: y })); assert.ok(!$(".tfLyrMn"), "밀기"); tapAt(300, b.y - 40); assert.ok(!$(".tfLyrMn"), "밖"); }
  doc.getElementById("tuneFs").remove();
  // 수강생: 켜고 끄기만 · 가사 없는 곡은 메뉴 없음
  Tune.openFull(null, mkCv(), () => 1.5, () => 3, () => {}, { ...base }); await W(400); tapLy(); assert.deepEqual(items(), ["음표 위 가사 끄기"]); await W(280); $('[data-a="v"]').click(); assert.ok(!st().lyrNote); 
  tapLy(); $('[data-a="v"]').dispatchEvent(new w.PointerEvent("pointerdown", { bubbles: true, pointerId: 9 })); $('[data-a="v"]').click(); assert.ok(st().lyrNote, "새로 누른 톡은 바로 됨"); doc.getElementById("tuneFs").remove();
  const c2 = mkCv(); delete c2.lyr; Tune.openFull(null, c2, () => 1.5, () => 3, () => {}, { ...base }); await W(300); assert.ok(!st().lyrMenu && !st()._lyrBox);
  assert.deepEqual(warn, []); console.log("ok lyr-menu"); process.exit(0);
})().catch((e) => { console.error(e, warn); process.exit(1); });
