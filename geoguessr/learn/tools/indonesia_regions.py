"""Regions of Indonesia: indonesia-provinces (38 provinces, main islands) and indonesia-kabupaten (416 kabupaten and 98 cities).

    MAPSHAPER=.../mapshaper python -I indonesia_regions.py SOURCES WORK LEARN

SOURCES:
  adm2.geojson     kabupaten and cities, geoBoundaries / Badan Pusat Statistik, OCHA (CC BY 3.0 IGO), state of 2020. Nothing has changed since but some names
                   link in https://www.geoboundaries.org/api/current/gbOpen/IDN/ADM2/
  wd.csv           Wikidata (CC0): province (P131) and seat (P36) of every kabupaten (Q3191695) and city (Q3199141)
                   columns i, iLabel (Indonesian), t, pLabel, cLabel, cc (P625 of the seat)
  ID.txt           GeoNames (CC BY 4.0), https://download.geonames.org/export/dump/ID.zip
  countries.geojson  Natural Earth 1:10m "Admin 0 - countries" (public domain), the neighbors
Provinces are the kabupaten put together, so both maps match. Papua has six provinces since 2022."""
import collections, csv, os, random, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.stdout.reconfigure(encoding="utf-8")
import quizlib as q
from shapely import STRtree
from shapely.geometry import Point, box
SRC, WORK, LEARN = (os.path.abspath(p).replace("\\", "/") for p in sys.argv[1:4]); os.makedirs(WORK, exist_ok=True)
P = q.Proj(95, 6.1, 40); slug = lambda s: re.sub(r"[^a-z]", "", s.lower())

# code: name on signs, English, short form on posters, capital, group (island), first digits of the postal codes
PROV = {
    "AC": ("Aceh", None, "Aceh", ("Banda Aceh", 95.32, 5.55), "sumatra", "23, 24"), "SU": ("Sumatera Utara", "North Sumatra", "Sumut", ("Medan", 98.67, 3.59), "sumatra", "20 to 22"),
    "SB": ("Sumatera Barat", "West Sumatra", "Sumbar", ("Padang", 100.35, -.95), "sumatra", "25 to 27"), "RI": ("Riau", None, "Riau", ("Pekanbaru", 101.45, .53), "sumatra", "28, 29"),
    "KR": ("Kepulauan Riau", "Riau Islands", "Kepri", ("Tanjung Pinang", 104.45, .92), "sumatra", "29"), "JA": ("Jambi", None, "Jambi", ("Jambi", 103.61, -1.6), "sumatra", "36, 37"),
    "BE": ("Bengkulu", None, "Bengkulu", ("Bengkulu", 102.26, -3.8), "sumatra", "38, 39"), "SS": ("Sumatera Selatan", "South Sumatra", "Sumsel", ("Palembang", 104.76, -2.99), "sumatra", "30 to 32"),
    "BB": ("Kepulauan Bangka Belitung", "Bangka Belitung", "Babel", ("Pangkal Pinang", 106.11, -2.13), "sumatra", "33"), "LA": ("Lampung", None, "Lampung", ("Bandar Lampung", 105.26, -5.43), "sumatra", "34, 35"),
    "BT": ("Banten", None, "Banten", ("Serang", 106.15, -6.12), "java", "15, 42"), "JK": ("Jakarta", None, "DKI", None, "java", "10 to 14"),
    "JB": ("Jawa Barat", "West Java", "Jabar", ("Bandung", 107.61, -6.91), "java", "16, 17, 40 to 46"), "JT": ("Jawa Tengah", "Central Java", "Jateng", ("Semarang", 110.42, -6.99), "java", "50 to 54, 56 to 59"),
    "YO": ("Yogyakarta", None, "DIY", None, "java", "55"), "JI": ("Jawa Timur", "East Java", "Jatim", ("Surabaya", 112.75, -7.25), "java", "60 to 69"),
    "BA": ("Bali", None, "Bali", ("Denpasar", 115.21, -8.65), "nusa", "80 to 82"), "NB": ("Nusa Tenggara Barat", "West Nusa Tenggara", "NTB", ("Mataram", 116.11, -8.58), "nusa", "83, 84"),
    "NT": ("Nusa Tenggara Timur", "East Nusa Tenggara", "NTT", ("Kupang", 123.6, -10.17), "nusa", "85 to 87"),
    "KB": ("Kalimantan Barat", "West Kalimantan", "Kalbar", ("Pontianak", 109.33, -.03), "kalimantan", "78, 79"), "KT": ("Kalimantan Tengah", "Central Kalimantan", "Kalteng", ("Palangka Raya", 113.92, -2.21), "kalimantan", "73, 74"),
    "KS": ("Kalimantan Selatan", "South Kalimantan", "Kalsel", ("Banjarbaru", 114.83, -3.44), "kalimantan", "70 to 72"), "KI": ("Kalimantan Timur", "East Kalimantan", "Kaltim", ("Samarinda", 117.15, -.5), "kalimantan", "75, 76"),
    "KU": ("Kalimantan Utara", "North Kalimantan", "Kaltara", ("Tanjung Selor", 117.36, 2.84), "kalimantan", "77"),
    "SA": ("Sulawesi Utara", "North Sulawesi", "Sulut", ("Manado", 124.84, 1.49), "sulawesi", "95"), "GO": ("Gorontalo", None, "Gorontalo", ("Gorontalo", 123.06, .54), "sulawesi", "96"),
    "ST": ("Sulawesi Tengah", "Central Sulawesi", "Sulteng", ("Palu", 119.87, -.9), "sulawesi", "94"), "SR": ("Sulawesi Barat", "West Sulawesi", "Sulbar", ("Mamuju", 118.89, -2.68), "sulawesi", "91"),
    "SN": ("Sulawesi Selatan", "South Sulawesi", "Sulsel", ("Makassar", 119.43, -5.15), "sulawesi", "90 to 92"), "SG": ("Sulawesi Tenggara", "Southeast Sulawesi", "Sultra", ("Kendari", 122.51, -3.97), "sulawesi", "93"),
    "MA": ("Maluku", None, "Maluku", ("Ambon", 128.18, -3.7), "maluku", "97"), "MU": ("Maluku Utara", "North Maluku", "Malut", ("Sofifi", 127.56, .74), "maluku", "97"),
    "PB": ("Papua Barat", "West Papua", "Pabar", ("Manokwari", 134.06, -.86), "papua", "98"), "PD": ("Papua Barat Daya", "Southwest Papua", "PBD", ("Sorong", 131.25, -.88), "papua", "98"),
    "PA": ("Papua", None, "Papua", ("Jayapura", 140.72, -2.53), "papua", "98, 99"), "PT": ("Papua Tengah", "Central Papua", "Pateng", ("Nabire", 135.5, -3.37), "papua", "98, 99"),
    "PE": ("Papua Pegunungan", "Highland Papua", "Papeg", ("Wamena", 138.95, -4.1), "papua", "99"), "PS": ("Papua Selatan", "South Papua", "Pasel", ("Merauke", 140.4, -8.49), "papua", "99")}
