# 백귀행의 강시 행렬: 전투 도트(assets/pixel/bt_*.webp)의 옆모습을 고치지 않고 그대로 옮겨 담음 (새로 그린 그림 없음)
# assets/pixel/parade.webp: 가로 = 강시 14 × (왼쪽 · 오른쪽), 세로 = 제 색(동료가 됨) · 보랏빛 혼(아직 못 찾음). 한 칸 56×52, 발은 (28, 50)
# assets/pixel/parade_big.webp: 진화 카드 그림 (점 하나 = 2px)
# 쓰기: python3 tools/parade_dots.py
import json, re
from PIL import Image
WHO = "mimi yuna nabi riri sora hwarang pangpang kiki momo chacha dudu gong bong dal".split()
D, W, H, FX, FY = "assets/pixel/", 56, 52, 28, 50
RAMP = [(44, 18, 84), (104, 56, 172), (150, 98, 226), (192, 144, 250), (226, 196, 255), (253, 246, 255)]
def soul(im):
    o = im.copy(); p = o.load()
    for y in range(o.height):
        for x in range(o.width):
            r, g, b, a = p[x, y]
            if a: p[x, y] = RAMP[min(5, int((r * 0.3 + g * 0.59 + b * 0.11) / 256 * 6.4))] + (a,)
    q = im.load(); ed = lambda x, y: 0 <= x < o.width and 0 <= y < o.height and q[x, y][3] # 바깥에 밝은 한 칸: 어두운 바닥에 묻히지 않게
    for y in range(o.height):
        for x in range(o.width):
            if not ed(x, y) and (ed(x - 1, y) or ed(x + 1, y) or ed(x, y - 1) or ed(x, y + 1)): p[x, y] = (196, 140, 255, 255)
    return o
src = open("js/battle/battle_pxdata.js").read(); sheet = Image.new("RGBA", (W * 28, H * 2))
for i, n in enumerate(WHO):
    f = json.loads(re.search(r'"bt_%s": (\{.*?\})' % n, src).group(1)); im = Image.open(D + "bt_%s.webp" % n).convert("RGBA")
    for j, d in enumerate(("left", "right")):
        x, y, w, h, ax = f[d]; c = im.crop((x, y, x + w, y + h)); assert h <= FY and ax < FX and w - ax < W - FX, (n, d, f[d])
        pad = Image.new("RGBA", (w + 2, h + 2)); pad.paste(c, (1, 1))
        for k, q in enumerate((pad, soul(pad))): sheet.paste(q, ((i * 2 + j) * W + FX - ax - 1, k * H + FY - h - 1))
sheet.save(D + "parade.webp", lossless=True, quality=100, method=6)
big = Image.new("RGBA", (130, 52))
for x, i, up in ((112, 7, 0), (89, 9, 4), (66, 13, 1), (43, 11, 5), (19, 8, 0)): # 뒤에서부터 겹침: 콩콩 뛰는 높이가 저마다
    c = sheet.crop(((i * 2 + 1) * W, H, (i * 2 + 2) * W, H * 2)); big.alpha_composite(c.crop((0, 0, W, H)), (max(0, x - FX), 0)) if not up else big.alpha_composite(c.crop((0, up, W, H)), (max(0, x - FX), 0))
big.resize((260, 104), 0).save(D + "parade_big.webp", lossless=True, quality=100, method=6); print(sheet.size)
