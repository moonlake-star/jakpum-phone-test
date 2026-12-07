// (12/07 사용자 '수정하면 바로바로 화면에 반영 · 몇 초씩 걸리는 곳이 없게 전수조사', '캘린더에서도 그래')
// 버튼을 누르면 화면(로컬 상태)을 먼저 바꾸고 저장은 뒤에서 — 실패하면 원래대로 되돌리고 알림
const assert = require("assert"), fs = require("fs"), path = require("path");
const T = fs.readFileSync(path.join(__dirname, "..", "teacher", "index.html"), "utf8");
const S = fs.readFileSync(path.join(__dirname, "..", "student", "index.html"), "utf8");
const grab = (name, src = T) => { const i = src.indexOf("function " + name + "("); assert.ok(i >= 0, name); let d = 0; const j = src.indexOf("{", i); for (let k = j; k < src.length; k++) { if (src[k] === "{") d++; else if (src[k] === "}" && !--d) return src.slice(i, k + 1); } };
const region = (from, to, src = T) => { const i = src.indexOf(from); assert.ok(i >= 0, from); const j = src.indexOf(to, i + from.length); assert.ok(j > i, to); return src.slice(i, j); };
const before = (txt, a, b, msg) => { const i = txt.indexOf(a), j = txt.indexOf(b); assert.ok(i >= 0 && j >= 0 && i < j, msg + ` (${a} → ${b})`); };

