"""(12/18 사용자 시안 '이렇게 다시 디자인') 밤 전장 한 장에서 용·이빨·요괴·배경·성벽을 따로 뗌. python night.py <시안.png> <출력폴더>
좌표는 시안(1670×941) 그대로. 용 레이어는 (0,90)에서 660×640으로 자른 것 — 여의주 중심 (517,607)·반지름 88"""
import sys, numpy as np, cv2
from fill import fill
from dragon import recolor
src, out = sys.argv[1:3]; I = cv2.imdecode(np.fromfile(src, np.uint8), 1); H, W = I.shape[:2]
sm = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
def poly(*ps):
    m = np.zeros((H, W), np.uint8)
    for p in ps: cv2.fillPoly(m, [np.int32(p)], 1)
    return m
def save(n, im, q=88): cv2.imencode(".webp", im, [cv2.IMWRITE_WEBP_QUALITY, q])[1].tofile(f"{out}/{n}.webp")
# ── 용: 손으로 그린 테두리 안에서 GrabCut
Z = lambda ps: [(x / 2, y / 2 + 90) for x, y in ps]   # 2배 확대 그림에서 짚은 점
body = poly(Z([(0,50),(40,170),(130,200),(190,180),(130,100),(140,10),(180,10),(250,140),(380,160),(370,120),(440,150),(520,250),(570,270),(540,160),(440,90),(330,80),(340,40),(520,40),(660,130),(700,240),(790,280),(800,240),(730,200),(840,210),(900,300),(890,370),(850,350),(850,380),(970,460),(945,390),(1010,430),(1080,530),(1070,610),(1180,625),(1265,670),(1260,790),(1170,900),(1100,850),(1050,890),(1010,830),(900,820),(890,880),(830,960),(860,1060),(900,1200),(840,1190),(780,1080),(820,1010),(700,950),(640,920),(560,890),(440,910),(380,890),(260,890),(100,880),(50,930),(0,990)]))
core = poly(Z([(0,200),(60,220),(180,240),(300,240),(400,320),(440,380),(560,370),(700,400),(840,430),(960,500),(1040,580),(1080,650),(1180,660),(1240,700),(1220,780),(1050,790),(850,750),(770,780),(690,760),(690,840),(600,840),(400,800),(300,780),(100,850),(0,930)]), Z([(400,70),(520,70),(630,140),(670,230),(770,300),(830,390),(720,360),(600,290),(570,190),(500,110)]), Z([(780,800),(850,790),(850,900),(820,900)]))
m = np.full((H, W), cv2.GC_BGD, np.uint8); m[cv2.dilate(body, np.ones((9, 9))) > 0] = cv2.GC_PR_BGD; m[body > 0] = cv2.GC_PR_FGD; m[core > 0] = cv2.GC_FGD
orb = np.hypot(xx - 517, yy - 607); panel = cv2.erode(((xx > 16) & (xx < 414) & (yy > 549) & (yy < 676)).astype(np.uint8), np.ones((1, 1))) > 0
hide = (orb < 108) & (yy > 530); If = I.astype(np.float32); m[((If[..., 0] > If[..., 2] + 34) & (((yy > 474) & (xx > 56) & (xx < 345)) | ((xx > 462) & (xx < 505) & (yy > 355) & (yy < 388))))] = cv2.GC_BGD; m[panel | hide] = cv2.GC_BGD
cv2.grabCut(I, m, None, np.zeros((1, 65)), np.zeros((1, 65)), 7, cv2.GC_INIT_WITH_MASK)
a = ((m == 1) | (m == 3)).astype(np.uint8); sky0 = m == cv2.GC_BGD; n, lb, st, _ = cv2.connectedComponentsWithStats(a); a = np.isin(lb, [i for i in range(1, n) if st[i, 4] > 150]).astype(np.uint8)
a = cv2.morphologyEx(a, cv2.MORPH_CLOSE, np.ones((3, 3))); n, lb, st, _ = cv2.connectedComponentsWithStats(1 - a); a[np.isin(lb, [i for i in range(1, n) if st[i, 4] < 60]) & ~sky0] = 1
A = I.copy(); near = a.astype(bool)
A = np.where((panel | hide)[..., None], cv2.inpaint(A, (panel | hide).astype(np.uint8), 5, cv2.INPAINT_TELEA), A)
tuft = poly([(326,530),(336,556),(344,576),(358,564),(378,594),(392,580),(410,618),(424,592),(436,560),(440,530),(400,520),(340,520)]) > 0; under = tuft & ((yy > 540) | (panel | hide)) & (a == 0); src = cv2.erode(a, np.ones((3, 3))) > 0; y0, y1, x0, x1 = 440, 630, 200, 460   # 판에 가렸던 아래턱 끝: 위쪽 갈기 결로 이어 깃털처럼
fz = fill(A[y0:y1, x0:x1], under[y0:y1, x0:x1], ban=~src[y0:y1, x0:x1] | (xx[y0:y1, x0:x1] > 372), levels=(2, 1), iters=(14, 8), ywt=.6, xwt=.6); A[y0:y1, x0:x1] = np.where(under[y0:y1, x0:x1, None], fz, A[y0:y1, x0:x1]); a[under] = 1
al = sm(cv2.GaussianBlur(a.astype(np.float32), (0, 0), 1.1), .3, .92)
al *= sm(yy, 92, 118); al *= 1 - sm(yy, 553, 585) * (xx < 250)   # 단추 밑 뿔 끝 · 판 밑 목
def edge(F, al, it=6):   # 테두리에 밴 하늘색을 안쪽 색으로 바꿈
    ok = (al > .97).astype(np.float32); C = F.astype(np.float32) * ok[..., None]; w = ok.copy()
    num, den = cv2.GaussianBlur(C, (0, 0), 1.6), cv2.GaussianBlur(w, (0, 0), 1.6); G = num / np.maximum(den, 1e-3)[..., None]; t = ((al <= .97) & (den > .02))[..., None]; return np.clip(np.where(t, G, F), 0, 255).astype(np.uint8)
