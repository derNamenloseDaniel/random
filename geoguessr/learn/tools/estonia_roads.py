"""Two-digit road numbers of Estonia: data of learnable-road-numbers-estonia.html (estonia-roads)

    MAPSHAPER=.../mapshaper python -X utf8 estonia_roads.py SRC WORK ROADS LEARN       needs shapely

SRC: adm1.geojson, ne_10m_admin_0_countries.geojson, ne_10m_lakes.geojson and ne_roads.geojson from Natural Earth (public domain). WORK: an empty folder
ROADS: {"roads": {number: [[lon, lat], …]}, "length": {number: km}}: the places on each road in order, from the list "Tugimaantee" and the pages of the single roads in the Estonian Wikipedia (Special:Export, January 1, 2027, CC BY-SA 4.0, only for facts), with the coordinates of the places from Wikidata (CC0) and GeoNames (CC BY 4.0)
The rule: the support roads (tugimaanteed) 12 to 84 are numbered county by county. Nobody writes that down, so check() proves it with all of them: a road starts in the county of its block. 49 and 71 start a few km before it. 71 and 63 are never asked (OUT), and no road with more than half of it in other counties.
The counties of Natural Earth are those from before the reform of 2017, and so are the numbers (Värska belonged to Põlva, Lihula to Lääne). Road 53 is 4 km long and has no places in the list, its page puts it into Vardja near Viljandi.
85 to 95 were numbered later and are anywhere. Local roads have five digits, but signs show only the last three, and those repeat in every county."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from main_roads import km, net, snap
from shapely import make_valid
from shapely.geometry import LineString, Point, box
from shapely.ops import unary_union

KEY = "estonia-roads"; P = q.Proj(21.7, 59.75, 150)
#       last number, county, part of the map, biggest town
BLOCK = {"12": (18, "Harju", "1", ("Tallinn", 24.75, 59.44)), "20": (24, "Lääne-Viru", "1", ("Rakvere", 26.36, 59.35)), "25": (26, "Järva", "1", ("Paide", 25.56, 58.89)), "27": (29, "Rapla", "1", ("Rapla", 24.79, 59.01)), "31": (31, "Lääne", "1", ("Haapsalu", 23.54, 58.94)),
         "32": (35, "Ida-Viru", "1", ("Narva", 28.19, 59.38)), "36": (38, "Jõgeva", "2", ("Jõgeva", 26.39, 58.75)), "39": (47, "Tartu", "2", ("Tartu", 26.73, 58.38)), "49": (57, "Viljandi", "2", ("Viljandi", 25.59, 58.36)), "58": (60, "Pärnu", "2", ("Pärnu", 24.5, 58.39)),
         "61": (63, "Põlva", "3", ("Põlva", 27.07, 58.06)), "64": (70, "Võru", "3", ("Võru", 27.02, 57.83)), "71": (73, "Valga", "3", ("Valga", 26.05, 57.78)), "75": (79, "Saare", "4", ("Kuressaare", 22.49, 58.25)), "80": (84, "Hiiu", "4", ("Kärdla", 22.75, 59.0))}
OUT = {"63", "71"}  # 63 is in Võru county since 2017, 71 starts in Tartu county and ends in Põlva county
of = lambda n: next(k for k, b in BLOCK.items() if int(k) <= int(n) <= b[0])


def check(way, G):
    """where each road starts, and where most of it is"""
    bad = []; away = set()
    for n, l in way.items():
        k = of(n); r = LineString(l); s = r.intersection(G[k].buffer(.02)).length / max(r.length, 1e-9); far = G[k].distance(Point(l[0])) * 80
        if far > 1.5: bad.append((n, round(far, 1)))
        if s <= .5: away.add(n); print("mostly in another county:", n, round(s, 2))
    print(f"{len(way)} roads, {len(way) - len(bad)} start in the county of their number, {len(way) - len(away)} are mostly there; km before it:", bad); assert {n for n, _ in bad} == {"49", "71"}; return away


if __name__ == "__main__":
    SRC, WORK, ROADS, LEARN = sys.argv[1:5]; R = json.load(open(ROADS, encoding="utf-8")); name = {b[1]: k for k, b in BLOCK.items()}; raw = []
    for f in q.rd(f"{SRC}/adm1.geojson")["features"]:
        if f["properties"]["adm0_a3"] == "EST" and f["properties"]["name"] in name: raw.append({"type": "Feature", "properties": {"id": name[f["properties"]["name"]]}, "geometry": q.mapping(make_valid(q.shape(f["geometry"])))})
    assert len(raw) == 15, len(raw)
    json.dump({"type": "FeatureCollection", "features": raw}, open(f"{WORK}/ee.json", "w")); G = {f["properties"]["id"]: make_valid(q.shape(f["geometry"])) for f in q.simplify(f"{WORK}/ee.json", "45%", WORK, "id")["features"]}
    lake = unary_union([make_valid(q.shape(f["geometry"])) for f in q.rd(f"{SRC}/ne_10m_lakes.geojson")["features"] if f["geometry"] and box(26.8, 57.7, 28.3, 59.1).contains(q.shape(f["geometry"]).representative_point())]).simplify(.004); assert lake.area > .3  # Peipus: the border runs through it
    cut = lambda g, least: q.MultiPolygon([p for p in q._polys(make_valid(g.difference(lake))) if p.area > least]); G = {k: cut(g, .001) if g.intersects(lake) else g for k, g in G.items()}
    N = net(f"{SRC}/ne_roads.geojson", (21.5, 57.4, 28.4, 59.9)); way = {}
    for n, l in R["roads"].items():
        if not 12 <= int(n) <= 84 or len(l) < 2: continue
        l = [tuple(c) for c in l]; s, far = snap(N, l, 2.5, 1.2); a, b = (sum(km(x, y) for x, y in zip(v, v[1:])) for v in (s, l)); way[n] = s if a < 1.25 * b and s[0] != s[-1] else l
    away = check({n: l for n, l in R["roads"].items() if n in way}, G)
    items = [dict(key=k, n=b[1], a=k if int(k) == b[0] else f"{k}–{b[0]}", g=b[2], geom=G[k], city=b[3]) for k, b in BLOCK.items()]
    view = box(16, 54, 34, 63); nb = [make_valid(q.shape(f["geometry"])).intersection(view) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] in ("LVA", "RUS", "FIN", "SWE", "LTU", "BLR")]
    D = q.write(KEY, LEARN, P, {"1": items}, base=dict(land=cut(unary_union(nb), 0).simplify(.006), names=[("Latvia", 25.6, 57.5), ("Russia", 28.3, 58.9), ("Finland", 25.2, 60.25)],
        cities=[("Tallinn", 24.75, 59.44, 438), ("Tartu", 26.73, 58.38, 91), ("Narva", 28.19, 59.38, 54), ("Pärnu", 24.5, 58.39, 40), ("Kohtla-Järve", 27.27, 59.4, 33), ("Viljandi", 25.59, 58.36, 17), ("Rakvere", 26.36, 59.35, 15), ("Kuressaare", 22.49, 58.25, 13), ("Võru", 27.02, 57.83, 12), ("Valga", 26.05, 57.78, 12), ("Haapsalu", 23.54, 58.94, 10), ("Paide", 25.56, 58.89, 8), ("Kärdla", 22.75, 59.0, 3)]), minarea=.5)
    D["ways"] = {n: q.line_path(q.project(q.MultiLineString([l]), P).simplify(.3)) for n, l in way.items()}  # drawn after an answer, and all of them with an open county
    D["roads"] = {k: " ".join(n for n in sorted(way) if of(n) == k and n not in OUT | away) for k in BLOCK}  # for the questions
    q.write_js(f"{LEARN}/data/{KEY}.js", "window.LEARN_DATA", D); print(D["fit"], D["roads"], os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
