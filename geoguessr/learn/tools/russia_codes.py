"""Russia: phone area codes (russia-phone). The codes follow the regions, five regions are split between two codes.

    python russia_codes.py <workdir> <learn dir>          MAPSHAPER env = mapshaper binary

Reads from workdir:
  ru_dl/gb/a1.geojson, a2.geojson   regions and districts of 2017, geoBoundaries RUS ADM1 and ADM2 (OpenStreetMap, Wambacher, ODbL), the simplified files
                                    https://www.geoboundaries.org/api/current/gbOpen/RUS/ADM1/
  ru_dl/codes.json                  regions with their codes, cities, Russian names. From order 75 of 31 January 2022 of the Ministry of Digital Development (table 6)
                                    https://sudact.ru/law/prikaz-mintsifry-rossii-ot-31012022-n-75/ and for the towns the lists of Rostelecom and Russian Wikipedia
  geo_dl/ne_10m_admin_0_countries.geojson   Natural Earth, for the neighbors (public domain)
Crimea, Sevastopol and the other occupied parts of Ukraine are not part of the quiz, they are drawn as a neighbor."""
import sys, os, json, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from maplib import merc
from shapely import make_valid
from shapely.affinity import translate
from shapely.geometry import box, Point
from shapely.ops import unary_union
sys.stdout.reconfigure(encoding="utf-8")
W, OUT = sys.argv[1:3]; at = lambda n: os.path.join(W, n).replace("\\", "/")
PR = q.Proj(18.8, 78.2, 11.6); P = lambda lo, la: ((lo - PR.lon0) * PR.s, (PR.y0 - merc(la)) * PR.s)  # not rounded. the same map as in GeoGuessr. Chukotka goes on beyond 180 degrees
REG = q.rd(at("ru_dl/codes.json"))["regions"]

# regions with two codes: the districts of the second one (names of the file)
SPLIT = {"RU-KDA": ("861", "862", ["Resort Town of Sochi"]), "RU-SAM": ("846", "848", ["Tolyatti", "Zhigulyovsk", "Stavropolsky"]), "RU-VLG": ("817", "820", ["Cherepovets", "Cherepovetsky"]),
         "RU-STA": ("865", "879", ["Pyatigorsk", "Predgorny", "Mineralovodsky", "Georgiyevsk", "Georgiyevsky", "Kirovsky", "Kursky", "городской округ Ессентуки", "городской округ Железновод", "городской округ Кисловодск", "городской округ Лермонтов"]),
         "RU-TA": ("843", "855", ["Agryzsky", "Aktanyshsky", "Almetyevsky", "Aznakayevsky", "Bavlinsky", "Bugulminsky", "Leninogorsky", "Mamadyshsky", "Mendeleyevsky", "Menzelinsky", "Muslyumovsky", "Naberezhnye Chelny", "Rajon Nischnekamsk", "Sarmanovsky", "Tukayevsky", "Yelabuzhsky", "Yutazinsky", "Zainsky"])}
ONE = {"RU-MOW": "495", "RU-MOS": "496"}  # 499 is Moscow as well, 498 and some 495 are its suburbs

# first two digits: name, zone. The zones are the parts of the quiz
TWO = {"30": ("East of Lake Baikal", "sib"), "34": ("The Urals and the north behind them", "ural"), "35": ("The southern Urals", "ural"), "38": ("Western Siberia", "sib"), "39": ("Middle Siberia, up to Lake Baikal", "sib"), "40": ("Kaliningrad", "nw"),
       "41": ("Far East: Yakutia, Magadan, Kamchatka, Amur", "east"), "42": ("Far East: the Pacific side", "east"), "47": ("South of Moscow", "mid"), "48": ("Around Moscow, mostly west", "mid"), "49": ("Moscow and the regions east of it", "mid"),
       "81": ("The northwest", "nw"), "82": ("Komi and Cherepovets", "nw"), "83": ("North of the Volga bend", "volga"), "84": ("Along the Volga", "volga"), "85": ("Astrakhan and the east of Tatarstan", "volga"), "86": ("The south, up to the Caucasus", "south"), "87": ("The Caucasus", "south")}
