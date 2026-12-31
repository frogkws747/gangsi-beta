# 명상수련 도트 글씨 만들기: Galmuri11 (SIL OFL 1.1) 에서 쓰는 글자만 추리고, 그림 글자(이모지)는 12×12 도트로 직접 찍어 넣음
# 쓰기: python3 tools/dot_font.py <Galmuri11.ttf 가 있는 폴더>  → assets/fonts/dot_*.woff2
import sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from PIL import Image, ImageDraw, ImageFont
D, O = sys.argv[1] + "/", "assets/fonts/"
ks = [bytes([a, b]).decode("euc-kr") for a in range(0xB0, 0xC9) for b in range(0xA1, 0xFF)]  # 자주 쓰는 한글 2350자
U = set(map(ord, ks)) | set(range(0x20, 0x7F)) | set(map(ord, "·…「」『』×÷±°→←↑↓−–—‘’“”♪♬★☆○●◎◇◆□■△▲▽▼▶◀▾〜～ㅋㅎㅠㅜ"))
for src, dst in (("Galmuri11.ttf", "dot_regular"), ("Galmuri11-Bold.ttf", "dot_bold")):
    o = subset.Options(); o.flavor = "woff2"; o.layout_features = []; o.name_IDs = ["*"]; o.notdef_outline = True
    f = subset.load_font(D + src, o); s = subset.Subsetter(o); s.populate(unicodes=U); s.subset(f); subset.save_font(f, O + dst + ".woff2", o)
# 굵은 글꼴의 ㄹ 받침은 틈이 막혀 "킬"이 "킨"처럼 보임 → 아래 다섯 줄을 얇은 글꼴의 ㄹ 로 바꾸고 세로획만 두 칸으로 (나머지 획은 그대로)
def grid(ttf, ch): # 글자를 12×12 칸으로: 위에서부터 한 줄씩, 맨 아래 줄(11번째)이 y 0~100
    im = Image.new("1", (14, 14), 0); d = ImageDraw.Draw(im); d.fontmode = "1"; d.text((0, 11), ch, font=ttf, fill=1, anchor="ls"); return [[1 if im.getpixel((x, y)) else 0 for x in range(13)] for y in range(11)]
def outline(g): # 칸 → 이어진 테두리 (네모를 따로 쌓으면 글꼴 엔진이 틈을 메워 버림). 바깥은 시계 방향, 안의 구멍은 저절로 반대 방향
    H, on, E = len(g), lambda x, y: 0 <= y < len(g) and 0 <= x < 13 and g[y][x], {}
    for y in range(H):
        for x in range(13):
            if not g[y][x]: continue
            if not on(x, y - 1): E.setdefault((x, y), []).append((x + 1, y))
            if not on(x + 1, y): E.setdefault((x + 1, y), []).append((x + 1, y + 1))
            if not on(x, y + 1): E.setdefault((x + 1, y + 1), []).append((x, y + 1))
            if not on(x - 1, y): E.setdefault((x, y + 1), []).append((x, y))
    out = []
    while E:
        s = min(E); c, q, d = [], s, None
        while True:
            N = E[q]; n = N[0] # 모서리끼리만 닿은 곳: 오른쪽으로 꺾어 서로 다른 테두리로
            if len(N) > 1 and d: n = next(v for v in N if (v[0] - q[0], v[1] - q[1]) == (-d[1], d[0]))
            N.remove(n)
            if not N: del E[q]
            e = (n[0] - q[0], n[1] - q[1])
            if e != d: c.append(q)
            q, d = n, e
            if q == s: break
        out.append([(x * 100, (H - y) * 100) for x, y in c])
    return out
def riel():
    b, r, n = TTFont(O + "dot_bold.woff2"), ImageFont.truetype(D + "Galmuri11.ttf", 12), 0; w, m = ImageFont.truetype(D + "Galmuri11-Bold.ttf", 12), b.getBestCmap()
    for u in U:
        if not 0xAC00 <= u <= 0xD7A3 or (u - 0xAC00) % 28 != 8: continue
        g, k, p = grid(w, chr(u)), grid(r, chr(u))[-5:], TTGlyphPen(None)
        for row in (k[1], k[3]): # ㄹ 의 세로획 둘: 안쪽으로 한 칸 더
            x = [i for i, v in enumerate(row) if v]; assert len(x) == 1, chr(u); row[x[0] + (-1 if row is k[1] else 1)] = 1
        for c in outline(g[:-5] + k):
            p.moveTo(c[0]); [p.lineTo(q) for q in c[1:]]; p.closePath()
        a = b["hmtx"][m[u]][0]; b["glyf"][m[u]] = p.glyph(); b["glyf"][m[u]].recalcBounds(b["glyf"]); b["hmtx"][m[u]] = (a, b["glyf"][m[u]].xMin); n += 1
    b.save(O + "dot_bold.woff2"); print("ㄹ 받침", n)
