// (12/09 사용자 '알림 누르면 해당 페이지가 열려야지') 알림 주소별로 열리는 화면
const assert = require("assert"), fs = require("fs"), vm = require("vm");
const T = fs.readFileSync(__dirname + "/../teacher/index.html", "utf8");
const src = T.slice(T.indexOf("function hasDeepLink("), T.indexOf("function deepLink("));
const calls = [];
const c = { URL, location: { href: "https://x.test/teacher/" }, toast: (m) => calls.push(["toast", m]),
  cfg: { students: { S1: { name: "가명", _rows: [{ l: { id: "L0" } }, { l: { id: "L1" } }] } } },
  openBrief: async (s) => calls.push(["brief", s]), openCal: async () => calls.push(["cal"]), openSongs: async () => calls.push(["songs"]), renderList: () => calls.push(["home"]),
  openStudent: async (s, t) => calls.push(["stu", s, t]), openLesson: async (s, i) => calls.push(["lesson", s, i]),
  studentData: async () => ({}), attach: () => {} };
vm.createContext(c); vm.runInContext(src, c);
(async () => {
  assert.ok(c.hasDeepLink("https://x/?brief=S1") && c.hasDeepLink("https://x/?go=cal") && !c.hasDeepLink("https://x/?v=1"));
  const go = async (u) => { calls.length = 0; await c.openDeep(u); return JSON.stringify(calls); };
  assert.strictEqual(await go("./?brief=S1"), '[["brief","S1"]]');
  assert.strictEqual(await go("./?go=stu&sid=S1&tab=subs"), '[["stu","S1","subs"]]');
  assert.strictEqual(await go("./?go=stu&sid=S1"), '[["stu","S1","lesson"]]');
  assert.strictEqual(await go("./?go=lesson&sid=S1&lesson=L1"), '[["stu","S1","lesson"],["lesson","S1",1]]');
  assert.ok((await go("./?go=lesson&sid=S1&lesson=ZZ")).includes("찾지 못해"), "없는 레슨 → 수강생 화면 + 안내");
  assert.strictEqual(await go("./?go=cal"), '[["cal"]]');
  assert.strictEqual(await go("./?go=songs"), '[["songs"]]');
  assert.strictEqual(await go("./?go=home"), '[["home"]]');
  assert.strictEqual(await go("./?go=stu&sid=S1&act=pay"), '[["stu","S1","lesson"]]');
  assert.ok((await go("./?go=stu&sid=NOPE")).includes("찾지 못했어요"), "남의 수강생 → 열지 않음");
  assert.ok(T.includes('navigator.serviceWorker.addEventListener("message"') && T.includes('d.type !== "vn-open"'), "열린 앱은 새로고침 없이");
  console.log("push-deeplink ok");
})().catch((e) => { console.error(e); process.exit(1); });
