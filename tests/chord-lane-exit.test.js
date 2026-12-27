// (12/27 사용자 영상 '코드가 퇴장하지 않고 남아있는 증상 해결') 곡서랍 파형 위 코드 줄: 끝난 코드는 왼쪽 끝에 붙어 있지 않고 흘러 나감
// 실제 그리는 식을 꺼내 계산: 지금 울리는 코드만 왼쪽 끝(2px)에 붙고, 지나간 코드는 화면 밖으로(음수 x)
const fs = require("fs"), assert = require("assert");
const S = fs.readFileSync(__dirname + "/../songdeck.js", "utf8");
const line = S.split("\n").find((l) => l.includes("let tx = x + 3; if (tx < 2"));
assert.ok(line && line.includes("if (tx < 2 && on)"), "붙여 두기는 지금 코드(on)만");
const code = line.trim().replace(/\/\/.*$/, "");
const place = (x, xn, w, on) => { let tx; eval(code.replace("let tx", "tx")); return tx; };
assert.strictEqual(place(-120, 80, 20, false), -117, "끝난 코드(F7)는 그대로 왼쪽으로 흘러 나감(예전: 2px에 붙어 있었음)");
assert.strictEqual(place(-120, 300, 20, true), 2, "지금 울리는 코드는 왼쪽 끝에 붙어 이름이 보임");
assert.strictEqual(place(-120, 15, 20, true), -9, "지금 코드도 다음 코드가 오면 밀려남");
assert.strictEqual(place(50, 200, 20, false), 53, "앞으로 올 코드는 제자리");
console.log("chord-lane-exit ok");
