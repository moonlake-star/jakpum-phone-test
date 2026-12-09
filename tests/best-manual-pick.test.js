// (12/09 사용자) 베스트 구간 직접 고르기 + 후보 칸 앞뒤 문장
const fs = require("fs"), assert = require("assert");
const src = fs.readFileSync(__dirname + "/../teacher/index.html", "utf8");
const grab = (re) => src.match(re)[0];
const code = [grab(/function bestOptions\(\)[\s\S]*?\n}\n/), grab(/function bestSingles\(\)[\s\S]*?\n}\n(?=\/\/ ──)/), grab(/function manualBest\(\)[\s\S]*?\n}\n/),
  grab(/function mbLyricish[\s\S]*?\n}\n/), grab(/const CTX_BEFORE[\s\S]*?\nfunction candCtxHTML[\s\S]*?\n}\n/)].join("\n");
const env = (cur) => new Function("cur", "roleOf", "esc", "regenAdopted", code + "; return { bestOptions, bestSingles, manualBest, candCtxHTML };")(cur, (sp) => sp === "A" ? "teacher" : "student", (x) => String(x), () => null);
const cur = { best: { status: "none" }, clips: [{ name: "MB1.mp3", id: "F1" }], review: { manual: [{ id: "MB1", start: 60, end: 100, best: true }], bestSingle: { manual: "MB1", file_id: null, over: true } },
  segs: [{ start: 0, end: 5, speaker: "A", text: "한번 불러 볼게요 처음부터" }, { start: 6, end: 40, speaker: "B", text: "푸른 들판 너머로 노래가" }, { start: 41, end: 44, speaker: "A", text: "좋아요 아주 좋았어요" }, { start: 45, end: 50, speaker: "A", text: "다음은 후렴을 해 볼게요 그래서 여기서" }] };
const E = env(cur);
assert.strictEqual(E.manualBest().clip.id, "F1");
const o = E.bestOptions()[0];
assert.ok(o && o.file_id === "F1" && o.singlePicked && o.len === 40, "AI 결과가 없어도 직접 고른 구간이 오늘의 베스트");
const E2 = env({ ...cur, clips: [] });
assert.deepStrictEqual(E2.bestOptions(), [], "잘리기 전엔 비어 있음(화면은 '자르는 중' 안내)");
const h = E.candCtxHTML({ start: 0, cues: [{ kind: "praise", start: 41 }] });
assert.ok(h.includes("푸른 들판") && h.includes("cl cue") && h.includes("한번 불러") && h.includes("다음은 후렴"), "칭찬 앞 2줄 + 칭찬 + 뒤 1줄");
assert.ok(/🎵/.test(h), "노래 줄 표시");
assert.ok(src.includes('Brand.layer(() => { try { hlPlay = null; full.pause(); } catch {} window.mbFollow = null;'), "구간 고르기 창은 뒤로 가기 규칙(Brand.layer)");
assert.ok(src.includes("bestSingle = { manual: id"), "저장하면 직접 고른 구간을 베스트로");
console.log("best-manual-pick ok");
// (12/09) 말풍선을 누르면 바로 재생 + 멈출 때까지 계속 + 지금 줄 따라가기
assert.ok(src.includes("st.a = x.start; st.b = null; playFrom(x.start);") && src.includes("window.mbFollow(t)") && src.includes('data-mb="pp"'));
// (12/09) 베스트 원본 시간대 표시 + 창 열면 지금 베스트로 + 바로 이동 칩
assert.ok(src.includes("function bestSrcRange(o)") && src.includes('id="mbSrc"') && src.includes("const mbx = manualBest(), cr = focus || (mbx ?") && src.includes('data-mbj="${i}"'));
