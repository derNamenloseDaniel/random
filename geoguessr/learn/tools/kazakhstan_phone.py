"""Data and index of "Learnable Phone Codes Kazakhstan" (kazakhstan-phone): 18 codes, 710 to 718 and 721 to 729.

    MAPSHAPER=.../mapshaper python -X utf8 kazakhstan_phone.py NE LEARN TOWNS

NE: ne_10m_admin_0_countries.geojson and ne_10m_admin_1_states_provinces.geojson from Natural Earth (public domain). TOWNS: the file to write for state_roads.py. Then state_roads.py, borders.py and places_hand.py.
Codes: Wikipedia "Telephone numbers in Kazakhstan", the same as in the list of libphonenumber (Google: resources/geocoding/en/7.txt), which has the code of about 230 towns and districts.
The codes follow the provinces as they were until 2022, and so do the borders here. In three of them there are two codes (710 and 721, 722 and 723, 727 and 728): there every point has the code of the nearest of the towns in SPLIT (code from libphonenumber, place from GeoNames, CC BY 4.0)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from digit_zones import zones
from natural_earth_towns import map_towns, towns_of
from shapely import make_valid
from shapely.geometry import Polygon, box
from shapely.ops import unary_union

KEY = "kazakhstan-phone"; P = q.Proj(46.4, 55.5, 22)
#       province in Natural Earth, name, part, biggest city
C = {"711": ("KZ.07", "West Kazakhstan", "w", ("Oral", 51.43, 51.25)), "712": ("KZ.06", "Atyrau", "w", ("Atyrau", 51.88, 47.10)), "713": ("KZ.04", "Aktobe", "w", ("Aktobe", 57.21, 50.28)), "729": ("KZ.09", "Mangystau", "w", ("Aktau", 51.17, 43.66)),
     "714": ("KZ.13", "Kostanay", "n", ("Kostanay", 63.62, 53.21)), "715": ("KZ.16", "North Kazakhstan", "n", ("Petropavl", 69.15, 54.87)), "716": ("KZ.03", "Akmola", "n", ("Kokshetau", 69.39, 53.28)), "717": ("KZ.05", "Astana", "n", ("Astana", 71.45, 51.18)), "718": ("KZ.11", "Pavlodar", "n", ("Pavlodar", 76.97, 52.28)),
     "710": ("KZ.12", "Zhezkazgan and Balkhash", "m", ("Zhezkazgan", 67.71, 47.79)), "721": ("KZ.12", "Karaganda", "m", ("Karaganda", 73.10, 49.80)), "722": ("KZ.15", "Semey", "m", ("Semey", 80.25, 50.42)), "723": ("KZ.15", "East Kazakhstan", "m", ("Oskemen", 82.61, 49.97)),
     "724": ("KZ.14", "Kyzylorda", "s", ("Kyzylorda", 65.51, 44.85)), "725": ("KZ.10", "Shymkent and Turkistan", "s", ("Shymkent", 69.60, 42.31)), "726": ("KZ.17", "Jambyl", "s", ("Taraz", 71.37, 42.90)), "727": ("KZ.01 KZ.02", "Almaty", "s", ("Almaty", 76.91, 43.25)), "728": ("KZ.01", "Jetisu", "s", ("Taldykorgan", 78.37, 45.02))}
SPLIT = {"KZ.12": """710 67.71 47.79, 710 71.64 48.69, 710 73.67 48.77, 710 70.80 48.01, 710 72.86 48.26, 710 67.01 48.66, 710 74.98 46.85, 710 73.70 46.03, 710 72.84 48.86, 710 67.54 47.90,
    721 73.10 49.80, 721 72.95 50.05, 721 72.83 49.80, 721 71.55 50.26, 721 75.47 49.41, 721 72.57 50.56, 721 73.72 50.06, 721 72.59 49.71, 721 72.87 49.64""",
         "KZ.15": """722 80.25 50.42, 722 81.63 47.09, 722 80.43 47.96, 722 82.02 46.78, 722 78.54 50.76, 722 79.26 48.95,
    723 82.61 49.97, 723 82.31 50.14, 723 81.91 50.63, 723 83.37 49.02, 723 84.25 49.74, 723 83.52 50.35, 723 83.30 49.68, 723 83.66 48.57, 723 84.87 47.47, 723 84.51 49.21, 723 81.05 49.59, 723 81.57 49.33, 723 82.40 48.75, 723 80.93 50.72, 723 81.33 50.54""",
         "KZ.01": """727 76.91 43.25, 727 77.02 43.42, 727 77.24 43.30, 727 77.06 43.87, 727 76.27 44.81, 727 77.45 43.36, 727 78.26 43.60, 727 79.23 43.01, 727 79.47 43.54, 727 80.17 42.73,
    728 78.37 45.02, 728 80.01 44.17, 728 79.50 45.40, 728 80.94 46.17, 728 77.98 45.25, 728 78.73 44.87, 728 78.49 44.91, 728 78.23 44.90, 728 79.92 45.41, 728 77.97 44.36, 728 78.94 46.23"""}
CITIES = [("Astana", 71.45, 51.18, 1544), ("Almaty", 76.91, 43.25, 1977), ("Shymkent", 69.60, 42.31, 1200), ("Aktobe", 57.21, 50.28, 501), ("Karaganda", 73.10, 49.80, 498), ("Taraz", 71.37, 42.90, 358), ("Kyzylorda", 65.51, 44.85, 355), ("Oral", 51.43, 51.25, 330), ("Pavlodar", 76.97, 52.28, 329), ("Oskemen", 82.61, 49.97, 319), ("Atyrau", 51.88, 47.10, 291), ("Kostanay", 63.62, 53.21, 210), ("Petropavl", 69.15, 54.87, 201), ("Aktau", 51.17, 43.66, 147)]
# the towns of the road map: name, lon, lat, thousand people (GeoNames)
MAP_TOWNS = """
    Almaty 76.91 43.25 1977; Astana 71.45 51.18 1544; Shymkent 69.60 42.31 1200; Aktobe 57.21 50.28 501; Karaganda 73.10 49.80 498; Taraz 71.37 42.90 358; Kyzylorda 65.51 44.85 355; Oral 51.43 51.25 330; Pavlodar 76.97 52.28 329; Oskemen 82.61 49.97 319;
    Semey 80.25 50.42 293; Atyrau 51.88 47.10 291; Turkistan 68.26 43.29 227; Kostanay 63.62 53.21 210; Petropavl 69.15 54.87 201; Temirtau 72.95 50.05 171; Kokshetau 69.39 53.28 151; Aktau 51.17 43.66 147; Rudny 63.11 52.97 124; Ekibastuz 75.32 51.72 121;
    Taldykorgan 78.37 45.02 117; Zhezkazgan 67.71 47.79 104; Zhanaozen 52.86 43.34 104; Balkhash 74.98 46.85 81; Baikonur 63.32 45.62 70; Satpayev 67.54 47.90 70; Kentau 68.50 43.52 57; Ridder 83.52 50.35 53; Kulsary 54.02 46.95 51; Shchuchinsk 70.19 52.94 47;
    Stepnogorsk 71.88 52.35 47; Altay 84.25 49.74 45; Zhitikara 61.20 52.19 43; Konayev 77.06 43.87 42; Arkalyk 66.90 50.25 42; Shu 73.76 43.61 40; Karatau 70.46 43.18 38; Aksay 53.00 51.17 35; Atbasar 68.36 51.81 35; Zharkent 80.01 44.17 34;
    Ayagoz 80.43 47.96 33; Aral 61.66 46.80 33; Shelek 78.26 43.60 29; Kandyagash 57.42 49.47 28; Shalkar 59.62 47.83 27; Khromtau 58.44 50.25 24; Ushtobe 77.98 45.25 20; Shemonaikha 81.91 50.63 20; Kazaly 62.15 45.85 36; Shardara 67.97 41.26 25;
    Beyneu 55.20 45.32 14; Karazhal 70.80 48.01 14; Zaysan 84.87 47.47 15; Usharal 80.94 46.17 15; Karkaraly 75.47 49.41 9; Ulytau 67.01 48.66 2; Sarkand 79.92 45.41 14
