// (12/14 사용자 '이 화면들에서도 업데이트 가능하게') 연습 천재·게임 목록 제목 줄의 업데이트 단추
const fs = require("fs"), A = require("assert"); const h = fs.readFileSync(__dirname + "/../pitch/index.html", "utf8");
A.ok(/<button id="updBtn"[^>]*>↻<\/button>\s*<button id="userBtn"/.test(h), "← 선생님 앱 옆에 있음");
const src = h.match(/const updParts = (.*);\r?\n/)[1], parts = eval(src), el = (tag, s, t) => ({ tagName: tag, getAttribute: () => s, textContent: t || "" }), doc = (a) => ({ querySelectorAll: () => a });
const isNew = (now, next) => { const n = new Set(parts(doc(now))); return parts(doc(next)).some((x) => !n.has(x)); };
const base = [el("SCRIPT", "../play.js?v=aaa"), el("SCRIPT", null, "let a=1"), el("STYLE", null, ".a{}")];
A.strictEqual(isNew([...base, el("STYLE", null, "나중에 붙은 모양"), el("SCRIPT", "../vdef/game.js?v=1")], base), false, "같은 버전이면 조용함(게임을 열어 늘어난 것은 무시)");
A.strictEqual(isNew(base, [el("SCRIPT", "../play.js?v=bbb"), ...base.slice(1)]), true, "스크립트 지문이 바뀜"); A.strictEqual(isNew(base, [base[0], el("SCRIPT", null, "let a=2"), base[2]]), true, "화면 코드가 바뀜");
A.ok(/updBtn'\)\.onclick = async \(\) => \{ if \(P\.running\)/.test(h), "기록 도전 중에는 안 바꿈"); A.ok(h.includes("gameLeave(); setLast({ ...CFG.last, v: 'game' }); setTimeout(() => location.replace(u), 300)"), "게임 목록으로 다시 열림");
{ const s = h.match(/const updIdle = (.*);\r?\n/)[1], run = (o) => new Function("GAME", "P", "updTap", "document", "window", "StarVoice", "VocalDefense", `return (${s})()`)(o.game !== false, { running: !!o.run }, o.tap || 0, { hidden: !!o.hid, querySelector: () => o.sheet ? {} : null }, { StarVoice: 1, VocalDefense: 1 }, { isOpen: () => !!o.star }, { isOpen: () => !!o.dragon });
  A.strictEqual(run({}), true, "(12/18) 게임 목록에서 쉬는 중이면 저절로 새 버전"); for (const o of [{ game: false }, { run: 1 }, { tap: Date.now() }, { hid: 1 }, { sheet: 1 }, { star: 1 }, { dragon: 1 }]) A.strictEqual(run(o), false, "쓰는 중에는 안 바꿈 " + Object.keys(o)); A.ok(h.includes("Date.now() - t < 300000"), "되풀이 막기"); }
console.log("pitch-update ok");
(async () => {   // (12/18) 새 페이지인데 파일만 옛것인 경우를 알아챔
  const c = require("crypto"), v = c.createHash("sha256").update("새 파일").digest("hex").slice(0, 10), s = h.slice(h.indexOf("const updSha ="), h.indexOf("async function updCheck()"));
  const go = async (cache, net) => { const UPD = { ok: new Set() }, e = { src: "https://x/play.js", getAttribute: () => "../play.js?v=" + v }; return new Function("UPD", "document", "fetch", "window", "crypto", s + "return updStale()")(UPD, { querySelectorAll: () => [e] }, async (u, o) => ({ ok: true, text: async () => o.cache === "reload" ? net : cache }), { crypto: c.webcrypto }, c.webcrypto); };
  A.strictEqual(await go("새 파일", "새 파일"), false, "맞으면 조용함"); A.strictEqual(await go("옛 파일", "새 파일"), true, "옛 파일이면 새 버전 알림"); A.strictEqual(await go("옛 파일", "옛 파일"), false, "서버도 아직 옛것이면 기다림(되풀이 안 함)");
})().catch((e) => { console.error(e); process.exit(1); });
