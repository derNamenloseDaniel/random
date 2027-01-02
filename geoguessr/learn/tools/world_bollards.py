"""Bollards, the posts beside the road, for the whole world: data, index and drawings of learnable-bollards-world.html
  python world_bollards.py <learn dir>          after world.py

Three layers by how hard they are to tell apart. The tables: see world_clues.py. POST: how a bollard looks, on the left the side that faces the car, on the right its back."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import world_clues as wc
LEARN = sys.argv[1] if len(sys.argv) > 1 else ""; sys.stdout.reconfigure(encoding="utf-8")
SRC = {
    "geomastr": ("Geomastr: bollards", "https://geomastr.com/bollards"),
    "signlore": ("Signlore: bollards", "https://signlore.org/en/bollards"),
}

EASY = """
au | red | White, red in front, gray at the back | AU | CX | Flat, no black at all. The red ones are mostly on the left, the side they drive on. | plonkit/australia | Turkey has a similar one, but there they drive on the right.
tr | red | White and flat, only red in front | TR | RO KZ | No black, nothing at the back. The red ones are on the right, the side they drive on. | plonkit/turkey | In Australia they drive on the left, and the back is gray.
nz | red | Red strip around the post | NZ | | In Australia the red stops at the edge. | plonkit/new-zealand | Some are green or black.
fr | red | Round, red band below the top | FR | SN RE | White with a small tip. | signlore | Also gray instead of red.
pl | red | Slanted red band | PL | UA | A dark red reflector inside the band, often a number below. | plonkit/poland | In Ukraine only in the far west.
ec | red | Round, two red rings | EC | | Very common there. | signlore | Often only one ring.
mn | red | Like a bowling pin | MN | | Two red bands and a wide foot. | geomastr |
is | own | Yellow, slanted white reflector | IS | FO | On nearly every road in the country. | geomastr | On the Faroe Islands some have a red top.
gb | own | Black top, white middle, black foot | GB | IM ID | Round, with a large red reflector. | plonkit/united-kingdom | In Indonesia mostly on Borneo.
mx | own | Short and round, black foot | MX | | White, often with a light ring near the top. | geomastr |
jp | own | Thin, round reflector on top | JP | | White on one side, orange on the other. | signlore |
lk | own | Short, wide block with a black foot | LK | | Stone, with a white top. | geomastr |
tw | own | Yellow and black, round reflectors | TW | | Two or three on a black plate: orange on one side, red on the other. | geomastr |
"""
MIDDLE = """
czsk | europe2 | Two orange reflectors, one above the other | CZ SK | | One white reflector at the back. | geomastr | Some are blue or red.
it | europe2 | Black top with a red reflector in it | IT AL | SM MT | Slanted at the top, white at the back. | plonkit/italy | Albania also has gray at the back.
nl | europe2 | Red reflector, no black | NL | CY | Light gray or white, with a flat dome. | geomastr |
be | europe2 | Orange reflector, no black | BE | | White at the back. | geomastr | Others are dark brown with two red stripes.
ptw | europe2 | White reflector, thin white top | PT | | The black band is slanted. Some have an orange reflector, darker than in Spain. | plonkit/portugal | Near Spain also the Spanish one.
gr | europe2 | Almost square red reflector | GR | | High up, in a slanted black band. | geomastr |
thla | stone | Square, black and white bands | TH LA | KH ID NP | Concrete with a pointed top. | geomastr |
vn | stone | Small, square, red top | VN | KH | Concrete, on almost every road. | geomastr |
bd | stone | Thick, red and white | BD | RW KH | Concrete, round or square, in many stripes. | signlore |
kg | stone | One thin black stripe, no reflector | KG | | White, the stripe is slanted and near the top. | geomastr |
pe | stone | Yellow top | PE | | Concrete, sometimes with a red top instead. | geomastr |
uy | stone | Square, one side is yellow | UY | | White in front, tall and made of concrete. | geomastr |
kz | far | Two boards at a right angle | KZ | | Red on one side, white on the other, in black. | geomastr |
kr | far | Round reflector on black | KR | | White on one side, yellow on the other. | geomastr |
my | far | Thin, black bands on the lower half | MY | | White with a red reflector near the top. | geomastr |
us | far | Reflector on a thin metal post | US | CA | The shape can show the state. | geomastr |
za | far | Board with red and white arrows | ZA LS | BW SZ NA | On a thin post, along bends. | signlore |
gt | far | Round, two thin black rings | GT | CA | White with a small tip. Bollards are rare there. | signlore | In Canada only in Alberta, with a black top.
"""
HARD = """
dk | north | Orange stripe above a yellow reflector | DK | | The only one in Scandinavia without black. | plonkit/denmark |
no | north | Flat and bent, black right at the top | NO | | The white reflector is inside the slanted black field. Two dots at the back. | plonkit/norway |
se | north | White top, black band further down | SE | | A narrow gray reflector, orange at junctions. Many shapes: slanted, round or flat. | plonkit/sweden | In the south like Germany.
fi | north | Tall and slim, tall white reflector | FI | AX | The black band is slanted. Round or bent, two dots at the back. | plonkit/finland |
ee | north | Round like a baton, straight band | EE | | One reflector in front, two dots at the back, white or orange. | plonkit/estonia |
lv | north | Thin and bent, number below | LV | | One reflector in front, two dots at the back, white or orange. | plonkit/latvia |
lt | north | Orange in front, white rectangle at the back | LT | SE | Slanted at the top. The other two Baltic states have dots at the back. | plonkit/lithuania |
de | light | White reflector with two screws | DE | SE IL | Slanted black band, two dots at the back. | signlore |
lu | light | White reflector with three screws | LU | | Otherwise like in Germany. | plonkit/luxembourg |
es | light | Yellow reflector, two dots at the back | ES | AD PT CL | Slanted black band, sometimes with a colored top. | geomastr |
ch | light | Round with a dome, straight band | CH LI | SE | A light reflector, two dots at the back. | geomastr | In Switzerland also like in Germany.
at | red2 | Black top, dark red reflector | AT | | Dark gray at the back. Many have a small knob on top. | plonkit/austria |
sime | red2 | Black top, bright red reflector | SI ME | RS BA XK RU | White at the back. | geomastr | Montenegro also has one with a slanted band.
hr | red2 | Red reflector, sharp top | HR | MK | The black band is high up, little white above it. | geomastr |
hu | red2 | Red reflector, rounded top | HU | BG UA GE SK | The black band is lower, more white above it. | geomastr |
rs | red2 | Red reflector off the middle | RS | | Flat, often with a black top. White at the back. | geomastr |
cy | red2 | Small red reflector, slanted top | CY | | No black, white at the back. In Turkey the post is flat. | geomastr |
"""
W, H = 200, 130
WH, BK, RED, DRED, OR, YE, LT, GRAY = "#fbfbf8", "#1b1c20", "#e02b2b", "#8c1f24", "#f5821f", "#f7c61c", "#cfd6dc", "#7d868f"


# parts of a post, y from 0 (top) to 100 (foot). B band, R reflector, D dots one above the other, C circle
B = lambda y0, y1, c=BK, s=.34: ("B", y0, y1, c, s)
R = lambda y, h, w, c, s=0, screws=0, dx=0: ("R", y, h, w, c, s, screws, dx)
D = lambda y, gap, c=LT, r=4.6: ("D", y, gap, c, r)
C = lambda y, r, c: ("C", y, r, c)
def P(top, w, front, back, h=104, body=WH, **o): return dict(top=top, w=w, front=front, back=back, h=h, body=body, **o)


slant = B(14, 48)
POST = {
    "au": P("flat", 26, [R(24, 20, 20, RED)], [R(24, 20, 20, GRAY)], side="L"), "tr": P("flat", 26, [R(24, 22, 22, RED)], [], side="R"), "nz": P("flat", 24, [B(18, 34, RED, 0)], [B(18, 34, RED, 0), R(26, 16, 12, "#e9ecee")], side="L"),
    "fr": P("point", 34, [B(20, 42, RED, 0)], [B(20, 42, RED, 0)], round=1), "pl": P("slant", 32, [B(18, 46, RED), R(32, 20, 9, DRED, .34, 2)], [B(18, 46, RED), R(32, 20, 9, LT, .34)]), "ec": P("flat", 30, [B(18, 28, RED, 0), B(38, 48, RED, 0)], [B(18, 28, RED, 0), B(38, 48, RED, 0)], round=1, h=92),
    "mn": P("pin", 38, [B(24, 35, RED, 0), B(46, 57, RED, 0)], [B(24, 35, RED, 0), B(46, 57, RED, 0)], h=88, round=1), "is": P("slant", 20, [R(20, 20, 15, "#fff", .4)], [R(16, 9, 15, "#fff", .4), R(32, 9, 15, "#fff", .4)], body="#f9c900"),
    "gb": P("dome", 34, [B(-5, 38, BK, 0), R(24, 22, 24, RED), B(74, 110, BK, 0)], [B(-5, 38, BK, 0), R(24, 22, 24, LT), B(74, 110, BK, 0)], h=92, round=1), "mx": P("dome", 36, [B(16, 28, LT, 0), B(80, 110, BK, 0)], [B(16, 28, LT, 0), B(80, 110, BK, 0)], h=66, round=1),
    "jp": P("disc", 9, [C(-10, 15, "#f4f6f7")], [C(-10, 15, OR)], h=82, round=1), "lk": P("block", 60, [B(62, 110, BK, 0)], [B(62, 110, BK, 0)], h=50), "tw": P("plate", 11, [C(12, 7, OR), C(28, 7, OR), C(44, 7, OR)], [C(12, 7, RED), C(28, 7, RED), C(44, 7, RED)], h=104),
    "czsk": P("slant", 32, [B(12, 56), R(26, 11, 20, OR, .34), R(43, 11, 20, OR, .34)], [B(12, 56), R(34, 22, 12, LT, .34)]), "it": P("slant", 32, [B(-20, 34, BK, .25), R(20, 22, 9, RED)], [B(-20, 34, BK, .25), R(20, 22, 9, LT)]), "nl": P("dome", 26, [R(26, 26, 9, "#c02020", 0, 2)], [R(26, 26, 9, LT)], body="#eceeee"),
    "be": P("slant", 30, [R(24, 14, 18, OR)], [R(24, 14, 18, LT)]), "ptw": P("slant", 30, [B(5, 40), R(25, 22, 11, "#f4f6f7")], [B(5, 40)]), "gr": P("flat", 30, [B(8, 40, BK, .3), R(26, 18, 20, RED)], [B(8, 40, BK, .3), R(26, 18, 20, LT)]),
    "thla": P("pyramid", 34, [R(20, 7, 20, YE), B(34, 52, BK, 0), B(80, 110, BK, 0)], [("C2", 20, 4, RED), B(34, 52, BK, 0), B(80, 110, BK, 0)], h=84), "vn": P("pyramid", 34, [B(-20, 34, "#c0382b", 0)], [B(-20, 34, "#c0382b", 0)], h=64), "bd": P("flat", 40, [B(-5, 18, RED, 0), B(36, 54, RED, 0), B(72, 90, RED, 0)], [B(-5, 18, RED, 0), B(36, 54, RED, 0), B(72, 90, RED, 0)], h=84, round=1),
    "kg": P("flat", 34, [B(12, 20, BK, .3)], [B(12, 20, BK, .3)], h=84), "pe": P("dome", 36, [B(-9, 28, YE, 0), B(28, 38, BK, 0)], [B(-9, 28, YE, 0), B(28, 38, BK, 0)], h=84, round=1), "uy": P("flat", 34, [R(18, 12, 22, "#aeb6bd")], [B(-5, 110, YE, 0)], h=96),
    "kz": P("angle", 44, [B(18, 44, BK, .22), R(31, 13, 14, RED, 0, 0, -9)], [B(18, 44, BK, .22), R(31, 13, 14, LT, 0, 0, 9)]), "kr": P("slant", 32, [B(12, 48, BK, .5), C(34, 10, "#f4f6f7")], [B(12, 48, BK, .5), C(34, 10, YE)]), "my": P("flat", 20, [R(16, 12, 14, RED), B(42, 52, BK, 0), B(62, 72, BK, 0), B(82, 92, BK, 0)], [R(16, 12, 14, LT), B(42, 52, BK, 0), B(62, 72, BK, 0), B(82, 92, BK, 0)]),
    "us": P("flat", 8, [("X", 13, 22, 30, "#e8ecee")], [("X", 13, 22, 30, GRAY)], body="#9aa3ab"), "za": P("flat", 8, [("A",)], [("X", 28, 34, 54, "#a5adb4")], body="#8b949c"), "gt": P("point", 32, [B(22, 30, BK, 0), B(42, 50, BK, 0)], [B(22, 30, BK, 0), B(42, 50, BK, 0)], h=84, round=1),
    "dk": P("dome", 30, [B(10, 19, "#e4501c"), R(40, 24, 24, YE, .34)], [R(34, 14, 20, LT)]), "no": P("flat", 22, [B(2, 40, BK, .5), R(24, 20, 9, "#f4f6f7", .5)], [B(2, 40, BK, .5), D(25, 13)]), "se": P("slant", 32, [B(26, 58), R(44, 22, 7, "#b9c1c8", 0, 2)], [B(26, 58), D(44, 13)]),
    "fi": P("flat", 20, [B(16, 58, BK, .34), R(39, 30, 9, "#f4f6f7")], [B(16, 58, BK, .34), D(39, 14)], h=114, round=1), "ee": P("dome", 26, [B(18, 48, BK, 0), R(33, 18, 9, "#f4f6f7")], [B(18, 48, BK, 0), D(33, 13)], round=1), "lv": P("flat", 22, [B(14, 44, BK, .25), R(31, 18, 9, "#f4f6f7"), ("N", 60)], [B(14, 44, BK, .25), D(31, 13)]),
    "lt": P("slant", 32, [B(16, 48), R(35, 14, 20, OR, .34)], [B(16, 48), R(35, 14, 20, LT, .34)]), "de": P("slant", 34, [slant, R(33, 22, 10, "#f4f6f7", 0, 2)], [slant, D(33, 14, LT, 5.2)]), "lu": P("slant", 34, [slant, R(33, 24, 10, "#f4f6f7", 0, 3)], [slant, D(33, 14, LT, 5.2)]),
    "es": P("slant", 32, [slant, R(33, 22, 9, YE)], [slant, D(33, 14)]), "ch": P("dome", 32, [B(16, 46, BK, 0), R(31, 20, 9, "#f4f6f7")], [B(16, 46, BK, 0), D(31, 14)], round=1), "at": P("knob", 32, [B(-9, 34, BK, 0), R(19, 22, 9, "#9c2228")], [B(-9, 34, BK, 0), R(19, 22, 9, "#59626b")]),
    "sime": P("flat", 32, [B(-9, 34, BK, 0), R(19, 22, 9, "#ff2b22")], [B(-9, 34, BK, 0), R(19, 22, 9, "#f4f6f7")]), "hr": P("sharp", 32, [B(6, 42, BK, .5), R(28, 20, 9, RED)], [B(6, 42, BK, .5), R(28, 20, 9, "#f4f6f7")]), "hu": P("slant", 34, [B(26, 60), R(45, 20, 9, RED)], [B(26, 60), R(45, 20, 9, "#f4f6f7")]),
    "rs": P("flat", 32, [B(-9, 32, BK, 0), R(18, 20, 9, RED, 0, 0, 8)], [B(-9, 32, BK, 0), R(18, 20, 9, "#f4f6f7", 0, 0, -8)]), "cy": P("slant", 28, [R(26, 13, 13, RED)], [R(26, 13, 13, LT)]),
}
n1 = lambda v: f"{v:.1f}".rstrip("0").rstrip(".")
pts = lambda ps, f, more="": f'<path d="M{"L".join(n1(x) + "," + n1(y) for x, y in ps)}Z" fill="{f}"{more}/>'
rect = lambda x, y, w, h, f, r=0, more="": f'<rect x="{n1(x)}" y="{n1(y)}" width="{n1(w)}" height="{n1(h)}"{f" rx={chr(34)}{r}{chr(34)}" if r else ""} fill="{f}"{more}/>'
circ = lambda x, y, r, f, more="": f'<circle cx="{n1(x)}" cy="{n1(y)}" r="{n1(r)}" fill="{f}"{more}/>'
FOOT = 122


def shape(p, x, m):
    """Outline of the post around x. m = -1: seen from the back, slanted the other way"""
    w, h, t = p["w"], p["h"], p["top"]; y = FOOT - h; a, b = x - w / 2, x + w / 2; g = lambda v: n1(v); f = FOOT + 4
    if t in ("slant", "sharp"):
        s = w * (.34 if t == "slant" else .5); l, r = (y + s, y) if m > 0 else (y, y + s); q = 6 if t == "slant" else .5
        return f"M{g(a)},{f}V{g(l + (q if m > 0 else 0) * .6)}Q{g(a)},{g(l)} {g(a + q)},{g(l + (r - l) * q / w)}L{g(b - q)},{g(r - (r - l) * q / w)}Q{g(b)},{g(r)} {g(b)},{g(r + q * .6)}V{f}Z"
    if t == "dome": return f"M{g(a)},{f}V{g(y + w * .3)}Q{g(a)},{g(y)} {g(x)},{g(y)}Q{g(b)},{g(y)} {g(b)},{g(y + w * .3)}V{f}Z"
    if t in ("point", "pyramid"): return f"M{g(a)},{f}V{g(y + 9)}L{g(x)},{g(y)}L{g(b)},{g(y + 9)}V{f}Z"
    if t == "block": return f"M{g(a)},{f}L{g(a + 5)},{g(y + 4)}Q{g(x)},{g(y - 3)} {g(b - 5)},{g(y + 4)}L{g(b)},{f}Z"
    if t == "pin": c = w * .31; return f"M{g(a)},{f}V{g(y + h * .78)}Q{g(x - c)},{g(y + h * .66)} {g(x - c)},{g(y + h * .5)}V{g(y + c)}Q{g(x - c)},{g(y)} {g(x)},{g(y)}Q{g(x + c)},{g(y)} {g(x + c)},{g(y + c)}V{g(y + h * .5)}Q{g(x + c)},{g(y + h * .66)} {g(b)},{g(y + h * .78)}V{f}Z"
    if t == "angle": return f"M{g(a)},{f}V{g(y + 5)}L{g(x)},{g(y)}L{g(b)},{g(y + 5)}V{f}Z"
    return f"M{g(a)},{f}V{g(y + 1.5)}Q{g(a)},{g(y)} {g(a + 1.5)},{g(y)}H{g(b - 1.5)}Q{g(b)},{g(y)} {g(b)},{g(y + 1.5)}V{f}Z"


def post(p, x, m, i):
    w, h = p["w"], p["h"]; y = FOOT - h; k = h / 100 if h < 95 else 1; Y = lambda v: y + v * k; d = shape(p, x, m); out = over = ""
    for e in p["front" if m > 0 else "back"]:
        if e[0] == "B": _, y0, y1, c, s = e; s *= w; l, r = (s, 0) if m > 0 else (0, s); out += pts([(x - w / 2 - 1, Y(y0) + l), (x + w / 2 + 1, Y(y0) + r), (x + w / 2 + 1, Y(y1) + r), (x - w / 2 - 1, Y(y1) + l)], c)
        elif e[0] == "R":
            _, yc, hh, ww, c, s, scr, dx = e; hh *= k; cx = x + dx; o = s * ww / 2 * m; yc = Y(yc) + (.17 * w if p["top"] == "slant" and s else 0); out += pts([(cx - ww / 2, yc - hh / 2 + o), (cx + ww / 2, yc - hh / 2 - o), (cx + ww / 2, yc + hh / 2 - o), (cx - ww / 2, yc + hh / 2 + o)], c)
            if scr: out += "".join(circ(cx, yc + q * (hh / 2 - 2.8), 1.3, "#555b62") for q in ((-1, 1) if scr == 2 else (-1, 0, 1)))
        elif e[0] == "D": _, yc, gap, c, r = e; out += circ(x, Y(yc) - gap / 2, r, c) + circ(x, Y(yc) + gap / 2, r, c)
        elif e[0] == "C": _, yc, r, c = e; over += circ(x, Y(yc), r, c, ' stroke="#3a3f45" stroke-width="1.5"')
        elif e[0] == "C2": _, yc, r, c = e; out += circ(x - 7, Y(yc), r, c) + circ(x + 7, Y(yc), r, c)
        elif e[0] == "X": _, yc, ww, hh, c = e; over += rect(x - ww / 2, y + yc - hh / 2 + 2, ww, hh, c, 3, ' stroke="#4a5058" stroke-width="1.5"')
        elif e[0] == "N": out += rect(x - 6, Y(e[1]), 12, 3, "#555b62") + rect(x - 6, Y(e[1]) + 6, 12, 3, "#555b62")
        elif e[0] == "A": over += f'<clipPath id="a{i}">{rect(x - 17, y, 34, 56, "#000", 3)}</clipPath><g clip-path="url(#a{i})">{rect(x - 17, y, 34, 56, "#fff")}' + "".join(f'<path d="M{n1(x - 14)},{n1(y + q)}L{n1(x + 6)},{n1(y + q + 14)}L{n1(x - 14)},{n1(y + q + 28)}" fill="none" stroke="{RED}" stroke-width="9"/>' for q in (-14, 14, 42)) + "</g>" + rect(x - 17, y, 34, 56, "none", 3, ' stroke="#4a5058" stroke-width="1.5"')
    body = p["body"]; pre = ""
    if p["top"] == "plate": out += "".join(pts([(x - w / 2 - 1, y + q + 8), (x + w / 2 + 1, y + q), (x + w / 2 + 1, y + q + 8), (x - w / 2 - 1, y + q + 16)], YE) for q in range(56, 120, 16)); body = BK; pre = rect(x - 11, y, 22, 56, BK, 4)
    if p["top"] == "knob": pre = rect(x - 4, y - 5, 8, 8, BK, 2)
    if p["top"] == "angle": out += pts([(x, y - 4), (x + w / 2 + 2, y - 4), (x + w / 2 + 2, FOOT + 5), (x, FOOT + 5)], "#0000002e") if m > 0 else pts([(x - w / 2 - 2, y - 4), (x, y - 4), (x, FOOT + 5), (x - w / 2 - 2, FOOT + 5)], "#0000002e")
    if p.get("round"): out += rect(x - w / 2, y - 6, w, h + 12, "url(#r)")
    edge = f'<path d="{d}" fill="none" stroke="#4a5058" stroke-width="1.5"/>'
    return pre + f'<clipPath id="p{i}"><path d="{d}"/></clipPath><path d="{d}" fill="{body}"/><g clip-path="url(#p{i})">{out}</g>{edge}{over}'


def badge(s): # a small road between front and back: the side they drive on
    x, y = 86, 8; l = x + 8 if s == "L" else x + 20
    return rect(x, y, 28, 36, "#5c636b", 5, ' stroke="#fff" stroke-width="2"') + "".join(rect(x + 13, y + q, 2, 6, "#fff") for q in (4, 15, 26)) + f'<path d="M{l},{y + 29}v-20m-4,5l4,-6 4,6" stroke="#f4c430" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'


def draw(p):
    out = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}"><linearGradient id="r"><stop offset="0" stop-color="#000" stop-opacity=".34"/><stop offset=".35" stop-color="#000" stop-opacity="0"/><stop offset=".65" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".34"/></linearGradient><clipPath id="f">{rect(0, 0, W, H, "#000", 10)}</clipPath><g clip-path="url(#f)">'
    out += rect(0, 0, W / 2, H, "#a9cfe2") + rect(W / 2, 0, W / 2, H, "#93b6c8") + rect(0, 104, W / 2, 30, "#86b266") + rect(W / 2, 104, W / 2, 30, "#759d59") + rect(W / 2 - 1, 0, 2, H, "#fff")
    return out + post(p, W / 4, 1, 0) + post(p, W * 3 / 4, -1, 1) + (badge(p["side"]) if p.get("side") else "") + "</g></svg>"


def img(lid, r):
    k = r["id"].strip("*"); f = f"img/world-bollards/{k}.svg"; open(f"{LEARN}/{f}", "w", encoding="utf-8", newline="\n").write(draw(POST[k])); return f


if __name__ == "__main__":
    os.makedirs(f"{LEARN}/img/world-bollards", exist_ok=True)
    wc.build(LEARN, "world-bollards", {"easy": wc.table(EASY), "middle": wc.table(MIDDLE), "hard": wc.table(HARD)}, SRC, img)
