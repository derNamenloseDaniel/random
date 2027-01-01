"""Data and index of "Phone codes of Romania" (romania-phone).

    MAPSHAPER=.../mapshaper python -X utf8 romania_phone.py SRC WORK LEARN

SRC: adm1.geojson and ne_10m_admin_0_countries.geojson from Natural Earth (public domain). WORK: an empty folder. Then state_roads.py and mentions.py.
Codes: Wikipedia "Telephone numbers in Romania", all 41 the same as in the list of libphonenumber (Google), compared on January 1, 2027. The order around the country: the same page of Wikipedia, and it can be seen on the map.
Keys are the two digits after 02 or 03, Bucharest is "1" (021, 031)."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from shapely import make_valid
from shapely.geometry import box
from shapely.ops import unary_union

KEY = "romania-phone"; P = q.Proj(20.1, 48.4, 88)
#      ISO, name, main town
C = {"1": ("B IF", "Bucharest and Ilfov", ("Bucharest", 26.1, 44.43)),
     "30": ("SV", "Suceava", ("Suceava", 26.26, 47.65)), "31": ("BT", "Botoșani", ("Botoșani", 26.66, 47.74)), "32": ("IS", "Iași", ("Iași", 27.59, 47.16)), "33": ("NT", "Neamț", ("Piatra Neamț", 26.37, 46.93)), "34": ("BC", "Bacău", ("Bacău", 26.91, 46.57)), "35": ("VS", "Vaslui", ("Vaslui", 27.73, 46.64)), "36": ("GL", "Galați", ("Galați", 28.03, 45.44)), "37": ("VN", "Vrancea", ("Focșani", 27.18, 45.7)), "38": ("BZ", "Buzău", ("Buzău", 26.83, 45.15)), "39": ("BR", "Brăila", ("Brăila", 27.96, 45.27)),
     "40": ("TL", "Tulcea", ("Tulcea", 28.8, 45.18)), "41": ("CT", "Constanța", ("Constanța", 28.63, 44.18)), "42": ("CL", "Călărași", ("Călărași", 27.33, 44.2)), "43": ("IL", "Ialomița", ("Slobozia", 27.37, 44.56)), "44": ("PH", "Prahova", ("Ploiești", 26.02, 44.94)), "45": ("DB", "Dâmbovița", ("Târgoviște", 25.46, 44.93)), "46": ("GR", "Giurgiu", ("Giurgiu", 25.97, 43.9)), "47": ("TR", "Teleorman", ("Alexandria", 25.33, 43.97)), "48": ("AG", "Argeș", ("Pitești", 24.87, 44.86)), "49": ("OT", "Olt", ("Slatina", 24.36, 44.43)),
     "50": ("VL", "Vâlcea", ("Râmnicu Vâlcea", 24.37, 45.1)), "51": ("DJ", "Dolj", ("Craiova", 23.8, 44.32)), "52": ("MH", "Mehedinți", ("Drobeta-Turnu Severin", 22.66, 44.63)), "53": ("GJ", "Gorj", ("Târgu Jiu", 23.27, 45.04)), "54": ("HD", "Hunedoara", ("Deva", 22.9, 45.88)), "55": ("CS", "Caraș-Severin", ("Reșița", 21.89, 45.3)), "56": ("TM", "Timiș", ("Timișoara", 21.23, 45.75)), "57": ("AR", "Arad", ("Arad", 21.31, 46.18)), "58": ("AB", "Alba", ("Alba Iulia", 23.57, 46.07)), "59": ("BH", "Bihor", ("Oradea", 21.92, 47.05)),
     "60": ("SJ", "Sălaj", ("Zalău", 23.06, 47.18)), "61": ("SM", "Satu Mare", ("Satu Mare", 22.88, 47.79)), "62": ("MM", "Maramureș", ("Baia Mare", 23.58, 47.66)), "63": ("BN", "Bistrița-Năsăud", ("Bistrița", 24.5, 47.13)), "64": ("CJ", "Cluj", ("Cluj-Napoca", 23.6, 46.77)), "65": ("MS", "Mureș", ("Târgu Mureș", 24.56, 46.54)), "66": ("HR", "Harghita", ("Miercurea Ciuc", 25.8, 46.36)), "67": ("CV", "Covasna", ("Sfântu Gheorghe", 25.79, 45.87)), "68": ("BV", "Brașov", ("Brașov", 25.59, 45.65)), "69": ("SB", "Sibiu", ("Sibiu", 24.15, 45.79))}
ZONE = {"1": ("Bucharest and Ilfov", "1"), "3": ("The east", "32"), "4": ("The south and the sea", "41"), "5": ("The west", "56"), "6": ("The north and the middle", "64")}
POP = {"Bucharest": 1717, "Cluj-Napoca": 287, "Iași": 272, "Constanța": 264, "Timișoara": 251, "Brașov": 237, "Craiova": 234, "Galați": 218, "Oradea": 183, "Ploiești": 180, "Brăila": 155, "Arad": 145, "Pitești": 141, "Bacău": 136, "Sibiu": 134, "Târgu Mureș": 116, "Baia Mare": 108, "Buzău": 103, "Botoșani": 89, "Satu Mare": 91, "Suceava": 84, "Tulcea": 65, "Drobeta-Turnu Severin": 79}


def check():
    """the codes of libphonenumber (pip install phonenumbers) say the same: 02 and 03"""
    import importlib, pkgutil, phonenumbers.geodata as g
    for m in pkgutil.iter_modules(g.__path__):
        if m.name.startswith("data"):
            for k, v in importlib.import_module("phonenumbers.geodata." + m.name).data.items():
                if k.startswith("40"): assert C[k[3:]][1] == v["en"].removesuffix(" County"), (k, v)


if __name__ == "__main__":
    SRC, WORK, LEARN = sys.argv[1:4]; check(); id_ = {"RO-" + i: k for k, v in C.items() for i in v[0].split()}
    fs = [f for f in q.rd(f"{SRC}/adm1.geojson")["features"] if f["properties"]["adm0_a3"] == "ROU"]; assert {f["properties"]["iso_3166_2"] for f in fs} == set(id_)
    by = {}
    for f in fs: by.setdefault(id_[f["properties"]["iso_3166_2"]], []).append(make_valid(q.shape(f["geometry"])))
    json.dump({"type": "FeatureCollection", "features": [{"type": "Feature", "properties": {"id": k}, "geometry": q.mapping(unary_union([g.buffer(.0005) for g in v]).buffer(-.0005))} for k, v in by.items()]}, open(f"{WORK}/ro.json", "w")); gj = q.simplify(f"{WORK}/ro.json", "30%", WORK, "id"); G = {f["properties"]["id"]: make_valid(q.shape(f["geometry"])) for f in gj["features"]}; assert set(G) == set(C)
    view = box(14, 40, 35, 52); nb = [make_valid(q.shape(f["geometry"])).intersection(view) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] in ("HUN", "SRB", "BGR", "UKR", "MDA", "SVK", "POL", "TUR", "KOS", "MKD", "HRV", "BIH", "RUS", "GRC", "MNE")]
    code = [dict(key=k, n=n, a="021" if k == "1" else k, g=k[0], geom=G[k], city=city) for k, (_, n, city) in C.items()]
    zone = [dict(key=z, n=n, a="021" if z == "1" else z, g=z, geom=unary_union([G[k].buffer(.002) for k in C if k[0] == z]).buffer(-.002), city=C[m][2], more=[["Codes", f"02{z}0 to 02{z}9"]] if z != "1" else None) for z, (n, m) in ZONE.items()]
    D = q.write(KEY, LEARN, P, {"1": zone, "2": code}, base=dict(land=unary_union(nb).simplify(.006), names=[("Hungary", 20.75, 46.9), ("Serbia", 21.2, 44.35), ("Bulgaria", 25.4, 43.35), ("Ukraine", 25.0, 48.25), ("Moldova", 28.6, 47.1), ("Black Sea", 29.6, 44.2)], cities=[(v[2][0], v[2][1], v[2][2], POP[v[2][0]]) for v in C.values() if v[2][0] in POP]), minarea=.5)
    print(D["fit"], {k: v["b"] for k, v in D["layers"]["1"]["items"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
