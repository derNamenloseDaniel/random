"""Neighbors of Spain for the three maps of Spain: `land`, `borders` and `names` in geo/spain-provinces.js.

    python spain_land.py <workdir> <learn dir>          after spain.py and road_map.py

Reads geo_dl/ne_10m_admin_0_countries.geojson from workdir: Natural Earth, public domain. The Canaries are drawn as an inset south of the Balearic Islands: Africa ends before it."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from maplib import write_js
from shapely import make_valid
from shapely.geometry import MultiLineString, Polygon, box
from shapely.ops import linemerge, unary_union
W, OUT = sys.argv[1:3]
P = q.Proj(-9.4, 43.9, 60)  # as in spain.py
read = lambda p: (lambda t: (t[:t.index(" = ")], json.loads(t[t.index("{"):t.rindex("}") + 1])))(open(p, encoding="utf-8").read())
def solid(d):
    import re
    g = Polygon()
    for r in sorted((Polygon([tuple(map(float, x.split(","))) for x in re.findall(r"-?[\d.]+,-?[\d.]+", m)]).buffer(0) for m in d.split("M") if m.count(",") > 2), key=lambda p: -p.area): g = g.symmetric_difference(r)
    return g
I = read(os.path.join(OUT, "data/spain-provinces.js"))[1]["layers"]["region"]["items"]; mine = unary_union([solid(v["d"]) for v in I.values()]).buffer(.05); cn = I["CN"]["b"]
view = box(-22, 30, 14, 51); x0, y0, x1, y1 = cn; free = box(x0 - 30, y0 - 30, 9999, 9999)  # the room of the inset, and all below and right of it
C = {}
for f in q.rd(os.path.join(W, "geo_dl/ne_10m_admin_0_countries.geojson"))["features"]:
    p = f["properties"]; g = make_valid(q.shape(f["geometry"])).intersection(view)
    if p["ADM0_A3"] != "ESP" and not g.is_empty: C[p["ADM0_A3"]] = q.project(g, P).difference(free).buffer(0)
C = {k: v for k, v in C.items() if not v.is_empty and v.area > .3}
near = unary_union(list(C.values())); seam = near.buffer(2.2).intersection(mine.buffer(2.2)); land = unary_union([near.simplify(.35), seam.simplify(.2)]).buffer(0)  # seam: no gap between two outlines of the same border, it lies under the areas
edge = []; ks = sorted(C)
for i, a in enumerate(ks):
    for b in ks[i + 1:]:
        s = C[a].boundary.intersection(C[b].boundary.buffer(.02))
        if not s.is_empty: edge += [l for l in q._lines(linemerge(s) if s.geom_type == "MultiLineString" else s) if l.length > .5]
m = linemerge(MultiLineString(edge)); lines = [l.simplify(.35) for l in q._lines(m) if l.length > 4]; lines = [l for g in lines for l in q._lines(g.difference(mine)) if l.length > 1.5]
at = os.path.join(OUT, "geo/spain-provinces.js"); head, G = read(at); G["land"] = q.area_path(land, 1.2); G["borders"] = q.line_path(MultiLineString(lines))
G["names"] = [[n, *(round(v, 1) for v in P(x, y))] for n, x, y in (("Portugal", -8.1, 40.21), ("France", 1.27, 43.76), ("Morocco", -5.4, 34.7))]
write_js(at, head, G); print("countries", ks, "land", len(G["land"]) // 1000, "KB, borders", len(lines), "bounds", [round(v) for v in land.bounds], "Canaries", cn, "file", os.path.getsize(at) // 1000, "KB")
