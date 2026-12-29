// (12/22 사용자 '폰에서 검수하고 쉽게 고치고 수정본 확인') 포켓컷 폰 검수 페이지 — 요청 만들기 규칙과 공개 저장소 안전
const fs = require("fs"), assert = require("assert"), path = require("path");
const root = path.join(__dirname, "..");
const R = require(root + "/pocketcut/review.js");
const P = fs.readFileSync(root + "/pocketcut/index.html", "utf8");

const it = { key: "p2:short_03", rev: 9, caps: [{ i: 0, t: 1, e: 3, x: "하나" }, { i: 1, t: 4, e: 6, x: "둘" }], scenes: [{ i: 0, id: "a4", t0: 0, t1: 10 }] };
// 같은 자막을 두 번 고치면 마지막 것만, 지운 자막의 다른 문구 요청은 버림, 빈 글자는 버림, 16자로 자름
const r = R.build(it, [{ do: "cap_text", i: 0, x: "처음" }, { do: "cap_text", i: 0, x: "가".repeat(20) }, { do: "cap_alt", i: 1 }, { do: "cap_del", i: 1 },
                        { do: "note", x: "  ", t: 3 }, { do: "note", x: "여기 더 웃기게", t: 12.345 }, { do: "drop_scene", id: "a4" }, { do: "rm" }]);
assert.deepStrictEqual(r.acts, [{ do: "cap_text", i: 0, x: "가".repeat(16) }, { do: "cap_del", i: 1 }, { do: "note", t: 12.3, x: "여기 더 웃기게" }, { do: "drop_scene", id: "a4" }]);
assert.strictEqual(r.key, "p2:short_03"); assert.strictEqual(r.rev, 9);
assert.deepStrictEqual(R.build(it, [{ do: "verdict", v: "drop" }]).acts, [{ do: "verdict", v: "drop" }]);
assert.ok(R.label({ do: "cap_del", i: 1 }, it).includes("둘") && R.label({ do: "drop_scene", id: "a4" }, it).includes("0:00~0:10"));
assert.strictEqual(R.clock(75.9), "1:15");
// 하트(12/23): 좋아한 자막은 같은 자막 고치기와 따로, 장면 좋아요는 여러 개, 다시 만들지 않는 종류
const hb = R.build({ key: "f:A", rev: 1, caps: [{ i: 0, x: "좋은 말 ♪", m: 40 }] },
  [{ do: "like_cap", i: 0 }, { do: "cap_text", i: 0, x: "더 좋은 말" }, { do: "like_at", t: 3.04 }, { do: "like_at", t: 9 }, { do: "like_cap", i: 0 }]);
