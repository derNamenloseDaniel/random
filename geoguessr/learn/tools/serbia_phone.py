"""Data and index of "Phone codes of Serbia" (serbia-phone).

    MAPSHAPER=.../mapshaper python -X utf8 serbia_phone.py SRC WORK GEONAMES LEARN

SRC: adm1.geojson and ne_10m_admin_0_countries.geojson from Natural Earth (public domain). WORK: an empty folder. GEONAMES: cities500.txt (CC BY 4.0). Then state_roads.py and mentions.py.
Codes: which municipality has which code stands in Wikipedia (en) "Telephone numbers in Serbia" and (sr) "Списак позивних бројева у Србији", all 143 municipalities are the same in both, and the 26 codes with their towns in the list
of libphonenumber (Google), compared on January 1, 2027. Kosovo has the country code 383 today, its old Serbian codes 028, 029, 038 and 039 are left out.
Shapes: most codes are whole districts. Seven districts have two or three codes (SPLIT), there every place has the code of the nearest seat of a municipality.
Keys are the digits after the 0."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from shapely import make_valid
from shapely.geometry import MultiPoint, Point, box
from shapely.ops import unary_union, voronoi_diagram

# the parts of the country on the page: north, around Belgrade, middle and west, east and southeast
PART = {k: g for g, l in (("1", "21 22 23 230 24 25"), ("2", "11 12 13 14 15 26"), ("3", "31 32 33 34 35 36 37 20"), ("4", "10 16 17 18 19 27 30")) for k in l.split()}
KEY = "serbia-phone"; P = q.Proj(18.7, 46.3, 108)
#      whole districts (RS-..), name = main town, lon, lat
C = {"10": ("", "Pirot", 22.59, 43.15), "11": ("00", "Belgrade", 20.46, 44.81), "12": ("11", "Požarevac", 21.19, 44.62), "13": ("04", "Pančevo", 20.64, 44.87), "14": ("09", "Valjevo", 19.89, 44.27), "15": ("08", "Šabac", 19.69, 44.75), "16": ("23", "Leskovac", 21.95, 43.0),
     "17": ("24", "Vranje", 21.9, 42.55), "18": ("", "Niš", 21.9, 43.32), "19": ("", "Zaječar", 22.28, 43.9), "20": ("", "Novi Pazar", 20.51, 43.14), "21": ("06", "Novi Sad", 19.84, 45.25), "22": ("07", "Sremska Mitrovica", 19.61, 44.98), "23": ("02", "Zrenjanin", 20.38, 45.38),
     "230": ("", "Kikinda", 20.47, 45.83), "24": ("01", "Subotica", 19.67, 46.1), "25": ("05", "Sombor", 19.11, 45.77), "26": ("10", "Smederevo", 20.93, 44.66), "27": ("21", "Prokuplje", 21.59, 43.23), "30": ("", "Bor", 22.1, 44.07), "31": ("", "Užice", 19.85, 43.86),
     "32": ("17", "Čačak", 20.35, 43.89), "33": ("", "Prijepolje", 19.65, 43.39), "34": ("12", "Kragujevac", 20.91, 44.01), "35": ("13", "Jagodina", 21.26, 43.98), "36": ("", "Kraljevo", 20.69, 43.72), "37": ("19", "Kruševac", 21.33, 43.58)}
SPLIT = {"03": {"230": "Kikinda Čoka Novi_Kneževac", "24": "Ada Kanjiža Senta"}, "14": {"30": "Bor Majdanpek", "19": "Kladovo Negotin"}, "15": {"19": "Zaječar Knjaževac", "30": "Boljevac", "18": "Sokobanja"}, "18": {"36": "Kraljevo Vrnjačka_Banja Raška", "20": "Novi_Pazar Tutin"},
         "16": {"31": "Užice Arilje Bajina_Bašta Čajetina Kosjerić Požega", "33": "Priboj Prijepolje Nova_Varoš", "20": "Sjenica"}, "20": {"18": "Niš Aleksinac Doljevac Gadžin_Han Merošina Svrljig", "37": "Ražanj"}, "22": {"10": "Pirot Babušnica Dimitrovgrad", "18": "Bela_Palanka"}}
MORE = {"Knjaževac": (22.26, 43.57), "Sokobanja": (21.87, 43.64), "Babušnica": (22.41, 43.07)}
POP = {"Belgrade": 1197, "Novi Sad": 260, "Niš": 183, "Kragujevac": 147, "Subotica": 94, "Pančevo": 73, "Čačak": 70, "Novi Pazar": 71, "Zrenjanin": 67, "Kraljevo": 57, "Leskovac": 58, "Kruševac": 53, "Valjevo": 56, "Šabac": 51, "Užice": 54, "Vranje": 55, "Sombor": 41, "Zaječar": 32, "Pirot": 35, "Kikinda": 32, "Bor": 28}


def check():
    """the codes of libphonenumber (pip install phonenumbers): the same 27, and seven more for Kosovo"""
    import importlib, pkgutil, unicodedata, phonenumbers.geodata as g
    plain = lambda s: unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode(); L = {}
    for m in pkgutil.iter_modules(g.__path__):
        if m.name.startswith("data"): L |= {k[3:]: v["en"] for k, v in importlib.import_module("phonenumbers.geodata." + m.name).data.items() if k.startswith("381")}
    assert set(L) - set(C) == {"28", "280", "29", "290", "38", "39", "390"}
    for k, v in C.items(): assert L[k] == plain(v[1]), (k, v[1], L[k])


if __name__ == "__main__":
    SRC, WORK, GN, LEARN = sys.argv[1:5]; check(); T = {f[1]: (float(f[5]), float(f[4])) for f in (l.split("\t") for l in open(GN, encoding="utf-8")) if f[8] == "RS"} | MORE
    D0 = {f["properties"]["iso_3166_2"][3:]: make_valid(q.shape(f["geometry"])) for f in q.rd(f"{SRC}/adm1.geojson")["features"] if f["properties"]["adm0_a3"] == "SRB"}; by = {k: [D0[d] for d in v[0].split()] for k, v in C.items()}
    assert sorted([d for v in C.values() for d in v[0].split()] + list(SPLIT)) == sorted(D0)
    for d, v in SPLIT.items():
        at = {T[n.replace("_", " ")]: k for k, s in v.items() for n in s.split()}
        for c in voronoi_diagram(MultiPoint(list(at)), envelope=box(18, 41, 24, 47)).geoms: by[next(k for p, k in at.items() if c.contains(Point(p)))].append(c.intersection(D0[d]))
    json.dump({"type": "FeatureCollection", "features": [{"type": "Feature", "properties": {"id": k}, "geometry": q.mapping(unary_union([g.buffer(.0008) for g in v]).buffer(-.0008))} for k, v in by.items()]}, open(f"{WORK}/rs.json", "w")); gj = q.simplify(f"{WORK}/rs.json", "30%", WORK, "id"); G = {f["properties"]["id"]: make_valid(q.shape(f["geometry"])) for f in gj["features"]}; assert set(G) == set(C)
    G = {k: q.MultiPolygon([p for p in q._polys(g) if p.area > .01]) for k, g in G.items()}
    view = box(13, 39, 27, 49); nb = [make_valid(q.shape(f["geometry"])).intersection(view) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] in ("HUN", "ROU", "BGR", "UKR", "SVK", "KOS", "MKD", "HRV", "BIH", "GRC", "MNE", "ALB", "SVN", "AUT")]
    code = [dict(key=k, n=v[1], a="0" + k, g=PART[k], geom=G[k], city=v[1:]) for k, v in C.items()]
    D = q.write(KEY, LEARN, P, {"1": code}, base=dict(land=unary_union(nb).simplify(.006), names=[("Hungary", 19.9, 46.35), ("Romania", 21.9, 45.3), ("Bulgaria", 23.3, 43.5), ("Kosovo", 20.9, 42.6), ("North Macedonia", 21.7, 42.05), ("Montenegro", 19.3, 42.9), ("Bosnia and Herzegovina", 18.2, 44.25), ("Croatia", 18.5, 45.35)], cities=[(v[1], v[2], v[3], POP[v[1]]) for v in C.values() if v[1] in POP]), minarea=.5)
    print(D["fit"], {k: v["b"] for k, v in D["layers"]["1"]["items"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
