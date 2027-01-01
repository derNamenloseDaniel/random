"""Road numbers of Costa Rica: data of learnable-road-numbers-costa-rica.html (costa-rica-roads): the first digit from 300 on, and the main roads

    python -X utf8 costa_rica_roads.py SRC LEARN       needs shapely 2.1

SRC: adm1.geojson, ne_10m_admin_0_countries.geojson and ne_10m_roads.geojson from Natural Earth (public domain)
CR_roads.json = {number: [provinces]} out of "Anexo:Red Vial Nacional de Costa Rica" in the Spanish Wikipedia, 335 roads
The first digit: no source says it, count() shows it for all 184 roads from 300 on. 22 of them also reach into a neighbor.
Length of the main roads: the same list. The towns on them: "National Route 1 (Costa Rica)" and so on in the English Wikipedia (January 1, 2027).
The courses: towns from https://www.geonames.org (CC BY 4.0) and https://www.wikidata.org (CC0), crossings by hand, in between the net of Natural Earth, where it has the road, else straight from town to town. So they are not exact.
Not asked: 3, 5, 22 and 39 in and around San José, 14, 17 and 23, which have less than 30 km each."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
import shapely
from road_routes import Net, km
from shapely import make_valid
from shapely.geometry import LineString, box
from shapely.ops import unary_union

KEY = "costa-rica-roads"; P = q.Proj(-86.0, 11.25, 165)
#       digit | province | biggest town
PROV = """3|San José|San José
4|Cartago|Cartago
5|Heredia|Heredia
6|Puntarenas|Puntarenas
7|Alajuela|Alajuela
8|Limón|Limón
9|Guanacaste|Liberia"""
AT = {k: tuple(map(float, v.split(","))) for k, v in (x.split("|") for x in """San José|-84.085,9.934;Alajuela|-84.213,10.017;San Ramón|-84.47,10.088;Esparza|-84.666,9.992;Limonal|-85.02,10.34;Cañas|-85.098,10.431;Bagaces|-85.255,10.525;Liberia|-85.438,10.635;La Cruz|-85.633,11.074;Peñas Blancas|-85.61,11.21
Cartago|-83.919,9.864;San Isidro de El General|-83.702,9.374;Buenos Aires|-83.333,9.173;Palmar Norte|-83.46,8.963;Ciudad Neily|-82.944,8.649;Paso Canoas|-82.839,8.534
Santa Cecilia|-85.42,11.06;Upala|-85.014,10.899;Guatuso|-84.818,10.677;Muelle|-84.47,10.47;Aguas Zarcas|-84.345,10.378;Puerto Viejo de Sarapiquí|-84.017,10.453;Las Horquetas|-83.965,10.32;Santa Clara|-83.9,10.21
Bijagua|-85.057,10.732;Paraíso|-83.867,9.838;Juan Viñas|-83.742,9.902;Turrialba|-83.684,9.904;Siquirres|-83.507,10.097;Mansión|-85.37,10.1;Nicoya|-85.451,10.15;Santa Cruz|-85.585,10.261;Belén|-85.588,10.408;Jicaral|-85.114,9.962;Playa Naranjo|-85.02,9.95
Santa Ana|-84.183,9.933;Orotina|-84.523,9.912;Caldera|-84.715,9.943;Guápiles|-83.785,10.217;Guácimo|-83.688,10.213;Limón|-83.036,9.991;Jacó|-84.63,9.615;Parrita|-84.323,9.522;Quepos|-84.162,9.431;Dominical|-83.867,9.25;Uvita|-83.74,9.17;Ciudad Cortés|-83.524,8.96
Ciudad Quesada|-84.432,10.327;Florencia|-84.475,10.361;Los Chiles|-84.715,11.033;Las Tablillas|-84.68,11.07;Cahuita|-82.841,9.739;Bribri|-82.851,9.626;Sixaola|-82.612,9.504;Heredia|-84.116,9.999;Puntarenas|-84.838,9.977""".replace("\n", ";").split(";"))}
# number | group | km in the list | towns in order, the ones that are asked for with a *
ROAD = """1|m|290|San José, Alajuela*, San Ramón*, Esparza, Limonal, Cañas*, Bagaces, Liberia*, La Cruz, Peñas Blancas
2|m|356|San José, Cartago*, San Isidro de El General*, Buenos Aires*, Palmar Norte, Ciudad Neily*, Paso Canoas
18|w|49|Limonal, Mansión
21|w|146|Liberia, Belén, Santa Cruz*, Nicoya*, Mansión, Jicaral*, Playa Naranjo
27|w|77|San José, Santa Ana*, Orotina*, Caldera
34|w|211|Orotina, Jacó*, Parrita, Quepos*, Dominical*, Uvita, Ciudad Cortés, Palmar Norte
4|n|256|La Cruz, Santa Cecilia, Upala*, Guatuso*, Muelle, Puerto Viejo de Sarapiquí*, Las Horquetas, Santa Clara
6|n|59|Cañas, Bijagua*, Upala
35|n|92|Ciudad Quesada, Florencia, Muelle, Los Chiles*, Las Tablillas
10|c|90|Cartago, Paraíso*, Juan Viñas, Turrialba*, Siquirres
32|c|157|San José, Guápiles*, Guácimo, Siquirres*, Limón
36|c|93|Limón, Cahuita*, Bribri*, Sixaola"""
CITIES = [("San José", -84.085, 9.934, 335), ("Limón", -83.036, 9.991, 63), ("Alajuela", -84.213, 10.017, 47), ("Liberia", -85.438, 10.635, 45), ("Puntarenas", -84.838, 9.977, 36), ("San Isidro de El General", -83.702, 9.374, 35), ("Turrialba", -83.684, 9.904, 29), ("Ciudad Quesada", -84.432, 10.327, 27), ("Cartago", -83.919, 9.864, 27), ("Heredia", -84.116, 9.999, 22), ("Guápiles", -83.785, 10.217, 19), ("Siquirres", -83.507, 10.097, 18), ("Nicoya", -85.451, 10.15, 15), ("Buenos Aires", -83.333, 9.173, 12), ("Quepos", -84.162, 9.431, 8), ("Ciudad Neily", -82.944, 8.649, 7), ("Golfito", -83.113, 8.603, 7)]


def course(G, towns):
    """from town to town: along the net if the town is at a road of it and the way is no big detour, else straight"""
    o = [AT[towns[0]]]; free = []
    for a, b in zip(towns, towns[1:]):
        d = km(AT[a], AT[b])
        try: line, k, off = G.way([AT[a], AT[b]]); good = off < 7 and k < 1.6 * d + 6
        except Exception: good = False  # no way there, or both at the same point of the net
        if good: o += list(line.coords)
        else: free.append(f"{a}–{b} {d:.0f}"); o += [AT[a], AT[b]]
    return [p for i, p in enumerate(o) if not i or p != o[i - 1]], free


if __name__ == "__main__":
    SRC, LEARN = sys.argv[1:3]; G = Net(f"{SRC}/ne_10m_roads.geojson", (-86.2, 7.9, -82.4, 11.4)); way = {}; via = {}; rows = []
    for l in ROAD.split("\n"):
        k, g, n, t = l.split("|"); t = t.split(", "); c = [x.rstrip("*") for x in t]; way[k], free = course(G, c); via[k] = [x[:-1] for x in t if x[-1] == "*"]; rows.append((k, g, c)); print(k, round(sum(km(a, b) for a, b in zip(way[k], way[k][1:]))), "km, in the list", n, "straight:", free)
    row = [l.split("|") for l in PROV.split("\n")]; name = {k: n for k, n, c in row}; R = {int(k): v for k, v in json.load(open(f"{SRC}/CR_roads.json", encoding="utf-8")).items()}; three = {r: p for r, p in R.items() if r >= 300}
    print("first digit:", sum(name[str(r)[0]] in p for r, p in three.items()), "of", len(three), "roads, in a neighbor, too:", sum(len(p) > 1 for p in three.values()))
    A = {f["properties"]["name"]: make_valid(q.shape(f["geometry"])).intersection(box(-86.1, 7.9, -82.4, 11.4)) for f in q.rd(f"{SRC}/adm1.geojson")["features"] if f["properties"]["adm0_a3"] == "CRI" and f["properties"]["name"]}; A = dict(zip(A, shapely.coverage_simplify(shapely.set_precision(list(A.values()), .0001), .008)))
    prov = [dict(key=k, n=n, g=k, geom=A[n], city=(c, *AT[c])) for k, n, c in row]; land = unary_union([g.buffer(.001) for g in A.values()]).buffer(-.001)
    roads = [dict(key=k, n=k, a=k, g=g, geom=LineString(way[k]).simplify(.002), from_=c[0], to=c[-1]) for k, g, c in rows]
    view = box(-92, 3, -76, 17); nb = [make_valid(q.shape(f["geometry"])).intersection(view) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] in ("NIC", "PAN", "COL", "HND")]
    f = land.bounds; fit = [*P(f[0], f[3]), *P(f[2], f[1])]
    D = q.write(KEY, LEARN, P, {"p": prov, "m": roads}, base=dict(land=unary_union([*nb, land]).simplify(.004), names=[("Nicaragua", -84.6, 11.25), ("Panama", -82.5, 8.75), ("Pacific Ocean", -85.2, 8.9), ("Caribbean Sea", -82.9, 10.7)], cities=CITIES), fit=fit, minarea=1, thumb="p")
    edge = unary_union(nb).buffer(.02).intersection(land.boundary); D["base"]["lines"] = q.line_path(q.project(edge, P).simplify(.4)); have = {c[0] for c in CITIES}
    D["roads"] = {k: " ".join(str(r) for r in sorted(three) if str(r)[0] == k and len(three[r]) == 1) for k in name}  # only roads that stay in their province
    for k, v in via.items():
        D["layers"]["m"]["items"][k]["via"] = v
        for t in v:
            if t not in have: have.add(t); D["base"]["cities"].append([t, *(round(float(a), 1) for a in P(*AT[t])), 4])
    q.write_js(f"{LEARN}/data/{KEY}.js", "window.LEARN_DATA", D); print(D["fit"], {k: v["l"] for k, v in D["layers"]["p"]["items"].items()}, {k: len(v.split()) for k, v in D["roads"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
