"""States and districts of Germany, cantons of Switzerland, states of Austria:
germany-states, germany-districts, switzerland-cantons, austria-states (data and index files).

    MAPSHAPER=.../mapshaper python -I dach_regions.py SOURCES WORK LEARN [germany|switzerland|austria ...]

SOURCES holds the unpacked downloads (file names are searched for, sub folders do not matter):
  VG250_KRS.*, VG250_PK.*                  BKG, administrative areas 1:250,000, dl-de/by-2-0 (districts, municipalities as points)
      https://daten.gdz.bkg.bund.de/produkte/vg/vg250_ebenen_0101/aktuell/vg250_01-01.tm32.shape.ebenen.zip
  swissBOUNDARIES3D_*_KANTONSGEBIET.*      swisstopo, open government data
      https://data.geo.admin.ch/ch.swisstopo.swissboundaries3d/swissboundaries3d_2026-01/swissboundaries3d_2026-01_2056_5728.shp.zip
  swissTLMRegio_Lake.*                     swisstopo, open government data (lakes, also just across the border)
      https://data.geo.admin.ch/ch.swisstopo.swisstlmregio/swisstlmregio_2026/swisstlmregio_2026_2056.shp.zip
  STATISTIK_AUSTRIA_NUTS2_20210101.*       Statistik Austria, CC BY 4.0 (the NUTS 2 areas are the nine states)
      https://www.statistik.gv.at/gs-open/GEODATA/ows?service=WFS&version=1.0.0&request=GetFeature&typeName=GEODATA:STATISTIK_AUSTRIA_NUTS2_20210101&outputFormat=SHAPE-ZIP&format_options=CHARSET:UTF-8
  ne.geojson, ne_lakes.geojson             Natural Earth 1:10m, public domain (neighbour countries, Neusiedler See)
      https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_countries.geojson and ne_10m_lakes_europe.geojson
  kfz_de.txt                               German Wikipedia, CC BY-SA 4.0 (plate codes by district key, main code first)
      https://de.wikipedia.org/w/index.php?title=Vorlage:Metadaten_Kfz-Kennzeichen_DE&action=raw
"""
import glob, os, random, re, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.stdout.reconfigure(encoding="utf-8")
import quizlib as q
from shapely import STRtree
from shapely.geometry import box

SRC, WORK, LEARN = (os.path.abspath(p).replace("\\", "/") for p in sys.argv[1:4]); WANT = sys.argv[4:] or ["germany", "switzerland", "austria"]; os.makedirs(WORK, exist_ok=True)
LV95 = "+proj=somerc +lat_0=46.9524055555556 +lon_0=7.43958333333333 +k_0=1 +x_0=2600000 +y_0=1200000 +ellps=bessel +towgs84=674.374,15.056,405.346,0,0,0,0 +units=m"


def src(name): return sorted(glob.glob(f"{SRC}/**/{name}", recursive=True))[-1].replace("\\", "/")
def ms(*a): subprocess.run([os.environ.get("MAPSHAPER") or "mapshaper", *a, "-quiet"], check=True, shell=os.name == "nt")
def feats(name): d = q.rd(f"{WORK}/{name}"); return d.get("features") or [dict(properties={}, geometry=g) for g in d["geometries"]]  # mapshaper leaves out the features if there are no fields


def lakes():
    """no < or > in expressions: cmd.exe takes them as redirects. Lakes of at least 10 km2 in and around Switzerland, and the Neusiedler See"""
    if os.path.exists(f"{WORK}/lakes.geojson"): return
    ms("-i", src("swissTLMRegio_Lake.shp"), "-dissolve2", "-explode", "-filter", "Math.sign(this.area-1e7)==1", "-proj", "wgs84", "from=" + LV95, "-o", f"{WORK}/lakes1.geojson", "format=geojson")
    g = [q.shape(f["geometry"]) for f in feats("lakes1.geojson")] + [s for s in (q.shape(f["geometry"]) for f in q.rd(src("ne_lakes.geojson"))["features"]) if box(16.5, 47.5, 17, 48.1).contains(s)]
    print("lakes", len(g)); import json
    json.dump(dict(type="FeatureCollection", features=[dict(type="Feature", properties={}, geometry=q.mapping(s)) for s in g]), open(f"{WORK}/lakes.geojson", "w"))


