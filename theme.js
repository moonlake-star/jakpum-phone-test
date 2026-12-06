// (12/05 사용자 '라이트 모드 B 화이트·블루 · 강사앱도 라이트 · 실제 적용 위험한 페이지는 손대지 마')
// 밝은 화면(라이트 모드) 층 — 기존 어두운 CSS는 한 줄도 바꾸지 않고, 켰을 때만 덮어 칠한다.
//   1) 이 파일이 실린 순간 저장된 모드를 읽어 <html data-theme> 를 정함(기본 'dark' = 지금 그대로)
//   2) 밝은 화면이면: 화면의 CSS 규칙을 읽어 색만 밝은 팔레트로 옮긴 '덮개 규칙'을 html[data-theme="light"] 아래에 만듦
//   3) 글 안에 직접 적힌 색(style="color:…")도 같은 규칙으로 옮김
// data-lt 캔버스(곡서랍 플레이어·들어보기·합주 테이크 파형)는 자기 라이트 색으로 그림(12/06)
// 손대지 않는 것(위험): 음정 그래프·보정 화면(tune.js·adv.js가 붙이는 CSS와 #tuneFs·.tuneWrap 안), 캔버스 그림, 첫 화면 로고(#brSplash·#brLoad)
(function (root) {
  const KEY = "app_theme";                        // 'dark' | 'light'
  const P = { bg: "#f4f6fb", card: "#ffffff", card2: "#edf1f8", line: "#dde3ed", line2: "#c9d2e0", ink: "#1b2230", mut: "#5f6b7c", accent: "#2f6fe0", onAccent: "#ffffff", hue: 222 };
  const KEEP = "#tuneFs, .tuneWrap, #brSplash, #brLoad, [data-theme-keep]";
  const ls = { get() { try { return localStorage.getItem(KEY); } catch { return null; } }, set(v) { try { localStorage.setItem(KEY, v); } catch {} } };
  const mode = () => (ls.get() === "light" ? "light" : "dark");
  const isLight = (m = mode()) => m === "light";

  // ── 색 옮기기 ──
  const NAMED = { white: [255, 255, 255, 1], black: [0, 0, 0, 1] };
  function parse(tok) {
    tok = tok.trim().toLowerCase();
    if (NAMED[tok]) { const [r, g, b, a] = NAMED[tok]; return { r, g, b, a }; }
    let m = tok.match(/^#([0-9a-f]{3,8})$/);
    if (m) { let h = m[1]; if (h.length === 3 || h.length === 4) h = h.split("").map(c => c + c).join(""); if (h.length !== 6 && h.length !== 8) return null;
      return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1 }; }
    m = tok.match(/^rgba?\(([^)]+)\)$/);
    if (m) { const a = m[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat); if (a.length < 3 || a.some(isNaN)) return null; return { r: a[0], g: a[1], b: a[2], a: a.length > 3 ? a[3] : 1 }; }
    return null;
  }
  function hsl({ r, g, b }) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0;
    if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return { h, s, l }; }
  const out = (h, s, l, a) => `hsla(${Math.round(h)},${Math.round(s * 100)}%,${Math.round(l * 100)}%,${+a.toFixed(3)})`;
  const withA = (hex, a) => { if (a >= 1) return hex; const c = parse(hex); return `rgba(${c.r},${c.g},${c.b},${+a.toFixed(3)})`; };
  // role: bg 바탕 · fg 글자 · bd 테두리 · sh 그림자
  function mapColor(tok, role) {
    const c = parse(tok); if (!c) return tok; if (c.a === 0) return tok;
    // (12/06 사용자 '이거 주황을 라이트모드에선 파랑으로') 금색·주황(색상 18~58°) 글자·테두리·그라데이션(팁 띠 빛 등)은 파랑으로 — 단색 바탕(배지·범례 칸)은 그대로
    const grad = role === "bgg"; if (grad) role = "bg";
    const x = hsl(c), a = c.a, gold = x.h >= 18 && x.h <= 58 && (role !== "bg" || grad), h = (x.h > 195 && x.h < 240) || gold ? P.hue : x.h, vivid = (Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b)) / 255 > 0.1;   // 채도 대신 색 차이(흰색에 가까운 회색이 색으로 잘못 잡히지 않게)
    if (role === "sh") return vivid ? out(h, x.s, 0.6, a * 0.35) : `rgba(27,34,48,${+Math.min(a, 0.12).toFixed(3)})`;
    if (!vivid) {
      if (role === "bg") { if (x.l > 0.9 && a < 0.3) return `rgba(27,34,48,${+a.toFixed(3)})`;   // 어두운 바탕 위 옅은 흰 막 → 옅은 회색 막
        if (x.l < 0.11) return withA(P.bg, a); if (x.l < 0.19) return withA(P.card, a); if (x.l < 0.3) return withA(P.card2, a); if (x.l < 0.55) return withA(P.line, a); return withA(P.card2, a); }
      if (role === "fg") { if (x.l > 0.78) return withA(P.ink, a); if (x.l > 0.33) return withA(P.mut, a); return withA(P.ink, a); }
      return withA(x.l < 0.5 ? P.line : P.line2, a);
    }
    if (role === "bg") return x.l < 0.35 ? out(h, Math.min(0.75, x.s + 0.2), 0.94, Math.max(a, 0.9)) : out(h, Math.min(1, x.s), Math.max(0.6, Math.min(0.7, x.l)), a);
    if (role === "fg") return x.l < 0.2 ? withA(P.ink, a) : out(h, Math.min(0.85, x.s), 0.4, a);
    return out(h, Math.min(0.8, x.s), 0.62, a);
  }
  const TOK = /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|\b(?:white|black)\b/g;
  const mapValue = (v, role) => v.replace(TOK, (t) => mapColor(t, role === "bg" && /gradient\(/.test(v) ? "bgg" : role));
  function roleOf(prop, val) {
    if (prop.startsWith("--")) {
      const n = prop.toLowerCase();
      if (/on-?accent/.test(n)) return "onAccent"; if (/accent/.test(n)) return "accent";
      if (/bg|card|panel|surface|back|fill/.test(n)) return "bg"; if (/line|border|bd|sep|rule/.test(n)) return "bd";
      if (/fg|text|ink|mut|label|title/.test(n)) return "fg";
      const c = parse((val.match(TOK) || [""])[0]); if (!c) return null; return hsl(c).l < 0.35 ? "bg" : "fg";
    }
    if (/^(background|background-color|background-image)$/.test(prop)) return "bg";
    if (/^(color|fill|stroke|caret-color|-webkit-text-fill-color|text-decoration-color|accent-color)$/.test(prop)) return "fg";
    if (/^(border|border-(top|right|bottom|left|block|inline)(-(start|end))?|outline|column-rule)(-color)?$/.test(prop) || prop === "border-color") return "bd";
    if (/^(box|text)-shadow$/.test(prop)) return "sh";
    return null;
  }
  function mapDecl(prop, val) {
    if (!TOK.test(val)) { TOK.lastIndex = 0; return null; } TOK.lastIndex = 0;
    const r = roleOf(prop, val); if (!r) return null;
    if (r === "accent") return val.replace(TOK, (t) => { const c = parse(t); return c ? withA(P.accent, c.a) : t; });
    if (r === "onAccent") return val.replace(TOK, (t) => { const c = parse(t); return c ? withA(P.onAccent, c.a) : t; });
    return mapValue(val, r);
  }

  // ── 덮개 규칙 만들기 ──
  const PFX = 'html[data-theme="light"]';
  function splitSel(s) { const outA = []; let d = 0, cur = ""; for (const ch of s) { if (ch === "(" || ch === "[") d++; else if (ch === ")" || ch === "]") d--; if (ch === "," && !d) { outA.push(cur); cur = ""; } else cur += ch; } outA.push(cur); return outA.map(x => x.trim()).filter(Boolean); }
  function prefix(sel) {
    return splitSel(sel).map((s) => {
      if (/^:root\b/.test(s)) return PFX + s.slice(5);
      if (/^html(?![\w-])/.test(s)) return PFX + s.slice(4);
      return PFX + " " + s;
    }).join(",");
  }
  function ruleCss(rule) {
    if (rule.type === 1) {   // 일반 규칙
      if (/#tuneFs|\.tuneWrap|#brSplash|#brLoad/.test(rule.selectorText)) return "";
      if (/\[data-theme=/.test(rule.selectorText)) return "";   // 이미 라이트 전용으로 적은 규칙은 그대로(다시 옮기면 흰색이 회색으로 바뀌던 것 — 12/06)
      const st = rule.style, decls = [];
      let changed = false;
      const push = (p, v, imp) => { const m = mapDecl(p, v); if (m != null && m !== v) { decls.push(`${p}:${m}${imp}`); changed = true; } else decls.push(`${p}:${v}${imp}`); };
      for (let i = 0; i < st.length; i++) {
        // 색 칸은 바꿀 게 없어도(var(--…)·inherit 등) 덮개 층에 그대로 다시 적음 — 덮개끼리 원래 우선순위를 지키게(12/06 '보통' 버튼·글자가 사라진 원인)
        const p = st[i], v = st.getPropertyValue(p); if (p.startsWith("--")) { const m = mapDecl(p, v); if (m != null && m !== v) { decls.push(`${p}:${m}${st.getPropertyPriority(p) ? " !important" : ""}`); changed = true; } continue; }
        if (v && roleOf(p, v) && !/-(width|style|radius)$/.test(p)) push(p, v, st.getPropertyPriority(p) ? " !important" : "");
      }
      // background: var(--x) 같은 줄임 표기는 낱개 칸이 비어 보임 → 줄임 표기 그대로 다시 적음
      for (const p of ["background", "border", "border-top", "border-right", "border-bottom", "border-left", "border-color", "outline"]) { const v = st.getPropertyValue(p); if (v && /var\(/.test(v)) push(p, v, st.getPropertyPriority(p) ? " !important" : ""); }
      if (!changed && !decls.length) return "";
      return decls.length ? `${prefix(rule.selectorText)}{${decls.join(";")}}` : "";
    }
    if (rule.type === 4 || rule.type === 12) {   // @media · @supports
      const inner = Array.from(rule.cssRules || []).map(ruleCss).join("");
      return inner ? `@${rule.type === 4 ? "media" : "supports"} ${rule.conditionText || (rule.media && rule.media.mediaText) || ""}{${inner}}` : "";
    }
    return "";
  }
  function buildCss(sheets) {
    let css = `${PFX}{color-scheme:light}${PFX},${PFX} body{background-color:${P.bg}}${PFX} canvas:not(#tuneFs canvas):not(.tuneWrap canvas):not([data-lt]){background-color:#161a20!important}${PFX} .tuneWrap canvas{background-color:#c9cdd3!important}${PFX} .tuneMid{color:rgba(28,32,39,.75);background:rgba(47,111,224,.16)}`;   // 카드 안 음정 그래프 = 전체화면 ☀와 같은 연회색(12/06)   // 그래프·파형 캔버스는 어두운 판 그대로(밝은 그래프는 시안 단계)
    for (const sh of sheets) { let rules; try { rules = sh.cssRules; } catch { continue; } for (const r of Array.from(rules || [])) css += ruleCss(r); }
    return css;
  }

  // ── 글 안에 직접 적힌 색 ──
  const done = typeof WeakMap !== "undefined" ? new WeakMap() : null;
  const STYLE_PROPS = ["color", "background-color", "background-image", "border-color", "border-top-color", "border-right-color", "border-bottom-color", "border-left-color", "outline-color", "box-shadow", "fill", "stroke"];
  function fixInline(el) {
    if (!el || el.nodeType !== 1 || !el.getAttribute || !el.getAttribute("style")) return;
    if (el.tagName === "CANVAS" || (el.closest && el.closest(KEEP))) return;
    const s = el.getAttribute("style"); if (done && done.get(el) === s) return;
    for (const p of STYLE_PROPS) { const v = el.style.getPropertyValue(p); if (!v) continue; const m = mapDecl(p, v); if (m != null && m !== v) el.style.setProperty(p, m, el.style.getPropertyPriority(p)); }
    if (done) done.set(el, el.getAttribute("style"));
  }
  function fixTree(n) { if (!n || n.nodeType !== 1) return; fixInline(n); if (n.querySelectorAll) n.querySelectorAll("[style]").forEach(fixInline); }

  // ── 켜기 ──
  const own = new Set();
  function snapshot() { if (typeof document === "undefined") return; document.querySelectorAll("style, link[rel=stylesheet]").forEach(n => own.add(n)); }
  function apply() {
    if (typeof document === "undefined" || !isLight()) return false;
    const sheets = Array.from(document.styleSheets).filter(sh => { const n = sh.ownerNode; return n && (own.has(n) || (n.parentNode && n.parentNode !== document.head)); });
    const st = document.createElement("style"); st.id = "themeLight"; st.textContent = buildCss(sheets); document.head.appendChild(st);
    const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.setAttribute("content", P.bg);
    fixTree(document.body);
    if (typeof MutationObserver !== "undefined") new MutationObserver((ms) => { for (const m of ms) { if (m.type === "attributes") fixInline(m.target); else m.addedNodes.forEach(fixTree); } })
      .observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["style"] });
    return true;
  }
  // (12/06 사용자 '라이트 모드 고르면 보정 화면도 자동으로 밝게') 보정 화면(tune.js)의 ☀/🌙 기억 칸을 같이 맞춤 — tune.js는 그대로, 뒤에 ☀/🌙로 따로 바꾸는 것도 그대로
  const TUNE_KEY = "tune_theme";
  const tuneSync = (m) => { try { localStorage.setItem(TUNE_KEY, m === "light" ? "light" : "dark"); } catch {} };
  function set(m) { ls.set(m === "light" ? "light" : "dark"); tuneSync(m); try { root.location.reload(); } catch {} }
  const LABELS = [["light", "라이트 모드"], ["dark", "다크 모드"]];   // (12/06 사용자: 이름은 '화면 모드' · 라이트 모드 · 다크 모드)
  function picker() { const m = mode(); return `<span class="themePick" role="group" aria-label="화면 모드">${LABELS.map(([v, n]) => `<button type="button" data-theme-set="${v}" aria-pressed="${v === m}" class="${v === m ? "on" : ""}">${n}</button>`).join("")}</span>`; }
  const PICK_CSS = `.themePick{display:inline-flex;border:1.5px solid #465062;border-radius:999px;overflow:hidden;vertical-align:middle}.themePick button{border:0;border-radius:0;background:transparent;color:inherit;padding:8px 12px;min-height:40px;font-size:14px;margin:0}.themePick button.on{background:#9cc3ff;color:#10141a;font-weight:700}`;

  const api = { mode, isLight, set, tuneSync, picker, apply, mapColor, mapDecl, buildCss, prefix, P, KEY };
  root.Theme = api;
  if (typeof document !== "undefined" && document.documentElement) {
    document.documentElement.setAttribute("data-theme", isLight() ? "light" : "dark");
    try { if (isLight() && localStorage.getItem(TUNE_KEY) == null) tuneSync("light"); } catch {}   // 먼저 라이트 모드를 골라 둔 폰
    if (isLight()) { const pre = document.createElement("style"); pre.textContent = `${PFX},${PFX} body{background:${P.bg}!important}`; document.head && document.head.appendChild(pre); }
    const ps = document.createElement("style"); ps.textContent = PICK_CSS; document.head && document.head.appendChild(ps);
    snapshot();
    document.addEventListener("DOMContentLoaded", () => apply());
    document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-theme-set]"); if (b) set(b.dataset.themeSet); });
  }
  if (typeof module !== "undefined") module.exports = api;   // eslint-disable-line no-undef
})(typeof window !== "undefined" ? window : globalThis);