riel()
# 그림 글자: 칸 하나 = 글자 높이의 1/12, 글자마다 색
C = {"G": (62, 201, 110), "g": (24, 122, 66), "W": (255, 255, 255), "R": (236, 72, 72), "r": (150, 30, 44), "Y": (255, 214, 74), "O": (255, 138, 44), "y": (255, 244, 176), "k": (34, 20, 40), "B": (120, 210, 255), "K": None}
ART = {
 "✅": ["............", ".gggggggggg.", ".gGGGGGGGGg.", ".gGGGGGGWGg.", ".gGGGGGWWGg.", ".gGWGGWWGGg.", ".gGWWWWGGGg.", ".gGGWWGGGGg.", ".gGGGGGGGGg.", ".gGGGGGGGGg.", ".gggggggggg.", "............"],
 "❌": ["............", ".rrr....rrr.", ".rRRr..rRRr.", ".rRRRrrRRRr.", "..rRRRRRRr..", "...rRRRRr...", "...rRRRRr...", "..rRRRRRRr..", ".rRRRrrRRRr.", ".rRRr..rRRr.", ".rrr....rrr.", "............"],
 "⚡": ["......OOO...", ".....OYYO...", "....OYYO....", "...OYYO.....", "..OYYYOOO...", "..OYYYYYO...", "..OOOYYO....", "....OYO.....", "...OYO......", "...OYO......", "...OO.......", "............"],
 "✨": ["....Y.......", "....Y.......", "...yYy......", ".YYYyYYY....", "...yYy...Y..", "....Y....Y..", "....Y..YYyYY", ".........Y..", "..Y......Y..", ".YyY........", "..Y.........", "............"],
 "🔥": [".....r......", ".....rr.....", "....rRr.....", "...rRRr.r...", "..rRRRrrRr..", "..rROORRRr..", ".rROYORRORr.", ".rROYYOOORr.", ".rROyYYYORr.", "..rROyyYOr..", "...rrOOrr...", "............"],
 "⏸": ["............", "..KKK..KKK..", "..KKK..KKK..", "..KKK..KKK..", "..KKK..KKK..", "..KKK..KKK..", "..KKK..KKK..", "..KKK..KKK..", "..KKK..KKK..", "..KKK..KKK..", "............", "............"],
 "↺": ["............", "..K..KKK....", "..K.KKKKKK..", "..KKK...KKK.", "..KKKK...KK.", "..........KK", "..........KK", ".KK......KK.", ".KKK....KKK.", "..KKKKKKKK..", "....KKKK....", "............"],
 "✓": ["............", "..........K.", ".........KK.", "........KK..", ".......KK...", ".K....KK....", ".KK..KK.....", "..KKKK......", "...KK.......", "............", "............", "............"],
}
Q = 100
def cells(art, pick):
    p = TTGlyphPen(None); n = 0
    for y, row in enumerate(art):
        x = 0
        while x < 12:
            if row[x] != "." and pick(row[x]):
                e = x
                while e < 12 and row[e] != "." and pick(row[e]): e += 1
                t, b = (10 - y) * Q, (9 - y) * Q; p.moveTo((x * Q, b)); p.lineTo((x * Q, t)); p.lineTo((e * Q, t)); p.lineTo((e * Q, b)); p.closePath(); n += 1; x = e
            else: x += 1
    return p.glyph()
order, cmap, gl, layers, pal = [".notdef"], {}, {".notdef": TTGlyphPen(None).glyph()}, {}, [k for k in C if C[k]]
for ch, art in ART.items():
    b = "i%X" % ord(ch); order.append(b); cmap[ord(ch)] = b; gl[b] = cells(art, lambda c: True); L = []
    for k in pal:
        if any(k in r for r in art): g = b + "." + k + ("s" if k.islower() else ""); order.append(g); gl[g] = cells(art, lambda c, k=k: c == k); L.append((g, pal.index(k)))
    if L: layers[b] = L
fb = FontBuilder(1200, isTTF=True); fb.setupGlyphOrder(order); fb.setupCharacterMap(cmap); fb.setupGlyf(gl); fb.setupHorizontalMetrics({g: (1200, 0) for g in order}); fb.setupHorizontalHeader(ascent=1000, descent=-200)
fb.setupNameTable({"familyName": "Gangsi Dot Icon", "styleName": "Regular"}); fb.setupOS2(sTypoAscender=1000, sTypoDescender=-200, usWinAscent=1000, usWinDescent=200); fb.setupPost()
fb.setupCOLR(layers, version=0); fb.setupCPAL([[tuple(v / 255 for v in C[k]) + (1,) for k in pal]]); fb.font.flavor = "woff2"; fb.save(O + "dot_icon.woff2")
