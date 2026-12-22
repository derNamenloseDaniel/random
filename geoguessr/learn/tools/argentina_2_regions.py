"""points.json + official province outlines -> dissolved 2/3-digit regions (GeoJSON, lon/lat) + info.json"""
import json, sys, os, math, glob, collections, openpyxl
import numpy as np
from scipy.spatial import Voronoi, cKDTree
from shapely.geometry import shape, Polygon, MultiPolygon, mapping, Point, box
from shapely.ops import unary_union, transform
from shapely import make_valid, set_precision
sys.stdout.reconfigure(encoding="utf-8")
D = sys.argv[1]
J = json.load(open(os.path.join(D, "points.json"), encoding="utf-8"))
pts = J["points"]
have = {p["code"] for p in pts}
for code, name, lon, lat, prov in [("2267", "General Juan Madariaga", -57.137, -37.000, "BUENOS AIRES"), ("2933", "Huanguelén", -61.933, -37.055, "BUENOS AIRES"),
        ("2257", "Mar de Ajó", -56.677, -36.723, "BUENOS AIRES"), ("261", "Lavalle", -68.594, -32.721, "MENDOZA"),
        ("3835", "Antofagasta de la Sierra", -67.407, -26.060, "CATAMARCA")]:
    pts.append(dict(code=code, name=name, lon=lon, lat=lat, n=1, prov=prov))
pts = [p for p in pts if not (p["code"] == "2257" and p["lon"] < -58)]   # a village of the same name far inland, not the one on the coast
for p in pts:
    if p["code"] == "2271" and p["name"] == "MONTE": p["lon"], p["lat"] = -58.81, -35.435   # San Miguel del Monte, not the hamlet El Monte
pre = lambda c, k: "11" if c == "11" else c[:k]
K = math.cos(math.radians(37))
fw = lambda x, y: (x * K * 111.32, y * 110.9)          # km plane
bw = lambda x, y: (np.asarray(x) / (K * 111.32), np.asarray(y) / 110.9)

# land = provinces without Antarctica and the Falklands/Malvinas (+500)
P = json.load(open(os.path.join(D, "provincias.geojson"), encoding="utf-8"))
provs = []
for f in P["features"]:
    g = make_valid(shape(f["geometry"])); parts = [q for q in (g.geoms if hasattr(g, "geoms") else [g]) if q.geom_type == "Polygon"]
    keep = [q for q in parts if q.centroid.y > -56 and not (q.centroid.x > -62 and q.centroid.y < -50)]
    f["geometry"] = mapping(MultiPolygon(keep)); provs.append((f["properties"].get("nombre"), transform(fw, MultiPolygon(keep))))
land = unary_union([g.buffer(0.02) for _, g in provs]).buffer(0)
print("land km2", round(land.area), "provs", len(provs))

# one point per place; drop lone outliers (none of the 7 nearest places share the 3-digit prefix)
heads = {(c, tuple(a)) for c, a in J["anchors"].items()}
xy = np.array([fw(p["lon"], p["lat"]) for p in pts])
t = cKDTree(xy); _, nb = t.query(xy, k=8)
cnt = collections.Counter(p["code"] for p in pts)
drop = [i for i, p in enumerate(pts) if cnt[p["code"]] > 3 and p["code"] != "11" and sum(pre(pts[j]["code"], 3) == pre(p["code"], 3) for j in nb[i][1:]) == 0
        and (p["code"], (round(p["lon"], 3), round(p["lat"], 3))) not in heads]
print("outliers dropped", len(drop), [(pts[i]["name"], pts[i]["code"]) for i in drop][:30])
good = [p for i, p in enumerate(pts) if i not in set(drop)]
uniq = {}
for p in good: uniq.setdefault((round(p["lon"], 3), round(p["lat"], 3)), p)
site = list(uniq.values()); sx = np.array([fw(p["lon"], p["lat"]) for p in site])
c0 = sx.mean(0); far = [[c0[0] + 9000 * math.cos(a), c0[1] + 9000 * math.sin(a)] for a in np.linspace(0, 6.283, 24, endpoint=False)]
V = Voronoi(np.vstack([sx, far]))
cells = [Polygon(V.vertices[V.regions[V.point_region[i]]]) for i in range(len(site))]
cells = [c if c.is_valid else c.buffer(0) for c in cells]

def dissolve(k):
    grp = collections.defaultdict(list)
    for p, c in zip(site, cells): grp[pre(p["code"], k)].append(c)
    R = {q: unary_union(v).intersection(land) for q, v in grp.items()}
    return R