D = np.dstack([edge(A, al), (al * 255).astype(np.uint8)])[90:730, 0:660]
# 이빨: 여의주 앞으로 나오는 윗니 둘
T = poly([(506,505),(535,508),(531,523),(523,535),(515,524)], [(578,505),(602,512),(594,525),(582,534),(574,526),(580,518)]); bright = sm(I[..., 1].astype(np.float32), 95, 150) * sm(I[..., 2].astype(np.float32), 170, 215)
ta = sm(cv2.GaussianBlur(T.astype(np.float32), (0, 0), 1.2), .3, .9) * bright; TT = np.dstack([I, (ta * 255).astype(np.uint8)])[90:730, 0:660]
for k in ("gold", "blue", "red"):
    for nm, im in (("", D), ("c", TT)): o = recolor(im, k).copy(); o[o[..., 3] == 0] = 0; save(f"{k}_n{nm}", o)
# ── 배경: 용·글자·단추·요괴를 지우고 왼쪽을 넓힘
B = I.astype(np.float32).copy(); C0 = I[:, 655:1000].astype(np.float32); o = np.argsort(C0.sum(2), 1)[:, 20:90]; ref = np.take_along_axis(C0, o[..., None], 1).mean(1)   # 구름·별이 없는 어두운 칸의 하늘색
ky = np.array([0, 60, 160, 260, 360, 440, 500, 560, 640, 740, 940]); ref = np.stack([np.interp(np.arange(H), ky, [np.median(ref[max(0, k - 14):k + 15, c]) for k in ky]) for c in range(3)], 1); ref = cv2.GaussianBlur(ref[None].astype(np.float32), (0, 0), 12)[0]
R = np.repeat(ref[:, None], W, 1).astype(np.float32); L = cv2.dilate(body, np.ones((45, 45))).astype(np.float32); L[(orb < 190)] = 1; L[(xx < 450) & (yy > 480)] = 1; L[(xx < 385) & (yy < 125)] = 1; L[(xx < 665) & (yy > 660)] = 1; L[(xx < 300)] = 1
L = np.maximum(cv2.GaussianBlur(L, (0, 0), 14), cv2.GaussianBlur(L, (0, 0), 46) * (xx < 900) * (yy > 170))[..., None]; B = B * (1 - L) + R * L
pill = (xx > 1150) & (xx < 1669) & (yy < 116)
for y in range(0, 116): p, q = B[y, 1120:1150].mean(0), B[max(y, 0), 1664:1670].mean(0); t = np.linspace(0, 1, 520)[:, None]; w = float(1 - sm(np.float32(y), 88, 116)); B[y, 1150:1670] = B[y, 1150:1670] * (1 - w) + (p * (1 - t) + (p * .6 + q * .4) * t) * w
B = np.clip(B, 0, 255).astype(np.uint8)
mon = np.zeros((H, W), bool)
for x0, y0, x1, y1 in ((1252, 264, 1418, 408), (1440, 262, 1624, 416), (1218, 528, 1396, 682), (1416, 524, 1618, 688)): mon |= ((xx - (x0 + x1) / 2) / ((x1 - x0) / 2)) ** 4 + ((yy - (y0 + y1) / 2) / ((y1 - y0) / 2)) ** 4 < 1
low = mon & (yy > 480); F = fill(B, mon, ban=(xx < 900), levels=(8, 4, 2, 1), iters=(14, 10, 6, 3), ywt=3.0, xwt=.6)
soft = cv2.inpaint(B, low.astype(np.uint8), 7, cv2.INPAINT_TELEA); soft = cv2.GaussianBlur(soft, (0, 0), 6); lw = cv2.GaussianBlur(low.astype(np.float32), (0, 0), 5)[..., None] * .55; BG = (F * (1 - lw) + soft * lw)
BG = np.clip(BG, 0, 255).astype(np.uint8)[:775]; EX = 560; BG = cv2.copyMakeBorder(BG, 0, 0, EX, 0, cv2.BORDER_REFLECT)
# 성벽 윗줄 자리는 안개 색으로(성벽은 따로 얹음)
for y in range(738, 775): BG[y] = np.clip(cv2.GaussianBlur(BG[737:738].astype(np.float32), (0, 0), 9)[0] * (1 - .004 * (y - 737)), 0, 255)
EX0 = EX; mist = BG[:, EX + 1290:EX + 1669][:, ::-1].astype(np.float32); mist = np.hstack([mist, mist[:, ::-1]] * 3)[:, :EX + 760]; v = (sm(yy[:775, :1], 560, 640) * 1.0)[..., None]; h = (1 - sm(np.arange(EX + 760, dtype=np.float32), EX + 560, EX + 760))[None, :, None]; BG[:, :EX + 760] = np.clip(BG[:, :EX + 760] * (1 - v * h) + mist * v * h, 0, 255)   # 왼쪽 아래 안개는 오른쪽 안개를 뒤집어 이어 줌
BG = np.clip(BG.astype(np.float32) + np.random.default_rng(1).normal(0, 1.1, BG.shape[:2])[..., None], 0, 255).astype(np.uint8)   # 띠 방지
save("night", BG, 86)
# ── 성벽 한 조각(이어 붙임)
x0, x1 = 668, 1099; S = I[745:941, x0:x1].copy(); sky = np.float32([214, 64, 92]); bgc = np.median(I[745:752, x0:x1].reshape(-1, 3), 0).astype(np.float32); Y = np.arange(745, 941)[:, None] * np.ones((1, x1 - x0)); X_ = np.arange(x0, x1)[None] * np.ones((196, 1))
wa = sm(Y, 780, 783).astype(np.float32); g = np.zeros_like(wa)
for c in (215, 466, 726, 983, 1245): cx = 640 + c / 3; g = np.maximum(g, ((np.abs(X_ - cx) < 23.2) & (Y > 757.5) & (Y < 786)).astype(np.float32))
wa = np.maximum(wa, sm(cv2.GaussianBlur(g, (0, 0), .8), .25, .85)); glow = np.clip((S.astype(np.float32) - bgc).max(2) / 150, 0, 1) * (Y > 748); al2 = np.maximum(wa, glow * .8)
u = np.linspace(0, 1, 16)[None, :, None]; S = S.astype(np.float32); m0, m1 = S[:, :16].copy(), S[:, -16:].copy(); mid = (S[:, :2].mean(1) + S[:, -2:].mean(1))[:, None] / 2; S[:, :16] = mid * (1 - u) + m0 * u; S[:, -16:] = m1 * (1 - u) + mid * u
WL = np.dstack([np.clip(S, 0, 255).astype(np.uint8), (al2 * 255).astype(np.uint8)]); save("wall", WL)
# ── 요괴 둘: 바탕과의 차이로 투명도
def demon(n, box):
    x0, y0, x1, y1 = box; C = I[y0:y1, x0:x1].astype(np.float32); bg = cv2.GaussianBlur(BG[y0:y1, x0 + EX:x1 + EX].astype(np.float32), (0, 0), 5); d = np.abs(C - bg).max(2)
    h, w = C.shape[:2]; mk = np.full((h, w), cv2.GC_PR_BGD, np.uint8); mk[d > 46] = cv2.GC_PR_FGD; mk[C.max(2) < 95] = cv2.GC_FGD; mk[:4] = mk[-4:] = 0; mk[:, :4] = mk[:, -4:] = 0
    cv2.grabCut(C.astype(np.uint8), mk, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK); s = ((mk == 1) | (mk == 3)).astype(np.uint8); k, l, t, _ = cv2.connectedComponentsWithStats(s); s = np.isin(l, [i for i in range(1, k) if t[i, 4] > 40]).astype(np.float32)
    ey, ex = np.mgrid[0:h, 0:w]; fade = np.clip(np.minimum(np.minimum(ex, w - 1 - ex), np.minimum(ey, h - 1 - ey)) / 12, 0, 1); q = np.maximum(sm(cv2.GaussianBlur(s, (0, 0), .9), .3, .9), sm(d, 26, 120) * .85 * fade)
    F = np.clip((C - bg * (1 - q[..., None])) / np.maximum(q, .12)[..., None], 0, 255); F = np.where(s[..., None] > 0, C, F); o = np.dstack([F, q * 255]).astype(np.uint8); o = cv2.resize(o, None, fx=1.7, fy=1.7, interpolation=cv2.INTER_CUBIC); save(n, o); return o
