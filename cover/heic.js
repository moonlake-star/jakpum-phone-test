// 노래 영상 — HEIC 사진 풀기(따로 도는 작업자: 화면이 멈추지 않게). libheif(LGPL-3.0)는 vendor/에 고치지 않고 그대로 둠
import libheif from "./vendor/libheif-bundle.mjs";
onmessage = async ({ data: { buf, short, long } }) => {
  try {
    const lib = await (typeof libheif === "function" ? libheif() : libheif), u = new Uint8Array(buf), all = new lib.HeifDecoder().decode(u); if (!all?.length) throw new Error("heic");
    const im = all.find((x) => x.is_primary?.()) || all[0], w = im.get_width(), h = im.get_height(); if (w * h > 6e7) throw new Error("big");   // 방향은 libheif가 세워 줌. 6천만 화소 넘으면 폰 메모리가 모자라 탭이 꺼질 수 있음
    const s = new TextDecoder("latin1").decode(u), p3 = s.includes("colrnclx\0\x0c") || s.replace(/\0/g, "").includes("Display P3");   // 아이폰 사진은 색 범위가 넓음
    const d = new ImageData(w, h, { colorSpace: p3 ? "display-p3" : "srgb" }); await new Promise((ok, no) => im.display(d, (r) => r ? ok() : no(new Error("heic"))));
    const k = Math.min(1, short / Math.min(w, h), long / Math.max(w, h)), b = await createImageBitmap(d, { resizeWidth: Math.max(1, Math.round(w * k)), resizeHeight: Math.max(1, Math.round(h * k)), resizeQuality: "high" });
    postMessage({ b }, [b]);
  } catch (e) { postMessage({ err: String(e?.message || e) }); }
};
