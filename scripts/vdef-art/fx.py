"""요괴 5종 · 불꽃용(발사체) · 폭발/연기 프레임 · 여의주 무늬"""
import sys, numpy as np, cv2
from dragon import rd, sm, cut, rgba, soft
src, out = sys.argv[1:3]
rng = np.random.default_rng(3)
def save(n, im, q=82): cv2.imencode(".webp", im, [cv2.IMWRITE_WEBP_QUALITY, q])[1].tofile(f"{out}/{n}.webp")
# ── 요괴: 단색 바탕 패널에서 '바탕과의 차이'로 따냄. 몸통(바탕보다 어두움)은 안쪽을 채움
def mon(f, box, ell, s=3, glow=26):
    A = rd(f); x0, y0, x1, y1 = box; C = A[y0:y1, x0:x1].astype(np.float32); H, W = C.shape[:2]
    edge = np.concatenate([C[:3].reshape(-1, 3), C[-3:].reshape(-1, 3), C[:, :3].reshape(-1, 3), C[:, -3:].reshape(-1, 3)]); bg = np.median(edge, 0)
    d = C - bg; a = sm(np.abs(d).max(2), 15, 62)
    yy, xx = np.mgrid[0:H, 0:W]; m = np.zeros((H, W), np.uint8)
    for (cx, cy, rx, ry) in ell: m |= (((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 < 1).astype(np.uint8)
    a = np.maximum(a, cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.2))
    cl = cv2.morphologyEx((a > .5).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5))).astype(np.float32); a = np.maximum(a, cv2.GaussianBlur(cl, (0, 0), 1) * .85)
    fr = (np.abs((xx - W / 2) / (W / 2)) ** 3.2 + np.abs((yy - H / 2) / (H / 2)) ** 3.2); a *= 1 - sm(fr, .62, .98)   # 네모 테두리가 안 보이게 둥글게 사라짐
    fg = np.where(a[..., None] > .05, (C - bg * (1 - a[..., None])) / np.maximum(a[..., None], .05), C); fg = np.clip(fg, 0, 255)
    b = cv2.resize(fg, None, fx=s, fy=s, interpolation=cv2.INTER_CUBIC); b = np.clip(b * 1.5 - cv2.GaussianBlur(b, (0, 0), 2.2) * .5, 0, 255)
    return np.dstack([b, np.clip(cv2.resize(a, None, fx=s, fy=s, interpolation=cv2.INTER_CUBIC), 0, 1) * 255]).astype(np.uint8)