SIZE = dict(AC=23, SU=33, SB=19, RI=12, KR=7, JA=11, BE=10, SS=17, BB=7, LA=15, BT=8, JK=6, JB=27, JT=35, YO=5, JI=38, BA=9, NB=10, NT=22, KB=14, KT=14, KS=13, KI=10, KU=5, SA=15, GO=6, ST=13, SR=6, SN=24, SG=17, MA=11, MU=10, PB=7, PD=6, PA=9, PT=8, PE=8, PS=4)
NEW = {"Toba Samosir": "Toba", "Mahakam Hulu": "Mahakam Ulu", "Mamuju Utara": "Pasangkayu", "Maluku Tenggara Barat": "Kepulauan Tanimbar", "Siau Tagulandang Biaro": "Kepulauan Siau Tagulandang Biaro", "Tulangbawang": "Tulang Bawang",
       "Banyu Asin": "Banyuasin", "Karang Asem": "Karangasem", "Batang Hari": "Batanghari", "Toli-Toli": "Tolitoli", "Pangkajene Dan Kepulauan": "Pangkajene dan Kepulauan", "Kota Baru": "Kotabaru", "Kota Sawah Lunto": "Kota Sawahlunto", "Kota Banjar Baru": "Kota Banjarbaru"}
WAS = {"Toba", "Pasangkayu", "Kepulauan Tanimbar"}  # really another name, not only another spelling
WATER = {"Danau", "Danau Toba", "Hutan", "Waduk Cirata", "Wadung Kedungombo"}
WD = {"Q10365": "Ciamis", "Kotamobagu": "Kota Kotamobagu"}
SEAT = {  # where the sources differ or say nothing
    "Halmahera Timur": ("Maba", 128.29, .7), "Halmahera Utara": ("Tobelo", 128.0, 1.73), "Kayong Utara": ("Sukadana", 109.95, -1.24), "Aceh Besar": ("Jantho", 95.61, 5.297), "Aceh Utara": ("Lhoksukon", 97.32, 5.05), "Bangka Selatan": ("Toboali", 106.46, -3.01), "Batang Hari": ("Muara Bulian", 103.26, -1.72), "Bekasi": ("Cikarang", 107.15, -6.31), "Bima": ("Woha", 118.65, -8.6),
    "Blitar": ("Kanigoro", 112.22, -8.13), "Ciamis": ("Ciamis", 108.35, -7.33), "Gunung Mas": ("Kuala Kurun", 113.87, -1.1), "Kediri": ("Ngasem", 112.05, -7.8), "Kepulauan Mentawai": ("Tuapejat", 99.59, -2.03), "Kepulauan Seribu": ("Pulau Pramuka", 106.61, -5.75),
    "Kepulauan Talaud": ("Melonguane", 126.69, 4.0), "Konawe Utara": ("Wanggudu", 122.0, -3.45), "Langkat": ("Stabat", 98.45, 3.76), "Maluku Tengah": ("Masohi", 128.93, -3.3), "Mamuju Utara": ("Pasangkayu", 119.37, -1.17), "Melawi": ("Nanga Pinoh", 111.74, -.34),
    "Minahasa Selatan": ("Amurang", 124.58, 1.19), "Nias": ("Gido", 97.7, 1.13), "Ogan Komering Ulu Selatan": ("Muaradua", 104.07, -4.53), "Pasuruan": ("Bangil", 112.79, -7.6), "Pidie Jaya": ("Meureudu", 96.25, 5.24), "Sabu Raijua": ("Seba", 121.84, -10.49),
    "Siau Tagulandang Biaro": ("Ondong", 125.37, 2.73), "Simalungun": ("Pamatang Raya", 98.86, 2.97), "Sukamara": ("Sukamara", 111.18, -2.71), "Sumba Tengah": ("Waibakul", 119.57, -9.58), "Tulang Bawang Barat": ("Panaragan Jaya", 105.09, -4.53), "Yahukimo": ("Dekai", 139.47, -4.86)}
