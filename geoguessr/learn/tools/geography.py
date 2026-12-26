"""Border guide + offline road map for one country.
python geography.py <argentina|vietnam> <workdir> <geo dir> <learn dir>

For every pair of neighboring code regions it works out what the shared border follows (province border, river, nothing),
which national roads cross it and between which towns the code changes, and which main towns lie close to it.
workdir: the folder used for the region outlines (s2.json, s3.json ...). geo dir: Natural Earth 10m rivers, lakes, admin_0_countries, populated_places_simple
and <ar|vn>_routes.json (OpenStreetMap ways of the national roads, {elements:[{tags:{ref}, geometry:[{lon, lat}]}]}), vn_towns.json (OSM places, same source).
Writes learn/geo/<key>.js: {borders:{2:[..],3:[..]}, base:{land, lakes, rivers, roads, cities}}. Run population.py afterwards for the city sizes.
vietnam ... borders: only new borders, after the outlines have changed. Roads, rivers and towns are taken from learn/geo/vietnam-phone.js, no downloads needed."""
import sys, os, re, json, math, collections, itertools
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from maplib import *
from shapely import STRtree, make_valid
from shapely.geometry import Point, LineString, MultiLineString, box, shape
from shapely.ops import linemerge, unary_union, substring, nearest_points
import shapely, shapely.ops
sys.stdout.reconfigure(encoding="utf-8")
WHO, W, G, OUT = sys.argv[1:5]
AR = WHO == "argentina"; ONLY = not AR and "borders" in sys.argv[5:]
P = Proj(-74.0, -21.4, 20) if AR else Proj(101.9, 23.6, 42)
LAT = 35 if AR else 16
kx, ky = 111.32 * math.cos(math.radians(LAT)), 110.9
fwd = lambda g: shapely.transform(g, lambda a: a * [kx, ky])
back = lambda g: shapely.transform(g, lambda a: a / [kx, ky])
g_ = lambda *p: os.path.join(G, *p)
w_ = lambda *p: os.path.join(W, *p)
polys = lambda g: [q for q in (g.geoms if hasattr(g, "geoms") else [g]) if q.geom_type == "Polygon"]
lines = lambda g: [q for q in (g.geoms if hasattr(g, "geoms") else [g]) if q.geom_type == "LineString" and q.length > 0]

R = {2: {f["properties"]["f"]: fwd(shape(f["geometry"]).buffer(0)) for f in rd(w_("s2.json"))["features"]},
     3: {f["properties"]["p"]: fwd(shape(f["geometry"]).buffer(0)) for f in rd(w_("s3.json"))["features"]}}
country = unary_union([g.buffer(.3) for g in R[2].values()])

# ---- province borders, named by the two provinces
if AR: prov = {("Tierra del Fuego" if f["properties"]["n"].startswith("Tierra") else "Buenos Aires" if f["properties"]["n"].startswith("Ciudad") else f["properties"]["n"]): fwd(shape(f["geometry"]).buffer(0)) for f in rd(w_("prov.geojson"))["features"] if not f["properties"]["n"].startswith("Ciudad")}
else:
    now = collections.defaultdict(list)
    for f in rd(w_("s3.json"))["features"]: now[f["properties"]["now"]].append(fwd(shape(f["geometry"]).buffer(0)))
    prov = {n: unary_union([g.buffer(.05) for g in v]) for n, v in now.items()}
sprov = {n: g.simplify(.5) for n, g in prov.items()}
PB = []
for a, b in itertools.combinations(sorted(sprov), 2):
    if sprov[a].distance(sprov[b]) < 2:
        l = sprov[a].boundary.intersection(sprov[b].buffer(2.5))
        if l.length > 5: PB.append((f"{a} and {b}", l))

