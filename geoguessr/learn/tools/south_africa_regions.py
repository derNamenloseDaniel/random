"""South Africa: phone area codes (south-africa-phone). There is no official map of the borders: they are estimated from phone numbers with a known place.

    python south_africa_regions.py <workdir> <learn dir>          MAPSHAPER env = mapshaper binary, needs shapely, scipy, openpyxl

Reads from workdir (download them there first, under these names):
  osm.tsv           OpenStreetMap, everything in South Africa with a phone or fax number (ODbL)
                    https://overpass-api.de/api/interpreter with the query OSM below
  s2013.xlsx,       Department of Basic Education, Master List of Schools, National: Ordinary Schools, June 2013 and June 2015 (CC BY, https://doi.org/10.25828/0xre-jc41)
  s2015.xlsx        https://www.education.gov.za/Programmes/EMIS/EMISDownloads.aspx
                    not the list of December 2016: phone numbers and schools are mixed up there
  adm1.geojson      provinces, Municipal Demarcation Board / OCHA via geoBoundaries (CC BY 3.0 IGO)
                    link gjDownloadURL in https://www.geoboundaries.org/api/current/gbOpen/ZAF/ADM1/
  cities5000.zip    GeoNames, cities with coordinates and population (CC BY)
                    https://download.geonames.org/export/dump/cities5000.zip
  ne.geojson        Natural Earth 1:50m countries, for the neighbours (public domain)
                    https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson
Codes in use: ICASA, Numbering Plan Regulations 2016 and their amendment of March 2022, table 3 (010 is the second code of the 011 area)
                    https://www.gov.za/sites/default/files/gcis_document/202203/46080gen900.pdf
"""
import sys, os, re, csv, json, math, zipfile, subprocess, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
import numpy as np, openpyxl, shapely
from scipy.spatial import cKDTree
from scipy.ndimage import label as parts_of
from shapely.geometry import box, Point
from shapely.ops import unary_union, linemerge
sys.stdout.reconfigure(encoding="utf-8")
OSM = """[out:csv(::type,::id,::lat,::lon,name,phone,"contact:phone",fax,"contact:fax","phone:ZA";true;"\\t")][timeout:170];
area["ISO3166-1"="ZA"][admin_level=2]->.a;(nwr["phone"](area.a);nwr["contact:phone"](area.a);nwr["fax"](area.a);nwr["contact:fax"](area.a););out center;"""
W, OUT = sys.argv[1:3]
at = lambda n: os.path.join(W, n).replace("\\", "/")

# code: main towns, the first one gets the dot
CODE = {
 "11": ["Johannesburg"], "12": ["Pretoria"], "13": ["Emalahleni", "Mbombela"], "14": ["Rustenburg", "Modimolle"], "15": ["Polokwane", "Thohoyandou"], "16": ["Vereeniging", "Vanderbijlpark"], "17": ["Ermelo", "Secunda"], "18": ["Klerksdorp", "Potchefstroom"],
 "21": ["Cape Town", "Stellenbosch"], "22": ["Vredenburg", "Malmesbury"], "23": ["Worcester", "Beaufort West"], "27": ["Vredendal", "Springbok"], "28": ["Hermanus", "Swellendam"],
 "31": ["Durban"], "32": ["KwaDukuza", "Ballito"], "33": ["Pietermaritzburg"], "34": ["Newcastle", "Vryheid"], "35": ["Richards Bay", "Empangeni"], "36": ["Ladysmith", "Estcourt"], "39": ["Port Shepstone", "Kokstad"],
 "40": ["Bhisho", "Alice"], "41": ["Gqeberha", "Kariega"], "42": ["Jeffreys Bay", "Humansdorp"], "43": ["East London"], "44": ["George", "Oudtshoorn"], "45": ["Komani"], "46": ["Makhanda", "Port Alfred"], "47": ["Mthatha", "Butterworth"], "48": ["Cradock"], "49": ["Graaff-Reinet", "Middelburg"],
 "51": ["Bloemfontein", "Aliwal North"], "53": ["Kimberley", "Vryburg"], "54": ["Upington"], "56": ["Kroonstad", "Parys"], "57": ["Welkom", "Virginia"], "58": ["Bethlehem", "Phuthaditjhaba"]}
