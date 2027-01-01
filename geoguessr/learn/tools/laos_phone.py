"""Data and index of "Phone codes of Laos" (laos-phone).

    MAPSHAPER=.../mapshaper python -X utf8 laos_phone.py SRC WORK LEARN

SRC: adm1.geojson and ne_10m_admin_0_countries.geojson from Natural Earth (public domain). WORK: an empty folder. Then state_roads.py and mentions.py.
Codes: Wikipedia (en) "Telephone numbers in Laos", and real phone numbers for every province: the airports on http://www.asterism.info/laos/index.html (11 provinces), the offices of the provinces on https://investlaos.gov.la/contact-us/ (34, 36, 38, 51, 54, 64, 88; search excerpt) and a hotel in Vang Vieng (23; search excerpt): the same codes, compared on January 2, 2027. libphonenumber has no places for Laos.
Shapes: whole provinces. Xaisomboun is newer, it is inside Vientiane Province and Xiangkhouang here; its code is 023. Keys are the digits after the 0."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from shapely import make_valid
from shapely.geometry import box
from shapely.ops import unary_union

KEY = "laos-phone"; P = q.Proj(99.9, 22.65, 82)
#       province in Natural Earth, its name here, part of the page, main town, lon, lat, thousands of people
C = {"21": ("Vientiane [prefecture]", "Vientiane", "1", "Vientiane", 102.6, 17.97, 840), "23": ("Vientiane", "Vientiane Province", "1", "Vang Vieng", 102.45, 18.92, 25), "51": ("Khammouan", "Khammouane", "1", "Thakhek", 104.83, 17.41, 85), "54": ("Bolikhamxai", "Bolikhamsai", "1", "Paksan", 103.66, 18.39, 21),
     "31": ("Champasak", "Champasak", "2", "Pakse", 105.8, 15.12, 88), "34": ("Saravan", "Salavan", "2", "Salavan", 106.42, 15.72, 5), "36": ("Attapu", "Attapeu", "2", "Attapeu", 106.83, 14.81, 4), "38": ("Xékong", "Sekong", "2", "Sekong", 106.72, 15.35, 4), "41": ("Savannakhét", "Savannakhet", "2", "Savannakhet", 104.76, 16.57, 125),
     "61": ("Xiangkhoang", "Xiangkhouang", "3", "Phonsavan", 103.19, 19.45, 37), "64": ("Houaphan", "Houaphanh", "3", "Xam Neua", 104.05, 20.42, 46), "71": ("Louangphrabang", "Luang Prabang", "3", "Luang Prabang", 102.15, 19.89, 47), "74": ("Xaignabouri", "Sainyabuli", "3", "Sainyabuli", 101.71, 19.26, 13),
     "81": ("Oudômxai", "Oudomxay", "3", "Muang Xay", 101.98, 20.69, 25), "84": ("Bokeo", "Bokeo", "3", "Houayxay", 100.42, 20.27, 15), "86": ("Louang Namtha", "Luang Namtha", "3", "Luang Namtha", 101.4, 20.95, 3), "88": ("Phôngsali", "Phongsaly", "3", "Phongsaly", 102.1, 21.68, 13)}


if __name__ == "__main__":
    SRC, WORK, LEARN = sys.argv[1:4]; M = {f["properties"]["name"]: make_valid(q.shape(f["geometry"])) for f in q.rd(f"{SRC}/adm1.geojson")["features"] if f["properties"]["adm0_a3"] == "LAO"}
    by = {k: [M.pop(v[0])] for k, v in C.items()}; assert not M, M; G = q.join(by, WORK, "50%")
    view = box(90, 8, 116, 30); nb = [make_valid(q.shape(f["geometry"])).intersection(view) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] in ("THA", "VNM", "KHM", "CHN", "MMR")]
    code = [dict(key=k, n=v[1], a="0" + k, g=v[2], geom=G[k], city=v[3:6]) for k, v in C.items()]
    D = q.write(KEY, LEARN, P, {"1": code}, base=dict(land=unary_union(nb).simplify(.006), names=[("Thailand", 102.9, 16.6), ("Vietnam", 105.3, 19.3), ("Cambodia", 105.0, 13.75), ("China", 101.0, 22.3), ("Myanmar", 99.9, 21.4)], cities=[v[3:] for v in C.values()]), minarea=.5)
    print(D["fit"], {k: v["b"] for k, v in D["layers"]["1"]["items"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
