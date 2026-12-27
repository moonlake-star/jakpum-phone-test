/* 곡서랍 재생기 공용(12/13 사용자 '허가된 수강생에게 곡서랍의 모든 기능') — 선생님 앱(teacher/)과 수강생 앱(student/)이 같이 씀.
   예전 teacher/index.html 안에 있던 곡서랍 엔진(stem·stretch·R3)과 곡 화면(songDeck)·악보·코드·가사 도우미를 그대로 옮김.
   이 파일이 쓰는 바깥 이름(각 앱이 만들어 둠): toast · Brand · errMsg · songDestroy · sgCur · readBlob · pauseOthers · songSave · pvLoadScript · ExportCore · cvLt · esc
   소리 엔진 파일 위치는 이 파일 자리 기준(teacher/vendor/) — 어느 화면에서 불러도 같은 파일 */
// 곡 화면 모양(CSS) — 예전 선생님 앱 <style> 끝에 있던 그대로. 각 앱의 <head> 마지막 <style> 바로 뒤에 끼워 예전과 같은 순서로 적용
(() => { try { const el = document.createElement("style"); el.id = "sdCss"; el.textContent = String.raw`
.sgC .sgH{display:flex;align-items:center;gap:8px}.sgC .sgSrc{margin-left:auto;font-size:.72rem;color:var(--muted);background:var(--chip);border-radius:20px;padding:2px 8px}
.sgC .sgPl{display:flex;align-items:center;gap:10px;margin-top:8px}.sgC .sgPb{width:46px;height:46px;border-radius:50%;border:0;background:#ffb86b;color:#1b1408;font-size:18px;flex:none;padding:0}
.sgC .sgSk{flex:1;min-width:0}.sgC input[type=range]{width:100%;accent-color:#ffb86b;margin:0}.sgC .sgTm{display:flex;justify-content:space-between;font-size:.72rem;color:var(--muted)}
.sgC .sgVo{margin-top:10px;padding:10px;border-radius:12px;background:rgba(0,0,0,.18);border:1px solid var(--line)}.sgC .sgVl{display:flex;font-size:.9rem;color:#ffb86b;font-weight:700}.sgC .sgVl span{margin-left:auto}
html[data-theme="light"] .sgC .sgVl,html[data-theme="light"] .dk .dkBig{color:#2f6fe0}html[data-theme="light"] .sgC input[type=range]{accent-color:#2f6fe0}html[data-theme="light"] .sgC .sgVo,html[data-theme="light"] .dk .dkCd{background:#eef3fc;border-color:#d6e0f2}html[data-theme="light"] .dk .dkPm button{background:#fff;border-color:#c9d2e0;color:#1b2230}   /* (12/26 사용자 '보컬 볼륨·반주 볼륨·키·속도 글씨 주황색 → 라이트 모드에서는 파란색') */
.sgC .sgDl{display:flex;gap:6px;margin-top:10px}.sgC .sgDl button{flex:1;background:var(--chip);color:var(--fg);border:0;border-radius:10px;padding:8px 0;font-size:.82rem;line-height:1.25}.sgC .sgDl small{display:block;font-size:.66rem;color:var(--muted)}
.dk .dkWv{position:relative;height:124px;border-radius:12px;background:#15181c;border:1px solid var(--line);overflow:hidden;margin-top:8px;touch-action:pan-y;user-select:none;-webkit-user-select:none}.dk canvas{width:100%;height:100%;display:block;touch-action:pan-y}
/* (12/06 사용자 '이것도 라이트모드') 곡서랍 플레이어·들어보기·합주 테이크 파형은 라이트에서 흰 판 + 파랑 */
html[data-theme="light"] .dk .dkWv{background:#fff!important}html[data-theme="light"] .dk .dkHead{background:#1b2230!important;box-shadow:none!important}html[data-theme="light"] .dk .dkTr .sgPb{background:#2f6fe0!important;color:#fff!important}html[data-theme="light"] .dk .dkR2 button.on{border-color:#2f6fe0!important;color:#2f6fe0!important;box-shadow:0 0 0 3px rgba(47,111,224,.15)!important}html[data-theme="light"] .dk .dkR2 #dkRep.on .dkCk{background:#2f6fe0!important;border-color:#2f6fe0!important;color:#fff!important}
.dk .dkHead{position:absolute;left:50%;top:0;bottom:0;width:2px;margin-left:-1px;background:#fff;box-shadow:0 0 6px rgba(255,255,255,.55);pointer-events:none}.dk .dkEmpty{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:var(--muted);font-size:.82rem;pointer-events:none}
.dk .dkTm{display:flex;justify-content:space-between;gap:8px;font-size:.78rem;color:var(--muted);margin-top:4px;font-variant-numeric:tabular-nums}.dk .dkLab{color:#ff6fb5;font-weight:700;text-align:center;flex:1}
.dk .dkTr{display:flex;gap:8px;margin-top:8px}.dk .dkTr button{flex:1;min-width:0;height:54px;border-radius:14px;border:1px solid var(--line);background:var(--chip);color:var(--fg);font-size:1.15rem;padding:0;line-height:1.1}.dk .dkTr small{display:block;font-size:.66rem;color:var(--muted)}
.dk .dkTr .sgPb{flex:1.5;width:auto;height:60px;margin-top:-3px;border:0;border-radius:16px;background:#ffb86b;color:#1b1408;font-size:1.5rem}
.dk .dkR2{display:flex;gap:8px;margin-top:8px}[data-jtk].jtkOn{flex:1 1 100%;min-width:0;max-width:100%;box-sizing:border-box;overflow:hidden;border-radius:14px;padding:8px 12px;display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;border-color:#ffb86b;color:#ffb86b}[data-jtk] .jtkW{flex:1 1 100%;min-width:0;max-width:100%;display:flex;align-items:center;gap:8px}[data-jtk] .jtkT.jtkW{flex:0 0 auto;margin-left:auto}[data-jtk].jtkOn>.muted,[data-jtk].jtkOn>.jtkAt{display:none}[data-jtk] .jtkAt{display:block;font-size:.66rem;color:var(--muted);text-align:center;margin-top:1px}[data-jtk] .jtkR,[data-jtk] .jtkR.jtkW{flex:1 1 0;min-width:0;font-size:.72rem;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}[data-jtk] .jtkDel,[data-jtk] .jtkDel.jtkW{flex:0 0 auto;font-size:1rem;line-height:1;padding:2px 3px;border-radius:8px;cursor:pointer;color:var(--muted)}[data-jtk].jtkOn{flex-wrap:wrap}[data-jtk] .jtkT.jtkW{white-space:nowrap}[data-jtk] .jtkDel:active{background:#3a2020}[data-jtk] .jtkW canvas{flex:1;min-width:0;width:0;max-width:100%;height:42px;display:block;cursor:pointer;touch-action:none}[data-jtk] .jtkT{flex:none;font-size:.78rem;color:#e8e8e8;font-variant-numeric:tabular-nums}.dk .dkR2 button,.dk .dkRv button{flex:1;height:46px;border-radius:12px;border:1px solid var(--line);background:transparent;color:var(--fg);font-size:.92rem;padding:0}.dk .dkR2 button.on{border-color:#ffb86b;color:#ffb86b;box-shadow:0 0 10px rgba(255,184,107,.4)}.dk .dkR2 #dkRep{display:flex;align-items:center;justify-content:center;gap:8px}.dk .dkCk{width:18px;height:18px;border:2px solid currentColor;border-radius:4px;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;font-size:13px;line-height:1;font-weight:900}.dk .dkR2 #dkRep.on .dkCk{background:#ffb86b;border-color:#ffb86b;color:#111}.dk .dkR2 #dkRep.on .dkCk::after{content:"✓"}
.dk .dkRv{display:flex;gap:8px;overflow:hidden;max-height:0;opacity:0;transition:opacity .25s,max-height .25s,margin-top .25s}.dk .dkRv.open{max-height:56px;opacity:1;margin-top:8px}.dk .dkRv #dkA,.dk .dkRv #dkB{border-color:#ff6fb5;color:#ff6fb5}.dk .dkR2 #dkLoop.on{border-color:#ff6fb5;color:#ff6fb5;box-shadow:0 0 10px rgba(255,111,181,.4)}
.dk .dkR2 #dkTv{flex:.7}
#dkPr{position:fixed;inset:0;z-index:10010;background:#000;color:#fff;display:flex;flex-direction:column;gap:1.2vh;padding:1.6vh 2.4vw;box-sizing:border-box;--u:min(1vw,1.6vh);font-family:inherit}
#dkPr button,#dkPr input{font-family:inherit}
#dkPr .prTop{display:flex;align-items:center;gap:calc(var(--u)*1.4);min-height:calc(var(--u)*4.6)}
#dkPr .prPlay{flex:none;width:calc(var(--u)*4.6);height:calc(var(--u)*4.6);border-radius:50%;border:2px solid #FFE066;background:#000;color:#FFE066;font-size:calc(var(--u)*1.9);padding:0;margin:0}
#dkPr .prT{display:flex;flex-direction:column;line-height:1.15;min-width:0;flex:none;width:calc(var(--u)*19)}#dkPr .prT b{font-size:calc(var(--u)*2.1);font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#dkPr .prT span{font-size:calc(var(--u)*1.2);color:#b8b8b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#dkPr .prVo{display:flex;align-items:center;gap:calc(var(--u)*1);flex:1;min-width:0;max-width:calc(var(--u)*22);margin-left:calc(var(--u)*1)}#dkPr .prVo small{font-size:calc(var(--u)*1.2);color:#b8b8b8;white-space:nowrap}#dkPr .prVo input{flex:1;min-width:0;margin:0;height:calc(var(--u)*2.4);accent-color:#FFE066}#dkPr .prVo b{font-size:calc(var(--u)*1.4);font-weight:900;color:#FFE066;min-width:calc(var(--u)*6.8);white-space:nowrap}
#dkPr.live{padding-bottom:calc(min(1vw,1.6vh)*7.4)}#dkPr .prLvB.on{background:#e53935;border-color:#e53935;color:#fff}#dkPr .prLvBar{position:absolute;left:0;right:0;bottom:0;z-index:6;display:flex;align-items:center;gap:calc(var(--u)*1);padding:calc(var(--u)*.6) calc(var(--u)*1.2);background:rgba(0,0,0,.82);border-top:2px solid #333}#dkPr .prLvBar[hidden]{display:none}#dkPr .prLvBar button{height:calc(var(--u)*4.6);padding:0 calc(var(--u)*1.4);border-radius:calc(var(--u)*1);border:2px solid #666;background:#111;color:#ddd;font-weight:800;font-size:calc(var(--u)*1.6);flex:none}#dkPr .prLvBar button.big{flex:1 1 auto;height:calc(var(--u)*5.6);border-color:#FFE066;background:#FFE066;color:#000;font-size:calc(var(--u)*2.4)}#dkPr .prLvBar span{font-size:calc(var(--u)*1.1);color:#888;max-width:22%}
#dkPr .prBtn{flex:none;height:calc(var(--u)*4.4);padding:0 calc(var(--u)*1.4);border-radius:calc(var(--u)*1.1);border:2px solid #b8b8b8;background:#000;color:#fff;font-size:calc(var(--u)*1.6);font-weight:700;margin:0}#dkPr .prBtn:disabled{opacity:.5}#dkPr .prBtn.on{background:#4DD0E1;border-color:#4DD0E1;color:#000}
#dkSh{position:fixed;inset:0;z-index:10010;background:#3a3a3a;color:#111;display:flex;flex-direction:column;font-family:inherit}#dkSh button{font-family:inherit}
.dkBusy{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.45);-webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px)}.dkBusyC{background:#16181d;color:#fff;border:1px solid #444;border-radius:16px;padding:22px 26px;text-align:center;max-width:78vw;box-shadow:0 8px 30px rgba(0,0,0,.5)}.dkBusyC b{display:block;font-size:1.05rem;margin:10px 0 4px}.dkBusyC span{display:block;font-size:.85rem;color:#c9c9c9}.dkBusyC small{display:block;margin-top:8px;color:#FFE066;font-size:.8rem}.dkSpin{width:34px;height:34px;margin:0 auto;border-radius:50%;border:4px solid #444;border-top-color:#FFE066;animation:dkSp .9s linear infinite}@keyframes dkSp{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){.dkSpin{animation-duration:3s}}
#dkSh .shBar{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:6px 8px;background:#111;color:#fff}
#dkSh .shCt{flex:1 1 100%;display:flex;align-items:center;gap:8px;min-width:0}#dkSh .shCt .shVo{flex:1 1 0;min-width:0}#dkSh .shCt .shVo input{width:auto;flex:1;min-width:40px}#dkSh .shCt .shVo b{min-width:34px}#dkSh .shCt .shKt{flex:none;gap:6px;flex-wrap:nowrap}#dkSh .shCt .shKg small{display:none}#dkSh .shCt .shKg b{min-width:34px}#dkSh .shCt .shKg button{width:32px;height:32px;font-size:16px}
#dkSh .shPlay{flex:none;width:40px;height:40px;min-height:0;border-radius:50%;border:2px solid #FFE066;background:#000;color:#FFE066;font-size:18px;padding:0;margin:0}
#dkSh .shT{display:flex;flex-direction:column;min-width:0;flex:1 1 60px;line-height:1.2}#dkSh .shT b{font-size:1rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#dkSh .shT span{font-size:.75rem;color:#b8b8b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#dkSh .shVo{display:flex;align-items:center;gap:6px}#dkSh .shVo small{font-size:.72rem;color:#b8b8b8}#dkSh .shVo input{width:96px;min-height:0;margin:0;accent-color:#FFE066}#dkSh .shVo b{font-size:.78rem;color:#FFE066;min-width:56px;white-space:nowrap}#dkSh .shKt{display:flex;gap:12px;flex-wrap:wrap}#dkSh .shKg{display:flex;align-items:center;gap:4px}#dkSh .shKg small{font-size:.72rem;color:#b8b8b8}#dkSh .shKg b{min-width:46px;text-align:center;color:#FFE066;font-size:.95rem;user-select:none;touch-action:manipulation}
#dkSh .shKg button{flex:none;width:38px;height:38px;min-width:0;min-height:0;padding:0;margin:0;border-radius:50%;border:2px solid #b8b8b8;background:#000;color:#fff;font-size:18px;font-weight:900;line-height:1;touch-action:manipulation;user-select:none}#dkSh .shKg button:disabled{opacity:.35}
#dkSh .shBtn{flex:none;min-height:0;height:32px;padding:0 9px;margin:0;border-radius:10px;border:2px solid #b8b8b8;background:#000;color:#fff;font-weight:700;font-size:.8rem}#dkSh .shBtn:disabled{opacity:.5}
#dkSh .shX{flex:none;width:32px;height:32px;min-height:0;min-width:0;padding:0;margin:0;border-radius:50%;border:1px solid #777;background:#000;color:#ddd;font-size:16px}
#dkSh .shScroll{flex:1;min-height:0;overflow:auto;padding:10px 6px 40px;-webkit-overflow-scrolling:touch}#dkSh .shTools{display:flex;align-items:center;justify-content:flex-end;gap:10px;flex-wrap:wrap;margin:0 0 calc(var(--f)*10px)}#dkSh .shFg{display:flex;align-items:stretch;border-radius:12px;overflow:hidden;background:#0b3d91;box-shadow:0 2px 6px rgba(0,0,0,.35)}#dkSh .shFg button{min-height:0;height:40px;min-width:50px;margin:0;padding:0 12px;border:0;background:transparent;color:#fff;font-size:17px;font-weight:900;font-family:inherit}#dkSh .shFg button:active:not(:disabled){background:#082c6b}#dkSh .shFg button:disabled{opacity:.35}#dkSh .shFg span{display:flex;align-items:center;justify-content:center;min-width:3.6em;padding:0 6px;background:#fff;color:#0b3d91;border-top:2px solid #0b3d91;border-bottom:2px solid #0b3d91;font-size:13px;font-weight:800}#dkSh .shFsB{min-height:0;height:40px;margin:0;padding:0 16px;border:2px solid #0b3d91;border-radius:12px;background:#FFE066;color:#111;font-size:16px;font-weight:900;font-family:inherit;box-shadow:0 2px 6px rgba(0,0,0,.35)}#dkSh .shFsB:active{background:#f5cf2b}#dkSh .shTvB{min-height:0;height:40px;margin:0;padding:0 16px;border:2px solid #111;border-radius:12px;background:#111;color:#fff;font-size:16px;font-weight:900;font-family:inherit;box-shadow:0 2px 6px rgba(0,0,0,.35)}#dkSh .shTvB:active{background:#333}#dkSh .shPdfB{min-height:0;height:40px;margin:0;padding:0 16px;border:2px solid #0b3d91;border-radius:12px;background:#fff;color:#0b3d91;font-size:16px;font-weight:900;font-family:inherit;box-shadow:0 2px 6px rgba(0,0,0,.35)}#dkSh .shPdfB:active{background:#e3ecff}#dkSh .shPdfB:disabled{opacity:.5}#dkSh .shFsBar{display:none}#dkSh.fs .shBar,#dkSh.fs .shTl{display:none}#dkSh.fs .shScroll{padding:8px 4px 60vh}#dkSh.fs .shFsBar{display:flex;position:fixed;right:10px;bottom:14px;gap:8px;z-index:6}#dkSh.fs .shFsBar button{min-height:0;width:46px;height:46px;margin:0;padding:0;border-radius:50%;border:2px solid #FFE066;background:rgba(0,0,0,.82);color:#FFE066;font-size:18px;font-weight:800}
#dkSh .shPaper{--f:1;--ly:1.25;width:min(100%,794px);margin:0 auto;background:#fff;box-sizing:border-box;padding:calc(var(--f)*28px) min(calc(var(--f)*30px),2.6vw) calc(var(--f)*40px);box-shadow:0 2px 14px rgba(0,0,0,.6);aspect-ratio:auto;min-height:calc(var(--f)*1123px)}
/* (11/20 사용자 '여기 버튼들 다이어트') 악보 위 버튼 줄: 한 줄·작게(높이 32) */
#dkSh .shTools{gap:6px;justify-content:space-between;flex-wrap:nowrap;margin:0 0 calc(var(--f)*8px)}#dkSh .shTools>*{flex:0 0 auto}#dkSh .shFg{border-radius:9px;box-shadow:none}#dkSh .shFg button{height:32px;min-width:34px;padding:0 6px;font-size:15px}#dkSh .shFg span{min-width:2.9em;padding:0 3px;font-size:12px;border-top-width:1px;border-bottom-width:1px}#dkSh .shFsB,#dkSh .shTvB,#dkSh .shPdfB{height:32px;padding:0 8px;border-width:1.5px;border-radius:9px;font-size:13px;box-shadow:none;white-space:nowrap}
/* (11/20 사용자 '다크 모드 버튼 · 인쇄는 흰 종이') 악보 화면용 다크 — PDF는 canvas로 따로 그려 늘 흰 종이 · 브라우저 인쇄도 흰색으로 되돌림 */
#dkSh .shPaper.dk{background:#121316;box-shadow:0 2px 14px rgba(0,0,0,.9)}#dkSh .shPaper.dk .shH b{color:#f2f2f2}#dkSh .shPaper.dk .shH span{color:#a9a9a9}#dkSh .shPaper.dk .shG{border-left-color:#8c8f96}#dkSh .shPaper.dk .shM{border-top-color:#8c8f96;border-right-color:#4a4d54}#dkSh .shPaper.dk .shM:nth-child(4n){border-right-color:#8c8f96}#dkSh .shPaper.dk .shM.sh-last{border-bottom-color:#8c8f96}#dkSh .shPaper.dk .shM.on{background:#4a3f00}#dkSh .shPaper.dk .shN{color:#8d8d8d}#dkSh .shPaper.dk .shN b{color:#f0f0f0}#dkSh .shPaper.dk .shC span{color:var(--chC)}#dkSh .shPaper.dk .shL{color:#f2f2f2}
#dkSh .shH{display:none}@media print{#dkSh .shH{display:block}#dkSh .shPaper.dk{background:#fff;box-shadow:none}#dkSh .shPaper.dk .shH b,#dkSh .shPaper.dk .shN b,#dkSh .shPaper.dk .shL{color:#111}#dkSh .shPaper.dk .shH span{color:#555}#dkSh .shPaper.dk .shG{border-left-color:#222}#dkSh .shPaper.dk .shM{border-top-color:#222;border-right-color:#999}#dkSh .shPaper.dk .shM:nth-child(4n){border-right-color:#222}#dkSh .shPaper.dk .shM.sh-last{border-bottom-color:#222}#dkSh .shPaper.dk .shM.on{background:#fff}#dkSh .shPaper.dk .shN{color:#888}#dkSh .shPaper.dk .shC span{color:#0b3d91}}
#dkSh .shH b{display:block;font-size:max(18px,calc(var(--f)*24px));font-weight:900}#dkSh .shH span{display:block;font-size:max(12px,calc(var(--f)*13px));color:#555;margin-bottom:calc(var(--f)*10px)}
#dkSh .shG{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border-left:2px solid #222}
#dkSh .shM{position:relative;border-top:2px solid #222;border-right:1px solid #999;border-bottom:0;padding:2px 4px 4px;cursor:pointer;min-height:calc(var(--f)*58px);box-sizing:border-box;display:flex;flex-direction:column;justify-content:flex-start}#dkSh .shM:nth-child(4n){border-right:2px solid #222}#dkSh .shM.sh-last{border-bottom:2px solid #222}
#dkSh .shM.on{background:#fff0a6}#dkSh .shN{font-size:max(9px,calc(var(--f)*10px));color:#888;line-height:1.2}#dkSh .shN b{color:#111;margin-left:.3em}
#dkSh .shC{position:relative;min-height:max(22px,calc(var(--f)*26px));overflow:hidden}#dkSh .shC span{position:absolute;top:0;left:3px;font-family:"Roboto Condensed","Arial Narrow","Helvetica Neue Condensed","Avenir Next Condensed",sans-serif-condensed,"Noto Sans KR",sans-serif;font-stretch:condensed;font-weight:900;color:var(--chC);font-size:var(--cf,max(15px,calc(var(--f)*20px)));line-height:1.2;white-space:nowrap}
#dkSh .shL.shLk{display:flex;justify-content:space-between;align-items:flex-start;gap:.5em}#dkSh .shL.shLk span{white-space:nowrap}
#dkSh .shL{font-size:calc(var(--ly)*max(11px,calc(var(--f)*13px)));line-height:1.25;color:#111;word-break:keep-all;overflow-wrap:anywhere;min-height:1.25em}
#pvBusy{position:fixed;inset:0;z-index:10060;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55)}#pvBusy .pvBusyBox{display:flex;flex-direction:column;align-items:center;gap:6px;padding:18px 26px;border-radius:16px;background:#111;border:2px solid #FFE066;color:#fff;box-shadow:0 8px 30px rgba(0,0,0,.6)}#pvBusy .pvHg{font-size:34px;animation:pvHg 1.2s ease-in-out infinite}#pvBusy b{color:#FFE066;font-size:1.05rem}#pvBusy span{font-size:.8rem;color:#bbb}@keyframes pvHg{0%{transform:rotate(0)}50%{transform:rotate(180deg)}100%{transform:rotate(180deg)}}.pvW{position:fixed;inset:0;z-index:10040;background:#222;display:flex;flex-direction:column;font-family:inherit}.pvB{display:flex;align-items:center;gap:4px;padding:6px;background:#111;color:#fff}.pvB{flex-wrap:wrap}.pvB button{min-height:0;height:36px;padding:0 8px;margin:0;border-radius:10px;border:2px solid #b8b8b8;background:#000;color:#fff;font-weight:700;white-space:nowrap;font-family:inherit}.pvNg{display:flex;align-items:center;gap:1px}.pvSp{flex:1 1 0;min-width:0}.pvB button.pvFs,.pvB button.pvX{width:34px;padding:0;font-size:1.05rem}.pvFg{display:flex;align-items:stretch;border-radius:10px;overflow:hidden;border:2px solid #FFE066}.pvFg button{border:0;border-radius:0;background:#1f1a00;color:#FFE066;min-width:30px;padding:0 4px;font-size:.9rem;font-weight:900}.pvFg button:disabled{opacity:.35}.pvFg span{display:flex;align-items:center;justify-content:center;min-width:3.2em;padding:0 3px;background:#FFE066;color:#000;font-size:.7rem;font-weight:800;white-space:nowrap}.pvB button.pvFs{border-color:#FFE066;color:#FFE066}.pvB button:disabled{opacity:.5}.pvFsX{display:none}.pvW.fs .pvB{display:none}.pvW.fs .pvFsX{display:block;position:fixed;right:12px;bottom:14px;z-index:3;width:48px;height:48px;border-radius:50%;border:2px solid #FFE066;background:rgba(0,0,0,.82);color:#FFE066;font-size:18px;font-weight:800;padding:0;margin:0}.pvB button.pvOk{background:#FFE066;border-color:#FFE066;color:#000}.pvS{flex:1;min-height:0;overflow:auto;padding:10px;display:flex;flex-direction:column;align-items:center;gap:12px}.pvS img{width:min(100%,900px);height:auto;background:#fff;box-shadow:0 2px 12px rgba(0,0,0,.7)}.pvB .pvNav{width:30px;padding:0;font-size:.85rem}.pvB .pvPg{min-width:2.4em;text-align:center;font-size:.82rem;color:#FFE066;font-weight:700;white-space:nowrap}
.capoP .cr{cursor:pointer}.capoP .cr .go{float:right;font-size:.8rem;color:#FFE066;border:1px solid #FFE066;border-radius:8px;padding:2px 8px}
#dkSh .shTl{display:flex;align-items:center;gap:8px;padding:4px 10px 6px;background:#111;color:#fff}#dkSh .shTl>span{font-size:.75rem;min-width:34px;height:36px;line-height:36px;align-self:center}   /* (11/19 사용자 '시간 글씨가 가려져 · 아래로') 시간 글자를 구간 버튼 줄이 아니라 진행 슬라이더 줄(바 양옆)로 내림 */#dkSh #shT0{color:#FFE066;text-align:right}#dkSh .shSg{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
/* (11/20 사용자 '송폼 구간을 스크롤바(슬라이더)에 녹여 넣어줘') 구간이 슬라이더 막대 자체에 시간 비례로 칠해지고, 손잡이는 그 위를 움직임 · 탭=구간 처음으로 · 드래그=자유 이동 */
#dkSh .shTrk{position:relative;height:36px;border-radius:9px;overflow:hidden;background:#232323;border:1px solid #444;box-sizing:border-box}
#dkSh .shSgs{position:absolute;inset:0;display:flex;overflow:hidden}#dkSh .shSgs button{transition:flex-grow .22s ease;pointer-events:none;flex:1 1 0;min-width:0;min-height:0;height:100%;padding:0;margin:0;border:0;border-right:1px solid #0b0b0b;border-radius:0;background:#272727;color:#c9c9c9;font-size:.7rem;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:clip;line-height:36px}#dkSh .shSgs button:nth-child(even){background:#303030}#dkSh .shSgs button:last-child{border-right:0}#dkSh .shSgs button.on{background:#4a3f00;color:#FFE066}
#dkSh .shFill{position:absolute;left:0;top:0;bottom:0;width:0;background:rgba(255,224,102,.2);pointer-events:none;border-right:0}
#dkSh .shTrk input{position:absolute;inset:0;width:100%;height:100%;margin:0;padding:0;background:transparent;-webkit-appearance:none;appearance:none;touch-action:pan-y;cursor:pointer}#dkSh .shTrk input::-webkit-slider-runnable-track{height:36px;background:transparent}#dkSh .shTrk input::-moz-range-track{height:36px;background:transparent}#dkSh .shTrk input::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:5px;height:36px;border-radius:2px;background:#FFE066;border:0;box-shadow:0 0 0 1px #000}#dkSh .shTrk input::-moz-range-thumb{width:5px;height:36px;border-radius:2px;background:#FFE066;border:0;box-shadow:0 0 0 1px #000}

#dkSh .shM{user-select:none;-webkit-user-select:none;touch-action:pan-y}#dkSh{--selC:#E0218A;--selB:#fdeaf4;--navC:#EA80FC;--chC:#1A3CC4}#dkSh.shDark{--selC:#FF5CB8;--selB:#3a1030;--chC:#FFE066}#dkSh .shM.sel{outline:3px solid var(--selC);outline-offset:-3px;background:var(--selB)}#dkSh .shPaper.dk .shM.sel{background:var(--selB)}#dkSh .shM.flash,#dkPr .prM.flash{animation:shFlash .45s ease-out;z-index:3}@keyframes shFlash{0%{outline-color:#fff;outline-width:5px;box-shadow:0 0 0 6px rgba(255,224,102,.9),0 0 22px rgba(255,224,102,.8)}100%{outline-color:var(--selC);outline-width:4px;box-shadow:0 0 0 0 rgba(255,224,102,0)}}#dkSh .shM.pop,#dkPr .prM.pop{animation:shPop .6s ease-out;z-index:3}@keyframes shPop{0%{transform:scale(1)}35%{transform:scale(1.06);box-shadow:0 0 0 6px rgba(77,208,225,.55),0 8px 24px rgba(0,0,0,.35)}100%{transform:scale(1);box-shadow:0 0 0 0 rgba(77,208,225,0)}}
#dkSh .shEp{position:absolute;left:8px;right:8px;bottom:8px;z-index:5;background:#0b0b0b;color:#fff;border:3px solid #4DD0E1;border-radius:14px;padding:8px 10px;display:flex;flex-direction:column;gap:6px;box-shadow:0 6px 30px rgba(0,0,0,.8)}#dkSh .shEp .eh{display:flex;align-items:center;gap:8px;flex-wrap:wrap}#dkSh .shEp .eh b{color:#4DD0E1;font-size:1.05rem}#dkSh .shEp .eh span{font-size:.72rem;color:#b8b8b8;flex:1 1 200px}#dkSh .shEp .sp{margin-left:auto;display:flex;gap:6px;flex:1 1 100%;min-width:0}#dkSh .shEp .sp button{min-height:0;height:36px;padding:0 6px;margin:0;border-radius:10px;border:2px solid #b8b8b8;background:#000;color:#fff;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:clip;flex:1 1 auto;min-width:0;font-size:clamp(.78rem,3.6vw,1rem)}#dkSh .shEp .sp button.on{background:#4DD0E1;border-color:#4DD0E1;color:#000}#dkSh .shEp .sp button.nv{border-color:var(--navC);color:var(--navC)}#dkSh .shEp .sp button.nv:disabled{opacity:.3}#dkSh .shEp .sp button.pl{color:#FFE066;border-color:#FFE066;flex:0 0 auto;padding:0 10px}/* (11/21 사용자 '글씨 밀려나는 거') 큰 글꼴 폰에서 버튼 글자가 두 줄로 밀려 잘림 → 버튼 줄을 한 줄 전체로, 글자 줄바꿈 금지·폭에 맞춰 글자 크기 조절 */
#dkSh .shEp .lyMv{display:flex;align-items:center;gap:4px;flex-wrap:nowrap}#dkSh .shEp .lyMv i{flex:1 1 4px}#dkSh .shEp .lyMv .nb{flex:0 1 auto;min-width:0;max-width:22%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:.75rem;color:#8d8d8d}#dkSh .shEp .lyMv button,#dkSh .shEp .lyMv2 button{min-height:0;height:34px;padding:0 8px;margin:0;border-radius:9px;border:2px solid #4DD0E1;background:#000;color:#4DD0E1;font-weight:700;font-size:.82rem;white-space:nowrap;flex:0 0 auto}#dkSh .shEp .lyMv button:disabled,#dkSh .shEp .lyMv2 button:disabled{opacity:.3}#dkSh .shEp .lyMv2{display:flex;align-items:center;gap:6px}#dkSh .shEp .lyMv2 span{flex:1;font-size:.7rem;color:#8d8d8d}#dkSh .shEp .lyMv2 button{border-color:#b8b8b8;color:#ddd;height:30px}
#dkSh .shEp .er{display:flex;align-items:center;gap:8px}#dkSh .shEp label{font-size:.78rem;color:#b8b8b8;min-width:2.6em}#dkSh .shEp input[type=text]{flex:1;min-width:0;height:40px;box-sizing:border-box;border-radius:10px;border:2px solid #555;background:#111;color:#fff;font-size:1rem;padding:0 10px;margin:0}#dkSh .shEp #shCi{border-color:var(--chC);color:#fff;border-width:3px;font-weight:900;font-size:1.15rem}#dkSh .shEp .hint{font-size:.72rem;color:#b8b8b8}#dkSh .shEp .eh{flex-wrap:nowrap}#dkSh .shEp .eh b{flex:0 0 auto;font-size:.95rem}#dkSh .shEp .eh .sp{flex:1 1 0}#dkSh .shEp .er .small{height:40px;padding:0 10px;font-size:.82rem;white-space:nowrap;min-height:0;margin:0}#dkSh .shEp .shMoB{display:flex;flex-direction:column;gap:6px}#dkSh .shEp .shMoB[hidden]{display:none}#dkSh .shEp .shMoB .hp{font-size:.72rem;color:#b8b8b8}#dkSh .shEp .lbB button{padding:0 12px}
#tuneFs .tfSongCtl{position:absolute;left:8px;top:8px;z-index:5;display:flex;flex-wrap:wrap;gap:6px;align-items:center;pointer-events:auto}#tuneFs .tfScG{display:inline-flex;align-items:center;gap:4px;background:rgba(0,0,0,.55);border:1px solid rgba(255,255,255,.18);border-radius:10px;padding:3px 6px;color:#fff}#tuneFs .tfScG small{opacity:.75;font-size:.72rem}#tuneFs .tfScG b{min-width:2.6em;text-align:center;font-size:.85rem}#tuneFs .tfSongCtl button{min-width:30px;min-height:30px;border-radius:8px;border:0;background:rgba(255,255,255,.12);color:#fff;font:inherit}#tuneFs .tfSongCtl button:disabled{opacity:.35}#tuneFs .tfScCp{padding:0 10px;background:rgba(255,224,102,.18)!important;color:#FFE066!important}.capoP{position:fixed;z-index:10030;left:50%;top:10vh;transform:translateX(-50%);width:min(94vw,600px);max-height:80vh;overflow:auto;box-sizing:border-box;background:#0b0b0b;color:#fff;border:2px solid #FFE066;border-radius:14px;padding:14px 16px;box-shadow:0 8px 40px rgba(0,0,0,.8);font-family:inherit}.capoP h4{margin:0 0 8px;font-size:1.05rem;color:#FFE066}.capoP .cr{padding:9px 10px;border-radius:10px;border:1px solid #444;margin:6px 0}.capoP .cr.best{border-color:#FFE066;background:#1f1a00}.capoP .cr b{font-size:1.05rem}.capoP .cr small{color:#b8b8b8;margin-left:8px}.capoP .cf{margin-top:3px;font-size:1.1rem;font-weight:800;color:#FFE066;letter-spacing:.02em}.capoP .cn{font-size:.78rem;color:#b8b8b8;margin:8px 0 10px}.capoP button{min-height:0;height:40px;padding:0 16px;margin:0;border-radius:10px;border:2px solid #b8b8b8;background:#000;color:#fff;font-weight:700}
#dkPr .prEd{margin-left:0}#dkPr .prTop>.prVo+.prKt{margin-left:auto}#dkPr .prKt{display:flex;gap:calc(var(--u)*1.2);flex:none;margin-left:calc(var(--u)*1)}#dkPr .prKg{display:flex;align-items:center;gap:calc(var(--u)*.5)}#dkPr .prKg small{font-size:calc(var(--u)*1.1);color:#b8b8b8;white-space:nowrap}#dkPr .prKg b{font-size:calc(var(--u)*1.5);font-weight:900;color:#FFE066;min-width:calc(var(--u)*5.2);text-align:center;white-space:nowrap;user-select:none;touch-action:manipulation}#dkPr .prKg button{flex:none;width:calc(var(--u)*3.4);height:calc(var(--u)*3.4);min-width:0;min-height:0;padding:0;margin:0;border-radius:50%;border:2px solid #b8b8b8;background:#000;color:#fff;font-size:calc(var(--u)*1.9);font-weight:900;line-height:1;touch-action:manipulation;user-select:none}#dkPr .prKg button:disabled{opacity:.35}
#dkPr .prX{flex:none;width:calc(var(--u)*4.4);height:calc(var(--u)*4.4);border-radius:50%;border:1px solid #666;background:#000;color:#ddd;font-size:calc(var(--u)*1.8);padding:0;margin:0}
#dkPr .prTl{display:flex;align-items:center;gap:calc(var(--u)*1.1);min-height:calc(var(--u)*3.2)}#dkPr .prTl>span{font-size:calc(var(--u)*1.4);font-weight:700;min-width:calc(var(--u)*3.6)}#dkPr #prT0{color:#FFE066;text-align:right}#dkPr #prT1{color:#b8b8b8}
#dkPr .prSg{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}#dkPr .prSgs{display:flex;gap:2px;height:calc(var(--u)*3);flex:none}#dkPr .prSgs button{min-width:0;min-height:0;height:100%;line-height:1;padding:0;border-radius:5px;border:1px solid #555;background:#161616;color:#e0e0e0;font-size:calc(var(--u)*1.3);font-weight:700;white-space:nowrap;overflow:hidden;margin:0}#dkPr .prSgs button.on{background:#FFE066;border-color:#FFE066;color:#000}#dkPr .prSgs button.fl{border:2px solid #4DD0E1}
#dkPr .prSg input{width:100%;margin:0;height:calc(var(--u)*1.2);flex:none;accent-color:#FFE066}
#dkPr .prPg{display:flex;align-items:center;gap:6px;margin-left:calc(var(--u)*.4)}#dkPr .prPg button{width:calc(var(--u)*2.7);height:calc(var(--u)*2.4);border-radius:8px;border:1px solid #666;background:#000;color:#fff;font-size:calc(var(--u)*1.1);padding:0;margin:0}#dkPr .prPg span{font-size:calc(var(--u)*1.3);font-weight:700;min-width:calc(var(--u)*4.6);text-align:center}
#dkPr .prGrid{flex:1;min-height:0;display:flex;flex-direction:column}
#dkPr .prRow{display:flex;flex:1;min-height:0;margin-bottom:.8vh}#dkPr .prM{position:relative;flex:1;box-sizing:border-box;border-top:1px solid #3a3a3a;border-bottom:1px solid #3a3a3a;border-left:5px solid #fff;border-right:1px solid #3a3a3a;cursor:pointer;overflow:hidden}#dkPr .prM:nth-child(4){border-right:5px solid #fff}#dkPr .prM.prE{border-color:transparent;cursor:default}
#dkPr .prM.on{background:#1f1a00;border-top:3px solid #FFE066;border-bottom:3px solid #FFE066}#dkPr .prM.sel{border-top:3px solid #4DD0E1;border-bottom:3px solid #4DD0E1}
#dkPr .prNo{position:absolute;left:.5em;top:.1em;font-size:calc(var(--u)*1.1);color:#8c8c8c;white-space:nowrap}#dkPr .prNo b{color:#fff;margin-left:.3em}#dkPr .prRow.prNx .prM{background:#0a1418}#dkPr .prRow.prNxEnd{border-bottom:4px dashed #4DD0E1}#dkPr .prRow.prNx:first-child .prM:first-child::after{content:"다음 쪽";position:absolute;right:.4em;top:.15em;font-size:calc(var(--u)*1.1);font-weight:800;color:#4DD0E1}#dkPr .prNo b.prB2{color:#FFE066;border:1px solid #FFE066;border-radius:4px;padding:0 .25em;font-size:.9em}#dkPr .prBt{position:absolute;top:calc(var(--u)*1.4);font-size:calc(var(--u)*1);font-weight:700;color:#8c8c8c;padding-left:.5em}#dkPr .prBt.p1{color:#e8e8e8}
#dkPr .prLn{position:absolute;top:calc(var(--u)*2.8);bottom:.4em;width:0;border-left:2px dashed #444}
#dkSh .shB2{display:inline-block;margin-left:.4em;padding:0 .3em;border-radius:4px;border:1px solid #888;color:#666;font-size:.85em;font-weight:800;line-height:1.3}#dkSh .shPaper.dk .shB2{color:#bbb;border-color:#777}
#dkSh .shWb{display:inline-block;margin-left:.4em;padding:0 .35em;border-radius:4px;background:#1565c0;color:#fff;font-size:max(11px,calc(var(--f)*13px));font-weight:800;line-height:1.35;vertical-align:1px;white-space:nowrap}#dkSh .shWbB .shWbAdd{margin:0 0 0 .5em;min-height:0;height:28px;padding:0 10px;border-radius:8px;border:2px solid #1565c0;background:#fff;color:#0d47a1;font-weight:800;font-size:.85rem;vertical-align:middle}#dkSh .shPaper.dk .shWbB{background:#0d2a4a;color:#cfe3ff}#dkSh .shPaper.dk .shWbB a{color:#cfe3ff}#dkSh .shWa{position:absolute;inset:0;z-index:7;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center}#dkSh .shWaB{width:100%;max-width:560px;max-height:90%;overflow:auto;box-sizing:border-box;background:#0b0b0b;color:#fff;border:3px solid #4DD0E1;border-radius:14px 14px 0 0;padding:12px 14px;display:flex;flex-direction:column;gap:8px}#dkSh .shWaB b{color:#4DD0E1;font-size:1.05rem}#dkSh .shWaB p{margin:0;font-size:.8rem;color:#b8b8b8}#dkSh .shWaB label{display:flex;flex-direction:column;gap:4px;font-size:.8rem;color:#b8b8b8}#dkSh .shWaB input,#dkSh .shWaB textarea{box-sizing:border-box;width:100%;border-radius:10px;border:2px solid #555;background:#111;color:#fff;font-size:1rem;padding:8px 10px;margin:0}#dkSh .shWaB textarea{font-family:ui-monospace,Menlo,Consolas,monospace}#dkSh .shWaR{display:flex;gap:6px;justify-content:flex-end}#dkSh .shWaR button{min-height:0;height:38px;padding:0 14px;margin:0;border-radius:10px;border:2px solid #b8b8b8;background:#000;color:#fff;font-weight:700}#dkSh .shWaR button.on{background:#4DD0E1;border-color:#4DD0E1;color:#000}
#dkSh .shWbB{margin:0 0 8px;padding:6px 10px;border-radius:8px;background:#e3f2fd;color:#0d47a1;font-size:.85rem;font-weight:700}#dkSh .shWbB a{color:#0d47a1}#dkSh .shEp .shWh{color:#90caf9}#dkSh .shEp .shWh button{margin:0 0 0 .5em;min-height:0;height:28px;padding:0 10px;border-radius:8px;border:2px solid #90caf9;background:#000;color:#90caf9;font-weight:700}
#dkSh .shM.ck .shL{outline:2px solid #e53935;outline-offset:1px;border-radius:4px;min-height:1.4em}#dkSh .shCk{display:inline-block;margin-left:.4em;padding:0 .35em;border-radius:4px;background:#e53935;color:#fff;font-size:.85em;font-weight:800;line-height:1.35;vertical-align:1px}#dkSh .shCkB{margin:0 0 8px;padding:6px 10px;border-radius:8px;background:#fdecea;color:#b71c1c;font-size:.85rem;font-weight:700}#dkSh .shN{position:relative}#dkSh .shBm{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}#dkSh .shBm i{position:absolute;top:50%;transform:translateY(-50%);font-style:normal;display:inline-flex;align-items:center;justify-content:center;width:1.3em;height:1.3em;border-radius:50%;border:1px solid #666;color:#555;font-size:.85em;line-height:1;font-weight:700;background:inherit}#dkSh .shPaper.dk .shBm i{border-color:#9aa0a8;color:#c3c8cf}#dkSh .shC .cq,#dkPr .prCh .cq{font-size:.62em;font-weight:800;margin-left:.04em}#dkPr .prCh{font-family:"Roboto Condensed","Arial Narrow","Helvetica Neue Condensed","Avenir Next Condensed",sans-serif-condensed,"Noto Sans KR",sans-serif;font-stretch:condensed}#dkPr .prCh{position:absolute;top:calc(var(--u)*2.5);font-size:calc(var(--u)*3.3);font-weight:900;line-height:1.1;color:#FFE066;white-space:nowrap;z-index:1}#dkPr .prUl{position:absolute;top:calc(var(--u)*6.3);height:calc(var(--u)*.4);border-radius:4px;background:#FFE066;opacity:.85}
@media (orientation:landscape) and (min-width:640px){#dkSh .shBar{flex-wrap:nowrap;padding:4px 8px}#dkSh .shPlay{order:1}#dkSh .shT{order:2;flex:0 1 auto;max-width:28%}#dkSh .shCt{order:3;flex:1 1 0}#dkSh #shCp{order:4}#dkSh .shX{order:5}#dkSh .shCt .shVo b{min-width:0}}   /* (11/20 사용자 '가로 화면 상단 볼륨·버튼 한 줄로') 가로: 재생·제목·보컬·키·속도·카포·닫기 한 줄 */
#dkPr .prLy{position:absolute;top:calc(var(--u)*6.9);font-size:calc(var(--u)*2.35);line-height:1.2;color:#fff;white-space:nowrap}
#dkPr .prEg{position:absolute;right:.5em;top:.1em;font-size:calc(var(--u)*1);font-weight:700;color:#FF9F43}
#dkPr .prHd{position:absolute;top:0;bottom:0;width:4px;margin-left:-2px;background:#fff;box-shadow:0 0 10px #fff;display:none;z-index:2}#dkPr .prM.on .prHd{display:block}
#dkPr .prEp{position:absolute;left:2.4vw;right:2.4vw;box-sizing:border-box;background:#0b0b0b;border:3px solid #4DD0E1;border-radius:14px;padding:calc(var(--u)*.9) calc(var(--u)*1.2);display:flex;flex-direction:column;gap:calc(var(--u)*.8);z-index:5;box-shadow:0 6px 30px rgba(0,0,0,.8)}
#dkPr .prEp .eh{display:flex;align-items:center;gap:calc(var(--u)*1);flex-wrap:wrap}#dkPr .prEp .eh b{font-size:calc(var(--u)*1.9);font-weight:900;color:#4DD0E1}#dkPr .prEp .eh span{font-size:calc(var(--u)*1.2);color:#b8b8b8}#dkPr .prEp .eh .sp{margin-left:auto;display:flex;gap:8px}
#dkPr .prEp .er{display:flex;align-items:center;gap:calc(var(--u)*1)}#dkPr .prEp .er label{font-size:calc(var(--u)*1.2);color:#b8b8b8;white-space:nowrap;min-width:calc(var(--u)*5)}#dkPr .prEp input[type=text]{flex:1;min-width:0;height:calc(var(--u)*4);box-sizing:border-box;border-radius:10px;border:2px solid #555;background:#111;color:#fff;font-size:calc(var(--u)*1.9);padding:0 calc(var(--u)*1)}#dkPr .prEp #prCi{height:calc(var(--u)*4.6);border-color:#FFE066;color:#FFE066;font-size:calc(var(--u)*2.8);font-weight:900}#dkPr .prEp #prSi{flex:.7}#dkPr .prEp .lyMv{flex-wrap:nowrap}#dkPr .prEp .lyMv i{flex:1 1 4px}#dkPr .prEp .lyMv .nb{flex:0 1 auto;min-width:0;max-width:16%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:calc(var(--u)*1.2);color:#8d8d8d}#dkPr .prEp .lyMv .prBtn{white-space:nowrap;flex:0 0 auto}#dkPr .prEp .lyMv .prBtn:disabled{opacity:.3}#dkPr .prEp .hint{font-size:calc(var(--u)*1.2);min-width:calc(var(--u)*16);color:#b8b8b8}
.dk .dkSp{margin-top:10px}.dk .dkSp.two{display:grid;grid-template-columns:1fr 1fr;gap:8px}.dk .dkCd{padding:10px;border-radius:12px;background:rgba(0,0,0,.18);border:1px solid var(--line);text-align:center}.dk .dkK{font-size:.8rem;color:var(--muted)}.dk .dkBig{font-size:1.7rem;font-weight:800;color:#ffb86b;line-height:1.2}.dk .dkN{font-size:.78rem;color:var(--muted)}
.dk .dkPm{display:flex;gap:8px;margin-top:6px}.dk .dkPm button{touch-action:manipulation;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;flex:1;height:46px;border-radius:12px;border:1px solid var(--line);background:var(--chip);color:var(--fg);font-size:1rem;padding:0}.dk .dkPm button:disabled{opacity:.4}
.dk .dkRst{display:none;width:100%;margin-top:6px;height:40px;background:transparent;border:0;color:var(--link);font-size:.88rem;text-decoration:underline}.dk .dkRst.show{display:block}
.sgC .sgWait{display:flex;align-items:center;gap:10px;color:var(--muted);font-size:.88rem;margin-top:6px}.sgC .sgSp{width:16px;height:16px;border:2px solid #444;border-top-color:#ffb86b;border-radius:50%;animation:sgSpin 1s linear infinite;flex:none}@keyframes sgSpin{to{transform:rotate(360deg)}}
`; const ss = document.head.querySelectorAll("style"); if (ss.length) ss[ss.length - 1].after(el); else document.head.appendChild(el); } catch {} })();
const SD_VENDOR = (() => { try { const s = document.currentScript && document.currentScript.src; return s ? new URL("teacher/vendor/", s).href : "vendor/"; } catch { return "vendor/"; } })();
// <stem-engine> (11/08 사용자 재현 버그: 보컬 0%→켜면 끊기고 MR보다 뒤처짐) — 선생님 앱·수강생 앱 똑같은 코드(tests/stem-engine.test.js가 두 파일이 같은지 검사)
// 하나의 AudioContext 시계에서 MR·보컬 두 AudioBufferSourceNode를 같은 시각·같은 위치로 시작 → 볼륨은 GainNode만 움직임(재탐색·재요청·재시작 없음)
// 메모리가 걱정되는 긴 곡·디코드 실패·WebAudio 없음 → 오디오 태그 2개 폴백(어긋남 보정은 0.25초 넘을 때만·2초에 한 번)
// (11/23 사용자 '곡 서랍·레슨 소리가 유튜브 뮤직보다 저음이 적고 날카로움 — 폰 EQ 꺼도 같음') 안드로이드 크롬은 기본(interactive)으로 웹 오디오를
//   '저지연 경로'로 내보내는데, 기기에 따라 이 경로는 일반 음악 앱이 받는 기본 음향 처리(스피커·블루투스 보정)를 건너뜀 → 음악 재생용은 'playback'(일반 경로)으로 엶
// (12/26 사용자 '왜 아이폰 사파리에서는 곡서랍 소리가 안 날까 · 보컬 그래프 소리는 나와') 아이폰은 옆면 무음 스위치가 켜져 있으면 웹 오디오(AudioContext) 소리를 끔.
//   곡서랍은 키·속도를 바꾸느라 웹 오디오를 쓰고, 보컬 그래프는 오디오 태그라 들렸음 → '음악 재생'으로 알려 무음 스위치와 상관없이 들리게(iOS 17+ navigator.audioSession).
//   마이크를 쓰는 화면(연습 천재)은 'play-and-record'라 건드리지 않고, 곡 화면을 닫으면 'auto'로 되돌림
function musicSession(on) { try { if (typeof window !== "undefined" && window.__vnAudioSession) { window.__vnAudioSession.want(); return; }   // (12/26) 앱 공통(audio-session.js)이 있으면 그쪽이 정함
  const S = typeof navigator !== "undefined" && navigator.audioSession; if (!S) return; if (on) { if (S.type !== "play-and-record") S.type = "playback"; } else if (S.type === "playback") S.type = "auto"; } catch {} }
function musicCtx(AC) { musicSession(true); AC = AC || window.AudioContext || window.webkitAudioContext; try { return new AC({ latencyHint: "playback" }); } catch { return new AC(); } }
// d = { vol, fetchBuf(k:"mr"|"voc") → Promise<ArrayBuffer>, onTick(E), onEnd(), AC?, Audio?, timers?, maxDecodeSec? }
function stemEngine(d) {
  const G = typeof globalThis !== "undefined" ? globalThis : window, AC = "AC" in d ? d.AC : (G.AudioContext || G.webkitAudioContext), MkAudio = d.Audio || ((...a) => new G.Audio(...a));
  const tm = d.timers || { set: (f, ms) => G.setInterval(f, ms), clear: (t) => G.clearInterval(t) }, stale = () => new Error("stale"), clamp = (v) => Math.max(0, Math.min(100, Math.round(+v) || 0));
  // (11/23 사용자 '유튜브 뮤직 원본보다 크고 찌그러짐, 에이') 유튜브와 같은 기준(BS.1770, −14 LUFS·원곡보다 크게 안 함)으로 맞춤 — loudnorm.js
  //   보컬을 줄이면 원곡 크기로 되돌림(올릴 때는 봉우리 상한까지만). 예전 lift×comp(최대 +16.5 dB → 찌그러짐) 폐기
  let EN = null;   // { m, v }: 반주·보컬 크기 분석(Loud.analyze)
  const boostGain = (on) => { try { if (!EN || !G.Loud) return 1; const x = G.Loud.gain(EN.m, EN.v, vol / 100); return on ? x : Math.min(1, x); } catch { return 1; } };   // (11/24 윈드 서버 폰 재현: 원래 크기로 나옴) '크게 듣기'를 꺼도 큰 곡은 항상 줄임 — 스위치는 작은 곡을 키울지만
  const energy = async (m, v) => (G.Loud ? { m: await G.Loud.analyze(m, { dead: () => dead }), v: await G.Loud.analyze(v, { dead: () => dead }) } : null);
  const setMaster = (tc) => { if (!master) return; const g = master.gain, n = ctx.currentTime, v = boostGain(boostOn); try { g.cancelScheduledValues(n); g.setTargetAtTime(v, n, tc); } catch { g.value = v; } };   // (11/09 사용자 '다른 앱보다 작음') 최종단 +4 dB → 리미터. 켜짐이 기본
  let vol = clamp(d.vol ?? 30), boostOn = d.boost !== false, master = null, dead = false, loading = null, ctx = null, gain = null, buf = null, au = null, urls = [], srcs = [], t0 = 0, off = 0, playing = false, starting = false, timer = 0, mode = "", gen = 0, driftAt = 0, rate = 1, loop = null, loopT = 0, mrVol = 100, swapping = false;
  const dur = () => (mode === "web" ? buf.mr.duration : mode === "html" ? (au.mr.duration || 0) : 0);
  const pos = () => { if (mode === "web") return playing ? Math.min(Math.max(off, ctx.currentTime - t0), dur()) : off; if (mode === "html") return playing ? au.mr.currentTime : off; return off; };
  const stopTimer = () => { if (timer) tm.clear(timer); timer = 0; };
  const killSrcs = () => { gen++; for (const s of srcs) { s.onended = null; try { s.stop(); } catch {} try { s.disconnect(); } catch {} } srcs = []; };
  const decode = (ab) => new Promise((ok, no) => { try { const p = ctx.decodeAudioData(ab, ok, no); if (p && p.then) p.then(ok, no); } catch (e) { no(e); } });
  const closeCtx = () => { try { ctx && ctx.close && ctx.close(); } catch {} ctx = null; gain = null; master = null; };
  const load = () => loading ||= (async () => {
    const [a, b] = await Promise.all([d.fetchBuf("mr"), d.fetchBuf("voc")]); if (dead) throw stale();   // (11/24 로딩 감사) 반주·보컬 동시에 받기(예전엔 반주 다 받은 뒤 보컬 → 기다림 약 2배)
    const est = Math.max(a.byteLength, b.byteLength) / (d.bytesPerSec || 20000);   // 160kbps MP3 ≈ 20000바이트/초
    if (AC && !d.html && est <= (d.maxDecodeSec || 480)) {   // 4분 스테레오 ≈ 한 트랙 약 90MB → 8분 넘을 듯하면 디코드하지 않고 폴백
      const ra = a.slice(0), rb = b.slice(0);   // decodeAudioData가 원본을 비우므로 폴백용 사본
      try { ctx ||= musicCtx(AC); const m = await decode(a), v = await decode(b); if (dead) throw stale();
        let tail = ctx.destination; try { const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -1; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.003; lim.release.value = 0.12; lim.connect(ctx.destination); tail = lim; } catch {}   // 최종단 리미터(없는 기기는 그대로)
        try { EN = await energy(m, v); } catch (e) { if (e && e.message === "stale") throw e; EN = null; }
        master = ctx.createGain(); master.gain.value = boostGain(boostOn); master.connect(tail);
        gain = ctx.createGain(); gain.gain.value = vol / 100; gain.connect(master); buf = { mr: m, voc: v }; mode = "web"; return E; }
      catch (e) { closeCtx(); buf = null; if (e && e.message === "stale") throw e; if (dead) throw stale(); d.fallback = String(e && e.message || e); }
      return html(ra, rb);
    }
    closeCtx(); return html(a, b);
  })().catch((e) => { loading = null; throw e; });
  const html = async (a, b) => {
    const U = d.URL || G.URL; urls = [a, b].map(x => U.createObjectURL(new G.Blob([x], { type: "audio/mpeg" })));
    au = { mr: MkAudio(), voc: MkAudio() }; au.mr._noLoud = au.voc._noLoud = true; au.mr.preload = au.voc.preload = "auto"; au.mr.src = urls[0]; au.voc.src = urls[1]; au.voc.volume = vol / 100; mode = "html"; applyRate();
    // (11/23 윈드 서버 Codex 검토 P1 · 윈드 서버 실측: 이 경로는 원곡 −9~−10 LUFS가 그대로 나가 목표보다 약 6 dB 큼) 오디오 태그 재생도 같은 기준으로:
    //   한 트랙씩 디코드해 크기만 재고 버림(긴 곡은 메모리 때문에 건너뜀) → 태그 볼륨(1 이하)으로 줄임. 키울 수는 없음(태그 볼륨 최대 1)
    try { const OAC = G.OfflineAudioContext || G.webkitOfflineAudioContext, est = Math.max(a.byteLength, b.byteLength) / (d.bytesPerSec || 20000);
      if (G.Loud && OAC && est <= (d.maxDecodeSec || 480)) { const oc = new OAC(2, 1, 44100), dec = (ab) => new Promise((ok, no) => { try { const p = oc.decodeAudioData(ab, ok, no); if (p && p.then) p.then(ok, no); } catch (e) { no(e); } });
        const sm = await G.Loud.analyze(await dec(a), { dead: () => dead }); const sv = await G.Loud.analyze(await dec(b), { dead: () => dead }); EN = { m: sm, v: sv }; hv(); } } catch (e) { if (dead) throw stale(); }
    await new Promise(res => { if (au.mr.readyState >= 1) return res(); au.mr.onloadedmetadata = res; setTimeout(res, 4000); }); if (dead) throw stale();
    au.mr.onended = () => { if (playing) end(); };
    // (11/10 사용자 B) 일반 오디오 태그로 재생하면 삼성 인터넷이 다른 앱 음악을 멈춰 줌 → 반대로 다른 앱이 소리를 시작해 이 태그가 멈추면 화면도 '멈춤'으로
    au.mr.onpause = () => { if (!playing || au.mr.ended || swapping) return; playing = false; off = au.mr.currentTime; try { au.voc.pause(); } catch {} stopTimer(); sleepSoon(); try { d.onPause && d.onPause(); } catch {} };
    return E;
  };
  const end = () => { off = 0; if (mode === "web") killSrcs(); else if (au) { au.mr.pause(); au.voc.pause(); try { au.mr.currentTime = au.voc.currentTime = 0; } catch {} } playing = false; stopTimer(); sleepSoon(); fh(false); try { d.onEnd && d.onEnd(); } catch {} };
  // (11/09 사용자 '블루투스 이어폰 볼륨 조절 안 됨 또 발생') 멈춘 뒤에도 소리 장치를 열어 두면 이어폰이 이 앱 소리 연결을 붙잡음 → 멈추고 1.5초 뒤 쉬게 함(재생 때 자동 깨움)
  let idleT = null;
  const hv = () => { if (mode !== "html" || !au) return; const x = Math.min(1, boostGain(boostOn) * (G.Loud ? 10 ** (G.Loud.MAKEUP_DB / 20) : 1)); au.mr.volume = Math.max(0, Math.min(1, x * mrVol / 100)); au.voc.volume = Math.max(0, Math.min(1, x * vol / 100)); };   // 태그 경로엔 제한기가 없으니 그 몫(+0.57 dB) 보정은 되돌림
  const fh = (on) => { try { if (mode === "html") return; d.focus && d.focus(on, () => { if (playing) { E.pause(); try { d.onPause && d.onPause(); } catch {} } }); } catch {} };   // 다른 앱과 소리 겹침 방지(Brand.focusHold)
  const sleepSoon = () => { tm.clear(idleT); idleT = tm.set(() => { try { if (!playing && !starting && ctx && ctx.state === "running") ctx.suspend(); } catch {} }, 1500); };
  const begin = () => {
    if (mode === "web") {
      const my = ++gen, when = ctx.currentTime + 0.06; srcs = ["mr", "voc"].map(k => { const s = ctx.createBufferSource(); s.buffer = buf[k]; s.connect(k === "voc" ? gain : master); return s; });
      srcs[0].onended = () => { if (gen === my && playing) end(); }; srcs.forEach(s => s.start(when, off)); t0 = when - off; return;
    }
    return (async () => { au.mr.currentTime = au.voc.currentTime = off; await Promise.all([au.mr.play(), au.voc.play()]); })();
  };
  const tick = () => {
    if (mode === "html" && playing) { const { mr, voc } = au, n = Date.now(), ok = !mr.seeking && !voc.seeking && mr.readyState >= 3 && voc.readyState >= 3;
      // (11/14) 보컬이 박자를 늦게 따라오던 것: 작은 어긋남(0.04~0.5초)은 보컬 속도를 ±4%로 살짝 틀어 '끊김 없이' 따라잡고, 0.5초 넘게 벌어졌을 때만 위치를 맞춤
      if (ok) { const df = voc.currentTime - mr.currentTime, ad = Math.abs(df);
        if (ad > 0.5 && n - driftAt > 1000) { driftAt = n; voc.currentTime = mr.currentTime; voc.playbackRate = rate; }
        else if (ad > 0.04 && ad <= 0.5) voc.playbackRate = rate * (df > 0 ? 0.96 : 1.04);
        else if (voc.playbackRate !== rate) voc.playbackRate = rate; } }
    if (mode === "web" && playing && pos() >= dur() - 0.02) return end();
    try { d.onTick && d.onTick(E); } catch {}
  };
  const applyRate = () => { if (!au) return; for (const a of [au.mr, au.voc]) { try { a.preservesPitch = true; a.mozPreservesPitch = true; a.webkitPreservesPitch = true; a.playbackRate = rate; } catch {} } };
  const stopLoopT = () => { if (loopT) tm.clear(loopT); loopT = 0; };
  const loopTick = () => { if (!loop || mode !== "html" || !au || !playing) return; const t = au.mr.currentTime; if (t >= loop.b - 0.02 && t < loop.b + 1.5) { try { au.mr.currentTime = au.voc.currentTime = loop.a; } catch {} } };
  const E = {
    load, pos, dur, mode: () => mode, isPlaying: () => playing, isDead: () => dead, vol: () => vol, fallbackReason: () => d.fallback || "",
    unlock() {   // 사용자 터치 안에서 동기로 부르기: 소리 장치를 미리 만들고 깨움(모바일 자동재생 정책). 못 해도 조용히 넘어감
      if (dead || ctx || mode || !AC || d.html) { try { if (ctx && ctx.state !== "running") ctx.resume(); } catch {} return; }
      try { ctx = musicCtx(AC); const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } catch { ctx = null; }
    },
    async play() {
      if (mode === "web" || ctx) musicSession(true);
      await load(); if (dead) throw stale(); if (playing || starting) return; starting = true; tm.clear(idleT); idleT = null;
      try {
        if (mode === "web" && ctx.state !== "running") { await Promise.race([ctx.resume(), new Promise(res => setTimeout(res, d.resumeMs || 3000))]); if (dead) throw stale(); if (ctx.state !== "running") throw new Error("blocked"); }
        if (off >= dur() - 0.05) off = 0;
        await begin(); if (dead) throw stale(); playing = true; fh(true); stopTimer(); timer = tm.set(tick, 250);
      } finally { starting = false; }
    },
    pause() { if (!playing) return; off = pos(); if (mode === "web") killSrcs(); else if (au) { au.mr.pause(); au.voc.pause(); } playing = false; stopTimer(); sleepSoon(); fh(false); },
    async seek(t) {   // 곡 안 위치만 옮김(네트워크 없음)
      await load(); if (dead) throw stale(); t = Math.max(0, Math.min(t, Math.max(0, dur() - 0.05)));
      if (mode === "web") { off = t; if (playing) { killSrcs(); begin(); } }
      else { off = t; try { au.mr.currentTime = au.voc.currentTime = t; } catch {} }
    },
    setVol(v) {   // 보컬 소리 크기만: 재생·재탐색·네트워크 없음
      vol = clamp(v);
      if (gain) { const g = gain.gain, n = ctx.currentTime; try { g.cancelScheduledValues(n); g.setTargetAtTime(vol / 100, n, 0.015); } catch { g.value = vol / 100; } }
      setMaster(0.015);   // 보컬을 줄이면 원곡 크기로 되돌림(loudnorm.js) · (11/23 검토) 보컬과 같은 속도로 움직여야 순간 과대 출력이 없음
      if (au) { const was0 = au.voc.volume === 0; au.voc.volume = vol / 100; hv();
        if (was0 && vol > 0 && playing && mode === "html") { try { au.voc.currentTime = au.mr.currentTime; } catch {} } }   // (11/14) 0%였다가 올리면 보컬 위치를 바로 반주에 맞춤
    },
    setBoost(on) {   // 크게 듣기(작은 곡만 −14 dBFS까지·리미터) 켜고 끄기: 재생 끊김 없음. 오디오 태그 폴백(아주 긴 곡)은 해당 없음
      boostOn = !!on; setMaster(0.03); hv();
    },
    boost: () => boostOn,
    setRate(r) { rate = Math.max(0.5, Math.min(2, +r || 1)); applyRate(); },   // 속도만(음 높이 유지): 오디오 태그 방식에서만
    rate: () => rate,
    setMrVol(v) { mrVol = clamp(v); if (au) { au.mr.volume = mrVol / 100; hv(); } if (gain && mode === "web") { /* 웹오디오 방식은 반주 따로 볼륨 없음 */ } },
    mrVol: () => mrVol,
    setLoop(a, b) {   // 구간 반복: a~b초(없으면 해제). 오디오 태그 방식에서 40ms마다 확인
      stopLoopT(); loop = (Number.isFinite(a) && Number.isFinite(b) && b - a >= 0.5) ? { a: +a, b: +b } : null;
      if (loop && mode === "html") loopT = tm.set(loopTick, 40);
    },
    loop: () => loop,
    async swap(bufMr, bufVoc) {   // 키를 바꿔 미리 만들어 둔 다른 음원으로 같은 자리에서 이어서 재생(오디오 태그 방식)
      await load(); if (dead || mode !== "html") throw stale(); const t = pos(), was = playing, U = d.URL || G.URL;
      const nu = [bufMr, bufVoc].map(x => U.createObjectURL(new G.Blob([x], { type: "audio/mpeg" })));
      const { mr, voc } = au; swapping = true; mr.pause(); voc.pause(); const old = urls; urls = nu; mr.src = nu[0]; voc.src = nu[1];
      await new Promise(res => { if (mr.readyState >= 1) return res(); mr.onloadedmetadata = res; setTimeout(res, 4000); }); if (dead) throw stale();
      voc.volume = vol / 100; mr.volume = mrVol / 100; hv(); applyRate(); off = t; try { mr.currentTime = voc.currentTime = t; } catch {}
      for (const u of old) { try { U.revokeObjectURL(u); } catch {} }
      try { if (was) { await Promise.all([mr.play(), voc.play()]); } } finally { swapping = false; }
    },
    destroy() {   // 화면을 떠나거나 곡을 바꿀 때: 타이머·소리·URL·AudioContext 모두 정리
      musicSession(false);
      if (dead) return; dead = true; fh(false); stopTimer(); stopLoopT(); playing = false; killSrcs();
      if (au) { for (const a of [au.mr, au.voc]) { try { a.pause(); a.onended = a.onloadedmetadata = null; a.removeAttribute && a.removeAttribute("src"); a.load && a.load(); } catch {} } au = null; }
      const U = d.URL || G.URL; for (const u of urls) { try { U.revokeObjectURL(u); } catch {} } urls = []; buf = null; closeCtx();
    },
  };
  return E;
}
// </stem-engine>

// <stretch-engine> 곡 서랍 전용(선생님 앱만) — 키(반음)·속도를 앱 안에서 바로 바꿈: 반주·보컬을 Signalsmith Stretch(AudioWorklet, 시간·음높이 따로 변환하는 고음질 엔진)로 실시간 처리.
// 보컬만 포먼트 보정(키를 올려도 목소리가 얇아지지 않게). 안 되는 기기·긴 곡·엔진 파일 실패 → 예전 방식(stemEngine: 오디오 태그 + 서버가 만든 키 파일)으로 자동 복귀.
// 위치는 스케줄 값에서 계산: pos = off + (지금 − t0) × 속도 (구간 반복이면 A~B 안으로 접음). d = stemEngine과 같은 옵션 + { stretchSrc?, AC?, lib? }
let _ssLib = null;
function stretchLib(d) {
  if (d && d.lib) return Promise.resolve(d.lib);
  return _ssLib ||= new Promise((ok, no) => {
    if (typeof globalThis.SignalsmithStretch === "function") return ok(globalThis.SignalsmithStretch);
    const s = document.createElement("script"); s.src = (d && d.stretchSrc) || SD_VENDOR + "signalsmith-stretch.js?v=ss1";
    s.onload = () => (typeof globalThis.SignalsmithStretch === "function" ? ok(globalThis.SignalsmithStretch) : no(new Error("엔진 없음"))); s.onerror = () => no(new Error("엔진 파일을 못 받았어요")); document.head.appendChild(s);
  }).catch((e) => { _ssLib = null; throw e; });
}
// (12/10 사용자 '키 바꿔 들을 땐 다른 부하가 없으니 폰에서도 R3를 쓰면 좋겠어') Rubber Band R3(Finer) 실시간 — vendor/r3-worklet.js + rubberband.wasm(GPLv2)
//   Signalsmith 노드와 같은 모양(addBuffers·schedule·connect)이라 엔진만 갈아 끼움. 반주·보컬 두 트랙을 폰 오디오 스레드 하나에서 돌리므로
//   처음 한 번 이 폰에서 R3 속도를 잼(1.5초 소리 × 2트랙, 메인 스레드) → 처리 시간이 소리 길이의 R3_MAX 미만일 때만 R3, 아니면 Signalsmith(저장해 두고 다음부턴 바로)
//   재생 중 처리기가 버거우면(부하 보고) 그 폰은 Signalsmith로 표시하고 그 자리에서 이어 재생.
const R3_V = "r3v1", R3_MAX = 0.5, R3_SRC = SD_VENDOR + "r3-worklet.js?v=r3b", R3_WASM = SD_VENDOR + "rubberband.wasm";
let _r3Bytes = null; const r3Bytes = () => _r3Bytes ||= fetch(R3_WASM).then(r => { if (!r.ok) throw new Error("R3 파일 못 받음"); return r.arrayBuffer(); }).catch(e => { _r3Bytes = null; throw e; });
const r3Pref = (v) => { try { if (v === undefined) return localStorage.getItem("jk_" + R3_V); localStorage.setItem("jk_" + R3_V, v); } catch { return null; } };
async function r3Bench() {   // 이 폰 메인 스레드에서 R3 실시간 처리 속도 → 소리 길이 대비 비율(두 트랙 합)
  const X = (await WebAssembly.instantiate(await WebAssembly.compile(await r3Bytes()), { env: { emscripten_notify_memory_growth() {} }, wasi_snapshot_preview1: new Proxy({}, { get: () => () => 52 }) })); const E = X.exports || X.instance.exports; E._initialize();
  const sr = 44100, B = 512, sec = 1.5, st = [0, 1].map(k => E.rb_new(sr, 2, 1 | 536870912 | 33554432 | 65536 | (k ? 16777216 : 0), 1, 2 ** (2 / 12)));
  const pp = E.wasm_malloc(8), bi = [E.wasm_malloc(B * 4), E.wasm_malloc(B * 4)], po = E.wasm_malloc(8), bo = [E.wasm_malloc(B * 4), E.wasm_malloc(B * 4)];
  const u = () => new Uint32Array(E.memory.buffer), f = (p) => new Float32Array(E.memory.buffer, p, B); let ph = 0;
  for (const s of st) { const z = new Uint32Array(E.memory.buffer); z[po >> 2] = bo[0]; z[(po >> 2) + 1] = bo[1]; E.rb_process(s, (z[pp >> 2] = bi[0], z[(pp >> 2) + 1] = bi[1], pp), 0, 0); }
  const t0 = performance.now();
  for (let i = 0; i < sr * sec; i += B) for (const s of st) { const a = f(bi[0]), b = f(bi[1]); for (let j = 0; j < B; j++) { ph += 0.0627; a[j] = b[j] = 0.3 * Math.sin(ph) + 0.2 * Math.sin(ph * 1.51) + 0.05 * (Math.random() - 0.5); }
    const z = u(); z[pp >> 2] = bi[0]; z[(pp >> 2) + 1] = bi[1]; E.rb_process(s, pp, B, 0); let av; while ((av = E.rb_available(s)) > 0) { const y = u(); y[po >> 2] = bo[0]; y[(po >> 2) + 1] = bo[1]; E.rb_retrieve(s, po, Math.min(av, B)); } }
  return (performance.now() - t0) / 1000 / sec;
}
async function r3Ok() {   // 이 폰에서 R3를 쓸지(한 번 재고 저장)
  const v = r3Pref(); if (v === "1" || v === "0") return v === "1";
  if (!globalThis.WebAssembly || !globalThis.fetch) { r3Pref("0"); return false; }
  try { const x = await r3Bench(); r3Pref(x < R3_MAX ? "1" : "0"); try { localStorage.setItem("jk_r3load", x.toFixed(3)); } catch {} return x < R3_MAX; } catch { return false; }
}
let _r3Ctx = new WeakMap();
async function r3Lib() {   // Signalsmith 라이브러리와 같은 모양: lib(ctx, opt) → 노드(addBuffers, schedule, connect, disconnect, onLoad)
  const bytes = await r3Bytes();
  const lib = async (ctx, opt) => {
    if (!_r3Ctx.has(ctx)) _r3Ctx.set(ctx, ctx.audioWorklet.addModule(R3_SRC)); await _r3Ctx.get(ctx);
    const node = new AudioWorkletNode(ctx, "jk-r3", Object.assign({}, opt, { processorOptions: { wasm: bytes.slice(0) } }));
    let id = 0; const wait = new Map(); let ready, fail; const rd = new Promise((a, b) => { ready = a; fail = b; });
    node.port.onmessage = (e) => { const m = e.data || {}; if (m.t === "ready") ready(); else if (m.t === "fail") fail(new Error(m.why)); else if (m.t === "ack" && wait.has(m.id)) { wait.get(m.id)(); wait.delete(m.id); } else if (m.t === "load" && typeof node.onLoad === "function") node.onLoad(m.load, m); };
    await Promise.race([rd, new Promise((_, b) => setTimeout(() => b(new Error("R3 준비 시간 초과")), 8000))]);
    node.addBuffers = (ch, tr) => new Promise((ok) => { const k = ++id; wait.set(k, ok); node.port.postMessage({ t: "buf", id: k, ch }, tr || []); });
    node.schedule = (s) => node.port.postMessage({ t: "sch", s });
    node.isR3 = true; return node;
  };
  lib.isR3Lib = true; return lib;
}
// (11/28 사용자 '이 버튼이 키 조정된 거 받을 수 있는 버튼이어야 해') 곡서랍 ⬇ 받기: 지금 키·속도로 폰 안에서 다시 만들어 받음(재생과 같은 엔진·보컬만 포먼트 보정)
//   OfflineAudioContext에서 Signalsmith Stretch로 곡 전체를 한 번 처리(엔진이 지연을 스스로 맞춤 — 실측: 2.000초 클릭이 2.001초) → (원곡은 반주+보컬 합) → mp3
async function songRenderKey(lib, bufs, semis, rate, AC_) {   // bufs: [{buf, formant}] 같은 길이·샘플레이트 · 반환: [L, R] Float32Array
  const OAC = AC_ || globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext; if (!OAC) throw new Error("이 기기는 파일 만들기를 못 해요");
  const sr = bufs[0].buf.sampleRate, dur = Math.max(...bufs.map((x) => x.buf.duration)), outLen = Math.ceil(dur / rate * sr), pad = Math.ceil(sr * 0.5);
  const oc = new OAC(2, outLen + pad, sr);
  for (const x of bufs) {
    const node = await lib(oc, { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2] }), ch = [];
    for (let c = 0; c < x.buf.numberOfChannels; c++) ch.push(x.buf.getChannelData(c).slice());
    await node.addBuffers(ch, ch.map((a) => a.buffer));
    await node.schedule({ active: true, input: 0, output: 0, rate, semitones: semis, formantCompensation: !!x.formant, loopStart: 0, loopEnd: 0 });
    node.connect(oc.destination);
  }
  const r = await oc.startRendering();
  return [0, 1].map((c) => r.getChannelData(Math.min(c, r.numberOfChannels - 1)).slice(0, outLen));
}
async function songKeyFile(k, getBlob, semis, rate, onMsg) {   // k: mr·voc·orig → mp3 Blob(지금 키·속도)
  let lib = null; try { lib = await r3Lib(); } catch { lib = await stretchLib(); }   // (12/10) 받기는 실시간이 아니라 폰이 느려도 됨 → 늘 R3
  await pvLoadScript("../export/export-core.js?v=20261116-1240"); await pvLoadScript("../export/lame.min.js?v=20261106-1130");
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext, ctx = new AC();
  try {
    const dec = async (kk) => { const ab = await (await getBlob(kk)).arrayBuffer(); return await new Promise((ok, no) => { const p = ctx.decodeAudioData(ab, ok, no); if (p && p.then) p.then(ok, no); }); };
    onMsg && onMsg("소리 받는 중…");
    const parts = k === "orig" ? [{ buf: await dec("mr"), formant: false }, { buf: await dec("voc"), formant: true }] : [{ buf: await dec(k), formant: k === "voc" }];
    onMsg && onMsg("키 바꾸는 중…"); let ch; try { ch = await songRenderKey(lib, parts, semis, rate); } catch (e) { if (!lib.isR3Lib) throw e; ch = await songRenderKey(await stretchLib(), parts, semis, rate); }
    let pk = 0; for (const a of ch) for (let i = 0; i < a.length; i++) { const v = Math.abs(a[i]); if (v > pk) pk = v; }
    if (pk > 0.98) { const g = 0.98 / pk; for (const a of ch) for (let i = 0; i < a.length; i++) a[i] *= g; }   // 반주+보컬 합이 넘치면 줄임
    const mp = await ExportCore.mp3Async(ch, parts[0].buf.sampleRate, 256, undefined, (q) => onMsg && onMsg(`mp3 만드는 중… ${Math.round(q * 100)}%`));
    return new Blob([mp], { type: "audio/mpeg" });
  } finally { try { ctx.close(); } catch {} }
}
function stretchEngine(d) {
  const G = typeof globalThis !== "undefined" ? globalThis : window, AC = "AC" in d ? d.AC : (G.AudioContext || G.webkitAudioContext), stale = () => new Error("stale"), clamp = (v) => Math.max(0, Math.min(100, Math.round(+v) || 0));
  const tm = d.timers || { set: (f, ms) => G.setInterval(f, ms), clear: (t) => G.clearInterval(t) };
  const base = stemEngine(Object.assign({}, d, { html: true }));   // 폴백(오디오 태그 방식)
  let ctx = null, nm = null, nv = null, gv = null, gm = null, master = null, loading = null, dead = false, ss = false, why = "", EN = null, R3 = false, forceSS = false, r3Hot = 0;
  let vol = clamp(d.vol ?? 30), mrVol = 100, boostOn = d.boost !== false, rate = 1, semis = 0, off = 0, t0 = 0, playing = false, starting = false, dur0 = 0, loop = null, timer = 0, idleT = null;
  const LEAD = 0.05;
  const boostGain = (on) => { try { if (!EN || !G.Loud) return 1; const x = G.Loud.gain(EN.m, EN.v, vol / 100); return on ? x : Math.min(1, x); } catch { return 1; } };   // (11/24 윈드 서버 폰 재현: 원래 크기로 나옴) '크게 듣기'를 꺼도 큰 곡은 항상 줄임 — 스위치는 작은 곡을 키울지만
  const setMaster = (tc) => { if (!master) return; const g = master.gain, n = ctx.currentTime, v = boostGain(boostOn); try { g.cancelScheduledValues(n); g.setTargetAtTime(v, n, tc); } catch { g.value = v; } };
  const decode = (ab) => new Promise((ok, no) => { try { const p = ctx.decodeAudioData(ab, ok, no); if (p && p.then) p.then(ok, no); } catch (e) { no(e); } });
  const posAt = (T) => { let p = off + (T - t0) * rate; if (loop && p >= loop.b) p = loop.a + ((p - loop.a) % (loop.b - loop.a)); return Math.max(0, Math.min(p, dur0)); };
  const pos = () => (!ss ? base.pos() : playing ? posAt(ctx.currentTime) : off);
  // 두 노드에 같은 시각으로 같은 값을 보냄(반주·보컬이 같은 시계) — out: 이 시각부터 적용 · input: 그때의 곡 안 위치
  const send = (out, on) => {
    const p = { output: out, active: on, input: off, rate, semitones: semis, loopStart: loop ? loop.a : 0, loopEnd: loop ? loop.b : 0 };
    nm.schedule(Object.assign({ formantCompensation: false }, p)); nv.schedule(Object.assign({ formantCompensation: true }, p));
  };
  const rebase = () => { const T = ctx.currentTime + LEAD; off = posAt(T); t0 = T; send(T, true); };   // 재생 중 값이 바뀔 때: 지금 위치에서 이어서
  const stopTimer = () => { if (timer) tm.clear(timer); timer = 0; };
  const fh = (on) => { try { d.focus && d.focus(on, () => { if (playing) { E.pause(); try { d.onPause && d.onPause(); } catch {} } }); } catch {} };
  const sleepSoon = () => { tm.clear(idleT); idleT = tm.set(() => { try { if (!playing && !starting && ctx && ctx.state === "running") ctx.suspend(); } catch {} }, 1500); };
  const end = () => { off = 0; playing = false; try { send(ctx.currentTime, false); } catch {} stopTimer(); sleepSoon(); fh(false); try { d.onEnd && d.onEnd(); } catch {} };
  const tick = () => { if (ss && playing && pos() >= dur0 - 0.02 && !loop) return end(); try { d.onTick && d.onTick(E); } catch {} };
  const closeAll = () => { for (const n of [nm, nv, gv, gm, master]) { try { n && n.disconnect(); } catch {} } nm = nv = gv = gm = master = null; try { ctx && ctx.close && ctx.close(); } catch {} ctx = null; };
  const ssLoad = async () => {
    if (!AC) throw new Error("WebAudio 없음");
    ctx ||= musicCtx(AC); if (!ctx.audioWorklet) throw new Error("AudioWorklet 없음");
    let lib = null; R3 = false; if (!d.lib && !forceSS) { try { if (await r3Ok()) { lib = await r3Lib(); R3 = true; } } catch { lib = null; R3 = false; } } if (!lib) lib = await stretchLib(d); if (dead) throw stale();   // (12/10) 이 폰이 감당되면 R3
    const [a, b] = await Promise.all([d.fetchBuf("mr"), d.fetchBuf("voc")]); if (dead) throw stale();   // (11/24 로딩 감사) 반주·보컬 동시에 받기(예전엔 반주 다 받은 뒤 보컬 → 기다림 약 2배)
    if (Math.max(a.byteLength, b.byteLength) / (d.bytesPerSec || 20000) > (d.maxDecodeSec || 480)) throw new Error("곡이 너무 길어요(메모리)");   // 160kbps MP3 ≈ 20000바이트/초 · 8분 넘으면 폴백
    const opt = { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2] };
    const mk = async (ab) => {   // 한 트랙씩 디코드 → 채널 복사 → 처리기로 넘김(복사본은 넘기며 비움): 순간 메모리를 한 트랙 분으로
      const buf = await decode(ab); if (dead) throw stale(); let st = null; try { st = G.Loud ? await G.Loud.analyze(buf, { dead: () => dead }) : null; } catch (e) { if (dead) throw stale(); } const node = await lib(ctx, opt); if (dead) throw stale();
      const ch = []; for (let c = 0; c < buf.numberOfChannels; c++) ch.push(buf.getChannelData(c).slice());
      const dur = buf.duration; await node.addBuffers(ch, ch.map((x) => x.buffer)); return { node, st, dur };
    };
    const m = await mk(a), v = await mk(b); if (dead) throw stale();
    EN = m.st && v.st ? { m: m.st, v: v.st } : null;
    let tail = ctx.destination; try { const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -1; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.003; lim.release.value = 0.12; lim.connect(ctx.destination); tail = lim; } catch {}
    master = ctx.createGain(); master.gain.value = boostGain(boostOn); master.connect(tail);
    gv = ctx.createGain(); gv.gain.value = vol / 100; gv.connect(master); gm = ctx.createGain(); gm.gain.value = mrVol / 100; gm.connect(master);
    nm = m.node; nv = v.node; nm.connect(gm); nv.connect(gv); dur0 = m.dur; ss = true;
    if (R3) { r3Hot = 0; const watch = (m) => { if (dead || forceSS) return; if (m && (m.short >= 3 || m.spike >= 3)) return toSS();   // (12/10 코덱스 P1) 실제로 무음이 섞이거나 한 블록이 크게 늦으면 바로
        const lm = nm && nm.lastLoad || 0, lv_ = nv && nv.lastLoad || 0; if (lm + lv_ > 0.8) { if (++r3Hot >= 2) toSS(); } else r3Hot = 0; };
      nm.onLoad = (x, m) => { if (nm) nm.lastLoad = x; watch(m); }; nv.onLoad = (x, m) => { if (nv) nv.lastLoad = x; watch(m); };
      nm.onprocessorerror = nv.onprocessorerror = () => { if (!dead && !forceSS) toSS(); }; }   // (12/10 코덱스 P1) 재생 중 R3 처리기가 죽으면(소리 멎음) 그 자리에서 Signalsmith로   // (12/10) 두 트랙 합 부하가 0.85 넘게 두 번 연속이면 이 폰은 Signalsmith로
  };
  const toSS = async () => {   // R3가 이 폰에 버거움 → 표시해 두고 그 자리에서 Signalsmith로 이어 재생
    if (forceSS || dead) return; forceSS = true; r3Pref("0"); try { localStorage.setItem("jk_r3why", "재생 중 부하"); } catch {}
    const was = playing, at = pos(); try { if (playing) E.pause(); } catch {} ss = false; loading = null;
    for (const n of [nm, nv, gv, gm, master]) { try { n && n.disconnect(); } catch {} } nm = nv = gv = gm = master = null;   // 소리 장치(ctx)는 그대로 → 터치 없이 이어 재생
    try { await load(); if (dead) return; off = Math.max(0, Math.min(at, dur0 - 0.05)); if (was) await E.play(); } catch {}
  };
  const load = () => loading ||= (async () => {
    try { await ssLoad(); return E; }
    catch (e) { if (e && e.message === "stale") throw e; if (dead) throw stale();
      if (R3 && !forceSS) { forceSS = true; r3Pref("0"); try { localStorage.setItem("jk_r3why", String(e && e.message || e).slice(0, 80)); } catch {} ss = false; for (const n of [nm, nv, gv, gm, master]) { try { n && n.disconnect(); } catch {} } nm = nv = gv = gm = master = null;
        try { await ssLoad(); return E; } catch (e2) { if (e2 && e2.message === "stale") throw e2; e = e2; } }   // (12/10 코덱스 P1) R3가 이 기기 오디오 스레드에서 안 뜨면(아이폰 등) 파일 재생이 아니라 Signalsmith로
      why = String(e && e.message || e); ss = false; closeAll(); d.fallback = why; await base.load(); base.setRate(rate); return E; }
  })().catch((e) => { loading = null; throw e; });
  const E = {
    load, pos, mode: () => (ss ? "ss" : base.mode()), dur: () => (ss ? dur0 : base.dur()), isPlaying: () => (ss ? playing : base.isPlaying()), isDead: () => dead || base.isDead(),
    vol: () => vol, rate: () => rate, mrVol: () => mrVol, loop: () => (ss ? loop : base.loop()), fallbackReason: () => why || base.fallbackReason(), boost: () => boostOn,
    canKey: () => ss, key: () => semis, engine: () => (ss ? (R3 ? "R3" : "Signalsmith") : "파일"),   // 키를 앱에서 바로 바꿀 수 있나(엔진이 실시간 변환 방식일 때만)
    unlock() {   // 사용자 터치 안에서 동기로: 소리 장치를 미리 만들고 깨움(모바일 자동재생 정책)
      if (dead) return; musicSession(true); try { if (!ctx && !ss && !loading && AC) ctx = musicCtx(AC); if (ctx && ctx.state !== "running") { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } } catch { if (!ss) ctx = null; }
    },
    async play() {
      musicSession(true); await load(); if (dead) throw stale(); if (!ss) return base.play(); if (playing || starting) return; starting = true; tm.clear(idleT); idleT = null;
      try {
        if (ctx.state !== "running") { await Promise.race([ctx.resume(), new Promise((res) => setTimeout(res, d.resumeMs || 3000))]); if (dead) throw stale(); if (ctx.state !== "running") throw new Error("blocked"); }
        if (off >= dur0 - 0.05) off = 0;
        const T = ctx.currentTime + 0.08; t0 = T; send(T, true); playing = true; fh(true); stopTimer(); timer = tm.set(tick, 250);
      } finally { starting = false; }
    },
    pause() { if (!ss) return base.pause(); if (!playing) return; off = pos(); playing = false; try { send(ctx.currentTime, false); } catch {} stopTimer(); sleepSoon(); fh(false); },
    async seek(t) { await load(); if (dead) throw stale(); if (!ss) return base.seek(t); off = Math.max(0, Math.min(t, Math.max(0, dur0 - 0.05))); if (playing) { const T = ctx.currentTime + LEAD; t0 = T; send(T, true); } },
    setVol(v) {
      vol = clamp(v); if (!ss) return base.setVol(v);
      if (gv) { const g = gv.gain, n = ctx.currentTime; try { g.cancelScheduledValues(n); g.setTargetAtTime(vol / 100, n, 0.015); } catch { g.value = vol / 100; } }
      setMaster(0.015);   // (11/23) 보컬 이득과 같은 시정수
    },
    setBoost(on) { boostOn = !!on; if (!ss) return base.setBoost(on); setMaster(0.03); },
    setRate(r) { rate = Math.max(0.5, Math.min(2, +r || 1)); if (!ss) { base.setRate(rate); return; } if (playing) rebase(); },
    setKey(n) { semis = Math.max(-12, Math.min(12, Math.round(+n) || 0)); if (ss && playing) rebase(); return ss; },
    scrub(t) {   // (11/28 사용자 '스크롤할 때 스크럽처럼 소리 나게') 멈춘 채 파형을 끄는 동안 그 자리 소리를 0.09초씩(지금 키·보컬/반주 크기 그대로) · 재생 위치(off)는 안 바꿈
      if (!ss || playing || starting || !ctx || !nm || !nv) return; try { if (ctx.state !== "running") { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } tm.clear(idleT); idleT = null;
        const T = ctx.currentTime + 0.04, x = Math.max(0, Math.min(+t || 0, dur0 - 0.2)), p = { output: T, active: true, input: x, rate: 1, semitones: semis, loopStart: 0, loopEnd: 0 }, q = { output: T + 0.16, active: false };   // (11/28 사용자 '소리가 나다 안 나다') 0.09초는 엔진 지연(약 0.12초)보다 짧아 가끔 소리 없이 끝남 → 0.16초
        nm.schedule(Object.assign({ formantCompensation: false }, p)); nv.schedule(Object.assign({ formantCompensation: true }, p)); nm.schedule(Object.assign({}, q)); nv.schedule(Object.assign({}, q)); sleepSoon(); } catch {} },   // 반음 단위(소수 없음)
    setMrVol(v) { mrVol = clamp(v); if (!ss) return base.setMrVol(v); if (gm) { const g = gm.gain, n = ctx.currentTime; try { g.cancelScheduledValues(n); g.setTargetAtTime(mrVol / 100, n, 0.015); } catch { g.value = mrVol / 100; } } },
    setLoop(a, b) { const l = (Number.isFinite(a) && Number.isFinite(b) && b - a >= 0.5) ? { a: +a, b: +b } : null; if (!ss) return base.setLoop(a, b); if (playing) { const T = ctx.currentTime + LEAD; off = posAt(T); t0 = T; loop = l; send(T, true); } else loop = l; },
    swap: (...a) => base.swap(...a),
    destroy() { if (dead) return; dead = true; musicSession(false); fh(false); stopTimer(); tm.clear(idleT); playing = false; closeAll(); base.destroy(); },
  };
  return E;
}
// </stretch-engine>
// 원곡 플레이어(메이크업 화면·곡 서랍 같이 씀): ids = { mr, voc, orig } 드라이브 파일 · o = { head, vol, name, extra, onVol(v), wire(Q) }
function songPlayer(el, ids, o) {
  const boostPref = () => { try { return localStorage.getItem("jk_stemBoost") !== "0"; } catch { return true; } }, boostSave = (on) => { try { localStorage.setItem("jk_stemBoost", on ? "1" : "0"); } catch {} };
  songDestroy(); const v0 = o.vol ?? 100, Q = (id) => el.querySelector("#" + id);
  el.innerHTML = `<div class="card sgC">${o.head}
    <div class="sgPl"><button type="button" class="sgPb" id="sgPb">▶</button><div class="sgSk"><input type="range" id="sgSeek" min="0" max="1000" value="0"><div class="sgTm"><span id="sgT0">0:00</span><span id="sgT1">–:–</span></div></div></div>
    <div class="sgVo"><div class="sgVl">보컬 볼륨<span id="sgVv">${v0}%</span></div><input type="range" id="sgVol" min="0" max="100" value="${v0}">
</div>
    <div class="sgDl">${[["mr", "MR", "반주만"], ["voc", "보컬", "목소리만"], ["orig", "받기", "그대로"]].map(([k, a, b]) => `<button type="button" data-sgd="${k}">⬇ ${a}<small>${b}</small></button>`).join("")}</div>
    ${o.extra || ""}
    <p class="muted" style="margin:6px 0 0;font-size:.78rem">재생 중에도 슬라이더를 움직이면 바로 바뀌어요 · 슬라이더 더블탭 = 100%</p></div>`;
  const me = sgCur = { eng: null, el, folder: o.folder || null, vol: v0, blob: {}, svT: 0 }, mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`, alive = () => sgCur === me && !me.eng.isDead();
  const blob = (k) => (me.blob[k] ||= readBlob(ids[k], false, true).catch((e) => { delete me.blob[k]; throw e; }));   // 같은 파일 요청은 하나로(받기·재생 겹쳐도 한 번) · 실패하면 다음에 다시
  const eng = me.eng = stemEngine({ vol: v0, boost: boostPref(), html: true, focus: (on, lost) => Brand.focusHold?.("song", on, lost), onPause: () => { if (alive()) Q("sgPb").textContent = "▶"; }, fetchBuf: async (k) => (await blob(k)).arrayBuffer(),
    onTick: (E) => { if (!alive()) return; if (!el.isConnected) return songDestroy(); const t = E.pos(), dd = E.dur() || 1; Q("sgT0").textContent = mmss(t); if (!Q("sgSeek").matches(":active")) Q("sgSeek").value = Math.round(t / dd * 1000); },
    onEnd: () => { if (!alive()) return; Q("sgPb").textContent = "▶"; Q("sgT0").textContent = "0:00"; Q("sgSeek").value = 0; } });
  const paintVol = () => { Q("sgVv").textContent = me.vol + "%"; Q("sgVol").value = me.vol; el.querySelectorAll("[data-sgv]").forEach(b => b.classList.toggle("on", +b.dataset.sgv === me.vol)); try { me.onVol && me.onVol(); } catch {} };
  const setVol = (v) => { me.vol = Math.max(0, Math.min(100, Math.round(v))); eng.setVol(me.vol); paintVol(); clearTimeout(me.svT); me.svT = setTimeout(() => { try { o.onVol && o.onVol(me.vol); } catch {} }, 1500); };   // 소리 크기만 즉시 · 저장은 마지막 값 한 번(배경)
  paintVol();
  let loadP = null;
  const load = () => loadP ||= (async () => { Q("sgPb").textContent = "…"; Q("sgT1").textContent = "준비 중…";   // 카드 안 작은 글자만
    try { await eng.load(); } catch (e) { loadP = null; if (alive()) { Q("sgPb").textContent = "▶"; Q("sgT1").textContent = "–:–"; } throw e; }
    if (alive()) Q("sgT1").textContent = mmss(eng.dur()); })();
  Q("sgPb").onclick = async () => {
    try { eng.unlock(); } catch {}
    try {
      if (eng.isPlaying()) { eng.pause(); Q("sgPb").textContent = "▶"; return; }
      await load(); if (!alive()) return;
      pauseOthers("song"); await eng.play(); if (alive()) Q("sgPb").textContent = "❚❚";
    } catch (e) { if (e.message !== "stale" && alive()) { Q("sgPb").textContent = "▶"; Q("sgT1").textContent = me.eng.dur() ? mmss(me.eng.dur()) : "–:–"; toast(e.message === "blocked" ? "소리가 막혔어요 · 주황 ▶를 한 번 더 눌러 주세요" : "원곡을 못 불러왔어요: " + errMsg(e)); } }
  };
  Q("sgSeek").oninput = async () => { try { await load(); if (!alive()) return; const t = (+Q("sgSeek").value / 1000) * eng.dur(); await eng.seek(t); Q("sgT0").textContent = mmss(t); } catch {} };
  Q("sgVol").oninput = () => setVol(+Q("sgVol").value);
  Q("sgVol").ondblclick = () => setVol(100);
  el.querySelectorAll("[data-sgv]").forEach(b => b.onclick = () => setVol(+b.dataset.sgv));
  el.querySelectorAll("[data-sgd]").forEach(b => b.onclick = async () => {
    const k = b.dataset.sgd, lab = { mr: "MR", voc: "보컬", orig: "전체" }[k], t0 = b.innerHTML; b.disabled = true; b.innerHTML = "받는 중…";
    const sm = eng.canKey && eng.canKey() ? Math.round(+eng.key() || 0) : 0, rt = Math.round((eng.rate ? +eng.rate() || 1 : 1) * 100) / 100, chg = sm !== 0 || rt !== 1;   // (11/28) 키·속도를 바꿨으면 그대로 다시 만들어 받음
    const tag = chg ? `_${sm ? `키${sm > 0 ? "+" : ""}${sm}` : ""}${rt !== 1 ? `_속도${Math.round(rt * 100)}` : ""}` : "";
    try { const f = chg ? await songKeyFile(k, blob, sm, rt, (m) => { b.innerHTML = m; }) : await blob(k);
      songSave(f, `${(o.name || "원곡").replace(/[\\/:*?"<>|]/g, "_")}_${lab}${tag}.mp3`); toast(`${lab}${chg ? `(${[sm ? `키 ${sm > 0 ? "+" : ""}${sm}` : "", rt !== 1 ? `속도 ${Math.round(rt * 100)}%` : ""].filter(Boolean).join(" · ")})` : ""} 파일을 받았어요(다운로드 폴더)`); }
    catch (e) { toast("받기 실패: " + errMsg(e)); } finally { b.disabled = false; b.innerHTML = t0; }
  });
  try { o.wire && o.wire(Q); } catch {}
  if (o.autoplay) Q("sgPb").onclick();   // 곡 서랍 ‘▶ 듣기’: 같은 터치 안에서 바로 재생 요청
}
// (11/14 사용자 시안 B) 곡 서랍 전용 플레이어: 소리 파형(좌우로 밀기)·큰 재생 버튼·반복·구간 반복(A·B)·속도(80~120%)·보컬/반주 볼륨
// 키 바꾸기·코드·악보는 서버가 파일을 만들어 줘야 해서 여기엔 아직 없음 · 파형은 곡당 한 번 만들어 song.json(wave)에 적어 둠
const DK_STEP = 0.1, DK_PPS = 30, DK_RATES = [0.8, 0.85, 0.9, 0.95, 1, 1.05, 1.1, 1.15, 1.2];
// 더블탭(0.35초 안에 같은 칸을 두 번): 키·속도 칸을 원래 값으로. 버튼 위의 탭은 무시
function dblTap(el, fn) {
  let last = 0; el.style.touchAction = "manipulation";
  el.addEventListener("pointerup", (e) => { if (e.target.closest && e.target.closest("button")) { last = 0; return; } const n = Date.now(); if (n - last < 350) { last = 0; fn(); } else last = n; });
}
// 누르면 한 번, 0.4초 넘게 누르고 있으면 주루룩(점점 빨라짐). 손가락이 버튼을 벗어나거나 떼면 멈춤. 키보드(Enter)는 click 한 번.
function holdRepeat(btn, fn) {
  let t = 0, iv = 0, n = 0, fired = false;
  const stop = () => { clearTimeout(t); clearInterval(iv); t = iv = 0; };
  const tick = () => { if (btn.disabled) { stop(); return; } fn(); n++; };
  btn.addEventListener("pointerdown", (e) => { if (e.button > 0 || btn.disabled) return; fired = true; n = 0; stop(); tick(); try { btn.setPointerCapture(e.pointerId); } catch {}
    t = setTimeout(() => { const run = () => { tick(); iv = setTimeout(run, n > 25 ? 35 : n > 12 ? 60 : 110); }; run(); }, 400); });
  for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) btn.addEventListener(ev, () => { stop(); setTimeout(() => { fired = false; }, 0); });
  btn.addEventListener("contextmenu", (e) => e.preventDefault());
  btn.addEventListener("click", (e) => { if (fired || e.detail > 0) return; fn(); });   // 마우스·터치는 pointerdown에서 처리, 키보드만 여기
}
// 코드 이름을 반음만큼 올림·내림(서버가 읽은 장·단 3화음 이름: C, C#m, F …) · 오르면 샤프 이름
const SG_NOTES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
function songChordName(nm, n) { if (!(+n)) return String(nm || ""); const T1 = (x) => { const m = /^([A-G][#b]?)(.*)$/.exec(x); if (!m) return x; const FLAT = { Db: "C#", Eb: "D#", Gb: "F#", Ab: "G#", Bb: "A#" }, r = SG_NOTES.indexOf(FLAT[m[1]] || m[1]); return r < 0 ? x : SG_NOTES[((r + (+n || 0)) % 12 + 12) % 12] + m[2]; }, sl = String(nm || "").split("/"); return sl.map(T1).join("/"); }
// (11/14 사용자 시안 D) TV 프롬프터용: 서버가 읽은 박·코드를 마디로 나눔(4/4 가정) · 가사(d.lyrics=[[초,글]])는 있으면 박 자리에 얹음
const SG_LY_DELAY = 0.4;   // 초
// (11/19 사용자 '앞 칸 가사가 뒷 칸에 섞임') 음성 인식 없이 보컬 소리(파형)만으로 낱말 위치를 잡음: ① 줄 시작을 그 근처 첫 노래 소리에 맞추고 ② 줄 안의 쉬는 곳은 건너뛰며 ③ 노래 소리가 난 시간에만 낱말을 음절 수 비율로 나눔
function songVoiced(voc) {   // 0.1초마다 노래 중이면 1(파형 값 6 이상 · 0.5초보다 짧은 쉼은 숨 쉬는 곳이라 메움)
  const s = String(voc || ""), n = s.length, v = new Uint8Array(n), am = new Uint8Array(n);
  for (let i = 0; i < n; i++) { am[i] = Math.max(0, s.charCodeAt(i) - 48); v[i] = am[i] >= 6 ? 1 : 0; }
  for (let i = 0; i < n;) { if (v[i]) { i++; continue; } let j = i; while (j < n && !v[j]) j++; if (i > 0 && j < n && j - i < 5) for (let k = i; k < j; k++) v[k] = 1; i = j; }
  v.amp = am; return v;
}
function songSyll(w) { const k = (w.match(/[가-힣]/g) || []).length; return k || Math.max(1, (w.match(/[aeiouyAEIOUY]+/g) || []).length); }
function songLineStart(t, V) {   // 가사 시간 근처(0.3초 앞~1.5초 뒤)의 첫 노래 소리 시각 · 못 찾으면 null
  const n = V.length, a0 = Math.max(0, Math.round((t - 0.3) / 0.1)), a1 = Math.min(n, Math.round((t + 1.5) / 0.1));
  const am = V.amp; if (!am) { for (let i = a0; i < a1; i++) if (V[i]) return i * 0.1; return null; }
  let pk = 0; for (let i = a0; i < Math.min(n, a0 + 28); i++) if (V[i] && am[i] > pk) pk = am[i];   // (11/20 사용자 '가사가 한 마디씩 앞서') 반주가 새는 약한 소리(값 7~13)를 노래 시작으로 잡지 않음 — 이 줄의 최대 소리의 45% 넘는 곳부터가 노래 시작
  const th = Math.max(6, 0.45 * pk), i0 = Math.round(t / 0.1);
  if (V[Math.min(n - 1, i0)] && am[Math.min(n - 1, i0)] >= th) {   // (11/20) 받아쓰기 시각은 1초 넘게 늦게 찍히는 일이 있어 — 시각이 소리 한가운데면 1.6초 안쪽의 '조용했다가 시작한' 자리로 되돌림
    for (let i = i0; i >= Math.max(1, i0 - 16); i--) { let q = true; for (let k = Math.max(0, i - 4); k < i; k++) if (am[k] >= th * 0.5) q = false; if (q && V[i] && am[i] >= th) { let j = i; while (j > 0 && V[j - 1] && am[j - 1] >= th * 0.5) j--; return (j === i ? i : i) * 0.1; } }
  }
  for (let i = a0; i < a1; i++) if (V[i] && am[i] >= th) return i * 0.1; return null;
}
function songLineStarts(ly, V) {   // (11/20 사용자 '여기 안 맞다고 얘기했냐') 가사 줄 시작을 '노래가 실제로 시작하는 곳(소리 덩어리 시작)'에 한 번에 맞춤: 줄 순서대로 · 받아쓰기 시각과 가까이 · 줄 글자 수와 소리 길이가 맞게(동적 계획법)
  const am = V && V.amp, n = V ? V.length : 0; if (!am || n < 50 || ly.length < 2) return null;
  const vals = []; for (let i = 0; i < n; i++) if (V[i]) vals.push(am[i]); if (vals.length < 50) return null;
  vals.sort((a, b) => a - b); const th = Math.max(8, 0.3 * vals[Math.floor(vals.length * 0.9)]);
  const on = new Uint8Array(n), cum = new Float64Array(n + 1); for (let i = 0; i < n; i++) { on[i] = am[i] >= th ? 1 : 0; cum[i + 1] = cum[i] + on[i]; }
  const vsec = (a, b) => { const i0 = Math.max(0, Math.min(n, Math.round(a / 0.1))), i1 = Math.max(0, Math.min(n, Math.round(b / 0.1))); return Math.max(0, cum[i1] - cum[i0]) * 0.1; };
  const starts = []; for (let i = 0; i < n; i++) if (on[i]) { let q = true; for (let k = Math.max(0, i - 4); k < i; k++) if (on[k]) q = false; if (q) starts.push(i * 0.1); }   // 0.4초 넘게 조용했다가 시작한 곳
  const sy = ly.map((x) => songSyll(String(x[1]))), N = ly.length, ts = ly.map((x) => +x[0]);
  const rs = []; for (let i = 0; i + 1 < N; i++) { const v = vsec(ts[i], ts[i + 1]); if (v > 0.8 && sy[i] > 0) rs.push(sy[i] / v); } if (rs.length < 3) return null; rs.sort((a, b) => a - b); const rate = Math.max(1.2, Math.min(6, rs[Math.floor(rs.length / 2)]));
  const cand = ly.map((_, i) => { const quiet = vsec(ts[i] - 0.2, ts[i] + 1.2) < 0.2, hi = quiet ? Math.max(ts[i] + 4, Math.min(ts[i] + 12, i + 1 < N ? ts[i + 1] - 1 : ts[i] + 12)) : ts[i] + 4;   // (11/22 You Needed Me 첫 줄이 전주 11.5초에 찍혀 있고 노래는 17.4초부터) 줄 시각이 조용한 곳이면 다음 줄 앞까지 더 멀리 찾고, 조용한 원래 시각은 큰 감점
    const c = starts.filter((s) => s >= ts[i] - 6 && s <= hi).map((s) => ({ t: s, u: Math.min(Math.abs(s - ts[i]), 6) * (quiet && s > ts[i] ? 0.25 : 0.6) })); c.push({ t: ts[i], u: quiet ? 6 : 2.5 }); return c; });
  let prev = cand[0].map((c) => ({ c, cost: c.u, from: -1 })), back = [prev];
  for (let i = 1; i < N; i++) { const cur = cand[i].map((c) => { let best = null; prev.forEach((p, pi) => { if (c.t < p.c.t + 0.6) return; const exp = sy[i - 1] / rate, dv = vsec(p.c.t, c.t), r = Math.abs(Math.log((dv + 0.3) / (exp + 0.3))), cost = p.cost + 1.2 * r + c.u; if (!best || cost < best.cost) best = { c, cost, from: pi }; }); return best; }).map((x, k) => x || { c: cand[i][k], cost: 1e9, from: 0 });
    back.push(cur); prev = cur; }
  let k = 0; prev.forEach((x, j) => { if (x.cost < prev[k].cost) k = j; });
  const out = new Array(N); for (let i = N - 1; i >= 0; i--) { out[i] = back[i][k].c.t; k = Math.max(0, back[i][k].from); }
  return out;
}
function songWordTimes(t, nxt, words, V) {   // 낱말마다 시작 시각 목록 · 믿을 수 없으면 null(옛 방식)
  const n = V.length, st = songLineStart(t, V); if (!n || words.length < 2 || st == null) return null;
  const nx = songLineStart(nxt, V), sy = words.map(songSyll), W = sy.reduce((p, q) => p + q, 0), lim = Math.min(n, Math.round(Math.min(nxt - 0.1, nx != null && nx > st + 0.8 ? nx - 0.1 : 1e9, st + W * 0.45 + 2) / 0.1)), fr = []; let gap = 0;   // (11/20 사용자 '가사 위치') 이 줄은 다음 줄이 '실제로 노래 시작하는 곳' 앞까지(받아쓰기 시각은 1초 넘게 늦을 수 있음)
  for (let i = Math.round(st / 0.1); i < lim; i++) { if (V[i]) { fr.push(i); gap = 0; } else if (++gap > 20 && fr.length) break; }   // 2초 넘게 조용하면 줄이 끝난 것 (줄 가운데 숨 쉬는 1~1.5초 쉼은 같은 줄) — 줄의 끝은 아래에서 다음 줄의 실제 노래 시작으로 자름
  if (fr.length < 6) return null;
  // (11/19 사용자 '줄 끝 낱말이 다음 칸으로') 줄 마지막 낱말은 길게 끌어 부르는 일이 많아 두 배 길이로 치고(그래야 시작이 일찍 잡힘), 낱말 시작은 근처(±0.2초)에서 소리가 가장 약해지는 자리(음절 사이)로 붙임
  const ww = sy.map((x, j) => (j === sy.length - 1 && sy.length >= 3 ? x * 2 : x)), WW = ww.reduce((p, q) => p + q, 0), am = V.amp; let acc = 0, prev = -1;
  return words.map((_, j) => { let f = fr[Math.min(fr.length - 1, Math.floor(fr.length * acc / WW))]; acc += ww[j];
    if (am && j > 0) { let b = f, bv = am[f]; for (let i = f - 2; i <= f + 2; i++) if (i > prev && i >= fr[0] && i < n && am[i] < bv) { bv = am[i]; b = i; } f = b; }
    if (f <= prev) f = prev + 1; prev = f; return f * 0.1; });
}
// (11/20 사용자 '가사의 칸 배치가 여전히 맘에 안 들어 — 줄마다 칸이 오락가락') 가사 줄이 시작하는 박이 줄마다 0~4박씩 흔들려(받아쓰기 오차) 같은 노랫말도 칸이 달라 보임.
// → 곡 전체에서 줄 시작이 가장 자주 놓이는 박 자리(주로 마디 첫 박)를 찾아, 그 자리에서 1.75박 안쪽으로 벗어난 줄만 그 자리로 맞춤. 줄 안 낱말의 상대 간격은 그대로.
// 줄 시작이 고르게 흩어진 곡(집중도 0.45 미만)은 건드리지 않음.
function songLineSnap(ev, B, dn, MT = 4) {
  if (!ev.length || B.length < dn + 8) return ev;
  const bi = (t) => { let lo = 0, hi = B.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (B[mid] <= t) lo = mid; else hi = mid - 1; } const k = Math.min(lo, B.length - 2), len = B[k + 1] - B[k] || 0.5; return k + (t - B[k]) / len; };
  const lines = new Map(); ev.forEach((e) => { const g = lines.get(e.i); if (!g || e.t < g.t) lines.set(e.i, { t: e.t }); });
  const pos = []; lines.forEach((g, i) => { const x = bi(g.t) - dn; g.x = x; pos.push(((x % MT) + MT) % MT); });
  if (pos.length < 4) return ev;
  let cs = 0, sn = 0; pos.forEach((q) => { cs += Math.cos(q * 2 * Math.PI / MT); sn += Math.sin(q * 2 * Math.PI / MT); });
  const R = Math.hypot(cs, sn) / pos.length; if (R < 0.45) return ev;
  let phi = Math.atan2(sn, cs) * MT / (2 * Math.PI); if (phi < 0) phi += MT; if (phi > MT - 0.75 || phi < 0.75) phi = 0;   // 마디 첫 박 근처로 몰리면 첫 박으로 정리
  const sh = new Map(); lines.forEach((g, i) => { const m = Math.round((g.x - phi) / MT), d = m * MT + phi - g.x; if (Math.abs(d) <= 1.75 && Math.abs(d) > 0.01) { const k = Math.max(0, Math.min(B.length - 2, Math.floor(bi(g.t)))); sh.set(i, d * (B[k + 1] - B[k])); } });
  return ev.map((e) => (sh.has(e.i) ? Object.assign({}, e, { t: e.t + sh.get(e.i) }) : e));
}
function songTapFlash(play) {   // (11/20) 화면 가운데 반투명 원 + ▶(재생)/❚❚(일시정지) — 0.7초 동안 커지며 사라짐 · 터치를 가로막지 않음
  try {
    document.querySelectorAll(".sgTapFlash").forEach((x) => x.remove());
    const el = document.createElement("div"); el.className = "sgTapFlash"; el.setAttribute("aria-hidden", "true");
    el.style.cssText = "position:fixed;left:50%;top:50%;width:96px;height:96px;margin:-48px 0 0 -48px;border-radius:50%;background:rgba(0,0,0,.45);color:#fff;display:flex;align-items:center;justify-content:center;font-size:44px;line-height:1;pointer-events:none;z-index:2147483000";
    el.textContent = play ? "▶︎" : "❚❚"; if (play) el.style.paddingLeft = "8px";
    document.body.appendChild(el);
    const a = el.animate ? el.animate([{ opacity: 0.95, transform: "scale(.85)" }, { opacity: 0.95, transform: "scale(1)", offset: 0.25 }, { opacity: 0, transform: "scale(1.25)" }], { duration: 700, easing: "ease-out" }) : null;
    if (a) a.onfinish = () => el.remove(); else setTimeout(() => el.remove(), 700);
  } catch {}
}
function songFlash(c) { if (!c || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) return; c.classList.remove("flash"); void c.offsetWidth; c.classList.add("flash"); setTimeout(() => c.classList.remove("flash"), 450); }   // (11/22) 재생 시작 마디 번쩍
function songLyUnits(text) {   // (11/22 사용자 '가사 마디 경계 좌우 이동' · 에이 검토) 이동 단위: 한글·한자 1글자 · 가나는 요음·장음까지 1덩어리 · 라틴 문자 낱말 통째(l'amour·하이픈 포함) · 문장부호는 옆 글자에 붙임
  const s = String(text || ""), out = []; let pre = "";
  const re = /(\s+)|([\p{Script=Latin}\p{N}'’\-]+)|([\p{Script=Hiragana}\p{Script=Katakana}ー][ぁぃぅぇぉゃゅょゎっァィゥェォャュョヮッー゙゚]*)|([\p{L}\p{M}])|(\S)/gu; let m;
  while ((m = re.exec(s))) {
    if (m[1]) { if (out.length) out[out.length - 1].sp = true; continue; }
    if (m[5]) { if (!/[(\[{"“‘¿¡「『]/.test(m[5]) && out.length && !out[out.length - 1].sp) out[out.length - 1].u += m[5]; else pre += m[5]; continue; }
    out.push({ u: pre + (m[2] || m[3] || m[4]), sp: false }); pre = "";
  }
  if (pre) { if (out.length) out[out.length - 1].u += pre; else out.push({ u: pre, sp: false }); }
  return out;
}
function songLyJoin(us) { return us.map((x, k) => x.u + (k + 1 < us.length && x.sp ? " " : "")).join(""); }
function songLyShift(A, jA, B, dir) {   // 이웃 두 마디(A 왼쪽, B 오른쪽, jA = A 끝 낱말이 B로 이어짐) · 'R' = A 끝 단위 → B 앞 · 'L' = B 첫 단위 → A 끝 → {A, jA, B} 또는 null
  const a = songLyUnits(A), b = songLyUnits(B);
  if (dir === "R") { if (!a.length) return null; const u = a.pop(), nj = a.length ? !a[a.length - 1].sp : false; if (a.length) a[a.length - 1].sp = false; u.sp = b.length ? !jA : false; return { A: songLyJoin(a), jA: nj, B: songLyJoin([u].concat(b)) }; }
  if (!b.length) return null; const u = b.shift(), nj = b.length ? !u.sp : false; if (a.length) a[a.length - 1].sp = !jA; u.sp = false; a.push(u); return { A: songLyJoin(a), jA: nj, B: songLyJoin(b) };
}
// (11/23 사용자 'E7은 6마디 첫박부터인데 박자 중간에 들어감 · 참고했다는 악보와 다름') 인터넷 글 악보에서 코드가 얹힌 가사 낱말의 시각(wa=[[초, 코드]], 서버가 기록)으로 소리 코드의 바뀐 때·종류를 바로잡음
// 소리 엔진 둘이 같은 곳에서 2박 늦게 틀리는 일이 있어(Without You: E7이 6·31마디 1박이 아니라 3박에 잡힘) 독립된 근거로 씀 · 노래 낱말은 코드보다 먼저 시작하는 일이 흔해서 '낱말 뒤 첫 마디 첫 박'으로 옮김
function songWebRetime(ch, wa, an) {
  const B = (an && an.beats) || [], dn = (an && an.down) || 0;
  if (!Array.isArray(ch) || !ch.length || !Array.isArray(wa) || wa.length < 6 || B.length < dn + 8) return { ch, moved: 0, renamed: 0 };
  const nb = Math.min(8, B.length - 1 - dn), bd = (B[dn + nb] - B[dn]) / nb, DT = songBarStarts(an).map((x) => B[x]).filter((x) => x != null);
  const R = (n) => { const m = /^([A-G][#b]?)/.exec(String(n || "")); return m ? m[1] : ""; }, fam = (n) => { const q = (/^[A-G][#b]?([^/]*)/.exec(String(n || "")) || [0, ""])[1]; return /^(dim|°|m7b5|ø)/.test(q) ? "d" : (/^m/.test(q) && !/^maj/.test(q)) || /^min/.test(q) ? "m" : "M"; };
  const out = ch.map((c) => [c[0], c[1]]).sort((x, y) => x[0] - y[0]); let moved = 0, renamed = 0, seen = 0, hit = 0; const plan = [];
  for (const a of wa) { const ta = +a[0], nm = String(a[1] || ""), r = R(nm); if (!Number.isFinite(ta) || !r) continue; seen++;
    let k = -1, bs = 1e9; out.forEach((e, i) => { if (R(e[1]) === r && e[0] >= ta - 0.5 * bd && e[0] <= ta + 3.6 * bd) { const dd = Math.abs(e[0] - ta); if (dd < bs) { bs = dd; k = i; } } });
    if (k < 0) continue; hit++; plan.push([k, ta, nm]); }
  if (!seen || hit / seen < 0.5) return { ch, moved: 0, renamed: 0 };   // 악보와 소리가 대체로 안 맞는 곡이면 건드리지 않음
  const drop = new Set(); const tgt = new Map();
  for (const [k, ta, nm] of plan) { const e = out[k];
    if (fam(nm) !== fam(e[1])) { e[1] = nm; renamed++; }
    if (e[0] - ta > 1.4 * bd) { const T = DT.find((x) => x >= ta - 0.6 * bd); if (T != null && T < e[0] - 0.5 * bd) { tgt.set(k, T); } } }
  for (const [k, T] of tgt) { const e0 = out[k][0]; out.forEach((e, i) => { if (i !== k && e[0] >= T - 0.05 && e[0] < e0 && !tgt.has(i)) drop.add(i); }); out[k][0] = T; moved++; }
  const res = out.filter((_, i) => !drop.has(i)).sort((x, y) => x[0] - y[0]);
  return { ch: res, moved, renamed, dropped: drop.size };
}
function songWebApply(an, o) { try { if (!an || an._wr) return an; an._wr = 1; const wa = o && o.web_chart && o.web_chart.anchors; if (!Array.isArray(wa) || !Array.isArray(an.chords)) return an; const r = songWebRetime(an.chords, wa, an); if (r.moved || r.renamed || r.dropped) { an._wrs = [r.moved, r.renamed, r.dropped || 0]; an.chords = r.ch; } } catch {} return an; }
// (11/28 사용자 '박자는 4/4·3/4·6/8뿐') 한 마디 박 수: 서버 analysis.meter(3 = 3/4, 2 = 6/8을 점4분음표 박으로 잡은 곡, 6 = 6/8을 8분음표 박으로) · 없으면 4
function songMeter(an) { const m = an && +an.meter; return m === 2 || m === 3 || m === 6 ? m : 4; }
function songSig(an) { const m = songMeter(an); return m === 3 ? "3/4" : m === 2 || m === 6 ? "6/8" : "4/4"; }
function songBarStarts(an) {   // 마디마다 시작 박 번호 — 보통은 첫 박부터 4박씩 · (11/22) 2박 마디가 끼인 곡은 an._bars
  const B = (an && an.beats) || [], dn = (an && an.down) || 0;
  const M = songMeter(an), out = an && Array.isArray(an._bars) && an._bars.length ? an._bars.slice() : []; if (!out.length) for (let s = dn; s < B.length; s += M) out.push(s);
  if (out.length >= 2 && B.length - out[out.length - 1] <= Math.max(1, Math.floor(M / 2))) out.pop();   // (11/28 편지 끝) 곡 끝에서 느려져 박을 더 촘촘히 잡아 남은 1~2박 마디는 앞 마디에 합침(6박 이상이면 '느려짐' 4박 마디)
  return out;
}
function songBarOfBeat(an, x) { const S = songBarStarts(an); let lo = 0, hi = S.length - 1; if (!S.length || x < S[0]) return 0; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (S[mid] <= x) lo = mid; else hi = mid - 1; } return lo; }
function songChordBars(an) {   // (11/22 사용자 You Needed Me '인트로 리타르단도 때문인지 4·5마디부터 꼬인 듯') 코드는 보통 마디 첫 박에서 바뀜
  // → 코드 바뀌는 박이 계속 마디 3박 자리에 오는 구간이 이어지면 그 앞에 2박 마디를 끼워 첫 박을 다시 맞춤(동적 계획: 첫 박 +1 · 3박 +0.35 · 2·4박 −0.3 · 끼우기 −2).
  // 박 자체가 불확실한 곡(grid.unsure)·코드 바뀜이 적은 곡은 손대지 않음. 11곡 실측: You Needed Me만 해당(1·2절 앞에 2박, 후렴 앞에서 되돌림). 고칠 게 없으면 null.
  const B = (an && an.beats) || [], dn = (an && an.down) || 0, CH = ((an && an.chords) || []).slice().sort((a, b) => a[0] - b[0]);
  if (B.length < dn + 16 || (an.grid && an.grid.unsure) || songMeter(an) !== 4) return null;   // (11/28) 4/4 곡만(3/4·6/8은 아직 실측 자료 없음)
  const xs = []; let prev = null;
  CH.forEach(([t, nm]) => { const r = String(nm || "").split("/")[0]; if (!r || r === "N" || r === prev) return; prev = r; let lo = 0, hi = B.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (B[mid] < t - 0.12) lo = mid + 1; else hi = mid; } if (lo < B.length && Math.abs(B[lo] - t) < 0.3 && lo >= dn) xs.push(lo); });
  if (xs.length < 16) return null;
  // (11/22 사용자 '리타르단도도 잘 인식하고 마디 안 꼬이게') 첫 박 자리 0~3박 4가지 상태: 2박 밀림 벌점 2, 1·3박 밀림(늘임표·박 하나 빠짐 등) 벌점 3 → 짧은 마디(1~3박)를 끼움
  const sc = (k, o) => { const q = (((k - dn - o) % 4) + 4) % 4; return q === 0 ? 1 : q === 2 ? 0.35 : -0.3; };
  // (11/28 사용자 '편지 77마디부터 느려지고 78마디가 사라져야, 79마디부터 후주') 늘임표·멈춤(서버 analysis.holds: 약한 박이 3개 넘게 이어진 뒤 다시 들어온 박) 바로 뒤에서는
  //   박 추적이 멈춘 동안에도 박을 찍어 첫 박이 밀리는 게 흔함 → 그 자리의 위치 바꿈 벌점을 0.5로 낮추고, 바꾼 첫 박은 다시 들어온 박에 맞춰 앞 마디를 늘림(6박 이상이면 '느려짐' 4박 마디)
  const HO = Array.isArray(an.holds) ? an.holds.filter((h) => Number.isInteger(h) && h > dn) : [], hoAt = (i) => i > 0 ? HO.find((h) => h > xs[i - 1] && h <= xs[i]) : undefined;
  let C = [0, -1, -1.5, -1]; const back = [];
  xs.forEach((k, i) => { const nc = [0, 0, 0, 0], bk = [0, 0, 0, 0], ho = hoAt(i); for (let st = 0; st < 4; st++) { let best = C[st], from = st; if (i > 0) for (let t = 0; t < 4; t++) { if (t === st) continue; const pen = ho != null && (((ho - dn - st) % 4) + 4) % 4 === 0 ? 0.5 : ((st - t + 4) % 4 === 2 ? 2 : 3); const v = C[t] - pen; if (v > best) { best = v; from = t; } } nc[st] = best + sc(k, st); bk[st] = from; } C = nc; back.push(bk); });
  const stt = new Array(xs.length); let e = 0; for (let st = 1; st < 4; st++) if (C[st] > C[e]) e = st; stt[xs.length - 1] = e; for (let i = xs.length - 1; i > 0; i--) stt[i - 1] = back[i][stt[i]];
  const chg = []; let pv = 0; xs.forEach((k, i) => { if (stt[i] !== pv) { const ho = hoAt(i), okH = ho != null && (((ho - dn - stt[i]) % 4) + 4) % 4 === 0; chg.push(okH ? [ho, (stt[i] - pv + 4) % 4, 1] : [k, (stt[i] - pv + 4) % 4]); } pv = stt[i]; });
  if (!chg.length) return null;
  const out = []; let s = dn, ci = 0, ins = 0;
  while (s < B.length) { while (ci < chg.length && chg[ci][0] < s) ci++;
    if (ci < chg.length && chg[ci][2] && chg[ci][0] < s + 4 && out.length) { s = chg[ci][0]; ins++; ci++; continue; }   // 멈춤 뒤: 앞 마디를 다시 들어온 박까지 늘임
    if (ci < chg.length && chg[ci][0] < s + 4 && chg[ci][0] - s >= chg[ci][1] - 1) { out.push(s); s += chg[ci][1]; ins++; ci++; continue; } out.push(s); s += 4; }
  return ins ? out : null;
}
function songMeasures(an, n, lyrics, voc, lw) {   // lw: (11/20) 서버 강제 정렬이 준 줄마다 낱말 시작 시각(song.json lyrics_words) — 있으면 추측 대신 그대로 씀
  const B = (an && an.beats) || [], dn = (an && an.down) || 0, ch = ((an && an.chords) || []).slice().sort((a, b) => a[0] - b[0]), ly = (lyrics || []).map((x, i) => [x[0], x[1], Array.isArray(lw) ? lw[i] : null]).sort((a, b) => a[0] - b[0]), V = voc ? songVoiced(voc) : null;
  const MT = songMeter(an); if (B.length < dn + MT) return [];
  // (11/19 사용자 '가사가 한 칸에 몰려 있다') 긴 가사 줄(3낱말 이상)은 다음 줄이 시작되기 전까지의 시간에 낱말 길이 비율로 펼쳐서 마디마다 나눠 놓음(한 마디에 몰아 넣지 않음). 짧은 줄은 그대로.
  let ev = []; const SS = V ? songLineStarts(ly, V) : null; ly.forEach((L0_, i) => { const L = SS ? [SS[i], L0_[1]] : L0_, tx = String(L[1]), w = tx.trim().split(/\s+/).filter(Boolean), nxt = i + 1 < ly.length ? (SS ? SS[i + 1] : ly[i + 1][0]) : L[0] + 6, gap = Math.max(0.5, nxt - L[0]), L0 = L[0] + (SS ? 0 : SG_LY_DELAY);   // (11/19 사용자 '가사가 앞칸에') 가사 시간표는 실제 노래보다 조금 먼저 찍혀 있어 뒤로 살짝 미룸
    const fw = L0_[2];   // 강제 정렬 낱말 시각: 낱말 수가 같고 첫 낱말이 줄 시각과 같을 때만(가사가 나중에 바뀌었으면 안 씀)
    if (Array.isArray(fw) && fw.length === w.length && Math.abs(fw[0] - L0_[0]) < 0.05 && fw.every((x, j) => typeof x === "number" && (j === 0 || x >= fw[j - 1]))) { w.forEach((x, j) => { const syl = [...x], n = syl.length; if (!/^[\uac00-\ud7a3]/.test(x) || n < 2) { ev.push({ t: fw[j], x, i, fa: 1 }); return; } const dd = (j + 1 < fw.length ? fw[j + 1] : fw[j] + 0.4 * n) - fw[j], step = Math.min(dd * 0.8 / n, 0.4); syl.forEach((c, q) => ev.push({ t: fw[j] + q * step, x: c, i, fa: 1, cont: q > 0 })); }); return; }   // (11/21 사용자 '시가 될 이야기' 직접 수정: 한국어는 마디에 걸친 낱말을 음절에서 나눔 — 많|은·무|거웠나요) 한글 낱말은 음절마다 시각을 나눠 놓음(낱말 길이의 80%를 고르게, 음절당 최대 0.4초)
    const tw = V && w.length >= 2 ? songWordTimes(L[0], nxt, w, V) : null;
    if (tw) { w.forEach((x, j) => ev.push({ t: tw[j], x, i })); return; }   // 보컬 소리로 맞춘 낱말 시각
    const st = V && w.length < 2 ? songLineStart(L[0], V) : null;
    if (w.length < 3) { ev.push({ t: st != null ? st : L0, x: tx, i }); return; }
    const wt = w.map((x) => Math.max(2, x.length)), W = wt.reduce((p, q) => p + q, 0), span = Math.min(gap * 0.92, W * 0.17); let acc = 0;
    w.forEach((x, j) => { ev.push({ t: L0 + span * acc / W, x, i }); acc += wt[j]; }); });
  ev = songLineSnap(ev.filter((e) => !e.fa), B, dn, MT).concat(ev.filter((e) => e.fa)); ev.sort((x, y) => x.t - y.t);   // (11/21) 강제 정렬 낱말 시각은 줄 시작 정리(최대 1.75박 이동)를 하지 않음 — Stumblin' In 대조: shown·things가 한 마디 밀리던 원인
  const out = []; let ci = -1, li = 0;
  const BS = songBarStarts(an);
  for (let k = 0; k < BS.length; k++) { const s = BS[k], se = k + 1 < BS.length ? BS[k + 1] : Math.max(s + MT, B.length);
    const last = B[B.length - 1] + (B[B.length - 1] - B[B.length - 2]), t0 = B[s], t1 = se < B.length ? B[se] : last, m = { no: k + 1, t0, t1, chords: [], lyrics: [], beats: Math.min(se - s, B.length - s) };
    let prev = null;
    for (let b = 0; b < m.beats; b++) {
      while (ci + 1 < ch.length && ch[ci + 1][0] <= B[s + b] + 0.01) ci++;
      const nm = ci >= 0 ? songChordName(ch[ci][1], n) : null;
      if (nm && (b === 0 || nm !== prev)) m.chords.push({ b, name: nm, len: 0 }); prev = nm || prev;
    }
    if (m.beats >= Math.ceil(1.5 * MT)) { const f = m.beats / MT, cs = []; m.chords.forEach((c) => { const b = Math.min(MT - 1, Math.floor(c.b / f)); if (cs.length && cs[cs.length - 1].b === b) cs[cs.length - 1] = { ...c, b }; else cs.push({ ...c, b }); }); m.chords = cs; m.beats = MT; m.rit = true; }   // (11/27 사용자 '편지 77마디부터 느려지고 78마디가 사라져야') 느려진 곳에서 박을 촘촘히 잡아 두 마디가 된 것을 합친 마디: 박 2개 = 1박
    m.chords.forEach((c, i) => { c.len = (i + 1 < m.chords.length ? m.chords[i + 1].b : m.beats) - c.b; });
    songChordTidy(m);
    let lastI = -1;   // 같은 줄에서 이어진 낱말은 한 덩어리로
    const lead = se < B.length ? Math.min(0.4, 0.35 * (t1 - t0) / m.beats) : 0, firstOf = (q) => q === 0 || ev[q - 1].i !== ev[q].i;   // (11/20 사용자 '가사가 한 마디씩 앞서') 줄의 첫 낱말이 다음 마디 첫 박 0.35박 안쪽 앞에서 시작하면 노래가 첫 박에 걸어 들어가는 것 → 다음 마디에서 시작(줄 중간 낱말은 11/19 규칙 그대로 앞 마디)
    const tol = se < B.length ? 0.15 * (t1 - t0) / m.beats : 0;   // (11/21 사용자 Stumblin' In 직접 수정과 대조) 다음 마디 첫 박 0.15박 안쪽 앞은 강제 정렬 오차 → 다음 마디 · 그보다 앞서 시작한 낱말은 마디에 걸쳐도 앞 마디(사용자 규칙)
    while (li < ev.length && ev[li].t < t1 - Math.max(firstOf(li) ? lead : 0, tol)) { const e = ev[li], raw = (e.t - t0) / (t1 - t0) * m.beats, pos = Math.max(0, Math.min(m.beats - 0.1, raw)), l = m.lyrics[m.lyrics.length - 1];
      // (11/19 사용자 '앞마디·뒷마디 사이에 걸친 낱말은 앞마디') 한 규칙: 낱말은 소리가 시작하는 마디에 둠 — 시작이 마디 끝 박 근처여도 뒤 마디로 밀지 않음
      if (l && lastI === e.i) l.text += (e.cont ? "" : " ") + e.x; else m.lyrics.push({ b: pos, text: e.x, nf: !e.fa }); lastI = e.i; li++; }
    m.lj = !!(li < ev.length && ev[li].cont && lastI === ev[li].i);   // 이 마디 끝 낱말이 다음 마디로 이어짐(한글 음절 나눔)
    out.push(m);
  }
  { const endT = an && an._sndEnd, L = out[out.length - 1]; if (an) an._hold = null;   // (11/27 사용자 '편지 마지막 13초가 악보에 없음') 마지막 박 뒤에도 소리가 1.5박 넘게 남으면 그 구간을 '늘임' 마디 하나로
    if (endT && L && endT - L.t1 > 1.5 * (L.t1 - L.t0) / Math.max(1, L.beats)) { let nm = null; for (const c of ch) { if (c[0] <= L.t1 + 0.3) nm = c[1]; else break; }
      const m = { no: out.length + 1, t0: L.t1, t1: endT, chords: nm ? [{ b: 0, name: songChordName(nm, n), len: MT }] : [], lyrics: [], beats: MT, hold: true }; let txt = "";
      while (li < ev.length) { if (ev[li].t >= L.t1 - 0.05) txt += (txt && !ev[li].cont ? " " : "") + ev[li].x; li++; } if (txt) m.lyrics.push({ b: 0, text: txt, nf: true });
      out.push(m); if (an) an._hold = { k: out.length - 1, t0: m.t0, t1: m.t1 }; } }
  for (let k = 0; k + 1 < out.length; k++) { const a = out[k].chords, nx = out[k + 1].chords[0];   // 마디 끝 박(4박)에 걸친 코드가 다음 마디 첫 코드와 같으면 다음 마디의 코드(코드 바뀌는 시각이 박보다 살짝 앞서 찍힌 것) → 뺌
    if (a.length > 1 && nx && nx.b === 0 && a[a.length - 1].b >= out[k].beats - 1 && a[a.length - 1].name === nx.name) { a.pop(); a.forEach((c, i) => { c.len = (i + 1 < a.length ? a[i + 1].b : out[k].beats) - c.b; }); } }
  return out;
}
function songSoundEnd(wave, dur) {   // 파형(0.1초마다 글자 하나: '0'=조용)에서 반주·보컬 소리가 마지막으로 나는 시각
  if (!wave || !(wave.s > 0) || typeof wave.mr !== "string") return null; const v = typeof wave.voc === "string" ? wave.voc : "";
  for (let i = Math.max(wave.mr.length, v.length) - 1; i >= 0; i--) { const a = (wave.mr.charCodeAt(i) || 48) - 48, b = (v.charCodeAt(i) || 48) - 48; if (Math.max(a, b) >= 3) { const t = (i + 1) * wave.s; return dur > 0 ? Math.min(dur, t) : t; } }
  return null;
}
function songChordTidy(m) {   // (11/19 사용자 '코드가 애매하게 걸쳐서') 같은 뿌리음(Am→Am7)이 1박 간격으로 붙어 글자가 겹치면 하나로 합침(뒤 코드 이름)
  const c = m.chords; for (let i = 0; i + 1 < c.length;) { if (c[i].len < 2 && c[i + 1].b - c[i].b < 2 && (/^[A-G][#b]?/.exec(c[i].name) || [0])[0] === (/^[A-G][#b]?/.exec(c[i + 1].name) || [1])[0]) { c[i + 1].b = c[i].b; c[i + 1].len += c[i].len; c.splice(i, 1); } else i++; }
}
function songBeatPos(an, t) {   // 재생 시각 → {m: 마디 번호(0부터), b: 마디 안 박(0~4 소수)}
  const B = (an && an.beats) || [], dn = (an && an.down) || 0; if (B.length < 2) return { m: 0, b: 0 };
  let lo = 0, hi = B.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (B[mid] <= t) lo = mid; else hi = mid - 1; }
  const nx = B[Math.min(lo + 1, B.length - 1)], fr = nx > B[lo] ? Math.max(0, Math.min(1, (t - B[lo]) / (nx - B[lo]))) : 0, idx = lo + fr - dn;
  if (idx < 0) return { m: 0, b: 0 };
  if (an && an._hold && t >= an._hold.t0) return { m: an._hold.k, b: Math.min(songMeter(an) - 0.01, songMeter(an) * (t - an._hold.t0) / Math.max(0.1, an._hold.t1 - an._hold.t0)) };   // (11/27) 곡 끝 늘임 마디
  { const S = songBarStarts(an), k = songBarOfBeat(an, idx + dn), sp = (k + 1 < S.length ? S[k + 1] : Math.max(S[k] + songMeter(an), B.length)) - S[k], b = Math.max(0, idx + dn - S[k]); return { m: k, b: sp >= Math.ceil(1.5 * songMeter(an)) ? b * songMeter(an) / sp : b }; }   // (11/22) 2박 마디가 낀 곡 · (11/27) 느려져 합친 마디(박 6개 이상)는 4박으로 줄여 셈 · (11/28) 끝의 1~2박을 합친 마지막 마디
}
// (11/14 사용자 시안 D) 프롬프터 직접 수정: 코드는 글자로 입력('D' · 'Bm Em' = 1·3박 · 'G A@2' = 박 지정) · 수정은 원곡 키 기준으로 저장해서 키를 바꿔도 따라감
const SG_PER = 20;   // 한 쪽 5줄 × 4마디
// (11/21 사용자 '도저히 답이 안 나오는 칸은 눈에 띄게 — 빨간 테두리·확인 필요' · 다른 AI 검토) 확인 필요 칸 고르기
//   코드: 그 마디 박들의 뿌리음 확신(서버 analysis.beat_conf) 최솟값 < 0.7 · 가사: 강제 정렬 시각이 없는 줄의 가사(곡의 절반 이상이 정렬됐을 때만)
//   선생님이 고친 마디는 표시 안 함 · 표시할 칸이 25%를 넘으면 가장 의심되는 10칸만(경고 피로 방지 — 화면 위 안내로 알림)
const SG_CK_CONF = 0.7, SG_CK_MAX = 0.25, SG_CK_TOP = 10;
function songCheckBars(M, an) {
  const B = (an && an.beats) || [], dn = (an && an.down) || 0, bc = (an && an.beat_conf) || [], out = new Map();
  const lyN = M.reduce((p, m) => p + m.lyrics.length, 0), lyF = M.reduce((p, m) => p + m.lyrics.filter((l) => !l.nf).length, 0), faOk = lyN > 0 && lyF / lyN >= 0.5;
  const BS = songBarStarts(an); M.forEach((m, i) => { if (m.edited) return; const s0 = BS[i] != null ? BS[i] : dn + songMeter(an) * i, why = []; let sc = 0;
    if (bc.length) { const cs = bc.slice(s0, s0 + Math.max(1, m.beats || 4)).filter((x) => typeof x === "number"); if (cs.length) { const mn = Math.min(...cs); if (mn < SG_CK_CONF) { why.push("코드"); sc += SG_CK_CONF - mn + 0.3; } } }
    if (faOk && m.lyrics.some((l) => l.nf)) { why.push("가사 위치"); sc += 0.2; }
    if (why.length) out.set(i, { why, sc }); });
  const total = M.length || 1; let capped = false;
  if (out.size > SG_CK_MAX * total) { capped = out.size; const keep = [...out.entries()].sort((a, b) => b[1].sc - a[1].sc).slice(0, SG_CK_TOP).map((x) => x[0]); [...out.keys()].forEach((k) => { if (!keep.includes(k)) out.delete(k); }); }
  out.capped = capped; return out;
}
function songBeatMarks(m) {   // (11/21 사용자·다른 AI 검토) 박 표시: 코드 1개(1박) · 2개(1·3박)는 표시 없음 · 그 밖엔 첫 코드 뒤 코드들의 박 번호(②③④)
  const bs = (m.chords || []).map((c) => Math.round(c.b) + 1), n = bs.length;
  if (n <= 1 || (n === 2 && bs[0] === 1 && bs[1] === 3)) return [];
  return bs.slice(1);
}
function songParseChords(txt, prev) {   // (11/21 사용자) '/D' = 앞 코드에 베이스만 · 코드 3개 = 1·3·4박(첫 코드 2박) · '.'/'-' = 그 박은 앞 코드 유지(토큰 자리 = 박) · '@박'은 그대로
  const toks = String(txt || "").trim().split(/\s+/).filter(Boolean), out = [], bad = [], hold = toks.some((t) => /^[.\-%]$/.test(t));
  let last = prev && /^[A-G]/.test(String(prev)) ? String(prev).split("/")[0] : "";
  toks.forEach((t, ti) => {
    if (/^[.\-%]$/.test(t)) return;
    let mm = /^\/([A-Ga-g][#b]?)(?:@([1-4]))?$/.exec(t), name;
    if (mm) { if (!last) { bad.push(t); return; } name = last + "/" + mm[1][0].toUpperCase() + mm[1].slice(1); }
    else { mm = /^([A-Ga-g][#b]?[A-Za-z0-9#()+\-\/]*)(?:@([1-4]))?$/.exec(t); if (!mm) { bad.push(t); return; } name = mm[1][0].toUpperCase() + mm[1].slice(1); last = name.split("/")[0]; }
    out.push([mm[2] ? +mm[2] : hold ? Math.min(4, ti + 1) : 0, name]);
  });
  const k = out.slice(0, 4), n = k.length, dflt = n === 1 ? [1] : n === 2 ? [1, 3] : n === 3 ? [1, 3, 4] : [1, 2, 3, 4];
  out.slice(4).forEach((c) => bad.push(c[1]));
  k.forEach((c, i) => { if (!c[0]) c[0] = dflt[i]; });
  const seen = new Set(), ch = k.sort((x, y) => x[0] - y[0]).filter((c) => { if (seen.has(c[0])) { bad.push(c[1] + "@" + c[0]); return false; } seen.add(c[0]); return true; }); if (ch.length) ch[0][0] = 1;   // 같은 박에 두 코드면 뒤의 것은 알 수 없는 입력으로
  return { ch, bad };
}
function songFmtChords(chords) {   // 마디의 코드 목록 → 입력 글자
  const n = chords.length, dflt = n === 1 ? [1] : n === 2 ? [1, 3] : n === 3 ? [1, 3, 4] : [1, 2, 3, 4];
  return chords.map((c, i) => c.name + (c.b + 1 === dflt[i] ? "" : "@" + (c.b + 1))).join(" ");
}
function songLyBar(inp) { const v = inp.value, a = inp.selectionStart == null ? v.length : inp.selectionStart, b = inp.selectionEnd == null ? a : inp.selectionEnd; inp.value = v.slice(0, a).replace(/\s+$/, "") + " | " + v.slice(b).replace(/^\s+/, ""); const c = a ? v.slice(0, a).replace(/\s+$/, "").length + 3 : 3; try { inp.focus(); inp.setSelectionRange(c, c); } catch {} inp.dispatchEvent(new Event("input", { bubbles: true })); inp.dispatchEvent(new Event("change", { bubbles: true })); }   // 가사 칸 커서 자리에 " | " 넣기
function songLyEditText(m) { return m.lyChunks && m.lyChunks.length > 1 ? m.lyChunks.join(" | ") : m.lyrics.map((y) => y.text).join(" "); }   // 수정 창 가사 칸: 덩어리(|)를 그대로 보여줌
function songApplyEdits(M, ED, n) {   // ED = { 마디번호(0부터): { ch: [[박(1~4), 원곡 키 코드]], ly: 글자 } }
  return M.map((m, i) => { const e = ED && ED[i]; if (!e) return m; const r = Object.assign({}, m, { edited: true });
    if (Array.isArray(e.ch) && e.ch.length) { const mb = m.beats || 4, sc = mb < 4 ? (b) => Math.min(mb - 1, Math.floor(b * mb / 4)) : (b) => b;   // (11/22 검토) 2박 마디: 1·3박 입력을 1·2박으로 줄임(칸 밖으로 안 나가게)
      const cs = e.ch.map((c) => ({ b: sc(c[0] - 1), name: songChordName(c[1], n) })).filter((c, k, a) => k + 1 >= a.length || a[k + 1].b !== c.b);
      cs.forEach((c, k) => { c.len = (k + 1 < cs.length ? cs[k + 1].b : mb) - c.b; }); r.chords = cs; }
    if (typeof e.ly === "string") { const o0 = m.lyrics[0], w0 = o0 ? String(o0.text).trim().split(/\s+/)[0] : "", fw = e.ly.trim().split(/\s+/)[0] || "", hit = m.lyrics.find((y) => String(y.text).trim().split(/\s+/)[0] === fw), b0 = typeof e.lbb === "number" ? e.lbb : (!e.lb && o0 && w0 && e.ly.trim().startsWith(w0) ? o0.b : (hit ? hit.b : 0)); const lyCk = e.ly.split("|").map((q) => q.trim()).filter(Boolean), lyFlat = lyCk.join(" "); r.lyrics = lyFlat ? [{ b: b0, text: lyFlat }] : []; if (lyCk.length > 1) r.lyChunks = lyCk; else delete r.lyChunks; }   // (11/23 사용자 'live는 첫박, if는 마지막 박') 가사 칸에 | 를 넣으면 덩어리로 나눔: 앞 덩어리는 마디 왼쪽 · 뒤 덩어리는 오른쪽 끝(공백을 아무리 늘려도 붙던 문제)   // (11/22) 첫 낱말이 그대로면 박 자리 유지 · (11/23 사용자 'know를 보냈더니 I can\'t가 왼쪽에 붙음') 앞 낱말을 보내 첫 낱말이 바뀌어도 그 낱말의 원래 박 자리를 따라감 · 선생님이 정한 박(lbb)이 있으면 그 박
    if (typeof e.lj === "boolean") r.lj = e.lj;
    return r; });
}
// (11/14 22:12 사용자) 파형 위 코드 줄: 길게 눌러 고치기 · 코드 없는 자리 추가 · 비슷한 구간은 같이 고치고 색을 다르게
function songBeatNames(M) {   // 마디 목록 → 박(4*마디+박) 하나하나의 코드 이름(없으면 null, 곡 끝 밖은 undefined)
  const out = []; M.forEach((m) => { const row = new Array(m.beats).fill(null); m.chords.forEach((c, i) => { const z = i + 1 < m.chords.length ? m.chords[i + 1].b : m.beats; for (let b = c.b; b < z && b < m.beats; b++) row[b] = c.name; }); for (let b = 0; b < 4; b++) out.push(b < m.beats ? row[b] : undefined); });
  return out;
}
function songEditRange(CN, kp) {   // 누른 박이 속한 같은 코드 덩어리 [시작, 끝) · 빈 자리면 누른 박부터 마디 끝(또는 다음 코드 전)까지
  const N = CN.length; if (!(kp >= 0 && kp < N) || CN[kp] === undefined) return null;
  const nm = CN[kp]; let a = kp, z = kp + 1;
  if (nm) { while (a > 0 && CN[a - 1] === nm) a--; while (z < N && CN[z] === nm) z++; } else { while (z < N && CN[z] === null && z % 4) z++; }
  return [a, z];
}
function songSimilarRanges(ON, a, z, skip) {   // 원래 분석 기준으로 앞뒤 4박(1마디) 문맥까지 같은 다른 자리들(같은 박 위치끼리만)
  const N = ON.length, len = z - a, at = (i) => (i >= 0 && i < N && ON[i] !== undefined ? ON[i] : null), out = [];
  if (len < 1) return out;
  for (let s = a % 4; s + len <= N; s += 4) {
    if (s < z && s + len > a) continue;
    let ok = true; for (let i = -4; i < len + 4 && ok; i++) if (at(s + i) !== at(a + i)) ok = false;
    if (ok && (!skip || !skip(s, s + len)) && out.length < 300) out.push([s, s + len]);
  }
  return out;
}
function songRenameBeats(CN, a, z, name) { const r = CN.slice(); for (let k = a; k < z; k++) if (r[k] !== undefined) r[k] = name; return r; }
function songChordsOfRow(CN, mi, beats) {   // 한 마디의 박별 이름 → [[박(1~4), 코드]]
  const ch = []; let prev = null; for (let b = 0; b < beats; b++) { const nm = CN[mi * 4 + b]; if (nm && (b === 0 || nm !== prev)) ch.push([b + 1, nm]); prev = nm; } return ch;
}
function songLaneEvents(AN, CHORDS, ED, M0) {   // 파형 위 코드 줄 목록 {t, name(원곡 키), f: 0 분석 · 1 직접 고침 · 2 자동으로 같이 고침}
  const BS = songBarStarts(AN);   // (11/22 검토) 2박 마디가 낀 곡: 4칸 기준 번호 → 실제 박
  const has = (e) => e && Array.isArray(e.ch) && e.ch.length;
  if (!ED || !Object.keys(ED).some((k) => has(ED[k]))) return CHORDS.map((c) => ({ t: c[0], name: c[1], f: 0 }));
  const B = AN.beats, dn = AN.down || 0, t0 = B[dn], ev = CHORDS.filter((c) => c[0] < t0 - 0.01).map((c) => ({ t: c[0], name: c[1], f: 0 }));
  let prev; songBeatNames(songApplyEdits(M0, ED, 0)).forEach((nm, k) => { if (nm === undefined) return;
    if (nm && nm !== prev) { const e = ED[k >> 2], bk = BS[k >> 2] != null ? BS[k >> 2] + (k & 3) : dn + k; ev.push({ t: B[Math.min(B.length - 1, bk)], name: nm, f: has(e) ? (e.auto ? 2 : 1) : 0 }); } prev = nm; });
  return ev;
}
function songSecList(total, secs) {   // 구간 이름 목록 → [{name,start,len}] · 이름이 없으면 8마디씩 '구간 N'
  let s = (secs || []).map((x) => [Math.max(0, Math.min(Math.max(0, total - 1), Math.floor(+x[0]) || 0)), String(x[1] || "").trim()]).filter((x) => x[1]).sort((a, b) => a[0] - b[0]);
  s = s.filter((x, i) => i === 0 || x[0] !== s[i - 1][0]);
  if (!s.length) { for (let i = 0, k = 1; i < total; i += 8, k++) s.push([i, "구간 " + k]); } else if (s[0][0] > 0) s.unshift([0, "인트로"]);
  return s.map((x, i) => ({ name: x[1], start: x[0], len: (i + 1 < s.length ? s[i + 1][0] : total) - x[0] }));
}
function songSecAt(L, i) { let r = 0; for (let k = 0; k < L.length; k++) if (i >= L[k].start) r = k; return r; }
// (11/14 사용자) 프롬프터를 PDF로: 마디 그림(JPEG)을 페이지마다 넣은 PDF를 직접 조립(라이브러리 없음) · 파일명 '제목_가수_Key.pdf'
function songPdf(pages, pw, ph) {
  const enc = new TextEncoder(), parts = [], off = []; let len = 0;
  const put = (x) => { const b = typeof x === "string" ? enc.encode(x) : x; parts.push(b); len += b.length; };
  const obj = (n, body, stream) => { off[n] = len; put(`${n} 0 obj\n${body}\n`); if (stream) { put("stream\n"); put(stream); put("\nendstream\n"); } put("endobj\n"); };
  put("%PDF-1.4\n%âãÏÓ\n");
  obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
  obj(2, `<< /Type /Pages /Kids [${pages.map((_, i) => `${3 + 3 * i} 0 R`).join(" ")}] /Count ${pages.length} >>`);
  pages.forEach((p, i) => { const n = 3 + 3 * i, c = `q ${pw} 0 0 ${ph} 0 0 cm /Im0 Do Q`;
    obj(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 ${n + 2} 0 R >> >> /Contents ${n + 1} 0 R >>`);
    obj(n + 1, `<< /Length ${c.length} >>`, c);
    obj(n + 2, `<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpg.length} >>`, p.jpg); });
  const N = 3 + 3 * pages.length, xr = len;
  put(`xref\n0 ${N}\n0000000000 65535 f \n` + off.slice(1, N).map((o) => String(o).padStart(10, "0") + " 00000 n \n").join(""));
  put(`trailer\n<< /Size ${N} /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF\n`);
  return new Blob(parts, { type: "application/pdf" });
}
function songPdfName(title, artist, key) { return [title, artist, key].map((x) => String(x || "").replace(/[\\/:*?"<>|]/g, "_").trim()).filter(Boolean).join("_").slice(0, 120) + ".pdf"; }
// 프롬프터 한 쪽(마디 20칸 = 5줄)을 2560×1600 그림으로 · 검정 바탕·노란 코드·흰 가사 · 재생·타임라인·볼륨 같은 조작 부품은 넣지 않음(악보만)
function songPdfPage(M, from, meta) {
  const W = 2560, H = 1600, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d"), F = '"Noto Sans KR","Malgun Gothic","Apple SD Gothic Neo",sans-serif';
  g.fillStyle = "#000"; g.fillRect(0, 0, W, H); g.textBaseline = "alphabetic";
  g.fillStyle = "#fff"; g.font = `900 64px ${F}`; g.fillText(meta.title || "곡", 60, 96); g.fillStyle = "#b8b8b8"; g.font = `500 36px ${F}`; g.fillText(meta.sub || "", 60, 150);
  g.textAlign = "right"; g.fillText(`${meta.page} / ${meta.pages}쪽`, W - 60, 96); g.textAlign = "left";
  const gx = 60, gy = 190, gap = 16, cw = (W - 120) / 4, rh = (H - gy - 40 - 4 * gap) / 5;
  for (let i = 0; i < SG_PER; i++) { const m = M[from + i]; if (!m) continue; const x = gx + (i % 4) * cw, y = gy + Math.floor(i / 4) * (rh + gap), nb = Math.max(1, m.beats || 4), bw = cw / nb;   // (11/22) 2박 마디는 칸을 2박으로
    g.fillStyle = "#3a3a3a"; g.fillRect(x, y, cw, 3); g.fillRect(x, y + rh - 3, cw, 3); g.fillRect(x + cw - 2, y, 2, rh);
    g.fillStyle = "#fff"; g.fillRect(x, y, 9, rh); if (i % 4 === 3) g.fillRect(x + cw - 9, y, 9, rh);
    if (nb === 4) { g.setLineDash([12, 10]); g.strokeStyle = "#444"; g.lineWidth = 3; g.beginPath(); g.moveTo(x + cw / 2, y + 62); g.lineTo(x + cw / 2, y + rh - 14); g.stroke(); g.setLineDash([]); }
    for (let b = 0; b < nb; b++) { g.fillStyle = b === 0 ? "#e8e8e8" : "#8c8c8c"; g.font = `700 28px ${F}`; g.fillText(String(b + 1), x + b * bw + 22, y + 66); }
    g.fillStyle = "#8c8c8c"; g.font = `500 28px ${F}`; g.fillText(String(m.no), x + 22, y + 34); let nx2 = x + 22 + g.measureText(String(m.no)).width + 12; if (nb !== 4) { g.fillStyle = "#FFE066"; g.font = `700 26px ${F}`; g.fillText(nb + "박", nx2, y + 34); nx2 += g.measureText(nb + "박").width + 12; } const sec = meta.sec && meta.sec[from + i]; if (sec) { g.fillStyle = "#fff"; g.font = `700 28px ${F}`; g.fillText(sec, nx2, y + 34); }
    for (const c of m.chords) { const cx = x + c.b * bw + 18, mw = c.len * bw - 30; let fs = 112; g.font = `900 ${fs}px ${F}`; while (fs > 56 && g.measureText(c.name).width > mw) { fs -= 6; g.font = `900 ${fs}px ${F}`; }
      g.fillStyle = "#FFE066"; g.fillText(c.name, cx, y + 160); g.globalAlpha = 0.85; g.fillRect(cx, y + 180, Math.max(20, c.len * bw - 36), 10); g.globalAlpha = 1; }
    { g.fillStyle = "#fff"; let fs = 58, ex = 0, lay = [], sh = 0; const lim = cw - 18;   // (11/22 사용자 '가사가 너무 작고 어느 가사는 너무 작아 보기 힘듦') 가사끼리 겹치면 뒤로 밀고, 칸을 넘으면 먼저 시작 자리를 앞으로 당긴 뒤에만 글자를 줄임(최소 44)
      const run = () => { g.font = `500 ${fs}px ${F}`; ex = 0; lay = m.lyChunks && m.lyChunks.length > 1 ? m.lyChunks.map((t, k, a) => { const w = g.measureText(t).width, lx = k === 0 ? 18 : k === a.length - 1 ? Math.max(cw - 18 - w, ex) : Math.max((cw - w) / 2, ex); ex = lx + w + 20; return [t, lx]; }) : m.lyrics.map((l) => { const lx = Math.max(l.b * bw + 18 - sh, ex, 18), w = g.measureText(l.text).width; ex = lx + w + 20; return [l.text, lx]; }); };
      run(); if (m.lyrics.length && !m.lyChunks && ex - 20 > lim) { sh = ex - 20 - lim; run(); } while (fs > 44 && m.lyrics.length && ex - 20 > lim) { fs -= 2; sh = m.lyChunks ? 0 : 1e6; run(); } for (const l of lay) g.fillText(l[0], x + l[1], y + 245); } }
  return cv;
}
// ── (11/19 사용자) 가사는 인터넷에서 찾아 채움: 시간표 달린 가사(LRC)를 LRCLIB에서 받아 [[초,글]]로 — 곡 길이가 6초 넘게 다르면(다른 버전) 시간이 안 맞으니 쓰지 않음
function songParseLrc(txt) {
  const out = [];
  for (const ln of String(txt || "").split(/\r?\n/)) {
    const ts = [...ln.matchAll(/\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g)]; if (!ts.length) continue;
    const tx = ln.replace(/\[[^\]]*\]/g, "").trim(); if (!tx) continue;
    for (const m of ts) out.push([Math.round((+m[1] * 60 + +m[2] + (m[3] ? +("0." + m[3]) : 0)) * 100) / 100, tx]);
  }
  return out.sort((a, b) => a[0] - b[0]);
}
function songCleanTitle(t) { const s = String(t || "").replace(/[(\[（【][^)\]）】]*[)\]）】]/g, " ").replace(/\b(official|lyrics?|lyric video|audio|mv|m\/v|live|karaoke|instrumental|remaster(?:ed)?)\b/gi, " ").replace(/\s+/g, " ").trim(); return s || String(t || "").trim(); }
function songPickLyrics(list, dur) {   // 후보 중 시간표가 있고 곡 길이가 가장 비슷한 것
  let best = null;
  for (const it of Array.isArray(list) ? list : []) {
    if (!it || it.instrumental || !it.syncedLyrics) continue;
    const df = dur > 0 && it.duration > 0 ? Math.abs(it.duration - dur) : 0; if (df > 6) continue;
    const lines = songParseLrc(it.syncedLyrics); if (lines.length < 4) continue;
    if (!best || df < best.df) best = { lines, df, title: it.trackName || "", artist: it.artistName || "" };
  }
  return best;
}
async function songFetchLyrics(title, artist, dur, F) {   // 찾으면 {lines,…} · 없으면 null · 인터넷이 안 되면 undefined(다시 시도해도 됨)
  F = F || (typeof fetch === "function" ? fetch.bind(globalThis) : null); if (!F) return undefined;
  const tl = songCleanTitle(title), ar = String(artist || "").trim(); if (!tl) return null;
  const B = "https://lrclib.net/api/", qs = (o) => Object.entries(o).filter(([, v]) => v).map(([k, v]) => k + "=" + encodeURIComponent(v)).join("&"); let reached = false;
  const j = async (u) => { const c = typeof AbortController === "function" ? new AbortController() : null, tm = c ? setTimeout(() => c.abort(), 9000) : 0;
    try { const r = await F(u, c ? { signal: c.signal } : undefined); reached = true; if (!r.ok) return null; return await r.json(); } catch { return null; } finally { clearTimeout(tm); } };
  const tries = [];
  if (ar) { tries.push(B + "get?" + qs({ track_name: tl, artist_name: ar, duration: dur > 0 ? Math.round(dur) : "" })); tries.push(B + "search?" + qs({ track_name: tl, artist_name: ar })); }
  tries.push(B + "search?" + qs({ q: (ar + " " + tl).trim() }));
  for (const u of tries) { const r = await j(u), p = songPickLyrics(Array.isArray(r) ? r : r && typeof r === "object" ? [r] : [], dur); if (p) return p; }
  return reached ? null : undefined;
}
// ── (11/19 사용자) A4 한 장 악보: 흰 바탕·검은 글자(인쇄용) · 한 줄 4마디 · 28줄까지 한 장에(넘으면 쪽을 나눔) · 1240×1754(A4 150dpi)
// (11/19 사용자 '글꼴은 좌우폭 좁은 것 · sus4·add2 같은 뒤 글씨는 작게') 코드를 '뿌리+단조(m)'(크게)와 '뒤에 붙는 것'(7·maj7·sus4·add9·/베이스… 작게)로 나눔
const SG_CHF = '"Roboto Condensed","Arial Narrow","Helvetica Neue Condensed","Avenir Next Condensed",sans-serif-condensed,"Noto Sans KR",sans-serif', SG_CQ = 0.62;
function songChordParts(n) { const m = /^([A-G][#b♯♭]?)(m(?!aj))?(.*)$/.exec(String(n)); return m ? [m[1] + (m[2] || ""), m[3]] : [String(n), ""]; }
function songChordFill(el, name) { const [a, b] = songChordParts(name); el.textContent = a; if (b) { const q = document.createElement("small"); q.className = "cq"; q.textContent = b; el.appendChild(q); } }
function songSheetPages(total, ls = 1) { const rows = Math.max(1, Math.ceil(total / 4)), per = ls > 1 ? Math.max(6, Math.floor(1474 / (80 + 48 * ls))) : 28, pg = Math.ceil(rows / per), rpp = Math.ceil(rows / pg); return { pages: pg, rpp }; }   // 가사 글자를 키우면 한 쪽에 들어가는 줄 수를 줄임(칸이 높아짐)
function songSheetPage(M, page, rpp, meta) {
  const W = 1240, H = 1754, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d"), F = '"Noto Sans KR","Malgun Gothic","Apple SD Gothic Neo",sans-serif';
  g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.textBaseline = "alphabetic"; g.fillStyle = "#111"; g.font = `900 52px ${F}`; g.fillText(meta.title || "곡", 80, 100);
  g.fillStyle = "#555"; g.font = `500 28px ${F}`; g.fillText(meta.sub || "", 80, 148); g.textAlign = "right"; g.fillText(`${page + 1} / ${meta.pages}쪽`, W - 80, 100); g.textAlign = "left";
  const gx = 80, gy = 190, cw = (W - 160) / 4, ls = Math.max(1, meta.ly || 1), rh = Math.min(150 * Math.max(1, ls * 1.5), (H - gy - 90) / rpp), from = page * rpp * 4;
  for (let i = 0; i < rpp * 4; i++) { const m = M[from + i]; if (!m) continue; const x = gx + (i % 4) * cw, y = gy + Math.floor(i / 4) * rh;
    g.fillStyle = "#222"; g.fillRect(x, y, cw, 2); g.fillRect(x, y + rh - 2, cw, 2); g.fillRect(x, y, 3, rh); if (i % 4 === 3) g.fillRect(x + cw - 3, y, 3, rh);
    g.fillStyle = "#888"; g.font = `500 ${Math.max(13, rh * 0.13)}px ${F}`; g.fillText(String(m.no), x + 10, y + rh * 0.16 + 2); let nx = x + 10 + g.measureText(String(m.no)).width + 8;
    const nb = Math.max(1, m.beats || 4); if (nb !== 4) { g.fillStyle = "#666"; g.font = `700 ${Math.max(12, rh * 0.11)}px ${F}`; g.fillText(nb + "박", nx + 2, y + rh * 0.16 + 2); nx += g.measureText(nb + "박").width + 10; }   // (11/22) 2박 마디 표시·칸을 2박으로
    const sec = meta.sec && meta.sec[from + i]; if (sec) { g.fillStyle = "#111"; g.font = `700 ${Math.max(13, rh * 0.13)}px ${F}`; g.fillText(sec, nx + 2, y + rh * 0.16 + 2); }
    const bw = cw / nb, cf = Math.max(22, Math.min(46, rh * 0.34)), cb = ls > 1 ? y + 20 + cf : y + rh * 0.58;   // 코드 글씨 바닥선(가사를 키우면 코드 아래 공간을 가사에 더 줌)
    for (const c of m.chords) { let fs = cf, mw = c.len * bw - 14; const [ra, rb] = songChordParts(c.name), CF = SG_CHF, wd = (z) => { g.font = `900 ${z}px ${CF}`; const w1 = g.measureText(ra).width; g.font = `900 ${z * SG_CQ}px ${CF}`; return w1 + (rb ? g.measureText(rb).width : 0); }; while (fs > 16 && wd(fs) > mw) fs -= 2;
      { const bm = songBeatMarks(m), k = m.chords.indexOf(c); if (bm.length && k > 0) { const fs0 = Math.max(13, rh * 0.13), r0 = fs0 * 0.48, cx = x + c.b * bw + 10 + r0, cy = y + rh * 0.16 + 2 - fs0 * 0.34; g.beginPath(); g.arc(cx, cy, r0, 0, Math.PI * 2); g.lineWidth = 1.5; g.strokeStyle = "#666"; g.stroke(); g.fillStyle = "#555"; g.font = `700 ${fs0 * 0.7}px ${F}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(Math.round(c.b) + 1), cx, cy + 1); g.textAlign = "left"; g.textBaseline = "alphabetic"; } }   // (11/21) PDF도 박 동그라미를 그 코드 위에
      g.fillStyle = "#0b3d91"; g.font = `900 ${fs}px ${CF}`; g.fillText(ra, x + c.b * bw + 10, cb); if (rb) { const w1 = g.measureText(ra).width; g.font = `900 ${fs * SG_CQ}px ${CF}`; g.fillText(rb, x + c.b * bw + 10 + w1 + 1, cb); } }
    const tx = m.lyrics.map((l) => l.text).join(" "), ck = m.lyChunks && m.lyChunks.length > 1 ? m.lyChunks : null;
    let ckDone = false; if (ck) {   // (11/23 사용자 'live는 첫박, if는 마지막 박') | 덩어리: 한 줄에 앞은 왼쪽 · 뒤는 오른쪽 끝 · 가운데는 가운데 — 한 줄에 안 들어가면 아래 일반 줄바꿈으로
      const top = cb + 4; let fs = (ls > 1 ? 20 : Math.max(14, Math.min(28, rh * 0.2))) * ls; const tot = () => { g.font = `500 ${fs}px ${F}`; return ck.reduce((a, t) => a + g.measureText(t).width, 0) + 12 * (ck.length - 1); };
      while (fs > 11 && tot() > cw - 20) fs -= 1; if (tot() <= cw - 20) { g.fillStyle = "#111"; g.font = `500 ${fs}px ${F}`; ck.forEach((t, k) => { const w = g.measureText(t).width; g.fillText(t, k === 0 ? x + 10 : k === ck.length - 1 ? x + cw - 10 - w : x + (cw - w) / 2, top + fs * 1.05); }); ckDone = true; } }
    if (tx && !ckDone) {   // (11/19 사용자 'PDF에도 가사 글자 크기 그대로') 가사 글자 = 기본 × 크기 배율 · 칸 너비에 맞게 줄바꿈 · 칸 높이에 다 들어갈 때까지만 줄임(최소 11)
      const top = cb + 4, avail = y + rh - 6 - top, b0 = songLyStart(m), w0 = tx.split(" ")[0]; let ind = 0;   // (11/21) 첫 줄은 첫 가사를 부르기 시작하는 박 자리에서(화면·TV와 같게), 첫 낱말이 안 들어가면 한 박씩 당김
      const wrap0 = (fs, id) => { g.font = `500 ${fs}px ${F}`; const out = []; let cur = ""; for (const wd of tx.split(" ")) { const t = cur ? cur + " " + wd : wd; if (g.measureText(t).width <= cw - 18 - (out.length ? 0 : id) || !cur) cur = t; else { out.push(cur); cur = wd; } } if (cur) out.push(cur); return out; };
      const wrap = (fs) => { g.font = `500 ${fs}px ${F}`; ind = b0 * bw; while (ind > 0 && g.measureText(w0).width > cw - 18 - ind) ind = Math.max(0, Math.ceil(ind / bw - 1e-6) * bw - bw); const n0 = wrap0(fs, 0).length; while (ind > 0 && wrap0(fs, ind).length > n0) ind = Math.max(0, Math.ceil(ind / bw - 1e-6) * bw - bw); return wrap0(fs, ind); };   // (11/22 '되도록 1열로') 들여쓰기로 줄이 늘면 한 박씩 당김
      let fs = (ls > 1 ? 20 : Math.max(14, Math.min(28, rh * 0.2))) * ls, lines = wrap(fs); while (fs > 11 && (lines.length * fs * 1.2 > avail || lines.some((t) => g.measureText(t).width > cw - 18))) { fs -= 1; lines = wrap(fs); }
      g.fillStyle = "#111"; g.font = `500 ${fs}px ${F}`; lines.forEach((t, k) => g.fillText(t, x + 10 + (k ? 0 : ind), top + fs * (1.05 + 1.2 * k))); } }
  g.fillStyle = "#999"; g.font = `500 22px ${F}`; g.textAlign = "center"; g.fillText("보컬노트", W / 2, H - 40); g.textAlign = "left";
  return cv;
}
// ── (11/19 사용자) 카포 추천: 지금 키의 코드를 카포 0~7프렛으로 내려 열린 코드(C·D·E·G·A·Am·Em·Dm 등) 비율이 가장 높은 자리를 골라 알려줌(오래 나오는 코드일수록 비중 큼)
// (11/23 사용자 '전체 화면 안내문 한 번만') 브라우저가 전체화면에 들어갈 때마다 띄우는 "전체 화면을 종료하려면…" 안내(웹에서 끌 수 없음) — 이 기기에서 처음 한 번만 진짜 전체화면, 그 뒤로는 안내가 안 뜨게 앱 안 화면 확대(CSS)만. 이미 전체화면 중이면 그대로 이어감
function fsReal(el, opt) { try { if (!el || !el.requestFullscreen) return Promise.resolve(); if (!document.fullscreenElement) { if (localStorage.getItem("jk_fsOnce")) return Promise.resolve(); localStorage.setItem("jk_fsOnce", "1"); } return Promise.resolve(el.requestFullscreen(opt)).catch(() => {}); } catch { return Promise.resolve(); } }
const CAPO_OPEN = { "": ["C", "D", "E", "G", "A"], m: ["A", "D", "E"], "7": ["C", "D", "E", "G", "A", "B"], m7: ["A", "D", "E"], maj7: ["C", "D", "F", "A", "G"], sus: ["A", "D", "E"], add9: ["C", "G", "D"] };
function songChordCost(nm) {   // 0 = 열린 코드(쉬움) · 0.7~1 = 바레(어려움)
  const m = /^([A-G]#?)([^/]*)(?:\/([A-G]#?))?$/.exec(String(nm || "")); if (!m) return 1;
  const r = m[1], q = m[2], k = q === "" ? "" : q === "m" ? "m" : q === "7" ? "7" : q === "m7" ? "m7" : /^(maj7|M7)$/.test(q) ? "maj7" : /^sus[24]?$/.test(q) ? "sus" : q === "add9" ? "add9" : null;
  if (k === null) return 1; if ((CAPO_OPEN[k] || []).includes(r)) return m[3] ? 0.15 : 0; if (k === "" && r === "F") return 0.7; if (k === "m" && (r === "B" || r === "F#")) return 0.8; return 1;
}
function songLyStart(m) {   // (11/21 사용자 'A4에서도 TV처럼') 첫 가사가 시작하는 박(0~3.x) — 0.25박 안쪽은 1박으로 봄
  const b = m && m.lyrics && m.lyrics.length ? +m.lyrics[0].b || 0 : 0; return b < 0.25 ? 0 : Math.min(b, Math.max(1, m.beats || 4) - 0.5);
}
function songFlat(n) { return String(n || "").replace(/^A#/, "Bb").replace(/^D#/, "Eb").replace(/^G#/, "Ab").replace(/\/A#/, "/Bb").replace(/\/D#/, "/Eb").replace(/\/G#/, "/Ab"); }   // 카포 화면은 연주자가 읽기 쉬운 이름으로
let sgMultiT = 0, sgPtrDown = false;   // sgPtrDown: 지금 손가락이 화면에 닿아 있는지(길게 눌러 연 창의 글자 선택 막기)
if (typeof document !== "undefined") { document.addEventListener("pointerdown", () => { sgPtrDown = true; }, true); const up = () => { sgPtrDown = false; }; document.addEventListener("pointerup", up, true); document.addEventListener("pointercancel", up, true); }   // (11/20) 두 손가락(핀치) 중·직후에는 칸 누름·길게 누름을 무시
if (typeof document !== "undefined") document.addEventListener("touchstart", (e) => { if (e.touches && e.touches.length >= 2) sgMultiT = Date.now(); }, { passive: true, capture: true });
function cellGesture(el, h) {   // (11/19 사용자) 한 번 누름=이동(멈춰 있으면 그 마디부터 재생) · 두 번 누름=그 마디부터 재생 · 길게 누름=코드 고치기 · 스크롤하려고 움직이면 모두 취소
  let t = 0, lp = false, mv = false, x0 = 0, y0 = 0, last = 0;
  const multi = () => Date.now() - sgMultiT < 800;
  el.addEventListener("pointerdown", (e) => { lp = false; mv = e.isPrimary === false || multi(); x0 = e.clientX; y0 = e.clientY; clearTimeout(t); if (mv) return; t = setTimeout(() => { if (multi()) { mv = true; return; } lp = true; try { navigator.vibrate && navigator.vibrate(25); } catch {} h.long && h.long(); }, 550); });
  el.addEventListener("pointermove", (e) => { if (!mv && Math.hypot(e.clientX - x0, e.clientY - y0) > 10) { mv = true; clearTimeout(t); } });
  el.addEventListener("pointercancel", () => { mv = true; clearTimeout(t); });
  el.addEventListener("pointerup", () => { clearTimeout(t); if (lp || mv || multi()) return; const n = Date.now(); if (n - last < 350) { last = 0; h.dbl && h.dbl(); } else { last = n; h.tap && h.tap(); } });
  el.addEventListener("contextmenu", (e) => e.preventDefault());
}
// (11/19 사용자) 피아노용 추천 키: 코드를 -6~+6 반음으로 옮겨 보며 검은건반이 적게 들어가는 키를 고름(오래 나오는 코드일수록 비중 큼 · 근음이 검은건반이면 더 어렵게 · 많이 옮길수록 아주 조금 감점)
const SG_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, SG_BLACK = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0];
function songPianoCost(nm) {   // 0 = 흰건반만 · 1 = 어려움 · null = 못 읽음
  const m = /^([A-G])([#b]?)([^/]*)(?:\/([A-G])([#b]?))?$/.exec(String(nm || "")); if (!m) return null;
  const pc = (l, a) => (SG_PC[l] + (a === "#" ? 1 : a === "b" ? 11 : 0)) % 12, r = pc(m[1], m[2]), q = m[3];
  const IV = { "": [0, 4, 7], m: [0, 3, 7], "7": [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], M7: [0, 4, 7, 11], sus: [0, 5, 7], sus4: [0, 5, 7], sus2: [0, 2, 7], add9: [0, 4, 7, 2], dim: [0, 3, 6], aug: [0, 4, 8], m7b5: [0, 3, 6, 10], "6": [0, 4, 7, 9], m6: [0, 3, 7, 9], "9": [0, 4, 7, 10, 2], m9: [0, 3, 7, 10, 2] };
  const iv = IV[q] || (/^m(?!aj)/.test(q) ? [0, 3, 7] : [0, 4, 7]), t = iv.map((x) => (r + x) % 12); if (m[4]) t.push(pc(m[4], m[5]));
  return (t.filter((x) => SG_BLACK[x]).length + (SG_BLACK[r] ? 1 : 0)) / (t.length + 1);
}
// (11/19 사용자 '기타/피아노 모드') 피아노 모드: 소리 키는 그대로 두고, 화면에는 검은건반이 가장 적은 '치는 모양'을 보여 주며 전자키보드 트랜스포즈를 몇 눌러야 소리 키가 되는지(t = 소리 − 모양, -6~+6)를 알려줌. 기타의 카포와 같은 구조
// (11/19 사용자 '기타 아이콘 어쿠스틱 기타로') 기타 이모지는 일렉기타라 어쿠스틱 기타 모양을 직접 그림(글자색을 따라감)
const SG_GUITAR_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" style="vertical-align:-4px" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 10.5c-2.6 0-4.2 1.6-4.2 3.5 0 1 .5 1.6 1 2.1-.9.7-1.4 1.7-1.4 2.8 0 1.9 1.9 3 4.6 3s4.6-1.1 4.6-3c0-1.1-.5-2.1-1.4-2.8.5-.5 1-1.1 1-2.1 0-1.9-1.6-3.5-4.2-3.5z"/><circle cx="12" cy="16.2" r="1.5"/><path d="M12 10.5V3.2"/><path d="M10.5 1.8h3v2h-3z" fill="currentColor"/></svg>';
function songPianoShift(M) {   // M = 지금 소리 키로 읽은 마디들 → {best:[t,…상위 3], none: t=0, all}
  const w = {}; let tot = 0; for (const m of M || []) for (const c of m.chords || []) { const x = +c.len || 1; w[c.name] = (w[c.name] || 0) + x; tot += x; }
  if (!tot) return null; const all = [];
  for (let t = -6; t <= 6; t++) { let sc = 0, wh = 0; const forms = []; for (const [n, x] of Object.entries(w)) { const f = songChordName(n, -t), c = songPianoCost(f); sc += (c == null ? 1 : c) * x; if (c === 0) wh += x; forms.push([f, x]); }
    forms.sort((a, b) => b[1] - a[1]); all.push({ t, score: sc / tot + Math.abs(t) * 0.01, white: wh / tot, forms: forms.slice(0, 8).map((x) => x[0]) }); }
  const byT = all.slice(), none = all.find((x) => x.t === 0); all.sort((a, b) => a.score - b.score); return { best: all.slice(0, 3), none, all: byT };
}
function songCapoBest(M) {
  const w = {}; let tot = 0; for (const m of M || []) for (const c of m.chords || []) { const x = +c.len || 1; w[c.name] = (w[c.name] || 0) + x; tot += x; }
  if (!tot) return null; const all = [];
  for (let k = 0; k <= 7; k++) { let sc = 0, easy = 0; const forms = []; for (const [n, x] of Object.entries(w)) { const f = songChordName(n, -k), c = songChordCost(f); sc += c * x; if (c <= 0.3) easy += x; forms.push([f, x]); }
    forms.sort((a, b) => b[1] - a[1]); all.push({ capo: k, score: sc / tot + k * 0.02, easy: easy / tot, forms: forms.slice(0, 8).map((x) => x[0]) }); }
  const none = all[0], byCapo = all.slice(); all.sort((a, b) => a.score - b.score); return { best: all.slice(0, 3), none, all: byCapo };
}
// (11/19 사용자 '전주·벌스·코러스·간주로 자동 구분') 구간 이름 자동 붙이기: 보컬 소리가 있는 마디/없는 마디 + 코드 반복 + 반주·보컬 크기.
// 보컬 없는 처음=전주 · 끝=후주 · 가운데=간주, 보컬 있는 덩어리는 8마디씩 나눠 코드가 비슷한 것끼리 묶고 가장 큰 소리 묶음=코러스(없으면 큰 소리 쪽). 추정이라 선생님이 이름을 고치면 그게 우선.
// (11/20 사용자 '송폼 구간 인식이 잘못되었어') 가사 줄이 곡 안에서 다시 나오면(후렴) 그 줄들이 놓인 마디를 코러스로 — 코드·소리 크기보다 믿을 만한 단서(소리 크기는 반주 잔향으로 늘 켜져 있어 구분이 약함)
function songLyricChorus(M, lyrics) {   // (11/20 사용자 '송폼 인식도 틀렸어') 후렴 = 줄이 '여러 줄 이어서' 되풀이되는 덩어리(한 줄만 비슷한 건 제외 · 가장 긴 되풀이의 60% 이상 길이만)
  const n = (M || []).length, L = (lyrics || []).filter((x) => x && x[1] != null).map((x) => [+x[0], String(x[1]).toLowerCase().replace(/[^0-9a-z가-힣]/g, "")]).filter((x) => x[1].length >= 4).sort((a, b) => a[0] - b[0]);
  if (n < 8 || L.length < 6) return [];
  const bg = (t) => { const o = new Set(); for (let i = 0; i + 1 < t.length; i++) o.add(t.slice(i, i + 2)); return o; }, B = L.map((x) => bg(x[1]));
  const dice = (a, b) => { let c = 0; for (const x of a) if (b.has(x)) c++; return a.size + b.size ? 2 * c / (a.size + b.size) : 0; };
  const N = L.length, sim = (i, j) => dice(B[i], B[j]) >= 0.7, runs = [];
  for (let d = 2; d < N; d++) for (let i = 0; i + d < N;) { if (!sim(i, i + d)) { i++; continue; } let k = i; while (k + 1 + d < N && sim(k + 1, k + 1 + d)) k++; runs.push([i, k, d]); i = k + 1; }
  const mx = runs.reduce((p, r) => Math.max(p, r[1] - r[0] + 1), 0); if (mx < 2) return [];
  const minLen = Math.max(2, Math.ceil(mx * 0.6)), mark = new Array(N).fill(false);
  runs.forEach(([a, b, d]) => { if (b - a + 1 >= minLen) for (let k = a; k <= b; k++) { mark[k] = true; mark[k + d] = true; } });
  if (mark.filter(Boolean).length > N * 0.8 || !mark.some(Boolean)) return [];   // 거의 전부 반복되는 곡은 판단 안 함
  const mOf = (t) => { let r = 0; for (let i = 0; i < n; i++) if (M[i].t0 <= t + 0.05) r = i; return r; };
  const out = []; let i = 0;
  while (i < N) { if (!mark[i]) { i++; continue; } let j = i; while (j + 1 < N && mark[j + 1]) j++;
    const s0 = mOf(L[i][0]); let e0 = j + 1 < N ? mOf(L[j + 1][0]) : Math.min(n, mOf(L[j][0]) + 2); if (e0 <= mOf(L[j][0])) e0 = Math.min(n, mOf(L[j][0]) + 2);
    if (e0 - s0 >= 3) out.push([s0, e0]); i = j + 1; }
  return out;
}
function songAutoSections(M, wave, lyrics) {
  const n = (M || []).length; if (n < 8 || !wave || !wave.voc || !wave.mr || !(wave.s > 0)) return [];
  const lv = (str, t0, t1) => { const a = Math.max(0, Math.floor(t0 / wave.s)), b = Math.min(str.length, Math.max(a + 1, Math.ceil(t1 / wave.s))); let x = 0; for (let i = a; i < b; i++) { const v = (str.charCodeAt(i) - 48) / 63; x += v * v; } return x / Math.max(1, b - a); };
  const voc = M.map((m) => lv(wave.voc, m.t0, m.t1)), mr = M.map((m) => lv(wave.mr, m.t0, m.t1)), srt = voc.slice().sort((a, b) => a - b), thr = Math.max(0.02, 0.12 * (srt[Math.floor(n * 0.85)] || 0));
  const on = voc.map((v) => v > thr);
  for (let i = 1; i + 1 < n; i++) if (!on[i] && on[i - 1] && on[i + 1]) on[i] = true;   // 한 마디 쉼은 같은 덩어리
  const runs = []; for (let i = 0; i < n;) { let j = i; while (j < n && on[j] === on[i]) j++; runs.push({ s: i, e: j, v: on[i] }); i = j; }
  for (let k = runs.length - 1; k >= 0; k--) if (runs[k].v && runs[k].e - runs[k].s < 2) { runs[k].v = false; }   // 한 마디짜리 소리는 잡음
  const rr = []; for (const r of runs) { const l = rr[rr.length - 1]; if (l && l.v === r.v) l.e = r.e; else rr.push({ ...r }); }
  const sig = (i) => M[i].chords.map((c) => c.name).join(" "), blocks = [];
  rr.forEach((r, k) => { if (!r.v) { blocks.push({ s: r.s, e: r.e, t: k === 0 ? "전주" : k === rr.length - 1 ? "후주" : "간주" }); return; }
    let a = r.s; while (a < r.e) { let b = Math.min(r.e, a + 8); if (r.e - b < 4) b = r.e; blocks.push({ s: a, e: b, t: "v" }); a = b; } });
  const lc = (() => { try { return songLyricChorus(M, lyrics); } catch { return []; } })();
  if (lc.length) {   // 소리 있는 칸을 후렴 경계에서 쪼갬
    for (const [cs, ce] of lc) for (const cut of [cs, ce]) { const k = blocks.findIndex((b) => b.t === "v" && b.s < cut && cut < b.e); if (k >= 0) { const b = blocks[k]; blocks.splice(k, 1, { s: b.s, e: cut, t: "v" }, { s: cut, e: b.e, t: "v" }); } }
  }
  const vb = blocks.filter((b) => b.t === "v"); if (!vb.length) return [];
  const sim = (x, y) => { const L = Math.min(x.e - x.s, y.e - y.s); let ok = 0; for (let i = 0; i < L; i++) if (sig(x.s + i) === sig(y.s + i)) ok++; return L ? ok / L : 0; };
  vb.forEach((b) => { b.en = (voc.slice(b.s, b.e).reduce((p, c) => p + c, 0) + mr.slice(b.s, b.e).reduce((p, c) => p + c, 0)) / (b.e - b.s); b.c = -1; });
  let nc = 0; vb.forEach((b) => { for (const o of vb) if (o.c >= 0 && sim(b, o) >= 0.6) { b.c = o.c; return; } b.c = nc++; });
  let chorus = new Set();
  if (lc.length) vb.forEach((b) => { if (lc.some(([cs, ce]) => b.s >= cs - 1 && b.e <= ce + 1)) chorus.add(b); });
  else if (nc === 1) { const lo = Math.min(...vb.map((b) => b.en)), hi = Math.max(...vb.map((b) => b.en)); if (vb.length > 1 && hi > lo * 1.15) vb.forEach((b) => { if (b.en >= (lo + hi) / 2) chorus.add(b); }); }   // 코드가 전부 같은 곡(반복 진행): 소리 큰 쪽이 코러스
  else { const sc = {}, ct = {}; vb.forEach((b) => { sc[b.c] = (sc[b.c] || 0) + b.en; ct[b.c] = (ct[b.c] || 0) + 1; }); let best = -1, bs = -1; for (const c of Object.keys(sc)) { const v = sc[c] / ct[c] * (ct[c] > 1 ? 1.15 : 1); if (v > bs) { bs = v; best = +c; } } vb.forEach((b) => { if (b.c === best) chorus.add(b); }); }
  vb.forEach((b, i) => { if (chorus.has(b)) { b.t = "코러스"; return; } const nx = vb[i + 1] && vb[i + 1].s === b.e ? vb[i + 1] : null, pv = vb[i - 1] && vb[i - 1].e === b.s ? vb[i - 1] : null;
    if (nx && chorus.has(nx) && b.e - b.s <= 4 && pv && !chorus.has(pv)) b.t = "프리코러스";
    else if (vb.filter((o) => o.c === b.c).length === 1 && vb.slice(0, i).filter((o) => chorus.has(o)).length >= 2 && i < vb.length - 1) b.t = "브릿지";
    else b.t = "벌스"; });
  const m = []; for (const b of blocks) { const l = m[m.length - 1]; if (l && l.t === b.t && l.e === b.s && (l.t === "전주" || l.t === "간주" || l.t === "후주" || b.e - l.s <= 16)) l.e = b.e; else m.push({ ...b }); }   // 같은 이름이 이어져도 16마디를 넘으면 나눔(32마디 벌스 하나로 뭉치던 문제)
  const cnt = {}, tot = {}; m.forEach((b) => { tot[b.t] = (tot[b.t] || 0) + 1; });
  return m.map((b) => { cnt[b.t] = (cnt[b.t] || 0) + 1; return [b.s, tot[b.t] > 1 && b.t !== "전주" && b.t !== "후주" ? b.t + " " + cnt[b.t] : b.t]; });
}
async function songPeaks(ab) {   // MP3 → 0.1초마다 가장 큰 소리(0~63) 글자열 · 소리 장치 없이 디코드(OfflineAudioContext)
  const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!OC) throw new Error("파형 미지원");
  const c = new OC(1, 1, 8000), a = await new Promise((ok, no) => { try { const p = c.decodeAudioData(ab, ok, no); if (p && p.then) p.then(ok, no); } catch (e) { no(e); } });
  const L = a.getChannelData(0), R = a.numberOfChannels > 1 ? a.getChannelData(1) : L, W = Math.round(8000 * DK_STEP), n = Math.ceil(L.length / W), v = new Float32Array(n);
  for (let i = 0; i < n; i++) { let m = 0; for (let j = i * W, e = Math.min(L.length, j + W); j < e; j++) { const x = Math.abs((L[j] + R[j]) / 2); if (x > m) m = x; } v[i] = m; }
  const s = Array.from(v).sort((x, y) => x - y), top = Math.max(s[Math.floor(s.length * 0.99)] || 0, 1e-4);
  return Array.from(v, x => String.fromCharCode(48 + Math.min(63, Math.round(Math.sqrt(Math.min(1, x / top)) * 63)))).join("");
}
function songDeck(el, ids, o) {
  songDestroy(); const v5 = (x) => Math.max(0, Math.min(100, Math.round((+x) / 5) * 5)), v0 = v5(o.vol ?? 100), m0 = v5(o.mrVol ?? 100), Q = (id) => el.querySelector("#" + id), pct = (r) => Math.round(r * 100);
  const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`, mmss1 = (t) => `${mmss(t)}.${Math.floor((t % 1) * 10)}`;
  el.innerHTML = `<div class="sgC dk">${o.head}
    <div class="dkWv" id="dkWv"><canvas id="dkCv" data-lt></canvas><div class="dkHead"></div><div class="dkEmpty" id="dkWE">파형 만드는 중…</div></div>
    <div class="dkTm"><span id="sgT0">0:00</span><span id="dkAB" class="dkLab"></span><span id="sgT1">–:–</span></div>
    <div class="dkTr"><button type="button" id="dkHome" aria-label="처음으로">⏮<small>처음</small></button><button type="button" id="dkBk" aria-label="5초 뒤로">⏪<small>5초</small></button><button type="button" class="sgPb" id="sgPb" aria-label="재생">▶</button><button type="button" id="dkFw" aria-label="5초 앞으로">⏩<small>5초</small></button><button type="button" id="dkEnd" aria-label="맨 끝으로">⏭<small>끝</small></button></div>
    <div class="dkR2">${o.analysis && o.analysis.key && Array.isArray(o.analysis.chords) && o.analysis.chords.length && (o.analysis.beats || []).length > 8 ? `<button type="button" id="dkSh0">📄 A4 악보</button>` : ""}<button type="button" id="dkRep" role="checkbox" aria-checked="false" aria-pressed="false"><span class="dkCk" aria-hidden="true"></span>곡반복</button><button type="button" id="dkLoop" aria-pressed="false">구간 반복</button></div>
    <div class="dkRv" id="dkRv"><button type="button" id="dkA">시작</button><button type="button" id="dkB">끝</button><button type="button" id="dkClr">해제</button></div>
    <div class="sgVo"><div class="sgVl">보컬 볼륨<span id="sgVv">${v0}%</span></div><input type="range" id="sgVol" min="0" max="100" step="5" value="${v0}">

      <div class="sgVl" style="margin-top:10px">반주 볼륨<span id="dkMv">${m0}%</span></div><input type="range" id="dkMr" min="0" max="100" step="5" value="${m0}"></div>
    <div class="dkSp${o.analysis && o.analysis.key ? " two" : ""}">${o.analysis && o.analysis.key ? `<div class="dkCd"><div class="dkK">키</div><div class="dkBig" id="dkKeyV">–</div><div class="dkN" id="dkKeyN"></div><div class="dkPm"><button type="button" id="dkKeyM" aria-label="키 반음 내리기">−1</button><button type="button" id="dkKeyP" aria-label="키 반음 올리기">＋1</button></div></div>` : ""}<div class="dkCd"><div class="dkK">속도</div><div class="dkBig" id="dkSpV">100%</div><div class="dkN" id="dkSpN">원곡 속도</div><div class="dkPm"><button type="button" id="dkSpM" aria-label="속도 1 내리기(길게 누르면 계속)">−1</button><button type="button" id="dkSpP" aria-label="속도 1 올리기(길게 누르면 계속)">＋1</button></div></div></div>
    <button type="button" class="dkRst" id="dkRst">${o.analysis && o.analysis.key ? "키·속도 원래대로" : "속도 원래대로"}</button>
    <div class="sgDl">${[["mr", "MR", "반주만"], ["voc", "보컬", "목소리만"], ["orig", "받기", "그대로"]].map(([k, a, b]) => `<button type="button" data-sgd="${k}">⬇ ${a}<small>${b}</small></button>`).join("")}</div>
    <p class="muted" style="margin:6px 0 0;font-size:.78rem">파형을 좌우로 밀면 위치가 옮겨져요 · 슬라이더를 움직이면 재생 중에도 바로 바뀌어요</p></div>`;
  const me = sgCur = { eng: null, el, folder: o.folder || null, vol: v0, blob: {}, svT: 0, mrT: 0 }, alive = () => sgCur === me && !me.eng.isDead();
  const blob = (k) => (me.blob[k] ||= (o.readBlob || readBlob)(ids[k], false, true).catch((e) => { delete me.blob[k]; throw e; }));   // (12/13 곡 공유) 받은 곡은 서버를 거쳐 받음(o.readBlob)
  const AN = songWebApply(o.analysis && o.analysis.key ? o.analysis : null, o), CHORDS = AN && Array.isArray(AN.chords) && AN.chords.length ? AN.chords : null; let keyN = 0, keyWant = 0, keyBusy = false, kd = o.keys || {}, kReq = Array.isArray(o.keyReq) ? o.keyReq.slice() : [];
  if (CHORDS) Q("dkWv").style.height = "152px";
  let ED = JSON.parse(JSON.stringify(o.edits && typeof o.edits === "object" ? o.edits : {}));
  const bmark = (e) => { if (AN && AN._bars && e && typeof e === "object") e.bm = 1; return e; };   // (11/22) 2박 마디 기준으로 고친 마디 표시
  if (AN) { AN._sndEnd = songSoundEnd(o.wave, o.dur); }   // (11/27 사용자 '곡 끝 남은 구간을 늘임 마디로') 소리가 끝나는 시각(파형) — 마지막 박 뒤에 남은 소리는 늘임 마디로
  if (AN) { delete AN._bars; const eds = Object.values(ED || {}).filter((e) => e && typeof e === "object"), hasSec = Array.isArray(o.sections) && o.sections.length;   // (11/22 검토) 마디 목록은 song.json bars에 저장 · 고친 뒤엔 그대로 고정(가사 정렬이 다시 만들어져도 마디 번호가 안 밀리게)
    if (eds.length || (hasSec && Array.isArray(o.bars) && o.bars.length)) { if (Array.isArray(o.bars) && o.bars.length) AN._bars = o.bars; }   // 4박 기준으로 이미 고친 곡(bars 없음)은 4박 그대로
    else if (hasSec) { try { const bs = songChordBars(AN); if (bs) { const S4 = o.sections.map((x) => [songBarOfBeat({ _bars: bs, beats: AN.beats }, (AN.down || 0) + songMeter(AN) * (+x[0])), String(x[1])]);   // (11/28 편지) 구간 이름만 붙인 곡(직접 고친 코드·가사 없음)도 마디 바로잡기 — 4박 기준 구간 번호를 새 마디 번호로 옮겨 저장
        AN._bars = bs; o.sections = S4; try { o.onBars && o.onBars(bs); o.onSections && o.onSections(S4); } catch {} } } catch {} }
    else { try { const bs = songChordBars(AN); if (bs) AN._bars = bs; } catch {} } }
  let M0 = AN ? songMeasures(AN, 0, null) : []; let LE = CHORDS ? songLaneEvents(AN, CHORDS, ED, M0) : [];   // 코드 고침은 프롬프터와 같은 기록(ED)
  const saveED = () => { clearTimeout(me.edT); me.edT = setTimeout(() => { me.edT = 0; try { o.onEdits && o.onEdits(ED); } catch {} }, 700); };
  let rate = 1, rep = false, A = null, B = null, vp = 0, lastP = 0, lastT = 0, raf = 0, drag = null, glide = null, wave = o.wave && o.wave.mr && o.wave.voc ? o.wave : null, mrV = m0;
  const eng = me.eng = stretchEngine({ vol: v0, boost: boostPref2(), html: true, focus: (on, lost) => Brand.focusHold?.("song", on, lost), onPause: () => { if (alive()) { Q("sgPb").textContent = "▶"; kick_(); } }, fetchBuf: async (k) => (await blob(k)).arrayBuffer(),
    onTick: (E) => { if (!alive()) return; if (!el.isConnected) return songDestroy(); Q("sgT0").textContent = mmss(E.pos()); },
    onEnd: () => { if (!alive()) return; Q("sgPb").textContent = "▶"; Q("sgT0").textContent = "0:00"; vp = 0; draw();
      if (rep) setTimeout(() => { if (alive()) Q("sgPb").onclick(); }, 150); } });
  function boostPref2() { try { return localStorage.getItem("jk_stemBoost") !== "0"; } catch { return true; } }
  const dur = () => eng.dur() || +o.dur || 0, cv = Q("dkCv"), g = cv.getContext("2d");
  const draw = () => {
    if (!alive() || !cv.isConnected) return; const dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const pps = DK_PPS / rate, cx = W / 2, t0 = vp - cx / pps, t1 = vp + cx / pps, bw = Math.max(1, DK_STEP * pps - 0.6), top0 = CHORDS ? 26 : 0, lh = (H - top0) / 2, LT = cvLt(), lanes = [["voc", top0 + lh * 0.5, LT ? "#2f6fe0" : "#ffb86b"], ["mr", top0 + lh * 1.5, LT ? "#6f93d8" : "#9cc3ff"]], half = lh * 0.42, GRID = LT ? "#dde3ed" : "#363c45", PINK = LT ? "#d6338a" : "#ff6fb5";
    if (A != null || B != null) { const xa = cx + ((A ?? B) - vp) * pps, xb = cx + ((B ?? A) - vp) * pps; if (A != null && B != null) { g.fillStyle = LT ? "rgba(214,51,138,.10)" : "rgba(255,111,181,.16)"; g.fillRect(Math.min(xa, xb), 0, Math.abs(xb - xa), H); } }
    for (const [k, y, col] of lanes) {
      g.fillStyle = GRID; g.fillRect(0, y, W, 1);
      const s = wave && wave[k]; if (!s) continue;
      for (let i = Math.max(0, Math.floor(t0 / DK_STEP)), e = Math.min(s.length - 1, Math.ceil(t1 / DK_STEP)); i <= e; i++) {
        const h = Math.max(1, (s.charCodeAt(i) - 48) / 63 * half), x = cx + (i * DK_STEP - vp) * pps; g.fillStyle = (i + 1) * DK_STEP <= vp ? col : (LT ? "#c3ccd9" : "#59626f"); g.fillRect(x, y - h, bw, h * 2);
      }
    }
    if (CHORDS) { g.font = "700 15px system-ui"; g.textBaseline = "alphabetic"; const put = [];   // (11/14 사용자 '코드 겹치지 않게') 왼쪽 끝에 붙는 글자는 다음 코드 앞까지만, 겹치면 지금 코드를 우선해서 나머지는 숨김
      for (let i = 0; i < LE.length; i++) { const E = LE[i], x = cx + (E.t - vp) * pps, xn = i + 1 < LE.length ? cx + (LE[i + 1].t - vp) * pps : W + 40; if (xn < -10 || x > W) continue;
        const on = vp >= E.t && (i + 1 >= LE.length || vp < LE[i + 1].t), nm = songChordName(E.name, keyN); g.font = "700 15px system-ui"; let w = g.measureText(nm).width, fs = 15;
        let tx = x + 3; if (tx < 2 && on) tx = Math.max(Math.min(2, xn - w - 4), x + 3);   // (12/27 사용자 영상 '코드가 퇴장하지 않고 남아있음') 왼쪽 끝에 붙여 두는 건 지금 울리는 코드만 — 끝난 코드는 그대로 흘러 나감
        const avail = xn - tx - 4; if (w > avail) { fs = Math.max(10, Math.floor(15 * avail / w)); g.font = `700 ${fs}px system-ui`; w = g.measureText(nm).width; }   // (11/28 사용자 '스크롤하면 긴 코드 이름이 보였다 안 보였다') 숨기지 않고 다음 코드 앞까지 글자를 줄임(최소 10px)
        g.fillStyle = LT ? "#c9d2e0" : "#363c45"; g.fillRect(x, 3, 1, 20);
        put.push({ nm, tx, r: Math.min(tx + w, xn - 2), on, f: E.f, fs, xn }); }
      for (const q of put) { g.save(); g.beginPath(); g.rect(q.tx - 1, 0, Math.max(0, q.xn - q.tx - 1), 26); g.clip(); g.font = `700 ${q.fs}px system-ui`;   // 그래도 넘치면 다음 코드 선 앞에서 잘라 보임(겹치지 않게)
        g.fillStyle = LT ? (q.f === 1 ? (q.on ? "#0f7a3c" : "#4c9a6a") : q.f === 2 ? (q.on ? "#6a2fc0" : "#8f72c4") : (q.on ? "#2f6fe0" : "#5f6b7c")) : q.f === 1 ? (q.on ? "#8dffb0" : "#5fbf80") : q.f === 2 ? (q.on ? "#d9b8ff" : "#a287d0") : (q.on ? "#ffd27a" : "#9a8a5a"); g.fillText(q.nm, q.tx, 18); g.restore(); } }
    for (const [v, lab] of [[A, "A"], [B, "B"]]) if (v != null) { const x = cx + (v - vp) * pps; if (x < -2 || x > W + 2) continue; g.fillStyle = PINK; g.fillRect(x - 1, 0, 2, H); g.font = "700 13px system-ui"; g.fillText(lab, x + 4, 14); }
  };
  const frame = () => { raf = 0; if (!alive()) return;
    if (!drag && !glide) { const p = eng.pos(), n = performance.now(); if (p !== lastP) { lastP = p; lastT = n; } vp = eng.isPlaying() ? lastP + Math.min(0.3, (n - lastT) / 1000 * rate) : p; }
    draw(); if (eng.isPlaying() || drag || glide) raf = requestAnimationFrame(frame); };
  function kick_() { if (!raf && alive()) raf = requestAnimationFrame(frame); }
  me.dispose = () => { cancelAnimationFrame(raf); raf = 0; glide = null; clearTimeout(me.keyT); try { lpStop(); } catch {} if (me.edT) { clearTimeout(me.edT); me.edT = 0; try { o.onEdits && o.onEdits(ED); } catch {} } try { me.pr && me.pr.remove(); } catch {} };
  const paintVol = () => { Q("sgVv").textContent = me.vol + "%"; Q("sgVol").value = me.vol; el.querySelectorAll("[data-sgv]").forEach(b => b.classList.toggle("on", +b.dataset.sgv === me.vol)); try { me.onVol && me.onVol(); } catch {} };
  const setVol = (v) => { me.vol = Math.max(0, Math.min(100, Math.round(v))); eng.setVol(me.vol); paintVol(); clearTimeout(me.svT); me.svT = setTimeout(() => { try { o.onVol && o.onVol(me.vol); } catch {} }, 1500); };
  paintVol(); Q("sgT1").textContent = dur() ? mmss(dur()) : "–:–";
  const paintRate = () => { const bpm = +o.bpm; Q("dkSpV").textContent = bpm > 0 ? Math.round(bpm * rate) + " BPM" : pct(rate) + "%"; Q("dkSpN").textContent = bpm > 0 ? `원곡 ${Math.round(bpm)} · ${pct(rate)}%` : "원곡 속도"; Q("dkSpM").disabled = rate <= 0.8 + 1e-6; Q("dkSpP").disabled = rate >= 1.2 - 1e-6; Q("dkRst").classList.toggle("show", Math.abs(rate - 1) > 1e-6 || keyWant !== 0); try { paintDl(); } catch {} };
  // 속도 한 칸 = BPM 1(분석 BPM이 없으면 1%). 한 칸 단위로 맞춰 저장해서 눌러도 안 밀림
  const rStep = () => { const b = +o.bpm; return b > 0 ? 1 / b : 0.01; };
  const setRate = (r) => { const st = rStep(); rate = Math.max(0.8, Math.min(1.2, Math.round(r / st) * st)); if (Math.abs(rate - 1) < st / 2) rate = 1; eng.setRate(rate); paintRate(); draw(); };
  paintRate();
  const sgn = (n) => (n > 0 ? "+" : "") + n,
    // (11/19 사용자) 기타 모드(카포) / 피아노 모드(트랜스포즈): 둘 다 '소리 키 − 화면 코드 모양'의 반음 값 · 모드는 기기에 기억
    modeP = () => (me.mode ||= (() => { try { return localStorage.getItem("sgMode") === "p" ? "p" : "g"; } catch { return "g"; } })()) === "p",
    shiftOf = () => (modeP() ? me.tp || 0 : me.capo || 0),
    shiftNote = () => { const k = shiftOf(), sh = k ? songFlat(songChordName(keyName(keyWant), -k)) : ""; return modeP() ? ` · 🎹 트랜스포즈 ${k ? sgn(k) + " (" + sh + " 모양)" : "0"}` : k ? ` · 카포 ${k} (${sh} 폼)` : ` · 카포 0`; },   /* (11/23 사용자) 카포 번호와 함께 카포 끼고 칠 코드 키(폼)도 */
    shiftBtn = () => (modeP() ? "🎹" + (shiftOf() ? sgn(shiftOf()) : "0") : "카포" + shiftOf()),
    shiftTag = () => (shiftOf() ? (modeP() ? "_트랜스" + sgn(shiftOf()) : "_카포" + shiftOf()) : ""),
    keyName = (n) => songChordName(AN.key + (AN.mode === "minor" ? "m" : ""), n);
  const paintDl = () => { const kk = AN && keyWant ? `${keyName(keyWant)}(${sgn(keyWant)}) 키` : "", rr = Math.abs(rate - 1) > 1e-6 ? `속도 ${pct(rate)}%` : "", tg = [kk, rr].filter(Boolean).join(" · ");   // (11/28 사용자 '여전히 원곡 그대로라 써 있어') 받기 버튼에 받을 키·속도 표시
    el.querySelectorAll("[data-sgd]").forEach((b) => { const sm = b.querySelector("small"); if (sm && !b.disabled) sm.textContent = tg || { mr: "반주만", voc: "목소리만", orig: "그대로" }[b.dataset.sgd]; b.setAttribute("aria-label", `${{ mr: "MR", voc: "보컬", orig: "반주+보컬" }[b.dataset.sgd]} 받기${tg ? " · " + tg : ""}`); }); };   // (11/28 사용자 '원곡이라고 쓰면 안 되고 받기라고') 셋째 버튼 = ⬇ 받기
  const paintKey = () => { if (!AN) { paintDl(); return; } const n = keyWant; paintDl(); Q("dkKeyV").textContent = keyName(n); Q("dkKeyN").textContent = keyBusy || keyN !== keyWant ? "준비 중…" : (n === 0 ? "원곡 키" : `원곡 ${keyName(0)} · ${sgn(n)}반음`) + shiftNote() + (n !== 0 && eng && eng.engine && eng.engine() !== "파일" ? ` · ${eng.engine()}` : "");   // (12/10) 키 바꾼 엔진(R3/Signalsmith) 표시
    Q("dkKeyM").disabled = n <= -6; Q("dkKeyP").disabled = n >= 6; Q("dkRst").classList.toggle("show", Math.abs(rate - 1) > 1e-6 || n !== 0); };
  const getFiles = async (n) => { const f = n === 0 ? { mr: ids.mr, voc: ids.voc } : kd[n] || kd[String(n)]; me.kb ||= {}; return (me.kb[n] ||= (async () => { const [a, b] = await Promise.all([n === 0 ? blob("mr") : readBlob(f.mr, false, true), n === 0 ? blob("voc") : readBlob(f.voc, false, true)]); return [await a.arrayBuffer(), await b.arrayBuffer()]; })().catch((e) => { delete me.kb[n]; throw e; })); };
  const applyKey = async () => { if (keyBusy) return; keyBusy = true; paintKey();
    try { while (alive() && keyN !== keyWant) { const n = keyWant; if (n !== 0 && !(kd[n] || kd[String(n)])) break; await load(); const [a, b] = await getFiles(n); if (!alive()) return; await eng.swap(a.slice(0), b.slice(0)); keyN = n; autoCapo(); draw(); } }
    catch (e) { if (alive() && e.message !== "stale") { keyWant = keyN; toast("키를 바꾸지 못했어요: " + errMsg(e)); } } finally { keyBusy = false; if (alive()) paintKey(); } };
  const keyPoll = () => { clearTimeout(me.keyT); if (!alive() || keyN === keyWant || !o.fetchD) return; me.keyT = setTimeout(async () => { try { const d = await o.fetchD(); kd = d.keys || kd; if (kd[keyWant] || kd[String(keyWant)]) { applyKey(); return; } } catch {} keyPoll(); }, 12000); };
  // (11/19 사용자) 키를 바꾸면 그 키에서 코드 치기 가장 편한 카포 위치를 자동으로 골라 코드·키 표시를 바꿈. 선생님이 '카포 해제'를 눌렀으면(capoOff) 다시 직접 고를 때까지 자동은 쉼
  const autoCapo = () => { if (!AN) return; const P = modeP(); if (P ? me.tpOff : me.capoOff) return; let k = 0;
    try { const M = songApplyEdits(songMeasures(AN, keyN, o.lyrics, o.wave && o.wave.voc, o.lyrics_words), ED, keyN); if (P) { const R = songPianoShift(M); if (R) k = R.best[0].t; } else { const R = songCapoBest(M); if (R) k = R.best[0].capo; } } catch { return; }
    if (k === shiftOf()) return; if (P) me.tp = k; else me.capo = k; try { me.onCapo && me.onCapo(); } catch {} paintKey();
    try { toast(P ? `🎹 트랜스포즈 ${k ? sgn(k) : "0"} 자동 · ${songFlat(songChordName(keyName(keyWant), -k))} 모양` : k ? `카포 ${k}프렛 자동 · ${songFlat(songChordName(keyName(keyWant), -k))} 폼` : "카포 없이 쳐도 편한 키예요"); } catch {} };
  const setKey = async (n) => { if (!AN) return; keyWant = Math.max(-6, Math.min(6, n)); paintKey();
    // 앱에서 바로(고음질 실시간 변환): 서버가 만든 키 파일 없이 반음만 바꿈. 안 되는 기기·긴 곡은 아래 예전 방식(키 파일)으로
    try { await load(); } catch { if (alive()) { keyWant = keyN; paintKey(); } return; } if (!alive()) return;
    if (eng.canKey && eng.canKey()) { eng.setKey(keyWant); keyN = keyWant; autoCapo(); paintKey(); draw(); return; }
    if (o.bv && keyWant !== 0) { keyWant = keyN; paintKey(); toast("이 기기에선 코러스 남긴 반주의 키를 바꿀 수 없어요 · 코러스 남기기를 끄면 키를 바꿀 수 있어요"); return; }   // (12/10 코덱스 P1) 서버 키 파일은 원래 반주라 코러스가 빠짐
    if (keyWant === 0 || kd[keyWant] || kd[String(keyWant)]) { applyKey(); return; }
    if (!kReq.includes(keyWant)) { kReq.push(keyWant); try { o.onKeyReq && o.onKeyReq(kReq); } catch {} }
    paintKey(); keyPoll(); };
  if (AN) { paintKey(); Q("dkKeyM").onclick = () => setKey(keyWant - 1); Q("dkKeyP").onclick = () => setKey(keyWant + 1); dblTap(Q("dkKeyV").parentElement, () => setKey(0)); }
  const paintAB = () => { Q("dkAB").textContent = A != null && B != null ? `${mmss1(A)} ~ ${mmss1(B)}` : A != null ? `시작 ${mmss1(A)} · 끝을 정해 주세요` : B != null ? `끝 ${mmss1(B)} · 시작을 정해 주세요` : ""; Q("dkA").textContent = A != null ? `시작 ${mmss(A)}` : "시작"; Q("dkB").textContent = B != null ? `끝 ${mmss(B)}` : "끝";
    const on = A != null && B != null; Q("dkLoop").classList.toggle("on", on); Q("dkLoop").setAttribute("aria-pressed", on); eng.setLoop(on ? A : NaN, on ? B : NaN); draw(); };
  let loadP = null;
  // (11/19 사용자 '처음 재생 누르면 대기가 걸리는데 팝업') 처음 재생에서 곡 불러오는 동안 가운데 팝업(0.25초 넘게 걸릴 때만 · 몇 초째인지 표시)
  const busyPop = (title, sub) => { let box = null, t0 = Date.now(), iv = 0; globalThis.__quiet = (globalThis.__quiet || 0) + 1; let qd = false; const tm = setTimeout(() => {   // (11/24 사용자 '로딩 팝업 연달아 2번') 이 창이 떠 있는 동안 공통 '불러오는 중'은 안 띄움 · (11/26 고침) 아래 줄이 이 주석 뒤에 붙어 꺼져 있었음
      box = document.createElement("div"); box.className = "dkBusy"; box.setAttribute("role", "status"); box.setAttribute("aria-live", "polite");
      box.innerHTML = `<div class="dkBusyC"><div class="dkSpin" aria-hidden="true"></div><b></b><span></span><small></small></div>`; box.querySelector("b").textContent = title; box.querySelector("span").textContent = sub; document.body.appendChild(box);
      const up = () => { const q = box && box.querySelector("small"); if (q) q.textContent = Math.floor((Date.now() - t0) / 1000) + "초째"; }; up(); iv = setInterval(up, 1000); }, 250);
    return { close: () => { clearTimeout(tm); clearInterval(iv); if (box) box.remove(); box = null; if (!qd) { qd = true; globalThis.__quiet = Math.max(0, (globalThis.__quiet || 1) - 1); } } }; };
  const load = () => loadP ||= (async () => { Q("sgPb").textContent = "…"; Q("sgT1").textContent = "준비 중…"; const pop = busyPop("곡 불러오는 중이에요", "처음 재생할 때만 걸려요 · 잠시만요");
    try { await eng.load(); } catch (e) { loadP = null; if (alive()) { Q("sgPb").textContent = "▶"; Q("sgT1").textContent = dur() ? mmss(dur()) : "–:–"; } throw e; } finally { pop.close(); }
    if (alive()) { Q("sgT1").textContent = mmss(eng.dur()); eng.setRate(rate); eng.setMrVol(mrV); draw(); wavePrep(); } })();
  const wavePrep = async () => {   // 파형이 없으면 한 번 만들어 둠(재생엔 영향 없게 소리 장치 없이·재생 시작 뒤에)
    if (wave) { Q("dkWE").remove(); return; }
    try { const [a, b] = await Promise.all([blob("mr").then(x => x.arrayBuffer()), blob("voc").then(x => x.arrayBuffer())]); if (!alive()) return;
      const mrS = await songPeaks(a), vocS = await songPeaks(b); if (!alive()) return; wave = { s: DK_STEP, mr: mrS, voc: vocS }; Q("dkWE")?.remove(); draw(); try { o.onWave && o.onWave(wave); } catch {} try { me.onCapo && me.onCapo(); } catch {} }
    catch { if (alive()) { const w = Q("dkWE"); if (w) w.textContent = "파형을 못 만들었어요 · 소리는 그대로 들려요"; } }
  };
  if (wave) Q("dkWE").remove();
  const seekTo = async (t) => { await load(); if (!alive()) return; t = Math.max(0, Math.min(t, Math.max(0, eng.dur() - 0.1))); await eng.seek(t); vp = lastP = t; lastT = performance.now(); Q("sgT0").textContent = mmss(t); draw(); };
  Q("sgPb").onclick = async () => {
    try { eng.unlock(); } catch {}
    try {
      if (eng.isPlaying()) { eng.pause(); Q("sgPb").textContent = "▶"; kick_(); return; }
      await load(); if (!alive()) return;
      pauseOthers("song"); await eng.play(); if (alive()) { Q("sgPb").textContent = "❚❚"; kick_(); }
    } catch (e) { if (e.message !== "stale" && alive()) { Q("sgPb").textContent = "▶"; Q("sgT1").textContent = me.eng.dur() ? mmss(me.eng.dur()) : "–:–"; toast(e.message === "blocked" ? "소리가 막혔어요 · 주황 ▶를 한 번 더 눌러 주세요" : "원곡을 못 불러왔어요: " + errMsg(e)); } }
  };
  const cur = () => (eng.mode() ? eng.pos() : vp);
  Q("dkHome").onclick = () => seekTo(0); Q("dkBk").onclick = () => seekTo(cur() - 5); Q("dkFw").onclick = () => seekTo(cur() + 5);
  Q("dkEnd").onclick = async () => { await load(); if (!alive()) return; eng.pause(); Q("sgPb").textContent = "▶"; await seekTo(eng.dur() - 0.5); };
  // ── TV 프롬프터(시안 D): 검정 바탕·노란 코드·흰 가사 · 마디 칸+박 번호+코드 유지 밑줄 · 마디를 톡 하면 그 마디로 이동
  const openPrompter = () => {
    if (!CHORDS || document.getElementById("dkPr")) return;
    const d = document.createElement("div"); d.id = "dkPr"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "TV 프롬프터");
    let SEC = Array.isArray(me.sec || o.sections) ? (me.sec || o.sections).map((x) => [+x[0], String(x[1])]) : [];
    const meas = () => showM(baseMeas()); let M = meas(), mKey = keyN, SL = songSecList(M.length, SEC.length ? SEC : autoSec());
    d.innerHTML = `<div class="prTop"><button type="button" class="prPlay" id="prPlay" aria-label="재생 또는 일시정지">▶</button><div class="prT"><b id="prTitle"></b><span id="prSub"></span></div>
      <div class="prVo"><small>보컬</small><input type="range" id="prVol" min="0" max="100" aria-label="보컬 소리"><b id="prVv"></b></div>
      <div class="prKt"><div class="prKg"><small>키</small><button type="button" id="prKm" aria-label="키 한 음 내리기">−</button><b id="prKv">–</b><button type="button" id="prKp" aria-label="키 한 음 올리기">＋</button></div><div class="prKg"><small>속도</small><button type="button" id="prSm" aria-label="속도 1 내리기">−</button><b id="prSv">–</b><button type="button" id="prSp" aria-label="속도 1 올리기">＋</button></div></div>
      <button type="button" class="prBtn prLvB" id="prLv" aria-pressed="false" aria-label="라이브 모드(음원 없이 박만 셈)">🎤 라이브</button><button type="button" class="prBtn" id="prCp" aria-label="카포 추천">카포0</button><button type="button" class="prBtn" id="prPdf" aria-label="PDF로 저장">PDF</button><button type="button" class="prX" id="prX" aria-label="닫기">✕</button></div>
      <div class="prTl"><span id="prT0">0:00</span><div class="prSg"><div class="prSgs" id="prSgs"></div><input type="range" id="prSeek" min="0" max="1000" step="1" value="0" aria-label="곡 전체 위치"></div><span id="prT1">–:–</span><div class="prPg"><button type="button" id="prPv" aria-label="이전 쪽">◀</button><span id="prPn"></span><button type="button" id="prNx" aria-label="다음 쪽">▶</button></div></div>
      <div class="prGrid" id="prGrid"></div>
      <div class="prLvBar" id="prLvBar" hidden><button type="button" id="prLvPv" aria-label="앞 마디">◀ 마디</button><button type="button" id="prLvGo" aria-label="멈춤 또는 출발">▶ 출발</button><button type="button" class="big" id="prLvSn" aria-label="밴드 첫 박에 누르기">⤓ 첫 박</button><button type="button" id="prLvNx" aria-label="뒷 마디">마디 ▶</button><span id="prLvInfo">스페이스: 출발 · 연주 중 4번↑ 연타 = 템포 · 길게 = 멈춤 · →← 반 박 · ↓↑ 한 줄 · 마디 클릭 = 그 마디로</span></div>`;
    d.querySelector("#prTitle").textContent = o.name || "곡";
    let live = false, liveRun = false, liveT = 0, liveLast = 0, liveSnap = null, wakeL = null;   // (11/22 사용자 'TV에 바로 코드악보를 쏘고 조종맨은 템포감만') 라이브 모드: 음원 없이 가상 시계(녹음 시간축)로 진행 · 속도 버튼 = 라이브 템포
    let ROWS = 4; const PER = () => ROWS * 4;   // (11/22 사용자 'TV 화면은 4줄로 고정') 가로 = 한 쪽 4줄 · (11/22 사용자 '세로는 PDF처럼') 세로 = 칸 비율을 PDF처럼 두고 들어가는 만큼 줄 수를 늘림
    let half = false;   // (11/22 사용자 'TV는 한 쪽씩 넘어가니…') 반 쪽 넘김: 재생이 아래 두 줄에 들어서면 이미 연주한 위 세 줄을 다음 쪽 첫 세 줄로 미리 바꿔 보여 줌
    let needFit = false, pg = 0, lastPg = -1, on = -1, raf2 = 0, wl = null, edit = false, sel = -1, sd = false, lastSi = -1, flT = 0, sv = 0, fl = -1;
    const pages = () => Math.max(1, Math.ceil(M.length / PER())), $ = (s) => d.querySelector(s);
    let playSelTV = false;   // (11/22) TV도 같은 규칙: 수정 직후 한 번만 고른 마디 첫 박부터
    const save = () => { playSelTV = true; me.sec = SEC; clearTimeout(sv); sv = setTimeout(() => { try { o.onEdits && o.onEdits(ED); } catch {} try { o.onSections && o.onSections(SEC); } catch {} }, 700); };
    const flush = () => { if (sv) { clearTimeout(sv); sv = 0; try { o.onEdits && o.onEdits(ED); } catch {} try { o.onSections && o.onSections(SEC); } catch {} } };
    const paintEd = () => {};   // (11/22 사용자 '수정 버튼 굳이 필요?') 수정 모드 버튼 없앰 — 칸 길게 누르기 = 수정(A4와 같음)
    const buzz = (si) => { try { if (navigator.vibrate) navigator.vibrate(20); } catch {} fl = si; paintSegs(); clearTimeout(flT); flT = setTimeout(() => { fl = -1; paintSegs(); }, 350); };
    const paintSegs = () => { const cur = songSecAt(SL, Math.max(0, on)), R = $("#prSgs"); if (R.children.length !== SL.length) { R.textContent = ""; SL.forEach((s, k) => { const b = document.createElement("button"); b.type = "button"; b.style.flex = Math.max(1, s.len) + " 1 0"; b.onclick = () => { const m = M[s.start]; if (m) { if (me.isLive && me.isLive()) me.liveTap(s.start === 0 ? 0 : m.t0); else seekTo(m.t0); buzz(k); } };   /* 라이브 중엔 가상 시계를 그 구간으로 */ R.appendChild(b); }); }
      SL.forEach((s, k) => { const b = R.children[k]; b.textContent = (fl === k ? "📳 " : "") + s.name; b.className = (k === cur ? "on " : "") + (fl === k ? "fl" : ""); }); };
    const build = () => { M = meas(); mKey = keyN; SL = songSecList(M.length, SEC.length ? SEC : autoSec()); pg = Math.max(0, Math.min(pg, pages() - 1)); const G = $("#prGrid"); G.textContent = ""; $("#prSgs").textContent = ""; $("#prPn").textContent = `${pg + 1}/${pages()}쪽`;
      const secName = {}; SL.forEach((s) => { secName[s.start] = s.name; });
      for (let r = 0; r < ROWS; r++) { const row = document.createElement("div"); row.className = "prRow"; const pr = half && r < ROWS - 2 && pg + 1 < pages() ? pg + 1 : pg; if (pr !== pg) { row.classList.add("prNx"); if (r === ROWS - 3) row.classList.add("prNxEnd"); }
        for (let k = 0; k < 4; k++) { const i = pr * PER() + r * 4 + k, m = M[i], c = document.createElement("div"); c.className = "prM"; if (!m) { c.classList.add("prE"); row.appendChild(c); continue; } c.dataset.i = i; if (ep && i === sel) c.classList.add("sel");
          const no = document.createElement("span"); no.className = "prNo"; no.textContent = m.no; if (secName[i]) { const sb = document.createElement("b"); sb.textContent = "[" + secName[i] + "]"; no.appendChild(sb); } c.appendChild(no);
          const nb = Math.max(1, m.beats || 4), U = 100 / nb;   // (11/22) 2박 마디는 칸 안을 2박으로 나눔
          if (nb !== 4) { const t = document.createElement("b"); t.className = "prB2"; t.textContent = nb + "박"; no.appendChild(t); }
          if (m.rit) { const t = document.createElement("b"); t.className = "prB2"; t.textContent = "rit."; no.appendChild(t); }
          if (m.hold) { const t = document.createElement("b"); t.className = "prB2"; t.textContent = "늘임"; no.appendChild(t); }
          for (let b = 0; b < nb; b++) { const t = document.createElement("span"); t.className = "prBt" + (b === 0 ? " p1" : ""); t.style.left = b * U + "%"; t.textContent = b + 1; c.appendChild(t); if (nb === 4 && b === 2) { const l = document.createElement("span"); l.className = "prLn"; l.style.left = "50%"; c.appendChild(l); } }
          for (const ch of m.chords) { const e = document.createElement("span"); e.className = "prCh"; e.style.left = `calc(${ch.b * U}% + .4em)`; songChordFill(e, ch.name); c.appendChild(e);
            const u = document.createElement("span"); u.className = "prUl"; u.style.left = `calc(${ch.b * U}% + .4em)`; u.style.width = `calc(${ch.len * U}% - .9em)`; c.appendChild(u); }
          if (m.lyChunks && m.lyChunks.length > 1) m.lyChunks.forEach((t, k, a) => { const e = document.createElement("span"); e.className = "prLy"; e.dataset.b = "0"; e.dataset.ck = k === 0 ? "F" : k === a.length - 1 ? "L" : "M"; e.style.left = ".4em"; e.textContent = t; c.appendChild(e); });   /* (11/23) | 덩어리: 앞은 왼쪽 · 뒤는 오른쪽 끝 */
          else for (const y of m.lyrics) { const e = document.createElement("span"); e.className = "prLy"; e.dataset.b = y.b * 4 / nb; e.style.left = `calc(${y.b * U}% + .4em)`; e.textContent = y.text; c.appendChild(e); }
          if (m.edited && ep) { const e = document.createElement("span"); e.className = "prEg"; e.textContent = "수정됨"; c.appendChild(e); }
          const hd = document.createElement("span"); hd.className = "prHd"; c.appendChild(hd); cellGesture(c, { tap: () => { if (me.isLive && me.isLive()) { me.liveJump(i === 0 ? 0 : m.t0); return; } if (ep) { if (i !== sel) openEdit(i); return; } tapCell(i === 0 ? 0 : m.t0); }, dbl: () => { if (!(me.isLive && me.isLive())) playFrom(i === 0 ? 0 : m.t0); }, long: () => { if (!(me.isLive && me.isLive())) openEdit(i); } });   /* 라이브 중 칸 터치는 무시(오터치 사고 방지) */ row.appendChild(c); }
        G.appendChild(row); }
      on = -1; needFit = true; paintSegs(); };
    const fitU = () => { const G = d.querySelector("#prGrid"); if (!G) return; G.style.removeProperty("--u"); const c = G.querySelector(".prM:not(.prE)") || G.querySelector(".prM"); if (!c) return; const H = c.clientHeight, Wc = c.clientWidth, u = Math.min(window.innerWidth / 100, window.innerHeight * 0.016); if (H && Wc) G.style.setProperty("--u", Math.min(H / 9.9, Wc / 22).toFixed(2) + "px"); else if (H && H < u * 9.9) G.style.setProperty("--u", (H / 9.9).toFixed(2) + "px"); };   // 4줄 보기: 칸이 커진 만큼 글씨도 키움(가로 폭 한도)   // (11/21 사용자 'TV 화면에서 가사가 가려짐') 줄 높이가 모자라면 코드·가사 크기를 줄 높이에 맞춰 줄임(가사 줄이 칸 아래로 잘리지 않게)
    const fit = () => { needFit = false; fitU(); d.querySelectorAll(".prM").forEach((c) => { const L = [...c.querySelectorAll(".prLy")]; if (!L.length) return; const W = c.clientWidth, gap = 10, pad = 8; L.forEach((e) => { e.style.fontSize = ""; });
      const lay = (sh = 0) => { let x = 0; L.forEach((e) => { const ck = e.dataset.ck, l = ck === "L" ? Math.max(W - pad - e.offsetWidth, x) : ck === "M" ? Math.max((W - e.offsetWidth) / 2, x) : Math.max(+e.dataset.b / 4 * W + pad - sh, x, pad); e.style.left = l + "px"; x = l + e.offsetWidth + gap; }); return x - gap; }; let end = lay();
      if (end > W - 4) end = lay(end - (W - 4));   // (11/22) 칸을 넘으면 글자를 줄이기 전에 먼저 시작 자리를 앞으로 당김(못갖춘마디 가사가 칸 밖으로 잘리던 것)
      if (end > W - 4) { const base = parseFloat(getComputedStyle(L[0]).fontSize), r = Math.max(0.55, (W - 4 - pad) / Math.max(1, end - pad)); L.forEach((e) => { e.style.fontSize = base * r + "px"; }); lay(1e6); } }); };
    const sub = () => { $("#prSub").textContent = `${o.artist ? o.artist + " · " : ""}${keyLabel()} · ${+o.bpm > 0 ? Math.round(+o.bpm * rate) + " BPM" : songSig(AN) + "박(추정)"}${songMeter(AN) !== 4 ? " · " + songSig(AN) : ""}`; };
    // 직접 수정: 마디를 누르면 코드·가사·구간 이름 입력창이 위/아래에 뜸
    let ep = null;
    const closeEdit = () => { sel = -1; if (ep) { ep.remove(); ep = null; } d.querySelectorAll(".prM.sel").forEach((e) => e.classList.remove("sel")); };
    const openEdit = (i) => { const m = M[i]; if (!m) return; closeEdit(); sel = i; d.querySelectorAll(".prM.sel").forEach((e) => e.classList.remove("sel")); const cell = d.querySelector(`.prM[data-i="${i}"]`); if (cell) { cell.classList.add("sel"); if (!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) { cell.classList.remove("pop"); void cell.offsetWidth; cell.classList.add("pop"); setTimeout(() => cell.classList.remove("pop"), 650); } }   // (11/22) 고른 칸이 살짝 튀어오름
      ep = document.createElement("div"); ep.className = "prEp"; const row = Math.floor((i % PER()) / 4), grid = $("#prGrid");
      if (row >= ROWS - 2) ep.style.top = grid.offsetTop + "px"; else ep.style.bottom = "1.6vh";
      ep.innerHTML = `<div class="eh"><b>${m.no}마디 수정</b><span>코드는 띄어쓰기로 입력 · <u>D</u> = 한 마디 1코드 · <u>Bm Em</u> = 1·3박 · <u>G A@2</u> = 박 지정</span><div class="sp"><button type="button" class="prBtn" id="prRs">되돌리기</button><button type="button" class="prBtn on" id="prOk">완료</button></div></div>
        <div class="er"><label for="prCi">코드</label><input type="text" id="prCi" autocomplete="off" autocapitalize="off" spellcheck="false"><div class="hint" id="prCh"></div></div>
        <div class="er"><label for="prLi">가사</label><input type="text" id="prLi" autocomplete="off"><button type="button" class="small ghost" id="prLbar" title="커서 자리에 | 넣기 — | 앞은 마디 왼쪽, 뒤는 오른쪽 끝">｜</button><label for="prSi" style="min-width:0">구간 이름</label><input type="text" id="prSi" placeholder="예: 1절 · 비우면 해제" autocomplete="off"></div>
        <div class="er lyMv" aria-label="가사 마디 경계 옮기기"><label>가사 경계</label><span class="nb" id="prLp"></span><button type="button" class="prBtn" id="prLs" title="이 마디 첫 글자(낱말)를 앞 마디 끝으로">⟵ 보내기</button><button type="button" class="prBtn" id="prLg" title="앞 마디 끝 글자(낱말)를 이 마디 앞으로">가져오기 ⟶</button><i></i><button type="button" class="prBtn" id="prRg" title="뒷 마디 첫 글자(낱말)를 이 마디 끝으로">⟵ 가져오기</button><button type="button" class="prBtn" id="prRs2" title="이 마디 끝 글자(낱말)를 뒷 마디 앞으로">보내기 ⟶</button><span class="nb" id="prRn"></span><button type="button" class="prBtn" id="prLu" disabled>↶ 이동 취소</button></div>`;
      d.appendChild(ep); const ci = ep.querySelector("#prCi"), li = ep.querySelector("#prLi"), si = ep.querySelector("#prSi"), hint = ep.querySelector("#prCh"); { const bb = ep.querySelector("#prLbar"); if (bb) bb.onclick = () => songLyBar(li); }
      ci.value = songFmtChords(m.chords); li.value = songLyEditText(m); const cs = SEC.find((x) => x[0] === i); si.value = cs ? cs[1] : "";
      const hintUp = () => { const p = songParseChords(ci.value); hint.style.color = p.bad.length ? "#ff8a80" : "#b8b8b8"; hint.textContent = p.bad.length ? "알 수 없는 입력: " + p.bad.join(" ") : p.ch.length ? p.ch.map((c) => c[0] + "박 " + c[1]).join(" · ") : "코드를 입력하세요"; }; hintUp();
      const ci0 = ci.value, apply = () => { const e = Object.assign({}, ED[i] || {}), p = songParseChords(ci.value); if (ci.value !== ci0) { delete e.auto; delete e.g; if (p.ch.length) e.ch = p.ch.map((c) => [c[0], songChordName(c[1], capoOf() - keyN)]); } e.ly = li.value; ED[i] = bmark(e); save(); refresh(); };
      ci.oninput = () => { hintUp(); apply(); }; li.oninput = apply;
      si.oninput = () => { SEC = SEC.filter((x) => x[0] !== i); if (si.value.trim()) SEC.push([i, si.value.trim()]); save(); refreshSec(); };
      { const txt = (k) => M[k] ? M[k].lyrics.map((y) => y.text).join(" ") : "", undo = [];   // (11/22 사용자 'TV 화면 수정 창에도 가사 이동 버튼') A4 수정 창과 같은 규칙(songLyShift)
        const B = { Ls: ep.querySelector("#prLs"), Lg: ep.querySelector("#prLg"), Rg: ep.querySelector("#prRg"), Rs: ep.querySelector("#prRs2"), Lp: ep.querySelector("#prLp"), Rn: ep.querySelector("#prRn"), U: ep.querySelector("#prLu") };
        const paintMv = () => { const p = txt(i - 1), c = txt(i), n = txt(i + 1), pu = songLyUnits(p), nu = songLyUnits(n);
          B.Lp.textContent = i > 0 ? (pu.length > 3 ? "…" : "") + songLyJoin(pu.slice(-3)) : ""; B.Rn.textContent = i + 1 < M.length ? songLyJoin(nu.slice(0, 3)) + (nu.length > 3 ? "…" : "") : "";
          B.Ls.disabled = i === 0 || !c.trim(); B.Lg.disabled = i === 0 || !p.trim(); B.Rg.disabled = i + 1 >= M.length || !n.trim(); B.Rs.disabled = i + 1 >= M.length || !c.trim(); B.U.disabled = !undo.length; };
        const mv = (a, dir) => { const b = a + 1; if (a < 0 || b >= M.length) return; const r = songLyShift(txt(a), !!M[a].lj, txt(b), dir); if (!r) return;
          undo.push([[a, ED[a] ? JSON.parse(JSON.stringify(ED[a])) : null], [b, ED[b] ? JSON.parse(JSON.stringify(ED[b])) : null]]);
          ED[a] = bmark(Object.assign({}, ED[a] || {}, { ly: r.A, lj: r.jA })); ED[b] = bmark(Object.assign({}, ED[b] || {}, { ly: r.B, lb: 1 })); /* (11/22 사용자 'for를 보냈는데 가운데에 붙음') 경계 이동으로 앞부분이 바뀐 뒷 마디는 맨 왼쪽부터 */ save(); refresh(); li.value = txt(i); paintMv(); try { navigator.vibrate && navigator.vibrate(15); } catch {} };
        B.Ls.onclick = () => mv(i - 1, "L"); B.Lg.onclick = () => mv(i - 1, "R"); B.Rg.onclick = () => mv(i, "L"); B.Rs.onclick = () => mv(i, "R");
        B.U.onclick = () => { const u = undo.pop(); if (!u) return; u.forEach(([k, e]) => { if (e) ED[k] = e; else delete ED[k]; }); save(); refresh(); li.value = txt(i); paintMv(); };
        ep._undoAll = () => { while (undo.length) undo.pop().forEach(([k, e]) => { if (e) ED[k] = e; else delete ED[k]; }); };
        paintMv(); }
      const k = (e) => { if (e.key === "Enter") closeEdit(); }; ci.onkeydown = li.onkeydown = si.onkeydown = k;
      ep.querySelector("#prOk").onclick = closeEdit; ep.querySelector("#prRs").onclick = () => { if (ep._undoAll) ep._undoAll(); delete ED[i]; SEC = SEC.filter((x) => x[0] !== i); save(); build(); closeEdit(); openEdit(i); }; };   // (11/22) 열 때 자동 커서 없음 — 키보드는 칸을 누를 때만
    const refresh = () => { const keep = sel; M = meas(); build(); if (keep >= 0) { const c2 = d.querySelector(`.prM[data-i="${keep}"]`); if (c2) c2.classList.add("sel"); } paintEd(); };
    me.onLyrics = () => { refresh(); }; me.onCapo = () => { refresh(); sub(); paintPk(); };   // 가사를 인터넷에서 찾아오면 바로 반영
    const refreshSec = () => { SL = songSecList(M.length, SEC.length ? SEC : autoSec()); build(); if (sel >= 0) { const c2 = d.querySelector(`.prM[data-i="${sel}"]`); if (c2) c2.classList.add("sel"); } };
    $("#prPv").onclick = () => { pg = Math.max(0, pg - 1); closeEdit(); build(); }; $("#prNx").onclick = () => { pg = Math.min(pages() - 1, pg + 1); closeEdit(); build(); };
    // 보컬 소리 슬라이더 · 곡 전체 위치 슬라이더(구간 경계를 지나면 진동)
    const vv = () => { const v = me.vol; $("#prVol").value = v; $("#prVv").textContent = v === 0 ? "끄기" : v <= 40 ? `가이드 ${v}%` : v + "%"; }; me.onVol = vv; vv(); $("#prVol").oninput = () => setVol(+$("#prVol").value);
    const sk = $("#prSeek"); sk.onpointerdown = sk.ontouchstart = () => { sd = true; }; sk.onchange = () => { sd = false; }; sk.onpointerup = sk.ontouchend = sk.onpointercancel = () => { sd = false; };
    sk.oninput = () => { const t = (+sk.value / 1000) * dur(), q = songBeatPos(AN, t), si = songSecAt(SL, Math.min(M.length - 1, q.m)); if (lastSi >= 0 && si !== lastSi) buzz(si); lastSi = si; seekTo(t); };
    let lastKt = "";   // 키·속도 칸(프롬프터 위쪽): 곡 서랍 카드와 같은 엔진·같은 값을 씀 — 여기서 바꿔도 소리는 바로 바뀜
    const paintPk = () => { $("#prCp").textContent = shiftBtn(); $("#prCp").classList.toggle("on", !!capoOf() || modeP()); $("#prCp").setAttribute("aria-label", modeP() ? "피아노 트랜스포즈 추천" : "카포 추천"); $("#prKv").textContent = AN ? keyName(keyWant) : "–"; $("#prKm").disabled = $("#prKp").disabled = !AN; $("#prSv").textContent = +o.bpm > 0 ? Math.round(+o.bpm * rate) : Math.round(rate * 100) + "%"; };
    { const bar = () => $("#prLvBar"), info = (t) => { const e = $("#prLvInfo"); if (e) e.textContent = t; };
      const wake = async () => { try { if (live && navigator.wakeLock && document.visibilityState === "visible") wakeL = await navigator.wakeLock.request("screen"); } catch {} };
      document.addEventListener("visibilitychange", () => { if (live && d.isConnected) wake(); liveLast = performance.now(); });
      const barNow = () => songBeatPos(AN, liveT), toBar = (k) => { k = Math.max(0, Math.min(M.length - 1, k)); liveT = k === 0 ? 0 : M[k].t0; liveLast = performance.now(); };
      const goLive = (on) => { live = on; const b = $("#prLv"); b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); bar().hidden = !on; d.classList.toggle("live", on); needFit = true;
        if (on) { if (eng.isPlaying()) Q("sgPb").onclick(); liveT = eng.pos(); liveRun = false; liveSnap = null; wake(); info("스페이스: 출발 · 연주 중 4번↑ 연타 = 템포 · 길게 = 멈춤 · →← 반 박 · ↓↑ 한 줄 · 마디 클릭 = 그 마디로"); toast("라이브 모드: 음원 없이 박만 세요 · 속도 −/+ = 라이브 템포"); }
        else { try { wakeL && wakeL.release(); } catch {} wakeL = null; liveRun = false; seekTo(liveT); } paintGo(); };
      const paintGo = () => { const g = $("#prLvGo"); if (g) g.textContent = liveRun ? "❚❚ 멈춤" : "▶ 출발"; };
      const snap = () => { const q = barNow(), m = M[q.m]; if (!m) return; const k = liveRun && q.b >= Math.max(1, m.beats || 4) / 2 ? q.m + 1 : q.m, now = performance.now(); toBar(k);   // 밴드 첫 박에 누름: 화면이 마디 뒤쪽이면 다음 마디, 앞쪽이면 지금 마디 처음
        if (liveSnap && liveRun) { const real = (now - liveSnap.real) / 1000, song = liveT - liveSnap.t; if (real > 1.5 && real < 25 && song > 0) { const r = song / real; if (r > 0.6 && r < 1.6) setRate(Math.max(0.7, Math.min(1.4, rate * 0.5 + r * 0.5))); } }   // 두 번 누른 사이 간격으로 템포 자동 보정(절반만 반영)
        liveSnap = { real: now, t: liveT }; if (!liveRun) { liveRun = true; paintGo(); } songFlash(d.querySelector(`.prM[data-i="${k}"]`)); };
      $("#prLv").onclick = () => goLive(!live);
      $("#prLvSn").onclick = snap; $("#prLvPv").onclick = () => toBar(barNow().m - 1); $("#prLvNx").onclick = () => toBar(barNow().m + 1);
      $("#prLvGo").onclick = () => { liveRun = !liveRun; liveLast = performance.now(); liveSnap = null; paintGo(); };
      const beatLen = () => { const B = AN.beats || []; let lo = 0, hi = B.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (B[mid] <= liveT) lo = mid; else hi = mid - 1; } return { k: lo, len: Math.max(0.2, (B[Math.min(lo + 1, B.length - 1)] - B[lo]) || 0.5), B }; };
      const nudge = (f) => { const b = beatLen(); liveT = Math.max(0, liveT + f * b.len); liveLast = performance.now(); };   // 반 박씩 당기기·늦추기
      let taps = [], spDown = 0, spLong = false, spT = 0;
      const tap = () => { const now = performance.now(); taps = taps.filter((t) => now - t < 2500 * 4).concat(now); if (taps.length > 1 && now - taps[taps.length - 2] > 2500) taps = [now]; taps = taps.slice(-6);   // (11/22 사용자) 스페이스 = 밴드 박자에 맞춘 박자 탭
        const b = beatLen(); if (taps.length >= 4) { const fr = (liveT - b.B[b.k]) / b.len; if (fr < 0.35) liveT = b.B[b.k]; else if (fr > 0.65 && b.k + 1 < b.B.length) liveT = b.B[b.k + 1]; }   // 4번 이상 연타부터: 두드린 순간 = 박(가까운 박에 맞춤) · 한두 번 실수는 무시
        if (taps.length >= 4) { let sum = 0; for (let k = 1; k < taps.length; k++) sum += taps[k] - taps[k - 1]; const per = sum / (taps.length - 1) / 1000, r = b.len / per; if (r > 0.6 && r < 1.6) setRate(Math.max(0.6, Math.min(1.6, r))); }
        info(`박자 탭 ${taps.length}번 · 라이브 템포 ${Math.round((+o.bpm || 0) * rate) || "–"} BPM`); };
      const rowJump = (dir) => { const q = barNow(); toBar((Math.floor(q.m / 4) + dir) * 4); };
      const onKey = (e) => { if (!d.isConnected) { document.removeEventListener("keydown", onKey); return; } if (!live || /input|textarea/i.test((e.target && e.target.tagName) || "")) return;
        const k = e.key; if (k === "Enter") { e.preventDefault(); liveRun = !liveRun; liveLast = performance.now(); liveSnap = null; paintGo(); }   // Enter = 재생 시작·멈춤
        else if (k === " ") { e.preventDefault(); if (e.repeat || spDown) return; spDown = performance.now(); spLong = false; clearTimeout(spT); spT = setTimeout(() => { if (spDown) { spLong = true; liveRun = false; paintGo(); info("멈춤(스페이스 길게) · 스페이스를 짧게 누르면 출발"); } }, 600); }   // (11/22 사용자) 스페이스: 길게 = 멈춤
        else if (k === "ArrowRight") { e.preventDefault(); nudge(0.5); }                     // → = 악보 조금 당기기(반 박)
        else if (k === "ArrowLeft") { e.preventDefault(); nudge(-0.5); }                     // ← = 조금 늦추기
        else if (k === "ArrowDown" || k === "PageDown") { e.preventDefault(); rowJump(1); }  // ↓ = 한 줄 앞으로
        else if (k === "ArrowUp" || k === "PageUp") { e.preventDefault(); rowJump(-1); }     // ↑ = 한 줄 뒤로
        else if (k === "f" || k === "F") { e.preventDefault(); snap(); } };
      document.addEventListener("keydown", onKey);
      const onKeyUp = (e) => { if (!d.isConnected) { document.removeEventListener("keyup", onKeyUp); return; } if (!live || e.key !== " ") return; e.preventDefault(); clearTimeout(spT); const was = spDown; spDown = 0; if (!was || spLong) return;
        if (!liveRun) { liveRun = true; liveLast = performance.now(); taps = []; liveSnap = null; paintGo(); info("출발 · 재생 중 스페이스 4번 이상 연타 = 템포 맞춤 · 길게 = 멈춤"); } else tap(); };   // 짧게: 멈춤이면 출발, 재생 중이면 박자 탭
      document.addEventListener("keyup", onKeyUp);
      me.liveTap = (t) => { liveT = t; liveLast = performance.now(); }; me.liveJump = (t) => { liveT = t; liveLast = performance.now(); liveSnap = null; taps = []; if (!liveRun) { liveRun = true; paintGo(); } songFlash(d.querySelector(`.prM[data-i="${M.findIndex((x) => x.t0 >= t - 0.01)}"]`)); };   /* (11/22 사용자) 라이브 중 마디 클릭 = 그 마디로 점프해 이어 재생 */ me.isLive = () => live; me.liveRunning = () => liveRun; me.livePlay = () => { liveRun = !liveRun; liveLast = performance.now(); liveSnap = null; paintGo(); }; }
    $("#prCp").onclick = () => capoPanel(); $("#prKm").onclick = () => setKey(keyWant - 1); $("#prKp").onclick = () => setKey(keyWant + 1); holdRepeat($("#prSm"), () => setRate(rate - rStep())); holdRepeat($("#prSp"), () => setRate(rate + rStep()));
    dblTap($("#prKv"), () => setKey(0)); dblTap($("#prSv"), () => setRate(1)); paintPk();
    build(); sub(); paintEd();
    const reRows = () => { const G = d.querySelector("#prGrid"); if (!G || !d.isConnected) return; const W = G.clientWidth, H = G.clientHeight, por = window.innerHeight > window.innerWidth * 1.1;
      const n = por && W && H ? Math.max(4, Math.min(12, Math.floor(H / (W * 0.13)))) : 4; if (n === ROWS) return; ROWS = n; half = false; pg = Math.floor(Math.max(0, on) / PER()); lastPg = -1; closeEdit(); build(); needFit = true; };   // 세로: 한 줄 높이 ≈ 화면 폭의 13%(PDF 칸 비율) · 4~12줄
    { let rw = 0; const onRs = () => { if (!d.isConnected) { window.removeEventListener("resize", onRs); return; } clearTimeout(rw); rw = setTimeout(() => { needFit = true; reRows(); }, 150); }; window.addEventListener("resize", onRs); requestAnimationFrame(reRows); }   // 화면을 돌리거나 창 크기가 바뀌면 다시 맞춤
    const tickP = () => { raf2 = 0; if (!d.isConnected || !alive()) return; if (mKey !== keyN) { build(); sub(); } { const kt = keyWant + "|" + keyN + "|" + rate; if (kt !== lastKt) { lastKt = kt; sub(); paintPk(); } } if (needFit) fit();
      const p = eng.pos(), n0 = performance.now(); if (p !== lastP) { lastP = p; lastT = n0; }
      if (live && liveRun) { liveT += Math.min(0.25, Math.max(0, (n0 - liveLast) / 1000)) * rate; if (dur() && liveT >= dur() - 0.05) { liveT = dur() - 0.05; liveRun = false; const g = $("#prLvGo"); if (g) g.textContent = "▶ 출발"; } }   // 라이브: 가상 시계(백그라운드 다녀와도 0.25초 이상 안 뜀) · 끝에서 멈춤
      liveLast = n0;
      const going = live ? liveRun : eng.isPlaying(), tt = live ? liveT : eng.isPlaying() ? lastP + Math.min(0.3, (n0 - lastT) / 1000 * rate) : p, q = songBeatPos(AN, tt), mi = Math.min(M.length - 1, q.m);
      $("#prPlay").textContent = going ? "❚❚" : "▶";
      if (!sd) { sk.value = dur() ? Math.round(Math.max(0, Math.min(1, tt / dur())) * 1000) : 0; lastSi = songSecAt(SL, mi); }
      $("#prT0").textContent = mmss(tt); $("#prT1").textContent = dur() ? mmss(dur()) : "–:–";
      const mp = Math.floor(mi / PER()); if (mp !== lastPg) { lastPg = mp; if (mp !== pg) { pg = mp; half = false; closeEdit(); build(); } }
      { const wantHalf = !ep && going && pg === mp && mi % PER() >= (ROWS - 2) * 4 && pg + 1 < pages(); if (wantHalf !== half) { half = wantHalf; build(); } }   // 반 쪽 넘김(4·5번째 줄 재생 중)
      if (mi !== on) { d.querySelectorAll(".prM.on").forEach((e) => e.classList.remove("on")); const cur = d.querySelector(`.prM[data-i="${mi}"]`); if (cur) cur.classList.add("on"); on = mi; paintSegs(); }
      const cur = d.querySelector(".prM.on .prHd"); if (cur) cur.style.left = Math.min(100, q.b / Math.max(1, (M[mi] && M[mi].beats) || 4) * 100) + "%"; raf2 = requestAnimationFrame(tickP); };
    const stopPlay = () => { document.querySelectorAll(".capoP").forEach((e) => e.remove()); try { eng.pause(); } catch {} try { Q("sgPb").textContent = "▶"; } catch {} };   // 사용자 11/19: 프롬프터 닫기 = 재생도 멈춤
    const ly = typeof Brand !== "undefined" && Brand.layer ? Brand.layer(() => { stopPlay(); cancelAnimationFrame(raf2); flush(); LE = songLaneEvents(AN, CHORDS, ED, M0); draw(); me.onVol = null; me.onLyrics = null; me.onCapo = null; clearTimeout(flT); try { wl && wl.release(); } catch {} try { if (document.fullscreenElement) document.exitFullscreen(); } catch {} try { screen.orientation && screen.orientation.unlock && screen.orientation.unlock(); } catch {} d.remove(); setTimeout(() => { try { if (alive() && el.isConnected && !document.querySelector("#dkSh")) openSheet(); } catch {} }, 350); }) : { close: () => { stopPlay(); flush(); LE = songLaneEvents(AN, CHORDS, ED, M0); draw(); me.onVol = null; me.onLyrics = null; me.onCapo = null; d.remove(); } };   // 뒤로 가기 = 프롬프터만 닫힘
    const pdfBtn = $("#prPdf");   // 사용자 11/14: 프롬프터 PDF 저장(파일명 제목_가수_Key) · 한 쪽 5줄 · 조작 부품 없이 악보만
    pdfBtn.onclick = async () => { pdfBtn.disabled = true; const t0 = pdfBtn.textContent; pdfBtn.textContent = "만드는 중…"; pdfBusy(true); await new Promise((r) => setTimeout(r, 30));
      try { const MM = meas(), L2 = songSecList(MM.length, SEC.length ? SEC : autoSec()), sec = {}; L2.forEach((s) => { sec[s.start] = "[" + s.name + "]"; }); const pgs = Math.max(1, Math.ceil(MM.length / SG_PER)), sb = `${o.artist ? o.artist + " · " : ""}Key ${keyLabel(keyN)} · ${+o.bpm > 0 ? Math.round(+o.bpm) + " BPM · " : ""}4/4박(추정)`, out = [];
        for (let p = 0; p < pgs; p++) { const cv = songPdfPage(MM, p * SG_PER, { title: o.name, sub: sb, page: p + 1, pages: pgs, sec }), jb = await new Promise((ok) => cv.toBlob(ok, "image/jpeg", 0.92)); out.push({ jpg: new Uint8Array(await jb.arrayBuffer()), w: cv.width, h: cv.height }); }
        pdfPreview(out, 960, 600, songPdfName(o.name, o.artist, keyName(keyN) + shiftTag())); }
      catch (e) { toast("PDF 만들기 실패: " + errMsg(e)); } finally { pdfBusy(false); pdfBtn.disabled = false; pdfBtn.textContent = t0; } };
    $("#prX").onclick = () => ly.close(); $("#prPlay").onclick = () => { if (me.isLive && me.isLive()) { me.livePlay(); return; } if (eng.isPlaying() || !playSelTV || sel < 0 || !M[sel]) { Q("sgPb").onclick(); return; } playSelTV = false; songFlash(d.querySelector(`.prM[data-i="${sel}"]`)); playFrom(sel === 0 ? 0 : M[sel].t0); };
    document.body.appendChild(d); me.pr = d;
    (async () => { try { wl = await navigator.wakeLock?.request("screen"); } catch {} try { await fsReal(d, { navigationUI: "hide" }); } catch {} const fsH = () => { if (!d.isConnected) { document.removeEventListener("fullscreenchange", fsH); return; } if (!document.fullscreenElement) ly.close(); }; document.addEventListener("fullscreenchange", fsH); })();   /* (11/22 사용자) 전체화면에서 뒤로 스와이프 = 전체화면만 풀리던 것 → TV 닫고 A4로 */   // (11/21 사용자 'TV 화면은 기본 세로(PDF처럼), 가로도 가능') 화면 방향을 고정하지 않음 — 폰을 돌리면 가로로도 보임
    raf2 = requestAnimationFrame(tickP);
  };
  // 카포: 추천 창에서 고르면 화면(프롬프터·A4 악보·PDF)의 코드가 그 카포의 '잡는 모양'으로 바뀌고 키 표시에 '카포 N'이 붙음 — 소리 키는 그대로
  const capoOf = () => shiftOf(), baseMeas = () => songApplyEdits(songMeasures(AN, keyN, o.lyrics, o.wave && o.wave.voc, o.lyrics_words), ED, keyN), autoSec = () => { try { return songAutoSections(baseMeas(), wave, o.lyrics); } catch { return []; } };
  const WEBM = (() => { const w = o.web_chart, mk = w && w.best && w.marks; if (!mk || !Array.isArray(mk.diff) || !AN) return null; const dn = AN.down || 0, by = new Map(); (mk.diff.concat(Array.isArray(mk.qdiff) ? mk.qdiff : [])).forEach(([k, n]) => { const i = AN._bars ? songBarOfBeat(AN, +k) : Math.floor((+k - dn) / 4); if (i < 0) return; const a = by.get(i) || []; if (!a.includes(n)) a.push(n); by.set(i, a); }); return { by, url: w.best.url, title: w.best.title || "" }; })();   // (11/22 사용자 '인터넷 악보 참고 표시') 일꾼이 고른 인터넷 악보와 소리 결과가 다른 마디
  const webShow = (n) => { const k = capoOf(), t = songChordName(n, keyN); return k ? songFlat(songChordName(t, -k)) : t; }, webRoot = (n) => { const q = songChordName(n, 0) || "", m = /^([A-G][#b]?)([^/]*)/.exec(q); return m ? m[1] + ((/^m/.test(m[2]) && !/^maj/.test(m[2])) || /^min/.test(m[2]) ? "m" : "") : ""; };   /* (11/23) 뿌리음만이 아니라 단조/장조 종류까지 — Gm7과 G7이 '같다'로 보이던 것 */
  const webAt = (m, i) => { if (!WEBM || !m || m.edited) return []; const a = WEBM.by.get(i) || [], have = new Set(m.chords.map((c) => webRoot(c.name))); return a.map(webShow).filter((n) => !have.has(webRoot(n))); };   // 선생님이 고친 마디·이미 같은 뿌리음이 있는 마디는 표시 안 함
  const showM = (M) => { const k = capoOf(); return k ? M.map((m) => Object.assign({}, m, { chords: m.chords.map((c) => Object.assign({}, c, { name: songFlat(songChordName(c.name, -k)) })) })) : M; };
  const keyLabel = (n) => { const k = capoOf(), kn = keyName(n === undefined ? keyWant : n); return modeP() ? `${songFlat(songChordName(kn, -k))} 모양 · 트랜스포즈 ${k ? sgn(k) : "0"} (소리 ${kn})` : k ? `${songFlat(songChordName(kn, -k))} 폼 · 카포 ${k} (소리 ${kn})` : kn; };
  // (12/17 사용자 '곡서랍 보컬 그래프 · 템포와 카포 트랜스포즈 버튼') 이 곡 플레이어 소리(분리한 보컬+반주, 보정 없음)로 보컬 그래프 전체화면 — 속도·키·카포는 곡 화면과 같은 값·같은 기능
  //   키를 바꾸면 그래프 음(부른 음·블록)도 같은 반음만큼 옮겨 그림 · ✕·뒤로 = 곡 화면(전체화면 Brand)
  me.graph = (cv, title) => {
    const Tu = typeof Tune !== "undefined" ? Tune : null; if (!Tu || !Tu.openFull || document.getElementById("tuneFs")) return false;
    const base = (cv.pts || []).map((p) => p.slice()), k0 = cv.key ? { ...cv.key } : null; let sh = 0;
    const shiftTo = (k) => { if (k === sh) return; sh = k; cv.pts.forEach((p, i) => { const b = base[i]; for (let j = 1; j < p.length; j++) p[j] = b[j] == null ? null : b[j] + k * 100; });
      if (k0) cv.key = { ...k0, tonic: (((k0.tonic || 0) + k) % 12 + 12) % 12, name: AN ? `${keyName(k).replace(/m$/, "")} ${k0.mode === "minor" ? "단조" : "장조"}` : k0.name };
      try { window.dispatchEvent(new Event("resize")); } catch {} };
    const o2 = { title: title || "보컬 그래프", teacher: true, notes: () => [], paused: () => !eng.isPlaying(), play: () => { Q("sgPb").onclick(); } };
    try { Tu.openFull(null, cv, () => eng.pos(), () => 0, (t) => { Promise.resolve(eng.seek(Math.max(0, +t || 0))).catch(() => {}); vp = Math.max(0, +t || 0); kick_(); }, o2); } catch (e) { toast("보컬 그래프 화면을 못 열었어요 — " + (e && e.message || e)); return false; }
    const fs = document.getElementById("tuneFs"); if (!fs) return false;
    const bar = document.createElement("div"); bar.className = "tfSongCtl";
    bar.innerHTML = `<span class="tfScG"><small>템포</small><button type="button" data-g="sm" aria-label="속도 내리기">−</button><b data-g="sv"></b><button type="button" data-g="sp" aria-label="속도 올리기">＋</button></span>`
      + (AN ? `<span class="tfScG"><small>키</small><button type="button" data-g="km" aria-label="키 한 음 내리기">−</button><b data-g="kv"></b><button type="button" data-g="kp" aria-label="키 한 음 올리기">＋</button></span><button type="button" class="tfScCp" data-g="cp" aria-label="카포·트랜스포즈"></button>` : "");
    (fs.querySelector(".tfCvBox") || fs).appendChild(bar);
    const g = (n) => bar.querySelector(`[data-g="${n}"]`);
    const paint = () => { if (!bar.isConnected) { clearInterval(iv); return; } g("sv").textContent = +o.bpm > 0 ? Math.round(+o.bpm * rate) + "" : Math.round(rate * 100) + "%"; g("sm").disabled = rate <= 0.8 + 1e-6; g("sp").disabled = rate >= 1.2 - 1e-6;
      if (AN) { g("kv").textContent = keyName(keyWant); g("km").disabled = keyWant <= -6; g("kp").disabled = keyWant >= 6; g("cp").textContent = shiftBtn(); } shiftTo(keyN); };
    holdRepeat(g("sm"), () => { setRate(rate - rStep()); paint(); }); holdRepeat(g("sp"), () => { setRate(rate + rStep()); paint(); });
    if (AN) { g("km").onclick = () => { setKey(keyWant - 1); paint(); }; g("kp").onclick = () => { setKey(keyWant + 1); paint(); }; g("cp").onclick = () => capoPanel(); }
    const iv = setInterval(paint, 300); paint(); return true;
  };
  const capoPanel = () => {
    document.querySelectorAll(".capoP").forEach((e) => e.remove()); const P = modeP(), R = P ? songPianoShift(baseMeas()) : songCapoBest(baseMeas()), p = document.createElement("div"); p.className = "capoP"; p.setAttribute("role", "dialog"); p.setAttribute("aria-label", P ? "피아노 트랜스포즈 추천" : "카포 추천");
    // (11/19 사용자) 기타 모드(카포) ↔ 피아노 모드(트랜스포즈): 고르면 그 모드의 추천을 바로 적용하고 상단 버튼·부제에 값이 표시됨
    const tg = document.createElement("div"); tg.className = "capoM"; tg.style.cssText = "display:flex;gap:8px;margin:0 0 12px";
    [["g", SG_GUITAR_SVG + " 기타 · 카포"], ["p", "🎹 피아노 · 키 변경"]].forEach(([m, lb]) => { const b = document.createElement("button"); b.type = "button"; b.innerHTML = lb;   // 고정 글자·SVG만(사용자 입력 없음) · (11/26 고침) 아래 줄이 주석 뒤에 붙어 꺼져 있었음
      b.style.cssText = "flex:1 1 0;min-width:0;min-height:44px;margin:0;padding:0 6px;white-space:nowrap;font-size:.92rem;" + ((m === "p") === P ? "background:#FFE066;color:#000;border-color:#FFE066;font-weight:800" : ""); b.setAttribute("aria-pressed", String((m === "p") === P));
      b.onclick = () => { if ((m === "p") === P) return; me.mode = m; try { localStorage.setItem("sgMode", m); } catch {} autoCapo(); try { me.onCapo && me.onCapo(); } catch {} paintKey(); capoPanel(); }; tg.appendChild(b); }); p.appendChild(tg);
    const h = document.createElement("h4"); h.textContent = `${P ? "피아노 추천" : "카포 추천"} · 소리 키 ${keyName(keyWant)}`; p.appendChild(h);
    const done = (k) => { p.remove(); paintKey(); try { me.onCapo && me.onCapo(); } catch {} };
    const pick = (k) => { if (P) { me.tp = k; me.tpOff = !k; done(); toast(k ? `🎹 트랜스포즈 ${sgn(k)} · ${songFlat(songChordName(keyName(keyWant), -k))} 모양으로 표시해요` : "🎹 트랜스포즈 0 · 소리 키 그대로 표시해요"); } else { me.capo = k; me.capoOff = !k; done(); toast(k ? `카포 ${k}프렛 · ${songFlat(songChordName(keyName(keyWant), -k))} 폼으로 표시해요` : "카포 없이 표시해요"); } };
    if (!R) { const t = document.createElement("div"); t.className = "cn"; t.textContent = "코드가 아직 없어요"; p.appendChild(t); }
    else {
      const key = (x) => (P ? x.t : x.capo), rows = R.best.slice(); if (P && !rows.some((x) => x.t === 0)) rows.push(R.none);
      if (!rows.some((x) => key(x) === capoOf())) { const cur = R.all.find((x) => key(x) === capoOf()); if (cur) rows.push(cur); }
      rows.forEach((x, i) => { const k = key(x), r = document.createElement("div"); r.className = "cr" + (i === 0 ? " best" : ""); r.setAttribute("role", "button"); r.tabIndex = 0; const go = document.createElement("span"), b = document.createElement("b"), sm = document.createElement("small"), f = document.createElement("div"); f.className = "cf";
        go.className = "go"; go.textContent = capoOf() === k ? "보는 중" : "이걸로 보기";
        if (P) { b.textContent = (i === 0 ? "추천 · " : "") + (k ? `트랜스포즈 ${sgn(k)}` : "트랜스포즈 0 (그대로)"); sm.textContent = `${songFlat(songChordName(keyName(keyWant), -k))} 모양 · 흰건반 코드 ${Math.floor(x.white * 100)}%`; }
        else { b.textContent = (i === 0 ? "추천 · " : "") + (k ? `카포 ${k}프렛` : "카포 없이"); sm.textContent = `열린 코드 ${Math.floor(x.easy * 100)}%`; }
        f.textContent = x.forms.map(songFlat).join(" · "); r.append(go, b, sm, f); r.onclick = () => pick(k); r.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") pick(k); }; p.appendChild(r); });
      const cn = document.createElement("div"); cn.className = "cn"; cn.textContent = P ? "고르면 화면 코드가 그 모양(흰건반 위주)으로 바뀌어요. 전자키보드의 트랜스포즈를 표시된 값(+는 올림)으로 맞추면 소리 키가 그대로예요. 키 ± 를 누르면 새 키에서 다시 추천해요." : "고르면 화면 코드가 그 모양으로 바뀌고 키 옆에 카포 번호가 표시돼요. 소리 키는 그대로예요(열린 코드 = C·D·E·G·A·Am·Em 등). 키 ± 를 누르면 새 키에서 다시 추천해요."; p.appendChild(cn); }
    const bt = document.createElement("button"); bt.type = "button"; bt.textContent = "닫기"; bt.onclick = () => p.remove(); p.appendChild(bt);
    if (capoOf()) { const b2 = document.createElement("button"); b2.type = "button"; b2.textContent = P ? "트랜스포즈 0으로" : "카포 해제"; b2.style.marginLeft = "8px"; b2.onclick = () => pick(0); p.appendChild(b2); }
    document.body.appendChild(p); return p; };
  // (11/21 사용자 'PDF 만들기 누르고 한참 뒤에 나옴 — 기다려야 함을 알 수 있게') 악보 화면들 위에 뜨는 'PDF 만드는 중' 창(모래시계)
  const fsHost = () => document.fullscreenElement || document.webkitFullscreenElement || document.body;   // (11/21 사용자 'TV에서 PDF 누르면 만드는 중 뜨고 다시 TV로') 전체화면 중엔 그 안에 띄워야 보임(바깥은 전체화면 뒤에 가려짐)
  const pdfBusy = (on) => { let b = document.getElementById("pvBusy"); if (!on) { if (b) b.remove(); return; } if (b) return; b = document.createElement("div"); b.id = "pvBusy"; b.setAttribute("role", "status"); b.innerHTML = '<div class="pvBusyBox"><div class="pvHg">⏳</div><b>PDF 만드는 중…</b><span>쪽 수에 따라 몇 초~십여 초 걸려요</span></div>'; fsHost().appendChild(b); };
  // PDF 미리보기(프롬프터·A4 공용): 쪽 그림을 먼저 보여 주고 'PDF로 저장'을 눌러야 파일이 내려가요
  const pdfPreview = (out, pw, ph, fname, opt = {}) => {
    { const o0 = document.getElementById("pvW"); if (o0) { try { o0._ly ? o0._ly.close() : o0.remove(); } catch { o0.remove(); } } } const w = document.createElement("div"); w.id = "pvW"; w.className = "pvW"; w.setAttribute("role", "dialog"); w.setAttribute("aria-label", "PDF 미리보기"); let urls = [], li = opt.ly ?? 0, busy = false;
    const NM = opt.names || [], hasLy = typeof opt.regen === "function";
    // (11/20 사용자 '여기 한줄로 다이어트') 조작줄 한 줄: 쪽 넘김 · 가사 글자 크기 · 전체화면 · 저장 · 닫기 (제목 글자는 빼고 아이콘·짧은 글로 · 아주 좁은 폰에서만 줄바꿈)
    w.innerHTML = `<div class="pvB"><div class="pvNg" role="group" aria-label="쪽 넘기기"><button type="button" class="pvNav" id="pvPv" aria-label="이전 쪽">◀</button><span class="pvPg" id="pvPg"></span><button type="button" class="pvNav" id="pvNx" aria-label="다음 쪽">▶</button></div>${hasLy ? `<div class="pvFg" role="group" aria-label="가사 글자 크기"><button type="button" id="pvFm" aria-label="가사 글자 작게">가−</button><span id="pvFl"></span><button type="button" id="pvFp" aria-label="가사 글자 크게">가＋</button></div>` : ""}<i class="pvSp"></i><button type="button" class="pvFs" id="pvFs" aria-label="전체화면" title="전체화면">⛶</button><button type="button" class="pvOk" id="pvOk" aria-label="PDF로 저장">저장</button><button type="button" class="pvX" id="pvX" aria-label="닫기">✕</button></div><div class="pvS"></div><button type="button" class="pvFsX" id="pvFsX" aria-label="전체화면 닫기">✕</button>`;
    const S = w.querySelector(".pvS"); let ims = [];
    const fill = () => { urls.forEach((u) => { try { URL.revokeObjectURL(u); } catch {} }); urls = []; S.textContent = ""; out.forEach((pg, k) => { const u = URL.createObjectURL(new Blob([pg.jpg], { type: "image/jpeg" })); urls.push(u); const im = document.createElement("img"); im.src = u; im.alt = `${k + 1}쪽`; S.appendChild(im); }); ims = [...S.children]; w.querySelector("#pvPg").textContent = `1/${ims.length}`; };
    fill();
    // 위아래 스크롤은 그대로 + 좌우로 쓸어 넘기기·◀▶ 버튼·방향키
    const curPg = () => { const t = S.getBoundingClientRect().top; let k = 0, best = 1e9; ims.forEach((im, i) => { const dd = Math.abs(im.getBoundingClientRect().top - t - 10); if (dd < best) { best = dd; k = i; } }); return k; };
    const goPg = (k) => { k = Math.max(0, Math.min(ims.length - 1, k)); ims[k].scrollIntoView({ behavior: "smooth", block: "start" }); w.querySelector("#pvPg").textContent = `${k + 1}/${ims.length}`; };
    S.addEventListener("scroll", () => { w.querySelector("#pvPg").textContent = `${curPg() + 1}/${ims.length}`; }, { passive: true });
    w.querySelector("#pvPv").onclick = () => goPg(curPg() - 1); w.querySelector("#pvNx").onclick = () => goPg(curPg() + 1);
    { let x0 = 0, y0 = 0, tr = false; S.addEventListener("touchstart", (e) => { if (e.touches.length !== 1) { tr = false; return; } tr = true; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
      S.addEventListener("touchend", (e) => { if (!tr) return; tr = false; const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) goPg(curPg() + (dx < 0 ? 1 : -1)); }, { passive: true }); }
    w.tabIndex = -1; w.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") goPg(curPg() + 1); else if (e.key === "ArrowLeft") goPg(curPg() - 1); });
    // 가사 글자 크기: 바꾸면 그 크기로 PDF 쪽을 다시 만들어 미리보기에 보여줌 → 'PDF로 저장'은 지금 보이는 그대로 저장
    const paintLy = () => { if (!hasLy) return; w.querySelector("#pvFl").textContent = NM[li] || ""; w.querySelector("#pvFm").disabled = busy || li <= 0; w.querySelector("#pvFp").disabled = busy || li >= (opt.steps || 1) - 1; w.querySelector("#pvOk").disabled = busy; };
    const setLy = async (i) => { if (!hasLy || busy || i < 0 || i >= (opt.steps || 1) || i === li) return; busy = true; li = i; paintLy(); pdfBusy(true); const keep = curPg(); try { out = await opt.regen(li); try { opt.onLy && opt.onLy(li); } catch {} fill(); ims[Math.min(keep, ims.length - 1)]?.scrollIntoView({ block: "start" }); } catch (e) { toast("다시 만들기 실패: " + errMsg(e)); } finally { busy = false; pdfBusy(false); paintLy(); } };
    if (hasLy) { w.querySelector("#pvFm").onclick = () => setLy(li - 1); w.querySelector("#pvFp").onclick = () => setLy(li + 1); } paintLy();
    // 전체화면: 위 조작줄을 숨기고 쪽만 크게(오른쪽 아래 ✕로 되돌림)
    const setFs = (on) => { w.classList.toggle("fs", on); if (on) { try { fsReal(w); } catch {} } else { try { document.fullscreenElement && document.exitFullscreen(); } catch {} } };
    w.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && w.classList.contains("fs")) w.classList.remove("fs"); });
    w.querySelector("#pvFs").onclick = () => setFs(true); w.querySelector("#pvFsX").onclick = () => setFs(false);
    // (11/20 사용자 'PDF 창 닫기 누르면 홈으로 감 → A4 악보 화면으로 돌아가야') 미리보기도 뒤로 가기 한 칸(Brand.layer): 닫기·저장·뒤로 스와이프 모두 미리보기만 닫히고 아래 악보(또는 TV) 화면이 남음
    const shut = () => { urls.forEach((u) => { try { URL.revokeObjectURL(u); } catch {} }); try { document.fullscreenElement && document.exitFullscreen(); } catch {} w.remove(); };
    const ly = typeof Brand !== "undefined" && Brand.layer ? Brand.layer(shut) : { close: shut }; w._ly = ly; const close = () => ly.close();
    w.querySelector("#pvX").onclick = close; w.querySelector("#pvOk").onclick = () => { songSave(songPdf(out, pw, ph), fname); toast("PDF를 받았어요(다운로드 폴더)"); close(); }; fsHost().appendChild(w); };
  // (11/19 사용자 '처음 열었을 땐 어느 칸이든 터치하면 그 칸에서 재생 시작') 멈춰 있을 땐 한 번 누르면 그 마디부터 재생 · 재생 중엔 그 마디로 이동만
  const tapCell = (t) => { if (eng.isPlaying()) { Q("sgPb").onclick(); songTapFlash(false); } else { playFrom(t); songTapFlash(true); } };   // (11/20 사용자 '터치했을 때 반투명 재생 버튼이 화면 중앙에 팝업, 일시정지 때도') 터치로 재생·멈춤을 바꾸면 가운데에 ▶ / ❚❚ 가 잠깐 떴다 사라짐   // (11/19 사용자) 재생 중 아무 칸이나 터치 = 일시정지 · 멈춰 있을 때 터치 = 그 칸부터 재생
  const playFrom = async (t) => { await seekTo(t); if (alive() && !eng.isPlaying()) Q("sgPb").onclick(); };
  // ── (11/19 사용자) 가사 자동 채우기: 가사가 비어 있으면 인터넷(LRCLIB)에서 시간표 달린 가사를 찾아 곡 파일에 저장 · 7일 안에 다시 안 찾음(수동 '가사 찾기'는 언제든)
  const needLy = () => !(Array.isArray(o.lyrics) && o.lyrics.length) && !(o.lyricsTry && Date.now() - Date.parse(o.lyricsTry) < 7 * 864e5);
  const findLy = async (manual) => {
    if (me.lyBusy) return false; me.lyBusy = true;
    try { const r = await songFetchLyrics(o.name, o.artist, o.dur || (eng.dur ? eng.dur() : 0), o.lyricsFetch); if (!alive()) return false;
      if (r === undefined) { if (manual) toast("인터넷이 연결돼야 가사를 찾아요"); return false; }
      o.lyricsTry = new Date().toISOString(); if (r) o.lyrics = r.lines; try { o.onLyrics && o.onLyrics(r ? r.lines : null, o.lyricsTry); } catch {}
      if (r) { try { me.onLyrics && me.onLyrics(); } catch {} if (manual) toast(`가사를 찾았어요 · ${r.lines.length}줄`); } else if (manual) toast("시간표 있는 가사를 못 찾았어요(곡 길이가 다른 버전이면 맞지 않아 쓰지 않아요)");
      return !!r; } finally { me.lyBusy = false; } };
  me.findLy = findLy; if (CHORDS && needLy()) setTimeout(() => { if (alive() && needLy()) findLy(false); }, 1200);
  // ── A4 악보 모드: 흰 종이 위에 마디·코드·가사 · 재생/키/템포 그대로 조작 · 재생 중엔 지금 마디가 노랗게 따라가요 · 닫으면 재생 멈춤
  const openSheet = () => {
    if (!CHORDS || document.getElementById("dkSh")) return;
    const d = document.createElement("div"); d.id = "dkSh"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "A4 악보");
    d.innerHTML = `<div class="shBar"><button type="button" class="shPlay" id="shPlay" aria-label="재생 또는 일시정지">▶</button><div class="shT"><b id="shTitle"></b><span id="shSub"></span></div>
      <button type="button" class="shBtn" id="shCp" aria-label="카포 추천">카포0</button><button type="button" class="shX" id="shX" aria-label="닫기">✕</button>
      <div class="shCt"><div class="shVo"><small>보컬</small><input type="range" id="shVol" min="0" max="100" aria-label="보컬 소리"><b id="shVv"></b></div>
      <div class="shKt"><div class="shKg"><small>키</small><button type="button" id="shKm" aria-label="키 한 음 내리기">−</button><b id="shKv">–</b><button type="button" id="shKp" aria-label="키 한 음 올리기">＋</button></div><div class="shKg"><small>속도</small><button type="button" id="shSm" aria-label="속도 1 내리기">−</button><b id="shSv">–</b><button type="button" id="shSp" aria-label="속도 1 올리기">＋</button></div></div></div></div>
    <div class="shTl"><span id="shT0">0:00</span><div class="shSg"><div class="shTrk" id="shTrk"><div class="shSgs" id="shSgs"></div><div class="shFill" id="shFill"></div><input type="range" id="shSeek" min="0" max="1000" step="1" value="0" aria-label="곡 전체 위치 · 구간을 누르면 그 구간 처음으로"></div></div><span id="shT1">–:–</span></div>
    <div class="shScroll"><div class="shPaper" id="shPaper"></div></div><div class="shFsBar"><button type="button" id="shFsP" aria-label="재생 또는 일시정지">▶</button><button type="button" id="shFsX" aria-label="전체화면 닫기">✕</button></div>`;
    const $ = (q) => d.querySelector(q); $("#shTitle").textContent = o.name || "곡";
    const meas = () => showM(baseMeas()), secs = () => { const a = (Array.isArray(me.sec || o.sections) ? (me.sec || o.sections) : []).map((x) => [+x[0], String(x[1])]); return a.length ? a : autoSec(); };
    let M = [], mKey = -99, mLy = null, on = -1, raf = 0, lastKt = "", last = null, fl = 0, SL = [], sd = false, sel = -1, ep = null, sv = 0;
    const paper = $("#shPaper"), sub = () => { $("#shSub").textContent = `${o.artist ? o.artist + " · " : ""}Key ${keyLabel()} · ${+o.bpm > 0 ? Math.round(+o.bpm * rate) + " BPM" : songSig(AN) + "박(추정)"}${songMeter(AN) !== 4 ? " · " + songSig(AN) : ""}`; };
    const paintPk = () => { $("#shCp").textContent = shiftBtn(); $("#shCp").setAttribute("aria-label", modeP() ? "피아노 트랜스포즈 추천" : "카포 추천"); $("#shKv").textContent = AN ? keyName(keyWant) : "–"; $("#shKm").disabled = $("#shKp").disabled = !AN; $("#shSv").textContent = +o.bpm > 0 ? Math.round(+o.bpm * rate) : Math.round(rate * 100) + "%"; };
    // (11/20 사용자 '송폼 버튼을 아래 슬라이더에 녹여 넣을 수 있지 않을까') 구간 버튼을 슬라이더 바로 위에 '곡 시간 비례 폭'으로 붙임 → 슬라이더 손잡이가 놓인 곳 위가 그 구간 · 눌러서 구간 처음으로 · 폭이 좁으면 줄인 이름(코러스 1 → 코1)
    const segAbbr = (n) => { n = String(n || "").trim(); const m = n.match(/^(.*?)\s*(\d+)$/); return m ? ([...m[1].trim()][0] || "") + m[2] : ([...n][0] || ""); };
    const segSpan = (k) => { const st = M[SL[k].start], nx = SL[k + 1] ? M[SL[k + 1].start] : null, t0 = k === 0 ? 0 : (st ? st.t0 : 0), t1 = nx ? nx.t0 : (dur() || t0 + 1); return Math.max(1, t1 - t0); };
    let fcs = -1, touchK = -1;   // (11/20 사용자 '송폼 버튼이 다닥다닥') 지금 구간은 3배·옆 구간은 1.6배로 넓게(끄는 동안엔 고정) — 막대 위치↔시간 변환도 같은 지도
    const segLay = (fc) => { if (fc === undefined) fc = touchK >= 0 ? touchK : fcs; const tc = touchK >= 0 && fc === touchK, sp = SL.map((_, k) => segSpan(k)), tot = sp.reduce((u, v) => u + v, 0) || 1, w = sp.map((v, k) => Math.max(v, tot * 0.05) * (k === fc ? (tc ? 3.6 : 3) : Math.abs(k - fc) === 1 ? (tc ? 1.9 : 1.6) : 1)), W = w.reduce((u, v) => u + v, 0) || 1, t0s = SL.map((x, k) => (k === 0 ? 0 : (M[x.start] ? M[x.start].t0 : 0))); return { sp, w, W, t0s }; };   // (11/20 사용자 '보기 불편') 짧은 구간도 글자가 보이게 최소 폭 8.5% · 막대 위치↔시간은 이 지도로 변환
    const t2f = (t, fc) => { const L = segLay(fc); let k = 0; for (let q = 0; q < L.t0s.length; q++) if (L.t0s[q] <= t + 0.001) k = q; let a = 0; for (let q = 0; q < k; q++) a += L.w[q]; return Math.max(0, Math.min(1, (a + Math.max(0, Math.min(1, (t - L.t0s[k]) / L.sp[k])) * L.w[k]) / L.W)); };
    const f2t = (f, fc) => { const L = segLay(fc); let x = Math.max(0, Math.min(1, f)) * L.W, k = 0; while (k < L.w.length - 1 && x > L.w[k]) { x -= L.w[k]; k++; } return L.t0s[k] + Math.max(0, Math.min(1, x / L.w[k])) * L.sp[k]; };
    const paintSegs = (re) => { const R = $("#shSgs"), cur = songSecAt(SL, Math.max(0, on)); if (!sd || fcs < 0) fcs = cur; if (re || R.children.length !== SL.length) { R.textContent = ""; SL.forEach((x, k) => { const b = document.createElement("button"); b.type = "button"; b.onclick = () => { const c = d.querySelector(`.shM[data-i="${x.start}"]`); seekTo(k === 0 ? 0 : (M[x.start] ? M[x.start].t0 : 0)); if (c) c.scrollIntoView({ block: "start", behavior: "smooth" }); fl = Date.now() + 2500; }; R.appendChild(b); }); }
      const LY = segLay(), sp = LY.w, tot = LY.W, W = R.clientWidth || 300;
      [...R.children].forEach((b, k) => { b.classList.toggle("on", k === cur); b.style.flex = sp[k] + " 1 0"; const t = W * sp[k] / tot >= 14 + 9 * [...SL[k].name].length * 0.9 ? SL[k].name : segAbbr(SL[k].name); if (b.textContent !== t) b.textContent = t; b.title = SL[k].name; });
    };
    let playSel = false;   // (11/22 사용자) 수정 직후 한 번만: 수정 창 ▶ = 고른 마디 첫 박부터 · 그 밖엔 멈춘 곳부터 이어서
    // (11/22 사용자 '언젠가는 가사가 정박에 시작하는데 왜 마디 중간에?') 박 찾기가 첫 박을 2박 어긋나게 잡은 곡: 코드가 2박마다 바뀌고 가사 시작 박도 곡마다 달라 자동으로는 못 가림
    // → 수정 창에서 곡 전체 마디 줄을 1박씩 옮김(맨 앞은 짧은 마디로 채움) · 고친 마디·구간 이름은 같은 음악 자리의 새 마디로 옮겨 붙임 · song.json bars에 저장
    const shiftBars = (k, i) => { if (!AN || !(AN.beats || []).length) return; const nB = AN.beats.length, S0 = songBarStarts(AN).slice(), R0 = S0.length > 1 && S0[0] === 0 && S0[1] < 4 ? S0.slice(1) : S0; let S = R0.map((x) => x + k).filter((x) => x >= 0 && x < nB); if (!S.length) return; if (S[0] > 0) S.unshift(0);
      const at = (x) => { let r = 0; for (let q = 0; q < S.length; q++) if (S[q] <= x) r = q; return r; }, mapI = (j) => j === 0 ? 0 : at(((S0[j] ?? j * 4) + (j + 1 < S0.length ? S0[j + 1] : (S0[j] ?? j * 4) + 4)) / 2);
      const NE = {}; let dropLy = 0; Object.keys(ED).forEach((key) => { const e0 = ED[key]; let e = e0; if (e0 && typeof e0 === "object" && ("ly" in e0 || "lj" in e0 || "lb" in e0 || "lbb" in e0)) { e = Object.assign({}, e0); delete e.ly; delete e.lj; delete e.lb; delete e.lbb; dropLy++; if (!Object.keys(e).filter((x) => x !== "bm").length) return; } const nk = mapI(+key); if (!(nk in NE)) NE[nk] = e; });   /* 가사 자리 고친 것은 옛 마디 줄 기준이라 새 줄에선 겹쳐 보임 → 새 마디 줄에 맞춰 다시 자동 배치 */ Object.keys(ED).forEach((key) => delete ED[key]); Object.assign(ED, NE);
      const sc0 = secs(), seen = new Set(); me.sec = sc0.map(([j, nm]) => [mapI(j), nm]).filter(([j]) => !seen.has(j) && seen.add(j));
      AN._bars = S; try { M0 = songMeasures(AN, 0, null); } catch {} playSel = true; clearTimeout(sv); sv = setTimeout(flushEd, 700); build(); openShEdit(Math.min(M.length - 1, mapI(i))); toast((k > 0 ? "곡 전체 마디 줄을 1박 뒤로 옮겼어요" : "곡 전체 마디 줄을 1박 앞으로 옮겼어요") + (dropLy ? " · 가사 자리는 새 마디 줄에 맞춰 다시 배치" : "")); };
    // (11/27 사용자 '편지 77마디부터 느려지고 78마디가 사라져야 · 79마디부터 후주') 박 찾기가 느려진 곳에서도 원래 빠르기로 박을 잡아 한 마디가 두 마디로 쪼개짐
    //   → 수정 창 '다음 마디와 합치기': 두 마디를 한 마디(박 8개 → 4박으로 셈, rit. 표시)로 · '마디 다시 나누기'로 되돌림 · 뒤 마디들의 고친 것·구간 이름은 번호를 당겨 그대로 · song.json bars에 저장
    const joinBars = (i, join) => { if (!AN || !(AN.beats || []).length) return; const S0 = songBarStarts(AN).slice(); let S, mapI;
      if (join) { if (i + 1 >= S0.length) return; S = S0.filter((_, k) => k !== i + 1); mapI = (j) => (j <= i ? j : j === i + 1 ? -1 : j - 1); }
      else { const sp = (i + 1 < S0.length ? S0[i + 1] : S0[i] + 8) - S0[i]; if (sp < 6) return; S = S0.slice(); S.splice(i + 1, 0, S0[i] + Math.round(sp / 2)); mapI = (j) => (j <= i ? j : j + 1); }
      const NE = {}; Object.keys(ED).forEach((key) => { const nk = mapI(+key); if (nk >= 0 && !(nk in NE)) NE[nk] = ED[key]; }); Object.keys(ED).forEach((key) => delete ED[key]); Object.assign(ED, NE);
      const sc0 = secs(), seen = new Set(); me.sec = sc0.map(([j, nm]) => [mapI(j) < 0 ? i + 1 : mapI(j), nm]).filter(([j]) => !seen.has(j) && seen.add(j));
      AN._bars = S; try { M0 = songMeasures(AN, 0, null); } catch {} playSel = true; clearTimeout(sv); sv = setTimeout(flushEd, 700); build(); openShEdit(Math.min(M.length - 1, i)); toast(join ? `${i + 1}·${i + 2}마디를 한 마디로 합쳤어요(느려지는 마디 · rit.)` : `${i + 1}마디를 다시 두 마디로 나눴어요`); };
    const saveEd = () => { playSel = true; me.sec = secs(); clearTimeout(sv); sv = setTimeout(flushEd, 700); }, flushEd = () => { sv = 0; try { o.onBars && o.onBars(AN && AN._bars ? AN._bars : null); } catch {} try { o.onEdits && o.onEdits(ED); } catch {} try { o.onSections && o.onSections(me.sec || secs()); } catch {} };
    let epLy = null; const closeShEdit = (back, keep) => { const i0 = sel; sel = -1; if (ep) { ep.remove(); ep = null; } if (!keep && epLy) { const l = epLy; epLy = null; l.close(); }   /* (11/22 사용자 '수정 창에서 뒤로 = 수정 창만 닫힘') 수정 창 = 뒤로 가기 한 칸(옆 마디로 바꿀 땐 그대로) */ { const sc0 = d.querySelector(".shScroll"); if (sc0) sc0.style.paddingBottom = ""; } d.querySelectorAll(".shM.sel").forEach((e) => e.classList.remove("sel"));
      if (back === true && i0 >= 0) requestAnimationFrame(() => { const c = d.querySelector(`.shM[data-i="${i0}"]`), sc = d.querySelector(".shScroll"); if (!c || !sc) return; const r = c.getBoundingClientRect(), s0 = sc.getBoundingClientRect(); if (r.top < s0.top + s0.height * 0.2 || r.bottom > s0.top + s0.height * 0.7) sc.scrollTop += (r.top + r.height / 2) - (s0.top + s0.height * 0.4); }); };   // (11/19 사용자 '완료하면 화면이 너무 아래로') 완료하면 고친 마디가 화면 위쪽 40% 자리에 오게
    let lastCK = null; const redo0 = () => { try { build(); } catch {} };
    const webBanner = () => { const nb = document.createElement("div"); nb.className = "shWbB"; const w = o.web_chart || {}, u = o.web_user || {}, nDiff = M.filter((m, i) => webAt(m, i).length).length;
      const pend = u.at && w.user_at !== u.at, ut = (w.tried || []).find((x) => x.user);
      if (pend) nb.append(u.url || u.text || (u.files || []).length ? "📎 넣은 악보를 서버가 읽는 중이에요(서버가 켜져 있으면 보통 10~20분)" : "🔎 인터넷 악보를 다시 찾는 중이에요");
      else if (WEBM) { nb.append(nDiff ? `🌐 = ${w.best && w.best.user ? "선생님이 넣은 악보" : "인터넷 악보"}에는 다른 코드가 적힌 마디(${nDiff}곳 · 참고용 · 자동으로 바꾸지 않음)` : `🌐 ${w.best && w.best.user ? "넣은 악보" : "인터넷 악보"}와 코드가 모두 같아요`);
        if (!(w.best && w.best.user) && WEBM.url) { nb.append(" · 출처: "); const a = document.createElement("a"); a.href = WEBM.url; a.target = "_blank"; a.rel = "noopener"; a.textContent = (WEBM.title || "인터넷 악보").slice(0, 40); nb.appendChild(a); } }
      else if (ut && !ut.enough) nb.append("📎 넣은 악보에서 코드를 읽지 못했어요 · 코드 글로 붙여 넣으면 가장 정확해요");
      else if (w.v) nb.append("🔎 인터넷에서 맞는 악보를 못 찾았어요 · 찾은 악보가 있으면 넣어 주세요");
      else nb.append("🔎 인터넷 악보를 찾는 중이에요(서버가 켜져 있을 때)");
      const b = document.createElement("button"); b.type = "button"; b.className = "shWbAdd"; b.textContent = "📎 악보 넣기"; b.onclick = (e) => { e.stopPropagation(); openWebAdd(); }; nb.appendChild(b); return nb; };
    const openWebAdd = () => { if (!o.onWebUser) { toast("이 화면에서는 넣을 수 없어요"); return; } const old = d.querySelector(".shWa"); if (old) old.remove(); const u = o.web_user || {};
      const w = document.createElement("div"); w.className = "shWa"; w.innerHTML = `<div class="shWaB"><b>📎 찾은 악보 넣기</b><p>셋 중 하나만 넣어도 돼요. 서버가 읽어서 자동 악보와 다른 마디에 🌐 표시를 해요(무료 · 자동으로 바꾸지 않음).</p>
        <label>① 악보가 있는 주소(블로그·카페·그림 주소)<input type="url" id="shWaU" placeholder="https://…" autocomplete="off"></label>
        <label>② 악보 사진·PDF 올리기(여러 장 가능)<input type="file" id="shWaF" accept="image/*,application/pdf" multiple></label>
        <label>③ 코드 글 붙여넣기(가장 정확)<textarea id="shWaT" rows="5" placeholder="A  F#m  D  E&#10;환상 속에 있어&#10;…"></textarea></label>
        <div class="shWaR"><button type="button" id="shWaX">닫기</button>${u.at && (u.url || u.text || (u.files || []).length) ? `<button type="button" id="shWaC">넣은 악보 지우기</button>` : ""}<button type="button" class="on" id="shWaS">넣기</button></div></div>`;
      d.appendChild(w); const U = w.querySelector("#shWaU"), F = w.querySelector("#shWaF"), T = w.querySelector("#shWaT"); U.value = u.url || ""; T.value = u.text || "";
      const close = () => w.remove(); w.querySelector("#shWaX").onclick = close; w.onclick = (e) => { if (e.target === w) close(); };
      const save = async (clear) => { const sb = w.querySelector("#shWaS"); sb.disabled = true; sb.textContent = "올리는 중…";
        try { const files = [...(F.files || [])].slice(0, 6); if (!clear && !U.value.trim() && !T.value.trim() && !files.length) { toast("주소·사진·코드 글 중 하나를 넣어 주세요"); sb.disabled = false; sb.textContent = "넣기"; return; }
          o.web_user = await o.onWebUser({ url: U.value, text: T.value, files, clear }); close(); build(); toast(clear ? "지웠어요 · 인터넷에서 다시 찾아요" : "넣었어요 · 서버가 읽으면 🌐 표시가 생겨요"); }
        catch (e) { toast("넣기 실패: " + (e && e.message || e)); sb.disabled = false; sb.textContent = "넣기"; } };
      w.querySelector("#shWaS").onclick = () => save(false); { const cb = w.querySelector("#shWaC"); if (cb) cb.onclick = () => { if (confirm("넣은 악보를 지우고 인터넷에서 다시 찾을까요?")) save(true); }; } };

    const focusCell = (j, pop) => { const c = d.querySelector(`.shM[data-i="${j}"]`), sc = d.querySelector(".shScroll"); if (!c || !sc || !ep) return;   // (11/22 사용자 '꾹 눌러 고르는 칸이 가장 잘 보이게 · 약간의 애니') 수정 창 위 보이는 곳의 가운데로 부드럽게 + 칸이 살짝 튀어오름
      const s0 = sc.getBoundingClientRect(), et = Math.min(s0.bottom, ep.getBoundingClientRect().top), mid = s0.top + Math.max(0, et - s0.top) / 2;
      sc.style.paddingBottom = Math.max(40, Math.round(s0.bottom - mid + 40)) + "px";   // 마지막 줄 마디도 창 위 가운데까지 올라올 수 있게
      const r = c.getBoundingClientRect(), dy = (r.top + r.height / 2) - mid, calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (Math.abs(dy) > 4) sc.scrollBy({ top: dy, behavior: calm ? "auto" : "smooth" });
      if (pop && !calm) { c.classList.remove("pop"); void c.offsetWidth; c.classList.add("pop"); setTimeout(() => c.classList.remove("pop"), 650); } };
    const openShEdit = (i, follow) => { const m = M[i]; if (!m) return; closeShEdit(false, true); if (!epLy && typeof Brand !== "undefined" && Brand.layer) epLy = Brand.layer((pop) => { epLy = null; if (pop) closeShEdit(); }); sel = i; const cell = d.querySelector(`.shM[data-i="${i}"]`); if (cell) cell.classList.add("sel");
      ep = document.createElement("div"); ep.className = "shEp"; ep.innerHTML = `<div class="eh"><b>${m.no}마디</b><div class="sp"><button type="button" class="nv pl" id="shEpP" aria-label="재생 또는 일시정지">${eng.isPlaying() ? "❚❚" : "▶"}</button><button type="button" class="nv" id="shPv" aria-label="앞 마디 고치기"${i > 0 ? "" : " disabled"}>◀ ${m.no - 1 || ""}</button><button type="button" class="nv" id="shNx" aria-label="뒷 마디 고치기"${i + 1 < M.length ? "" : " disabled"}>${i + 1 < M.length ? m.no + 1 : ""} ▶</button><button type="button" id="shRs" title="이 창에서 고친 것 모두 되돌리기">되돌리기</button><button type="button" class="on" id="shOk">완료</button></div></div>
        <div class="er"><label for="shCi">코드</label><input type="text" id="shCi" autocomplete="off" autocapitalize="off" spellcheck="false"></div><div class="hint" id="shCh"></div>${webAt(m, i).length ? `<div class="hint shWh">🌐 인터넷 악보: <b>${esc(webAt(m, i).join(" "))}</b><button type="button" id="shWi">넣기</button></div>` : ""}
        <div class="er"><label for="shLi">가사</label><input type="text" id="shLi" autocomplete="off"><button type="button" class="small ghost" id="shLbar" title="커서 자리에 | 넣기 — | 앞은 마디 왼쪽, 뒤는 오른쪽 끝에 붙어요 (예: live | if)" style="flex:none;margin-left:6px">｜ 나누기</button><button type="button" class="small ghost" id="shLu" disabled title="가사 마디 경계 이동 취소" aria-label="가사 이동 취소" style="flex:none;margin-left:4px">↶</button></div>
        <div class="lyMv" aria-label="가사 마디 경계 옮기기"><span class="nb" id="shLp"></span><button type="button" id="shLs" title="이 마디 첫 글자(낱말)를 앞 마디 끝으로">⟵ 보내기</button><button type="button" id="shLg" title="앞 마디 끝 글자(낱말)를 이 마디 앞으로">가져오기 ⟶</button><i></i><button type="button" id="shRg" title="뒷 마디 첫 글자(낱말)를 이 마디 끝으로">⟵ 가져오기</button><button type="button" id="shRsd" title="이 마디 끝 글자(낱말)를 뒷 마디 앞으로">보내기 ⟶</button><span class="nb" id="shRn"></span></div>
        <div class="lyMv2 bsMv lbB"><span>시작 박</span><button type="button" data-lbb="-1" aria-label="가사 시작 박 자동">자동</button><button type="button" data-lbb="0">1</button><button type="button" data-lbb="1">2</button><button type="button" data-lbb="2">3</button><button type="button" data-lbb="3">4</button></div><div class="er"><label for="shSi">구간</label><input type="text" id="shSi" placeholder="예: 1절 · 비우면 해제" autocomplete="off"><button type="button" class="small ghost" id="shMo" aria-expanded="false" style="flex:none">더보기 ▾</button></div>
        <div class="shMoB" id="shMoB" hidden><span class="hp">코드는 띄어쓰기로 · <u>D</u> = 한 마디 · <u>Bm Em</u> = 1·3박 · <u>Bm Em Em/D</u> = 1·3·4박 · <u>/D</u> = 앞 코드에 베이스 · <u>.</u> = 한 박 유지 · <u>A@2</u> = 2박${capoOf() || modeP() ? " · 화면에 보이는 코드 모양 기준" : ""}</span><div class="lyMv2 bsMv"><span>곡 전체 마디 줄 — 가사·코드가 계속 마디 중간에서 시작하면</span><button type="button" id="shBl" aria-label="곡 전체 마디 줄을 1박 앞으로">◀ 1박</button><button type="button" id="shBr" aria-label="곡 전체 마디 줄을 1박 뒤로">1박 ▶</button></div><div class="lyMv2 rtMv"><span>느려지는 곳에서 한 마디가 두 마디로 쪼개졌으면</span>${m.rit ? `<button type="button" id="shSp">마디 다시 나누기</button>` : `<button type="button" id="shMg" ${i + 1 < M.length ? "" : "disabled"}>다음 마디와 합치기</button>`}</div></div>`; d.appendChild(ep);
      if (!follow) requestAnimationFrame(() => focusCell(i, true));   /* 재생 따라가기(follow)일 땐 스크롤은 재생 줄 따라가기가 맡음 */
      const ci = ep.querySelector("#shCi"), li = ep.querySelector("#shLi"), si = ep.querySelector("#shSi"), hint = ep.querySelector("#shCh"); { const bb = ep.querySelector("#shLbar"); if (bb) bb.onclick = () => songLyBar(li); const mo = ep.querySelector("#shMo"), mb = ep.querySelector("#shMoB"); if (mo && mb) mo.onclick = () => { mb.hidden = !mb.hidden; mo.setAttribute("aria-expanded", String(!mb.hidden)); mo.textContent = mb.hidden ? "더보기 ▾" : "접기 ▴"; focusCell(i, false); }; }
      const pvCh = () => { const pm = M[i - 1]; return pm && pm.chords.length ? pm.chords[pm.chords.length - 1].name : ""; };   // '/D'를 첫 코드로 쓰면 앞 마디 마지막 코드에 베이스
      ci.value = songFmtChords(m.chords); li.value = songLyEditText(m); { const cs = secs().find((x) => x[0] === i); si.value = cs ? cs[1] : ""; }
      const hintUp = () => { const q = songParseChords(ci.value, pvCh()); hint.style.color = q.bad.length ? "#ff8a80" : "#b8b8b8"; hint.textContent = q.bad.length ? "알 수 없는 입력: " + q.bad.join(" ") : q.ch.length ? [1, 2, 3, 4].map((b) => { const c = q.ch.find((x) => x[0] === b); return b + "박 " + (c ? c[1] : "·"); }).join("  |  ") : "코드를 입력하세요"; }; hintUp();   // (11/21) 박마다 한 칸: 1박 Bm | 2박 · | 3박 Em | 4박 Em/D
      const redo = () => { build(); const c2 = d.querySelector(`.shM[data-i="${i}"]`); if (c2) c2.classList.add("sel"); };
      const ci0 = ci.value, apply = () => { const e = Object.assign({}, ED[i] || {}), q = songParseChords(ci.value, pvCh()); if (ci.value !== ci0) { delete e.auto; delete e.g; if (q.ch.length) e.ch = q.ch.map((c) => [c[0], songChordName(c[1], capoOf() - keyN)]); } e.ly = li.value; ED[i] = bmark(e); saveEd(); redo(); };
      ci.oninput = () => { hintUp(); apply(); }; { const wb = ep.querySelector("#shWi"); if (wb) wb.onclick = () => { ci.value = webAt(m, i).join(" "); ci.oninput(); }; } li.oninput = apply; si.oninput = () => { const a = secs().filter((x) => x[0] !== i); if (si.value.trim()) a.push([i, si.value.trim()]); me.sec = a; saveEd(); redo(); };
      { const txt = (k) => M[k] ? M[k].lyrics.map((y) => y.text).join(" ") : "", undo = [];   // (11/22 사용자 · 에이 검토) 가사 마디 경계 좌우 이동: 두 마디를 한 번에 저장 · 연타 · 이동 취소
        const B = { Ls: ep.querySelector("#shLs"), Lg: ep.querySelector("#shLg"), Rg: ep.querySelector("#shRg"), Rs: ep.querySelector("#shRsd"), Lp: ep.querySelector("#shLp"), Rn: ep.querySelector("#shRn"), U: ep.querySelector("#shLu") };
        const paintMv = () => { const p = txt(i - 1), c = txt(i), n = txt(i + 1), pu = songLyUnits(p), nu = songLyUnits(n);
          B.Lp.textContent = i > 0 ? (pu.length > 3 ? "…" : "") + songLyJoin(pu.slice(-3)) : ""; B.Rn.textContent = i + 1 < M.length ? songLyJoin(nu.slice(0, 3)) + (nu.length > 3 ? "…" : "") : "";
          B.Ls.disabled = i === 0 || !c.trim(); B.Lg.disabled = i === 0 || !p.trim(); B.Rg.disabled = i + 1 >= M.length || !n.trim(); B.Rs.disabled = i + 1 >= M.length || !c.trim(); B.U.disabled = !undo.length; };
        const mv = (a, dir) => { const b = a + 1; if (a < 0 || b >= M.length) return; const r = songLyShift(txt(a), !!M[a].lj, txt(b), dir); if (!r) return;
          undo.push([[a, ED[a] ? JSON.parse(JSON.stringify(ED[a])) : null], [b, ED[b] ? JSON.parse(JSON.stringify(ED[b])) : null]]);
          ED[a] = bmark(Object.assign({}, ED[a] || {}, { ly: r.A, lj: r.jA })); ED[b] = bmark(Object.assign({}, ED[b] || {}, { ly: r.B, lb: 1 })); /* (11/22 사용자 'for를 보냈는데 가운데에 붙음') 경계 이동으로 앞부분이 바뀐 뒷 마디는 맨 왼쪽부터 */ saveEd(); redo(); li.value = txt(i); paintMv(); try { navigator.vibrate && navigator.vibrate(15); } catch {} };
        B.Ls.onclick = () => mv(i - 1, "L"); B.Lg.onclick = () => mv(i - 1, "R"); B.Rg.onclick = () => mv(i, "L"); B.Rs.onclick = () => mv(i, "R");
        B.U.onclick = () => { const u = undo.pop(); if (!u) return; u.forEach(([k, e]) => { if (e) ED[k] = e; else delete ED[k]; }); saveEd(); redo(); li.value = txt(i); paintMv(); };
        ep._undoAll = () => { while (undo.length) undo.pop().forEach(([k, e]) => { if (e) ED[k] = e; else delete ED[k]; }); };   // (11/22) 되돌리기 = 이 창에서 옮긴 옆 마디 가사까지 함께
        paintMv(); }
      ep.querySelectorAll("[data-lbb]").forEach((bt) => { bt.onclick = () => { const v = +bt.dataset.lbb, e = Object.assign({}, ED[i] || {}); if (v < 0) { delete e.lbb; delete e.lb; } else e.lbb = v; if (typeof e.ly !== "string") e.ly = songLyEditText(m); ED[i] = bmark(e); saveEd(); redo(); try { navigator.vibrate && navigator.vibrate(10); } catch {} }; });   // (11/23 사용자) 마디별 가사 시작 박 직접 지정(자동=원래 박)
      const done = () => { if (lastCK && lastCK.has(i) && !(ED[i] && (ED[i].ch || typeof ED[i].ly === "string" || ED[i].ok))) { ED[i] = bmark(Object.assign({}, ED[i] || {}, { ok: 1 })); saveEd(); } closeShEdit(true); if (lastCK && lastCK.has(i)) redo0(); };   // (11/21 사용자 '확인 필요 마디를 확인하고 완료를 눌러도 표시가 안 사라짐') 고칠 게 없어도 완료 = 선생님 확인(ok) → 표시 사라짐
      const k = (e) => { if (e.key === "Enter") done(); }; ci.onkeydown = li.onkeydown = si.onkeydown = k; ep.querySelector("#shOk").onclick = done;
      const go = (j) => { if (j < 0 || j >= M.length) return; if (eng.isPlaying()) { Q("sgPb").onclick(); songTapFlash(false); playSel = true; } openShEdit(j); };   /* (11/22 사용자) 재생 중 ◀▶ = 멈추고 옆 마디로 · 그다음 ▶ = 그 마디 첫 박부터 */   // 창을 닫지 않고 옆 마디로 — 그 마디를 보이는 곳 가운데로 옮기는 건 openShEdit(focusCell)   // (11/21 사용자 '수정 창에서 앞 마디·뒷 마디로 이동하는 버튼') 창을 닫지 않고 옆 마디로 · 그 마디가 수정 창에 가리지 않게 스크롤
      const kb = () => { if (!ep) return; const vv = window.visualViewport, k0 = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0; ep.style.bottom = (8 + k0) + "px";   // (11/21 사용자 '수정 창을 위로 올리면 손이 멀어 불편') 창은 아래 그대로 · 키보드가 뜨면 키보드 바로 위로(선택 손잡이가 키보드에 안 가림)
        requestAnimationFrame(() => focusCell(i)); };
      ep.addEventListener("focusin", () => { kb(); setTimeout(kb, 350); });
      if (window.visualViewport) { const onVV = () => { if (ep && ep.isConnected) kb(); else window.visualViewport.removeEventListener("resize", onVV); }; window.visualViewport.addEventListener("resize", onVV); }
      ep.querySelector("#shEpP").onclick = () => { if (eng.isPlaying() || !playSel) { const was = eng.isPlaying(); Q("sgPb").onclick(); songTapFlash(!was); return; } playSel = false; songTapFlash(true); songFlash(d.querySelector(`.shM[data-i="${i}"]`)); playFrom(i === 0 ? 0 : M[i].t0); }; /* 수정 직후 1회만 고른 마디 첫 박부터(번쩍) · 아니면 멈춘 곳부터 */   // (11/21) 수정 창에서 바로 재생·일시정지 · (11/22 사용자) 재생은 고르고 있는 마디부터
      ep.querySelector("#shPv").onclick = () => go(i - 1); ep.querySelector("#shNx").onclick = () => go(i + 1);
      { const mg = ep.querySelector("#shMg"), sp = ep.querySelector("#shSp"); if (mg) mg.onclick = () => joinBars(i, true); if (sp) sp.onclick = () => joinBars(i, false); }
      ep.querySelector("#shBl").onclick = () => shiftBars(-1, i); ep.querySelector("#shBr").onclick = () => shiftBars(1, i);
      ep.querySelector("#shRs").onclick = () => { if (ep._undoAll) ep._undoAll(); delete ED[i]; me.sec = secs().filter((x) => x[0] !== i); saveEd(); redo(); openShEdit(i); };
      // (11/21 사용자 '길게 눌러 수정 창을 띄우면 그 누름 때문에 글자 선택 모드로 바로 들어감') 손가락을 떼기 전까지는 입력칸을 읽기 전용(선택 안 됨) → 뗀 뒤에 코드 칸에 커서
      if (sgPtrDown) { const ins = [ci, li, si]; ins.forEach((x) => { x.readOnly = true; x.style.userSelect = "none"; }); const rel = () => { document.removeEventListener("pointerup", rel, true); document.removeEventListener("touchend", rel, true); document.removeEventListener("pointercancel", rel, true); setTimeout(() => { ins.forEach((x) => { x.readOnly = false; x.style.userSelect = ""; }); }, 120); };   // (11/22 사용자 '키보드는 코드·가사 칸을 터치할 때만') 자동 커서 없음
        document.addEventListener("pointerup", rel, true); document.addEventListener("touchend", rel, true); document.addEventListener("pointercancel", rel, true); } };
    // (11/19 사용자 '글꼴 조정·전체화면 버튼은 제목 아래 줄에, 잘 보이게') 가사 글자 크기(가− 가+, 기기에 기억) · 전체화면(조작줄·진행줄을 숨기고 악보만, 오른쪽 아래 ▶/✕ 만 남김, 재생 중 지금 줄이 아래로 내려가면 자동으로 위로)
    const LYS = [1, 1.25, 1.5, 1.8], LYN = ["보통", "크게", "더 크게", "최대"]; let lyI = 1; try { const v = parseInt(localStorage.getItem("sgShLy"), 10); if (v >= 0 && v < LYS.length) lyI = v; } catch {} let dark = false; try { dark = localStorage.getItem("sgShDark") === "1"; } catch {}
    const paintLy = () => { paper.style.setProperty("--ly", LYS[lyI]); const l = d.querySelector("#shFtL"); if (l) l.textContent = LYN[lyI]; const m = d.querySelector("#shFtM"), p = d.querySelector("#shFtP"); if (m) m.disabled = lyI === 0; if (p) p.disabled = lyI === LYS.length - 1; };
    const setLy = (i) => { lyI = Math.max(0, Math.min(LYS.length - 1, i)); try { localStorage.setItem("sgShLy", String(lyI)); } catch {} paintLy(); requestAnimationFrame(() => { if (typeof fitChords === "function") fitChords(); }); };   // 글자 크기가 바뀌면 가사 시작 박 자리를 다시 잡음
    const setFs = (on) => { d.classList.toggle("fs", on); if (on) { try { fsReal(d); } catch {} } else { try { document.fullscreenElement && document.exitFullscreen(); } catch {} } };
    d.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && d.classList.contains("fs")) d.classList.remove("fs"); });
    const shTools = () => { const t = document.createElement("div"); t.className = "shTools"; t.innerHTML = `<div class="shFg" role="group" aria-label="가사 글자 크기"><button type="button" id="shFtM" aria-label="가사 글자 작게">가−</button><span id="shFtL"></span><button type="button" id="shFtP" aria-label="가사 글자 크게">가＋</button></div><button type="button" class="shFsB" id="shFs" aria-label="전체화면으로 보기">⛶ 전체</button><button type="button" class="shTvB" id="shTv" aria-label="TV 악보로 보기">📺 TV</button><button type="button" class="shPdfB" id="shPdf" aria-label="PDF로 만들기">PDF</button><button type="button" class="shTvB" id="shDk" aria-label="악보 화면 다크 모드"></button>`;
      const dkB = t.querySelector("#shDk"); const dkPaint = () => { paper.classList.toggle("dk", dark); d.classList.toggle("shDark", dark); dkB.textContent = dark ? "☀" : "🌙"; dkB.title = dark ? "밝은 화면으로" : "다크 모드"; dkB.setAttribute("aria-pressed", dark ? "true" : "false"); }; dkPaint();
      dkB.onclick = () => { dark = !dark; try { localStorage.setItem("sgShDark", dark ? "1" : "0"); } catch {} dkPaint(); if (dark) toast("다크 모드는 화면에서만 보여요 · PDF·인쇄는 흰 종이로 나와요"); };
      t.querySelector("#shFtM").onclick = () => setLy(lyI - 1); t.querySelector("#shFtP").onclick = () => setLy(lyI + 1); t.querySelector("#shFs").onclick = () => setFs(true); const pb = t.querySelector("#shPdf"); pb.onclick = () => makePdf(pb);
      t.querySelector("#shTv").onclick = () => { const had = !!epLy; if (had) { closeShEdit(); setTimeout(() => ly.close(), 120); } else ly.close(); setTimeout(() => { try { openPrompter(); } catch {} }, had ? 470 : 350); }; return t; };   // TV 버튼: 닫으면 뒤로 가기 기록이 정리된 뒤에 TV 화면을 엶
    // (11/19 사용자 '코드가 겹쳐 보여') 한 칸에 코드가 둘 이상이면 칸 너비에 맞을 때까지 글자를 줄임(겹치지 않게)
    // (11/20 사용자 '코드 배치가 이상' — 한 마디 두 코드가 양 끝으로 벌어져 박 위치와 안 맞음) 코드는 박 위치(b/박수)에 놓고, 겹칠 때만 오른쪽 코드부터 왼쪽으로 밀고, 그래도 모자라면 글자를 줄임
    const fitChords = () => { d.querySelectorAll(".shC").forEach((c) => { c.style.removeProperty("--cf"); const s = [...c.children]; if (!s.length) return; const W = c.clientWidth; if (!W) return;
      const base = s.map((e) => 3 + parseFloat(e.dataset.l || "0") / 100 * (W - 3)); let fs = parseFloat(getComputedStyle(s[0]).fontSize) || 20;
      for (;;) { let lim = W - 2; const w = s.map((e) => e.offsetWidth), x = []; for (let i = s.length - 1; i >= 0; i--) { x[i] = Math.min(base[i], lim - w[i]); lim = x[i] - 4; }
        if (x[0] >= 0 || fs <= 9) { s.forEach((e, i) => { e.style.left = Math.max(0, x[i]) + "px"; }); const cell = c.parentElement, bmI = cell ? cell.querySelectorAll(".shBm i") : []; bmI.forEach((e) => { const k = +e.dataset.k; if (s[k]) e.style.left = (Math.max(0, x[k]) + (c.offsetLeft - (cell.querySelector(".shN") || c).offsetLeft) + 2) + "px"; }); break; } fs -= 1; c.style.setProperty("--cf", fs + "px"); } });
      d.querySelectorAll(".shL[data-b]").forEach((e) => { const f0 = +e.dataset.b || 0, tn = e.firstChild; e.style.textIndent = ""; if (!tn || !f0) return;   // 첫 가사 시작 박 자리 들여쓰기 — 첫 낱말이 그 자리에 안 들어가 빈 줄이 생기면 한 박씩 당김
        const r = document.createRange(), lh = parseFloat(getComputedStyle(e).lineHeight) || 16, vs = [f0, 0.75, 0.5, 0.25].filter((v, k) => k === 0 || v < f0); const w1 = Math.max(1, (tn.data.match(/^\S+/) || [" "])[0].length);   // 첫 낱말 전체가 첫 줄에 한 덩어리로 들어가야 함(긴 낱말이 쪼개지면 한 박 당김)
        const nLines = () => { r.selectNodeContents(e); return new Set([...r.getClientRects()].filter((q) => q.width > 0).map((q) => Math.round(q.top / (lh * 0.5)))).size; }; const n0 = nLines();   // (11/22 사용자 '되도록 1열로') 들여쓰기 때문에 줄이 늘면 한 박씩 당김
        for (const v of vs) { e.style.textIndent = (v * 100).toFixed(1) + "%"; r.setStart(tn, 0); r.setEnd(tn, w1); const q = r.getClientRects(); if (q.length === 1 && q[0].top - e.getBoundingClientRect().top < lh * 0.6 && nLines() <= n0) return; } e.style.textIndent = ""; }); };
    const build = () => { M = meas(); mKey = keyN; mLy = o.lyrics; SL = songSecList(M.length, secs()); const nm = {}; SL.forEach((x) => { nm[x.start] = x.name; }); paintSegs(true);
      const scEl = d.querySelector(".shScroll"), st0 = scEl ? scEl.scrollTop : 0; paper.style.minHeight = paper.offsetHeight + "px";   // 다시 그리는 동안 높이를 붙잡아 두고 스크롤 위치를 되돌림(고칠 때마다 위치가 튀지 않게)
      paper.textContent = ""; const f = Math.max(0.45, Math.min(1.4, paper.clientWidth / 794)); paper.style.setProperty("--f", f.toFixed(3));
      const h = document.createElement("div"); h.className = "shH"; const hb = document.createElement("b"), hs = document.createElement("span"); hb.textContent = o.name || "곡"; hs.textContent = `${o.artist ? o.artist + " · " : ""}Key ${keyLabel(keyN)}${+o.bpm > 0 ? " · " + Math.round(+o.bpm) + " BPM" : ""} · ${songSig(AN)}박${AN && AN.meter_by === "title" ? "" : "(추정)"}`; h.append(hb, hs); paper.appendChild(h); paper.appendChild(shTools()); paintLy();
      const G = document.createElement("div"); G.className = "shG"; const G0 = [];
      const CK = songCheckBars(M, AN); lastCK = CK; if (CK.capped) { const nb = document.createElement("div"); nb.className = "shCkB"; nb.textContent = `⚠ 자동 인식이 불확실한 마디가 많아요(${CK.capped}마디) — 가장 의심되는 ${CK.size}마디만 '확인 필요'로 표시했어요`; G0.push(nb); }
      if (AN) G0.push(webBanner());   // (11/22) 인터넷 악보 상태 줄 + '악보 넣기' — 못 찾았을 때도 항상
      M.forEach((m, i) => { const c = document.createElement("div"); c.className = "shM" + (i >= M.length - (M.length % 4 || 4) ? " sh-last" : ""); c.dataset.i = i;
        const n = document.createElement("div"); n.className = "shN"; n.textContent = m.no; { const bm = songBeatMarks(m); if (bm.length) { const q = document.createElement("span"); q.className = "shBm"; q.setAttribute("aria-label", bm.join("·") + "박에 코드"); bm.forEach((x, k) => { const e = document.createElement("i"); e.textContent = x; e.dataset.k = k + 1; q.appendChild(e); }); n.appendChild(q); } }   // (11/21 사용자 '박 동그라미는 그 코드 위에') 자리는 fitChords가 코드 실제 위치에 맞춤 · (11/26 고침) 아래 줄이 주석 뒤에 붙어 꺼져 있었음
        if (nm[i]) { const b = document.createElement("b"); b.textContent = "[" + nm[i] + "]"; n.appendChild(b); }
        const ch = document.createElement("div"); ch.className = "shC"; for (const x of m.chords) { const e = document.createElement("span"); e.dataset.l = String(x.b / Math.max(1, m.beats) * 100); songChordFill(e, x.name); ch.appendChild(e); }
        const ly = document.createElement("div"); ly.className = "shL"; if (m.lyChunks && m.lyChunks.length > 1) { ly.classList.add("shLk"); m.lyChunks.forEach((t) => { const sp = document.createElement("span"); sp.textContent = t; ly.appendChild(sp); }); } else ly.textContent = m.lyrics.map((y) => y.text).join(" "); if (!ly.classList.contains("shLk")) { const b0 = songLyStart(m); if (b0) ly.dataset.b = String(b0 / Math.max(1, m.beats || 4)); }   // 첫 가사를 부르기 시작하는 박 자리에서 시작(TV 화면과 같게) — 자리는 fitChords에서 잡음
        { const wn = webAt(m, i); if (wn.length) { const t = document.createElement("span"); t.className = "shWb"; t.textContent = "🌐 " + wn.join(" "); t.title = "인터넷 악보에는 " + wn.join(" ") + " — 참고용(길게 눌러 넣을 수 있어요)"; n.appendChild(t); } }
        if (m.rit) { const t = document.createElement("span"); t.className = "shB2"; t.textContent = "rit."; t.title = "느려지는 마디(합침)"; n.appendChild(t); }
        if (m.hold) { const t = document.createElement("span"); t.className = "shB2"; t.textContent = "늘임"; t.title = "마지막 박 뒤에 남은 소리(끝 화음 늘임)"; n.appendChild(t); }
        if (m.beats && m.beats !== 4 && i + 1 < M.length) { const t = document.createElement("span"); t.className = "shB2"; t.textContent = m.beats + "박"; t.title = "이 곡은 여기에 " + m.beats + "박짜리 마디가 있어요(코드 바뀌는 자리로 찾음 — 리타르단도·늘임표 뒤 마디 첫 박 맞춤)"; n.appendChild(t); }
        if (CK.has(i)) { const k = CK.get(i); c.classList.add("ck"); const t = document.createElement("span"); t.className = "shCk"; t.textContent = "확인 필요"; t.title = k.why.join("·") + " 자동 인식이 불확실 — 길게 눌러 고치면 표시가 사라져요"; n.appendChild(t); }   // 가사 칸 빨간 테두리 + '확인 필요'
        c.append(n, ch, ly); if (i === sel) c.classList.add("sel"); cellGesture(c, { tap: () => { if (ep) { if (eng.isPlaying()) { playFrom(i === 0 ? 0 : m.t0); songFlash(c); if (i !== sel) openShEdit(i, true); } else if (i !== sel) openShEdit(i); return; } tapCell(i === 0 ? 0 : m.t0); }, dbl: () => { if (ep) { if (i !== sel) openShEdit(i); return; } playFrom(i === 0 ? 0 : m.t0); }, long: () => openShEdit(i) });   /* (11/22 사용자) 수정 창이 떠 있으면 마디 터치 = 그 마디 수정 */ G.appendChild(c); });
      G0.forEach((x) => paper.appendChild(x)); paper.appendChild(G); fitChords(); paper.style.minHeight = ""; if (!d._fitRs) { let tm = 0; d._fitRs = () => { if (!d.isConnected) { window.removeEventListener("resize", d._fitRs); return; } clearTimeout(tm); tm = setTimeout(fitChords, 200); }; window.addEventListener("resize", d._fitRs); } if (scEl) scEl.scrollTop = st0; on = -1; sub(); };
    const tick = () => { raf = 0; if (!d.isConnected || !alive()) return;
      if (mKey !== keyN || mLy !== o.lyrics) build();
      { const kt = keyWant + "|" + keyN + "|" + rate; if (kt !== lastKt) { lastKt = kt; sub(); paintPk(); } }
      const p = eng.pos(), mi = Math.max(0, Math.min(M.length - 1, songBeatPos(AN, p).m)); $("#shPlay").textContent = $("#shFsP").textContent = eng.isPlaying() ? "❚❚" : "▶"; { const ep2 = d.querySelector("#shEpP"); if (ep2) ep2.textContent = eng.isPlaying() ? "❚❚" : "▶"; }
      const pf = dur() ? t2f(p) : 0; if (!sd) $("#shSeek").value = Math.round(pf * 1000); { const fe = $("#shFill"); if (fe) fe.style.width = pf * 100 + "%"; } $("#shT0").textContent = mmss(p); $("#shT1").textContent = dur() ? mmss(dur()) : "–:–";
      if (mi !== on && ep && eng.isPlaying() && mi !== sel && !(document.activeElement && ep.contains(document.activeElement) && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName))) openShEdit(mi, true);   /* (11/22 사용자) 수정 창이 떠 있을 때 재생하면 창도 지금 마디로 따라감(입력 중이면 멈춤) */
      if (mi !== on) { d.querySelectorAll(".shM.on").forEach((e) => e.classList.remove("on")); const c = d.querySelector(`.shM[data-i="${mi}"]`); if (c) { c.classList.add("on"); if (eng.isPlaying() && Date.now() - fl > 1200) { const se = d.querySelector(".shScroll"), r = c.getBoundingClientRect(), sc = se.getBoundingClientRect();
          if (ep) { const et = Math.min(sc.bottom, ep.getBoundingClientRect().top); if (r.top < sc.top + 8 || r.bottom + r.height > et - 8) se.scrollBy({ top: (r.top + r.height / 2) - (sc.top + Math.max(0, et - sc.top) / 2), behavior: "smooth" }); } /* 다음 줄이 안 보이면 한 줄 미리 */   // (11/22 사용자) 수정 창이 열려 있어도 재생 중인 마디가 창 위 보이는 곳에
          else if (d.classList.contains("fs")) { if (r.top > sc.top + sc.height * 0.45 || r.top < sc.top) se.scrollBy({ top: r.top - (sc.top + sc.height * 0.12), behavior: "smooth" }); }   // 전체화면: 지금 줄이 화면 가운데 아래로 내려가면 위쪽 12% 자리로 올림
          else if (r.top < sc.top + 20 || r.bottom + r.height > sc.bottom - 8) c.scrollIntoView({ block: "center", behavior: "smooth" }); } /* (11/22 사용자 '한 줄 더 미리') 다음 줄이 안 보이면 미리 */ } on = mi; paintSegs(); }
      raf = requestAnimationFrame(tick); };
    { const sk = $("#shSeek"); let dn = null, mv = false;   // 탭(거의 안 움직임·짧게)=눌린 자리 구간의 처음으로 · 끌면 그 자리로 자유 이동
      const segAtT = (t) => { const L = segLay(-99); let k = 0; for (let q = 0; q < L.t0s.length; q++) if (L.t0s[q] <= t + 0.01) k = q; return k; }, buzz2 = () => { try { if (navigator.vibrate) navigator.vibrate(35); } catch {} }, endTouch = () => { sd = false; if (touchK >= 0) { touchK = -1; paintSegs(); } };   // (11/20 사용자 '터치한 부분이 볼록하게 · 경계에서 진동 짧게') 누르고 있는 구간은 좌우로 볼록(3.6배)·경계를 넘을 때 짧은 진동
      sk.onpointerdown = sk.ontouchstart = (e) => { sd = true; mv = false; const pt = (e.touches && e.touches[0]) || e; dn = { x: pt.clientX, t: Date.now() }; if (dur()) { const r = sk.getBoundingClientRect(), f = Math.max(0, Math.min(1, ((pt.clientX || 0) - r.left) / Math.max(1, r.width))); dn.k = segAtT(f2t(f)); touchK = dn.k; paintSegs(); } }; sk.onchange = endTouch;
      const up = (e) => { endTouch(); if (!dn) return; const dn0 = dn, pt = (e.changedTouches && e.changedTouches[0]) || e, still = Math.abs((pt.clientX || 0) - dn.x) < 8 && Date.now() - dn.t < 500; dn = null;
        if (!still || !dur()) return; const r = sk.getBoundingClientRect(), f = Math.max(0, Math.min(1, ((pt.clientX || 0) - r.left) / Math.max(1, r.width))), t = f2t(f); let k = dn0 && dn0.k != null ? dn0.k : 0; if (!(dn0 && dn0.k != null)) for (let q = 0; q < SL.length; q++) { const m0 = M[SL[q].start]; if ((q === 0 ? 0 : (m0 ? m0.t0 : 0)) <= t + 0.01) k = q; }
        const x = SL[k]; if (!x) return; const c = d.querySelector(`.shM[data-i="${x.start}"]`); fl = Date.now() + 2500; seekTo(k === 0 ? 0 : (M[x.start] ? M[x.start].t0 : 0)); if (c) c.scrollIntoView({ block: "start", behavior: "smooth" }); };
      sk.onpointerup = sk.ontouchend = up; sk.onpointercancel = () => { endTouch(); dn = null; }; sk.oninput = () => { fl = Date.now() + 2500; const t = f2t(+sk.value / 1000, -99), k = segAtT(t); if (k !== touchK) { if (touchK >= 0) buzz2(); touchK = k; sd = true; paintSegs(); } seekTo(t); }; }   // (11/20 사용자 '경계 진동이 안 옴') 12ms는 갤럭시 모터에서 거의 안 느껴짐 → 35ms · 브라우저가 끌기 중 pointercancel을 보내면 sd가 꺼져 진동이 막히던 것 → input(사용자 끌기에서만 생김)만 보고 판단
    d.querySelector(".shScroll").addEventListener("touchmove", () => { fl = Date.now() + 2500; }, { passive: true });   // 손으로 넘기는 중엔 자동으로 따라가지 않음
    { const sc = d.querySelector(".shScroll"); let pd0 = 0; const dist = (e) => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);   // (11/20 사용자 '핀치 줌으로 가사 글꼴 확대·축소') 두 손가락 벌리면 한 칸 크게 · 오므리면 한 칸 작게(가−/가＋ 버튼과 같은 단계)
      sc.addEventListener("touchstart", (e) => { pd0 = e.touches.length === 2 ? dist(e) : 0; }, { passive: true });
      sc.addEventListener("touchmove", (e) => { if (e.touches.length !== 2 || !pd0) return; e.preventDefault(); const r = dist(e) / pd0;
        if (r > 1.18 && lyI < LYS.length - 1) { setLy(lyI + 1); pd0 = dist(e); try { navigator.vibrate && navigator.vibrate(20); } catch {} }
        else if (r < 0.85 && lyI > 0) { setLy(lyI - 1); pd0 = dist(e); try { navigator.vibrate && navigator.vibrate(20); } catch {} } }, { passive: false });
      sc.addEventListener("touchend", (e) => { if (e.touches.length < 2) pd0 = 0; }, { passive: true }); }
    const vv = () => { const v = me.vol; $("#shVol").value = v; $("#shVv").textContent = v === 0 ? "끄기" : v <= 40 ? `가이드 ${v}%` : v + "%"; }; me.onVol = vv; vv(); $("#shVol").oninput = () => setVol(+$("#shVol").value); $("#shCp").onclick = () => capoPanel();
    $("#shKm").onclick = () => setKey(keyWant - 1); $("#shKp").onclick = () => setKey(keyWant + 1); holdRepeat($("#shSm"), () => setRate(rate - rStep())); holdRepeat($("#shSp"), () => setRate(rate + rStep()));
    dblTap($("#shKv"), () => setKey(0)); dblTap($("#shSv"), () => setRate(1)); $("#shPlay").onclick = () => Q("sgPb").onclick();
$("#shFsX").onclick = () => setFs(false); $("#shFsP").onclick = () => Q("sgPb").onclick();
    const stopPlay = () => { document.querySelectorAll(".capoP").forEach((e) => e.remove()); try { eng.pause(); } catch {} try { Q("sgPb").textContent = "▶"; } catch {} };
    const ly = typeof Brand !== "undefined" && Brand.layer ? Brand.layer(() => { stopPlay(); cancelAnimationFrame(raf); if (sv) { clearTimeout(sv); flushEd(); } try { LE = songLaneEvents(AN, CHORDS, ED, M0); draw(); } catch {} me.onLyrics = null; me.onVol = null; me.onCapo = null; me.sh = null; d.remove(); }) : { close: () => { stopPlay(); cancelAnimationFrame(raf); if (sv) { clearTimeout(sv); flushEd(); } try { LE = songLaneEvents(AN, CHORDS, ED, M0); draw(); } catch {} me.onLyrics = null; me.onVol = null; me.onCapo = null; me.sh = null; d.remove(); } };   // 닫기·뒤로가기 = 재생도 멈춤
    $("#shX").onclick = () => { if (epLy) { closeShEdit(); setTimeout(() => ly.close(), 120); } else ly.close(); };    // (11/19 사용자) TV 버튼은 A4 악보 화면 위쪽(카포·PDF 옆)으로 — 뒤로 가기 기록이 정리된 뒤에 엶
    me.onLyrics = () => { build(); }; me.onCapo = () => { build(); sub(); paintPk(); };
    const pdfPages = async (li) => { const ls = LYS[li], MM = meas(), SL = songSecList(MM.length, secs()), sec = {}; SL.forEach((x) => { sec[x.start] = "[" + x.name + "]"; }); const { pages, rpp } = songSheetPages(MM.length, ls), sb = `${o.artist ? o.artist + " · " : ""}Key ${keyLabel(keyN)} · ${+o.bpm > 0 ? Math.round(+o.bpm) + " BPM · " : ""}4/4박(추정)`, out = [];
      for (let p = 0; p < pages; p++) { const cv = songSheetPage(MM, p, rpp, { title: o.name, sub: sb, pages, sec, ly: ls }), jb = await new Promise((ok) => cv.toBlob(ok, "image/jpeg", 0.92)); out.push({ jpg: new Uint8Array(await jb.arrayBuffer()), w: cv.width, h: cv.height }); }
      return out; };
    const makePdf = async (pdfBtn) => { if (dark) toast("PDF는 다크 모드와 상관없이 흰 종이로 만들어요"); pdfBtn.disabled = true; const t0 = pdfBtn.textContent; pdfBtn.textContent = "만드는 중…"; pdfBusy(true); await new Promise((r) => setTimeout(r, 30));
      try { const out = await pdfPages(lyI); pdfPreview(out, 595, 842, songPdfName(o.name, o.artist, keyName(keyN) + shiftTag()), { ly: lyI, steps: LYS.length, names: LYN, regen: pdfPages, onLy: (i) => setLy(i) }); }   // 악보 화면에서 정한 가사 글자 크기 그대로 PDF를 만들고, 미리보기에서 바꾸면 악보 화면도 같이 바뀜
      catch (e) { toast("PDF 만들기 실패: " + errMsg(e)); } finally { pdfBusy(false); pdfBtn.disabled = false; pdfBtn.textContent = t0; } };
    document.body.appendChild(d); me.sh = d; paintPk(); build(); raf = requestAnimationFrame(tick);
    if (needLy()) findLy(false);
  };
  if (Q("dkSh0")) Q("dkSh0").onclick = openSheet;
  if (Q("dkTv")) Q("dkTv").onclick = openPrompter;
  Q("dkRep").onclick = () => { rep = !rep; Q("dkRep").classList.toggle("on", rep); Q("dkRep").setAttribute("aria-pressed", rep); Q("dkRep").setAttribute("aria-checked", rep); };
  Q("dkLoop").onclick = () => { const rv = Q("dkRv"), open = !rv.classList.contains("open"); rv.classList.toggle("open", open); };
  Q("dkA").onclick = () => { const t = cur(); if (B != null && t >= B - 0.5) { B = null; toast("A가 B보다 뒤라서 B를 지웠어요 · B를 다시 정해 주세요"); } A = t; paintAB(); };
  Q("dkB").onclick = () => { const t = cur(); if (A != null && t <= A + 0.5) return toast("끝은 시작보다 0.5초 이상 뒤여야 해요"); B = t; paintAB(); };
  Q("dkClr").onclick = () => { A = B = null; paintAB(); Q("dkRv").classList.remove("open"); };
  const volTick = (id) => { const el_ = Q(id), v = +el_.value; if (el_._tick !== undefined && el_._tick !== v) { try { navigator.vibrate && navigator.vibrate(10); } catch {} } el_._tick = v; };   // (12/08 사용자 '보컬·MR 볼륨 5 단위로, 5단위마다 진동') step=5라 값이 바뀔 때마다 = 5 단위를 넘을 때마다 짧게
  Q("sgVol").oninput = () => { volTick("sgVol"); setVol(+Q("sgVol").value); }; Q("sgVol").ondblclick = () => setVol(100);
  el.querySelectorAll("[data-sgv]").forEach(b => b.onclick = () => setVol(+b.dataset.sgv));
  Q("dkMr").oninput = () => { volTick("dkMr"); mrV = +Q("dkMr").value; Q("dkMv").textContent = mrV + "%"; eng.setMrVol(mrV); clearTimeout(me.mrT); me.mrT = setTimeout(() => { try { o.onMrVol && o.onMrVol(mrV); } catch {} }, 1500); };
  holdRepeat(Q("dkSpM"), () => setRate(rate - rStep())); holdRepeat(Q("dkSpP"), () => setRate(rate + rStep())); dblTap(Q("dkSpV").parentElement, () => setRate(1)); Q("dkRst").onclick = () => { setRate(1); if (AN) setKey(0); };
  // 파형 밀기: 손가락을 따라 움직이는 동안은 소리를 멈추고(끊김 방지) 놓은 뒤 미끄러지다 멈추면 그 자리로 옮겨 이어서 재생
  const pps = () => DK_PPS / rate;
  let lp = null; const lpStop = () => { if (lp) { clearTimeout(lp.t); lp = null; } };
  const openChordEdit = (tp, was) => {
    const back = () => commitTap({ was });
    if (!AN || document.getElementById("dkCe")) return back();
    const B = AN.beats, dn = AN.down || 0, bp = songBeatPos(AN, tp), kp = bp.m * 4 + Math.floor(bp.b), CN = songBeatNames(songApplyEdits(M0, ED, 0)), ON = songBeatNames(M0), rg = tp < B[dn] - 0.01 ? null : songEditRange(CN, kp);
    if (!rg) { toast("곡 박자 밖이라 코드를 고칠 수 없어요 (첫 박 앞·곡 끝 뒤)"); return back(); }
    const [a, z] = rg, nm0 = CN[kp], mi0 = bp.m, ent = ED[mi0] && ED[mi0].ch && ED[mi0].ch.length ? ED[mi0] : null, gid = ent && ent.g;
    const sh = document.createElement("div"); sh.id = "dkCe"; sh.style.cssText = "position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.6);display:flex;align-items:flex-start;justify-content:center;padding:8vh 14px 0";
    sh.innerHTML = `<div style="width:100%;max-width:440px;background:#1d2128;border:1px solid #3a414c;border-radius:18px;padding:16px;color:#eee">
      <div style="font-weight:800;font-size:1.05rem" id="ceT"></div><div style="margin:4px 0 10px;font-size:.88rem;color:#b8b8b8" id="ceS"></div>
      <input id="ceI" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="코드" style="width:100%;box-sizing:border-box;font-size:1.5rem;font-weight:800;padding:10px 12px;border-radius:12px;border:1px solid #4a5260;background:#12151a;color:#ffd27a">
      <div id="ceH" style="margin:6px 0;font-size:.85rem;color:#b8b8b8;min-height:1.3em"></div>
      <label style="display:flex;gap:8px;align-items:center;margin:4px 0 12px;font-size:.92rem"><input type="checkbox" id="ceA" style="width:1.3em;height:1.3em"><span>비슷한 구간도 같이 고치기 <span style="color:#d9b8ff">(보라색으로 표시)</span></span></label>
      <div style="display:flex;gap:8px"><button type="button" id="ceOk" style="flex:2;margin:0">적용</button><button type="button" id="ceUn" class="ghost" style="flex:1;margin:0">되돌리기</button><button type="button" id="ceX" class="ghost" style="flex:1;margin:0">닫기</button></div></div>`;
    document.body.appendChild(sh); const $c = (q) => sh.querySelector(q), ci = $c("#ceI"), hint = $c("#ceH"), chk = $c("#ceA");
    let done = false; const ly = typeof Brand !== "undefined" && Brand.layer ? Brand.layer(() => { sh.remove(); if (!done) { done = true; back(); } }) : { close: () => { sh.remove(); if (!done) { done = true; back(); } } }, shut = () => ly.close();
    $c("#ceT").textContent = `마디 ${mi0 + 1} · ${Math.floor(bp.b) + 1}박`;
    $c("#ceS").textContent = nm0 ? `지금 코드 ${songChordName(nm0, keyN)} · ${z - a}박(${Math.round((z - a) / 4 * 10) / 10}마디)을 한꺼번에 바꿔요` : `코드가 없는 자리 · 여기서 마디 끝까지(${z - a}박)에 새 코드를 넣어요`;
    ci.value = nm0 ? songChordName(nm0, keyN) : ""; chk.checked = !!nm0; chk.disabled = !nm0; $c("#ceUn").style.display = ent ? "" : "none";
    const parse = () => { const p = songParseChords(ci.value); const okk = p.ch.length === 1 && !p.bad.length; hint.style.color = okk ? "#b8b8b8" : "#ff8a80"; hint.textContent = okk ? `${p.ch[0][1]} 로 바꿔요 (예: Gm · F#m · Bb · Dsus4 · C/E)` : p.bad.length ? "알 수 없는 입력: " + p.bad.join(" ") : ci.value.trim() ? "코드는 하나만 입력해 주세요" : "코드를 입력하세요"; return okk ? p.ch[0][1] : null; };
    ci.oninput = parse; parse();
    const apply = () => { const nm = parse(); if (!nm) return; const nameO = songChordName(nm, -keyN), g1 = Date.now().toString(36);
      const manualBeat = (m1) => ED[m1] && ED[m1].ch && ED[m1].ch.length && !ED[m1].auto;
      const ranges = [[a, z, false]]; if (chk.checked && nm0) songSimilarRanges(ON, a, z, (s1, e1) => { for (let m1 = s1 >> 2; m1 <= (e1 - 1) >> 2; m1++) if (manualBeat(m1)) return true; return false; }).forEach((r) => ranges.push([r[0], r[1], true]));
      let CN2 = CN; const kind = new Map(); ranges.forEach(([s1, e1, au]) => { CN2 = songRenameBeats(CN2, s1, e1, nameO); for (let m1 = s1 >> 2; m1 <= (e1 - 1) >> 2; m1++) if (!(kind.get(m1) === false)) kind.set(m1, au); });
      kind.forEach((au, m1) => { const ch = songChordsOfRow(CN2, m1, M0[m1] ? M0[m1].beats : 4); if (!ch.length) return; const e2 = Object.assign({}, ED[m1] || {}, { ch, g: g1 }); if (au) e2.auto = 1; else delete e2.auto; ED[m1] = bmark(e2); });
      saveED(); LE = songLaneEvents(AN, CHORDS, ED, M0); draw(); const n = ranges.length - 1; toast(`고쳤어요${n ? ` · 비슷한 ${n}곳도 같이 고침(보라색)` : ""}`); shut(); };
    $c("#ceOk").onclick = apply; ci.onkeydown = (e) => { if (e.key === "Enter") apply(); }; $c("#ceX").onclick = shut;
    $c("#ceUn").onclick = () => { Object.keys(ED).forEach((k) => { const e2 = ED[k]; if (gid && e2.g === gid) { delete e2.ch; delete e2.g; delete e2.auto; if (!Object.keys(e2).length) delete ED[k]; } }); saveED(); LE = songLaneEvents(AN, CHORDS, ED, M0); draw(); toast("이 고침을 되돌렸어요(같이 고친 곳 포함)"); shut(); };
    sh.onclick = (e) => { if (e.target === sh) shut(); }; ci.addEventListener("focus", () => { try { ci.select(); } catch {} }, { once: true });   // (11/22) 키보드는 칸을 누를 때만 · 누르면 글자 전체 선택
  };
  // (11/14 21:49 사용자 '스크롤 중에 터치하면 원래 위치로 돌아가 버림') 미끄러지는 중·옮기는 중 다시 터치하면 소리 위치(옛 자리)가 아니라 지금 보이는 자리(vp)에서 바로 이어서 잡는다
  let pend = false, pendWas = false;
  const commit = async (w) => { const was = w ?? drag?.was ?? glide?.was; drag = glide = null; const t = Math.max(0, Math.min(vp, Math.max(0, eng.dur() - 0.1))); pend = true; pendWas = !!was;
    try { await load(); if (!alive()) return; await eng.seek(t); lastP = t; lastT = performance.now(); } catch { pend = false; return; }
    pend = false; if (drag || glide) return;   // 옮기는 사이 다시 잡았으면 그 손짓이 이어받는다(vp를 덮어쓰지 않음)
    vp = t; Q("sgT0").textContent = mmss(t); draw();
    try { if (was && alive()) { pauseOthers("song"); await eng.play(); if (alive()) { Q("sgPb").textContent = "❚❚"; kick_(); } } } catch {} };
  cv.onpointerdown = (e) => { try { cv.setPointerCapture(e.pointerId); } catch {} const live = !!glide || pend, was = glide ? glide.was : pend ? pendWas : eng.isPlaying(); glide = null; if (eng.isPlaying()) { eng.pause(); Q("sgPb").textContent = "▶"; }
    drag = { x: e.clientX, t: performance.now(), v: 0, was, moved: false, live }; if (!live) vp = Math.max(0, Math.min(dur(), cur())); kick_();
    lpStop(); const rc = cv.getBoundingClientRect();   // 코드 줄(맨 위 30px)을 0.5초 꾹 누르면 코드 고치기
    if (CHORDS && e.clientY - rc.top < 30) { const x0 = e.clientX, y0 = e.clientY, was0 = drag.was; lp = { x0, y0, t: setTimeout(() => { if (!lp) return; lp = null; drag = null; glide = null; try { navigator.vibrate && navigator.vibrate(15); } catch {} openChordEdit(vp + (x0 - rc.left - cv.clientWidth / 2) / pps(), was0); }, 480) }; } };
  cv.onpointermove = (e) => { if (lp && (Math.abs(e.clientX - lp.x0) > 8 || Math.abs(e.clientY - lp.y0) > 8)) lpStop(); if (!drag) return; const n = performance.now(), dx = e.clientX - drag.x, dt = Math.max(1, n - drag.t); if (Math.abs(dx) > 1) drag.moved = true;
    vp = Math.max(0, Math.min(dur(), vp - dx / pps())); drag.v = 0.7 * drag.v + 0.3 * (dx / dt); drag.x = e.clientX; drag.t = n; Q("sgT0").textContent = mmss(vp); scrubSnd(); };
  let scrT = 0, scrP = -1; const scrubSnd = () => { const n = performance.now(); if (n - scrT < 110 || Math.abs(vp - scrP) < 0.03) return; scrT = n; scrP = vp; try { eng.scrub && eng.scrub(vp); } catch {} };   // (11/28 사용자) 끄는 동안 그 자리 소리
  const up = () => { lpStop(); if (!drag) return; const d = drag; if (!d.moved) { drag = null; return d.live ? commit(d.was) : commitTap(d); }   // 미끄러지는 중 톡 = 그 자리에서 멈추고 이어서 재생
    glide = { v: d.v * 0.5, was: d.was, last: performance.now() }; drag = null;   // (11/14 22:08 사용자 '관성 다시, 아까의 절반') 처음 빠르기 절반 = 미끄러지는 거리 절반
    const step = () => { if (!glide) return; const n = performance.now(), dt = Math.min(50, n - glide.last); glide.last = n; vp = Math.max(0, Math.min(dur(), vp - glide.v * dt / pps())); glide.v *= Math.pow(0.94, dt / 16); Q("sgT0").textContent = mmss(vp); scrubSnd();
      if (Math.abs(glide.v) < 0.015 || vp <= 0 || vp >= dur()) return commit(); requestAnimationFrame(step); }; requestAnimationFrame(step); };
  const commitTap = async (d) => { if (!d.was) { if (alive()) Q("sgPb").onclick(); return; }   // (11/19 사용자) 멈춰 있을 때 파형을 톡 누르면 재생 시작
    if (alive()) { try { await eng.play(); if (alive()) { Q("sgPb").textContent = "❚❚"; kick_(); } } catch {} } };
  cv.onpointerup = up; cv.onpointercancel = up;
  el.querySelectorAll("[data-sgd]").forEach(b => b.onclick = async () => {
    const k = b.dataset.sgd, lab = { mr: "MR", voc: "보컬", orig: "전체" }[k], t0 = b.innerHTML; b.disabled = true; b.innerHTML = "받는 중…";
    const sm = eng.canKey && eng.canKey() ? Math.round(+eng.key() || 0) : 0, rt = Math.round((eng.rate ? +eng.rate() || 1 : 1) * 100) / 100, chg = sm !== 0 || rt !== 1;   // (11/28) 키·속도를 바꿨으면 그대로 다시 만들어 받음
    const tag = chg ? `_${sm ? `키${sm > 0 ? "+" : ""}${sm}` : ""}${rt !== 1 ? `_속도${Math.round(rt * 100)}` : ""}` : "";
    try { const f = chg ? await songKeyFile(k, blob, sm, rt, (m) => { b.innerHTML = m; }) : await blob(k);
      songSave(f, `${(o.name || "원곡").replace(/[\\/:*?"<>|]/g, "_")}_${lab}${tag}.mp3`); toast(`${lab}${chg ? `(${[sm ? `키 ${sm > 0 ? "+" : ""}${sm}` : "", rt !== 1 ? `속도 ${Math.round(rt * 100)}%` : ""].filter(Boolean).join(" · ")})` : ""} 파일을 받았어요(다운로드 폴더)`); }
    catch (e) { toast("받기 실패: " + errMsg(e)); } finally { b.disabled = false; b.innerHTML = t0; }
  });
  draw(); if (o.autoplay) Q("sgPb").onclick();   // 곡 서랍 ‘▶ 듣기’: 같은 터치 안에서 바로 재생 요청
}
// (11/05 00:14 사용자) 레슨 '오늘의 베스트' 전체화면에서 음표 고치기: 그 메이크업 작업 화면을 열고 같은 자리에서 전체화면(음정·타이밍·나누기·고급)
