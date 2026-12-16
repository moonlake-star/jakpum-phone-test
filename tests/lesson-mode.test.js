// (12/16 사용자 '이어폰 기본, 윈드서버 분리는 예비로 레슨 모드 · 윈드서버 사용 버튼') lesson-mode.js: 음표 나누기·목표 음·확신 없는 음 · 선생님 앱 연결
const fs = require("fs"), assert = require("assert"), vm = require("vm");
const src = fs.readFileSync(__dirname + "/../lesson-mode.js", "utf8"), ctx = { globalThis: {}, localStorage: { getItem: () => null, setItem() {} } };
ctx.window = ctx.globalThis; vm.runInNewContext(src.replace('typeof window !== "undefined" ? window : globalThis', "globalThis"), ctx);
const LM = ctx.globalThis.LessonMode; assert.ok(LM && LM.open);
// 0.04초 칸: C4 정확 · D4 +25¢ · E4 −45¢(확신 없음) · 쉼 · F4 +10¢
const fr = []; const put = (m, k) => { for (let i = 0; i < k; i++) fr.push({ t: fr.length * 0.01, m }); };
put(60, 20); put(62.25, 20); put(63.55, 20); put(null, 5); put(65.1, 20);
const N = LM._notesOf(fr, { t: 0, minor: false });
assert.strictEqual(N.length, 4, "음표 4개");
assert.strictEqual(JSON.stringify(N.map(n => n.tg)), "[60,62,null,65]", "확신 없는 음(45¢)은 기계가 안 정함 → 원음");
assert.ok(N[2].unsure && N[2].auto === 64, "자동 후보는 E4(조 안)");
const N2 = LM._notesOf(fr, null); assert.strictEqual(N2[2].auto, 64);
// 조 밖 음: C장조에서 C#4(+0¢) 부르면 가까운 조 음(C/D)까지 100¢ → 확신 없음
const fr2 = []; for (let i = 0; i < 20; i++) fr2.push({ t: i * 0.01, m: 61 }); assert.ok(LM._notesOf(fr2, { t: 0, minor: false })[0].unsure);
// 선생님 앱: 스크립트·버튼·윈드 서버 연결(레슨모드 폴더)
const H = fs.readFileSync(__dirname + "/../teacher/index.html", "utf8");
assert.ok(/<script src="\.\.\/lesson-mode\.js\?v=\w+"><\/script>/.test(H) && !H.includes('id="lmOpen"') && H.includes('id="vgBtn"') && H.includes('x.name === "레슨모드"') && H.includes("LessonMode.open({ lmFolder"));
// 윈드 서버 요청 이름 = 서버 lesson_mode.py와 같은 약속
assert.ok(src.includes("`구간_${rid}.wav`") && src.includes("`요청_${rid}.json`") && src.includes('status: "queued"') && src.includes("r.vocal_id") && src.includes("r.mr_id"));
assert.ok(src.includes("echoCancellation: false, noiseSuppression: false, autoGainControl: false"), "자동 음량·잡음 제거 끔");
// 코덱스 [67] P1 고친 점이 그대로 있는지
assert.ok(src.includes("frame(sr, base + i + 1)") && src.includes("if (end < WIN) return;"), "P1-2 분석 시각 = 실제 표본 자리");
assert.ok(src.includes("m.stop(endAt)") && src.includes("v.stop(endAt)") && src.includes("Math.max(0, -mo)"), "P1-3·4 MR 음수 시작·같이 멈춤");
assert.ok(src.includes("S.take.id === job.takeId") && src.includes("wav_id: wavId"), "P1-5 옛 서버 결과 버림 · 파일 ID 전달");
assert.ok(src.includes("if (S.closed || id !== S.runId) { stream.getTracks().forEach(t => t.stop()); return; }"), "P1-1 늦게 온 마이크 끔");
assert.ok((src.match(/BR\.layer\(/g) || []).length >= 2, "P1-9 레슨 창·음표 시트 모두 Brand.layer");
assert.ok(src.includes("T.edits.push(") && src.includes("function pick(nt) { void nt; openBig(); }") && src.includes("#lmBox.has .lmCv,#lmBox.has .lmLeg{display:none}"), "P1-10 고친 음 기억 · (12/16 사용자) 음표 고치기는 보컬 그래프 화면에서만");
// (12/16) 시트 ✕ 뒤 연결 끊긴 시트가 남아 버튼이 안 먹던 것 · 곡서랍 MR
assert.ok(src.includes('S.pk = null; document.querySelectorAll(".lmSheet").forEach(x => x.remove()); if (p && p.ly) p.ly.close();'), "시트 닫기 = 화면에서도 지움");
assert.ok(src.includes("host.songs()") && src.includes("host.readBlob(it.mr)") && H.includes("songs: async () =>") && H.includes("x.d.stems.mr"), "곡서랍 MR");
// (12/16) MR 설정 창(원키 자동 인식·수강생·키·템포) · 노래 시작 5초 전 · 싱크(지연 보정·자동 맞추기) · 확인 = 보컬 그래프 화면 · 기기 설정 팝업
assert.ok(src.includes("function detectKey(") && src.includes("function tuneSheet(") && src.includes("host.renderKey(src, n, r)") && H.includes("songRenderKey(await stretchLib(), [{ buf, formant: false }], semis, +rate || 1)"), "MR 설정 창 · 반주는 포먼트 없이");
assert.ok(H.includes("keyMem: {") && H.includes("vstart:") && src.includes("const skipFrom = ()"), "수강생×곡 키 기억 · 노래 시작 시각");
assert.ok(src.includes("S.t0ctx - S.mrAt0 + S.recOfs - lat") && src.includes("function calib()"), "MR 지연 보정 · 싱크 자동 맞추기");
assert.ok(src.includes("Tu.openFull(null, cv,") && !/openFull\([^)]*lyr/.test(src) && src.includes("onFix: (f) => lmFix([f])"), "확인 = 보컬 그래프 화면(가사 없음 · 보정창 살림)");
assert.ok(src.includes('#lmBox.has .lmRec{position:static') && src.includes('setLy = BR ? BR.layer('), "녹음 버튼 겹침 · 기기 설정 팝업");
{ const B = fs.readFileSync(__dirname + "/../brand.js", "utf8"); assert.ok(B.includes("e.state.brLayer === tp.id") && B.includes("function backFor(id)"), "닫기·뒤로 = 직전 화면(Brand)"); }
{ global.window = global.window || globalThis; global.document = global.document || { getElementById: () => null, addEventListener() {}, createElement: () => ({ style: {} }) }; require("../tune.js"); const LM = require("../lesson-mode.js") || globalThis.LessonMode; const D = (globalThis.LessonMode || LM)._despike;
  const fr = []; for (let i = 0; i < 200; i++) { let m = i < 60 ? 43 : i >= 90 ? 45 : null; if (i >= 75 && i < 80) m = 81; fr.push({ t: i * 0.0116, m }); }
  const o = D(fr); assert.strictEqual(o.slice(75, 80).filter(f => f.m != null).length, 0, "1옥타브 넘게 튄 외딴 음 지움");
  assert.strictEqual(o.filter(f => f.m != null).length, 170, "정상 음은 그대로");
  const f2 = []; for (let i = 0; i < 200; i++) f2.push({ t: i * 0.0116, m: i < 100 ? 55 : i < 190 ? 62 : null });
  assert.strictEqual(D(f2).filter(f => f.m != null).length, 190, "1옥타브 안의 도약은 그대로"); }
assert.ok(src.includes('onclick = () => file.click();'), "기기 파일 → MR 설정 ✕ = MR 목록으로(직전 화면)");
console.log("lesson-mode ok");
assert.ok(src.includes('function kNow()') && src.includes('#lmBox.spk .lmRow2') && src.includes('key: vk };') && src.includes('amb: best.r - r2 < 0.05'), "스피커·라이브: 곡서랍 MR 칸 숨김 · 조는 녹음에서 자동 인식(사용자 12/16)");
assert.ok(src.includes('if (S.take && S.take.mode === "spk" && !V.sep) { V.y = V.x; return; }') && src.includes('q("[data-a=ws]").click(); if (S.view.notes.length) openBig(); } }, 60);'), "스피커·라이브: 분리 전엔 보정 소리 없음 · 멈추면 자동 분리(사용자 12/16)");
{ global.document = global.document || { getElementById: () => null, addEventListener() {}, createElement: () => ({ style: {} }) }; require("../tune.js"); const D = globalThis.LessonMode._despike; const fr = [];
  for (let i = 0; i < 300; i++) { let m = 52; if (i >= 150 && i < 160) m = 52 - (i - 150) * 2.8; if (i >= 160 && i < 163) m = 26; if (i >= 163) m = 55; fr.push({ t: i * 0.0116, m }); }
  const o = D(fr); assert.strictEqual(o.slice(152, 163).filter(f => f.m != null).length, 0, "순간 급강하 선 지움");
  const f2 = []; for (let i = 0; i < 300; i++) f2.push({ t: i * 0.0116, m: i < 150 ? 52 : i < 190 ? 52 + (i - 150) * 0.125 : 57 }); assert.strictEqual(D(f2).filter(f => f.m != null).length, 300, "천천히 미끄러짐은 그대로"); }
console.log("lesson-mode spk/steep ok");
assert.ok(src.includes('function wsBadge(st, sec, note)') && src.includes('box.insertBefore(b, cvb)'), "보컬 그래프 화면에도 분리 진행 상황(사용자 12/16)");
