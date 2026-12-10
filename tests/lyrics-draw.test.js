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
console.log("lyrics-draw ok");
