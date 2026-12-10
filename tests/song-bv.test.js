// (12/10 사용자 '곡서랍에 코러스 남기는 MR 버전, 체크 하나로') 켜면 반주+코러스 · 메인보컬로 재생, 파일 없으면 노트북에 부탁
const fs = require("fs"), path = require("path"), assert = require("assert");
const H = fs.readFileSync(path.join(__dirname, "../teacher/index.html"), "utf8");
const pick = (a, b) => H.slice(H.indexOf(a), H.indexOf(b));
const store = {}, localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
const src = pick("const songBvReady = ", "function songBvWire(") + H.slice(H.indexOf("const stemIds = "), H.indexOf("\n", H.indexOf("const stemIds = ")));
const f = new Function("localStorage", src + "\n; return { stemIds, songBvReady, songBvOn };")(localStorage);
const base = { mr: "M", voc: "V", orig: "O" };
assert.deepStrictEqual(f.stemIds({ key: "k", stems: base }), base, "기본 = 원래 반주·보컬");
assert.deepStrictEqual(f.stemIds({ key: "k", bv_on: true, stems: base }), base, "켰어도 파일 없으면 원래대로(만드는 중)");
const sg = { key: "k", bv_on: true, stems: { ...base, mr_bv: "MB", voc_lead: "VL" } };
assert.deepStrictEqual(f.stemIds(sg), { mr: "MB", voc: "VL", orig: "O" }, "켜고 파일 있으면 반주+코러스 · 메인보컬");
store.jk_bv_k = "0"; assert.deepStrictEqual(f.stemIds(sg), base, "이 폰에서 끈 값이 우선");
assert.ok(H.includes('<input type="checkbox" data-bv> 코러스 남기기'), "체크 상자");
assert.ok(H.includes("cx.d.bv_req = new Date().toISOString()") && H.includes("부탁을 저장하지 못했어요") && H.includes("if (o.bv && keyWant !== 0)"), "파일 없으면 노트북에 부탁 · 저장 실패 표시 · 키 파일 기기 막음");
assert.ok(H.includes("try { songBvWire(pl, x); } catch {}"), "곡 열 때 연결");
console.log("song-bv ok");