def polys(g): return [q for q in (g.geoms if hasattr(g, "geoms") else [g]) if q.geom_type == "Polygon" and q.area > 0]
HEAD = [(p["code"], Point(*fw(p["lon"], p["lat"]))) for p in site if p["name"] == J["head"].get(p["code"]) or p["code"] in ("2267", "2933", "2257")]
def clean(R, frac, amax):
    """hand small detached fragments to the neighbour they share the longest border with, unless the main town of a code lies in them"""
    for _ in range(3):
        moved = 0
        for q in list(R):
            ps = sorted(polys(R[q]), key=lambda x: -x.area)
            if len(ps) < 2: continue
            tot = ps[0].area
            for f in ps[1:]:
                if f.area < frac * tot and f.area < amax and not any(c.startswith(q) and f.contains(h) for c, h in HEAD):
                    best = max(((R[o].boundary.intersection(f.boundary).length, o) for o in R if o != q and R[o].distance(f) < .01), default=(0, None))
                    if best[0] > .5 and best[0] > .25 * f.length:
                        R[best[1]] = unary_union([R[best[1]], f.buffer(.001)]); R[q] = MultiPolygon([x for x in polys(R[q]) if x is not f and not x.equals(f)]); moved += 1
        if not moved: break
    return R
R3 = clean(dissolve(3), .35, 6000)
R2 = collections.defaultdict(list)
for q, g in R3.items(): R2[pre(q, 2)].append(g)
R2 = {q: unary_union(v).buffer(.01).buffer(-.01) for q, v in R2.items()}
# a detached fragment that is small on the 2-digit map moves in both levels
print("3-digit:", len(R3), sorted(R3)); print("2-digit:", len(R2), {q: (len([1 for x in polys(g) if x.area > 50]), round(g.area)) for q, g in sorted(R2.items())})
print("multi-part 3-digit:", {q: [round(x.area) for x in sorted(polys(g), key=lambda z: -z.area) if x.area > 60] for q, g in sorted(R3.items()) if len([1 for x in polys(g) if x.area > 60]) > 1})

feats = [dict(type="Feature", properties=dict(p=q, f=pre(q, 2)), geometry=mapping(transform(bw, g))) for q, g in sorted(R3.items())]
json.dump(dict(type="FeatureCollection", features=feats), open(os.path.join(D, "r3.geojson"), "w"))
json.dump(dict(type="FeatureCollection", features=[dict(type="Feature", properties=dict(n=n), geometry=mapping(transform(bw, g))) for n, g in provs]), open(os.path.join(D, "prov.geojson"), "w", encoding="utf-8"), ensure_ascii=False)

# areas of the single area codes inside each 3-digit region (351 has one, 353 has 353, 3532, 3533 and 3537)
f4 = []
for q, g in sorted(R3.items()):
    grp = collections.defaultdict(list)
    for p, c in zip(site, cells):
        if pre(p["code"], 3) == q: grp[p["code"]].append(c)
    if len(grp) < 2: continue
    C = {c: unary_union(v).intersection(g) for c, v in grp.items()}
    for x in polys(g.difference(unary_union(list(C.values())))):  # pieces taken over from a neighbour region
        c = min(C, key=lambda c: C[c].distance(x)); C[c] = unary_union([C[c], x.buffer(.001)])
    for c, h in sorted(clean(C, .35, 3000).items()):
        ps = polys(h)
        if ps: f4.append(dict(type="Feature", properties=dict(p=q, c=c), geometry=mapping(transform(bw, MultiPolygon(ps)))))
json.dump(dict(type="FeatureCollection", features=f4), open(os.path.join(D, "r4.geojson"), "w")); print("area codes with an area of their own:", len(f4))

# numbers handed out per area code = how often you'll meet it on signs
ws = openpyxl.load_workbook(glob.glob(os.path.join(D, "f1", "*.xlsx"))[0], read_only=True).worksheets[0]
blk = collections.Counter()
for r in ws.iter_rows(min_row=2, values_only=True):
    if r[4] and r[5] is not None: blk[str(int(r[4]))] += 10 ** (10 - len(str(int(r[4]))) - len(str(r[5]).strip()))
share = {}
for q, g in list(R3.items()) + list(R2.items()):
    a = {n: g.intersection(pg).area for n, pg in provs}
    share[q] = [[n, round(v / g.area, 3)] for n, v in sorted(a.items(), key=lambda z: -z[1]) if v / g.area > .03]
json.dump(dict(blocks=blk, share=share, places=[[p["code"], p["name"], round(p["lon"], 3), round(p["lat"], 3)] for p in site], head=J["head"], anchors=J["anchors"], headprov=J["prov"]), open(os.path.join(D, "info.json"), "w", encoding="utf-8"), ensure_ascii=False)
for q in sorted(R2): print(q, share[q], blk and sorted([(c, blk[c], J["head"][c]) for c in blk if pre(c, 2) == q], key=lambda z: -z[1])[:6])
