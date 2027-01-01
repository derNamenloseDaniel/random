"""Data and index of "Phone codes of Bangladesh" (bangladesh-phone): the first digit of the old area codes.

    MAPSHAPER=.../mapshaper python -X utf8 bangladesh_phone.py SRC WORK LEARN

SRC: adm1.geojson and ne_10m_admin_0_countries.geojson from Natural Earth (public domain). WORK: an empty folder. Then state_roads.py and mentions.py.
Codes: Wikipedia (en) "Telephone numbers in Bangladesh", old area codes with their districts, and the 254 codes with their towns in libphonenumber (Google): 54 codes of districts are the same in both, compared on January 2, 2027.
They differ for Magura (0611 and 0488) and Gopalganj (02 and 0668): these two codes are not asked. Since 2020 every landline gets a new number with 02 in front (Wikipedia; The Business Standard, search excerpt).
Shapes: Natural Earth has only the divisions. Inside a division every place has the first digit of the nearest town in SEAT (GeoNames, CC BY 4.0), so the lines inside are not exact."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from shapely import make_valid
from shapely.geometry import box
from shapely.ops import unary_union

KEY = "bangladesh-phone"; P = q.Proj(88.0, 26.65, 130)
#       name, main town, lon, lat, codes of the districts that stand in both lists
Z = {"2": ("Dhaka", ("Dhaka", 90.41, 23.76), ""), "3": ("Chattogram", ("Chattogram", 91.83, 22.34), "031 0321 0331 0341 0351 0361 0371 0381"), "4": ("Khulna and Barishal", ("Khulna", 89.56, 22.81), "041 0421 0431 0441 0451 0461 0468 0471 0481 0491 0498"),
     "5": ("Rangpur and Bogura", ("Rangpur", 89.25, 25.75), "051 0521 0531 0541 0551 0561 0568 0571 0581 0591"), "6": ("Around Dhaka", ("Faridpur", 89.84, 23.61), "0631 0641 0651 0661 0691"), "7": ("Rajshahi and Kushtia", ("Rajshahi", 88.6, 24.37), "071 0721 0731 0741 0751 0761 0771 0781 0791"),
     "8": ("Sylhet and Cumilla", ("Sylhet", 91.87, 24.9), "081 0821 0831 0841 0851 0861 0871"), "9": ("Mymensingh", ("Mymensingh", 90.41, 24.76), "091 0921 0931 0941 0951 0981")}
WHOLE = {"Barisal": "4", "Rangpur": "5", "Sylhet": "8"}
SEAT = {"Chittagong": {"3": [(91.83, 22.34), (92.3, 20.86), (91.45, 22.51), (90.85, 23.1), (91.98, 22.3), (91.4, 23.01), (90.77, 23.04), (91.51, 23.02), (91.97, 23.11), (92.22, 22.2), (91.92, 22.54), (90.83, 22.94), (92.01, 21.44), (92.05, 22.08), (91.1, 22.82), (92.2, 22.65), (91.57, 22.78), (90.96, 23.05), (91.25, 22.95)],
                       "8": [(91.19, 23.46), (91.12, 23.24), (90.65, 23.23), (90.86, 23.25), (91.11, 23.96), (90.97, 23.89), (91.31, 23.22), (90.72, 23.53), (91.2, 24.1)]},
        "Khulna": {"4": [(89.56, 22.81), (89.17, 23.54), (89.21, 23.17), (89.14, 23.41), (89.42, 23.49), (89.5, 23.16), (88.91, 23.35), (89.07, 22.71), (89.79, 22.66), (89.25, 23.68), (89.6, 22.3)], "7": [(89.12, 23.9), (88.99, 24.02), (88.84, 23.64), (88.63, 23.76), (88.95, 23.76), (88.78, 23.6), (88.82, 23.42), (89.28, 23.8)]},
        "Rajshahi": {"5": [(89.37, 24.85), (89.32, 25.0), (89.42, 24.66), (89.03, 25.1), (89.57, 24.88), (89.54, 24.68)], "7": [(88.6, 24.37), (88.95, 24.8), (88.99, 24.41), (89.24, 24.01), (89.71, 24.46), (88.27, 24.59), (89.6, 24.18), (89.63, 24.08), (89.07, 24.13), (89.14, 24.5), (89.53, 24.5), (88.87, 25.15), (88.7, 25.05), (89.65, 24.64), (89.37, 24.43)]},
        "Dhaka": {"2": [(90.41, 23.71), (90.4, 23.89), (90.5, 23.61), (90.3, 23.8)], "6": [(89.84, 23.61), (89.64, 23.76), (90.0, 23.86), (90.21, 23.17), (90.35, 23.22), (89.83, 23.01), (89.9, 22.9), (90.53, 23.5), (90.72, 23.92), (90.14, 23.59), (90.42, 24.03), (90.21, 24.07), (90.47, 24.2), (90.57, 24.1), (90.64, 23.7), (90.21, 23.91), (90.7, 24.13), (90.87, 23.97), (89.84, 23.97)],
                  "9": [(90.41, 24.76), (89.95, 24.92), (90.02, 25.02), (90.73, 24.88), (90.78, 24.44), (89.92, 24.25), (90.1, 24.13), (89.88, 24.06), (90.17, 24.32), (90.56, 24.43), (90.98, 24.05), (90.95, 24.22), (90.38, 24.38), (91.11, 24.28), (90.26, 24.76), (89.83, 24.75)]}}
CITIES = [("Dhaka", 90.41, 23.71, 10356), ("Chattogram", 91.83, 22.34, 3920), ("Khulna", 89.56, 22.81, 1342), ("Rajshahi", 88.6, 24.37, 700), ("Cumilla", 91.19, 23.46, 389), ("Sylhet", 91.87, 24.9, 237), ("Rangpur", 89.25, 25.75, 343), ("Mymensingh", 90.41, 24.76, 225), ("Barishal", 90.37, 22.7, 202), ("Jashore", 89.21, 23.17, 243), ("Bogura", 89.37, 24.85, 210), ("Cox's Bazar", 92.01, 21.44, 253), ("Faridpur", 89.84, 23.61, 112), ("Dinajpur", 88.64, 25.63, 206), ("Kushtia", 89.12, 23.9, 136), ("Tangail", 89.92, 24.25, 180), ("Noakhali", 91.1, 22.82, 107), ("Pabna", 89.24, 24.01, 186)]


def check():
    L = q.phone_codes("880")
    for k, v in Z.items():
        for c in v[2].split(): assert c[1] == k and any(l.startswith(c[1:]) or c[1:].startswith(l) for l in L), c
    print(sum(len(v[2].split()) for v in Z.values()), "codes in both lists")


if __name__ == "__main__":
    SRC, WORK, LEARN = sys.argv[1:4]; check(); M = {f["properties"]["name"]: make_valid(q.shape(f["geometry"])) for f in q.rd(f"{SRC}/adm1.geojson")["features"] if f["properties"]["adm0_a3"] == "BGD"}
    by = {k: [] for k in Z}
    for n, k in WHOLE.items(): by[k].append(M.pop(n))
    for n, s in SEAT.items():
        for k, g in q.nearest([(k, *p) for k, ps in s.items() for p in ps], M.pop(n)).items(): by[k].append(g)
    assert not M, M; G = {k: q.MultiPolygon([p for p in q._polys(g) if p.area > .001]) for k, g in q.join(by, WORK, "30%").items()}
    view = box(80, 15, 101, 32); nb = [make_valid(q.shape(f["geometry"])).intersection(view) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] in ("IND", "MMR", "NPL", "BTN", "CHN")]
    code = [dict(key=k, n=v[0], a="0" + k, g=k, geom=G[k], city=v[1]) for k, v in Z.items()]
    D = q.write(KEY, LEARN, P, {"1": code}, base=dict(land=unary_union(nb).simplify(.006), names=[("India", 87.9, 23.2), ("India", 91.3, 25.7), ("Myanmar", 93.05, 21.3), ("Bay of Bengal", 90.3, 21.3)], cities=CITIES), minarea=1)
    D["codes"] = {k: " ".join(v[2].split()) for k, v in Z.items()}  # real codes, for the questions
    q.write_js(f"{LEARN}/data/{KEY}.js", "window.LEARN_DATA", D); print(D["fit"], {k: (len(G[k].geoms), v["b"]) for k, v in D["layers"]["1"]["items"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
