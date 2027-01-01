"""Landline numbers of Bolivia: data of learnable-phone-numbers-bolivia.html (bolivia-phone): the first digit and the departments

    python -X utf8 bolivia_phone.py SRC LEARN       needs shapely 2.1

SRC: adm1.geojson and ne_10m_admin_0_countries.geojson from Natural Earth (public domain), BO_num.json from https://query.wikidata.org (CC0), rows of name, phone number, place:
    SELECT ?n ?p ?co WHERE { ?i wdt:P17 wd:Q750; wdt:P1329 ?p; wdt:P625 ?co; rdfs:label ?n FILTER(lang(?n) = "es") }
The first digit: communication of Bolivia to the ITU of September 26, 2001 (https://www.itu.int/dms_pub/itu-t/oth/02/02/t020200001a0001mswe.doc), "Telephone numbers in Bolivia" in the English and "Anexo:Prefijos telefónicos de Bolivia" in the Spanish Wikipedia.
The next digits are our own count: no list says them. REAL has landlines of public offices, January 1, 2027: the tax office (https://www.impuestos.gob.bo/index.php/lista-direcciones-page/), the courts (organojudicial.gob.bo), the forest authority (https://www.abt.gob.bo/institucion/), the university of Pando, hospitals and hotels of Trinidad (boliviaentusmanos.com). check() counts them together with Wikidata.
Not asked, but said on the page: Villazón (2596) and Llallagua (2582) in Potosí have numbers that look like Oruro."""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
import shapely
from shapely import make_valid
from shapely.geometry import Point, box
from shapely.ops import unary_union

KEY = "bolivia-phone"; P = q.Proj(-69.8, -9.5, 45)
#       key | department, as in Natural Earth | capital | all first digits that the count found
DEP = """22|La Paz|La Paz,-68.15,-16.5|22 23 24 27
25|Oruro|Oruro,-67.11,-17.97|25
26|Potosí|Potosí,-65.75,-19.58|26
33|Santa Cruz|Santa Cruz de la Sierra,-63.18,-17.78|33 34 39
346|El Beni|Trinidad,-64.9,-14.83|346 385
384|Pando|Cobija,-68.77,-11.03|384
44|Cochabamba|Cochabamba,-66.16,-17.39|44 40 42 45
464|Chuquisaca|Sucre,-65.26,-19.05|464
466|Tarija|Tarija,-64.73,-21.53|466 467 468 469"""
REAL = """Oruro|2 5254006, 2 5274682, 2 5280563, 2 5252712, 2 5251664
Potosí|2 6222526, 2 6932089, 2 6942534, 2 5965306, 2 5820579
Santa Cruz|3 9220722, 3 9762274, 3 9622077, 3 3488330
Beni|3 8522722, 3 8522269, 3 8553546, 3 8554777, 3 4621810, 3 4626858, 3 4620405, 3 4622534, 3 4626501, 3 4624733, 3 4625569
Pando|3 8422134, 3 8423958, 3 8422136, 3 8422411
Cochabamba|4 4260052, 4 4503888, 4 4013097
Chuquisaca|4 6453086, 4 6473377, 4 6453200
Tarija|4 6822100, 4 6828088, 4 6822078, 4 6827140, 4 6722491, 4 6724459, 4 6722362, 4 6961494, 4 6961284, 4 6645196, 4 6645197, 4 6636769"""
ZONE = {"2": ("The high west", "22"), "3": ("The lowlands", "33"), "4": ("The valleys in the south", "44")}  # name, the department with the biggest town
CITIES = [("La Paz", -68.15, -16.5, 757), ("Santa Cruz de la Sierra", -63.18, -17.78, 1440), ("Cochabamba", -66.16, -17.39, 630), ("Sucre", -65.26, -19.05, 238), ("Oruro", -67.11, -17.97, 265), ("Tarija", -64.73, -21.53, 179), ("Potosí", -65.75, -19.58, 176), ("Trinidad", -64.9, -14.83, 101), ("Montero", -63.25, -17.34, 107), ("Yacuiba", -63.68, -22.02, 61), ("Riberalta", -66.06, -10.99, 76), ("Cobija", -68.77, -11.03, 42), ("Uyuni", -66.82, -20.46, 18)]

if __name__ == "__main__":
    SRC, LEARN = sys.argv[1:3]; A = {f["properties"]["name"]: make_valid(q.shape(f["geometry"])) for f in q.rd(f"{SRC}/adm1.geojson")["features"] if f["properties"]["adm0_a3"] == "BOL" and f["properties"]["name"]}
    row = [l.split("|") for l in DEP.split("\n")]; city = {k: (c.split(",")[0], *map(float, c.split(",")[1:])) for k, n, c, d in row}; name = {k: n.replace("El ", "") for k, n, c, d in row}; G = {k: A[n] for k, n, c, d in row}; codes = {k: d for k, n, c, d in row}
    N = {re.sub(r"\D", "", x): next(k for k in name if name[k] == l.split("|")[0]) for l in REAL.split("\n") for x in l.split("|")[1].split(", ")}; full = []
    for n, p, g in json.load(open(f"{SRC}/BO_num.json", encoding="utf-8")):
        d = re.sub(r"\D", "", p); d = d[3:] if d.startswith("591") else d.lstrip("0")
        if g.startswith("Point") and len(d) in (7, 8) and d[0] in "234": xy = tuple(map(float, re.findall(r"-?[\d.]+", g)[:2])); k = min(G, key=lambda k: G[k].distance(Point(xy))); full += [(d, k)] * (len(d) == 8); N.setdefault(d if len(d) == 8 else k[0] + d, k)  # seven digits: without the first one, as people in the same zone dial it
    right = {d: any(d.startswith(c) for c in codes[k].split()) for d, k in N.items()}
    print("first digit:", sum(d[0] == k[0] for d, k in full), "of", len(full), "with eight digits in Wikidata,", " department:", sum(right.values()), "of", len(N), {name[k]: sum(v == k for v in N.values()) for k in name}, "others:", [(d, name[N[d]]) for d in N if not right[d]])
    G = dict(zip(G, shapely.coverage_simplify(shapely.set_precision(list(G.values()), .0001), .03))); own = unary_union(list(G.values()))
    dep = [dict(key=k, n=name[k], a="466–469" if k == "466" else k, g=k[0], geom=G[k], city=city[k]) for k in G]; zone = [dict(key=k, n=n, g=k, geom=unary_union([G[d].buffer(.001) for d in G if d[0] == k]).buffer(-.001), city=city[big]) for k, (n, big) in ZONE.items()]
    view = box(-85, -35, -45, 2); nb = [make_valid(q.shape(f["geometry"])).intersection(view) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] != "BOL"]
    D = q.write(KEY, LEARN, P, {"1": zone, "2": dep}, base=dict(land=unary_union([g for g in nb if not g.is_empty]).difference(own.buffer(.015)).simplify(.012), names=[("Brazil", -60.5, -12.2), ("Peru", -69.45, -14.2), ("Chile", -69.1, -21.2), ("Argentina", -65.0, -22.7), ("Paraguay", -60.6, -20.9)], cities=CITIES), minarea=1)
    D["codes"] = codes; q.write_js(f"{LEARN}/data/{KEY}.js", "window.LEARN_DATA", D)
    print(D["fit"], {k: v["l"] for k, v in D["layers"]["2"]["items"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
