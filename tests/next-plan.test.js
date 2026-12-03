// (11/02 사용자 시안 승인) 📌 다음 레슨에 할 것: 초안 순서·캘린더 설명 블록·다음 일정 찾기·레슨 시작 팝업
const fs = require("fs"), assert = require("assert");
const src = fs.readFileSync(__dirname + "/../teacher/index.html", "utf8");
const g = (re) => { const m = src.match(re); assert.ok(m, String(re)); return m[0]; };
const code = g(/const NP_MAX = [^\n]*\n/) + g(/function npDraft\(me\) \{[\s\S]*?\n\}\n/) + g(/function npDescMerge\([\s\S]*?\n\}\n/) + g(/function npNextEvent\([\s\S]*?\n\}\n/);
const f = new Function("attOf", code + "return { npDraft, npDescMerge, npNextEvent };")((sid) => ({ days: [
  { date: "2026-10-29", time: "19:00", s: "done", event_id: "E0" }, { date: "2026-11-05", time: "19:00", s: "scheduled", event_id: "E2" },
  { date: "2026-11-03", time: "19:00", s: "cancelled", event_id: "E1" }, { date: "2026-11-12", time: "19:00", s: "scheduled", event_id: "E3" }] }));
// 초안: 검수 저장 > AI next_plan > brief_next
assert.deepStrictEqual(f.npDraft({ review: { next_plan: [{ text: "내 것" }] }, ana: { next_plan: [{ text: "AI" }] } }).map(x => x.text), ["내 것"]);
assert.deepStrictEqual(f.npDraft({ review: {}, ana: { next_plan: [{ text: "5카포", t: 3995, src: "teacher_said" }, { text: "" }], brief_next: ["b"] } }).map(x => [x.text, x.t]), [["5카포", 3995]]);
assert.deepStrictEqual(f.npDraft({ review: {}, ana: { brief_next: ["a", "b", "c", "d"] } }).map(x => x.text), ["a", "b", "c"], "예전 레슨은 brief_next 3줄");
// 캘린더 설명: 맨 위에 넣고, 다시 넣으면 바꿔 끼움(선생님이 쓴 글은 그대로)
const d1 = f.npDescMerge("주차 B2", ["후렴 5카포", "미션 듣기"], "2026-10-29");
assert.ok(d1.startsWith("── 📌 다음 레슨에 할 것 ──\n(2026-10-29 레슨에서 정함)\n1. 후렴 5카포\n2. 미션 듣기\n──────────") && d1.endsWith("\n\n주차 B2"));
const d2 = f.npDescMerge(d1, ["새 곡"], "2026-10-29");
assert.strictEqual((d2.match(/📌/g) || []).length, 1); assert.ok(d2.includes("1. 새 곡") && !d2.includes("후렴") && d2.endsWith("주차 B2"));
assert.strictEqual(f.npDescMerge(d1, [], ""), "주차 B2", "줄이 없으면 블록만 지움");
// 다음 일정: 이 레슨 날짜 이후 '예정' 중 가장 빠른 것(취소 제외)
assert.strictEqual(f.npNextEvent("S", "2026-10-29").event_id, "E2");
assert.strictEqual(f.npNextEvent("S", "2026-11-20"), null);
assert.ok(src.includes('reminders: { useDefault: false, overrides: [{ method: "popup", minutes: 0 }'), "시작 시각 알림");
assert.ok(src.includes('id="npCard"') && src.includes("now >= st - 15 * 60e3 && now <= st + 60 * 60e3"), "카드·15분 전~1시간 팝업");
console.log("next-plan ok");
// (12/03 사용자 '레슨 알림에 11/3 것이 떴다') 메모는 정한 레슨 바로 다음 1회만 — 그 레슨이 지나면 지난 메모
{
  const c2 = g(/function npFirstAfter\([\s\S]*?\n\}\n/) + g(/function npStale\([\s\S]*?\n\}\n/);
  const days = [{ date: "2026-11-03", time: "18:30", s: "done" }, { date: "2026-11-10", time: "18:30", s: "done" }, { date: "2026-11-17", time: "18:30", s: "cancelled" }, { date: "2026-12-03", time: "18:30", s: "scheduled" }];
  const h = new Function("attOf", c2 + "return { npFirstAfter, npStale };")(() => ({ days }));
  const T = (x) => Date.parse(x + "+09:00");
  assert.strictEqual(h.npFirstAfter("S", "2026-11-03").date, "2026-11-10");
  assert.strictEqual(h.npStale({ sid: "S", date: "2026-11-03" }, T("2026-12-03T18:30:00")), true, "11/3 메모는 11/10 레슨이 끝났으니 12/3에 안 뜸");
  assert.strictEqual(h.npFirstAfter("S", "2026-11-10").date, "2026-12-03", "취소된 11/17은 건너뜀");
  assert.strictEqual(h.npStale({ sid: "S", date: "2026-11-10" }, T("2026-12-03T18:25:00")), false, "바로 다음 레슨이면 뜸");
  assert.strictEqual(h.npStale({ sid: "S", date: "2026-11-10" }, T("2026-12-03T19:31:00")), true, "시작 1시간 지나면 지난 메모");
  assert.ok(/const f1 = npFirstAfter\(p\.sid, p\.date\)/.test(src), "팝업은 바로 다음 레슨 한 번만");
  console.log("next-plan stale ok");
}