def around(country, own, view, coast=.02):
    """neighbour countries inside view, without the country itself and the lakes; closes the gap between the two sources along the border"""
    w, s, e, n = view; b = box(*view); own = own.buffer(0); water = q.unary_union([q.shape(f["geometry"]) for f in feats("lakes.geojson")]).simplify(.002).buffer(0)
    N = q.unary_union([q.shape(f["geometry"]).buffer(0).intersection(b) for f in q.rd(src("ne.geojson"))["features"] if f["properties"]["ADM0_A3"] != country]).simplify(coast * .5).buffer(0)
    holes = [q.Polygon(r) for p in (own.geoms if hasattr(own, "geoms") else [own]) for r in p.interiors]
    N = q.unary_union([N, N.buffer(coast).intersection(own.buffer(coast)), *holes]).difference(own).difference(water)
    return q.MultiPolygon([p for p in N.geoms if p.area > 2e-4]) if hasattr(N, "geoms") else N


def shades(geoms):
    """0-3 like quizlib._shades, but searched until (nearly) no two real neighbours share a shade: 401 districts are too many for one greedy pass"""
    ks = list(geoms); tree = STRtree([geoms[k] for k in ks]); nb = {i: set() for i in range(len(ks))}; R = random.Random(1)
    for i, k in enumerate(ks):
        for j in tree.query(geoms[k].buffer(.1)):
            if j > i and geoms[k].buffer(.1).intersection(geoms[ks[j]]).area > .1: nb[i].add(int(j)); nb[int(j)].add(i)
    c = {}; score = lambda i, v: sum(c.get(n) == v for n in nb[i])
    for i in sorted(nb, key=lambda i: -len(nb[i])): c[i] = min(range(4), key=lambda v: score(i, v))
    for _ in range(200000):
        bad = [i for i in nb if score(i, c[i])]
        if not bad: break
        i = R.choice(bad); s = [score(i, v) + R.random() * .9 for v in range(4)]; c[i] = R.randrange(4) if R.random() < .03 else s.index(min(s))
    print("neighbours with the same shade:", len(bad)); return {k: c[i] for i, k in enumerate(ks)}


# ---------------------------------------------------------------- Germany
STATES = { # name, region, capital, English name where it differs
    "SH": ("Schleswig-Holstein", "north", "Kiel", None), "HH": ("Hamburg", "north", None, None), "NI": ("Niedersachsen", "north", "Hannover", "Lower Saxony"), "HB": ("Bremen", "north", None, None), "MV": ("Mecklenburg-Vorpommern", "north", "Schwerin", "Mecklenburg-Western Pomerania"),
    "NW": ("Nordrhein-Westfalen", "west", "Düsseldorf", "North Rhine-Westphalia"), "RP": ("Rheinland-Pfalz", "west", "Mainz", "Rhineland-Palatinate"), "SL": ("Saarland", "west", "Saarbrücken", None), "HE": ("Hessen", "west", "Wiesbaden", "Hesse"),
    "BW": ("Baden-Württemberg", "south", "Stuttgart", None), "BY": ("Bayern", "south", "München", "Bavaria"),
    "BE": ("Berlin", "east", None, None), "BB": ("Brandenburg", "east", "Potsdam", None), "ST": ("Sachsen-Anhalt", "east", "Magdeburg", "Saxony-Anhalt"), "SN": ("Sachsen", "east", "Dresden", "Saxony"), "TH": ("Thüringen", "east", "Erfurt", "Thuringia")}
LONG = {"a.Inn": "am Inn", "a.d.": "an der ", "i.d.OPf.": "in der Oberpfalz", "i.Fichtelgebirge": "im Fichtelgebirge", "v.d.": "vor der ", "i.OB": "in Oberbayern", "i.Bay.": "in Bayern", "(Oldb)": "", "/Thüringen": "", "/Saale": "", "/Hunsrück": ""}


def full(n):
    for a, b in LONG.items(): n = n.replace(a, b)
    return n.strip()


def plates():
    t = re.sub(r"<!--.*?-->", "", open(src("kfz_de.txt"), encoding="utf-8").read()); t = re.sub(r"\[\[(?:[^\]|]*\|)?([^\]|]*)\]\]", r"\1", t); o = {}
    for m in re.finditer(r"^\|\s*(\d{5}|11)(?:\s*\|\s*\d+)*\s*=\s*([^<\n|}]*)", t, re.M):
        c = re.findall(r"[A-ZÄÖÜ]{1,3}(?![a-zäöü])", m[2])
        if c: o.setdefault(m[1].ljust(5, "0"), c) # codes in brackets belong to one town of the district
    return o


