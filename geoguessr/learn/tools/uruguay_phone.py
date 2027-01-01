"""Landline numbers of Uruguay: data of learnable-phone-numbers-uruguay.html (uruguay-phone): the first two digits and the department

    python -X utf8 uruguay_phone.py SRC LEARN       needs shapely 2.1

SRC: adm1.geojson and ne_10m_admin_0_countries.geojson from Natural Earth (public domain), UY_num.json from https://query.wikidata.org (CC0), rows of name, phone number, place:
    SELECT ?n ?p ?co WHERE { ?i wdt:P17 wd:Q77; wdt:P1329 ?p; wdt:P625 ?co; rdfs:label ?n FILTER(lang(?n) = "es") }
The rule: the area codes ended in August 2010, the old ones stand inside the new numbers with eight digits (numbering plan of URSEC, communication to the ITU). The digits of each capital: "Telephone numbers in Uruguay" in the English Wikipedia, the same as in the list of libphonenumber (Google: resources/geocoding/en/598.txt).
check() counts it with the real numbers in Wikidata, January 1, 2027: 268 of 285 numbers that start with a 4 are in the zone of their two digits, 178 of 285 are in the department with exactly the three digits of its capital. The others have digits of their own (455 in the east of Colonia, 437 at the coast of Canelones) or are at a border.
2 is more than the city: nearest() cuts it with the same numbers, out of Montevideo, Canelones and San José."""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
import shapely
from shapely import make_valid
from shapely.geometry import Point, box
from shapely.ops import unary_union

KEY = "uruguay-phone"; P = q.Proj(-58.6, -30.0, 95)
#       digits | department, as in Natural Earth | capital
DEP = """2|Montevideo|Montevideo,-56.19,-34.9
42|Maldonado|Maldonado,-54.96,-34.91
433|Canelones|Canelones,-56.28,-34.525
434|San José|San José de Mayo,-56.71,-34.34
435|Florida|Florida,-56.21,-34.1
4362|Durazno|Durazno,-56.52,-33.38
4364|Flores|Trinidad,-56.9,-33.52
444|Lavalleja|Minas,-55.24,-34.375
445|Treinta y Tres|Treinta y Tres,-54.38,-33.23
447|Rocha|Rocha,-54.34,-34.48
452|Colonia|Colonia del Sacramento,-57.84,-34.47
453|Soriano|Mercedes,-58.03,-33.255
456|Río Negro|Fray Bentos,-58.31,-33.12
462|Rivera|Rivera,-55.54,-30.9
463|Tacuarembó|Tacuarembó,-55.98,-31.72
464|Cerro Largo|Melo,-54.18,-32.37
472|Paysandú|Paysandú,-58.08,-32.32
473|Salto|Salto,-57.96,-31.38
477|Artigas|Artigas,-56.47,-30.4"""
ZONE = {"2": ("Montevideo", "2"), "42": ("Maldonado", "42"), "43": ("North of Montevideo", "433"), "44": ("The east", "444"), "45": ("The southwest", "453"), "46": ("The northeast", "462"), "47": ("The northwest", "473")}  # name, the department with the biggest town
CITIES = [("Montevideo", -56.19, -34.9, 1300), ("Salto", -57.96, -31.38, 114), ("Paysandú", -58.08, -32.32, 79), ("Maldonado", -54.96, -34.91, 87), ("Rivera", -55.54, -30.9, 79), ("Tacuarembó", -55.98, -31.72, 57), ("Melo", -54.18, -32.37, 52), ("Mercedes", -58.03, -33.255, 42), ("Artigas", -56.47, -30.4, 41), ("Minas", -55.24, -34.375, 38), ("San José de Mayo", -56.71, -34.34, 37), ("Durazno", -56.52, -33.38, 34), ("Florida", -56.21, -34.1, 34), ("Treinta y Tres", -54.38, -33.23, 26), ("Rocha", -54.34, -34.48, 26), ("Colonia del Sacramento", -57.84, -34.47, 26), ("Fray Bentos", -58.31, -33.12, 24), ("Trinidad", -56.9, -33.52, 21), ("Canelones", -56.28, -34.525, 20)]


def numbers(src):
    """real landlines with eight digits: {number: (lon, lat)}"""
    N = {}
    for n, p, g in json.load(open(f"{src}/UY_num.json", encoding="utf-8")):
        d = re.sub(r"\D", "", p); d = d[3:] if d.startswith("598") else d.lstrip("0")
        if g.startswith("Point") and len(d) == 8 and d[0] in "24": N.setdefault(d, tuple(map(float, re.findall(r"-?[\d.]+", g)[:2])))
    return N


if __name__ == "__main__":
    SRC, LEARN = sys.argv[1:3]; A = {f["properties"]["name"]: make_valid(q.shape(f["geometry"])) for f in q.rd(f"{SRC}/adm1.geojson")["features"] if f["properties"]["adm0_a3"] == "URY" and f["properties"]["name"]}
    N = numbers(SRC); row = [l.split("|") for l in DEP.split("\n")]; city = {k: (c.split(",")[0], *map(float, c.split(",")[1:])) for k, n, c in row}; name = {k: n for k, n, c in row}
    near = {n: A[n] for n in ("Montevideo", "Canelones", "San José")}; part = q.nearest([(d[0], *xy) for d, xy in N.items() if any(g.buffer(.02).contains(Point(xy)) for g in near.values())], unary_union(list(near.values())))
    two = unary_union([A["Montevideo"].buffer(.001), *(p.buffer(.001) for p in q._polys(part["2"].buffer(-.02).buffer(.02)) if p.distance(A["Montevideo"]) < .01)]).buffer(-.001)
    G = {k: two if k == "2" else A[name[k]].difference(two) for k, *_ in row}; where = lambda xy: min(G, key=lambda k: G[k].distance(Point(xy)))
    four = {d: where(xy) for d, xy in N.items() if d[0] == "4"}; z = lambda k: k[:2]
    print("zone:", sum(z(k) == d[:2] for d, k in four.items()), "of", len(four), " department:", sum(d.startswith(k) for d, k in four.items()), "others:", sorted({f"{d[:3]} {name[k]}" for d, k in four.items() if not d.startswith(k)}))
    G = dict(zip(G, shapely.coverage_simplify(shapely.set_precision(list(G.values()), .0001), .012))); G = {k: q.MultiPolygon([p for p in q._polys(g) if p.area > .0015]) for k, g in G.items()}; own = unary_union(list(G.values()))
    dep = [dict(key=k, n=name[k], g=k[:2], geom=G[k], city=city[k]) for k in G]; zone = [dict(key=k, n=n, g=k, geom=unary_union([G[d].buffer(.001) for d in G if d[:2] == k]).buffer(-.001), city=city[big]) for k, (n, big) in ZONE.items()]
    view = box(-66, -42, -45, -23); nb = [make_valid(q.shape(f["geometry"])).intersection(view) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] != "URY"]
    D = q.write(KEY, LEARN, P, {"1": zone, "2": dep}, base=dict(land=unary_union([g for g in nb if not g.is_empty]).difference(own.buffer(.01)).simplify(.006), names=[("Brazil", -53.9, -30.9), ("Argentina", -58.45, -32.7), ("Río de la Plata", -57.2, -34.95)], cities=CITIES), minarea=1)
    print(D["fit"], {k: v["l"] for k, v in D["layers"]["2"]["items"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