GROUP = {"30": "39", "35": "34", "42": "41", "40": "81", "82": "81", "85": "84", "87": "86"}  # parts of the quiz with all three digits
BIG = {"30": "Chita", "34": "Yekaterinburg", "35": "Chelyabinsk", "38": "Novosibirsk", "39": "Krasnoyarsk", "40": "Kaliningrad", "41": "Yakutsk", "42": "Vladivostok", "47": "Voronezh", "48": "Yaroslavl", "49": "Moscow", "81": "Saint Petersburg", "82": "Syktyvkar", "83": "Nizhny Novgorod", "84": "Samara", "85": "Astrakhan", "86": "Rostov-on-Don", "87": "Makhachkala"}


def ms(*a): subprocess.run([os.environ.get("MAPSHAPER") or "mapshaper", *a], check=True, shell=os.name == "nt")
def east(g): # what lies beyond 180 degrees goes to the right end of the map
    g = make_valid(g); g = unary_union([p for x in getattr(g, "geoms", [g]) for p in q._polys(x)]); a, b = g.intersection(box(-180, -90, 0, 90)), g.intersection(box(0, -90, 180, 90)); return unary_union([b, translate(a, 360)]) if not a.is_empty else g


# 1. every district gets the code of its region, or the second one. One simplification for all: common borders stay common
A1 = {f["properties"]["shapeISO"]: make_valid(q.shape(f["geometry"])) for f in q.rd(at("ru_dl/gb/a1.geojson"))["features"]}; assert set(A1) == {r["iso"] for r in REG}
CODE = {r["iso"]: ONE.get(r["iso"]) or SPLIT.get(r["iso"], [r["codes"][0]["code"]])[0] for r in REG}; F = []; used = {k: set() for k in SPLIT}
PTS = [(f["properties"]["shapeName"], make_valid(q.shape(f["geometry"]))) for f in q.rd(at("ru_dl/gb/a2.geojson"))["features"]]
for k, g in A1.items():
    if k in SPLIT:
        a, b, names = SPLIT[k]; pts = [(n, d) for n, d in PTS if g.contains(d.representative_point())]; hit = [(n, d) for n, d in pts if any(n == x or n == x + " District" or n.startswith(x + " (") for x in names)]
        assert len(hit) == len(names), (k, set(names) - {n.replace(" District", "") for n, _ in hit}); second = make_valid(unary_union([d.buffer(1e-4) for _, d in hit])).intersection(g); F += [(b, k, second), (a, k, g.difference(second))]
    else: F.append((CODE[k], k, g))
def polys(g): return q.project(q.MultiPolygon([p for p in q._polys(east(g)) if p.area > 1e-5]), P)  # in units of the map from here on
json.dump(dict(type="FeatureCollection", features=[dict(type="Feature", properties=dict(c=c, r=r), geometry=q.mapping(polys(g))) for c, r, g in F]), open(at("ru_dl/raw.json"), "w"))
ms(at("ru_dl/raw.json"), "-snap", "interval=0.01", "-clean", "-filter-islands", "min-area=9", "-simplify", "weighted", "interval=0.85", "keep-shapes", "-clean", "-o", at("ru_dl/one.json"), "format=geojson", "precision=0.0001")
S = [(f["properties"]["c"], f["properties"]["r"], q.shape(f["geometry"]).buffer(0)) for f in q.rd(at("ru_dl/one.json"))["features"]]; TOP = box(-99, P(0, 77.9)[1], 5000, 5000)  # without Franz Josef Land and Severnaya Zemlya
def join(gs): return q.MultiPolygon([p for p in q._polys(unary_union([g.buffer(5e-3, join_style=2) for g in gs]).buffer(-5e-3, join_style=2).intersection(TOP)) if p.area > 2.5])
G3 = {c: join([g for k, _, g in S if k == c]) for c in dict.fromkeys(k for k, _, _ in S)}; G2 = {t: join([g for c, g in G3.items() if c[:2] == t]) for t in TWO}; land = unary_union(list(G3.values()))
assert {c[:2] for c in G3} == set(TWO) and len(G3) == 87; print(len(G3), "codes with three digits,", len(TWO), "with two")

