# 천뢰의 등장: 먹으로 그린 차원문 · 먹구름 · 옅은 안개. 문 모양은 게임의 이계의 문(assets/pixel/gate.webp)의 치수 그대로, 붓질은 세 배 크기로 그려서 줄임
# 쓰는 법: python3 -I ink_gate.py <나갈 폴더>   → ink_gate.png (먹빛), ink_time.png (그려지는 차례), ink_cloud_N.png, ink_mist.png
import sys
import numpy as np
from PIL import Image
out = sys.argv[1]; S = 3; W, H, OX, OY = 248, 250, 24, 18  # 문(200 x 214)의 왼쪽 위가 (OX, OY)
R = np.random.default_rng(7)
def noise(w, h, c, oc=4, seed=0):  # 구름 같은 얼룩 0~1
    r = np.random.default_rng(seed); o = np.zeros((h, w)); a = 1; s = 0
    for i in range(oc):
        gw, gh = max(2, int(w / c) + 2), max(2, int(h / c) + 2); g = r.random((gh, gw)); y = np.linspace(0, gh - 1.001, h); x = np.linspace(0, gw - 1.001, w); yi, xi = y.astype(int), x.astype(int); fy, fx = (y - yi)[:, None], (x - xi)[None, :]; fy = fy * fy * (3 - 2 * fy); fx = fx * fx * (3 - 2 * fx)
        o += a * ((g[yi][:, xi] * (1 - fx) + g[yi][:, xi + 1] * fx) * (1 - fy) + (g[yi + 1][:, xi] * (1 - fx) + g[yi + 1][:, xi + 1] * fx) * fy); s += a; a *= 0.5; c /= 2
    return o / s
def curve(p):
    p = np.array([p[0]] + p + [p[-1]], float); o = []
    for i in range(1, len(p) - 2):
        for t in np.arange(0, 1, 0.04): o.append(0.5 * (2 * p[i] + (p[i + 1] - p[i - 1]) * t + (2 * p[i - 1] - 5 * p[i] + 4 * p[i + 1] - p[i + 2]) * t ** 2 + (3 * p[i] - p[i - 1] - 3 * p[i + 1] + p[i + 2]) * t ** 3))
    return np.array(o + [p[-1]])
