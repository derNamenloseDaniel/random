"""Numbers of the roads of Israel: data of learnable-road-numbers-israel.html (israel-roads)

    MAPSHAPER=.../mapshaper python -X utf8 israel_roads.py NE LEARN TOWNS

NE: folder with ne_10m_admin_0_countries.geojson, ne_10m_admin_1_states_provinces.geojson and ne_10m_roads.geojson (Natural Earth 1:10m, public domain). TOWNS: the file to write for state_roads.py. Then state_roads.py, borders.py and places_hand.py.

The rule: numbers with the same number of digits rise from south to north (Wikipedia "Roads in Israel", and the Ministry of Transport as https://ch10.co.il/en/?p=1007859 quotes it, known to us only from the text that a web search shows). So the first digit is a strip of the country, from 1 in the far south to 9 in the far north.
How well that holds was counted in January 2027 over all roads with two, three or four digits that have a place in Wikidata (CC0) or both ends in Wikipedia's "List of Israeli highways": see the output of this script. Exceptions are in SKIP.
Even numbers go from south to north (24 of 30 roads with both ends), odd ones from west to east (22 of 25).
ROADS: number | a place on it (Wikidata) | km in Wikipedia | its ends (Wikipedia, coordinates from Wikidata).
Lines of the roads: the shortest way in the road net of Natural Earth if its length fits the one in Wikipedia, otherwise straight over the places if that is at least 84 % of its length. Every other road is a dot at the place on it.
The roads of the West Bank and of the Golan Heights have numbers of the same system, so they are colored too. This says nothing about borders."""
import collections, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from digit_zones import zones
from natural_earth_towns import map_towns, towns_of
from road_routes import Net, km
from shapely import make_valid
from shapely.geometry import LineString, Point, box
from shapely.ops import unary_union

