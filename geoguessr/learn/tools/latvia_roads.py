"""Regional roads (P) of Latvia: data of learnable-road-numbers-latvia.html (latvia-roads)

    MAPSHAPER=.../mapshaper python -X utf8 latvia_roads.py SRC WORK ROADS LEARN       needs shapely

SRC: adm1.geojson, ne_10m_admin_0_countries.geojson and ne_roads.geojson from Natural Earth (public domain). WORK: an empty folder
ROADS: {"P": {number: [[lon, lat], …]}, "len": {number: km}}: the places on each road in order, from the list "Latvijas reģionālie autoceļi" and the pages of the 136 single roads in the Latvian Wikipedia (Special:Export, January 1, 2027, CC BY-SA 4.0, only for facts), with the coordinates on the pages of the places and from GeoNames (CC BY 4.0)
The rule: P1 starts in Riga, then the numbers go around the country: north, east, south, west. Marcel Monterie's page says so (oocities.org/marcelmonterie/lv.htm, 2008), and check() proves the ten blocks with all roads from 1 to 131 that have places:
only 51, 53 and 77 are somewhere else. They and the roads that are mostly in the next region (share below .6) are never asked, and neither are short ones without two places.
Regions: the districts from before 2009 (DIST), made of the municipalities in Natural Earth. 132 to 137 were numbered later and are anywhere.
Small roads (V) run in blocks as well, one for each old district, but there are no signs with these numbers (bauskasdzive.lv/arhivs/valsts-celus-apzime-ar-a-p-un-v, and Wikipedia "List of national roads in Latvia"), so they are left out."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from main_roads import km, net, snap
from shapely import make_valid
from shapely.geometry import LineString, box
from shapely.ops import unary_union

KEY = "latvia-roads"; P = q.Proj(20.9, 58.15, 115)
DIST = {"Limbaži": "Alojas Salacgrivas Limbaži", "Valmiera": "Rujienas Mazsalacas Nauksenu Burtnieku Kocenu Beverinas Valmiera", "Valka": "Valkas Strencu Smiltenes", "Cēsis": "Cesu Priekulu Raunas Ligatnes Amatas Pargaujas Vecpiebalgas Jaunpiebalgas", "Alūksne": "Aluksne Apes", "Gulbene": "Gulbene",
        "Balvi": "Balvu Vilakas Rugaju Baltinavas", "Ludza": "Ludzas Karsavas Ciblas Zilupes", "Rēzekne": "Rezeknes Rezekne Vilanu", "Krāslava": "Kraslavas Dagdas", "Preiļi": "Preilu Livanu Riebinu Varkavas Aglonas", "Daugavpils": "Daugavpils Ilukstes",
        "Jēkabpils": "Jekabpils Krustpils Salas Viesites Aknistes", "Madona": "Madona Lubanas Varaklanu Cesvaines Erglu", "Aizkraukle": "Aizkraukles Plavinu Kokneses Skriveru Jaunjelgavas Neretas", "Ogre": "Ogre Ikskiles Keguma Lielvardes",
        "Riga": "Riga Carnikavas Saulkrastu Ādaži Babites Garkalnes Kekavas Marupes Olaines Salaspils Stopinu Sejas Malpils Siguldas Krimuldas Ropazu Baldones Incukalna Jurmala",
        "Bauska": "Bauska Rundales Vecumnieku Iecavas", "Jelgava": "Jelgava Ozolnieku", "Dobele": "Dobele Auces Tervetes", "Tukums": "Tukums Kandavas Jaunpils Engures", "Talsi": "Talsi Dundagas Rojas Mersraga", "Ventspils": "Ventspils", "Kuldīga": "Kuldigas Alsungas Skrundas", "Saldus": "Saldus Brocenu",
        "Liepāja": "Liepāja Nicas Grobinas Pavilostas Aizputes Durbes Priekules Vainodes Rucavas"}
#       last number, name, part of the page, districts, biggest town
BLOCK = {"1": (10, "Around Riga", "1", "Riga", ("Riga", 24.11, 56.95)), "11": (27, "The north, with Valmiera", "1", "Limbaži Valmiera Valka", ("Valmiera", 25.43, 57.54)), "28": (33, "Around Cēsis", "1", "Cēsis", ("Cēsis", 25.27, 57.31)), "34": (44, "The northeast, with Alūksne", "1", "Alūksne Gulbene", ("Alūksne", 27.05, 57.42)),
         "45": (57, "The east, with Rēzekne", "2", "Balvi Ludza Rēzekne", ("Rēzekne", 27.34, 56.51)), "58": (70, "The southeast, with Daugavpils", "2", "Krāslava Preiļi Daugavpils", ("Daugavpils", 26.53, 55.88)), "72": (86, "Along the Daugava, with Jēkabpils", "2", "Jēkabpils Madona Aizkraukle Ogre", ("Jēkabpils", 25.86, 56.5)),
         "87": (104, "The south, with Jelgava", "3", "Bauska Jelgava Dobele", ("Jelgava", 23.71, 56.65)), "105": (119, "The southwest, with Liepāja", "3", "Saldus Liepāja Kuldīga", ("Liepāja", 21.01, 56.5)), "120": (131, "The northwest, with Ventspils", "3", "Talsi Tukums Ventspils", ("Ventspils", 21.56, 57.39))}
ELSE = {"51", "53", "77"}  # new roads that got an old free number
CITIES = [("Riga", 24.11, 56.95, 605), ("Daugavpils", 26.53, 55.88, 78), ("Liepāja", 21.01, 56.5, 67), ("Jelgava", 23.71, 56.65, 55), ("Ventspils", 21.56, 57.39, 33), ("Rēzekne", 27.34, 56.51, 27), ("Valmiera", 25.43, 57.54, 23), ("Jēkabpils", 25.86, 56.5, 21), ("Tukums", 23.16, 56.97, 16), ("Cēsis", 25.27, 57.31, 15), ("Saldus", 22.49, 56.66, 10), ("Kuldīga", 21.96, 56.97, 10), ("Talsi", 22.58, 57.25, 9), ("Bauska", 24.19, 56.41, 9),
          ("Gulbene", 26.75, 57.18, 7), ("Madona", 26.22, 56.85, 7), ("Alūksne", 27.05, 57.42, 6)]
of = lambda n: next((k for k, b in BLOCK.items() if int(k) <= int(n) <= b[0]), None)


def check(way, G):
    """share of every road in the region of its number"""
    ask = []; far = []
    for n, l in way.items():
        r = LineString(l); s = r.intersection(G[of(n)].buffer(.02)).length / r.length; d = G[of(n)].distance(r) * 80
        if d > 30: far.append(n)
        elif s >= .6: ask.append(n)
        else: print(f"P{n} is not asked: {round(s * 100)}% in its region, {round(d)} km away")
    print(f"{len(way)} roads, {len(ask)} are in their region, somewhere else: {far}"); assert set(far) <= ELSE; return ask


if __name__ == "__main__":
    SRC, WORK, ROADS, LEARN = sys.argv[1:5]; R = json.load(open(ROADS, encoding="utf-8")); dist = {n: d for d, s in DIST.items() for n in s.split()}; zone = {d: k for k, b in BLOCK.items() for d in b[3].split()}; by = {}
    for f in q.rd(f"{SRC}/adm1.geojson")["features"]:
        if f["properties"]["adm0_a3"] == "LVA": by.setdefault(zone[dist[f["properties"]["name"]]], []).append(make_valid(q.shape(f["geometry"])))
    G = {k: q.MultiPolygon([p for p in q._polys(g) if p.area > .003]) for k, g in q.join(by, WORK, "35%").items()}; assert set(G) == set(BLOCK)
    N = net(f"{SRC}/ne_roads.geojson", (20.8, 55.5, 28.4, 58.2)); way = {}; raw = {}
    for n, l in R["P"].items():
        if not of(n) or len(l) < 2: continue
        l = [tuple(c) for c in l]; raw[n] = l; s, far = snap(N, l, 2.5, 1.2); a, b = (sum(km(x, y) for x, y in zip(v, v[1:])) for v in (s, l)); way[n] = s if a < 1.25 * b and s[0] != s[-1] else l
    ask = check(raw, G); way = {n: l for n, l in way.items() if n in ask}
    items = [dict(key=k, n=b[1], a=f"{k}–{b[0]}", g=b[2], geom=G[k], city=b[4]) for k, b in BLOCK.items()]
    view = box(15, 52, 34, 62); nb = [make_valid(q.shape(f["geometry"])).intersection(view) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] in ("EST", "RUS", "LTU", "BLR", "SWE", "FIN", "POL")]
    D = q.write(KEY, LEARN, P, {"1": items}, base=dict(land=unary_union(nb).simplify(.006), names=[("Estonia", 25.6, 58.1), ("Russia", 28.3, 57.2), ("Lithuania", 23.6, 56.1), ("Belarus", 28.0, 55.7)], cities=CITIES), minarea=.5)
    D["ways"] = {n: q.line_path(q.project(q.MultiLineString([l]), P).simplify(.3)) for n, l in way.items()}  # drawn after an answer, and all of them with an open region
    D["roads"] = {k: " ".join(n for n in sorted(way, key=int) if of(n) == k) for k in BLOCK}  # for the questions
    q.write_js(f"{LEARN}/data/{KEY}.js", "window.LEARN_DATA", D); print(D["fit"], D["roads"], os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
