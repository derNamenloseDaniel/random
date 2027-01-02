"""License plates, for the whole world: data, index and drawings of learnable-plates-world.html
  FONTS=<folder with the Noto fonts> python world_plates.py <learn dir>          after world.py

Google blurs the numbers, so the drawings show gray blocks instead: color, strips and shape are what is left in the game.
The tables: see world_clues.py. PIC: the plates of a clue, from top to bottom. BOTH = one plate together with a second clue, SCENE draws that one."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import glyphs, world_clues as wc
LEARN = sys.argv[1] if len(sys.argv) > 1 else ""; sys.stdout.reconfigure(encoding="utf-8")
SRC = {
    "signlore": ("Signlore: license plates", "https://signlore.org/en/licence-plates"),
    "meta": ("MetaSpotter: license plates", "https://metaspotter.com/en/license-plates"),
    "geometas": ("Geometas: license plates", "https://geometas.com/metas/categories/license_plate"),
    "geoguess": ("GeoGuess: license plates", "https://geoguess.com/guides/licence-plates-by-country"),
}

PLATE = """
yellowstrip | yellow | Yellow with a blue strip | NL LU IL | PS | At both ends of the car. | plonkit/netherlands |
yellow | yellow | Yellow without a strip | CO LA NA OM | AU PE CX JP | At both ends of the car. The first two are short, in Namibia they are long. | signlore | In Peru and Australia only a part of the cars.
rear | yellow | White in front, yellow at the back | GB LK KE UG RW BW | HK GI JE IM CY FR SG | Always look at both ends of a car. | geoguess | In Cyprus and France only on old cars.
square | yellow | Yellow at the back and nearly square | KE | HK UG LK | The one in front is long and white. | geometas |
van | yellow | Yellow only on vans | DK HU | GR TH IN GH | Normal cars are white with a blue strip. | geometas | In Hungary only older vans. In many other countries taxis and trucks have their own color, too.
fade | yellow | Pale yellow, white at the bottom | DO | US PE | Short, and only at the back. | plonkit/dominican-republic | New Jersey has a similar one, and so do taxis in Peru.
orange | yellow | Orange on taxis, buses and trucks | EC CL | | Normal cars are white. | geometas | New ones in Ecuador only have an orange bar on top.
green | color | Green on vans | NO | IN | Normal cars are white. | geometas | In India it is for electric cars.
turquoise | color | Turquoise | BD | | Often together with white and black ones. | plonkit/bangladesh |
red | color | Red | BT NP | | In Nepal painted by hand, often in two lines. | signlore | New ones in Nepal are white.
blue | color | Blue | SN | AS | Long, with white characters. | plonkit/senegal | New ones are white with a blue strip.
blocks3 | color | Black with three white blocks | ID | | Motorcycles have one in front as well. | plonkit/indonesia | Since 2022 new ones are white.
blocks2 | color | Black with two white blocks | MY | MO | Long or in two lines, without any strip. | geometas |
black | color | Black | TN LI | MO SG MY MG NP BD SJ | Long in Tunisia, small in Liechtenstein. | signlore |
dot | color | White with a black dot in the middle | AR | | A black plate with a white edge. The blur leaves only the dot. | plonkit/argentina | New ones have a blue bar on top.
redfont | color | Reddish characters | BE | PY | White with a blue strip, the number looks pink. | geoguess |
bluebar | bar | Blue bar on top | BR AR UY PY | GT | White, a bit shorter than in Europe. | geoguess | Many old plates have no bar.
turqbar | bar | Turquoise bar on top, none in front | PA | | Short, and only at the back of the car. | plonkit/panama | Rarely the bar has another color.
twostrips | bar | Blue strips at both ends | IT FR AL | RE MQ | In France the one on the right is smaller. | plonkit/france |
shortfront | bar | Two blue strips, short in front | IT | | The one at the back is as long as anywhere in Europe. | plonkit/italy |
redstrip | bar | Red strip on the left | KG AL | IM AE | White otherwise. | geometas | Most in Albania have two blue strips.
yellowright | bar | Yellow strip on the right | PT | | Blue on the left, yellow on the right. | geoguess | New ones since 2020 have no yellow.
uastrip | bar | Blue and yellow strip | UA | | Blue on top, yellow below. | signlore | New ones have a blue strip with a small flag.
maroon | bar | Dark red, jagged strip | QA | | White, long or short. | signlore |
nostrip | bar | Long and white, no strip | RU CH IS | HR MK GR SE | Rare in Europe. In Switzerland the one in front is short. | geometas | In Croatia only old cars.
redblock | bar | Small red block after the first letters | MK | | White, some with a blue strip. | plonkit/north-macedonia |
reddot | bar | Red circle in the middle | ME | | White with a blue strip. | meta |
redlines | bar | Red lines above and below | AT | | White with a blue strip. | geoguess |
redframe | bar | Red frame | DK | GL BE | White, the blue strip is often missing. | signlore |
greenframe | bar | Green frame | SI | | White with a blue strip. | signlore |
small | shape | Short, with many designs | US CA MX | PR GU MP VI | Every state has its own colors. | geoguess |
japan | shape | Small, white or yellow | JP | | Two lines. Yellow is for very small cars. | geoguess |
nofront | shape | None in front | PA DO | PR US CA | In the USA it depends on the state. | plonkit/dominican-republic |
"""
BOTH = """
nl | yellow | Yellow + flat land | NL | | Canals and bricks. Luxembourg has hills. | plonkit/luxembourg |
lu | yellow | Yellow + hills | LU | | Fields and forests on rolling hills. The Netherlands are flat. | plonkit/luxembourg |
il | yellow | Yellow + dry land | IL | PS | With a blue strip, but it does not look like Europe. | plonkit/israel-west-bank |
co | yellow | Yellow + tropical | CO | LA PE | Short and without a strip. | plonkit/colombia |
la | yellow | Yellow + Lao script | LA | | Short and without a strip, in Asia. | signlore |
na | yellow | Yellow + dry, driving on the left | NA | AU | Long and without a strip. | signlore |
om | yellow | Yellow + Arabic | OM | IL PS | Without a strip. In other Arab countries most are white. | signlore |
gb | rear | Yellow at the back + brick houses | GB | IM JE GI | Ireland is white at both ends. | plonkit/united-kingdom |
lk | rear | Yellow at the back + round letters | LK | | Nobody else in South Asia has this for normal cars. | geometas |
ke | rear | Yellow at the back + savanna | KE | UG BW RW | In Kenya it is nearly square. | geometas |
rw | rear | Yellow at the back + driving on the right | RW | GI | All others with these plates drive on the left. | signlore |
ie | strip | White + green, driving on the left | IE | | A blue strip, and white at both ends. The United Kingdom is yellow at the back. | plonkit/united-kingdom |
mt | strip | White + dry, driving on the left | MT | CY | A blue strip and houses of yellow stone. | plonkit/united-kingdom |
cy | strip | White + Greek, driving on the left | CY | | A blue strip. Greece drives on the right. | plonkit/united-kingdom |
fr | strip | Two strips + rue | FR | RE MQ | The word tells more than the strips. | plonkit/france |
it | strip | Two strips + via | IT | | The word tells more than the strips. | plonkit/italy |
al | strip | Two strips + rruga | AL | XK | The word tells more than the strips. | plonkit/albania |
kg | strip | Red strip + Cyrillic | KG | | Albania also has a red strip, but our letters. | geometas |
ch | strip | No strip + Alps | CH | | Austria, Italy and France have strips. Liechtenstein is black. | geometas |
ru | strip | No strip + Cyrillic | RU | MK | Ukraine has blue and yellow on the left. | geometas |
is | strip | No strip + no trees | IS | | Wide land with moss and dark rock. | geometas |
dk | other | Yellow vans + ø | DK | | Norway also has the ø, but green vans. | geometas |
hu | other | Yellow vans + ő | HU | | Only older vans. Cars are white with a blue strip. | geometas |
ec | other | Orange taxis + green mountains | EC | CO | On or near the equator. | plonkit/ecuador |
cl | other | Orange taxis + dry mountains | CL | | A long and narrow country west of the Andes. | geometas |
br | other | Blue bar + rua | BR | | Portuguese. All neighbors with this bar write calle. | geoguess |
aruy | other | Blue bar + calle | AR UY PY | | Spanish. Brazil writes rua. | geoguess |
np | other | Red + Devanagari | NP | | The line on top of the letters. Bhutan has other letters. | signlore |
bt | other | Red + Dzongkha | BT | | Letters with long tails below. | plonkit/bhutan |
tn | other | Black + Arabic | TN | | Long and narrow. | geometas |
li | other | Black + Alps | LI | | Switzerland is white. | signlore |
mg* | other | Black + driving on the right | MG | TN LI | Malaysia, Singapore, Indonesia and Macau drive on the left. | signlore |
"""
W, H = 240, 110
for a, b, n in [(0xE80, 0xEFF, "NotoSansLao"), (0xD80, 0xDFF, "NotoSansSinhala")]: glyphs.RANGES.append((a, b, n))
glyphs.RANGES.insert(0, (0x600, 0x6FF, "NotoSansArabic"))
Y, WH, BK, BL, INK, RED, GR = "#f7c61c", "#fbfbf8", "#17181b", "#1d4fb4", "#3b3f47", "#c62828", "#1c8f4e"
SIZE = {"long": (150, 32), "mid": (118, 38), "short": (84, 42), "tiny": (100, 28), "square": (70, 48)}


def P(shape, bg, ink=INK, n=2, L=None, R=None, top=None, edge="#0006", **o): return dict(shape=shape, bg=bg, ink=ink, n=n, L=L, R=R, top=top, edge=edge, **o)


EU = dict(L=BL); wh = lambda **o: P("long", WH, **{**EU, **o})
USUAL = "AT BA BE BG CY CZ DE EE ES FI FR GR HR HU IE IT LT LV MT NO PL PT RO RS SE SI SK TR"  # white with a blue strip on the left: no clue of its own, shown after a miss (quiz.js, pictureOf)
PIC = {  # end of the car ("f" front, "b" back, "v" van, "t" truck, "c" car, "" none) and plate
    "yellowstrip": [("f", P("long", Y, L=BL, n=3)), ("b", P("long", Y, L=BL, n=3))], "yellow": [("f", P("short", Y)), ("b", P("short", Y))],
    "rear": [("f", P("long", WH)), ("b", P("long", Y))], "square": [("f", P("long", WH)), ("b", P("square", Y, rows=2))], "van": [("c", wh()), ("v", P("long", Y))],
    "fade": [("b", P("short", Y, fade=1))], "orange": [("c", P("short", WH)), ("t", P("short", "#f08a1d"))], "green": [("c", wh()), ("v", P("long", GR, ink="#0c3d22"))],
    "turquoise": [("", P("short", "#35b7ac", rows=2))], "red": [("", P("short", RED, ink="#ffe9e4", rows=2))], "blue": [("", P("long", "#2457b8", ink="#eef3ff"))],
    "blocks3": [("", P("long", BK, ink="#e9e9e4", n=3))], "blocks2": [("", P("long", BK, ink="#e9e9e4"))], "black": [("", P("long", BK, ink="#c9c9c6", n=1))], "dot": [("", P("short", WH, blob=1))],
    "redfont": [("", wh(ink="#d06a6a", n=3))], "bluebar": [("", P("mid", WH, top=BL))], "turqbar": [("b", P("short", WH, top="#4fc3c7"))],
    "twostrips": [("", wh(R=BL))], "shortfront": [("f", P("tiny", WH, L=BL, R=BL)), ("b", wh(R=BL))], "redstrip": [("", P("long", WH, L=RED))], "yellowright": [("", wh(R=Y, n=3))],
    "uastrip": [("", P("long", WH, L=(BL, Y), n=3))], "maroon": [("", P("long", WH, L="#7a1533", jag=1, n=1))], "usual": [("f", wh(n=3)), ("b", wh(n=3))], "nostrip": [("f", P("long", WH)), ("b", P("long", WH))],
    "redblock": [("", P("long", WH, mark=(.24, "r")))], "reddot": [("", wh(mark=(.4, "o")))], "redlines": [("", wh(lines=RED))], "redframe": [("", P("long", WH, edge=RED, thick=4))], "greenframe": [("", wh(edge=GR, thick=4))],
    "small": [("", P("short", "#dbe9f7", ink="#2b4a7d", top="#b8433c")), ("", P("short", "#f4e3b0", ink="#37533a"))], "japan": [("c", P("short", WH, ink="#2f7d5b", rows=2)), ("c", P("short", Y, rows=2))], "nofront": [("f", None), ("b", P("short", WH))],
}
YS, YN, RE, TWO, BB = P("long", Y, L=BL, n=3), P("short", Y), P("long", Y), wh(R=BL), P("mid", WH, top=BL)
PAIR = {  # plate, scene, badge: side they drive on
    "nl": (YS, "flat"), "lu": (YS, "hills"), "il": (YS, "desert"), "co": (YN, "palms"), "la": (YN, "=ໂຮງຮຽນ"), "na": (P("long", Y), "desert", "L"), "om": (P("mid", Y, n=3), "=مدرسة"), "gb": (RE, "brick", "", "b"), "lk": (RE, "=පාසල", "", "b"),
    "ke": (P("square", Y, rows=2), "acacia", "", "b"), "rw": (RE, "road", "R", "b"), "ie": (wh(), "hills", "L"), "mt": (wh(), "stone", "L"), "cy": (wh(), "=ΣΧΟΛΕΙΟ", "L"), "fr": (TWO, "=rue"), "it": (TWO, "=via"), "al": (TWO, "=rruga"),
    "kg": (P("long", WH, L=RED), "=мектеп"), "ch": (P("long", WH), "alps"), "ru": (P("long", WH), "=школа"), "is": (P("long", WH), "lava"), "dk": (P("long", Y), "=ø", "", "v"), "hu": (P("long", Y), "=ő", "", "v"),
    "ec": (P("short", "#f08a1d"), "andes", "", "t"), "cl": (P("short", "#f08a1d"), "atacama", "", "t"), "br": (BB, "=rua"), "aruy": (BB, "=calle"), "np": (P("short", RED, ink="#ffe9e4", rows=2), "=विद्यालय"), "bt": (P("short", RED, ink="#ffe9e4", rows=2), "=སློབ་གྲྭ"),
    "tn": (P("long", BK, ink="#c9c9c6", n=1), "=مدرسة"), "li": (P("tiny", BK, ink="#c9c9c6", n=1), "alps"), "mg": (P("mid", BK, ink="#c9c9c6"), "road", "R"),
}
rect = lambda x, y, w, h, f, r=0, more="": f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" fill="{f}"{f" rx={chr(34)}{r}{chr(34)}" if r else ""}{more}/>'


def plate(p, cx, cy, k=1.0, i=0):
    """One plate around cx, cy. The number is blurred like in the game"""
    w, h = (v * k for v in SIZE[p["shape"]]); x, y = cx - w / 2, cy - h / 2; r = 4 * k; bg = p["bg"]; out = ""
    if p.get("fade"): out += f'<linearGradient id="g{i}" x1="0" y1="0" x2="0" y2="1"><stop offset=".1" stop-color="{bg}"/><stop offset=".85" stop-color="{WH}"/></linearGradient>'; bg = f"url(#g{i})"
    out += f'<clipPath id="c{i}">{rect(x, y, w, h, "#000", r)}</clipPath><g clip-path="url(#c{i})">' + rect(x, y, w, h, bg); a, b, t = x + 5 * k, x + w - 5 * k, y + 5 * k; s = 13 * k
    if p["L"]:
        if isinstance(p["L"], tuple): out += rect(x, y, s, h / 2, p["L"][0]) + rect(x, y + h / 2, s, h / 2, p["L"][1])
        elif p.get("jag"): out += f'<path fill="{p["L"]}" d="M{x:.1f},{y:.1f}' + "".join(f"L{x + (21 if j % 2 else 13) * k:.1f},{y + h * j / 8:.1f}" for j in range(9)) + f'L{x:.1f},{y + h:.1f}Z"/>'; a += 8 * k
        else: out += rect(x, y, s, h, p["L"])
        a += s
    if p["R"]: out += rect(x + w - s, y, s, h, p["R"]); b -= s
    if p["top"]: out += rect(x, y, w, 10 * k, p["top"]); t += 9 * k
    if p.get("lines"): out += "".join(rect(x, y + q, w, 2.6 * k, p["lines"]) for q in (1.5 * k, h - 4 * k)); t += 3 * k
    bot = y + h - 5 * k - (3 * k if p.get("lines") else 0); n = p["n"]; gap = 9 * k; blur = ""
    if p.get("blob"): blur += f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="{17 * k:.1f}" ry="{11 * k:.1f}" fill="#111"/>'
    elif p.get("rows"): m = (t + bot) / 2; blur += rect(a + 10 * k, t, b - a - 20 * k, m - t - 2.5 * k, p["ink"], 3) + rect(a + 2 * k, m + 1.5 * k, b - a - 4 * k, bot - m - 1.5 * k, p["ink"], 3)
    else:
        spans = [(a, b)]; mk = p.get("mark")
        if mk: c = x + w * mk[0]; spans = [(a, c - 9 * k), (c + 9 * k, b)]
        if len(spans) == 1 and n > 1: q = (b - a - gap * (n - 1)) / n; spans = [(a + j * (q + gap), a + j * (q + gap) + q) for j in range(n)]
        blur += "".join(rect(u + 1.5 * k, t + 1.5 * k, v - u - 3 * k, bot - t - 3 * k, p["ink"], 3) for u, v in spans)
        if mk: out += rect(c - 6 * k, cy - 6.5 * k, 12 * k, 13 * k, RED, 1) if mk[1] == "r" else f'<circle cx="{c:.1f}" cy="{cy:.1f}" r="{7 * k:.1f}" fill="{RED}"/>'
    out += f'<g filter="url(#blur)" opacity=".78">{blur}</g></g>'; return out + rect(x, y, w, h, "none", r, f' stroke="{p["edge"]}" stroke-width="{p.get("thick", 1.5) * k:.1f}"')


def side(kind, x, y, k=1.0):
    """A car, van or truck from the side"""
    body = {"c": "M2,24V17q0,-4 5,-4l6,-1 6,-8q2,-2 5,-2h9q3,0 5,3l5,7q5,1 5,5v7z", "v": "M2,24V7q0,-4 4,-4h27q4,0 6,4l5,7q4,1 4,4v6z", "t": "M2,24V2h28v7h8q3,0 5,4l3,4v7z"}[kind]
    glass = {"c": "M17,12l4,-6h6v6zM29,12V6h3l5,6z", "v": "M31,13V7h3l5,6z", "t": "M32,16v-4h6l3,4z"}[kind]
    return f'<g transform="translate({x:.1f},{y:.1f}) scale({k})"><path fill="#eef1f4" d="{body}"/><path fill="#5b6c7f" d="{glass}"/><circle cx="12" cy="24" r="4.500" fill="#15181d"/><circle cx="38" cy="24" r="4.500" fill="#15181d"/></g>'.replace("4.500", "4.5")


def row(kind, p, cy, i, k=1.0, x0=0, w=W):
    """A plate on the end of a car with its lamps, or beside the car it belongs to"""
    cx = x0 + w / 2; h = 50 if p is None else max(46, SIZE[p["shape"]][1] * k + 10); out = ""
    if kind in ("f", "b"):
        out += rect(x0 + 4, cy - 23, w - 8, 46, "#5d7288" if kind == "f" else "#48596c", 10); lamp = "#fff3c4" if kind == "f" else "#e23b33"; lw = 20 if w > 150 else 9
        out += "".join(rect(x, cy - 13, lw, 13, lamp, 5) for x in (x0 + 10, x0 + w - 10 - lw))
    elif kind: out += side(kind, x0 + 8, cy - 15, 1.0 if w > 150 else .8); cx += 26
    if p: out += plate(p, cx, cy, k * (.92 if kind and w > 150 else 1), i)
    elif kind: out += f'<path d="M{cx - 16},{cy - 14}l32,28m0,-28l-32,28" stroke="#ffd2cc" stroke-width="6" stroke-linecap="round" fill="none"/>'
    return out


FILTER = '<filter id="blur" x="-20%" y="-30%" width="140%" height="160%"><feGaussianBlur stdDeviation="2.200"/></filter>'.replace("2.200", "2.2")


def draw(k):
    r = PIC[k]; bg = rect(0, 0, W, H, "#7b8a99", 10)
    if len(r) == 1: body = row(r[0][0], r[0][1], H / 2, 0) if r[0][0] else plate(r[0][1], W / 2, H / 2, {"long": 1.42, "short": 1.8, "mid": 1.6}.get(r[0][1]["shape"], 1.4))
    elif not r[0][0]: body = "".join(plate(p, W / 2 + d, H / 2, 1.2, i) for i, ((_, p), d) in enumerate(zip(r, (-56, 56))))
    else: body = "".join(row(e, p, y, i) for i, ((e, p), y) in enumerate(zip(r, (29, 81))))
    return glyphs.svg(W, H, FILTER + bg + body)


# ------------------------------------------------------------ the second clue: 86 wide, 98 high, from 148,6
SX, SY, SW, SH = 148, 6, 86, 98
path = lambda d, f, more="": f'<path d="{d}" fill="{f}"{more}/>'
sky = lambda c="#bfe0f2": rect(SX, SY, SW, SH, c)
at = lambda pts: "M" + "L".join(f"{SX + x},{SY + y}" for x, y in pts) + "Z"
def palm(x, y, h): return f'<path d="M{SX + x},{SY + y}q3,-{h // 2} -1,-{h}" stroke="#7b5a35" stroke-width="3.5" fill="none"/>' + "".join(f'<path d="M{SX + x - 1},{SY + y - h}q{dx // 2},{-9 if dy < 6 else -4} {dx},{dy}q{-dx // 2},-5 {-dx},{-dy}" fill="#2f8f46"/>' for dx, dy in ((18, 4), (-18, 4), (14, 13), (-14, 13), (5, -11)))
def acacia(x, y, s): return path(at([(x - 1.5 * s, y), (x + 1.5 * s, y), (x + s, y - 16 * s), (x - s, y - 16 * s)]), "#6b4b2c") + f'<ellipse cx="{SX + x}" cy="{SY + y - 18 * s}" rx="{19 * s}" ry="{6 * s}" fill="#5f8a3a"/>'
SCENE = {
    "flat": lambda: sky() + rect(SX, SY + 56, SW, 42, "#7fb354") + path(at([(30, 98), (62, 98), (47, 56), (44, 56)]), "#5b9bd0") + rect(SX + 10, SY + 47, 12, 9, "#a5502f") + path(at([(8, 48), (24, 48), (16, 40)]), "#5a3a2a") + rect(SX + 66, SY + 50, 9, 6, "#a5502f"),
    "hills": lambda: sky() + path(at([(0, 60), (18, 46), (40, 56), (62, 42), (86, 54), (86, 98), (0, 98)]), "#6ea356") + path(at([(0, 78), (26, 64), (54, 76), (86, 64), (86, 98), (0, 98)]), "#8dbf5c") + "".join(f'<circle cx="{SX + x}" cy="{SY + y}" r="5" fill="#3d7a3c"/>' for x, y in ((14, 68), (22, 66), (66, 70))),
    "desert": lambda: sky("#cfe4ee") + path(at([(0, 62), (20, 50), (44, 58), (70, 46), (86, 56), (86, 98), (0, 98)]), "#d9b57a") + path(at([(0, 80), (40, 70), (86, 82), (86, 98), (0, 98)]), "#e6c892") + "".join(f'<circle cx="{SX + x}" cy="{SY + y}" r="3" fill="#8a8a4e"/>' for x, y in ((20, 84), (58, 88), (70, 76))),
    "palms": lambda: sky() + path(at([(0, 66), (30, 52), (60, 60), (86, 50), (86, 98), (0, 98)]), "#4d9a4a") + rect(SX, SY + 80, SW, 18, "#79b84f") + palm(26, 86, 48) + palm(62, 90, 36),
    "alps": lambda: sky() + path(at([(0, 74), (22, 26), (38, 50), (58, 16), (86, 66), (86, 98), (0, 98)]), "#77879a") + path(at([(22, 26), (13, 45), (21, 41), (25, 47), (32, 41)]), "#fff") + path(at([(58, 16), (46, 36), (54, 33), (60, 40), (71, 39)]), "#fff") + rect(SX, SY + 76, SW, 22, "#7db35c"),
    "andes": lambda: sky() + path(at([(0, 60), (24, 28), (46, 52), (64, 22), (86, 50), (86, 98), (0, 98)]), "#3f7f45") + path(at([(0, 78), (30, 62), (60, 76), (86, 62), (86, 98), (0, 98)]), "#62a84f"),
    "atacama": lambda: sky("#a9d3f0") + path(at([(0, 60), (24, 30), (46, 52), (64, 24), (86, 50), (86, 98), (0, 98)]), "#a9704c") + path(at([(64, 24), (57, 33), (64, 31), (71, 33)]), "#fff") + rect(SX, SY + 76, SW, 22, "#c99a6b"),
    "lava": lambda: sky("#c5d3dc") + path(at([(0, 62), (30, 40), (52, 40), (86, 60), (86, 98), (0, 98)]), "#5a6168") + rect(SX, SY + 70, SW, 28, "#3c4044") + "".join(f'<ellipse cx="{SX + x}" cy="{SY + y}" rx="{w}" ry="4" fill="#7f9355"/>' for x, y, w in ((16, 78, 14), (58, 84, 18), (30, 92, 12))),
    "brick": lambda: sky("#cbd6dd") + "".join(rect(SX + x, SY + 44, 26, 36, "#a4553c") + path(at([(x - 1, 44), (x + 27, 44), (x + 13, 28)]), "#4c4f57") + rect(SX + x + 4, SY + 50, 7, 9, "#eaf2f7") + rect(SX + x + 15, SY + 50, 7, 9, "#eaf2f7") + rect(SX + x + 5, SY + 65, 8, 15, "#2d4a6b") for x in (2, 30, 58)) + rect(SX, SY + 80, SW, 18, "#8b9097"),
    "stone": lambda: sky("#a9d8f2") + "".join(rect(SX + x, SY + y, w, 82 - y, c) + "".join(rect(SX + x + 5 + j * 11, SY + y + 9, 5, 9, "#6d5a3e") for j in range((w - 4) // 11)) for x, y, w, c in ((0, 44, 30, "#e2c68d"), (30, 34, 28, "#d8b877"), (58, 48, 28, "#e8cf9b"))) + rect(SX, SY + 82, SW, 16, "#c9ad79"),
    "acacia": lambda: sky("#d5e6ea") + rect(SX, SY + 58, SW, 40, "#cfae5e") + acacia(28, 72, 1.3) + acacia(66, 62, .7),
}
def road(s):
    """The road from above: the car drives on this side"""
    x = SX + 27 if s == "L" else SX + 59; o = SX + 59 if s == "L" else SX + 27
    car = lambda c, f, up: rect(c - 9, SY + (52 if up else 14), 18, 32, f, 6) + rect(c - 6.5, SY + (59 if up else 32), 13, 7, "#26323e", 2)
    return rect(SX, SY, SW, SH, "#79ab57") + rect(SX + 10, SY, 66, SH, "#5c636b") + "".join(rect(SX + 41.5, SY + y, 3, 12, "#fff") for y in (4, 24, 44, 64, 84)) + car(x, "#f4c430", True) + car(o, "#dfe5ea", False) + f'<path d="M{x},{SY + 20}v24m-8,-15l8,-9 8,9" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
def badge(s): # a small road in the corner
    x, y = SX + SW - 36, SY + 4; l, r = (x + 9, x + 23) if s == "L" else (x + 23, x + 9)
    return rect(x, y, 32, 40, "#5c636b", 5, ' stroke="#fff" stroke-width="2"') + "".join(rect(x + 15, y + q, 2, 6, "#fff") for q in (5, 17, 29)) + f'<path d="M{l},{y + 32}v-22m-5,6l5,-7 5,7" stroke="#f4c430" stroke-width="3.500" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'.replace("3.500", "3.5")


def both(k):
    p, scene, *o = PAIR[k]; s = o[0] if o else ""; end = o[1] if len(o) > 1 else ""; w = 132; kk = min(116 / SIZE[p["shape"]][0], 1.25) * (.88 if end == "b" else 1); body = rect(0, 0, W, H, "#7b8a99", 10)
    if end == "b": body += rect(6, 20, w - 4, 70, "#48596c", 12) + "".join(rect(x, 27, 18, 12, "#e23b33", 5) for x in (13, 107)); body += plate(p, 70, 60, kk, 0)
    elif end: body += side(end, 40, 14, 1.2) + plate(p, 70, 78, kk, 0)
    else: body += plate(p, 70, 55, kk, 0)
    if scene[0] == "=": t = scene[1:]; pic = rect(SX, SY, SW, SH, "#fff") + glyphs.text(t, SX + SW / 2, SY + SH / 2 + (18 if s else 11), 60 if len(t) == 1 else 34, width=SW - 12)
    else: pic = road(s) if scene == "road" else SCENE[scene]()
    if s and scene != "road": pic += badge(s)
    body += f'<clipPath id="s">{rect(SX, SY, SW, SH, "#000", 8)}</clipPath><g clip-path="url(#s)">{pic}</g>' + rect(SX, SY, SW, SH, "none", 8, ' stroke="#fff" stroke-width="2"')
    return glyphs.svg(W, H, FILTER + body)


def img(lid, r):
    k = r["id"].strip("*"); f = f"img/world-plates/{'plate' if lid == 'plate' else 'both'}-{k}.svg"; open(f"{LEARN}/{f}", "w", encoding="utf-8", newline="\n").write(draw(k) if lid == "plate" else both(k)); return f


if __name__ == "__main__":
    os.makedirs(f"{LEARN}/img/world-plates", exist_ok=True)
    wc.build(LEARN, "world-plates", {"plate": wc.table(PLATE), "both": wc.table(BOTH)}, SRC, img, {"israel-west-bank": "Israel"})
    f = f"{LEARN}/data/world-plates.js"; t = open(f, encoding="utf-8").read(); a = 'window.LEARN_DATA = {'; assert a in t
    open(f, "w", encoding="utf-8", newline="\n").write(t.replace(a, a + '"usual":' + json.dumps({"img": img("plate", {"id": "usual"}), "on": USUAL.split()}, separators=(",", ":")) + ",", 1))
