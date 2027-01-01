"""Data and index of "Phone codes of Montenegro" (montenegro-phone).

    MAPSHAPER=.../mapshaper python -X utf8 montenegro_phone.py SRC WORK LEARN

SRC: adm1.geojson and ne_10m_admin_0_countries.geojson from Natural Earth (public domain). WORK: an empty folder. Then state_roads.py and mentions.py.
Codes: Wikipedia (en) "Telephone numbers in Montenegro" and (sr) "Списак позивних бројева у Црној Гори" (from the list of Crnogorski Telekom), and libphonenumber (Google): the same ten codes with the same municipalities in all three, compared on January 1, 2027.
Shapes: whole municipalities. Gusinje, Petnjica, Tuzi and Zeta are newer, they are inside Plav, Berane and Podgorica, with the same codes. Keys are the digits after the 0."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from shapely import make_valid
from shapely.geometry import box
from shapely.ops import unary_union

KEY = "montenegro-phone"; P = q.Proj(18.4, 43.6, 250)
#        municipalities, part of the page, main town, lon, lat
C = {"20": ("Podgorica Danilovgrad Kolašin", "2", "Podgorica", 19.26, 42.44), "30": ("Bar Ulcinj", "1", "Bar", 19.1, 42.09), "31": ("Herceg_Novi", "1", "Herceg Novi", 18.54, 42.45), "32": ("Kotor Tivat", "1", "Kotor", 18.77, 42.42), "33": ("Budva", "1", "Budva", 18.84, 42.29),
     "40": ("Nikšic Plužine Šavnik", "2", "Nikšić", 18.94, 42.77), "41": ("Cetinje", "2", "Cetinje", 18.91, 42.39), "50": ("Bijelo_Polje Mojkovac", "3", "Bijelo Polje", 19.75, 43.04), "51": ("Berane Plav Rožaje Andrijevica", "3", "Berane", 19.87, 42.84), "52": ("Pljevlja Žabljak", "3", "Pljevlja", 19.36, 43.36)}
CITIES = [("Podgorica", 19.26, 42.44, 150), ("Nikšić", 18.94, 42.77, 57), ("Pljevlja", 19.36, 43.36, 19), ("Bijelo Polje", 19.75, 43.04, 15), ("Bar", 19.1, 42.09, 14), ("Cetinje", 18.91, 42.39, 14), ("Budva", 18.84, 42.29, 13), ("Herceg Novi", 18.54, 42.45, 11), ("Berane", 19.87, 42.84, 11), ("Kotor", 18.77, 42.42, 1)]


def check():
    L = q.phone_codes("382"); assert {k if k != "2" else "20" for k in L} == set(C)
    for k, n in (("2", "Danilovgad/Kolasin/Podgorica"), ("30", "Bar/Ulcinj"), ("32", "Kotor/Tivat"), ("40", "Niksic/Pluzine/Savnik"), ("50", "Bijelo Polje/Mojkovac"), ("52", "Pljevlja/Zabljak")): assert L[k] == n, (k, L[k])


if __name__ == "__main__":
    SRC, WORK, LEARN = sys.argv[1:4]; check(); M = {f["properties"]["name"]: make_valid(q.shape(f["geometry"])) for f in q.rd(f"{SRC}/adm1.geojson")["features"] if f["properties"]["adm0_a3"] == "MNE"}
    by = {k: [M.pop(n.replace("_", " ")) for n in v[0].split()] for k, v in C.items()}; assert not M, M; G = q.join(by, WORK, "60%")
    view = box(14, 39, 24, 47); nb = [make_valid(q.shape(f["geometry"])).intersection(view) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] in ("BIH", "HRV", "SRB", "KOS", "ALB", "ITA", "MKD", "GRC")]
    code = [dict(key=k, n=v[2], a="0" + k, g=v[1], geom=G[k], city=v[2:]) for k, v in C.items()]
    D = q.write(KEY, LEARN, P, {"1": code}, base=dict(land=unary_union(nb).simplify(.003), names=[("Bosnia and Herzegovina", 18.35, 43.2), ("Serbia", 19.9, 43.4), ("Kosovo", 20.4, 42.65), ("Albania", 19.65, 42.15), ("Croatia", 18.2, 42.6)], cities=CITIES), minarea=.5)
    print(D["fit"], {k: v["b"] for k, v in D["layers"]["1"]["items"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