# 2. names: the town that gives the code, then the other big ones
NAME = {"Republic of Karelia": "Karelia", "Republic of Adygea": "Adygea", "Kemerovo Oblast (Kuzbass)": "Kemerovo Oblast", "Khanty-Mansi Autonomous Okrug (Yugra)": "Khanty-Mansi", "Yamalo-Nenets Autonomous Okrug": "Yamalo-Nenets", "Sakha Republic (Yakutia)": "Yakutia (Sakha)", "Chukotka Autonomous Okrug": "Chukotka", "Nenets Autonomous Okrug": "Nenets", "North Ossetia-Alania": "North Ossetia", "Jewish Autonomous Oblast": "Jewish Autonomous Oblast"}
ALSO = {"495": [["Also", "499. Suburbs use 495 too"]], "496": [["Also", "498, close to Moscow"]]}
FIRST = {"496": ["Podolsk", "Kolomna", "Elektrostal"], "813": ["Gatchina"], "818": ["Arkhangelsk", "Severodvinsk", "Naryan-Mar"]}
C = {}; three = []; spot = lambda t: P(C[t][0] + (360 if C[t][0] < 0 else 0), C[t][1])
for r in REG:
    for c in r["codes"]:
        for x in c["cities"]: C.setdefault(x["name"], (x["lon"], x["lat"], x["population"], x["name_ru"], x["code"]))
    a = r["admin_center"]; C.setdefault(a["name"], (a["lon"], a["lat"], a["population"], a["name_ru"], ""))
for k in sorted(G3):
    rs = [r for r in REG if k in {c["code"] for c in r["codes"]} and CODE[r["iso"]][:3] == k or r["iso"] in SPLIT and k in SPLIT[r["iso"]][:2]]; cs = [c for r in rs for c in r["codes"] if c["code"] == k]
    towns = FIRST.get(k) or list(dict.fromkeys(x["name"] for c in cs for x in sorted(c["cities"], key=lambda x: (x["name"] != c["main_city"], -x["population"]))))
    towns = [t for t in towns if G3[k].distance(Point(spot(t))) < 4][:3]; m = towns[0]
    assert rs and towns, k; more = [["Region" if len(rs) == 1 else "Regions", ", ".join(NAME.get(r["name"], r["name"]) for r in rs)], ["On signs", C[m][3]], *ALSO.get(k, [])]
    three.append(dict(key=k, n=", ".join(towns), g=GROUP.get(k[:2], k[:2]), geom=G3[k], city=(m, *spot(m)), more=more)); print(k, three[-1]["n"], more)
two = [dict(key=k, n=n, g=z, geom=G2[k], city=(BIG[k], *spot(BIG[k]))) for k, (n, z) in TWO.items()]

# 3. the background: all other land
near = unary_union([east(q.shape(f["geometry"])).intersection(box(-30, -12, 230, 82)) for f in q.rd(at("geo_dl/ne_10m_admin_0_countries.geojson"))["features"] if f["properties"]["ADM0_A3"] != "GRL"])
near = near.intersection(unary_union([box(-30, -12, 62, 60), box(60, -12, 230, 56), box(-30, 50, 32, 82), box(186, 50, 230, 82)])); back = q.project(near, P).buffer(0).simplify(1.8).buffer(0).difference(land.buffer(.1)); back = q.MultiPolygon([p for p in q._polys(back) if p.area > 60 and p.buffer(-.7).area > 0])
names = [("Finland", 25.8, 63.5), ("Ukraine", 31.5, 49.2), ("Kazakhstan", 67, 48.3), ("Mongolia", 103, 46.8), ("China", 104, 36.5), ("Belarus", 27.9, 53.4), ("Georgia", 43.4, 42.1), ("Japan", 138.0, 36.4)]
print("cities", len(C), "land parts", len(back.geoms))
cities = [(n, *spot(n), v[2] / 1000) for n, v in C.items() if v[2]]
names = [(n, *P(x, y)) for n, x, y in names]
D = q.write("russia-phone", OUT, lambda x, y: (x, y), {"2": two, "3": three}, base=dict(land=back, names=names, cities=cities), thumb="2", minarea=2.5); print("fit", D["fit"], {k: v["c"] for k, v in list(D["layers"]["3"]["items"].items())[:3]})
