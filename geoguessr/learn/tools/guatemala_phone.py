"""Landline numbers of Guatemala: data of learnable-phone-codes-guatemala.html (guatemala-phone): the first two and three digits

    python -X utf8 guatemala_phone.py SRC LEARN       needs shapely 2.1

SRC: adm1.geojson and ne_10m_admin_0_countries.geojson from Natural Earth (public domain)
2 and 6 = capital, 7 = all the rest, 3 to 5 = cell phones: numbering plan of SIT (https://sit.gob.gt/plan-nacional-de-numeracion.html) and "Telephone numbers in Guatemala" in the English Wikipedia.
The next digits are our own count: no list says them. REAL has landlines of public offices, hospitals and hotels, January 1, 2027: Contraloría (contraloria.gob.gt), IGSS (lists of 2013 and 2026), MAGA, IDPP, PGN, PNC, CONRED, hospitals and hotels. check() counts them.
Companies get new blocks wherever there is room, so a few numbers do not fit. The page says so."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
import shapely
from shapely import make_valid
from shapely.geometry import box
from shapely.ops import unary_union

KEY = "guatemala-phone"; P = q.Proj(-92.25, 17.82, 128)
#      digits | name | biggest town | departments, as in Natural Earth
AREA = """2|Guatemala City|Guatemala City,-90.513,14.641|Guatemala
775|Quiché|Santa Cruz del Quiché,-91.149,15.03|Quiché
776|The western highlands|Quetzaltenango,-91.523,14.845|Quezaltenango, San Marcos, Huehuetenango, Totonicapán, Sololá
777|Retalhuleu|Retalhuleu,-91.678,14.536|Retalhuleu
783|Antigua and Chimaltenango|Chimaltenango,-90.822,14.659|Sacatepéquez, Chimaltenango
784|Jutiapa|Jutiapa,-89.888,14.285|Jutiapa
787|Suchitepéquez|Mazatenango,-91.503,14.534|Suchitepéquez
788|Escuintla and Santa Rosa|Escuintla,-90.788,14.301|Escuintla, Santa Rosa
7922|Jalapa|Jalapa,-89.991,14.635|Jalapa
7926|Petén|Flores,-89.89,16.93|Petén
794|The east|Puerto Barrios,-88.598,15.727|Baja Verapaz, El Progreso, Zacapa, Chiquimula, Izabal
795|Alta Verapaz|Cobán,-90.375,15.47|Alta Verapaz"""
ZONE = {"2": ("Guatemala City", "2"), "77": ("The west", "776"), "78": ("The south", "788"), "79": ("The north and east", "794")}  # name, the area with the biggest town
REAL = """Alta Verapaz|79511476 79523458 79522302 79523506 79521321 79521074 79522506 79522499 77904141
Baja Verapaz|79400572 79400762 79593143
Chimaltenango|78392851 78393263
Chiquimula|79422377 79420128 79422091
El Progreso|79451232 79451142
Escuintla|78890280 78890272 78880437 78896694 78825101 79314151 79315400
Izabal|79482304 79486833 79486553 79485107 79487696 79488683 79488681 79305453
Jalapa|79224418 79225568
Jutiapa|78448801 78442203 78442201 78440519 78446568 78442095 78446233 79656756 79299900
Petén|79260458 79261365 79263310 79264735 79263294 77297900 78675203 78675173 77970502
Quiché|77551842 77656092 77551435 77551385 77558144 77558145 77558146 78232666
Sacatepéquez|78327375 78326467 78329090 78329191 78824591 78320961 78320962 78325780 78323675 78323676 78328090 78321020 78325585 78323422
Santa Rosa|78865227 78865376 78865451
Sololá|77624163 77624108 77220118 77626114
Suchitepéquez|78722456 78721387 78720531 78721239
Totonicapán|77661228
Zacapa|79412452 79410319 79416418 79416419 79416420 79416621 79411368 79411367 79332929
San Marcos|77604208 77629123 77608920 77604744 77606018 77766332 77770841 77770842 77770844 77779169 77770846
Huehuetenango|77642784 77361478 77691226 77627857 79474961
Quezaltenango|77630461 77674925 77368534 77675702 77635672 77635610
Retalhuleu|77712344 77713082 77713067"""
CITIES = [("Guatemala City", -90.513, 14.641, 995), ("Quetzaltenango", -91.523, 14.845, 181), ("Cobán", -90.375, 15.47, 212), ("Escuintla", -90.788, 14.301, 156), ("Jalapa", -89.991, 14.635, 160), ("Jutiapa", -89.888, 14.285, 146), ("Chiquimula", -89.546, 14.801, 112), ("Puerto Barrios", -88.598, 15.727, 101), ("Chimaltenango", -90.822, 14.659, 97), ("Retalhuleu", -91.678, 14.536, 91), ("Huehuetenango", -91.47, 15.321, 79), ("Santa Cruz del Quiché", -91.149, 15.03, 78), ("Mazatenango", -91.503, 14.534, 77), ("Salamá", -90.319, 15.102, 65), ("Zacapa", -89.527, 14.969, 60), ("San Marcos", -91.795, 14.964, 47), ("Antigua Guatemala", -90.733, 14.556, 46), ("Flores", -89.89, 16.93, 38)]


def check(dep):
    N = {n: l.split("|")[0] for l in REAL.split("\n") for n in l.split("|")[1].split()}; z = {n: d for n, d in N.items() if n[:2] != dep[d][:2]}; a = {n: d for n, d in N.items() if not n.startswith(dep[d])}
    print(f"two digits: {len(N) - len(z)} of {len(N)}, not {z}\nthree or four digits: {len(N) - len(a)} of {len(N)}, not {a}"); return N


if __name__ == "__main__":
    SRC, LEARN = sys.argv[1:3]; A = {f["properties"]["name"]: make_valid(q.shape(f["geometry"])) for f in q.rd(f"{SRC}/adm1.geojson")["features"] if f["properties"]["adm0_a3"] == "GTM" and f["properties"]["name"]}
    row = [l.split("|") for l in AREA.split("\n")]; city = {k: (c.split(",")[0], *map(float, c.split(",")[1:])) for k, n, c, d in row}; dep = {x: k for k, n, c, d in row for x in d.split(", ")}; assert set(dep) == set(A); check(dep)
    A = dict(zip(A, shapely.coverage_simplify(shapely.set_precision(list(A.values()), .0001), .012))); join = lambda keys: unary_union([A[d].buffer(.001) for d, k in dep.items() if k in keys]).buffer(-.001)
    area = [dict(key=k, n=n, g=k[:2], geom=join([k]), city=city[k]) for k, n, c, d in row]; zone = [dict(key=k, n=n, g=k, geom=join([a for a in city if a.startswith(k)]), city=city[big]) for k, (n, big) in ZONE.items()]; own = unary_union(list(A.values()))
    view = box(-100, 8, -80, 25); nb = [make_valid(q.shape(f["geometry"])).intersection(view) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] != "GTM"]
    D = q.write(KEY, LEARN, P, {"1": zone, "2": area}, base=dict(land=unary_union([g for g in nb if not g.is_empty]).difference(own.buffer(.006)).simplify(.006), names=[("Mexico", -91.9, 16.9), ("Belize", -88.65, 17.0), ("Honduras", -88.55, 15.0), ("El Salvador", -89.25, 13.95)], cities=CITIES), minarea=1)
    for l in "12": D["layers"][l]["items"]["2"]["l"] = [[222, 448, 12]]  # below the name of the capital
    D["codes"] = {k: "2 6" if k == "2" else k for k in city}; q.write_js(f"{LEARN}/data/{KEY}.js", "window.LEARN_DATA", D)
    print(D["fit"], {k: v["l"] for k, v in D["layers"]["2"]["items"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
