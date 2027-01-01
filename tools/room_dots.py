# 보스방 그림 (원귀마다 하나): 마을 지도(assets/maps)와 이야기 그림(assets/stage)에서 그 원귀가 살던 자리를 오려 도트로 줄이고, 이계의 어둠으로 물들임
# - 오린 조각: 원본 크기에서 색을 먼저 줄이고 → 칸마다 가장 많은 색 → 가장자리는 점으로 흩어져 허공으로 사라짐
# - 바닥: 지도에서 뽑은 빛깔로 사방이 이어지는 256칸 무늬 · 벽(분장실 · 액자 방 · 지하실 · 화장실): 같은 방법으로 320 x 112
# 쓰기: python3 tools/room_dots.py [원귀 …]  → assets/pixel/room_<원귀>.webp · js/hunt/hunt_roomdata.js
import fcntl, json, math, os, sys
from collections import deque
import numpy as np
from PIL import Image, ImageDraw
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); B4 = np.array([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]).reshape(4, 4) / 16; MAPS = {}
def src(n):
    if n not in MAPS: MAPS[n] = Image.open(R + "/assets/" + n + ".webp").convert("RGB")
    return MAPS[n]
def hexs(s): return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))
# ---- 도트로 줄이기 ----
def shrink(im, w, colors=44, dark=1.25): # 색 먼저 → 칸마다 가장 많은 색 (어두운 윤곽은 조금 무겁게)
    s = 6; h = max(1, round(im.height * w / im.width)); q = im.resize((w * s, h * s), Image.LANCZOS).quantize(colors, method=Image.MEDIANCUT, dither=Image.NONE); pal = np.array(q.getpalette()[:colors * 3]).reshape(-1, 3); a = np.array(q).reshape(h, s, w, s).transpose(0, 2, 1, 3).reshape(h * w, s * s)
    wt = np.where(pal.mean(1) < 52, dark, 1.0); cnt = np.stack([(a == i).sum(1) * wt[i] for i in range(len(pal))], 1); return pal[cnt.argmax(1)].reshape(h, w, 3).astype(float)