def germany():
    ms("-i", src("VG250_KRS.shp"), "-filter", "GF==4", "-simplify", "5%", "weighted", "keep-shapes", "-clean", "-proj", "wgs84", "-o", f"{WORK}/krs.geojson", "format=geojson")
    ms("-i", f"{WORK}/krs.geojson", "-dissolve", "LKZ", "-o", f"{WORK}/lan.geojson", "-innerlines", "-o", f"{WORK}/lanlines.geojson", "format=geojson")
    ms("-i", src("VG250_PK.shp"), "-proj", "wgs84", "-o", f"{WORK}/pk.geojson", "format=geojson", "precision=0.0001")
    pt = {}; town = {}
    for f in feats("pk.geojson"): p = f["properties"]; pt[p["ARS"]] = (p["GEN"], *f["geometry"]["coordinates"]); town.setdefault((p["LKZ"], p["GEN"]), pt[p["ARS"]])
    P = q.Proj(5.86, 55.06, 62); K = [f for f in feats("krs.geojson")]; L = {f["properties"]["LKZ"]: q.shape(f["geometry"]) for f in feats("lan.geojson")}; assert set(L) == set(STATES)
    names = [("Denmark", 9.2, 55.35), ("Poland", 16.1, 52.6), ("Czechia", 14.6, 49.7), ("Austria", 13.9, 47.75), ("Switzerland", 8.3, 47.15), ("France", 6.1, 48.5), ("Luxembourg", 5.7, 49.6), ("Belgium", 5.45, 50.4), ("Netherlands", 6, 52.6)]
    land = around("DEU", q.unary_union(list(L.values())), (-4, 43.5, 25, 58.5))
    q.write("germany-states", LEARN, P, {"state": [dict(key=k, n=n, a=k, g=g, geom=L[k], city=cap and town[k, cap], more=en and [["English", en]]) for k, (n, g, cap, en) in STATES.items()]}, base=dict(land=land, names=names))
    # districts: same name for a city and the district around it = the kind is added
    kfz = plates(); base = lambda n: re.sub(r" am Main$", "", full(n)); count = {}; items = []
    for f in K: n = base(f["properties"]["GEN"]); count[n] = count.get(n, 0) + 1
    for f in sorted(K, key=lambda f: f["properties"]["AGS"]):
        p = f["properties"]; n = full(p["GEN"]); urban = "tadt" in p["BEZ"]; c = kfz[p["AGS"]]; seat = pt[p["SDV_ARS"]]
        items.append(dict(key="D" + p["AGS"], n=n + (" (Stadt)" if urban else " (Landkreis)") if count[base(p["GEN"])] > 1 else n, a=c[0], g=p["LKZ"], geom=q.shape(f["geometry"]),
                          city=None if urban or full(seat[0]) == n else (full(seat[0]), *seat[1:]), more=[["Other plates", ", ".join(c[1:])]] if len(c) > 1 else None))
    print(len(items), "districts,", sum("tadt" in f["properties"]["BEZ"] for f in K), "of them cities")
    lines = q.unary_union([q.shape(f["geometry"]) for f in feats("lanlines.geojson")])
    q._shades = shades; q.write("germany-districts", LEARN, P, {"district": items}, base=dict(land=land, lines=lines, names=names))


# ---------------------------------------------------------------- Switzerland
CANTONS = { # name in the source, group, capital with lon/lat, other names
    "ZH": ("Zürich", "north", ("Zürich", 8.5411, 47.3744), None), "BE": ("Bern", "bi", ("Bern", 7.4474, 46.948), ["French", "Berne"]), "LU": ("Luzern", "centre", ("Luzern", 8.3059, 47.0523), ["English", "Lucerne"]), "UR": ("Uri", "centre", ("Altdorf", 8.6394, 46.8806), None),
    "SZ": ("Schwyz", "centre", ("Schwyz", 8.6583, 47.0205), None), "OW": ("Obwalden", "centre", ("Sarnen", 8.2469, 46.8969), None), "NW": ("Nidwalden", "centre", ("Stans", 8.3667, 46.9594), None), "GL": ("Glarus", "east", ("Glarus", 9.0664, 47.0406), None),
    "ZG": ("Zug", "centre", ("Zug", 8.5169, 47.1681), None), "FR": ("Fribourg", "bi", ("Fribourg", 7.1614, 46.8061), ["German", "Freiburg"]), "SO": ("Solothurn", "north", ("Solothurn", 7.5375, 47.2081), None), "BS": ("Basel-Stadt", "north", ("Basel", 7.5878, 47.5581), None),
    "BL": ("Basel-Landschaft", "north", ("Liestal", 7.735, 47.4839), None), "SH": ("Schaffhausen", "north", ("Schaffhausen", 8.6339, 47.6965), None), "AR": ("Appenzell Ausserrhoden", "east", ("Herisau", 9.2786, 47.3851), None), "AI": ("Appenzell Innerrhoden", "east", ("Appenzell", 9.4086, 47.3306), None),
    "SG": ("St. Gallen", "east", ("St. Gallen", 9.3772, 47.4233), None), "GR": ("Graubünden", "south", ("Chur", 9.5297, 46.8521), ["Also", "Grischun, Grigioni, Grisons"]), "AG": ("Aargau", "north", ("Aarau", 8.0446, 47.3923), None), "TG": ("Thurgau", "east", ("Frauenfeld", 8.8964, 47.5558), None),
    "TI": ("Ticino", "south", ("Bellinzona", 9.0238, 46.1956), ["German", "Tessin"]), "VD": ("Vaud", "french", ("Lausanne", 6.6333, 46.5222), ["German", "Waadt"]), "VS": ("Valais", "bi", ("Sion", 7.3661, 46.2305), ["German", "Wallis"]), "NE": ("Neuchâtel", "french", ("Neuchâtel", 6.9306, 46.9903), ["German", "Neuenburg"]),
    "GE": ("Genève", "french", ("Genève", 6.15, 46.2), ["Also", "Geneva, Genf"]), "JU": ("Jura", "french", ("Delémont", 7.3472, 47.3653), None)}


