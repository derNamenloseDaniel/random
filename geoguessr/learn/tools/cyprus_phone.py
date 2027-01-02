"""Data and index of "Learnable Phone Codes Cyprus" (cyprus-phone): 22 to 26.

    MAPSHAPER=.../mapshaper python -X utf8 cyprus_phone.py NE LEARN TOWNS

NE: ne_10m_admin_0_countries.geojson and ne_10m_admin_1_states_provinces.geojson from Natural Earth (public domain). TOWNS: the file to write for state_roads.py. Then state_roads.py, borders.py and places_hand.py.
Codes: Wikipedia "Telephone numbers in Cyprus" and the page of the UNHCR for Cyprus. The north and the buffer zone are gray: the north has the Turkish code 0392 and no Street View. The British bases have the numbers of the towns beside them (Akrotiri 25, Dhekelia 24), from the phone lists of the bases.
Towns: GeoNames (CC BY 4.0)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from natural_earth_towns import map_towns, towns_of
from shapely import make_valid
from shapely.geometry import box
from shapely.ops import unary_union

KEY = "cyprus-phone"; P = q.Proj(32.2, 35.75, 300)
C = {"22": ("Nicosia", "Nicosia"), "23": ("Paralimni and Ayia Napa", "Ayia Napa"), "24": ("Larnaca", "Larnaca"), "25": ("Limassol", "Limassol"), "26": ("Paphos", "Paphos")}; BASE = {"Akrotiri Sovereign Base Area": "25", "Dhekelia Sovereign Base Area": "24"}
CITIES = [("Nicosia", 33.36, 35.16, 200), ("Limassol", 33.04, 34.68, 154), ("Larnaca", 33.63, 34.92, 72), ("Paphos", 32.42, 34.78, 36), ("Paralimni", 33.98, 35.04, 12), ("Ayia Napa", 34.00, 34.98, 5), ("Polis", 32.43, 35.03, 4)]
# the towns of the road map: name, lon, lat, thousand people (GeoNames)
MAP_TOWNS = """
    Nicosia 33.36 35.16 200; Limassol 33.04 34.68 154; Larnaca 33.63 34.92 72; Paphos 32.42 34.78 36; Paralimni 33.98 35.04 12; Ayia Napa 34.00 34.98 5; Polis 32.43 35.03 4; Dali 33.42 35.02 12; Troodos 32.88 34.92 1; Peristerona 33.08 35.13 2; Athienou 33.54 35.06 5; Lefkara 33.31 34.87 1; Pissouri 32.70 34.67 1
"""

if __name__ == "__main__":
    SRC, LEARN, TXT = sys.argv[1:4]; map_towns(TXT, "CY", towns_of(MAP_TOWNS)); view = box(29, 32, 37, 38); xy = {n: (n, x, y) for n, x, y, _ in CITIES}
    A = {f["properties"]["name"]: make_valid(q.shape(f["geometry"])) for f in q.rd(f"{SRC}/ne_10m_admin_1_states_provinces.geojson")["features"] if f["properties"]["adm0_a3"] == "CYP"}; A["Ayia Napa"] = A.pop("Famagusta"); W = {f["properties"]["ADMIN"]: make_valid(q.shape(f["geometry"])) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"]}
    G = {k: unary_union([A[c].buffer(.002), *[W[b].buffer(.002) for b, d in BASE.items() if d == k]]).buffer(-.002) for k, (n, c) in C.items()}
    items = [dict(key=k, n=n, a=k, g=k[1], geom=G[k].simplify(.003), city=xy[c]) for k, (n, c) in C.items()]; nb = unary_union([g.intersection(view) for n, g in W.items() if n not in ("Cyprus", *BASE) and g.intersects(view)]).difference(unary_union(list(G.values())).buffer(.004)).simplify(.003)
    D = q.write(KEY, LEARN, P, {"1": items}, base=dict(land=nb, names=[("0392", 33.45, 35.29)], cities=CITIES), minarea=1)
    print(D["fit"], {k: (v["b"], v["l"]) for k, v in D["layers"]["1"]["items"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
