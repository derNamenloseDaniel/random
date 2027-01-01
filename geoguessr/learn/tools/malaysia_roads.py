"""Letters of the state roads of Malaysia: data, index and drawings of learnable-road-letters-malaysia.html (malaysia-roads)
  MAPSHAPER=.../mapshaper python -X utf8 malaysia_roads.py <folder with adm1.geojson and ne_10m_admin_0_countries.geojson> <empty work folder> <learn dir>       needs shapely, fonttools, brotli
Shapes: Natural Earth 1:10m, public domain. Letters on the signs: Nunito (learn/fonts, OFL). After it: natural_earth_towns.py and state_roads.py for the road map.

Every fact has two sources, checked on December 31, 2026:
  letters  JKR (Public Works Department), NTJ 36/2020 "Panduan Sistem Penomboran Jalan", and https://wiki.openstreetmap.org/wiki/Malaysian_Roads_Tagging. The same in https://en.wikipedia.org/wiki/Malaysian_State_Roads_system
  numbers  https://en.wikipedia.org/wiki/List_of_state_roads_in_Malaysia. R1, K8, D6 also in a post of the ministry of works (KENALI JALAN RAYA SIRI 3), D24 on motoqar.com
  sign     photo of K 642 on Wikimedia Commons, and the drawings of the signs on Wikipedia
Left out: Sabah. Lists name SA, but only six roads have it and it has no legal basis there (Wikipedia, blogjalanraya.blogspot.com: hardly used any more). Kuala Lumpur, Putrajaya and Labuan have no state roads.
The line of a single road is not drawn: we have no free source for the course of these small roads that we can reach."""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from australia_clues import Letters, p
from shapely import make_valid
from shapely.geometry import box
from shapely.ops import linemerge, transform, unary_union

KEY = "malaysia-roads"; P = q.Proj(99.6, 7.45, 80)
_x, _y = P(108.8, 7.1); X = .45; PLACE = (X, 392 - _x * X, 40 - _y * X)  # Borneo is drawn smaller and next to the mainland: in its place the states of the mainland would be too small for a finger
def back(g):  # Borneo, moved, as if it was there in lon/lat: for what quizlib projects itself
    un = lambda x, y: (P.lon0 + x / P.s, math.degrees(2 * math.atan(math.exp(math.radians(P.y0 - y / P.s))) - math.pi / 2)); mv = lambda x, y: un(P(x, y)[0] * X + PLACE[1], P(x, y)[1] * X + PLACE[2])
    return transform(lambda x, y, z=None: tuple(zip(*(mv(a, b) for a, b in zip(x, y)))) if hasattr(x, "__iter__") else mv(x, y), g) if hasattr(g, "geom_type") else mv(*g)
#     state, group, capital, numbers of real roads, name on signs
S = {"A": ("Perak", "abcd", ("Ipoh", 101.08, 4.6), "8 21 100 119"), "B": ("Selangor", "abcd", ("Shah Alam", 101.53, 3.07), "9 27 35 14"), "C": ("Pahang", "abcd", ("Kuantan", 103.33, 3.81), "7 19 103 141"), "D": ("Kelantan", "abcd", ("Kota Bharu", 102.24, 6.12), "2 6 24 29"),
     "J": ("Johor", "first", ("Johor Bahru", 103.75, 1.48), "5 16 23 32"), "K": ("Kedah", "first", ("Alor Setar", 100.37, 6.12), "8 10 161 642"), "M": ("Malacca", "first", ("Malacca City", 102.25, 2.2), "8 25 108 144", "Melaka"),
     "N": ("Negeri Sembilan", "first", ("Seremban", 101.94, 2.73), "7 14 20 24"), "P": ("Penang", "first", ("George Town", 100.33, 5.41), "10 13 123 198", "Pulau Pinang"), "T": ("Terengganu", "first", ("Kuala Terengganu", 103.13, 5.33), "3 12 124 139"),
     "Q": ("Sarawak", "odd", ("Kuching", 110.34, 1.55), "7 14 142 171"), "R": ("Perlis", "odd", ("Kangar", 100.2, 6.44), "1 6 13")}
NE = {"Pulau Pinang": "Penang", "Melaka": "Malacca"}


