// (11/29 사용자 '레슨과 관련없는 사적인 내용은 니가 알아서 잘라내 · 몸 컨디션은 두고 · 검수거리 늘리지 마') 수강생에게 가는 전체 기록에서 사적인 대화 구간을 뺌
const fs = require("fs"), assert = require("assert");
const T = fs.readFileSync(__dirname + "/../teacher/index.html", "utf8");
const fn = T.match(/function fullForNote\(\) \{[^]*?\n\}/)[0];
const run = (cur) => new Function("cur", "FULL_MAX", "chipRanges", fn + "; return fullForNote();")(cur, 38000, undefined);
const segs = [{ start: 10, text: "고음에서 턱을 내려요", speaker: "A" }, { start: 60, text: "우리 애가 요즘", speaker: "B" }, { start: 75, text: "남편이 어제", speaker: "B" }, { start: 130, text: "다시 불러 볼게요", speaker: "A" }];
const files = [{ name: "듣기용.mp3", id: "orig" }, { name: "듣기용_수강생.mp3", id: "stu" }];
const a = run({ files, segs, ai: { private_spans: [[55, 100]] }, review: { speakers: { A: "teacher", B: "student" } }, summary: { duration_sec: 200 } });
assert.strictEqual(a.file_id, "stu", "수강생용(무음 처리) 녹음");
assert.ok(!JSON.stringify(a.segs).includes("우리 애가") && !JSON.stringify(a.segs).includes("남편이"), "사적인 말은 빠짐");
assert.ok(JSON.stringify(a.segs).includes("레슨과 무관한 대화라 생략") && JSON.stringify(a.segs).includes("턱을 내려요") && JSON.stringify(a.segs).includes("다시 불러"));
assert.strictEqual(run({ files: [files[0]], segs, ai: { private_spans: [[55, 100]] }, review: {}, summary: {} }), null, "수강생용 녹음이 없으면 원본을 싣지 않음");
const b = run({ files, segs, ai: {}, review: {}, summary: {} });
assert.strictEqual(b.file_id, "orig", "자를 곳이 없으면 원래대로");
console.log("private-cut OK");
// 이미 공개된 노트가 원본 녹음을 쓰면 레슨을 열 때 뒤에서 다시 공개
assert.ok(T.includes('me.note.full.file_id !== stu.id && typeof autoRepublish === "function"') && T.includes("bgWrite(() => autoRepublish(me))"));
console.log("private-cut republish OK");
