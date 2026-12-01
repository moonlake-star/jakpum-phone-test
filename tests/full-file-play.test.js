// (12/01 사용자 '노래 도중 끊겼다 붙어서 박자가 어긋나') 전체 녹음을 받아 두면 2분 조각 없이 한 파일로 그 자리부터 재생 · 전사본은 늘 따라감
const fs = require("fs"), assert = require("assert");
const src = fs.readFileSync(__dirname + "/../teacher/index.html", "utf8");
const fn = src.match(/async function fetchChunk[\s\S]*?\nasync function playAt[\s\S]*?\n}\n/)[0];
const helpers = src.match(/let playSeq[\s\S]*?\nconst usingFull[^\n]*\n/)[0];
const calls = [];
const full = { src: "", readyState: 4, currentTime: 0, plays: 0, play: async () => { full.plays++; }, addEventListener() {} };
const cur = { files: [{ id: "F", name: "듣기용.mp3" }], _fullUrl: "blob:FULL" };
const el = { classList: { remove() {} } };
const f = new Function("URL", "full", "api", "cur", "player", "toast", "$", "DRIVE",
  `const BPS = 5000, CHUNK = 120; let nextChunk = null, chunkStart = 0, listenFile = null, followTranscript = false; ${helpers} ${fn} return { playAt, get chunkStart() { return chunkStart; } };`);
const app = f({ createObjectURL: () => "x", revokeObjectURL: () => {} }, full, (u) => { calls.push(u); return Promise.reject(Error("no")); }, cur, null, () => {}, () => el, "D");
(async () => {
  await app.playAt(365);
  assert.strictEqual(full.src, "blob:FULL"); assert.strictEqual(full.currentTime, 365); assert.strictEqual(app.chunkStart, 0); assert.strictEqual(calls.length, 0, "조각을 받지 않음");
  assert.ok(src.includes("if (usingFull()) return;") && src.includes('el.scrollIntoView({ block: "center"'));
  console.log("full-file-play OK");
})().catch(e => { console.error(e); process.exit(1); });
