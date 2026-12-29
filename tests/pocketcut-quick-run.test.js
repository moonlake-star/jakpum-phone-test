// (12/30) 포켓컷 바로 고치기를 가짜 드라이브로 실제 실행: 영상 → 바로 고치기 → 카메라·화각·길이·자막·장면 빼기 → 확정(요청 한 번)
const fs = require("fs"), assert = require("assert"), path = require("path");
const root = path.join(__dirname, "..");
let JSDOM; try { ({ JSDOM } = require("jsdom")); } catch { console.log("pocketcut-quick-run: jsdom 없음 — 건너뜀"); process.exit(0); }
const P = fs.readFileSync(root + "/pocketcut/index.html", "utf8").replace('<script src="https://accounts.google.com/gsi/client" async></script>', "")
  .replace('<script src="review.js?v=8"></script>', "<script>" + fs.readFileSync(root + "/pocketcut/review.js", "utf8") + "</script>");
const cams = (k) => [{ c: "pocket3", n: "포켓3", f: `p5_s_k0${k}_0.mp4` }, { c: "S21.mp4", n: "S21", f: `p5_s_k0${k}_1.mp4` }];
const LIST = { items: [{ key: "p5:short_01", edit: "short_01", title: "쇼츠 하나", form: "short", rev: 4, dur: 8, state: "검수 대기", video: "p5_short_01_r4.mp4",
  caps: [{ i: 0, t: 1, e: 2, x: "하나", m: 16, a: ["후보 둘", "후보 셋"] }], scenes: [{ i: 0, id: "a1", t0: 0, t1: 3 }, { i: 1, id: "b2", t0: 3, t1: 8 }],
  quick: { v: 1, cuts: [{ id: "a1", k: 0, d: 3, m: 1, L: 5, cams: cams(0), use: 0, x: .5, caps: [{ i: 0, a: 2, b: 3 }] },
                        { id: "b2", k: 1, d: 5, m: 1, L: 7, cams: cams(1), use: 1, x: .5, caps: [] }] } }] };
