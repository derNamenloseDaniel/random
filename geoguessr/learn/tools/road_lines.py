"""Road lines of the world: data, index and drawings of learnable-road-lines-world.html
  python road_lines.py <learn dir>          after world.py, the outlines come from data/world.js

MID: the color of the line in the middle of normal roads. W white, Y yellow, B both are common. Compared for every country in Street View: the map "Colours of Centre Line" on
Wikimedia Commons, GeoHints, Geomastr and Plonk It. All other countries: the Commons map alone. Where the sources disagree or say nothing, the country is gray and not asked.
CLUES: lines that only some countries have. id | group | name | typical in | sometimes in | how to recognize it (at most 110 characters) | source
Only facts were taken. The drawings are own ones: a camera 2.4 m above a straight road, every line with its length in meters."""
import json, os, sys
LEARN = sys.argv[1]; sys.stdout.reconfigure(encoding="utf-8")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from maplib import write_js

MID = dict(
    Y="KE RW LB KR TW TH KH NO CA US MX GT CR PA DO CO EC PE PY BR PR VI GU MP AS" + " CN TL BZ SV HN NI CU HT BB GY MH FM PW",
    B="JP ID PH VN IN AE QA TR UG FI NZ AR UY BO CL" + " KP",
    W="TN SN GH NG ST BW NA ZA LS SZ IL PS JO OM GE KZ KG NP BT BD LK MN LA MY SG IS SE DK EE LV LT GB IE FR BE NL LU MC DE CH AT LI PL CZ SK HU SI ES PT AD IT SM MT HR BA RS ME XK AL MK GR BG RO CY RU UA AU GL FO IM JE GI RE CW CX HK MO"
      + " MA DZ EG SL LR CI GQ CG CD ET TZ SC KM MG MU ZM ZW IQ IR SA BH KW AM AZ UZ TM TJ PK MV MM BN VA BY MD JM TT VE SR VU FJ TV NR WS TO GG KY FK GP MQ MF GF AW BQ")
EDGE = "ZA BW NA LS SZ IL JO OM AE"  # yellow lines at the edges

CLUES = """
double | mid | Two yellow lines | US BR TW | CA MX PE AR CO EC PA CR GT DO PY KE RW TH KH KR JP PH NZ FI NO GR TR LB VN ID | The normal line in the middle here. White lines at the edges. | Plonk It: USA | united-states
single | mid | One yellow line | CA MX GT PA KE RW KR TH | US BR TW PE CO EC CR DO PY KH JP LB VN ID PH FI NO UG TR QA AE BO | Solid or dashed. White lines at the edges. | Plonk It: Canada | canada
orange | mid | Orange-yellow line | NO | PH | The yellow has a clear touch of orange. On larger roads, small ones have no line in the middle. | Plonk It: Norway | norway
mix | mid | Yellow line beside white dashes | AR UY FI PH JP BO | TR | One side may pass, the other may not. | Plonk It: Argentina | argentina
triple | mid | White dashes between two yellow lines | UY | CA PH | Three lines in the middle. In South America nobody else has them. | Plonk It: Uruguay | uruguay
allyellow | mid | All lines yellow | CL | AU BR IN ID NZ MK OM RO KR TW TR AE | In the snowy south, in the mountains and in national parks. All other roads have only white lines. | Plonk It: Chile | chile
twowhite | mid | Two white lines | PL GR DK MY | | Very common here, rare in most other countries. White lines at the edges. | Plonk It: Poland | poland
reflect | mid | Long dashes with reflectors | GB | | Small reflectors sit in the gaps between the dashes. | Plonk It: United Kingdom | united-kingdom
blocks | mid | Dashes made of two shifted blocks | FR | | Not common, but found nowhere else. | Plonk It: France | france
tiny | mid | Very short yellow dashes | VN | | Much shorter than dashes elsewhere. White and longer ones are found there, too. | Plonk It: Vietnam | vietnam
green | mid | Green line in the middle | NL | | Between two white lines. Not on every road, but found nowhere else. | Plonk It: Netherlands | netherlands
threewhite | mid | Three white lines | ZA | BW NA LS SZ | Dashes between two solid lines, and yellow lines at the edges. | Plonk It: South Africa | south-africa
yellowedge | edge | Yellow lines at the edges | ZA BW NA LS SZ IL JO OM AE | PS QA NG NP IN LK SG TR | White in the middle. Found at the southern tip of Africa and in the Middle East. | Plonk It: South Africa | south-africa
yellowdash | edge | Yellow dashes at the edges | IE | NZ | White in the middle. Very common there. | Plonk It: Ireland | ireland
longdash | edge | Long white dashes at the edges, no line in the middle | NO | IS | Smaller roads. The dashes are clearly longer than those of the neighbors. | Plonk It: Norway | norway
verylong | edge | Very long white dashes at the edges | FR | SN | The longest ones in Europe, with wide gaps. White dashes in the middle. | Geometas | *https://geometas.com/metas/categories/street_markings
shortdash | edge | Short white dashes at the edges | SE NL EE RO | LT ES IS TN FR FI | Clearly shorter than a car. All lines are white. | Plonk It: Sweden | sweden
squares | edge | Small white squares at the edges | DK | SE RO | Each piece is about as long as it is wide. | Plonk It: Denmark | denmark
nomiddle | edge | White lines at the edges only | CZ TW PE PA LK | DE AT PL SK NZ | Nothing in the middle, on smaller roads. | Plonk It: Czechia | czechia
rededge | edge | Red lines at the edges | TW | GB ZA NA | No stopping here. Mostly in cities. | Plonk It: Taiwan | taiwan
zigzag | mark | White zigzag lines | GB | IE | In front of a crosswalk, mostly in cities. | Plonk It: beginner's guide | beginners-guide
bars | mark | Thick yellow bars across the road | MY | GB | They tell drivers to slow down. | Plonk It: Malaysia | malaysia
"""

