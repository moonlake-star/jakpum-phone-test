// (12/14) 다른 곳에서 초기화·다시 만든 곡을 열면 앱이 기억한 옛 고침 대신 드라이브의 새 요청을 씀
const assert = require("assert"), T = require("./_teacher.js")().replace(/\r\n/g, "\n"), i = T.indexOf("async function mkFresh(j)"), s = T.slice(i, T.indexOf("\n}\n", i) + 2);
(async () => {
  const mk = (read) => new Function("readJSON", "setTimeout", s + "; return mkFresh;")(read, (f, ms, v) => setTimeout(f, 20, v));
  const old = () => ({ reqId: "q", files: [1], req: { requested_at: "2026-12-14T01:00:00.000Z", target_fixes: [1, 2], gone: 1 } });
  let j = old(), r = j.req; assert.equal(await mk(async () => ({ requested_at: "2026-12-14T15:04:00+09:00", pitch_source: "lead" }))(j), true); assert.deepEqual(j.req, { requested_at: "2026-12-14T15:04:00+09:00", pitch_source: "lead" }); assert.equal(j.req, r, "같은 객체"); assert.equal(j.files, null);
  for (const f of [async () => ({ requested_at: "2026-12-14T01:00:00.000Z" }), async () => { throw 1; }, () => new Promise(() => {}), async () => null]) { j = old(); assert.equal(await mk(f)(j), false); assert.equal(j.req.target_fixes.length, 2); }
  assert.ok(T.includes("await mkFresh(j);")); console.log("mk-fresh ok");
})().catch(e => { console.error(e); process.exit(1); });
