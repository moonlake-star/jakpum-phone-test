// (12/14 사용자 '새 곡에도 0.05초 늦추기' · '고친 걸 배워서 더 자동으로')
const fs = require("fs"), assert = require("assert"), path = require("path");
const T = fs.readFileSync(path.join(__dirname, "..", "tune.js"), "utf8").replace(/\r\n/g, "\n");
const i = T.indexOf("  const sndKind ="), j = T.indexOf("  // 자동이 처음 놓은 글자 자리(배움 자료)"); assert.ok(i > 0 && j > i);
const [k, L] = new Function(T.slice(i, j) + "return [sndKind, lateBd];")();
const CHO = "가까나다따라마바빠사싸아자짜차카타파하"; assert.strictEqual([...CHO].map(c => k(c)[1]).join(""), "ptnptnnptssvpthhhhs", "첫소리 종류 = 서버 lyr_learn.kind");
assert.deepStrictEqual(["a", "L", "b", "s", "T", "1", "!"].map(k), ["ev", "en", "ep", "es", "eh", "", ""]);
const late = { 1: 0.05, 0: 0.046, "1kv": 0 }, cv = { lyr: { late } };
const r = L(cv, [1, "가나"], ["가", "나"], [1, 1.5, 2]); assert.ok(Math.abs(r[0] - 1.05) < 1e-9 && Math.abs(r[1] - 1.546) < 1e-9 && r[2] === 2);
assert.strictEqual(L(cv, [1, "아"], ["아"], [1, 2])[0], 1, "종류별 값이 있으면 그 값");
const m = [1, "가", [1], "m"], b0 = [1, 2]; assert.strictEqual(L(cv, m, ["가"], b0), b0, "손으로 맞춘 낱말은 그대로"); assert.strictEqual(L({ lyr: {} }, [1, "가"], ["가"], b0), b0, "이미 있던 곡은 그대로");
const s = L(cv, [1, "가나다"], ["가", "나", "다"], [1, 1.02, 1.04, 1.06]); assert.ok(s.every((x, q) => !q || x > s[q - 1]), "짧은 낱말도 차례 유지 " + s);
assert.ok((T.match(/lateBd\(cv, q, /g) || []).length >= 2, "블록 위 글자와 아래 가사창이 같은 자리");
const H = fs.readFileSync(path.join(__dirname, "..", "teacher", "index.html"), "utf8"); assert.strictEqual((H.match(/m\.base = u\.base/g) || []).length, 2);
console.log("lyr late ok");
