"""Data and index of the road numbers and phone codes of Botswana (botswana-roads, botswana-phone), Namibia (namibia-roads, namibia-phone) and Eswatini (eswatini-phone).

    python -X utf8 africa_south.py NE LEARN botswana|namibia|eswatini WORK

NE: ne_10m_roads, ne_10m_admin_0_countries, ne_10m_admin_1_states_provinces .geojson (Natural Earth 1:10m, public domain). WORK gets <country>_towns.txt and <country>_roads.json for state_roads.py:
    python state_roads.py NE WORK/botswana_towns.txt LEARN botswana-roads WORK/botswana_roads.json      (the same for the phone page, Eswatini without the last file)

Checked in January 2027, the rules of the road numbers stand in no source, they are counted here over all roads of a list:
  Botswana, roads   https://en.wikipedia.org/wiki/Roads_in_Botswana, 14 A roads and 30 B roads, 38 of them are asked (B105 runs right along the A2). The first digit is the trunk road they belong to: A1, A2 or A3. All 44 fit, run() prints how much of every line is in its area.
  Botswana, phone   the plan of the ITU (in https://en.wikipedia.org/wiki/Telephone_numbers_in_Botswana) and libphonenumber (resources/geocoding/en/267.txt), towns in between: lists of BotswanaPost and gov.bw. Nata and Gweta are 62, like Kasane.
  Namibia, roads    https://de.wikipedia.org/wiki/Straßensystem_in_Namibia, 40 C roads with both ends and length. The first digit goes from south to north, 36 of 40 fit. C22, C27, C37 and C40 do not and are not asked: C27 goes south from Sesriem; C22 starts at Aranos, but ends at Otjiwarongo; C37 lies at the Orange River; C40 lies between C35 and C38.
  Namibia, phone    https://en.wikipedia.org/wiki/Telephone_numbers_in_Namibia, the German page with the regions, and libphonenumber (264.txt).
  Eswatini, phone   the plan of the ITU (in https://en.wikipedia.org/wiki/Telephone_numbers_in_Eswatini) and libphonenumber (268.txt), the same 27 codes in both. Bhunya and Mhlambanyatsi have 24, though they lie in the Manzini region.
Lines of the roads: the shortest way in the net of Natural Earth (road_routes.py), its length next to that of the list. STRAIGHT: Natural Earth does not have this road, so the line goes from town to town.
The areas are no official borders: roads = every place has the digit of the nearest road, phone = every place has the code of the nearest town in T."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q, shapely
from natural_earth_towns import map_towns, towns_of
from road_routes import Net, km
from shapely import make_valid
from shapely.geometry import LineString, Point, box
from shapely.ops import polygonize, unary_union

NE, LEARN, WHAT, WORK = sys.argv[1:5]
SET = {"botswana": ("BWA", "BW", q.Proj(19.6, -17.5, 76)), "namibia": ("NAM", "NA", q.Proj(11.3, -16.7, 56)), "eswatini": ("SWZ", "SZ", q.Proj(30.65, -25.6, 400))}
A3, CC, P = SET[WHAT]
# name lon lat thousand-people code of the phone
T = {"botswana": """
    Gaborone 25.91 -24.65 246 3; Mogoditshane 25.87 -24.63 88 3; Tlokweng 25.97 -24.67 55 3; Francistown 27.51 -21.17 103 24; Tonota 27.46 -21.44 24 24; Masunga 27.45 -20.62 6 24; Ramokgwebana 27.66 -20.62 2 24; Matsiloje 27.87 -21.29 3 24; Selebi-Phikwe 27.84 -21.98 42 26; Bobonong 28.42 -21.97 22 26;
    Sefophe 27.97 -22.18 7 26; Mmadinare 27.75 -21.88 12 26; Mathathane 28.75 -22.27 2 26; Tutume 27.03 -20.49 20 29; Letlhakane 25.59 -21.42 37 29; Orapa 25.38 -21.31 9 29; Rakops 24.36 -21.02 7 29; Mopipi 24.88 -21.18 4 29; Serowe 26.71 -22.39 55 46; Mahalapye 26.81 -23.10 48 47; Shoshong 26.52 -23.03 10 47;
    Palapye 27.13 -22.55 52 49; Maunatlala 27.63 -22.60 5 49; Lobatse 25.68 -25.22 30 53; Ramotswa 25.87 -24.87 33 53; Kanye 25.35 -24.98 49 54; Good Hope 25.43 -25.47 7 54; Mabutsane 23.57 -24.38 3 58; Jwaneng 24.73 -24.60 19 58; Mochudi 26.15 -24.42 50 57; Molepolole 25.50 -24.41 74 59; Thamaga 25.54 -24.67 25 59;
    Letlhakeng 25.03 -24.09 9 59; Kasane 25.16 -17.80 10 62; Pandamatenga 25.63 -18.53 3 62; Nata 26.18 -20.22 8 62; Gweta 25.23 -20.18 6 62; Maun 23.42 -19.98 85 68; Shakawe 21.84 -18.37 11 68; Gumare 22.16 -19.37 10 68; Sehithwa 22.72 -20.47 3 68; Ghanzi 21.65 -21.70 21 65; Tshabong 22.40 -26.02 12 65;
    Hukuntsi 21.78 -24.00 6 65; Kang 22.79 -23.68 9 65; Werda 23.28 -25.27 4 65; Charles Hill 20.05 -22.27 4 65; Bokspits 20.69 -26.90 1 65
