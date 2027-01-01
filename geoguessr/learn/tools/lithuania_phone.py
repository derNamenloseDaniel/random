"""Data and index of "Phone codes of Lithuania" (lithuania-phone): ten areas by the first two digits.

    MAPSHAPER=.../mapshaper python -X utf8 lithuania_phone.py SRC WORK GEONAMES LEARN

SRC: adm1.geojson and ne_10m_admin_0_countries.geojson from Natural Earth (public domain). WORK: an empty folder. GEONAMES: cities500.txt (CC BY 4.0), it names the municipality of every town. Then state_roads.py and mentions.py.
Codes: Wikipedia (en) "Telephone numbers in Lithuania", and the same codes with the same towns in the list of libphonenumber (Google), compared on January 1, 2027.
Also compared with the 98 landline numbers of places in Lithuania in Wikidata: 97 have the code of their municipality, one is a typing error (+340 382 …).
Shapes: a county with codes of only one area is drawn whole (ONE), in the others every place belongs to the municipality of the nearest town."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from shapely import make_valid
from shapely.geometry import box
from shapely.ops import unary_union

KEY = "lithuania-phone"; P = q.Proj(20.9, 56.5, 130)
# GeoNames has numbers for the municipalities: number -> area code
MUN = {"41": "5 Vilnius", "13": "5 Vilnius", "79": "528 Trakai", "42": "528 Elektrėnai", "85": "380 Šalčininkai", "89": "382 Širvintos", "86": "387 Švenčionys", "81": "340 Ukmergė", "19": "37 Kaunas", "52": "37 Kaunas", "46": "349 Jonava", "49": "346 Kaišiadorys", "53": "347 Kėdainiai", "72": "428 Raseiniai", "69": "319 Prienai", "12": "319 Birštonas",
       "21": "46 Klaipėda", "55": "46 Klaipėda", "25": "460 Palanga", "23": "469 Neringa", "56": "445 Kretinga", "75": "440 Skuodas", "88": "441 Šilutė", "29": "41 Šiauliai", "91": "41 Šiauliai", "32": "425 Akmenė", "47": "426 Joniškis", "54": "427 Kelmė", "65": "421 Pakruojis", "71": "422 Radviliškis"}
ONE = {"Alytaus": "31", "Marijampoles": "34", "Panevezio": "45", "Taurages": "44", "Telšiai": "44", "Utenos": "38"}
SPLIT = {"Vilniaus": "65", "Kauno": "57", "Klaipedos": "58", "Šiauliai": "61"}  # with their number in GeoNames
CODES = {"5": "5", "528": "5", "310": "31", "313": "31", "315": "31", "318": "31", "319": "31", **{k: "34" for k in "340 342 343 345 346 347 349".split()}, "37": "37", **{k: "38" for k in "380 381 382 383 385 386 387 389".split()}, "41": "41", **{k: "42" for k in "421 422 425 426 427 428".split()}, **{k: "44" for k in "440 441 443 444 445 446 447 448 449".split()},
         **{k: "45" for k in "45 450 451 458 459".split()}, **{k: "46" for k in "46 460 469".split()}}
#        name, part of the page, biggest town, lon, lat
ZONE = {"5": ("Vilnius and Trakai", "1", ("Vilnius", 25.28, 54.69)), "31": ("The south, with Alytus", "1", ("Alytus", 24.04, 54.4)), "34": ("Both sides of Kaunas", "1", ("Marijampolė", 23.35, 54.56)), "37": ("Kaunas", "1", ("Kaunas", 23.91, 54.9)), "38": ("The east, with Utena", "1", ("Utena", 25.6, 55.5)),
        "41": ("Šiauliai", "2", ("Šiauliai", 23.32, 55.93)), "42": ("All around Šiauliai", "2", ("Radviliškis", 23.53, 55.82)), "44": ("The west, with Telšiai and Tauragė", "2", ("Mažeikiai", 22.33, 56.32)), "45": ("The northeast, with Panevėžys", "2", ("Panevėžys", 24.36, 55.73)), "46": ("Klaipėda and the coast", "2", ("Klaipėda", 21.14, 55.71))}
CITIES = [("Vilnius", 25.28, 54.69, 542), ("Kaunas", 23.91, 54.9, 289), ("Klaipėda", 21.14, 55.71, 152), ("Šiauliai", 23.32, 55.93, 99), ("Panevėžys", 24.36, 55.73, 85), ("Alytus", 24.04, 54.4, 49), ("Marijampolė", 23.35, 54.56, 34), ("Mažeikiai", 22.33, 56.32, 32), ("Utena", 25.6, 55.5, 25), ("Tauragė", 22.29, 55.25, 21), ("Telšiai", 22.25, 55.98, 21), ("Ukmergė", 24.75, 55.25, 20), ("Radviliškis", 23.53, 55.82, 16)]


def check():
    L = q.phone_codes("370"); assert {k if k[:2] not in ("52",) or k == "528" else "5" for k in L} == set(CODES), set(L) ^ set(CODES)


if __name__ == "__main__":
    SRC, WORK, GN, LEARN = sys.argv[1:5]; check(); A = {f["properties"]["name"]: make_valid(q.shape(f["geometry"])) for f in q.rd(f"{SRC}/adm1.geojson")["features"] if f["properties"]["adm0_a3"] == "LTU"}; assert set(A) == set(ONE) | set(SPLIT)
    T = [f for f in (l.split("\t") for l in open(GN, encoding="utf-8")) if f[8] == "LT"]; by = {}
    for n, z in ONE.items(): by.setdefault(z, []).append(A[n])
    for n, c in SPLIT.items():
        for z, g in q.nearest([(CODES[MUN[f[11]].split()[0]], float(f[5]), float(f[4])) for f in T if f[10] == c], A[n]).items(): by.setdefault(z, []).append(g)
    G = {k: q.MultiPolygon([p for p in q._polys(g) if p.area > .004]) for k, g in q.join(by, WORK, "40%").items()}; assert set(G) == set(ZONE)
    view = box(15, 51, 32, 60); nb = [make_valid(q.shape(f["geometry"])).intersection(view) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] in ("LVA", "BLR", "POL", "RUS", "EST", "SWE", "UKR")]
    zone = [dict(key=k, n=n, a=k, g=g, geom=G[k], city=c) for k, (n, g, c) in ZONE.items()]
    D = q.write(KEY, LEARN, P, {"1": zone}, base=dict(land=unary_union(nb).simplify(.006), names=[("Latvia", 24.3, 56.65), ("Belarus", 26.3, 54.3), ("Poland", 22.6, 54.05), ("Russia", 21.7, 54.8)], cities=CITIES), minarea=.5)
    D["codes"] = {z: " ".join(c for c, y in CODES.items() if y == z) for z in ZONE}; q.write_js(f"{LEARN}/data/{KEY}.js", "window.LEARN_DATA", D)  # all real codes, for the questions
    print(D["fit"], {k: (len(G[k].geoms), v["b"]) for k, v in D["layers"]["1"]["items"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
