"""First digit of the road numbers of Cambodia: data of learnable-road-numbers-cambodia.html (cambodia-roads)

    MAPSHAPER=.../mapshaper python -X utf8 cambodia_roads.py SRC LEARN       needs shapely, numpy, scipy

SRC: adm1.geojson, ne_10m_admin_0_countries.geojson and ne_roads.geojson from Natural Earth (public domain)
The rule: a road with two digits leaves the main road with its first digit. check() tests it with 20 roads: the pages of the roads, districts and provinces in the English and the Khmer Wikipedia
(Special:Export, January 2, 2027, CC BY-SA 4.0, only for facts), and reports about road works: Asian Development Bank (13), Xinhua (55), JICA (57), China Daily (62), Cambodianess (31, 33, 41), Construction & Property (76), all as search excerpts.
64 goes on from 62 (older pages have 64 for both, and 62 for a road near Prey Chhor: the first digit stays the same). Not used: 10 (new, from Koh Kong to Battambang: it breaks the rule), 8 (short, between 6 and 7), and roads with three digits: they are numbered in another way (124 is at Kampong Speu, 222 at Kampong Cham).
The areas are no official borders: digit_zones.py gives every place the digit of the roads around it. The roads follow their towns (GeoNames, CC BY 4.0) along the roads of Natural Earth."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from digit_zones import zones
from main_roads import km, net, snap
from shapely import make_valid
from shapely.geometry import Point, box
from shapely.ops import unary_union

KEY = "cambodia-roads"; P = q.Proj(102.1, 14.95, 125)
PP, SKUON, NEAK, TAKH, ODONG, TOTUENG = (104.92, 11.56), (105.07, 12.06), (105.28, 11.26), (104.95, 11.48), (104.75, 11.8), (104.67, 11.5)
SPEU, TAKEO, KAMPOT, TRACH, SISO, THOM, STUNG, CHHOR, SNUOL, KRAEK = (104.52, 11.45), (104.78, 10.99), (104.18, 10.61), (104.47, 10.56), (102.97, 13.59), (104.89, 12.71), (105.97, 13.53), (105.26, 12.06), (106.43, 12.07), (105.88, 11.79)
#      name, biggest city in the area
ROAD = {"1": ("Phnom Penh to Bavet", ("Svay Rieng", 105.8, 11.09)), "2": ("Phnom Penh to Takeo", ("Takeo", *TAKEO)), "3": ("Phnom Penh to Kampot", ("Kampot", *KAMPOT)), "4": ("Phnom Penh to Sihanoukville", ("Sihanoukville", 103.53, 10.63)),
        "5": ("Phnom Penh to Poipet", ("Battambang", 103.2, 13.1)), "6": ("Phnom Penh to Siem Reap", ("Siem Reap", 103.86, 13.36)), "7": ("Skuon to Stung Treng", ("Kampong Cham", 105.46, 11.99))}
WAY = {"1": [PP, NEAK, (105.48, 11.14), (105.8, 11.09), (106.16, 11.07)], "2": [PP, TAKH, TAKEO, (104.87, 10.64), (104.95, 10.57)], "3": [PP, (104.64, 11.3), (104.68, 11.01), (104.46, 10.84), KAMPOT, (103.82, 10.71)],
       "4": [PP, SPEU, (104.37, 11.38), (103.9, 11.09), (103.82, 10.71), (103.53, 10.63)], "5": [PP, ODONG, (104.67, 12.25), (104.46, 12.44), (104.2, 12.52), (103.92, 12.54), (103.45, 12.77), (103.2, 13.1), (103.03, 13.54), SISO, (102.56, 13.66)],
       "6": [PP, SKUON, (105.08, 12.39), THOM, (104.57, 12.94), (104.35, 13.12), (103.86, 13.36), (103.42, 13.61), SISO], "7": [SKUON, CHHOR, (105.46, 11.99), (105.66, 11.91), KRAEK, (106.18, 11.83), SNUOL, (106.02, 12.49), STUNG, (105.97, 13.91)],
       "11": [NEAK, (105.33, 11.49), (105.62, 11.9)], "21": [TAKH, (105.01, 11.36), (105.06, 11.12), (105.09, 10.96)], "31": [(104.68, 11.01), (104.56, 10.75), TRACH], "32": [KAMPOT, (104.05, 10.63)], "33": [KAMPOT, (104.32, 10.53), TRACH, (104.45, 10.43)],
       "41": [TOTUENG, (104.54, 11.15), (104.42, 10.93), (104.35, 10.73)], "48": [(103.83, 11.03), (103.75, 11.12), (103.47, 11.3), (102.98, 11.62), (102.93, 11.6)], "51": [ODONG, TOTUENG], "55": [(103.92, 12.54), (103.77, 12.35), (103.1, 12.3), (102.73, 12.15)],
       "56": [SISO, (102.96, 13.81), (103.05, 13.94), (103.1, 14.07), (103.52, 14.18)], "57": [(103.2, 13.1), (102.95, 12.87), (102.61, 12.85), (102.5, 12.93)], "61": [(104.8, 11.82), (104.93, 11.82)], "62": [(104.78, 12.8), (104.98, 13.81), (104.68, 14.35)], "64": [(104.98, 13.81), STUNG], "68": [(103.42, 13.61), (103.51, 13.83), (103.52, 14.18), (103.7, 14.43)],
       "70": [CHHOR, (105.27, 11.95)], "72": [KRAEK, (105.87, 11.66)], "73": [(105.75, 11.88), (105.85, 11.98), (105.97, 12.26)], "76": [SNUOL, (106.88, 12.19), (107.19, 12.46)], "78": [(106.0, 13.4), (106.77, 13.58), (106.99, 13.74), (107.21, 13.69), (107.35, 13.67), (107.46, 13.77)]}
CITIES = [("Phnom Penh", *PP, 2282), ("Siem Reap", 103.86, 13.36, 245), ("Battambang", 103.2, 13.1, 119), ("Sihanoukville", 103.53, 10.63, 73), ("Poipet", 102.56, 13.66, 99), ("Kampong Cham", 105.46, 11.99, 61), ("Pursat", 103.92, 12.54, 52), ("Kampong Chhnang", 104.67, 12.25, 42), ("Takeo", *TAKEO, 39), ("Svay Rieng", 105.8, 11.09, 23), ("Prey Veng", 105.33, 11.49, 33), ("Kampong Speu", *SPEU, 33), ("Koh Kong", 102.98, 11.62, 33), ("Kampot", *KAMPOT, 32), ("Kratié", 106.02, 12.49, 28), ("Stung Treng", *STUNG, 25),
          ("Kampong Thom", *THOM, 31), ("Samraong", 103.52, 14.18, 18), ("Pailin", 102.61, 12.85, 17), ("Banlung", 106.99, 13.74, 17), ("Sen Monorom", 107.19, 12.46, 10), ("Tbeng Meanchey", 104.98, 13.81, 24), ("Bavet", 106.13, 11.07, 20)]


def check():
    """every road with two digits starts on the main road with its first digit, or ends there"""
    for n, l in WAY.items():
        if len(n) > 1 and n != "64": d = min(km(l[i], c) for i in (0, -1) for a, b in zip(WAY[n[0]], WAY[n[0]][1:]) for c in [(a[0] + (b[0] - a[0]) * t / 40, a[1] + (b[1] - a[1]) * t / 40) for t in range(41)]); assert d < 16, (n, d)
    print(sum(len(n) > 1 for n in WAY), "roads with two digits, all of them leave the main road with their first digit")


if __name__ == "__main__":
    SRC, LEARN = sys.argv[1:3]; check(); land = unary_union([make_valid(q.shape(f["geometry"])).buffer(.001) for f in q.rd(f"{SRC}/adm1.geojson")["features"] if f["properties"]["adm0_a3"] == "KHM"]).buffer(-.001); G = net(f"{SRC}/ne_roads.geojson", (102, 10, 108, 15)); way = {}
    for n, l in WAY.items():
        s, far = snap(G, l, 6, 1.3); a, b = (sum(km(x, y) for x, y in zip(v, v[1:])) for v in (s, l)); way[n] = s if a < 1.3 * b and s[0] != s[-1] and a > .8 * b else l; print(n, round(a), "km, straight", round(b), "not on a road", round(far), "" if way[n] is s else "LINE")
    pts = []
    for n, l in way.items():
        for a, b in zip(l, l[1:]): m = max(1, round(km(a, b) / 2)); pts += [(n[0], a[0] + (b[0] - a[0]) * i / m, a[1] + (b[1] - a[1]) * i / m) for i in range(m + 1)]
    Z, right = zones(pts, land, step=3, near=12, crumb=.12, smooth=2); print({d: round(float(v), 2) for d, v in right.items()})
    items = [dict(key=k, n=n, g=k, geom=Z[k], city=city) for k, (n, city) in ROAD.items()]
    for n, x, y, _ in CITIES: print(n, [j for j in Z if Z[j].buffer(.003).contains(Point(x, y))], end="; ")
    view = box(96, 6, 114, 20); nb = [make_valid(q.shape(f["geometry"])).intersection(view) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] in ("THA", "VNM", "LAO", "MYS", "MMR")]
    D = q.write(KEY, LEARN, P, {"1": items}, base=dict(land=unary_union(nb).simplify(.006), names=[("Thailand", 103.2, 14.75), ("Laos", 105.95, 14.72), ("Vietnam", 107.3, 11.6), ("Gulf of Thailand", 102.75, 10.6)], cities=CITIES), minarea=1)
    num = sorted(way, key=lambda n: (len(n), n)); D["ways"] = {n: q.line_path(q.project(q.MultiLineString([way[n]]), P).simplify(.5)) for n in num}  # drawn after an answer, and all of them with an open area
    D["roads"] = {k: " ".join(n for n in num if n[0] == k) for k in ROAD}  # real numbers, for the questions
    q.write_js(f"{LEARN}/data/{KEY}.js", "window.LEARN_DATA", D); print(D["fit"], D["roads"], os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
