"""Data and index of "Learnable Phone Codes Georgia" (georgia-phone): the first two digits of the area codes, ten areas.

    MAPSHAPER=.../mapshaper python -X utf8 georgia_phone.py NE LEARN TOWNS

NE: ne_10m_admin_0_countries.geojson and ne_10m_admin_1_states_provinces.geojson from Natural Earth (public domain). TOWNS: the file to write for state_roads.py. Then state_roads.py, borders.py and places_hand.py.
TOWN: every area code with its town from Wikipedia "Telephone numbers in Georgia (country)", all the same in the list of libphonenumber (Google: resources/geocoding/en/995.txt), coordinates from Wikidata (CC0). Without 374 (Tighvi, no coordinates).
Every place has the code of the nearest of these towns, so the borders are not exact. Abkhazia (442 to 448) is left out."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from digit_zones import zones
from natural_earth_towns import map_towns, towns_of
from shapely import make_valid
from shapely.geometry import box
from shapely.ops import unary_union

KEY = "georgia-phone"; P = q.Proj(41.4, 43.3, 130)
TOWN = """32 Tbilisi 44.792 41.722, 341 Rustavi 45.012 41.544, 342 Akhalgori 44.483 42.124, 344 Tskhinvali 43.970 42.226, 345 Stepantsminda 44.642 42.658, 346 Dusheti 44.696 42.085, 347 Java 43.923 42.391, 348 Tianeti 44.968 42.110, 349 Akhmeta 45.211 42.034,
    350 Telavi 45.473 41.920, 351 Sagarejo 45.326 41.737, 352 Kvareli 45.818 41.951, 353 Gurjaani 45.794 41.744, 354 Lagodekhi 46.272 41.824, 355 Signagi 45.922 41.619, 356 Dedoplistsqaro 46.111 41.464, 357 Marneuli 44.798 41.487, 358 Bolnisi 44.542 41.449, 359 Tetritsqaro 44.461 41.543,
    360 Dmanisi 44.204 41.332, 361 Ninotsminda 43.590 41.267, 362 Akhalkalaki 43.486 41.406, 363 Tsalka 44.091 41.600, 364 Aspindza 43.251 41.574, 365 Akhaltsikhe 42.986 41.639, 366 Adigeni 42.706 41.675, 367 Borjomi 43.383 41.842, 368 Khashuri 43.599 41.998, 369 Kareli 43.893 42.021,
    370 Gori 44.112 41.982, 371 Kaspi 44.419 41.924, 372 Gardabani 45.089 41.461, 373 Mtskheta 44.719 41.843,
    410 Mestia 42.724 43.044, 411 Samtredia 42.342 42.163, 412 Abasha 42.203 42.204, 413 Senaki 42.068 42.269, 414 Khobi 41.900 42.317, 415 Zugdidi 41.873 42.508, 416 Tsalenjikha 42.068 42.609, 417 Chkhorotsqu 42.129 42.522, 418 Martvili 42.379 42.415, 419 Chokhatauri 42.239 42.019,
    422 Batumi 41.642 41.646, 423 Khulo 42.314 41.644, 424 Shuakhevi 42.187 41.627, 425 Keda 41.943 41.598, 426 Kobuleti 41.775 41.811, 427 Khelvachauri 41.669 41.586,
    431 Kutaisi 42.706 42.272, 432 Vani 42.512 42.084, 433 Kharagauli 43.203 42.014, 434 Baghdati 42.825 42.068, 435 Sachkhere 43.405 42.340, 436 Tsqaltubo 42.601 42.326, 437 Lentekhi 42.724 42.789, 439 Ambrolauri 43.150 42.519,
    472 Tsageri 42.770 42.647, 473 Oni 43.442 42.584, 479 Chiatura 43.284 42.289, 491 Terjola 42.977 42.183, 492 Zestaponi 43.042 42.108, 493 Poti 41.667 42.150, 494 Lanchkhuti 42.036 42.087, 495 Khoni 42.423 42.326, 496 Ozurgeti 42.005 41.923, 497 Tkibuli 42.998 42.350"""
C = {"32": ("Tbilisi", "e", "Tbilisi"), "34": ("Rustavi and the Caucasus", "e", "Rustavi"), "35": ("Telavi and Marneuli", "e", "Telavi"), "36": ("Akhaltsikhe and Borjomi", "e", "Akhaltsikhe"), "37": ("Gori and Mtskheta", "e", "Gori"),
     "41": ("Zugdidi and Mestia", "w", "Zugdidi"), "42": ("Batumi", "w", "Batumi"), "43": ("Kutaisi", "w", "Kutaisi"), "47": ("Chiatura and Oni", "w", "Chiatura"), "49": ("Poti, Ozurgeti, Zestaponi", "w", "Poti")}
CITIES = [("Tbilisi", 44.79, 41.72, 1049), ("Batumi", 41.64, 41.65, 187), ("Kutaisi", 42.71, 42.27, 135), ("Rustavi", 45.01, 41.54, 128), ("Gori", 44.11, 41.98, 42), ("Poti", 41.67, 42.15, 41), ("Zugdidi", 41.87, 42.51, 40), ("Telavi", 45.47, 41.92, 20), ("Akhaltsikhe", 42.99, 41.64, 17), ("Chiatura", 43.28, 42.29, 12)]
# the towns of the road map: name, lon, lat, thousand people (GeoNames)
MAP_TOWNS = """
    Tbilisi 44.83 41.69 1049; Batumi 41.63 41.64 187; Kutaisi 42.69 42.27 135; Rustavi 44.98 41.56 128; Gori 44.11 41.99 42; Poti 41.67 42.14 41; Zugdidi 41.87 42.51 40; Marneuli 44.80 41.49 26; Khashuri 43.60 42.00 24; Samtredia 42.34 42.15 21; Zestaponi 43.03 42.11 20;
    Telavi 45.47 41.92 20; Kobuleti 41.78 41.83 18; Akhaltsikhe 42.99 41.64 17; Senaki 42.06 42.27 15; Ozurgeti 42.01 41.92 14; Kaspi 44.42 41.93 12; Chiatura 43.30 42.30 12; Borjomi 43.40 41.85 11; Kvareli 45.82 41.95 10; Sagarejo 45.33 41.74 10; Bolnisi 44.54 41.45 8;
    Akhalkalaki 43.49 41.41 7; Mtskheta 44.72 41.85 7; Dusheti 44.70 42.09 7; Mestia 42.72 43.04 2; Stepantsminda 44.64 42.66 1; Oni 43.44 42.58 2; Lagodekhi 46.27 41.82 6; Ambrolauri 43.15 42.52 2
