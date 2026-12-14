// (12/14 사용자 '이 화면들에서도 업데이트 가능하게') 연습 천재·게임 목록 제목 줄의 업데이트 단추
const fs = require("fs"), A = require("assert"); const h = fs.readFileSync(__dirname + "/../pitch/index.html", "utf8");
A.ok(/<button id="updBtn"[^>]*>↻<\/button>\s*<button id="userBtn"/.test(h), "← 선생님 앱 옆에 있음");
const src = h.match(/const updParts = (.*);\r?\n/)[1], parts = eval(src), el = (tag, s, t) => ({ tagName: tag, getAttribute: () => s, textContent: t || "" }), doc = (a) => ({ querySelectorAll: () => a });
const isNew = (now, next) => { const n = new Set(parts(doc(now))); return parts(doc(next)).some((x) => !n.has(x)); };
const base = [el("SCRIPT", "../play.js?v=aaa"), el("SCRIPT", null, "let a=1"), el("STYLE", null, ".a{}")];
A.strictEqual(isNew([...base, el("STYLE", null, "나중에 붙은 모양"), el("SCRIPT", "../vdef/game.js?v=1")], base), false, "같은 버전이면 조용함(게임을 열어 늘어난 것은 무시)");
A.strictEqual(isNew(base, [el("SCRIPT", "../play.js?v=bbb"), ...base.slice(1)]), true, "스크립트 지문이 바뀜"); A.strictEqual(isNew(base, [base[0], el("SCRIPT", null, "let a=2"), base[2]]), true, "화면 코드가 바뀜");
A.ok(/updBtn'\)\.onclick = async \(\) => \{ if \(P\.running\)/.test(h), "기록 도전 중에는 안 바꿈"); A.ok(h.includes("gameLeave(); setLast({ ...CFG.last, v: 'game' }); setTimeout(() => location.replace(u), 300)"), "게임 목록으로 다시 열림");
console.log("pitch-update ok");