if ONLY: # the road map that is there: its lines and towns, back in degrees
    t = open(os.path.join(OUT, "geo", WHO + "-phone.js"), encoding="utf-8").read(); HAVE, end = json.JSONDecoder().raw_decode(t, t.index("{")); REST = t[end:]; TOWNS = json.JSONDecoder().raw_decode(REST, REST.index("["))[0]
    deg = lambda x, y: (x / P.s + P.lon0, math.degrees(2 * math.atan(math.exp(math.radians(P.y0 - y / P.s))) - math.pi / 2))
    ways = lambda d: [[deg(*map(float, q.split(","))) for q in m.split("L")] for m in d.split("M")[1:]]
    IN = {"rivers.geojson": {"features": [dict(properties={"name": n or "None"}, geometry=dict(type="MultiLineString", coordinates=ways(d))) for n, d in HAVE["base"]["rivers"]]},
          "vn_routes.json": {"elements": [dict(tags={"ref": "QL" + n}, geometry=[dict(lon=a, lat=b) for a, b in w]) for n, d, *_ in HAVE["base"]["roads"] for w in ways(d)]},
          "vn_towns.json": {"elements": [dict(tags={"name": c[0], "place": "city" if c[3] > 0 else "town", "population": str(round(max(c[3], 0) * 1000))}, **dict(zip(("lon", "lat"), deg(c[1], c[2])))) for c in [c for c in HAVE["base"]["cities"] if c[3] >= 0] + TOWNS]}}
    full = rd; rd = lambda p: IN.get(os.path.basename(p)) or full(p)

# ---- rivers
NAMES = {} if AR else {"Hong": "Red River", "Da": "Black River (Đà)", "Ca": "Cả", "Srepok": "Srêpốk", "Ba": "Ba (Đà Rằng)", "Chi": "Chi", "Lancang": "Mekong"}
RV, bbox = collections.defaultdict(list), fwd(box(-74.5, -56, -53, -21) if AR else box(100.5, 7.8, 110.5, 24))
for f in rd(g_("rivers.geojson"))["features"]:
    if not f["geometry"] or not f["geometry"]["coordinates"]: continue
    s = fwd(shape(f["geometry"]))
    if s.intersects(bbox): RV[NAMES.get(f["properties"]["name"], f["properties"]["name"])].append(s.intersection(bbox))
RV = {n: unary_union(v) for n, v in RV.items()}

# ---- national roads
RD = collections.defaultdict(list)
for e in rd(g_("ar_routes.json" if AR else "vn_routes.json"))["elements"]:
    if len(e.get("geometry", [])) < 2: continue
    for ref in re.split(r"[;,/]", e["tags"]["ref"]):
        m = re.match(r"^RN ?(\d+)$", ref.strip()) if AR else re.match(r"^QL\.? ?(\d+[A-Z]?)$", ref.strip())
        if m: RD[m.group(1)].append(LineString([(p["lon"], p["lat"]) for p in e["geometry"]]))
RD = {n: fwd(linemerge(unary_union(v)) if len(v) > 1 else v[0]) for n, v in RD.items()}
RD = {n: g.simplify(.6) for n, g in RD.items() if g.length > 40}

# ---- towns: [name, code, point, weight]
T = []
EXTRA = {("2338", "SANTA ISABEL")}   # small, but the only town far and wide: shows when zoomed in
if AR:
    I = rd(w_("info.json")); off = {}
    for f, k in (("asentamientos.json", "asentamientos"), ("localidades.json", "localidades"), ("localidades-censales.json", "localidades_censales")):
        for x in rd(w_(f))[k]: off[(round(x["centroide"]["lon"], 3), round(x["centroide"]["lat"], 3))] = x["nombre"]
    for c, n, lo, la in I["places"]: T.append([(off.get((lo, la)) or n.title()).replace("Udadondo", "Udaondo"), c, fwd(Point(lo, la)), 20 if (c, n.split(" (")[0].upper()) in EXTRA else 0])
    D = json.loads(open(os.path.join(OUT, "data", "argentina-phone.js"), encoding="utf-8").read().split("= ", 1)[1].rstrip(";\n"))
    inv = lambda x, y: (x / P.s + P.lon0, math.degrees(2 * math.atan(math.exp(math.radians(P.y0 - y / P.s))) - math.pi / 2))
    for c, t in D["towns"].items(): T.append([t[0], c, fwd(Point(*inv(t[1], t[2]))), t[3] + 1])
