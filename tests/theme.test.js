// (12/05 사용자 'B 화이트·블루 라이트 모드 · 강사앱도 · 위험한 페이지는 손대지 마') 밝은 화면 층
const fs = require("fs"), assert = require("assert"), path = require("path");
const root = path.join(__dirname, "..");
const Theme = require(root + "/theme.js");
const T = fs.readFileSync(root + "/teacher/index.html", "utf8"), S = fs.readFileSync(root + "/student/index.html", "utf8"), J = fs.readFileSync(root + "/theme.js", "utf8");
const lum = (hex) => { const c = hex.match(/\w\w/g).map(h => parseInt(h, 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
// 1) 기본은 지금 그대로(어둡게) — 아무도 모르게 바뀌지 않음
assert.equal(Theme.mode(), "dark");
// 2) 색 옮기기: 어두운 바탕→밝은 바탕, 밝은 글자→진한 글자, 회색 글자→중간 회색, 흐린 흰 막→흐린 회색 막
assert.equal(Theme.mapColor("#17191d", "bg"), Theme.P.bg);
assert.equal(Theme.mapColor("#22262c", "bg"), Theme.P.card);
assert.equal(Theme.mapColor("#eceff3", "fg"), Theme.P.ink);
assert.equal(Theme.mapColor("#a9b1bc", "fg"), Theme.P.mut);
assert.ok(/^rgba\(27,34,48,0\.08\)$/.test(Theme.mapColor("rgba(255,255,255,.08)", "bg")));
// 글자 대비: 진한 글자·회색 글자 모두 흰 카드·바탕 위에서 4.5:1 이상
for (const fg of [Theme.P.ink, Theme.P.mut]) for (const bg of [Theme.P.card, Theme.P.bg]) assert.ok(ratio(fg, bg) >= 4.5, fg + " on " + bg);
// 3) 강조색 변수는 B 파랑, 그 위 글자는 흰색
assert.equal(Theme.mapDecl("--accent", "#9cc3ff"), Theme.P.accent);
assert.equal(Theme.mapDecl("--on-accent", "#10141a"), "#ffffff");
assert.ok(ratio("#ffffff", Theme.P.accent) >= 4.5, "파랑 버튼 위 흰 글자");
// 4) 색과 상관없는 선언은 손대지 않음
assert.equal(Theme.mapDecl("width", "10px"), null);
assert.equal(Theme.mapDecl("color", "inherit"), null);
// 5) 덮개 규칙 범위: :root/html/body/일반 선택자 모두 html[data-theme="light"] 아래로
assert.equal(Theme.prefix(":root"), 'html[data-theme="light"]');
assert.equal(Theme.prefix("html, body .x"), 'html[data-theme="light"],html[data-theme="light"] body .x');
assert.equal(Theme.prefix(".a:is(.b,.c)"), 'html[data-theme="light"] .a:is(.b,.c)');
// 6) 위험한 곳은 손대지 않음: 보정·전체화면 그래프, 로고 첫 화면, tune.js/adv.js가 붙이는 CSS, 캔버스
assert.ok(J.includes('#tuneFs|\\.tuneWrap|#brSplash|#brLoad'), "규칙 제외");
assert.ok(J.includes('const KEEP = "#tuneFs, .tuneWrap, #brSplash, #brLoad, [data-theme-keep]"'));
assert.ok(J.includes("own.has(n) || (n.parentNode && n.parentNode !== document.head)"), "나중에 head에 붙는 tune/adv CSS 제외");
assert.ok(J.includes('canvas:not(#tuneFs canvas):not(.tuneWrap canvas):not([data-lt]){background-color:#161a20!important}') && J.includes('.tuneWrap canvas{background-color:#c9cdd3!important}') && J.includes('el.tagName === "CANVAS"'));
assert.ok(!fs.readFileSync(root + "/adv.js", "utf8").includes("data-theme"), "adv.js 그대로");
// 카드 안 작은 그래프: 앱이 라이트 모드면 tune.js가 전체화면 ☀와 같은 밝은 색으로 그림(12/06)
{ const TJ = fs.readFileSync(root + "/tune.js", "utf8"); assert.ok(TJ.includes('getAttribute("data-theme") === "light"') && TJ.includes("noX: !!(opts && opts.tapFull), light: themeLight() };")); }
// 7) 두 앱 모두 brand.js 다음에 theme.js를 싣고, 고르는 곳이 있음
for (const H of [T, S]) assert.ok(/<script src="\.\.\/brand\.js\?v=\w+"><\/script>\n<script src="\.\.\/theme\.js\?v=\w+"><\/script>/.test(H));
assert.ok(T.includes('<span id="themeRow"') && T.includes("Theme.picker()"), "선생님: 더보기 맨 아래 화면 모드");
assert.ok(S.includes('<h3 style="margin-top:16px">화면 모드</h3><div>${Theme.picker()}</div>'), "수강생: 가가 창에 화면 모드");
assert.ok(J.includes('[["light", "라이트 모드"], ["dark", "다크 모드"]]') && !/"어둡게"|폰 설정대로|화면 밝기/.test(J + T + S), "이름: 화면 모드 · 라이트 모드 · 다크 모드");
// 8) 실제 CSS 한 조각을 덮개로 바꿔 보기(가짜 CSSOM)
const fake = (sel, decl) => ({ type: 1, selectorText: sel, style: Object.assign(Object.keys(decl), { getPropertyValue: (p) => decl[p], getPropertyPriority: () => "" }) });
const css = Theme.buildCss([{ cssRules: [fake(".card", { "background-color": "#22262c", color: "#eceff3", width: "10px" }), fake("#tuneFs .x", { color: "#fff" }), { type: 4, conditionText: "(max-width:600px)", cssRules: [fake(".b", { "border-top-color": "#363c45" })] }] }]);
assert.ok(css.includes('html[data-theme="light"] .card{background-color:#ffffff;color:#1b2230}'), css);
assert.ok(!css.includes("#tuneFs .x"), "보정 화면 규칙은 안 만듦");
assert.ok(css.includes('@media (max-width:600px){html[data-theme="light"] .b{border-top-color:#dde3ed}}'), css);
// 9) var(--…)만 쓰는 색 칸도 덮개 층에 다시 적어, 덜 구체적인 덮개가 더 구체적인 원래 규칙을 이기지 않게
const css2 = Theme.buildCss([{ cssRules: [fake("#s .row button", { "background-color": "#1b1f26" }), fake("#s .row button.on", { "background-color": "var(--accent)", color: "var(--on-accent)" }), fake(".z", { width: "1px", color: "var(--fg)" })] }]);
assert.ok(css2.includes('html[data-theme="light"] #s .row button.on{background-color:var(--accent);color:var(--on-accent)}'), css2);
// 10) 라이트 모드를 고르면 보정 화면(tune.js ☀)도 밝게, 다크 모드면 어둡게 — tune.js가 읽는 칸과 같은 이름
{ const store = {}; global.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
  Theme.tuneSync("light"); assert.equal(store.tune_theme, "light"); Theme.tuneSync("dark"); assert.equal(store.tune_theme, "dark"); delete global.localStorage; }
assert.ok(fs.readFileSync(root + "/tune.js", "utf8").includes('const v_ = localStorage.getItem("tune_theme"); if (v_) lt0 = v_ === "light";'), "tune.js가 읽는 칸 이름");
assert.ok(J.includes("ls.set(m === \"light\" ? \"light\" : \"dark\"); tuneSync(m);"));
console.log("theme OK");
// (12/06 사용자 '이런 부분은 필요없잖아') 목록 화면 맨 아래 빈칸: 레슨 화면용 120px 여백을 목록에선 뺌(미니 플레이어가 떠 있으면 그대로)
assert.ok(T.includes("body.v2:not(.miniOn) main:has(> #vList:not(.hidden)) { padding-bottom:12px; }"));
// (12/06 사용자 '주황을 라이트모드에선 파랑으로') 금색·주황 글자·테두리·그라데이션 → 파랑, 단색 바탕은 그대로
{ const hue = (v) => +String(v).match(/hsla\((\d+)/)[1];
  assert.equal(hue(Theme.mapColor("#ffd27a", "fg")), 222, "금색 글자 → 파랑"); assert.equal(hue(Theme.mapColor("#ff9f5a", "bd")), 222, "주황 테두리 → 파랑");
  assert.equal(hue(Theme.mapDecl("background-image", "linear-gradient(90deg, rgba(255,190,90,.3), transparent)")), 222, "주황 빛 띠 → 파랑");
  assert.notEqual(hue(Theme.mapColor("#ffaa00", "bg")), 222, "앰버 단색 바탕(범례 칸 등)은 그대로"); }

// (12/06 코덱스 검토) 라이트 모드 '나의 성장' 빈 점 테두리 진하게
{ const S2 = require("fs").readFileSync(require("path").join(__dirname, "..", "student", "index.html"), "utf8");
  assert.ok(S2.includes('html[data-theme="light"] .grDots i:not(.f):not(.f0) { background:#ffffff; border:1.5px solid #8f9bb0; }'), "빈 점 테두리");
  console.log("grDots light ok"); }

// (12/06 사용자 '이것도 라이트모드 · 들어보기 웨이브파형도') 곡서랍 플레이어·들어보기·합주 테이크 파형은 라이트에서 흰 판 + 파랑
{
  const T = require("fs").readFileSync(require("path").join(__dirname, "../teacher/index.html"), "utf8");
  require("assert").ok(T.includes('<canvas id="dkCv" data-lt>') && (T.match(/class="tpWave" data-lt/g) || []).length === 4 && T.includes("<canvas data-lt></canvas>"), "세 파형 캔버스는 어두운 판 강제에서 빠짐");
  require("assert").ok(T.includes('html[data-theme="light"] .dk .dkWv{background:#fff!important}') && T.includes('LT ? "#2f6fe0" : "#ffb86b"') && T.includes('(LT ? "#2f6fe0" : "#9cc3ff")'), "라이트 파형 색");
  console.log("light wave ok");
}
{ const Th = require("../theme.js"); const fake = { cssRules: [{ type: 1, selectorText: 'html[data-theme="light"] .x', style: Object.assign(["background"], { getPropertyValue: () => "#fff", getPropertyPriority: () => "important" }) }] };
  require("assert").ok(!Th.buildCss([fake]).includes(".x"), "라이트 전용 규칙은 다시 옮기지 않음"); console.log("light-only rule kept ok"); }
