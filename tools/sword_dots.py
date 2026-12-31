# 이기어검의 검 다섯 자루를 도트로: 크게(도트 한 칸 = 16칸) 그린 뒤, 큰 채로 돌리고, 마지막에 줄임 → 어느 쪽을 봐도 선이 안 깨짐
# 바탕: 화랑의 목검(assets/chars/hwarang_full.webp)처럼 넓은 나무 날에 새긴 부적 + 벼락 금 · 금으로 박은 일곱 별 · 구름 코등이 · 고리 칼머리(환두)
# 쓰기: python3 tools/sword_dots.py  → assets/pixel/sword.webp (가로 24 = 15도씩 시계 방향, 0 = 위 · 세로 5 = 오방색) · sword_big.webp (진화 카드용 큰 그림)
import math, sys
from collections import Counter
from PIL import Image, ImageDraw
import numpy as np
S, CELL, N = 16, 64, 24
PAL = [(0, 0, 0), (26, 10, 18), (66, 24, 22), (112, 44, 28), (158, 74, 38), (204, 116, 60), (238, 170, 100),   # 1 테두리 2 탄 자국 3~6 나무
       (122, 70, 16), (206, 138, 34), (255, 208, 84), (255, 246, 190),                                         # 7~10 금
       (40, 112, 214), (112, 214, 255), (240, 253, 255),                                                       # 11~13 벼락
       (0, 0, 0), (0, 0, 0), (0, 0, 0), (36, 18, 30), (96, 26, 38)]                                            # 14~16 구슬(오방색) 17~18 손잡이
FIVE = [((18, 74, 160), (54, 150, 240), (190, 236, 255)), ((140, 18, 34), (236, 54, 56), (255, 190, 170)), ((168, 104, 8), (255, 214, 60), (255, 252, 206)), ((130, 146, 170), (226, 236, 246), (255, 255, 255)), ((38, 26, 66), (104, 78, 170), (206, 184, 255))]
LEN = 48  # 칼끝 0 ~ 칼머리 끝 48
def draw(s, lod): # s = 도트 한 칸의 크기 · lod = 1 이면 큰 그림이라 잔 무늬까지
    W, Hh = 26 * s, (LEN + 4) * s; im = Image.new("L", (W, Hh), 0); d = ImageDraw.Draw(im); cx = W / 2
    P = lambda pts: [(cx + x * s, (y + 2) * s) for x, y in pts]
    def poly(c, *p): d.polygon(P(p), fill=c)
    def line(c, w, *p):
        q = P(p); d.line(q, fill=c, width=max(1, round(w * s)), joint="curve")
    def disc(c, x, y, r): d.ellipse([cx + (x - r) * s, (y + 2 - r) * s, cx + (x + r) * s, (y + 2 + r) * s], fill=c)
    # 날: 화랑의 목검처럼 넓고 끝이 모난 나무 날
    L = [(0, 0), (-3.4, 5.2), (-4.1, 9), (-3.7, 18), (-4.2, 30.5)]; R = [(4.2, 30.5), (3.7, 18), (4.1, 9), (3.4, 5.2)]
    poly(4, *L, *R); poly(5, *L, (-1.6, 30.5), (-1.2, 6)); poly(3, (0, 0), (1.5, 6), (1.7, 30.5), *R); line(6, 0.8, (-2.7, 5.6), (-3.2, 9), (-2.8, 18), (-3.2, 29))
    # 벼락에 탄 자국: 칼끝과 오른쪽 날
    poly(2, (0, 0), (-1.5, 2.6), (0.4, 4.4), (1, 7.2), (2.2, 6.2), (3.9, 8), (3.4, 5.2)); poly(2, (4.1, 11), (2.5, 13), (3, 15.5), (2.1, 17.5), (3.8, 20.5)); poly(2, (4.1, 25), (2.6, 26.5), (3.2, 30.5), (4.2, 30.5))
    if lod: # 나뭇결과 새긴 부적 글자
        for x, a, b in ((-2.4, 8, 15), (-2.1, 17, 24), (2.4, 21, 24.5), (-2.6, 25, 29)): line(4 if x < 0 else 2, 0.22, (x, a), (x + 0.3, (a + b) / 2), (x, b))
        for y in (11.4, 20.6): line(2, 0.3, (-2.6, y), (-1.4, y)); line(2, 0.3, (-2, y - 0.9), (-2, y + 1)); line(2, 0.3, (-2.7, y + 1), (-1.5, y + 1))
    # 벼락 금: 칼끝에서 코등이까지 꺾이며 내려감
    Z = [(0.2, 1.8), (-0.9, 6), (1.1, 9), (-0.8, 13.4), (1.2, 16.4), (-0.9, 21), (1, 24.2), (0, 30)]
    line(11, 2.3, *Z); line(12, 1.35, *Z); line(13, 0.6, *Z)
    if lod:
        for a, b, c in (((1.1, 9), (2.6, 10.4), (2.9, 12.2)), ((-0.8, 13.4), (-2.4, 14.6), (-2.7, 16.6)), ((1.2, 16.4), (2.6, 18), (2.4, 19.6)), ((-0.9, 21), (-2.4, 22.4), (-2.6, 24))): line(11, 0.5, a, b, c); line(12, 0.25, a, b, c)
    # 금으로 박은 일곱 별
    St = [(-1.9, 8.8), (2.2, 11.8), (-2, 16.2), (2.3, 19.2), (-2.1, 23.6), (2.2, 26.4)]
    for x, y in St: disc(8, x, y, 0.95); disc(10 if lod else 9, x, y, 0.62)
    # 날 밑동의 금 싸개
    poly(8, (-4.7, 27.8), (0, 29.8), (4.7, 27.8), (4.7, 31.6), (-4.7, 31.6)); poly(9, (-4.7, 27.8), (0, 29.8), (0, 31.6), (-4.7, 31.6)); line(10, 0.6, (-4.4, 28.2), (0, 30.1), (4.4, 28.2))
    # 코등이: 양쪽 끝이 말려 올라간 구름
    for q in (-1, 1):
        poly(8, (0, 31), (q * 6, 31), (q * 9, 28.4), (q * 11, 28.6), (q * 11.4, 31), (q * 9.6, 33.6), (q * 5.5, 35.6), (0, 35.8)); poly(9, (0, 31), (q * 6, 31), (q * 9, 28.4), (q * 11, 28.6), (q * 10.6, 30), (q * 8.8, 31.8), (q * 5, 33.2), (0, 33.4))
        disc(7, q * 9.6, 30.6, 1.5); disc(9, q * 9.6, 30.3, 0.95); line(10, 0.6, (q * 2, 31.6), (q * 6.2, 31.6), (q * 8.8, 29.3))
        if lod: line(7, 0.35, (q * 3.4, 34.4), (q * 5.6, 33.8), (q * 7.4, 32.5)); disc(10, q * 9.5, 30.1, 0.4)
    disc(7, 0, 33.2, 3.5); disc(9, 0, 33.1, 3); disc(14, 0, 33.2, 2.4); disc(15, -0.2, 33, 1.9); disc(16, -0.8, 32.3, 0.85)
    # 손잡이: 붉은 끈을 엇갈려 감고 금실
    poly(17, (-2.1, 36), (2.1, 36), (1.9, 43.4), (-1.9, 43.4)); poly(18, (-2.1, 36), (0.6, 36), (0.5, 43.4), (-1.9, 43.4))
    for y in (37.4, 39.6, 41.8): line(8 if not lod else 9, 0.75, (-2, y + 0.7), (2, y - 0.7))
    poly(8, (-2.7, 42.8), (2.7, 42.8), (2.3, 44.4), (-2.3, 44.4)); poly(9, (-2.7, 42.8), (0.4, 42.8), (0.3, 44.2), (-2.3, 44.2))
    # 고리 칼머리
    disc(7, 0, 46, 2.9); disc(9, -0.2, 45.8, 2.5); disc(0, 0, 46, 1.25)
    return np.array(im)
