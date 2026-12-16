// (11/03 10:18 사용자) 아이패드 구글 로그인 창 안 열림 → 페이지 이동 로그인
const fs = require("fs"), assert = require("assert");
const te = require("./_teacher.js")();
assert.ok(te.includes('id="btnLoginRd"') && te.includes('$("btnLoginRd").onclick = loginRedirect;'));
assert.ok(te.includes('response_type: "token"') && te.includes('state: "vn_rd"') && te.includes("redirect_uri: location.origin + location.pathname"));
// 돌아온 주소에서 출입증 꺼내기
const code = te.slice(te.indexOf("(function takeRedirectToken()"), te.indexOf("function savedToken()"));
const store = {}; const LS = { get: (k) => store[k], set: (k, v) => { store[k] = v; } }; let replaced = null;
const location = { hash: "#state=vn_rd&access_token=abc123&expires_in=3599&token_type=Bearer", pathname: "/jakpum-phone-test/teacher/", search: "" };
const history = { state: null, replaceState: (s, t, u) => { replaced = u; } };
new Function("LS", "location", "history", code)(LS, location, history);
assert.strictEqual(store.vn_tok.t, "abc123"); assert.ok(store.vn_tok.exp > Date.now()); assert.strictEqual(replaced, "/jakpum-phone-test/teacher/");
assert.ok(te.includes('if (!window.google?.accounts) { $("loginMsg").textContent = "구글 로그인 준비 중이에요'), "준비 전엔 기다렸다 열지 않음(창 막힘)");
console.log("login-redirect ok");
// (11/03 10:20) 창이 막혔던 기기는 '이어서 연결'도 페이지 이동으로
assert.ok(te.includes('LS.set("vn_popup_bad", 1);') && te.includes('if (IOS_APP) { bar.textContent = "구글로 이동 중…"; return loginRedirect(); }') && !te.includes('IOS_APP || LS.get("vn_popup_bad")'), '페이지 이동 로그인은 아이폰 홈 화면 앱만(11/10 redirect_uri_mismatch)');
// (12/16 아이패드 redirect_uri_mismatch) 페이지 이동 로그인(조용한 재로그인·'페이지 이동으로 로그인' 버튼)은 아이폰 홈 화면 앱에서만
assert.ok(te.includes("if (IOS_APP && hasDeepLink() && !(Date.now()"), "조용한 재로그인은 아이폰 앱만");
assert.ok((te.match(/\$\("btnLoginRd"\)\?\.classList\.remove\("hidden"\)/g) || []).length === (te.match(/IOS_APP\) \$\("btnLoginRd"\)\?\.classList\.remove\("hidden"\)/g) || []).length, "버튼도 아이폰 앱만");
console.log("ipad login ok");