# ---------------------------------------------------------------- drawings
W, H, TOP, HOR, F, CAM = 240, 180, 24, 62, 205, 2.4
WHITE, YELLOW, ORANGE, RED, GREEN = "#f7f7f4", "#f6c21c", "#ee8f1c", "#d8362b", "#3f9b52"
SKY, GRASS, FIELD, ROAD = "#cfe0ee", "#93b173", "#83a263", "#62676e"
at = lambda x, z: (W / 2 + F * x / z, HOR + F * CAM / z)
fmt = lambda v: f"{round(v, 1):g}"


def quad(x0, x1, z0, z1, c, x2=None):
    """A piece of paint from z0 to z1 meters ahead, x2: where its far end begins"""
    d = 0 if x2 is None else x2 - x0; z0 = max(z0, 2.9)
    if z1 <= z0: return ""
    p = [at(x0, z0), at(x1, z0), at(x1 + d, z1), at(x0 + d, z1)]
    return f'<path fill="{c}" d="M{"L".join(fmt(a) + "," + fmt(b) for a, b in p)}Z"/>'


def line(x, c, dash=None, gap=0, w=.2, start=3.4, end=95):
    """Solid, or dashes and gaps in meters"""
    if not dash: return quad(x - w / 2, x + w / 2, 2.9, end, c)
    o = []; z = start - (dash + gap)
    while z < end: o.append(quad(x - w / 2, x + w / 2, z, min(z + dash, end), c)); z += dash + gap
    return "".join(o)


def road(*paint, half=3.1, edge=.55):
    g = f'<path fill="{SKY}" d="M0,0H{W}V{HOR + 2}H0Z"/><path fill="{FIELD}" d="M0,{HOR - 5}L60,{HOR - 9}L120,{HOR - 4}L185,{HOR - 10}L{W},{HOR - 5}V{HOR + 6}H0Z"/><path fill="{GRASS}" d="M0,{HOR + 2}H{W}V{H}H0Z"/>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 {TOP} {W} {H - TOP}">{g}{quad(-half - edge, half + edge, 2.9, 95, ROAD)}{"".join(paint)}</svg>\n'


E = 2.9  # the edge lines
sides = lambda c=WHITE, **k: line(-E, c, **k) + line(E, c, **k)
two = lambda c, d=.2: line(-d, c, w=.17) + line(d, c, w=.17)
mid = lambda c, dash=3, gap=5, **k: line(0, c, dash, gap, **k)


def reflectors():
    return "".join(quad(-.13, .13, z, z + .1, "#2b3038") + quad(-.1, .1, z + .1, z + .45, "#fffbe0") for z in (8.7, 14.7, 20.7, 26.7))


def blocks():
    o = ""; z = 3.6
    while z < 80: o += quad(-.2, 0, z, z + 1.6, WHITE) + quad(0, .2, z + 1.6, z + 3.2, WHITE); z += 6.4
    return o


def zigzag():
    o = ""
    for x in (-E, 0, E):
        z, s = 3.0, 1
        while z < 24: o += quad(x - .08 - s * .22, x + .08 - s * .22, z, z + 2, WHITE, x - .08 + s * .22); z += 2; s = -s
    return o + "".join(quad(x - .25, x + .25, 26, 30, WHITE) for x in (-2.5, -1.5, -.5, .5, 1.5, 2.5))


def both():
    """Two roads side by side: white here, yellow there"""
    a, b = (DRAW[k]().split(">", 1)[1].rsplit("</svg>", 1)[0] for k in ("white", "yellow")); w = W // 2 - 2
    half = lambda x, s: f'<svg x="{x}" width="{w}" height="{H}" viewBox="{(W - w) // 2} 0 {w} {H}">{s}</svg>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 {TOP} {W} {H - TOP}"><path fill="#fff" d="M0,0H{W}V{H}H0Z"/>{half(0, a)}{half(w + 4, b)}</svg>\n'