def night(a, seed, warm): # 밤: 푸른 유리창을 집집마다 켜거나 끔
    h, w = a.shape[:2]; r = np.random.default_rng(seed); on = r.random((h // 13 + 2, w // 17 + 2)) < 0.62; y, x = np.mgrid[0:h, 0:w]; l = a @ [0.3, 0.59, 0.11]; win = (a[..., 2] - a[..., 0] > 9) & (a[..., 2] - a[..., 0] < 52) & (l > 34) & (l < 190); k = win & on[y // 13, x // 17]; v = np.clip(0.62 + l / 190, 0, 1.25)[..., None]; c = np.where(l[..., None] > 96, np.array(warm) * 1.0, np.array(warm) * 0.62); return np.where(k[..., None], c * v, a), k
def gloom(a, acc, dim=0.62, keep=0.55, glow=None): # 이계의 어둠: 어둡게 · 보랏빛 그늘 · 불빛(선명하고 밝은 곳)은 남김 · 그 방의 빛을 조금
    a = a.copy(); l = a @ [0.3, 0.59, 0.11]; sat = a.max(2) - a.min(2); lit = np.clip((sat - 60) / 80, 0, 1) * np.clip((a.max(2) - 130) / 70, 0, 1); lit = lit if glow is None else np.maximum(lit, glow * 1.5); d = a * 0.72 + l[..., None] * 0.28
    d = 255 * (d / 255) ** 1.22 * dim * np.array([0.92, 0.9, 1.12]) + np.array([4, 2, 14]); d += np.array(acc) * 0.10 * (l[..., None] / 255); o = d * (1 - lit[..., None] * keep) + a * lit[..., None] * keep * 1.12; return np.clip(o, 0, 255)
def noise(w, h, n, seed, wrap=False): # 부드러운 얼룩 0~1
    r = np.random.default_rng(seed); g = r.random((h // n + 2, w // n + 2)); 
    if wrap: g[-2] = g[0]; g[-1] = g[1]; g[:, -2] = g[:, 0]; g[:, -1] = g[:, 1]
    y, x = np.mgrid[0:h, 0:w] / n; i, j = y.astype(int), x.astype(int); u, v = y - i, x - j; u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
    return (g[i, j] * (1 - v) + g[i, j + 1] * v) * (1 - u) + (g[i + 1, j] * (1 - v) + g[i + 1, j + 1] * v) * u
def mist(a, seed, side=26, top=30, bottom=17): # 가장자리를 점으로 흩어 지움
    h, w = a.shape[:2]; y, x = np.mgrid[0:h, 0:w]; n = noise(w, h, 9, seed) * 0.7 + noise(w, h, 4, seed + 1) * 0.3
    e = np.minimum(np.minimum((x + 0.5) / side, (w - x - 0.5) / side), np.minimum((y + 0.5) / top, (h - y - 0.5) / bottom)); on = e * 1.25 - n * 0.75 > B4[y % 4, x % 4] * 0.55; return np.dstack([a, np.where(on, 255, 0)])
def cutout(im, seeds, tol=34): # 벽에서 떼어 내기: 씨앗 자리에서 비슷한 색을 따라 지움
    a = np.array(im).astype(int); h, w = a.shape[:2]; off = np.zeros((h, w), bool); q = deque()
    for x, y in seeds: off[y, x] = True; q.append((x, y))
    while q:
        x, y = q.popleft()
        for i, j in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= i < w and 0 <= j < h and not off[j, i] and abs(a[j, i] - a[y, x]).sum() < tol and a[j, i].sum() > 120: off[j, i] = True; q.append((i, j))
    return Image.fromarray(np.dstack([a, np.where(off, 0, 255)]).astype("uint8"), "RGBA")
def small(im, w, colors=28): # 오린 것(RGBA)을 줄이기
    h = round(im.height * w / im.width); bg = Image.new("RGB", im.size, (20, 12, 20)); bg.paste(im, (0, 0), im); a = shrink(bg, w, colors); k = np.array(im.getchannel("A").resize((w, h), Image.BOX)) > 128; return np.dstack([a, np.where(k, 255, 0)])
# ---- 바닥 무늬 (256 x 256, 사방으로 이어짐) ----
def ramp(c, n=6): c = np.array(c, float); return [np.clip(c * k + np.array([4, 2, 12]) * (1 - min(1, k)), 0, 255) for k in np.linspace(0.34, 1.32, n)]
def walk(a, col, seed, n, ln, hi=None): # 금
    r = np.random.default_rng(seed)
    for _ in range(n):
        x, y, t = r.random() * 256, r.random() * 256, r.random() * 6.3
        for i in range(int(ln * (0.5 + r.random()))):
            a[int(y) % 256, int(x) % 256] = col; 
            if hi is not None: a[(int(y) + 1) % 256, int(x) % 256] = hi
            x += math.cos(t); y += math.sin(t) * 0.8; t += (r.random() - 0.5) * 0.9
def tile(kind, c, seed=3, glow=None):
    y, x = np.mgrid[0:256, 0:256]; m = np.array(ramp(c)); r = np.random.default_rng(seed); b = B4[y % 4, x % 4]; n = noise(256, 256, 32, seed, True) * 0.6 + noise(256, 256, 8, seed + 1, True) * 0.4
    a = m[np.clip((1.2 + n * 2.2 + b * 0.9 - 0.45).astype(int), 0, 5)]
    def spot(px, py, col): a[py % 256, px % 256] = col
    if kind == "plank": # 마루: 가로 널 · 못 · 결
        for k in range(16):
            y0 = k * 16; off = (k * 97) % 256; a[y0:y0 + 16] = m[2] * (0.9 + 0.22 * ((k * 7) % 5) / 4); 
            for q in range(3): gy = y0 + 4 + q * 4 + (k + q) % 2; gx = np.arange(256); on = (np.sin(gx / 23 * 2 * math.pi * 23 / 256 * 3 + k * 2 + q) + np.sin(gx * 2 * math.pi / 256 * 5 + q * 3)) > -0.3; a[gy, on] = m[1] * 1.12
            a[y0] = m[3] * 1.05; a[y0 + 15] = m[0] * 0.8; a[y0 + 14] = m[1]
            for q in (0, 1): gx = (off + q * 128 + (k % 3) * 9) % 256; a[y0:y0 + 16, gx] = m[0] * 0.8; a[y0 + 1:y0 + 14, (gx + 1) % 256] = m[3]; spot(gx - 4, y0 + 4, m[0]); spot(gx - 4, y0 + 11, m[0]); spot(gx + 5, y0 + 4, m[0]); spot(gx + 5, y0 + 11, m[0])
        walk(a, m[0], seed, 5, 26, m[3])
    elif kind in ("slab", "tile", "iron"): # 보도블록 · 타일 · 철판
        w, h = {"slab": (32, 24), "tile": (16, 16), "iron": (64, 48)}[kind]; h = 32 if kind == "slab" else 16 if kind == "tile" else 64
        for j in range(256 // h):
            for i in range(256 // w):
                sh = (w // 2 if kind == "slab" and j % 2 else 0); xs = (np.arange(w) + i * w + sh) % 256; ys = slice(j * h, j * h + h); k = r.random(); blk = a[ys][:, xs]
                if kind == "tile": blk = np.ones_like(blk) * (m[3] if (i + j) % 2 else m[2]) * (0.9 + k * 0.16)
                else: blk = blk * (0.84 + k * 0.3)
                blk[0] = m[4] if kind != "tile" else m[5] * 0.9; blk[:, 0] = blk[0] * 0.9; blk[-1] = m[0]; blk[:, -1] = m[0]
                if kind == "iron":
                    for px, py in ((4, 4), (w - 6, 4), (4, h - 6), (w - 6, h - 6)): blk[py:py + 2, px:px + 2] = m[5]; blk[py + 2, px:px + 2] = m[0]
                if kind == "tile" and k < 0.07: blk[3:, 3:] = m[0]
                a[np.ix_(np.arange(j * h, j * h + h), xs)] = blk
        walk(a, m[0], seed, 9 if kind != "tile" else 5, 34, None if glow is None else None)
    elif kind in ("dirt", "snow", "grass", "asphalt", "ash"):
        for _ in range({"dirt": 90, "snow": 26, "grass": 24, "asphalt": 120, "ash": 60}[kind]): # 자갈
            px, py = r.integers(0, 256, 2); 
            if kind == "asphalt": spot(px, py, m[4]); spot(px + 3, py + 2, m[0]); continue
            s = int(r.integers(1, 4)); 
            for i in range(s + 2):
                for j in range(s): spot(px + i, py + j, m[4] if j == 0 else m[3] if i < s else m[1])
                spot(px + i, py + s, m[0])
        if kind in ("grass", "dirt"):
            for _ in range(330 if kind == "grass" else 46): # 풀포기
                px, py = r.integers(0, 256, 2); 
                for i, h in ((0, 3), (1, 5), (2, 4), (3, 2)):
                    for j in range(h): spot(px + i + (1 if j > 2 and i > 1 else -1 if j > 2 and i < 1 else 0), py - j, m[5] if j == h - 1 else m[4] if j else m[1])
        if kind == "snow":
            for _ in range(60): px, py = r.integers(0, 256, 2); ln = int(r.integers(4, 14)); [spot(px + i, py + (i // 5), m[5]) for i in range(ln)]; [spot(px + i, py + 1 + (i // 5), m[2]) for i in range(ln)]
        walk(a, m[0] * 0.8, seed, {"asphalt": 12, "ash": 14, "dirt": 7}.get(kind, 0), 46, m[3])
    elif kind == "water": # 물: 잔물결
        a = m[np.clip((0.7 + n * 1.8 + b * 0.8).astype(int), 0, 5)]
        for _ in range(110):
            px, py = r.integers(0, 256, 2); ln = int(r.integers(5, 22)); k = int(r.integers(3, 6)); 
            for i in range(ln): spot(px + i, py + int(round(math.sin(i / ln * math.pi) * -2)), m[k])
    if glow: walk(a, np.array(glow) * 0.8, seed + 9, 7, 60, np.array(glow) * 0.35) # 금에서 새는 빛
    a = 255 * (np.clip(a, 0, 255) / 255) ** 1.18 * np.array([0.66, 0.64, 0.78]) + np.array([3, 1, 9]); return np.dstack([a, np.full((256, 256), 255)])
# ---- 모으기 ----
def sheet(name, parts): # [(이름, RGBA)] → 그림 한 장과 자리표
    W = 1020; x = y = h = 0; pos = {}; order = sorted(parts, key=lambda p: -p[1].shape[0])
    for n, a in order:
        if x + a.shape[1] > W: x = 0; y += h + 1; h = 0
        pos[n] = [x, y, a.shape[1], a.shape[0]]; x += a.shape[1] + 1; h = max(h, a.shape[0])
    o = np.zeros((y + h, W, 4), "uint8")
    for n, a in parts: q = pos[n]; o[q[1]:q[1] + q[3], q[0]:q[0] + q[2]] = np.clip(a, 0, 255).astype("uint8")
    o[o[..., 3] == 0] = 0; x1 = max(q[0] + q[2] for q in pos.values()); Image.fromarray(o[:, :x1]).save(R + "/assets/pixel/room_" + name + ".webp", lossless=True, quality=100, method=6); return pos
# ---- 벽이 있는 방: 뒷벽(224) + 꺾인 옆벽(102) + 바깥 옆벽(56). 바닥 기준선: 방 가운데에서 잰 도트 ----
BK = -166; PTS = [(-270, 0), (-214, -98), (-112, BK), (112, BK), (214, -98), (270, 0)]; WH = 128
class Wall:
    def __init__(s, paint, seed=5): # paint(w, h, n번째) → RGB
        s.x0, s.y0 = -272, BK - WH - 6; s.a = np.zeros((WH + 8 - BK, 544, 4)); s.eyes, s.glass, s.bulb = [], [], []
        for i, ((xa, ya), (xb, yb)) in enumerate(zip(PTS, PTS[1:])):
            w = xb - xa; t = paint(w, WH, i); k = [0.66, 0.8, 1, 0.74, 0.58][i]
            for x in range(w): s.col(xa + x, round(ya + (yb - ya) * (x + 0.5) / w), t[:, x] * k)
        for (x, y) in PTS[1:5]: # 모서리
            s.a[y - s.y0 - WH:y - s.y0, x - s.x0 - 1:x - s.x0 + 1, :3] *= 0.55
    def col(s, x, yb, c): y = yb - s.y0; s.a[y - WH:y, x - s.x0, :3] = c; s.a[y - WH:y, x - s.x0, 3] = 255; s.a[y - WH - 3:y - WH, x - s.x0] = [58, 44, 66, 255]; s.a[y - WH - 3, x - s.x0] = [112, 92, 120, 255]; s.a[y - WH, x - s.x0, :3] *= 0.4
    def put(s, im, cx, up, pane=2, squash=None, glow=None): # cx = 가운데 x, up = 아랫변이 바닥에서 몇 도트 위인가. 꺾인 벽에서는 벽을 따라 기울어짐
        (xa, ya), (xb, yb) = PTS[pane], PTS[pane + 1]; k = [0.45, 0.72, 1, 0.72, 0.45][pane]; w = max(1, round(im.shape[1] * k)); sl = (yb - ya) / (xb - xa); o = []
        for i in range(w):
            x = round(cx - w / 2) + i; c = im[:, min(im.shape[1] - 1, int((i + 0.5) / w * im.shape[1]))]; y = round(ya + (x + 0.5 - xa) * sl) - up - im.shape[0]
            for j in range(im.shape[0]):
                if c[j, 3] > 0 and 0 <= y + j - s.y0 < s.a.shape[0] and 0 <= x - s.x0 < s.a.shape[1]: s.a[y + j - s.y0, x - s.x0] = [*(c[j, :3] * [0.86, 0.88, 1, 0.84, 0.76][pane]), 255]
        return lambda px, py: (round(cx - w / 2 + px * w / im.shape[1]), round(ya + (cx - w / 2 + px * w / im.shape[1] - xa) * sl) - up - im.shape[0] + py)
def planks(c, w, h, i, seed=1): # 나무 널벽
    m = ramp(c); a = np.zeros((h, w, 3)); r = np.random.default_rng(seed + i)
    for x in range(w): k = (x // 14); a[:, x] = m[2] * (0.86 + ((k * 5 + i) % 4) * 0.07); 
    for x in range(0, w, 14): a[:, x] = m[0]; a[:, min(w - 1, x + 1)] = m[3]
    for _ in range(w * 2): x, y, n = r.integers(0, w), r.integers(0, h), r.integers(4, 16); a[y:y + n, x] = m[1]
    return a
def plaster(c, base, w, h, i, seed=1): # 얼룩진 회벽 + 아래 나무 판
    m = ramp(c); y, x = np.mgrid[0:h, 0:w]; n = noise(w, h, 26, seed + i) * 0.6 + noise(w, h, 7, seed + 9 + i) * 0.4; a = np.array(m)[np.clip((1.3 + n * 2 + B4[y % 4, x % 4] * 0.9 - 0.45 - (h - y < 50) * 0.3).astype(int), 0, 5)]
    for q in range(0, w, 18): a[:, q] = a[:, q] * 0.86
    b = ramp(base); a[h - 30:] = b[2]; a[h - 30] = b[4]; a[h - 29] = b[3]; a[h - 28] = b[0]; a[h - 5:] = b[1]; a[h - 5] = b[3]
    for q in range(0, w, 22): a[h - 24:h - 8, q + 3:q + 19] = b[1]; a[h - 24, q + 3:q + 19] = b[0]; a[h - 8, q + 3:q + 19] = b[3]
    return a
def frame(w, h, wood, glass, bulbs=True): # 전구 달린 거울 (그림 2번의 화장대 거울 빛깔). 안쪽은 어두운 유리와 비스듬한 빛
    a = np.zeros((h, w, 4)); m = ramp(wood); a[2:h - 2, 2:w - 2] = [*m[3], 255]; a[2, 2:w - 2, :3] = m[5]; a[2:h - 2, 2, :3] = m[4]; a[h - 3, 2:w - 2, :3] = m[1]; a[2:h - 2, w - 3, :3] = m[1]; a[1, 2:w - 2] = a[h - 2, 2:w - 2] = a[2:h - 2, 1] = a[2:h - 2, w - 2] = [24, 12, 16, 255]
    g = ramp(glass); H, W = h - 14, w - 14; y, x = np.mgrid[0:H, 0:W]; k = ((x + y * 0.8) % 46); v = 1.1 + (k < 7) * 1.0 + ((k > 10) & (k < 13)) * 0.7 + (1 - y / H) * 0.9; a[7:7 + H, 7:7 + W, :3] = np.array(g)[np.clip((v + B4[y % 4, x % 4] * 0.6 - 0.3).astype(int), 0, 5)]; a[6, 6:w - 6, :3] = m[0]; a[6:h - 6, 6, :3] = m[0]; a[h - 7, 6:w - 6, :3] = m[4]; a[6:h - 6, w - 7, :3] = m[2]; B = []
    if bulbs: B = [(4, y) for y in range(10, h - 6, 14)] + [(w - 5, y) for y in range(10, h - 6, 14)] + [(x, 4) for x in range(round(w / 2) - 12, w - 8, 12)]
    for x, y in B:
        for j, i in ((-2, 0), (2, 0), (0, -2), (0, 2), (-1, -2), (-1, 2), (1, -2), (1, 2), (-2, -1), (-2, 1), (2, -1), (2, 1)): a[y + j, x + i] = [214, 140, 66, 255]
        a[y - 1:y + 2, x - 1:x + 2] = [255, 226, 150, 255]; a[y - 1:y + 1, x - 1:x + 1] = [255, 252, 226, 255]
    return a, B
def masks(): # 벽에 걸 탈: 그림 2번의 각시탈 · 흑무당의 도깨비탈 → 분칠 · 붉은 칠 · 검은 칠 · 금 간 것으로 바꿔 씀
    g = src("stage/gaksital_cut2").crop((68, 70, 318, 478)); g = cutout(g, [(3, 200), (245, 100), (125, 30), (20, 400), (245, 395), (125, 395), (3, 60)], 26); g = g.crop(g.getchannel("A").point(lambda v: 255 if v else 0).getbbox()); o = {}
    f = g.crop((20, 75, 235, 355)); d = Image.open(R + "/assets/chars/ev_heukmu_full.webp").convert("RGBA"); p = Image.new("L", d.size, 0); ImageDraw.Draw(p).polygon([(163, 27), (185, 20), (207, 23), (222, 37), (230, 59), (231, 85), (233, 105), (225, 120), (212, 128), (196, 122), (184, 108), (172, 97), (160, 86), (156, 65), (158, 45)], fill=255); d.putalpha(p); d = d.crop((154, 18, 236, 130)); d = d.resize((d.width * 3, d.height * 3), Image.LANCZOS).rotate(-9, Image.BICUBIC, expand=True); d = d.crop(d.getbbox())
    def dye(a, mul, add=(0, 0, 0)): b = a.copy(); l = b[..., :3] @ [0.3, 0.59, 0.11]; red = (b[..., 0] - b[..., 1] > 95); c = l[..., None] * np.array(mul) + np.array(add); b[..., :3] = np.where(red[..., None], b[..., :3], np.clip(c, 0, 255)); return b
    def crack(a, seed): b = a.copy(); r = np.random.default_rng(seed); x, y = b.shape[1] * 0.62, 2; 
    o = {"big": small(g, 42, 30), "gak": small(g, 25, 26), "gok": small(f, 20, 24), "dok": small(d, 24, 26)}; o["mini"] = small(f, 16, 20); o["mred"] = dye(o["mini"], (1.5, 0.42, 0.34)); o["white"] = dye(o["gak"], (1.5, 1.46, 1.44)); o["black"] = dye(o["gok"], (0.42, 0.36, 0.5), (6, 2, 14)); o["red"] = dye(o["gok"], (1.5, 0.42, 0.34)); o["blue"] = dye(o["gok"], (0.55, 0.9, 1.05)); o["dred"] = dye(o["dok"], (1.15, 0.36, 0.3)); o["dgold"] = dye(o["dok"], (1.15, 0.86, 0.34)); o["pale"] = dye(o["gok"], (1.45, 1.42, 1.5))
    return o
EYE = {"big": [(0.34, 0.43), (0.66, 0.43)], "gak": [(0.36, 0.43), (0.64, 0.43)], "white": [(0.36, 0.43), (0.64, 0.43)], "dok": [(0.3, 0.4), (0.68, 0.36)]}
for k in ("gok", "black", "red", "blue", "pale", "mini", "mred"): EYE[k] = [(0.28, 0.33), (0.72, 0.33)]
for k in ("dred", "dgold"): EYE[k] = EYE["dok"]
def goods(): # 화장대 위의 것들 (그림 2번 그대로)
    s = src("stage/gaksital_cut2"); o = {}
    for n, b, w, sd in (("bottle", (664, 688, 722, 818), 8, [(2, 4), (55, 4), (2, 60), (55, 60)]), ("jar", (962, 806, 1054, 884), 16, [(3, 3), (88, 3), (3, 74)])): im = cutout(s.crop(b), sd, 22); o[n] = small(im, w, 14)
    p = Image.new("L", s.size, 0); ImageDraw.Draw(p).polygon([(742, 764), (834, 776), (826, 832), (806, 852), (692, 838), (694, 824), (734, 812)], fill=255); im = s.convert("RGBA"); im.putalpha(p); o["compact"] = small(im.crop((688, 760, 838, 856)), 20, 18)
    for k in o: l = o[k][..., :3] @ [0.3, 0.59, 0.11]; o[k][..., :3] = np.clip(l[..., None] + (o[k][..., :3] - l[..., None]) * 1.7, 0, 255) * 1.18
    return o
def counter(w, wood, h=20): # 거울 밑 긴 화장대
    m = ramp(wood); a = np.zeros((h, w, 4)); a[..., 3] = 255; a[..., :3] = m[2]; a[0:3, :, :3] = m[4]; a[0, :, :3] = m[5]; a[3, :, :3] = m[0]; a[h - 1, :, :3] = m[0]
    for x in range(0, w - 36, 36): a[6:h - 4, x + 3:x + 34, :3] = m[3]; a[6, x + 3:x + 34, :3] = m[1]; a[h - 5, x + 3:x + 34, :3] = m[1]; a[6:h - 4, x + 3, :3] = m[1]; a[6:h - 4, x + 33, :3] = m[1]; a[10:12, x + 15:x + 22, :3] = (214, 168, 84); a[12, x + 15:x + 22, :3] = m[0]
    return a
def curtain(flip, hue=None): # 그림 3번의 찢어진 붉은 막
    im = src("stage/gaksital_cut3").crop((0, 126, 210, 1078)); a = shrink(im, 52, 26); a = a[:WH + 90]; a = np.dstack([a * 0.9, np.full(a.shape[:2], 255)]); y, x = np.mgrid[0:a.shape[0], 0:a.shape[1]]; 
    if hue is not None: l = a[..., :3] @ [0.5, 0.4, 0.1]; a[..., :3] = l[..., None] * np.array(hue)
    return a[:, ::-1] if flip else a
def dressing(blank=False):
    wood, wall, base, glass = ((150, 92, 52), (104, 52, 66), (112, 66, 46), (96, 112, 150)) if not blank else ((176, 168, 196), (134, 126, 158), (150, 140, 176), (150, 140, 190)); W = Wall(lambda w, h, i: plaster(wall, base, w, h, i)); M = masks(); G = goods()
    if blank: # 달걀귀신: 얼굴이 지워진 탈
        for k in M: a = M[k]; l = a[..., :3] @ [0.3, 0.59, 0.11]; n = a.shape; im = Image.fromarray(np.clip(np.where(a[..., 3] > 0, l, 150), 0, 255).astype("uint8")); im = np.array(im.resize((3, 4), Image.BOX).resize((n[1], n[0]), Image.BICUBIC)).astype(float); rim = np.zeros(n[:2], bool); on = a[..., 3] > 0; rim[1:-1, 1:-1] = on[1:-1, 1:-1] & ~(on[:-2, 1:-1] & on[2:, 1:-1] & on[1:-1, :-2] & on[1:-1, 2:]); q = np.round(np.clip(im * 0.5 + 150, 0, 250) / 14) * 14; M[k] = np.dstack([np.where(rim[..., None], [58, 44, 84], np.stack([q * 0.97, q * 0.94, np.clip(q * 1.06, 0, 255)], 2)), a[..., 3]])
    def hang(n, cx, up, pane=2):
        at = W.put(M[n], cx, up, pane); 
        if not blank: [W.eyes.append(at(M[n].shape[1] * u, round(M[n].shape[0] * v))) for u, v in EYE[n]]
    F, B = frame(54, 66, wood, glass)
    for cx in (-72, 0, 72):
        at = W.put(F, cx, 21); W.bulb += [at(x, y) for x, y in B]; p = at(7, 7); W.glass.append([p[0], p[1], 40, 52])
    W.put(counter(216, wood), 0, 0)
    for n, cx in (("bottle", -98), ("compact", -64), ("jar", -46), ("jar", -14), ("compact", 16), ("bottle", 62), ("compact", 82), ("jar", 98)): W.put(G[n], cx, 18)
    hang("big", 0, 84) if not blank else hang("big", 0, 84)
    for n, cx, up in (("gok", -36, 92), ("red", 36, 90), ("white", -62, 88), ("dok", 62, 90), ("black", -88, 92), ("gak", 91, 88), ("mred", -36, 60), ("mini", 36, 62), ("mini", -36, 32), ("mred", 36, 34)): hang(n, cx, up)
    S, B = frame(54, 74, wood, glass)
    for sg, pane in ((-1, 1), (1, 3)):
        at = W.put(S, sg * 150, 20, pane); W.bulb += [at(x, y) for x, y in B]
        for n, d, up in (("white", 122, 84), ("dok", 122, 48), ("red", 122, 18), ("gak", 140, 97), ("black", 160, 98), ("dgold", 178, 84), ("gok", 178, 52), ("pale", 180, 22), ("dred", 197, 92), ("gak", 197, 56), ("blue", 198, 24)): hang(n, sg * d, up, pane)
        c = curtain(sg > 0, None if not blank else (0.95, 0.9, 1.25)); W.put(np.dstack([c[:WH + 4, :, :3], c[:WH + 4, :, 3]]), sg * 242, 0, pane + sg)
    return W
def cellar(): # 지하실: 벽돌 · 굵은 관 · 잠긴 문
    def brick(w, h, i):
        m = ramp((116, 100, 122)); a = np.zeros((h, w, 3)) + m[0]; r = np.random.default_rng(40 + i)
        for j in range(0, h - 7, 9):
            for x in range(-10 if (j // 9) % 2 else 0, w, 20): k = 0.8 + r.random() * 0.45; a[j + 1:j + 8, max(0, x + 1):max(0, x + 19)] = m[2] * k; j = min(j, h - 8); a[j + 1, max(0, x + 1):max(0, x + 19)] = m[3] * k; a[j + 7, max(0, x + 1):max(0, x + 19)] = m[1] * k
        n = noise(w, h, 18, 60 + i); a *= np.clip(0.62 + n[..., None] * 0.6, 0.5, 1.12); return a
    W = Wall(brick); m = ramp((132, 96, 84)); q = ramp((110, 116, 138)); pipe = np.zeros((9, 224, 4)); pipe[..., 3] = 255
    for j, k in enumerate((0, 3, 5, 4, 3, 2, 2, 1, 0)): pipe[j, :, :3] = m[k]
    for x in range(20, 224, 56): pipe[:, x:x + 7, :3] = pipe[:, x:x + 7, :3] * 0.7 + 30
    W.put(pipe, 0, 108); W.put(pipe[:, :142], -163, 108, 1); W.put(pipe[:, :142], 163, 108, 3); v = pipe.transpose(1, 0, 2)
    for x in (-86, 92): W.put(v[:108], x, 0)
    d = np.zeros((84, 60, 4)); d[..., 3] = 255; d[..., :3] = q[1]; d[3:, 3:57, :3] = q[2]
    for y in (3, 30, 57): d[y:y + 3, 3:57, :3] = q[4]; d[y + 3, 3:57, :3] = q[0]
    for y in range(8, 84, 12): d[y:y + 2, 5:7, :3] = q[5]; d[y:y + 2, 53:55, :3] = q[5]
    d[12:24, 18:42, :3] = (8, 5, 16); d[12:24, 22:24, :3] = d[12:24, 29:31, :3] = d[12:24, 36:38, :3] = q[4]; W.put(d, 0, 0); W.eyes += [(-4, BK - 66), (4, BK - 66)]
    c = np.zeros((26, 64, 4)) # 문에 감긴 사슬
    for i in range(64):
        for s in (0, 1): y = int(2 + i * 0.34) if s == 0 else int(24 - i * 0.34); c[max(0, y - 1):y + 2, i] = [*(q[5] if i % 6 < 3 else q[3]), 255]; c[min(25, y + 2), i] = [10, 6, 20, 255]
    W.put(c, 0, 34); return W
def toilet(): # 화장실: 타일 · 세면대 거울 · 칸막이 문 · 빨간 종이 파란 종이
    def t(w, h, i):
        m = ramp((150, 168, 176)); a = np.zeros((h, w, 3)) + m[0]; r = np.random.default_rng(70 + i)
        for j in range(0, h, 10):
            for x in range(0, w, 10): k = 0.74 + r.random() * 0.3; c = np.array(ramp((70, 110, 130))[2]) if j // 10 == 7 else m[3]; a[j + 1:j + 10, x + 1:x + 10] = c * k; a[j + 1, x + 1:x + 10] = np.minimum(255, c * k * 1.25); 
        n = noise(w, h, 22, 80 + i); a *= np.clip(0.5 + n[..., None] * 0.62, 0.45, 1.05); return a
    W = Wall(t); F, _ = frame(54, 58, (128, 140, 156), (110, 140, 160), False); 
    for cx in (-72, 0, 72):
        at = W.put(F, cx, 36); p = at(7, 7); W.glass.append([p[0], p[1], 40, 44]); q = ramp((196, 204, 214)); s = np.zeros((26, 44, 4)); s[0:12] = [*q[3], 255]; s[0:2, :, :3] = q[5]; s[2:8, 6:38, :3] = q[1]; s[2, 6:38, :3] = q[0]; s[11, :, :3] = q[1]; s[12:16, 4:40] = [*q[2], 255]; s[16:26, 18:26] = [*q[1], 255]; W.put(s, cx, 6)
        f = np.zeros((9, 9, 4)); f[0:3, 2:8] = f[0:9, 2:5] = [*q[4], 255]; f[3:5, 7:9] = [*q[3], 255]; W.put(f, cx, 31)
    for cx, c in ((-36, (226, 52, 74)), (36, (66, 140, 236))): # 벽의 두루마리 종이
        p = ramp(c); s = np.zeros((58, 16, 4)); s[0:11, 1:15] = [*p[3], 255]; s[0:2, 1:15, :3] = p[5]; s[10, 1:15, :3] = p[1]; s[3:8, 6:10, :3] = p[0]
        for y in range(11, 58): o = int(round(math.sin(y / 7) * 1.4)); s[y, 3 + o:12 + o] = [*p[4 if y % 9 else 2], 255]
        W.put(s, cx, 16)
    d = ramp((92, 122, 134)); D = np.zeros((92, 50, 4)); D[..., 3] = 255; D[..., :3] = d[2]; D[0:3, :, :3] = d[4]; D[:, 0:3, :3] = d[1]; D[:, 47:, :3] = d[0]; D[6:86, 7:43, :3] = d[3]; D[6, 7:43, :3] = d[5]; D[6:86, 7, :3] = d[4]; D[85, 7:43, :3] = d[1]; D[42:50, 36:40, :3] = (214, 190, 120); D[86:92, 4:46, :3] = (6, 4, 14)
    for sg, pane in ((-1, 1), (1, 3)):
        for k, x in enumerate((128, 166, 198)): W.put(D, sg * x, 4, pane)
        W.eyes += [(sg * 166 - 3, -132), (sg * 166 + 3, -132)] # 칸막이 틈의 눈
    return W
def clocks(): # 시계방: 나무 벽에 크고 작은 시계. 바늘은 게임이 박자에 맞춰 그림
    W = Wall(lambda w, h, i: planks((126, 84, 52), w, h, i)); W.clock = []
    def face(r, c):
        n = r * 2 + 1; y, x = np.mgrid[0:n, 0:n] - r; d = np.hypot(x, y); a = np.zeros((n, n, 4)); g = ramp(c); e = ramp((226, 208, 168)); on = d <= r + 0.2; a[on] = [*g[1], 255]; a[(d <= r - 1) & on] = [*g[4], 255]; a[(d <= r - 1) & (x + y > 0)] = [*g[2], 255]; f = d <= r - 3.4; a[f] = [*e[3], 255]; a[f & (x + y < -r * 0.5)] = [*e[4], 255]; a[(d <= r - 2.6) & ~f] = [*g[0], 255]
        for k in range(12): t = k / 12 * 2 * math.pi; q = r - (5.4 if r > 12 else 4.6); px, py = round(math.sin(t) * q), round(-math.cos(t) * q); a[r + py, r + px] = [52, 30, 30, 255]; 
        if r > 14: 
            for k in range(0, 12, 3): t = k / 12 * 2 * math.pi; px, py = round(math.sin(t) * (r - 7)), round(-math.cos(t) * (r - 7)); a[r + py - 1:r + py + 2, r + px:r + px + 1] = [52, 30, 30, 255]; a[r + py, r + px - 1:r + px + 2] = [52, 30, 30, 255]
        return a
    def box(w, h): m = ramp((140, 78, 44)); a = np.zeros((h, w, 4)); a[..., 3] = 255; a[..., :3] = m[2]; a[0:3, :, :3] = m[4]; a[:, 0:2, :3] = m[3]; a[:, w - 2:, :3] = m[0]; a[h - 6:, :, :3] = m[1]; a[w + 2:h - 9, 6:w - 6, :3] = m[0]; a[w + 2:h - 9, 6, :3] = m[1]; return a
    def add(r, cx, up, pane=2, c=(214, 160, 72)): at = W.put(face(r, c), cx, up, pane); W.clock.append([*at(r, r), r, [0.45, 0.72, 1, 0.72, 0.45][pane]])
    for cx in (-84, 84): W.put(box(34, 104), cx, 0); add(13, cx, 72); W.eyes.append((cx, BK - 34)) # 괘종시계: 눈 = 흔들리는 추
    add(33, 0, 38, 2, (220, 168, 76)); 
    for r, cx, up in ((12, -46, 88), (9, -48, 54), (12, 48, 84), (10, 47, 50), (8, -46, 26), (9, 44, 22), (9, -14, 108), (9, 16, 108), (8, 108, 108), (8, -108, 106)): add(r, cx, up)
    for sg, pane in ((-1, 1), (1, 3)):
        for r, x, up in ((15, 130, 84), (11, 128, 46), (9, 150, 24), (19, 160, 54), (11, 178, 100), (10, 190, 66), (12, 196, 32), (8, 148, 106)): add(r, sg * x, up, pane)
    return W
# ---- 마을에서 오린 방: [지도, x0, y0, x1, y1, 놓을 가운데 x, 아랫변 y, 줄이는 배수, 뒤집기] ----
M = "maps/mosan_"; T = "maps/mountain_"
def flank(a, b=None, s=2.3, y=-116, x=222): return [[*a, -x, y, s, 0], [*(b or a), x, y, s, 0 if b else 1]]
ROOMS = {
  "gaksital": dict(acc=(255, 92, 84), tile=("plank", (150, 100, 62)), wall=dressing, mote="dust", props=[]),
  "dalgyal": dict(acc=(196, 176, 236), tile=("tile", (150, 146, 164)), wall=lambda: dressing(True), mote="dust", props=[]),
  "jihasil": dict(acc=(190, 168, 255), tile=("iron", (104, 102, 108)), wall=cellar, mote="dust", props=["chain"]),
  "hwajang": dict(acc=(120, 200, 235), tile=("tile", (128, 152, 164)), wall=toilet, mote="dust", props=[]),
  "sigye": dict(acc=(255, 190, 90), tile=("plank", (128, 84, 50)), wall=clocks, mote="dust", props=[]),
  "mukkae": dict(night=(255, 176, 84), acc=(255, 140, 60), tile=("slab", (142, 116, 100)), cut=[[M + "town_base", 860, 940, 1530, 1275, 0, -164, 2.35, 0]] + flank([M + "edge_base", 1265, 1440, 1530, 1715], [M + "edge_base", 1265, 580, 1530, 870], 2.1) + [[M + "town_base", 340, 980, 690, 1260, -318, -22, 2.5, 0], [M + "edge_base", 980, 1740, 1190, 2030, 312, -22, 2, 0]], mote="ember", props=["pot", "pot"]),
  "yageun": dict(night=(150, 226, 255), acc=(96, 210, 255), tile=("slab", (104, 122, 150)), cut=[[M + "city_base", 30, 60, 480, 640, 0, -164, 2.3, 0]] + flank([M + "city_base", 180, 760, 480, 1090], [M + "city_base", 650, 690, 980, 1095], 2.3) + [[M + "city_base", 650, 1900, 970, 2300, -312, -22, 2.5, 0], [M + "city_base", 160, 1990, 480, 2340, 312, -22, 2.5, 0]], mote="dust", props=["vend", "lamp"]),
  "mulgwi": dict(acc=(79, 205, 255), tile=("water", (52, 104, 140)), cut=[[M + "moon_base", 870, 900, 1530, 1280, 0, -158, 2.3, 0]] + flank([T + "mid_base", 860, 1600, 1200, 2150], None, 2.5) + [[M + "edge_base", 560, 1420, 980, 1690, -326, -20, 2.5, 0], [M + "edge_base", 560, 1420, 980, 1690, 326, -20, 2.5, 1]], mote="rain", props=["lotus", "stele"]),
  "geuseun": dict(night=(130, 220, 90), acc=(125, 255, 84), tile=("asphalt", (78, 90, 84)), cut=[[M + "shop2_base", 10, 2080, 640, 2470, 0, -158, 2.3, 0]] + flank([M + "shop2_base", 0, 2150, 210, 2560], [M + "shop2_base", 400, 2330, 650, 2710], 2.0) + [[M + "shop2_base", 0, 2480, 300, 2720, -310, -18, 2.3, 0], [M + "shop2_base", 0, 2480, 300, 2720, 310, -18, 2.3, 1]], mote="dust", props=["fire_g", "fire_g"]),
  "jangsan": dict(acc=(210, 228, 255), tile=("snow", (150, 164, 196)), cold=1, cut=[[T + "mid_base", 330, 0, 1000, 420, 0, -160, 2.3, 0]] + flank([T + "mid_base", 0, 0, 420, 230], [T + "mid_base", 1000, 0, 1530, 420], 2.3) + [[T + "mid_base", 0, 2150, 420, 2560, -318, -16, 2.6, 0], [T + "mid_base", 1120, 2150, 1530, 2600, 318, -16, 2.6, 0]], mote="snow", props=["jang", "jang2"]),
  "gumiho": dict(night=(255, 130, 220), acc=(255, 106, 213), tile=("slab", (110, 84, 140)), cut=[[M + "shop2_base", 830, 780, 1330, 1250, 0, -164, 2.0, 0]] + flank([M + "shop2_base", 270, 780, 640, 1250], [M + "city_base", 200, 270, 480, 640], 2.1) + [[M + "shop2_base", 840, 1560, 1190, 2010, -312, -22, 2.5, 0], [M + "city_base", 200, 780, 480, 1090, 308, -22, 2.3, 0]], mote="petal", props=["lily", "lily"]),
  "heukmu": dict(acc=(196, 96, 255), tile=("dirt", (112, 88, 120)), cut=[[T + "top_base", 400, 320, 1120, 880, 0, -156, 2.45, 0]] + flank([T + "top_base", 150, 400, 560, 900], [T + "top_base", 820, 320, 1290, 900], 2.6) + [[M + "village_base", 20, 220, 400, 620, -316, -18, 2.4, 0], [M + "village_base", 20, 220, 400, 620, 316, -18, 2.4, 1]], mote="ember", props=["munin", "fire_r"]),
  "dueoksini": dict(acc=(255, 66, 96), tile=("dirt", (126, 84, 82)), glow=(255, 60, 70), cut=[[M + "moon_base", 0, 860, 640, 1225, 0, -158, 2.3, 0]] + flank([M + "moon_base", 0, 590, 220, 880], [M + "moon_base", 390, 590, 640, 880], 2.0) + [[M + "moon_base", 1230, 470, 1530, 710, -314, -20, 2.4, 1], [M + "moon_base", 1230, 180, 1530, 440, 314, -20, 2.4, 0]], mote="ember", props=["skull", "sword"]),
  "bulgasal": dict(acc=(255, 150, 50), tile=("iron", (112, 92, 88)), glow=(255, 130, 30), cut=[[M + "moon_base", 870, 10, 1330, 445, 0, -160, 1.9, 0]] + flank([M + "moon_base", 1230, 180, 1530, 445], None, 2.1) + [[M + "moon_base", 1230, 470, 1530, 715, -312, -20, 2.3, 1], [M + "moon_base", 1230, 470, 1530, 715, 312, -20, 2.3, 0]], mote="ember", props=["burnt", "fire_r"]),
  "heuksaja": dict(acc=(255, 54, 62), tile=("water", (84, 34, 50)), cut=[[T + "top_base", 540, 1770, 980, 2180, 0, -158, 1.9, 0]] + flank([T + "top_base", 100, 2030, 560, 2560], [T + "top_base", 960, 2030, 1420, 2560], 2.6) + [[T + "top_base", 190, 1380, 470, 1660, -310, -18, 2.1, 0], [T + "top_base", 990, 1420, 1250, 1680, 310, -18, 2.1, 0]], red=1, mote="ash", props=["munin", "lily"]),
  "heukgwi": dict(acc=(236, 176, 92), tile=("dirt", (150, 116, 78)), cut=[[M + "moon_base", 890, 1330, 1530, 1840, 0, -152, 2.5, 0]] + flank([M + "moon_base", 880, 1790, 1130, 2010], [M + "moon_base", 1270, 1790, 1530, 2010], 1.9) + [[M + "moon_base", 1380, 1680, 1530, 1860, -306, -16, 1.5, 1], [M + "moon_base", 1380, 1680, 1530, 1860, 306, -16, 1.5, 0]], mote="dust", props=["cairn", "stele"]),
  "garodeung": dict(night=(255, 206, 96), acc=(255, 214, 90), tile=("asphalt", (92, 96, 116)), cut=[[M + "shop2_base", 830, 1480, 1330, 2030, 0, -162, 2.3, 0]] + flank([M + "shop2_base", 330, 1620, 660, 2030], [M + "shop2_base", 1180, 1700, 1530, 2030], 2.3) + [[M + "town_base", 330, 1410, 660, 1730, -314, -20, 2.4, 0], [M + "town_base", 870, 1440, 1250, 1740, 314, -20, 2.5, 0]], mote="dust", props=["lamp"] * 4),
  "deombul": dict(acc=(130, 235, 96), tile=("grass", (72, 100, 58)), cut=[[M + "moon_base", 0, 1390, 640, 1740, 0, -158, 2.2, 0]] + flank([M + "moon_base", 0, 1690, 270, 2010], [M + "moon_base", 370, 1690, 640, 2010], 2.0) + [[T + "mid_base", 0, 1900, 300, 2200, -314, -18, 2.3, 0], [T + "mid_base", 0, 1900, 300, 2200, 314, -18, 2.3, 1]], mote="leaf", props=["bamboo", "tree"]),
  "geomi": dict(acc=(190, 130, 255), tile=("ash", (94, 82, 120)), cut=[[M + "village_base", 860, 640, 1180, 960, 0, -160, 1.7, 0]] + flank([M + "moon_base", 10, 1360, 260, 1640], [M + "moon_base", 380, 1380, 640, 1690], 1.7) + [[M + "village_base", 0, 0, 330, 230, -316, -20, 2.2, 0], [M + "village_base", 960, 0, 1290, 260, 316, -20, 2.2, 0]], web=1, mote="dust", props=["tree", "tree"]),
  "japangi": dict(night=(255, 150, 110), acc=(255, 92, 74), tile=("slab", (118, 104, 124)), cut=[[M + "moon_base", 850, 2090, 1400, 2580, 0, -164, 2.4, 0]] + flank([M + "village_base", 880, 960, 1200, 1270], [M + "edge_base", 940, 660, 1180, 890], 2.1) + [[M + "shop2_base", 1180, 2140, 1390, 2580, -310, -20, 2.3, 0], [M + "shop2_base", 830, 2140, 1190, 2580, 314, -20, 2.6, 0]], mote="dust", props=["vend"] * 6),
  "agwi": dict(night=(196, 240, 120), acc=(160, 255, 110), tile=("slab", (118, 118, 92)), cut=[[M + "shop2_base", 270, 1650, 650, 2030, 0, -164, 1.75, 0]] + flank([M + "edge_base", 1265, 970, 1530, 1240], [M + "edge_base", 1265, 580, 1530, 870], 2.1) + [[M + "shop2_base", 0, 1740, 300, 2030, -312, -20, 2.3, 0], [M + "shop2_base", 1190, 1740, 1530, 2030, 314, -20, 2.5, 0]], mote="ember", props=["pot"] * 4),
  "kkamagwi": dict(acc=(150, 120, 255), tile=("dirt", (92, 84, 116)), cut=[[M + "village_base", 765, 0, 1235, 244, 0, -166, 1.6, 0]] + flank([M + "moon_base", 10, 1360, 260, 1640], [M + "moon_base", 0, 1700, 260, 1960], 1.8) + [[M + "village_base", 0, 0, 330, 230, -316, -20, 2.2, 0], [M + "village_base", 960, 0, 1290, 260, 316, -20, 2.2, 0]], mote="feather", props=["tree", "stele"]),
  "dokkaebul": dict(acc=(96, 176, 255), tile=("dirt", (88, 96, 120)), cut=[[M + "moon_base", 10, 2080, 640, 2470, 0, -158, 2.1, 0]] + flank([M + "moon_base", 20, 2440, 210, 2650], [M + "moon_base", 460, 2440, 640, 2650], 1.6) + [[M + "village_base", 20, 220, 400, 620, -316, -18, 2.4, 0], [M + "village_base", 1180, 1850, 1530, 2170, 316, -18, 2.3, 0]], blue=1, mote="wisp", props=["fire_b", "jang"]),
  "mongdal": dict(acc=(255, 84, 96), tile=("dirt", (124, 92, 92)), cut=[[M + "village_base", 290, 660, 690, 950, 0, -160, 1.6, 0]] + flank([M + "village_base", 350, 1390, 640, 1620], [M + "village_base", 870, 780, 1170, 970], 1.9) + [[M + "village_base", 50, 1870, 290, 2110, -312, -18, 1.9, 0], [M + "village_base", 50, 1870, 290, 2110, 312, -18, 1.9, 1]], mote="ember", props=["lantern", "flag"]),
}
def compose(r, seed): # 조각들을 한 장으로. 가까운 것(아래)을 나중에
    x0, y0, w, h = -400, -460, 800, 470; o = np.zeros((h, w, 4))
    for i, (m, xa, ya, xb, yb, X, Y, s, fl) in enumerate(r["cut"]):
        Y = round(Y * 0.89)
        im = src(m).crop((xa, ya, xb, yb)); a = shrink(im, round(im.width / s), 52); a = a[:, ::-1] if fl else a
        if r.get("cold"): l = a @ [0.3, 0.59, 0.11]; a = a * 0.35 + l[..., None] * np.array([0.72, 0.8, 1.02])
        if r.get("red"): l = a @ [0.3, 0.59, 0.11]; rd = a[..., 0] - a[..., 1] > 50; a = np.where(rd[..., None], a, a * 0.3 + l[..., None] * np.array([0.72, 0.5, 0.62]))
        if r.get("blue"): l = a @ [0.3, 0.59, 0.11]; a = a * 0.6 + l[..., None] * np.array([0.26, 0.38, 0.62])
        gl = None
        if r.get("night"): a, gl = night(a, seed + i, r["night"])
        a = mist(gloom(a, r["acc"], 0.66 if i < 1 else 0.58, glow=gl), seed + i * 7); hh, ww = a.shape[:2]; X0 = round(X - ww / 2) - x0; Y0 = Y - hh - y0; ya2, xa2 = max(0, -Y0), max(0, -X0); b = a[ya2:hh, xa2:min(ww, w - X0)]; t = o[max(0, Y0):max(0, Y0) + b.shape[0], max(0, X0):max(0, X0) + b.shape[1]]; on = b[..., 3] > 0; t[on] = b[on]
    if r.get("web"): # 거미줄: 바퀴살 + 처진 씨줄
        im = Image.new("RGBA", (w * 3, h * 3), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
        for cx, cy, rr, t0, t1, n in ((-120, -296, 120, 0.1, 1.5, 6), (128, -300, 128, 1.65, 3.05, 6), (-264, -214, 104, 0.3, 1.36, 5), (272, -208, 104, 1.8, 2.84, 5), (6, -190, 74, 0, 6.283, 11)):
            A = [t0 + (t1 - t0) * i / n for i in range(n + 1)]; P = lambda t, q: (((cx - x0) + math.cos(t) * q) * 3, ((cy - y0) + math.sin(t) * q) * 3)
            L = [0.84 + 0.2 * abs(math.sin(i * 2.3 + cx)) for i in range(n + 1)]; L[-1] = L[0] if n > 9 else L[-1] # 줄마다 길이가 달라 가장자리가 반듯하지 않음
            for t, q in zip(A, L): d.line([P(t, 0), P(t, rr * q)], fill=(150, 138, 186, 255), width=3)
            for k in range(1, 7):
                for a1, a2, l1, l2 in zip(A, A[1:], L, L[1:]): q = rr * k / 6.6; d.line([P(a1, q * l1), P((a1 + a2) / 2, q * 0.86 * (l1 + l2) / 2), P(a2, q * l2)], fill=(206, 196, 236, 255) if k % 2 else (150, 138, 186, 255), width=3)
        b = np.array(im.resize((w, h), Image.BOX)).astype(float); on = b[..., 3] > 84; o[on] = np.dstack([b[..., :3] / np.maximum(1, b[..., 3:]) * 255, np.full((h, w), 255)])[on]
    ys, xs = np.nonzero(o[..., 3]); q = (ys.min(), ys.max() + 1, xs.min(), xs.max() + 1); return o[q[0]:q[1], q[2]:q[3]], x0 + q[2], y0 + q[0]
def prop(n, acc): # 방에만 놓는 것: 가로등 · 솥 · 자판기 (캐릭터 그림과 마을 지도에서 오림)
    if n == "lamp":
        d = Image.open(R + "/assets/chars/lw_garodeung_full.webp").convert("RGBA"); p = Image.new("L", d.size, 0); ImageDraw.Draw(p).polygon([(45, 4), (53, 4), (60, 22), (68, 34), (88, 50), (86, 58), (78, 116), (62, 124), (60, 140), (48, 140), (44, 122), (28, 114), (14, 60), (12, 50), (34, 34), (40, 20)], fill=255); d.putalpha(p); a = small(d.crop((10, 2, 90, 142)), 26, 24); k = a.shape[1]; m = ramp((112, 84, 66)); pole = np.zeros((50, k, 4)); c = 13 + 2
        for x, v in ((-2, 0), (-1, 4), (0, 3), (1, 2), (2, 0)): pole[:, c + x] = [*m[v], 255]
        pole[42:, c - 4:c + 5] = [*m[2], 255]; pole[42, c - 4:c + 5] = [*m[4], 255]; pole[49, c - 4:c + 5] = [*m[0], 255]; return np.vstack([a, pole])
    if n == "pot":
        d = Image.open(R + "/assets/chars/lw_agwi_full.webp").convert("RGBA"); p = Image.new("L", d.size, 0); ImageDraw.Draw(p).polygon([(6, 262), (18, 260), (24, 274), (60, 270), (98, 288), (116, 308), (128, 314), (126, 324), (104, 334), (92, 352), (74, 362), (52, 362), (32, 348), (18, 326), (14, 300), (6, 280)], fill=255); d.putalpha(p); a = small(d.crop((4, 256, 130, 364)), 38, 24); g = np.abs(a[..., 0] - a[..., 2]) < 34; h = a.shape[0]; y = np.mgrid[0:h, 0:38][0]; a[g & (a[..., 3] > 0) & (y > h * 0.5) & (a[..., 0] > 70), :3] = (132, 88, 40); return a
    if n == "fire_b": # 도깨비불 화로: 이계의 초록 화로를 파랗게 (네 장)
        L = Image.open(R + "/assets/pixel/land.webp").convert("RGBA"); a = np.hstack([np.array(L.crop((x, 164, x + 32, 216))) for x in (0, 33, 66, 99)]).astype(float); g = a[..., 1] - a[..., 0] > 30; b = a.copy(); b[g, 2] = np.minimum(255, a[g, 1] * 1.1); b[g, 1] = a[g, 1] * 0.72 + a[g, 2] * 0.1; b[g, 0] = a[g, 0] * 0.8; return b
    if n == "vend": im = src(M + "village_base").crop((1138, 1152, 1180, 1240)); a = shrink(im, 32, 26); return np.dstack([a * 0.92, np.full(a.shape[:2], 255)])
def one(n, i):
        r = ROOMS[n]; e = {"acc": ",".join(map(str, r["acc"])), "mote": r["mote"], "set": r["props"]}; parts = [("tile", tile(r["tile"][0], r["tile"][1], 3 + i, r.get("glow")))]
        if "wall" in r: W = r["wall"](); parts.append(("back", W.a)); e.update(x=W.x0, y=W.y0, wall=1, eyes=[list(map(int, v)) for v in W.eyes], glass=[list(map(int, v)) for v in W.glass], bulb=[list(map(int, v)) for v in W.bulb]); 
        else: b, e["x"], e["y"] = compose(r, 11 + i * 50); e["x"], e["y"] = int(e["x"]), int(e["y"]); parts.append(("back", b))
        if "wall" in r and hasattr(W, "clock"): e["clock"] = [[int(v[0]), int(v[1]), int(v[2]), v[3]] for v in W.clock]
        if r.get("web"): e["web"] = 1
        for p in sorted(set(r["props"])):
            if p in ("lamp", "pot", "vend", "fire_b"): parts.append((p, prop(p, r["acc"])))
        pos = sheet(n, parts); e["at"] = {k: list(map(int, v)) for k, v in pos.items()}; print(n, e["at"], os.path.getsize(R + "/assets/pixel/room_" + n + ".webp") // 1024, "KB")
        return e
def build(ids):
    f = R + "/js/hunt/hunt_roomdata.js"; D = {}; N = {}
    for i, n in enumerate(ids): N[n] = one(n, list(ROOMS).index(n))
    k = open(R + "/tools/.room.lock", "w"); fcntl.flock(k, fcntl.LOCK_EX) # 여럿이 나눠 만들 때 자리표가 안 섞이게
    if os.path.exists(f): D = json.loads(open(f, encoding="utf8").read().split("GangsiRoomData = ", 1)[1].rstrip().rstrip(";"))
    D.update(N)
    open(f, "w", encoding="utf8").write("// 보스방 자리표 (tools/room_dots.py 가 씀): acc = 방의 빛 · x, y = 배경의 왼쪽 위(방 가운데에서 도트) · eyes 탈의 눈 · glass 거울 [x, y, 폭, 높이] · bulb 전구 · clock [x, y, 반지름, 폭] · at 그림 자리\nwindow.GangsiRoomData = " + json.dumps({k: D[k] for k in ROOMS if k in D}, ensure_ascii=False, separators=(",", ":")).replace('},"', '},\n"') + ";\n")
if __name__ == "__main__": build(sys.argv[1:] or list(ROOMS))
