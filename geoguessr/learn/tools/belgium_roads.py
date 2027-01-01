"""First digit of the N roads of Belgium: data, index and drawings of learnable-road-numbers-belgium.html (belgium-roads)
  MAPSHAPER=.../mapshaper python -X utf8 belgium_roads.py <folder with adm1.geojson and ne_10m_admin_0_countries.geojson> <empty work folder> <learn dir>       needs shapely, fonttools, brotli
Shapes: Natural Earth 1:10m, public domain. Letters on the signs: Nunito (learn/fonts, OFL). After it: natural_earth_towns.py and state_roads.py for the road map.

Sources, checked on January 1, 2027:
  digits   https://nl.wikipedia.org/wiki/Wegnummering_in_Belgi%C3%AB and https://fr.wikipedia.org/wiki/Liste_des_routes_nationales_de_la_Belgique
           The roads in the list of the federal police (https://www.inforoutes.be/pdf/nummeringwegennet.pdf) fit: N110 Mol, N303 and N318 Ypres and Ostend, N410 Maldegem, N500 Tournai, N900 and up Namur
  order    the French names of the nine provinces before 1995, as in the codes of the statistics office (NIS, https://nl.wikipedia.org/wiki/NIS-code)
  N1 to N9 from Brussels, clockwise: the same pages and https://wiki.openstreetmap.org/wiki/WikiProject_Belgium/Conventions/Highways
  sign     white number on blue with a white line around it: photo https://commons.wikimedia.org/wiki/File:N227_belgique.jpg
A road through two provinces has the digit of the one with most of it. Left out: the ring roads (R).
The line of a single road is not drawn: we have no free source for the course of these roads that we can reach."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from australia_clues import Letters, p
from shapely import make_valid
from shapely.geometry import box
from shapely.ops import unary_union

KEY = "belgium-roads"; P = q.Proj(2.4, 51.6, 150)
#       group, names in Natural Earth, name, capital, real roads, French name that gives the order
PROV = {"1": ("north", ["Antwerp"], "Antwerp", ("Antwerpen", 4.4, 51.22), "14 18 110 123", "Anvers"), "2": ("middle", ["Flemish Brabant", "Walloon Brabant", "Brussels"], "Brabant", ("Brussels", 4.35, 50.85), "21 25 210 227", "Brabant"),
        "3": ("north", ["West Flanders"], "West Flanders", ("Brugge", 3.22, 51.21), "32 33 303 318", "Flandre-Occidentale"), "4": ("north", ["East Flanders"], "East Flanders", ("Gent", 3.72, 51.05), "44 45 46 410", "Flandre-Orientale"),
        "5": ("south", ["Hainaut"], "Hainaut", ("Mons", 3.95, 50.45), "51 53 56 500", "Hainaut"), "6": ("south", ["Liege"], "Liège", ("Liège", 5.57, 50.64), "61 62 66 68", "Liège"),
        "7": ("north", ["Limburg"], "Limburg", ("Hasselt", 5.34, 50.93), "73 75 76 712", "Limbourg"), "8": ("south", ["Luxembourg"], "Luxembourg", ("Arlon", 5.82, 49.68), "82 83 84 87", "Luxembourg"), "9": ("south", ["Namur"], "Namur", ("Namur", 4.87, 50.47), "92 96 97 98", "Namur")}


def sign(L, t):  # white on blue
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 100" width="150" height="100">{p("M8,2H142Q148,2 148,8V92Q148,98 142,98H8Q2,98 2,92V8Q2,2 8,2Z", "#1f5fae", " stroke=\"#fff\" stroke-width=\"4\"")}{L.text(t, 75, 50, 52, "#fff", 118)}</svg>\n'


if __name__ == "__main__":
    SRC, WORK, LEARN = sys.argv[1:4]; img = f"{LEARN}/img/{KEY}"; os.makedirs(img, exist_ok=True); L = Letters(LEARN); id_ = {n: n.replace(" ", "_") for v in PROV.values() for n in v[1]}
    fs = [f for f in q.rd(f"{SRC}/adm1.geojson")["features"] if f["properties"]["adm0_a3"] == "BEL"]; assert {f["properties"]["name"] for f in fs} == set(id_)
    for f in fs: f["properties"] = {"id": id_[f["properties"]["name"]]}
    json.dump({"type": "FeatureCollection", "features": fs}, open(f"{WORK}/be.json", "w")); gj = q.simplify(f"{WORK}/be.json", "45%", WORK, "id"); G = {f["properties"]["id"]: make_valid(q.shape(f["geometry"])) for f in gj["features"]}
    items = []
    for k, (g, ne, n, city, nums, fr) in PROV.items():
        pics = []
        for i in nums.split(): pics.append(f"img/{KEY}/{i}.svg"); open(f"{LEARN}/{pics[-1]}", "w", encoding="utf-8", newline="\n").write(sign(L, f"N{i}"))
        geom = unary_union([G[id_[x]].buffer(.002) for x in ne]).buffer(-.002)
        items.append(dict(key=k, n=n, a=k, g=g, geom=geom, city=city, img=pics[0], pics=pics[1:], more=[["In French", fr]] + ([["Today", "Flemish Brabant, Walloon Brabant, Brussels"]] if k == "2" else [])))
    view = box(-1, 47, 11, 54); nb = unary_union([make_valid(q.shape(f["geometry"])).intersection(view) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] in ("NLD", "DEU", "FRA", "GBR", "LUX")]).simplify(.006)
    D = q.write(KEY, LEARN, P, {"1": items}, base=dict(land=nb, names=[("Netherlands", 5.5, 51.62), ("Germany", 6.75, 50.75), ("France", 3.5, 49.85), ("Luxembourg", 6.15, 49.82)],
                cities=[("Brussels", 4.35, 50.85, 1743), ("Antwerpen", 4.4, 51.22, 920), ("Liège", 5.57, 50.64, 749), ("Gent", 3.72, 51.05, 444), ("Charleroi", 4.44, 50.41, 345), ("Mons", 3.95, 50.45, 91), ("Brugge", 3.22, 51.21, 146), ("Namur", 4.87, 50.47, 106), ("Hasselt", 5.34, 50.93, 69), ("Arlon", 5.82, 49.68, 27)]), minarea=1)
    print(D["fit"], {k: v["b"] for k, v in D["layers"]["1"]["items"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