OLD = {"Emalahleni": "Witbank", "Mbombela": "Nelspruit", "Modimolle": "Nylstroom", "Polokwane": "Pietersburg", "KwaDukuza": "Stanger", "Gqeberha": "Port Elizabeth", "Kariega": "Uitenhage", "Komani": "Queenstown", "Makhanda": "Grahamstown", "Mthatha": "Umtata"}
NEW = {"East London": "KuGompo City, since 2026", "Graaff-Reinet": "Robert Sobukwe Town, since 2026", "Cradock": "Nxuba, since 2022"}  # signs still show the older name
ZONE = {"1": "Gauteng, Limpopo, Mpumalanga, most of North West", "2": "Western Cape without the Garden Route, west of the Northern Cape", "3": "KwaZulu-Natal", "4": "Eastern Cape, Garden Route", "5": "Free State, most of the Northern Cape"}
G = np.array(sorted(CODE)); IX = {c: i for i, c in enumerate(G)}; assert len(G) == 36
K = math.cos(math.radians(29.5)) * 111.32; KY = 110.9; km = lambda lo, la: (lo * K, la * KY)  # flat km


# 1. phone numbers with a place -> one vote per 2 km cell
def codes(text):
    for t in re.split(r"[;,/]|\bor\b", text):
        d = re.sub(r"\D", "", t.replace("(0)", "")); d = d[4:] if d.startswith("0027") else d[2:] if d.startswith("27") and len(d) in (11, 12) else d
        if len(d) == 10 and d[0] == "0": d = d[1:]
        if len(d) == 9 and d[:2] in IX: yield d[:2]  # 010 is left out: internet lines all over the country use it


P = set()
for r in list(csv.reader(open(at("osm.tsv"), encoding="utf-8"), delimiter="\t", quoting=csv.QUOTE_NONE))[1:]:
    for c in set(codes(";".join(r[5:]))): P.add((c, round(float(r[3]), 4), round(float(r[2]), 4)))
n_osm = len(P)
for f in ("s2013.xlsx", "s2015.xlsx"):
    it = openpyxl.load_workbook(open(at(f), "rb"), read_only=True).worksheets[0].iter_rows(values_only=True); h = [str(x) for x in next(it)]
    x, y, t = next(i for i, k in enumerate(h) if k.startswith("GIS_Lon")), next(i for i, k in enumerate(h) if k.startswith("GIS_Lat")), h.index("Telephone")
    for r in it:
        try: lo, la = float(r[x]), float(r[y])
        except (TypeError, ValueError): continue
        if lo < 0: lo, la = la, lo
        if 16 < lo < 33.5 and -35.5 < la < -22: P.update((c, round(lo, 4), round(la, 4)) for c in codes(str(r[t])))
FAR = {"11": (28.04, -26.20, 100), "12": (28.19, -25.75, 130), "21": (18.42, -33.93, 110), "31": (31.03, -29.86, 90)}  # head offices in the big cities: lodges, camps of the national parks
P = {(c, lo, la) for c, lo, la in P if c not in FAR or math.dist(km(lo, la), km(*FAR[c][:2])) < FAR[c][2]}
P = {(c, lo, la) for c, lo, la in P if not (c == "13" and la > -24.1 and lo > 31.2)}  # the camps in the north of the Kruger park use the exchange of Skukuza (013 735), every town next to them has 015
cell = collections.defaultdict(collections.Counter)
for c, lo, la in sorted(P): a, b = km(lo, la); cell[round(a / 2), round(b / 2)][c] += 1
XY = np.array([(a * 2., b * 2.) for a, b in cell]); C = np.array([IX[v.most_common(1)[0][0]] for v in cell.values()]); N = np.array([v.most_common(1)[0][1] for v in cell.values()])
tree = cKDTree(XY); nb = tree.query(XY, k=9)[1][:, 1:]; ok = (C[nb] == C[:, None]).sum(1) >= 3; ok |= np.array([(s := N[j][C[j] == C[i]].sum()) >= 2 and s >= .75 * N[j].sum() for i, j in enumerate(tree.query_ball_point(XY, 8))])  # or most numbers within 8 km: a lone town in the Karoo. Head office numbers and typing errors: hardly a neighbour has the same code
print(n_osm, "places from OpenStreetMap,", len(P) - n_osm, "schools ->", len(XY), "cells,", (~ok).sum(), "outliers"); XY, C, N = XY[ok], C[ok], N[ok]