""", "namibia": """
    Windhoek 17.08 -22.56 487 61; Rehoboth 17.09 -23.32 40 62; Okahandja 16.92 -21.98 46 62; Gobabis 18.97 -22.45 32 62; Dordabis 17.63 -22.95 1 62; Hochfeld 17.86 -21.49 1 62; Buitepos 19.99 -22.28 1 62; Leonardville 18.78 -23.50 2 62; Otjinene 18.77 -21.14 5 62; Mariental 17.97 -24.63 15 63; Keetmanshoop 18.13 -26.58 27 63;
    Lüderitz 15.15 -26.65 16 63; Karasburg 18.75 -28.02 6 63; Oranjemund 16.43 -28.55 9 63; Maltahöhe 16.98 -24.83 6 63; Aranos 19.12 -24.13 5 63; Solitaire 16.00 -23.89 1 63; Kalkrand 17.58 -24.07 2 63; Bethanie 17.15 -26.48 3 63; Rosh Pinah 16.77 -27.96 12 63; Walvis Bay 14.51 -22.96 102 64; Swakopmund 14.53 -22.68 76 64;
    Henties Bay 14.28 -22.12 8 64; Usakos 15.60 -22.00 6 64; Karibib 15.85 -21.94 7 64; Omaruru 15.95 -21.43 9 64; Uis 14.87 -21.22 4 64; Otjimbingwe 16.13 -22.35 8 64; Oshakati 15.70 -17.79 58 65; Ondangwa 15.95 -17.92 70 65; Opuwo 13.84 -18.06 12 65; Ruacana 14.35 -17.42 3 65; Omuthiya 16.58 -18.37 6 65; Sesfontein 13.62 -19.13 1 65; Oshivelo 17.17 -18.62 2 65;
    Eenhana 16.33 -17.47 14 65; Okongo 17.22 -17.57 5 65; Rundu 19.77 -17.93 118 66; Nkurenkuru 18.60 -17.62 9 66; Divundu 21.55 -18.10 5 66; Katima Mulilo 24.27 -17.50 47 66; Kongola 23.37 -17.80 5 66; Otjiwarongo 16.65 -20.46 49 67; Grootfontein 18.12 -19.57 27 67; Tsumeb 17.72 -19.23 35 67; Outjo 16.15 -20.12 12 67; Khorixas 14.97 -20.37 13 67;
    Kamanjab 14.84 -19.62 3 67; Otavi 17.33 -19.65 10 67; Okaukuejo 15.91 -19.18 1 67; Namutoni 16.94 -18.81 1 67; Tsumkwe 20.50 -19.59 1 67; Gam 20.80 -20.25 1 67; Okakarara 17.43 -20.58 7 67; Palmwag 13.94 -19.89 1 67; Torra Bay 13.24 -20.32 0 67
