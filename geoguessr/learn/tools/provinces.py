"""Province shapes for the hints of the Argentina map: adds base.area {name: path} to learn/geo/argentina-phone.js.
python provinces.py <workdir with prov.geojson> <learn dir>     run after geography.py

The country outline is cut along the province lines the map already draws, so a highlighted province matches them.
Vietnam needs none of this: its provinces are made of the 3-digit areas."""
import sys, os, re, json, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from maplib import Proj, f1, rd, write_js
from shapely.geometry import LineString, Point, Polygon, MultiLineString
from shapely.ops import nearest_points, unary_union
sys.stdout.reconfigure(encoding="utf-8")
W, OUT = sys.argv[1:3]; P = Proj(-74.0, -21.4, 20)
data = lambda kind: json.loads(open(os.path.join(OUT, kind, "argentina-phone.js"), encoding="utf-8").read().split("= ", 1)[1].rstrip(";\n"))
D, G = data("data"), data("geo")
rings = lambda d: [[tuple(map(float, q.split(","))) for q in re.findall(r"[\d.-]+,[\d.-]+", m)] for m in d.split("M") if m]
land = unary_union([Polygon(r).buffer(0) for v in D["r2"].values() for r in rings(v["d"]) if len(r) > 2]).buffer(.05).buffer(-.05)
if "M233.2,65L233.2,58.8" not in D["prov"]:   # the straight border between Salta and Formosa is missing in sprov.json
    top = land.intersection(LineString([(233.2, 58.8), (233.2, 0)])).bounds[1]; D["prov"] += f"M233.2,65L233.2,58.8L233.2,{f1(top)}"; print("Salta | Formosa added up to", f1(top))
    write_js(os.path.join(OUT, "data", "argentina-phone.js"), "window.LEARN_DATA", D)
lines = [LineString(r) for r in rings(D["prov"]) if len(r) > 1]; edge = land.boundary; more = []
for i, l in enumerate(lines):   # ends that stop just short of the country's edge or of the next line
    for e in (Point(l.coords[0]), Point(l.coords[-1])):
        to = min([edge] + [o for j, o in enumerate(lines) if j != i], key=e.distance)
        if .02 < e.distance(to) < 8: more.append(LineString([e, nearest_points(e, to)[1]]))
        elif e.distance(to) >= 8: print("open end at", e)
print(len(more), "ends extended, longest", round(max((m.length for m in more), default=0), 2)); cut = MultiLineString(lines + more).buffer(.12, cap_style="square")
real = {}
for f in rd(os.path.join(W, "prov.geojson"))["features"]:
    n = f["properties"]["n"]; n = "Tierra del Fuego" if n.startswith("Tierra") else "Buenos Aires" if n.startswith("Ciudad") else n
    real[n] = unary_union([real.get(n, Polygon()), P.shape(f["geometry"])])
part = collections.defaultdict(list)
for q in getattr(land.difference(cut), "geoms", [land]):
    n = max(real, key=lambda n: real[n].intersection(q).area)
    if real[n].intersects(q): part[n].append(q.buffer(.13, join_style="mitre"))
area = {}
for n, v in part.items():
    g = unary_union(v).simplify(.08); d = ""
    for q in getattr(g, "geoms", [g]):
        if q.area > .6: d += "M" + "L".join(f1(x) + "," + f1(y) for x, y in list(q.exterior.coords)[:-1]) + "Z"
    area[n] = d; print(f"{n}: {g.area / real[n].area:.3f} of the real area, overlap {g.intersection(real[n]).area / real[n].area:.3f}")
assert set(area) == {p[0] for p in G["base"]["provs"]}, set(area) ^ {p[0] for p in G["base"]["provs"]}
G["base"]["area"] = area; write_js(os.path.join(OUT, "geo", "argentina-phone.js"), "window.LEARN_GEO", G)
print("shapes", len(json.dumps(area)) // 1024, "KB")