INK = np.zeros((H * S, W * S)); TIME = np.full((H * S, W * S), 9.0)
rough = noise(W * S, H * S, 16, 4, 3)
def stroke(p, w, t0, t1, ink=1.0, dry=0.5, hair=9, seed=0, tip=0.35, tail=0.2):  # 붓 한 획. w = 굵기(도트), dry = 끝으로 갈수록 갈라지는 만큼(비백)
    c = curve([(x + OX, y + OY) for x, y in p]) * S; d = np.hypot(*np.diff(c, axis=0).T); L = np.r_[0, np.cumsum(d)]; T = L / L[-1]; w = w * S / 2
    x0, y0 = np.maximum(0, (c.min(0) - w * 2).astype(int)); x1, y1 = np.minimum([W * S, H * S], (c.max(0) + w * 2).astype(int)); X, Y = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5)
    best = np.full(X.shape, 1e9); ex = np.zeros(X.shape); u = np.zeros(X.shape); v = np.zeros(X.shape)
    for i in range(len(c) - 1):
        a, b = c[i], c[i + 1]; e = b - a; l = max(1e-6, e @ e); k0 = ((X - a[0]) * e[0] + (Y - a[1]) * e[1]) / l; k = np.clip(k0, 0, 1); qx, qy = X - a[0] - e[0] * k, Y - a[1] - e[1] * k; r = np.hypot(qx, qy); m = r < best
        best[m] = r[m]; u[m] = (T[i] + (T[i + 1] - T[i]) * k)[m]; v[m] = ((e[0] * qy - e[1] * qx) / np.sqrt(l))[m]; ex[m] = (np.where((i == 0) & (k0 < 0), -k0, 0) + np.where((i == len(c) - 2) & (k0 > 1), k0 - 1, 0))[m] * np.sqrt(l)
    r = np.random.default_rng(seed + 50); n = 256; br = np.convolve(r.random(n + 24), np.ones(3) / 3, "same")[:n]; br = (br - br.min()) / (br.max() - br.min()) # 붓털마다 먹의 양
    press = np.interp(u, [0, 0.05, 0.18, 0.75, 1], [1.12, 1.25, 0.96, 0.92, tail]) if tip else np.interp(u, [0, 1], [1, tail]); half = w * press * (0.88 + 0.3 * rough[y0:y1, x0:x1]); b = br[(((v / w + 1.4) * hair * 4).astype(int) + 7) % n]; q = np.abs(v) / np.maximum(half, 0.5); inside = (q < 1) & (ex < w * (0.1 + 0.95 * b) * np.where(u > 0.5, 1.3, 0.8) + np.sign(u - 0.5) * v * 0.28)  # 붓털 끝이 들쭉날쭉하고 비스듬함
    streak = noise(x1 - x0, y1 - y0, 30, 3, seed + 9); amt = 1 - dry * np.clip((u - 0.25) / 0.75, 0, 1) * 1.2 - b * (0.3 + 0.95 * dry * np.clip(u * 1.3, 0, 1)); amt += (streak - 0.5) * 0.7
    den = np.where(inside & (amt > 0.16), ink * (0.62 + 0.38 * np.clip(amt + 0.25, 0, 1)) * (0.86 + 0.14 * (q > 0.72)), 0)  # 가장자리에 먹이 고임
    A = INK[y0:y1, x0:x1]; t = TIME[y0:y1, x0:x1]; m = den > 0; t[m] = np.minimum(t[m], (t0 + (t1 - t0) * u)[m]); A[:] = 1 - (1 - A) * (1 - den)
def blot(x, y, r, t, ink=1.0, seed=0):  # 튄 먹방울
    X, Y = np.meshgrid(np.arange(W * S) / S - x - OX, np.arange(H * S) / S - y - OY); a = np.arctan2(Y, X); q = np.random.default_rng(seed + 90); k = 1 + sum(0.16 * np.sin(a * n + q.random() * 6.28) * q.random() for n in (2, 3, 5, 7)); m = np.hypot(X, Y) < r * k; INK[m] = np.maximum(INK[m], ink); TIME[m] = np.minimum(TIME[m], t)
# 차례: 왼 기둥 → 오른 기둥 → 들보 → 지붕(용마루 · 양 처마 · 기왓골) → 디딤돌
stroke([(35, 52), (36, 110), (34, 160), (35, 206)], 17, 0.00, 0.17, dry=0.5, seed=1, tail=0.9)
stroke([(165, 52), (164, 110), (166, 160), (165, 206)], 17, 0.17, 0.34, dry=0.55, seed=2, tail=0.9)
stroke([(6, 60), (60, 56), (140, 57), (196, 53)], 17, 0.34, 0.50, dry=0.75, seed=3, tail=0.45)
stroke([(70, 9), (100, 7), (134, 10)], 13, 0.50, 0.56, dry=0.3, seed=4, tail=1)
for i, sd in enumerate((-1, 1)):  # 휘어 올라가는 처마
    f = lambda x, y: (100 + sd * x, y)
    stroke([f(20, 10), f(48, 20), f(78, 31), f(104, 30), f(114, 20)], 9, 0.56 + i * 0.06, 0.63 + i * 0.06, dry=0.35, seed=5 + i, tail=0.16)
    stroke([f(4, 43), f(50, 43), f(88, 39), f(112, 27)], 10, 0.60 + i * 0.06, 0.68 + i * 0.06, dry=0.6, seed=7 + i, tail=0.12)
