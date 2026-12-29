// 포켓컷 폰 검수 — 화면과 상관없는 계산(시험이 직접 부름). 드라이브 파일 ID·이름·경로는 코드에 넣지 않는다.
(function (g) {
  const R = {};
  R.FOLDER = "PocketCut_검수";
  R.KINDS = ["verdict", "cap_text", "cap_del", "cap_alt", "drop_scene", "note", "cam", "fx", "like_cap", "like_at", "angle", "trim"];   // angle·trim: 바로 고치기(12/30)
  R.QUIET = ["verdict", "like_cap", "like_at"];   // 영상을 다시 만들지 않는 것(채택·버림·하트) — 노트북은 기록·학습만   // cam·fx는 틀형 영상 전용
  R.FX = { punch: "빠른 줌", shake: "흔들기", close: "가까이 3초" };
  R.clock = (t) => { t = Math.max(0, +t || 0); const m = Math.floor(t / 60), s = Math.floor(t % 60); return m + ":" + String(s).padStart(2, "0"); };
  // 바구니(고칠 것 모음) → 노트북이 받을 요청. 같은 자막을 여러 번 고치면 마지막 것만, 지운 자막의 다른 고치기는 버림.
  R.build = (it, basket) => {
    const last = new Map(), out = [];
    for (const a of basket) {
      if (!R.KINDS.includes(a.do)) continue;
      const k = a.do === "drop_scene" ? "s" + a.id : a.do === "angle" ? "g" + a.id : a.do === "trim" ? "r" + a.id : a.do === "like_cap" ? "h" + a.i : a.do === "note" || a.do === "fx" || a.do === "like_at" ? "n" + last.size + Math.random() : a.do === "verdict" ? "v" : a.do === "cam" ? "cam" : "c" + a.i;
      last.set(k, a);
    }
    const del = new Set([...last.values()].filter(a => a.do === "cap_del").map(a => a.i));
    for (const a of last.values()) {
      if (a.do.startsWith("cap_") && a.do !== "cap_del" && del.has(a.i)) continue;
      const b = { do: a.do };
      if ("i" in a) b.i = a.i | 0;
      if ("id" in a) b.id = String(a.id);
      if ("t" in a) b.t = Math.round((+a.t || 0) * 10) / 10;
      if (a.do === "verdict") b.v = a.v === "drop" ? "drop" : "keep";
      if (a.do === "cap_text") { const c = (it.caps || []).find(c => c.i === a.i); b.x = String(a.x || "").trim().slice(0, (c && +c.m) || 16);
        if ((a.pick === 1 || a.pick === 2) && c && (c.a || [])[a.pick - 1] === b.x) b.pick = a.pick; }   // 후보 칩으로 고른 것(취향 기록)
      if (a.do === "cam") b.v = Math.max(0, Math.min(200, Math.round(+a.v || 0)));
      if (a.do === "fx") { if (!R.FX[a.k]) continue; b.k = a.k; }
      if (a.do === "note") b.x = String(a.x || "").trim().slice(0, 300);
      if (a.do === "angle") { b.cam = String(a.cam || ""); if (!/^[\w.\-]{1,200}$/.test(b.cam)) continue; if (a.c != null) b.c = Math.round(Math.max(0, Math.min(1, +a.c || 0)) * 1000) / 1000; }
      if (a.do === "trim") { b.a = Math.round(Math.max(-1, Math.min(1, +a.a || 0)) * 100) / 100; b.b = Math.round(Math.max(-1, Math.min(1, +a.b || 0)) * 100) / 100; if (!b.a && !b.b) continue; }
      if ((a.do === "cap_text" || a.do === "note") && !b.x) continue;
      out.push(b);
    }
    const love = (a) => a.do === "like_cap" || a.do === "like_at";   // 고치기를 먼저 싣고 하트는 뒤에(넘쳐도 고치기는 안 잘리게)
    return { key: it.key, rev: it.rev, acts: [...out.filter(a => !love(a)), ...out.filter(love)].slice(0, 80), at: new Date().toISOString() };
  };
  R.label = (a, it) => {
    const c = (it.caps || []).find(c => c.i === a.i), sc = (it.scenes || []).find(s => s.id === a.id);
    return a.do === "cap_text" ? `자막 "${c ? c.x : "?"}" → "${a.x}"` : a.do === "cap_del" ? `자막 "${c ? c.x : "?"}" 지우기`
      : a.do === "cap_alt" ? `자막 "${c ? c.x : "?"}" 다른 문구로` : a.do === "drop_scene" ? `장면 ${sc ? R.clock(sc.t0) + "~" + R.clock(sc.t1) : "?"} 빼기`
      : a.do === "note" ? `${R.clock(a.t)} 부근: ${a.x}` : a.do === "cam" ? `카메라 움직임 ${a.v}%` : a.do === "fx" ? `${R.clock(a.t)} ${R.FX[a.k] || "효과"}`
      : a.do === "angle" ? `장면 카메라 → ${a.n || a.cam}` : a.do === "trim" ? `장면 길이 ${R.sec(a.a)}/${R.sec(a.b)}`
      : a.do === "like_cap" ? `♥ 자막 "${c ? c.x : "?"}"` : a.do === "like_at" ? `♥ ${R.clock(a.t)} 장면 연출 좋아요`
      : a.v === "drop" ? "버림" : "채택";
  };
  // 보이는 상태(12/23 '수정 중인 영상은 수정 중으로'): 보낸 뒤 노트북이 아직 안 가져갔어도(판·상태가 보낼 때 그대로) '수정 중',
  // 30분 넘게 그대로면 '수정 대기'(노트북이 꺼져 있을 수 있음). 채택·버림만 보낸 것은 '반영 중'. 노트북이 쓰는 '고치는 중'도 '수정 중'으로 보인다.
  R.view = (it, p, now) => {
    if (p && p.rev === it.rev && it.state === p.st) return p.v ? "반영 중" : now - p.at > 30 * 60e3 ? "수정 대기" : "수정 중";
    return it.state === "고치는 중" ? "수정 중" : it.state;
  };
  R.waiting = (st) => ["수정 중", "수정 대기", "반영 중", "다시 시도 대기"].includes(st);
  R.badge = (st) => ({ "검수 대기": "#ffd84d", "수정본 도착": "#7cff66", "고치는 중": "#4ae3ff", "수정 중": "#4ae3ff", "수정 대기": "#ffb347", "반영 중": "#4ae3ff", "채택": "#9ad", "버림": "#888", "고치기 실패": "#ff7b7b", "보류": "#ffb347" })[st] || "#ccc";
  // 자막 후보 칩(12/30 감독 2판): A=지금 자막, B·C=감독이 낸 다른 종류 후보, 자막 없음. 고른 칩 번호(0~2, 없음=-1).
  R.chips = (c) => [c.x, ...(c.a || [])].slice(0, 3);
  R.chipAct = (c, j) => j < 0 ? { do: "cap_del", i: c.i } : j === 0 ? null : { do: "cap_text", i: c.i, x: R.chips(c)[j], pick: j };
  R.sec = (v) => (v > 0 ? "+" : "") + (+v || 0).toFixed(1) + "초";
  // 바로 고치기(12/30): 폰에서 만진 상태 → 노트북이 받을 고치기. 원래와 같은 것은 보내지 않는다.
  // st = { cuts: { id: { use, x, a, b, off } }, caps: { i: 글자 } }, q = it.quick
  R.quickActs = (it, q, st) => {
    const out = [];
    for (const c of (q && q.cuts) || []) {
      const s = (st.cuts || {})[c.id]; if (!s) continue;
      if (s.off) { out.push({ do: "drop_scene", id: c.id }); continue; }
      const cam = c.cams[s.use] || c.cams[c.use];
      if (cam && (s.use !== c.use || Math.round((+s.x || 0) * 100) !== Math.round((+c.x || 0) * 100))) out.push({ do: "angle", id: c.id, cam: cam.c, n: cam.n, c: +s.x });
      if (s.a || s.b) out.push({ do: "trim", id: c.id, a: +s.a || 0, b: +s.b || 0 });
    }
    for (const [i, x] of Object.entries(st.caps || {})) {
      const c = (it.caps || []).find(c => c.i === +i);
      if (!c) continue;
      if (x === null || !String(x).trim()) out.push({ do: "cap_del", i: +i });   // 비운 칸 = 지우기(미리보기에서도 사라짐)
      else if (String(x).trim() && String(x).trim() !== c.x) { const j = (c.a || []).indexOf(String(x).trim()); out.push({ do: "cap_text", i: +i, x: String(x).trim(), ...(j >= 0 ? { pick: j + 1 } : {}) }); }
    }
    return out;
  };
  // (12/30 사용자 '폰을 연결하면 알 수 있는 방법') 노트북이 쓰는 폰상태.json → 화면 맨 위 줄. 진행 중은 15분, 끝난 것은 3시간 보인다.
  R.phoneLines = (d, now) => Object.entries((d && d.items) || {}).filter(([, x]) => x && x.at && now - Date.parse(x.at) < (x.done ? 3 * 3600e3 : 15 * 60e3))
    .map(([n, x]) => `${n} · ${String(x.t || "")} (${String(x.at).slice(11, 16)})`);
  R.reqName = () => Date.now() + "_" + Math.random().toString(36).slice(2, 8) + ".json";
  if (typeof module !== "undefined") module.exports = R; else g.PCR = R;
})(this);