""", "eswatini": """
    Mbabane 31.13 -26.32 94 240; Lobamba 31.20 -26.45 11 241; Pigg’s Peak 31.25 -25.96 6 243; Ngwenya 31.03 -26.21 1 244; Bhunya 31.02 -26.53 3 245; Mhlambanyatsi 31.00 -26.44 2 246; Manzini 31.38 -26.50 111 250; Matsapha 31.30 -26.51 16 251; Malkerns 31.18 -26.57 9 252; Mankayane 31.06 -26.68 1 253;
    Nhlangano 31.20 -27.11 9 220; Hlathikulu 31.32 -26.98 2 221; Hluthi 31.62 -27.22 6 222; Mahamba 31.07 -27.10 1 223; Nsoko 31.95 -27.03 1 230; Mhlume 31.81 -26.03 8 231; Tshaneni 31.72 -25.98 1 232; Mpaka 31.78 -26.43 1 233; Siteki 31.95 -26.45 6 234; Siphofaneni 31.68 -26.68 1 234; Big Bend 31.93 -26.82 10 236; Maphiveni 31.98 -26.20 1 237; Simunye 31.93 -26.21 7 238
"""}[WHAT]
TOWNS = [t.strip().rsplit(" ", 1) for t in T.split(";")]; CODE = {t.rsplit(" ", 3)[0]: c for t, c in TOWNS}; TOWNS = towns_of(";".join(t for t, _ in TOWNS)); C = {n: (x, y) for n, x, y, _ in TOWNS}
os.makedirs(WORK, exist_ok=True); map_towns(f"{WORK}/{WHAT}_towns.txt", CC, TOWNS)
W = q.rd(f"{NE}/ne_10m_admin_0_countries.geojson")["features"]; land = unary_union([make_valid(q.shape(f["geometry"])) for f in W if f["properties"]["ADM0_A3"] == A3]); land = q.MultiPolygon([p for p in q._polys(land) if p.area > .004])
x0, y0, x1, y1 = land.bounds; view = box(x0 - 14, y0 - 12, x1 + 14, y1 + 12); nb = unary_union([make_valid(q.shape(f["geometry"])).intersection(view) for f in W if f["properties"]["ADM0_A3"] != A3]).simplify({"eswatini": .004}.get(WHAT, .02))
base = dict(land=nb, cities=[t for t in sorted(TOWNS, key=lambda t: -t[3])[:15]], names={"botswana": [("Namibia", 19.9, -20.3), ("South Africa", 26.3, -26.1), ("Zimbabwe", 27.9, -19.3)], "namibia": [("Angola", 17.0, -16.95), ("Botswana", 22.3, -21.6), ("South Africa", 20.9, -27.6)], "eswatini": [("South Africa", 30.85, -26.85), ("Mozambique", 32.2, -26.1)]}[WHAT])
SIMPLE = {"eswatini": .004}.get(WHAT, .05)


def tidy(Z):
    """the same smooth borders on both sides"""
    ks = sorted(Z); return {k: make_valid(g) for k, g in zip(ks, shapely.coverage_simplify([Z[k] for k in ks], SIMPLE, simplify_boundary=True))}


def by_road(ways, no=(), more=(), step=.12):
    """{digit: the places whose nearest road begins with it}, more = [(digit, lon, lat)] far from every road. A piece cut off from the rest goes to its neighbor when it is small"""
    pts = {(x, y): k for k, x, y in more}
    for n, g in ways.items():
        if n in no: continue
        for i in range(int(g.length / step) + 1):
            p = g.interpolate(min(g.length, i * step)); pts.setdefault((round(p.x, 2), round(p.y, 2)), n[0])
    Z = q.nearest([(k, x, y) for (x, y), k in pts.items()], land); moved = True
    while moved: # small islands
        moved = False
        for k in sorted(Z):
            ps = sorted(q._polys(Z[k]), key=lambda p: -p.area)
            for p in ps[1:]:
                if p.area > .1 * ps[0].area: continue
                near = max((o for o in Z if o != k), key=lambda o: Z[o].buffer(.001).intersection(p.exterior).length); Z[near] = unary_union([Z[near], p.buffer(1e-6)]); Z[k] = unary_union([x for x in ps if x is not p]); moved = True; break
    return tidy(Z)


def routes(R, straight, view, letter, extra={}):
    """{number: line}, prints number, length on the map and in the list. Writes the roads for the road map too"""
    N = Net(f"{NE}/ne_10m_roads.geojson", view, join=7); at = C | extra; ways = {}; el = []
    for r in R.strip().split("\n"):
        n, t, want = r.strip().split("|"); t = [at[x.strip()] for x in t.split(",")]
        if n in straight: g = LineString(t); d = sum(km(a, b) for a, b in zip(t, t[1:]))
        else: g, d, off = N.way(t)
        ways[n] = g; print(f"{n} {d:.0f}" + (f"/{want}" if want else "") + ("~" if n in straight else ""), end="; "); el.append(dict(type="way", id=len(el) + 1, tags=dict(ref=letter(n), highway="trunk"), geometry=[dict(lon=x, lat=y) for x, y in g.coords]))
    for l in N.lines: el.append(dict(type="way", id=len(el) + 1, tags=dict(ref="", highway="trunk"), geometry=[dict(lon=x, lat=y) for x, y in l]))
    json.dump(dict(elements=el), open(f"{WORK}/{WHAT}_roads.json", "w")); print(); return ways


def fit(ways, Z, no=()):
    a = b = 0; bad = []
    for n, g in ways.items():
        if n in no: continue
        h = g.intersection(Z[n[0]].buffer(.03)).length; a += h; b += g.length
        if h < .7 * g.length: bad.append(f"{n} {h / g.length:.0%}")
    print(f"{a / b:.0%} of all lines are in the area of their digit, less than 70 %:", bad)


def page(key, layers, roads=None, ways={}):
    D = q.write(key, LEARN, P, layers, base=base, minarea=.5)
    if roads: D["roads"] = roads; D["ways"] = {n: q.line_path(q.project(g, P).simplify(.35)) for n, g in ways.items()}; q.write_js(f"{LEARN}/data/{key}.js", "window.LEARN_DATA", D)
    print(key, D["fit"], {k: len(v["items"]) for k, v in D["layers"].items()}, os.path.getsize(f"{LEARN}/data/{key}.js") // 1000, "KB")


def phone(names, front=""):
    """{code: (name, main town, more towns)}: items of the codes, every place has the code of the nearest town"""
    Z = tidy(q.nearest([(CODE[n], *C[n]) for n in CODE], land)); assert set(Z) == set(names), set(Z) ^ set(names)
    return Z, [dict(key=k, a=front + k, n=n, g=k[0] if WHAT != "namibia" else k[1], geom=Z[k], city=(t, *C[t])) | (dict(more=[["Also", m]]) if m else {}) for k, (n, t, m) in names.items()]


if WHAT == "botswana":
    ways = routes("""1|Ramokgwebana, Francistown, Serule, Palapye, Mahalapye, Gaborone, Lobatse, Ramatlabama|
        2|Mamuno, Morwamosu, Sekoma, Jwaneng, Kanye, Lobatse|
        3|A2 junction, Ghanzi, Sehithwa, Maun, Gweta, Nata, Francistown|
        10|Gaborone, Thamaga, Kanye|
        11|Ramotswa W, Ramotswa, Ramotswa border|
        12|Tlokweng, Gaborone, Molepolole|
        14|Palapye, Serowe, Letlhakane, Orapa|
        15|Serule, Selebi-Phikwe|
        20|Sekoma, Khakhea, Werda, Tshabong|
        30|Francistown, Orapa|
        31|Sebina, Tutume|
        32|Dukwe, Sowa|
        33|Nata, Pandamatenga, Kasane, Muchenje|
        35|Sehithwa, Gumare, Shakawe, Mohembo|
        102|Morwamosu, Letlhakeng, Molepolole|
        111|Molepolole, Thamaga, Ramotswa W|
        112|Molepolole, Lephepe, Shoshong|
        130|Pilane, Mochudi, Sikwane|
        140|Palapye, Sherwood, Groblers Bridge|
        145|Serowe, Shoshong, Mahalapye|
        147|Mahalapye, Machaneng|
        148|Machaneng, Sherwood|
        150|Selebi-Phikwe, Sefophe, Tsetsebjwe|
        151|Dikabeya, Sefophe, Bobonong, Kobojango|
        155|Bobonong, Molalatau|
        157|Selebi-Phikwe, Mmadinare|
        162|Francistown, Matsiloje|
        202|Kanye, Ramatlabama|
        205|Sekoma, Khakhea|
        210|Tshabong, McCarthys Rest|
        211|Tshabong, Bokspits|
        214|Charles Hill, Ncojane|
        300|Matopi, Rakops, Orapa|
        311|Tshesebe, Masunga|
        315|Ramokgwebana, Zwenshambe|
        316|Zwenshambe, Masunga|
        333|Pandamatenga W, Pandamatenga, Zimbabwe|
        334|Maun, Shorobe|""", {"11", "111", "112", "130", "145", "150", "151", "155", "157", "162", "210", "211", "311", "315", "316", "333", "102"}, (19.8, -27, 29.5, -17.6), lambda n: ("A" if len(n) < 3 else "B") + n,
        {"Serule": (27.28, -21.96), "Ramatlabama": (25.57, -25.65), "Mamuno": (20.0, -22.28), "Morwamosu": (23.0, -24.05), "Sekoma": (23.88, -24.4), "A2 junction": (21.75, -22.1), "Ramotswa W": (25.77, -24.9), "Ramotswa border": (25.94, -24.9), "Khakhea": (23.49, -24.69), "Sebina": (27.25, -20.87), "Dukwe": (26.42, -20.58), "Sowa": (26.2, -20.56), "Muchenje": (24.72, -17.95), "Mohembo": (21.79, -18.26),
         "Lephepe": (25.85, -23.36), "Pilane": (26.13, -24.45), "Sikwane": (26.4, -24.63), "Sherwood": (27.83, -22.95), "Groblers Bridge": (27.89, -22.99), "Machaneng": (27.49, -23.19), "Tsetsebjwe": (28.37, -22.4), "Dikabeya": (27.18, -22.32), "Kobojango": (28.73, -21.83), "Molalatau": (28.56, -22.15), "McCarthys Rest": (22.57, -26.2), "Ncojane": (20.29, -23.15), "Matopi": (24.4, -20.3),
         "Tshesebe": (27.58, -20.73), "Zwenshambe": (27.47, -20.5), "Pandamatenga W": (25.5, -18.55), "Zimbabwe": (25.75, -18.5), "Shorobe": (23.68, -19.76)})
    Z = by_road(ways, {"10", "202"}); fit(ways, Z); assert len(ways) == 38, len(ways)
    roads = [dict(key=k, a="A" + k, n=n, g=k, geom=Z[k], city=(t, *C[t]), more=[["Also", m]]) for k, n, t, m in (("1", "The east, along the A1", "Gaborone", "Mahalapye, Palapye, Serowe, Selebi-Phikwe"), ("2", "The south and southwest", "Kanye", "Jwaneng, Tshabong, Charles Hill"), ("3", "The north", "Maun", "Francistown, Nata, Kasane, Ghanzi"))]
    names = {"24": ("Francistown", "Francistown", "Tonota, Masunga"), "26": ("Selebi-Phikwe", "Selebi-Phikwe", "Bobonong, Sefophe"), "29": ("Orapa and Tutume", "Letlhakane", "Orapa, Rakops, Tutume"), "3": ("Gaborone", "Gaborone", "Mogoditshane, Tlokweng"), "46": ("Serowe", "Serowe", ""), "47": ("Mahalapye", "Mahalapye", "Shoshong"), "49": ("Palapye", "Palapye", "Maunatlala"),
             "53": ("Lobatse and Ramotswa", "Lobatse", "Ramotswa"), "54": ("Kanye", "Kanye", "Good Hope"), "57": ("Mochudi", "Mochudi", ""), "58": ("Jwaneng", "Jwaneng", "Mabutsane"), "59": ("Molepolole", "Molepolole", "Thamaga, Letlhakeng"), "62": ("Kasane and Nata", "Kasane", "Nata, Gweta"), "65": ("Ghanzi and the Kalahari", "Ghanzi", "Tshabong, Hukuntsi, Kang"), "68": ("Maun", "Maun", "Shakawe, Gumare")}
    F, two = phone(names); one = [dict(key=d, a=d, n=n, g=d, geom=unary_union([g for k, g in F.items() if k[0] == d]).buffer(1e-6), city=(t, *C[t])) for d, n, t in (("2", "Francistown and the mines", "Francistown"), ("3", "Gaborone", "Gaborone"), ("4", "Mahalapye, Palapye and Serowe", "Mahalapye"), ("5", "The south, around Gaborone", "Molepolole"), ("6", "The north and the west", "Maun"))]
    asked = {d: " ".join(n for n in ways if n[0] == d) for d in "123"}; page("botswana-roads", {"1": roads}, asked, ways); page("botswana-phone", {"1": one, "2": two})
if WHAT == "namibia":
    ways = routes("""10|South Africa, Karasburg, Ai-Ais|241
        11|Karasburg, Aroab, Koës|318
        12|Grünau, Seeheim|129
        13|Helmeringhausen, Rosh Pinah, Noordoewer|286
        14|Walvis Bay, Solitaire, Maltahöhe, Helmeringhausen, Goageb|451
        15|Dordabis, Hoachanas, Gochas, Mata Mata|419
        16|Keetmanshoop, Aroab, Rietfontein|199
        17|Keetmanshoop, Koës|168
        18|Gibeon, Gochas|110
        19|Mariental, Maltahöhe, Sesriem, Solitaire|337
        20|Mariental, Aranos, Leonardville, Gobabis|341
        21|Maltahöhe, Kalkrand, Hoachanas|157
        23|Windhoek, Dordabis, Leonardville|170
        24|Rehoboth, Ababis|159
        25|Rehoboth, Uhlenhorst, Leonardville|170
        26|Windhoek, Gamsberg, Rostock|200
        27|Helmeringhausen, Betta, Sesriem|260
        28|Windhoek, Bosua Pass, Swakopmund|316
        29|Khomas, Otjinene|155
        30|Gobabis, Summerdown, Hochfeld|320
        31|Okahandja, Hochfeld, Summerdown|166
        32|Karibib, Otjimbingwe, Bosua Pass|95
        33|Karibib, Omaruru, Otjiwarongo|165
        34|Swakopmund, Henties Bay, Cape Cross, Torra Bay, Möwe Bay|350
        35|Henties Bay, Uis, Khorixas, Kamanjab, Ruacana|606
        36|Wilhelmstal, Omaruru, Uis|190
        37|Hobas, Aussenkehr|134
        38|Otjiwarongo, Outjo, Okaukuejo, Halali, Namutoni, Oshivelo|350
        39|Otavi, Outjo, Khorixas, Torra Bay|460
        40|Kamanjab, Outjo|269
        41|Oshakati, Opuwo|192
        42|Tsumeb, Grootfontein, Otjituuo|119
        43|Palmwag, Sesfontein, Opuwo, Epupa|470
        44|Grootfontein, Tsumkwe, Gam|320
        45|Ohangwena, Oshakati|42
        46|Ondangwa, Oshakati, Ruacana|185
        47|Otjituuo, Okakarara|167
        48|Divundu, Mahango|37
        49|Katima Mulilo, Linyanti, Kongola|137
        B1|Noordoewer, Grünau, Keetmanshoop, Mariental, Kalkrand, Rehoboth, Windhoek, Okahandja, Otjiwarongo, Otavi, Tsumeb, Oshivelo, Omuthiya, Ondangwa, Ohangwena|
        B2|Okahandja, Karibib, Usakos, Swakopmund, Walvis Bay|
        B3|Grünau, Karasburg, Ariamsvlei|
        B4|Keetmanshoop, Seeheim, Goageb, Aus, Lüderitz|
        B6|Windhoek, Gobabis, Buitepos|
        B8|Otavi, Grootfontein, Rundu, Divundu, Kongola, Katima Mulilo|""", set("10 13 19 21 23 25 26 27 29 30 31 32 33 34 36 37 38 39 41 43 44 45 47 48 49 18 11 42".split()), (11.7, -29, 25.3, -16.9), lambda n: n if n[0] == "B" else "C" + n,
        {"Ariamsvlei": (19.84, -28.12), "Aus": (16.26, -26.67), "South Africa": (19.5, -28.6), "Ai-Ais": (17.49, -27.92), "Aroab": (19.64, -26.8), "Koës": (19.12, -25.95), "Grünau": (18.37, -27.73), "Seeheim": (17.78, -26.82), "Helmeringhausen": (16.82, -25.89), "Noordoewer": (17.62, -28.74), "Goageb": (17.23, -26.75), "Hoachanas": (18.05, -23.92), "Gochas": (18.8, -24.86), "Mata Mata": (20.0, -25.77), "Rietfontein": (20.0, -26.74), "Gibeon": (17.77, -25.12), "Sesriem": (15.8, -24.49), "Ababis": (16.0, -24.0),
         "Uhlenhorst": (17.92, -23.75), "Gamsberg": (16.3, -23.3), "Rostock": (15.9, -23.45), "Betta": (16.4, -25.3), "Bosua Pass": (15.9, -22.55), "Khomas": (18.3, -22.35), "Summerdown": (18.77, -21.78), "Cape Cross": (13.95, -21.77), "Möwe Bay": (12.71, -19.37), "Wilhelmstal": (16.32, -21.92), "Hobas": (17.71, -27.62), "Aussenkehr": (17.42, -28.36), "Halali": (16.47, -19.04), "Otjituuo": (18.38, -19.7), "Epupa": (13.25, -17.0), "Ohangwena": (15.93, -17.43), "Mahango": (21.66, -18.3), "Linyanti": (24.03, -18.06)})
    ways = {n: g for n, g in ways.items() if n[0] != "B"}  # the B roads are for the map only
    NO = {"27", "37", "40"}; Z = by_road(ways, NO, [("4", *C[n]) for n in ("Eenhana", "Okongo", "Nkurenkuru", "Rundu")] + [("2", 19.9, -21.9), ("2", 19.9, -21.3)]); fit(ways, Z, NO)
    roads = [dict(key=k, a="C" + k, n=n, g=k, geom=Z[k], city=(t, *C[t]), more=[["Also", m]]) for k, n, t, m in (("1", "The south", "Keetmanshoop", "Mariental, Lüderitz, Maltahöhe"), ("2", "Around Windhoek", "Windhoek", "Walvis Bay, Rehoboth, Gobabis"), ("3", "Swakopmund coast to Etosha", "Otjiwarongo", "Khorixas, Omaruru, Outjo"), ("4", "The far north", "Oshakati", "Opuwo, Grootfontein, Katima Mulilo"))]
    F, codes = phone({"61": ("Windhoek", "Windhoek", ""), "62": ("Around Windhoek", "Gobabis", "Okahandja, Rehoboth"), "63": ("The south", "Keetmanshoop", "Mariental, Lüderitz"), "64": ("The coast", "Swakopmund", "Walvis Bay, Omaruru"), "65": ("The north", "Oshakati", "Ondangwa, Opuwo"), "66": ("The northeast", "Rundu", "Katima Mulilo"), "67": ("Between Windhoek and the north", "Otjiwarongo", "Tsumeb, Grootfontein, Outjo")}, "0")
    asked = {d: " ".join(n for n in ways if n[0] == d and n not in NO) for d in "1234"}; page("namibia-roads", {"1": roads}, asked, {n: g for n, g in ways.items() if n not in NO}); page("namibia-phone", {"1": codes})
if WHAT == "eswatini":
    R = {f["properties"]["name"]: make_valid(q.shape(f["geometry"])) for f in q.rd(f"{NE}/ne_10m_admin_1_states_provinces.geojson")["features"] if f["properties"]["adm0_a3"] == A3}; home = {"22": "Shiselweni", "23": "Lubombo", "24": "Hhohho", "25": "Manzini"}; parts = {}
    for r, g in R.items():
        mine = [(CODE[n], *C[n]) for n in CODE if g.buffer(.02).contains(Point(C[n])) and (home[CODE[n][:2]] == r or CODE[n] in ("245", "246"))]; print(r, [m[0] for m in mine])
        for k, h in q.nearest(mine, g.intersection(land)).items(): parts.setdefault(k, []).append(h)
    assert set(parts) == set(CODE.values()), set(CODE.values()) ^ set(parts); Z = {k: unary_union(v) for k, v in parts.items()}
    faces = [f for f in polygonize(unary_union([shapely.set_precision(g, .0002).boundary for g in [*Z.values(), land]])) if land.contains(f.representative_point())]; has = {}
    for f in faces: p = f.representative_point(); has.setdefault(min(Z, key=lambda d: Z[d].distance(p)), []).append(f)
    Z = tidy({k: unary_union(v) for k, v in has.items()}); name = {"240": ("Mbabane", ""), "234": ("Siteki", "Siphofaneni"), "241": ("Lobamba", "Ezulwini")}
    three = [dict(key=k, a=k, n=name.get(k, (next(n for n in CODE if CODE[n] == k), ""))[0], g=k[1], geom=Z[k], city=(name.get(k, (next(n for n in CODE if CODE[n] == k), ""))[0], *C[next(n for n in CODE if CODE[n] == k)])) | (dict(more=[["Also", name[k][1]]]) if name.get(k, ("", ""))[1] else {}) for k in sorted(Z)]
    two = [dict(key=k, a=k, n=n, g=k[1], geom=unary_union([g for c, g in Z.items() if c[:2] == k]).buffer(1e-6), city=(t, *C[t]), more=[["Also", m]]) for k, n, t, m in (("22", "The south", "Nhlangano", "Hlathikulu, Hluthi"), ("23", "The east", "Siteki", "Big Bend, Simunye"), ("24", "The northwest", "Mbabane", "Pigg’s Peak, Lobamba"), ("25", "The center", "Manzini", "Matsapha, Malkerns"))]
    page("eswatini-phone", {"2": two, "3": three})
