// (12/10 사용자 '가사를 띄워 줄 수 있어?') 크게 보기 그래프 아래쪽에 가사: 지금 줄 + 다음 줄, 가사 없으면 아무것도 안 그림
const fs = require("fs"), vm = require("vm"), assert = require("assert");
const texts = [];
const g = new Proxy({}, { get: (o, k) => k === "fillText" ? (s) => texts.push(String(s)) : k === "measureText" ? (s) => ({ width: String(s).length * 8 }) : k in o ? o[k] : () => ({ addColorStop() {} }), set: (o, k, v) => { o[k] = v; return true; } });
const ctx = { window: {}, document: { createElement: () => ({ style: {}, getContext: () => g }), head: { appendChild() {} }, getElementById: () => null, addEventListener() {} }, console, setTimeout: () => 0, clearTimeout: () => {}, devicePixelRatio: 1, performance, localStorage: { getItem: () => null, setItem() {} } };
ctx.globalThis = ctx; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(__dirname + "/../tune.js", "utf8"), ctx);
const T = ctx.Tune; assert.ok(T && T.draw, "Tune.draw");
const pts = []; for (let i = 0; i < 500; i++) pts.push([i * 0.02, 6000 + (i % 50), 6000, 6000, 6000]);
const el = { getContext: () => g, clientWidth: 400, clientHeight: 600, width: 0, height: 0 };
const lyr = { lines: [[1, 3, [[1, "사랑했던"], [2, "날들"]]], [3.5, 6, [[3.5, "다시"], [4.5, "오지"], [5, "않아"]]]] };
T.draw(el, { fps: 50, scale: [0, 2, 4, 5, 7, 9, 11], pts, lyr }, 2.2, 0, { full: true });
assert.ok(texts.includes("사랑했던") && texts.includes("날들"), "지금 줄 낱말");
assert.ok(texts.includes("다시 오지 않아"), "다음 줄 흐리게");
texts.length = 0; T.draw(el, { fps: 50, scale: [0, 2, 4, 5, 7, 9, 11], pts }, 2.2, 0, { full: true });
assert.ok(!texts.includes("사랑했던"), "가사 없으면 안 그림");
texts.length = 0; T.draw(el, { fps: 50, scale: [0, 2, 4, 5, 7, 9, 11], pts, lyr }, 2.2, 0, { full: true, lyrOff: true });
assert.ok(!texts.includes("사랑했던"), "lyrOff");
// (12/10 사용자 '다음 줄 미리 대기 · 윗줄 끝나자마자 안 사라짐 · 빈 텀 없이 · 상자 깜빡임 없이')
const D = (t) => { texts.length = 0; T.draw(el, { fps: 50, scale: [0, 2, 4, 5, 7, 9, 11], pts, lyr: lyr3 }, t, 0, { full: true }); return texts.slice(); };
const lyr3 = { lines: [[1, 3, [[1, "사랑했던"], [2, "날들"]]], [3.5, 6, [[3.5, "다시"], [4.5, "오지"], [5, "않아"]]], [20, 22, [[20, "끝"], [21, "줄"]]]] };
let x = D(0.2); assert.ok(x.includes("사랑했던") && x.includes("다시 오지 않아"), "첫 줄 전: 첫 줄 위·다음 줄 아래 대기");
x = D(2.6); assert.ok(x.includes("사랑했던") && x.includes("다시 오지 않아"), "윗줄 끝나도 다음 줄 시작 전까지 그대로");
x = D(3.4); assert.ok(x.includes("다시") && x.includes("끝 줄"), "다음 줄 시작 직전 올라오고 그다음 줄 대기");
x = D(12); assert.ok(!x.includes("끝") && !x.includes("다시"), "긴 간주(줄 끝 3초 뒤): 가사 숨김(12/19 코덱스 안)");
x = D(19); assert.ok(x.includes("끝"), "긴 간주 뒤 다음 줄 1.3초 앞부터 다시");
x = D(24); assert.ok(x.includes("끝"), "마지막 줄 끝 3초 안은 그대로");
x = D(30); assert.ok(!x.includes("끝"), "마지막 줄 끝 3초 뒤 숨김");
{ const lyrF = { lines: [[30.3, 33, [[30.3, "첫줄"]]], [34, 36, [[34, "둘째"]]]] }; const F_ = (t) => { texts.length = 0; T.draw(el, { fps: 50, scale: [0, 2, 4, 5, 7, 9, 11], pts, lyr: lyrF }, t, 0, { full: true }); return texts.slice(); };
  assert.ok(!F_(10).includes("첫줄") && !F_(10).includes("둘째"), "첫 줄 전(1.3초 앞보다 이전): 가사 안 띄움");
  assert.ok(F_(29.1).includes("첫줄"), "첫 줄 1.3초 앞부터 띄움"); }
{ texts.length = 0; const lyrX = { lines: [[3.5, 6, [[3.5, "둘째"]]], [1, 3, [[1, "첫째"]]]] }; T.draw(el, { fps: 50, scale: [0, 2, 4, 5, 7, 9, 11], pts, lyr: lyrX }, 1.5, 0, { full: true }); assert.ok(texts.includes("첫째") && texts.includes("둘째"), "뒤섞인 줄도 시작 순서대로"); }
// (12/10 사용자 '0.5초 더 당겨 · 올라오는 애니') 줄 바뀜 = 0.75초 앞 · 바뀌는 0.6초 동안 옛 윗줄·새 줄·그다음 줄 셋 다 그림
x = D(2.85); assert.ok(x.includes("사랑했던") && x.includes("다시") && x.includes("끝 줄"), "올라오는 중: 옛 윗줄도 흐려지며 같이");
x = D(3.5); assert.ok(!x.includes("사랑했던") && x.includes("다시"), "애니 끝나면 옛 윗줄 없음");
console.log("lyrics-draw ok");
// (12/10 사용자 '44로 · 테두리로 조금 두껍게') 가사 글꼴: 앱 안 OFL 부분 글꼴 · 받기 전·실패면 기본 글꼴 · 같은 색 테두리
{ const src = fs.readFileSync(__dirname + "/../tune.js", "utf8");
  assert.ok(fs.existsSync(__dirname + "/../fonts/lyrics-dasi-sijaghae.woff2") && fs.existsSync(__dirname + "/../fonts/LICENSE-나눔손글씨.txt"), "글꼴·라이선스 파일");
  assert.ok(src.includes('new URL("fonts/lyrics-dasi-sijaghae.woff2", s)') && src.includes("g.strokeStyle = g.fillStyle; g.strokeText(s_, x, yy)"), "글꼴 받기·테두리");
  console.log("lyrics font ok"); }
