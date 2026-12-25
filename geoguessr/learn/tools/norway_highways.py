"""Norway: E roads and roads with two digits, and the roads with three digits: norway-highways

    python norway_highways.py WORK

Reads from WORK:
  no_dl/r_*.json    OpenStreetMap (ODbL), Overpass API, in three parts by latitude (57-61, 61-64.5, 64.5-72):
                    [out:json];area["ISO3166-1"="NO"][admin_level=2]->.a;way[highway~"^(motorway|trunk|primary|secondary)$"][ref](area.a)(BOX);out tags geom;
  no_dl/NO.txt      GeoNames, all places (CC BY), https://download.geonames.org/export/dump/NO.zip
  geo_dl/ne_10m_admin_0_countries.geojson   Natural Earth 1:10m (public domain)

The lines are made like the ones of South Africa (south_africa_highways.py). A national road (Riksvei) is a trunk road in OpenStreetMap, its sign is green.
All others are county roads (Fylkesvei) with a white sign."""
import sys, os, re, json, glob, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
import usa_highways as u
import south_africa_highways as s
import numpy as np
from maplib import merc
from scipy.spatial import cKDTree
from shapely.geometry import LineString, MultiLineString, box
from shapely.ops import unary_union
sys.stdout.reconfigure(encoding="utf-8"); u.COS = .45; s.APART = set(); s.JOIN = {("V", "84"): 20}; s.DROP = {}; s.SKIP = set(); OFF = {"581", "884"}  # old numbers of another county
LEAST = 20  # km, shorter roads with three digits are left out