for k in range(11):  # 기왓골: 옅은 먹
    x = -75 + k * 15; stroke([(100 + x * 0.52, 14 + abs(x) * 0.05), (100 + x * 0.8, 26 + abs(x) * 0.03), (100 + x * 1.08, 41 - abs(x) * 0.05)], 4.6, 0.74 + k * 0.009, 0.80 + k * 0.009, ink=0.6, dry=0.5, seed=20 + k, tail=0.6)
stroke([(-4, 210), (70, 207), (150, 209), (206, 205)], 15, 0.90, 1.0, dry=0.9, seed=40, tail=0.3)
for i, (x, y, l) in enumerate([(24, 66, 20), (58, 64, 13), (143, 64, 17), (178, 62, 26), (182, 62, 9)]): stroke([(x, y), (x + 0.5, y + l * 0.6), (x, y + l)], 3.4, 0.5 + i * 0.03, 0.8 + i * 0.04, dry=0.1, seed=60 + i, tail=0.8)  # 흘러내린 먹
for i in range(46):
    e = R.integers(4); x, y = [(R.normal(8, 9), R.uniform(30, 210)), (R.normal(194, 9), R.uniform(20, 200)), (R.uniform(0, 200), R.normal(2, 7)), (R.normal(200, 10), R.normal(54, 10))][e]; blot(x, y, R.exponential(1.1) + 0.5, 0.3 + R.random() * 0.7, 0.9, i)
# 태극 (들보 한가운데): 먹과 여백
X, Y = np.meshgrid(np.arange(W * S) / S - 100 - OX, np.arange(H * S) / S - 57 - OY); r = np.hypot(X, Y); d1, d2 = np.hypot(X - 6.5, Y), np.hypot(X + 6.5, Y); yin = ((Y > 0) | (d1 < 6.5)) & ~(d2 < 6.5); yin = (yin & ~(d1 < 2)) | (d2 < 2); m = r < 17; INK[m] = 0.04; m = (r < 13) & yin; INK[m] = 0.97; m = (r < 16.5 + rough * 2) & (r > 13.6 + rough); INK[m] = 1; TIME[(r < 19)] = np.where(INK[r < 19] > 0.3, 0.72, 0.72)
# 번짐: 획 둘레로 옅게 스민 먹
def blur(a, n):
    k = np.ones(n) / n
    for _ in range(2): a = np.apply_along_axis(lambda q: np.convolve(q, k, "same"), 0, a); a = np.apply_along_axis(lambda q: np.convolve(q, k, "same"), 1, a)
    return a
bleed = blur(INK, 19) * (0.35 + 0.9 * rough); INK = np.maximum(INK, np.where(bleed > 0.11, bleed * 0.75, 0))
def down(a): return a.reshape(H, S, W, S).mean((1, 3))
d = down(INK); tm = TIME.reshape(H, S, W, S).min((1, 3)); miss = tm > 2  # 번진 자리는 옆 획이 지나간 조금 뒤
for _ in range(14):
    g = np.pad(tm, 1, constant_values=9); q = np.min([g[:-2, 1:-1], g[2:, 1:-1], g[1:-1, :-2], g[1:-1, 2:]], 0) + 0.015; tm = np.where(tm > 2, np.where(q < 2, q, tm), tm)