# 2. provinces: one simplification, all layers use these lines
def ms(*a): subprocess.run([os.environ.get("MAPSHAPER") or "mapshaper", *a], check=True, shell=os.name == "nt")
ms(at("adm1.geojson"), "-snap", "interval=0.0005", "-clean", "-filter-islands", "min-area=30km2", "-simplify", "weighted", "interval=1300", "keep-shapes", "-clean", "-o", at("prov.json"), "format=geojson", "precision=0.0001")
PR = {f["properties"]["shapeName"].replace("Nothern", "Northern"): q.shape(f["geometry"]) for f in q.rd(at("prov.json"))["features"]}; PN = list(PR); assert len(PR) == 9
PR = {n: q.MultiPolygon([p for p in q._polys(g) if p.centroid.y > -36 and p.area > .004]) for n, g in PR.items()}  # without the Prince Edward Islands and islets
def province(xy):
    pts = shapely.points(xy[:, 0] / K, xy[:, 1] / KY); return np.array([shapely.distance(PR[n], pts) for n in PN]).argmin(0)
CP = province(XY)

# 3. every point of a fine grid gets the code of the nearest numbers. Numbers from another province count as 10 km further away, so that borders follow the province where nothing speaks against it
PEN, NEAR, STEP = 10, 5, 1.2
def guess(xy, pr, excl=0):
    d, i = cKDTree(XY).query(xy, k=40); c = C[i]
    d = np.where(d < excl, np.inf, d) + np.where(CP[i] != np.asarray(pr)[..., None], PEN, 0); o = np.argsort(d, 1)[:, :NEAR]; d = np.take_along_axis(d, o, 1); c = np.take_along_axis(c, o, 1)
    w = 1 / (d + 1) ** 2; return np.stack([np.where(c == k, w, 0).sum(1) for k in range(len(G))], 1).argmax(1)
g = guess(XY, CP, 4); print("check, each cell guessed from numbers at least 4 km away: %.1f%% right code, %.1f%% right first digit" % (100 * (g == C).mean(), 100 * np.mean([G[a][0] == G[b][0] for a, b in zip(g, C)])))

