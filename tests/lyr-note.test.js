// (12/11 사용자 시안 A → '아래 가사창처럼 정밀하게') 수강생·공유 화면: 블록 위 음 이름 대신 가사 글자 — 아래 가사창이 그 글자를 채우는 시각에 놓음
const fs = require("fs"), assert = require("assert"), path = require("path");
const T = fs.readFileSync(path.join(__dirname, "..", "tune.js"), "utf8");
assert.ok(T.includes("st.lyrNote = true;"), "모든 화면(수강생·공유·강사/원장)에서 블록 위 가사 글자");
assert.ok(!/sylMap|sylOf/.test(T), "블록에 글자를 나눠 붙이던 옛 방식은 없앰");
const grab = (re) => { const m = T.match(re); assert.ok(m, "코드 찾기: " + re); return m[0]; };
const src = grab(/  function lyrOnsets\(cv\) \{[\s\S]*?\n  \}\n/) + grab(/  function charBounds\(cv, a, b, n\) \{[\s\S]*?\n  \}\n/) + grab(/  function charBoundsX\(cv, a, b0, b, n\) \{[\s\S]*?\n  \}\n/) + grab(/  function charProg\(cv, a, b, n, t, b0, sy\) \{[\s\S]*?\n  \}\n/)
  + grab(/  function songEnd\(cv\) \{[\s\S]*?\n  \}\n/) + grab(/  function wordLen\(cv, LN, j, ln, ws, k, a, nx\) \{[\s\S]*?\n  \}\n/) + grab(/  function lyrLines\(cv\) \{[\s\S]*?\n  \}\n/) + grab(/  function sylTimes\(cv\) \{[\s\S]*?\n  \}\n/) + grab(/  const lySig = [^\n]*\n/) + grab(/  const sylBd = [^\n]*\n/) + grab(/  function envCv\(cv\) \{[^\n]*\n/) + grab(/  function dipPick\(cv, on, n, part\) \{[\s\S]*?\n  \}\n/);
const [sylTimes, charBounds, charProg] = new Function("tgCol", src + "return [sylTimes, charBounds, charProg];")((cv) => cv.target ? 2 + (cv.levels || []).length : 0);
// 0~0.4 도 · 0.5~0.9 레 · 1.0~1.4 미 (음마다 끊김) · 2.0~3.4 파를 이어서 길게(같은 음에 두 글자 — 블록 하나에 글자가 몰리던 곳)
const notes = [[0, 0.4, 60], [0.5, 0.9, 62], [1, 1.4, 64], [2, 3.4, 65]];
const pts = []; for (let i = 0; i < 200; i++) { const t = +(i * 0.02).toFixed(2), n = notes.find(q => t >= q[0] && t < q[1]); if (n) pts.push([t, n[2] * 100 + 10, n[2] * 100]); }
const cv = { pts, target: true, levels: [], lyr: { lines: [[0, 3.5, [[0, "가나다,"], [2, "라마"]]]] } };
const S = sylTimes(cv);
assert.deepStrictEqual(S.map(x => x.s), ["가", "나", "다,", "라", "마"], "기호는 앞 글자에 붙음");
assert.deepStrictEqual(S.slice(0, 3).map(x => +x.t.toFixed(2)), [0, 0.5, 1], "글자 경계 = 낱말 안 실제 음 시작");
// 아래 가사창(charProg)과 같은 경계: 글자 k가 차기 시작하는 순간 = 블록 위 글자 시각
for (const x of S.slice(0, 3)) { const k = S.indexOf(x); const d = Math.max(0.08, Math.min(2, 3.5 + 0.3) - 0); assert.ok(Math.abs(charProg(cv, 0, d, 4, x.t + 1e-6) - k) < 0.01, "가사창과 같은 순간 " + x.s); }
// 같은 음을 이어 부른 '라마'도 두 글자로 나뉨(블록 하나에 '라마'가 몰리지 않음)
assert.ok(S[4].t > S[3].t + 0.3, "같은 음 두 글자도 시각이 나뉨");
assert.strictEqual(sylTimes(cv), S, "한 번 계산해 둠");
assert.strictEqual(sylTimes({ pts }), null, "가사 없으면 음 이름 그대로");
assert.deepStrictEqual(sylTimes({ pts, lyr: { lines: [[0, 2, "통줄 가사"]] } }), [], "낱말 시각 없는 줄은 글자 안 붙임");
// 같은 줄의 낱말만 바뀌어도 다시 계산
cv.lyr.lines[0][2][1][1] = "바사"; assert.deepStrictEqual(sylTimes(cv).slice(3).map(x => x.s), ["바", "사"]);
assert.deepStrictEqual(charBounds(cv, 0, 1, 1), [0, 1]);
// (코덱스 [22] P1) 짧은 낱말에 글자가 많아도 경계 순서가 뒤집히지 않음
const bz = charBounds({ pts: [] }, 0, 0.08, 8); for (let i = 1; i < bz.length; i++) assert.ok(bz[i] >= bz[i - 1] - 1e-9, "경계 순서 " + bz.join(","));
// (코덱스 [22] P2) 선생님이 정음을 고쳐도 가사 시각은 부른 대로(원래 정음 기준)
const cvE = { pts: pts.map(q => q.slice()), target: true, levels: [], lyr: { lines: [[0, 3.5, [[0, "가나다"]]]] } }; const t1 = sylTimes(cvE).map(x => x.t);
cvE._orig = {}; cvE.pts.forEach((q, i) => { if (q[0] >= 0.5 && q[0] < 0.9) { cvE._orig[i] = q[2]; q[2] = 6000; } }); cvE._lyOn = null;
assert.deepStrictEqual(sylTimes(cvE).map(x => x.t), t1, "보정 뒤에도 같은 글자 시각");
// 줄 끝만 바뀌어도 다시 계산
const cvL = { pts, target: true, levels: [], lyr: { lines: [[0, 1, [[0, "가나"]]]] } }; const e1 = sylTimes(cvL)[1].t; cvL.lyr.lines[0][1] = 2; assert.notStrictEqual(sylTimes(cvL)[1].t, e1);
// (12/11 사용자 '가끔 가사가 앞서 붙음') 줄 마지막 낱말을 길게 끌면(줄 끝 = 낱말 + 1.6초보다 길게) 글자가 끄는 소리 끝까지 퍼짐
const nh = [[0, 0.9, 72], [1, 1.9, 69], [2, 2.9, 71], [3, 3.9, 69], [4, 7.9, 67]];   // 다섯 글자 · 마지막 글자는 4초 끎
const ph = []; for (let i = 0; i < 500; i++) { const t = +(i * 0.02).toFixed(2), n = nh.find(q => t >= q[0] && t < q[1]); if (n) ph.push([t, n[2] * 100 + 10, n[2] * 100]); }
const cvH = { pts: ph, target: true, levels: [], lyr: { lines: [[0, 1.6, [[0, "가나다라마"]]], [9, 10, [[9, "바"]]]] } };
assert.deepStrictEqual(sylTimes(cvH).slice(0, 5).map(x => +x.t.toFixed(2)), [0, 1, 2, 3, 4], "끄는 마지막 낱말도 음마다 한 글자");
assert.ok(sylTimes(cvH)[4].e > 7.5 && sylTimes(cvH)[4].e < 8.95, "다음 줄 앞까지만");
assert.ok(Math.abs(charProg(cvH, 0, 7.94, 5, 3.5) - 3.5) < 0.01, "아래 가사창도 같은 경계");
// (코덱스 [25] P1) 음 변화 없이 마지막 글자만 길게 끌면 앞 글자는 원래 길이 안에서 · 마지막 글자만 끝까지
const pl = []; for (let i = 0; i < 400; i++) { const t = +(i * 0.02).toFixed(2); if (t < 6) pl.push([t, 6010, 6000]); }
const cvP = { pts: pl, target: true, levels: [], lyr: { lines: [[0, 1.6, [[0, "가나다라"]]], [8, 9, [[8, "바"]]]] } }, SP = sylTimes(cvP);
assert.ok(SP[3].t < 1.6 && SP[3].e > 5.9, "앞 글자는 원래 길이 안 · 마지막 글자만 끝까지 " + SP.map(x => x.t.toFixed(2) + "-" + x.e.toFixed(2)));
// 낱말 뒤 긴 무음 다음 소리는 붙이지 않음
const pg = [[0, 0.5], [2.5, 4]].flatMap(([u, v]) => { const r = []; for (let t = u; t < v; t += 0.02) r.push([+t.toFixed(2), 6010, 6000]); return r; });
const cvG = { pts: pg, target: true, levels: [], lyr: { lines: [[0, 0.3, [[0, "가"]]], [6, 7, [[6, "나"]]]] } };
assert.ok(sylTimes(cvG)[0].e < 1, "무음 뒤 소리는 끝 낱말에 안 붙임");
// (코덱스 [26] 실측 모양) B3 → A3 → 0.66초 쉼 → G3 긴 음 → 2.9초 쉼 → 다음 줄: 끝 낱말 4글자 = B3·A3·G3 시작·G3 안
const segs = [[38.72, 38.96, 59], [39.2, 40.04, 57], [40.72, 42.56, 55], [45.44, 46.5, 62]];
const pr = []; for (const [u, v, m] of segs) for (let t = u; t < v; t += 0.02) pr.push([+t.toFixed(2), m * 100 + 10, m * 100]);
const cvR = { pts: pr, target: true, levels: [], lyr: { lines: [[36.81, 39.75, [[36.81, "가나"], [38.73, "다라마바"]]], [45.37, 47, [[45.37, "사"]]]] } };
const SR = sylTimes(cvR).filter(x => x.t >= 38.7 && x.t < 45).map(x => +x.t.toFixed(2));
assert.deepStrictEqual(SR.slice(0, 3), [38.73, 39.2, 40.72], "B3·A3·G3 " + SR); assert.ok(SR[3] > 40.8 && SR[3] < 42.5, "넷째 글자는 G3 안");
// 쉼 뒤 소리가 다음 줄까지 이어지면(레가토) 쉼 앞에서 끊음
const segL = [[10, 11, 60], [11.6, 14, 62]]; const pq = []; for (const [u, v, m] of segL) for (let t = u; t < v; t += 0.02) pq.push([+t.toFixed(2), m * 100 + 10, m * 100]);
const cvL2 = { pts: pq, target: true, levels: [], lyr: { lines: [[10, 10.5, [[10, "가나"]]], [12.5, 14, [[12.5, "다"]]]] } };
assert.ok(sylTimes(cvL2)[1].e < 11.2, "다음 줄로 이어 부른 소리는 안 먹음");
// 노래 끝난 뒤 말소리(정음 없음)에 붙은 줄은 뺌
const pz = []; for (let t = 0; t < 3; t += 0.02) pz.push([+t.toFixed(2), 6010, 6000]); for (let t = 5; t < 8; t += 0.02) pz.push([+t.toFixed(2), 5800, null]);
const cvZ = { pts: pz, target: true, levels: [], lyr: { lines: [[0, 2.5, [[0, "가나"]]], [5.5, 7.5, [[5.5, "다라"]]]] } };
assert.deepStrictEqual(sylTimes(cvZ).map(x => x.s), ["가", "나"], "말소리 줄 뺌");
console.log("lyr-note OK");
// (12/11 [28] 실측) 줄 첫 낱말이 앞 소리 끝 숨 자리(소리 없는 곳)에 0.1초 넘게 앞서 붙으면 목소리 0.06초 앞으로 · 무성 자음 정도(0.1초 안)는 그대로
{ const mk = (gap) => { const P = []; for (let t = 0; t < 1; t += 0.02) P.push([+t.toFixed(2), 6010, 6000]); for (let t = 1.2 + gap; t < 2.5; t += 0.02) P.push([+t.toFixed(2), 6210, 6200]);
    return { pts: P, target: true, levels: [], lyr: { lines: [[0, 1, [[0, "가"]]], [1.2, 2.5, [[1.2, "나다"], [2, "라"]]]] } }; };
  const s1 = sylTimes(mk(0.22)).find(x => x.s === "나"); assert.ok(Math.abs(s1.t - 1.36) < 0.03, "0.22초 앞섬 → 목소리 0.06초 앞 " + s1.t);
  const s2 = sylTimes(mk(0.08)).find(x => x.s === "나"); assert.ok(Math.abs(s2.t - 1.2) < 1e-6, "0.08초 앞섬(무성 자음)은 그대로 " + s2.t);
  const c3 = mk(0.22); sylTimes(c3); assert.strictEqual(c3.lyr.lines[1][2][0][0], 1.2, "원본 가사 시각은 안 바꿈"); }
// (12/11 [29] 코덱스 P1) 무성 자음(ㅎ 숨)이 이미 들리는 자리면 안 옮김 · 줄 중간 낱말도 같은 규칙 · 둘째 낱말에 막히면 덜 옮김
{ const mk = (envFrom) => { const P = []; for (let t = 0; t < 1; t += 0.02) P.push([+t.toFixed(2), 6010, 6000]); for (let t = 1.42; t < 3; t += 0.02) P.push([+t.toFixed(2), 6210, 6200]);
    const v = []; for (let i = 0; i < 160; i++) { const t = i / 50; v.push(t < 1 ? 60 : t >= envFrom && t < 3 ? (t < 1.42 ? 20 : 70) : 0); }
    return { pts: P, target: true, levels: [], env: { fps: 50, v }, lyr: { lines: [[0, 3, [[0, "가"], [1.2, "나다"], [2.2, "라"]]]] } }; };
  const h = sylTimes(mk(1.2)).find(x => x.s === "나"); assert.ok(Math.abs(h.t - 1.2) < 1e-6, "숨소리가 이미 들리면 그대로 " + h.t);
  const m = sylTimes(mk(1.4)).find(x => x.s === "나"); assert.ok(Math.abs(m.t - 1.4) < 0.03, "줄 중간 낱말도 들리는 시작으로 " + m.t);
  const c = mk(1.4); c.lyr.lines[0][2][2][0] = 1.45; const b = sylTimes(c).find(x => x.s === "나"); assert.ok(b.t <= 1.37 + 1e-6 && b.t > 1.2, "다음 낱말 앞 0.08초까지만 " + b.t); }
// (12/11 [30] 실측) 앞 소리 꼬리가 약하게 남아(최대의 15%보다 큼) 있어도 골짜기 뒤 다시 커지는 곳으로 옮김
{ const P = []; for (let t = 0; t < 1; t += 0.02) P.push([+t.toFixed(2), 6010, 6000]); for (let t = 1.42; t < 3; t += 0.02) P.push([+t.toFixed(2), 6210, 6200]);
  const v = []; for (let i = 0; i < 160; i++) { const t = i / 50; v.push(t < 1 ? 60 : t < 1.2 ? 14 : t < 1.4 ? 6 : t < 3 ? 60 : 0); }
  const c = { pts: P, target: true, levels: [], env: { fps: 50, v }, lyr: { lines: [[0, 3, [[0, "가"], [1.2, "나다"], [2.2, "라"]]]] } };
  const x = sylTimes(c).find(q => q.s === "나"); assert.ok(Math.abs(x.t - 1.4) < 0.03, "꼬리 뒤 골짜기 다음 소리로 " + x.t); }
// (12/11 사용자 '가끔 가사 생략 · 0.07초 왼쪽') 1초 이른 줄 첫 낱말도 소리로 옮김 · 블록 위 글자 자리(v) = 글자 안 첫 목소리 점
{ const P = []; for (let t = 0; t < 1; t += 0.02) P.push([+t.toFixed(2), 6010, 6000]); for (let t = 3; t < 4; t += 0.02) P.push([+t.toFixed(2), 6210, 6200]); for (let t = 4; t < 5; t += 0.02) P.push([+t.toFixed(2), 6410, 6400]);
  const c = { pts: P, target: true, levels: [], lyr: { lines: [[0, 1, [[0, "가"]]], [2, 5, [[2, "나다"], [4.5, "라"]]]] } }, S = sylTimes(c);
  const na = S.find(x => x.s === "나"); assert.ok(na.t > 2.9 && na.t < 3.01, "1초 이른 낱말도 소리 시작으로 " + na.t);
  const c2 = { pts: P, target: true, levels: [], lyr: { lines: [[2.9, 5, [[2.9, "나"]]]] } }; const x = sylTimes(c2)[0]; assert.ok(Math.abs(x.t - 2.9) < 1e-6 && Math.abs(x.v - 2.9) < 1e-6, "소리 끊긴 뒤 글자 자리는 t 그대로 " + x.t + " " + x.v); }
// (12/11 [32] 제보 줄 모양) 줄 첫 낱말이 앞 줄 꼬리(정음 없는 0.16초 소리) 위에 놓이고 1.8초 뒤 정음 노래 시작 → 노래 시작으로
{ const P = []; for (let t = 20; t < 27; t += 0.02) P.push([+t.toFixed(2), 6010, 6000]); for (let t = 27.24; t < 27.4; t += 0.02) P.push([+t.toFixed(2), 4900, null]); P.push([27.68, 4800, null]);
  for (let t = 29.12; t < 29.8; t += 0.02) P.push([+t.toFixed(2), 5800, 5700]); for (let t = 29.9; t < 31; t += 0.02) P.push([+t.toFixed(2), 6010, 6000]);
  const c = { pts: P, target: true, levels: [], lyr: { lines: [[20, 27, [[20, "가"]]], [27.32, 31, [[27.32, "나다"], [29.6, "라마"]]]] } }, S = sylTimes(c);
  const na = S.find(x => x.s === "나"); assert.ok(na.t > 29.0 && na.t < 29.15, "앞 줄 꼬리 건너 노래 시작으로 " + na.t);
  const c2 = { pts: P.map(p => p[0] >= 27.24 && p[0] < 27.4 ? [p[0], p[1], 5000] : p), target: true, levels: [], lyr: c.lyr.lines && { lines: JSON.parse(JSON.stringify(c.lyr.lines)) } };
  assert.ok(Math.abs(sylTimes(c2).find(x => x.s === "나").t - 27.32) < 1e-6, "그 소리에 정음이 있으면(노래) 그대로"); }
// (12/11 [33] 실측) 정음 근처 높이로 바로 이어지는 시작음(스쿱)은 꼬리가 아님 → 그대로
{ const P = []; for (let t = 5; t < 6; t += 0.02) P.push([+t.toFixed(2), 6010, 6000]); for (let t = 8.92; t < 9.02; t += 0.02) P.push([+t.toFixed(2), 5550, null]); for (let t = 9.1; t < 10; t += 0.02) P.push([+t.toFixed(2), 5700, 5700]);
  const c = { pts: P, target: true, levels: [], lyr: { lines: [[5, 6, [[5, "가"]]], [8.92, 10, [[8.92, "이다"], [9.8, "라"]]]] } };
  assert.ok(Math.abs(sylTimes(c).find(x => x.s === "이").t - 8.92) < 1e-6, "스쿱 시작음은 그대로"); }
// (12/11 [34]) 정음 근처 높이 시작음 뒤 0.2초쯤 틈이 있어도 꼬리 아님 · 외딴 잡음 점 1개는 꼬리
{ const P = []; for (let t = 1.24; t < 1.38; t += 0.02) P.push([+t.toFixed(2), 5808, null]); for (let t = 1.6; t < 3; t += 0.02) P.push([+t.toFixed(2), 6000, 6000]);
  const c = { pts: P, target: true, levels: [], lyr: { lines: [[1.26, 3, [[1.26, "그대"], [2.5, "라"]]]] } };
  assert.ok(Math.abs(sylTimes(c).find(x => x.s === "그").t - 1.26) < 1e-6, "틈만 있고 높이가 가까우면 그대로");
  const Q = [[0.12, 8020, null]]; for (let t = 0.4; t < 2; t += 0.02) Q.push([+t.toFixed(2), 6000, 6000]);
  const d = { pts: Q, target: true, levels: [], lyr: { lines: [[0.12, 2, [[0.12, "속"], [1.5, "라"]]]] } };
  assert.ok(sylTimes(d).find(x => x.s === "속").t > 0.3, "외딴 잡음 점은 건넘"); }
// (12/11 사용자 '블록 가사 위치') 끄는 끝 낱말에 음 시작(꾸밈·비브라토)이 글자보다 많으면 보컬 크기가 꺼지는 곳(자음)을 글자 경계로
{ const seg = [[10, 10.3, 57], [10.3, 11.5, 59], [11.5, 11.6, 60], [11.6, 12.0, 59], [12.0, 12.3, 57], [12.3, 12.5, 55], [12.5, 15, 57]];
  const P = []; for (const [u, v, m] of seg) for (let t = u; t < v - 1e-9; t += 0.02) P.push([+t.toFixed(2), m * 100 + 10, m * 100]);
  const v = []; for (let i = 0; i < 800; i++) { const t = i / 50; v.push(t < 10 || t >= 15 ? 0 : Math.abs(t - 12.0) < 0.05 ? 10 : 70); }
  const c = { pts: P, target: true, levels: [], env: { fps: 50, v }, lyr: { lines: [[10, 11, [[10, "가나다"]]], [17, 18, [[17, "라"]]]] } };
  const S = sylTimes(c).slice(0, 3).map(x => +x.t.toFixed(2)); assert.deepStrictEqual([S[0], S[2]], [10, 12], "마지막 글자 = 꺼지는 곳 " + S); assert.ok(S[1] > 10 && S[1] < 12, "둘째 글자는 그 앞 " + S); }
// (12/11 [36]) 끄는 끝 낱말 꾸밈: 깊은 골짜기보다 시간 순 자음 자리 · 음 시작 바로 앞 보컬 크기 골짜기면 경계를 자음 쪽으로 조금 앞당김
{ const seg = [[26.68, 27.1, 56], [27.12, 28.0, 59], [28.0, 28.2, 57], [28.2, 28.44, 55], [28.48, 30, 57]];
  const P = []; for (const [u, v, m] of seg) for (let t = u; t < v - 1e-9; t += 0.02) P.push([+t.toFixed(2), m * 100 + 10, m * 100]);
  const v = []; for (let i = 0; i < 1600; i++) { const t = i / 50; v.push(t < 26.66 || t >= 30 ? 0 : Math.abs(t - 27.06) < 0.03 ? 18 : Math.abs(t - 27.98) < 0.03 ? 25 : Math.abs(t - 28.46) < 0.03 ? 8 : 60); }
  const c = { pts: P, target: true, levels: [], env: { fps: 50, v }, lyr: { lines: [[26.68, 27.3, [[26.68, "가나다"]]], [33, 34, [[33, "라"]]]] } };
  const S = sylTimes(c).slice(0, 3).map(x => +x.t.toFixed(2)); assert.ok(S[2] > 27.85 && S[2] < 28.05, "마지막 글자 = 28.00 근처(끝음 꾸밈 28.48 아님) " + S); }
// (12/11) 엔진이 글자 시각을 주면 그대로(앱 추정·낱말 옮김 안 함) · 수가 안 맞으면 앱 추정
{ const P = []; for (let t = 0; t < 4; t += 0.02) P.push([+t.toFixed(2), 6010, 6000]);
  const c = { pts: P, target: true, levels: [], lyr: { lines: [[0, 3, [[0.5, "가나다", [0.5, 1.7, 2.3]]]], [6, 7, [[6, "라"]]]] } };
  assert.deepStrictEqual(sylTimes(c).slice(0, 3).map(x => x.t), [0.5, 1.7, 2.3], "엔진 글자 시각 그대로");
  const c2 = { pts: P, target: true, levels: [], lyr: { lines: [[0, 3, [[0.5, "가나다", [0.5, 1.7]]]]] } }; assert.ok(sylTimes(c2).length === 3, "수가 안 맞으면 앱 추정"); }
// (12/11 사용자 '어·도가 왼쪽') 이어 부르며 음이 바뀌는 글자 = 음정선이 새 음에 닿는 곳에 그림(가사창 t는 그대로)
{ const P = []; for (let t = 0; t < 1; t += 0.02) P.push([+t.toFixed(2), 5700, 5700]); for (let t = 1; t < 2; t += 0.02) { const r = t < 1.12 ? 5700 + (t - 1) / 0.12 * 200 : 5900; P.push([+t.toFixed(2), r, 5900]); }
  const c = { pts: P, target: true, levels: [], lyr: { lines: [[0, 2, [[0, "가나"]]]] } }, x = sylTimes(c)[1];
  assert.ok(Math.abs(x.t - 1) < 0.03 && x.v > 1.06 && x.v < 1.14, "닿는 곳 " + x.t + " " + x.v); }
// (12/11 사용자 '노래 끝난 뒤 말소리에 가사가 붙어 있음') 끝 낱말은 정음 있는 노래까지만 늘고 뒤 말소리(정음 없음)로 안 감
{ const P = []; for (let t = 0; t < 2; t += 0.02) P.push([+t.toFixed(2), 5700, 5700]); for (let t = 2.2; t < 5; t += 0.02) P.push([+t.toFixed(2), 5200, null]);
  const c = { pts: P, target: true, levels: [], lyr: { lines: [[0, 1, [[0, "가나"]]], [5.5, 7, [[5.5, "다"]]]] } }, S = sylTimes(c), na = S.find(x => x.s === "나");
  assert.ok(na.t < 2 && na.e <= 2.1, "말소리로 안 늘어남 " + na.t + " " + na.e); }
// (12/11 사용자 '노래 끝난 뒤 말소리에 가사') 글자 구간에 정음이 없으면 ns(블록 위에 안 그림)
{ const P = []; for (let t = 0; t < 2; t += 0.02) P.push([+t.toFixed(2), 5700, 5700]); for (let t = 3; t < 5; t += 0.02) P.push([+t.toFixed(2), 5200, null]);
  const c = { pts: P, target: true, levels: [], lyr: { lines: [[0, 2, [[0, "가"]]], [3, 5, [[3, "나다"]]]] } }, S = sylTimes(c);
  assert.ok(!S.find(x => x.s === "가").ns, "노래 글자는 그림"); }
{ const P = []; for (let t = 0; t < 2; t += 0.02) P.push([+t.toFixed(2), 5700, 5700]); for (let t = 3; t < 5; t += 0.02) P.push([+t.toFixed(2), 5200, null]);
  const c = { pts: P, target: true, levels: [], lyr: { lines: [[0, 5, [[0, "가"], [3, "나"]]]] } }, S = sylTimes(c);
  const na = S.find(x => x.s === "나"); assert.ok(na && na.ns, "말소리 위 글자는 안 그림 " + JSON.stringify(na)); }
// (12/11 사용자 '슬로프 내려가기 직전에 걸린 가사는 내려간 뒤가 맞음') 글자 시작이 내려가기 0.08초 전이어도 그림 자리는 새 음 도착
{ const P = []; for (let t = 0; t < 1.08; t += 0.02) P.push([+t.toFixed(2), 6600, 6600]); for (let t = 1.08; t < 2.5; t += 0.02) { const r = t < 1.2 ? 6600 - (t - 1.08) / 0.12 * 400 : 6200; P.push([+t.toFixed(2), r, t < 1.12 ? 6600 : 6200]); }
  const c = { pts: P, target: true, levels: [], lyr: { lines: [[0, 2.5, [[0, "가나"]]]] } }; c.lyr.lines[0][2] = [[0, "가나", [0, 1.0]]];
  const x = sylTimes(c)[1]; assert.ok(Math.abs(x.t - 1.0) < 0.03 && x.v >= 1.16 && x.v <= 1.24, "내려간 뒤 " + x.t + " " + x.v); }
// (코덱스 [46] P1) 끝 낱말: 정음이 0.16초 빈 칸(원음은 앞 정음 근처) 뒤 긴 음도 이어 봄 · 노래 끝 말소리로는 안 늘어남
{ const P = []; for (let t = 0; t < 1; t += 0.02) P.push([+t.toFixed(2), 5900, 5900]); for (let t = 1; t < 1.16; t += 0.02) P.push([+t.toFixed(2), 5850, null]); for (let t = 1.16; t < 2.2; t += 0.02) P.push([+t.toFixed(2), 5700, 5700]); for (let t = 2.4; t < 3.5; t += 0.02) P.push([+t.toFixed(2), 5000, null]);
  const c = { pts: P, target: true, levels: [], lyr: { lines: [[0, 0.8, [[0, "가나"]]], [4, 5, [[4, "다"]]]] } }, S = sylTimes(c), na = S.find(x => x.s === "나");
  assert.ok(na.e > 2.1 && na.e < 2.3, "빈 칸 건너 긴 음까지 " + na.e); }
// (12/11 사용자 '노래 끝난 뒤 말소리에 가사 — 정음이 붙은 말소리') 마지막 긴 음 뒤 짧은 정음 조각들 위 글자는 안 그림
{ const P = []; for (let t = 0; t < 1.5; t += 0.02) P.push([+t.toFixed(2), 6700, 6700]); for (let t = 2.0; t < 2.3; t += 0.02) P.push([+t.toFixed(2), 5000, 5000]); for (let t = 2.8; t < 3.1; t += 0.02) P.push([+t.toFixed(2), 5700, 5700]);
  const c = { pts: P, target: true, levels: [], lyr: { lines: [[0, 3.2, [[0, "가나"], [2.0, "다"], [2.8, "라"]]]] } }, S = sylTimes(c);
  assert.ok(!S.find(x => x.s === "가").ns && S.find(x => x.s === "다").ns && S.find(x => x.s === "라").ns, "곡 끝 말소리 글자 숨김 " + JSON.stringify(S.map(x => [x.s, x.ns]))); }
// 곡 중간에 짧은 음이 이어지면(합 1초 이상) 곡 끝으로 안 봄
{ const P = []; for (let t = 0; t < 1.5; t += 0.02) P.push([+t.toFixed(2), 6700, 6700]); for (let k = 0; k < 6; k++) for (let t = 1.9 + k * 0.5; t < 2.2 + k * 0.5; t += 0.02) P.push([+t.toFixed(2), 6500, 6500]);
  const c = { pts: P, target: true, levels: [], lyr: { lines: [[0, 5, [[0, "가"], [1.9, "나"], [2.4, "다"]]]] } }, S = sylTimes(c);
  assert.ok(!S.find(x => x.s === "나").ns && !S.find(x => x.s === "다").ns, "짧은 음 이어지는 곳은 노래"); }
// (윈드 서버 [49] 보강안) 노래 끝 = 안정 정음이 있는 마지막 조각 끝 · 그 0.3초 뒤 조각(정음 붙은 말소리 포함) 위엔 글자 없음 · 끝 낱말도 노래 끝까지만
{ const P = []; for (let t = 0; t < 1.5; t += 0.02) P.push([+t.toFixed(2), 6700, 6700]); for (let t = 1.9; t < 2.2; t += 0.02) P.push([+t.toFixed(2), 5000, 5000]); for (let t = 2.4; t < 3.2; t += 0.02) P.push([+t.toFixed(2), 5600 + (t * 300) % 200, null]);
  const c = { pts: P, target: true, levels: [], lyr: { lines: [[0, 1.5, [[0, "가나"]]], [5, 6, [[5, "라"]]]] } }, na = sylTimes(c).find(x => x.s === "나");
  assert.ok(na.e < 1.9, "끝 낱말은 노래 끝 뒤 말소리로 안 늘어남 " + na.e);
  const c2 = { pts: P, target: true, levels: [], lyr: { lines: [[0, 3.3, [[0, "가나"], [2.4, "다"]]]] } }, S = sylTimes(c2); assert.ok(S.find(x => x.s === "다").ns, "노래 끝 뒤 말소리 글자 숨김"); }
