// (12/06 사용자 '만드는 동안엔 고치면 안 되지') 서버가 완성본을 만드는 중엔 고치기 화면을 열지 않고, 크기·리버브도 잠금 · '계속 고칠 수 있어요' 문구 없음
const fs = require("fs"), assert = require("assert");
const T = fs.readFileSync(__dirname + "/../tune.js", "utf8"), H = fs.readFileSync(__dirname + "/../teacher/index.html", "utf8");
assert.ok(T.includes('if (o && typeof o.editLock === "function" && o.editLock()) return;'), "openFull이 editLock을 확인");
assert.ok(/editLock: \(\) => \{ if \(!\["queued", "working"\]\.includes\(r\.status\)\) return false;/.test(H), "메이크업 음정선: 만드는 중이면 잠금");
assert.ok(H.includes('for (const id of ["mkVol", "mkMr", "mkRev"]) { const e_ = $(id); if (e_) e_.disabled = busyR; }'), "크기·리버브 잠금");
assert.ok(!/계속 고칠 수 있어요|계속 고쳐도 돼요/.test(H + T), "오해되는 문구 없음");
console.log("ok");
// (12/06 사용자 '폰과 서버가 부득이 다를 때만 안내') 폰 mp3 버튼 경고는 phoneDiff가 이유를 줄 때만
assert.ok(T.includes('typeof o.phoneDiff === "function" ? o.phoneDiff() : ""'), "폰 mp3 경고는 phoneDiff가 있을 때만");
assert.ok(/phoneDiff: \(\) => \(\["fail", "off"\]\.includes\(window\.PvPraat\)/.test(H), "엔진 못 불러왔을 때만 이유");
// (12/06 사용자 '음정 판단 확정도 만드는 동안 막아줘')
assert.ok(H.includes('if (S.busy) return; if (["queued", "working"].includes(job.req.status)) return toast('), "검수 화면 확정 막음");
assert.ok(H.includes('if (btn.disabled) return; if (["queued", "working"].includes(r.status)) return toast('), "메이크업 화면 확정 막음");
assert.ok(H.includes('"⏳ 완성본 만드는 중 · 다 되면 확정"'), "확정 단추에 이유 표시");
// (12/06 사용자 '고음질 누르면 나가도 되고 완성되면 알림') 폰 알림 켠 기기만 '알림이 와요'
assert.ok(H.includes('이 화면을 나가도 돼요 · 다 되면 ${pushOn ? "폰 알림이 와요"'), "고음질 시작 안내");
