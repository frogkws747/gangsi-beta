"""
완성 스킬 그림 만들기: (옛) 구천대종의 종 · 설화만개의 얼음 연꽃 · 업화륜의 불바퀴 · 천뢰의 용머리 · 천장부의 글자 → assets/pixel/evo.webp + 자리표
- 작은 입체를 크게(4배) 그려 빛을 계산하고, 색을 먼저 줄인 뒤 칸마다 가장 많은 색을 골라 줄임 (평균으로 줄이면 뭉개짐)
- 용머리 모양은 Noto Emoji 의 용 (Apache License 2.0), 글자는 Yuji Boku 붓글씨 (SIL Open Font License) 를 도트로 바꾼 것. 나머지는 계산으로 만듦
쓰는 법: python3 tools/evo_dots.py <용 그림 png> <글꼴 ttf> <나올 폴더>
"""
import sys, json, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont
K = 4
B4 = np.array([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]).reshape(4, 4) / 16.0 - 0.5
L = np.array([-0.5, -0.45, 0.74]); L = L / np.linalg.norm(L)  # 빛은 왼쪽 위 앞에서

class Pic:
    """w×h 도트. 입체 점 (X 오른쪽, Y 앞쪽, Z 위) → 화면. ey = 바닥이 납작해 보이는 정도"""
    def __init__(s, w, h, ox, oy, ey=0.6):
        s.w, s.h, s.ox, s.oy, s.ey, s.ez = w, h, ox, oy, ey, math.sqrt(1 - ey * ey)
        s.z = np.full((h * K, w * K), -1e9); s.c = np.zeros((h * K, w * K), int)  # 0 = 빈칸, 1~ = 색 번호
    def at(s, p): return ((s.ox + p[0]) * K, (s.oy + p[1] * s.ey - p[2] * s.ez) * K, p[1] * s.ez + p[2] * s.ey)
    def tri(s, a, b, c, ink, n=None):
        """ink(u,v,밝기) → 색 번호. 밝기 = 면의 방향과 빛"""
        A, B, C = map(np.array, (a, b, c)); N = np.cross(B - A, C - A).astype(float); m = np.linalg.norm(N)
        if m < 1e-9: return
        N /= m; view = np.array([0, s.ez, s.ey]); N = N if N @ view > 0 else -N; lum = float(N @ L) if n is None else n
        P = [s.at(q) for q in (a, b, c)]; x0 = max(0, int(min(p[0] for p in P))); x1 = min(s.w * K - 1, int(max(p[0] for p in P)) + 1); y0 = max(0, int(min(p[1] for p in P))); y1 = min(s.h * K - 1, int(max(p[1] for p in P)) + 1)
        if x1 < x0 or y1 < y0: return
        Y, X = np.mgrid[y0:y1 + 1, x0:x1 + 1] + 0.5; (ax, ay, az), (bx, by, bz), (cx, cy, cz) = P; d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
        if abs(d) < 1e-9: return
        u = ((by - cy) * (X - cx) + (cx - bx) * (Y - cy)) / d; v = ((cy - ay) * (X - cx) + (ax - cx) * (Y - cy)) / d; w = 1 - u - v
        z = u * az + v * bz + w * cz; on = (u >= 0) & (v >= 0) & (w >= 0) & (z > s.z[y0:y1 + 1, x0:x1 + 1]); q = ink(u, v, lum, X, Y)
        on &= q > 0; s.z[y0:y1 + 1, x0:x1 + 1][on] = z[on]; s.c[y0:y1 + 1, x0:x1 + 1][on] = np.broadcast_to(q, on.shape)[on]
    def small(s, pal, line=None, keep=7):
        """칸마다 가장 많은 색 → RGBA. line = 바깥 테두리 색"""
        c = s.c.reshape(s.h, K, s.w, K).swapaxes(1, 2).reshape(s.h, s.w, K * K); n = len(pal) + 1; cnt = np.stack([(c == i).sum(-1) for i in range(n)], -1); fill = (K * K - cnt[..., 0]) >= keep
        best = cnt[..., 1:].argmax(-1); out = np.zeros((s.h, s.w, 4), np.uint8); P = np.array(pal, np.uint8); out[fill, :3] = P[best[fill]]; out[fill, 3] = 255
        if line is not None: outline(out, line)
        return out

