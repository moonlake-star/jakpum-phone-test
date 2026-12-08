// (12/08 사용자) 곡서랍 보컬·반주 볼륨 슬라이더: 5 단위로 움직이고 5단위마다 진동
const assert = require("assert"), fs = require("fs"), path = require("path");
const H = fs.readFileSync(path.join(__dirname, "..", "teacher", "index.html"), "utf8");
assert.ok(H.includes('id="sgVol" min="0" max="100" step="5"') && H.includes('id="dkMr" min="0" max="100" step="5"'), "두 슬라이더 step=5");
assert.ok(H.includes('volTick("sgVol")') && H.includes('volTick("dkMr")') && /volTick = \(id\) => \{[^\n]*navigator\.vibrate\(10\)/.test(H), "값이 바뀔 때마다 진동");
const v5 = (x) => Math.max(0, Math.min(100, Math.round((+x) / 5) * 5));
assert.deepStrictEqual([47, 45, 100, 2, 3].map(v5), [45, 45, 100, 0, 5]);
assert.ok(H.includes("v0 = v5(o.vol ?? 100), m0 = v5(o.mrVol ?? 100)"), "예전에 저장된 값도 5 단위로 표시");
console.log("song-vol-step ok");
