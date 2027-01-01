"""Data and index of "Learnable Phone Codes South Korea" (south-korea-phone).

    python -X utf8 south_korea_phone.py SRC WORK LEARN

SRC: adm1.geojson and ne_10m_admin_0_countries.geojson from Natural Earth (public domain). WORK: an empty folder. Then state_roads.py and mentions.py.
Codes: Wikipedia "Telephone numbers in South Korea", the same as in the list of libphonenumber (Google: resources/geocoding/en/82.txt, the Korean names from ko/82.txt).
The borders are those from before July 2023: Gunwi went to Daegu then, but the province keeps it here as in Natural Earth. Gwangju and South Jeolla are one unit since July 2026, their codes are still two."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from shapely import make_valid
from shapely.geometry import MultiPolygon, box, mapping
from shapely.ops import unary_union

KEY = "south-korea-phone"; P = q.Proj(125.0, 38.75, 95)
#      ISO, name, main city, Korean name
C = {"2": (11, "Seoul", ("Seoul", 127.0, 37.57), "서울"), "31": (41, "Gyeonggi", ("Suwon", 127.01, 37.26), "경기"), "32": (28, "Incheon", ("Incheon", 126.64, 37.48), "인천"), "33": (42, "Gangwon", ("Wonju", 127.94, 37.355), "강원"),
     "41": (44, "South Chungcheong", ("Cheonan", 127.11, 36.815), "충남"), "42": (30, "Daejeon", ("Daejeon", 127.42, 36.34), "대전"), "43": (43, "North Chungcheong", ("Cheongju", 127.5, 36.64), "충북"), "44": (50, "Sejong", ("Sejong", 127.29, 36.48), "세종"),
     "51": (26, "Busan", ("Busan", 129.04, 35.13), "부산"), "52": (31, "Ulsan", ("Ulsan", 129.315, 35.55), "울산"), "53": (27, "Daegu", ("Daegu", 128.605, 35.87), "대구"), "54": (47, "North Gyeongsang", ("Pohang", 129.37, 36.02), "경북"), "55": (48, "South Gyeongsang", ("Changwon", 128.65, 35.23), "경남"),
     "61": (46, "South Jeolla", ("Yeosu", 127.67, 34.76), "전남"), "62": (29, "Gwangju", ("Gwangju", 126.88, 35.16), "광주"), "63": (45, "North Jeolla", ("Jeonju", 127.14, 35.83), "전북"), "64": (49, "Jeju", ("Jeju City", 126.53, 33.5), "제주")}
ZONE = {"2": "Seoul", "3": "The north", "4": "The middle", "5": "The southeast", "6": "The southwest and Jeju"}
MAIN = {"2": "2", "3": "32", "4": "42", "5": "51", "6": "62"}  # the biggest city of a zone
TOWNS = [("Seoul", 127.0, 37.57, 9796), ("Busan", 129.04, 35.13, 3480), ("Daegu", 128.605, 35.87, 2460), ("Daejeon", 127.42, 36.34, 1468), ("Gwangju", 126.88, 35.16, 1440), ("Jeju City", 126.53, 33.5, 408), ("Chuncheon", 127.73, 37.87, 227), ("Gangneung", 128.9, 37.755, 181), ("Jeonju", 127.14, 35.83, 711)]

if __name__ == "__main__":
    SRC, WORK, LEARN = sys.argv[1:4]; id_ = {f"KR-{v[0]}": k for k, v in C.items()}
    fs = [f for f in q.rd(f"{SRC}/adm1.geojson")["features"] if f["properties"]["adm0_a3"] == "KOR"]
    for f in fs: f["properties"] = {"id": id_[f["properties"]["iso_3166_2"]]}
    # islands: Natural Earth still has Ganghwa and Ongjin in Gyeonggi, they are part of Incheon since 1995 (Incheon city, Wikipedia). The farthest ones are left out, they would make the map small
    P_ = {f["properties"]["id"]: [p for p in q._polys(q.shape(f["geometry"])) if 125.85 < p.bounds[0] and p.bounds[2] < 129.7] for f in fs}; west = [p for p in P_["31"] if p.centroid.x < 126.5]
    P_["31"] = [p for p in P_["31"] if p not in west]; P_["32"] += west
    for f in fs: f["geometry"] = mapping(MultiPolygon(P_[f["properties"]["id"]]))
    json.dump({"type": "FeatureCollection", "features": fs}, open(f"{WORK}/kr.json", "w")); gj = q.simplify(f"{WORK}/kr.json", "35%", WORK, "id"); G = {f["properties"]["id"]: make_valid(q.shape(f["geometry"])) for f in gj["features"]}; assert set(G) == set(C), list(G)
    view = box(118, 28, 137, 44); nb = [make_valid(q.shape(f["geometry"])).intersection(view) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] in ("PRK", "JPN", "CHN", "RUS")]
    code = [dict(key=k, n=n, a="0" + k, g=k[0], geom=G[k], city=city, more=[["In Korean", ko]]) for k, (_, n, city, ko) in C.items()]
    zone = [dict(key=z, n=n, a="0" + z, g=z, geom=unary_union([G[k].buffer(.002) for k in C if k[0] == z]).buffer(-.002), city=C[MAIN[z]][2], more=[["Codes", ", ".join("0" + k for k in C if k[0] == z)]] if z != "2" else None) for z, n in ZONE.items()]
    a, b = P(125.75, 38.66), P(129.75, 33.05)
    D = q.write(KEY, LEARN, P, {"1": zone, "2": code}, fit=[*a, *b], base=dict(land=unary_union(nb).simplify(.008), names=[("North Korea", 126.35, 38.5), ("Japan", 130.5, 33.5)], cities=TOWNS), minarea=1.2)
    I = D["layers"]; I["1"]["items"]["6"]["l"].append(I["2"]["items"]["64"]["l"][0]); u = I["2"]["items"]["52"]["l"][0]; u[0] -= 9.5; u[1] -= 1; q.write_js(f"{LEARN}/data/{KEY}.js", "window.LEARN_DATA", D)  # Jeju lies alone, so it gets its own number. The number of Ulsan stands beside the dot of the city
    print(D["fit"], {k: v["b"] for k, v in D["layers"]["2"]["items"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
