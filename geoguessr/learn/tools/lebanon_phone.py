"""Data and index of "Learnable Phone Codes Lebanon" (lebanon-phone): 01 and 04 to 09.

    MAPSHAPER=.../mapshaper python -X utf8 lebanon_phone.py NE LEARN TOWNS

NE: ne_10m_admin_0_countries.geojson and ne_10m_admin_1_states_provinces.geojson from Natural Earth (public domain). TOWNS: the file to write for state_roads.py. Then state_roads.py, borders.py and places_hand.py.
Codes: Wikipedia "Telephone numbers in Lebanon" and the list of libphonenumber (Google: resources/geocoding/en/961.txt), which has the same areas under 21, 24 ... 29, the form of the new fiber lines.
Governorates from Natural Earth. Mount Lebanon has three codes by district (04 Metn, 05 Baabda, Aley and Chouf, 09 Keserwan and Byblos): every place there has the code of the nearest town of MOUNT, so these borders are not exact. Towns: GeoNames (CC BY 4.0)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from digit_zones import zones
from natural_earth_towns import map_towns, towns_of
from shapely import make_valid
from shapely.geometry import box
from shapely.ops import unary_union

KEY = "lebanon-phone"; P = q.Proj(35.05, 34.75, 400)
MOUNT = """4 Jdeideh 35.57 33.89, 4 Antelias 35.59 33.915, 4 Beit Mery 35.60 33.865, 4 Broummana 35.64 33.88, 4 Bikfaya 35.68 33.92, 4 Dhour el Choueir 35.71 33.905, 4 Mtein 35.75 33.895, 4 Baskinta 35.80 33.935, 4 Dbayeh 35.59 33.94,
    5 Baabda 35.54 33.83, 5 Hammana 35.73 33.825, 5 Ras el Metn 35.68 33.845, 5 Falougha 35.755 33.835, 5 Aley 35.60 33.81, 5 Bhamdoun 35.65 33.80, 5 Choueifat 35.51 33.81, 5 Beit ed-Dine 35.58 33.69, 5 Damour 35.46 33.73, 5 Chhim 35.49 33.62, 5 Barouk 35.69 33.71, 5 Joun 35.45 33.58, 5 Mukhtara 35.61 33.65,
    9 Zouk Mikael 35.61 33.97, 9 Jounieh 35.62 33.98, 9 Ajaltoun 35.68 33.97, 9 Faraya 35.82 34.01, 9 Kfardebian 35.77 33.985, 9 Hrajel 35.79 34.02, 9 Byblos 35.65 34.12, 9 Qartaba 35.85 34.10, 9 Amchit 35.64 34.15, 9 Aqoura 35.90 34.12, 9 Ghazir 35.67 34.02"""
C = {"1": ("Beirut", "Beirut", "Beirut"), "4": ("Metn", "", "Broummana"), "5": ("Baabda, Aley, Chouf", "", "Aley"), "6": ("The north", "North Lebanon", "Tripoli"), "7": ("The south", "South Lebanon,An Nabatiyah", "Sidon"), "8": ("The Bekaa", "Beqaa", "Zahle"), "9": ("Keserwan and Byblos", "", "Jounieh")}
CITIES = [("Beirut", 35.50, 33.89, 1916), ("Tripoli", 35.84, 34.43, 229), ("Sidon", 35.37, 33.56, 164), ("Tyre", 35.20, 33.27, 135), ("Aley", 35.60, 33.81, 130), ("Nabatieh", 35.48, 33.38, 120), ("Jounieh", 35.62, 33.98, 96), ("Zahle", 35.90, 33.85, 78), ("Baalbek", 36.22, 34.01, 31), ("Byblos", 35.65, 34.12, 21), ("Broummana", 35.64, 33.88, 15)]
# the towns of the road map: name, lon, lat, thousand people (GeoNames)
MAP_TOWNS = """
    Beirut 35.50 33.89 1916; Tripoli 35.84 34.43 229; Sidon 35.37 33.56 164; Tyre 35.20 33.27 135; Aley 35.60 33.81 130; Nabatieh 35.48 33.38 120; Jounieh 35.62 33.98 96; Zahle 35.90 33.85 78; Arsal 36.42 34.18 50; Baalbek 36.22 34.01 31; Naqoura 35.14 33.12 25;
    Hermel 36.38 34.39 22; Byblos 35.65 34.12 21; Bsharri 36.01 34.25 20; Batroun 35.66 34.26 11; Halba 36.08 34.54 4; Anjar 35.93 33.73 2; Jezzine 35.58 33.54 5; Bint Jbeil 35.43 33.12 5; Rashaya 35.84 33.50 5; Hasbaya 35.69 33.40 5
"""

if __name__ == "__main__":
    SRC, LEARN, TXT = sys.argv[1:4]; map_towns(TXT, "LB", towns_of(MAP_TOWNS)); view = box(32, 31, 40, 37); T = [(t[0], float(t[-2]), float(t[-1])) for t in (r.split() for r in MOUNT.split(","))]; xy = {n: (n, x, y) for n, x, y, _ in CITIES}
    A = {f["properties"]["name"]: make_valid(q.shape(f["geometry"])) for f in q.rd(f"{SRC}/ne_10m_admin_1_states_provinces.geojson")["features"] if f["properties"]["adm0_a3"] == "LBN"}
    Z, hit = zones(T, A["Mount Lebanon"].buffer(.004), step=.5, near=2, smooth=2, crumb=.05); print({k: float(h) for k, h in hit.items()}); own = unary_union([g for n, g in A.items() if n != "Mount Lebanon"])
    G = {k: unary_union([A[x].buffer(.002) for x in a.split(",")]).buffer(-.002) if a else Z[k].difference(own) for k, (n, a, c) in C.items()}
    items = [dict(key=k, n=n, a="0" + k, g=k, geom=G[k].simplify(.0015), city=xy[c]) for k, (n, a, c) in C.items()]
    F = q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"]; nb = unary_union([make_valid(q.shape(f["geometry"])).intersection(view) for f in F if f["properties"]["ADM0_A3"] != "LBN"]).simplify(.003)
    D = q.write(KEY, LEARN, P, {"1": items}, base=dict(land=nb, names=[("Syria", 36.45, 33.72), ("Israel", 35.33, 32.97)], cities=CITIES), minarea=1.5)
    print(D["fit"], {k: (v["b"], v["l"]) for k, v in D["layers"]["1"]["items"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
