// (12/14 사용자 '영어 가사는 음절로 묶어서 배치하는 걸로 구현해줘')
const fs = require("fs"), assert = require("assert"), path = require("path");
const T = fs.readFileSync(path.join(__dirname, "..", "tune.js"), "utf8").replace(/\r\n/g, "\n");
const grab = (re) => { const m = T.match(re); assert.ok(m, "코드 찾기: " + re); return m[0]; };
const cutS = T.slice(T.indexOf("  const sndKind ="), T.indexOf("  // 자동이 처음 놓은 글자 자리(배움 자료)"));
const src = cutS + grab(/  function lyrBase\(cv\) \{[\s\S]*?\n  \}\n|  function lyrBase\(cv\) \{[^\n]*\n[^\n]*\n/) + grab(/  function lyrOnsets\(cv\) \{[\s\S]*?\n  \}\n/) + grab(/  function charBounds\(cv, a, b, n\) \{[\s\S]*?\n  \}\n/) + grab(/  function charBoundsX\(cv, a, b0, b, n\) \{[\s\S]*?\n  \}\n/)
  + grab(/  function songEnd\(cv\) \{[\s\S]*?\n  \}\n/) + grab(/  function wordLen\(cv, LN, j, ln, ws, k, a, nx\) \{[\s\S]*?\n  \}\n/) + grab(/  function lyrLines\(cv\) \{[\s\S]*?\n  \}\n/) + grab(/  function sylTimes\(cv\) \{[\s\S]*?\n  \}\n/)
  + grab(/  function lyrMove\(cv, q, ci, tn\) \{[\s\S]*?\n  \}\n/) + grab(/  const lySig = [^\n]*\n/) + grab(/  const sylBd = [^\n]*\n/) + grab(/  function envCv\(cv\) \{[^\n]*\n/) + grab(/  function dipPick\(cv, on, n, part\) \{[\s\S]*?\n  \}\n/);
const [sylCut, sylTimes, lyrMove, lyrBase] = new Function("tgCol", src + "return [sylCut, sylTimes, lyrMove, lyrBase];")((cv) => cv.target ? 2 + (cv.levels || []).length : 0);
const sp = (w) => { const r = sylCut(w); return r.map((x, i) => [...w].slice(x, r[i + 1]).join("")).join("|"); };
const OK = "beau|ti|ful love loved want|ed walked chang|es kissed dream un|der|stand yes|ter|day to|night some|times ev|ery|thing whis|per peo|ple lit|tle hold|ing lay|ing fol|low|ing but|ter|fly pos|si|ble con|ver|sa|tion I'm don't could|n't you'll smile fire|light lone|ly a|way ba|by".split(" ");
for (const w of OK) assert.strictEqual(sp(w.replace(/\|/g, "")), w); assert.strictEqual(sp("Beautiful,"), "Beau|ti|ful,", "대문자·부호"); assert.strictEqual(sp("(Baby)"), "(Ba|by)"); assert.strictEqual(sp("사랑해"), "사|랑|해"); assert.strictEqual(sp("love를"), "love|를"); assert.strictEqual(sp("!?"), "!?");
// 세 음에 beautiful → 음마다 한 묶음
const notes = [[0, 1, 60], [1, 2, 62], [2, 3.4, 64]], pts = []; for (let i = 0; i < 180; i++) { const t = +(i * 0.02).toFixed(2), n = notes.find(q => t >= q[0] && t < q[1]); if (n) pts.push([t, n[2] * 100 + 5, n[2] * 100]); }
const C = (late) => ({ pts, target: true, levels: [], lyr: { ...(late ? { late } : {}), lines: [[0, 3.4, [[0, "beautiful"]]] ] } });
let cv = C(), S = sylTimes(cv); assert.deepStrictEqual(S.map(x => x.s), ["beau-", "ti-", "ful"]); assert.ok(Math.abs(S[1].t - 1) < 0.15 && Math.abs(S[2].t - 2) < 0.15, "묶음 = 음 시작 " + S.map(x => x.t));
assert.strictEqual(S[0].wd.bd.length, 10, "저장 모양은 글자 수만큼");
{ const b = lyrBase(cv).words[0]; assert.deepStrictEqual([b[2], b[3].length, b[4]], ["beautiful", 9, [0, 4, 6]]); }
// ti 를 1.3초로 → 저장 뒤에도 그 자리, 다른 묶음은 그대로
const q = cv.lyr.lines[0][2][0], t2 = S[2].t; assert.ok(lyrMove(cv, q, 4, 1.3)); assert.ok(q[2].length === 9 && q[3] === "m" && q[2].every((x, i) => !i || x >= q[2][i - 1])); S = sylTimes(cv); assert.strictEqual(S[1].t, 1.3); assert.ok(Math.abs(S[2].t - t2) < 0.011);
{ const c = C({ 1: 0.05, 0: 0.046 }), Z = sylTimes(c), Y = sylTimes(C()); assert.ok(Math.abs(Z[0].t - Y[0].t - 0.05) < 1e-6 && Math.abs(Z[1].t - Y[1].t - 0.046) < 1e-6, "늦추기도 묶음 단위"); }
assert.ok((T.match(/sylWord\(cv, q, /g) || []).length >= 3, "블록 위와 아래 가사창이 같은 자리");
{ const c = { ...C(), lyr: { lines: [[0, 3.4, [[0, "beautiful", [0, 0.1, 0.2, 0.3, 1, 1.1, 2, 2.1, 2.2], "m"]]]] } }, w = c.lyr.lines[0][2][0]; assert.deepStrictEqual(sylTimes(c)[0].wd.bd.slice(0, 9).map(x => +x.toFixed(6)), [0, 0.1, 0.2, 0.3, 1, 1.1, 2, 2.1, 2.2], "이미 있는 글자 시각 그대로"); lyrMove(c, w, 4, 1.2); assert.deepStrictEqual([w[2][4], ...w[2].slice(6)], [1.2, 2, 2.1, 2.2], "다른 음절 안 글자는 그대로"); }
assert.strictEqual(sp("anyone"), "an|y|one"); assert.strictEqual(sp("really"), "real|ly");
console.log("en syl ok");