KEY = "israel-roads"; P = q.Proj(33.9, 33.5, 200)
SKIP = "10 16 20 22 23 40 50 60 80 90 92 200".split()  # through several strips (10, 40, 50, 60, 90, 92) or not where the number says (16, 20, 22, 23, 80, 200)
ROADS = """10|||34.285 31.228
12|34.876 29.911|71|34.950 29.550, 35.025 30.048
13|35.050 30.279||
16|35.181 31.779|5.26|35.168 31.794, 35.197 31.765
20|34.764 32.038||34.760 31.944
22|35.045 32.801|16.79|34.999 32.819, 35.100 32.891
23|35.005 32.790|9.23|34.999 32.819, 35.004 32.820
25|34.713 31.297||
31|35.025 31.265|60.5|34.858 31.326, 35.365 31.152
34|34.591 31.493|19.75|34.583 31.417, 34.558 31.589
35|34.837 31.587|55|34.566 31.666, 35.099 31.535
38|34.948 31.702||
39||25|34.754 31.672, 35.234 31.777
40||294|35.088 29.985, 34.908 32.186
41|34.710 31.828|4.87|34.641 31.830, 34.650 31.798
42|34.755 31.888|18|34.650 31.798, 34.800 31.950
44|34.891 31.887|41.1|35.010 31.781, 34.767 32.017
45|35.200 31.862||35.217 31.850
46|34.917 32.009||34.932 32.013
50|35.202 31.802|15.68|35.186 31.731, 35.217 31.850
55|35.044 32.182|25.5|34.938 32.171, 35.170 32.215
57|||34.857 32.329, 35.005 32.307, 35.126 32.284, 35.188 32.254, 35.435 32.199
60|||34.787 31.252, 35.227 31.862, 35.274 31.850, 35.240 32.414, 35.313 32.509, 35.298 32.702
65|35.240 32.592|90|34.917 32.450, 35.474 32.898
66|35.137 32.621||35.110 32.659
67|34.962 32.584||35.057 32.597
70|35.084 32.759|44|35.077 32.742, 35.150 33.083
71|35.371 32.558|31|35.290 32.608, 35.576 32.497
73|35.264 32.661|11.6|35.197 32.690, 35.301 32.655
75|35.136 32.710|41|34.999 32.819, 35.298 32.702
77|35.269 32.773||35.525 32.790
79|35.201 32.787|27|35.066 32.833, 35.324 32.738
80|35.106 31.229||35.112 31.366
85|35.299 32.925||35.080 32.930
87|35.676 32.920||
89|35.325 33.023|58|35.093 33.004, 35.549 32.947
90|35.384 31.373|478.7|34.903 29.491, 35.577 33.279
91|35.674 33.026|29.71|35.570 32.989, 35.796 33.096
92|35.642 32.789||35.588 32.705
98|35.837 33.028||35.773 33.308
99|35.667 33.246||35.570 33.208
109|||34.963 29.581
171|34.691 30.589||34.802 30.613
200|||34.862 31.927, 34.862 31.927
204|34.912 30.990|30.4|34.792 30.869, 35.030 31.070
206|35.050 30.963||
211|34.417 30.887|41|34.394 30.882, 34.772 30.992
222|34.432 31.270|46|34.788 31.004, 34.450 31.282
224|34.912 30.990|12|34.846 31.060, 34.934 30.989
225|34.912 30.990||
227|35.246 30.814||35.300 30.806
232|34.535 31.476|81.4|34.271 31.221, 34.634 31.717
234|34.530 31.309||
240|34.334 31.243||
241|34.559 31.317||
258|35.220 31.146||
264||14.5|34.697 31.327, 34.761 31.446
293|34.676 31.435|18.5|34.583 31.417, 34.761 31.446
310|34.747 31.355||
316|35.074 31.355||
317|35.109 31.383||
325|34.790 31.422||
333|35.189 31.796||35.192 31.789
348|35.114 31.613||
352|34.704 31.594||
356|35.202 31.641||
358|34.931 31.473||
367|35.001 31.687||
369|35.399 31.588||
375|35.066 31.714||
386|35.152 31.772|23|35.098 31.719, 35.204 31.790
395|35.154 31.773||
396|35.156 31.762||
398|35.249 31.697||
402|34.895 32.153||
411|34.816 31.859|21|34.808 31.891, 34.904 31.806
412||22|34.829 31.871, 34.883 32.033
417|35.239 31.782||35.204 31.790
421|34.841 31.924||
425|35.099 31.804||
431|34.882 31.910|27.6|34.790 31.970, 35.020 31.890
436|35.186 31.831||35.168 31.889
437|35.289 31.819||
443|35.038 31.898||34.900 31.950
444|34.973 32.206||
446|35.043 31.965|31|35.020 31.890, 35.086 32.080
450|35.115 31.960||
453|34.938 31.983||
458||40|35.335 31.824, 35.363 32.084
461|34.827 32.039||
463|35.140 31.926||
465|35.115 32.007||
466|35.221 31.929||
471|34.890 32.070|10.3|34.824 32.070, 34.948 32.060
482|34.828 32.099||
505|35.177 32.111||34.995 32.129
508||18.5|35.396 32.101, 35.435 32.199
531|34.910 32.168|15.2|34.823 32.202, 34.971 32.139
541|34.835 32.163|10.26|34.842 32.156, 34.870 32.180
548|35.307 32.214||
551|34.968 32.207||
552|35.258 32.145||
553|34.899 32.257||
557|35.066 32.277||
562|34.921 32.269||
574|35.022 32.444||
578||23.5|35.435 32.199, 35.515 32.366
581|34.921 32.393||
584|35.067 32.374||
588|35.346 32.359||
596|35.141 32.486||
611|35.041 32.472||
650|34.965 32.459||
651|34.913 32.484||
652|34.970 32.486||
653|34.973 32.515||
654|34.991 32.519||
667|35.416 32.490||
669|35.484 32.477||
672|35.081 32.590||
675|35.308 32.561||35.359 32.567
700|35.298 32.717||
705|35.017 32.769||
716|35.397 32.634||
717|35.414 32.584||
721|34.998 32.719||
722|35.121 32.682||
752|35.071 32.753||
754|35.315 32.715||
762|35.117 32.755||
767|35.473 32.715||
768|35.520 32.761||
772|35.081 32.759||
780|35.102 32.773||
781|35.136 32.824||
784|35.248 32.812|26|35.221 32.757, 35.300 32.910
785|35.392 32.812||
789|35.675 32.807||
804|35.346 32.883||
805|35.223 32.880||
806|35.405 32.830||
807|35.507 32.829||
808|35.778 32.896||
859|35.130 32.980||
864|35.326 32.985|13.8|35.367 32.939, 35.297 32.998
866|35.454 32.948|11.4|35.423 32.916, 35.442 32.983
869|35.709 32.882||
886||39.5|35.486 32.997, 35.548 33.248
888|35.638 32.964||35.631 32.910
899|35.334 33.059|63|35.136 33.071, 35.609 33.103
918|35.648 33.118|27|35.617 33.018, 35.629 33.220
959|35.728 33.137|17.5|35.646 33.122, 35.776 33.133
977|35.604 33.160||35.647 33.142
978|35.730 33.133||35.741 33.062
989|35.755 33.261||35.771 33.269
999||29|35.678 33.240, 35.850 33.400
2414|34.602 31.325||
3157|35.176 31.648||
3199|35.268 31.293||
3415|34.884 31.551||
3533|34.753 31.652||
3676|35.130 31.700||
3698|35.231 31.577||
3703|34.699 31.743||
3835|34.967 31.761||
3855|34.989 31.760||
3866|35.035 31.748||
4197|35.226 31.829||
4311|34.758 31.948||
4313|34.836 31.947||
4314|34.937 31.946||
4402|34.855 31.997||
4466|35.009 31.921||
4503|34.898 31.989||
4613|34.921 32.018||
4622|34.864 32.055||
4775|35.207 32.103||
4911|34.872 32.112||
5050|34.984 32.118||
5055|35.321 32.054||
5066|35.134 32.152||
5233|34.958 32.143||
5503|34.934 32.197||
5504|34.958 32.205||
5575|35.231 32.250||
5613|34.942 32.295||
5720|34.893 32.378||
5799|35.443 32.326||
6010|35.326 32.445||
6400|35.327 32.722||
6666|35.418 32.487||
6667|35.484 32.499||
6678|35.507 32.470||
6688|35.555 32.485||
6714|35.245 32.568||
6724|35.263 32.548||
6734|35.306 32.553||
6953|35.102 32.600||
6954|35.096 32.605||
7078|35.496 32.509||
7079|35.518 32.494||
7107|35.395 32.559||
7110|34.946 32.696||
7111|34.978 32.702||
7188|35.543 32.629||
7212|35.044 32.758||
7213|35.102 32.716||
7223|35.084 32.749||
7255|35.231 32.657||
7266|35.377 32.682||
7513|35.144 32.715||
7555|35.238 32.682||
7626|35.223 32.726||
7756|35.251 32.674||
7926|35.273 32.733||
8967|35.444 33.080||
9778|35.609 33.176||
9779|35.626 33.179||"""
DIGIT = {"1": ("Eilat and the far south", "Eilat"), "2": ("The middle of the Negev", "Dimona"), "3": ("Beersheba to Jerusalem", "Beersheba"), "4": ("Tel Aviv to Jerusalem", "Tel Aviv"), "5": ("Netanya and Nablus", "Netanya"), "6": ("Hadera to Beit She'an", "Hadera"),
         "7": ("Haifa, Nazareth, Tiberias", "Haifa"), "8": ("Akko and Safed", "Akko"), "9": ("Kiryat Shmona and the Golan", "Kiryat Shmona")}
