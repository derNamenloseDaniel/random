"""The road maps of the pages about states, provinces, districts and cantons: python state_roads.py <geo dir> <cities500.txt> <learn dir> <key> [road files ...]
key = usa-states (also for usa-signs), canada-provinces (also for canada-signs), mexico-states, brazil-states, germany-states (also for germany-districts), austria-states, switzerland-cantons,
ireland-roads, britain-roads, poland-roads, finland-roads, thailand-roads, new-zealand-roads and iceland-roads (roads and towns: new_zealand_roads.py, iceland_roads.py),
denmark-roads (towns: denmark_roads.py), kenya-postal (towns: kenya_postal.py), ghana-phone and nigeria-states (towns: west_africa.py), botswana-roads, botswana-phone, namibia-roads, namibia-phone and eswatini-phone (towns: africa_south.py),
netherlands-roads, belgium-roads, sweden-phone, chile-roads, taiwan-poles, cambodia-roads, laos-phone, srilanka-phone, bangladesh-phone, nepal-phone, bhutan-phone, romania-phone, serbia-phone, slovenia-phone, estonia-roads, latvia-roads, lithuania-phone, bosnia-phone, montenegro-phone, macedonia-phone, bulgaria-roads, hungary-roads, greece-phone, portugal-phone and croatia-phone (towns: greece_phone.py, portugal_phone.py, croatia_phone.py), czechia-phone and slovakia-phone (towns: wikidata_towns.py), ukraine-roads and colombia-phone (the same),
turkey-phone, thailand-phone, germany-phone, france-phone, france-departments, italy-phone,
kazakhstan-phone (towns: kazakhstan_phone.py), kyrgyzstan-phone (towns: kyrgyzstan_phone.py), georgia-phone (towns: georgia_phone.py), israel-roads (towns: israel_roads.py), jordan-phone (towns: jordan_phone.py), lebanon-phone (towns: lebanon_phone.py), oman-phone (towns: oman_phone.py), emirates-phone (towns: emirates_phone.py), cyprus-phone (towns: cyprus_phone.py), australia-clues, malaysia-roads, south-korea-phone (towns: natural_earth_towns.py), indonesia-provinces (also for indonesia-kabupaten), philippines-provinces, russia-phone, spain-provinces (also for spain-roads), peru-provinces, japan-prefectures (also for japan-phone)
Run it after the script that writes data/<key>.js: the borders come from there, so both maps match.

geo dir (Natural Earth 1:10m, public domain): ne_roads.geojson, rivers.geojson, ne_10m_lakes.geojson, ne_10m_admin_0_countries.geojson
cities500.txt: GeoNames (CC BY 4.0)
roads: USA and Canada from Natural Earth, Mexico and Brazil from geo/<country>-phone.js, the others from OpenStreetMap (ODbL), files of the
Overpass API: ways with highway=motorway|trunk and a ref in the country, "out tags geom"
Writes geo/<key>.js: {roads:[[number, line, length]], rivers:[[name, line]], lakes, land (neighbor countries), lines (borders), cities, towns}, format as in places.py"""
import sys, os, re, json, math, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from maplib import fold, merc, sunk
from shapely import make_valid
from shapely.affinity import affine_transform
from shapely.geometry import shape, LineString, MultiLineString, box
from shapely.ops import unary_union, linemerge
sys.stdout.reconfigure(encoding="utf-8")
G, GN, OUT, KEY, *FILES = sys.argv[1:]
# projection as in the script of the page, country codes, distance between towns, tolerance of the lines, how many cities count as big, part of the world that is needed
SET = {"usa-states": (q.Proj(-124.8, 49.5, 15), "USA", "US", 5, .3, 70, (-180, 15, -58, 73)), "canada-provinces": (q.Proj(-141, 68.9, 10), "CAN", "CA", 4, .3, 40, (-170, 27, -30, 72)),
       "mexico-states": (q.Proj(-117.2, 32.8, 26), "MEX", "MX", 3.6, 0, 0, None), "brazil-states": (q.Proj(-74.1, 5.4, 20), "BRA", "BR", 3.4, 0, 0, None),
       "germany-states": (q.Proj(5.86, 55.06, 62), "DEU", "DE", 5, .4, 60, (-2, 44, 23, 58)), "austria-states": (q.Proj(9.52, 49.03, 100), "AUT", "AT", 6, .4, 16, (4, 44, 22, 51.5)),
       "switzerland-cantons": (q.Proj(5.95, 47.81, 172), "CHE", "CH", 7, .4, 20, (3, 44, 13, 49.5)), "indonesia-provinces": (q.Proj(95, 6.1, 40), "IDN", "ID", 5, .3, 40, (85, -18, 150, 14)),
       "australia-clues": (q.Proj(112.8, -9.8, 20), "AUS", "AU", 5, .3, 40, (95, -52, 176, 5)),
       "malaysia-roads": (q.Proj(99.6, 7.45, 80), "MYS", "MY", 9, .3, 40, (85, -14, 136, 22)),
       "kazakhstan-phone": (q.Proj(46.4, 55.5, 22), "KAZ", "KZ", 5, .35, 120, (38, 34, 96, 62)),
       "kyrgyzstan-phone": (q.Proj(69.0, 43.5, 80), "KGZ", "KG", 5, .35, 45, (64, 35, 86, 48)),
       "georgia-phone": (q.Proj(41.4, 43.3, 130), "GEO", "GE", 5, .35, 45, (38, 39, 49, 45)),
       "israel-roads": (q.Proj(33.9, 33.5, 200), "ISR", "IL", 5, .35, 45, (32, 28, 38, 35)),
       "jordan-phone": (q.Proj(34.9, 33.4, 150), "JOR", "JO", 5, .35, 45, (33, 28, 41, 35)),
       "lebanon-phone": (q.Proj(35.05, 34.75, 400), "LBN", "LB", 5, .35, 20, (33, 31, 39, 37)),
       "oman-phone": (q.Proj(51.8, 26.5, 62), "OMN", "OM", 5, .35, 60, (50, 15, 62, 29)),
       "emirates-phone": (q.Proj(51.5, 26.1, 145), "ARE", "AE", 5, .35, 45, (49, 21, 59, 28)),
       "cyprus-phone": (q.Proj(32.2, 35.75, 300), "CYP", "CY", 5, .35, 20, (30, 33, 36, 37)),
       "south-korea-phone": (q.Proj(125.0, 38.75, 95), "KOR", "KR", 5, .3, 40, (118, 28, 137, 44)),
       "philippines-provinces": (q.Proj(116.7, 21.2, 60), "PHL", "PH", 5, .3, 40, (108, -2, 135, 27)),
       "spain-provinces": (q.Proj(-9.4, 43.9, 60), "ESP", "ES", 5, .35, 60, (-25, 22, 14, 52)),
       "peru-provinces": (q.Proj(-81.4, 0.1, 50), "PER", "PE", 5, .35, 45, (-92, -28, -58, 10)),
       "japan-prefectures": (q.Proj(122.6, 45.8, 42), "JPN", "JP", 5, .35, 60, (105, 15, 165, 58)),
       "new-zealand-roads": (q.Proj(166.2, -34.2, 50), "NZL", "NZ", 5, .3, 30, (164, -49, 180, -33)),
       "iceland-roads": (q.Proj(-24.6, 66.6, 60), "ISL", "IS", 5, .3, 30, (-27, 62, -11, 68)),
       "ireland-roads": (q.Proj(-10.7, 55.45, 100), "IRL", "IE", 5, .35, 45, (-20, 48, 4, 59)),
       "britain-roads": (q.Proj(-8.8, 60.95, 40), "GBR", "GB", 5, .35, 45, (-30, 44, 24, 65)),
       "poland-roads": (q.Proj(14.0, 54.95, 75), "POL", "PL", 5, .35, 45, (1, 43, 37, 60)),
       "finland-roads": (q.Proj(19.0, 70.15, 32), "FIN", "FI", 5, .35, 45, (-8, 54, 60, 74)),
       "czechia-phone": (q.Proj(11.9, 51.2, 90), "CZE", "CZ", 5, .35, 45, (4, 44, 27, 56)), "slovakia-phone": (q.Proj(16.6, 49.75, 110), "SVK", "SK", 5, .35, 45, (9, 43, 30, 54)),
       "kenya-postal": (q.Proj(33.7, 5.6, 78), "KEN", "KE", 5, .35, 30, (20, -18, 56, 18)), "botswana-roads": (q.Proj(19.6, -17.5, 76), "BWA", "BW", 5, .35, 30, (10, -38, 40, -6)), "botswana-phone": (q.Proj(19.6, -17.5, 76), "BWA", "BW", 5, .35, 30, (10, -38, 40, -6)), "namibia-roads": (q.Proj(11.3, -16.7, 56), "NAM", "NA", 5, .35, 30, (-2, -42, 40, -4)), "namibia-phone": (q.Proj(11.3, -16.7, 56), "NAM", "NA", 5, .35, 30, (-2, -42, 40, -4)), "eswatini-phone": (q.Proj(30.65, -25.6, 400), "SWZ", "SZ", 5, .35, 20, (27, -30, 36, -22.5)), "ghana-phone": (q.Proj(-3.3, 11.3, 110), "GHA", "GH", 5, .35, 30, (-20, -6, 16, 24)), "nigeria-states": (q.Proj(2.6, 14.0, 62), "NGA", "NG", 5, .35, 30, (-12, -8, 30, 28)),
       "greece-phone": (q.Proj(19.3, 41.8, 72), "GRC", "GR", 5, .35, 45, (5, 28, 45, 50)), "croatia-phone": (q.Proj(13.3, 46.65, 92), "HRV", "HR", 5, .35, 45, (8, 39, 24, 50)), "portugal-phone": (q.Proj(-9.55, 42.2, 100), "PRT", "PT", 5, .35, 45, (-12, 28, 12, 50)),
       "sweden-phone": (q.Proj(10.8, 69.1, 30), "SWE", "SE", 5, .35, 45, (-8, 48, 45, 75)), "denmark-roads": (q.Proj(8.0, 57.8, 80), "DNK", "DK", 5, .35, 45, (2, 51, 21, 61)), "netherlands-roads": (q.Proj(3.2, 53.65, 128), "NLD", "NL", 5, .35, 45, (-1, 48.5, 12, 56)), "belgium-roads": (q.Proj(2.4, 51.6, 150), "BEL", "BE", 5, .35, 45, (-1, 47, 11, 54)),
       "hungary-roads": (q.Proj(16.0, 48.65, 98), "HUN", "HU", 5, .35, 45, (10, 42, 29, 52)),
       "bulgaria-roads": (q.Proj(22.3, 44.3, 105), "BGR", "BG", 5, .35, 45, (16, 37, 35, 48)),
       "ukraine-roads": (q.Proj(22.0, 52.5, 46), "UKR", "UA", 5, .35, 45, (10, 38, 52, 59)), "guatemala-phone": (q.Proj(-92.25, 17.82, 128), "GTM", "GT", 5, .35, 45, (-100, 8, -80, 25)), "panama-phone": (q.Proj(-83.08, 9.68, 108), "PAN", "PA", 5, .35, 45, (-90, 2, -70, 14)), "uruguay-phone": (q.Proj(-58.6, -30.0, 95), "URY", "UY", 5, .35, 45, (-66, -42, -45, -23)), "bolivia-phone": (q.Proj(-69.8, -9.5, 45), "BOL", "BO", 5, .35, 45, (-85, -35, -45, 2)), "colombia-phone": (q.Proj(-79.2, 12.6, 50), "COL", "CO", 5, .35, 45, (-90, -14, -58, 20)),
       "romania-phone": (q.Proj(20.1, 48.4, 88), "ROU", "RO", 5, .35, 45, (14, 40, 35, 52)),
       "serbia-phone": (q.Proj(18.7, 46.3, 108), "SRB", "RS", 5, .35, 45, (13, 39, 27, 49)),
       "slovenia-phone": (q.Proj(13.35, 46.9, 200), "SVN", "SI", 5, .35, 45, (10, 43, 20, 49.5)),
       "estonia-roads": (q.Proj(21.7, 59.75, 150), "EST", "EE", 5, .35, 45, (17, 55, 33, 63)),
       "latvia-roads": (q.Proj(20.9, 58.15, 115), "LVA", "LV", 5, .35, 45, (15, 52, 34, 62)),
       "lithuania-phone": (q.Proj(20.9, 56.5, 130), "LTU", "LT", 5, .35, 45, (15, 51, 32, 60)),
       "bosnia-phone": (q.Proj(15.7, 45.3, 155), "BIH", "BA", 5, .35, 45, (11, 39, 24, 49)),
       "montenegro-phone": (q.Proj(18.4, 43.6, 250), "MNE", "ME", 5, .35, 45, (14, 39, 24, 47)),
       "macedonia-phone": (q.Proj(20.4, 42.4, 220), "MKD", "MK", 5, .35, 45, (17, 38, 26, 45)),
       "cambodia-roads": (q.Proj(102.1, 14.95, 125), "KHM", "KH", 5, .35, 45, (95, 5, 115, 20)),
       "srilanka-phone": (q.Proj(79.4, 9.95, 190), "LKA", "LK", 5, .35, 45, (74, 2, 88, 14)),
       "bangladesh-phone": (q.Proj(88.0, 26.65, 130), "BGD", "BD", 5, .35, 45, (82, 16, 99, 31)),
       "nepal-phone": (q.Proj(79.9, 30.6, 130), "NPL", "NP", 5, .35, 45, (74, 21, 94, 36)),
       "bhutan-phone": (q.Proj(88.6, 28.45, 300), "BTN", "BT", 5, .35, 45, (85, 23, 96, 32)),
       "laos-phone": (q.Proj(99.9, 22.65, 82), "LAO", "LA", 5, .35, 45, (90, 8, 117, 28)),
       "taiwan-poles": (q.Proj(119.2, 25.5, 165), "TWN", "TW", 5, .35, 45, (114, 18, 126, 29)),
       "chile-roads": (q.Proj(-73.75, -31.95, 59), "CHL", "CL", 6, .3, 40, (-78, -57, -64, -16)),
       "thailand-roads": (q.Proj(97.2, 20.6, 50), "THA", "TH", 5, .35, 45, (80, -3, 123, 28)),
       "turkey-phone": (q.Proj(25.5, 42.3, 42), "TUR", "TR", 5, .35, 45, (8, 26, 62, 50)),
       "thailand-phone": (q.Proj(97.2, 20.6, 50), "THA", "TH", 5, .35, 45, (80, -3, 123, 28)),
       "germany-phone": (q.Proj(5.86, 55.06, 62), "DEU", "DE", 5, .35, 45, (-9, 42, 30, 60)),
       "france-phone": (q.Proj(-5.3, 51.2, 52), "FRA", "FR", 5, .35, 45, (-20, 36, 24, 56)), "france-departments": (q.Proj(-5.3, 51.2, 52), "FRA", "FR", 5, .35, 45, (-20, 36, 24, 56)),
       "italy-phone": (q.Proj(6.5, 47.2, 50), "ITA", "IT", 5, .35, 45, (-9, 30, 34, 52)),
       "russia-phone": (q.Proj(18.8, 78.2, 11.6), "RUS", "RU", 4.5, .25, 45, (5, 28, 180, 80))}
