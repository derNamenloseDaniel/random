"""Utility poles for the whole world: data, index and drawings of learnable-poles-world.html
  python world_poles.py <learn dir>          after world.py

Three layers by how hard they are to tell apart. The tables: see world_clues.py. POLE: how a pole looks, on the left its top, on the right its foot."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import world_clues as wc
LEARN = sys.argv[1] if len(sys.argv) > 1 else ""; sys.stdout.reconfigure(encoding="utf-8")
SRC = {
    "geomastr": ("Geomastr: utility poles", "https://geomastr.com/utility-poles"),
    "geometas": ("Geometas: poles", "https://geometas.com/metas/categories/poles"),
    "metaspotter": ("MetaSpotter: utility poles", "https://metaspotter.com/en/utility-poles/"),
}

EASY = """
kr | paint | Stripes above the ground, spike on top | KR | | Yellow and black. The stripes stop before the ground. | geometas |
tw | paint | Stripes down to the ground | TW | | Yellow and black. Often with a small blue plate. | geomastr |
jp | paint | Short striped pad, bolts up the side | JP | | The pad hangs above the ground. The small plates tell you the region. | geomastr |
co | paint | Yellow and black bands | CO | PE | Straight bands around the pole, sometimes orange and black. | geomastr | Some have eight sides, as in Mexico.
id | paint | Red and white bands | ID | | The colors of the flag, often on black steel. | metaspotter |
pl | holes | Holes stop above the ground | PL | | Thin concrete. The lowest part is solid. | geomastr |
hu | holes | Narrow holes down to the ground | HU | RO | Concrete with holes to look through. | geomastr |
ro | holes | Wide holes down to the ground | RO | HU | Often a white foot or a yellow sticker. | plonkit/romania |
lk | holes | Large holes in the lower half | LK | | Concrete, the upper half is solid. | geomastr | Others are square, with tiny holes near the top.
tr | holes | Metal with very large holes | TR | | Not concrete as in Hungary or Romania. | geometas |
br | own | Three or more long steps | BR | PY NG | Flat concrete, small holes further up. | metaspotter | In Paraguay the foot is often white.
mx | own | Concrete with eight sides | MX | CO EC GU | Often letters or numbers pressed into the side. | geomastr |
fr | own | Small blue plate | FR | | On wooden and metal poles, all over the country. | metaspotter |
au | own | Two steel beams with concrete between | AU | | Called Stobie pole. Almost only in South Australia. | geomastr | Most poles in Australia are plain wood.
"""
MIDDLE = """
esfr | ladder | Ladder with short steps | ES FR | SN | Shallow steps in concrete, no holes. | geomastr |
pt | ladder | Very tall steps, a small hole in each | PT | ST | Concrete. In Spain the steps are short. | geomastr |
kh | ladder | Ladder, but smooth at the foot | KH | | Square concrete, the steps do not reach the ground. | geometas | Others are round with tiny holes.
ec | ladder | Many small steps | EC | | The only ladder like this in Latin America. | geomastr | Most poles there are round and plain.
cl | ladder | One or two long steps | CL | | A groove on both sides, tiny holes near the top. | metaspotter |
thla | tiny | Square, tiny holes all the way | TH LA | LK KH | One row from the bottom to the top. | geomastr |
be | tiny | Tiny holes and thin metal bands | BE | | Square concrete, the bands go around it. | geomastr |
vn | tiny | Holes in the lower half, often two poles | VN | KH | Concrete, two of them side by side. | geomastr |
czsk | body | Two wide round poles tied together | CZ SK | AR | Concrete. Single ones are just as wide. | geomastr |
nz | body | Long groove and a silver band | NZ | | The band keeps possums from climbing up. | geomastr |
my | body | Black sticker with white letters | MY | | Only on the mainland. In Sarawak the stickers are white. | geomastr |
gt | body | Pink or green paint | GT | | Sometimes both colors on one pole. Most of the all green ones are in the southeast. | plonkit/guatemala |
crnum | body | Yellow field with numbers | CR | | Two or three parts below each other. | plonkit/costa-rica |
lb | body | Lattice in bright yellow | LB | | Metal, open on all sides. | geomastr |
tn | body | Thin gray lattice | TN | BG IL SN | The most common pole there. | geometas |
mn | body | Wood on a block of concrete | MN | RU UA SK | Alone on the open steppe. | geomastr |
"""
HARD = """
uy | top | Trident: three tips straight up | UY | BR ID | Round and plain below. | geometas | In Brazil only near the border.
in | top | Trident on square concrete | IN | | Two tips on the crossbar, one in the middle. | geomastr |
np | top | Trident with a triangle below | NP | | Square concrete, found only there. | geomastr | In the mountains thin metal poles.
al | top | Triangle standing on its point | AL | RS RO CZ SK | The crossbar rests on two slanted bars. | geomastr |
bg | top | Three large hooks, left and right | BG | | Round concrete, the hooks point up. | geomastr |
ar | top | Three arms, left and right | AR | BO | Round concrete. Often two or three poles joined. | geomastr |
hang | top | Three insulators hang from a raised bar | FR ES LU | PT IT SN | Like a trident upside down. | plonkit/luxembourg |
crpa | top | One insulator left, two right | CR PA | LA | Round concrete, long silver insulators. In Costa Rica the bar often has slanted supports. | plonkit/costa-rica |
do | top | Top like an L upside down | DO | | Square concrete, the foot is often painted. | geomastr |
lv | wood | Hooks left, right, left | LV | HR | Often two poles lean together like an A. | geomastr |
north | wood | Wood with a small metal cap | NO SE FI EE | | The cap is often black in Norway and Sweden. | geomastr |
gbie | wood | Metal steps and a yellow sticker | GB IE | IM | The sticker looks different in Ireland. | geomastr |
de | wood | White sticker | DE | IT | A small rectangle on a wooden pole. | geomastr | Round concrete poles are typical for the east.
gr | wood | Dark wood, small lamp with a round shade | GR | MK RS CY | Tall, often with five insulators above each other. | geomastr |
usca | wood | One insulator on top, two at the sides | US CA | | Plain wood with a crossbar. | geomastr | Three yellow stripes near the foot: California.
ghke | wood | Three insulators on a metal crossbar | GH KE | AE OM | In Ghana they drive on the right, in Kenya on the left. | geomastr |
om | wood | Metal triangle above the end of the wood | OM | | Three insulators, found only there. | geomastr |
bo | wood | Crooked like a tree trunk | BO | | Raw wood, all kinds of tops. | geomastr |
lt | plain | Square, with a slanted support | LT | EE RU UA | Concrete, the insulators stand on short bars. | geomastr |
uakg | plain | Square, with a white foot | UA KG | RU | Concrete, plain above the paint. | geomastr |
bt | plain | Thin metal with a black foot | BT | | On steep slopes. | geomastr |
"""
W, H, GROUND = 200, 130, 112
CON, WOOD, DARK, STEEL, BK, YE, RED, WHITE, HOLE, STEP, INS, LINE = "#c9c8c0", "#9b7550", "#5d432f", "#9ba5ad", "#1b1c20", "#f7c61c", "#d92c2c", "#fafaf6", "#6f9db4", "#98978f", "#4b5563", "#3f454c"
n1 = lambda v: f"{v:.1f}".rstrip("0").rstrip(".")
rect = lambda x, y, w, h, f, r=0, more="": f'<rect x="{n1(x)}" y="{n1(y)}" width="{n1(w)}" height="{n1(h)}"{f" rx={chr(34)}{r}{chr(34)}" if r else ""} fill="{f}"{more}/>'
path = lambda ps, f, more="": f'<path d="M{"L".join(n1(x) + "," + n1(y) for x, y in ps)}Z" fill="{f}"{more}/>'
line = lambda ps, c=LINE, w=3.5, more="": f'<path d="M{"L".join(n1(x) + "," + n1(y) for x, y in ps)}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"{more}/>'
circ = lambda x, y, r, f, more="": f'<circle cx="{n1(x)}" cy="{n1(y)}" r="{n1(r)}" fill="{f}"{more}/>'
OUT = ' stroke="#4a5058" stroke-width="1.5"'
EDGE = ' stroke="#4a5058" stroke-width="1"'


def ins(x, y, up=1, c=INS, h=11): # an insulator that stands on (up) or hangs from y
    a = y - h if up else y; return rect(x - 1, a, 2, h, LINE) + "".join(rect(x - 4 + .5 * k, a + (k * 3 if up else h - 3 - k * 3), 8 - k, 2.4, c, 1) for k in range(3))


# --- tops: x = middle of the pole, y = its upper end
def cross(x, y, w=27, dy=8, bar=LINE, side=(-1, 0, 1), up=1, thick=4):
    return rect(x - w, y + dy, 2 * w, thick, bar, 1) + "".join(ins(x + s * (w - 4), y + dy + (0 if up else thick) if s else y, up) for s in side)


def arms(x, y, hook):
    o = ""
    for k, s in enumerate((-1, 1, -1)):
        a = y + 8 + k * 19; o += line([(x, a + 5), (x + s * 16, a + 5), (x + s * 21, a)], w=3.5) + ins(x + s * 21, a) if hook else rect(x if s > 0 else x - 26, a, 26, 4, LINE, 1) + ins(x + s * 23, a)
    return o


TOP = {
    "none": lambda x, y: cross(x, y, 24, 14, side=(-1, 1)),
    "bare": lambda x, y: ins(x - 9, y + 16) + ins(x + 9, y + 16) + rect(x - 11, y + 16, 22, 3, LINE, 1),
    "spike": lambda x, y: path([(x - 2.5, y + 2), (x, y - 22), (x + 2.5, y + 2)], LINE) + cross(x, y, 27, 12, side=(-1, 1)),
    "trident": lambda x, y: cross(x, y, 22, 14) ,
    "utrident": lambda x, y: line([(x - 18, y - 2), (x - 18, y + 14), (x + 18, y + 14), (x + 18, y - 2)], w=4) + ins(x - 18, y) + ins(x + 18, y) + ins(x, y),
    "ntrident": lambda x, y: cross(x, y, 24, 12) + line([(x - 21, y + 15), (x, y + 38), (x + 21, y + 15)], w=3),
    "triangle": lambda x, y: rect(x - 29, y + 1, 58, 4, LINE, 1) + line([(x - 26, y + 5), (x, y + 36), (x + 26, y + 5)], w=3.5) + "".join(ins(x + s * 24, y + 1) for s in (-1, 0, 1)),
    "hooks": lambda x, y: arms(x, y, 1), "arms": lambda x, y: arms(x, y, 0),
    "hang": lambda x, y: line([(x - 27, y + 6), (x - 17, y - 5), (x + 17, y - 5), (x + 27, y + 6)], w=4) + ins(x - 27, y + 6, 0) + ins(x + 27, y + 6, 0) + line([(x, y - 5), (x + 11, y - 5)], w=4) + ins(x + 11, y - 4, 0),
    "onetwo": lambda x, y: rect(x - 29, y + 14, 58, 4, LINE, 1) + "".join(ins(x + d, y + 14, 1, "#8f9aa5", 17) for d in (-25, 13, 26)),
    "onetwobars": lambda x, y: line([(x - 21, y + 16), (x, y + 35), (x + 21, y + 16)], w=3) + TOP["onetwo"](x, y),
    "ell": lambda x, y: rect(x - 5, y - 1, 38, 6, LINE, 1) + "".join(ins(x + d, y - 1) for d in (4, 17, 29)),
    "cap": lambda x, y: path([(x - 9, y + 3), (x - 6, y - 5), (x + 6, y - 5), (x + 9, y + 3)], BK) + cross(x, y, 26, 18, side=(-1, 1)),
    "lamp": lambda x, y: "".join(ins(x - 9, y + 12 + k * 11, 1, "#e9e3d5", 9) for k in range(5)) + line([(x + 4, y + 26), (x + 22, y + 20)], w=2.5) + f'<path d="M{n1(x + 12)},{n1(y + 27)}Q{n1(x + 22)},{n1(y + 14)} {n1(x + 32)},{n1(y + 27)}Z" fill="#e8e6da"{EDGE}/>' + circ(x + 22, y + 29, 3.4, "#ffe58a", EDGE),
    "raised": lambda x, y: rect(x - 29, y + 14, 58, 6, "#7d5b3c", 1, EDGE) + ins(x - 25, y + 14) + ins(x + 25, y + 14) + ins(x, y + 1, 1, INS, 15),
    "metalbar": lambda x, y: rect(x - 28, y + 5, 56, 5, "#b9c2ca", 1, EDGE) + ins(x - 24, y + 5) + ins(x + 24, y + 5) + ins(x, y + 3),
    "above": lambda x, y: line([(x - 24, y - 4), (x, y - 22), (x + 24, y - 4), (x - 24, y - 4)], w=3.5) + line([(x, y + 6), (x, y - 20)], w=3.5) + ins(x, y - 21, 1, INS, 9) + ins(x - 24, y - 4) + ins(x + 24, y - 4),
    "short": lambda x, y: rect(x - 15, y + 8, 30, 4, LINE, 1) + ins(x - 12, y + 8) + ins(x + 12, y + 8) + ins(x, y),
    "town": lambda x, y: "".join(line([(x - 60, y + 14 + k * 8), (x, y + 10 + k * 8), (x + 60, y + 14 + k * 8)], BK, 1.2) for k in range(4)) + rect(x + 7, y + 30, 15, 24, "#aab2b9", 3, EDGE),
}
BAND = lambda x, w, y0, y1, a, b, n, slant=0: rect(x - w / 2, y0, w, y1 - y0, a) + "".join(path([(x - w / 2, y0 + (2 * k + 1) * (y1 - y0) / (2 * n) + slant), (x + w / 2, y0 + (2 * k + 1) * (y1 - y0) / (2 * n) - slant), (x + w / 2, y0 + (2 * k + 2) * (y1 - y0) / (2 * n) - slant), (x - w / 2, y0 + (2 * k + 2) * (y1 - y0) / (2 * n) + slant)], b) for k in range(-1, n + 1)) + rect(x - w / 2, y0 - 40, w, 40, CON) + rect(x - w / 2, y1, w, 40, CON) # the ends are straight
ROW = lambda x, y0, y1, step, w, h, c, r: "".join(rect(x - w / 2, y0 + k * step, w, h, c, r, EDGE if c == HOLE and w > 6 else "") for k in range(99) if y0 + k * step + h <= y1)


def lattice(x, w, y0, y1, c):
    o = line([(x - w / 2, y1), (x - w / 2 * .8, y0)], c, 4) + line([(x + w / 2, y1), (x + w / 2 * .8, y0)], c, 4); y = y1
    while y > y0: o += line([(x - w / 2 + 1, y), (x + w / 2 - 1, y - w * .8)], c, 2) + line([(x + w / 2 - 1, y), (x - w / 2 + 1, y - w * .8)], c, 2); y -= w * .8
    return o


def steps(x, w, y0, y1, step, gap=4, hole=0):
    o = ""; y = y1
    while y - step >= y0 - 1: o += rect(x - w / 2 + 5, y - step + gap, w - 10, step - gap, STEP, 2, EDGE) + (rect(x - 3, y - step / 2 - 2, 6, 9, HOLE, 3, EDGE) if hole else ""); y -= step
    return o


# name: (body color, round?, width of the foot, top, what the foot shows, more)   foot(x, w) is cut at the edges of the pole, over(x, w) is not
G = GROUND
P = lambda body, rnd, w, top, foot=None, over=None, kind="", up=None: dict(body=body, rnd=rnd, w=w, top=top, foot=foot, over=over, kind=kind, up=up)
POLE = {
    "kr": P(CON, 1, 34, "spike", lambda x, w: BAND(x, w, 8, 84, YE, BK, 4, 9)), "tw": P(CON, 1, 34, "none", lambda x, w: BAND(x, w, 16, 126, "#f5b51c", BK, 5, 9) + rect(x - 9, 1, 18, 10, "#2f63b8", 1)),
    "jp": P(CON, 1, 34, "town", lambda x, w: BAND(x, w, 34, 88, YE, BK, 3, 9), lambda x, w: "".join(rect(x + (w / 2 - 1 if k % 2 else -w / 2 - 8), 4 + k * 11, 9, 2.6, LINE, 1) for k in range(3))),
    "co": P(CON, 1, 34, "none", lambda x, w: BAND(x, w, 30, 102, YE, BK, 3)), "id": P("#2c3036", 1, 26, "trident", lambda x, w: rect(x - w / 2, 44, w, 19, RED) + rect(x - w / 2, 63, w, 19, WHITE)),
    "pl": P(CON, 0, 30, "short", lambda x, w: ROW(x, 4, 84, 19, 11, 13, HOLE, 3)), "hu": P(CON, 0, 32, "short", lambda x, w: ROW(x, -4, 124, 21, 9, 16, HOLE, 4)),
    "ro": P(CON, 0, 46, "short", lambda x, w: rect(x - w / 2, 66, w, 60, WHITE) + ROW(x, -6, 124, 31, 25, 23, HOLE, 6), lambda x, w: rect(x - w / 2 + 1, 48, 9, 13, YE, 1, EDGE)), "lk": P(CON, 0, 40, "trident", lambda x, w: ROW(x, 26, 124, 30, 20, 21, HOLE, 7)),
    "tr": P(STEEL, 0, 44, "none", lambda x, w: "".join(circ(x, y, 15, HOLE, OUT) for y in (4, 40, 76, 112))), "br": P(CON, 0, 40, "none", lambda x, w: steps(x, w, -20, 122, 36, 7), up=lambda x, w: ROW(x, 52, 130, 11, 3, 3, HOLE, 1)),
    "mx": P(CON, 0, 40, "none", lambda x, w: rect(x - w / 2, 0, w * .27, H, "#00000033") + rect(x + w * .23, 0, w * .27, H, "#0000001c") + "".join(f'<text x="{n1(x - 1.5)}" y="{42 + k * 15}" font-size="13" font-family="Arial" font-weight="700" fill="#8d8c85" text-anchor="middle">{t}</text>' for k, t in enumerate("CFE")), lambda x, w: line([(x - w * .23, 0), (x - w * .23, G)], "#7c7b74", 1.2) + line([(x + w * .23, 0), (x + w * .23, G)], "#7c7b74", 1.2)),
    "fr": P(WOOD, 1, 34, "none", lambda x, w: rect(x - 8, 34, 16, 22, "#2563c9", 1, ' stroke="#fff" stroke-width="1.2"'), kind="wood"), "au": P(CON, 0, 40, "none", lambda x, w: rect(x - w / 2, 0, 9, H, "#6b747c") + rect(x + w / 2 - 9, 0, 9, H, "#6b747c") + "".join(circ(x + s * (w / 2 - 4.5), y, 1.8, "#30363c") for s in (-1, 1) for y in (20, 56, 92))),
    "esfr": P(CON, 0, 40, "hang", lambda x, w: steps(x, w, -20, 130, 18, 5)), "pt": P(CON, 0, 40, "none", lambda x, w: steps(x, w, -20, 130, 52, 7, 1)), "kh": P(CON, 0, 38, "none", lambda x, w: steps(x, w, -20, 72, 16, 5)),
    "ec": P(CON, 0, 34, "none", lambda x, w: steps(x, w, -20, 130, 10.5, 4)), "cl": P(CON, 0, 40, "none", lambda x, w: steps(x, w, 18, 100, 41, 6), up=lambda x, w: ROW(x, 34, 130, 9, 3, 3, HOLE, 1)),
    "thla": P(CON, 0, 34, "none", lambda x, w: ROW(x, 3, 130, 13, 5, 5, "#4f5358", 3), up=lambda x, w: ROW(x, 32, 130, 9, 2.6, 2.6, "#4f5358", 1)), "be": P(CON, 0, 34, "none", lambda x, w: ROW(x, 3, 130, 13, 5, 5, "#4f5358", 3), lambda x, w: rect(x - w / 2 - 2, 27, w + 4, 5, "#7c8891", 1, EDGE) + rect(x - w / 2 - 2, 66, w + 4, 5, "#7c8891", 1, EDGE)),
    "vn": P(CON, 0, 26, "none", lambda x, w: ROW(x, 24, 124, 25, 11, 17, HOLE, 4), kind="two"), "czsk": P(CON, 1, 38, "none", None, lambda x, w: "".join(rect(x - 40, y, 80, 7, "#7c8891", 1, EDGE) for y in (26, 74)), kind="two"),
    "nz": P(CON, 0, 38, "none", lambda x, w: rect(x - 6, 0, 12, H, STEP, 0, EDGE), lambda x, w: rect(x - w / 2 - 1, 16, w + 2, 30, "#eef2f5", 1, OUT)), "my": P(CON, 1, 36, "none", lambda x, w: rect(x - 11, 26, 22, 42, BK, 1) + "".join(rect(x - 6 + (k % 2), 32 + k * 8, 12 - 2 * (k % 2), 4, WHITE) for k in range(4))),
    "crnum": P(CON, 1, 38, "onetwobars", lambda x, w: rect(x - w / 2, 10, w, 75, YE) + "".join(rect(x - w / 2, y, w, 2.5, BK) for y in (34, 59)) + "".join(f'<text x="{n1(x)}" y="{y}" font-size="17" font-family="Arial" font-weight="700" fill="{BK}" text-anchor="middle">{t}</text>' for y, t in ((29, "60"), (54, "24"), (79, "7")))),
    "gt": P(CON, 1, 34, "none", lambda x, w: rect(x - w / 2, 10, w, 46, "#ee5fa5") + rect(x - w / 2, 56, w, 70, "#2fa568")), "lb": P(YE, 0, 46, "none", kind="lattice"), "tn": P("#7e8992", 0, 34, "none", kind="lattice"),
    "mn": P(WOOD, 1, 24, "none", None, lambda x, w: rect(x + 7, 46, 21, 76, CON, 2, OUT) + rect(x - 14, 60, 43, 4, LINE, 1) + rect(x - 14, 90, 43, 4, LINE, 1), kind="wood"),
    "uy": P(CON, 1, 30, "utrident"), "in": P(CON, 0, 32, "trident"), "np": P(CON, 0, 32, "ntrident"), "al": P(CON, 1, 30, "triangle"), "bg": P(CON, 1, 32, "hooks"), "ar": P(CON, 1, 32, "arms"), "hang": P(CON, 1, 30, "hang"), "crpa": P(CON, 1, 32, "onetwo"),
    "do": P(CON, 0, 32, "ell", lambda x, w: rect(x - w / 2, 50, w, 80, "#4b8fd0")), "lv": P(WOOD, 1, 26, "hooks", kind="a"), "north": P(WOOD, 1, 28, "cap", kind="wood"),
    "gbie": P(WOOD, 1, 32, "none", lambda x, w: rect(x - 9, 40, 18, 22, YE, 1, EDGE) + path([(x - 5, 57), (x, 45), (x + 5, 57)], BK), lambda x, w: "".join(rect(x + (w / 2 - 1 if k % 2 else -w / 2 - 9), 4 + k * 13, 10, 3, LINE, 1) for k in range(6)), kind="wood"),
    "de": P(WOOD, 1, 32, "none", lambda x, w: rect(x - 9, 38, 18, 12, WHITE, 1, EDGE), kind="wood"), "gr": P(DARK, 1, 30, "lamp", kind="wood"), "usca": P(WOOD, 1, 30, "raised", kind="wood"), "ghke": P(WOOD, 1, 28, "metalbar", kind="wood"), "om": P(DARK, 1, 28, "above", kind="wood"),
    "bo": P(WOOD, 1, 24, "none", kind="crooked"), "lt": P(CON, 0, 28, "short", kind="support"), "uakg": P(CON, 0, 32, "short", lambda x, w: rect(x - w / 2, 48, w, 80, WHITE)), "bt": P(STEEL, 1, 20, "short", lambda x, w: rect(x - w / 2, 50, w, 80, BK)),
}
DESERT = {"om", "tn", "ghke", "mn", "bo"} # dry ground


def stem(p, x, w, y0, y1, i, inner=""):
    """A piece of the pole. inner is cut at its edges"""
    o = rect(x - w / 2, y0, w, y1 - y0, p["body"]) + inner
    if p["kind"] in ("wood", "a", "crooked"): o += "".join(line([(x + w * q, y0 + 8 + k), (x + w * q, y0 + 34 + k)], "#00000030", 1.2) for k, q in ((0, -.22), (26, .18), (52, -.1), (70, .28)) if y0 + 34 + k < y1)
    if p["rnd"]: o += rect(x - w / 2, y0, w, y1 - y0, "url(#r)")
    return f'<clipPath id="c{i}">{rect(x - w / 2, y0, w, y1 - y0, "#000")}</clipPath><g clip-path="url(#c{i})">{o}</g>' + rect(x - w / 2, y0, w, y1 - y0 + 3, "none", 0, OUT)


def draw(p, dry=0):
    k = p["kind"]; out = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}"><linearGradient id="r"><stop offset="0" stop-color="#000" stop-opacity=".34"/><stop offset=".35" stop-color="#000" stop-opacity="0"/><stop offset=".65" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".34"/></linearGradient><clipPath id="f">{rect(0, 0, W, H, "#000", 10)}</clipPath><clipPath id="l">{rect(0, 0, W / 2, H, "#000")}</clipPath><g clip-path="url(#f)">'
    out += rect(0, 0, W / 2, H, "#b9dcec") + rect(W / 2, 0, W / 2, H, "#a3c8da") + rect(W / 2, 96, W / 2, 40, "#c9b27c" if dry else "#86b266")
    x, y, w = 50, 30, max(9, p["w"] * .36); up = p["up"](x, w) if p["up"] else ""; pole = ""                       # the top
    if k == "lattice": pole = lattice(x, w + 7, y, H + 6, p["body"])
    elif k == "a": pole = line([(x + 5, y + 20), (x + 26, H + 6)], p["body"], 9) + stem(p, x, w, y, H + 4, 0)
    elif k == "two" and p["rnd"]: pole = stem(p, x - 8, w, y, H + 4, 0) + stem(p, x + 8, w, y, H + 4, 9)
    elif k == "crooked": pole = f'<path d="M{x + 7},{H + 6}Q{x - 11},{H - 30} {x + 3},{y + 34}T{x},{y}" fill="none" stroke="#4a5058" stroke-width="12"/><path d="M{x + 7},{H + 6}Q{x - 11},{H - 30} {x + 3},{y + 34}T{x},{y}" fill="none" stroke="{WOOD}" stroke-width="9.5"/>'
    else: pole = stem(p, x, w, y, H + 4, 0, up)
    out += f'<g clip-path="url(#l)">{pole}{TOP[p["top"]](x, y)}</g>'
    x, w = 150, p["w"]; foot = p["foot"] or (lambda x, w: ""); over = p["over"](x, w) if p["over"] else "" # the foot
    if k == "lattice": out += lattice(x, w, -20, G, p["body"])
    elif k == "a": out += line([(x + 4, -40), (x + 33, G)], p["body"], 17) + stem(p, x - 14, w * .8, -4, G, 1)
    elif k == "two": d = w / 2 + (1 if p["rnd"] else 7); out += stem(p, x - d, w, -4, G, 1, foot(x - d, w)) + stem(p, x + d, w, -4, G, 2, foot(x + d, w)) + over
    elif k == "crooked": d = f"M{x - 12},{G}Q{x + 24},{G - 44} {x - 2},{G - 74}T{x + 6},-6"; out += f'<path d="{d}" fill="none" stroke="#4a5058" stroke-width="{w + 3}"/><path d="{d}" fill="none" stroke="{WOOD}" stroke-width="{w}"/>' + circ(x + 3, 58, 3.4, "#6b4d33") + circ(x - 1, 92, 2.8, "#6b4d33")
    elif k == "support": out += line([(x - 2, -30), (x + 39, G + 1)], LINE, 18, ' style="stroke-linecap:butt"') + line([(x - 2, -30), (x + 39, G + 1)], "#b9b8b0", 15, ' style="stroke-linecap:butt"') + stem(p, x - 14, w, -4, G, 1)
    else: out += stem(p, x, w, -4, G, 1, foot(x, w)) + over
    out += path([(x - 44, G + 1), (x - 30, G - 5), (x - 22, G + 1), (x - 8, G - 3), (x + 4, G + 1), (x + 20, G - 4), (x + 30, G + 1), (x + 42, G - 4), (x + 50, G + 2), (x + 50, H), (x - 50, H), (x - 50, G + 2)], "#b39a62" if dry else "#6f9b52")
    return out + rect(W / 2 - 1, 0, 2, H, "#fff") + "</g></svg>"


def img(lid, r):
    k = r["id"].strip("*"); f = f"img/world-poles/{k}.svg"; open(f"{LEARN}/{f}", "w", encoding="utf-8", newline="\n").write(draw(POLE[k], k in DESERT)); return f


if __name__ == "__main__":
    os.makedirs(f"{LEARN}/img/world-poles", exist_ok=True)
    wc.build(LEARN, "world-poles", {"easy": wc.table(EASY), "middle": wc.table(MIDDLE), "hard": wc.table(HARD)}, SRC, img)