CITIES = [("Jerusalem", 35.22, 31.77, 972), ("Tel Aviv", 34.78, 32.08, 433), ("Haifa", 35.00, 32.81, 285), ("Netanya", 34.86, 32.33, 228), ("Ashdod", 34.65, 31.79, 227), ("Beersheba", 34.79, 31.25, 187), ("Hadera", 34.90, 32.44, 97), ("Akko", 35.08, 32.93, 51), ("Eilat", 34.95, 29.56, 52), ("Tiberias", 35.53, 32.79, 45), ("Nablus", 35.25, 32.22, 130), ("Dimona", 35.03, 31.07, 33), ("Kiryat Shmona", 35.57, 33.21, 22)]
# the towns of the road map: name, lon, lat, thousand people (GeoNames)
MAP_TOWNS = """
    Jerusalem 35.22 31.77 972; Tel Aviv 34.78 32.08 433; Haifa 35.00 32.81 285; Petah Tikva 34.89 32.09 254; Netanya 34.86 32.33 228; Ashdod 34.65 31.79 227; Beersheba 34.79 31.25 187; Hebron 35.09 31.53 160; Rehovot 34.81 31.89 149; Ashkelon 34.57 31.67 144;
    Nablus 35.25 32.22 130; Beit Shemesh 34.99 31.73 125; Hadera 34.90 32.44 97; Modi'in 35.02 31.89 93; Nazareth 35.30 32.70 77; Kiryat Gat 34.76 31.61 62; Eilat 34.95 29.56 52; Akko 35.08 32.93 51; Nahariya 35.10 33.01 58; Karmiel 35.30 32.91 46;
    Afula 35.29 32.61 45; Tiberias 35.53 32.79 45; Ramallah 35.20 31.90 44; Netivot 34.59 31.42 44; Jenin 35.30 32.46 35; Dimona 35.03 31.07 33; Bethlehem 35.20 31.70 29; Jericho 35.45 31.87 20
"""
num = lambda s: tuple(map(float, s.split()))