wi = demon("e_wisp", (1222, 534, 1392, 676)); sw = demon("e_swift", (1420, 530, 1612, 682))
def on(o, c): q = o[..., 3:] / 255.; return (o[..., :3] * q + np.float32(c) * (1 - q)).astype(np.uint8)
pad = lambda im, h: cv2.copyMakeBorder(im, 0, h - im.shape[0], 0, 0, cv2.BORDER_CONSTANT)
cv2.imencode(".png", np.hstack([pad(on(D, (90, 130, 60)), 640), pad(on(TT, (90, 130, 60)), 640), pad(on(wi, (90, 130, 60)), 640), pad(on(sw, (90, 130, 60)), 640), pad(on(np.hstack([WL, WL]), (90, 130, 60)), 640)]))[1].tofile(f"{out}/dbg1.png"); cv2.imencode(".png", BG)[1].tofile(f"{out}/dbg2.png")
# ── 여의주: 선·다이아몬드가 지나간 왼쪽 띠는 오른쪽을 뒤집어 메우고 가운데는 번지게
r = 92; O = I[607 - r:607 + r, 517 - r:517 + r].copy(); oy, ox = np.mgrid[-r:r, -r:r]; st = (np.abs(oy) < 15) & (ox < -20); w = cv2.GaussianBlur(st.astype(np.float32), (0, 0), 4)[..., None]; w = np.clip(w * 1.8, 0, 1); O = (O * (1 - w) + O[:, ::-1] * w).astype(np.uint8); O = cv2.inpaint(O, (np.abs(oy) + np.abs(ox) < 42).astype(np.uint8), 9, cv2.INPAINT_TELEA)
top = (oy < -58) & (np.abs(ox) < 85); w = np.clip(cv2.GaussianBlur(top.astype(np.float32), (0, 0), 6)[..., None] * 1.5, 0, 1); O = (O * (1 - w) + O[::-1] * w).astype(np.uint8); cg = np.exp(-(np.hypot(ox, oy) / 34) ** 2)[..., None]; O = (O * (1 - cg) + cv2.GaussianBlur(O, (0, 0), 12) * cg).astype(np.uint8)   # 이빨이 겹친 위쪽은 아래쪽을 뒤집음
om = sm(88 - np.hypot(ox, oy), -1, 2)
for n, im in (("orb_b", O), ("orb_r", O[..., ::-1])): save(n, cv2.resize(np.dstack([im, (om * 255).astype(np.uint8)]), (320, 320), interpolation=cv2.INTER_CUBIC), 90)
# ── 요괴 머리(음표 머리) — 꼬리·기둥·깃발은 게임 코드가 흔들리게 그림
hp = [(1200 + x / 3, 230 + y / 3) for x, y in [(148,1110),(165,1070),(205,1038),(260,1022),(330,1030),(380,1060),(410,1105),(420,1160),(405,1215),(365,1250),(300,1262),(240,1270),(225,1286),(205,1262),(170,1245),(150,1205),(153,1170),(143,1140)]]
x0, y0, x1, y1 = 1240, 562, 1348, 666; M = sm(cv2.GaussianBlur(poly(hp).astype(np.float32), (0, 0), 1.0), .3, .9)[y0:y1, x0:x1]; N = np.dstack([I[y0:y1, x0:x1], (M * 255).astype(np.uint8)]); N = cv2.resize(N, None, fx=2.6, fy=2.6, interpolation=cv2.INTER_LANCZOS4); b = N[..., :3]; N[..., :3] = cv2.addWeighted(b, 1.35, cv2.GaussianBlur(b, (0, 0), 2), -.35, 0); save("e_note", N)
hsv = cv2.cvtColor(N[..., :3], cv2.COLOR_BGR2HSV); hsv[..., 0] = np.clip(104 + (hsv[..., 0].astype(int) - 130) * .3, 0, 179); N2 = N.copy(); N2[..., :3] = cv2.cvtColor(hsv, cv2.COLOR_HSV2BGR); save("e_note2", N2)
cv2.imencode(".png", np.hstack([on(cv2.resize(np.dstack([im, (om * 255).astype(np.uint8)]), (280, 280)), (90, 130, 60)) for im in (O, O[..., ::-1])] + [cv2.resize(on(z, (150, 60, 60)), (280, 280)) for z in (N, N2)]))[1].tofile(f"{out}/dbg4.png")
