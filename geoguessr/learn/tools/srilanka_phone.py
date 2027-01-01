"""Data and index of "Phone codes of Sri Lanka" (srilanka-phone).

    MAPSHAPER=.../mapshaper python -X utf8 srilanka_phone.py SRC WORK LEARN

SRC: adm1.geojson and ne_10m_admin_0_countries.geojson from Natural Earth (public domain). WORK: an empty folder. Then state_roads.py and mentions.py.
Codes: Wikipedia (en) "Telephone numbers in Sri Lanka" with the district of each code, and libphonenumber (Google): the same 29 codes with the same towns, compared on January 2, 2027. Only Kandy differs: 081 in Wikipedia and on the page of the city, 82 in libphonenumber.
Kilinochchi and Mullaitivu stand in neither list: 021, from the numbers of the district offices on https://dgi.gov.lk/divisions/district-media-units (search excerpt), which also have the same codes as Wikipedia for 10 other districts.
Shapes: whole districts. Seven districts have two or three codes: there every place has the code of the nearest town in SEAT (own work; 011 in the south of Gampaha: Wikipedia, pages of Kelaniya, Kadawatha and Ragama). Keys are the digits after the 0."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from shapely import make_valid
from shapely.geometry import box
from shapely.ops import unary_union

KEY = "srilanka-phone"; P = q.Proj(79.4, 9.95, 190)
#        districts, part of the page, main town, lon, lat, thousands of people
C = {"11": ("", "2", "Colombo", 79.86, 6.93, 648), "21": ("Yāpanaya|Kilinŏchchi|Mulativ", "1", "Jaffna", 80.01, 9.67, 169), "23": ("Mannārama", "1", "Mannar", 79.91, 8.98, 36), "24": ("Vavuniyāva", "1", "Vavuniya", 80.5, 8.75, 60), "25": ("Anurādhapura", "1", "Anuradhapura", 80.41, 8.31, 60), "26": ("Trikuṇāmalaya", "1", "Trincomalee", 81.23, 8.58, 108), "27": ("Pŏḷŏnnaruva", "1", "Polonnaruwa", 81.0, 7.94, 13),
     "31": ("", "2", "Negombo", 79.84, 7.21, 137), "32": ("Puttalama", "2", "Chilaw", 79.8, 7.58, 24), "33": ("", "2", "Gampaha", 79.99, 7.09, 9), "34": ("", "2", "Kalutara", 79.96, 6.58, 37), "35": ("Kægalla", "2", "Kegalle", 80.34, 7.25, 17), "36": ("", "2", "Avissawella", 80.21, 6.95, 10), "37": ("Kuruṇægala", "2", "Kurunegala", 80.37, 7.48, 28), "38": ("", "2", "Panadura", 79.9, 6.71, 33),
     "41": ("Mātara", "3", "Matara", 80.54, 5.95, 76), "45": ("Ratnapura", "3", "Ratnapura", 80.4, 6.69, 47), "47": ("Hambantŏṭa", "3", "Hambantota", 81.12, 6.12, 11), "91": ("Gālla", "3", "Galle", 80.21, 6.05, 93),
     "51": ("", "4", "Hatton", 80.6, 6.89, 15), "52": ("", "4", "Nuwara Eliya", 80.78, 6.97, 27), "54": ("", "4", "Nawalapitiya", 80.53, 7.05, 13), "55": ("Mŏṇarāgala", "4", "Badulla", 81.06, 6.98, 47), "57": ("", "4", "Bandarawela", 80.99, 6.83, 8), "81": ("", "4", "Kandy", 80.63, 7.29, 111),
     "63": ("", "5", "Ampara", 81.68, 7.3, 43), "65": ("Maḍakalapuva", "5", "Batticaloa", 81.69, 7.71, 86), "66": ("Mātale", "5", "Matale", 80.62, 7.47, 36), "67": ("", "5", "Kalmunai", 81.83, 7.41, 100)}
SEAT = {"Kŏḷamba": {"11": [(79.86, 6.93), (79.93, 6.85), (79.88, 6.77), (80.0, 6.84)], "36": [(80.21, 6.95)]}, "Gampaha": {"11": [(79.92, 6.96), (79.95, 7.0), (79.92, 7.03)], "31": [(79.84, 7.21)], "33": [(79.99, 7.09), (80.1, 7.14)]},
        "Kaḷutara": {"34": [(79.96, 6.58), (79.98, 6.48)], "38": [(79.9, 6.71)]}, "Mahanuvara": {"54": [(80.53, 7.05)], "81": [(80.63, 7.29)]}, "Nuvara Ĕliya": {"51": [(80.6, 6.89), (80.63, 6.92)], "52": [(80.78, 6.97)]},
        "Badulla": {"55": [(81.06, 6.98)], "57": [(80.99, 6.83)]}, "Ampāra": {"63": [(81.68, 7.3)], "67": [(81.83, 7.41)]}}


def check():
    L = q.phone_codes("94"); assert {k if k != "82" else "81" for k in L} == set(C), set(L) ^ set(C)
    for k, v in C.items(): assert v[2] in L["82" if k == "81" else k], (k, v[2])


if __name__ == "__main__":
    SRC, WORK, LEARN = sys.argv[1:4]; check(); M = {f["properties"]["name"]: make_valid(q.shape(f["geometry"])) for f in q.rd(f"{SRC}/adm1.geojson")["features"] if f["properties"]["adm0_a3"] == "LKA"}
    by = {k: [M.pop(n) for n in v[0].split("|") if n] for k, v in C.items()}
    for n, s in SEAT.items():
        for k, g in q.nearest([(k, *p) for k, ps in s.items() for p in ps], M.pop(n)).items(): by[k].append(g)
    assert not M, M; G = {k: q.MultiPolygon([p for p in q._polys(g) if p.area > .0004]) for k, g in q.join(by, WORK, "45%").items()}
    view = box(72, 2, 88, 16); nb = [make_valid(q.shape(f["geometry"])).intersection(view) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] == "IND"]
    code = [dict(key=k, n=v[2], a="0" + k, g=v[1], geom=G[k], city=v[2:5]) for k, v in C.items()]
    D = q.write(KEY, LEARN, P, {"1": code}, base=dict(land=unary_union(nb).simplify(.005), names=[("India", 79.1, 9.9)], cities=[v[2:] for v in C.values()]), minarea=.4)
    print(D["fit"], {k: v["b"] for k, v in D["layers"]["1"]["items"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
