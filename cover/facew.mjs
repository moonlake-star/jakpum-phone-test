// (12/29 사용자 '뷰티 미리보기 프레임이 끊기는 거 해결') 미리보기 얼굴 찾기를 화면 그리기와 따로 도는 일꾼에서.
// 한 번 찾는 데 30ms 넘게 걸려(폰은 더) 1초에 7번쯤 화면이 멈칫하던 것 → 화면은 기다리지 않고 직전 결과로 그리다가 새 결과가 오면 바꿔 씀.
// 찾는 방법(둘레만 크게 보기·전체·여백·6칸)은 beauty.mjs의 것을 그대로 씀.
// 일반 방식 일꾼이어야 함: MediaPipe가 모듈 방식 일꾼에선 부품(importScripts)을 못 불러옴("ModuleFactory not set") → 코드는 실행 중 import()로
let FL = null, B = null; const S = new Map();
self.onmessage = async ({ data: m }) => {
  if (m.t === "init") {
    try {
      B = await import("./beauty.mjs"); const V = await import(`${B.CDN}/vision_bundle.mjs`), fs = await V.FilesetResolver.forVisionTasks(`${B.CDN}/wasm`);
      const mk = async (d) => { const c = new OffscreenCanvas(1, 1), x = await V.FaceLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: B.MODEL, delegate: d }, runningMode: "VIDEO", numFaces: 3, minFaceDetectionConfidence: .4, minTrackingConfidence: .4, canvas: c }); x.cpu = d === "CPU"; x.cv = c; return x; };
      try { FL = await mk(m.gpu === false ? "CPU" : "GPU"); } catch { FL = await mk("CPU"); }
      self.postMessage({ t: "ready", cpu: FL.cpu });
    } catch (e) { self.postMessage({ t: "fail", e: String(e?.message || e).slice(0, 200) }); }
    return;
  }
  if (m.t === "find") {
    const t0 = performance.now(); let f = [], bad = "";
    try { let st = S.get(m.key); if (!st || m.cut) { st = B.wState(); S.set(m.key, st); if (S.size > 8) S.delete(S.keys().next().value); } f = B.wFind(FL, st, m.b); if (FL.bad) bad = "고장"; }
    catch (e) { bad = String(e?.message || e).slice(0, 200); } finally { try { m.b.close(); } catch { /* 이미 닫힘 */ } }
    const out = f.map((L) => { const a = new Float32Array(L.length * 2); L.forEach((q, i) => { a[i * 2] = q.x; a[i * 2 + 1] = q.y; }); return a; });
    self.postMessage({ t: "res", id: m.id, key: m.key, f: out, ms: performance.now() - t0, bad }, out.map((a) => a.buffer));
  }
};