# islands: name, group, a point on it
ISLE = {"sumatra": ("Sumatra", "big", 102, -1), "java": ("Java", "big", 110, -7.2), "kalimantan": ("Kalimantan", "big", 113.5, -1), "sulawesi": ("Sulawesi", "big", 120.2, -3.2), "papua": ("Papua", "big", 138, -4),
        "bali": ("Bali", "nusa", 115.15, -8.4), "lombok": ("Lombok", "nusa", 116.3, -8.6), "sumbawa": ("Sumbawa", "nusa", 117.6, -8.7), "sumba": ("Sumba", "nusa", 119.9, -9.7), "flores": ("Flores", "nusa", 121.2, -8.65), "timor": ("Timor", "nusa", 124.3, -9.7),
        "rote": ("Rote", "nusa", 123.1, -10.75), "alor": ("Alor", "nusa", 124.7, -8.3), "lembata": ("Lembata", "nusa", 123.55, -8.4), "sabu": ("Sabu", "nusa", 121.85, -10.52),
        "madura": ("Madura", "west", 113.4, -7.03), "bangka": ("Bangka", "west", 106.0, -2.3), "belitung": ("Belitung", "west", 107.9, -2.9), "batam": ("Batam", "west", 104.05, 1.08), "bintan": ("Bintan", "west", 104.55, 1.08), "natuna": ("Natuna", "west", 108.2, 3.95),
        "nias": ("Nias", "west", 97.7, 1.05), "simeulue": ("Simeulue", "west", 96.05, 2.6), "siberut": ("Siberut", "west", 98.9, -1.4),
        "halmahera": ("Halmahera", "east", 127.9, .9), "ternate": ("Ternate", "east", 127.33, .8), "morotai": ("Morotai", "east", 128.45, 2.3), "ambon": ("Ambon", "east", 128.1, -3.62), "seram": ("Seram", "east", 129.4, -3.1), "buru": ("Buru", "east", 126.7, -3.4),
        "tanimbar": ("Yamdena", "east", 131.4, -7.6), "biak": ("Biak", "east", 136.0, -1.0), "yapen": ("Yapen", "east", 136.2, -1.78), "buton": ("Buton", "east", 122.95, -5.1), "muna": ("Muna", "east", 122.6, -4.95), "selayar": ("Selayar", "east", 120.5, -6.1)}


