# 천풍(회오리의 완성형)의 폭풍 토네이도: 깔때기 · 먹구름 · 흙먼지를 네 배 크기로 입체 계산해서 그린 뒤 도트로 줄임
# - 몸통은 원뿔 겉면의 각도와 높이로 바람 결을 입혀서 돌림 → 가운데는 빠르고 가장자리는 느려 진짜 도는 것처럼 보임. 열두 장면이 이어짐
# assets/pixel/storm.webp: 가로 12장면 · 세로는 크기 넷(SIZES). 바닥 가운데 = 칸의 (폭 / 2, 높이 - FOOT)
# assets/pixel/storm_big.webp: 진화 카드 그림 (점 하나 = 2px)
# 쓰기: python3 tools/storm_dots.py
import os, sys
os.environ["OPENBLAS_NUM_THREADS"] = "1"
import numpy as np
from PIL import Image
D, N, K, FOOT, SYM = "assets/pixel/", 12, 4, 24, 3
SIZES = [(72, 92, 0.46), (152, 184, 1.0), (186, 222, 1.24), (222, 260, 1.48)]  # 칸 폭 · 높이 · 배
PAL = np.array([(0, 0, 0), (11, 15, 34), (25, 38, 68), (41, 68, 100), (68, 110, 138), (118, 170, 182), (188, 232, 224), (247, 255, 251),   # 1~7 바람
                (15, 13, 33), (33, 30, 62), (55, 54, 94), (88, 92, 134), (138, 150, 184), (198, 212, 228),                              # 8~13 먹구름
                (36, 27, 38), (76, 58, 66), (126, 102, 100), (182, 158, 140)], np.uint8)                                              # 14~17 흙먼지
TAU = np.pi * 2
rng = np.random.default_rng(7)
LAT = [rng.random((97, 64)).astype(np.float32) for _ in range(6)]

def smooth(t): return t * t * (3 - 2 * t)
def noise(i, a, per, h, fh):  # a = 각도(한 바퀴 1, SYM 번 되풀이) · per = 되풀이 한 번의 칸 수 · fh = 높이 칸 수
    L = LAT[i]; u = a * SYM * per; v = h * fh; u0 = np.floor(u).astype(int); v0 = np.floor(v).astype(int); fu, fv = smooth(u - u0), smooth(v - v0)
    g = lambda x, y: L[y % 97, x % per]
    return (g(u0, v0) * (1 - fu) + g(u0 + 1, v0) * fu) * (1 - fv) + (g(u0, v0 + 1) * (1 - fu) + g(u0 + 1, v0 + 1) * fu) * fv

def rad(h, s): h = np.clip(h, 0, 1.15); return s * (5.5 + 6 * np.exp(-h * 18) + 42 * h ** 2.1 + 4.5 * np.sin(h * 10 + 0.4) * h * (1 - h * 0.5))
def mid(h, s): return s * (11 * np.sin(h * 5.4 + 0.2) * np.clip(h * 1.7, 0, 1) * (1 - 0.45 * h))

