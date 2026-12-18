/* 🐉 보컬 드래곤(2026-12-13 사용자 '새로운 보컬 디펜스 게임을 구현해 줘') — 연습 천재 게임 탭의 입구. 본체(vdef/)는 카드를 누를 때만 내려받음(다른 화면 속도에 영향 없음)
   아래 FILES의 지문은 scripts/bump-versions.js 가 파일 내용으로 맞춤 — 손으로 고치지 않음. 명세: jakpum-vocalnote docs/보컬디펜스/ */
(function (G) {
  "use strict";
  const FILES = { "config.js": "df46f32735", "voice.js": "f2486578b0", "engine.js": "4950d70d7f", "dragons.js": "9966f0793b", "graph.js": "070e224bc7", "render.js": "4bdde40906", "haptics.js": "d570e6d34e", "sound.js": "e13e889501", "game.js": "1c34293171" }, ART = "b4ad127c27";
  const d = G.document, me = d && d.currentScript, BASE = me && me.src ? new URL("vdef/", me.src).href : "../vdef/";
  let wait = null;
  const one = (f, k = 0) => new Promise((ok, no) => { const s = d.createElement("script"); s.src = `${BASE}${f}?v=${FILES[f]}${k ? "&r=" + k : ""}`; s.onload = ok; s.onerror = () => { s.remove(); if (k < 3) G.setTimeout(() => one(f, k + 1).then(ok, no), 500 * (k + 1)); else no(new Error(f)); }; d.head.appendChild(s); });   // 잠깐 끊기면 저절로 다시 받음
  function load() { if (!wait) wait = Object.keys(FILES).reduce((p, f) => p.then(() => one(f)), Promise.resolve()).catch((e) => { wait = null; throw e; }); return wait; }   // 순서대로
  const isOpen = () => !!(G.VDef && G.VDef.isOpen && G.VDef.isOpen());
  async function open(host) { if (isOpen()) return; await load(); if (host.live && !host.live()) return; G.VDef.open(host, { base: BASE, art: ART }); }
  function cardHtml() {
    let s = {}; try { s = JSON.parse(G.localStorage.getItem("sn_vdef")) || {}; } catch (e) {} const r = (s.runs || []).slice(-1)[0];
    return `<button type="button" class="gCard gDr" data-vdef="1" style="--gc:#f5cf62;--gt:#ffd98a;background-image:url('${BASE}../games/dragon_card.webp')"><em class="gLand">가로모드</em><span class="gTx"><b>보컬 드래곤</b><small>목소리로 여의주를 키워<br>요괴를 물리쳐요</small>${r ? `<small class="gBest">지난 판 ${r.won ? "수호 성공 👑" : r.wave + "웨이브까지"}</small>` : "<small style='font-size:12.5px'>금룡&nbsp;지속음 · 청룡&nbsp;비브라토 · 적룡&nbsp;스타카토</small>"}</span></button>`;
  }
  G.VocalDefense = { open, load, isOpen, cardHtml, FILES };
})(typeof window !== "undefined" ? window : this);