def shades(geoms):
    """0-3 so that neighbors differ, like in dach_regions.py: quizlib's single pass is too slow and too weak for 514 areas"""
    ks = list(geoms); tree = STRtree([geoms[k] for k in ks]); nb = {i: set() for i in range(len(ks))}; R = random.Random(1)
    for i, k in enumerate(ks):
        for j in tree.query(geoms[k], predicate="dwithin", distance=.3):
            if j != i: nb[i].add(int(j)); nb[int(j)].add(i)
    c = {}; score = lambda i, v: sum(c.get(n) == v for n in nb[i])
    for i in sorted(nb, key=lambda i: -len(nb[i])): c[i] = min(range(4), key=lambda v: score(i, v))
    for _ in range(100000):
        bad = [i for i in nb if score(i, c[i])]
        if not bad: break
        i = R.choice(bad); s = [score(i, v) + R.random() * .9 for v in range(4)]; c[i] = R.randrange(4) if R.random() < .03 else s.index(min(s))
    return {k: c[i] for i, k in enumerate(ks)}


q._shades = shades
F = q.simplify(f"{SRC}/adm2.geojson", os.environ.get("KEEP", ".9%"), WORK, name="id_adm2.json")["features"]; G = {f["properties"]["shapeName"]: q.shape(f["geometry"]).buffer(0) for f in F if f["properties"]["shapeName"] not in WATER}; assert len(G) == 514, len(G)
G["Kepulauan Seribu"] = q.unary_union([p.buffer(.012, 2) for p in q.shape(next(f["geometry"] for f in q.rd(f"{SRC}/adm2.geojson")["features"] if f["properties"]["shapeName"] == "Kepulauan Seribu")).buffer(0).geoms])  # islets, drawn a little bigger

# ---- province and seat of every kabupaten
bare = lambda s: slug(re.sub("^Kabupaten ", "", s)); of = {bare(NEW.get(n, n)): n for n in G}; rows = collections.defaultdict(list); byname = {v[0]: k for k, v in PROV.items()}; prov, seat = {}, dict(SEAT)
for r in csv.DictReader(open(f"{SRC}/wd.csv", encoding="utf-8")):
    n = WD.get(r["iLabel"], r["iLabel"]); k = bare(n); k = "kota" + k if r["t"].endswith("Q3199141") and not k.startswith("kota") else k
    if k in of: rows[of[k]].append(r)
prov.update({n: "JK" for n in G if "Jakarta" in n or n == "Kepulauan Seribu"}); prov["Ngawi"] = "JI"
for n, rs in rows.items(): prov.setdefault(n, byname.get(rs[0]["pLabel"].replace("Daerah Istimewa ", "")))
assert all(prov.get(n) for n in G), [n for n in G if not prov.get(n)]; assert collections.Counter(prov.values()) == SIZE, collections.Counter(prov.values()) - collections.Counter(SIZE)
unsure = []; names = list(G); tree = STRtree([G[n] for n in names]); inside = collections.defaultdict(list)
for l in open(f"{SRC}/ID.txt", encoding="utf-8"):
    f = l.split("\t")
    if f[6] == "P" and (f[7] in ("PPLA", "PPLA2", "PPLC") or int(f[14]) > 0):
        for i in tree.query(Point(float(f[5]), float(f[4])), predicate="within"): inside[names[i]].append((f[1], float(f[5]), float(f[4]), f[7], int(f[14])))
for n in G:
    if n in seat or n.startswith("Kota ") and n != "Kota Baru": continue
    w = {r["cLabel"]: tuple(map(float, re.findall(r"[-\d.]+", r["cc"])[:2])) if r["cc"] else None for r in rows[n] if r["cLabel"]}; good = [c for c in w if any(slug(c) == slug(p[0]) and p[3][:4] == "PPLA" for p in inside[n])]
    c = good[0] if len(good) == 1 else next(iter(w)) if len(w) == 1 else None
    if not c: unsure.append((n, w)); continue
    p = [p for p in inside[n] if slug(p[0]) == slug(c)]
    if not p and not w[c]: unsure.append((n, w, [i[0] for i in inside[n]])); continue
    seat[n] = (c, *(max(p, key=lambda p: p[4])[1:3] if p else w[c]))
assert not unsure, unsure
far = [(n, c, round(G[n].distance(Point(x, y)), 3)) for n, (c, x, y) in seat.items() if G[n].distance(Point(x, y)) > (.12 if n == "Kepulauan Seribu" else .06)]; assert not far, far  # Seribu: the islet of the seat is too small for the outline

