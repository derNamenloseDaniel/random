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
towns = {}
for c in I["head"]:
    a = I["anchors"].get(c) or PLACE[c][2:4]
    if c == "2267": a = [-57.137, -37.0]
    if c == "2933": a = [-61.933, -37.055]
    if c == "11": a = [-58.42, -34.61]
    x, y = P(*a); towns[c] = [nice(c), x, y, round(I["blocks"].get(c, 0) / 1000)]
short = lambda n: "Tierra del Fuego" if n.startswith("Tierra") else "City of Buenos Aires" if n.startswith("Ciudad") else n
def regions(f, key):
    R = {}
    for ft in W(f)["features"]:
        q = ft["properties"][key]; R[q] = P.region(ft["geometry"]); R[q]["p"] = [[short(n), s] for n, s in I["share"].get(q, [])]
    return R
r3, r2 = regions("s3.json", "p"), regions("s2.json", "f")
towns = {c: [n, x, y, w] for c, (n, x, y, w) in towns.items()}
# single area codes inside a 3-digit region, cut to its simplified outline: code, path, label point [x, y, radius]
from shapely.geometry import MultiPolygon, mapping
from shapely.ops import unary_union, polylabel
polys = lambda g: [q for q in (g.geoms if hasattr(g, "geoms") else [g]) if q.geom_type == "Polygon" and q.area > .05]
flat = lambda ps: "".join("M" + "L".join(f1(x) + "," + f1(y) for x, y in list(r.coords)[:-1]) + "Z" for q in ps for r in [q.exterior, *q.interiors])
out, r4 = {ft["properties"]["p"]: P.shape(ft["geometry"]) for ft in W("s3.json")["features"]}, {}
for ft in W("s4.json")["features"]: r4.setdefault(ft["properties"]["p"], {})[ft["properties"]["c"]] = P.shape(ft["geometry"])
for q, A in list(r4.items()):
    A = {c: g.intersection(out[q]) for c, g in A.items()}
    for x in polys(out[q].difference(unary_union(list(A.values())))):
        c = min(A, key=lambda c: A[c].distance(x)); A[c] = unary_union([A[c], x.buffer(.02)]).intersection(out[q])
    L = []
    for c, g in sorted(A.items()):
        ps = sorted(polys(g), key=lambda x: -x.area)
        if ps: m = polylabel(ps[0], .3); L.append([c, flat(ps), [round(m.x, 1), round(m.y, 1), round(ps[0].exterior.distance(m), 1)]])
    if len(L) > 1: r4[q] = L
    else: del r4[q]
print("regions with 4-digit areas:", len(r4), sum(map(len, r4.values())))
b = [max(r["b"][2] for r in r2.values()), max(r["b"][3] for r in r2.values())]
write_js(os.path.join(OUT, "data", "argentina-phone.js"), "window.LEARN_DATA", dict(r2=r2, r3=r3, r4=r4, prov=P.lines(W("sprov.json")), towns=towns, fit=[0, 0, *b], insets=[dict(t="Buenos Aires close-up", b=P.box(-60.0, -33.85, -57.35, -35.55))]))
write_index(os.path.join(OUT, "index", "argentina-phone.js"), "argentina-phone", os.path.join(D, "c2.json"), (-73.7, -21.7, -53.5, -55.1), towns)
