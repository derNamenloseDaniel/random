"""First digit of the road numbers of Bulgaria: data of learnable-road-numbers-bulgaria.html (bulgaria-roads)

    MAPSHAPER=.../mapshaper python -X utf8 bulgaria_roads.py SRC PAGES PLACES LEARN       needs shapely, numpy, scipy

SRC: adm1.geojson, ne_10m_admin_0_countries.geojson and ne_roads.geojson from Natural Earth (public domain)
PAGES: {title: wikitext} of all 464 pages "Републикански път I-…, II-…, III-…" of the Bulgarian Wikipedia (Special:Export, January 1, 2027, CC BY-SA 4.0), only for facts: the places on a road, where it leaves which other road, and on which side
PLACES: settlements.json of the npm package geobul, the places of Bulgaria with their coordinates (https://github.com/yurukov/Bulgaria-geocoding)
The rule: https://bg.wikipedia.org/wiki/Републиканска_пътна_мрежа_на_България, and https://geo-guide.vercel.app/countries/BGR (search excerpt). check() tests it with the real roads: 409 of 411 have the first digit of the road they leave, 407 the side.
The areas are no official borders: digit_zones.py gives every place the digit that most roads around it have. The main roads follow their towns along the roads of Natural Earth."""
import collections, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from digit_zones import zones
from main_roads import km, net, snap
from shapely import make_valid
from shapely.geometry import Point, box
from shapely.ops import unary_union

KEY = "bulgaria-roads"; P = q.Proj(22.3, 44.3, 105)
#      name, biggest city in the area, the rest of its towns
ROAD = {"1": ("Vidin to Kulata", ("Blagoevgrad", 23.09, 42.02)), "2": ("Ruse to Varna", ("Ruse", 25.97, 43.85)), "3": ("Byala to Botevgrad", ("Pleven", 24.61, 43.42)), "4": ("Lovech to Shumen", ("Targovishte", 26.57, 43.25)), "5": ("Ruse to Kardzhali", ("Haskovo", 25.56, 41.93)),
        "6": ("Kyustendil to Burgas", ("Stara Zagora", 25.63, 42.43)), "7": ("Silistra to Yambol", ("Shumen", 26.93, 43.25)), "8": ("Sofia to Svilengrad", ("Plovdiv", 24.75, 42.15)), "9": ("The coast of the Black Sea", ("Varna", 27.91, 43.21))}
# the towns of two main roads, in order, from the list on the page about the rule: their own pages name too few
TOWNS = {"1": [(22.87, 43.99), (22.73, 43.74), (22.79, 43.61), (23.02, 43.52), (23.23, 43.41), (23.55, 43.2), (23.71, 43.14), (23.79, 42.91), (23.52, 42.72), (23.32, 42.63), (23.07, 42.52), (23.12, 42.27), (23.09, 42.02), (23.11, 41.89), (23.15, 41.73), (23.36, 41.4)],
         "4": [(24.1, 43.03), (24.25, 42.98), (24.42, 43.0), (24.7, 42.99), (25.1, 43.02), (25.62, 43.08), (25.9, 43.1), (26.42, 43.11), (26.57, 43.25), (26.93, 43.27)]}


SHORT = set()  # the page names too few towns: less than half of the road would be drawn, so it is not asked


def course(x):  # the part of a page that tells the way
    i = re.search(r"Пътят (?:започва|се|запо|води)|Той започва|Започва", x); return re.split(r"\n\{\||\n==|\n\*|\n'''|\n(?:По протежение|Общо в|Директно|От пътя|Преди|До \d)|Път[яа]т? има", x[i.start() if i else x.find("}}\n") + 2:])[0]