CLOSE = {"france-departments": 4}  # towns with that many thousand people may stand close to a bigger one, so the search finds Biarritz (next to Bayonne) and Arcachon
P, A3, CC, LEAST, TOL, BIG, WORLD = SET[KEY]; rd = lambda f: json.load(open(f, encoding="utf-8"))
def js(p): t = open(os.path.join(OUT, p), encoding="utf-8").read(); return t, json.JSONDecoder().raw_decode(t, t.index("{"))[0]
D = js(f"data/{KEY}.js")[1]; ITEMS = (D["layers"].get("province") or D["layers"].get("3") or D["layers"].get("department") or next(iter(D["layers"].values())))["items"]
INSET = {}; FINE = min(1, P.s / 40)  # both carriageways are half a kilometer apart at most
if KEY == "usa-states":
    from north_america_states import US_PLACE as INSET  # Alaska and Hawaii are drawn below the west
if KEY == "spain-provinces": _x, _y = P(-18.2, 29.45); INSET = dict.fromkeys(("GC", "TF"), (.92, 556 - _x * .92, 508 - _y * .92))  # the Canaries, as in spain.py

if KEY == "malaysia-roads": from malaysia_roads import PLACE; INSET = {"Q": PLACE}  # Borneo is drawn smaller and next to the mainland