def switzerland():
    ms("-i", src("swissBOUNDARIES3D_*_KANTONSGEBIET.shp"), "-proj", "wgs84", "from=" + LV95, "-erase", f"{WORK}/lakes.geojson", "-simplify", "5%", "weighted", "keep-shapes", "-clean", "-o", f"{WORK}/kt.geojson", "format=geojson")
    G = {f["properties"]["NAME"]: q.shape(f["geometry"]) for f in feats("kt.geojson")}; assert set(G) == {c[0] for c in CANTONS.values()}, G.keys()
    land = around("CHE", q.unary_union(list(G.values())), (2.5, 43, 14, 50.2), .06)
    q.write("switzerland-cantons", LEARN, q.Proj(5.95, 47.81, 172), {"canton": [dict(key=k, n=n, a=k, g=g, geom=G[n], city=c, more=m and [m]) for k, (n, g, c, m) in CANTONS.items()]},
            base=dict(land=land, names=[("Germany", 9.2, 47.88), ("France", 6.15, 47.15), ("Italy", 8.0, 45.75), ("Austria", 9.95, 47.25)]))


# ---------------------------------------------------------------- Austria
LAENDER = { # key: name, usual short form, region (the NUTS 1 areas), capital with lon/lat, English name
    "V": ("Vorarlberg", "Vbg", "west", ("Bregenz", 9.7379, 47.5066), None), "T": ("Tirol", "T", "west", ("Innsbruck", 11.3933, 47.2683), "Tyrol"), "S": ("Salzburg", "Sbg", "west", ("Salzburg", 13.045, 47.8), None),
    "O": ("Oberösterreich", "OÖ", "west", ("Linz", 14.2864, 48.3058), "Upper Austria"), "N": ("Niederösterreich", "NÖ", "east", ("St. Pölten", 15.6167, 48.2), "Lower Austria"), "W": ("Wien", "W", "east", None, "Vienna"),
    "B": ("Burgenland", "Bgld", "east", ("Eisenstadt", 16.5233, 47.8456), None), "St": ("Steiermark", "Stmk", "south", ("Graz", 15.4386, 47.0708), "Styria"), "K": ("Kärnten", "Ktn", "south", ("Klagenfurt", 14.3, 46.6167), "Carinthia")}


def austria():
    ms("-i", src("STATISTIK_AUSTRIA_NUTS2_20210101.shp"), "encoding=utf8", "-proj", "wgs84", "-erase", f"{WORK}/lakes.geojson", "-simplify", "1%", "weighted", "keep-shapes", "-clean", "-o", f"{WORK}/at.geojson", "format=geojson")
    G = {f["properties"]["g_name"]: q.shape(f["geometry"]) for f in feats("at.geojson")}; assert set(G) == {c[0] for c in LAENDER.values()}, G.keys()
    land = around("AUT", q.unary_union(list(G.values())), (4, 42.5, 23, 52.5), .06)
    q.write("austria-states", LEARN, q.Proj(9.52, 49.03, 100), {"state": [dict(key=k, n=n, a=a, g=g, geom=G[n], city=c, more=en and [["English", en]]) for k, (n, a, g, c, en) in LAENDER.items()]},
            base=dict(land=land, names=[("Germany", 12.3, 48.35), ("Czechia", 15.4, 49.15), ("Slovakia", 17.4, 48.5), ("Hungary", 17.1, 47.2), ("Slovenia", 14.7, 46.2), ("Italy", 11.7, 46.55), ("Switzerland", 9.9, 46.7)]))


lakes()
for w in WANT: globals()[w]()
