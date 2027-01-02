"""Data and index of "Learnable Phone Codes Oman" (oman-phone): 23, 24, 25 and 26.

    MAPSHAPER=.../mapshaper python -X utf8 oman_phone.py NE LEARN TOWNS

NE: ne_10m_admin_0_countries.geojson and ne_10m_admin_1_states_provinces.geojson from Natural Earth (public domain). TOWNS: the file to write for state_roads.py. Then state_roads.py, borders.py and places_hand.py.
Codes: Wikipedia "Telephone numbers in Oman" and the list of libphonenumber (Google: resources/geocoding/en/968.txt). Both do not name Al Buraymi: its hospital and its hotels have numbers with 25, and a list of area codes (justcall.io) says the same.
Towns: GeoNames (CC BY 4.0)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from natural_earth_towns import map_towns, towns_of
from shapely import make_valid
from shapely.geometry import box
from shapely.ops import unary_union

KEY = "oman-phone"; P = q.Proj(51.8, 26.5, 62)
C = {"23": ("The south", "Dhofar,Al Wusta", "Salalah"), "24": ("Muscat", "Muscat", "Muscat"), "25": ("The interior and the east", "Al Buraymi,Al Dhahira,Ad Dakhliyah,Ash Sharqiyah South,Ash Sharqiyah North", "Nizwa"), "26": ("The north coast and Musandam", "Al Batnah North,Al Batnah South,Musandam", "Sohar")}
CITIES = [("Muscat", 58.41, 23.60, 797), ("Salalah", 54.09, 17.02, 163), ("Ibri", 56.52, 23.23, 163), ("Sohar", 56.71, 24.35, 108), ("Nizwa", 57.53, 22.93, 72), ("Sur", 59.53, 22.57, 71), ("Khasab", 56.25, 26.18, 18), ("Al Buraimi", 55.79, 24.25, 74)]
# the towns of the road map: name, lon, lat, thousand people (GeoNames)
MAP_TOWNS = """
    Muscat 58.41 23.60 797; Ibri 56.52 23.23 163; Salalah 54.09 17.02 163; Rustaq 57.42 23.39 120; Sohar 56.71 24.35 108; Al Suwaiq 57.44 23.85 107; Barka 57.89 23.68 82; Al Buraimi 55.79 24.25 74; Nizwa 57.53 22.93 72; Sur 59.53 22.57 71; Bahla 57.30 22.98 54; Shinas 56.47 24.74 48;
    Ibra 58.53 22.69 25; Khasab 56.25 26.18 18; Adam 57.53 22.38 17; Thumrait 54.03 17.67 11; Haima 56.28 19.96 5; Duqm 57.70 19.66 5
"""

if __name__ == "__main__":
    SRC, LEARN, TXT = sys.argv[1:4]; map_towns(TXT, "OM", towns_of(MAP_TOWNS)); view = box(46, 12, 66, 31); xy = {n: (n, x, y) for n, x, y, _ in CITIES}
    A = {f["properties"]["name"]: make_valid(q.shape(f["geometry"])) for f in q.rd(f"{SRC}/ne_10m_admin_1_states_provinces.geojson")["features"] if f["properties"]["adm0_a3"] == "OMN"}
    items = [dict(key=k, n=n, a=k, g=k[1], geom=unary_union([A[x].buffer(.003) for x in a.split(",")]).buffer(-.003).simplify(.01), city=xy[c]) for k, (n, a, c) in C.items()]
    F = q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"]; nb = unary_union([make_valid(q.shape(f["geometry"])).intersection(view) for f in F if f["properties"]["ADM0_A3"] != "OMN"]).simplify(.015)
    D = q.write(KEY, LEARN, P, {"1": items}, base=dict(land=nb, names=[("Saudi Arabia", 52.6, 21.0), ("UAE", 54.1, 23.6), ("Iran", 57.9, 26.9), ("Yemen", 51.4, 17.2)], cities=CITIES), minarea=1)
    print(D["fit"], {k: (v["b"], v["l"]) for k, v in D["layers"]["1"]["items"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