pieces = []  # [code, province, polygon]
for pi, pn in enumerate(PN):
    x0, y0, x1, y1 = PR[pn].bounds; gx, gy = np.arange(x0 * K - 12, x1 * K + 12, STEP), np.arange(y0 * KY - 12, y1 * KY + 12, STEP); X, Y = np.meshgrid(gx, gy); xy = np.c_[X.ravel(), Y.ravel()]
    near = shapely.distance(PR[pn], shapely.points(xy[:, 0] / K, xy[:, 1] / KY)) < .1; I = shapely.contains_xy(PR[pn], xy[:, 0] / K, xy[:, 1] / KY).reshape(X.shape)
    A = np.full(len(xy), -1); A[near] = guess(xy[near], pi); A = A.reshape(X.shape)
    mine, mc, mn = XY[CP == pi], C[CP == pi], N[CP == pi]; r, s = np.clip(np.round((mine[:, 1] - gy[0]) / STEP).astype(int), 0, len(gy) - 1), np.clip(np.round((mine[:, 0] - gx[0]) / STEP).astype(int), 0, len(gx) - 1)
    for turn in range(4):  # crumbs: a piece of a code in this province needs numbers of its own and some size
        keep = np.zeros_like(I)
        for c in np.unique(A[I]):
            L, n = parts_of((A == c) & I); whole = ((A == c) & I).sum() * STEP ** 2
            for k in range(1, n + 1):
                m = L == k; km2 = m.sum() * STEP ** 2; own = mn[(L[r, s] == k) & (mc == c)].sum()
                if km2 > 1500 or own >= 3 and km2 >= (400 if whole > 4 * km2 else 150): keep |= m
                elif own >= 3 and not turn: a, b = np.argwhere(m).mean(0); print("left out:", G[c], "in", pn, round(km2), "km2,", own, "numbers at %.2f, %.2f" % ((gx[0] + b * STEP) / K, (gy[0] + a * STEP) / KY))
        bad = ~keep & (A >= 0)
        if not (bad & I).any(): break
        src = np.argwhere(keep); f = cKDTree(src).query(np.argwhere(bad))[1]; A[bad] = A[tuple(src[f].T)]
    feats = []
    for c in np.unique(A[A >= 0]):
        runs = []
        for j in range(len(gy)):
            row = np.flatnonzero(np.diff(np.r_[0, A[j] == c, 0].astype(int)))
            runs += [box((gx[a] - STEP / 2) / K, (gy[j] - STEP / 2) / KY, (gx[0] + (b - .5) * STEP) / K, (gy[j] + STEP / 2) / KY) for a, b in zip(row[::2], row[1::2])]
        feats.append(dict(type="Feature", properties=dict(c=str(G[c])), geometry=q.mapping(unary_union(runs))))
    json.dump(dict(type="FeatureCollection", features=feats), open(at("raw.json"), "w"))
    ms(at("raw.json"), "-snap", "interval=0.0001", "-clean", "-simplify", "weighted", "interval=4500", "keep-shapes", "-clean", "-o", at("one.json"), "format=geojson", "precision=0.0001")
    for f in q.rd(at("one.json"))["features"]:
        for p in q._polys(q.shape(f["geometry"]).buffer(0).intersection(PR[pn])): pieces.append([f["properties"]["c"] if p.area * K * KY > 60 else None, pn, p])
for x in [x for x in pieces if x[0] is None]:  # slivers go to the neighbour with the longest common border in the same province
    x[0] = max((y for y in pieces if y[0] and y[1] == x[1]), key=lambda y: y[2].buffer(1e-4).intersection(x[2]).area)[0]
land = unary_union(list(PR.values()))
join = lambda gs: q.MultiPolygon([p for p in q._polys(unary_union([g.buffer(3e-5, join_style=2) for g in gs]).buffer(-3e-5, join_style=2)) if p.area * K * KY > 8])
C2 = {c: join([p for k, _, p in pieces if k == c]) for c in CODE}; Z = {z: join([g for c, g in C2.items() if c[0] == z]) for z in ZONE}
tot = sum(g.area for g in C2.values()); print("area of all codes / land: %.4f, overlap %d km2" % (tot / land.area, (tot - unary_union(list(C2.values())).area) * K * KY))
for c, g in C2.items():
    share = {n: g.intersection(PR[n]).area / g.area for n in PN}; print(c, "parts km2", sorted((round(p.area * K * KY) for p in q._polys(g)), reverse=True), {n: round(v, 2) for n, v in share.items() if v > .005})
json.dump(dict(codes={c: q.mapping(g) for c, g in C2.items()}, zones={z: q.mapping(g) for z, g in Z.items()}), open(at("result.json"), "w"))  # for checks
_all = unary_union([p.boundary for g in PR.values() for p in q._polys(g)])
SHORT = {"Eastern Cape": "EC", "Free State": "FS", "Gauteng": "GP", "KwaZulu-Natal": "KZN", "Limpopo": "LP", "Mpumalanga": "MP", "North West": "NW", "Northern Cape": "NC", "Western Cape": "WC"}
lines = linemerge(_all.difference(unary_union([g.buffer(1e-6) for g in PR.values()]).boundary.buffer(.004)))  # only the borders between provinces, each line once: the page draws the outer border itself

# 4. the background
near = []; frame = box(8, -40, 40, -14)
for f in q.rd(at("ne.geojson"))["features"]:
    a = f["properties"]["ADM0_A3"]; g = q.shape(f["geometry"]).buffer(0).intersection(frame)
    if a == "ZAF": own = g
    elif not g.is_empty and a != "MDG": near.append(g)
