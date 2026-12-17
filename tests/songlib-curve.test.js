// (12/17 사용자 '곡서랍에서 보컬그래프로 보기' · '기성발매곡은 자동보정 역효과 → 원음 듣기 기본') 누른 곡만 윈드 서버에 부탁(curve_req) · 있으면 원음 + 음정선(고치기 없음)
const assert = require("assert"), T = require("./_teacher.js")();
assert.ok(T.includes("data-slg aria-label=\"보컬 그래프로 보기\"") && T.includes('o.push(["📈 보컬 그래프로 보기"'), "펼침 📈 · ⋯ 메뉴 항목");
const src = T.slice(T.indexOf("async function songCurveOpen(x) {"), T.indexOf("function songRowSheet(title, items) {"));
assert.ok(src.length > 200 && !/onFix/.test(src), "보기 전용(고치기 없음)");
const mk = (env) => new Function(...Object.keys(env), src + "; return songCurveOpen;")(...Object.values(env));
(async () => {
  const log = [], base = { toast: (m) => log.push(m), errMsg: (e) => String(e && e.message || e), confirm: () => true, songLib: { who: null }, kick: async () => log.push("kick"),
    songWrite: async () => log.push("write"), songReadD: async () => ({}), readJSON: async () => ({ pts: [[0, 6000]] }), readBlob: async () => ({}), URL: { createObjectURL: () => "u", revokeObjectURL() {} },
    Audio: function () { this.paused = true; this.currentTime = 0; this.pause = () => { this.paused = true; }; this.play = async () => { this.paused = false; }; }, MutationObserver: undefined,
    document: { getElementById: () => null, body: {} }, Tune: { openFull: (...a) => log.push(["open", a]) } };
  // 없으면: 부탁 저장 + 일꾼 깨우기
  let x = { d: { title: "곡", stems: { voc: "v" } } }; await mk(base)(x);
  assert.ok(x.d.curve_req && log.includes("write") && log.includes("kick"), "부탁: " + JSON.stringify(log));
  log.length = 0; await mk(base)(x); assert.ok(/만드는 중/.test(log[0]) && !log.includes("write"), "이미 부탁함");
  log.length = 0; await mk(base)({ ref: 1, d: { stems: { voc: "v" } } }); assert.ok(/원장님/.test(log[0]), "공유곡은 원장 곡서랍에서");
  // 있으면: 원음(orig) 소리로 열기
  // 부탁한 뒤 다시 누르면 새 기록에 그래프가 생겼는지부터
  log.length = 0; const y = { fileId: "f", d: { curve_req: "t", stems: { voc: "v" } } };
  await mk({ ...base, songReadD: async () => ({ curve: { id: "c9" }, stems: { voc: "v" } }) })(y);
  assert.ok(log.some((l) => Array.isArray(l) && l[0] === "open") && !y.d.curve_req, "생긴 그래프 바로 열림");
  let got = null; log.length = 0;
  await mk({ ...base, readBlob: async (id) => { got = id; return {}; } })({ d: { title: "곡", curve: { id: "c1" }, stems: { voc: "v", orig: "o" } } });
  const op = log.find((l) => Array.isArray(l) && l[0] === "open"); assert.ok(op, "그래프 열림 " + JSON.stringify(log));
  const o = op[1][5]; assert.ok(got === "o" && typeof o.onFix !== "function" && /원음/.test(o.title) && o.paused() === true, "원음 · 보기 전용");
  o.play(); assert.strictEqual(o.paused(), false, "재생"); assert.strictEqual(op[1][3](), 0, "보정 단계 0(원음)");
  console.log("songlib curve ok");
})().catch((e) => { console.error(e); process.exit(1); });