def lines(pages, places):  # {number: places on the road in order}
    C = collections.defaultdict(list); out = {}
    for s in places: a, b = sorted(map(float, s["geo"].split(","))); C[s["name"].strip()].append((a, b, s["province"], s["village"]))
    for t, x in pages.items():
        seq = []; body = course(x)
        for m in re.finditer(r"\[\[([^\]|]+)(?:\|[^\]]*)?\]\]", body):
            a = m[1].strip(); pre = body[max(0, m.start() - 22):m.start()]; cs = C.get(re.sub(r"\s*\(.*", "", a))
            if not cs or re.search(r"^Област|област$|\((река|приток|планина|язовир)", a) or re.search(r"(река|реката|язовир|планина|връх|проход|приток|община|ляв|десен|разклона? за|отбивката за|посока)\W*$", pre): continue
            o = re.search(r"[Оо]бласт ([^)]*)\)", a); seq.append([c for c in cs if o and o[1].split()[0][:5] == c[2][:5]] or [c for c in cs if not c[3] and re.search(r"град(овете)?\W*$", pre)] or cs)
        if not seq: continue
        best = [(0, [c]) for c in seq[0]]  # several places have the same name: the shortest way is the right one
        for v in seq[1:]: best = [min(((d + km(p[-1], c), p + [c]) for d, p in best), key=lambda z: z[0]) for c in v]
        L = [c[:2] for c in min(best, key=lambda z: z[0])[1]]; L = [c for i, c in enumerate(L) if not i or c != L[i - 1]]; real = re.search(r"дължина\s*=\s*'*\s*([\d ]+(?:,\d+)?)", x)
        off = lambda i: km(L[i - 1], L[i]) + km(L[i], L[i + 1]) - km(L[i - 1], L[i + 1]) if 0 < i < len(L) - 1 else km(L[i], L[1 if i == 0 else -2]) - 17
        while len(L) > 2 and max(map(off, range(len(L)))) > 28: del L[max(range(len(L)), key=off)]  # only named, not on the road
        if real:
            r = sum(km(a, b) for a, b in zip(L, L[1:])) / max(1, float(real[1].replace(" ", "").replace(",", ".")))
            if r > 1.3 and r * float(real[1].replace(" ", "").replace(",", ".")) > 5: continue
            if r < .5: SHORT.add(t.split("-")[-1])
        out[t.split("-")[-1]] = L
    return out
def check(pages):  # the rule, with the sentences "leaves II-86 to the right at km 106.9"
    first = side = n = 0
    for t, x in pages.items():
        k = t.split("-")[-1]; m = re.search(r"отклонява\s+(?:се\s+)?(?:\w+\s+){0,3}?(надясно|наляво|вдясно|вляво)[^.]{0,90}?\[\[Републикански път I{1,3}-(\d+)", x)
        if m and len(k) > 1: n += 1; first += m[2][0] == k[0]; side += (int(k[-1]) % 2 == 0) == m[1].endswith("дясно")
    print(f"rule: {n} roads, first digit {first}, side {side}"); assert first > .99 * n and side > .98 * n


