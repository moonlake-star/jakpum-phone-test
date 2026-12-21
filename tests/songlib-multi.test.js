// (12/21 사용자 '파일로 넣기에서 여러 파일 한꺼번에') 파일 여러 개 고르기 → 파일마다 곡 하나(곡 이름 = 파일 이름) 차례로 올림
const assert = require("assert"), T = require("./_teacher.js")().replace(/\r\n/g, "\n");
assert.ok(T.includes('<input id="slF" type="file" multiple accept="audio/*'), "여러 개 고르기");
const src = T.slice(T.indexOf("async function songAdd() {"), T.indexOf('  if (!t && !y) return toast("곡 이름이나 유튜브 주소를'));
const vals = { slT: "", slA: "가수", slY: "" }, el = (id) => (id === "slF" ? { files: [{ name: "곡_하나.mp3", size: 1e6 }, { name: "곡둘.m4a", size: 2e6 }], value: "x" } : id === "slAdd" ? (globalThis.B ||= { disabled: false, textContent: "" }) : id === "slFn" ? {} : { get value() { return vals[id]; }, set value(v) { vals[id] = v; } });
const songLib = { list: [] }, ups = [];
const f = new Function("$", "songRoot", "joinMakeFolder", "uploadFile", "writeJSON", "songPaintList", "songPollArm", "kick", "toast", "errMsg", "songLib", src + "}\nreturn songAdd;")(
  el, async () => "R", async (nm) => "F_" + nm, async (fid, n, file) => { ups.push([fid, n, file.name]); return "U"; }, async () => "S", () => {}, () => {}, async () => true, (m) => { globalThis.T0 = m; }, (e) => String(e), songLib);
f().then(() => {
  assert.deepStrictEqual(ups.map((u) => u[0]), ["F_곡 하나", "F_곡둘"], "파일마다 곡 폴더(이름 = 파일 이름)");
  assert.ok(songLib.list.length === 2 && songLib.list.every((x) => x.d.upload && x.d.status === "queued" && x.d.artist === ""), "두 곡 · 여러 개면 가수 칸은 안 씀");
  assert.ok(/2곡 올렸어요/.test(globalThis.T0), globalThis.T0);
  console.log("songlib multi ok");
}).catch((e) => { console.error(e); process.exit(1); });