M = {
 "wisp": mon("02_touch_launch_and_decay.png", (1020, 664, 1106, 736), [(47, 36, 20, 19)]),
 "swift": mon("03_chain_destruction_final.png", (1066, 621, 1160, 686), [(40, 41, 20, 19)]),
 "armored": mon("03_chain_destruction_final.png", (1062, 689, 1172, 763), [(53, 44, 20, 22)]),
 "giant": mon("03_chain_destruction_final.png", (1051, 766, 1214, 914), [(73, 76, 46, 46), (25, 50, 12, 20)]),
}
# ── 보스 암흑룡: 용 머리를 뒤집어 어둠 색으로, 목은 연기처럼 사라지게
A, a, cl, _ = cut("a"); im = rgba(A, soft(a * (1 - cl)))[0:700, 420:1380][:, ::-1].copy(); H, W = im.shape[:2]
b = im[..., :3].astype(np.float32) / 255; L = (b * [.114, .587, .299]).sum(2); hsv = cv2.cvtColor(b, cv2.COLOR_BGR2HSV)
R = [(0, (20, 4, 8)), (.35, (52, 14, 24)), (.62, (112, 30, 58)), (.85, (214, 70, 140)), (1, (255, 170, 236))]
o = np.stack([np.interp(L, [p[0] for p in R], [p[1][c] for p in R]) for c in range(3)], 2)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); n = np.zeros((H, W), np.float32)
for k in range(5): g = rng.random((4 * 2 ** k + 2, 5 * 2 ** k + 2)).astype(np.float32); n += .5 ** k * cv2.resize(g, (W, H), interpolation=cv2.INTER_CUBIC)
n = (n - n.min()) / (n.max() - n.min()); al = im[..., 3] / 255. * (1 - sm(xx + (n - .5) * 330, 590, 840)) * (1 - sm(yy + (n - .5) * 160, 560, 690)) * sm(yy + (n - .5) * 120, 8, 120)
ex, ey = W - 1 - (985 - 420), 345   # 눈
gl = np.exp(-(((xx - ex) / 34) ** 2 + ((yy - ey) / 20) ** 2)); o = o + gl[..., None] * np.array([210, 60, 255.]) + np.exp(-(((xx - ex) / 15) ** 2 + ((yy - ey) / 8) ** 2))[..., None] * 160
M["boss"] = np.dstack([np.clip(o, 0, 255), al * 255]).astype(np.uint8)
for k, v in M.items(): save("e_" + k, v); print(k, v.shape)
# ── 불꽃용: 밤하늘 바탕을 빼고 빛만 남김(더하기 합성용, 검은 바탕)
F = rd("03_chain_destruction_final.png")[200:372, 440:962].astype(np.float32); lum = F[..., 2] * .55 + F[..., 1] * .45
k = sm(lum, 92, 200) * sm(F[..., 2] - F[..., 0] * .35, 40, 130); h, w = k.shape; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
k *= sm(xx, 0, 130) * (1 - sm(xx, 500, 521)) * sm(yy, 0, 10) * (1 - sm(yy, 150 + 8, 171)); k[:62, :155] *= sm(np.hypot(xx - 70, (yy - 10) * 1.4), 90, 125)[:62, :155]
jaw = sm(xx, 408, 420) * (1 - sm(xx, 452, 466)); k *= (1 - sm(yy, 126, 146)) * (1 - jaw) + (1 - sm(yy, 148, 160)) * jaw; k *= 1 - sm(xx, 455, 480) * sm(yy, 118, 130); k = cv2.GaussianBlur(k, (0, 0), .8)
D = np.clip(cv2.resize(F * k[..., None], None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC), 0, 255); D = np.clip(D * 1.35 - cv2.GaussianBlur(D, (0, 0), 2) * .35, 0, 255)
save("bolt", D.astype(np.uint8))
# ── 폭발 25장면(5×5, 밝기만 — 색은 앱에서 입힘) / 연기 4종
N, S, G = 25, 176, 5; sh = np.zeros((G * S, G * S), np.float32); y, x = (np.mgrid[0:S, 0:S] + .5) / S * 2 - 1; r = np.hypot(x, y); th = np.arctan2(y, x)
oct = [cv2.resize(rng.random((c, c)).astype(np.float32), (S * 2, S * 2), interpolation=cv2.INTER_CUBIC) for c in (6, 12, 24, 48)]; nz = sum(o * .55 ** i for i, o in enumerate(oct)); nz = (nz - nz.mean()) / nz.std()
sp = cv2.resize(rng.random((1, 46)).astype(np.float32), (720, 1), interpolation=cv2.INTER_CUBIC)[0]; spk = sp[((th + np.pi) / (2 * np.pi) * 719).astype(int)]
for i in range(N):
    t = i / (N - 1); e = 1 - (1 - t) ** 3; R0 = .16 + .74 * e
    q = 1 / (1 + e * 1.5); u = ((x * q + 1) * S).clip(0, 2 * S - 1).astype(np.float32); v = ((y * q + 1 - t * .12) * S).clip(0, 2 * S - 1).astype(np.float32); nn = cv2.remap(nz, u, v, cv2.INTER_LINEAR)
    d = r / R0 + nn * .17 * (.4 + t); ball = (1 - sm(d, .55, 1.0)) * (1 - sm(t * 1.25 + nn * .22 + (1 - np.clip(d, 0, 1)) * .35, .55, 1.1)); core = np.exp(-(r / (.34 * (1 - t) + .02)) ** 2) * (1 - t) ** 1.2
    ray = np.clip(spk - .52, 0, 1) * 3 * np.exp(-((r - R0 * .9) / (.3 * (1 - t) + .05)) ** 2) * (1 - t) ** 1.3
    f = np.clip(ball * (.2 + .95 * np.clip(nn * .48 + .5, 0, 1)) * (1 - t * .55) + core * 1.1 + ray, 0, 1) * (1 - sm(r, .88, 1))
    sh[i // G * S:i // G * S + S, i % G * S:i % G * S + S] = f
save("boom", np.dstack([sh * 255] * 3).astype(np.uint8), 72)
S = 192; sm4 = np.zeros((S, S * 4, 4), np.uint8); y, x = (np.mgrid[0:S, 0:S] + .5) / S * 2 - 1; r = np.hypot(x, y)
for i in range(4):
    nn = sum(cv2.resize(rng.random((c, c)).astype(np.float32), (S, S), interpolation=cv2.INTER_CUBIC) * .55 ** j for j, c in enumerate((4, 8, 16, 32))); nn = (nn - nn.mean()) / nn.std()
    f = (1 - sm(r + nn * .16, .25, .88)) * (1 - sm(r, .8, 1)); sd = np.clip(.62 + nn * .16 - (x + y) * .22, .2, 1); sm4[:, i * S:i * S + S] = np.dstack([sd * 255] * 3 + [f * 235]).astype(np.uint8)
save("smoke", sm4, 72)
# ── 여의주 무늬(구슬 안 흐르는 구름): 소용돌이 노이즈 2겹, 좌우로 이어짐
S = 512; y, x = np.mgrid[0:S, 0:S].astype(np.float32)
def tile(c): g = rng.random((c, c)).astype(np.float32); g = np.pad(g, 2, mode="wrap"); return cv2.resize(g, None, fx=S / c, fy=S / c, interpolation=cv2.INTER_CUBIC)[int(2 * S / c):int(2 * S / c) + S, int(2 * S / c):int(2 * S / c) + S]
def fbm(c, o=5): return sum(tile(c * 2 ** i) * .52 ** i for i in range(o))
w1, w2 = fbm(3), fbm(3); lay = []
for k in range(2):
    f = cv2.remap(fbm(3 + k), (x + (w1 - w1.mean()) * 210) % S, (y + (w2 - w2.mean()) * 210) % S, cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP); f = (f - f.mean()) / f.std()
    v = sm(f, .25, 1.1) * .85 + .9 * np.exp(-((f - .28) / .1) ** 2); lay.append(np.clip(v, 0, 1))
save("orb", np.dstack([lay[0] * 255, lay[1] * 255, lay[0] * 0]).astype(np.uint8), 80)
# 확인용
def on(o, w, bg=(120, 60, 60)): al = o[..., 3:] / 255.; r = (o[..., :3] * al + np.array(bg) * (1 - al)).astype(np.uint8); return cv2.resize(r, (w, int(r.shape[0] * w / r.shape[1])), interpolation=cv2.INTER_AREA)
W = 1500; C = np.full((1250, W, 3), (120, 60, 60), np.uint8); X = 0
for n in ("wisp", "swift", "armored", "giant"): q = on(M[n], 330); C[:q.shape[0], X:X + 330] = q; X += 370
q = on(M["boss"], 620); C[330:330 + q.shape[0], :620] = q; q = cv2.resize(D.astype(np.uint8), (860, 283)); C[330:613, 630:1490] = np.clip(C[330:613, 630:1490].astype(int) + q, 0, 255)
q = cv2.resize(np.dstack([sh * 255] * 3).astype(np.uint8), (430, 430)); C[800:1230, 0:430] = q; q = on(sm4, 500); C[800:800 + q.shape[0], 440:940] = q; q = cv2.resize(np.dstack([lay[0] * 255, lay[1] * 255, lay[0] * 0]).astype(np.uint8), (400, 400)); C[800:1200, 1000:1400] = q
cv2.imencode(".png", C)[1].tofile(f"{out}/fx_dbg.png")
