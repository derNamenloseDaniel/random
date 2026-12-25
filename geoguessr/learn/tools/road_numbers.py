"""First digit of road numbers: data of the pages learnable-road-numbers-<country>.html (<country>-roads).

    MAPSHAPER=.../mapshaper python -X utf8 road_numbers.py SOURCES GEONAMES NE LEARN <ireland|britain|poland|finland|thailand>

SOURCES (rz_dl):
  <CC>*.json             every road with a number as [ref, highway, lon, lat], from the Overpass API (OpenStreetMap, ODbL): ways with highway=... and ref=..., "out tags center"
                         IE primary|secondary|tertiary, GB trunk|primary|secondary, PL primary|secondary|tertiary, FI also unclassified, TH also motorway|trunk
  gb/<ISO3>_ADM*.geojson borders from geoBoundaries
GEONAMES: cities500.txt (CC BY 4.0). NE: ne_10m_admin_0_countries.geojson (Natural Earth, public domain)
The areas are no official borders: digit_zones.py gives every place the digit that most roads around it have. It prints how many roads of an area have its digit."""
import collections, glob, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q, shapely
from digit_zones import zones
from shapely import make_valid
from shapely.geometry import box
from shapely.ops import unary_union

SRC, GN, NE, LEARN, WHO = sys.argv[1:6]
# code, borders, projection, km of the grid, number = pattern with the digit, names in the background, digit: name | towns
SET = {
    "ireland": ("IE", ("IRL", "ADM0", None), q.Proj(-10.7, 55.45, 100), 3, r"R ?([1-7])\d\d", [("Northern Ireland", -6.7, 54.62)], {
        "1": "Dublin and the northeast | Dublin, Drogheda, Dundalk", "2": "The northwest | Letterkenny, Sligo, Buncrana", "3": "The west | Galway, Castlebar, Longford", "4": "The middle, to the coast of Clare | Ennis, Athlone, Portlaoise",
        "5": "The southwest | Limerick, Tralee, Killarney", "6": "The south | Cork, Waterford, Kilkenny", "7": "The southeast | Bray, Wexford, Arklow"}),
    "britain": ("GB", ("GBR", "ADM1", ["England", "Scotland", "Wales"]), q.Proj(-8.8, 60.95, 40), 4, r"[AB]([1-9])\d{1,3}", [("Ireland", -7.7, 53.2), ("France", 1.2, 49.6)], {
        "1": "East of the A1 | Norwich, Cambridge, Hull", "2": "The southeast | Brighton, Dover, Maidstone", "3": "The southwest | Bristol, Plymouth, Southampton", "4": "Wales and the Midlands | Birmingham, Cardiff, Swansea",
        "5": "The northwest | Liverpool, Preston, Stoke-on-Trent", "6": "The Pennines and east of them | Leeds, Sheffield, Nottingham", "7": "The south of Scotland | Ayr, Dumfries, Kilmarnock", "8": "The west of Scotland | Glasgow, Inverness, Fort William", "9": "The east of Scotland | Aberdeen, Dundee, Perth"}),
    "poland": ("PL", ("POL", "ADM0", None), q.Proj(14.0, 54.95, 75), 5, r"([1-9])\d\d", [("Germany", 13.2, 52.3), ("Czechia", 15.6, 49.9), ("Slovakia", 19.6, 48.9), ("Ukraine", 24.6, 50.2), ("Belarus", 24.6, 53.2), ("Lithuania", 23.9, 54.6)], {
        "1": "The northwest | Szczecin, Koszalin, Piła", "2": "The north, and a piece in the west | Gdańsk, Bydgoszcz, Zielona Góra", "3": "The southwest | Wrocław, Legnica, Leszno", "4": "From Poznań to Opole | Poznań, Kalisz, Opole", "5": "From Toruń to Olsztyn | Toruń, Olsztyn, Elbląg",
        "6": "The northeast | Białystok, Łomża, Suwałki", "7": "The middle | Łódź, Radom, Kielce", "8": "The east | Lublin, Rzeszów, Zamość", "9": "The south | Kraków, Katowice, Gliwice"}),
    "finland": ("FI", ("FIN", "ADM0", None), q.Proj(19.0, 70.15, 32), 7, r"([1-9])\d{2,3}", [("Sweden", 20.3, 66.6), ("Norway", 23.5, 69.75), ("Russia", 31.3, 65.4), ("Estonia", 25.6, 59.2)], {
        "1": "The south coast | Helsinki, Turku, Porvoo", "2": "The southwest | Pori, Rauma, Forssa", "3": "The south, inland | Tampere, Lahti, Lappeenranta", "4": "The southeast | Mikkeli, Savonlinna, Joensuu", "5": "The east | Kuopio, Iisalmi, Lieksa",
        "6": "The middle, and a piece in the west | Jyväskylä, Äänekoski, Kurikka", "7": "The west coast | Vaasa, Seinäjoki, Kokkola", "8": "Around Oulu | Oulu, Kajaani, Kuusamo", "9": "Lapland | Rovaniemi, Kemi, Inari"}),
    "thailand": ("TH", ("THA", "ADM0", None), q.Proj(97.2, 20.6, 50), 7, r"([1-4])\d{2,3}", [("Myanmar", 96.2, 20.2), ("Laos", 102.6, 19.2), ("Cambodia", 104.6, 12.9), ("Malaysia", 101.7, 5.0), ("Vietnam", 106.2, 17.6)], {
        "1": "The north | Chiang Mai, Phitsanulok, Nakhon Sawan", "2": "The northeast | Nakhon Ratchasima, Khon Kaen, Udon Thani", "3": "The middle, to both coasts | Bangkok, Pattaya, Kanchanaburi", "4": "The south | Phuket, Surat Thani, Hat Yai"})}
