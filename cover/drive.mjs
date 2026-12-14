// 노래 영상 — 가사를 노래에 맞추는 일을 윈드 서버(보컬노트 엔진)에 맡기기. 선생님 앱과 같은 주소라 그 로그인을 함께 씀
// 노래 파일만 본인 구글 드라이브 '_시스템/노래영상_가사'에 올리고, 윈드 서버가 끝내면 휴지통으로 보냄. 영상·사진은 올리지 않음
const ID = "968783074130-uq9k813h49pv81fr4adjt6vq12k0usfp.apps.googleusercontent.com", SCOPE = "https://www.googleapis.com/auth/drive", API = "https://www.googleapis.com/drive/v3/files", UP = "https://www.googleapis.com/upload/drive/v3/files", FOLDER = "노래영상_가사", DIR = "application/vnd.google-apps.folder";
const get = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 이번만 */ } };
export const hasToken = () => { const t = get("vn_tok"); return t && t.t && t.exp > Date.now() ? t.t : ""; };
export const known = () => !!get("vn_hint") || !!get("cover.linked");   // 이 폰에서 로그인한 적이 있음
let gis = null; export const ready = () => gis ||= new Promise((ok, no) => { if (window.google?.accounts) return ok(); const s = document.createElement("script"); s.src = "https://accounts.google.com/gsi/client"; s.async = true; s.onload = ok; s.onerror = () => { gis = null; no(new Error("인터넷에 연결되지 않았습니다.")); }; document.head.append(s); });
/* 누른 손가락에서 바로 불러야 창이 열림(ready()는 미리) */
export function login() {
  if (hasToken()) return Promise.resolve(true); if (!window.google?.accounts) { ready().catch(() => {}); return Promise.resolve(false); }
  return new Promise((ok) => { const h = get("vn_hint"), c = google.accounts.oauth2.initTokenClient({ client_id: ID, scope: SCOPE, hint: h || undefined, callback: (r) => { if (r.error || !r.access_token) return ok(false); set("vn_tok", { t: r.access_token, exp: Date.now() + (r.expires_in - 120) * 1000 }); set("cover.linked", 1); ok(true); }, error_callback: () => ok(false) }); c.requestAccessToken({ prompt: h || get("cover.linked") ? "" : "select_account" }); });
}
async function api(u, o = {}) { const t = hasToken(); if (!t) throw new Error("login"); const r = await fetch(u, { ...o, headers: { Authorization: "Bearer " + t, ...o.headers } }); if (r.status === 401) { set("vn_tok", null); throw new Error("login"); } if (!r.ok) throw new Error("drive " + r.status); return r; }
const find = async (q, f = "id,name") => (await (await api(`${API}?${new URLSearchParams({ q: q + " and trashed=false", fields: `files(${f})`, pageSize: 20, orderBy: "createdTime desc" })}`)).json()).files || [];
let dir = ""; async function folder() {
  if (dir) return dir; for (const s of await find(`name='_시스템' and mimeType='${DIR}' and 'me' in owners`)) { const f = (await find(`name='${FOLDER}' and mimeType='${DIR}' and '${s.id}' in parents`))[0]; if (f) return dir = f.id; if ((await find(`name='config.json' and '${s.id}' in parents`)).length) return dir = (await (await api(API + "?fields=id", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: FOLDER, mimeType: DIR, parents: [s.id] }) })).json()).id; }
  throw new Error("no folder");
}
async function put(name, blob) { const d = await folder(), r = await api(UP + "?uploadType=resumable&fields=id", { method: "POST", headers: { "Content-Type": "application/json; charset=UTF-8", "X-Upload-Content-Type": blob.type || "application/octet-stream" }, body: JSON.stringify({ name, parents: [d] }) }), x = await fetch(r.headers.get("Location"), { method: "PUT", body: blob }); if (!x.ok) throw new Error("upload " + x.status); }
/* 노래 먼저, 요청서를 나중에 올림(윈드 서버는 요청서를 보고 시작) */
export async function send(id, file, req) { await put(id + ".audio", file); await put(id + ".json", new Blob([JSON.stringify({ ...req, id })], { type: "application/json" })); }
/* 끝났으면 결과, 아직이면 null */
export async function result(id) { const f = (await find(`name='${id}.out.json' and '${await folder()}' in parents`))[0]; return f ? await (await api(`${API}/${f.id}?alt=media`)).json() : null; }
