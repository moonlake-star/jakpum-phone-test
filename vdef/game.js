/* 보컬 드래곤 — 화면 흐름과 연결: 용 선택 → 편한 음 → 제시음 → 3개 웨이브(12/18 사용자: 셋째에 보스 용) → 결과
   맡은 일이 나뉨: config(숫자) · voice(소리 분석) · engine(전투) · dragons(용별 발성 규칙) · render(그림) · sound(소리) · graph(그래프) · 여기(화면·마이크·저장)
   마이크: 시작할 때만 켜고 일시정지·화면 벗어남·끝·닫기마다 완전히 끔. 녹음·전송 없음. 저장은 폰 sn_vdef(숫자만), 배지용 sn_play.vdef, 선생님 리포트용 game-log 'vdef'
   세로로 든 폰에서는 화면을 90도 돌려 그림(전체화면 요청은 쓰지 않음 — 크롬 안내가 게임을 가림) */
(function (G) {
  "use strict";
  const VD = G.VDef = G.VDef || {}, C = VD.config, { cl, med } = VD.math, KEY = "sn_vdef", NOTE = ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];
  const pad = (n) => String(n).padStart(2, "0"), dk = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, nn = (m) => NOTE[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1), esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const read = () => { try { const s = JSON.parse(G.localStorage.getItem(KEY)); return s && typeof s === "object" ? s : {}; } catch (e) { return {}; } };
  const write = (f) => { try { const s = read(); f(s); G.localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch (e) { return false; } };
  const gl = (f, ...a) => { try { if (G.GameLog) G.GameLog[f](...a); } catch (e) {} }, f1 = (v) => v == null ? "—" : (Math.round(v * 10) / 10).toFixed(1), f0 = (v) => v == null ? "—" : String(Math.round(v));
  const DN = (d) => (VD.DIFFS.find((x) => x[0] === d) || VD.DIFFS[0])[1];

  /* 기록 한 판. 못 잰 값은 0이 아니라 null */
  function summary({ eng, dragon, diff, note, base, notes, sex, won, t0, stage }) {
    const S = eng.S, r = eng.module.report(), n = (v, d = 1) => v == null || !Number.isFinite(v) ? null : Math.round(v * 10 ** d) / 10 ** d; return Object.assign({ id: t0.toString(36) + Math.random().toString(36).slice(2, 6), v: VD.VERSION, at: t0, day: dk(new Date(t0)), dragon, diff, sex, base, note, notes, won: !!won, stage: stage || 1, wave: S.wave, hp: n(S.hp / S.maxHp * 100, 0), kills: S.stats.kills, all: S.stats.all, chain: S.stats.bestChain, contacts: S.stats.contacts, bestHold: n(r.bestHold), avgHold: n(r.avgHold), goodTime: n(r.goodTime), voicedTime: n(r.voicedTime), acc: n(r.accuracy, 0), shots: r.shots.map((x) => Math.round(x)), maxE: r.shots.length ? Math.round(Math.max(...r.shots)) : null },
      dragon === "blue" ? { form: n(r.formTime, 2), vibTime: n(r.vibTime), rate: n(r.vibRate), amp: n(r.vibAmp, 0), center: n(r.vibCenter, 0), reg: n(r.vibReg, 0) } : {}, dragon === "red" ? { pulses: r.pulsesOk, miss: r.pulsesBad, links: r.links, links3: r.links, firm: n(r.firm, 0), solid: n(r.firm, 0), air: r.air, gap: n(r.gap, 2), timbre: n(r.timbre, 0), ref: r.timbreRef, noQ: n(r.timbreNull, 0) } : {});
  }
  const logOf = (x) => { const o = { l: x.dragon, d: VD.DIFFS.findIndex((d) => d[0] === x.diff), w: x.won ? 1 : 0, sg: x.wave, sm: x.stage || 1, v: x.kills, k: x.kills, n: x.all, r: x.hp, c: x.chain, sh: x.base }; if (x.acc != null) o.a = x.acc; if (x.bestHold != null) o.b = Math.round(x.bestHold * 10); if (x.rate != null) { o.p = Math.round(x.rate * 10); o.h = x.reg; } if (x.links != null) { o.i = x.links; if (x.firm != null) o.h = x.firm; } return o; };   // game-log.js 칸(숫자만)
  /* 오래 쌓이는 성장 요약: 용·난이도별 첫 기록·최고·날짜별 편한 음(최근 60판 목록과 별도로 지우지 않음) */
  const MAIN = { gold: ["bestHold", "acc"], blue: ["reg", "form", "bestHold"], red: ["links3", "solid", "bestHold"] }, LOW = { form: 1 }, NM = { bestHold: ["최장 유지", "초", 1], acc: ["음정 정확도", "%", 0], reg: ["비브라토 규칙성", "%", 0], form: ["비브라토 시작까지", "초", 1], links3: ["길게 이은 횟수", "번", 0], solid: ["목소리 단단함", "%", 0] }   /* solid = 12/14 새 기준 값. 예전 firm은 후하게 잰 값이라 최고 기록과 섞지 않음 · links3 = 12/18 세 웨이브 판의 횟수(다섯 웨이브 때 기록과 섞지 않음) */;
  const better = (k, a, b) => a != null && b != null && (LOW[k] ? a < b : a > b);
  function grow(s, x) { const g = s.sum = s.sum || {}, id = x.dragon + "|" + x.diff, o = g[id] = g[id] || { n: 0, win: 0, first: {}, best: {}, day: x.day }; o.n++; if (x.won) o.win++; MAIN[x.dragon] && MAIN[x.dragon].forEach((k) => { if (x[k] == null) return; if (o.first[k] == null) o.first[k] = x[k]; if (o.best[k] == null || better(k, x[k], o.best[k])) o.best[k] = x[k]; }); const b = s.bases = s.bases || {}; b[x.day] = x.base; const ks = Object.keys(b).sort(); if (ks.length > 400) delete b[ks[1]]; }
  const stars = (x) => x.won ? 1 + (x.hp >= 50 ? 1 : 0) + (x.acc != null && x.acc >= 70 ? 1 : 0) : 0;
  Object.assign(VD, { summary, logOf, stars, grow, better, noteName: nn });

  const CSS = `
#vdBox{position:fixed;inset:0;z-index:70;background:#0a0b1e;overflow:hidden;color:#f5edff;font-family:"Apple SD Gothic Neo","Noto Sans KR",sans-serif;word-break:keep-all;-webkit-user-select:none;user-select:none;touch-action:manipulation;--gold:#f5d596;--line:#b98f55;--dim:#cbbfe6}
#vdBox *{box-sizing:border-box;min-width:0}#vdBox [hidden]{display:none!important}#vdBox .vdR{position:absolute;left:0;top:0;transform-origin:0 0;overflow:hidden;font-size:16px;line-height:1.35}#vdBox canvas{display:block}#vdBox .vdC{position:absolute;inset:0;width:100%;height:100%}
#vdBox button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent}#vdBox button:focus-visible{outline:3px solid #ffe08a;outline-offset:2px}
#vdBox .se{font-family:"Song Myung","Nanum Myeongjo","Apple Myungjo",serif}
#vdBox .fr{position:relative;background:linear-gradient(180deg,rgba(30,22,62,.9),rgba(12,10,32,.93));border:1.5px solid var(--line);border-radius:1em;box-shadow:0 0 0 1px rgba(0,0,0,.45),inset 0 0 0 3px rgba(12,10,32,.75),inset 0 0 0 4px rgba(245,213,150,.28),0 .4em 1.4em rgba(0,0,0,.4)}
#vdBox .fr.dia::before,#vdBox .fr.dia::after{content:"";position:absolute;top:50%;width:.72em;height:.72em;background:linear-gradient(135deg,#fff0c4,#b07a34);transform:translateY(-50%) rotate(45deg);border-radius:.1em;box-shadow:0 0 .6em rgba(255,200,110,.7)}#vdBox .fr.dia::before{left:-.4em}#vdBox .fr.dia::after{right:-.4em}
#vdBox .vdTop{position:absolute;left:calc(.7em + var(--sl));right:calc(.7em + var(--sr));top:calc(.55em + var(--st));display:flex;align-items:center;gap:.8em;pointer-events:none}#vdBox .vdTop>*{pointer-events:auto}
#vdBox .vIc{width:3em;height:3em;min-width:48px;min-height:48px;border-radius:50%!important;display:grid;place-items:center;flex:none}#vdBox .vIc svg{width:46%;height:46%}
#vdBox .vNm{text-shadow:0 2px 8px #000,0 0 2px #000;font-size:1.28em;line-height:1.15;white-space:nowrap}#vdBox .vNm small{display:block;font-size:.62em;color:var(--dim);font-family:"Noto Sans KR",sans-serif}
#vdBox .vdTop .vIc,#vdBox .wv{border:1.5px solid #ffc27a;background:linear-gradient(180deg,rgba(22,22,64,.92),rgba(10,10,36,.94));box-shadow:0 0 .6em rgba(255,130,40,.75),inset 0 0 .5em rgba(255,150,70,.25)}#vdBox .wv{margin-left:auto;display:flex;align-items:center;gap:1em;padding:.42em 1.2em;font-size:1em;letter-spacing:.06em;white-space:nowrap;border-radius:2em!important}#vdBox .wv i{width:.72em;height:.72em;border-radius:50%;background:#4a4468}#vdBox .wv i.on{background:linear-gradient(135deg,#fff0c0,#ff9a2c);border-radius:.12em;rotate:45deg;box-shadow:0 0 .7em #ff9a3c}#vdBox .wv i.cur{background:#fff;box-shadow:0 0 .8em #cfd0ff}#vdBox .dots{display:flex;align-items:center;gap:1.1em;position:relative}#vdBox .dots::before{content:"";position:absolute;left:.3em;right:.3em;top:50%;height:2px;margin-top:-1px;background:#4a4468}#vdBox .dots i{position:relative}
/* (12/18 사용자 시안) 화면 글자는 이름 · WAVE · 여의주 아래 충전율 하나뿐. 안내 줄·체력 막대·유지 시간 없음 */
#vdBox .vPct{position:absolute;transform:translate(-50%,-50%);z-index:4;border:1.5px solid #ffd79a!important;border-radius:2em;background:linear-gradient(180deg,#151a45,#0b0e2c)!important;box-shadow:0 0 .55em #ff8a2c,inset 0 0 .5em rgba(255,150,60,.35);min-width:4.4em;height:1.75em;padding:0 .7em!important;font-weight:800!important;font-size:1.12em!important;line-height:1;color:#ffe9b4!important;white-space:nowrap;text-shadow:0 0 .5em rgba(255,190,90,.6)}#vdBox .vPct::before,#vdBox .vPct::after{content:"«";position:absolute;top:44%;translate:0 -50%;right:calc(100% + .15em);color:#ffc98a;text-shadow:0 0 .4em #ff8a2c}#vdBox .vPct::after{content:"»";right:auto;left:calc(100% + .15em)}#vdBox .vPct svg{width:1.15em;height:1.15em;vertical-align:-.2em;margin-right:.25em}#vdBox .vPct small{font-size:.82em}#vdBox .vPct.rdy{border-color:#fff3c8!important;box-shadow:0 0 1em #ffb03a,inset 0 0 .6em rgba(255,190,90,.6)}
#vdBox .vdOrb{position:absolute;border-radius:50%;transform:translate(-50%,-50%);z-index:3}#vdBox .vdOrb.rdy::after{content:"";position:absolute;inset:-5%;border-radius:50%;border:3px solid #fff3c8;animation:vdRdy 1.1s infinite;pointer-events:none}#vdBox .vdOrb.vFull::after{animation-duration:.55s;border-width:4px}@keyframes vdRdy{0%{transform:scale(.86);opacity:0}40%{opacity:.95}100%{transform:scale(1.2);opacity:0}}
/* (12/18 사용자 '적룡은 어떻게 해야 불꽃이 나가는지 알기가 어렵다') 부를 모양 네 칸 + 지금 할 일 한 줄. 제시음이 울릴 때도 같은 칸이 박자대로 켜짐 */
#vdBox .vRd{position:absolute;left:66%;bottom:calc(.5em + var(--sb,0px));transform:translateX(-50%);z-index:4;pointer-events:none;text-align:center;white-space:nowrap}#vdBox .vRd .rt{margin:0 0 .3em;font-size:1.3em;font-weight:800;color:#fff3d6;text-shadow:0 0 6px #000,0 1px 3px #000,0 0 2px #000}#vdBox .vRd .vK{display:flex;gap:.4em;justify-content:center}#vdBox .vRd .vK b{position:relative;overflow:hidden;min-width:2.9em;padding:.22em .5em;border-radius:.7em;border:2px solid #8d6a5c;background:rgba(14,10,34,.85);color:#d8c4bb;font-size:1.3em;line-height:1.2}#vdBox .vRd .vK .r3{min-width:8.5em}#vdBox .vRd .r3 span{position:relative}#vdBox .vRd .r3 i{position:absolute;left:0;top:0;bottom:0;width:0;background:linear-gradient(90deg,#ff5a2a,#ffc24a)}
#vdBox .vRd .vK b.on{border-color:#ffe08a;background:linear-gradient(180deg,#ffb13d,#ef4f22);color:#fff;text-shadow:0 1px 2px #7a1a08}#vdBox .vRd .vK b.cur{border-color:#fff0b8;color:#fff;box-shadow:0 0 .8em #ff8a2c;animation:vdCur .7s infinite alternate}@keyframes vdCur{to{box-shadow:0 0 .2em #ff8a2c;border-color:#ff9d4a}}
#vdBox .vPct .hl{color:#8dffb0;text-shadow:0 0 .6em #2ee67a}
#vdBox .gw{position:absolute;pointer-events:none;z-index:3}#vdBox .gw canvas{width:100%;height:100%}
#vdBox .combo{position:absolute;left:67%;top:42%;transform:translate(-50%,-50%) rotate(-7deg) skewX(-8deg);text-align:center;pointer-events:none;z-index:4;white-space:nowrap;font-weight:900;line-height:1;animation:vdCombo 1.5s both}#vdBox .combo i{display:block;font-style:normal;font-size:1.7em;background:linear-gradient(180deg,#fff,#ffe07a 50%,#ff9d2e);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 0 #7a2a08) drop-shadow(0 0 10px #ff8a2a)}#vdBox .combo b{font-size:3.1em;background:linear-gradient(180deg,#fff,#ffd45a 45%,#ff5f2e);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 3px 0 #7a1a08) drop-shadow(0 0 14px #ff6a3a)}#vdBox .combo.blue i,#vdBox .combo.blue b{background-image:linear-gradient(180deg,#fff,#a6f2ff 45%,#3a8dff)}#vdBox .combo.blue i,#vdBox .combo.blue b{filter:drop-shadow(0 3px 0 #0a2a7a) drop-shadow(0 0 14px #3a9dff)}@keyframes vdCombo{0%{opacity:0;scale:2.4}12%{opacity:1;scale:.92}20%{scale:1.06}30%,70%{opacity:1;scale:1}100%{opacity:0;scale:1.1;translate:0 -.8em}}
#vdBox .skill{position:absolute;left:66%;top:44%;transform:translate(-50%,-50%);font-size:2.5em;color:#fff;-webkit-text-stroke:.05em rgba(30,10,30,.85);paint-order:stroke fill;text-shadow:0 0 .12em #000,0 0 .5em var(--c1),0 0 1em var(--c1);pointer-events:none;z-index:4;white-space:nowrap;animation:vdSkill 1s both}@keyframes vdSkill{0%{opacity:0;letter-spacing:1em}25%{opacity:1;letter-spacing:.12em}70%{opacity:1}100%{opacity:0;letter-spacing:.2em}}
#vdBox .vBig{position:absolute;left:66%;top:44%;transform:translate(-50%,-50%);text-align:center;pointer-events:none;z-index:4;white-space:nowrap;text-shadow:0 2px 12px #000,0 0 3px #000}#vdBox .vBig b{display:block;font-size:4.6em;line-height:1.05;color:#ffe9b8;text-shadow:0 0 .3em #ff9a3c,0 3px 6px #000}#vdBox .vBig span{font-size:1.3em}
#vdBox .br2{position:absolute;left:66%;top:66%;transform:translate(-50%,-50%);padding:.25em 3em;font-size:1.3em;font-weight:700;white-space:nowrap;color:#d2fff0;text-shadow:0 0 6px #000,0 1px 3px #000;background:linear-gradient(90deg,transparent,rgba(6,20,30,.72) 25%,rgba(6,20,30,.72) 75%,transparent);pointer-events:none;z-index:4}
#vdBox .pn{position:absolute;z-index:6;left:50%;right:calc(1em + var(--sr));top:calc(.5em + var(--st));bottom:calc(.5em + var(--sb));display:flex;flex-direction:column;justify-content:space-between;gap:.35em;padding:.6em 1.1em;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none}#vdBox .pn::-webkit-scrollbar{display:none}#vdBox .pn.vMid{justify-content:center;left:22%;right:22%;top:50%;bottom:auto;transform:translateY(-50%);max-height:94%;text-align:center;padding:1.2em 1.6em;gap:.7em}#vdBox .pn>*{flex:none}#vdBox .pn p{margin:0}
#vdBox .gr0{position:absolute;z-index:6;right:calc(50% + 1em);bottom:calc(.6em + var(--sb));width:27%;min-width:17em;padding:.5em .8em .55em;display:flex;flex-direction:column;gap:.3em;text-align:left;color:inherit;font-family:inherit}#vdBox .gr0 small,#vdBox .gr0>span:only-of-type:not(.gm){font-size:.82em;color:var(--dim)}#vdBox .gt{display:flex;justify-content:space-between;align-items:baseline;gap:.5em;white-space:nowrap}#vdBox .gm{display:flex;gap:.8em;align-items:stretch}#vdBox .gn{display:flex;flex-direction:column;line-height:1.25;white-space:nowrap}#vdBox .gn b{font-size:1.9em;line-height:1.1;color:#ffe7b8;font-variant-numeric:tabular-nums}#vdBox .gn b i{font-style:normal;font-size:.5em;margin-left:.1em}#vdBox .gb{flex:1;display:flex;align-items:flex-end;justify-content:flex-end;gap:.25em;min-height:5em;padding-top:1.1em}#vdBox .gb i{position:relative;flex:1;max-width:1.7em;border-radius:.3em .3em 0 0;background:linear-gradient(180deg,#8f7bc4,#4b3d7e)}#vdBox .gb i.on{background:linear-gradient(180deg,#fff0b8,#ff9d2e);box-shadow:0 0 .8em rgba(255,170,60,.6)}#vdBox .gb em{position:absolute;left:50%;bottom:100%;transform:translateX(-50%);font-style:normal;font-size:.66em;line-height:1.3;color:#d9cff0;white-space:nowrap}#vdBox .gb i.on em{color:#ffe7b8;font-weight:700;font-size:.78em}
#vdBox .tt{font-size:2.3em;line-height:1.05;margin:0;font-weight:400;background:linear-gradient(180deg,#fff6dc,#f3c777 60%,#c07f35);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 3px rgba(0,0,0,.7))}#vdBox .hd{display:flex;align-items:center;justify-content:space-between;gap:.6em}
#vdBox .dg{display:grid;grid-template-columns:repeat(3,1fr);gap:.5em}#vdBox .dg button{border:2px solid #5a4a7e;border-radius:.8em;padding:.3em .3em;background:rgba(20,14,44,.8);min-height:3.7em;text-align:center}#vdBox .dg b{display:block;font-size:1.35em;color:var(--k)}#vdBox .dg button{position:relative}#vdBox .dg em{position:absolute;right:.3em;top:-.7em;font-style:normal;font-size:.78em;font-weight:700;background:#ffe08a;color:#3a1c00;border-radius:1em;padding:.05em .6em}#vdBox table{width:100%;border-collapse:collapse;font-size:.98em}#vdBox td,#vdBox th{padding:.28em .3em;border-bottom:1px solid #4b3d6e;text-align:center}#vdBox td:first-child{text-align:left}#vdBox th{color:var(--dim);font-weight:500}#vdBox .dg span{font-size:.88em;line-height:1.2;display:block}#vdBox .dg .on{border-color:var(--k);background:linear-gradient(180deg,color-mix(in srgb,var(--k) 34%,#140e2c),#140e2c);box-shadow:0 0 1em color-mix(in srgb,var(--k) 55%,transparent)}
#vdBox .sg{display:flex;border:1.5px solid #5a4a7e;border-radius:.8em;overflow:hidden}#vdBox .sg button{flex:1 1 auto;min-height:2.7em;font-weight:700;padding:0 .2em;white-space:nowrap}#vdBox .sg button[data-lk]{opacity:.5;font-size:.86em}#vdBox .sg .on{background:linear-gradient(180deg,#ffdf9c,#e09a3e);color:#2a1600}
#vdBox .vdSx{min-width:3em;line-height:1.2;font-size:.95em;font-weight:700;color:#ffe7b8;border:1.5px solid #5a4a7e;border-radius:.8em;padding:.25em .7em;background:rgba(20,14,44,.6)}#vdBox .vdSx small{display:block;font-weight:500;font-size:.8em;color:var(--dim)}#vdBox .op{display:flex;gap:.5em;flex-wrap:wrap}#vdBox .op button{flex:1;min-height:2.6em;border:1.5px solid #5a4a7e;border-radius:.8em;padding:.2em .6em;font-size:.93em;line-height:1.2;background:rgba(20,14,44,.6)}#vdBox .op .on{border-color:#8fe6c8;color:#d4fff0;background:rgba(30,90,80,.5)}#vdBox .op small{display:block;color:var(--dim);font-size:.88em}
#vdBox .vRes .rw{flex-wrap:nowrap;position:sticky;bottom:0;z-index:2}#vdBox .vRes .rw{gap:.4em}#vdBox .vRes .rw .ln,#vdBox .vRes .rw .go{flex:1 1 auto;white-space:nowrap;padding:0 .7em}#vdBox .vRes .rw .go{font-size:1.2em;min-height:2.8em}#vdBox .vRes .rw:has(>:nth-child(4)){gap:.25em}#vdBox .vRes .rw:has(>:nth-child(4))>*{padding:0 .35em;font-size:.92em}#vdBox .go{min-height:2.6em;border-radius:2em;font-size:1.32em;font-weight:800;color:#3a1c00;background:linear-gradient(180deg,#fff0c0,#ffc45e 45%,#ee8d24);box-shadow:0 .16em 0 #8a4308,0 0 1.2em rgba(255,170,60,.5);padding:0 1.2em}#vdBox .go:active{transform:translateY(.1em)}#vdBox .go[disabled]{filter:grayscale(.7);opacity:.7}#vdBox .ln{min-height:3em;border:1.5px solid #8a73b4;border-radius:2em;padding:0 1.1em;font-weight:700;background:rgba(20,14,44,.7)}#vdBox .rw{display:flex;gap:.6em;justify-content:center;flex-wrap:wrap}#vdBox .rw .go{flex:1.4}#vdBox .rw .ln{flex:1}
#vdBox .sub{font-size:.95em;color:var(--dim)}#vdBox .er{color:#ffd0c4;border:1.5px solid #ff8d78;border-radius:.8em;padding:.5em .8em;background:rgba(90,20,30,.5)}#vdBox .mt{height:1em;border-radius:1em;background:#1b1436;overflow:hidden;border:1.5px solid #5a4a7e}#vdBox .mt i{display:block;height:100%;width:0;background:linear-gradient(90deg,#6fe6ff,#ffd56d,#ff7ad1)}#vdBox .two{font-style:normal;display:inline-flex;flex-direction:column;align-items:center;line-height:1;vertical-align:middle}#vdBox .two i{font-style:normal}#vdBox .two .ar{font-family:sans-serif;font-size:.8em;line-height:1.05;color:#8fe9ff}#vdBox .say .two{font-size:.66em}#vdBox .vBig b .two{font-size:.82em}#vdBox .nt{font-size:3.2em;line-height:1;color:#ffe7b8}#vdBox .st2{display:flex;align-items:center;justify-content:center;gap:1em}#vdBox .st2 button{width:3em;height:3em;border-radius:50%;border:1.5px solid #8a73b4;font-size:1.2em;font-weight:800}
#vdBox .rs{display:grid;grid-template-columns:repeat(3,1fr);gap:.4em}#vdBox .rs div{background:rgba(10,8,28,.65);border:1px solid #4b3d6e;border-radius:.6em;padding:.3em .2em;text-align:center}#vdBox .rs b{display:block;font-size:1.3em;color:#ffe7b8}#vdBox .rs small{font-size:.86em;color:var(--dim)}#vdBox .sr{font-size:2em;letter-spacing:.1em;line-height:1;color:#4a3d66}#vdBox .sr i{font-style:normal;color:#ffd45a;text-shadow:0 0 .5em #ff9d2e}#vdBox .vl{display:flex;align-items:center;gap:.6em;font-size:.95em}#vdBox .vl input{flex:1;accent-color:#ffc45e;height:1.5em}
@media(prefers-reduced-motion:reduce){#vdBox .combo,#vdBox .skill{animation-duration:1.2s}}`;
  const SVG = { spk: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor"/><path d="M16.5 9a4.2 4.2 0 0 1 0 6M19 6.4a8 8 0 0 1 0 11.2"/></svg>', pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="3" width="5" height="18" rx="1.5"/><rect x="14" y="3" width="5" height="18" rx="1.5"/></svg>', back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4 7 12l8 8"/></svg>' };

  let cur = null;
  /* host: { actx, yin, oct, octReset, gate, tone(midi, sec), micMsg(e) → [제목, 안내], onClose, badges|null, teacher } */
  VD.open = function (host, env) {
    if (cur || !G.document) return; const d = G.document;
    if (!d.getElementById("vdCss")) { const s = d.createElement("style"); s.id = "vdCss"; s.textContent = CSS; d.head.appendChild(s); const l = d.createElement("link"); l.rel = "stylesheet"; l.media = "print"; l.onload = () => { l.media = "all"; }; l.href = "https://fonts.googleapis.com/css2?family=Jua&family=Song+Myung&display=swap"; d.head.appendChild(l); }
    const box = d.createElement("div"); box.id = "vdBox"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "보컬 드래곤"); box.innerHTML = `<div class="vdR"><canvas class="vdC" aria-hidden="true"></canvas><div class="vdH"></div><div class="vdP"></div></div>`; d.body.appendChild(box);
    const $ = (q) => box.querySelector(q), root = $(".vdR"), hud = $(".vdH"), pan = $(".vdP"), sv = read(), set = Object.assign({ dragon: "gold", diff: "easy", vol: .8, ear: false, hap: true, calm: !!(G.matchMedia && G.matchMedia("(prefers-reduced-motion:reduce)").matches) }, sv.set); set.hap = true; set.calm = !!(G.matchMedia && G.matchMedia("(prefers-reduced-motion:reduce)").matches); set.ear = !!(host.ear && host.ear());   /* (12/18 사용자 '이 버튼들 삭제') 스피커·번쩍임·진동 단추 없음 → 이어폰은 자동, 진동은 늘 켬, 번쩍임은 폰 설정을 따름(예전에 꺼 둔 값이 남지 않게) */ /* 저장값 대신 지금 듣는 기기 — 예전에 켜 둔 이어폰 설정이 스피커에서 남지 않게 */ if (!VD.getDragon(set.dragon)) set.dragon = "gold"; if (!C.difficulty[set.diff]) set.diff = "easy";
    const scene = VD.createScene($(".vdC"), { base: env.base, ver: env.art, still: set.calm }), ctx = host.actx(), snd = VD.createSound(ctx, { vol: set.vol, ear: set.ear }), hap = VD.createHaptics(set.hap), keepSet = () => write((s) => { s.set = Object.assign({}, set); });
    let W = 0, H = 0, raf = 0, last = 0, mode = "select", gen = 0, mic = null, trk = null, lastPcm = 0, lock = null, eng = null, dg = VD.getDragon(set.dragon), seq = [], paused = false, ignore = 0, graph = null, cal = null, note = null, base = null, notes = [], sub = null, memo = {}, t0 = 0, logged = false, learn = false, lastView = null, resumeT = null, tester = null, err = "";
    let pauseLy = null, dropping = false, resuming = false, rot = false; const layer = (fn) => G.Brand && G.Brand.layer ? G.Brand.layer(fn) : { close: fn };

    /* ── 크기·방향 ── */
    function size() {
      const w = box.clientWidth, h = box.clientHeight; rot = h > w; W = rot ? h : w; H = rot ? w : h; root.style.width = W + "px"; root.style.height = H + "px"; root.style.transform = rot ? `translateX(${w}px) rotate(90deg)` : ""; root.style.fontSize = cl(Math.min(H / 412, W / 780) * 15.5, 12.5, 26) + "px";
      const e = (s) => `env(safe-area-inset-${s},0px)`; [["--sl", rot ? "top" : "left"], ["--sr", rot ? "bottom" : "right"], ["--st", rot ? "right" : "top"], ["--sb", rot ? "left" : "bottom"]].forEach(([k, v]) => root.style.setProperty(k, e(v))); scene.resize(W, H, Math.min(G.devicePixelRatio || 1, 2)); place();
    }
    function place() {   // 시안 자리: 여의주(누르면 제시음) · 그 바로 아래 충전율 · 음정 판(판 왼쪽 끝 ~ 여의주 가운데 다이아몬드)
      const o = hud.querySelector(".vdOrb"), g = scene.geo(); if (!o) return; const r = Math.max(64, g.or * 2.3), p = hud.querySelector(".vPct"), w = hud.querySelector(".gw"); o.style.left = g.ox + "px"; o.style.top = g.oy + "px"; o.style.width = o.style.height = r + "px"; p.style.left = g.ox + "px"; p.style.top = Math.min(g.pct, H - 16) + "px";
      const ww = g.ox - g.px + g.pu * .45; w.style.cssText = `left:${g.px}px;top:${g.oy - g.ph / 2}px;width:${ww}px;height:${g.ph}px`; if (graph) graph.size(ww, g.ph, Math.min(G.devicePixelRatio || 1, 2), g.pw, g.ox - g.px, g.pu);
    }
    const put = (q, k, v) => { const id = q + k; if (memo[id] === v) return; memo[id] = v; const e = hud.querySelector(q); if (!e) return; if (k === "text") e.textContent = v; else if (k === "html") e.innerHTML = v; else if (k === "class") e.className = v; else e.style[k] = v; };
    const panel = (html, cls) => { pan.innerHTML = html ? `<div class="pn fr ${cls || ""}">${html}</div>` : ""; };
    const pop = (cls, html, ms) => { const e = d.createElement("div"); e.className = cls; e.innerHTML = html; hud.appendChild(e); G.setTimeout(() => e.remove(), ms); return e; };

    /* ── 마이크 ── octFix는 연습 화면과 같은 것을 나눠 쓰므로 시계도 같은 performance.now()로(다른 시계를 주면 매 장면 처음부터 다시 판단) */
    let floor0 = 0;
    function micOff() { gen++; if (host.cut) host.cut();   /* 예약된 제시음도 함께 멈춤 */ if (mic) { mic.close(); mic = null; } if (trk) floor0 = trk.floor; trk = null; if (lock) { try { lock.release().catch(() => {}); } catch (e) {} lock = null; } host.octReset(); }
    async function micOn() {
      const my = ++gen; try {
        if (host.actx() !== ctx) throw new Error("ctx"); if (ctx.state !== "running") await Promise.race([ctx.resume(), new Promise((ok) => G.setTimeout(ok, 800))]);   // 화면을 벗어나면 앱이 오디오를 재움 → 다시 깨움
        const m = await VD.openMic(ctx, (x) => { if (my === gen) pcm(x); }, () => { if (my === gen) fault("마이크 연결이 끊겼어요"); }, () => my === gen && !!cur); if (!m) return false; if (my !== gen || !cur) { m.close(); return false; }
        mic = m; if (host.detectEar) host.detectEar(); trk = VD.createTracker({ sr: m.sr, yin: host.yin, oct: (m) => host.oct(m, G.performance.now()), gate: host.gate, cfg: C, learn: () => learn, floor0: paused ? floor0 : 0, soft: dg.id === "red" }); earS.reset();   /* 이어하기는 방금 잰 방 소음을 그대로 */ host.octReset(); lastPcm = G.performance.now();
        try { if (G.navigator.wakeLock) G.navigator.wakeLock.request("screen").then((l) => { if (my === gen && mic) lock = l; else l.release().catch(() => {}); }, () => {}); } catch (e) {} return true;
      } catch (e) { if (my === gen && cur) { const m = host.micMsg(e); fault(`${m[0]} · ${m[1]}`); } return false; }
    }
    function fault(msg) {   // 장치 문제는 벌점 없이 멈춤
      err = msg; if (mode === "play") pause(); else if (/^cal/.test(mode)) calFail(); else { micOff(); if (sub) sub.close(); else select(); }
    }
    /* (12/14 사용자 '그래프가 너무 민감해 — 음정유지 연습 정도로') 연습 화면과 같은 셈: 3점 중간값 → 0.11초 부드럽게, 1.2반음 넘는 도약은 바로. 청룡은 출렁임이 그림이라 원래 선 */
    const cm = { r: [], v: null, t: -9 }, stopS = VD.stopSense(C.tune.release), earS = VD.shortEar(C.tune.red.ear);
    function calm(c, t) {
      cm.r.push(c); if (cm.r.length > 3) cm.r.shift(); const a = cm.r.filter((q) => q != null).sort((p, q) => p - q); if (c == null || a.length < 2) return null; const v = a[a.length >> 1], dt = t - cm.t; cm.t = t;
      cm.v = cm.v == null || dt > .25 || Math.abs(v - cm.v) > 120 ? v : cm.v + (v - cm.v) * (1 - Math.exp(-dt / .11)); return cm.v;
    }
    function pcm(x) {
      if (!trk) return; lastPcm = G.performance.now(); for (const f of trk.push(x)) {
        if (mode === "calib") { calStep(f); continue; } if (mode !== "play" || !eng || paused) continue;
        const live = eng.S.phase === "active" && f.t >= ignore; const gd = eng.S.guard = f.t < guardT; f.quiet = stopS.step(f); if (f.midi != null) lastM = f.midi; else if (gd && !f.quiet && f.lv >= 1) f.midi = lastM;   /* 가득 찬 소리가 스피커로 나는 동안(소리 시계로 0.75초): 음을 놓쳐도 목소리가 이어지면 이어진 것으로 봄. 멈추면 그때도 바로 발사 */ const pm = dg.id === "red" ? earS.step(f, note).ear : f.midi;   /* 적룡은 짧은 “아!”용 귀로 들음 */ f.cents = live && pm != null && !f.quiet ? (pm - note) * 100 : null; f.f0 = pm != null ? C.referenceA4Hz * Math.pow(2, (pm - 69) / 12) : 0; f.feat = feat; f.sm = calm(f.cents, f.t); eng.feed(f); if (eng.S.phase === "active" && graph) graph.push(dg.id === "blue" ? f : Object.assign({}, f, { cents: f.sm }), eng.module.view());
      }
    }
    const feat = (a, b, hz) => trk ? VD.timbre(trk.slice(a, b), trk.sr, hz) : null;

    /* ── 화면 1: 용·난이도 ── */
    const leaveToSelect = () => { dropPause(); seq = []; resumeT = null; if (mode === "play" && !logged) { gl("quit"); } micOff(); eng = null; paused = false; scene.clear(); snd.sing(false); select(); };
    const inSub = () => { if (!sub) sub = layer(() => { sub = null; if (cur) leaveToSelect(); }); };
    function select() {
      mode = "select"; scene.setHero(true); hud.innerHTML = ""; memo = {}; graph = null; snd.bgm("calm");
      panel(`<div class="hd"><button type="button" class="fr vIc" data-v="back" aria-label="뒤로">${SVG.back}</button><h2 class="tt se" style="flex:1;text-align:center">보컬 드래곤</h2>${(base = today()) == null ? `<span style="width:3em"></span>` : `<button type="button" class="vdSx" data-v="recal0" aria-label="편한 음 다시 재기">${nn(base)} · ${sexN(base)}<small>다시 재기</small></button>`}</div>
        ${err ? `<p class="er" role="alert">${esc(err)}</p>` : ""}<div class="dg">${VD.dragons().map((x) => `<button type="button" data-dr="${x.id}" class="${x.id === set.dragon ? "on" : ""}" aria-pressed="${x.id === set.dragon}" style="--k:${x.colors.main}">${x.id === "gold" ? "<em>처음 추천</em>" : ""}<b class="se">${x.name}</b><span>${x.skill}</span></button>`).join("")}</div>
        <p style="font-size:1.04em;text-align:center">${dg.how}<br><span class="sub">${dg.verb}</span></p>
        <div class="sg" role="group" aria-label="난이도">${VD.diffsOf(dg).map(([k, n]) => `<button type="button" data-df="${k}" class="${k === set.diff ? "on" : ""}" aria-pressed="${k === set.diff}"${opened(k) ? "" : ` data-lk aria-label="${n} 잠김"`}>${opened(k) ? "" : "🔒"}${n}${dg.pair ? ` <small>${VD.gap(dg.pair(C, k))}</small>` : ""}</button>`).join("")}</div>
        <button type="button" class="go" data-v="start">수호 시작</button>`); pan.insertAdjacentHTML("beforeend", growCard()); err = "";
    }
    /* (12/14 사용자 '내 성장은 이 위치에 숫자나 그래프로') 왼쪽 아래 성벽 자리: 지금 고른 용·난이도의 최근 8판 막대 + 숫자. 누르면 자세히 */
    function growCard() {
      const S = read(), [k, k2] = MAIN[set.dragon] || MAIN.gold, [nm, u, g1] = NM[k], o = (S.sum || {})[set.dragon + "|" + set.diff], rs = (S.runs || []).filter((x) => x.dragon === set.dragon && x.diff === set.diff), a = rs.filter((x) => x[k] != null).slice(-8), v = (z, g) => z == null ? "—" : z.toFixed(g), l = rs[rs.length - 1];
      if (!l) return `<button type="button" class="fr gr0" data-v="grow"><b>내 성장</b><span>한 판을 마치면 여기에 그래프가 자라나요</span></button>`;
      const top = Math.max(...a.map((x) => x[k]), 1e-6), n2 = NM[k2];
      return `<button type="button" class="fr gr0" data-v="grow" aria-label="내 성장 자세히 보기"><span class="gt"><b>내 성장</b><small>지난번 ${l.won ? "승리" : l.wave + "웨이브"} · ${o ? o.n : rs.length}판</small></span><span class="gm"><span class="gn"><small>${nm}</small><b>${v(l[k], g1)}<i>${l[k] == null ? "" : u}</i></b><small>최고 ${o && o.best[k] != null ? v(o.best[k], g1) + u : "—"}</small><small>${n2[0]} ${l[k2] == null ? "—" : v(l[k2], n2[2]) + n2[1]}</small></span><span class="gb" aria-hidden="true">${a.map((x, i) => `<i class="${i === a.length - 1 ? "on" : ""}" style="height:${Math.max(6, Math.round(x[k] / top * 100))}%"><em>${v(x[k], g1)}</em></i>`).join("")}</span></span></button>`;
    }
    function growth() {
      const S = read(), runs = S.runs || [], b = Object.entries(S.bases || {}).sort((p, q) => p[0] < q[0] ? -1 : 1), row = []; VD.dragons().forEach((x) => VD.DIFFS.forEach(([k, dn]) => { const o = (S.sum || {})[x.id + "|" + k]; if (!o) return; const r = runs.filter((z) => z.dragon === x.id && z.diff === k).slice(-5);
        (MAIN[x.id] || []).slice(0, 2).forEach((m, i) => { const [nm, u, g1] = NM[m], a = r.map((z) => z[m]).filter((z) => z != null), v = (z) => z == null ? "—" : z.toFixed(g1) + u; row.push(`<tr><td>${i ? "" : `<b style="color:${x.colors.main}">${x.name}</b> ${dn} · ${o.n}판<br>`}<span class="sub">${nm}</span></td><td>${v(o.first[m])}</td><td>${v(a.length ? a.reduce((p, q) => p + q, 0) / a.length : null)}</td><td><b>${v(o.best[m])}</b></td></tr>`); }); }));
      panel(`<div class="hd"><button type="button" class="fr vIc" data-v="list" aria-label="뒤로">${SVG.back}</button><h2 class="tt se" style="flex:1;text-align:center;font-size:1.8em">내 성장</h2><span style="width:3em"></span></div>${row.length ? `<table><tr><th></th><th>처음</th><th>최근 5판</th><th>최고</th></tr>${row.join("")}</table>${b.length ? `<p class="sub" style="text-align:center">편한 음 ${nn(b[0][1])}(${+b[0][0].slice(5, 7)}/${+b[0][0].slice(8)})${b.length > 1 ? ` → ${nn(b[b.length - 1][1])}(${+b[b.length - 1][0].slice(5, 7)}/${+b[b.length - 1][0].slice(8)})` : ""}</p>` : ""}` : `<p style="text-align:center;margin:auto">한 판을 마치면 여기에 처음·최근·최고 기록이 쌓여요</p>`}<div style="flex:1"></div>`);
    }
    /* 전설부터는 같은 용으로 앞 단계를 이기면 열림(스페이스소닉과 같음). 선생님은 모두 열림 */
    const opened = (k) => { if (host.teacher || !C.tune.above[k]) return true; const L = VD.diffsOf(dg).map((x) => x[0]), p = L[L.indexOf(k) - 1], s = read(); return !!((s.clear || {})[dg.id + "|" + p] || (s.runs || []).some((r) => r.won && r.dragon === dg.id && r.diff === p)); };
    let loadTok = 0; function pick(id) { set.dragon = id; dg = VD.getDragon(id); if (!VD.diffsOf(dg).some(([k]) => k === set.diff) || !opened(set.diff)) set.diff = "hard"; keepSet(); const k = ++loadTok; select(); scene.load(id).then(() => { if (k === loadTok && cur) { scene.setDragon(id); scene.warm(id).catch(() => {}); }   /* 고르는 동안 전투 그림을 미리 받음 */ }, (e) => { if (k === loadTok && cur) { scene.setDragon(id); err = e.message + " · 인터넷이 이어지면 다시 눌러 주세요"; select(); } }); }

    /* ── 화면 2: 편한 음 ── (12/14 사용자 '편한 음을 내보라고 하고, 그 음으로 남녀를 자동 판별, 제시음은 편한 음보다 위쪽 위주로 다양하게')
       하루 한 번 재고, 재면 확인 단추 없이 바로 전투. 시작 화면 오른쪽 위에서 다시 잴 수 있음 */
    let only = false;   // 시작 화면에서 편한 음만 다시 잴 때
    const today = () => { const n = read().note; return n && n.day === dk() && Number.isFinite(n.base) ? n.base : null; }, sexN = (b) => VD.sexOf(b) === "m" ? "남자" : "여자", range = () => VD.noteRange(base, set.diff, pw(), C.tune.notes);
    async function begin() {
      inSub(); snd.bgm(null); mode = "load"; panel(`<p class="se" style="font-size:1.5em">${dg.name}을 깨우는 중…</p><div class="mt"><i style="width:60%"></i></div>`, "vMid");
      const my = ++loadTok; try { await scene.load(set.dragon); await scene.loadPlay(set.dragon); } catch (e) { if (cur && mode === "load" && my === loadTok) fault(e.message + " · 인터넷이 이어지면 ‘수호 시작’을 다시 눌러 주세요"); return; } if (!cur || mode !== "load" || my !== loadTok) return; if (d.visibilityState === "hidden") { fault("화면을 벗어나서 멈췄어요"); return; } scene.setHero(false); scene.setDragon(set.dragon);
      base = today(); if (base == null || only) calibrate(); else play();
    }
    function calFail() {   // 용 고르기까지 돌려보내지 않고 그 자리에서 다시
      micOff(); cal = null; mode = "calfail"; panel(`<p class="se" style="font-size:1.5em">아직 편한 음을 못 쟀어요</p><p class="er" role="alert">${esc(err)}</p><div class="rw"><button type="button" class="ln" data-v="sub">뒤로</button><button type="button" class="go" data-v="recal">다시 재기</button></div>`, "vMid"); err = "";
    }
    let roarT = 0;   // 시작 포효가 끝난 뒤 마이크를 켬(포효가 방 소음으로 재어지지 않게)
    async function hushRoar(m) { const rest = roarT - G.performance.now(), my = gen; if (rest > 0) await new Promise((ok) => G.setTimeout(ok, rest)); return !!cur && my === gen && mode === m; }
    async function calibrate(msg) {
      mode = "calwait"; snd.bgm(null); cal = null; panel(`<p class="se" style="font-size:1.5em">편안한 소리로 “아—”</p><p>3초쯤 내 주세요. 힘주지 않은 제일 편한 높이면 돼요.</p><div class="mt"><i></i></div><p class="sub" data-h>${esc(msg || "마이크를 켜는 중이에요")}</p><div class="rw"><button type="button" class="ln" data-v="sub">뒤로</button></div>`, "vMid");
      micOff(); if (!(await hushRoar("calwait"))) return; if (!(await micOn()) || mode !== "calwait") return; mode = "calib"; learn = true; cal = { m: [], start: null, t0: trk.time, dt: C.tune.analysis.hopMs / 1000 }; const h = pan.querySelector("[data-h]"); if (h && !msg) h.textContent = "듣고 있어요 · 작은 소리도 괜찮아요";
    }
    function calStep(f) {
      if (!cal) return; if (f.midi != null) { if (cal.start == null) { cal.start = f.t; learn = false; const h = pan.querySelector("[data-h]"); if (h) { h.textContent = "잘 들려요! 그대로 편하게 이어 주세요"; h.style.cssText = "color:#aef7d2;font-size:1.2em;font-weight:700"; } } cal.m.push(f.midi); } const b = pan.querySelector(".mt i"), el = cal.start == null ? 0 : f.t - cal.start; if (b) b.style.width = cl(cal.m.length * cal.dt / (C.calibration.seconds * .8) * 100, 0, 100) + "%";
      if (cal.start != null && el >= C.calibration.seconds) { const r = VD.calibrate(cal.m, cal.dt, C.tune.calib); cal = null; if (r.ok) { base = r.note; write((s) => { s.note = { day: dk(), base, v: 3 }; }); micOff(); measured(); } else { mode = "calwait"; cal = { m: [], start: null, t0: f.t, dt: C.tune.analysis.hopMs / 1000 }; mode = "calib"; learn = true; const h = pan.querySelector("[data-h]"); if (h) h.textContent = r.why === "short" ? "조금만 더 길게 이어 주세요" : "한 높이로 편하게 이어 주세요"; } }
      else if (cal.start == null && f.t - cal.t0 > C.tune.calib.timeoutSeconds) fault("소리가 들리지 않아서 마이크를 껐어요 · 폰을 조금 가까이 대고 편하게 내 주세요");
    }
    function measured() {
      mode = "caldone"; learn = false; const [lo, hi] = range(); hap.pulse(3);
      panel(`<p class="se" style="font-size:1.5em">${sexN(base)} 목소리 · 편한 음 ${nn(base)}</p><p>제시음은 <b style="color:#ffe7b8">${nn(lo)} ~ ${nn(hi)}</b> 사이에서 웨이브마다 달라져요</p><div class="rw"><button type="button" class="ln" data-v="recal">다시 재기</button></div>`, "vMid"); later(1.8, () => { if (mode !== "caldone") return; if (only) { if (sub) sub.close(); } else play(); });
    }
    /* ── 화면 3: 전투 ── */
    /* 청룡은 제시음이 두 개(아래 음 ↔ 위 음): 이름·소리를 함께 */
    const pw = () => dg.pair ? dg.pair(C, set.diff) : 0, nt = (m) => pw() ? `<em class="two" role="img" aria-label="${nn(m)}와 ${nn(m + pw())}"><i>${nn(m + pw())}</i><i class="ar" aria-hidden="true">↕</i><i>${nn(m)}</i></em>` : nn(m);   // 위 음이 위, 아래 음이 아래
    /* (12/14 사용자 '제시음 피아노도 아 아 아 아~') 적룡은 부를 모양 그대로: 짧게 세 번 → 길게 */
    const RED = { on: .2, step: .42, hold: 1.15 }, cueSec = (again) => dg.id === "red" ? RED.step * 3 + RED.hold : again ? C.tune.prompt.againSeconds : C.tune.prompt.toneSeconds;
    let cueAt = -1e9; const cue = (m, sec) => { if (dg.id === "red") { cueAt = G.performance.now(); [0, 1, 2].forEach((i) => host.tone(m, RED.on, i * RED.step)); host.tone(m, RED.hold, RED.step * 3); return; } if (!pw()) { host.tone(m, sec); return; } const S = [.35, .35]; while (S.reduce((a, b) => a + b, 0) < sec - .1) S.push(.2); let at = 0; S.forEach((q, i) => { host.tone(m + (i % 2 ? pw() : 0), q * 1.05, at); at += q; }); };   // 두 음을 또박또박 한 번 → 이어서 오가는 빠르기(2.5Hz)로. 들은 대로 따라 부르면 충전되는 속도
    const D = () => C.difficulty[set.diff], tolNow = () => dg.tol(D(), C, set.diff);
    function buildHud() {
      memo = {}; hud.innerHTML = `<div class="vdTop"><button type="button" class="fr vIc" data-v="pause" aria-label="일시정지">${SVG.pause}</button><div class="vNm se">보컬 드래곤<small>${dg.name} · ${DN(set.diff)} · 스테이지 ${stage}</small></div><div class="fr wv se"><span class="wt">WAVE 1 / ${C.waves.length}</span><span class="dots">${C.waves.map(() => "<i></i>").join("")}</span></div></div>
        <button type="button" class="vdOrb" data-orb aria-label="여의주 — 누르면 제시음 다시 듣기"></button><div class="gw"><canvas></canvas></div><button type="button" class="vPct" data-orb></button>${dg.id === "red" ? `<div class="vRd"><p class="rt" aria-live="polite"></p><div class="vK"><b class="r0">아!</b><b class="r1">아!</b><b class="r2">아!</b><b class="r3"><i></i><span>아———</span></b></div></div>` : ""}`;
      graph = VD.createGraph($(".gw canvas"), { kind: dg.graph, window: dg.window(C), range: dg.range(C) * (pw() ? .5 : .45) + pw() * 50, pair: pw(), tol: tolNow(), color: dg.colors.line }); root.style.setProperty("--c1", dg.colors.glow); place();
    }
    async function play() {
      inSub(); mode = "playwait"; panel(`<p>마이크를 켜는 중이에요</p>`, "vMid"); if (!(await hushRoar("playwait"))) return; if (!(await micOn()) || mode !== "playwait") return; mode = "play"; panel(""); paused = false; logged = false; toneT = 0; t0 = Date.now(); notes = []; lastRef = null; plan = VD.notePlan(range(), C.waves.length, pw(), Math.random, plan[0]);
      const s = read(), ref = s.ref && s.ref[set.dragon]; eng = VD.createEngine({ cfg: C, diff: set.diff, dragon: dg, context: { note: plan[0], mic: mic.label, reference: ref || null }, stage }); scene.clear(); buildHud(); snd.bgm(null); prompt(1);
    }
    let plan = [], waveNo = 1, stage = 1;   // 스테이지: ‘수호 시작’이면 1부터, 이기면 다음으로
    const later = (t, f) => { seq.push({ t, f }); };
    function prompt(n) {   // 제시음 → 바로 시작((12/14 사용자 '카운트다운 삭제 · 제시음 나오고 바로 시작')). 이 동안 소리는 판정하지 않음
      waveNo = n; seq = []; note = plan[n - 1]; eng.api.context.note = note; notes[n - 1] = note; snd.sing(false); graph.reset(); guardT = 0; lastM = null; const lead = n === 1 ? 1.1 : .9, len = cueSec() + C.calibration.postPromptIgnoreMs / 1000; let more = 8;
      const b = (h) => { const o = hud.querySelector(".vBig"); if (o) o.remove(); if (h) { const e = d.createElement("div"); e.className = "vBig se"; e.innerHTML = h; hud.appendChild(e); } };
      learn = n === 1; if (n > 1) snd.wave();   // 첫 웨이브는 제시음 앞 1초를 조용히 두고 방 소음을 잼(예전엔 카운트다운 동안)
      b(`<span>${n === 1 ? `스테이지 ${stage} · ` : ""}${n === C.waves.length ? "마지막 웨이브 · 암흑룡이 온다" : `웨이브 ${n}`}</span><b>${pw() ? "" : "♪ "}${nt(note)}</b><span>${dg.id === "red" ? "듣고 바로 “아! 아! 아! 아—”" : dg.id === "blue" ? "듣고 바로 두 음을 번갈아 오가요" : "듣고 바로 편안하게 “아—”"}</span>`);
      const ring = () => { if (n === 1 && trk && !trk.floor && more-- > 0) { later(.1, ring); return; } learn = false; cue(note, cueSec()); scene.roar(0); later(len - .12, () => snd.sing(true)); later(len, () => { b(""); go(n); }); }; later(lead, ring);   // 소음을 아직 못 쟀으면 최대 0.8초 더 기다림.   // 배경음 꼬리가 첫 판정에 섞이지 않게 조금 먼저 줄임
    }
    function go(n) { ignore = (trk ? trk.time : 0) + C.tune.analysis.resumeIgnoreMs / 1000; host.octReset(); earS.reset(); eng.startWave(n); snd.warm(); if (n === 1) gl("begin", "vdef", () => eng && !logged ? logOf(sum(false)) : {}); snd.sing(true); lastPcm = G.performance.now(); }
    const sum = (won) => summary({ eng, dragon: dg.id, diff: set.diff, note: plan[0], notes: notes.slice(), base, sex: VD.sexOf(base), won, t0, stage });
    function fireTouch() { if (mode !== "play" || !eng || paused || toneT > 0) return; eng.touch(cueSec(true) + C.calibration.postPromptIgnoreMs / 1000 + .1); drain(); }
    function drain() {
      for (const ev of eng.events()) {
        scene.on(ev); const T = ev.type;
        if (T === "fire") { if (ev.kind === "pulse") { snd.pulse(ev.n); hap.pulse(ev.n); } else { snd.sing(false); snd.fire(ev.tier, dg.id); pop("skill se", dg.tiers[ev.tier], 1000); hap.fire(ev.tier); } }
        else if (T === "listen") { toneT = ev.sec; hushed = true; snd.sing(false); snd.hush(); ev.moved ? hap.pulse(3) : hap.tap(); hud.querySelectorAll(".br2").forEach((e) => e.remove()); cue(note, cueSec(true)); pop("br2", ev.moved ? "몬스터가 앞으로 순간이동!" : pw() ? "두 음을 다시 들어 보세요" : `♪ ${nt(note)} 다시 들어 보세요`, ev.sec * 1000); }
        else if (T === "hit") { if (eng.S.phase !== "active" || set.ear) { if (ev.kill) { snd.hit(ev.e.kind); snd.kill(ev.e.kind); } else if (ev.last) snd.hit(ev.e.kind, ev.beam); if (ev.kill || ev.last) snd.cry(ev.e.kind, ev.kill, ev.beam); } if (ev.kill) hap.kill(ev.e.kind); else if (ev.last) hap.hit(); }
        else if (T === "chain") { if (!/pulse|beam/.test(ev.kind) || ev.n >= 3) { pop("combo " + dg.id, `<i>연쇄 정화!</i><b>×${ev.n} COMBO</b>`, 1500); if (eng.S.phase !== "active") snd.chain(ev.n); } }
        else if (T === "contact") { snd.contact(); hap.contact(); }
        else if (T === "pulse") { if (ev.n === 3) { snd.pulse(3); hap.pulse(3); } } else if (T === "spawn") snd.spawn(ev.e.kind); else if (T === "beam") { if (ev.on) { if (set.ear) snd.full(); snd.beam(); hap.full(); } } else if (T === "weak") { snd.weak(); pop("br2", `${C.common.minFireEnergyPct}%부터 쏠 수 있어요`, 1000); }
        else if (T === "full") { hap.full(); if (snd.full(dg.id) && trk) guardT = trk.time + C.tune.release.fullGuard; pop("combo " + dg.id, "<b>여의주 가득!</b>", 1500); }
        else if (T === "dying") { snd.sing(false); hushed = false; hud.querySelectorAll(".br2").forEach((e) => e.remove()); }
        else if (T === "recover") { snd.sing(false); hushed = false; if (ev.sec) pop("br2", "편안하게 숨 쉬어요", ev.sec * 1000); } else if (T === "resume") { ignore = trk ? trk.time + C.tune.analysis.resumeIgnoreMs / 1000 : 0; host.octReset(); if (eng.S.phase === "active") snd.sing(true); }
        else if (T === "clear") { snd.sing(false); snd.clear(); pop("vBig se", `<b style="font-size:3em">웨이브 ${ev.n} 정화!</b><span>잠깐 쉬어요</span>`, 1500); seq = []; later(1.6, () => prompt(ev.n + 1)); }
        else if (T === "won" || T === "lost") end(T === "won");
      }
    }
    let hushed = false, toneT = 0, guardT = 0, lastM = null;
    function end(won) { const x = sum(won); logged = true; gl("end", logOf(x)); micOff(); snd.bgm(null); snd.sing(false); if (!won) snd.lost(); won ? hap.won() : hap.lost(); seq = []; if (won) later(.3, () => snd.won());   /* 보스의 긴 비명(dying)이 끝난 뒤에 승리 음악 */ later(won ? 2.2 : 1.1, () => result(x)); mode = "ending"; }

    /* ── 일시정지 ── */
    function pause() {
      if (mode !== "play") return; if (resumeT) { resumeT.e.remove(); resumeT = null; } if (paused) { micOff(); showPause(); return; } paused = true; eng.pause(true); drain(); micOff(); snd.bgm(null); snd.sing(false); hap.stop(); showPause();
    }
    function dropPause() { if (!pauseLy) return; const l = pauseLy; pauseLy = null; dropping = true; try { l.close(); } finally { dropping = false; } }
    function showPause() {   // 뒤로 가기 = 이 창만 닫고 이어서 하기
      if (!pauseLy) pauseLy = layer(() => { pauseLy = null; if (!dropping) resume(); });
      panel(`<p class="se" style="font-size:1.6em">잠깐 쉬는 중</p>${err ? `<p class="er" role="alert">${esc(err)}</p>` : `<p class="sub">몬스터도 여의주도 그대로 멈춰 있어요</p>`}<label class="vl">소리 크기<input type="range" min="0" max="1" step="0.05" value="${set.vol}" data-vol aria-label="소리 크기"></label><div class="rw"><button type="button" class="ln" data-v="sub">그만하기</button><button type="button" class="ln" data-v="again">처음부터</button><button type="button" class="go" data-v="resume">이어서 하기</button></div>`, "vMid"); err = "";
    }
    async function resume() {
      if (!paused || mode !== "play" || resumeT || resuming) return; resuming = true; panel(`<p>마이크를 켜는 중이에요</p>`, "vMid"); let on = false; try { on = await micOn(); } finally { resuming = false; } if (!on) { if (cur && paused && mode === "play" && !pan.innerHTML.includes("data-v=\"resume\"")) showPause(); return; } if (!paused || mode !== "play") { micOff(); return; } if (d.visibilityState === "hidden") { err = "화면을 벗어나서 멈췄어요"; pause(); return; } panel(""); graph.reset(); eng.api.context.mic = mic.label; dropPause();   // 마이크가 켜진 뒤에야 뒤로 가기 칸을 정리(바로 실패하면 칸을 다시 쌓아 순서가 꼬이지 않게)
      if (eng.S.phase !== "active" && eng.S.phase !== "recovery") { paused = false; eng.pause(false); prompt(eng.S.phase === "clear" ? eng.S.wave + 1 : waveNo); return; }
      const e = d.createElement("div"); e.className = "vBig se cd"; hud.appendChild(e); e.innerHTML = `<b>${pw() ? "" : "♪ "}${nt(note)}</b><span>듣고 바로 이어서!</span>`; resumeT = { t: .3 + cueSec(true) + C.calibration.postPromptIgnoreMs / 1000, e }; learn = false; if (eng.S.why === "listen") { eng.S.rec = 0; toneT = 0; }   /* 다시 듣다가 멈췄으면 이 제시음이 대신함 */ resumeT.cue = resumeT.t - .3;
    }
    function resumeTick(dt) { const r = resumeT; r.t -= dt; if (r.cue && r.t <= r.cue) { r.cue = 0; cue(note, cueSec(true)); } if (r.t <= 0) { r.e.remove(); resumeT = null; learn = false; paused = false; ignore = trk ? trk.time + .12 : 0; host.octReset(); eng.pause(false); if (eng.module.resume) eng.module.resume("pause"); snd.sing(eng.S.phase === "active"); lastPcm = G.performance.now(); } }

    /* ── 화면 4: 결과 ── */
    function result(x) {
      mode = "result"; eng = null; hud.innerHTML = ""; memo = {}; graph = null; const old = JSON.parse(JSON.stringify((read().sum || {})[x.dragon + "|" + x.diff] || null)), ok = write((s) => { if (x.won) s.clear = Object.assign({}, s.clear, { [x.dragon + "|" + x.diff]: 1 }); s.runs = (s.runs || []).concat(x).slice(-C.tune.records.keep); grow(s, x); });
      let ok2 = true; try { const p = JSON.parse(G.localStorage.getItem("sn_play")) || {}, q = p.vdef || {}; p.vdef = { n: (+q.n || 0) + 1, win: (+q.win || 0) + (x.won ? 1 : 0), kills: (+q.kills || 0) + x.kills }; G.localStorage.setItem("sn_play", JSON.stringify(p)); } catch (e) { ok2 = false; }
      const c = (b, s) => `<div><b>${b}</b><small>${s}</small></div>`, say = (() => { if (!old) return "첫 기록이에요 · 다음 판부터 얼마나 자랐는지 보여 줄게요"; for (const k of MAIN[x.dragon] || []) { const [nm, u, dg1] = NM[k], v = (z) => z.toFixed(dg1) + u; if (better(k, x[k], old.best[k])) return `🎉 ${nm} 최고 기록! ${v(old.best[k])} → ${v(x[k])}`; } for (const k of MAIN[x.dragon] || []) { const [nm, u, dg1] = NM[k], v = (z) => z.toFixed(dg1) + u; if (better(k, x[k], old.first[k])) return `처음보다 자랐어요 · ${nm} ${v(old.first[k])} → ${v(x[k])}`; } return ""; })(), n = stars(x);
      /* (12/18 사용자 '항목이 너무 많아서 버튼이 아래로 밀리지 않게') 용마다 중요한 여섯 가지만 보여 줌('주요 6가지로 끝내자'). 나머지 값은 기록에만 남음. 단추 줄은 늘 아래에 보임 */
      const sec = (v) => v == null ? "—" : f1(v) + "초", P = (v, u) => v == null ? "—" : v + u, hold = c(sec(x.bestHold), "최장 유지"), acc = c(P(x.acc, "%"), "음정 정확도"), hp = c(x.hp + "%", "남은 체력"), kl = c(`${x.kills}/${x.all}`, "정화한 요괴"), ch = c("×" + x.chain, "최고 연쇄");
      const key = x.dragon === "blue" ? [hold, acc, c(x.rate == null ? "—" : f1(x.rate) + "Hz", "속도"), c(x.amp == null ? "—" : `±${x.amp}센트`, "폭"), c(P(x.reg, "%"), "규칙성"), kl]
        : x.dragon === "red" ? [c(x.firm == null ? "못 쟀어요" : x.firm + "%", "목소리 단단함"), acc, hold, c(`${x.links}번`, "길게 이은 횟수"), c(x.timbre == null ? "못 쟀어요" : x.timbre + "%", "처음과 닮은 소리"), kl]
        : [hold, c(sec(x.avgHold), "평균 유지"), acc, kl, ch, hp];
      const canRef = host.teacher && x.dragon === "red" && lastRef;   // 기준음색 저장은 선생님 화면에만
      panel(`<div class="hd"><div><div class="tt se" style="font-size:1.9em">${x.won ? `스테이지 ${x.stage} 성공!` : `스테이지 ${x.stage} · 웨이브 ${x.wave}까지`}</div><p class="sub">${dg.name} · ${DN(x.diff)} · 제시음 ${nn(x.note)}${dg.pair ? "↔" + nn(x.note + dg.pair(C, x.diff)) : ""}</p></div><div class="sr" aria-label="별 ${n}개">${[0, 1, 2].map((i) => i < n ? "<i>★</i>" : "★").join("")}</div></div>
        <div class="rs">${key.join("")}</div>
        ${say ? `<p style="text-align:center;color:#c8ffe4;font-weight:700">${say}</p>` : ""}${ok && ok2 ? "" : `<p class="sub" style="text-align:center">⚠ 폰 저장 공간 문제로 기록을 저장하지 못했어요</p>`}
        <div class="rw"><button type="button" class="ln" data-v="sub">뒤로 가기</button>${canRef ? `<button type="button" class="ln" data-v="ref">🎓 기준음색</button>` : ""}${x.won ? `<button type="button" class="ln" data-v="again">한 판 더</button><button type="button" class="go" data-v="next">다음 스테이지</button>` : `<button type="button" class="go" data-v="again">한 판 더</button>`}</div>`, "vRes");
    }
    let lastRef = null, hudT = 0, beamT = 0;

    /* ── 한 장면 ── */
    function loop(now) {
      raf = G.requestAnimationFrame(loop); const dt = Math.min(.1, Math.max(0, (now - last) / 1000)); last = now; if (!(dt > 0)) return; let v = null;
      if (!paused && seq.length) { seq.forEach((s) => { s.t -= dt; }); const due = seq.filter((s) => s.t <= 0); seq = seq.filter((s) => s.t > 0); due.forEach((s) => s.f()); }
      if (resumeT) resumeTick(dt); if (!paused && toneT > 0) toneT -= dt;
      if (mode === "calib" && G.performance.now() - lastPcm > 1500) fault("마이크 소리가 들어오지 않아요 · 다른 앱이 쓰고 있는지 확인해 주세요");
      if (eng && mode === "play" && !paused) {
        if (G.performance.now() - lastPcm > C.tune.analysis.staleMs && eng.S.phase === "active") { fault("마이크 소리가 들어오지 않아요 · 다른 앱이 쓰고 있는지 확인해 주세요"); }
        else { eng.step(dt); if (eng.S.phase === "recovery" && eng.S.rec < .26 && !hushed) { hushed = true; snd.hush(); } drain(); }
      }
      if (eng) { v = lastView = eng.module.view(); if (dg.id === "red" && eng.module.currentRef()) lastRef = eng.module.currentRef(); if (now - hudT > 33) { hudT = now; paint(v); } }
      const un = v && eng.S.phase === "active" && eng.S.E > 0 ? ({ silent: 1, high: .55, low: .55 })[v.state] || 0 : 0; scene.frame(dt, { eng, paused, low: !!(eng && eng.S.hp > 0 && eng.S.hp <= eng.S.maxHp * .3), E: eng ? eng.S.E : tester ? tester.E : mode === "select" ? 62 : 30, beam: !!(v && v.state === "beam"), quality: v ? (v.firm != null ? v.firm : v.quality) : null, unstable: un, charging: !!(v && (v.state === "ok" || v.state === "beam")) }); if (v) { snd.charge(eng.S.E, un > 0); const good = eng.S.phase === "active" && !paused && v.state === "ok" && !dg.auto, st = hap.charge(eng.S.E, good); if (st) snd.stage(st); if (v.state === "beam" && now - beamT > 170) { beamT = now; hap.hit(); } }
    }
    function paint(v) {
      const S = eng.S, E = Math.floor(S.E + 1e-6), act = S.phase === "active", rd = !dg.auto && E >= C.common.minFireEnergyPct; put(".wt", "text", `WAVE ${Math.max(1, S.wave || waveNo)} / ${S.waves}`); const w = S.wave || waveNo; if (memo.w !== w) { memo.w = w; hud.querySelectorAll(".dots i").forEach((e, i) => { e.className = i + 1 < w ? "on" : i + 1 === w ? "cur" : ""; }); }
      const idle = act && v.state === "wait" && E < C.common.minFireEnergyPct && !(dg.auto && v.tip);   // (12/14 사용자) 소리 내기 전에는 '다시듣기'(누르면 제시음) — 따로 띄우지 않고 충전율 자리에
      put(".vPct", "html", idle ? `${SVG.spk}<small>다시듣기</small>` : dg.auto ? (v.state === "beam" ? `${f1(Math.max(0, v.beamMax - v.beam))}초` : `${v.n}/3`) : act && v.heal ? `100% <small class="hl">♥ ${Math.round(S.hp / S.maxHp * 100)}</small>` : E + "%" + (act && v.bonus >= 1.1 ? ` <small>×${v.bonus.toFixed(1)}</small>` : "")); put(".vPct", "class", "vPct" + (act && rd ? " rdy" : "")); put(".vdOrb", "class", "vdOrb" + (act && rd ? E >= 100 ? " rdy vFull" : " rdy" : ""));
      if (dg.id === "red") {
        const el = (G.performance.now() - cueAt) / 1000, demo = el < cueSec() && (!act || toneT > 0), k = demo ? Math.min(3, Math.floor(el / RED.step)) : v.n, bm = !demo && v.state === "beam"; [0, 1, 2, 3].forEach((i) => put(".vRd .r" + i, "class", "r" + i + (i < k || bm && i < 3 ? " on" : i === k ? " cur" : "")));
        put(".vRd .r3 i", "width", (demo ? k === 3 ? Math.min(100, Math.round((el - RED.step * 3) / RED.hold * 100)) : 0 : bm ? Math.round(v.beam / v.beamMax * 100) : 0) + "%"); put(".vRd .rt", "text", demo ? "이렇게 불러요" : act ? v.line : ""); put(".vRd", "visibility", paused ? "hidden" : "");
      }
      if (graph) { graph.draw(v); const g = scene.geo(); put(".gw", "translate", `${Math.round(g.sx || 0)}px ${Math.round(g.sy || 0)}px`); }
    }

    /* ── 누르기 ── */
    box.addEventListener("pointerdown", (e) => { if (e.target.closest && e.target.closest("[data-orb]")) { e.preventDefault(); fireTouch(); } });
    box.addEventListener("click", (e) => {
      const b = e.target.closest && e.target.closest("button"); if (!b || b.disabled) return; const a = b.dataset; if (a.orb != null) { if (e.detail === 0) fireTouch(); return; } snd.click();
      if (a.dr) { if (a.dr !== set.dragon) pick(a.dr); } else if (a.df && !opened(a.df)) { const L = VD.diffsOf(dg).map((x) => x[0]); err = `🔒 ${dg.name} ‘${DN(L[L.indexOf(a.df) - 1])}’ 단계를 이기면 열려요`; select(); } else if (a.df) { set.diff = a.df; keepSet(); select(); }
      else if (a.v === "back") top.close(); else if (a.v === "start") { snd.sing(false); roarT = G.performance.now() + snd.go() + 200; only = false; stage = 1; begin(); } else if (a.v === "sub") { dropPause(); if (sub) sub.close(); else leaveToSelect(); } else if (a.v === "recal") { seq = []; calibrate(); } else if (a.v === "recal0") { only = true; begin(); } else if (a.v === "pause") pause(); else if (a.v === "resume") resume(); else if (a.v === "grow") growth(); else if (a.v === "list") select();
      else if (a.v === "again" || a.v === "next") { if (a.v === "next") stage++; if (mode === "play" && !logged) gl("quit"); dropPause(); micOff(); seq = []; paused = false; eng = null; hud.innerHTML = ""; scene.clear(); snd.sing(false); play(); } else if (a.v === "badges" && host.badges) host.badges();
      else if (a.v === "ref" && lastRef) { const r = lastRef, ok = write((s) => { s.ref = Object.assign({}, s.ref, { red: { ref: r.ref, note: r.note, mic: r.mic, day: dk(), by: host.teacher ? "teacher" : "lesson" } }); }); b.textContent = ok ? "저장됨" : "저장 실패"; b.disabled = true; }
    });
    box.addEventListener("input", (e) => { if (e.target.dataset && e.target.dataset.vol != null) { set.vol = +e.target.value; snd.set("vol", set.vol); keepSet(); } });
    const reEar = () => { const v = !!(host.ear && host.ear()); if (v === set.ear) return; set.ear = v; snd.set("ear", v); if (mode === "select") select(); else if (paused && mode === "play" && !resumeT && !resuming) showPause(); };   // 이어폰을 꽂거나 빼면 바로 바뀜
    const hid = () => { if (d.visibilityState !== "hidden") { last = G.performance.now(); try { host.actx(); } catch (e) {} if (mode === "select") snd.bgm("calm"); return; } if (mode === "play") { err = "화면을 벗어나서 멈췄어요"; pause(); } else if (mode === "calib" || mode === "calwait" || mode === "playwait") fault("화면을 벗어나서 마이크를 껐어요"); else micOff(); snd.bgm(null); }, bye = () => micOff(), rs = () => size();
    const shut = () => { if (!cur) return; cur = null; if (mode === "play" && !logged) gl("quit"); micOff(); G.cancelAnimationFrame(raf); snd.close(); hap.stop(); d.removeEventListener("visibilitychange", hid); G.removeEventListener("pagehide", bye); G.removeEventListener("resize", rs); G.removeEventListener("vn-ear", reEar); box.remove(); host.onClose(); };
    const top = layer(shut); cur = { reEar, mode: () => mode, eng: () => eng, mic: () => mic, trk: () => trk, scene, snd, view: () => lastView, set, note: () => note, test: (o) => { tester = o; }, fire: fireTouch, hud };
    d.addEventListener("visibilitychange", hid); G.addEventListener("pagehide", bye); G.addEventListener("resize", rs); G.addEventListener("vn-ear", reEar); if (host.detectEar) host.detectEar(); size(); pick(set.dragon); last = G.performance.now(); raf = G.requestAnimationFrame(loop); void med;
  };
  VD.isOpen = () => !!cur; VD._cur = () => cur;
})(typeof window !== "undefined" ? window : this);
