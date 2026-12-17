// (12/13 사용자) 노래 영상 앱 — 시간표·끝 처리·가사 고르기·mp3 정보·리미터
const assert = require("assert"), fs = require("fs"), path = require("path");
(async () => {
  const C = await import("../cover/core.mjs"), near = (a, b, e = 1e-6) => assert(Math.abs(a - b) <= e, a + " ≠ " + b);
  const clip = (m, a, b) => ({ m, a, b }), S = (clips, dur, o = {}) => ({ clips, mus: dur ? { dur, from: 0 } : null, snd: { on: false, db: -12 }, song: null, ly: null, ...o });
  // 2초 겹침, 짧으면 영상 길이의 1/4(12/16: 짧은 영상이 겹침에 묻히지 않게)
  let P = C.plan(S([clip("a", 0, 10), clip("b", 0, 10), clip("c", 0, 10)])); near(P.C, 26); near(P.end, 33); near(P[1].s, 8); near(P[1].x, 2); near(P[0].nx, 2);
  P = C.plan(S([clip("a", 0, 10), clip("b", 0, 3)])); near(P[1].x, .75); near(P.C, 12.25);
  P = C.plan(S([clip("a", 0, 5), clip("a", 5, 10)])); near(P[1].x, 0); near(P.C, 10);   // 이어지는 같은 영상은 겹치지 않음
  // 끝: 영상·노래 중 먼저 끝나는 곳 + 검은 화면 7초
  P = C.plan(S([clip("a", 0, 30)], 20)); near(P.C, 20); near(P.end, 27); P = C.plan(S([clip("a", 0, 30)], 200)); near(P.C, 30); near(P.end, 37); assert.strictEqual(C.plan(S([])).end, 0);
  // 맨 앞·맨 끝 3초 페이드
  near(C.blackAt(P, 0), 1); near(C.blackAt(P, 1.5), .5); near(C.blackAt(P, 3), 0); near(C.blackAt(P, 27), 0); near(C.blackAt(P, 28.5), .5); near(C.blackAt(P, 30), 1); near(C.blackAt(P, 36), 1);
  // 영상 소리: 기본 꺼짐, 켜면 −12dB, 겹치는 동안 힘의 합이 일정
  P = C.plan(S([clip("a", 0, 10), clip("b", 0, 10)])); const on = { on: true, db: -12 }; assert.strictEqual(C.clipGain(P, P[0], 5, { on: false, db: -12 }), 0); near(C.clipGain(P, P[0], 5, on), 10 ** (-12 / 20)); near(C.clipGain(P, P[0], 8.5, on) ** 2 + C.clipGain(P, P[1], 8.5, on) ** 2, 10 ** (-1.2));
  // 제목 화면 3~6초
  const ly = (t) => ({ ly: { lines: [[t, "가나 다라"], [t + 5, "마바"]] }, song: ["제목", "가수"] }); for (const [t, a, e] of [[2, 0, 3.6], [5, 1.2, 4.8], [8, 3, 7.8], [12, 3, 11.8], [20, 3, 13.8]]) { const s = S([clip("a", 0, 60)], 0, ly(t)); near(C.cardStart(s, C.lyricLines(s)), a); near(C.cardEnd(s, C.lyricLines(s)), e); }
  // 가사: 제목만 같으면 안 씀
  const lrc = "[00:10.00]하나\n[00:14.00]둘\n[00:18.00]셋\n[00:22.50]넷", it = (o) => ({ trackName: "밤편지", artistName: "아이유", duration: 253, syncedLyrics: lrc, ...o });
  assert(C.pickLyrics([it()], "밤편지", "아이유", 250).fit); assert.strictEqual(C.pickLyrics([it({ artistName: "다른가수" })], "밤편지", "아이유", 253), null); assert.strictEqual(C.pickLyrics([it({ trackName: "새벽 밤편지" })], "밤편지", "아이유", 253), null);
  assert(C.pickLyrics([it({ artistName: "IU" })], "밤편지", "아이유", 253).fit); assert.strictEqual(C.pickLyrics([it({ artistName: "IU" })], "밤편지", "아이유", 300), null); assert.strictEqual(C.pickLyrics([it()], "밤편지", "아이유", 300).fit, false);
  assert.strictEqual(C.artistMatch("IU (아이유)", "아이유"), 1);
  for (const [c, w, n] of [["버즈비", "버즈", -1], ["박효신 PARK HYO SHIN", "박효신", 1], ["윤하(Younha", "윤하", 1], ["김동률, 이소은", "김동률", 1], ["Standing Egg (스탠딩 에그)", "스탠딩 에그", 1], ["IU", "아이유", 0]]) assert.strictEqual(C.artistMatch(c, w), n, c);
  assert(C.sameTitle("Through the Night (밤편지)", "밤편지")); assert(!C.sameTitle("Better Without You", "Without You")); assert.deepStrictEqual(C.parseLrc(lrc)[3], [22.5, "넷"]);
  assert.strictEqual(await C.fetchLyrics("밤편지", "", 200, async () => { throw 1; }), null); assert.strictEqual(await C.fetchLyrics("밤편지", "아이유", 200, async () => { throw 1; }), undefined);
  assert((await C.fetchLyrics("밤편지 (MR)", "아이유", 253, async () => ({ ok: true, json: async () => [it()] }))).fit);
  // mp3 정보
  assert.deepStrictEqual(C.songFromTags({ title: "밤편지", artist: "아이유" }, "x.mp3"), ["밤편지", "아이유"]); assert.deepStrictEqual(C.songFromTags({ title: "아이유 - 밤편지" }, "x.mp3"), ["밤편지", "아이유"]); assert.deepStrictEqual(C.songFromTags(null, "아이유 - 밤편지.mp3"), ["밤편지", "아이유"]);
  assert.strictEqual(C.songFromTags({ title: "Track 01", artist: "Unknown" }, "final_mix3.mp3"), null); assert.strictEqual(C.songFromTags({ title: "www.mp3site.com" }, "a.mp3"), null);
  // 교체: 같은 곡이면 가사 유지
  assert(C.sameSong({ dur: 250 }, ["밤편지", "아이유"], { dur: 252 }, null)); assert(!C.sameSong({ dur: 250 }, ["밤편지", "아이유"], { dur: 252 }, ["좋은 날", "아이유"])); assert(!C.sameSong({ dur: 250 }, ["밤편지", "아이유"], { dur: 200 }, ["밤편지", "아이유"]));
  // 리미터: 넘치지 않음 · 작은 소리는 그대로 · 나눠 넣어도 같음
  const sr = 48000, n = sr, gen = (f) => Float32Array.from({ length: n }, (_, i) => f(i / sr)), cap = 10 ** (-1 / 20), tp = (x) => { let m = 0; for (let i = 16; i < x.length - 16; i++) for (let k = 0; k < 4; k++) { let s = 0; if (k) for (let j = -15; j <= 16; j++) { const d = k / 4 - j; s += x[i + j] * Math.sin(Math.PI * d) / (Math.PI * d) * (.5 + .5 * Math.cos(Math.PI * d / 16.5)); } else s = x[i]; m = Math.max(m, Math.abs(s)); } return m; };
  for (const f of [(t) => 3 * Math.sin(2 * Math.PI * 440 * t), (t) => 1.6 * Math.sin(2 * Math.PI * 11990 * t + .7), (t) => (Math.sin(t * 9e4) + Math.sin(t * 300) + (t % .1 < .0004 ? 4 : 0))]) { const l = gen(f), r = gen(f); new C.Limiter(sr).process(l, r); assert(tp(l) <= cap, "봉우리 " + 20 * Math.log10(tp(l))); }
  const a = gen((t) => .5 * Math.sin(2 * Math.PI * 440 * t)), b = a.slice(), o = a.slice(), m = new C.Limiter(sr); m.process(a, b); for (let i = m.lat; i < n; i += 97) near(a[i], o[i - m.lat], 1e-6);
  const g = (t) => 2 * Math.sin(2 * Math.PI * 200 * t), x = gen(g), x2 = gen(g), y = gen(g), y2 = gen(g), q = new C.Limiter(sr); new C.Limiter(sr).process(x, x2); for (let i = 0; i < n; i += 128) q.process(y.subarray(i, i + 128), y2.subarray(i, i + 128)); near(x[40000], y[40000], 1e-6);
  // 화면 규칙: mp3는 '교체', '빼기' 아님 · 가사 글꼴은 보컬 그래프 + 무료 7가지(2열 4줄)
  const app = fs.readFileSync(path.join(__dirname, "../cover/app.mjs"), "utf8"), dr = fs.readFileSync(path.join(__dirname, "../cover/draw.mjs"), "utf8"); assert(/data-a="mus">교체</.test(app) && !/musDel/.test(app)); const F = /export const FONTS = \{(.*)\};/.exec(dr)[1]; assert.strictEqual((F.match(/: \[/g) || []).length, 8); assert(F.startsWith(' dasi: ["보컬 그래프"') && F.includes("주아")); assert(dr.includes('"감사합니다"'));
  // (12/14) 사진: 기본 5초 · 켄 번스가 화면을 늘 꽉 채우고 움직임 · 노래 길이 맞추기
  assert.strictEqual(C.PIC, 8); const pc = (id, kb) => ({ id, m: id, a: 0, b: C.PIC, ox: 0, img: 1, kb });
  for (let k = 0; k < 4; k++) for (const [w, h] of [[4000, 3000], [3000, 4000], [1920, 1080], [5000, 1000]]) for (const [W, H] of [[1920, 1080], [1080, 1920], [1080, 1080]]) for (const pan of [-1, 0, 1]) { let a, z = 0; for (let i = 0; i <= 50; i++) { const b = C.kenBurns([k, i / 50, .14], w, h, W, H, pan); assert(b[0] <= 1e-6 && b[1] <= 1e-6 && b[0] + b[2] >= W - 1e-6 && b[1] + b[3] >= H - 1e-6); assert(Math.abs(b[2] / b[3] - w / h) < 1e-6); if (a) z = Math.max(z, Math.abs(b[0] - a[0]), Math.abs(b[2] - a[2])); a = b; } assert(z > .5 && z < 40, "천천히 움직임 " + z); }
  { const S3 = { ...S([pc("p", 0), pc("q", 1), { id: "v", m: "v", a: 0, b: 20, ox: 0 }]), mus: { dur: 100, from: 10 } }, n = C.picFit(S3); S3.clips.forEach((c) => { if (c.img) c.b = n; }); near(C.plan(S3).vend, 90, .03); }
  { const S4 = S(Array.from({ length: 10 }, (_, i) => pc("p" + i, i)), 9), n = C.picFit(S4); S4.clips.forEach((c) => { c.b = n; }); near(C.plan(S4).vend, 9, .11); }   // 짧은 노래에 사진이 많아도 다 나옴
  assert(app.includes("영상/사진 넣기")); for (const f of ["heic.js", "vendor/libheif-bundle.mjs", "vendor/LICENSE-libheif.txt"]) assert(fs.existsSync(path.join(__dirname, "../cover", f)), f);
  // (12/14) 파일 이름·태그에서 제목과 가수 유추
  assert.deepStrictEqual(C.songFromTags(null, "빗속에서_MR.mp3"), ["빗속에서", ""]); assert.deepStrictEqual(C.songFromTags(null, "빗속에서_MR(1) -2키 최종.mp3"), ["빗속에서", ""]); assert.deepStrictEqual(C.songFromTags(null, "이문세 - 빗속에서 MR.mp3"), ["빗속에서", "이문세"]); assert.strictEqual(C.songFromTags(null, "20261214_101010.m4a"), null); assert.strictEqual(C.songFromTags(null, "녹음 001.m4a"), null);
  { const Q = (t, a, d) => ({ trackName: t, artistName: a, duration: d }), K = [Q("빗속에서", "DEUX", 273), Q("빗속에서", "DEUX", 279), Q("빗속에서", "이문세", 236), Q("빗속에서", "이문세", 228), Q("빗속에서 (이문세)", "YB", 340)]; assert.deepStrictEqual(C.pickSong(K, "빗속에서", 222), ["빗속에서", "이문세"]); assert.deepStrictEqual(C.pickSong(K, "DEUX 빗속에서", 222), ["빗속에서", "DEUX"]); assert.strictEqual(C.pickSong(K, "비", 222), null); }
  // (12/14) 사진은 겹치는 시간을 빼고 5초마다 넘어감
  { const pc = (id, b = C.PIC) => ({ id, m: id, a: 0, b, ox: 0, img: 1, kb: 0 }), vd = (id, b) => ({ id, m: id, a: 0, b, ox: 0 }); let p = C.plan(S([pc("a"), pc("b"), pc("c")])); assert.deepStrictEqual(p.map((q) => [q.s, q.len, q.x]), [[0, 10, 0], [8, 10, 2], [16, 8, 2]]); assert.strictEqual(p.vend, 24); p = C.plan(S([vd("v", 10), pc("a"), vd("w", 10), pc("b", 1), pc("c", 1)])); assert.deepStrictEqual(p.map((q) => q.s), [0, 8, 16, 25, 26]); for (const q of p) assert.ok(q.len >= q.x + q.nx - 1e-9); assert.strictEqual(C.plan(S([pc("a")])).vend, 8); }
  // (12/15) 음악 창: 노래 모양 위에서 시작할 곳을 끌어 고름
  assert(app.includes("노란 손잡이를 끌면 그 앞부분은 빠집니다.") && app.includes("mfBy:-0.5") && !app.includes("노래에서 시작할 곳"));
  // (12/15) 가사 창 두 곳 모두 맨 위가 자동 맞추기 · 예상 시간
  assert(app.includes('"가사 자막", true, `${run ? autoB() : ""}') && app.includes('"가사 전체", true') && app.includes('return ["가사", true, `${run ? autoB() : ""}'))   // (12/15 재검토) 맞추는 중에만 진행 표시
  assert.strictEqual(C.fitEst(240), 100); assert.strictEqual(C.fitEst(240, [2, 1]), 150); assert.strictEqual(C.fitEst(240, [99]), 500); assert.deepStrictEqual([0, 45, 60, 100].map(C.minSec), ["0초", "45초", "1분", "1분 40초"]);
  // (12/15) 가사 맞추기 창을 띄운 채 시간 막대를 밀 수 있음(창이 아래에 붙고 가림막이 없음)
  assert(app.includes('n === "sync" || n === "tap" || n === "miss"') && app.includes('$("#dim").classList.toggle("on", !dk)'));
  // (12/15) 화면 글은 '윈드 서버', 빈 줄뿐인 가사는 쓰지 않음
  assert(!app.includes('노트북') && app.includes('윈드 서버가 바쁘거나'));
  assert(C.pickLyrics([{ trackName: '노래', artistName: '가수', duration: 200, syncedLyrics: '[00:01.00]Tombe la neige\n[00:05.00] \n[00:09.00] \n[00:12.00] \n[00:15.00] ' }], '노래', '가수', 200) === null);
  // (12/15) 내 영상 목록의 연필: 영상 이름 바꾸기(곡 제목과 따로)
  assert(app.includes('data-a="ren:') && app.includes("async renOk(id)") && app.includes("const nameOf = "));
  // (12/15) 가사 맞추기 창의 '가사 수동 입력': 고친 줄은 시각 유지, 더한 줄은 앞 줄 4초 뒤
  { const o = [[1, "가", [1, 2], 3], [5, "나"], [9, "다"]], e = C.editLines(o, ["가", "나 고침", "다", "라"]);
    assert.deepStrictEqual(e, [[1, "가", [1, 2], 3], [5, "나 고침", 0, 0, 1], [9, "다"], [13, "라", 0, 0, 1]]); assert.deepStrictEqual(C.editLines(o, ["가"]), [o[0]]); assert.deepStrictEqual(C.editLines([], ["가", "나"]), [[0, "가", 0, 0, 1], [4, "나", 0, 0, 1]]);
    // (12/15) 가운데 줄을 더해도 뒤 줄 시각은 그대로 · 더한 줄은 앞뒤 사이에 '확인 필요'로
    assert.deepStrictEqual(C.editLines(o, ["가", "새 줄", "나", "다"]), [o[0], [3, "새 줄", 0, 0, 1], [5, "나"], [9, "다"]]);
    assert.deepStrictEqual(C.editLines(o, ["가", "다"]), [o[0], [9, "다"]]);
    { const P = [[100, "가"], [110, "라"], [120, "마"]], f = C.fillMiss(P, [[0, "a"], [0, "b"], [1, "나"], [1, "다"], [3, "끝"]], 90, 200);
      assert.deepStrictEqual(f.map((l) => [+l[0].toFixed(2), l[1], l[4] || 0]), [[90, "a", 1], [95, "b", 1], [100, "가", 0], [103.33, "나", 1], [106.67, "다", 1], [110, "라", 0], [120, "마", 0], [130, "끝", 1]]);
      assert.strictEqual(C.fillMiss(P, []), P); assert.deepStrictEqual(C.fillMiss([[50, "가"]], [[1, "끝"], [0, "앞"]], 60, 40).map((l) => l[0]), [46, 50, 54]); assert.strictEqual(C.fillMiss(P, undefined), P); }
    assert.deepStrictEqual(C.editLines([[1, "가"], [5, "나", [5], 6, 1]], ["가", "나나"]), [[1, "가"], [5, "나나", 0, 0, 1]]);
    assert.strictEqual(C.lyricLines({ ly: { lines: [[1, "가", 0, 0, 1], [5, "나"]] } })[0].q, true); }
  assert(app.includes('data-a="lyEdit"') && app.includes("가사 글 고치기"));
  // (12/15) 자동 단추는 어디서나 같은 이름 하나, 가사 자막 창에도 '가사 수동 입력'
  assert(!app.includes("노래에 자동으로 맞추기") && !app.includes(">가사 수동 입력</button>") && app.includes("붙여 넣고 자동으로 맞추기"));
  // (12/15) 곡 제목 창에 커버가수(이 영상만 · 비우면 설정의 이름)
  assert(app.includes('<label for="sg">커버가수 (이 영상만)') && app.includes("PJ.sg = g"));
  // (12/15) 수동 입력·붙여 넣기 창에 '넣고 자동 싱크'
  assert(app.includes('data-a="pasteAuto"') && app.includes("again = S.mus && S.song"));
  // (12/15) 가사 설계 재검토: 확인 필요 알림·고치기 화면(그 줄만 옮김)·넣지 못한 줄·저장 전 알림
  assert(app.includes('data-a="fix"') && app.includes("빨간 선 자리에서 시작") && app.includes("끝은 그대로") && app.includes("빨간 선 자리에서 끝") && app.includes("missIn(k)") && app.includes("확인하지 않은 가사"));
  // (12/15) 첫 화면에 커버가수 이름 칸과 바꾸는 곳 안내 · 설정에 같은 칸
  assert(app.includes("커버가수 이름<input id=\"hn\"") && app.includes("내 영상 → 설정") && app.includes("커버가수 이름<input id=\"sn\"") && !app.includes("커버싱어"));
  // (12/14) 풀린 한글(맥·아이폰 파일 이름)
  assert.deepStrictEqual(C.songFromTags(null, "눈이 내리네.mp3".normalize("NFD")), ["눈이 내리네", ""]); assert.deepStrictEqual(C.songFromTags({ title: "눈이 내리네".normalize("NFD"), artist: "가수".normalize("NFD") }, ""), ["눈이 내리네", "가수"]);
  // 노래에 맞춘 가사: 낱말 시각을 그대로 쓰고 시작 자리를 빼 줌
  { const s = { ...S([]), mus: { dur: 60, from: 2 }, ly: { lines: [[10, "비 내리는 거리에서", [10, 10.5, 11.4], 13], [14, "그대 모습"]] } }, l = C.lyricLines(s); near(l[0].t, 8); near(l[0].w[1][0], 8.5); near(l[0].w[2][0], 9.4); near(l[0].e, 11); assert.strictEqual(l[1].w.length, 2); }
  // (12/17) 긴 줄 안에 충분히 쉬는 곳이 있으면 두 줄로, 고르게 부르면 그대로
  { const w = "굽이 굽이 살아온 자욱마다 가시발길 서러운 내 인생", a = C.splitLong([[44, w, [44, 44.8, 45.6, 46.8, 50.5, 51.7, 52.7, 53.3], 0]]); assert.deepStrictEqual(a.map((l) => [l[0], l[1]]), [[44, "굽이 굽이 살아온 자욱마다"], [50.5, "가시발길 서러운 내 인생"]]); near(a[0][3], 50.4); assert.strictEqual(C.splitLong([[44, w, [44, 44.8, 45.6, 46.8, 50.5, "x", 52.7, 53.3], 0]]).length, 1);
    assert.strictEqual(C.splitLong([[10, w, [10, 10.8, 11.6, 12.8, 14.4, 15.6, 16.6, 17.2], 0]]).length, 1); assert.strictEqual(C.splitLong([[5, "운명이 나를 안고 살았나", [5, 6, 6.6, 7.2], 0]]).length, 1); assert.strictEqual(C.splitLong([[5, w, null]]).length, 1); }
  // (12/17) 시각 없는 줄은 이 곡의 실제 빠르기(맞춘 줄의 음절당 초)로 지나감
  { const ws = (t) => [t, t + 2, t + 4, t + 6]; const s = { ...S([]), ly: { lines: [[0, "가나 다라 마바 사아", ws(0)], [10, "가나 다라 마바 사아", ws(10)], [20, "가나 다라 마바 사아", ws(20)], [30, "가나 다라 마바", 0, 0, 1], [60, "끝"]] } }, l = C.lyricLines(s); near(l[3].e, 36); }
  // (12/17) 줄 글을 고쳐도 남은 낱말 시각은 그대로, 새 낱말은 사이에 · 다시 맞춘 결과는 고친 줄에만
  { const o = [10, "다시 가라하면 나는 못가네", [10, 11.2, 12.6, 13.4], 15];
    assert.deepStrictEqual(C.keepWords(o, "다시 가라하면 나는 정말 못가네"), [10, "다시 가라하면 나는 정말 못가네", [10, 11.2, 12.6, 13, 13.4], 15, 1]);
    assert.deepStrictEqual(C.keepWords(o, "가라하면 나는 못가네").slice(0, 3), [11.2, "가라하면 나는 못가네", [11.2, 12.6, 13.4]]);
    assert.deepStrictEqual(C.keepWords(o, "전혀 다른 글"), [10, "전혀 다른 글", 0, 0, 1]);
    assert.deepStrictEqual(C.editLines([[0, "가"], o, [20, "끝"]], ["가", "다시 가라하면 나는 정말 못가네", "끝"])[1][2], [10, 11.2, 12.6, 13, 13.4]);
    const cur = [[0, "가", [0], 0], [10, "다시 가라하면", [10, 11], 0, 1], [20, "끝"]]; assert.strictEqual(C.mergeFit(cur, [[0.5, "가"], [10.4, "다시 가라하면", [10.4, 11.3], 12], [21, "끝"]]), 1);
    assert.deepStrictEqual(cur, [[0, "가", [0], 0], [10.4, "다시 가라하면", [10.4, 11.3], 12], [20, "끝"]]);
    const c2 = [[0, "가"], [10, "나", 0, 0, 1], [12, "다"]]; assert.strictEqual(C.mergeFit(c2, [[0, "가"], [30, "나"], [12, "다"]]), 0); }
  // (12/17) 가사 화면: 시작만·끝만 옮기기, 손으로 정한 것은 고정(자동 맞춤이 안 바꿈)
  { const l = [97.9, "아~ 사랑이여 눈물이여", [98.5, 99.2, 100.4], 103, 1], s = C.startAt(l, 97.3, 103);
    assert.deepStrictEqual(s, [97.3, "아~ 사랑이여 눈물이여", [97.3, 99.2, 100.4], 103, 1, "s"]);
    const e = C.endAt(l, 100.5); assert.strictEqual(e[3], 100.5); assert.strictEqual(e[5], "e"); assert(e[2][2] < 100.4 && e[2][2] > e[2][1]);
    const cur = [[80, "가"], s, [120, "끝"]]; assert.strictEqual(C.mergeFit(cur, [[80, "가"], [99.5, "아~ 사랑이여 눈물이여", [99.5, 100, 100.8], 104], [120, "끝"]]), 1);
    assert.strictEqual(cur[1][0], 97.3); assert.strictEqual(cur[1][2][0], 97.3); assert.strictEqual(cur[1][5], "s"); assert(!cur[1][4]);
    assert.deepStrictEqual(C.keepWords(s, "아~ 사랑이여 눈물이여 아아").slice(0, 1).concat(C.keepWords(s, "아~ 사랑이여 눈물이여 아아")[5]), [97.3, "s"]); }
  assert(app.includes("lyPick(i)") && app.includes('class="lyl"') && !app.includes('"자막 고치기"') && !app.includes("lyHere()"));
  console.log("cover-core ok");
})().catch((e) => { console.error(e); process.exit(1); });
