// (12/03 사용자 '재생하면 어느 구간 음을 체크할지 시각적으로') 음정 판단 확인: 구간 막대·지금 이 음·끝나면 멈춤
const assert = require("assert"), fs = require("fs");
const T = fs.readFileSync(__dirname + "/../teacher/index.html", "utf8");
assert.ok(/class="small ghost mkU" data-t="\$\{u\.t0\}" data-t1="\$\{u\.t1 \?\? u\.t0 \+ 0\.5\}"/.test(T), "행에 구간 끝·후보 음 정보");
assert.ok(/function mkUvPaint\(\)/.test(T) && /function paintMkU\(\) \{ try \{ mkUvPaint\(\); \} catch \{\}/.test(T), "재생 표시 때마다 구간 막대 갱신");
assert.ok(/zone \? "🎯 지금 이 음!"/.test(T) && /if \(mkPlaying && t > z && !mkUvPaint\.stopping\)/.test(T), "구간 안 표시 · 구간 끝 0.6초 뒤 멈춤");
assert.ok(/if \(!mkPlaying && mkU === b\) \{ mkOffset = t;/.test(T), "멈춘 뒤 다시 누르면 1초 전부터");
assert.ok(/class="gbar"><b class="dot"/.test(T), "부른 높이가 두 음 사이 어디쯤인지");
console.log("mk-uncertain-zone ok");