else:
    D = json.loads(open(os.path.join(OUT, "data", "vietnam-phone.js"), encoding="utf-8").read().split("= ", 1)[1].rstrip(";\n"))
    inv = lambda x, y: (x / P.s + P.lon0, math.degrees(2 * math.atan(math.exp(math.radians(P.y0 - y / P.s))) - math.pi / 2))
    for c, t in D["towns"].items(): T.append([t[4] if c != "28" else "Hồ Chí Minh City", c, fwd(Point(*inv(t[1], t[2]))), t[3] + 1])
    known = {fold(t[0]) for t in T} | {fold("Hồ Chí Minh"), fold("Đồng Nai")}   # already in as Hồ Chí Minh City and Biên Hòa
    for e in rd(g_("vn_towns.json"))["elements"]:
        n = re.sub(r"^(Thành phố|Thị xã|Thị trấn) ", "", e["tags"].get("name", ""))
        if not n or fold(n) in known: continue
        q = fwd(Point(e["lon"], e["lat"])); c = next((k for k, g in R[3].items() if g.contains(q)), None)
        pop = int(re.sub(r"\D", "", e["tags"].get("population", "")) or 0) // 1000
        if c: T.append([n, c, q, min(pop, 400) if e["tags"]["place"] == "city" else 0]); known.add(fold(n))
tree = STRtree([t[2] for t in T])
key = lambda c, m: c[:m]

def clean_runs(kinds, step):
    runs = [[k, len(list(v))] for k, v in itertools.groupby(kinds)]
    while len(runs) > 1:
        i = min(range(len(runs)), key=lambda i: runs[i][1])
        if runs[i][1] * step >= 22: break
        n = [j for j in (i - 1, i + 1) if 0 <= j < len(runs)]; j = max(n, key=lambda j: runs[j][1]); runs[i][0] = runs[j][0]
        m = []
        for k, c in runs:
            if m and m[-1][0] == k: m[-1][1] += c
            else: m.append([k, c])
        runs = m
    return runs
def svg(l):
    c = [P(x, y) for x, y in back(l).coords]; o = [c[0]] + [q for p, q in zip(c, c[1:]) if p != q]
    return "M" + "L".join(f1(x) + "," + f1(y) for x, y in o)
def pxy(q): b = back(q); return list(P(b.x, b.y))

