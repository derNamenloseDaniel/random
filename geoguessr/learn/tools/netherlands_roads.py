"""Numbers of the N roads of the Netherlands: data, index and drawings of learnable-road-numbers-netherlands.html (netherlands-roads)
  MAPSHAPER=.../mapshaper python -X utf8 netherlands_roads.py <folder with adm1.geojson, ne_10m_lakes.geojson and ne_10m_admin_0_countries.geojson> <empty work folder> <learn dir>       needs shapely, fonttools, brotli
Shapes: Natural Earth 1:10m, public domain. Letters on the signs: Nunito (learn/fonts, OFL). After it: natural_earth_towns.py and state_roads.py for the road map.

Sources, checked on January 1, 2027:
  blocks   https://nl.wikipedia.org/wiki/Provinciale_weg, up to 399 also https://wiki.openstreetmap.org/wiki/The_Netherlands_road_network, the same twelve blocks from 401 on in the forum of OpenStreetMap (https://community.openstreetmap.org/t/wegclassificatie-van-binnelandse-wegen/59106); 401 to 550 and the year 1993 also on https://wegnummers.nl/nl/uitleg3.html
  roads    only numbers that exist: the lists of provincial roads per part of the country in Wikipedia (nl). Of the numbers 175 to 399 in these lists 9 of 10 are in their block, from 401 on nearly all of them
  sign     yellow field, black number: https://en.wikipedia.org/wiki/List_of_provincial_roads_in_the_Netherlands
Out of the rule: N389 and N394 to N397 are in North Brabant and Limburg, a few numbers below 350 as well. Left out: numbers up to N174 (long roads through several provinces).
The line of a single road is not drawn: we have no free source for the course of these roads that we can reach."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from australia_clues import Letters, p
from shapely import make_valid
from shapely.geometry import box
from shapely.ops import unary_union

KEY = "netherlands-roads"; P = q.Proj(3.2, 53.65, 128)
#        first, last, name, biggest city, real roads
BLOCK = {"1": (175, 250, "The west", ("Amsterdam", 4.9, 52.37), "201 207 210 225 237 242"), "2": (251, 300, "The south", ("Eindhoven", 5.48, 51.44), "254 261 270 277 281 297"),
         "3": (301, 350, "The east and Flevoland", ("Nijmegen", 5.86, 51.84), "302 309 317 337 343 348"), "4": (351, 399, "The north", ("Groningen", 6.57, 53.22), "355 359 361 366 371 381")}
#       block, first, last, name in Natural Earth, name, capital, real roads, name on signs
PROV = {"401": ("1", 430, "Utrecht", "Utrecht", ("Utrecht", 5.12, 52.09), "402 405 417"), "431": ("1", 500, "Zuid-Holland", "South Holland", ("Den Haag", 4.3, 52.07), "445 462 470 481", "Zuid-Holland"), "501": ("1", 550, "Noord-Holland", "North Holland", ("Haarlem", 4.64, 52.38), "502 508 516 522", "Noord-Holland"),
        "551": ("2", 600, "Limburg", "Limburg", ("Maastricht", 5.69, 50.85), "556 570 581 595"), "601": ("2", 650, "Noord-Brabant", "North Brabant", ("'s-Hertogenbosch", 5.31, 51.69), "605 617 629 640", "Noord-Brabant"), "651": ("2", 700, "Zeeland", "Zeeland", ("Middelburg", 3.61, 51.5), "652 659 666 673"),
        "701": ("3", 730, "Flevoland", "Flevoland", ("Lelystad", 5.47, 52.51), "702 706 710 715"), "731": ("3", 780, "Overijssel", "Overijssel", ("Zwolle", 6.09, 52.51), "733 740 751 758"), "781": ("3", 850, "Gelderland", "Gelderland", ("Arnhem", 5.91, 51.98), "782 795 814 833"),
        "851": ("4", 900, "Drenthe", "Drenthe", ("Assen", 6.56, 53.0), "853 857 862"), "901": ("4", 950, "Friesland", "Friesland", ("Leeuwarden", 5.79, 53.2), "910 913 918 924", "Fryslân"), "951": ("4", 999, "Groningen", "Groningen", ("Groningen", 6.57, 53.22), "963 973 983 996")}


def sign(L, t):  # yellow field on a blue sign
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 100" width="150" height="100">{p("M8,2H142Q148,2 148,8V92Q148,98 142,98H8Q2,98 2,92V8Q2,2 8,2Z", "#1f5fae", " stroke=\"#fff\" stroke-width=\"3\"")}{p("M17,22H133Q136,22 136,25V75Q136,78 133,78H17Q14,78 14,75V25Q14,22 17,22Z", "#ffd21f")}{L.text(t, 75, 50, 46, "#17191e", 108)}</svg>\n'


if __name__ == "__main__":
    SRC, WORK, LEARN = sys.argv[1:4]; img = f"{LEARN}/img/{KEY}"; os.makedirs(img, exist_ok=True); L = Letters(LEARN); id_ = {v[2]: k for k, v in PROV.items()}
    fs = [f for f in q.rd(f"{SRC}/adm1.geojson")["features"] if f["properties"]["adm0_a3"] == "NLD" and f["properties"]["name"] in id_]
    for f in fs: f["properties"] = {"id": id_[f["properties"]["name"]]}
    json.dump({"type": "FeatureCollection", "features": fs}, open(f"{WORK}/nl.json", "w")); gj = q.simplify(f"{WORK}/nl.json", "45%", WORK, "id"); G = {f["properties"]["id"]: make_valid(q.shape(f["geometry"])) for f in gj["features"]}; assert set(G) == set(PROV), list(G)
    lake = make_valid(q.shape(next(f for f in q.rd(f"{SRC}/ne_10m_lakes.geojson")["features"] if f["properties"]["name"] == "IJsselmeer")["geometry"])).simplify(.004); G = {k: q.MultiPolygon([x for x in q._polys(g.difference(lake)) if x.area > .0015]) for k, g in G.items()}  # the lake belongs to no block

    def pics(k, nums):
        out = []
        for n in nums.split(): out.append(f"img/{KEY}/{n}.svg"); open(f"{LEARN}/{out[-1]}", "w", encoding="utf-8", newline="\n").write(sign(L, f"N{n}"))
        return dict(img=out[0], pics=out[1:])
    prov = [dict(key=k, n=n, a=f"{k}–{b}", g=g, geom=G[k], city=city, more=[["On signs", on[0]]] if on else None, **pics(k, nums)) for k, (g, b, _, n, city, nums, *on) in PROV.items()]
    block = [dict(key=k, n=n, a=f"{a}–{b}", g=k, geom=unary_union([G[i].buffer(.002) for i, v in PROV.items() if v[0] == k]).buffer(-.002), city=city, more=[["Provinces", ", ".join(v[3] for v in PROV.values() if v[0] == k)]], **pics(k, nums)) for k, (a, b, n, city, nums) in BLOCK.items()]
    view = box(-1, 48.5, 12, 56); nb = unary_union([make_valid(q.shape(f["geometry"])).intersection(view) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] in ("BEL", "DEU", "FRA", "GBR", "LUX", "DNK")]).simplify(.006)
    D = q.write(KEY, LEARN, P, {"block": block, "province": prov}, base=dict(land=nb, names=[("Germany", 7.6, 52.2), ("Belgium", 4.6, 50.85)],
                cities=[("Amsterdam", 4.9, 52.37, 930), ("Rotterdam", 4.48, 51.92, 670), ("Den Haag", 4.3, 52.07, 560), ("Utrecht", 5.12, 52.09, 375), ("Eindhoven", 5.48, 51.44, 245), ("Groningen", 6.57, 53.22, 216), ("Maastricht", 5.69, 50.85, 122), ("Zwolle", 6.09, 52.51, 111), ("Leeuwarden", 5.79, 53.2, 91), ("Middelburg", 3.61, 51.5, 46)]), minarea=1)
    print(D["fit"], {k: v["b"] for k, v in D["layers"]["province"]["items"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
