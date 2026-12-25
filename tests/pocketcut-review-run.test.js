// 포켓컷 폰 검수 페이지를 가짜 드라이브로 실제 실행: 목록 → 영상 열기 → 자막 고치기·지우기·장면 빼기 → 보내기(요청 폴더에 올라가는 내용)
const fs = require("fs"), assert = require("assert"), path = require("path");
const root = path.join(__dirname, "..");
let JSDOM; try { ({ JSDOM } = require("jsdom")); } catch { console.log("pocketcut-review-run: jsdom 없음 — 건너뜀"); process.exit(0); }
const P = fs.readFileSync(root + "/pocketcut/index.html", "utf8").replace('<script src="https://accounts.google.com/gsi/client" async></script>', "")
  .replace('<script src="review.js?v=6"></script>', "<script>" + fs.readFileSync(root + "/pocketcut/review.js", "utf8") + "</script>");
const LIST = { items: [{ key: "p2:short_03", edit: "short_03", title: "쇼츠 셋", form: "short", rev: 9, dur: 40, state: "검수 대기", fixes: 0, video: "p2_short_03_r9.mp4", thumb: "p2_short_03_r9.jpg", prev: "p2_short_03_r9.mp4",
  caps: [{ i: 0, t: 1, e: 3, x: "하나" }, { i: 1, t: 5, e: 7, x: "둘" }], scenes: [{ i: 0, id: "c1", t0: 0, t1: 20 }, { i: 1, id: "c2", t0: 20, t1: 40 }] },
  { key: "f:A", edit: "frame_A", title: "틀형 · 첫 촬영", form: "short", rev: 1, dur: 34, state: "검수 대기", fixes: 0, video: "f_A_r1.mp4", frame: { cam: 100 },
    caps: [{ i: 0, t: 1, e: 3, x: "첫 마디 / 둘째 줄", m: 40, k: "say" }], scenes: [{ i: 0, id: "0", t0: 0, t1: 34 }] },
  { key: "p2:long_01", edit: "long_01", title: "롱폼 하나", form: "long", rev: 9, dur: 300, state: "수정본 도착", fixes: 2, video: "v.mp4", caps: [], scenes: [{ i: 0, id: "c9", t0: 0, t1: 300 }] }] };