// (12/10 사용자 '여전히 아래 가사가 늦게 올라오는') 윗줄 끝 + 0.3초면 다음 줄 시작 전이라도 올라옴(틈 4초 미만)
{ const lyrG = { lines: [[1, 2, [[1, "첫줄"]]], [5, 7, [[5, "둘째줄"]]], [7.5, 9, [[7.5, "셋째"]]]] };
  const E = (t) => { texts.length = 0; T.draw(el, { fps: 50, scale: [0, 2, 4, 5, 7, 9, 11], pts, lyr: lyrG }, t, 0, { full: true }); return texts.slice(); };
  let y_ = E(3.5); assert.ok(y_.includes("첫줄") && !y_.includes("셋째"), "다음 줄 1.3초 앞 전엔 그대로(줄 끝은 안 씀)");
  y_ = E(3.8); assert.ok(y_.includes("둘째줄") && y_.includes("셋째"), "다음 줄 1.3초 앞부터 올라옴");
  { const lyrH = { lines: [[1, 2, [[1, "가"], [1.9, "나"]]], [2.3, 4, [[2.3, "다음"]]]] }; texts.length = 0; T.draw(el, { fps: 50, scale: [0, 2, 4, 5, 7, 9, 11], pts, lyr: lyrH }, 1.95, 0, { full: true });
    assert.ok(texts.includes("나") && texts.includes("다음"), "마지막 낱말 시작 직후엔 아직(최소 0.3초 앞까지 기다림)"); }
  console.log("early rise ok"); }
