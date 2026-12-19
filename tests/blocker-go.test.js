// (12/19 사용자 '막혀 있을 땐 해당 부분을 터치하면 바로 확인할 수 있게 이동') 공개를 막는 안내 = 누르면 그 칸으로(전달 창 닫고 · 접혀 있으면 펼치고 · 반짝)
const assert = require("assert"), { JSDOM } = require("jsdom"), T = require("./_teacher.js")().replace(/\r\n/g, "\n");
assert.ok(T.includes('go: "mission", msg: "이번 주 미션이 ‘미설정’') && T.includes('go: "fb", msg: "카톡 피드백 문구가 비어') && T.includes('ack: true, go: "ack"') && T.includes('if (!b.go) b.go = "fb";'), "막힘마다 갈 곳");
assert.ok(T.includes('class="chip todo blGo" data-blgo="${esc(b.go || "")}"') && T.includes('class="muted blGo" data-blgo="${esc(bl[0].go || "")}"') && T.includes('class="muted blGo" data-blgo="${esc(blo[0].go || "")}"'), "안내 문구를 누를 수 있게");
const code = T.slice(T.indexOf("function blockerGo(t) {"), T.indexOf('$("v2SendX").onclick = () => v2SheetClose();'));
const dom = new JSDOM(`<!doctype html><body class="v2send"><section class="pvCard fold" data-v2="mission"><button class="pvFold">접기</button></section><p class="muted blGo" data-blgo="mission">공개 전에 할 것</p></body>`, { runScripts: "outside-only", pretendToBeVisual: true }), w = dom.window;
w.HTMLElement.prototype.scrollIntoView = function () { this._scrolled = 1; };
w.eval(`const $ = (id) => document.getElementById(id); const toast = () => {}; let closed = 0; function v2SheetClose() { if (!document.body.classList.contains("v2send")) return false; document.body.classList.remove("v2send"); closed++; return true; }
document.querySelector(".pvFold").onclick = () => document.querySelector(".pvCard").classList.remove("fold");
${code}\nthis.X = { get closed() { return closed; } };`);
w.document.querySelector("[data-blgo]").click();
setTimeout(() => { const c = w.document.querySelector('[data-v2="mission"]');
  assert.ok(w.X.closed === 1 && c._scrolled && !c.classList.contains("fold") && c.classList.contains("blFlash"), "전달 창 닫고 미션 칸으로·펼치고·반짝");
  console.log("blocker go ok"); }, 400);