B4 = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 + 1 / 32; by = B4[np.arange(H)[:, None] % 4, np.arange(W)[None] % 4]
TONE = np.array([[168, 180, 184], [112, 124, 134], [66, 74, 88], [34, 38, 52], [14, 16, 26], [5, 5, 12]], "uint8")  # 먹의 짙고 옅음
lv = np.clip(np.floor((d - 0.10) * 6.4 + (by - 0.5) * 0.6), -1, 5).astype(int); img = np.zeros((H, W, 4), "uint8"); img[..., :3] = TONE[np.maximum(lv, 0)]; img[..., 3] = (lv >= 0) * 255; Image.fromarray(img).save(out + "/ink_gate.png")
Image.fromarray((np.clip(tm, 0, 1.02) * 250).astype("uint8")).save(out + "/ink_time.png")
# 먹구름 다섯: 둥근 덩이를 여럿 겹친 뒤 얼룩으로 가장자리를 흩뜨림. 위쪽은 번개에 비친 옅은 먹
for n in range(5):
    w, h = 124, 84; r = np.random.default_rng(100 + n); X, Y = np.meshgrid(np.arange(w * 2) / 2, np.arange(h * 2) / 2); f = np.zeros_like(X); wob = noise(w * 2, h * 2, 44, 5, 200 + n) - 0.5; wb2 = noise(w * 2, h * 2, 40, 5, 300 + n) - 0.5; top = np.full_like(X, -1.0)
    for i in range(15):
        a = r.uniform(-1, 1); cx, cy, rr = w / 2 + a * 40, h * 0.58 - (1 - a * a) * r.uniform(0, 20) + r.uniform(0, 8), r.uniform(11, 22) * (1.1 - abs(a) * 0.45); e = 1 - np.hypot(X - cx + wob * 34, (Y - cy + wb2 * 26) * 1.15) / rr; lift = (cy - (Y + wb2 * 20)) / rr; m = e > f; top[m] = lift[m]; f = np.maximum(f, e)
    f2 = f.reshape(h, 2, w, 2).mean((1, 3)); tp = top.reshape(h, 2, w, 2).mean((1, 3)); gr = noise(w, h, 12, 3, 400 + n); by2 = B4[np.arange(h)[:, None] % 4, np.arange(w)[None] % 4]
    v = 4.4 - np.clip(tp + 0.1, 0, 1) * 4.2 * np.clip(1.25 - f2 * 1.4, 0, 1) + (gr - 0.5) * 2.4 + (by2 - 0.5) * 0.8; C = np.array([[126, 142, 156], [78, 90, 108], [46, 54, 72], [27, 31, 47], [14, 16, 28], [7, 8, 17]], "uint8"); im = np.zeros((h, w, 4), "uint8"); im[..., :3] = C[np.clip(v, 0, 5).astype(int)]; im[..., 3] = (f2 > 0.1 + (by2 - 0.5) * 0.14) * 255; Image.fromarray(im).save(f"{out}/ink_cloud_{n}.png")
# 문 뒤의 옅은 안개 (먹이 보이게 하는 한지 빛)
w, h = 300, 288; X, Y = np.meshgrid((np.arange(w) - w / 2) / (w / 2), (np.arange(h) - h / 2) / (h / 2)); nz = noise(w, h, 62, 5, 77); e = 1.12 - np.hypot(X * 1.02, Y * 1.0) + (nz - 0.5) * 1.1; by3 = B4[np.arange(h)[:, None] % 4, np.arange(w)[None] % 4]; e = np.minimum(e, 2.6 * (1 - np.maximum(abs(X), abs(Y)))); lv = np.floor(np.clip(e, 0, 0.8) / 0.8 * 4 + by3).astype(int); im = np.zeros((h, w, 4), "uint8"); im[..., :3] = (196, 210, 212); im[..., 3] = np.array([0, 44, 96, 150, 196], "uint8")[np.clip(lv, 0, 4)]; Image.fromarray(im).save(out + "/ink_mist.png")
# 한 장으로: 구름 다섯(윗줄) · 문 · 그리는 차례 · 안개
o = Image.new("RGBA", (620, 84 + 288)); [o.paste(Image.open(f"{out}/ink_cloud_{i}.png"), (i * 124, 0)) for i in range(5)]
o.paste(Image.open(out + "/ink_gate.png"), (0, 84)); t = Image.open(out + "/ink_time.png").convert("RGB"); t.putalpha(255); o.paste(t.crop((0, 0, 248, 250)), (248, 84)); o.save(out + "/ink_sheet.png")
Image.open(out + "/ink_mist.png").save(out + "/mist_sheet.png")
s = Image.new("RGBA", (800, 84 + 288)); s.paste(o, (0, 0)); s.paste(Image.open(out + "/ink_mist.png"), (500, 84)); s.save(out + "/ink.webp", lossless=True, quality=100, method=6)
