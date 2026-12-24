"""Roads, rivers and lakes for the road map of a quiz page: python road_map.py <brazil|mexico|south-africa> <geo dir> <learn dir> [road files ...]

geo dir (Natural Earth 1:10m, public domain): rivers.geojson, ne_10m_lakes.geojson, ne_roads.geojson
brazil        federal roads from OpenStreetMap (ODbL), files of the Overpass API: ways with highway=motorway|trunk|primary|secondary and ref ^BR- in Brazil, "out tags geom"
mexico        federal roads from Natural Earth
south-africa  the lines of data/south-africa-highways.js (OpenStreetMap)
Writes geo/<key>.js: {roads:[[number, line, length]], rivers:[[name, line]], lakes}. Everything else on the road map is in the data of the page."""
import sys, os, re, json, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from maplib import merc
from shapely import make_valid
from shapely.geometry import shape, LineString, MultiLineString, box
from shapely.ops import unary_union, linemerge
sys.stdout.reconfigure(encoding="utf-8")
WHO, G, OUT, *FILES = sys.argv[1:]; KEY = WHO + "-phone"
P, BOX = {"brazil": (q.Proj(-74.1, 5.4, 20), (-76, -36, -32, 8)), "mexico": (q.Proj(-117.2, 32.8, 26), (-120, 12, -84, 35)), "south-africa": (q.Proj(16.4, -22.0, 48), (13, -36.5, 37, -20))}[WHO]
rd = lambda f: json.load(open(f, encoding="utf-8")); view = box(*BOX)

exact = lambda lo, la: ((lo - P.lon0) * P.s, (P.y0 - merc(la)) * P.s)  # not rounded: the two carriageways of a motorway would fall on each other and break into pieces


def data(k): t = open(os.path.join(OUT, "data", k + ".js"), encoding="utf-8").read(); return json.loads(t[t.index("{"):].rstrip().rstrip(";"))


def lines(g): return [l for l in (g.geoms if hasattr(g, "geoms") else [g]) if l.geom_type == "LineString" and l.length]
def merged(v): u = unary_union(v); return linemerge(u) if hasattr(u, "geoms") else u
def thin(g, tol): return linemerge(unary_union(lines(g))).simplify(tol) if len(lines(g)) > 1 else g.simplify(tol)


ROADS = collections.defaultdict(list)
if WHO == "south-africa":
    for l, pre in (("n", "N"), ("r", "R")):
        for k, v in data("south-africa-highways")["layers"][l]["items"].items(): ROADS[pre + k] = [LineString([tuple(map(float, c.split(","))) for c in m.split("L")]) for m in v["line"].split("M")[1:] if "L" in m]
elif WHO == "mexico":
    for f in rd(os.path.join(G, "ne_roads.geojson"))["features"]:
        p = f["properties"]
        if p["sov_a3"] == "MEX" and p["name"] and p["type"] in ("Major Highway", "Secondary Highway", "Beltway") and re.fullmatch(r"\d+D?", p["name"].strip()): ROADS[p["name"].strip()] += lines(q.project(shape(f["geometry"]), P))
else:
    seen = set()
    for f in FILES:
        for e in rd(f)["elements"]:
            if e["type"] != "way" or e["id"] in seen or len(e.get("geometry", [])) < 2: continue
            seen.add(e["id"]); l = LineString([exact(c["lon"], c["lat"]) for c in e["geometry"]])
            for r in {m for m in re.findall(r"BR-(\d{3})", e["tags"]["ref"])}: ROADS[r].append(l)
    # both carriageways of a dual road as one line: each number is drawn once, on a grid of about 1 km
    for n, v in ROADS.items():
        out, used = [], set()
        for l in sorted(lines(merged(v)), key=lambda l: -l.length):
            pts = [l.interpolate(i * .12) for i in range(int(l.length / .12) + 1)] + [l.interpolate(1, normalized=True)]; run, last = [], None
            for p in pts:
                c = (round(p.x / .3), round(p.y / .3)); near = any((c[0] + a, c[1] + b) in used for a in (-1, 0, 1) for b in (-1, 0, 1))
                if near:
                    if len(run) > 1: out.append(LineString([*run, (p.x, p.y)]))
                    run = []; last = (p.x, p.y)
                else: run += [last, (p.x, p.y)] if last and not run else [(p.x, p.y)]; last = None  # starts where the other line is, no gap
            if len(run) > 1: out.append(LineString(run))
            used |= {(round(p.x / .3), round(p.y / .3)) for p in pts}
        ROADS[n] = out
tol = {"brazil": .35, "mexico": .2, "south-africa": .35}[WHO]; R = []
for n, v in ROADS.items():
    g = MultiLineString(v) if len(v) > 1 else v[0] if v else None
    if g is None: continue
    s = thin(g, tol)
    if not lines(s): continue
    s = MultiLineString([l for l in lines(s) if l.length > .4] or [lines(s)[0]]); R.append([n, q.line_path(s), round(s.length)])
R = sorted((r for r in R if r[1]), key=lambda r: -r[2]); RV = collections.defaultdict(list)
for f in rd(os.path.join(G, "rivers.geojson"))["features"]:
    if f["geometry"] and f["geometry"]["coordinates"] and shape(f["geometry"]).intersects(view): RV[f["properties"]["name"] or ""] += lines(q.project(shape(f["geometry"]).intersection(view), P))
rivers = [[n, q.line_path(thin(MultiLineString(v), .4))] for n, v in RV.items()]; rivers = [r for r in rivers if r[1]]
lk = [q.project(make_valid(shape(f["geometry"])).intersection(view), P) for f in rd(os.path.join(G, "ne_10m_lakes.geojson"))["features"] if f["geometry"] and shape(f["geometry"]).intersects(view)]
lakes = q.area_path(unary_union([l.buffer(0) for l in lk]).simplify(.25), .6) if lk else ""
os.makedirs(os.path.join(OUT, "geo"), exist_ok=True); D = dict(roads=R, rivers=rivers, lakes=lakes); q.write_js(os.path.join(OUT, "geo", KEY + ".js"), "window.LEARN_GEO", D)
print({k: len(json.dumps(v)) // 1024 for k, v in D.items()}, "KB,", len(R), "roads", [r[0] for r in R[:12]])
