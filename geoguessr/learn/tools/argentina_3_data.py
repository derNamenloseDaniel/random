"""Argentina, step 3 of 3: data files for the learning page and the overview.
python argentina_3_data.py <workdir> <learn dir>   (workdir: output of steps 1 and 2 plus s4.json, s3.json, s2.json, c2.json, sprov.json from mapshaper, see README)"""
import sys, os, re, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from maplib import *
sys.stdout.reconfigure(encoding="utf-8")
D, OUT = sys.argv[1:3]
W = lambda f: rd(os.path.join(D, f))
I = W("info.json")
P = Proj(-74.0, -21.4, 20)

up = lambda s: fold(s).upper()
off = [(up(x["nombre"]), x["nombre"], x["centroide"]["lon"], x["centroide"]["lat"]) for x in W("localidades-censales.json")["localidades_censales"]]
FIX = {"11": "Buenos Aires", "336": "San Nicolás", "3878": "Orán", "381": "San Miguel de Tucumán", "383": "San Fernando del Valle de Catamarca", "294": "San Carlos de Bariloche", "2267": "General Madariaga",
       "2933": "Huanguelén", "2257": "Mar de Ajó", "2314": "Bolívar", "388": "San Salvador de Jujuy", "2962": "Puerto San Julián", "2647": "Jáchal", "3876": "Metán", "3781": "Caá Catí",
       "3522": "Villa de María", "2646": "Valle Fértil", "3327": "López Camelo", "3543": "Argüello", "364": "Presidencia Roque Sáenz Peña"}
small = {"De", "Del", "La", "Las", "Los", "El", "Y"}
def nice(c):
    if c in FIX: return FIX[c]
    n = re.sub(r"\s+", " ", re.sub(r"\(.*?\)", "", I["head"][c])).strip(); a = I["anchors"].get(c)
    if a:
        m = [o for o in off if o[0] == up(n)]
        if m:
            b = min(m, key=lambda o: math.hypot(o[2] - a[0], o[3] - a[1]))
            if math.hypot(b[2] - a[0], b[3] - a[1]) < 1: return b[1]
    w = [x.capitalize() for x in n.lower().split()]
    return " ".join(x.lower() if i and x in small else x for i, x in enumerate(w))
PLACE = {p[0]: p for p in I["places"]}
# where the city itself is; the anchors of step 1 are only the middle of all towns with that code
LISTS = [[(up(x["nombre"]), up(x["provincia"]["nombre"]), x["centroide"]["lon"], x["centroide"]["lat"]) for x in W(f + ".json")[k]] for f, k in (("localidades-censales", "localidades_censales"), ("localidades", "localidades"), ("asentamientos", "asentamientos"))]
LONG = {"336": "San Nicolás de los Arroyos", "2257": "Mar del Tuyú - Mar de Ajó - San Bernardo", "2264": "Nicanor Olivera", "2267": "General Juan Madariaga", "2271": "San Miguel del Monte", "2286": "General La Madrid", "2314": "San Carlos de Bolívar",
        "2646": "Villa San Agustín", "2647": "San José de Jáchal", "2657": "Villa Mercedes", "3387": "Hipólito Bouchard", "3781": "Nuestra Señora del Rosario de Caá Catí", "3845": "Villa San Martín (Est. Loreto)", "3856": "Villa Ojo de Agua",
        "3862": "Villa de Trancas", "3876": "San José de Metán", "3878": "San Ramón de la Nueva Orán", "3894": "Villa Burruyacú"}
def spot(c, a):
    n, pr = up(LONG.get(c) or nice(c)), up(I["headprov"].get(c) or "")[:9]
    for L in LISTS:
        m = [o for o in L if o[0] == n and o[1][:9] == pr]
        if m: return min(m, key=lambda o: math.hypot((o[2] - a[0]) * .82, o[3] - a[1]))[2:]
    print("no exact place for", c, nice(c), pr); return a
towns = {}
for c in I["head"]:
    a = I["anchors"].get(c) or PLACE[c][2:4]
    a = list(spot(c, a))
    if c == "2933": a = [-61.933, -37.055]
    if c == "11": a = [-58.42, -34.61]
    if c == "3327": a = [-58.692, -34.400]   # between López Camelo and Benavídez
    if c == "3543": a = [-64.26, -31.34]
    x, y = P(*a); towns[c] = [nice(c), x, y, round(I["blocks"].get(c, 0) / 1000)]
short = lambda n: "Tierra del Fuego" if n.startswith("Tierra") else "City of Buenos Aires" if n.startswith("Ciudad") else n
def regions(f, key):
    R = {}
    for ft in W(f)["features"]:
        q = ft["properties"][key]; R[q] = P.region(ft["geometry"]); R[q]["p"] = [[short(n), s] for n, s in I["share"].get(q, [])]
    return R
