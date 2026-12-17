// 노래 영상 — 가사를 노래에 맞추는 일을 윈드 서버(보컬노트 엔진)에 맡기기. 선생님 앱과 같은 주소라 그 로그인을 함께 씀
// 노래 파일만 본인 구글 드라이브 '_시스템/노래영상_가사'에 올리고, 윈드 서버가 끝내면 휴지통으로 보냄. 영상·사진은 올리지 않음
const ID = "968783074130-uq9k813h49pv81fr4adjt6vq12k0usfp.apps.googleusercontent.com", SCOPE = "https://www.googleapis.com/auth/drive", API = "https://www.googleapis.com/drive/v3/files", UP = "https://www.googleapis.com/upload/drive/v3/files", FOLDER = "노래영상_가사", DIR = "application/vnd.google-apps.folder";
const get = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 이번만 */ } };
const tok = (k) => { const t = get(k); return t && t.t && t.exp > Date.now() ? t.t : ""; };
export const hasToken = () => tok("vn_tok") || tok("cv_tok");
/* (12/17 사용자 '강사·수강생도 쓸 수 있게') 원장 드라이브 폴더가 없는 사람은 수강생노트 웹앱이 대신 원장 드라이브로 넘겨줌(중계) */
const PORTAL = "https://script.google.com/macros/s/AKfycbyxHvxn4VkX83JrcGK1bQqJivhUPktWNyJn_HRpSyIyQ-lVoXh0MNaps2PUmY_obwJTBQ/exec", RMAX = 25 * 1048576;
const relayOn = () => !tok("vn_tok") || (!!get("cover.relay") && get("cover.relay") === (get("vn_hint") || 1));   // 강사 표시는 그 계정일 때만(원장으로 바꾸면 다시 직접)
export const known = () => !!get("vn_hint") || !!get("cover.linked");   // 이 폰에서 로그인한 적이 있음
let gis = null; export const ready = () => gis ||= new Promise((ok, no) => { if (window.google?.accounts) return ok(); const s = document.createElement("script"); s.src = "https://accounts.google.com/gsi/client"; s.async = true; s.onload = ok; s.onerror = () => { gis = null; no(new Error("인터넷에 연결되지 않았습니다.")); }; document.head.append(s); });
/* 누른 손가락에서 바로 불러야 창이 열림(ready()는 미리) */
export function login() {
  if (hasToken()) return Promise.resolve(true); if (!window.google?.accounts) { ready().catch(() => {}); return Promise.resolve(false); }
  const own = !!get("vn_hint") || !!get("cover.linked");   // 이 폰에서 선생님 앱을 쓴 사람만 드라이브 권한, 나머지(강사·수강생)는 이메일만
  return new Promise((ok) => { const h = get("vn_hint"), c = google.accounts.oauth2.initTokenClient({ client_id: ID, scope: own ? SCOPE : "openid email", hint: h || undefined, callback: (r) => { if (r.error || !r.access_token) return ok(false); const v = { t: r.access_token, exp: Date.now() + (r.expires_in - 120) * 1000 }; if (own) { set("vn_tok", v); set("cover.linked", 1); } else set("cv_tok", v); ok(true); }, error_callback: () => ok(false) }); c.requestAccessToken({ prompt: own ? "" : "select_account" }); });
}
async function api(u, o = {}) { const t = hasToken(); if (!t) throw new Error("login"); const r = await fetch(u, { ...o, headers: { Authorization: "Bearer " + t, ...o.headers } }); if (r.status === 401) { set("vn_tok", null); throw new Error("login"); } if (!r.ok) throw new Error("drive " + r.status); return r; }
const find = async (q, f = "id,name") => (await (await api(`${API}?${new URLSearchParams({ q: q + " and trashed=false", fields: `files(${f})`, pageSize: 20, orderBy: "createdTime desc" })}`)).json()).files || [];
let dir = ""; async function folder() {
  if (dir) return dir; for (const s of await find(`name='_시스템' and mimeType='${DIR}' and 'me' in owners`)) { const f = (await find(`name='${FOLDER}' and mimeType='${DIR}' and '${s.id}' in parents`))[0]; if (f) return dir = f.id; if ((await find(`name='config.json' and '${s.id}' in parents`)).length) return dir = (await (await api(API + "?fields=id", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: FOLDER, mimeType: DIR, parents: [s.id] }) })).json()).id; }
  throw new Error("no folder");
}
async function put(name, blob) { const d = await folder(), r = await api(UP + "?uploadType=resumable&fields=id", { method: "POST", headers: { "Content-Type": "application/json; charset=UTF-8", "X-Upload-Content-Type": blob.type || "application/octet-stream" }, body: JSON.stringify({ name, parents: [d] }) }), x = await fetch(r.headers.get("Location"), { method: "PUT", body: blob }); if (!x.ok) throw new Error("upload " + x.status); }
/* 노래 먼저, 요청서를 나중에 올림(윈드 서버는 요청서를 보고 시작) */
async function portal(b) {
  const r = await fetch(PORTAL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ ...b, access_token: hasToken() }) }), j = await r.json().catch(() => ({ ok: false, error: "연결 실패" }));
  if (j.ok) return j; const e = String(j.error || "");
  if (/승인된 계정/.test(e)) throw new Error("선생님이 승인한 구글 계정으로 로그인해야 합니다. 수강생 앱에서 처음 로그인하면 선생님이 승인합니다.");
  if (/로그인|선생님 확인/.test(e)) { if (!tok("vn_tok")) set("cv_tok", null); throw new Error("login"); }   // 선생님 앱과 같이 쓰는 로그인(vn_tok)은 지우지 않음
  throw new Error(/[가-힣]/.test(e) ? e : "노래를 보내지 못했습니다.");
}
const b64 = (f) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] || ""); r.onerror = () => no(new Error("노래 파일을 읽지 못했습니다.")); r.readAsDataURL(f); });
async function relaySend(id, file, req) {
  if (file.size > RMAX) throw new Error("노래 파일이 너무 큽니다(25MB까지). mp3 파일로 넣어 주세요.");
  const mime = /^(audio|video)\/[\w.+-]{1,60}$/.test(file.type) ? file.type : "audio/mpeg"; await portal({ action: "ly_put", id, mime, b64: await b64(file), req });
}
export async function send(id, file, req) {
  if (relayOn()) return relaySend(id, file, req);
  try { await folder(); } catch (e) { if (e.message !== "no folder") throw e; set("cover.relay", get("vn_hint") || 1); return relaySend(id, file, req); }   // 강사: 선생님 앱 로그인은 있지만 원장 폴더가 없음
  await put(id + ".audio", file); await put(id + ".json", new Blob([JSON.stringify({ ...req, id })], { type: "application/json" }));
}
/* 끝났으면 결과, 아직이면 null */
export async function result(id) { if (relayOn()) return (await portal({ action: "ly_get", id })).res || null; const f = (await find(`name='${id}.out.json' and '${await folder()}' in parents`))[0]; return f ? await (await api(`${API}/${f.id}?alt=media`)).json() : null; }
