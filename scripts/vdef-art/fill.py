"""가려진 부분 질감 합성(멀티스케일 패치 검색 + 평균 투표, GPU). 지속음 수호전 배경·용 레이어 제작용."""
import numpy as np, cv2, torch
import torch.nn.functional as F
D = "cuda" if torch.cuda.is_available() else "cpu"

def _nn(T, S, ch):
    out = []
    s2 = (S * S).sum(1)
    for i in range(0, len(T), ch):
        t = T[i:i + ch]; d = s2[None] - 2 * (t @ S.T); out.append(d.argmin(1))
    return torch.cat(out)

def fill(img, hole, ban=None, levels=(8, 4, 2, 1), P=7, ywt=2.0, xwt=0.0, iters=(14, 8, 5, 2), max_src=200000, seed=0):
    """img uint8 BGR, hole bool(채울 곳), ban bool(본보기로 쓰지 않을 곳)"""
    torch.manual_seed(seed)
    H0, W0 = hole.shape; cur = None
    bad0 = hole | (ban if ban is not None else np.zeros_like(hole))
    for lv, it in zip(levels, iters):
        h, w = max(P + 2, H0 // lv), max(P + 2, W0 // lv)
        im = cv2.resize(img, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
        ho = cv2.resize(hole.astype(np.float32), (w, h), interpolation=cv2.INTER_AREA) > .02
        bd = cv2.resize(bad0.astype(np.float32), (w, h), interpolation=cv2.INTER_AREA) > .02
        if cur is None:
            cur = cv2.inpaint((im * 255).astype(np.uint8), ho.astype(np.uint8), 5, cv2.INPAINT_TELEA).astype(np.float32) / 255
        else:
            cur = cv2.resize(cur, (w, h), interpolation=cv2.INTER_CUBIC)
        cur = np.where(ho[..., None], cur, im)
        X = torch.tensor(cur, device=D).permute(2, 0, 1)[None]; I = torch.tensor(im, device=D).permute(2, 0, 1)[None]
        Hm = torch.tensor(ho, device=D)[None, None].float(); Bm = torch.tensor(bd, device=D)[None, None].float()
        anyh = F.max_pool2d(Hm, P, 1)[0, 0].flatten() > 0; anyb = F.max_pool2d(Bm, P, 1)[0, 0].flatten() > 0
        nh, nw = h - P + 1, w - P + 1
        yy, xx = torch.meshgrid(torch.arange(nh, device=D).float() / nh, torch.arange(nw, device=D).float() / nw, indexing="ij")
        pos = torch.stack([yy.flatten() * ywt * P, xx.flatten() * xwt * P], 1)
        src = (~anyb).nonzero()[:, 0]
        if len(src) > max_src: src = src[torch.randperm(len(src), device=D)[:max_src]]
        tgt = anyh.nonzero()[:, 0]
        U = F.unfold(I, P)[0].T; S = torch.cat([U[src], pos[src]], 1).half() if D == "cuda" else torch.cat([U[src], pos[src]], 1)
        Scol = U[src]
        for k in range(it):
            T = torch.cat([F.unfold(X, P)[0].T[tgt], pos[tgt]], 1).to(S.dtype)
            idx = _nn(T.float(), S.float(), 1500)
            acc = torch.zeros(3 * P * P, nh * nw, device=D); cnt = torch.zeros(1, nh * nw, device=D)
            acc[:, tgt] = Scol[idx].T; cnt[:, tgt] = 1
            num = F.fold(acc[None], (h, w), P); den = F.fold(cnt.expand(P * P, -1)[None], (h, w), P)
            N = torch.where(den > 0, num / den.clamp(min=1), X)
            X = torch.where(Hm > 0, N, I)
            del T, acc, num
        cur = X[0].permute(1, 2, 0).cpu().numpy()
        del X, I, U, S, Scol; torch.cuda.empty_cache()
    return (np.clip(cur, 0, 1) * 255).astype(np.uint8)
