// (12/14 사용자 '가사 글꼴을 선택할 수 있으면') 고른 글꼴은 이 곡 가사 글자를 다 받은 뒤 적용 · 받는 동안/실패 = 기본 손글씨 · 기기에 기억
const fs = require("fs"), assert = require("assert"), path = require("path");
const T = fs.readFileSync(path.join(__dirname, "..", "tune.js"), "utf8").replace(/\r\n/g, "\n");
const src = T.slice(T.indexOf("  let _lyrF = 0;"), T.indexOf("  const BAR_GAP = 0.5;"));
const mk = (mem, fail) => { const links = [], loads = []; const document = { fonts: { add() {}, load: (f, t) => { loads.push([f, t]); return Promise.resolve([1]); } }, head: { appendChild: (l) => { links.push(l.href); setTimeout(() => fail ? l.onerror() : l.onload(), 0); } }, createElement: () => ({ remove() {} }) };
  const ls = { getItem: (k) => mem[k] || null, setItem: (k, v) => { mem[k] = v; } };
  class FontFace { load() { return Promise.resolve(this); } }
  return Object.assign(new Function("document", "localStorage", "FontFace", "LYR_FONT_URL", src + "; return { ok: lyrFontOk, set: setLyrFont, id: lyrFontId, F: LYR_FONTS };")(document, ls, FontFace, "x.woff2"), { links, loads }); };
const wait = () => new Promise((r) => setTimeout(r, 20));
(async () => {
  const cv = { lyr: { lines: [[0, 1, [[0, "사랑"], [0.5, "you"]]]] } }, mem = {};
  let m = mk(mem); m.ok(cv); await wait(); assert.strictEqual(m.ok(cv).id, "dasi", "처음 = 지금 글꼴"); assert.strictEqual(m.links.length, 0, "고르기 전엔 아무것도 안 받음");
  m.set("jua"); assert.strictEqual(m.ok(cv).id, "dasi", "받는 동안 기본"); await wait(); assert.strictEqual(m.ok(cv).id, "jua"); assert.ok(m.ok(cv).ff.startsWith("'Jua'")); assert.ok(m.loads[0][1].includes("랑") && m.loads[0][1].includes("y"), "이 곡 글자");
  assert.strictEqual(mem.tune_lyr_font, "jua"); m.set("없는것"); assert.strictEqual(m.id(), "jua");
  m = mk(mem); assert.strictEqual(m.id(), "jua", "다음에 열어도 기억"); m = mk({ tune_lyr_font: "zzz" }); assert.strictEqual(m.id(), "dasi");
  m = mk({ tune_lyr_font: "dokdo" }, true); m.ok(cv); await wait(); delete cv._lyFont; m.ok(cv); await wait(); assert.strictEqual(m.ok(cv).id, "dasi", "못 받으면 기본 글꼴 그대로");
  assert.ok(m.F.length === 7 && new Set(m.F.map((f) => f[0])).size === 7 && m.F.map((f) => f[0]).join() === "dasi,jua,dongle,dokdo,dodum,serif,noto"); assert.ok(T.includes('data-a="f">가사 글꼴<'));
  { const i = T.indexOf("const ink = (s_, x, yy, size)"), body = T.slice(i, T.indexOf("\n", T.indexOf("g.fillText(s_, x, yy); };", i))), thick = m.F.map((f) => f[0]).filter((id) => { let n = 0; new Function("HW", "g", body + "; ink('가', 0, 0, 20);")({ id }, { strokeText: () => n++, fillText() {} }); return n; }); assert.strictEqual(thick.join(), "dasi,dodum", "글자 굵게(테두리)는 두 글꼴만"); }
  console.log("ok lyr-font");
})().catch((e) => { console.error(e); process.exit(1); });