assert.strictEqual(hb.acts.filter(a => a.do === "like_cap").length, 1);
assert.strictEqual(hb.acts.filter(a => a.do === "like_at").length, 2);
assert.ok(hb.acts.some(a => a.do === "cap_text") && hb.acts.find(a => a.do === "like_at").t === 3);
assert.ok(R.label({ do: "like_cap", i: 0 }, { caps: [{ i: 0, x: "좋은 말 ♪" }] }).includes("♥") && R.QUIET.includes("like_at") && !R.QUIET.includes("cap_text"));
// 수정 중 표시(12/23): 보낸 뒤 그대로면 수정 중 → 30분 넘으면 수정 대기, 노트북이 가져가면(고치는 중) 수정 중, 새 판이면 그 상태
const itS = { key: "f:A", rev: 3, state: "수정본 도착" }, sentP = { rev: 3, st: "수정본 도착", at: 1000 };
assert.strictEqual(R.view(itS, sentP, 1000 + 60e3), "수정 중");
assert.strictEqual(R.view(itS, sentP, 1000 + 31 * 60e3), "수정 대기");
assert.strictEqual(R.view({ ...itS, state: "고치는 중" }, sentP, 2000), "수정 중");
assert.strictEqual(R.view({ ...itS, rev: 4 }, sentP, 2000), "수정본 도착");
assert.strictEqual(R.view({ ...itS, state: "채택" }, { ...sentP, v: true }, 2000), "채택");
assert.strictEqual(R.view(itS, { ...sentP, v: true }, 2000), "반영 중");
assert.ok(R.waiting("수정 대기") && !R.waiting("채택"));
// 틀형(12/23 '카메라 움직임을 영상별로 조정'): 자막마다 글자 수 한도(m), 카메라 세기는 마지막 값만·0~200, 효과는 아는 것만
const fr = { key: "f:A", rev: 2, frame: { cam: 100 }, caps: [{ i: 0, t: 1, e: 3, x: "대사", m: 40 }], scenes: [] };
const f = R.build(fr, [{ do: "cap_text", i: 0, x: "가".repeat(50) }, { do: "cam", v: 70 }, { do: "cam", v: 999 }, { do: "fx", k: "punch", t: 3.21 }, { do: "fx", k: "boom", t: 1 }, { do: "fx", k: "shake", t: 5 }]);
assert.deepStrictEqual(f.acts, [{ do: "cap_text", i: 0, x: "가".repeat(40) }, { do: "cam", v: 200 }, { do: "fx", t: 3.2, k: "punch" }, { do: "fx", t: 5, k: "shake" }]);
assert.ok(R.label({ do: "cam", v: 60 }, fr).includes("60%") && R.label({ do: "fx", k: "close", t: 61 }, fr).includes("1:01 가까이"));
assert.strictEqual(fs.readFileSync(root + "/pocketcut/ver.txt", "utf8").trim(), /const PAGE_V = "(\d+)"/.exec(P)[1], "화면 번호와 ver.txt가 같아야 함(다르면 폰이 계속 다시 불러옴)");
const MF = JSON.parse(fs.readFileSync(root + "/pocketcut/manifest.webmanifest", "utf8"));   // 앱 설치(12/23): 설명 파일·아이콘 실제 파일
assert.ok(P.includes('<link rel="manifest" href="manifest.webmanifest">') && MF.display === "standalone" && MF.start_url === "./" && MF.scope === "./");
assert.ok(MF.icons.some(i => i.sizes === "512x512") && MF.icons.every(i => fs.existsSync(root + "/pocketcut/" + i.src)));
assert.ok(fs.readFileSync(root + "/pocketcut/sw.js", "utf8").includes("fetch") && !/caches\.|respondWith/.test(fs.readFileSync(root + "/pocketcut/sw.js", "utf8")));
assert.ok(P.includes('id="frameBox"') && P.includes("data-fx="));
assert.ok(/^\d+_[a-z0-9]+\.json$/.test(R.reqName()));

