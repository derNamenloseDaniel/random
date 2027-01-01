"""Data and index of "Learnable Phone Codes Slovakia" (slovakia-phone): the first digit and the 25 area codes.

    MAPSHAPER=.../mapshaper python -X utf8 slovakia_phone.py SRC LEARN

SRC: adm1.geojson and ne_10m_admin_0_countries.geojson from Natural Earth (public domain), slovakia_codes.csv from https://query.wikidata.org (CC0), columns n, c, co (name, code, place):
    SELECT ?n ?c ?co WHERE { ?i wdt:P17 wd:Q214; wdt:P473 ?c; wdt:P625 ?co; rdfs:label ?n FILTER(lang(?n) = "sk") }
Codes: Wikipedia (sk) "Slovenské telefónne predvoľby", the same 25 as in the list of libphonenumber (Google: resources/geocoding/en/421.txt).
There is no free map of the areas. Nearly all of the 2,900 towns and villages of Slovakia have their code in Wikidata, so every place has the code of the nearest ones. The areas are whole districts, except for a few that are split, such as Nové Zámky and Malacky."""
import collections, csv, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from digit_zones import zones
from shapely import make_valid
from shapely.geometry import box
from shapely.ops import unary_union

KEY = "slovakia-phone"; P = q.Proj(16.6, 49.75, 110)
C = {"2": ("Bratislava", 17.11, 48.145), "31": ("Dunajská Streda", 17.62, 47.995), "32": ("Trenčín", 18.04, 48.89), "33": ("Trnava", 17.585, 48.375), "34": ("Senica", 17.37, 48.68), "35": ("Nové Zámky", 18.16, 47.985), "36": ("Levice", 18.6, 48.215), "37": ("Nitra", 18.085, 48.31), "38": ("Topoľčany", 18.175, 48.56),
     "41": ("Žilina", 18.74, 49.22), "42": ("Považská Bystrica", 18.45, 49.12), "43": ("Martin", 18.92, 49.065), "44": ("Liptovský Mikuláš", 19.61, 49.08), "45": ("Zvolen", 19.135, 48.575), "46": ("Prievidza", 18.625, 48.77), "47": ("Lučenec", 19.665, 48.33), "48": ("Banská Bystrica", 19.145, 48.735),
     "51": ("Prešov", 21.24, 49.0), "52": ("Poprad", 20.3, 49.055), "53": ("Spišská Nová Ves", 20.565, 48.945), "54": ("Bardejov", 21.275, 49.29), "55": ("Košice", 21.26, 48.72), "56": ("Michalovce", 21.92, 48.755), "57": ("Humenné", 21.905, 48.935), "58": ("Rožňava", 20.53, 48.66)}
ZONE = {"2": ("Bratislava", "2"), "3": ("The west", "37"), "4": ("The middle", "41"), "5": ("The east", "55")}  # name, the area with the biggest city
CITIES = [("Bratislava", 17.11, 48.145, 475), ("Košice", 21.26, 48.72, 229), ("Prešov", 21.24, 49.0, 85), ("Žilina", 18.74, 49.22, 82), ("Banská Bystrica", 19.145, 48.735, 76), ("Nitra", 18.085, 48.31, 78), ("Trnava", 17.585, 48.375, 64), ("Trenčín", 18.04, 48.89, 55), ("Poprad", 20.3, 49.055, 50)]

if __name__ == "__main__":
    SRC, LEARN = sys.argv[1:3]; T = set()
    for r in csv.DictReader(open(f"{SRC}/slovakia_codes.csv", encoding="utf-8")):
        c = re.sub(r"\D", "", r["c"]).lstrip("0"); lon, lat = map(float, re.findall(r"-?[\d.]+", r["co"])[:2])
        if c in C and not r["n"].startswith("okres") and not r["n"].endswith("kraj"): T.add((c, lon, lat))
    T = sorted(T); land = unary_union([make_valid(q.shape(f["geometry"])).buffer(.001) for f in q.rd(f"{SRC}/adm1.geojson")["features"] if f["properties"]["adm0_a3"] == "SVK"]).simplify(.003)
    Z, right = zones(T, land, step=1.2, near=3, smooth=2, crumb=.05, cell=.3); assert set(Z) == set(C)
    view = box(9, 43, 30, 54); nb = [make_valid(q.shape(f["geometry"])).intersection(view) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] != "SVK"]
    code = [dict(key=k, n=v[0], a="0" + k, g=k[0], geom=Z[k], city=v) for k, v in C.items()]
    zone = [dict(key=z, n=n, a="0" + z, g=z, geom=unary_union([Z[k].buffer(.002) for k in C if k[0] == z]).buffer(-.002), city=C[big]) for z, (n, big) in ZONE.items()]
    D = q.write(KEY, LEARN, P, {"1": zone, "2": code}, base=dict(land=unary_union([g for g in nb if not g.is_empty]).simplify(.008), names=[("Czechia", 17.2, 49.35), ("Poland", 20.3, 49.68), ("Ukraine", 22.65, 48.75), ("Hungary", 19.8, 47.9), ("Austria", 16.72, 48.3)], cities=CITIES), minarea=1)
    print(D["fit"], len(T), "places", collections.Counter(c for c, *_ in T), {k: round(v, 3) for k, v in right.items()}, {k: v["l"] for k, v in D["layers"]["2"]["items"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
