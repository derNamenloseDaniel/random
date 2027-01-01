"""Data and index of "Learnable Phone Codes Jordan" (jordan-phone): 02, 03, 05 and 06.

    MAPSHAPER=.../mapshaper python -X utf8 jordan_phone.py NE LEARN TOWNS

NE: ne_10m_admin_0_countries.geojson and ne_10m_admin_1_states_provinces.geojson from Natural Earth (public domain). TOWNS: the file to write for state_roads.py. Then state_roads.py, borders.py and places_hand.py.
Codes: Wikipedia "Telephone numbers in Jordan" and the list of libphonenumber (Google: resources/geocoding/en/962.txt). Wikipedia names only Zarqa for 05; that Madaba and Balqa have it too is in libphonenumber and in the list of the ITU (T020200006E).
Towns: GeoNames (CC BY 4.0)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from natural_earth_towns import map_towns, towns_of
from shapely import make_valid
from shapely.geometry import box
from shapely.ops import unary_union

KEY = "jordan-phone"; P = q.Proj(34.9, 33.4, 150)
C = {"2": ("The north and the east", "Irbid Jarash Ajlun Mafraq", ("Irbid", 35.85, 32.56)), "3": ("The south", "Karak Tafilah Ma`an Aqaba", ("Aqaba", 35.01, 29.53)), "5": ("Zarqa, Salt, Madaba", "Zarqa Balqa Madaba", ("Zarqa", 36.09, 32.07)), "6": ("Amman", "Amman", ("Amman", 35.95, 31.96))}
CITIES = [("Amman", 35.95, 31.96, 1276), ("Zarqa", 36.09, 32.07, 793), ("Irbid", 35.85, 32.56, 569), ("Aqaba", 35.01, 29.53, 95), ("Salt", 35.73, 32.04, 108), ("Madaba", 35.79, 31.72, 82), ("Mafraq", 36.21, 32.34, 57), ("Ma'an", 35.73, 30.20, 50), ("Karak", 35.70, 31.18, 23), ("Petra", 35.48, 30.32, 14)]
# the towns of the road map: name, lon, lat, thousand people (GeoNames)
MAP_TOWNS = """
    Amman 35.95 31.96 1276; Zarqa 36.09 32.07 793; Irbid 35.85 32.56 569; Ar Ramtha 36.01 32.56 156; Ajloun 35.75 32.33 126; Salt 35.73 32.04 108; Aqaba 35.01 29.53 95; Madaba 35.79 31.72 82; Mafraq 36.21 32.34 57; Ma'an 35.73 30.20 50; Jerash 35.90 32.28 27;
    Tafilah 35.60 30.84 25; Karak 35.70 31.18 23; Azraq 36.83 31.88 15; Wadi Musa 35.48 30.32 14; Ruwaished 38.20 32.50 10; Safi 35.47 31.04 15
"""

if __name__ == "__main__":
    SRC, LEARN, TXT = sys.argv[1:4]; map_towns(TXT, "JO", towns_of(MAP_TOWNS)); view = box(30, 26, 44, 37)
    A = {f["properties"]["name"]: make_valid(q.shape(f["geometry"])) for f in q.rd(f"{SRC}/ne_10m_admin_1_states_provinces.geojson")["features"] if f["properties"]["adm0_a3"] == "JOR"}
    items = [dict(key=k, n=n, a="0" + k, g=k, geom=unary_union([A[x].buffer(.003) for x in a.split()]).buffer(-.003).simplify(.004), city=city) for k, (n, a, city) in C.items()]
    F = q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"]; nb = unary_union([make_valid(q.shape(f["geometry"])).intersection(view) for f in F if f["properties"]["ADM0_A3"] != "JOR"]).simplify(.006)
    D = q.write(KEY, LEARN, P, {"1": items}, base=dict(land=nb, names=[("Syria", 37.2, 32.95), ("Iraq", 39.3, 32.8), ("Saudi Arabia", 38.0, 29.6), ("Egypt", 34.2, 29.9)], cities=CITIES), minarea=.5)
    print(D["fit"], {k: (v["b"], v["l"]) for k, v in D["layers"]["1"]["items"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
