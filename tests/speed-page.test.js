// (12/16 사용자 '폰 속도 측정용 시험 화면') speed/index.html: 앱과 같은 yin·pvPsola 복사본 + 분리 모델 같은 곳에서 받기 + 녹음·개인정보 없음
const fs = require("fs"), assert = require("assert"), vm = require("vm");
const h = fs.readFileSync(__dirname + "/../speed/index.html", "utf8");
for (const m of h.matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(m[1]);
assert.ok(h.includes("function yin(buf, sr, thr)") && h.includes("function pvPsola(x, sr, f0, rat)"));
assert.ok(h.includes('"models/UVR-MDX-NET-Voc_FT.onnx"') && fs.existsSync(__dirname + "/../speed/models/UVR-MDX-NET-Voc_FT.onnx"));
assert.ok(!/getUserMedia/.test(h), "마이크·녹음 안 씀");
console.log("speed-page ok");