if __name__ == "__main__":
    SRC, LEARN, TXT = sys.argv[1:4]; map_towns(TXT, "IL", towns_of(MAP_TOWNS)); xy = {n: (n, x, y) for n, x, y, _ in CITIES}
    A = {(f["properties"]["adm0_a3"], f["properties"]["name"]): make_valid(q.shape(f["geometry"])) for f in q.rd(f"{SRC}/ne_10m_admin_1_states_provinces.geojson")["features"] if f["properties"]["adm0_a3"] in ("ISR", "PSX")}
    land = unary_union([g.buffer(.003) for (_, n), g in A.items() if n != "Gaza Strip"]).buffer(-.003).simplify(.003); N = Net(f"{SRC}/ne_10m_roads.geojson", (33.9, 29.3, 36.1, 33.5)); W = {}; S = collections.defaultdict(list)
    for n, at, long, ends in (l.split("|") for l in ROADS.split("\n")):
        mid = [num(at)] if at else []; e = [num(x) for x in ends.split(", ") if x]; S[n] = mid + e
        if long:
            way = [e[0], *mid, e[1]]; best = None
            for via in (way, e):
                try: l, k, off = N.way(via)
                except Exception: continue
                if .84 <= k / float(long) <= 1.16 and off < 3.6 and all(Point(m).distance(l) < .026 for m in mid) and (best is None or abs(k / float(long) - 1) < best[1]): best = l, abs(k / float(long) - 1)
            if best: W[n] = best[0]
            elif .84 <= sum(map(km, way, way[1:])) / float(long) <= 1.1: W[n] = LineString(way)
        if n not in W and mid: W[n] = LineString([mid[0], (mid[0][0] + .0004, mid[0][1])])  # a dot
    V = [(n[0], *p) for n, s in S.items() if n not in SKIP for p in s]; Z, hit = zones(V, land, step=2, near=6, smooth=2, crumb=.35, cell=1.5); print(len(V), "places", {k: round(float(h), 2) for k, h in hit.items()})
    far = {n: round(max(Z[n[0]].distance(Point(p)) for p in s[:1]) * 100, 1) for n, s in S.items() if s}; print("more than 2 km outside:", {n: d for n, d in far.items() if d > 2}, "of", len(far))
    ask = [n for n in W if n not in SKIP and far[n] <= 2]; print(len(ask), "asked,", sum(W[n].length > .001 for n in ask), "with a line")
    items = [dict(key=d, n=n, g=d, geom=Z[d], city=xy[c]) for d, (n, c) in DIGIT.items()]; view = box(30, 26, 40, 37)
    F = q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"]; nb = unary_union([make_valid(q.shape(f["geometry"])).intersection(view) for f in F if f["properties"]["ADM0_A3"] not in ("ISR", "PSX")] + [A["PSX", "Gaza Strip"]]).difference(land.buffer(.002)).simplify(.004)
    D = q.write(KEY, LEARN, P, {"1": items}, base=dict(land=nb, names=[("Egypt", 34.05, 30.4), ("Jordan", 35.95, 31.2), ("Lebanon", 35.24, 33.37), ("Syria", 36.22, 32.95)], cities=CITIES), minarea=.5)
    D["ways"] = {n: q.line_path(q.project(W[n], P).simplify(.3)) if W[n].length > .001 else "M%.1f %.1fm-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0" % q.project(Point(W[n].coords[0]), P).coords[0] for n in ask}; D["roads"] = {d: " ".join(n for n in ask if n[0] == d) for d in DIGIT}
    q.write_js(f"{LEARN}/data/{KEY}.js", "window.LEARN_DATA", D); print(D["roads"], D["fit"], {k: v["l"] for k, v in D["layers"]["1"]["items"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