def sign(L, t):
    hexagon = "M4,19L75,3 146,19V81L75,97 4,81Z"
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 100" width="150" height="100">{p(hexagon, "#f7a01b")}{p(hexagon, "none", " stroke=\"#17191e\" stroke-width=\"3\" transform=\"translate(3 2) scale(.96)\"")}{L.text(t, 75, 50, 58, "#17191e", 118)}</svg>\n'


if __name__ == "__main__":
    SRC, WORK, LEARN = sys.argv[1:4]; img = f"{LEARN}/img/{KEY}"; os.makedirs(img, exist_ok=True); L = Letters(LEARN); id_ = {v[0]: k for k, v in S.items()}
    fs = [f for f in q.rd(f"{SRC}/adm1.geojson")["features"] if f["properties"]["adm0_a3"] == "MYS"]
    for f in fs: n = f["properties"]["name"]; f["properties"] = {"id": id_.get(NE.get(n, n), "none")}
    json.dump({"type": "FeatureCollection", "features": fs}, open(f"{WORK}/my.json", "w")); gj = q.simplify(f"{WORK}/my.json", "14%", WORK, "id"); G = {f["properties"]["id"]: make_valid(q.shape(f["geometry"])) for f in gj["features"]}; assert set(G) == {*S, "none"}, list(G)
    main = {"THA": box(92, 4, 103.4, 16), "MMR": box(92, 6, 103, 16), "IDN": box(94, -8, 107, 1.4).union(box(94, 1, 104.2, 7)), "SGP": box(103, 1, 105, 2)}; borneo = box(108.7, -4.6, 119.6, 7.6); C = {f["properties"]["ADM0_A3"]: make_valid(q.shape(f["geometry"])) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] in (*main, "BRN")}
    big = lambda g, a: unary_union([p for p in q._polys(g) if p.area > a]); sabah = big(G["none"].intersection(borneo), .02); kal, bru = big(C["IDN"].intersection(borneo).difference(box(108, 2.2, 109.4, 6)), .02), C["BRN"]
    nb = [C[k].intersection(v) for k, v in main.items()]; isle = [back(g.simplify(.02)) for g in (sabah, kal, bru)]; share = lambda a, b: linemerge(q.MultiLineString([l for l in q._lines(a.boundary.intersection(b.buffer(.03)).simplify(.02))]))
    lines = [share(nb[0], nb[1]).simplify(.02), back(share(sabah, kal))]
    items = []
    for k, (n, g, city, nums, *on) in sorted(S.items()):
        pics = []
        for i in nums.split(): pics.append(f"img/{KEY}/{k}{i}.svg"); open(f"{LEARN}/{pics[-1]}", "w", encoding="utf-8", newline="\n").write(sign(L, f"{k} {i}"))
        items.append(dict(key=k, n=n, a=k, g=g, geom=G[k], city=city, img=pics[-1], pics=pics[:-1], more=[["On signs", on[0]]] if on else None))
    D = q.write(KEY, LEARN, P, {"state": items}, place={"Q": PLACE}, fit=[-6, 50, 744, 505],
                base=dict(land=unary_union([unary_union(nb).simplify(.01), G["none"].difference(borneo), *isle]), names=[("Sabah", *back((117.0, 5.3))), ("Thailand", 101.2, 6.75), ("Indonesia", *back((114.2, -1.2))), ("Indonesia", 101.4, 1.2), ("Brunei", *back((113.7, 5.35))), ("Singapore", 104.05, 1.12)], cities=[("Kuala Lumpur", 101.69, 3.14, 1448), ("George Town", 100.33, 5.41, 2500), ("Johor Bahru", 103.76, 1.48, 875), ("Kota Bharu", 102.24, 6.12, 506), ("Kuantan", 103.33, 3.81, 366), ("Kuching", *back((110.33, 1.55)), 570), ("Kota Kinabalu", *back((116.07, 5.98)), 528)]), minarea=.8)
    D["base"]["borders"] = "".join(q.line_path(q.project(l, P)) for l in lines); q.write_js(f"{LEARN}/data/{KEY}.js", "window.LEARN_DATA", D)
    print(D["fit"], {k: v["b"] for k, v in D["layers"]["state"]["items"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