(async () => {
  const calls = [], vers = [];
  const dom = new JSDOM(P, { url: "https://example.test/pocketcut/", runScripts: "dangerously", pretendToBeVisual: true,
    beforeParse(w) {
      w.localStorage.setItem("vn_tok", JSON.stringify({ t: "TOK", exp: Date.now() + 3e6 }));
      w.scrollTo = (x, y) => { w.__scroll = (w.__scroll || []).concat([y]); w.scrollY = y; };
      w.URL.createObjectURL = () => "blob:x"; w.CSS = w.CSS || {}; w.CSS.escape = w.CSS.escape || ((x) => String(x).replace(/["\\]/g, "\\$&")); w.URL.revokeObjectURL = () => {};
      w.HTMLMediaElement.prototype.play = () => Promise.resolve(); w.HTMLMediaElement.prototype.pause = () => {};
      w.fetch = async (u, o = {}) => { u = String(u);
        if (u.startsWith("ver.txt")) { vers.push(o); return { ok: true, text: async () => fs.readFileSync(root + "/pocketcut/ver.txt", "utf8") }; }   // 화면 버전 확인(로그인 표시 없이)
        calls.push({ u, o });
        const J = (x) => ({ ok: true, status: 200, json: async () => x, blob: async () => new w.Blob(["v"]) });
        if (u.includes("upload/drive")) return J({ id: "new" });
        if (u.includes("alt=media")) return u.includes("LISTID") ? J(LIST) : J({});
        const qq = decodeURIComponent(u);
        if (qq.includes("name='목록.json'")) return J({ files: [{ id: "LISTID" }] });
        if (qq.includes("name='p2_short_03_r9.jpg'")) return J({ files: [{ id: "THUMB" }] });
        return J({ files: [{ id: qq.includes("'요청'") ? "REQ" : qq.includes("'영상'") ? "VID" : "F" }] }); };
    } });
  const w = dom.window, d = w.document, wait = (ms = 30) => new Promise(r => setTimeout(r, ms));
  await wait(80);
  const cards = d.querySelectorAll("#vList .card[data-k]");
  assert.strictEqual(cards.length, 3); assert.ok(cards[1].textContent.includes("틀형 쇼츠")); assert.ok(d.querySelector("#vList").textContent.includes("고친 횟수 2"));
  assert.ok(cards[0].querySelector(".th.short").style.backgroundImage.includes("blob:x"), "쇼츠 카드에 썸네일");
  assert.ok(cards[2].querySelector(".th.long") && !calls.some(c => decodeURIComponent(c.u).includes("name=''")), "썸네일 없는 항목은 묻지 않음");
  calls.forEach(c => assert.strictEqual(c.o.headers.Authorization, "Bearer TOK"));
  assert.ok(vers.length && vers.every(o => o.cache === "no-store" && !o.headers), "화면 버전은 캐시 없이, 토큰 없이 확인");
  await wait(150);
  assert.strictEqual(cards[0].querySelector(".th video").src, "blob:x", "목록 카드에 소리 없는 미리보기");
  assert.ok(cards[0].querySelector(".th video").muted !== false);
  assert.ok(d.querySelector('#vList [data-ready="p2_short_03_r9.mp4"]').textContent.includes("바로 재생"), "미리 받아 둔 영상 표시");
  const before = calls.filter(c => c.u.includes("alt=media")).length;
  w.scrollY = 900; w.__scroll = [];
  cards[0].click(); await wait(80);
  assert.deepStrictEqual(w.__scroll, [0], "(12/24) 영상을 열면 맨 위부터(목록 스크롤을 이어받지 않음)");
  assert.strictEqual(calls.filter(c => c.u.includes("alt=media")).length, before, "미리 받은 영상은 다시 받지 않음");
  assert.ok(!d.getElementById("vOne").classList.contains("hidden") && d.getElementById("vid").src === "blob:x");
  const caps = d.querySelectorAll("#caps .cap");
  caps[0].querySelector('[data-do="cap_text"]').click(); caps[0].querySelector("input").value = "고음 실화";
  caps[0].querySelector('[data-sym="?"]').click();                                     // 특수문자 버튼은 입력칸 끝(커서)에
  assert.strictEqual(caps[0].querySelector("input").value, "고음 실화?");
  assert.ok(d.querySelector('#vOne > [data-symbar] [data-sym="♥"]'), "말로 고치기 칸에도 특수문자 버튼");
  caps[0].querySelector('[data-do="ok"]').click();
  d.querySelectorAll("#caps .cap")[1].querySelector('[data-do="cap_del"]').click();
  d.querySelector('#scenes button[data-id="c2"]').click();
  assert.ok(d.getElementById("bList").textContent.includes("고칠 것 3개") && !d.getElementById("basket").classList.contains("hidden"));
  // 하트: ♡ 누르면 ♥, 다시 누르면 취소 / 지금 장면 좋아요
  d.querySelector('#caps [data-do="like"]').click();
  assert.strictEqual(d.querySelector('#caps [data-do="like"]').textContent, "♥");
  d.querySelector('#caps [data-do="like"]').click();
  assert.strictEqual(d.querySelector('#caps [data-do="like"]').textContent, "♡");
  assert.ok(d.getElementById("loveAt"));
  // 길게 누르면 여러 개 고르기: 손을 뗄 때 누름은 무시, 짧게 눌러 더 고르기, 한꺼번에 되돌리기 → 바구니가 원래대로
  const fire = (el, n) => el.dispatchEvent(new w.Event(n, { bubbles: true }));
  let c0 = d.querySelectorAll("#caps .cap")[0];
  fire(c0, "pointerdown"); await wait(560); fire(c0, "pointerup"); d.querySelectorAll("#caps .cap")[0].click(); await wait(120);
  assert.ok(!d.getElementById("pickBar").classList.contains("hidden") && d.getElementById("pickBar").textContent.includes("1개 골랐어요"));
  assert.ok(!d.querySelector('#caps [data-do="cap_del"]'), "고르기 상태에선 줄마다 버튼 숨김");
  d.querySelectorAll("#caps .cap")[1].click();
  assert.ok(d.getElementById("pickBar").textContent.includes("2개 골랐어요"));
  d.querySelector('#pickBar [data-pk="cap_del"]').click(); await wait(60);
  assert.ok(d.getElementById("pickBar").classList.contains("hidden") && d.querySelectorAll("#caps .gone").length === 2);
  c0 = d.querySelectorAll("#caps .cap")[0]; fire(c0, "pointerdown"); await wait(560); fire(c0, "pointerup"); await wait(120);
  const tap = (el) => { fire(el, "pointerdown"); el.click(); };                        // 실제 누름은 손대기 신호가 먼저
  tap(d.querySelector('#pickBar [data-pk="all"]')); tap(d.querySelector('#pickBar [data-pk="undo"]')); await wait(60);
  assert.ok(!d.getElementById("vOne").classList.contains("hidden"), "고르기를 끝내도 영상 화면 그대로");
  c0 = d.querySelectorAll("#caps .cap")[0]; fire(c0, "pointerdown"); await wait(560); fire(c0, "pointerup"); await wait(30);
  w.history.back(); await wait(60);                                                   // 고르기 중 뒤로 가기 = 고르기만 끝
  assert.ok(d.getElementById("pickBar").classList.contains("hidden") && !d.getElementById("vOne").classList.contains("hidden"));
  assert.strictEqual(d.querySelectorAll("#caps .gone").length, 0);
  const cs = d.querySelectorAll("#caps .cap");
  cs[0].querySelector('[data-do="cap_text"]').click(); cs[0].querySelector("input").value = "고음 실화?"; cs[0].querySelector('[data-do="ok"]').click();
  d.querySelectorAll("#caps .cap")[1].querySelector('[data-do="cap_del"]').click();
  d.getElementById("send").click(); await wait(80);
  const up = calls.find(c => c.u.includes("upload/drive"));
  assert.ok(up && up.o.method === "POST" && up.o.body.includes('"parents":["REQ"]'));
  const body = JSON.parse(up.o.body.split("\r\n\r\n")[2].split("\r\n--")[0]);
  const srt = (x) => x.map(y => JSON.stringify(y)).sort();
  assert.deepStrictEqual(srt(body.acts), srt([{ do: "cap_text", i: 0, x: "고음 실화?" }, { do: "cap_del", i: 1 }, { do: "drop_scene", id: "c2" }]));
  assert.strictEqual(body.key, "p2:short_03"); assert.strictEqual(body.rev, 9);
  assert.ok(d.getElementById("oneInfo").textContent.startsWith("수정 중") && JSON.parse(w.localStorage.getItem("pc_sent"))["p2:short_03"].rev === 9);
  assert.ok(d.getElementById("basket").classList.contains("hidden"));
  d.getElementById("keep").click(); await wait(50);
  assert.ok(calls.filter(c => c.u.includes("upload/drive")).length === 2);
  assert.ok(d.getElementById("frameBox").classList.contains("hidden"), "일반 쇼츠엔 카메라 세기 없음");
  cards[1].click(); await wait(80);                                                    // 틀형: 카메라 세기·효과, 다른 문구 버튼 없음
  assert.ok(!d.getElementById("frameBox").classList.contains("hidden") && d.getElementById("camV").textContent === "100%");
  assert.ok(!d.querySelector('#caps [data-do="cap_alt"]') && d.querySelector("#caps input").maxLength === 40);
  d.getElementById("cam").value = "60"; d.getElementById("cam").oninput(); d.getElementById("camOk").click();
  d.getElementById("vid").currentTime = 0; d.querySelector('[data-fx="shake"]').click();
  assert.ok(d.getElementById("bList").textContent.includes("카메라 움직임 60%") && d.getElementById("bList").textContent.includes("흔들기"));
  d.getElementById("send").click(); await wait(80);
  const up2 = calls.filter(c => c.u.includes("upload/drive")).pop();
  const b2 = JSON.parse(up2.o.body.split("\r\n\r\n")[2].split("\r\n--")[0]);
  assert.strictEqual(b2.key, "f:A"); assert.deepStrictEqual(b2.acts, [{ do: "cam", v: 60 }, { do: "fx", t: 0, k: "shake" }]);
  w.close(); console.log("pocketcut-review-run OK");
})().then(() => resume()).then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });

// (12/24 사용자 '구글 로그인 매번 뜨는 거') 출입증이 끝났어도 계정을 알면 로그인 화면 대신 지난 목록 + 한 번 누르면 이어서 연결
async function resume() {
  const L = { items: [{ key: "p2:long_03", edit: "long_03", title: "롱폼 셋", form: "long", rev: 16, dur: 240, state: "수정본 도착", caps: [], scenes: [] }] };
  let asked = null;
  const dom = new JSDOM(P, { url: "https://example.test/pocketcut/", runScripts: "dangerously", pretendToBeVisual: true,
    beforeParse(w) {
      w.localStorage.setItem("vn_tok", JSON.stringify({ t: "OLD", exp: Date.now() - 1000 }));
      w.localStorage.setItem("vn_hint", JSON.stringify("me@example.test"));
      w.localStorage.setItem("pc_list", JSON.stringify(L));
      w.scrollTo = () => {}; w.URL.createObjectURL = () => "blob:x"; w.CSS = w.CSS || {}; w.CSS.escape = w.CSS.escape || ((x) => String(x));
      w.HTMLMediaElement.prototype.play = () => Promise.resolve(); w.HTMLMediaElement.prototype.pause = () => {};
      w.google = { accounts: { oauth2: { initTokenClient: (o) => ({ requestAccessToken: (q) => { asked = q; setTimeout(() => o.callback({ access_token: "NEW", expires_in: 3600 }), 5); } }) } } };
      w.fetch = async (u) => { u = String(u);
        if (u.startsWith("ver.txt")) return { ok: true, text: async () => fs.readFileSync(root + "/pocketcut/ver.txt", "utf8") };
        const J = (x) => ({ ok: true, status: 200, json: async () => x, blob: async () => new w.Blob(["v"]) });
        if (u.includes("alt=media")) return J(L);
        return J({ files: [{ id: "F" }] }); };
    } });
  const w = dom.window, d = w.document, wait = (ms = 30) => new Promise(r => setTimeout(r, ms));
  await wait(80);
  assert.ok(d.getElementById("vLogin").classList.contains("hidden"), "로그인 화면을 띄우지 않음");
  assert.strictEqual(d.querySelectorAll("#vList .card[data-k]").length, 1, "지난 목록이 바로 보임");
  assert.strictEqual(d.getElementById("resumeBar").className, "quiet", "(12/25) 노란 띠는 숨김 — 첫 누름에서 조용히 연결");
  d.body.click(); await wait(60);
  assert.strictEqual(asked?.prompt, "", "계정을 알면 계정 고르기 없이");
  assert.ok(!d.getElementById("resumeBar"), "연결되면 안내 띠가 사라짐");
  assert.strictEqual(JSON.parse(w.localStorage.getItem("vn_tok")).t, "NEW");
  // 상세 화면에서 출입증이 끝나 다시 연결해도 담아 둔 고치기는 그대로
  d.querySelector("#vList .card[data-k]").click(); await wait(60);
  w.eval('basket.push({ do: "note", x: "메모", t: 1 })');
  w.localStorage.setItem("vn_tok", JSON.stringify({ t: "OLD", exp: Date.now() - 1000 })); w.eval("resumeOnTap()");
  d.body.click(); await wait(60);
  assert.ok(!d.getElementById("vOne").classList.contains("hidden") && w.eval("basket.length") === 1, "보던 영상·담아 둔 고치기 유지");
  const note = d.getElementById("note"); note.value = "쓰던 글"; note.focus();
  d.getElementById("vid").dispatchEvent(new w.Event("pointerdown"));
  assert.ok(d.activeElement !== note && note.value === "쓰던 글", "영상을 만지면 입력칸 초점만 놓고 글은 그대로");
  w.close(); console.log("pocketcut-resume OK");
}