def outline(o, c):
    a = o[..., 3] > 0; p = np.pad(a, 1); e = (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]) & ~a; o[e] = (*c, 255)
def hexes(t): return [tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) for h in t.split()]
def dith(X, Y): return B4[(Y.astype(int) // K) % 4, (X.astype(int) // K) % 4]

# ---------- (옛) 구천대종 (이제 여래신장, tools/palm_dots.py): 우리 범종 (용뉴 · 음통 · 상대 · 연곽과 아홉 유두 · 비천 · 당좌 · 여덟 모 난 아랫단) ----------
BRONZE = hexes('1a0f0a 3a2312 5c3a18 84561f ac7a2c d2a13e efcb64 fff0ae') + hexes('0d2a26 1f5a4a 3f8f70')  # 뒤 셋 = 푸른 녹
def bell(tilt, lit):
    W, H = 104, 128; p = Pic(W, H, 52, 116, 0.42); R0 = 35.0; HT = 82.0; N = 150; M = 96
    def prof(h): # 아래가 살짝 오므라든 항아리 꼴
        return R0 * (0.70 + 0.30 * math.sin(min(1, h_ / 0.62) * math.pi / 2)) if (h_ := 1 - h) < 0.999 and h_ < 0.9 else R0 * (1.0 - 0.02 * max(0, (h_ - 0.9) * 10))
    def rad(h, t): r = prof(h) * (1 if h < 0.93 else math.sqrt(max(0.02, 1 - ((h - 0.93) / 0.07) ** 2 * 0.55))); return r + (1.6 * abs(math.sin(4 * t)) * max(0, 1 - h / 0.07) if h < 0.07 else 0)
    ct, st = math.cos(tilt), math.sin(tilt)
    def pt(h, t): r = rad(h, t); x, y, z = math.cos(t) * r, math.sin(t) * r, h * HT; dz = z - HT - 14; return (x * ct + dz * st, y, HT + 14 - x * st + dz * ct)
    def tex(h, t): # 면에 새긴 무늬: 더 밝게(+) 어둡게(-), 2 = 푸른 녹
        t = t % (2 * math.pi); q = 0.0; g = 0
        if h < 0.13: q += 0.16 * math.sin(t * 20) * (0.03 < h < 0.10) + (0.35 if 0.105 < h < 0.13 or h < 0.018 else 0)  # 하대
        if 0.84 < h < 0.94: q += 0.18 * math.sin(t * 24 + (h * 60)) + (0.35 if h < 0.855 or h > 0.925 else 0)  # 상대
        for k in range(4): # 연곽 넷, 저마다 유두 아홉
            d = (t - (k * math.pi / 2 + math.pi / 4) + math.pi) % (2 * math.pi) - math.pi
            if abs(d) < 0.40 and 0.60 < h < 0.82:
                if abs(d) > 0.34 or h < 0.625 or h > 0.797: q += 0.32
                else:
                    a = (d / 0.2 + 0.5) % 1 - 0.5; b = ((h - 0.71) / 0.055 + 0.5) % 1 - 0.5; rr = math.hypot(a, b); q += 0.55 if rr < 0.22 else -0.25 if rr < 0.36 else -0.08
        for k in range(4): # 앞뒤 당좌(연꽃) · 옆 비천(구름 자락)
            d = (t - k * math.pi / 2 + math.pi) % (2 * math.pi) - math.pi; y = (h - 0.36) * HT / R0
            if k % 2: # 당좌
                rr = math.hypot(d, y); an = math.atan2(y, d); e = 0.30 + 0.05 * abs(math.sin(an * 4))
                if rr < e: q += 0.5 if rr < 0.09 else -0.3 if rr < 0.12 else 0.3 * abs(math.sin(an * 4)) if rr < e - 0.05 else 0.42
            else:
                w = math.sin(d * 7 + y * 5) * 0.14; 
                if abs(d) < 0.42 and abs(y - w - 0.02) < 0.06: q += 0.45
                if math.hypot(d + 0.05, y - 0.12) < 0.09 or abs(d + 0.28 - y * 0.7) < 0.05 and -0.28 < y < 0.1: q += 0.45
        s = math.sin(t * 5 + h * 13) + math.sin(t * 11 - h * 29) * 0.7 + math.sin(t * 3 + h * 47) * 0.5
        if s > 1.7 and h < 0.9: g = 1
        return q, g
    def face(h0, h1, t0, t1, flat=None):
        a, b, c, d = pt(h0, t0), pt(h0, t1), pt(h1, t1), pt(h1, t0); tm = (t0 + t1) / 2; hm = (h0 + h1) / 2; q, g = tex(hm, tm) if flat is None else (flat, 0)
        nx, ny = math.cos(tm), math.sin(tm); nz = 0.55 if h0 > 0.93 else 0.10; nn = np.array([nx * ct + nz * st, ny, nz]); nn /= np.linalg.norm(nn); lum = max(0, float(nn @ np.array([-0.62, 0.62, 0.48]))); rim = max(0, nx * 0.9 - 0.55) * 0.9; spec = max(0, lum - 0.84) * 2.6
        v = 0.6 + lum * 4.1 + q * (2.5 + lum * 1.2) + spec + rim + (1.5 if lit else 0)
        def ink(u, w, l, X, Y):
            i = np.clip(np.floor(v + dith(X, Y) * 0.5), 0, 7).astype(int) + 1
            if g and not lit: i = np.where(i < 6, np.clip(9 + (i - 1) // 2, 9, 11), i)
            return i
        p.tri(a, b, c, ink); p.tri(a, c, d, ink)
    for i in range(M):
        for j in range(N): face(i / M, (i + 1) / M, j / N * 2 * math.pi, (j + 1) / N * 2 * math.pi)
    for j in range(N): # 천판 (머리 위 판)
        for k in range(4):
            t0, t1 = j / N * 2 * math.pi, (j + 1) / N * 2 * math.pi; R1 = rad(1.0, 0); f = lambda r_, t: (math.cos(t) * r_ * ct + (HT + 4 * (1 - r_ / R1) - HT - 14) * st, math.sin(t) * r_, HT + 14 - math.cos(t) * r_ * st + (4 * (1 - r_ / R1) - 14) * ct)
            a, b, c, d = f(R1 * k / 4, t0), f(R1 * k / 4, t1), f(R1 * (k + 1) / 4, t1), f(R1 * (k + 1) / 4, t0); v = 4.3 + (1.0 if k == 3 else 0) - 0.5 * math.cos(t0) + (1.4 if lit else 0) + 0.6 * math.sin(t0 * 12) * (k == 2)
            ink = lambda u, w, l, X, Y, v=v: np.clip(np.floor(v + dith(X, Y) * 0.5), 0, 7).astype(int) + 1
            p.tri(a, b, c, ink); p.tri(a, c, d, ink)
    def blob(path, r0, r1, up=0.0): # 용뉴와 음통: 이어진 공
        n = len(path)
        for i, (x, y, z) in enumerate(path):
            r = r0 + (r1 - r0) * i / (n - 1); dz = z - 14 + HT + 14 - (HT + 14); zz = HT + z; dz = zz - HT - 14; x, zz = x * ct + dz * st, HT + 14 - x * st + dz * ct; cx, cy, cz = p.at((x, y, zz)); Y, X = np.mgrid[int(max(0, cy - r * K)):int(min(H * K, cy + r * K + 1)), int(max(0, cx - r * K)):int(min(W * K, cx + r * K + 1))]
            dx, dy = (X - cx) / (r * K), (Y - cy) / (r * K); rr = dx * dx + dy * dy; on = (rr < 1) & (cz + 3 > p.z[Y, X]); nzv = np.sqrt(np.maximum(0, 1 - rr)); l = np.maximum(0, -dx * 0.55 - dy * 0.6 + nzv * 0.55); v = np.clip(np.floor(0.8 + l * 5.6 + up + (1.4 if lit else 0) + dith(X, Y) * 0.8), 0, 7).astype(int) + 1
            p.c[Y[on], X[on]] = v[on]; p.z[Y[on], X[on]] = cz + 3
    blob([(9, -2, z) for z in range(0, 17, 1)], 4.2, 4.6)  # 음통
    blob([(-15 + 2 * math.sin(k / 22 * 3), 0, 0 + k) if k < 6 else (-15 + 15 * (1 - math.cos((k - 6) / 20 * math.pi)) , 0, 6 + 11 * math.sin((k - 6) / 20 * math.pi)) for k in range(0, 27)], 4.4, 3.4, 0.4)  # 용 모양 고리
    blob([(-17, 1, 5), (-19.5, 1.5, 4), (-21, 2, 2.5)], 3.8, 2.6, 0.6); blob([(-14, 1, 11), (-12, 1, 15), (-9, 1, 17.5)], 1.5, 0.9, 1.5)  # 용머리와 뿔
    return p.small(BRONZE, (10, 6, 8))

# ---------- 설화만개: 모난 얼음 꽃잎 ----------
ICE = hexes('0c1c3c 173a6c 2460a0 3a8ed0 66bdf0 9fe0ff d4f4ff ffffff')
def lotus(open_, grow, crack=0, seed=5):
    W, H = 176, 128; p = Pic(W, H, 88, 84, 0.62); rng = np.random.RandomState(seed); cr = []
    def petal(a, r0, ln, wd, lift, curl, tone):
        """a 방향, r0 에서 시작해 길이 ln. lift = 서 있는 각(0 누움 ~ 1.5 곧추섬)"""
        ca, sa = math.cos(a), math.sin(a); S = []; x, z, an = r0, 0.0, lift; n = 5
        for i in range(n + 1):
            k = i / n; w = wd * (0.42 + 0.95 * math.sin(math.pi * min(1, k * 0.86 + 0.14)) ** 0.85) * (1 - 0.15 * k) if i < n else 0; S.append((x, z, w)); x += math.cos(an) * ln / n; z += math.sin(an) * ln / n; an += curl / n
        def q(s, side, sink): x, z, w = s; return ((ca * (x - sink * 0) - sa * w * side), (sa * x + ca * w * side), z + sink)
        for i in range(n):
            A, B = S[i], S[i + 1]; ridge = 3.2 * grow; ra, rb = ridge * (1 - i / n * 0.4), ridge * (1 - (i + 1) / n * 0.4) if i < n - 1 else 0
            for sd in (-1, 1):
                a0, a1, b1, b0 = q(A, 0, -ra), q(A, sd, ra * 0.6), q(B, sd, rb * 0.6), q(B, 0, -rb)
                N = np.cross(np.array(a1) - a0, np.array(b0) - a0).astype(float); N /= np.linalg.norm(N) + 1e-9; N = N if N[2] > 0 or abs(N[2]) < 0.05 and N[1] > 0 else -N; l = max(0, float(N @ L)); tip = i / (n - 1)
                v = 0.7 + l * 3.6 + tip * 2.0 + tone + (0.9 if (i + (sd > 0)) % 2 else 0)
                def ink(u, w, lm, X, Y, v=v, sd=sd):
                    i_ = np.clip(np.floor(v + dith(X, Y) * 0.75), 0, 7).astype(int) + 1; return i_
                def edge(u, w, lm, X, Y, v=v): # 바깥 가장자리는 하얀 빛
                    i_ = np.clip(np.floor(v + dith(X, Y) * 0.75), 0, 7).astype(int) + 1; return np.where(u < 0.16, np.maximum(i_, 7), i_)
                p.tri(a0, a1, b1, edge if True else ink); p.tri(a0, b1, b0, ink)
    g = grow
    for k in range(9): petal(k / 9 * 2 * math.pi + 0.17, 6 * g, 72 * g, 15 * g, 1.35 - 1.22 * open_, 0.30 * open_, -0.9)
    for k in range(8): petal((k + 0.5) / 8 * 2 * math.pi, 5 * g, 56 * g, 13.5 * g, 1.45 - 0.80 * open_, 0.35 * open_, 0.2)
    for k in range(7): petal(k / 7 * 2 * math.pi + 0.3, 3 * g, 42 * g, 11 * g, 1.5 - 0.42 * open_, 0.25 * open_, 1.0)
    for k in range(5): petal(k / 5 * 2 * math.pi, 1.5 * g, 30 * g, 6 * g, 1.56 - 0.1 * open_, 0.0, 1.8)
    o = p.small(ICE, (8, 18, 48))
    if crack: # 깨지기 직전: 꽃잎을 가로지르는 하얀 금
        im = Image.fromarray(o); d = ImageDraw.Draw(im); a = np.array(im)[..., 3] > 0
        for k in range(5 * crack):
            x, y, an = 88 + rng.uniform(-14, 14), 62 + rng.uniform(-12, 14), rng.uniform(0, 6.28)
            for _ in range(7):
                X, Y = x + math.cos(an) * 8, y + math.sin(an) * 5.5; d.line((x, y, X, Y), fill=(255, 255, 255, 255)); x, y = X, Y; an += rng.uniform(-0.8, 0.8)
        o = np.array(im); o[~a] = 0
    return o

# ---------- 업화륜의 불바퀴: 태극이 박힌 레코드판에 불 톱니 ----------
FIRE = hexes('14060c 2a0a10 501018 8c1a18 cc3418 f2641c ffa030 ffd860 fff6c8') + hexes('0e0a14 241a2a 4a3646')
def wheel(f, n=8):
    W = 58; p = Pic(W, W, W / 2, W / 2, 1.0); Y, X = (np.mgrid[0:W * K, 0:W * K] + 0.5) / K - W / 2; r = np.hypot(X, Y); a = np.arctan2(Y, X); ro = f / n * 2 * math.pi / 2
    # 불 톱니: 도는 반대쪽으로 휘어 눕는 불꽃 여덟
    t = ((a - ro + (r - 15) * 0.065) / (2 * math.pi) * 8) % 1; t2 = ((a - ro * 1 + (r - 15) * 0.09 + 0.35) / (2 * math.pi) * 16) % 1; h = 15 + 13 * (1 - t) ** 1.5 * (0.85 + 0.15 * np.sin(a * 3 + f)); h2 = 15 + 7 * (1 - t2) ** 1.4; h = np.maximum(h, h2); k = (r - 14) / np.maximum(0.5, h - 14)
    c = np.zeros_like(r, int); D = dith((X + W / 2) * K, (Y + W / 2) * K); on = (r >= 14) & (r < h); c[on] = np.clip(np.floor(8.6 - k[on] * 5.4 + D[on] * 1.1), 3, 8).astype(int) + 1
    d = r < 16; g = (np.floor(r * 1.0) % 2) * 0.9; sh = np.abs(np.cos(a - 2.3)) ** 6; v = np.clip(np.floor(9.1 + g + sh * 1.6 + D * 0.6), 9, 11); c[d] = v[d].astype(int) + 1; rim = (r >= 14.6) & (r < 16); c[rim] = 8
    # 태극 (빨강 · 금)
    q = r < 8.2; A = a - ro * 1; x, y = np.cos(A) * r, np.sin(A) * r; up = np.where(np.hypot(x - 4, y) < 4, False, np.where(np.hypot(x + 4, y) < 4, True, y < 0)); up = np.where(np.hypot(x - 4, y) < 1.25, True, np.where(np.hypot(x + 4, y) < 1.25, False, up)); c[q] = np.where(up, 5, 8)[q] + 0; ring = (r >= 7.6) & (r < 8.8); c[ring] = 2
    p.c = c; return p.small(FIRE, (16, 4, 10), 8)

# ---------- 천뢰의 용머리 ----------
BOLT = hexes('070a24 141a5c 2338b8 3f6cff 6fa6ff a8dcff e8fbff ffffff ffe06a ff4f8a')
def dragon(src, size=8.8, n=9):
    """옆모습 용(왼쪽을 봄)에서 머리와 갈기만 → 번개 빛깔 → 크게 돌린 뒤 줄임. 위로 90도 ~ 아래로 90도 아홉 방향. 가운데 = 목이 몸통에 붙는 자리"""
    im = Image.open(src).convert('RGBA').crop((100, 0, 900, 640)); m = Image.new('L', im.size); ImageDraw.Draw(m).polygon([(70, 20), (790, 20), (790, 440), (745, 462), (690, 470), (668, 528), (590, 572), (520, 580), (470, 572), (430, 548), (385, 590), (285, 580), (205, 515), (180, 498), (70, 445)], fill=255)
    a = np.array(im).astype(int); on = (a[..., 3] > 128) & (np.array(m) > 0); r, g, b = a[..., 0], a[..., 1], a[..., 2]; lum = (r * 0.3 + g * 0.6 + b * 0.1); Y, X = np.mgrid[0:640, 0:800]; D = B4[(Y // 8) % 4, (X // 8) % 4]; c = np.zeros((640, 800), int)
    skin = (r < 30) & (g > 150); mane = (r < 75) & (g < 175) & ~skin & (X > 240); dark = (r < 60) & (g < 60); pale = (r > 100) & (g > 200) & (b > 100) & (b < 200); olive = (r > 150) & (g > 180) & (b < 110); horn = (r > 230) & (g > 150) & (b < 90); red = (r > 180) & (g < 90); white = (r > 240) & (g > 240) & (b > 240)
    q = np.zeros((640, 800)); q[skin] = (3.2 - (Y[skin] - 230) / 190.0 + D[skin] * 0.7); q[mane] = 1.0 + (lum[mane] - 60) / 46.0 + D[mane] * 0.9
    body = skin | mane; c[body] = np.clip(np.round(q[body]), 1, 5).astype(int) + 1; c[pale] = 7; c[olive] = 6; c[horn] = 9; c[white] = 8; c[red] = 10; c[dark & (X < 200)] = 1; c[dark & (X > 250)] = 9; c[dark & (X > 302) & (X < 322)] = 1
    c[~on] = 0; out = []; W = 172; px, py = 655, 430
    for i in range(n):
        t = -(i - (n - 1) / 2) * math.pi / (n - 1); YY, XX = (np.mgrid[0:W * K, 0:W * K] + 0.5) / K - W / 2; u, v = XX * size, YY * size; sx = (px + u * math.cos(t) - v * math.sin(t)).astype(int); sy = (py + u * math.sin(t) + v * math.cos(t)).astype(int); ok = (sx >= 0) & (sx < 800) & (sy >= 0) & (sy < 640)
        p = Pic(W, W, W / 2, W / 2); p.c[ok] = c[sy[ok], sx[ok]]; out.append(p.small(BOLT, (6, 8, 30), 7))
    return out
def main():
    src, font, out = sys.argv[1:4]; R = {}; pics = []
    def add(name, arr):
        R.setdefault(name, [arr.shape[1], arr.shape[0], []]); pics.append((name, arr))
    from multiprocessing import Pool
    with Pool(4) as pool: bells = pool.starmap(bell, [(t, l) for l in (0, 1) for t in (-0.11, -0.055, 0, 0.055, 0.11)])
    for a in bells: add('bell', a)
    for o, g, c in ((0.0, 0.34, 0), (0.18, 0.55, 0), (0.45, 0.78, 0), (0.78, 0.95, 0), (1.0, 1.04, 0), (0.94, 1.0, 0), (0.94, 1.0, 1), (0.94, 1.0, 3)): add('lotus', lotus(o, g, c))
    for f in range(8): add('wheel', wheel(f))
    F = ImageFont.truetype(font, 38 * 4)
    for ch in '急急如律令勅': # 붓글씨: 크게 쓴 뒤 줄임 (하얀 글자)
        m = Image.new('L', (40 * 4, 40 * 4)); ImageDraw.Draw(m).text((80, 80), ch, font=F, fill=255, anchor='mm'); a = np.array(m).reshape(40, 4, 40, 4).mean((1, 3)) > 105; o = np.zeros((40, 40, 4), np.uint8); o[a] = 255; add('word', o)
    for a in dragon(src): add('dragon', a)
    # 빈 둘레를 잘라 한 장에 차곡차곡
    x = y = row = 0; W = 1000; spots = []
    for name, a in pics:
        ys, xs = np.where(a[..., 3] > 0); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; w, h = int(x1 - x0), int(y1 - y0)
        if x + w > W: x, y, row = 0, y + row + 1, 0
        spots.append((a[y0:y1, x0:x1], x, y)); R[name][2].append([x, y, w, h, int(x0), int(y0)]); x += w + 1; row = max(row, h)
    S = Image.new('RGBA', (W, y + row)); [S.paste(Image.fromarray(a), (X, Y)) for a, X, Y in spots]
    S.save(out + '/evo.webp', lossless=True, quality=100, method=6); S.save(out + '/evo.png'); json.dump(R, open(out + '/evo.json', 'w'), separators=(',', ':')); print(S.size, {k: len(v[2]) for k, v in R.items()})
if __name__ == '__main__': main()