// (12/10 사용자 '그대만을이 미리 지나갔다 멈췄다 다시') 글자 경계 = 낱말 안 실제 음 시작
{ const src = fs.readFileSync(__dirname + "/../tune.js", "utf8"), m = src.match(/function lyrOnsets[\s\S]*?\n  }\n  function charProg[\s\S]*?\n  }\n/);
  assert.ok(m, "charProg 있음"); const F = new Function(m[0] + "return charProg;")();
  const pts = []; for (let t = 0; t < 4; t += 0.02) { if (t > 1.95 && t < 2.1) continue; pts.push([+t.toFixed(2), 6000, 6000, t < 1 ? 6000 : t < 3 ? 6200 : 6400]); }   // 음 시작: 0, 1.0(정음 바뀜), 2.1(끊긴 뒤), 3.0
  const cv = { pts, target: true, levels: [1] };
  assert.ok(Math.abs(F(cv, 0, 4, 4, 0.99) - 0.99) < 0.05, "첫 음 동안 첫 글자");
  assert.ok(Math.abs(F(cv, 0, 4, 4, 2.05) - 1.95) < 0.1, "둘째 음(1.0~2.1) 끝 무렵 둘째 글자 거의 참");
  assert.ok(F(cv, 0, 4, 4, 3.5) > 3.4 && F(cv, 0, 4, 4, 3.5) < 3.6, "넷째 음 절반");
  assert.ok(Math.abs(F({ pts: [] }, 0, 4, 4, 2) - 2) < 0.01, "음 정보 없으면 고르게");
  console.log("char onset ok"); }
// (12/10 사용자 '가사창과 이 버튼도 겹치네') 아래쪽 단추는 가사 상자 위로
{ const src = require("fs").readFileSync(require("path").join(__dirname, "..", "tune.js"), "utf8");
  for (const k of ["const lyrTop = full && cv.lyr", "Y = abvL(T + HP - 46, H_)", "Y = abvL(T + HP - 42, H_)", "Y = abvL(Math.round(T + HP * 0.68) + 4, R + CHIP_H)", "yh = abvL(T + HP * 0.78, 24 + CHIP_H)", "pvE.style.bottom = bt + \"px\""]) require("assert").ok(src.includes(k), k); }
// (12/10 사용자) '반음 높게/낮게' 말풍선 뺌 · 피드백 칸 줄 고정 · 가사 상자 위
{ const src = require("fs").readFileSync(require("path").join(__dirname, "..", "tune.js"), "utf8");
  require("assert").ok(!src.includes("const s = sangLabel(d)") && !src.includes("st.sangAt"));
  for (const k of ["rows[k_] = used.includes(1) ? 0 : 1", "const y = rowOf(n) === 1", "Math.min(T + H, st._lyrTop)"]) require("assert").ok(src.includes(k), k); }
// (12/11 사용자 시안 A) 피드백 말풍선 = 음정선 빈 쪽 · 자리 고정 · 점선
{ const src = require("fs").readFileSync(require("path").join(__dirname, "..", "tune.js"), "utf8");
  for (const k of ["act: ai >= 0, zone: needZ ? zone : null })", "(st._popEdge || (st._popEdge = {}))[h.k] = yy", "st._popEdge = {}"]) require("assert").ok(src.includes(k), k); }
// (12/11 사용자) 피드백 상자 맨 위 고정 · 그래프 미리 비켜 줌 · 안내 막대 없앰
{ const src = require("fs").readFileSync(require("path").join(__dirname, "..", "tune.js"), "utf8");
  for (const k of ["yy = stackY + 6 + eh; stackY = yy;", "st.resS = st.resS == null ? add", "const cmp = (hi - lo) * 0.06; lo -= cmp", "lo -= ex; hi += ex; }", "음표를 누르면 아래에 음정·타이밍을 고치는 창이 떠요"]) require("assert").ok(src.includes(k), k);
  require("assert").ok(!src.includes('<p class="tfDockMsg">음표를 누르면 여기서')); }