"""

if __name__ == "__main__":
    SRC, LEARN, TXT = sys.argv[1:4]; map_towns(TXT, "KZ", towns_of(MAP_TOWNS)); view = box(38, 34, 96, 62)
    A = {f["properties"]["gn_a1_code"]: make_valid(q.shape(f["geometry"])) for f in q.rd(f"{SRC}/ne_10m_admin_1_states_provinces.geojson")["features"] if f["properties"]["adm0_a3"] == "KAZ"}
    own = lambda g: q.MultiPolygon([p for p in q._polys(g.simplify(.02).buffer(0)) if p.area > .004])
    G = {}
    for a, t in SPLIT.items():
        pts = [(k, float(x), float(y)) for k, x, y in (r.split() for r in t.split(","))]; Z, hit = zones(pts, unary_union([A[a], A["KZ.02"]]) if a == "KZ.01" else A[a], step=8, near=2, smooth=2); G |= Z; print(a, {k: float(h) for k, h in hit.items()})
    G |= {k: A[v[0]] for k, v in C.items() if k not in G}; G["724"] = q.MultiPolygon([Polygon(p.exterior) for p in q._polys(G["724"])]);  # with Baikonur
    G["716"] = G["716"].difference(G["717"]); G = {k: own(G[k]) if k != "717" else G[k].simplify(.005) for k in C}
    items = [dict(key=k, n=n, g=g, geom=G[k], city=city) for k, (_, n, g, city) in C.items()]
    F = q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"]; nb = unary_union([make_valid(q.shape(f["geometry"])).intersection(view) for f in F if f["properties"]["ADM0_A3"] not in ("KAZ", "KAB")]).simplify(.03)
    D = q.write(KEY, LEARN, P, {"1": items}, base=dict(land=nb, names=[("Russia", 62.0, 54.9), ("China", 84.5, 44.6), ("Uzbekistan", 58.9, 42.2), ("Kyrgyzstan", 76.0, 41.3), ("Turkmenistan", 57.5, 39.6)], cities=CITIES), minarea=.5)
    print(D["fit"], {k: (v["b"], v["l"]) for k, v in D["layers"]["1"]["items"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
