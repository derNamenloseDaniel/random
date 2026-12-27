"""Australia by state: data, index and drawings of learnable-clues-australia.html (australia-clues)
  MAPSHAPER=.../mapshaper python -X utf8 australia_clues.py <folder with adm1.geojson and ne_10m_admin_0_countries.geojson> <empty work folder> <learn dir>       needs shapely, fonttools, brotli
Shapes: Natural Earth 1:10m, public domain. Letters on the signs: Nunito (learn/fonts, OFL). After it: natural_earth_towns.py and state_roads.py for the road map.

Two layers. "plate": the ordinary plate of every state, blurred like in the game. "sign": which kinds of road numbers a state has, as clues (see "Clue pages" in QUIZ.md).
All drawings are our own. Every fact has two sources, checked in December 2026:
  plates   https://en.wikipedia.org/wiki/Vehicle_registration_plates_of_Australia (table of colors) and one photo of each plate on Wikimedia Commons, named there in the gallery "Current standard series"
  letters  https://en.wikipedia.org/wiki/Highways_in_Australia and the list of road routes of each state. Second source:
           NSW https://opendata.transport.nsw.gov.au/dataset/alpha-numeric-route-numbers (M, A, B)   QLD https://www.qld.gov.au/transport/safety/signs/route (M and A, white, blue and green markers)
           SA https://dit.sa.gov.au (M, A, B)   ACT Guide Signs MIS 12 of the ACT government   VIC https://wiki.openstreetmap.org/wiki/Victoria,_Australia_routes/Road (about 400 C roads)
           TAS https://www.oocities.org/marcelmonterie/aus.htm (A, B, C, no M) and https://alpsroads.net/roads/tas/nh_1 (green 1)   NT https://expressway.online/gallery/roads/nt/numbered/ (old and new signs mixed)
           WA https://www.mainroads.wa.gov.au (guidelines for direction signs: "retain the shield numbering system")
  the shape of the signs: photos on Wikimedia Commons. Left out: Brisbane's Metroads (six corners), they are disappearing and nothing we could open shows their colors.
The Northern Territory changes its signs only when they are replaced, so it has a bit of everything: always "also", never the answer.
South Australia has a C only on a few roads that come from Victoria, Canberra has one single B road (B52): "also" as well."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from maplib import write_js
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from shapely import make_valid
from shapely.geometry import box
from shapely.ops import unary_union

KEY = "australia-clues"; P = q.Proj(112.8, -9.8, 20)
#         name, group on the plate page, capital, name on the map
STATES = {"NSW": ("New South Wales", "colour", ("Sydney", 151.21, -33.87)), "NT": ("Northern Territory", "colour", ("Darwin", 130.84, -12.46)), "QLD": ("Queensland", "colour", ("Brisbane", 153.03, -27.47)),
          "SA": ("South Australia", "colour", ("Adelaide", 138.6, -34.93)), "WA": ("Western Australia", "blue", ("Perth", 115.86, -31.95)), "VIC": ("Victoria", "blue", ("Melbourne", 144.96, -37.81)),
          "TAS": ("Tasmania", "blue", ("Hobart", 147.33, -42.88)), "ACT": ("Canberra (ACT)", "blue", ("Canberra", 149.13, -35.28))}

# ---------------------------------------------------------------- plates, 372 x 134 mm
W, H = 200, 72
def r(x, y, w, h, f, rx=0): return f'<rect x="{x:g}" y="{y:g}" width="{w:g}" height="{h:g}" fill="{f}"' + (f' rx="{rx:g}"' if rx else "") + "/>"
def p(d, f, more=""): return f'<path d="{d}" fill="{f}"{more}/>'
def num(f, *spans, y=16, h=35):
    """The number, too blurred to read. spans: (from, to, how many letters)"""
    out = "".join(r(a + j * (b - a) / n + (b - a) / n * .13, y + (j % 3 == 1) * 1.2, (b - a) / n * .74, h - (j % 2) * 1.2, f, 3.5) for a, b, n in spans for j in range(n))
    return f'<g filter="url(#b)" opacity=".93">{out}</g>'
def word(f, a, b, y, h=7):
    """Name or slogan: only a smudge"""
    k = max(2, round((b - a) / 8)); w = (b - a) / k; return '<g filter="url(#s)" opacity=".85">' + "".join(r(a + j * w + .6, y + (j % 3 == 1) * .6, w - 1.7, h - (j % 2) * .7, f, 1.3) for j in range(k)) + "</g>"
def plate(back, edge, art): return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -2 {W} {H + 4}" width="{W}" height="{H + 4}"><filter id="b" x="-10%" y="-20%" width="120%" height="140%"><feGaussianBlur stdDeviation="1.7"/></filter>'
    f'<filter id="s" x="-10%" y="-40%" width="120%" height="180%"><feGaussianBlur stdDeviation=".9"/></filter><clipPath id="p"><rect x="1" y="1" width="198" height="70" rx="6"/></clipPath><g clip-path="url(#p)">{r(0, 0, W, H, back)}{art}</g>'
    f'<rect x="3.2" y="3.2" width="193.6" height="65.6" rx="4.5" fill="none" stroke="{edge}" stroke-width="2"/><rect x="1" y="1" width="198" height="70" rx="6" fill="none" stroke="#0007" stroke-width="1.4"/></svg>\n')
INK, WH, OCHRE, MAROON, BLUE, DARK, BRIGHT = "#1b1d22", "#f8f8f4", "#d9401c", "#5e1523", "#2349b4", "#274383", "#1f46e0"
def dots(f, *xs): return "".join(p(f"M{x},{30.5}l2.6,3.5-2.6,3.5-2.6-3.5Z", f) for x in xs)
PLATES = {
    "NSW": plate("#f0dc28", INK, num(INK, (12, 58, 2), (70, 122, 2), (134, 188, 2)) + dots(INK, 64, 128) + word(INK, 34, 166, 57)),
    "NT": plate(WH, OCHRE, num(OCHRE, (10, 60, 2), (72, 122, 2), (134, 190, 2)) + dots(OCHRE, 66, 128) + word(OCHRE, 14, 184, 57)),
    "QLD": plate(WH, MAROON, num(MAROON, (12, 92, 3), (106, 188, 3)) + dots(MAROON, 99) + word(MAROON, 18, 182, 57)),
    "SA": plate(WH, INK, num(INK, (10, 100, 4), (114, 190, 3)) + dots(INK, 107) + word(INK, 46, 154, 57)),
    "WA": plate(WH, BLUE, r(0, 0, W, 18, BLUE) + word(WH, 36, 84, 6.5, 6) + word(WH, 118, 166, 6.5, 6) + num(BLUE, (14, 104, 4), (120, 188, 3), y=24, h=38) + '<circle cx="101" cy="14" r="10.5" fill="#fff"/><path d="M90.5,14a10.5,10.5 0 0 0 21,0Z" fill="#f08a24"/><circle cx="101" cy="14" r="10.5" fill="none" stroke="#f3b36b" stroke-width="1.2"/>'),
    "VIC": plate(WH, DARK, num(DARK, (12, 82, 3), (118, 188, 3)) + p("M84,3H116L100,34Z", DARK) + word(WH, 91, 109, 7, 5) + word(DARK, 14, 186, 57)),
    "TAS": plate(WH, DARK, num(DARK, (8, 32, 1), (74, 118, 2), (134, 192, 2)) + p("M36,46C34,38 36,28 40,24l5,9 4-14 5,9 6-9 2,14 7-8c2,8 1,16-2,21q-15,9-31,0Z", "#d3c36a") + p("M47,30l5-5 4,3 5-3 4,6c1,8-3,15-8,18-6-3-10-10-10-19Z", "#8b7a3a") + p("M34,50q8-6 17,0t18-1", "none", ' stroke="#7f97b8" stroke-width="2.6" stroke-linecap="round"') + word(DARK, 20, 180, 57)),
    "ACT": plate(WH, BRIGHT, word(BRIGHT, 86, 114, 6, 7) + num(BRIGHT, (14, 88, 3), (108, 186, 3), y=18, h=34) + dots(BRIGHT, 98) + word(BRIGHT, 14, 186, 58)),
}

# ---------------------------------------------------------------- road signs
class Letters:
    def __init__(self, learn): self.f = instantiateVariableFont(TTFont(f"{learn}/fonts/nunito-latin.woff2"), {"wght": 800}); self.g = self.f.getGlyphSet(); self.m = self.f.getBestCmap(); self.u = self.f["head"].unitsPerEm
    def text(self, t, x, y, size, fill, wide=99):
        """as one path, in the middle of x, y"""
        n = [self.m[ord(c)] for c in t]; long = sum(self.g[k].width for k in n) / self.u; s = min(size, wide / long); b = BoundsPen(self.g); self.g[self.m[ord("1")]].draw(b); up = b.bounds[3] / self.u * s
        pen = SVGPathPen(None, lambda v: f"{v:.1f}".rstrip("0").rstrip(".") if "." in f"{v:.1f}" else f"{v:.1f}"); at = x - long * s / 2
        for k in n: self.g[k].draw(TransformPen(pen, (s / self.u, 0, 0, -s / self.u, at, y + up / 2))); at += self.g[k].width / self.u * s
        return p(pen.getCommands(), fill)
GREEN, GOLD, STATE = "#0b6b45", "#ffcf3a", "#1d57a5"
NATIONAL = "M18,4H82Q91,4 91,13V68Q91,76 84,79L50,95 16,79Q9,76 9,68V13Q9,4 18,4Z"  # flat on top, a point below
ROUND = "M16,5H84C93,18 97,32 95,48 91,72 74,87 50,95 26,87 9,72 5,48 3,32 7,18 16,5Z"
svg = lambda w, art: f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} 100" width="{w}" height="100">{art}</svg>\n'
def signs(L):
    letter = lambda t: svg(150, r(2, 14, 146, 72, GREEN, 10) + L.text(t, 75, 50, 60, GOLD, 130))
    white = lambda t: svg(100, p(NATIONAL, "#fff") + p(NATIONAL, "none", ' stroke="#17191e" stroke-width="4.4" transform="translate(5.5 5) scale(.89)"') + L.text(t, 50, 46, 50, "#17191e", 58))
    green = lambda t: svg(100, p(NATIONAL, GREEN, f' stroke="{GOLD}" stroke-width="6"') + L.text("NATIONAL", 50, 20, 14, GOLD, 64) + L.text(t, 50, 53, 48, GOLD, 58))
    blue = lambda t: svg(100, p(ROUND, STATE, ' stroke="#fff" stroke-width="4"') + L.text(t, 50, 46, 52, "#fff", 66))
    return {"roadc": [letter("C132"), letter("C155")], "roadb": [letter("B57"), letter("B68"), letter("B100")], "roadm": [letter("M1"), letter("M31"), letter("M2")],
            "white": [white("94"), white("95"), white("1")], "blue": [blue("30"), blue("60"), blue("10")], "gold": [green("1"), green("94")]}
WIKI = lambda t, n: ["Wikipedia: " + n, "https://en.wikipedia.org/wiki/" + t]
CLUES = [  # id, group, name, states, sometimes in, how to recognize it, exceptions, source
    ("roadc", "letter", "C and a number", "VIC TAS", "NT SA", "Small roads between villages, with three digits.", "South Australia has a few that come across the border from Victoria. The Northern Territory has them on some new signs.", WIKI("Highways_in_Australia", "Highways in Australia")),
    ("roadb", "letter", "B and a number", "NSW VIC SA TAS", "NT ACT", "The second level of main roads.", "Canberra has one, B52. The Northern Territory has them on some new signs.", WIKI("Highways_in_Australia", "Highways in Australia")),
    ("roadm", "letter", "M and a number", "NSW VIC QLD SA ACT", "", "Motorways. The west, the north and the island have none.", "", WIKI("Highways_in_Australia", "Highways in Australia")),
    ("white", "shield", "White shield", "WA QLD", "NT", "National route, black number. Elsewhere a letter has replaced it.", "The Northern Territory still has old signs.", ["Queensland Government: route marker signs", "https://www.qld.gov.au/transport/safety/signs/route"]),
    ("blue", "shield", "Blue shield", "WA QLD VIC", "NT", "State route, white number. In one of the states only in its biggest city.", "In Victoria nearly only in Melbourne. The Northern Territory still has old signs.", ["Queensland Government: route marker signs", "https://www.qld.gov.au/transport/safety/signs/route"]),
    ("gold", "shield", "Green shield, yellow number", "WA QLD TAS", "NT", "National highway. On the island there is only number 1.", "The Northern Territory still has old signs.", WIKI("National_Highway_(Australia)", "National Highway")),
]


if __name__ == "__main__":
    SRC, WORK, LEARN = sys.argv[1:4]; img = f"{LEARN}/img/{KEY}"; os.makedirs(img, exist_ok=True)
    save = lambda n, s: open(f"{img}/{n}.svg", "w", encoding="utf-8", newline="\n").write(s)
    for k, s in PLATES.items(): save(k, s)
    pics = {}
    for k, v in signs(Letters(LEARN)).items():
        pics[k] = [f"img/{KEY}/{k}{i or ''}.svg" for i in range(len(v))]
        for i, s in enumerate(v): save(f"{k}{i or ''}", s)
    fs = [f for f in q.rd(f"{SRC}/adm1.geojson")["features"] if f["properties"]["adm0_a3"] == "AUS" and f["properties"]["name"] not in ("Macquarie Island", "Lord Howe Island")]
    for f in fs: n = f["properties"]["name"]; f["properties"] = {"id": "NSW" if n.startswith("Jervis") else f["properties"]["iso_3166_2"][3:]}  # Jervis Bay is too small to see
    json.dump({"type": "FeatureCollection", "features": fs}, open(f"{WORK}/au.json", "w")); gj = q.simplify(f"{WORK}/au.json", "9%", WORK, "id"); G = {f["properties"]["id"]: make_valid(q.shape(f["geometry"])) for f in gj["features"]}; assert sorted(G) == sorted(STATES), list(G)
    base = [dict(key=k, n=n, a=k, g=g, geom=G[k], city=c) for k, (n, g, c) in sorted(STATES.items(), key=lambda s: s[1][0])]
    view = box(100, -47, 172, 0); nb = [make_valid(q.shape(f["geometry"])).intersection(view) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] not in ("AUS", "ATC", "CSI", "IOA") and q.shape(f["geometry"]).intersects(view)]
    D = q.write(KEY, LEARN, P, {"plate": [{**b, "img": f"img/{KEY}/{b['key']}.svg"} for b in base],
                                "sign": [dict(key=k, n=n, g=g, img=pics[k][0], on=on.split(), also=al.split(), hint=h, but=but, src=src) for k, g, n, on, al, h, but, src in CLUES] + [{**b, "g": "land", "skip": 1} for b in base]},
                base=dict(land=unary_union(nb).simplify(.03), names=[("Indonesia", 116.2, -8.6), ("Papua New Guinea", 143.6, -7.2)]), minarea=.8)
    for k, v in D["layers"]["sign"]["items"].items():
        if k in pics: v["pics"] = pics[k][1:]
    write_js(f"{LEARN}/data/{KEY}.js", "window.LEARN_DATA", D); print(D["fit"], {k: len(v["items"]) for k, v in D["layers"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB", D["base"]["names"], D["layers"]["plate"]["items"]["ACT"]["b"])