def border(a, b, m):
    A, B = R[m][a], R[m][b]
    if not A.intersects(B): return None
    L = A.boundary.intersection(B.boundary)
    L = [l for l in lines(linemerge(L) if L.geom_type == "MultiLineString" else L if L.geom_type != "GeometryCollection" else linemerge([q for q in L.geoms if q.geom_type == "LineString"] or [LineString([(0, 0), (0, 0)])]))]
    tot = sum(l.length for l in L)
    if tot < (15 if m == 2 else 8): return None
    near_p = [(n, l) for n, l in PB if l.distance(MultiLineString(L)) < 14]; near_r = [(n, l) for n, l in RV.items() if l.distance(MultiLineString(L)) < 12]
    segs, by, wet = [], collections.Counter(), collections.Counter()
    for l in L:
        k = max(2, round(l.length / 4)); step = l.length / k; kinds = []
        for i in range(k):
            q = l.interpolate((i + .5) * step)
            dp = min(((g.distance(q), n) for n, g in near_p), default=(99, "")); dr = min(((g.distance(q), n) for n, g in near_r), default=(99, ""))
            if dr[0] < 7: wet[dr[1]] += step   # a province border is often a river too
            kinds.append(("p", dp[1]) if dp[0] < 11 and dp[0] <= dr[0] + 5 else ("r", dr[1]) if dr[0] < 9 else ("n", ""))
        at = 0
        for (kd, n), c in clean_runs(kinds, step):
            segs.append([kd, svg(substring(l, at * step, (at + c) * step))]); by[(kd, n)] += c * step; at += c
    ML = MultiLineString(L)
    # where national roads cross: nearest town on each side along the road
    X = []
    for n, r in RD.items():
        if r.distance(ML) > .5: continue
        hits = r.intersection(ML); hp = [h if h.geom_type == "Point" else h.centroid for h in (hits.geoms if hasattr(hits, "geoms") else [hits]) if not h.is_empty]
        for h in hp[:12]:
            side = {}
            for i in tree.query(h.buffer(150 if AR else 70)):
                t = T[i]; s = key(t[1], m)
                if s not in (a, b) or t[2].distance(r) > 4 or not (A if s == a else B).buffer(3).contains(t[2]): continue
                d = t[2].distance(h) - min(t[3], 300) ** .5 * .8
                if s not in side or d < side[s][0]: side[s] = (d, t)
            if a in side and b in side: X.append([("RN " if AR else "QL ") + n, side[a][1][0], side[b][1][0], *pxy(h), pxy(side[a][1][2]), pxy(side[b][1][2]), side[a][1][3] + side[b][1][3] + min(r.length, 1500) / 4])
    X.sort(key=lambda x: -x[7]); keep = []
    for x in X:
        if all(x[0] != y[0] and math.hypot(x[3] - y[3], x[4] - y[4]) > (6 if AR else 9) and (x[1], x[2]) != (y[1], y[2]) for y in keep): keep.append(x)
    X = [x[:7] for x in keep[:5]]
    # biggest towns close to the line on either side
    N = {}
    for s in (a, b):
        c = sorted({t[0]: (t[3], t) for t in (T[i] for i in tree.query(ML.buffer(55))) if t[3] > 1 and key(t[1], m) == s and t[2].distance(ML) < (55 if m == 2 else 40)}.values(), key=lambda z: -z[0])[:3]
        N[s] = [[t[0], *pxy(t[2]), round(t[2].distance(ML))] for _, t in c]
    pv = [[n, round(v / tot * 100)] for (k, n), v in by.most_common() if k == "p" and v / tot > .08]; rv = [[n, round(v / tot * 100)] for n, v in wet.most_common() if n not in ("None", "null") and v / tot > .08]
    bx = back(ML).bounds; lo = P(bx[0], bx[3]); hi = P(bx[2], bx[1])
    return dict(a=a, b=b, km=round(tot), s=segs, p=pv, r=rv, x=X, n=[N[a], N[b]], q=[*lo, *hi])

out = {}
for m in (2, 3):
    ks = sorted(R[m]); out[m] = [z for z in (border(a, b, m) for a, b in itertools.combinations(ks, 2)) if z]
    print(m, "borders", len(out[m]))
for z in out[2]: print(f'{z["a"]}|{z["b"]} {z["km"]}km prov={z["p"]} river={z["r"]} roads={[(x[0], x[1], x[2]) for x in z["x"]]} near={[[t[0] for t in s] for s in z["n"]]}')