// ── 레슨 캘린더 ──
{ // 옮기기·휴강: 칸(출석 캐시) 먼저 → 창 닫고 다시 그림 → 구글 캘린더 PATCH는 bgWrite · 실패하면 undo + 다시 그림 + 알림
  const ms = grab("calMoveSheet");
  const ok = ms.slice(ms.indexOf('$("mvOk").onclick'));
  before(ok, "calAttEdit(x,", "bgWrite(() => calMoveEvent(", "옮기기: 칸 먼저");
  before(ok, "onDone?.(dt);", "p.catch(fail(\"옮기기\", undo))", "옮기기: 다시 그린 뒤 실패 처리");
  assert.ok(!/await calMoveEvent|await schMove/.test(ms), "옮기기·휴강은 저장을 기다리지 않음");
  assert.ok(/const fail = \(what, back\) => \(err\) => \{ back\?\.\(\); onDone\?\.\(x\.date\); toast\(`\$\{what\} 실패 · 원래대로 돌렸어요/.test(ms), "실패: 되돌리고 원래 날짜로 다시 그림");
  // calAttEdit 동작: 바로 고치고, undo는 원래 칸·다음 레슨으로
  const att = { students: { S1: { next_lesson: "2030-01-08T19:00:00+09:00", days: [{ date: "2030-01-08", time: "19:00", s: "scheduled", event_id: "E1" }, { date: "2030-01-15", time: "19:00", s: "scheduled", event_id: "E2" }] } } };
  const saved = []; const LS = { set: (k, v) => saved.push(JSON.stringify(v)) };
  const calAttEdit = new Function("att", "LS", grab("calAttEdit") + "; return calAttEdit;")(att, LS);
  const undo = calAttEdit({ sid: "S1", event_id: "E1" }, (s, dd) => { dd.s = "cancelled"; s.next_lesson = "2030-01-15T19:00:00+09:00"; });
  assert.strictEqual(att.students.S1.days[0].s, "cancelled", "누르자마자 휴강 칸"); assert.strictEqual(att.students.S1.next_lesson, "2030-01-15T19:00:00+09:00"); assert.ok(saved.length === 1, "이 폰 캐시에도");
  undo(); assert.strictEqual(att.students.S1.days[0].s, "scheduled", "실패하면 되돌림"); assert.strictEqual(att.students.S1.next_lesson, "2030-01-08T19:00:00+09:00");
  assert.strictEqual(typeof calAttEdit({ sid: "없음", event_id: "X" }, () => { throw new Error("부르면 안 됨"); }), "function", "없는 칸이면 아무것도 안 함");
}
{ // 강사 일정 고치기·등록 창: 창 먼저 닫고 다시 그림 · 실패하면 다시 그리고 알림
  const ed = grab("schEditSheet");
  before(ed, "d.remove(); toast(", "p.catch((err) => { onDone?.(x.date);", "고치기(휴강·지우기): 화면 먼저");
  assert.ok(!/await schCancel|await schDelete/.test(ed), "기다리지 않음");
  const add = grab("schAddSheet");
  before(add, "close(); onDone?.(dt);", "p.then((k) =>", "등록: 임시 칸을 먼저 그림");
  assert.ok(/등록 실패 · 원래대로 돌렸어요/.test(add) && !/await schAdd/.test(add));
  assert.ok(/_tmp: true/.test(grab("schAdd")) && /made\[k\]\.event_id = ev\.id/.test(grab("schAdd")), "새 일정: 임시 칸 먼저 · 응답의 일정 id를 채움");
}
{ // 확인 필요(출석·일정 점검): 이 폰 기록 먼저 → 목록·달력에서 바로 빠짐 → 저장은 뒤에서, 실패하면 기록 되돌림
  const src = grab("attDecide");
  before(src, 'LS.set("vn_att_dec", loc)', "await writeJSON(db, ATT_DEC", "확인 필요: 기록 먼저");
  const store = {}, LS = { get: (k) => store[k] ? JSON.parse(store[k]) : null, set: (k, v) => { store[k] = JSON.stringify(v); } };
  const attLocal = () => LS.get("vn_att_dec") || {}, toasts = [];
  const mk = (fail) => new Function("att", "attLocal", "LS", "cfg", "window", "toast", "bgWrite", "list", "api", "writeJSON", "DRIVE", "ATT_DEC", src + "; return attDecide;")(
    { _db: "DB" }, attLocal, LS, { students: { S1: { name: "홍길순" } } }, { open() {} }, (m) => toasts.push(m), (fn) => Promise.resolve().then(fn),
    async () => [], async () => ({ json: async () => ({}) }), async () => { if (fail) throw new Error("네트워크"); return "F"; }, "D", "출석_결정.json");
  (async () => {
    const p = mk(true)({ key: "E1", sid: "S1" }, "makeup");
    assert.strictEqual(attLocal().E1, "makeup", "누르자마자 이 폰 기록(할 일에서 빠짐)"); assert.ok(toasts.length, "알림도 바로");
    await p.catch(() => {}); assert.ok(!("E1" in attLocal()), "실패하면 기록 되돌림");
    await mk(false)({ key: "E2", sid: "S1" }, "ok"); assert.strictEqual(attLocal().E2, "ok", "성공하면 그대로");
    const sheet = grab("attSheet"); before(sheet, "attDecide(x, v).catch(", "redraw(); }", "확인 창: 다시 그리기를 기다리지 않음");
    const ano = grab("anoDecide"); before(ano, 'LS.set("vn_att_dec", loc)', "bgWrite(() => anoSave(", "일정 점검도 기록 먼저");
    console.log("optimistic-save calendar ok");
  })().catch(e => { console.error(e); process.exit(1); });
}
{ // 다음 레슨에 할 것 ✓확인: 바로 그리고, 구글 캘린더 넣기·저장은 뒤에서, 저장 실패면 확인 전으로
  const np = region('el.querySelector("#npOk").onclick', "\n}\n");
  before(np, "renderNextPlan(); toast(", "const c = await cp, saved = await sp;", "✓확인: 화면 먼저");
  assert.ok(/rv\.next_plan_ok_at = was/.test(np), "저장 실패면 확인 전으로");
}

// ── 그 밖의 화면 ──
{ const pf = region("const perfOpt = (items, fn) => {", "\n  };\n");   // 공연 기록
  before(pf, "draw(next)", "bgWrite(() => perfSave(sid, fn))", "공연 추가·지우기: 목록 먼저");
  assert.ok(/원래대로 돌렸어요/.test(pf) && /perfQ = perfQ\.catch/.test(pf), "실패하면 되돌림 · 저장은 차례로");
  const ps = region("const persist = (msg, before) => {", "mqPaint(card");   // 과제 답장
  before(ps, "openSubs(sid, box, sc)", "writeJSON(sc.folder, SUBS", "과제 답장: 목록 먼저(네트워크 없이)");
  assert.ok(/Object\.assign\(rec, snap\)/.test(ps), "답장 기록 실패하면 되돌림");
  assert.ok(/const subs = pre && pre\.sid === sid \? pre : await loadSubs\(st\)/.test(T), "다시 그릴 땐 받아 둔 기록으로");
  const sh = region('const was = on; on = want; paint();', 'if ($("smShare")) paint();');   // 링크 공유 켜기/끄기
  before(sh, "paint(); toast(", 'portal("t_share_ok"', "링크 공유: 켜짐/꺼짐 먼저"); assert.ok(/on = was;/.test(sh), "실패하면 되돌림");
  const mb = grab("mkBatch");   // 메이크업 여러 곡 숨기기·보이기·휴지통
  before(mb, "done();", "await bgWrite(", "여러 곡: 목록 먼저"); assert.ok(/원래대로 돌렸어요/.test(mb) && /j\.req = prev\.get\(j\)/.test(mb));
  const mt = region('if ($("mkTrash")) $("mkTrash").onclick', "\n}\n");   // 메이크업 한 곡 휴지통
  before(mt, "after(\"모든 파일을", "bgWrite(() => api(", "한 곡 휴지통: 목록에서 먼저"); assert.ok(/다시 넣어 뒀어요/.test(mt));
  const rp = region("const save = async (edits, msg) => { const on = ", "box.querySelectorAll(\"[data-rpok]\")");   // 수강생 리포트 저장
  before(rp, "paintReport(box, sid, { ...rec, report_teacher:", "setReportTeacher(sid, edits)", "리포트: 고친 칸 먼저"); assert.ok(/paintReport\(box, sid, rec, st\)/.test(rp), "실패하면 원래 리포트");
  const sp = region("ok.onclick = async () => {   // (12/07", "\n    };\n");   // 화자 확인
  before(sp, 'toast("화자를 확인했어요")', "const saved = await sp;", "화자 확인: 먼저"); assert.ok(/speakers_confirmed_at = was/.test(sp));
  const na = grab("npAddToLatest"); before(na, 'btn.textContent = "✓ 넣었어요"', "await writeJSON(null, REVIEW", "코칭 제안 넣기: 버튼 먼저");
  const pv = region("const save = (msg) => {", "const doneAt =");   // 미리보기 칸 저장
  before(pv, "paintDeliver();", "return p.then(", "미리보기 칸: 다시 그리기를 기다리지 않음");
  assert.ok(/btnDone\(b, true, "✓ 임시저장됨"\); toast\("임시저장했어요/.test(T), "임시저장 ✓ 먼저");
  // 메이크업 진행 목록 취소·다시: 동작으로 확인
  const mj = grab("mkJobSet"), toasts = [], paints = [];
  const mk = (cur, fail) => new Function("readJSON", "writeJSON", "bgWrite", "mkRunPaint", "toast", "kick", "errMsg", "MKREQ", "async " + mj + "; return mkJobSet;")(
    async () => ({ ...cur }), async () => { if (fail) throw new Error("네트워크"); return "R"; }, (fn) => Promise.resolve().then(fn), (sid) => paints.push(sid), (m) => toasts.push(m), () => {}, (e) => e.message, "요청.json");
  (async () => {
    const j = { reqId: "R", folder: { id: "F" }, req: { status: "queued", title: "곡" } };
    const p = mk({ status: "queued" }, true)("S1", j, { status: "canceled" });
    assert.strictEqual(j.req.status, "canceled", "누르자마자 취소로 보임"); assert.ok(paints.length >= 1);
    await p; assert.strictEqual(j.req.status, "queued", "저장 실패면 되돌림"); assert.ok(/원래대로 돌렸어요/.test(toasts.at(-1)));
    const j2 = { reqId: "R", folder: { id: "F" }, req: { status: "queued" } };
    await mk({ status: "working" }, false)("S1", j2, { status: "canceled" });
    assert.strictEqual(j2.req.status, "working", "이미 시작한 곡은 서버 상태로"); assert.strictEqual(toasts.at(-1), "이미 시작했거나 끝난 곡이에요");
    console.log("optimistic-save others ok");
  })().catch(e => { console.error(e); process.exit(1); });
}
{ // 수강생 앱: 공유 링크 끊기 — 줄을 먼저 숨기고 서버는 뒤에서
  const i = S.indexOf('box.querySelectorAll("[data-shx]")'), sx = S.slice(i, S.indexOf("} catch {} };", i));
  before(sx, 'row.style.display = "none"', 'await call("share_revoke"', "링크 끊기: 줄 먼저");
  assert.ok(/row\.style\.display = ""/.test(sx), "실패하면 다시 보임");
}
// 손대지 않기로 한 곳(성장·보정 편집기)은 그대로
assert.ok(T.includes("await writeJSON(job.folder.id, MKREQ, r, job.reqId); Promise.resolve().then(() => kick())"), "v3 음정 확정 저장은 그대로");
console.log("optimistic-save ok");
