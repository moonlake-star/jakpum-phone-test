// (11/02 사용자) 수강생 '나의 성장': 낮아진 날 격려 문구(사실 기반), 같은 곡 비교, 보이기 설정
const fs = require("fs"), assert = require("assert");
const t = fs.readFileSync(__dirname + "/../teacher/index.html", "utf8"), s = fs.readFileSync(__dirname + "/../student/index.html", "utf8");
const g = (src, re) => { const m = src.match(re); assert.ok(m, String(re)); return m[0]; };
const f = new Function(g(t, /function growthCheer\([\s\S]*?\n\}\n/) + "return growthCheer;")();
const P = (d, v, tt) => ({ d, v, t: tt });
assert.strictEqual(f({ prev: P("2026-10-29", 50, "a"), last: P("2026-10-30", 55, "a"), first: P("", 40), best: P("", 55) }), "", "오르면 격려 문구 없음");
assert.ok(/처음 불러 본 곡|새 곡/.test(f({ prev: P("x", 60, "a"), last: P("2026-10-30", 50, "사랑으로"), first: P("", 40), best: P("", 60), newSong: true })), "새 곡이면 새 곡 격려");
const c = f({ prev: P("x", 60, "a"), last: P("2026-10-31", 50, "a"), first: P("", 40), best: P("", 62), newSong: false });
assert.ok(/62%|40%/.test(c) && !/꾸준히 부르는 중/.test(c), "최고·첫 기록 사실로 격려, '꾸준히 부르는 중' 안 씀");
const h = new Function("esc", g(s, /function growthHtml\([\s\S]*?\n\}\n/) + "return growthHtml;")((x) => String(x));
const out = h({ kind: "growth", n: 5, first: P("2026-10-22", 45), last: P("2026-10-30", 58), best: P("2026-10-29", 62), pts: [P("2026-10-22", 45), P("2026-10-29", 62), P("2026-10-30", 58)], same: [{ title: "사랑으로", n: 2, first: P("2026-10-22", 44), last: P("2026-10-29", 61) }], tip: "중간 음 위에서 찍기", cheer: "" });
// (11/21) %p 대신 10음 기준 말 · 같은 곡 처음 vs 지금이 맨 위
assert.ok(out.includes("10음 중 5음 → 6음") && out.includes("10음 중 4음 → 6음") && out.includes("최고 62%") && out.includes("사랑으로") && out.includes("선생님의 한 마디"));
assert.ok(!/%p/.test(out), "%p 없음");
assert.ok(out.indexOf("사랑으로") < out.indexOf("모든 레슨 노래"), "같은 곡 비교가 위");
assert.ok(out.includes("처음 5음") && out.includes("최고 6음"), "그래프 첫·끝 점에 처음/최고(그날까지 최고 — 12/07 사용자)");
assert.ok(!/센트|낮게 \d|플랫/.test(out), "수강생에겐 센트·낮게 % 없음");
assert.ok(h({ kind: "growth", n: 1, first: P("", 40), last: P("", 40) }).includes("기록이 쌓이는 중"));
assert.ok(t.includes('lesson_id: "_growth"') && s.includes('l.id !== "_growth"'));
console.log("student-growth ok");
{ const o2 = h({ kind: "growth", n: 4, first: P("2026-10-01", 60), last: P("2026-11-01", 50), best: P("2026-10-15", 70),
    pts: [P("2026-10-01", 60), P("2026-10-15", 70), P("2026-10-22", 55), P("2026-11-01", 50)],
    same: [{ title: "떨어진곡", n: 2, first: P("2026-10-01", 70), last: P("2026-11-01", 60) }] });
  assert.ok(o2.includes("최고 70%") && !o2.includes("떨어진곡") && !o2.includes("50%"), "떨어진 값은 앞에 안 나옴(최고 기록·계단 그래프), 같은 곡 하락은 숨김"); }
console.log("student-growth best-only ok");