near = unary_union(near); back = unary_union([near, own.intersection(near.buffer(.15)), land.intersection(near.buffer(.15))]).simplify(.02); back = q.MultiPolygon([p for p in q._polys(back) if p.area > .02])  # closes the gap between the two sources
names = [("Namibia", 17.9, -26.6), ("Botswana", 23.3, -23.8), ("Zimbabwe", 29.7, -21.4), ("Mozambique", 32.6, -23.6), ("Eswatini", 31.5, -26.55), ("Lesotho", 28.25, -29.6)]
AKA = {"Queenstown": "Komani", "Grahamstown": "Makhanda", "Graaff Reinet": "Graaff-Reinet", "Ballitoville": "Ballito", "Mafikeng": "Mahikeng"}
T = collections.defaultdict(list)
for r in (l.split("\t") for l in zipfile.ZipFile(at("cities5000.zip")).read("cities5000.txt").decode("utf-8").splitlines()):
    if r[8] == "ZA": T[AKA.get(r[1], r[1])].append((float(r[5]), float(r[4]), int(r[14])))
T["Middelburg"].sort(key=lambda t: t[1])  # the one in the Eastern Cape first
T["Bhisho"] = [(*T["Bhisho"][0][:2], 12000)]; T["Secunda"] = [(29.17, -26.52, 40000)]; T["Calvinia"] = [(19.774, -31.467, 9000)]  # wrong or missing there, 2011 census
T["Alice"] = [(26.835, -32.789, 15000)]
def town(n, c):
    t = T[n][0]; assert C2[c].distance(Point(t[:2])) < .02, (n, c, t); return t
EXTRA = {"Mahikeng": "18", "Paarl": "21", "Musina": "15", "Mossel Bay": "44", "Knysna": "44", "Kuruman": "53", "De Aar": "53", "Harrismith": "58", "Ulundi": "35", "Phalaborwa": "15", "Lichtenburg": "18", "Calvinia": "27", "Standerton": "17", "Somerset East": "42", "Mokopane": "15"}
cities = []; WHERE = [(v[0], c) for c, v in CODE.items()] + [(n, c) for c, v in CODE.items() for n in v[1:]] + list(EXTRA.items())
for i, (n, c) in enumerate(WHERE):
    x, y, p = town(n, c)
    if i < len(CODE) or all(math.hypot(x - a[1], y - a[2]) > .33 for a in cities): cities.append((n, x, y, p / 1000))
print(len(cities), "cities in the background")

# 5. write
two = []
for c, v in CODE.items():
    pr = [n for s, n in sorted(((C2[c].intersection(PR[n]).area / C2[c].area, n) for n in PN), reverse=True) if s > .04]; home = min(PN, key=lambda n: PR[n].distance(Point(town(v[0], c)[:2]))); pr.sort(key=lambda n: n != home); more = [["Province" if len(pr) == 1 else "Provinces", ", ".join(pr)]]
    if c == "11": more.append(["Also", "010, a second code for the same area"])
    o = [n for n in v if n in OLD]; w = [n for n in v if n in NEW]
    if o: more.append(["Older name" if len(o) == 1 else "Older names", ", ".join(OLD[n] if len(v) == 1 else f"{OLD[n]} ({n})" for n in o)])
    if w: more.append(["New name", NEW[w[0]] if len(v) == 1 else f"{NEW[w[0]]} ({w[0]})"])
    two.append(dict(key=c, a="0" + c, n=", ".join(v), g=c[0], geom=C2[c], city=(v[0], *town(v[0], c)[:2]), more=more)); print("0" + c, two[-1]["n"], more)
BIG = {"1": ("Johannesburg", "11"), "2": ("Cape Town", "21"), "3": ("Durban", "31"), "4": ("Gqeberha", "41"), "5": ("Bloemfontein", "51")}
one = [dict(key=z, a="0" + z, n=n, g=z, geom=Z[z], city=(BIG[z][0], *town(*BIG[z])[:2])) for z, n in ZONE.items()]
q.write("south-africa-phone", OUT, q.Proj(16.4, -22.0, 48), {"1": one, "2": two}, base=dict(land=back, lines=lines, names=names, cities=cities, states=[(n, SHORT[n], PR[n]) for n in PN]), thumb="1")
