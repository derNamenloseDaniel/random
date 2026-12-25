"""The road map of the world map: python world_roads.py <work dir> <learn dir>          after world.py

work dir: geo_dl/ with rivers.geojson, ne_10m_lakes.geojson, ne_roads.geojson and ne2_dl/places.geojson (ne_10m_populated_places), all from Natural Earth 1:10m (public domain)
          ne_dl/ne_10m_geography_regions_polys.geojson, the large islands and island groups; isl_dl/a.json, the other islands from Wikidata (CC0)
Writes geo/world.js: {roads:[["", line]], rivers:[["", line]], lakes, lines: borders between countries, cities:[[name, x, y, thousands]], isles:[[name, x, y, width, height, 1 = group]]} and tools/de/world_cities.txt, the German names.
Only the large long-distance roads, rivers and cities: the whole world has to stay smooth on a phone."""
import sys, os, re, json, collections, unicodedata
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from maplib import merc
from shapely import STRtree
from shapely.geometry import shape, LineString, MultiLineString, Point
from shapely.ops import linemerge, unary_union
sys.stdout.reconfigure(encoding="utf-8")
W, OUT = sys.argv[1:3]; WIDE, CUT, TOP = 2600, -168.6, 83.7; F = WIDE / 360
rd = lambda f: json.load(open(f"{W}/{f}", encoding="utf-8"))["features"]
P = lambda lo, la: ((lo + 360 if lo < CUT else lo) * F - CUT * F, (merc(TOP) - merc(max(-80, min(83.7, la)))) * F)
t = open(f"{OUT}/data/world.js", encoding="utf-8").read(); D = json.loads(t[t.index("{"):].rstrip().rstrip(";"))["layers"]; I, C = D["country"]["items"], D["capital"]["items"]
for k, lo, la in (("DE", 13.4, 52.52), ("BR", -47.9, -15.8)): x, y = P(lo, la); c = I[k]["city"]; assert abs(x - c[1]) < 1 and abs(y - c[2]) < 1, ("projection", k, x, y, c)


fold = lambda s: "".join(c for c in unicodedata.normalize("NFD", s.lower()) if c.isalnum())
EN = {"Føroyar": "Faroe Islands", "Bear Is.": "Bear Island", "Bjørnøya": "Bear Island", "Truk": "Chuuk", "San Cristobal": "Makira", "Cheju I.": "Jeju Island", "Ṭarābulus": "Tripoli", "Orel": "Oryol", "Al Khalil": "Hebron", "Kondoz": "Kunduz", "Dumyat": "Damietta", "Sakarya": "Adapazarı", "Icel": "Mersin", "Nazret": "Adama", "Jullundur": "Jalandhar", "Shache": "Yarkant", "Dayr az Zawr": "Deir ez-Zor", "Jinxi": "Huludao", "Hangu": "Hangu"}
def english(name, en):  # the English names in the data are sometimes those of another place: they have to look like the main name
    if name in EN: return EN[name]
    a, b = fold(name or ""), fold(en or ""); return en if en and (not a or name.isupper() and not b or any(a[i:i + 3] in b for i in range(max(1, len(a) - 2)))) else (name.title() if name.isupper() else name)
def lines(g): return [l for l in (g.geoms if hasattr(g, "geoms") else [g]) if l.geom_type == "LineString" and l.length]
def flat(g):  # lines on the map, without the jump at the edge
    o = []
    for l in (g["coordinates"] if g["type"] == "MultiLineString" else [g["coordinates"]]):
        run = []
        for c in l:
            p = P(c[0], c[1])
            if run and abs(p[0] - run[-1][0]) > 900: o.append(run); run = []
            run.append(p)
        o.append(run)
    return [LineString(r) for r in o if len(r) > 1]
def thin(ls, tol, least): return MultiLineString([s for l in lines(linemerge(unary_union(ls))) if l.length >= least for s in [l.simplify(tol)]])


