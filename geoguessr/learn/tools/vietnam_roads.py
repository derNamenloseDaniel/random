"""The road map of learnable-provinces-vietnam.html: python vietnam_roads.py <learn dir>
Takes roads, rivers, lakes, neighbour countries and towns from geo/vietnam-phone.js (geography.py, places.py) and moves them to the scale of data/vietnam-provinces.js.
Writes geo/vietnam-provinces.js. `lines` = borders of the 34 provinces, as on today's maps, for both sets of provinces. Run it after vietnam_provinces.py."""
import json, math, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from maplib import Proj, f1, sunk
sys.stdout.reconfigure(encoding="utf-8")
OUT = sys.argv[1]; A, B = Proj(101.9, 23.6, 42), Proj(102.1, 23.5, 46)
at = lambda x, y: (round((x / A.s + A.lon0 - B.lon0) * B.s, 1), round((B.y0 - A.y0 + y / A.s) * B.s, 1))
path = lambda d: re.sub(r"(-?[\d.]+),(-?[\d.]+)", lambda m: ",".join(map(f1, at(float(m[1]), float(m[2])))), d)
t = open(os.path.join(OUT, "geo", "vietnam-phone.js"), encoding="utf-8").read()
G, i = json.JSONDecoder().raw_decode(t, t.index("{")); G["towns"] = json.JSONDecoder().raw_decode(t, t.index("[", t.index("LEARN_GEO.towns")))[0]
d = open(os.path.join(OUT, "data", "vietnam-provinces.js"), encoding="utf-8").read(); D = json.JSONDecoder().raw_decode(d, d.index("{"))[0]
g = G["base"]; have = [(c[1], c[2]) for c in D["base"]["cities"]]; names = {c[0] for c in D["base"]["cities"]} | {"Hồ Chí Minh City"}; towns = []
rows = [(c[0], *at(c[1], c[2]), c[3]) for c in [*g["cities"], *G["towns"]] if c[0] not in names and not sunk(c[0], c[1] / A.s + A.lon0)]
for n, x, y, w in sorted(rows, key=lambda r: -r[3]):  # reach = distance to the next more important place, as in places.py
    r = min(math.hypot(a - x, b - y) for a, b in have)
    if r >= 3.2: have.append((x, y)); towns.append([n, x, y, w, round(r, 1)])
land = "".join(path(v) for k, v in g["land"].items() if k != "Vietnam")
lines = {}  # a border between two provinces is in both outlines
seg = lambda p: [tuple(map(float, q.split(","))) for q in p.split("L")]
for k, v in D["layers"]["province"]["items"].items():
    for ring in v["d"].split("M")[1:]:
        p = seg(ring.rstrip("Z"))
        for a, b in zip(p, p[1:] + p[:1]): lines.setdefault((min(a, b), max(a, b)), set()).add(k)
from shapely.geometry import MultiLineString
from shapely.ops import linemerge
inner = [s for s, k in lines.items() if len(k) > 1]; m = linemerge(MultiLineString(inner)); m = m.geoms if hasattr(m, "geoms") else [m]
draw = "".join("M" + "L".join(f1(x) + "," + f1(y) for x, y in l.coords) for l in m)
O = dict(roads=[[r[0], path(r[1]), *r[2:]] for r in g["roads"]], rivers=[[n, path(p)] for n, p in g["rivers"]], lakes=path(g["lakes"]), land=land, lines=draw, towns=towns)
with open(os.path.join(OUT, "geo", "vietnam-provinces.js"), "w", encoding="utf-8", newline="\n") as f: f.write("window.LEARN_GEO = " + json.dumps(O, ensure_ascii=False, separators=(",", ":")) + ";\n")
print({k: len(json.dumps(v)) // 1024 for k, v in O.items()}, "KB,", len(towns), "towns,", len(inner), "border pieces, neighbours:", [k for k in g["land"]])