if ONLY:
    px = lambda d: MultiLineString([[tuple(map(float, q.split(","))) for q in m.split("L")] for m in d.split("M")[1:]]); near = lambda g, p: nearest_points(g, Point(p))[0]
    for m in out: # the same roads and towns as before, only the place where a road crosses and the distances are new
        was = {(z["a"], z["b"]): z for z in HAVE["borders"][str(m)]}
        for z in out[m]:
            o = was.get((z["a"], z["b"])); L = px("".join(s[1] for s in z["s"]))
            if not o: print("new:", z["a"], z["b"]); continue
            for x in o["x"]:
                c = near(L, x[3:5]); d = c.distance(Point(x[3:5])); d > 2.5 and print("a crossing has moved:", z["a"], z["b"], x[:3], round(d, 1)); x[3:5] = round(c.x, 1), round(c.y, 1)
            for n in [n for side in o["n"] for n in side]: n[3] = round(L.distance(Point(n[1:3])) / P.s * kx)
            z["x"], z["n"] = o["x"], o["n"]
    PN = [[n, *pxy(shapely.ops.polylabel(max(polys(g), key=lambda q: q.area).simplify(1), 3))] for n, g in prov.items()]; HAVE["borders"] = out; HAVE["base"]["provs"] = PN
    open(os.path.join(OUT, "geo", WHO + "-phone.js"), "w", encoding="utf-8", newline="\n").write("window.LEARN_GEO = " + json.dumps(HAVE, ensure_ascii=False, separators=(",", ":")) + REST); sys.exit()

# ---- offline road map
def area(g, tol): return "".join(P.path(dict(type="Polygon", coordinates=[list(q.exterior.coords)])) for q in polys(back(g.simplify(tol))) if q.area > 0)
def road(g, tol):
    o = ""
    for l in lines(g.simplify(tol)):
        if l.length > 6: o += svg(l)
    return o
big = fwd(box(-84, -57.5, -44, -15) if AR else box(95, 5, 121, 28)); land, names = {}, []
for f in rd(g_("ne_10m_admin_0_countries.geojson"))["features"]:
    s = make_valid(shape(f["geometry"]))
    if not s.intersects(back(big)): continue
    n = f["properties"]["NAME"]; s = fwd(s).intersection(big)
    if n == ("Argentina" if AR else "Vietnam"): continue
    if AR and n.startswith("Falk"): n = "Falkland / Malvinas"
    p = [q for q in polys(s) if q.area > (150 if AR else 60)]
    if p: land[n] = "".join(area(q, 2.5) for q in p)
lakes = unary_union([make_valid(fwd(shape(f["geometry"]))) for f in rd(g_("ne_10m_lakes.geojson"))["features"] if f["geometry"] and shape(f["geometry"]).intersects(back(bbox))] or [Point(0, 0).buffer(.1)])
cap = {}
for n, w, q, big_ in [(t[0], t[3], t[2], 0) for t in T if t[3] > 0]:
    cap.setdefault(n + str(pxy(q)), [n, *pxy(q), w])
C = sorted(cap.values(), key=lambda c: -c[3])
for f in rd(g_("ne_10m_populated_places_simple.geojson"))["features"]:   # orientation: big cities across the border
    q = f["properties"]
    if q["pop_max"] > (450000 if AR else 700000) and q["adm0name"] not in ("Argentina", "Vietnam") and back(bbox).contains(Point(q["longitude"], q["latitude"])): C.append([q["name"], *P(q["longitude"], q["latitude"]), -1])
PN = []
for n, g in prov.items():
    q = max(polys(g), key=lambda q: q.area); PN.append([n, *pxy(shapely.ops.polylabel(q.simplify(1), 3))])
base = dict(provs=PN, land={(n if "Ice" not in n else ""): d for n, d in land.items()}, lakes=area(lakes, 1.5), rivers=[[("" if n in ("None", "null") else n), road(g.intersection(country) if n in ("None", "null") else g, 1.2)] for n, g in RV.items()], roads=[[n, road(g.intersection(country.buffer(5)), 1.3), round(g.length)] for n, g in sorted(RD.items(), key=lambda z: -z[1].length)], cities=C)
base["rivers"] = [r for r in base["rivers"] if r[1]]; base["roads"] = [r for r in base["roads"] if r[1]]
write_js(os.path.join(OUT, "geo", WHO + "-phone.js"), "window.LEARN_GEO", dict(borders=out, base=base))
print({k: len(json.dumps(v)) // 1024 for k, v in base.items()}, "borders KB", len(json.dumps(out)) // 1024, "countries", list(land))
