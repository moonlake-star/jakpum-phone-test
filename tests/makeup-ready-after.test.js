// (12/03) 확정 직후 공개 → 수강생은 새 완성본이 올라올 때까지 '보정 마무리 중'
const assert = require("assert"), fs = require("fs");
const T = fs.readFileSync(__dirname + "/../teacher/index.html", "utf8"), S = fs.readFileSync(__dirname + "/../student/index.html", "utf8");
assert.ok(/const redo = \["queued", "working"\]\.includes\(job\?\.req\?\.status\) && \+job\.req\.render_count > 0;/.test(T), "다시 만드는 중에도 지난 완성본 포함");
assert.ok(/ready_after: job\.req\.requested_at/.test(T) && /\.\.\.\(mk\.ready_after \? \{ ready_after: mk\.ready_after \} : \{\}\)/.test(T), "노트에 ready_after");
assert.ok(/mkWait\(l\) \? mkWaitHtml\(l\)/.test(S) && /if \(mkWait\(l\)\) mkFreshCheck\(l, paint\);/.test(S), "수강생: 마무리 중 + 확인 뒤 다시 그림");
// mkWait 동작
const mkWait = new Function("MK_FRESH", S.match(/const mkWait = ([^;]+);/)[1].replace(/^/, "return ") + ";")({});
assert.strictEqual(mkWait({ makeup: { file_id: "a", ready_after: "2026-12-03T10:00:00Z" } }), true);
assert.strictEqual(mkWait({ makeup: { file_id: "a" } }), false);
console.log("makeup-ready-after ok");
