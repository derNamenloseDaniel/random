"""Data and index of "Phone codes of Bhutan" (bhutan-phone): the first digit of a landline number.

    MAPSHAPER=.../mapshaper python -X utf8 bhutan_phone.py SRC WORK LEARN

SRC: adm1.geojson and ne_10m_admin_0_countries.geojson from Natural Earth (public domain). WORK: an empty folder. Then state_roads.py and mentions.py.
Codes: Wikipedia (en) "Telephone numbers in Bhutan" with 55 places, and libphonenumber (Google) with the main town of each code: the same, compared on January 2, 2027. Written with a 0 on signs: list of hotels of the Department of Tourism (search excerpt, 08-271597 in Paro).
Shapes: whole districts. Only Chhukha has two codes, 05 in the south and 08 in the north: every place has the code of the nearest place in SEAT.
Left out, too small: Panbang in the south of Zhemgang has 06 and Lhamoizingkha in the south of Dagana has 05 (Wikipedia)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from shapely import make_valid
from shapely.geometry import box
from shapely.ops import unary_union

KEY = "bhutan-phone"; P = q.Proj(88.6, 28.45, 300)
#       name, districts in Natural Earth, main town, lon, lat, thousands of people
Z = {"2": ("Thimphu and Punakha", "Thimphu|Punakha|Wangdi Phodrang|Gasa", ("Thimphu", 89.64, 27.47, 98)), "3": ("Trongsa and Bumthang", "Tongsa|Bumthang|Shemgang", ("Trongsa", 90.51, 27.50, 2)), "4": ("Trashigang and Mongar", "Tashigang|Mongar|Lhuntshi|Tashi Yangtse", ("Trashigang", 91.55, 27.33, 3)),
     "5": ("Phuentsholing and Samtse", "Samchi", ("Phuentsholing", 89.39, 26.85, 27)), "6": ("Gelephu and Tsirang", "Geylegphug|Chirang|Daga", ("Gelephu", 90.49, 26.87, 9)), "7": ("Samdrup Jongkhar", "Samdrup Jongkhar|Pemagatsel", ("Samdrup Jongkhar", 91.51, 26.80, 9)), "8": ("Paro and Haa", "Paro|Ha", ("Paro", 89.41, 27.43, 11))}
SEAT = [("8", 89.54, 27.10), ("8", 89.55, 27.20), ("5", 89.39, 26.85), ("5", 89.53, 26.92), ("5", 89.58, 26.88)]  # Tsimasham, Chapcha; Phuentsholing, Gedu, Tala
CITIES = [v[2] for v in Z.values()] + [("Punakha", 89.86, 27.59, 21), ("Wangdue", 89.90, 27.49, 8), ("Jakar", 90.75, 27.55, 6), ("Mongar", 91.24, 27.27, 2), ("Samtse", 89.10, 26.90, 5), ("Haa", 89.28, 27.39, 1)]


def check():
    L = q.phone_codes("975"); towns = {k[0]: v for k, v in L.items()}; assert towns == {k: v[2][0] for k, v in Z.items()}, towns


if __name__ == "__main__":
    SRC, WORK, LEARN = sys.argv[1:4]; check(); M = {f["properties"]["name"]: make_valid(q.shape(f["geometry"])) for f in q.rd(f"{SRC}/adm1.geojson")["features"] if f["properties"]["adm0_a3"] == "BTN"}
    by = {k: [M.pop(n) for n in v[1].split("|")] for k, v in Z.items()}
    for k, g in q.nearest(SEAT, M.pop("Chhukha")).items(): by[k].append(g)
    assert not M, M; G = q.join(by, WORK, "45%")
    view = box(84, 22, 97, 33); nb = [make_valid(q.shape(f["geometry"])).intersection(view) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] in ("IND", "CHN", "BGD", "NPL")]
    code = [dict(key=k, n=v[0], a="0" + k, g=k, geom=G[k], city=v[2]) for k, v in Z.items()]
    D = q.write(KEY, LEARN, P, {"1": code}, base=dict(land=unary_union(nb).simplify(.004), names=[("India", 90.2, 26.6), ("China", 91.3, 28.3)], cities=CITIES), minarea=1)
    print(D["fit"], {k: v["b"] for k, v in D["layers"]["1"]["items"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
