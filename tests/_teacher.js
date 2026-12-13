// (12/13) 곡서랍 재생기를 ../songdeck.js 로 옮긴 뒤에도 시험이 예전처럼 '선생님 앱 한 덩어리'를 읽게: 표시 자리에 songdeck.js 내용을 그대로 끼움
const fs = require("fs"), path = require("path");
module.exports = () => fs.readFileSync(path.join(__dirname, "../teacher/index.html"), "utf8").replace("/*@@songdeck.js@@*/", () => fs.readFileSync(path.join(__dirname, "../songdeck.js"), "utf8"));