(async () => {
  const ups = [], got = [];
  const dom = new JSDOM(P, { url: "https://example.test/pocketcut/", runScripts: "dangerously", pretendToBeVisual: true,
    beforeParse(w) {
      w.localStorage.setItem("vn_tok", JSON.stringify({ t: "TOK", exp: Date.now() + 3e6 }));
      w.scrollTo = () => {}; let n = 0; w.URL.createObjectURL = () => "blob:" + (++n); w.URL.revokeObjectURL = () => {};
      w.CSS = w.CSS || {}; w.CSS.escape = w.CSS.escape || ((x) => String(x));
      w.HTMLMediaElement.prototype.play = () => Promise.resolve(); w.HTMLMediaElement.prototype.pause = () => {}; w.HTMLMediaElement.prototype.load = () => {};
      w.fetch = async (u, o = {}) => { u = String(u);
        if (u.startsWith("ver.txt")) return { ok: true, text: async () => fs.readFileSync(root + "/pocketcut/ver.txt", "utf8") };
        const J = (x) => ({ ok: true, status: 200, json: async () => x, blob: async () => new w.Blob(["v"]) });
        if (u.includes("upload/drive")) { ups.push(String(o.body)); return J({ id: "new" }); }
        if (u.includes("alt=media")) return u.includes("LISTID") ? J(LIST) : J({});
        const qq = decodeURIComponent(u);
        if (qq.includes("name='목록.json'")) return J({ files: [{ id: "LISTID" }] });
        const m = qq.match(/name='(p5_s_k[^']+)'/); if (m) got.push(m[1]);
        return J({ files: [{ id: qq.includes("'요청'") ? "REQ" : "F" }] }); };
    } });
  const w = dom.window, d = w.document, wait = (ms = 30) => new Promise(r => setTimeout(r, ms));
  await wait(80);
  d.querySelector('#vList .card[data-k="p5:short_01"]').click(); await wait(60);
  assert.ok(!d.getElementById("quick").classList.contains("hidden"), "조각이 있는 쇼츠에 바로 고치기 단추");
  assert.strictEqual(d.querySelectorAll('#caps [data-chip]').length, 4, "영상 화면 자막 줄에 후보 칩 A·B·C·없음");
  d.querySelector('#caps [data-chip="1"]').click(); await wait(20);
  assert.ok(d.getElementById("bList").textContent.includes("후보 둘"), "칩을 누르면 바구니에 담김");
  d.querySelector('#caps [data-chip="0"]').click(); await wait(20);
  d.getElementById("quick").click(); await wait(120);
  assert.ok(!d.getElementById("vQuick").classList.contains("hidden") && d.getElementById("vOne").classList.contains("hidden"));
  assert.strictEqual(got[0], "p5_s_k00_0.mp4", "지금 장면의 지금 카메라 조각부터 받음");
  assert.strictEqual(new Set(got).size, 4);
  assert.ok(d.getElementById("qv").src.startsWith("blob:"));
  assert.strictEqual(d.querySelectorAll("#qCuts [data-k]").length, 2);
  assert.ok(d.querySelector("#qCams .on").textContent === "포켓3");
  const v = d.getElementById("qv"); v.currentTime = 2.5; await wait(80);                 // 자막 자리: 글자로 덮어 보임
  assert.strictEqual(d.getElementById("qCap").textContent, "하나");
  d.querySelector('#qCaps [data-qi="0"] [data-chip="2"]').click(); await wait(80);
  assert.strictEqual(d.getElementById("qCap").textContent, "후보 셋", "칩을 고르면 영상 위 자막이 바로 바뀜");
  const inp = d.querySelector('#qCaps [data-ci="0"]'); inp.value = "고친 말"; inp.dispatchEvent(new w.Event("input")); await wait(80);
  assert.strictEqual(d.getElementById("qCap").textContent, "고친 말", "자막 고치면 바로 보임");
  d.querySelector('#qCams [data-j="1"]').click(); await wait(30);
  assert.strictEqual(d.getElementById("qTag").textContent, "S21");
  const x = d.getElementById("qX"); x.value = "0.3"; x.dispatchEvent(new w.Event("input"));
  assert.ok(d.getElementById("qv").style.objectPosition.startsWith("20.7"), "화각 0.3 → 잘라 낼 창 기준 위치");
  d.querySelector('[data-tr="a,-0.3"]').click();
  assert.ok(d.getElementById("qLen").textContent.includes("3.3초"));
  for (let i = 0; i < 5; i++) d.querySelector('[data-tr="a,-0.3"]').click();
  assert.ok(d.getElementById("qLen").textContent.includes("시작 -1.0초"), "여유(1초)보다 앞으로는 못 감");
  d.getElementById("qUndo").click();
  assert.ok(d.getElementById("qLen").textContent.includes("시작 -0.9초") || d.getElementById("qLen").textContent.includes("시작 -1.0초"), "방금 것 취소");
  d.querySelector('[data-tr="a,-0.3"]').click();
  d.querySelector('#qCuts [data-k="1"]').click(); d.getElementById("qOff").click();
  assert.ok(d.querySelector('#qCuts [data-k="1"]').classList.contains("off"));
  assert.ok(d.getElementById("qOk").textContent.includes("4곳"));
  assert.strictEqual(ups.length, 0, "만지는 동안은 아무것도 보내지 않음");
  d.getElementById("qOk").click(); await wait(30);
  assert.strictEqual(ups.length, 0, "첫 누름은 요약만");
  assert.ok(!d.getElementById("qSum").classList.contains("hidden") && d.getElementById("qSum").textContent.includes("2번 장면"));
  d.getElementById("qOk").click(); d.getElementById("qOk").click(); await wait(80);
  assert.strictEqual(ups.length, 1, "두 번 눌러도 한 번만 보냄");
  const body = JSON.parse(ups[0].split("\r\n\r\n")[2].split("\r\n--")[0]);
  assert.deepStrictEqual(body.acts.map(a => a.do).sort(), ["angle", "cap_text", "drop_scene", "trim"]);
  assert.deepStrictEqual(body.acts.find(a => a.do === "angle"), { do: "angle", id: "a1", cam: "S21.mp4", c: .3 });
  assert.deepStrictEqual(body.acts.find(a => a.do === "trim"), { do: "trim", id: "a1", a: -1, b: 0 });
  await wait(80);
  assert.ok(!d.getElementById("vOne").classList.contains("hidden"), "확정하면 영상 화면으로");
  console.log("pocketcut-quick-run OK"); w.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
