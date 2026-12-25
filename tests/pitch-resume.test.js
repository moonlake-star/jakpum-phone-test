// (12/13 사용자 '연습천재 페이지에 들어오면 직전에 했던 연습이나 게임으로 바로') 마지막 연습·게임 기억 → 들어오자마자 그 화면
// 실제 브라우저 확인(자유·코스 3단계·발성·게임·게임 종목, 뒤로 가기 두 번 뒤 다시 열기)은 PR 설명 참고 — 여기선 연결이 빠지지 않았는지만
const fs = require("fs"), path = require("path"), assert = require("assert");
const H = fs.readFileSync(path.join(__dirname, "../pitch/index.html"), "utf8");
assert.ok(/CFG_KEYS = \[[^\]]*'last'/.test(H), "마지막 것을 설정 칸에 저장");
assert.ok(H.includes("const LAST0 = CFG.last;"), "첫 화면 그리기 전에 읽어 둠(코스 0단계로 덮이지 않게)");
assert.ok(H.includes("if (cur === 'practice') afterVoice(() => { if (GO === 'star' || GO === 'vdef') { DIRECT_GAME = GO; gameOpenAuto(); if (GO === 'star') starOpen(); else vdefOpen(); } else if (GO === 'game') gameOpenAuto(); else if (GO) setMode(GO); else resumeLast(); });"), "미션 바로가기가 먼저(놀이터 게임 카드 = 그 게임 바로), 없으면 직전 것 · 목소리 고른 뒤에");
assert.ok(H.includes("if (L.v === 'game') { gameOpenAuto(); return; }") && H.includes("if (GAME_AUTO && EMB) { GAME_AUTO = false; gameOff(); try { parent.postMessage({ vnPitch: 'close' }"), "(12/25) 자동으로 연 게임 목록에서 뒤로 = 연습 화면 거치지 않고 원래 앱");
assert.ok(H.includes("if (gameLy) { gameLeave(); setLast({ ...CFG.last, v: 'game' });"), "(코덱스 P1) 닫기 버튼으로 나가도 게임 기억");
assert.ok(H.includes("gameOffAt = -1e9; setLast(lastNow());"), "(코덱스 P2) 새로 고른 연습은 게임으로 덮이지 않음");
assert.ok(H.includes("if (L.v === 'game') { gameOpenAuto(); return; }"), "(12/14) 게임을 하던 중이었으면 게임 고르는 화면까지만");
assert.ok(H.includes("setLast({ ...lastNow(), v: 'game', g: b.dataset.pl.slice(3) })"), "게임 종목을 누르면 기억");
assert.ok(H.includes("performance.now() - gameOffAt < 4000"), "뒤로 가기로 게임 탭이 먼저 닫히고 바로 나가도 게임으로 기억");
console.log("pitch-resume ok");
