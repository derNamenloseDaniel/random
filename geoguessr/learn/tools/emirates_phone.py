"""Data and index of "Learnable Phone Codes United Arab Emirates" (emirates-phone): 02, 03, 04, 06, 07 and 09.

    MAPSHAPER=.../mapshaper python -X utf8 emirates_phone.py NE LEARN TOWNS

NE: ne_10m_admin_0_countries.geojson and ne_10m_admin_1_states_provinces.geojson from Natural Earth (public domain). TOWNS: the file to write for state_roads.py. Then state_roads.py, borders.py and places_hand.py.
Codes: Wikipedia "Telephone numbers in the United Arab Emirates" and the list of libphonenumber (Google: resources/geocoding/en/971.txt). 08 for the far west is only in Wikipedia: hotels in Liwa and the hospitals of Ruwais, Madinat Zayed and Ghayathi have numbers with 02, so the west is 02 here.
Khor Fakkan and Kalba belong to Sharjah, their numbers start with 09 like those of Fujairah around them (hotels and schools there).
Emirates from Natural Earth. Abu Dhabi has two codes: every place there has the code of the nearest town of SPLIT, so this border is not exact. Towns: GeoNames (CC BY 4.0)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from digit_zones import zones
from natural_earth_towns import map_towns, towns_of
from shapely import make_valid
from shapely.geometry import box
from shapely.ops import unary_union

KEY = "emirates-phone"; P = q.Proj(51.5, 26.1, 145)
SPLIT = """3 Al Ain 55.76 24.19, 3 Al Yahar 55.56 24.24, 3 Al Khazna 55.11 24.16, 3 Sweihan 55.33 24.47, 3 Al Hayer 55.75 24.58, 3 Al Faqa 55.62 24.72, 3 Mezyad 55.84 24.03, 3 Al Wagan 55.42 23.58, 3 Al Quaa 55.42 23.42, 3 Abu Krayyah 55.30 23.95, 3 Umm az Zumul 55.20 22.72,
    2 Abu Dhabi 54.40 24.45, 2 Bani Yas 54.63 24.31, 2 Al Shamkhah 54.71 24.39, 2 Al Wathba 54.75 24.25, 2 Al Shahama 54.68 24.53, 2 Al Samha 54.79 24.68, 2 Ghantoot 54.88 24.86, 2 Al Khatim 54.90 24.20, 2 Al Ajban 54.95 24.60, 2 Razeen 54.70 23.75, 2 Hameem 54.25 22.97, 2 Qasr Al Sarab 54.33 22.88, 2 Arada 53.40 22.99,
    2 Mezairaa 53.78 23.14, 2 Madinat Zayed 53.71 23.65, 2 Ghayathi 52.80 23.84, 2 Ruwais 52.73 24.11, 2 Sila 51.77 24.05, 2 Al Mirfa 53.47 24.09, 2 Tarif 53.77 24.05, 2 Habshan 53.60 23.85, 2 Bu Hasa 53.35 23.50, 2 Umm al Ashtan 54.60 23.20"""
C = {"2": ("Abu Dhabi", "Abu Dhabi"), "3": ("Al Ain", "Al Ain"), "4": ("Dubai", "Dubai"), "6": ("Sharjah, Ajman, Umm Al Quwain", "Sharjah"), "7": ("Ras Al Khaimah", "Ras Al Khaimah"), "9": ("Fujairah and the east coast", "Fujairah")}
CITIES = [("Abu Dhabi", 54.40, 24.45, 1807), ("Dubai", 55.28, 25.19, 3790), ("Sharjah", 55.41, 25.33, 1800), ("Al Ain", 55.76, 24.19, 847), ("Ajman", 55.49, 25.40, 490), ("Ras Al Khaimah", 55.94, 25.79, 352), ("Fujairah", 56.34, 25.12, 119), ("Umm Al Quwain", 55.56, 25.56, 59), ("Khor Fakkan", 56.34, 25.33, 41), ("Liwa", 53.78, 23.14, 20)]
# the towns of the road map: name, lon, lat, thousand people (GeoNames)
MAP_TOWNS = """
    Dubai 55.28 25.19 3790; Abu Dhabi 54.40 24.45 1807; Sharjah 55.41 25.33 1800; Al Ain 55.76 24.19 847; Ajman 55.49 25.40 490; Ras Al Khaimah 55.94 25.79 352; Fujairah 56.34 25.12 119; Madinat Zayed 53.71 23.65 63; Umm Al Quwain 55.56 25.56 59; Khor Fakkan 56.34 25.33 41; Kalba 56.35 25.05 38;
    Dibba 56.26 25.59 30; Ruwais 52.73 24.11 25; Al Dhaid 55.88 25.29 20; Liwa 53.78 23.14 20; Hatta 56.12 24.80 12; Ghayathi 52.80 23.84 14; Sila 51.77 24.05 8; Sweihan 55.33 24.47 5
