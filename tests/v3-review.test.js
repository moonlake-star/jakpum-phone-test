// (11/21 화면 개편 4단계) 새 검수 화면 — 상태 문구·버튼, 노란 문장 표시(안전한 글), 미션 후보, 다음 검토 고르기, 연결
const fs = require("fs"), assert = require("assert");
const T = fs.readFileSync(__dirname + "/../teacher/index.html", "utf8");
const V = new Function(T.match(/\/\/#v3-begin\n([\s\S]*?)\/\/#v3-end/)[1] + "return { v3Status, v3Mark, v3MissionChoices, v3NextTarget };")();
const esc = (x) => String(x ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const M = (o) => ({ off: false, warn: [], other: [], st: "", ...o });
// 상태
assert.deepEqual([V.v3Status(M({ warn: [{}, {}] })).can, V.v3Status(M({ warn: [{}, {}] })).btn], [false, "공개하기 (확인 2개 남음)"], "노란 문장이 남으면 공개 못 함");
assert.equal(V.v3Status(M({ other: [{ msg: "이번 주 미션이 ‘미설정’이에요" }] })).can, false);
assert.ok(V.v3Status(M({ other: [{ msg: "이번 주 미션이 ‘미설정’이에요" }] })).msg.includes("미설정"), "막는 이유를 그대로 보여 줌");
assert.equal(V.v3Status(M({})).can, true); assert.equal(V.v3Status(M({})).btn, "공개하기");
assert.equal(V.v3Status(M({ st: "published" })).can, false, "고친 게 없으면 다시 공개 버튼 안 켜짐");
assert.equal(V.v3Status(M({ st: "published_stale" })).can, true);
assert.equal(V.v3Status(M({ off: true, warn: [{}] })).can, false, "동의 철회·선생님 본인은 공개 안 함");
// 노란 문장: 글은 안전하게(태그 무력화), 확인할 문장만 표시
const h = V.v3Mark("안녕 <b>x</b>\n후렴 끝음이 낮아요.", [{ text: "후렴 끝음이 낮아요." }], esc);
assert.ok(h.includes("&lt;b&gt;x&lt;/b&gt;") && h.includes('<mark class="v3w">후렴 끝음이 낮아요.</mark>') && h.includes("<br>"));
assert.ok(!V.v3Mark("<script>", [], esc).includes("<script>"));
// 미션 후보
assert.deepEqual(V.v3MissionChoices(["립트릴 3분"], ["립트릴 3분", "허밍 5분"], "후렴만 천천히"), ["립트릴 3분", "허밍 5분", "후렴만 천천히"]);
assert.equal(V.v3MissionChoices(["a"], ["b", "c", "d", "e"], "f").length, 4);
// 다음 검토: 같은 수강생 먼저, 오래된 날짜 먼저, 14일 넘은 것·이미 공개·지금 레슨 빼고
const rows = (xs) => xs.map(([d, o]) => ({ l: { name: d + "_레슨" }, ai: true, fb: false, pub: false, ...o }));
const S = { A: { name: "가", _rows: rows([["2026-11-20"], ["2026-11-18"], ["2026-11-10", { pub: true }]]) }, B: { name: "나", _rows: rows([["2026-11-15"], ["2026-10-01"]]) } };
const days = (n) => (Date.parse("2026-11-21") - Date.parse(n.slice(0, 10))) / 864e5;
assert.deepEqual(V.v3NextTarget(S, { sid: "A", i: 0 }, days), { sid: "A", i: 1, name: "가", date: "2026-11-18", same: true });
assert.deepEqual(V.v3NextTarget({ B: S.B }, { sid: "A", i: 0 }, days).i, 0, "다른 수강생 · 14일 넘은 것 뺌");
assert.equal(V.v3NextTarget({ B: { name: "나", _rows: rows([["2026-11-15", { ai: false }]]) } }, null, days), null, "AI 초안 없으면 대상 아님");
// 연결: 옛 화면 함수 재사용, 켜기 설정, 카톡 보냄 즉시 표시·되돌리기
assert.ok(/async function v3Publish\(me\) \{[\s\S]*?await saveReview\(false\)/.test(T), "공개는 옛 화면과 같은 saveReview(false) → publishOnSave");
assert.ok(/sentQuickAct\(me, b\.dataset\.v3a/.test(T), "노란 문장 맞아요·빼기는 같은 함수");
assert.ok(/id="v3Btn">📝 검수 화면으로 돌아가기</.test(T) && !/id="v3Def"/.test(T), "자세히 화면에서 검수 화면으로 돌아가기(켜고 끄기 없음)");
assert.ok(/if \(!rv\.kakao_sent_at\) await mark\(true\);\n    location\.href = /.test(T) && /id="v3KkUndo">되돌리기/.test(T), "복사된 뒤 카톡 열기 순간 보냄 표시, 되돌리기");
assert.ok(/if \(k === "fb"\) \{ updateFeedbackDraft\(v\); if \(rv\.fb_v === 2 && fbMoveBlocks\(rv\)\)/.test(T), "한마디 고치기도 목록은 칸으로(3단계 규칙)");
console.log("v3-review OK");
// (코덱스 검토 #896 후속) P0 공개 중 레슨 바꾸기 막음 · P1 옛 형식 글 동기화 · '다음 미션' 제목 · 카톡 표시 · 화면 바뀌면 닫힘
{
  assert.ok(/if \(pubLock && Date\.now\(\) - pubLock\.at < 120000\) \{ toast\("공개하는 중이에요/.test(T), "공개 중엔 다른 레슨을 안 엶");
  assert.ok(/if \(cur !== me\) return " · 다른 레슨으로 바뀌어 공개는 안 했어요";/.test(T), "공개 직전 레슨이 바뀌었으면 공개 안 함");
  assert.ok(/const ownLock = !pubLock; if \(ownLock\) pubLockOn\(me\);/.test(T) && /pubLockOn\(me\); me\._v3Busy = true;/.test(T), "schedAct·새 화면 공개 모두 잠금");
  assert.ok(/if \(rv\.fb_v !== 2\) updateFeedbackDraft\(setBlock\(rv\.feedback, head,/.test(T), "옛 형식은 글 속 목록도 같이 바꿈");
  const mc = new Function(T.match(/function missionConsistent\(note\) \{[\s\S]*?\n\}\n/)[0] + "return missionConsistent;")();
  assert.equal(mc({ fb_v: 2, feedback: "글\n다음 미션\n· a\n· b\n· c", practice: ["x"] }), false, "'다음 미션' 목록이 남아 있으면 불일치");
  assert.equal(mc({ fb_v: 2, feedback: "글\n오늘 중요한 포인트\n· a", practice: ["x"] }), false, "새 형식인데 포인트 목록 제목이 남아도 불일치");
  assert.equal(mc({ feedback: "글\n다음 미션\n· 립트릴", practice: ["립트릴"] }), true, "옛 형식: 같은 내용이면 통과");
  assert.ok(/if \(!copied\) \{ toast\("복사가 안 됐어요/.test(T), "복사 실패면 보냄 표시 안 함");
  assert.ok(/me\._v3KkPrev = snap;/.test(T) && /if \(!ok\) \{ const put = /.test(T), "되돌리기는 원래 값으로 · 저장 실패면 표시 되돌림");
  assert.ok(/function show\(view\) \{ syncBackHistory\(view\);[^\n]*try \{ if \(document\.getElementById\("v3"\)\) v3Close\(true\);/.test(T), "화면이 바뀌면 새 검수 화면 닫힘");
  assert.ok(/if \(cur !== me \|\| !document\.getElementById\("v3"\)\) \{ close\(\); return toast\("다른 레슨으로 바뀌어서/.test(T), "고치기 창은 다른 레슨이면 적용 안 함");
}
console.log("v3-review follow-up OK");

// (12/02 원장 공개 검토) 기본 화면 · 공개 완료를 기다림 · 베스트/하이라이트 안으로
assert.ok(/window\._v3Once = false; setTimeout\(\(\) => \{ if \(cur === me\) v3Open\(me\); \}, 0\);/.test(T) && !/V3_KEY/.test(T), "레슨을 열면 언제나 검수 화면(하나로 고정)");
assert.ok(/\$\("v2Send"\)\.onclick = \(\) => \{ if \(cur\) v3Open\(cur\); \};/.test(T) && /b\.textContent = "📝 검수 화면으로"/.test(T) && !/↓ 다음 카드 \(/.test(T), "자세히 화면 아래 막대도 검수 화면으로 — 공개·카톡은 한 곳");
assert.ok(/id="v3Old">← 뒤로<\/button>/.test(T) && /\$\("btnBack"\)\.click\(\)/.test(T), "검수 화면 뒤로 = 레슨 목록");
assert.ok(!/\(시험\)<\/button>/.test(T) && !/← 옛 화면/.test(T), "'시험'·'옛 화면' 문구 없음");
assert.ok(/me\._pubP = bgWrite\(async \(\) =>/.test(T) && /return pub;\n    \}\)\.catch/.test(T), "저장이 공개 약속을 남김");
assert.ok(/ok = await saveReview\(false\); if \(ok && me\._pubP\) await me\._pubP;[\s\S]{0,200}const st = v2State\(me\);/.test(T), "공개가 끝난 뒤 상태 확인 → 카톡 단계");
assert.ok(/v3Return\(\);[^\n]*\n  d\.innerHTML = `<div class="v3in">/.test(T) && /v3Borrow\(\); d\.scrollTop = y;/.test(T) && /const ly = d\._ly; v3Return\(\); d\.remove\(\);/.test(T), "카드를 빌려 오고 다시 그리기·닫기 전에 돌려놓음");
assert.ok(/id="v3slot_todayCard"/.test(T) && /id="v3slot_hlCard"/.test(T), "베스트·하이라이트 자리");

// (12/02 사용자) 추천 곡: 번호 칸 4 · 안 넣기 체크 · 바꾸기·고치기
assert.ok(/<span class="v3n">4<\/span> 🎵 추천 곡/.test(T) && /id="v3SongOn"\$\{rv\.no_song \? "" : " checked"\}/.test(T), "추천 곡 칸·체크");
assert.ok(/\$\("v3SongOn"\)\.onchange = \(e\) => \{ if \(e\.target\.checked\) delete rv\.no_song; else rv\.no_song = true; v3Changed\(me\); \};/.test(T), "체크를 끄면 no_song → 노트에서 빠짐");
assert.ok(/if \(k === "song"\) return v3SongEdit\(me\);/.test(T) && /data-v3s="more"/.test(T), "고치기·다른 곡");
// (12/03 사용자) 추천 곡 ▶ 유튜브 링크 · 미리 받아 온 후보를 열면 전부(각각 ▶·이걸로)
assert.ok(/class="v3yt" href="\$\{ytSearchUrl\(rv\.song\.title, rv\.song\.artist\)\}"/.test(T), "지금 곡 유튜브");
assert.ok(/다른 후보 \$\{cs\.length\}곡 모두 보기/.test(T) && /cs\.map\(\(x, i\) =>[\s\S]{0,400}ytSearchUrl\(x\.title, x\.artist\)[\s\S]{0,120}data-v3s="\$\{i\}">이걸로/.test(T), "후보 전부·각각 유튜브·이걸로");
console.log("v3 song cands ok");
// (12/03 사용자) 새 화면 아래 임시저장·미리보기 · 열 때 글 속 목록 제목 정리
assert.ok(/id="v3Save"[^>]*>💾 임시저장</.test(T) && /id="v3Pv"[^>]*>👀 미리보기</.test(T) && /\$\("v3Pv"\)\.onclick = \(\) => openStudentView\(v2Lv\(\)\)/.test(T));
assert.ok(/if \(me\.review\?\.fb_v === 2 && fbMoveBlocks\(me\.review\)\)/.test(T));
console.log("v3 save/preview ok");
assert.ok(/data-v3e="song"\$\{rv\.no_song \? " disabled" : ""\}>✎ 직접 입력</.test(T), "추천 곡 직접 입력"); console.log("song direct ok");
// (12/04 사용자 '공개·카톡 했는데 공개하기가 살아 있다') 서버 상태 확인 전이라도 공개 기록이 있으면 '공개함' · 카톡 보냄 표시
{
  const R = { published_at: "2026-12-04T01:00:00Z", approved_sig: "s", kakao_sent_at: "x" };
  for (const st of ["unknown", "approved_unsaved", ""]) { const S = V.v3Status(M({ st, rv: R })); assert.equal(S.can, false, st); assert.equal(S.btn, "✓ 공개함"); assert.ok(S.msg.includes("카톡 보냄 ✓")); }
  assert.ok(V.v3Status(M({ st: "published", rv: R })).msg.startsWith("✓ 수강생에게 공개 중 · 카톡 보냄 ✓"));
  assert.equal(V.v3Status(M({ st: "draft", rv: R })).btn, "고친 내용으로 다시 공개", "공개 뒤 고쳤으면 다시 공개");
  assert.equal(V.v3Status(M({ st: "draft", rv: {} })).btn, "공개하기", "공개 전은 그대로");
  console.log("v3 published status ok");
}
// (12/10 사용자 '공개하기를 했으면 공개하기 버튼이 비활성화 바로') 공개 중·공개 직후(서버 확인 전)에도 같은 내용이면 버튼 잠금, 고치면 다시 열림
{
  const fs_ = require("fs"), H_ = fs_.readFileSync(require("path").join(__dirname, "../teacher/index.html"), "utf8"), a_ = require("assert");
  a_.ok(H_.includes('jp = (me._v3Busy || (me._v3PubSig && me._v3PubSig === sg)) && S1.can ? { msg: me._v3Busy ? "공개하는 중…" : "✓ 공개했어요 · 서버 상태 확인 중", btn: me._v3Busy ? "공개하는 중…" : "✓ 공개함", can: false'), "공개 중·직후 잠금");
  a_.ok(H_.includes("if (ok) { try { me._v3PubSig = approvedSigOf(me.review, buildNote()); } catch {} }"), "공개한 내용 서명 기억");
  console.log("v3 publish lock ok");
}