# number | group | from | to | well-known places it passes, in order
M = """
E6|e|Svinesund|Kirkenes|Oslo, Lillehammer, Trondheim, Mo i Rana, Narvik, Alta
E8|e|Tromsø|Skibotn|Nordkjosbotn
E10|e|Å|Bjørnfjell|Leknes, Svolvær, Bjerkvik
E12|e|Mo i Rana|Umbukta|
E14|e|Stjørdal|Storlien|Meråker
E16|e|Bergen|Kongsvinger|Voss, Lærdalsøyri, Fagernes, Hønefoss
E18|e|Kristiansand|Ørje|Arendal, Larvik, Drammen, Oslo
E39|e|Kristiansand|Trondheim|Stavanger, Bergen, Førde, Molde
E45|e|Kautokeino|Alta|
E69|e|Olderfjord|Nordkapp|Honningsvåg
E75|e|Tana Bru|Vardø|Vadsø
E105|e|Kirkenes|Storskog|
E134|e|Haugesund|Drøbak|Notodden, Kongsberg, Drammen
E136|e|Ålesund|Dombås|Åndalsnes
2|a|Magnor|Elverum|Kongsvinger
3|a|Elverum|Ulsberg|Koppang, Tynset
4|a|Oslo|Mjøsbrua|Gjøvik
5|a|Florø|Lærdalsøyri|Førde, Sogndal
7|a|Granvin|Hønefoss|Eidfjord, Geilo, Gol
9|a|Kristiansand|Haukeligrend|Evje, Hovden
13|a|Stavanger|Sogndal|Odda, Voss
15|a|Måløy|Otta|Stryn, Lom
17|a|Steinkjer|Bodø|Namsos, Brønnøysund, Sandnessjøen
19|b|Horten|Moss|
21|b|Halden|Skotterud|Ørje
22|b|Fredrikstad|Lillestrøm|Sarpsborg, Mysen
24|b|Skarnes|Stange|
25|b|Hamar|Støa|Elverum, Trysil
26|b|Trysil|Tolga|Engerdal
27|b|Ringebu|Folldal|
28|b|Sømådalen|Os|
29|b|Hjerkinn|Alvdal|Folldal
30|b|Koppang|Støren|Tynset, Røros
31|b|Røros|Brekken|
32|b|Skien|Hvittingfoss|Siljan
33|b|Aurdal|Minnesund|Dokka, Gjøvik
34|b|Jaren|Dokka|
35|b|Tønsberg|Hokksund|
36|c|Seljord|Porsgrunn|Skien
37|c|Åmot|Kongsberg|Rjukan
38|c|Åmot|Kragerø|Dalen, Drangedal
40|c|Larvik|Geilo|Kongsberg, Rødberg
41|c|Kristiansand|Kviteseid|Birkeland, Åmli, Treungen
42|c|Egersund|Arendal|Tonstad, Evje
43|c|Farsund|Tingvatn|Lyngdal
44|c|Flekkefjord|Stavanger|Egersund, Bryne, Sandnes
46|c|Ølen|Sand|
47|c|Haugesund|Sveio|
48|d|Rosendal|Tysse|
49|d|Trengereid|Odda|Norheimsund, Jondal
50|d|Aurlandsvangen|Hol|
51|d|Gol|Vågåmo|Fagernes
52|d|Borlaug|Gol|Hemsedal
53|d|Fodnes|Tyin|Årdalstangen
55|d|Høyanger|Lom|Balestrand, Sogndal
57|d|Knarvik|Førde|
60|d|Olden|Ålesund|Stryn, Stranda
61|d|Maurstad|Hareid|Ulsteinvik
62|d|Hjelset|Sunndalsøra|Eidsvåg
63|d|Grotli|Åndalsnes|Geiranger
64|d|Åndalsnes|Kristiansund|Eide
65|d|Skei|Orkanger|Rindal
70|f|Kristiansund|Oppdal|Sunndalsøra
72|f|Verdal|Sandvika|
73|f|Trofors|Krutvatn|Hattfjelldal
74|f|Grong|Gäddede|
76|f|Brønnøysund|Brenna|
77|f|Storjord|Graddis|
78|f|Mosjøen|Leland|
79|d|Norheimsund|Granvin|
80|g|Bodø|Fauske|
81|g|Skutvik|Ulsvåg|
82|g|Melbu|Andenes|Stokmarknes, Sortland
83|g|Tjeldsund|Harstad|
84|g|Fossbakken|Finnsnes|Sjøvegan
85|g|Lødingen|Sortland|
86|g|Torsken|Bardufoss|Finnsnes
87|g|Bardufoss|Øvergård|
91|h|Ramfjord|Lyngseidet|
92|h|Gievdneguoika|Karasjok|
94|h|Hammerfest|Skaidi|
98|h|Lakselv|Tana Bru|Ifjord
"""
AT = {"Svinesund": (11.25, 59.1), "Kirkenes": (30.05, 69.73), "Bjørnfjell": (18.1, 68.44), "Umbukta": (14.58, 66.15), "Storlien": (12.12, 63.31), "Olderfjord": (25.06, 70.48), "Nordkapp": (25.78, 71.17), "Storskog": (30.18, 69.66), "Ulsberg": (9.98, 62.75), "Mjøsbrua": (10.68, 60.93), "Å": (12.98, 67.88),
      "Støa": (12.73, 61.27), "Trysil": (12.26, 61.31), "Hjerkinn": (9.57, 62.22), "Minnesund": (11.22, 60.39), "Haukeligrend": (7.57, 59.74), "Karasjok": (25.51, 69.47), "Kautokeino": (23.04, 69.01), "Sandvika": (12.1, 63.75), "Sømådalen": (11.75, 62.1), "Os": (11.22, 62.5), "Brenna": (13.35, 65.35), "Skutvik": (15.33, 68.02), "Ramfjord": (19.2, 69.55), "Gievdneguoika": (23.55, 69.2), "Krutvatn": (14.47, 65.69), "Gäddede": (14.09, 64.51), "Storjord": (15.40, 66.81),
      "Graddis": (15.75, 66.76), "Ulsvåg": (15.88, 68.11), "Tjeldsund": (16.57, 68.6), "Fossbakken": (17.98, 68.7), "Øvergård": (19.6, 69.23), "Neiden": (29.38, 69.7), "Skaidi": (24.5, 70.43), "Ifjord": (27.12, 70.46), "Torsken": (17.11, 69.34), "Borlaug": (8.02, 61.05), "Fodnes": (7.38, 61.15), "Tyin": (8.2, 61.22), "Maurstad": (5.46, 61.94),
      "Grotli": (7.66, 62.01), "Geiranger": (7.21, 62.10), "Lom": (8.57, 61.84), "Trengereid": (5.62, 60.43), "Skei": (8.5, 63.02), "Tana Bru": (28.18, 70.2), "Sand": (6.25, 59.48), "Bardufoss": (18.52, 69.06), "Skibotn": (20.27, 69.39), "Lyngseidet": (20.22, 69.58), "Hol": (8.3, 60.62), "Dalen": (8.0, 59.45), "Brekken": (11.85, 62.65), "Eide": (7.44, 62.91), "Åmot": (7.98, 59.57), "Oslo": (10.75, 59.91), "Trondheim": (10.4, 63.43)}
at = lambda W, n: os.path.join(W, n).replace("\\", "/")


