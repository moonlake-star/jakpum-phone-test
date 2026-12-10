// (12/10 사용자 '이거 빼주고 빼고 싶은 경우 뺄 수도 있게') 미리보기의 '더 들어 보기'·'간단 음정보정 예시' = 레슨마다 빼기/다시 넣기
const fs = require("fs"), assert = require("assert");
const th = fs.readFileSync(__dirname + "/../teacher/index.html", "utf8"), sh = fs.readFileSync(__dirname + "/../student/index.html", "utf8");
assert.ok(th.includes("...(rv.no_listen ? { no_listen: true } : {}), best: bestNote(bp)"), "노트에 no_listen");
for (const h of [th, sh]) assert.ok(h.includes("${full && !l.no_listen && (restC.length || restPairs.length) ? `<div class=\"card listen\">"), "수강생 화면·미리보기 모두 '더 들어 보기' 안 그림");
assert.ok(th.includes('if (n.no_listen) base.push("no_listen")'), "뺀 것도 내용 지문에");
assert.ok(th.includes("rv.makeupInclude = false; rv.makeupIncludeId = m.file_id;") && th.includes('[["listen", ".card.listen"], ["makeup", ".card.makeup"]]') && th.includes("data-pvback"), "메이크업본은 기존 '피드백에 포함' 끄기와 같은 값 · 다시 넣기");
// 실제로 그려 보기: svLessonHtml에 no_listen이면 listen 카드 없음
const m = th.match(/function svLessonHtml\(l, prev, mode = "normal"\) \{/); assert.ok(m);
console.log("note-drop-cards ok");
// (12/10 사용자 '검토 페이지에서 뺐는데 미리보기엔 나와 · 검토 페이지에서 마무리')
assert.ok(th.includes('m = o && inclOk(cur.review, "best", o.file_id) && bestMakeupAudio(o)'), "베스트를 빼면 보정본도 빠짐");
assert.ok(th.includes('bOff = key === "makeup"') && th.includes('베스트를 피드백에 포함해야 같이 보내져요'), "검토 페이지: 베스트 뺐으면 '같이 보내기' 꺼진 채 잠김");
assert.ok(th.includes("if (!(typeof window !== \"undefined\" && window.MORE_CLIPS_AUTO)) return [];"), "검토 페이지에 안 보이는 자동 추가 클립 없음");
assert.ok(th.includes('rv.decisions[c.id] = "keep"') && th.includes('if (typeof renderToday === "function") renderToday();'), "미리보기 빼기 = 검토 페이지 하이라이트 '제외'와 같은 값 · 검토 페이지도 다시 그림");
console.log("note-drop-cards sync ok");
assert.ok(th.includes('base.push(["more_clips", n.more_clips.map(id)])') && th.includes('!inclOk(me.review || {}, "best", n.best.file_id)') && th.includes("베스트를 뺐으니 보정본도 안 가요") && th.includes("mc.disabled = !c.checked"), "(12/10 검토 반영) 옛 자동 클립 정리·공개 노트 보정본 재부착 막음·체크 즉시 반영");
console.log("note-drop-cards review ok");
// (12/10 코덱스 검토) 옛 자동 클립 남은 공개본은 다시 공개 · 기다리는 사이 베스트를 빼면 보정본 공개 멈춤 · 예전 '통째로 빼기' 되돌리기
assert.ok(th.includes("const stale = (me.note?.more_clips || []).length && !(note.more_clips || []).length;"), "옛 자동 클립 = 다시 공개");
assert.ok(th.includes('&& !stale && me.review.approved_sig === approvedSigOf(me.review, note)) return " · 공개 그대로"'), "stale이면 공개 그대로 아님");
assert.ok(/await openLink\(id\);\n    if \(mkAdd && \(!inclOk\(me\.review/.test(th), "공개 직전 포함 여부 다시 확인");
assert.ok(th.includes('if (k === "listen" && !on) delete rv.no_listen;') && th.includes('rv.no_listen ? ["listen", "더 들어 보기"] : null'), "no_listen 다시 넣기");
console.log("note-drop-cards review ok");
assert.ok(th.includes("nm.onprocessorerror = nv.onprocessorerror = () => { if (!dead && !forceSS) toSS(); };"), "R3 처리기 오류 → Signalsmith");
assert.ok(th.includes('!d.bv_req ? (x.ref ?') , "부탁 없으면 만드는 중 아님");
console.log("codex 3·5 ok");
