"""Landline numbers of Panama: data of learnable-phone-codes-panama.html (panama-phone): the first digit and the provinces

    python -X utf8 panama_phone.py SRC LEARN       needs shapely 2.1

SRC: adm1.geojson and ne_10m_admin_0_countries.geojson from Natural Earth (public domain)
The first digit: "Telephone numbers in Panama" in the English Wikipedia, after the numbering plan of ASEP.
The provinces: ASEP says them for blocks of three digits. SERIES has the ones that could be read (serie_7xx of 2019 and 2020, serie_9xx of June 2026), REAL has landlines of hotels, clinics and offices, January 1, 2027. check() counts both.
Panama and Panamá Oeste are one province in Natural Earth. The Ngäbe-Buglé region belongs to the numbers of its neighbors, it is drawn with Chiriquí. Guna Yala and Darién are drawn with the capital: La Palma in Darién has 299."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
import shapely
from shapely import make_valid
from shapely.geometry import box
from shapely.ops import unary_union

KEY = "panama-phone"; P = q.Proj(-83.08, 9.68, 108)
#      key | name | biggest town | provinces, as in Natural Earth | all digits that the count found
AREA = """2|Panama City and the east|Panama City,-79.52,8.994|Panama, Darién, Emberá, Kuna Yala|2 3
4|Colón|Colón,-79.9,9.36|Colón|4
75|Bocas del Toro|Changuinola,-82.52,9.43|Bocas del Toro|75 76
77|Chiriquí|David,-82.431,8.427|Chiriquí, Ngöbe Buglé|77 70 72 73 74 78
997|Coclé|Penonomé,-80.357,8.519|Coclé|997 90 98
996|Herrera|Chitré,-80.429,7.96|Herrera|996 91 97
994|Los Santos|Las Tablas,-80.278,7.766|Los Santos|994 92 995
998|Veraguas|Santiago,-80.983,8.1|Veraguas|998 93 95"""
ZONE = {"2": ("Panama City and the east", "2"), "4": ("Colón", "4"), "7": ("The west", "77"), "9": ("The middle", "998")}  # name, the area with the biggest town
SERIES = {"75": "750 753 754 755 756 757 758 766 767 768", "77": "700 728 736 737 738 739 740 741 742 743 744 745 746 747 748 749 780 781 782 783", "997": "905 907 908 980", "996": "912 913 974", "994": "925", "998": "933 950", "4": "408"}
REAL = {"2": "2995165", "4": "4754498 4754493 4414420 4471000 4337400", "75": "7579823 7589727 7500476 7501058 7579018 7579771 7577381 7579090 7579546 7579050 7579930 7579538 7601822 7588351", "77": "7775664 7281396 7284249 7772002 7772000 7749018 7749019 7751188 7751190 7752222 7880170 7309676 7714271 7746368 7747105 7757099 7754616 7740128",
        "997": "9085039 9085242 9979325 9080810 9974363 9888228 9086343 9836536 9087365 9087044 9836472 9970860", "996": "9701000 9964620 9964310 9969509 9741374 9761245 9964777 9962360", "994": "9232544 9941280 9952203 9952490 9952768 9946593 9949593 9947997 8483071", "998": "9984510 9585477 9391156 9540941 9985583 9985584 9582300 9983212 9981581 9508155"}
CITIES = [("Panama City", -79.52, 8.994, 408), ("David", -82.431, 8.427, 83), ("Colón", -79.9, 9.36, 78), ("La Chorrera", -79.78, 8.878, 61), ("Santiago", -80.983, 8.1, 45), ("Chitré", -80.429, 7.96, 46), ("Changuinola", -82.52, 9.43, 18), ("Penonomé", -80.357, 8.519, 16), ("Las Tablas", -80.278, 7.766, 9), ("La Palma", -78.14, 8.41, 4)]


def check(codes):
    who = lambda d: max(((c, k) for k, v in codes.items() for c in v.split() if d.startswith(c)), key=lambda x: len(x[0]), default=("", "?"))[1]
    for n, S in (("blocks", SERIES), ("numbers", REAL)): bad = [(d, k, who(d)) for k, v in S.items() for d in v.split() if who(d) != k]; total = sum(len(v.split()) for v in S.values()); print(n, total - len(bad), "of", total, "not", bad)  # Boquete with 720 and Volcán with 771: 77 is David


if __name__ == "__main__":
    SRC, LEARN = sys.argv[1:3]; A = {f["properties"]["name"]: make_valid(q.shape(f["geometry"])) for f in q.rd(f"{SRC}/adm1.geojson")["features"] if f["properties"]["adm0_a3"] == "PAN" and f["properties"]["name"]}
    row = [l.split("|") for l in AREA.split("\n")]; city = {k: (c.split(",")[0], *map(float, c.split(",")[1:])) for k, n, c, d, o in row}; dep = {x: k for k, n, c, d, o in row for x in d.split(", ")}; codes = {k: o for k, n, c, d, o in row}; assert set(dep) == set(A), set(A) ^ set(dep); check(codes)
    A = dict(zip(A, shapely.coverage_simplify(shapely.set_precision(list(A.values()), .0001), .012))); join = lambda keys: unary_union([A[d].buffer(.001) for d, k in dep.items() if k in keys]).buffer(-.001)
    area = [dict(key=k, n=n, g=k[0], geom=join([k]), city=city[k]) for k, n, *_ in row]; zone = [dict(key=k, n=n, g=k, geom=join([a for a in city if a[0] == k]), city=city[big]) for k, (n, big) in ZONE.items()]; own = unary_union(list(A.values()))
    view = box(-90, 2, -70, 14); nb = [make_valid(q.shape(f["geometry"])).intersection(view) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] != "PAN"]
    D = q.write(KEY, LEARN, P, {"1": zone, "2": area}, base=dict(land=unary_union([g for g in nb if not g.is_empty]).difference(own.buffer(.006)).simplify(.006), names=[("Costa Rica", -83.25, 9.0), ("Colombia", -77.2, 7.25)], cities=CITIES), minarea=1)
    D["codes"] = codes; q.write_js(f"{LEARN}/data/{KEY}.js", "window.LEARN_DATA", D)
    print(D["fit"], {k: v["l"] for k, v in D["layers"]["2"]["items"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