def swirl(img, X, Y, cx, cy, a, sq, tall, n, base, top, u, turn, part, rag, seed):
    # 나선으로 찢어지는 구름 · 먼지: 들쭉날쭉한 판을 아래에서 위로 겹침. part = 몸통보다 뒤(-1) · 앞(1)
    lim = a * sq * 1.5 + tall; y0, y1 = np.searchsorted(Y[:, 0], [cy - (lim if part <= 0 else tall), cy + (lim if part >= 0 else tall)]); x0, x1 = np.searchsorted(X[0], [cx - a * 1.5, cx + a * 1.5]); img, X, Y = img[y0:y1, x0:x1], X[y0:y1, x0:x1], Y[y0:y1, x0:x1] # 그 언저리만
    for k in range(n):
        z = k / (n - 1); px, py = X - cx, (Y - cy + tall * (z - 0.5)) / sq; r = np.hypot(px, py) / a; on = r < 1.5
        if part: on &= py * part >= 0
        t = np.arctan2(py, px) / TAU - u * turn / SYM; arm = t - r * 0.34 + z * 0.05 # 팔이 뒤로 감김
        e1, e2 = noise(seed, arm, 3, z * 0.37 + 0.1, 9), noise(seed + 1, arm, 8, z * 0.61 + r * 0.5, 7)
        R = (0.56 + 0.44 * np.sin(np.pi * (0.16 + 0.72 * z))) * (1 - rag + rag * (1.5 * e1 + 0.75 * e2)); on &= r < R
        g = noise(seed, arm, 5, r, 11) * 0.55 + noise(seed + 1, arm, 11, r, 17) * 0.45; rim = np.clip((r / np.maximum(R, 1e-3) - 0.8) * 5, 0, 1)
        v = 0.06 + 0.5 * z + (g - 0.5) * 1.05 + 0.26 * rim * (-px / a * 0.8 - py / a * 0.5 + 0.35) - 0.16 * (px / a); img[on] = (base + np.clip((v * (top + 1)).astype(int), 0, top))[on]

def frame(i, w, hh, s, H=0, foot=FOOT):
    u = i / N; X, Y = np.meshgrid((np.arange(w * K, dtype=np.float32) + 0.5) / K, (np.arange(hh * K, dtype=np.float32) + 0.5) / K); img = np.zeros(X.shape, np.uint8)
    cx, yb, q = w / 2, hh - foot, 0.3; H = H or hh - foot - 30 * s
    ct, cl, du = yb - H * 1.0, (64 * s, 0.25, 21 * s, 9, 8, 5), (27 * s, 0.4, 9 * s, 5, 14, 3)
    swirl(img, X, Y, cx, yb - 5 * s, *du, u, 2, -1, 0.85, 2); swirl(img, X, Y, cx + mid(1, s), ct, *cl, u, 1, -1, 0.62, 4)
    # 몸통: 그 점에 보이는 앞쪽 겉면의 높이 h 를 찾음
    h = (yb - Y) / H
    for _ in range(7):
        R = rad(h, s); dx = X - cx - mid(h, s); h = (yb - Y + q * np.sqrt(np.clip(R * R - dx * dx, 0, None))) / H
    R = rad(h, s); dx = X - cx - mid(h, s); e = dx / R; th = np.arcsin(np.clip(e, -1, 1)) / TAU; ok = (h > -0.01) & (h < 1.08)
    spin = lambda k: th - u * k / SYM + h * 0.9
    n1 = noise(0, spin(2), 3, h, 26); n2 = noise(1, spin(1), 4, h, 46); n3 = noise(2, spin(2), 7, h, 84); n4 = noise(3, spin(1), 2, h, 9)
    lo = np.clip(1 - h * 2.3, 0, 1); m1, m2 = noise(5, spin(2) + h * 0.5, 1, h, 21), noise(0, spin(2) + h * 0.5, 2, h, 37); n1 = n1 * (1 - lo) + m1 * lo; n2 = n2 * (1 - lo) + m2 * lo; n3 = n3 * (1 - lo) + (m1 * 0.6 + m2 * 0.4) * lo # 가는 아래쪽은 결을 길게
    v = n1 * 0.42 + n2 * 0.3 + n3 * 0.2 + n4 * 0.28; v = (v - 0.34) * 1.75 + 0.3 * np.cos((th * TAU) + 0.75) - 0.26 - 0.12 * h
    edge = 0.86 + 0.3 * (n2 * 0.5 + n3 * 0.5); body = ok & (np.abs(e) < np.minimum(edge, 1.0)); hole = (n1 * 0.5 + n2 * 0.5 < 0.24) & (np.abs(e) > 0.35)
    c = 1 + np.clip((v * 7.2).astype(int), 0, 6); img[body] = np.where(hole, 1, c)[body]
    # 몸통 밖으로 찢겨 나가는 바람 가닥
    a = X - cx - mid(h, s); far = np.abs(a) / R; wv = noise(4, np.sign(a) * 0.17 + far * 0.1 - u * 2 / SYM, 5, h - (far - 1) * 0.07 + (a > 0) * 0.37, 40); wisp = ok & (far >= 0.95) & (far < 1.5 + 0.25 * np.sin(h * 20)) & (wv > 0.7 + (far - 1) * 0.35) & (h > 0.06) & (h < 0.95); img[wisp] = np.where(wv > 0.86, 5, 4)[wisp]
    swirl(img, X, Y, cx, yb - 5 * s, *du, u, 2, 1, 0.85, 2); swirl(img, X, Y, cx + mid(1, s), ct, *cl, u, 1, 1, 0.62, 4)
    # 줄이기: 네모 칸마다 가장 많은 색 (평균을 내지 않음)
    B = img.reshape(hh, K, w, K).transpose(0, 2, 1, 3).reshape(hh, w, K * K); cnt = np.stack([(B == c).sum(2) for c in range(len(PAL))], 2); full = cnt[:, :, 0] <= K * K // 2; cnt[:, :, 0] = 0; o = np.where(full, cnt.argmax(2), 0)
    # 외톨이 점 지우기 · 바깥에 어두운 한 칸
    p = np.pad(o > 0, 1); near = p[:-2, 1:-1].astype(int) + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]; o[(o > 0) & (near == 0)] = 0
    p = np.pad(o > 0, 1); near = p[:-2, 1:-1].astype(int) + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]; o[(o == 0) & (near >= 1)] = 1
    return o