def shrink(a, s, n, m): # 칸마다 가장 많은 색. 금 · 벼락 · 구슬은 가늘어도 살아남게 무겁게 셈
    wt = np.array([0.95, 1, 1, 1, 1, 1, 1.05, 1, 1.25, 1.35, 1.6, 1.1, 1.5, 1.9, 1.1, 1.2, 1.6, 1, 1]); o = np.zeros((m, n), int)
    for y in range(m):
        for x in range(n):
            c = np.bincount(a[y * s:y * s + s, x * s:x * s + s].ravel(), minlength=19) * wt
            if c[0] < c.sum() * 0.52: c[0] = 0
            o[y, x] = int(c.argmax())
    return o
def edge(o): # 바깥으로 한 칸 어두운 테두리
    h, w = o.shape; r = o.copy()
    for y in range(h):
        for x in range(w):
            if not o[y, x] and any(0 <= y + b < h and 0 <= x + a < w and o[y + b, x + a] for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))): r[y, x] = 1
    return r
def color(o, k):
    p = PAL[:]; p[14:17] = FIVE[k]; r = np.zeros(o.shape + (4,), np.uint8)
    for i in range(1, 19): r[o == i] = p[i] + (255,)
    return Image.fromarray(r)
if __name__ == "__main__":
    out = "assets/pixel/"; big = Image.fromarray(draw(S, 0)); C = CELL * S; sheet = Image.new("RGBA", (CELL * N, CELL * 5))
    base = Image.new("L", (C, C), 0); base.paste(big, ((C - big.width) // 2, (C - big.height) // 2))
    for a in range(N):
        o = edge(shrink(np.array(base.rotate(-a * 15, Image.NEAREST)), S, CELL, CELL))
        for k in range(5): sheet.paste(color(o, k), (a * CELL, k * CELL))
    sheet.save(out + "sword.webp", lossless=True, quality=100, method=6)
    a = draw(32, 1); m, n = a.shape[0] // 16, a.shape[1] // 16; o = edge(shrink(a, 16, n, m)); im = Image.new("RGBA", (n * 5, m)) # 큰 그림: 두 배 촘촘하게 (카드에 260px = 점 그대로)
    for k in range(5): im.paste(color(o, k), (n * k, 0))
    im.save(out + "sword_big.webp", lossless=True, quality=100, method=6); print("검", sheet.size, "큰 그림", im.size, "한 자루", (n, m))