if KEY == "chile-roads": from chile_roads import PLACE as INSET, NORTH, SOUTH, back  # three pieces side by side

exact = lambda lo, la: ((lo - P.lon0) * P.s, (P.y0 - merc(la)) * P.s)  # not rounded: the two carriageways of a motorway would fall on each other and break into pieces
lines = lambda g: [l for l in (g.geoms if hasattr(g, "geoms") else [g]) if l.geom_type == "LineString" and l.length]
poly = lambda d: unary_union([q.Polygon([tuple(map(float, c.split(","))) for c in r.rstrip("Z").split("L")]).buffer(0) for r in d.split("M")[1:] if r.count("L") > 1])
def thin(g, tol): return linemerge(unary_union(lines(g))).simplify(tol) if len(lines(g)) > 1 else g.simplify(tol)


def borders():
    """every border between two areas once"""
    seg = collections.defaultdict(set)
    for k, v in ITEMS.items():
        for ring in v["d"].split("M")[1:]:
            p = [tuple(map(float, c.split(","))) for c in ring.rstrip("Z").split("L")]
            for a, b in zip(p, p[1:] + p[:1]): seg[min(a, b), max(a, b)].add(k)
    return q.line_path(linemerge(MultiLineString([s for s, k in seg.items() if len(k) > 1])))