# ---- the two pages
big = lambda g, least=.0015: q.MultiPolygon([p for p in (g.geoms if hasattr(g, "geoms") else [g]) if p.area > least or p.area > .15 * g.area])
kab, twin = [], {n[5:] for n in G if n.startswith("Kota ")}
for n in sorted(G):
    m = NEW.get(n, n); city = m.startswith("Kota ") and m != "Kotabaru"; name = "Kabupaten " + m if not city and n in twin else m
    kab.append(dict(key=slug(m), n=name, s=m if name != m else None, g=prov[n], geom=big(G[n]), city=None if city or slug(seat[n][0]) == slug(m) else seat[n], more=[["Until recently", n]] if m in WAS else None))
U = {k: q.unary_union([G[n].buffer(.0008) for n in G if prov[n] == k]).buffer(-.0008) for k in PROV}
pro = [dict(key=k, n=v[0], a=v[2], g=v[4], geom=big(U[k], .003).simplify(.004), city=v[3], more=[*([["English", v[1]]] if v[1] else []), ["Postal code", v[5] + " at the start"]]) for k, v in PROV.items()]
allp = [p for p in q.unary_union([u.buffer(.002) for u in U.values()]).geoms]; isl = []
for k, (n, g, x, y) in ISLE.items():
    p = max((p for p in allp if p.distance(Point(x, y)) < .1), key=lambda p: p.area); isl.append(dict(key=k, n=n, g=g, geom=p.buffer(-.002).simplify(.012))); print(n, round(p.area * 12300), "km2", end="; ")
view = box(92, -13, 144, 9); near = q.unary_union([q.shape(f["geometry"]).buffer(0).intersection(view) for f in q.rd(f"{SRC}/countries.geojson")["features"] if f["properties"]["ADM0_A3"] != "IDN"]).simplify(.02).buffer(0)
own = q.unary_union(list(U.values())); near = near.difference(own.buffer(.01)); NAMES = [("Malaysia", 102.3, 4), ("Malaysia", 114.3, 3.3), ("Philippines", 124.8, 7.4), ("Timor-Leste", 125.8, -8.85), ("Papua New Guinea", 142.8, -5.5), ("Australia", 132.5, -12.6)]
CITIES = [("Jakarta", 106.83, -6.18, 10560), ("Surabaya", 112.75, -7.25, 2870), ("Medan", 98.67, 3.59, 2440), ("Makassar", 119.43, -5.15, 1420), ("Palembang", 104.76, -2.99, 1670), ("Bandung", 107.61, -6.91, 2440), ("Semarang", 110.42, -6.99, 1650), ("Balikpapan", 116.83, -1.27, 688),
          ("Pontianak", 109.33, -.03, 659), ("Manado", 124.84, 1.49, 451), ("Denpasar", 115.21, -8.65, 725), ("Pekanbaru", 101.45, .53, 983), ("Banjarmasin", 114.59, -3.32, 658), ("Padang", 100.35, -.95, 909), ("Banda Aceh", 95.32, 5.55, 253), ("Kupang", 123.6, -10.17, 443), ("Palu", 119.87, -.9, 373),
          ("Kendari", 122.51, -3.97, 346), ("Bandar Lampung", 105.26, -5.43, 1166), ("Jambi", 103.61, -1.6, 606), ("Ambon", 128.18, -3.7, 347), ("Jayapura", 140.72, -2.53, 398), ("Mataram", 116.11, -8.58, 430), ("Samarinda", 117.15, -.5, 828), ("Yogyakarta", 110.37, -7.8, 374), ("Sorong", 131.25, -.88, 284)]
lines = q.unary_union([U[a].buffer(.001).boundary.intersection(U[b].buffer(.004)) for i, a in enumerate(PROV) for b in list(PROV)[i + 1:] if U[a].distance(U[b]) < .003]); lines = q.MultiLineString([l for l in (q.linemerge(lines) if lines.geom_type == "MultiLineString" else lines).geoms if l.geom_type == "LineString" and l.length > .02])
states = [(v[0], v[2] or v[0], U[k]) for k, v in PROV.items()]; base = dict(land=near, names=NAMES, cities=CITIES, lines=lines, states=states)
D = q.write("indonesia-provinces", LEARN, P, {"province": pro, "island": isl}, base={k: v for k, v in base.items() if k != "states"}); print("provinces", D["fit"], os.path.getsize(f"{LEARN}/data/indonesia-provinces.js") // 1024, "KB")
D = q.write("indonesia-kabupaten", LEARN, P, {"kabupaten": kab}, base=base); print("kabupaten", D["fit"], os.path.getsize(f"{LEARN}/data/indonesia-kabupaten.js") // 1024, "KB")
b = [(min(v["b"][2] - v["b"][0], v["b"][3] - v["b"][1]), v["n"]) for v in D["layers"]["kabupaten"]["items"].values()]; print("smallest", sorted(b)[:8])