"""

if __name__ == "__main__":
    SRC, LEARN, TXT = sys.argv[1:4]; map_towns(TXT, "AE", towns_of(MAP_TOWNS)); view = box(47, 20, 61, 30); T = [(t[0], float(t[-2]), float(t[-1])) for t in (r.split() for r in SPLIT.split(","))]; xy = {n: (n, x, y) for n, x, y, _ in CITIES}
    A = {}; [A.setdefault(f["properties"]["name_en"].replace("Emirate of ", ""), []).append(make_valid(q.shape(f["geometry"]))) for f in q.rd(f"{SRC}/ne_10m_admin_1_states_provinces.geojson")["features"] if f["properties"]["adm0_a3"] == "ARE"]; A = {k: unary_union([g.buffer(.003) for g in v]).buffer(-.003) for k, v in A.items()}
    sh = q._polys(A["Sharjah"]); east = unary_union([p for p in sh if p.centroid.x > 56.2]); Z, hit = zones(T, A["Abu Dhabi"].buffer(.01), step=3, near=2, smooth=2, crumb=.05); print({k: float(h) for k, h in hit.items()}, [(round(p.centroid.x, 2), round(p.centroid.y, 2)) for p in sh]); rest = unary_union([g for n, g in A.items() if n != "Abu Dhabi"])
    G = {"2": Z["2"].difference(rest), "3": Z["3"].difference(rest), "4": A["Dubai"], "6": unary_union([p for p in sh if p.centroid.x <= 56.2] + [A["Ajman"], A["Umm Al Quwain"], A["Sayh Mudayrah"]]), "7": A["Ras Al Khaimah"], "9": unary_union([A["Fujairah"], east])}
    items = [dict(key=k, n=n, a="0" + k, g=k, geom=G[k].buffer(.003).buffer(-.003).simplify(.003), city=xy[c]) for k, (n, c) in C.items()]
    F = q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"]; nb = unary_union([make_valid(q.shape(f["geometry"])).intersection(view) for f in F if f["properties"]["ADM0_A3"] != "ARE"]).simplify(.006)
    D = q.write(KEY, LEARN, P, {"1": items}, base=dict(land=nb, names=[("Saudi Arabia", 52.9, 22.6), ("Oman", 56.35, 23.9), ("Qatar", 51.25, 24.9), ("Iran", 54.6, 26.75)], cities=CITIES), minarea=1)
    f = f"{LEARN}/data/{KEY}.js"; t = open(f, encoding="utf-8").read(); old = '"l":[[658.2,60.2,14.3],'; assert t.count(old) == 1; open(f, "w", encoding="utf-8", newline="").write(t.replace(old, '"l":[[664.5,38,11],'))  # 07 north of the town Ras Al Khaimah: on a phone it lay on its dot after an answer
    print(D["fit"], {k: (v["b"], v["l"]) for k, v in D["layers"]["1"]["items"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
