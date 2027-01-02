# 금강결계의 벽조목 단검을 도트로: 이기어검의 벼락 맞은 나무 검(tools/sword_dots.py)과 같은 나무 · 같은 방법으로, 날만 짧고 도톰하게 · 금 코등이 대신 나무를 통째로 깎은 손막이
# 쓰기: python3 tools/dagger_dots.py → assets/pixel/dagger.webp (가로 24 = 15도씩 시계 방향, 0 = 위)
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image, ImageDraw
import sword_dots as B
S, CELL, N, LEN = 16, 48, 24, 31
B.PAL[14:17] = [(0, 0, 0)] * 3; RED = ((120, 14, 26), (226, 44, 44), (255, 190, 170)) # 14~16 = 손잡이의 붉은 끈
def draw(s, lod):
    W, Hh = 20 * s, (LEN + 4) * s; im = Image.new("L", (W, Hh), 0); d = ImageDraw.Draw(im); cx = W / 2
    P = lambda pts: [(cx + x * s, (y + 2) * s) for x, y in pts]
    def poly(c, *p): d.polygon(P(p), fill=c)
    def line(c, w, *p): d.line(P(p), fill=c, width=max(1, round(w * s)), joint="curve")
    def disc(c, x, y, r): d.ellipse([cx + (x - r) * s, (y + 2 - r) * s, cx + (x + r) * s, (y + 2 + r) * s], fill=c)
    # 날: 버들잎처럼 배가 부른 짧은 나무 날
    L = [(0, 0), (-2.6, 3.6), (-4, 8), (-4.1, 12), (-3, 18)]; R = [(3, 18), (4.1, 12), (4, 8), (2.6, 3.6)]
    poly(4, *L, *R); poly(5, *L, (-0.9, 18), (-0.5, 3)); poly(3, (0, 0), (1.3, 5), (1.5, 18), *R); line(6, 0.8, (-2, 4), (-3.1, 8), (-3.2, 12), (-2.3, 17))
    poly(2, (0, 0), (-1.3, 2), (0.3, 3.2), (0.9, 5.4), (2, 4.6), (3.4, 6.4), (2.6, 3.6)); poly(2, (4.1, 9), (2.6, 10.6), (3, 12.4), (2.2, 14.2), (3.5, 15.5)) # 벼락에 탄 끝과 날
    Z = [(0.1, 1.2), (-1.1, 4.4), (1, 7), (-1.2, 10), (1, 13), (-0.3, 17.6)]; line(2, 3, *Z); line(8, 1.9, *Z); line(9, 1.25, *Z); line(10, 0.6, *Z[:5]) # 벼락이 지나간 금: 둘레는 타고 속은 아직 달아오름
    if lod:
        line(4, 0.22, (-2.6, 7), (-2.9, 10), (-2.5, 15)); line(2, 0.22, (2.6, 8), (2.9, 11))
    # 손막이: 같은 나무를 통째로 깎아 양 끝이 살짝 들림
    poly(3, (-3, 17.6), (3, 17.6), (6.2, 16.6), (6.8, 18.6), (4, 20.6), (-4, 20.6), (-6.8, 18.6), (-6.2, 16.6)); poly(5, (-3, 17.6), (3, 17.6), (6.2, 16.6), (6.3, 17.4), (3, 18.9), (-3, 18.9), (-6.3, 17.4), (-6.2, 16.6)); line(6, 0.5, (-5.6, 17.3), (-2.8, 18.1), (2, 18.1)); line(2, 0.7, (-4, 20.5), (4, 20.5))
    # 손잡이: 붉은 끈 · 금실 한 줄 · 둥글린 나무 끝
    poly(14, (-1.9, 20.8), (1.9, 20.8), (1.7, 27.6), (-1.7, 27.6)); poly(15, (-1.9, 20.8), (0.5, 20.8), (0.4, 27.6), (-1.7, 27.6))
    for y in (22.4, 24.4, 26.4): line(9, 0.7, (-1.8, y + 0.6), (1.8, y - 0.6))
    poly(3, (-2.5, 27.4), (2.5, 27.4), (2.1, 30.4), (-2.1, 30.4)); poly(5, (-2.5, 27.4), (0.4, 27.4), (0.3, 30), (-2.1, 30)); disc(8, 0, 28.9, 0.9); disc(10, -0.2, 28.7, 0.5)
    return np.array(im)
def color(o):
    p = B.PAL[:]; p[14:17] = RED; r = np.zeros(o.shape + (4,), np.uint8)
    for i in range(1, 19): r[o == i] = p[i] + (255,)
    return Image.fromarray(r)
if __name__ == "__main__":
    big = Image.fromarray(draw(S, 0)); C = CELL * S; sheet = Image.new("RGBA", (CELL * N, CELL)); base = Image.new("L", (C, C), 0); base.paste(big, ((C - big.width) // 2, (C - big.height) // 2))
    for a in range(N): sheet.paste(color(B.edge(B.shrink(np.array(base.rotate(-a * 15, Image.NEAREST)), S, CELL, CELL))), (a * CELL, 0))
    sheet.save("assets/pixel/dagger.webp", lossless=True, quality=100, method=6); print("단검", sheet.size, os.path.getsize("assets/pixel/dagger.webp"))
