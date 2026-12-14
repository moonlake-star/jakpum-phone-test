// (12/14 사용자) 보정 전으로 볼 때 굵은 부른 음 선 = 밝은 하늘(밝은 #38bdf8 · 다크 #6fd0ff), 보정 후로 볼 때 가는 선은 그대로
const fs = require("fs"), assert = require("assert");
const s = fs.readFileSync(__dirname + "/../tune.js", "utf8");
assert(/C_RAW_SKY = "#6fd0ff", C_RAW_SKY_LT = "#38bdf8"/.test(s));
assert(s.includes('line(1, C_HALO, full ? 5.5 : 3.6); line(1, TC(C_RAW_SKY, C_RAW_SKY_LT), full ? 3 : 2);'));
assert(s.includes('line(1, TC(C_RAW, C_RAW_LT), full ? 1.7 : 1.3)'));
console.log("raw-sky ok");