pair = lambda c: line(-.42, c, w=.17) + line(.42, c, w=.17)
DRAW = dict(
    white=lambda: road(sides(), mid(WHITE)), yellow=lambda: road(sides(), line(0, YELLOW)), both=both,
    double=lambda: road(sides(), two(YELLOW)), single=lambda: road(sides(), line(0, YELLOW)), orange=lambda: road(sides(), mid(ORANGE, 9, 3)),
    mix=lambda: road(sides(), line(-.2, YELLOW, w=.17), line(.2, WHITE, 3, 4, w=.17)), triple=lambda: road(sides(), pair(YELLOW), mid(WHITE, 3, 4, w=.17)),
    allyellow=lambda: road(sides(YELLOW), mid(YELLOW, 3, 5)), twowhite=lambda: road(sides(), two(WHITE)), reflect=lambda: road(sides(), mid(WHITE, 4, 2, start=4), reflectors()),
    blocks=lambda: road(sides(), blocks()), tiny=lambda: road(sides(), mid(YELLOW, 1, 2)), green=lambda: road(sides(dash=3, gap=3), quad(-.32, .32, 2.9, 95, GREEN), pair(WHITE)),
    threewhite=lambda: road(sides(YELLOW), pair(WHITE), mid(WHITE, 3, 4, w=.17)), yellowedge=lambda: road(sides(YELLOW), mid(WHITE)), yellowdash=lambda: road(sides(YELLOW, dash=2, gap=2), mid(WHITE, 2, 5)),
    longdash=lambda: road(sides(dash=4, gap=2)), verylong=lambda: road(sides(dash=20, gap=6, start=15), mid(WHITE, 3, 7)), shortdash=lambda: road(sides(dash=1, gap=2), mid(WHITE, 3, 7)),
    squares=lambda: road(sides(dash=.3, gap=.3, w=.3, end=45), two(WHITE)), nomiddle=lambda: road(sides()), rededge=lambda: road(sides(RED), line(0, YELLOW)), zigzag=lambda: road(zigzag()),
    bars=lambda: road(sides(), mid(WHITE), *[quad(-2.8, -.25, z, z + .55, YELLOW) for z in (4, 5.6, 7.2, 8.8, 10.4, 12, 13.6, 15.2)]))


# ---------------------------------------------------------------- data
if __name__ == "__main__":
    rd = lambda p: (lambda t: json.loads(t[t.index("{", t.index(" = ")):t.rindex("}") + 1]))(open(f"{LEARN}/{p}", encoding="utf-8").read())
    D, IX = rd("data/world.js"), rd("index/world.js"); A = D["layers"]["country"]["items"]; of = {k: c for c, ks in MID.items() for k in ks.split()}
    assert sum(len(v.split()) for v in MID.values()) == len(of), "a country is listed twice"; assert not set(of) - set(A), set(of) - set(A)
    os.makedirs(f"{LEARN}/img/world-lines", exist_ok=True)
    for k, f in DRAW.items(): open(f"{LEARN}/img/world-lines/{k}.svg", "w", encoding="utf-8", newline="\n").write(f())
    own = dict(NO="orange", US="double", BR="double", TW="double")  # what is normal there
    pic = lambda k: own[k] if k in own else "yellowedge" if k in EDGE.split() and of[k] == "W" else dict(W="white", Y="yellow", B="both")[of[k]]; items = {}
    for k, v in A.items():
        v = {a: b for a, b in v.items() if a not in ("img", "fh", "city", "aka", "once", "hint")}
        if k in of: v |= {"m": of[k], "img": f"img/world-lines/{pic(k)}.svg"} | ({"e": 1} if k in EDGE.split() else {})
        else: v["skip"] = 2
        items[k] = v
    clues = {}
    for l in CLUES.strip().split("\n"):
        k, g, n, on, also, hint, by, url = [x.strip() for x in l.split("|")]; on, also = on.split(), also.split()
        assert len(hint) <= 110 and not set(on) & set(also) and k in DRAW, k; assert all(A[c]["sv"] == 2 and not A[c].get("t") for c in on), k; assert not set(also) - set(A), k
        clues[k] = dict(n=n, g=g, on=on, img=f"img/world-lines/{k}.svg", hint=hint, src=[by, url[1:] if url[0] == "*" else "https://www.plonkit.net/" + url], **({"also": also} if also else {}))
    write_js(f"{LEARN}/data/world-lines.js", "window.LEARN_DATA", {"fit": D["fit"], "layers": {"mid": {"items": items}, "special": {"items": clues}}, "base": D["base"]})
    seen = [k for k, v in items.items() if not v.get("skip")]; sv = [k for k in seen if items[k]["sv"] == 2]; X = IX["items"]["country"]
    write_js(f"{LEARN}/index/world-lines.js", '(window.LEARN_INDEX ||= {})["world-lines"]', {"w": IX["w"], "h": IX["h"], "thumb": IX["thumb"], "items": {"mid": [r for r in X if r[0] in sv], "special": [[k, v["n"], "", v["g"]] for k, v in clues.items()]}})
    print(len(seen), "countries asked,", len(sv), "in Street View:", {c: sum(of[k] == c for k in sv) for c in "WYB"}, "| in Street View but unknown:", [k for k, v in items.items() if v.get("sv") == 2 and k not in of], "|", len(clues), "lines")
