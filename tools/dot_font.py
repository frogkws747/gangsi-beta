# 명상수련 도트 글씨 만들기: Galmuri11 (SIL OFL 1.1) 에서 쓰는 글자만 추리고, 그림 글자(이모지)는 12×12 도트로 직접 찍어 넣음
# 쓰기: python3 tools/dot_font.py <Galmuri11.ttf 가 있는 폴더>  → assets/fonts/dot_*.woff2
import sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
D, O = sys.argv[1] + "/", "assets/fonts/"
ks = [bytes([a, b]).decode("euc-kr") for a in range(0xB0, 0xC9) for b in range(0xA1, 0xFF)]  # 자주 쓰는 한글 2350자
U = set(map(ord, ks)) | set(range(0x20, 0x7F)) | set(map(ord, "·…「」『』×÷±°→←↑↓−–—‘’“”♪♬★☆○●◎◇◆□■△▲▽▼▶◀▾〜～ㅋㅎㅠㅜ"))
for src, dst in (("Galmuri11.ttf", "dot_regular"), ("Galmuri11-Bold.ttf", "dot_bold")):
    o = subset.Options(); o.flavor = "woff2"; o.layout_features = []; o.name_IDs = ["*"]; o.notdef_outline = True
    f = subset.load_font(D + src, o); s = subset.Subsetter(o); s.populate(unicodes=U); s.subset(f); subset.save_font(f, O + dst + ".woff2", o)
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
