"""First letter of the pole plates of Taiwan: data, index and drawings of learnable-pole-letters-taiwan.html (taiwan-poles)
  python -X utf8 taiwan_poles.py <folder with adm1.geojson> <learn dir>       needs shapely, fonttools, brotli
Shapes: Natural Earth 1:10m, public domain. Letters on the plates: Nunito (learn/fonts, OFL). After it: state_roads.py for the road map.

The grid is calculated here from its definition, nothing is traced from a map: blocks of 80 x 50 km in the old grid of Taiwan (TWD67, TM2, central meridian 121, Penghu 119), one letter each.
Every fact has two sources, checked on January 1, 2027:
  corner of each block  three programs that convert the codes, all with the same table (tpc2wgs84.js of roadkilltaiwan, TaipowerCRS.kt of mapstew, grid.ts of wemee on GitHub, read as search excerpts)
  the rule              https://wiki.osgeo.org/wiki/Taiwan_Power_Company_grid and https://www.jidanni.org/geo/taipower/howto.html (search excerpts), https://news.ltn.com.tw/news/life/paper/377790 (25 blocks, no I)
  islands               X, Y Penghu, Z Kinmen, S Matsu: OSGeo wiki and the same programs
Checked against examples of others: E3264 and H3064 (Taichung, Nantou, Hualien), K at the coast between Yunlin and Chiayi, H at Puli.
                      G6227A on a photo from Wufeng, https://commons.wikimedia.org/wiki/File:Taiwan_Power_Company_Grid.jpg
  the plates            no numbers of real poles: calculated with the same table for the middle of a real town. White with red, as on that photo
Left out: U, it is only water. Z (Kinmen) and S (Matsu): the corners of their blocks are not in two sources, so there is no number to ask. They are named in the text."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from australia_clues import Letters, p
from shapely import make_valid
from shapely.geometry import Polygon, box
from shapely.ops import unary_union

KEY = "taiwan-poles"; P = q.Proj(119.2, 25.5, 165)  # the blocks are drawn whole, the coast lies on top as a line
GRID = {"A": (170, 2750), "B": (250, 2750), "C": (330, 2750), "D": (170, 2700), "E": (250, 2700), "F": (330, 2700), "G": (170, 2650), "H": (250, 2650), "J": (90, 2600), "K": (170, 2600), "L": (250, 2600), "M": (90, 2550), "N": (170, 2550), "O": (250, 2550), "P": (90, 2500), "Q": (170, 2500), "R": (250, 2500), "T": (170, 2450), "V": (170, 2400), "W": (250, 2400), "X": (275, 2614), "Y": (275, 2564)}  # southwest corner in km


def lonlat(x, y, lon0=121):
    """TWD67 TM2 (meters) to WGS84: the usual four numbers to TWD97, then back from transverse Mercator on GRS80 (Snyder)"""
    x, y = x + 807.8 + .00001549 * x + .000006521 * y, y - 248.6 + .00001549 * y + .000006521 * x
    a, e2, k = 6378137.0, .00669438002290, .9999; ep = e2 / (1 - e2); m = y / k; mu = m / (a * (1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256)); e1 = (1 - math.sqrt(1 - e2)) / (1 + math.sqrt(1 - e2))
    f = mu + (3 * e1 / 2 - 27 * e1 ** 3 / 32) * math.sin(2 * mu) + (21 * e1 ** 2 / 16 - 55 * e1 ** 4 / 32) * math.sin(4 * mu) + 151 * e1 ** 3 / 96 * math.sin(6 * mu)
    s, c, t = math.sin(f), math.cos(f), math.tan(f) ** 2; C = ep * c * c; N = a / math.sqrt(1 - e2 * s * s); R = a * (1 - e2) / (1 - e2 * s * s) ** 1.5; D = (x - 250000) / (N * k)
    lat = f - N * math.tan(f) / R * (D * D / 2 - (5 + 3 * t + 10 * C - 4 * C * C - 9 * ep) * D ** 4 / 24); lon = (D - (1 + 2 * t + C) * D ** 3 / 6) / c
    return lon0 + math.degrees(lon), math.degrees(lat)
def block(k):
    x, y = (v * 1000 for v in GRID[k]); n = 8; l = 119 if k in "XY" else 121; r = [(x + 80000 * i / n, y) for i in range(n)] + [(x + 80000, y + 50000 * i / n) for i in range(n)] + [(x + 80000 * (1 - i / n), y + 50000) for i in range(n)] + [(x, y + 50000 * (1 - i / n)) for i in range(n)]
    return Polygon([lonlat(a, b, l) for a, b in r])


def code(k, lon, lat):
    """what a plate at this place says: block, hundredths from the west, hundredths from the south, then the 100 m square and the 10 m"""
    l = 119 if k in "XY" else 121; x, y = 250000, 2600000
    for _ in range(6): a, b = lonlat(x, y, l); x += (lon - a) * 102000; y += (lat - b) * 110700
    x -= GRID[k][0] * 1000; y -= GRID[k][1] * 1000; assert 0 <= x < 80000 and 0 <= y < 50000, (k, x, y); u, v = x % 800, y % 500
    return f"{k}{int(x // 800):02}{int(y // 500):02}", f"{chr(65 + int(u // 100))}{chr(65 + int(v // 100))}{int(u % 100 // 10)}{int(v % 100 // 10)}"
#      group, name of the area, towns
L_ = {"A": ("north", "Xinfeng", [("Xinfeng", 120.983, 24.899)]), "B": ("north", "Taoyuan and Keelung", [("Taipei", 121.52, 25.047), ("Taoyuan", 121.301, 24.994), ("Keelung", 121.742, 25.128)]), "C": ("north", "Gongliao", [("Gongliao", 121.909, 25.022), ("Toucheng", 121.823, 24.859)]),
      "D": ("north", "Hsinchu and Miaoli", [("Hsinchu", 120.969, 24.807), ("Miaoli", 120.82, 24.56)]), "E": ("north", "Yilan", [("Yilan", 121.753, 24.757), ("Luodong", 121.767, 24.677)]), "F": ("north", "Su'ao", [("Su'ao", 121.845, 24.595)]),
      "G": ("middle", "Taichung and Changhua", [("Taichung", 120.682, 24.144), ("Changhua", 120.542, 24.076), ("Puli", 120.967, 23.966)]), "H": ("middle", "Hualien and Taroko", [("Hualien", 121.606, 23.977), ("Lishan", 121.252, 24.255)]), "J": ("middle", "Kouhu", [("Kouhu", 120.18, 23.583)]), "K": ("middle", "Yunlin and Nantou", [("Douliu", 120.543, 23.708), ("Nantou", 120.684, 23.91), ("Huwei", 120.431, 23.708)]), "L": ("middle", "Fenglin and Guangfu", [("Fenglin", 121.452, 23.745), ("Guangfu", 121.423, 23.669)]),
      "M": ("south", "Budai", [("Budai", 120.167, 23.378)]), "N": ("south", "Chiayi and Alishan", [("Chiayi", 120.441, 23.479), ("Xinying", 120.316, 23.308)]), "O": ("south", "Yuli and Chenggong", [("Yuli", 121.312, 23.334), ("Chenggong", 121.373, 23.1)]), "P": ("south", "Tainan", [("Tainan", 120.205, 22.995)]), "Q": ("south", "Kaohsiung and Pingtung", [("Kaohsiung", 120.302, 22.639), ("Pingtung", 120.486, 22.669)]), "R": ("south", "Taitung", [("Taitung", 121.146, 22.755)]),
      "T": ("south", "Donggang and Fangliao", [("Donggang", 120.449, 22.465), ("Fangliao", 120.593, 22.365)]), "V": ("south", "Kenting", [("Hengchun", 120.744, 22.003)]), "W": ("south", "Orchid Island", [("Lanyu", 121.555, 22.03)]),
      "X": ("penghu", "Northern Penghu", [("Jibei", 119.61, 23.735)]), "Y": ("penghu", "Southern Penghu", [("Magong", 119.566, 23.565), ("Huxi", 119.66, 23.583)])}


def plate(L, a, b):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 190 118" width="190" height="118"><rect x="2" y="2" width="186" height="114" rx="6" fill="#f7f7f2" stroke="#9aa0a4" stroke-width="2"/>{"".join(f"""<circle cx="{x}" cy="{y}" r="3" fill="#9aa0a4"/>""" for x, y in ((11, 11), (179, 11), (11, 107), (179, 107)))}{L.text(a, 95, 34, 41, "#c8202c", 158)}{L.text(b, 95, 84, 41, "#c8202c", 158)}</svg>\n'


if __name__ == "__main__":
    SRC, LEARN = sys.argv[1:3]; img = f"{LEARN}/img/{KEY}"; os.makedirs(img, exist_ok=True); L = Letters(LEARN); assert set(L_) == set(GRID); x, y = lonlat(170000 + 62 * 800, 2650000 + 27 * 500); assert math.hypot(x - 120.70, y - 24.06) < .03  # G6227 on the photo stands in Wufeng
    fs = [f for f in q.rd(f"{SRC}/adm1.geojson")["features"] if f["properties"]["adm0_a3"] == "TWN"]; land = unary_union([make_valid(q.shape(f["geometry"])) for f in fs]).intersection(box(119, 21, 123, 26)).simplify(.002)
    china = unary_union([make_valid(q.shape(f["geometry"])) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] == "CHN"]).intersection(box(117, 23, 121, 27)).simplify(.005)
    G = {k: block(k) for k in GRID}; west = box(119, 23, max(G[k].bounds[2] for k in "XY"), 24)  # Penghu has a grid of its own, it lies over the empty west of J and M
    for k in "JM": G[k] = G[k].difference(west)
    items = []
    for k, (g, n, towns) in L_.items():
        pics = []
        for t, x, y in towns: a, b = code(k, x, y); assert G[k].contains(q.shape(dict(type="Point", coordinates=(x, y)))); pics.append(f"img/{KEY}/{a}.svg"); open(f"{LEARN}/{pics[-1]}", "w", encoding="utf-8", newline="\n").write(plate(L, a, b)); print(t, a, b, end="; ")
        items.append(dict(key=k, n=n, a=k, g=g, geom=G[k], city=towns[0], img=pics[0], pics=pics[1:]))
    D = q.write(KEY, LEARN, P, {"letter": items}, base=dict(land=china, lines=land.boundary, names=[("China", 119.3, 25.6)],
        cities=[("Taipei", 121.52, 25.047, 7000), ("Kaohsiung", 120.302, 22.639, 2700), ("Taichung", 120.682, 24.144, 2800), ("Tainan", 120.205, 22.995, 1850), ("Hsinchu", 120.969, 24.807, 450), ("Hualien", 121.606, 23.977, 400), ("Chiayi", 120.441, 23.479, 260), ("Taitung", 121.146, 22.755, 105), ("Yilan", 121.753, 24.757, 95), ("Puli", 120.967, 23.966, 80), ("Douliu", 120.543, 23.708, 108), ("Magong", 119.566, 23.565, 62), ("Hengchun", 120.744, 22.003, 30), ("Yuli", 121.312, 23.334, 24)]), minarea=.5)
    D["base"]["own"] = q.area_path(q.project(land, P), .5); q.write_js(f"{LEARN}/data/{KEY}.js", "window.LEARN_DATA", D)
    print("\n", D["fit"], {k: v["b"] for k, v in D["layers"]["letter"]["items"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
