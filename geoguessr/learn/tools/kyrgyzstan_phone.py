"""Data and index of "Learnable Phone Codes Kyrgyzstan" (kyrgyzstan-phone): 7 codes, one for each province.

    MAPSHAPER=.../mapshaper python -X utf8 kyrgyzstan_phone.py NE LEARN TOWNS

NE: ne_10m_admin_0_countries.geojson and ne_10m_admin_1_states_provinces.geojson from Natural Earth (public domain). TOWNS: the file to write for state_roads.py. Then state_roads.py, borders.py and places_hand.py.
Codes: Wikipedia "Telephone numbers in Kyrgyzstan", the same as in the list of libphonenumber (Google: resources/geocoding/en/996.txt), town by town. libphonenumber writes "Naryn region" behind the towns of Batken, the towns themselves are right.
Towns: GeoNames (CC BY 4.0)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from natural_earth_towns import map_towns, towns_of
from shapely import make_valid
from shapely.geometry import box
from shapely.ops import unary_union

KEY = "kyrgyzstan-phone"; P = q.Proj(69.0, 43.5, 80)
#      provinces in Natural Earth, name, part, main town
C = {"31": ("KG.01 KG.02", "Bishkek and Chüy", "n", ("Bishkek", 74.59, 42.87)), "34": ("KG.06", "Talas", "n", ("Talas", 72.24, 42.52)), "35": ("KG.04", "Naryn", "n", ("Naryn", 76.00, 41.43)), "39": ("KG.07", "Issyk-Kul", "n", ("Karakol", 78.39, 42.49)),
     "32": ("KG.08", "Osh", "s", ("Osh", 72.80, 40.53)), "36": ("KG.09", "Batken", "s", ("Batken", 70.82, 40.06)), "37": ("KG.03", "Jalal-Abad", "s", ("Jalal-Abad", 72.99, 40.94))}
CITIES = [("Bishkek", 74.59, 42.87, 900), ("Osh", 72.80, 40.53, 322), ("Jalal-Abad", 72.99, 40.94, 123), ("Karakol", 78.39, 42.49, 84), ("Naryn", 76.00, 41.43, 41), ("Talas", 72.24, 42.52, 40), ("Batken", 70.82, 40.06, 28)]
# the towns of the road map: name, lon, lat, thousand people (GeoNames)
MAP_TOWNS = """
    Bishkek 74.59 42.87 900; Osh 72.80 40.53 322; Jalal-Abad 72.99 40.94 123; Karakol 78.39 42.49 84; Tokmok 75.30 42.84 71; Uzgen 73.30 40.77 49; Kara-Balta 73.85 42.81 48; Balykchy 76.19 42.46 43; Naryn 76.00 41.43 41; Bazar-Korgon 72.75 41.04 41;
    Talas 72.24 42.52 40; Razzakov 69.53 39.84 34; Kyzyl-Kiya 72.13 40.26 32; Batken 70.82 40.06 28; Kara-Kul 72.67 41.63 27; Tash-Kumyr 72.22 41.35 24; Toktogul 72.94 41.87 21; Nookat 72.62 40.27 18; Ala-Buka 71.49 41.41 15; Kyzyl-Suu 78.01 42.34 15;
    Sulukta 69.57 39.94 15; At-Bashy 75.80 41.17 15; Bokonbayevo 76.99 42.12 14; Cholpon-Ata 77.08 42.65 14; Kerben 71.76 41.49 14; Gulcha 73.44 40.31 14; Kyzyl-Adyr 71.59 42.62 14; Aydarken 71.34 39.94 12; Tyup 78.36 42.73 12; Kazarman 74.03 41.40 11; Baetov 74.96 41.27 11
"""

if __name__ == "__main__":
    SRC, LEARN, TXT = sys.argv[1:4]; map_towns(TXT, "KG", towns_of(MAP_TOWNS)); view = box(64, 35, 86, 48)
    A = {f["properties"]["gn_a1_code"]: make_valid(q.shape(f["geometry"])) for f in q.rd(f"{SRC}/ne_10m_admin_1_states_provinces.geojson")["features"] if f["properties"]["adm0_a3"] == "KGZ"}
    items = [dict(key=k, n=n, a="0" + k, g=g, geom=unary_union([A[x].buffer(.002) for x in a.split()]).buffer(-.002).simplify(.006), city=city) for k, (a, n, g, city) in C.items()]
    F = q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"]; nb = unary_union([make_valid(q.shape(f["geometry"])).intersection(view) for f in F if f["properties"]["ADM0_A3"] != "KGZ"]).simplify(.01)
    D = q.write(KEY, LEARN, P, {"1": items}, base=dict(land=nb, names=[("Kazakhstan", 76.5, 43.55), ("China", 78.5, 40.6), ("Uzbekistan", 70.65, 40.9), ("Tajikistan", 71.6, 39.1)], cities=CITIES), minarea=.5)
    D["layers"]["1"]["items"]["31"]["l"] = [[388, 97, 36]]; q.write_js(f"{LEARN}/data/{KEY}.js", "window.LEARN_DATA", D)  # beside the dot of Bishkek, not on it
    print(D["fit"], {k: (v["b"], v["l"]) for k, v in D["layers"]["1"]["items"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
