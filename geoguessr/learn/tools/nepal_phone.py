"""Data and index of "Phone codes of Nepal" (nepal-phone): the first digit of the area codes.

    MAPSHAPER=.../mapshaper python -X utf8 nepal_phone.py SRC WORK LEARN

SRC: adm1.geojson and ne_10m_admin_0_countries.geojson from Natural Earth (public domain). WORK: an empty folder. Then state_roads.py and mentions.py.
Codes: Wikipedia (en) "Telephone numbers in Nepal"; compared with the lists on prokerala.com (59 codes) and topnepali.com (77 districts) and with real numbers of airline offices, both read by another session, not by this one.
The first digit follows the 14 old zones (Natural Earth still has them), two or three zones share one digit: all 45 towns of GeoNames that stand in the list of Wikipedia lie in a zone with their digit, counted on January 2, 2027 (check() counts again).
Wikipedia has no code for the districts of the zone Karnali in the northwest: there the 8 comes only from the other lists."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from shapely import make_valid
from shapely.geometry import Point, box
from shapely.ops import unary_union

KEY = "nepal-phone"; P = q.Proj(79.9, 30.6, 130)
#       name, zones, main town, lon, lat, thousands of people, codes in the list of Wikipedia
Z = {"1": ("Kathmandu", "Bagmati", ("Kathmandu", 85.32, 27.70, 1442), "01 010 011"), "2": ("Biratnagar and Dharan", "Mechi Bhojpur", ("Biratnagar", 87.27, 26.46, 244), "021 023 024 025 026 027 029"), "3": ("Rajbiraj and Lahan", "Sagarmatha", ("Rajbiraj", 86.75, 26.54, 69), "031 033 035 036 037"),
     "4": ("Janakpur", "Janakpur", ("Janakpur", 85.93, 26.73, 93), "041 044 046 047 048 049"), "5": ("Birgunj and Bharatpur", "Narayani", ("Birgunj", 84.88, 27.02, 268), "051 053 055 056 057"), "6": ("Pokhara", "Gandaki Dhawalagiri", ("Pokhara", 83.97, 28.22, 200), "061 063 064 065 066 067 068 069"),
     "7": ("Butwal and Lumbini", "Lumbini", ("Butwal", 83.45, 27.70, 91), "071 075 076 077 078 079"), "8": ("Nepalgunj and Surkhet", "Rapti Bheri Karnali", ("Nepalgunj", 81.62, 28.05, 166), "081 082 083 084"), "9": ("Dhangadhi", "Seti Mahakali", ("Dhangadhi", 80.59, 28.70, 204), "091 093 094 096 097 099")}
TOWNS = {"82": (82.3, 28.13), "75": (83.55, 27.87), "33": (86.21, 26.65), "48": (86.09, 27.33), "31": (86.75, 26.54), "61": (83.97, 28.22), "46": (85.56, 26.86), "99": (80.18, 28.96), "66": (84.36, 28.21), "41": (85.93, 26.73), "44": (85.8, 26.65), "27": (87.93, 26.91), "57": (85.03, 27.43), "84": (81.35, 28.21), "55": (85.28, 26.76), "11": (85.54, 27.62), "25": (87.28, 26.81), "26": (87.33, 26.98), "91": (80.59, 28.7),
         "93": (80.55, 29.83), "96": (80.58, 29.3), "71": (83.45, 27.7), "51": (84.88, 27.02), "21": (87.27, 26.46), "29": (87.05, 27.17), "56": (84.44, 27.68), "68": (83.59, 28.27), "97": (81.3, 29.05), "83": (81.62, 28.6), "94": (80.94, 29.26), "81": (81.62, 28.05), "69": (83.74, 28.78), "35": (86.7, 26.79)}
CITIES = [v[2] for v in Z.values()] + [("Dharan", 87.28, 26.81, 173), ("Bharatpur", 84.44, 27.68, 369), ("Tulsipur", 82.3, 28.13, 39), ("Surkhet", 81.62, 28.6, 31), ("Mahendranagar", 80.18, 28.96, 88), ("Jomsom", 83.74, 28.78, 1), ("Ilam", 87.93, 26.91, 17), ("Lahan", 86.48, 26.72, 102)]


def check(G):
    bad = [k for k, (x, y) in TOWNS.items() if not G[k[0]].buffer(.02).contains(Point(x, y))]; assert not bad, bad
    for k, v in Z.items():
        for c in v[3].split(): assert c[1] == k, c
    print(len(TOWNS), "codes lie in the area of their first digit")


if __name__ == "__main__":
    SRC, WORK, LEARN = sys.argv[1:4]; M = {f["properties"]["name"]: make_valid(q.shape(f["geometry"])) for f in q.rd(f"{SRC}/adm1.geojson")["features"] if f["properties"]["adm0_a3"] == "NPL"}
    by = {k: [M.pop(n) for n in v[1].split()] for k, v in Z.items()}; assert not M, M
    G = q.join(by, WORK, "35%"); check(G)
    view = box(73, 20, 95, 37); nb = [make_valid(q.shape(f["geometry"])).intersection(view) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] in ("IND", "CHN", "BGD", "BTN")]
    code = [dict(key=k, n=v[0], a="0" + k, g=k, geom=G[k], city=v[2]) for k, v in Z.items()]
    D = q.write(KEY, LEARN, P, {"1": code}, base=dict(land=unary_union(nb).simplify(.006), names=[("India", 82.4, 27.0), ("China", 85.6, 29.3)], cities=CITIES), minarea=1)
    D["codes"] = {k: v[3] for k, v in Z.items()}  # real codes, for the questions
    q.write_js(f"{LEARN}/data/{KEY}.js", "window.LEARN_DATA", D); print(D["fit"], {k: v["b"] for k, v in D["layers"]["1"]["items"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
