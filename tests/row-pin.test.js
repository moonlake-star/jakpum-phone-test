// (12/01 사용자 '처리 버튼을 누르면 일반 앱처럼 바로바로 UI에 반영') 목록 표시는 누르는 순간 바뀌고, 뒤에서 받아 온 옛 목록이 되돌리지 않음
const fs = require("fs"), assert = require("assert");
const T = fs.readFileSync(__dirname + "/../teacher/index.html", "utf8");
const code = T.match(/const rowPins = new Map\(\);[^]*?\nfunction attach\(d\) \{[^]*?\n\}/)[0];
const store = {}, LS = { get: (k) => store[k], set: (k, v) => { store[k] = v; } };
const cfg = { students: { S: { _rows: [{ l: { id: "L1" }, fb: false, skip: false }] } } };
const F = new Function("cfg", "LS", "stuCur", "refreshLessonRows", code + "; return { pinRow, attach };")(cfg, LS, null, () => {});
F.pinRow("S", 0, { fb: true, pub: true });
assert.strictEqual(cfg.students.S._rows[0].fb, true, "누르는 순간 표시");
F.attach({ sid: "S", rows: [{ l: { id: "L1" }, fb: false, pub: false }] });   // 뒤에서 받아 온 옛 목록
assert.strictEqual(cfg.students.S._rows[0].fb, true, "옛 목록이 되돌리지 않음");
F.pinRow("S", 0, { fb: false }, 1);   // 실패 → 되돌림(곧 풀림)
assert.strictEqual(cfg.students.S._rows[0].fb, false);
assert.ok(T.includes('pinRow(me.sid, me.rowIndex, { fb: true, pub: true })') && T.includes("pinRow(me.sid, me.rowIndex, { fb: fbSentOrPub(me.review)"));
console.log("row-pin OK");