CC, (A3, LEVEL, PICK), P, STEP, RX, NAMES, ITEMS = SET[WHO]

GB = q.rd(f"{SRC}/gb/{A3}_{LEVEL}.geojson")["features"]
land = unary_union([make_valid(q.shape(f["geometry"])) for f in GB if not PICK or f["properties"]["shapeName"] in PICK])
land = q.MultiPolygon([p for p in q._polys(land.simplify(.3 / P.s).buffer(0)) if p.area > 14 / P.s ** 2])
rows = [r for f in glob.glob(f"{SRC}/{CC}.json") + glob.glob(f"{SRC}/{CC}_*.json") for r in json.load(open(f))]; pts = []; roads = collections.defaultdict(collections.Counter)
for ref, _, lo, la in rows:
    for r in {x.strip() for x in re.split(r"[;,/]", ref)}:
        m = re.fullmatch(RX, r)
        if m: pts.append((m[1], lo, la)); roads[m[1]][r.replace(" ", "")] += 1
Z, right = zones(pts, land, step=STEP, smooth=1.5); print(WHO, len(pts), "pieces of road, right digit:", {d: round(float(v), 2) for d, v in right.items()})
T = {}
for l in open(GN, encoding="utf-8"):
    f = l.split("\t")
    if f[8] == CC:
        for i, n in enumerate((f[1], f[2], *f[3].split(","))):  # its own name counts more than another name of a larger town
            v = (i < 2, int(f[14] or 0))
            if v > T.get(n, (0, 0, (False, -1)))[2]: T[n] = (float(f[5]), float(f[4]), v)
items = []
for d, s in ITEMS.items():
    n, towns = (x.strip() for x in s.split("|")); t = towns.split(", ")
    for x in t:
        if shapely.distance(Z[d], shapely.Point(T[x][:2])) > .03: print("WRONG AREA", d, x, T[x], [k for k, g in Z.items() if g.distance(shapely.Point(T[x][:2])) < .03])
    items.append(dict(key=d, n=n, g=d, geom=Z[d], city=(t[0], *T[t[0]][:2]), more=[["Also", ", ".join(t[1:])]]))

x0, y0, x1, y1 = land.bounds; h = max(4, (y1 - y0) * .5); w = max(6, (P(0, y0)[1] - P(0, y1)[1]) / P.s * 1.1); view = box(x0 - w, y0 - h, x1 + w, min(80, y1 + h))
near = [(f["properties"]["ADM0_A3"], make_valid(q.shape(f["geometry"])).intersection(view)) for f in q.rd(NE)["features"]]; own = [g for a, g in near if a == A3]; near = unary_union([g for a, g in near if a != A3])
if PICK: near = unary_union([near, *[make_valid(q.shape(f["geometry"])) for f in GB if f["properties"]["shapeName"] not in PICK]])
back = unary_union([near, *[g.intersection(near.buffer(.12)) for g in own]]).simplify(.4 / P.s); back = q.MultiPolygon([p for p in q._polys(back.buffer(0)) if p.area > 20 / P.s ** 2])  # closes the gap between the two sources
big = sorted({(n, *T[n]) for s in ITEMS.values() for n in s.split("|")[1].strip().split(", ")}, key=lambda c: -c[3][1])
D = q.write(WHO + "-roads", LEARN, P, {"1": items}, base=dict(land=back, names=NAMES, cities=[(n, x, y, max(1, v[1] / 1000)) for n, x, y, v in big]), minarea=1)
D["roads"] = {d: " ".join(r for r, _ in c.most_common(14)) for d, c in sorted(roads.items())}  # real numbers for the questions
q.write_js(os.path.join(LEARN, "data", WHO + "-roads.js"), "window.LEARN_DATA", D); print({d: v[:40] for d, v in D["roads"].items()}, D["fit"])
