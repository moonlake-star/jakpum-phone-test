// (12/26 사용자 '다른 부분에서도 그런 부분(아이폰 무음 스위치에서 소리 안 남) 있을지 확인') 앱 공통 audio-session.js
// 처음 누르면 playback(무음 스위치와 상관없이 들림) · 마이크 켜면 play-and-record · 마이크 모두 끄면 다시 playback · 실패해도 되돌림
const fs = require("fs"), vm = require("vm"), assert = require("assert");
const R = (f) => fs.readFileSync(__dirname + "/../" + f, "utf8"), SRC = R("audio-session.js");
(async () => {
  const lis = {}, sess = { type: "auto" };
  const track = () => { const t = { evs: {}, addEventListener(k, f) { this.evs[k] = f; }, stop() { this.stopped = true; } }; return t; };
  let fail = false;
  const G = { navigator: { audioSession: sess, mediaDevices: { getUserMedia: async (c) => { if (fail) throw new Error("NotAllowed"); const ts = c.audio ? [track()] : []; return { getAudioTracks: () => ts }; } } },
    addEventListener: (k, f) => { lis[k] = f; }, removeEventListener: (k) => { delete lis[k]; } };
  vm.createContext(G); G.window = G; vm.runInContext(SRC, G);
  assert.strictEqual(sess.type, "auto", "누르기 전엔 그대로");
  lis.pointerdown(); assert.strictEqual(sess.type, "playback", "처음 누르면 음악 재생");
  const p = G.navigator.mediaDevices.getUserMedia({ audio: true }); assert.strictEqual(sess.type, "play-and-record", "마이크를 여는 순간 녹음+재생");
  const st = await p; assert.strictEqual(sess.type, "play-and-record");
  const st2 = await G.navigator.mediaDevices.getUserMedia({ audio: true });
  st.getAudioTracks()[0].stop(); assert.strictEqual(sess.type, "play-and-record", "마이크가 하나 남아 있으면 그대로");
  st2.getAudioTracks()[0].evs.ended(); assert.strictEqual(sess.type, "playback", "마이크를 모두 끄면 다시 음악 재생");
  st2.getAudioTracks()[0].evs.ended(); assert.strictEqual(G.__vnAudioSession.live(), 0, "두 번 끝나도 한 번만 셈");
  fail = true; await G.navigator.mediaDevices.getUserMedia({ audio: true }).catch(() => {}); assert.strictEqual(sess.type, "playback", "마이크 거절돼도 되돌림");
  // 예전 아이폰·다른 브라우저: audioSession 없음 → 아무것도 안 바꿈(getUserMedia도 그대로)
  const orig = async () => "x", H = { navigator: { mediaDevices: { getUserMedia: orig } }, addEventListener() {}, removeEventListener() {} }; vm.createContext(H); H.window = H; vm.runInContext(SRC, H);
  assert.strictEqual(H.navigator.mediaDevices.getUserMedia, orig);
  for (const f of ["teacher/index.html", "student/index.html", "pitch/index.html", "s/index.html"]) assert.ok(/<script src="\.\.\/audio-session\.js\?v=[0-9a-f]{10}"><\/script>/.test(R(f)), f + "에 포함");
  assert.ok(R("songdeck.js").includes("window.__vnAudioSession.want(); return;"), "곡서랍은 앱 공통 설정을 따름");
  console.log("audio-session ok");
})().catch((e) => { console.error(e); process.exit(1); });