if __name__ == "__main__":
    SRC, PAGES, PLACES, LEARN = sys.argv[1:5]; pages = json.load(open(PAGES, encoding="utf-8")); check(pages); L = lines(pages, json.load(open(PLACES, encoding="utf-8-sig"))); L.update(TOWNS)
    land = unary_union([make_valid(q.shape(f["geometry"])).buffer(.001) for f in q.rd(f"{SRC}/adm1.geojson")["features"] if f["properties"]["adm0_a3"] == "BGR"]).buffer(-.001); G = net(f"{SRC}/ne_roads.geojson", (22, 41, 29, 44.5)); way = {}
    L["7"].insert(0, (27.26, 44.11))
    for k in ROAD: way[k], s = snap(G, L[k]); print(k, round(sum(km(a, b) for a, b in zip(way[k], way[k][1:]))), "km, straight", round(s))
    pts = []
    for k, l in {**L, **way}.items():
        pts.append((k[0], *l[0]))
        for a, b in zip(l, l[1:]): n = max(1, round(km(a, b) / 2)); pts += [(k[0], a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(1, n + 1)]
    Z, right = zones(pts, land, step=3, near=26, crumb=.11, smooth=1.5); print(len(L), "roads,", len(pts), "points, right digit:", {d: round(float(v), 2) for d, v in right.items()})
    items = [dict(key=k, n=n, g=k, geom=Z[k], city=city) for k, (n, city) in ROAD.items()]
    wrong = [(k, city[0], [j for j in Z if Z[j].buffer(.01).contains(Point(city[1:]))]) for k, (n, city) in ROAD.items() if not Z[k].buffer(.03).contains(Point(city[1:]))]; print("in another area:", wrong, {n: [j for j in Z if Z[j].buffer(.003).contains(Point(x, y))] for n, x, y in (("Sofia", 23.32, 42.7), ("Burgas", 27.47, 42.5), ("Yambol", 26.5, 42.48), ("Sliven", 26.32, 42.68), ("Pernik", 23.03, 42.6), ("Dobrich", 27.83, 43.57), ("Gabrovo", 25.32, 42.87), ("Veliko Tarnovo", 25.63, 43.08), ("Montana", 23.23, 43.41), ("Vratsa", 23.55, 43.2), ("Razgrad", 26.52, 43.53), ("Lovech", 24.72, 43.13), ("Smolyan", 24.7, 41.58), ("Silistra", 27.26, 44.11), ("Pazardzhik", 24.33, 42.19), ("Kardzhali", 25.37, 41.64), ("Kazanlak", 25.4, 42.62))})
    view = box(18, 38, 33, 48); nb = [make_valid(q.shape(f["geometry"])).intersection(view) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] in ("ROU", "SRB", "MKD", "GRC", "TUR", "KOS", "MDA", "UKR", "ALB", "MNE", "HUN")]
    D = q.write(KEY, LEARN, P, {"1": items}, base=dict(land=unary_union(nb).simplify(.005), names=[("Romania", 25.0, 44.05), ("Serbia", 22.2, 43.35), ("North Macedonia", 22.3, 41.75), ("Greece", 24.3, 41.2), ("Turkey", 27.2, 41.75), ("Black Sea", 28.5, 42.9)],
        cities=[("Sofia", 23.32, 42.7, 1190), ("Plovdiv", 24.75, 42.15, 347), ("Varna", 27.91, 43.21, 311), ("Burgas", 27.47, 42.5, 189), ("Ruse", 25.97, 43.85, 123), ("Stara Zagora", 25.63, 42.43, 121), ("Pleven", 24.61, 43.42, 90), ("Blagoevgrad", 23.09, 42.02, 69), ("Veliko Tarnovo", 25.63, 43.08, 59), ("Vidin", 22.87, 43.99, 40), ("Targovishte", 26.57, 43.25, 34), ("Yambol", 26.5, 42.48, 60), ("Haskovo", 25.56, 41.93, 71), ("Kardzhali", 25.37, 41.64, 44), ("Silistra", 27.26, 44.12, 28), ("Shumen", 26.93, 43.27, 67)]), minarea=1)
    L = {n: l for n, l in {**L, **way}.items() if len(l) > 1 and n not in SHORT - set(ROAD) and n not in ("8009", "822")}; num = sorted(L, key=lambda n: (len(n), n))  # 8009 leaves road 55 and 822 leaves 62: the only two that break the rule
    D["ways"] = {n: q.line_path(q.project(q.MultiLineString([L[n]]), P).simplify(.8 if n in way else .3)) for n in num}  # drawn after an answer, and all of them with an open area
    D["roads"] = {k: " ".join(n for n in num if n[0] == k and len(n) > 1) for k in ROAD}  # real numbers, for the questions
    q.write_js(f"{LEARN}/data/{KEY}.js", "window.LEARN_DATA", D); print(D["fit"], {k: len(v.split()) for k, v in D["roads"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
