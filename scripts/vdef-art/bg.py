"""배경판: 하늘(새로 그림) + 산·성·마을(시안에서 HUD·용·요괴를 지우고 복원) + 성벽(깨끗한 조각을 이어 붙임) + 달"""
import sys, numpy as np, cv2
from fill import fill
src, out = sys.argv[1:3]
rd = lambda n: cv2.imdecode(np.fromfile(f"{src}/art/{n}", np.uint8), 1)
A, B = rd("01_initial_concept.png")[:620], rd("02_touch_launch_and_decay.png")
H, W = A.shape[:2]; rng = np.random.default_rng(7)
def noise(h, w, cells, stretch=1.0, oct=5):
    o = np.zeros((h, w), np.float32); a = 1
    for k in range(oct):
        c = cells * 2 ** k; g = rng.random((max(2, int(c * h / w * stretch)) + 2, c + 2)).astype(np.float32)
        o += a * cv2.resize(g, (w, h), interpolation=cv2.INTER_CUBIC); a *= .52
    return (o - o.min()) / (o.max() - o.min())
sm = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
# 1) 하늘
ys = np.array([0, 90, 170, 250, 320, 390, 620.]); col = np.array([[70, 34, 24], [104, 52, 42], [132, 74, 66], [168, 98, 106], [190, 112, 142], [196, 124, 166], [150, 90, 120.]])
g = np.stack([np.interp(np.arange(H), ys, col[:, c]) for c in range(3)], 1)[:, None].repeat(W, 1).astype(np.float32)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
warp = noise(H, W, 5, 1.6) * 90; n = cv2.remap(noise(H, W, 5, 3.2, 6), xx + warp, np.clip(yy + warp * .35, 0, H - 1), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
n = cv2.GaussianBlur(n, (0, 0), 3.2); cl = sm(n, .5, .8) * (1 - sm(yy, 250, 380)); lit = np.clip((n - np.vstack([n[:7], n[:-7]])) * 9 + .35, 0, 1)
g = g * (1 - cl[..., None] * .75) + (np.array([150, 78, 96.]) * (1 - lit[..., None]) + np.array([236, 160, 196.]) * lit[..., None]) * cl[..., None] * .75
for _ in range(170):
    x, y = rng.integers(0, W), int(rng.random() ** 1.6 * 250); v = rng.random(); g[y:y + 1 + (v > .9), x:x + 1 + (v > .9)] += 60 + 130 * v * (1 - cl[y, x])
# 2) 산·마을: 용에 가린 왼쪽은 오른쪽 풍경을 뒤집어 씀
L = 700; M = A.copy(); M[:, :L] = A[:, L:2 * L][:, ::-1]; h = np.zeros((H, W), bool)
def R(x0, y0, x1, y1):
    h[y0:y1, x0:x1] = 1
    a, b = max(0, 2 * L - x1), min(L, 2 * L - x0)
    if a < b: h[y0:y1, a:b] = 1
R(956, 376, 1042, 462); R(1058, 326, 1216, 446); R(1208, 340, 1354, 446); R(1354, 215, W, 450); R(1432, 8, W, 60); R(1375, 10, 1475, 112); R(700, 10, 760, 320)
sky = np.zeros((H, W), np.float32)   # 하늘 자리(그대로 새 하늘로)
P = [(0, 0), (W, 0), (W, 66), (1600, 100), (1520, 168), (1440, 150), (1395, 120), (1355, 108), (1340, 98), (1295, 100), (1240, 160), (1190, 235), (1150, 262), (1060, 285), (930, 300), (860, 320), (800, 322), (700, 316), (560, 320), (470, 300), (340, 285), (250, 262), (200, 230), (140, 150), (60, 100), (0, 110)]
cv2.fillPoly(sky, [np.array(P, np.int32)], 1); sky = cv2.GaussianBlur(sky, (0, 0), 9); sky[:24] = 1
h &= sky < .97
ban = sky > .5; ban[195:375, 1235:1325] = 1; ban[195:375, 2 * L - 1325:2 * L - 1235] = 1; ban[0:16] = 1; ban[290:450, 790:880] = 1; ban[290:450, 520:610] = 1
M = fill(M, h, ban=ban, ywt=2.2, xwt=.9)
# 하늘과 산 경계: 밝기로 하늘만 골라 바꿈(산 윤곽은 그대로)
m = sky[..., None]; im = M * (1 - m) + g * m
# 3) 달
mo = cv2.resize(B[28:108, 1158:1238], None, fx=1.5, fy=1.5, interpolation=cv2.INTER_LANCZOS4).astype(np.float32); k = mo.shape[0]; c = (k - 1) / 2
r = np.hypot(*(np.mgrid[0:k, 0:k] - c)); a = (1 - sm(r, 49, 51))[..., None]; X, Y = 1405, 78; xo, yo = int(X - c), int(Y - c)
im += (np.exp(-np.hypot(xx - X, yy - Y) / 75)[..., None] * np.array([150, 95, 120.]))
im[yo:yo + k, xo:xo + k] = im[yo:yo + k, xo:xo + k] * (1 - a) + np.clip(mo * 1.08, 0, 255) * a
# 4) 물안개(성벽 뒤)
f = np.exp(-((yy - 425) / 62) ** 2) * (.35 + .65 * noise(H, W, 6, 2)); im = im * (1 - .5 * f[..., None]) + np.array([214, 136, 178.]) * .5 * f[..., None]
f = np.exp(-((yy - 395) / 45) ** 2) * sm(xx, 1200, 1420) * (.5 + .5 * noise(H, W, 7, 2)); im = im * (1 - .8 * f[..., None]) + np.array([196, 118, 158.]) * .8 * f[..., None]
# 5) 성벽
w0 = cv2.resize(B[388:449, 598:768], None, fx=1.12, fy=1.12, interpolation=cv2.INTER_LANCZOS4); t = np.hstack([w0, w0[:, ::-1]]); top = 428
tile = np.hstack([t] * (W // t.shape[1] + 1))[:, :W].astype(np.float32); th = tile.shape[0]; ck = int(22 * 1.12)
lum = tile[..., 0] - tile[..., 2] * .0   # 성가퀴 사이(뒤 풍경)는 비움: 밝은 보랏빛 = 풍경
al = np.ones((th, W), np.float32); al[:ck] = 1 - sm(tile[:ck].max(2), 118, 150); q = (al[:ck] > .4).astype(np.uint8); nl, lb, st, _ = cv2.connectedComponentsWithStats(q); q = np.isin(lb, [i for i in range(1, nl) if st[i, 2] >= 19 and st[i, 3] >= 9]).astype(np.float32); al[:ck] = cv2.morphologyEx(cv2.morphologyEx(q, cv2.MORPH_CLOSE, np.ones((5, 5))), cv2.MORPH_OPEN, np.ones((1, 17))); al = cv2.GaussianBlur(al, (0, 0), .7)
im[top:top + th] = im[top:top + th] * (1 - al[..., None]) + tile * al[..., None]
br = tile[ck + 4:th - 2]; y = top + th - 2; i = 0
while y < H:
    b = np.roll(br, 37 * (i + 1), 1)[: min(len(br), H - y)]; im[y:y + len(b)] = b; y += len(b); i += 1
dk = 1 - .62 * sm(yy, top + 30, H)[..., None]; low = (yy > top + ck)[..., None]; im = np.where(low, im * dk, im)
im = np.clip(im, 0, 255).astype(np.uint8)
big = cv2.resize(im, None, fx=1.5, fy=1.5, interpolation=cv2.INTER_LANCZOS4); big = cv2.addWeighted(big, 1.35, cv2.GaussianBlur(big, (0, 0), 1.6), -.35, 0)
cv2.imencode(".webp", big, [cv2.IMWRITE_WEBP_QUALITY, 82])[1].tofile(f"{out}/bg.webp"); cv2.imencode(".png", im)[1].tofile(f"{out}/bg_dbg.png")
