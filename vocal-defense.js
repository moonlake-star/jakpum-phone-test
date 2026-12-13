/* 🐉 지속음 수호전(2026-12-13 사용자 '새로운 보컬 디펜스 게임을 구현해 줘') — 연습 천재 게임 탭의 입구. 본체(vdef/)는 카드를 누를 때만 내려받음(다른 화면 속도에 영향 없음)
   아래 FILES의 지문은 scripts/bump-versions.js 가 파일 내용으로 맞춤 — 손으로 고치지 않음. 명세: jakpum-vocalnote docs/보컬디펜스/ */
(function (G) {
  "use strict";
  const FILES = { "config.js": "771f00c338", "voice.js": "bf86c9ff26", "engine.js": "58048aacda", "dragons.js": "4f2a28acd1", "graph.js": "e1774ecdde", "render.js": "2d53d1716d", "haptics.js": "5f0f6a31b6", "sound.js": "198163d1b5", "game.js": "bd296719fe" }, ART = "bd34441b09";
  const d = G.document, me = d && d.currentScript, BASE = me && me.src ? new URL("vdef/", me.src).href : "../vdef/";
  let wait = null;
  const one = (f) => new Promise((ok, no) => { const s = d.createElement("script"); s.src = `${BASE}${f}?v=${FILES[f]}`; s.onload = ok; s.onerror = () => { s.remove(); no(new Error(f)); }; d.head.appendChild(s); });
  function load() { if (!wait) wait = Object.keys(FILES).reduce((p, f) => p.then(() => one(f)), Promise.resolve()).catch((e) => { wait = null; throw e; }); return wait; }   // 순서대로
  const isOpen = () => !!(G.VDef && G.VDef.isOpen && G.VDef.isOpen());
  async function open(host) { if (isOpen()) return; await load(); if (host.live && !host.live()) return; G.VDef.open(host, { base: BASE, art: ART }); }
  function cardHtml() {
    let s = {}; try { s = JSON.parse(G.localStorage.getItem("sn_vdef")) || {}; } catch (e) {} const r = (s.runs || []).slice(-1)[0];
    if (d && !d.getElementById("vdCardCss")) { const c = d.createElement("style"); c.id = "vdCardCss"; c.textContent = `#gameBox .vdCard{display:block;position:relative;width:100%;min-height:132px;margin:8px 0 14px;padding:12px 14px;border-radius:18px;border:2px solid #d9a95c;overflow:hidden;text-align:left;color:#fff;background:#15123a url("${BASE}art/card.webp?v=${ART}") left center/cover no-repeat}#gameBox .vdCard span{position:relative;display:block;margin-left:46%;text-shadow:0 1px 4px #000,0 0 10px #000}#gameBox .vdCard b{display:block;font-size:20px;color:#ffdf9c}#gameBox .vdCard small{display:block;font-size:14px;line-height:1.4;font-weight:500}`; d.head.appendChild(c); }
    return `<button type="button" class="vdCard" data-vdef="1"><span><b>지속음 수호전</b><small>🎤 목소리로 여의주를 키워 요괴를 물리쳐요</small><small>금룡 지속음 · 청룡 비브라토 · 적룡 스타카토</small>${r ? `<small style="color:#c8ffe4">지난 판 ${r.won ? "수호 성공" : r.wave + "웨이브까지"}${r.bestHold ? ` · 최장 ${r.bestHold}초` : ""}</small>` : ""}</span></button>`;
  }
  G.VocalDefense = { open, load, isOpen, cardHtml, FILES };
})(typeof window !== "undefined" ? window : this);