def towns(have):
    rows = []
    for l in open(GN, encoding="utf-8"):
        f = l.rstrip("\n").split("\t")
        if f[8] != CC or f[7] in ("PPLX", "PPLH", "PPLQ", "PPLW") or CC == "RU" and re.search("[А-я]", f[1]) or sunk(f[1], float(f[5])) or f[1] in ("Budta", "Malingao", "Iligan City"): continue  # two villages with over a million people in GeoNames, one city twice
        lon, lat, pop = float(f[5]), float(f[4]), int(f[14] or 0) / 1000; put = (NORTH if lat > -32.1 else SOUTH if lat < -40.35 else None) if CC == "CL" else INSET.get("GC" if CC == "ES" and f[10] == "53" else "Q" if CC == "MY" and lon > 108 else f[10]); x, y = P(lon - 360 if put and lon > 0 and CC == "US" else lon, lat)
        if put: s, dx, dy = put; x, y = round(x * s + dx, 1), round(y * s + dy, 1)
        if D["fit"][0] - 9 < x < D["fit"][2] + 9 and D["fit"][1] - 9 < y < D["fit"][3] + 9: rows.append([NAMES.get(f[1], f[1]) if CC != "RU" else q.ru_town(f[1]), x, y, pop])
    rows.sort(key=lambda r: (-r[3], len(r[0]))); big = []
    if have is None: # the biggest cities, two of them never at the same place. Capitals come with the areas
        have = big; cap = [v["city"] for v in ITEMS.values() if v.get("city")]
        for n, x, y, w in rows:
            if len(big) < BIG and all(math.hypot(a - x, b - y) > LEAST * 1.6 for _, a, b, _ in big): big.append([n, x, y, round(w)])
        for n, x, y in cap:
            near = [r for r in rows if math.hypot(r[1] - x, r[2] - y) < 5 and (fold(r[0]) == fold(n) or fold(r[0]) not in {fold(c[0]) for c in cap})]; w = max([r[3] for r in near if fold(r[0]) == fold(n)] or [r[3] for r in near[:1]] or [1])
            big[:] = [b for b in big if math.hypot(b[1] - x, b[2] - y) > LEAST or b[3] > w * 3 and fold(b[0]) != fold(n)] + [[n, x, y, max(1, round(w))]]
        big.sort(key=lambda r: -r[3])
    seen, keep, names = [(c[1], c[2]) for c in have], [], {(fold(c[0])): (c[1], c[2]) for c in have}
    for n, x, y, w in rows:
        t = names.get(fold(n))
        if t and math.hypot(t[0] - x, t[1] - y) < P.s * .25: continue
        d = min(math.hypot(a - x, b - y) for a, b in seen)
        if d < (LEAST * .35 if w >= CLOSE.get(KEY, 1e9) else LEAST): continue
        seen.append((x, y)); keep.append([n, x, y, round(w) if w >= 10 else round(w, 1), round(d, 1)])
    return big, keep