r3, r2 = regions("s3.json", "p"), regions("s2.json", "f")
def two_labels(R, q, x0):   # one long area, two wide parts: a label in each
    from shapely.geometry import box as bx
    from shapely.ops import polylabel
    parts = [[(float(a), float(b)) for a, b in re.findall(r"([-\d.]+),([-\d.]+)", d)] for d in re.findall(r"M[^M]+", R[q]["d"])]
    from shapely.geometry import Polygon
    from shapely.ops import unary_union
    g = unary_union([Polygon(p).buffer(0) for p in parts if len(p) > 2]); l = []
    for c in (bx(x0, -99, 999, 9999), bx(-99, -99, x0, 9999)):
        h = g.intersection(c); h = max(getattr(h, "geoms", [h]), key=lambda p: p.area); o = polylabel(h, .5); l.append([round(o.x, 1), round(o.y, 1), round(h.exterior.distance(o), 1)])
    R[q]["l"] = l
two_labels(r2, "23", 200)
r3["346"]["l"] = [*r3["346"]["l"][:1], [258.9,244.6,3.6]]   # the small part between Rosario and Santa Fe, below the size limit for labels
r3["227"]["l"] = [*r3["227"]["l"][:2], *[[283.4, 294.9, 2.8]]]   # its other parts
r3["229"]["l"] = [*r3["229"]["l"][:2], *[[322.2, 389.2, 2.6]]]   # its other parts
towns = {c: [n, x, y, w] for c, (n, x, y, w) in towns.items()}
# single area codes inside a 3-digit region, cut to its simplified outline: code, path, label point [x, y, radius]
from shapely.geometry import MultiPolygon, mapping
from shapely.ops import unary_union, polylabel
polys = lambda g: [q for q in (g.geoms if hasattr(g, "geoms") else [g]) if q.geom_type == "Polygon" and q.area > .05]
flat = lambda ps: "".join("M" + "L".join(f1(x) + "," + f1(y) for x, y in list(r.coords)[:-1]) + "Z" for q in ps for r in [q.exterior, *q.interiors])
out, r4 = {ft["properties"]["p"]: P.shape(ft["geometry"]) for ft in W("s3.json")["features"]}, {}
for ft in W("s4.json")["features"]: r4.setdefault(ft["properties"]["p"], {})[ft["properties"]["c"]] = P.shape(ft["geometry"])
from shapely.geometry import Point
exact = {ft["properties"]["c"]: P.shape(ft["geometry"]).buffer(0) for ft in W("r4.geojson")["features"]}
for q, A in list(r4.items()):
    A = {c: g.intersection(out[q]) for c, g in A.items()}
    for c in list(A):   # a small area whose town ended up outside: simplifying took too much, the exact shape is used
        if A[c].contains(Point(towns[c][1:3])) or not exact[c].contains(Point(towns[c][1:3])): continue
        g = exact[c].simplify(.12).intersection(out[q]); A = {o: (g if o == c else h.difference(g)) for o, h in A.items()}; print("exact shape for", c, towns[c][0])
    for x in polys(out[q].difference(unary_union(list(A.values())))):
        c = min(A, key=lambda c: A[c].distance(x)); A[c] = unary_union([A[c], x.buffer(.02)]).intersection(out[q])
    L = []
    for c, g in sorted(A.items()):
        ps = sorted(polys(g), key=lambda x: -x.area)
        if ps: m = polylabel(ps[0], .3); L.append([c, flat(ps), [round(m.x, 1), round(m.y, 1), round(ps[0].exterior.distance(m), 1)]])
    if len(L) > 1: r4[q] = L
    else: del r4[q]
# every part that holds a town gets its own number, however small (227 has one right next to Buenos Aires)
import re
from shapely.geometry import Point, Polygon
for k, R in r3.items():
    land3 = out[k].buffer(-.02)
    for s in R["d"].split("M"):
        n = [float(v) for v in re.findall(r"-?\d+\.?\d*", s)]
        if len(n) < 6: continue
        q = Polygon(list(zip(n[::2], n[1::2]))).buffer(0); q = max(getattr(q, "geoms", [q]), key=lambda g: g.area)
        if not land3.intersects(q.buffer(-.1)) or land3.intersection(q).area < q.area * .5 or any(q.contains(Point(l[:2])) for l in R["l"]) or not (q.area > 7 and k != "290" or any(c[:3] == k and q.contains(Point(v[1:3])) for c, v in towns.items())): continue   # 290: an island nobody lives on
        m = polylabel(q, .05); R["l"].append([round(m.x, 1), round(m.y, 1), round(q.exterior.distance(m), 1)])
print("regions with 4-digit areas:", len(r4), sum(map(len, r4.values())))
b = [max(r["b"][2] for r in r2.values()), max(r["b"][3] for r in r2.values())]
write_js(os.path.join(OUT, "data", "argentina-phone.js"), "window.LEARN_DATA", dict(r2=r2, r3=r3, r4=r4, prov=P.lines(W("sprov.json")), towns=towns, fit=[0, 0, *b], thumb=P.box(-60.0, -33.85, -57.35, -35.55)))
write_index(os.path.join(OUT, "index", "argentina-phone.js"), "argentina-phone", os.path.join(D, "c2.json"), (-73.7, -21.7, -53.5, -55.1), towns)
