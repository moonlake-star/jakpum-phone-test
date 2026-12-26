/* (12/26 사용자 '무음 모드로 해봤는데 이제 소리 나 · 다른 부분에서도 그런 부분 있을지 확인') 아이폰 옆면 무음 스위치가 켜져 있으면 사파리는 웹 오디오(AudioContext) 소리를 끔.
   이 앱들은 레슨 녹음(소리 크기 맞춤)·곡서랍·피아노 안내음·게임·합주·알림음을 웹 오디오로 냄 → 한곳에서 '음악 재생'(playback)으로 알림(iOS 17+ navigator.audioSession).
   마이크를 켤 때는 'play-and-record'(녹음+재생 — 이것도 무음 스위치와 상관없이 들림, 사파리가 마이크 때 원래 쓰는 방식)로 바꾸고, 마이크를 모두 끄면 다시 playback.
   다른 브라우저·예전 아이폰은 audioSession이 없어 아무것도 안 함. */
(function (G) {
  "use strict";
  const S = G.navigator && G.navigator.audioSession;
  if (!S || G.__vnAudioSession) return;
  let live = 0;   // 켜져 있는 마이크 트랙 수
  const set = (t) => { try { if (S.type !== t) S.type = t; } catch (e) {} };
  const want = () => set(live > 0 ? "play-and-record" : "playback");
  G.__vnAudioSession = { want, live: () => live };
  const first = () => { want(); G.removeEventListener("pointerdown", first, true); G.removeEventListener("keydown", first, true); };
  G.addEventListener("pointerdown", first, true); G.addEventListener("keydown", first, true);
  const md = G.navigator.mediaDevices, gum = md && md.getUserMedia && md.getUserMedia.bind(md);
  if (gum) md.getUserMedia = function (c) {
    const audio = !!(c && c.audio); if (audio) { live++; want(); }   // 마이크를 여는 동안에도 녹음 가능한 방식
    return gum(c).then((st) => { if (!audio) return st; live--;
      st.getAudioTracks().forEach((t) => { let done = false; const end = () => { if (done) return; done = true; live = Math.max(0, live - 1); want(); };
        live++; t.addEventListener("ended", end); const stop = t.stop.bind(t); t.stop = () => { stop(); end(); }; });
      want(); return st; }, (e) => { if (audio) { live = Math.max(0, live - 1); want(); } throw e; });
  };
})(typeof window !== "undefined" ? window : globalThis);