NAMES = {"Marne La Vallée": "Marne-la-Vallée", "Dunkirk": "Dunkerque", "New York City": "New York", "Montréal": "Montreal", "Québec": "Quebec", "Munich": "München", "Nuremberg": "Nürnberg", "Cologne": "Köln", "Hanover": "Hannover", "Vienna": "Wien", "Geneva": "Genève", "Lucerne": "Luzern", "Zurich": "Zürich",
         "Frankfurt am Main": "Frankfurt", "Universitäts- und Hansestadt Greifswald": "Greifswald", "Hansestadt Stade": "Stade", "Hansestadt Salzwedel": "Salzwedel", "Eisleben Lutherstadt": "Eisleben", "Brunswick": "Braunschweig", "Hamelin": "Hameln", "Constance": "Konstanz", "Sankt Pölten": "St. Pölten", "Biel/Bienne": "Biel", "Paranaque City": "Parañaque", "Legaspi": "Legazpi", "Magugpo Poblacion": "Tagum", "Davao": "Davao City", "NIA Valencia": "Valencia", "Bago City": "Bago", "Cabanatuan City": "Cabanatuan"}


def write(key, O): q.write_js(os.path.join(OUT, "geo", key + ".js"), "window.LEARN_GEO", O); print(key, {k: len(json.dumps(v, ensure_ascii=False)) // 1024 for k, v in O.items()}, "KB,", len(O["roads"]), "roads:", [r[0] for r in O["roads"][:10]], len(O["towns"]), "towns; big:", [c[0] for c in O.get("cities", [])[:9]])


if WORLD is None: # the page of the phone codes has the same projection and everything but the borders
    old = json.loads(re.search(r"\{.*?\};\n", js(f"geo/{KEY.split('-')[0]}-phone.js")[0], re.S)[0].rstrip().rstrip(";")); t = js(f"geo/{KEY.split('-')[0]}-phone.js")[0]
    write(KEY, dict(roads=old["roads"], rivers=old["rivers"], lakes=old["lakes"], lines=borders(), towns=json.JSONDecoder().raw_decode(t, t.index("[", t.index("LEARN_GEO.towns")))[0])); sys.exit()

m = 60; F = D["fit"]; view = box(F[0] - F[2] * .35, F[1] - F[3] * .35, F[2] * 1.35, F[3] * 1.35); world = box(*WORLD); own = unary_union([poly(v["d"]) for k, v in ITEMS.items() if k not in INSET]) if not D["base"].get("own") else poly(D["base"]["own"])  # blocks of a grid are no land
if KEY == "chile-roads": view = box(-60, -5, 269, 652)  # only the middle piece
def flat(g): # to the map, with the insets
    o = [q.project(g, P)]
    for s, dx, dy in INSET.values(): o.append(affine_transform(o[0], [s, 0, 0, s, dx, dy]))
    return o
AREA = {k: poly(ITEMS[k]["d"]).buffer(.6) for k in INSET}
if A3 == "MYS": _g = unary_union([q.project(make_valid(shape(f["geometry"])).intersection(box(108.7, -4.6, 119.6, 7.6)), P) for f in rd(os.path.join(G, "ne_10m_admin_0_countries.geojson"))["features"] if f["properties"]["ADM0_A3"] == A3]); _s, _x, _y = INSET["Q"]; AREA["Q"] = affine_transform(_g, [_s, 0, 0, _s, _x, _y]).buffer(.6)  # all of the Malaysian part, also Sabah
KEEP = unary_union(list(AREA.values())).envelope if AREA else None
cut = lambda g, pad=3: g.difference(unary_union([a.envelope.buffer(pad, join_style=2) for a in AREA.values()])) if AREA else g # the neighbor country ends where an inset begins


def on_map(g, inside=False):
    """lines of the world on the map: the main part, and what belongs into an inset"""
    a, *rest = flat(g); o = [cut(a.intersection(view), .5)]
    for k, r in zip(AREA, rest): o.append(r.intersection(AREA[k]))
    return [l for x in o for l in lines(x)]


# ---- roads
R = collections.defaultdict(list)
if FILES:
    seen = set()
    for f in FILES:
        for e in rd(f)["elements"]:
            if e["type"] != "way" or e["id"] in seen or len(e.get("geometry", [])) < 2: continue
            seen.add(e["id"]); l = LineString([exact(c["lon"], c["lat"]) for c in e["geometry"]])
            if A3 == "ESP" and e["geometry"][0]["lon"] < -12: s, dx, dy = INSET["GC"]; l = affine_transform(l, [s, 0, 0, s, dx, dy])
            r = re.split(r"\s*;\s*", e["tags"].get("ref", ""))[0].replace(" ", "")  # Indonesia: most national roads outside Java have no number
            if A3 == "PHL": r = r if re.fullmatch(r"E\d+|\d{1,2}", r) else ""  # three digits: too many, only the line is drawn
            if A3 == "IDN" and not r.isdigit(): r = ""  # AH2 is the Asian Highway, not on the signs
            if A3 == "CHE": r = ("A" if e["tags"]["highway"] == "motorway" else "") + r.lstrip("A")
            if l.length and (A3 != "AUT" or r[0] in "AS"): R[r].append(l)
    for n, v in R.items(): # both carriageways as one line, see road_map.py
        out, used, u = [], set(), unary_union(v); u = linemerge(u) if hasattr(u, "geoms") else u
        for l in sorted(lines(u), key=lambda l: -l.length):
            pts = [l.interpolate(i * .08 * FINE) for i in range(int(l.length / .08 / FINE) + 1)] + [l.interpolate(1, normalized=True)]; run, last = [], None; c = lambda p: (round(p.x / .18 / FINE), round(p.y / .18 / FINE))
            for p in pts:
                x, y = c(p)
                if any((x + a, y + b) in used for a in (-1, 0, 1) for b in (-1, 0, 1)):
                    if len(run) > 1: out.append(LineString([*run, (p.x, p.y)]))
                    run = []; last = (p.x, p.y)
                else: run += [last, (p.x, p.y)] if last and not run else [(p.x, p.y)]; last = None
            if len(run) > 1: out.append(LineString(run))
            used |= {c(p) for p in pts}
        R[n] = out
else:
    BARE = {"AUS": [(112, -44, 155, -10)], "MYS": [(99, .5, 120, 8), "Road"], "KOR": [(124, 32, 132, 39), "Road"], "SWE": [(10, 55, 25, 70)], "GRC": [(19, 34, 30, 42), "Road"], "HRV": [(13, 42, 20, 47), "Road"], "KAZ": [(38, 34, 96, 62), "Road"], "KGZ": [(64, 35, 86, 48), "Road"], "KEN": [(33.5, -5, 42, 5.6), "Road"], "SWZ": [(30.6, -27.5, 32.3, -25.6), "Road", "Unknown"], "GHA": [(-3.4, 4.5, 1.3, 11.3), "Road"], "NGA": [(2.5, 4, 15, 14), "Road"], "GEO": [(38, 39, 49, 45), "Road"], "ISR": [(32, 28, 38, 35), "Road"], "JOR": [(33, 28, 41, 35), "Road"], "LBN": [(33, 31, 39, 37), "Road", "Unknown"], "OMN": [(50, 15, 62, 29), "Road"], "ARE": [(49, 21, 59, 28), "Road"], "CYP": [(30, 33, 36, 37), "Road", "Unknown"], "DNK": [(8, 54.5, 15.3, 57.9), "Road"], "PRT": [(-10, 36, -6, 43), "Road"], "NLD": [(3, 50.5, 7.5, 54)], "BEL": [(2.4, 49.4, 6.6, 51.6)], "CZE": [(11.9, 48.4, 19, 51.2), "Road"], "SVK": [(16.7, 47.6, 22.7, 49.7), "Road"]}; mine = own.buffer(1)
    BARE["HUN"] = [(16, 45.5, 23, 48.7), "Road", "Unknown"]
    BARE["BGR"] = [(22, 41, 29, 44.5), "Road", "Unknown"]
    BARE["UKR"] = [(22, 44.2, 40.4, 52.5), "Road", "Unknown"]
    BARE["GTM"] = [(-92.3, 13.7, -88.2, 17.9), "Road", "Unknown"]
    BARE["PAN"] = [(-83.1, 7.1, -77.1, 9.7), "Road", "Unknown"]
    BARE["URY"] = [(-58.5, -35, -53, -30), "Road", "Unknown"]
    BARE["BOL"] = [(-69.7, -23, -57.4, -9.6), "Road", "Unknown"]
    BARE["COL"] = [(-79.2, -4.4, -66.7, 12.6), "Road", "Unknown"]
    BARE["ROU"] = [(20, 43.5, 30, 48.5), "Road", "Unknown"]
    BARE["SRB"] = [(18.5, 42, 23.1, 46.3), "Road", "Unknown"]
    BARE["SVN"] = [(13.3, 45.3, 16.7, 47), "Road", "Unknown"]
    BARE["EST"] = [(21.6, 57.4, 28.3, 59.8), "Road", "Unknown"]
    BARE["LVA"] = [(20.9, 55.6, 28.3, 58.1), "Road", "Unknown"]
    BARE["LTU"] = [(20.9, 53.8, 26.9, 56.5), "Road", "Unknown"]
    BARE["BIH"] = [(15.7, 42.5, 19.7, 45.3), "Road", "Unknown"]
    BARE["MNE"] = [(18.4, 41.8, 20.4, 43.6), "Road", "Unknown"]
    BARE["MKD"] = [(20.4, 40.8, 23.1, 42.4), "Road", "Unknown"]
    BARE["KHM"] = [(102.1, 10.2, 107.8, 14.9), "Road", "Unknown"]
    BARE["LKA"] = [(79.5, 5.8, 82, 9.9), "Road", "Unknown"]
    BARE["BGD"] = [(88, 20.5, 92.7, 26.7), "Road", "Unknown"]
    BARE["NPL"] = [(80, 26.3, 88.3, 30.5), "Road", "Unknown"]
    BARE["BTN"] = [(88.7, 26.6, 92.2, 28.4), "Road", "Unknown"]
    BARE["LAO"] = [(99.9, 13.7, 107.9, 22.7), "Road", "Unknown"]
    BARE["TWN"] = [(119, 21.5, 122.5, 25.5), "Road", "Unknown"]
    BARE["CHL"] = [(-76.5, -56, -66, -17), "Road", "Unknown"]
    if A3 in ("MYS", "CHL"): mine = unary_union([own.buffer(1), *AREA.values()])
    for f in rd(os.path.join(G, "ne_roads.geojson"))["features"]:
        p = f["properties"]; n = (p["name"] or "").strip()
        if A3 in BARE: # Natural Earth has neither the country nor a number there, only the lines
            if f["geometry"] and p["type"] in ("Major Highway", "Secondary Highway", *BARE[A3][1:]) and shape(f["geometry"]).intersects(box(*BARE[A3][0])): R[""] += [l for g in on_map(shape(f["geometry"])) for l in lines(g.intersection(mine))]
            continue
        if p["sov_a3"] != A3 or not n or "Ferry" in p["type"] or p["level"] == "U/C": continue
        if A3 == "USA":
            if p["level"] not in ("Interstate", "Federal") or not re.fullmatch(r"\d+[A-Z]?", n) or p["level"] == "Interstate" and len(n) > 2: continue
            n = ("I-" if p["level"] == "Interstate" else "US ") + n
        g = shape(f["geometry"])
        if KEY == "usa-states" and g.bounds[0] > 0: continue
        R[n] += on_map(g)
roads = []
for n, v in R.items():
    if not v: continue
    s = thin(MultiLineString(v), TOL); ls = [l for l in lines(s) if l.length > (.4 * FINE if FILES else 1.2)]
    if ls: s = MultiLineString(ls); roads.append([n, q.line_path(s), round(s.length)])
roads = [r for r in roads if r[1]]; roads.sort(key=lambda r: (not r[0].startswith(("I-", "A")), -r[2])) # the numbers of freeways are written first

# ---- rivers, lakes, neighbors. The only river of Iceland there has two names, one of them wrong
RV = collections.defaultdict(list)
for f in rd(os.path.join(G, "rivers.geojson"))["features"]:
    if f["geometry"] and f["geometry"]["coordinates"] and shape(f["geometry"]).intersects(world): RV["Þjórsá" if A3 == "ISL" else f["properties"]["name"] or ""] += on_map(shape(f["geometry"]).intersection(world))
rivers = [r for r in ([n, q.line_path(thin(MultiLineString(v), TOL + .1))] for n, v in RV.items() if v) if r[1]]
lk = []
for f in rd(os.path.join(G, "ne_10m_lakes.geojson"))["features"]:
    if f["geometry"] and shape(f["geometry"]).intersects(world):
        a, *rest = flat(make_valid(shape(f["geometry"])).intersection(world)); lk += [cut(a.buffer(0).intersection(view), .5), *(r.buffer(0).intersection(AREA[k]) for k, r in zip(AREA, rest))]
lakes = q.area_path(unary_union([l.buffer(0) for l in lk]).simplify(.3), 3 if WORLD[2] < 0 else .8)
O = dict(roads=roads, rivers=rivers, lakes=lakes, lines=borders())
if KEY in ("usa-states", "canada-provinces"): # the data of these pages has no neighbors. A little under the own country, so that no gap shows
    nb = [f for f in rd(os.path.join(G, "ne_10m_admin_0_countries.geojson"))["features"] if f["properties"]["ADM0_A3"] != A3 and shape(f["geometry"]).intersects(world)]
    land = unary_union([q.project(make_valid(shape(f["geometry"])).intersection(world), P).buffer(0) for f in nb]).intersection(view).buffer(.8).difference(own)
    O["land"] = q.area_path(cut(land).simplify(.35), 1.2)
O["cities"], O["towns"] = towns(None)
write(KEY, O)