R = [f for f in rd("geo_dl/ne_roads.geojson") if f["geometry"] and not re.match("Ferry|Track", f["properties"]["type"])]
near = lambda f: f["properties"]["scalerank"] <= 4 or f["properties"]["type"] == "Unknown" and f["properties"]["scalerank"] <= 5
roads = thin([l for f in R if near(f) for l in flat(f["geometry"])], .4, 3)
rivers = thin([l for f in rd("geo_dl/rivers.geojson") if f["geometry"] and f["properties"]["scalerank"] <= 4 for l in flat(f["geometry"])], .3, 3)
lakes = []
for f in rd("geo_dl/ne_10m_lakes.geojson"):
    g = shape(f["geometry"]) if f["geometry"] else None
    if g is None or (f["properties"].get("scalerank") or 9) > 5: continue
    for p in q._polys(g):
        s = q._polys(shape({"type": "Polygon", "coordinates": [[P(*c[:2]) for c in p.exterior.coords]]}).buffer(0).simplify(.35)); lakes += [x for x in s if x.area > 2.5]
# borders: what the outlines of two countries have in common
seen = collections.Counter()
for v in I.values():
    for ring in v["d"].split("M")[1:]:
        p = ring.rstrip("Z").split("L"); p.append(p[0])
        for a, b in {tuple(sorted(e)) for e in zip(p, p[1:]) if e[0] != e[1]}: seen[a, b] += 1
xy = lambda s: tuple(map(float, s.split(","))); borders = linemerge([LineString([xy(a), xy(b)]) for (a, b), n in seen.items() if n > 1])
# cities: the capitals under the names of the quiz, then the largest ones. German names for the German page
caps = [(v["city"], v["n"]) for v in C.values() if v.get("city") and not v.get("t")]; tree = STRtree([Point(c[1], c[2]) for c, _ in caps]); pop, rest, de = {}, [], {}
for f in rd("ne2_dl/places.geojson"):
    p = f["properties"]; x, y = P(p["LONGITUDE"], p["LATITUDE"]); i = int(tree.nearest(Point(x, y))); n = english(p["NAME"], p["NAME_EN"]); near = Point(x, y).distance(Point(*caps[i][0][1:]))
    if near < 3 and (fold(caps[i][1]) in fold(n) or fold(n) in fold(caps[i][1]) or p["ADM0CAP"] == 1 and near < 2): pop[i] = max(pop.get(i, 0), p["POP_MAX"]); continue
    if p["POP_MAX"] >= 250000 or p["SCALERANK"] <= 3 and p["POP_MAX"] >= 20000: rest.append((n, x, y, p["POP_MAX"])); de[n] = p.get("NAME_DE") or n
o = [[n, round(c[1], 1), round(c[2], 1), max(1, round(pop.get(i, 20000) / 1000))] for i, (c, n) in enumerate(caps)]; seat = {a[0] for a in o}
for n, x, y, w in sorted(rest, key=lambda a: -a[3]):
    if n not in seat and all(abs(x - a[1]) + abs(y - a[2]) > 1.6 for a in o): o.append([n, round(x, 1), round(y, 1), round(w / 1000)])
