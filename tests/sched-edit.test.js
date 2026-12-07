// (12/06 사용자) 일정 변경은 카톡 등으로 직접 → 앱은 '고치기'만 편하게: 빠른 바꾸기·휴강·수강생 화면에서 바로
const assert = require("assert"), fs = require("fs"), path = require("path");
const T = fs.readFileSync(path.join(__dirname, "..", "teacher", "index.html"), "utf8");
const grab = (name) => { const i = T.indexOf("function " + name + "("); assert.ok(i >= 0, name); let d = 0, j = T.indexOf("{", i); for (let k = j; k < T.length; k++) { if (T[k] === "{") d++; else if (T[k] === "}" && !--d) return T.slice(i, k + 1); } };
const mvQuick = new Function(grab("mvQuick") + "; return mvQuick;")();
assert.deepEqual(mvQuick("d1", "2026-12-31", "19:00"), ["2027-01-01", "19:00"], "하루 뒤(해 넘김)");
assert.deepEqual(mvQuick("w1", "2026-12-09", "19:00"), ["2026-12-16", "19:00"], "다음 주 같은 시간");
assert.deepEqual(mvQuick("p30", "2026-12-09", "23:45"), ["2026-12-10", "00:15"], "30분 늦게(자정 넘김)");
assert.deepEqual(mvQuick("m30", "2026-12-09", "19:00"), ["2026-12-09", "18:30"], "30분 일찍");
assert.ok(T.includes('<h3 style="margin:0 0 6px">레슨 일정 바꾸기</h3>') && T.includes('data-mvq="${k}"'), "바꾸기 창 + 빠른 버튼");
assert.ok(/async function calCancelEvent[\s\S]*?summary: `\[휴강\] \$\{t0\}`[\s\S]*?sendUpdates=none/.test(T), "휴강 = 제목 [휴강](수집기 규칙) · 수강생에게 메일 안 감");
assert.ok(/if \(\/휴강\|취소\/\.test\(t0\)\) return;/.test(T), "이미 휴강이면 그대로");
assert.ok(/const canOff = !x\.ro && x\.s === "scheduled"/.test(T), "보기 전용(강사 레슨)·지난 레슨은 휴강 버튼 없음");
{ const ms = grab("calMoveSheet"), off = ms.slice(ms.indexOf('$("mvOff").onclick'), ms.indexOf('$("mvNo").onclick'));   // (12/07) 화면 먼저·저장은 뒤에서로 바뀐 뒤에도 같은 경로
  assert.ok(/if \(x\.sch\) \{[\s\S]{0,200}schCancel\(x\.sch, true\)/.test(off) && /bgWrite\(\(\) => calCancelEvent\(x\.event_id, x\.name\)\)/.test(off), "강사 앱은 기존 휴강 경로");
  assert.ok(off.indexOf('dd.s = "cancelled"') < off.indexOf("calCancelEvent(") && off.indexOf("onDone?.(x.date)") < off.indexOf("p.catch(fail("), "휴강: 칸 먼저 바꾸고 다시 그린 뒤 저장 · 실패하면 되돌림"); }
assert.ok(T.includes('id="nxMove">📅 다음 레슨 ${esc(calDay(nx.date))} ${esc(nx.time)} · 바꾸기</button>'), "수강생 화면 맨 위에서 바로");
assert.ok(!/메시지 보내기|변경 요청/.test(grab("calMoveSheet")), "앱 안 메시징 없음");
console.log("sched-edit ok");
