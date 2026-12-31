# 마을 지도를 점 그림으로: assets/maps/*_base · _overlay · mini → assets/pixel/maps (가로 세로 절반 = 지도 2칸이 점 하나)
# 지붕(overlay)은 바닥 그림과 같은 점 · 같은 색을 써서 이은 자리가 안 보이게 한다.  쓰기: python3 tools/map_dots.py [지도 이름 …]
import os, sys, glob, numpy as np
from PIL import Image, ImageFilter
S, O = "assets/maps/", "assets/pixel/maps/"
def palette(d):
    # 전체에서 134색 + 색깔(12방향)마다 10색: 넓은 도로 · 풀밭이 색을 다 가져가서 간판 · 표지판 색이 죽는 것을 막는다
    a = np.array(d); p = a.reshape(-1, 3); pick = lambda x, k: Image.fromarray(x.reshape(1, -1, 3)).quantize(k, Image.MEDIANCUT, kmeans=3).getpalette()[: k * 3]
    out = pick(a[::3, ::3].reshape(-1, 3), 134); hsv = np.array(d.convert("HSV")).reshape(-1, 3); vivid = p.max(1).astype(int) - p.min(1) > 38
    for i in range(12):
        x = p[vivid & (((hsv[:, 0].astype(int) + 11) // 21.34 % 12) == i)]
        if len(x) > 60: out += pick(x[:: max(1, len(x) // 40000)], 10)
    P = Image.new("P", (1, 1)); P.putpalette((out + out[:3] * 256)[:768]); return P
def one(n):
    im = Image.open(S + n + "_base.webp").convert("RGB"); W, H = im.size; w, h = W // 2, H // 2
    d = im.resize((w, h), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.2, 85, 2))
    pal = palette(d)
    q = d.quantize(palette=pal, dither=0); q.save(O + n + "_base.webp", lossless=True, quality=100, method=5); B = np.array(q.convert("RGB")).astype(int)
    f = S + n + "_overlay.webp"; r = n + " " + str(os.path.getsize(O + n + "_base.webp") // 1024) + "KB"
    if os.path.exists(f):
        o = Image.open(f).convert("RGBA"); a = np.array(o).astype(float); al = a[..., 3:] / 255; pm = np.concatenate([a[..., :3] * al, a[..., 3:]], -1)
        c = np.stack([np.array(Image.fromarray(pm[..., i].astype("float32"), "F").resize((w, h), Image.BOX)) for i in range(4)], -1); A = c[..., 3]; rgb = np.clip(c[..., :3] / np.maximum(A[..., None] / 255, .02), 0, 255).astype("uint8")
        m = A > 118; own = np.array(Image.fromarray(rgb).filter(ImageFilter.UnsharpMask(1.2, 85, 2)).quantize(palette=pal, dither=0).convert("RGB")).astype(int)
        same = np.abs(rgb.astype(int) - np.array(im.resize((w, h), Image.BOX)).astype(int)).max(-1) < 26  # 바닥과 같은 그림이면 바닥 점을 그대로
        out = np.where(same[..., None], B, own).astype("uint8"); out[~m] = 0; Image.fromarray(np.dstack([out, np.where(m, 255, 0).astype("uint8")]), "RGBA").save(O + n + "_overlay.webp", lossless=True, quality=100, method=5)
        r += " 지붕 %dKB, 바닥과 같은 점 %d%%" % (os.path.getsize(O + n + "_overlay.webp") // 1024, 100 * same[m].mean() if m.any() else 0)
    mi = S + "mini_" + n + ".webp"
    if os.path.exists(mi):
        k = Image.open(mi).convert("RGB"); t = k.resize((k.width // 2, k.height // 2), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1, 70, 2)).quantize(40, Image.MEDIANCUT, kmeans=3, dither=0).convert("RGB"); t.resize((t.width * 2, t.height * 2), Image.NEAREST).save(O + "mini_" + n + ".webp", lossless=True, method=5)
    return r
if __name__ == "__main__":
    os.makedirs(O, exist_ok=True)
    for n in sys.argv[1:] or sorted(os.path.basename(f)[:-10] for f in glob.glob(S + "*_base.webp")): print(one(n), flush=True)