o.sort(key=lambda a: -a[3])
# islands: the large ones and the groups from Natural Earth, the small ones from Wikidata where a separate piece of a country is drawn. An island that is called like its country needs no name of its own
own = {fold(v["n"]) for v in I.values()} | {fold(v["n"]) + "island" for v in I.values()}; same = lambda n: fold(n) in own or fold(n) + "s" in own or fold(re.sub(r" (Island|Islands)$", "", n)) in own
isles, taken = [], []
FIX = {"Mainland Tasmania": ("Tasmania", "Tasmanien"), "Zemlya Georga": ("George Land", "Georg-Land"), "Aru Islands Regency": ("Aru Islands", "Aru-Inseln"), "Laccadive Islands": ("Lakshadweep", "Lakshadweep"), "Cheju Do": ("Jeju Island", "Jejudo"), "Jeju Do": ("Jeju Island", "Jejudo"), "Jeju-Do": ("Jeju Island", "Jejudo"), "Mergui Archipelago": ("Mergui Archipelago", "Mergui-Archipel"), "Tuamotus": ("Tuamotu Islands", "Tuamotu-Inseln")}; NOT = {"Labrador", "Nova Scotia", "Peloponnese", "Darien Gap"}  # no islands
box = lambda g: (round(g.bounds[2] - g.bounds[0], 1), round(g.bounds[3] - g.bounds[1], 1))
for f in rd("ne_dl/ne_10m_geography_regions_polys.geojson"):
    p = {k.lower(): v for k, v in f["properties"].items()}; c = str(p["featurecla"]).lower(); n = english(p["name"], p.get("name_en"))
    if "island" not in c or not n or p.get("scalerank", 9) > 7 or n in NOT: continue
    g = max((shape({"type": "Polygon", "coordinates": [[P(*q[:2]) for q in o.exterior.coords]]}).buffer(0) for o in q._polys(shape(f["geometry"]))), key=lambda g: g.area) if "group" not in c else unary_union([shape({"type": "Polygon", "coordinates": [[P(*q[:2]) for q in o.exterior.coords]]}).buffer(0) for o in q._polys(shape(f["geometry"]))])
    if g.is_empty or box(g)[0] > 900 or same(n) or n.isupper() or g.centroid.y > P(0, -58)[1]: continue
    if n in FIX: n, d = FIX[n]; de[n] = d
    m = g.representative_point() if "group" not in c else g.centroid
    if "group" not in c: taken.append(g)
    isles.append([n, round(m.x, 1), round(m.y, 1), *box(g), 1 if "group" in c and re.search(r"(Islands|Archipelago|Group|Chain|Antilles|Land|Zemlya|Indies|Isles|nesia|Gwaii|Hebrides|Cyclades|Lakshadweep)( |$)", n) else 0]); de.setdefault(n, p.get("name_de") or n)
W0 = [(r["en"]["value"], r.get("de", {}).get("value"), int(r["n"]["value"]), P(*map(float, re.findall(r"-?[\d.]+(?:E-?\d+)?", r["xy"]["value"])[:2]))) for r in json.load(open(f"{W}/isl_dl/a.json", encoding="utf-8"))["results"]["bindings"] if not re.match(r"Q\d", r["en"]["value"])]
wt = STRtree([Point(w[3]) for w in W0]); big = STRtree(taken); names0 = {a[0] for a in isles}
for v in I.values():
    for ring in v["d"].split("M")[1:]:
        p = ring.rstrip("Z").split("L")
        if len(p) < 3 or any(seen[tuple(sorted(e))] > 1 for e in zip(p, p[1:] + p[:1]) if e[0] != e[1]): continue
        g = LineString([xy(a) for a in p + p[:1]]).convex_hull if len(p) < 4 else shape({"type": "Polygon", "coordinates": [[xy(a) for a in p + p[:1]]]}).buffer(0)
        if g.is_empty or g.area > 120 or any(taken[i].buffer(.2).contains(g.representative_point()) for i in big.query(g)): continue
        c = [W0[i] for i in wt.query(g.buffer(.35), predicate="contains")]
        c = [w for w in c if w[0] not in NOT]
        if not c or v["d"].count("M") == 1: continue  # one island is the whole country
        n, d, k, _ = max(c, key=lambda w: w[2])
        if n in names0 or same(n): continue
        names0.add(n); m = g.representative_point(); isles.append([n, round(m.x, 1), round(m.y, 1), *box(g), 0]); de.setdefault(n, d or n)
isles.sort(key=lambda a: -a[3] * a[4]); isles = list({a[0]: a for a in reversed(isles)}.values())[::-1]
G = dict(roads=[["", q.line_path(roads)]], rivers=[["", q.line_path(rivers)]], lakes="".join(q.area_path(p) for p in lakes), lines=q.line_path(borders), cities=o, isles=isles)
q.write_js(f"{OUT}/geo/world.js", "window.LEARN_GEO", G); names = {a[0]: de[a[0]] for a in o + isles if a[0] in de}
open(f"{OUT}/tools/de/world_cities.txt", "w", encoding="utf-8", newline="").write("# German names of the cities on the road map of the world and of the islands, from Natural Earth and Wikidata. Written by tools/world_roads.py\n\n## world\n\n" + "".join(f"{n}\n={'' if g == n else ' ' + g}\n" for n, g in sorted(names.items())))
print(len(isles), "islands,", len(o), "cities;", ", ".join(f"{k} {len(json.dumps(v)) // 1024} KB" for k, v in G.items()), "| points on roads", sum(len(l.coords) for l in lines(roads)))