// 공개 저장소: 검색 차단, 드라이브 파일 ID 없음(폴더는 이름으로 찾음), 로그인 토큰은 구글 드라이브 주소로만
assert.ok(P.includes('<meta name="robots" content="noindex, nofollow">'));
assert.ok(!/['"][0-9A-Za-z_-]{28,}['"]/.test(P.replace(/968783074130-[a-z0-9]+\.apps\.googleusercontent\.com/, "")), "드라이브 ID 같은 긴 값 없음");
const hosts = [...P.matchAll(/https:\/\/([a-z0-9.-]+)/g)].map(m => m[1]);
assert.ok(hosts.every(h => ["www.googleapis.com", "accounts.google.com"].includes(h)), "다른 사이트로 보내지 않음: " + hosts);
assert.ok(P.includes('find(PCR.FOLDER, null, true)') && P.includes('LS.get("vn_tok")'));
console.log("pocketcut-review OK");
// 바로 고치기(12/30): 만진 상태 → 고치기. 원래와 같으면 안 보냄, 뺀 장면은 빼기만, 카메라·화각은 angle, 길이는 trim, 자막은 고치기/지우기
const qit = { key: "p5:short_01", rev: 3, caps: [{ i: 0, x: "하나", m: 16 }, { i: 1, x: "둘", m: 16 }] };
const qq = { cuts: [{ id: "a1", use: 0, x: .5, cams: [{ c: "pocket3", n: "포켓3" }, { c: "S21.mp4", n: "S21" }] },
                    { id: "b2", use: 1, x: .4, cams: [{ c: "pocket3", n: "포켓3" }, { c: "S21.mp4", n: "S21" }] },
                    { id: "c3", use: 0, x: .5, cams: [{ c: "pocket3", n: "포켓3" }] }] };
const qa = R.quickActs(qit, qq, { cuts: { a1: { use: 1, x: .5, a: -.3, b: 0, off: false }, b2: { use: 1, x: .4, a: 0, b: 0, off: false }, c3: { use: 0, x: .5, a: .3, b: .3, off: true } },
                                  caps: { 0: "고친 하나", 1: null } });
assert.deepStrictEqual(qa.map(a => a.do), ["angle", "trim", "drop_scene", "cap_text", "cap_del"]);
assert.strictEqual(qa[0].cam, "S21.mp4"); assert.strictEqual(qa[2].id, "c3");
assert.deepStrictEqual(R.quickActs(qit, qq, { cuts: { b2: { use: 1, x: .4, a: 0, b: 0 } }, caps: { 0: "하나" } }), []);
const qb = R.build(qit, qa).acts;
assert.deepStrictEqual(qb.find(a => a.do === "angle"), { do: "angle", id: "a1", cam: "S21.mp4", c: .5 });
assert.deepStrictEqual(qb.find(a => a.do === "trim"), { do: "trim", id: "a1", a: -.3, b: 0 });
assert.strictEqual(R.build(qit, [{ do: "angle", id: "a1", cam: "../x" }, { do: "trim", id: "a1", a: 0, b: 0 }]).acts.length, 0);
assert.ok(R.label({ do: "trim", a: -.3, b: .6 }, qit).includes("-0.3초") && R.label({ do: "angle", n: "S21" }, qit).includes("S21"));
assert.ok(P.includes('id="vQuick"') && P.includes("openQuick") && P.includes('"조각": "piece"'));
console.log("pocketcut-quick OK");
// 자막 후보 칩(12/30): A=지금, B·C=후보, 없음 → 고치기. 칩으로 고른 것만 pick이 붙는다
const cc = { i: 2, x: "지금 자막", a: ["후보 둘", "후보 셋"] };
assert.deepStrictEqual(R.chips(cc), ["지금 자막", "후보 둘", "후보 셋"]);
assert.strictEqual(R.chipAct(cc, 0), null);
assert.deepStrictEqual(R.chipAct(cc, -1), { do: "cap_del", i: 2 });
const pk = R.build({ key: "p5:short_01", rev: 1, caps: [cc] }, [R.chipAct(cc, 2)]).acts[0];
assert.deepStrictEqual(pk, { do: "cap_text", i: 2, x: "후보 셋", pick: 2 });
assert.ok(!("pick" in R.build({ key: "p5:short_01", rev: 1, caps: [cc] }, [{ do: "cap_text", i: 2, x: "내가 쓴 말", pick: 1 }]).acts[0]), "후보와 다른 글이면 pick 없음");
assert.ok(P.includes("chipRow(") && P.includes('data-chip'));
console.log("pocketcut-chips OK");
// 폰 연결 상태 줄(12/30): 진행 중 15분·끝난 것 3시간만
const now0 = Date.parse("2026-12-30T10:00:00");
const pl = R.phoneLines({ items: { "Galaxy S23 Ultra": { t: "복사 중 · a.mp4 (2.0GB)", at: "2026-12-30T09:50:00", done: false },
  "Galaxy S21": { t: "복사 끝 · 새 영상 3개", at: "2026-12-30T08:00:00", done: true }, "옛 폰": { t: "연결됨", at: "2026-12-30T09:00:00", done: false } } }, now0);
assert.deepStrictEqual(pl, ["Galaxy S23 Ultra · 복사 중 · a.mp4 (2.0GB) (09:50)", "Galaxy S21 · 복사 끝 · 새 영상 3개 (08:00)"]);
assert.deepStrictEqual(R.phoneLines(null, now0), []);
assert.ok(P.includes("폰상태.json") && P.includes("phoneLine"));
console.log("pocketcut-phoneline OK");