def rgba(o): return Image.fromarray(np.dstack([PAL[o], np.where(o > 0, 255, 0).astype(np.uint8)]), "RGBA")
if __name__ == "__main__":
    from multiprocessing import Pool
    with Pool(4) as pool: F = pool.starmap(frame, [(i, *z) for z in SIZES for i in range(N)])
    W = max(s[0] for s in SIZES) * N; sheet = Image.new("RGBA", (W, sum(s[1] for s in SIZES))); y = 0
    for w, h, s in SIZES:
        for i in range(N): sheet.paste(rgba(F.pop(0)), (i * w, y))
        y += h
    sheet.save((sys.argv[1] if len(sys.argv) > 1 else D) + "storm.webp", lossless=True, quality=100, method=4); print(sheet.size)
    big = Image.new("RGBA", (260, 104)) # 카드 그림: 큰 것 하나 · 양옆에 새끼 둘 · 둘레를 도는 빛 부적
    for x, n in ((14, 1), (174, 7)): big.alpha_composite(sheet.crop((n * 72, 0, n * 72 + 72, 92)), (x, 12))
    def ward(cx, cy, w, a):
        im = Image.new("RGBA", (w, 17), (255, 160, 40, 110)); px = im.load()
        for yy in range(17):
            for xx in range(w):
                if yy in (0, 16) or xx in (0, w - 1): px[xx, yy] = (255, 226, 122, 255)
        for gx, gy, gw, gh in ((5, 3, 1, 11), (3, 4, 5, 1), (3, 7, 5, 1), (2, 10, 7, 1), (3, 12, 1, 2), (7, 12, 1, 2)):
            for yy in range(gy, gy + gh):
                for xx in range(round(gx * w / 11), max(round(gx * w / 11) + 1, round((gx + gw) * w / 11))): px[xx, yy] = (255, 255, 255, 255)
        im.putalpha(im.getchannel("A").point(lambda v: int(v * a))); big.alpha_composite(im, (cx - w // 2, cy - 8))
    for v in ((104, 62, 8, .6), (163, 40, 5, .6)): ward(*v)
    big.alpha_composite(rgba(frame(2, 130, 110, 0.6, 0, 15)).crop((0, 3, 130, 107)), (65, 0))
    for v in ((95, 44, 5, 1), (112, 74, 11, 1), (150, 64, 11, 1), (168, 84, 8, .9)): ward(*v)
    big.save((sys.argv[1] if len(sys.argv) > 1 else D) + "storm_big.webp", lossless=True)
