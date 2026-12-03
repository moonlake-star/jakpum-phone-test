// (12/03 사용자 '수강생 미리보기에서 뒤로 스와이프하면 바로 전 페이지로') 미리보기도 Brand.layer 한 칸
const assert = require("assert"), T = require("fs").readFileSync(__dirname + "/../teacher/index.html", "utf8");
assert.ok(/d\._ly = typeof Brand !== "undefined" && Brand\.layer \? Brand\.layer\(\(fromBack\) => closeStudentView\(fromBack\)\) : null;/.test(T), "열 때 뒤로 가기 한 칸");
assert.ok(/function closeStudentView\(fromBack\) \{[\s\S]{0,200}if \(!fromBack && ly\) ly\.close\(\);/.test(T), "버튼으로 닫으면 기록 정리");
console.log("preview-back ok");