"""

if __name__ == "__main__":
    SRC, LEARN, TXT = sys.argv[1:4]; map_towns(TXT, "GE", towns_of(MAP_TOWNS)); view = box(35, 36, 52, 48); T = [(t[0][:2], float(t[-2]), float(t[-1])) for t in (r.split() for r in TOWN.split(","))]
    A = {f["properties"]["name"]: make_valid(q.shape(f["geometry"])) for f in q.rd(f"{SRC}/ne_10m_admin_1_states_provinces.geojson")["features"] if f["properties"]["adm0_a3"] == "GEO"}; abkh = A.pop("Abkhazia")
    land = unary_union([g.buffer(.003) for g in A.values()]).buffer(-.003).difference(abkh); land = max(q._polys(land), key=lambda p: p.area)
    Z, hit = zones(T, land, step=1.5, near=2, smooth=3, crumb=.03); print({k: float(h) for k, h in hit.items()}); xy = {n: (n, x, y) for n, x, y, _ in CITIES}
    items = [dict(key=k, n=n, g=g, geom=Z[k], city=xy[c]) for k, (n, g, c) in C.items()]
    F = q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"]; nb = unary_union([make_valid(q.shape(f["geometry"])).intersection(view) for f in F if f["properties"]["ADM0_A3"] != "GEO"] + [abkh]).difference(land.buffer(.001)).simplify(.006)
    D = q.write(KEY, LEARN, P, {"1": items}, base=dict(land=nb, names=[("Russia", 44.3, 43.1), ("Turkey", 42.6, 41.2), ("Armenia", 44.5, 40.95), ("Azerbaijan", 46.12, 40.82), ("Abkhazia", 41.3, 42.95)], cities=CITIES), minarea=1)
    print(D["fit"], {k: (v["b"], v["l"]) for k, v in D["layers"]["1"]["items"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