def links(W, kind):
    ways = {}; used = collections.Counter(); L = []
    for f in sorted(glob.glob(at(W, "no_dl/r_*.json"))):
        for w in json.load(open(f, encoding="utf-8"))["elements"]: ways[w["id"]] = w
    for w in ways.values():
        p = [(round(c["lon"], 5), round(c["lat"], 5)) for c in w["geometry"]]; p = [a for a, b in zip(p, [None] + p) if a != b]; r = [x for x in re.split(r"[;,/]", re.sub(r"\s", "", w["tags"]["ref"])) if re.fullmatch(r"E\d+|\d{1,3}", x)]
        if len(p) < 2: continue
        for x in r: kind[x][w["tags"]["highway"] in ("trunk", "motorway")] += u.km(p)
        L.append((p, frozenset(("V", x) for x in r))); used.update(set(p))
    for p, signs in L:  # cut at junctions
        a = 0
        for i in range(1, len(p)):
            if i == len(p) - 1 or used[p[i]] > 1: yield [p[a:i + 1]], signs, 0; a = i


def build(W, learn):
    P = q.Proj(4.0, 71.4, 46); kind = collections.defaultdict(lambda: [0, 0]); net = u.Net(links(W, kind)); print("network:", net.n, "nodes"); rows = [r.split("|") for r in M.strip().split("\n")]; log = []
    have = {k for _, k in net.byr}; two = [r[0] for r in rows]; three = sorted((k for k in have if re.fullmatch(r"\d{3}", k) and sum(kind[k]) >= LEAST and k not in OFF), key=int)
    print("not in the table:", sorted((k for k in have if (k[0] == "E" or len(k) < 3) and k not in two), key=lambda k: (len(k), k)), "not in the source:", [k for k in two if k not in have], len(three), "roads with three digits")
    raw = {}; km = {}
    for k in two + three:
        w = s.road(net, ("V", k), log); raw[k] = [[(float(a), float(b)) for a, b in net.coords(x)] for x in w]; km[k] = [float(sum(net.L[e] for e, _, _ in x)) for x in w]
        mid = np.mean(raw[k][0], axis=0); keep = [i for i, l in enumerate(raw[k]) if i == 0 or np.hypot(*((np.mean(l, axis=0) - mid) * [50, 111])) < max(150, sum(km[k]) * 1.6)]  # the same number of another country or by mistake, far away
        if len(keep) < len(raw[k]): print(k, "far pieces left out:", [(round(km[k][i]), np.round(raw[k][i][0], 1).tolist()) for i in range(len(raw[k])) if i not in keep])
        raw[k] = [raw[k][i] for i in keep]; km[k] = [km[k][i] for i in keep]
    G = u.simplify({k: raw[k] for k in two}, P, .3); G3 = u.simplify({k: raw[k] for k in three}, P, .45); geom = lambda ls: MultiLineString(ls) if len(ls) > 1 else LineString(ls[0]); name = lambda k: k if k[0] == "E" else ("Rv " if kind[k][1] > kind[k][0] else "Fv ") + k

    # places
    A = collections.defaultdict(list); flat = []
    for l in open(at(W, "no_dl/NO.txt"), encoding="utf-8"):
        f = l.rstrip("\n").split("\t")
        if f[6] != "P" or f[7] in ("PPLX", "PPLH", "PPLQ", "PPLW"): continue
        p = (float(f[5]), float(f[4]), int(f[14] or 0)); [A[n].append(p) for n in {f[1], *f[3].split(",")}]
        if not re.search(r"[\d/(]", f[1]) and f[1] != "Rana": flat.append((f[1], *p))
    for n, (x, y) in AT.items(): A[n] = [(x, y, max([p[2] for p in A.get(n, []) if abs(p[0] - x) < .3 and abs(p[1] - y) < .15] or [0]))]
    T = cKDTree(u.xy(np.array([f[1:3] for f in flat]))); pen = [0 if f[3] > 2000 else 2 if f[3] > 500 else 5 if f[3] else 11 for f in flat]; own = [(n, *p[0]) for n, p in A.items() if n in AT]
    def end(p, no):
        d, i = T.query(u.xy(np.array([p])), k=40); c = [(float(np.hypot(*(u.xy(np.array([x[1:3]])) - u.xy(np.array([p])))[0])), x[0]) for x in own]
        return min([(a + pen[j], flat[j][0]) for a, j in zip(d[0], i[0]) if flat[j][0] not in no] + [(a + 3, n) for a, n in c if n not in no])[1]
    used = {}; via = {}
    for k, g, a, b, v in rows:
        line = np.array([p for l in raw[k] for p in l]); t = cKDTree(u.xy(line)); via[k] = [x for x in v.split(", ") if x]
        for n in [a, *via[k], b]:
            c = sorted(A.get(n, []), key=lambda p: (t.query(u.xy(np.array([p[:2]])))[0][0] > 14, -p[2]))
            if not c: print("no such place:", n); continue
            d = t.query(u.xy(np.array([c[0][:2]])))[0][0]; used.setdefault(n, c[0]); (d > (9 if n in via[k] else 14)) and print(f"{k}: {n} is {d:.0f} km from the road")
    m = [dict(key=k, n=name(k), a=k, g=g, geom=geom(G[k]), from_=a, to=b) for k, g, a, b, _ in rows]; far = lambda k: "7" if k in ("800", "950") else "8" + ("a" if np.mean(raw[k][0], axis=0)[1] < 68.35 else "b") if k[0] == "8" and int(k) < 880 else "9" if int(k) >= 880 else k[0]; r3 = []
    for k in three:
        l = raw[k][0]; a = end(l[0], ()); b = end(l[-1], (a,)); r3.append(dict(key=k, n=name(k), a=k, g="h" + far(k), geom=geom(G3[k]), from_=a, to=b))
    print(collections.Counter(r["n"][:2] for r in m + r3)); C = collections.defaultdict(list); [C[r["g"]].append(np.mean(raw[r["key"]][0], axis=0).round(1).tolist() + [r["key"]]) for r in r3]
    for g, v in sorted(C.items()): v.sort(key=lambda x: x[1]); print(g, len(v), "south", v[:2], "north", v[-2:], "east", max(v))

    # background
    frame = box(-12, 53, 44, 74); near, land = [], None
    for f in q.rd(at(W, "geo_dl/ne_10m_admin_0_countries.geojson"))["features"]:
        g = q.shape(f["geometry"]).buffer(0).intersection(frame)
        if f["properties"]["ADM0_A3"] == "NOR": land = g
        elif not g.is_empty: near.append(g)
    land = q.MultiPolygon([p for p in q._polys(land.simplify(.012)) if p.area > .003 and p.centroid.y < 72 and p.centroid.x > 3.5]); every = q.MultiPolygon([p for p in q._polys(unary_union([unary_union(near).simplify(.02).buffer(.01), land])) if p.area > .01]); border = unary_union(near).buffer(.03).intersection(land.boundary)
    names = [("Sweden", 15.6, 62.3), ("Finland", 26.4, 67.2), ("Russia", 31.6, 68.6), ("Denmark", 9.3, 56.4)]
    towns = [(n, *A[n][0]) for n in "Oslo|Bergen|Trondheim|Stavanger|Kristiansand|Tromsø|Bodø|Ålesund|Drammen|Lillehammer|Hamar|Molde|Alta|Narvik|Harstad|Hammerfest|Kirkenes|Steinkjer|Mo i Rana|Førde|Haugesund|Arendal|Larvik|Fredrikstad|Røros|Geilo|Gol|Voss|Otta|Dombås|Svolvær|Sortland|Vadsø|Karasjok|Kautokeino|Namsos|Mosjøen|Kristiansund|Kongsberg|Kongsvinger|Elverum|Florø".split("|") for _ in [A[n].sort(key=lambda p: -p[2])]]
    f = land.bounds; fit = [*P(f[0], f[3]), *P(f[2], f[1])]; base = dict(land=land, names=names, cities=[(n, x, y, max(1, w / 1000)) for n, x, y, w in towns])
    D = q.write("norway-highways", learn, P, {"m": m, "r3": r3}, base=base, fit=fit); print("fit", D["fit"], [t[0] for t in towns if t[3] < 1000])
    u.add_via(learn, "norway-highways", {"m": via}, used, P)
    f = os.path.join(learn, "data", "norway-highways.js"); t = open(f, encoding="utf-8").read(); D = json.loads(t[t.index("{"):t.rindex("}") + 1]); D["base"]["land"] = q.area_path(q.MultiPolygon([p for p in q._polys(q.project(every, P).simplify(.45)) if p.area > 5]), .6); D["base"]["lines"] = q.line_path(q.project(border, P).simplify(.4)); q.write_js(f, "window.LEARN_DATA", D); print("land", len(D["base"]["land"]) // 1000, "kB")


if __name__ == "__main__": build(sys.argv[1], os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")))
