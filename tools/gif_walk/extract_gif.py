"""Cut a walk GIF (character on white, a label under it) into game frames.

usage: python3 -I tools/gif_walk/extract_gif.py <walk.gif> <facing> <first> <count>
  e.g. extract_gif.py right_walk.gif right 0 17
Writes assets/chars/kim_idan_walk_<facing>_<k>.webp (k = 0..count-1), 240 px tall, feet on the bottom row.
Only white connected to the frame border is removed, so the white t-shirt and shoe soles stay.
"""
import sys
from collections import deque
import numpy as np
from PIL import Image, ImageSequence

gif, facing, first, count = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
CUT_Y = 320          # the label ("RIGHT") is below this line
WHITE = 228          # a pixel whose channels are all above this counts as background white
OUT_H = 240

frames = [f.convert("RGB") for f in ImageSequence.Iterator(Image.open(gif))][first:first + count]


def flood(start_mask, allowed):
    """grow start_mask through allowed pixels (4-neighbour)"""
    h, w = allowed.shape
    seen = start_mask & allowed
    q = deque(zip(*np.nonzero(seen)))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and allowed[ny, nx] and not seen[ny, nx]:
                seen[ny, nx] = True; q.append((ny, nx))
    return seen


def neighbours(m):
    n = np.zeros_like(m)
    n[1:] |= m[:-1]; n[:-1] |= m[1:]; n[:, 1:] |= m[:, :-1]; n[:, :-1] |= m[:, 1:]
    return n


def key(img):
    a = np.asarray(img).astype(np.int16)[:CUT_Y]
    h, w, _ = a.shape
    mx, mn = a.max(axis=2), a.min(axis=2)
    grey = (mx - mn) < 28                     # low colour: white / light grey compression noise
    light = grey & (mn > 165)                 # background white and its grey fringe
    border = np.zeros((h, w), bool); border[0] = border[-1] = True; border[:, 0] = border[:, -1] = True
    bg = flood(border, light)
    # holes: light patches the outline closes in (between the legs, under the arm). The white t-shirt, eye
    # whites and shoe soles touch colour (yellow, skin, red); a hole only touches the dark outline.
    rest = light & ~bg & (mn > 205)
    rest[: int(h * 0.55)] = False            # holes only between the legs/arms; keeps the silver headphones
    colour = (mx - mn) > 45
    lab = np.zeros((h, w), np.int32); n = 0
    for y, x in zip(*np.nonzero(rest)):
        if lab[y, x]: continue
        n += 1
        seed = np.zeros((h, w), bool); seed[y, x] = True
        comp = flood(seed, rest)
        lab[comp] = n
        ring = neighbours(comp) & ~comp
        if ring.sum() and (colour & ring).sum() / ring.sum() < 0.12:
            bg |= comp
    # shave light pixels left on the edge (anti-aliasing / noise outside the dark outline), twice
    for _ in range(2):
        bg |= neighbours(bg) & grey & (mn > 120)
    bg |= neighbours(bg) & ((mx - mn) < 40) & (mn > 90)   # one more, looser ring for the faint grey dots
    rgba = np.dstack([a.astype(np.uint8), np.where(bg, 0, 255).astype(np.uint8)])
    return Image.fromarray(rgba, "RGBA")


keyed = [key(f) for f in frames]
bbox = None
for im in keyed:
    bb = im.getbbox()
    bbox = bb if bbox is None else (min(bbox[0], bb[0]), min(bbox[1], bb[1]), max(bbox[2], bb[2]), max(bbox[3], bb[3]))
scale = OUT_H / (bbox[3] - bbox[1])
for k, im in enumerate(keyed):
    im = im.crop(bbox)
    im = im.resize((round(im.width * scale), OUT_H), Image.NEAREST)   # nearest: no white bleeding into the edge
    # any light grey/white pixel still on the edge becomes outline colour, so no white rim shows on dark ground
    px = np.asarray(im).copy()
    for _ in range(2):
        op = px[..., 3] > 0
        edge = op & neighbours(~op)
        rgb = px[..., :3].astype(np.int16)
        lightrim = edge & (rgb.min(axis=2) > 140) & ((rgb.max(axis=2) - rgb.min(axis=2)) < 60)
        px[lightrim, :3] = (38, 30, 32)
    im = Image.fromarray(px)
    im.save("assets/chars/kim_idan_walk_%s_%d.webp" % (facing, k), lossless=True)
print("frames", len(keyed), "bbox", bbox, "size", im.size)
