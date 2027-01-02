# 천뢰의 용: 받은 그림(왼쪽 · 위 · 아래로 나는 용)을 등뼈를 따라 곧게 펴서 띠로 만듦. 게임은 이 띠를 얇게 썰어 길을 따라 휘게 놓음
# 쓰는 법: python3 -I dragon_dots.py <받은 그림> <나갈 폴더>
import sys
import numpy as np
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
im = np.array(Image.open(src).convert("RGB")).astype(float)
UP, DN, K = 72, 64, 0.6  # 등 쪽 · 배 쪽 너비, 게임에서 쓰는 크기
SP = {  # 머리 → 꼬리로 짚은 등뼈
    "S": [(16, 545), (60, 548), (100, 553), (140, 562), (175, 573), (200, 585), (230, 595), (260, 602), (290, 603), (320, 596), (350, 583), (375, 570), (400, 562), (420, 565), (440, 574), (460, 583), (480, 586), (500, 584), (520, 578), (540, 570), (560, 564), (600, 559)],
    "U": [(312, 902), (312, 960), (312, 1000), (314, 1025), (321, 1045), (322, 1060), (316, 1080), (306, 1097), (301, 1115), (305, 1131), (317, 1146), (326, 1164), (329, 1185), (325, 1205), (315, 1222), (301, 1240), (290, 1260), (288, 1280), (293, 1300), (302, 1320), (308, 1340), (306, 1365), (301, 1390), (301, 1410), (306, 1425), (305, 1445), (307, 1472)],
    "D": [(930, 1458), (930, 1420), (930, 1390), (928, 1365), (922, 1345), (916, 1325), (914, 1305), (919, 1285), (930, 1265), (941, 1245), (945, 1225), (939, 1205), (925, 1190), (912, 1172), (909, 1155), (915, 1138), (931, 1122), (946, 1105), (954, 1085), (953, 1065), (944, 1045), (933, 1025), (930, 1008), (936, 990), (943, 970), (944, 955), (940, 935), (944, 920), (938, 898)]}
OFF = {"S": ([0], [0]), "U": ([130, 205], [0, 2]), "D": ([130, 205, 225, 312], [0, -3, -3, -8])}  # 몸을 옆 그림과 이을 때 배 선이 맞게 조금 옮김
def matte():  # 검은 바탕만 비움 (몸 안의 작고 어두운 점은 남김)
    l = im.max(2); m = l >= 13; h, w = m.shape; seen = np.zeros_like(m); keep = m.copy()
    for want, small in ((True, 14), (False, 26)):  # 떨어진 잡티는 지우고, 몸 안의 작은 구멍은 메움
        seen[:] = False
        for y0, x0 in zip(*np.where(m == want)):
            if seen[y0, x0]: continue
            st, L = [(y0, x0)], []; seen[y0, x0] = True
            while st:
                y, x = st.pop(); L.append((y, x))
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    a, b = y + dy, x + dx
                    if 0 <= a < h and 0 <= b < w and not seen[a, b] and m[a, b] == want: seen[a, b] = True; st.append((a, b))
            if len(L) <= small:
                for y, x in L: keep[y, x] = not want
    return keep
def spline(p, step=0.25):
    p = np.array([p[0]] + p + [p[-1]], float); o = []
    for i in range(1, len(p) - 2):
        for t in np.arange(0, 1, 0.01): o.append(0.5 * (2 * p[i] + (p[i + 1] - p[i - 1]) * t + (2 * p[i - 1] - 5 * p[i] + 4 * p[i + 1] - p[i + 2]) * t ** 2 + (3 * p[i] - p[i - 1] - 3 * p[i + 1] + p[i + 2]) * t ** 3))
    o = np.array(o); s = np.r_[0, np.cumsum(np.hypot(*np.diff(o, axis=0).T))]; q = np.arange(0, s[-1], 1.0)
    return np.c_[np.interp(q, s, o[:, 0]), np.interp(q, s, o[:, 1])]
A = matte(); RGBA = np.dstack([im * A[..., None], A * 255.0])
def samp(x, y):  # 부드럽게 읽기
    x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int); fx, fy = (x - x0)[..., None], (y - y0)[..., None]
    g = lambda a, b: RGBA[np.clip(b, 0, im.shape[0] - 1), np.clip(a, 0, im.shape[1] - 1)]
    return (g(x0, y0) * (1 - fx) + g(x0 + 1, y0) * fx) * (1 - fy) + (g(x0, y0 + 1) * (1 - fx) + g(x0 + 1, y0 + 1) * fx) * fy
def ribbon(n, k):  # 가로 = 등뼈를 따라 머리 → 꼬리, 세로 = 위가 등 · 아래가 배 (왼쪽으로 나는 그림과 같은 방향)
    p = spline(SP[n]); t = np.gradient(p, axis=0); t = np.stack([np.convolve(np.pad(t[:, i], 9, "edge"), np.ones(19) / 19, "valid") for i in (0, 1)], 1); t /= np.hypot(*t.T)[:, None]
    L, sub = int(len(p) * k), 4; u = (np.arange(L * sub) + 0.5) / sub / k - 0.5; v = (np.arange(int((UP + DN) * k) * sub) + 0.5) / sub / k - UP
    px, py = np.interp(u, np.arange(len(p)), p[:, 0]), np.interp(u, np.arange(len(p)), p[:, 1]); tx, ty = np.interp(u, np.arange(len(p)), t[:, 0]), np.interp(u, np.arange(len(p)), t[:, 1])
    # 꼬리 방향 (tx, ty) 의 오른손 쪽이 아래(배). 왼쪽으로 나는 그림: 꼬리 방향 (1, 0) → 아래 (0, 1)
    v2 = v[:, None] - np.interp(u, *OFF[n])[None, :]; s = samp(px[None, :] - ty[None, :] * v2, py[None, :] + tx[None, :] * v2); H, W = len(v) // sub, L
    c = s.reshape(H, sub, W, sub, 4); a = c[..., 3].mean((1, 3)); rgb = c[..., :3].sum((1, 3)) / np.maximum(c[..., 3:].sum((1, 3)) / 255, 1e-6)
    return np.dstack([np.clip(rgb, 0, 255), np.where(a > 118, 255, 0)]).astype("uint8"), len(p)
for n in "SUD":
    for k, nm in ((1.0, "big"), (K, "dot")):
        r, L = ribbon(n, k); Image.fromarray(r).save(f"{out}/{n}_{nm}.png"); print(n, nm, r.shape, "길이", L)
# 한 장으로 모으고 색을 추림 (붉은 여의주 · 입 안은 자리를 따로 남김)
s = Image.new("RGBA", (660, 136 + 136 + 81))
for n, nm, w, at in (("S", "big", 609, (0, 0)), ("D", "big", 330, (0, 136)), ("U", "dot", 126, (330, 136)), ("D", "dot", 200, (456, 136)), ("S", "dot", 365, (0, 272))): a = Image.open(f"{out}/{n}_{nm}.png"); s.paste(a.crop((0, 0, min(w, a.width), a.height)), at)
a = np.array(s); on = a[..., 3] > 0; c = a[..., :3].astype(int); red = on & (c[..., 0] > c[..., 1] + 34)
for m, k in ((red, 9), (on & ~red, 46)):
    px = a[m][:, :3]; q = Image.fromarray(px[None]).quantize(k, kmeans=4, dither=Image.Dither.NONE).convert("RGB"); b = a[m]; b[:, :3] = np.array(q)[0]; a[m] = b
Image.fromarray(a).save(out + "/dragon.webp", lossless=True, quality=100, method=6)
