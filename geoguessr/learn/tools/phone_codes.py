"""Phone area codes: data of the pages learnable-phone-codes-<country>.html (<country>-phone) for Turkey, Thailand, Germany, France and Italy.

    MAPSHAPER=.../mapshaper python -X utf8 phone_codes.py SOURCES PLACES GEONAMES NE CODES LEARN <turkey|thailand|germany|france|italy>

SOURCES (rz_dl): gb/<ISO3>_ADM*.geojson = borders from geoBoundaries
PLACES (ph_dl): DE.tsv, IT.tsv = every place with a phone code (P473) and coordinates (P625) in Wikidata (CC0), from https://query.wikidata.org
GEONAMES: cities500.txt (CC BY 4.0). NE: ne_10m_admin_0_countries.geojson (Natural Earth, public domain). CODES: codes.tsv = country, GeoNames id, phone code from Wikidata
Turkey and Thailand: every code belongs to whole provinces. France: the first digit belongs to whole departments. Tables: Wikipedia, "Telephone numbers in ...", checked against Wikidata.
Germany and Italy: digit_zones.py gives every spot the first two digits that most places around it have."""
import collections, json, math, os, re, subprocess, sys, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, quizlib as q, shapely
from digit_zones import zones
from shapely import make_valid
from shapely.geometry import LineString, Point, box
from shapely.ops import split, unary_union

SRC, PLACES, GN, NE, CODES, LEARN, WHO = sys.argv[1:8]
TR = """212 Istanbul|216 Istanbul|222 Eskişehir|224 Bursa|226 Yalova|228 Bilecik|232 İzmir|236 Manisa|242 Antalya|246 Isparta|248 Burdur|252 Muğla|256 Aydın|258 Denizli|262 Kocaeli|264 Sakarya|266 Balıkesir|272 Afyonkarahisar|274 Kütahya|276 Uşak|282 Tekirdağ|284 Edirne|286 Çanakkale|288 Kırklareli
312 Ankara|318 Kırıkkale|322 Adana|324 Mersin|326 Hatay|328 Osmaniye|332 Konya|338 Karaman|342 Gaziantep|344 Kahramanmaraş|346 Sivas|348 Kilis|352 Kayseri|354 Yozgat|356 Tokat|358 Amasya|362 Samsun|364 Çorum|366 Kastamonu|368 Sinop|370 Karabük|372 Zonguldak|374 Bolu|376 Çankırı|378 Bartın|380 Düzce|382 Aksaray|384 Nevşehir|386 Kırşehir|388 Niğde
412 Diyarbakır|414 Şanlıurfa|416 Adıyaman|422 Malatya|424 Elazığ|426 Bingöl|428 Tunceli|432 Van|434 Bitlis|436 Muş|438 Hakkâri|442 Erzurum|446 Erzincan|452 Ordu|454 Giresun|456 Gümüşhane|458 Bayburt|462 Trabzon|464 Rize|466 Artvin|472 Ağrı|474 Kars|476 Iğdır|478 Ardahan|482 Mardin|484 Siirt|486 Şırnak|488 Batman"""
TH = """2 Bangkok, Nonthaburi, Pathum Thani, Samut Prakan|32 Ratchaburi, Phetchaburi, Prachuap Khiri Khan|34 Nakhon Pathom, Kanchanaburi, Samut Sakhon, Samut Songkhram|35 Ayutthaya, Suphan Buri, Ang Thong|36 Saraburi, Lopburi, Sing Buri|37 Prachinburi, Sa Kaeo, Nakhon Nayok|38 Chonburi, Rayong, Chachoengsao|39 Chanthaburi, Trat
42 Udon Thani, Sakon Nakhon, Nakhon Phanom, Loei, Nong Khai, Mukdahan, Bueng Kan, Nong Bua Lamphu|43 Khon Kaen, Roi Et, Kalasin, Maha Sarakham|44 Nakhon Ratchasima, Buriram, Surin, Chaiyaphum|45 Ubon Ratchathani, Sisaket, Yasothon, Amnat Charoen
53 Chiang Mai, Chiang Rai, Lamphun, Mae Hong Son|54 Lampang, Phrae, Nan, Phayao|55 Phitsanulok, Sukhothai, Uttaradit, Tak, Kamphaeng Phet|56 Nakhon Sawan, Phetchabun, Phichit, Uthai Thani, Chai Nat|73 Yala, Pattani, Narathiwat|74 Songkhla, Phatthalung, Satun|75 Nakhon Si Thammarat, Trang, Krabi|76 Phuket, Phang Nga|77 Surat Thani, Chumphon, Ranong"""
FR = """1 Paris, Hauts-de-Seine, Seine-Saint-Denis, Val-de-Marne, Seine-et-Marne, Yvelines, Essonne, Val-d'Oise
2 Côtes d'Armor, Finistère, Ille-et-Vilaine, Morbihan, Loire-Atlantique, Maine-et-Loire, Mayenne, Sarthe, Vendée, Cher, Eure-et-Loir, Indre, Indre-et-Loire, Loir-et-Cher, Loiret, Calvados, Eure, Manche, Orne, Seine-Maritime
3 Aisne, Nord, Oise, Pas-de-Calais, Somme, Ardennes, Aube, Marne, Haute-Marne, Meurthe-et-Moselle, Meuse, Moselle, Bas-Rhin, Haut-Rhin, Vosges, Côte-d'Or, Doubs, Jura, Nièvre, Haute-Saône, Saône-et-Loire, Yonne, Territoire de Belfort
4 Ain, Allier, Ardèche, Cantal, Drôme, Isère, Loire, Haute-Loire, Puy-de-Dôme, Rhône, Savoie, Haute-Savoie, Alpes-de-Haute-Provence, Hautes-Alpes, Alpes-Maritimes, Bouches-du-Rhône, Var, Vaucluse, Corse-du-Sud, Haute-Corse, Aude, Gard, Hérault, Lozère, Pyrénées-Orientales
5 Charente, Charente-Maritime, Corrèze, Creuse, Dordogne, Gironde, Landes, Lot-et-Garonne, Pyrénées-Atlantiques, Deux-Sèvres, Vienne, Haute-Vienne, Ariège, Aveyron, Haute-Garonne, Gers, Lot, Hautes-Pyrénées, Tarn, Tarn-et-Garonne"""
DE_STATES = {"01": "Baden-Württemberg", "02": "Bavaria", "03": "Bremen", "04": "Hamburg", "05": "Hesse", "06": "Lower Saxony", "07": "North Rhine-Westphalia", "08": "Rhineland-Palatinate", "09": "Saarland", "10": "Schleswig-Holstein", "11": "Brandenburg", "12": "Mecklenburg-Western Pomerania", "13": "Saxony", "14": "Saxony-Anhalt", "15": "Thuringia", "16": "Berlin"}
IT_REGIONS = {"Lombardia": "Lombardy", "Piemonte": "Piedmont", "Toscana": "Tuscany", "Sicilia": "Sicily", "Sardegna": "Sardinia", "Puglia": "Apulia", "Trentino-Alto Adige": "Trentino-South Tyrol", "Valle d'Aosta": "Aosta Valley"}
# iso2, iso3, projection, names in the background, first digit: name | towns, the first one gets the dot
SET = {
    "turkey": ("TR", "TUR", q.Proj(25.5, 42.3, 42), [("Greece", 22.9, 39.6), ("Bulgaria", 25.3, 42.7), ("Syria", 38.3, 35.4), ("Iraq", 43.5, 35.9), ("Iran", 46.2, 37.3), ("Georgia", 43.2, 42.1), ("Armenia", 44.8, 40.4), ("Cyprus", 33.1, 35.0)], {
        "2": "The west | Istanbul, İzmir, Bursa, Antalya", "3": "The middle | Ankara, Konya, Adana, Gaziantep", "4": "The east | Diyarbakır, Şanlıurfa, Van, Trabzon"}),
    "thailand": ("TH", "THA", q.Proj(97.2, 20.6, 50), [("Myanmar", 96.2, 20.2), ("Laos", 102.6, 19.2), ("Cambodia", 104.6, 12.9), ("Malaysia", 101.7, 5.0), ("Vietnam", 106.2, 17.6)], {
        "2": "Bangkok and around it | Bangkok, Nonthaburi, Samut Prakan", "3": "The middle and the east coast | Pattaya, Ayutthaya, Hua Hin", "4": "The northeast | Nakhon Ratchasima, Khon Kaen, Udon Thani", "5": "The north | Chiang Mai, Phitsanulok, Nakhon Sawan", "7": "The south | Hat Yai, Phuket, Surat Thani"}),
    "germany": ("DE", "DEU", q.Proj(5.86, 55.06, 62), [("Netherlands", 5.6, 52.3), ("Belgium", 4.9, 50.6), ("France", 5.9, 48.4), ("Switzerland", 8.2, 47.0), ("Austria", 13.6, 47.6), ("Czechia", 14.2, 49.9), ("Poland", 15.8, 52.6), ("Denmark", 9.2, 55.6)], {
        "2": "The west: Rhine and Ruhr | Köln, Düsseldorf, Dortmund", "3": "The east | Berlin, Leipzig, Dresden", "4": "The north | Hamburg, Bremen, Kiel", "5": "Hannover and around it | Hannover, Bielefeld, Braunschweig",
        "6": "Frankfurt to Saarland | Frankfurt am Main, Mannheim, Saarbrücken", "7": "The southwest: Stuttgart | Stuttgart, Karlsruhe, Freiburg", "8": "The south: München | München, Augsburg, Ingolstadt", "9": "The north of Bavaria | Nürnberg, Würzburg, Regensburg"}),
    "france": ("FR", "FRA", q.Proj(-5.3, 51.2, 52), [("United Kingdom", -1.6, 51.7), ("Belgium", 4.6, 50.6), ("Germany", 8.6, 49.8), ("Switzerland", 8.0, 46.8), ("Italy", 8.4, 44.9), ("Spain", -1.6, 42.0)], {
        "1": "Paris and around it | Paris, Versailles, Meaux", "2": "The northwest | Nantes, Rennes, Le Havre", "3": "The northeast | Strasbourg, Lille, Reims", "4": "The southeast, with Corsica | Marseille, Lyon, Nice", "5": "The southwest | Toulouse, Bordeaux, Limoges"}),
    "italy": ("IT", "ITA", q.Proj(6.5, 47.2, 50), [("France", 5.8, 45.2), ("Switzerland", 8.2, 46.8), ("Austria", 13.2, 47.2), ("Slovenia", 14.6, 46.1), ("Croatia", 15.8, 45.3), ("Tunisia", 9.4, 36.4)], {
        "1": "The northwest | Turin, Genoa, Alessandria", "2": "Milan | Milan", "3": "Around Milan, up to Novara and Mantua | Brescia, Bergamo, Novara", "4": "The northeast | Venice, Trieste, Verona", "5": "Bologna, Florence and around them | Florence, Bologna, Livorno",
        "6": "Rome | Rome", "7": "The middle and Sardinia | Perugia, Ancona, Cagliari", "8": "From Pescara to Naples and Bari | Naples, Bari, Salerno", "9": "Sicily, Calabria, Taranto | Palermo, Catania, Taranto"})}
CC, A3, P, NAMES, FIRST = SET[WHO]


def ms(*a): subprocess.run([os.environ.get("MAPSHAPER") or "mapshaper", *a], check=True, shell=os.name == "nt")


def load(level, keep="6%", islands=30):
    """borders, simplified together, so that they stay common"""
    with tempfile.TemporaryDirectory() as t:
        out = os.path.join(t, "o.json").replace("\\", "/"); ms(f"{SRC}/gb/{A3}_{level}.geojson", "-snap", "interval=0.0003", "-clean", "-filter-islands", f"min-area={islands}km2", "-simplify", "weighted", keep, "keep-shapes", "-clean", "-o", out, "format=geojson", "precision=0.0001"); fs = q.rd(out)["features"]
    return {f["properties"]["shapeName"].replace("\xa0", "").strip(): make_valid(q.shape(f["geometry"])) for f in fs}


def join(gs): return q.MultiPolygon([p for p in q._polys(unary_union([g.buffer(2e-4, join_style=2) for g in gs]).buffer(-2e-4, join_style=2)) if p.area * P.s ** 2 > 2])


CALL = {"Munich": "München", "Nuremberg": "Nürnberg", "Ibbenbueren": "Ibbenbüren", "Hansestadt Stade": "Stade", "Marburg an der Lahn": "Marburg", "Frankfurt (Oder)": "Frankfurt an der Oder", "Halle (Saale)": "Halle", "Kempten (Allgäu)": "Kempten", "Freiburg im Breisgau": "Freiburg", "Ludwigshafen am Rhein": "Ludwigshafen",
        "Cava Dè Tirreni": "Cava de' Tirreni", "Reggio nell'Emilia": "Reggio Emilia", "Bastia umbra": "Bastia Umbra", "San Lazzaro": "San Lazzaro di Savena"} if CC in ("DE", "IT") else {}
QUARTER = {"Acilia-Castel Fusano-Ostia Antica", "Lido di Ostia", "Opicina", "Pallanza-Intra-Suna", "Nervi", "Tirrenia", "Vecchiano-Nodica", "Mestre", "Quattromiglia", "Rossano Stazione"}  # parts of a town
T = collections.defaultdict(list); inside = []; known = {}
for l in open(CODES, encoding="utf-8"):
    c, i, k = [x.strip().strip('"') for x in l.split("\t")]
    if c == CC: known.setdefault(i, []).append(re.sub(r"\D", "", k).lstrip("0"))
for l in open(GN, encoding="utf-8"):
    f = l.split("\t")
    f[1] = CALL.get(f[1], f[1])
    if f[8] == CC and f[6] == "P" and f[7] != "PPLX" and f[1] not in QUARTER:  # no quarters of a city
        t = (f[1], float(f[5]), float(f[4]), int(f[14] or 0), f[10], known.get(f[0])); inside.append(t)
        for i, n in enumerate((f[1], f[2], *f[3].split(","))): T[n].append((i < 2, t[3], t[1], t[2]))
AKA = {"Kocaeli": "İzmit", "Sakarya": "Adapazarı", "Hatay": "Antakya", "Ayutthaya": "Phra Nakhon Si Ayutthaya", "Freiburg": "Freiburg im Breisgau", "Buriram": "Buri Ram", "Chonburi": "Chon Buri", "Sisaket": "Si Sa Ket", "Prachinburi": "Prachin Buri", "Lopburi": "Lop Buri"}
def town(n):
    for x in (n, AKA.get(n)):
        if T.get(x): _, w, lo, la = max(T[x]); return lo, la, w
    raise KeyError(n)


def item(k, n, g, geom, first, **more): lo, la, _ = town(first); return dict(key=k, a="0" + k, n=n, g=g, geom=geom, city=(first, lo, la), **more)


L, REST = {}, {}
if WHO == "turkey":
    A = load("ADM1", "7%"); tab = [c.split(" ", 1) for c in TR.replace("\n", "|").split("|")]; assert len(tab) == 82
    A["Istanbul"] = A.pop("İstanbul"); assert {n for _, n in tab} == set(A), {n for _, n in tab} ^ set(A)
    strait = LineString([(29.6, 41.6), (29.15, 41.26), (29.08, 41.13), (29.04, 41.05), (28.99, 41.0), (28.93, 40.94), (28.7, 40.6)])  # the Bosporus
    side = lambda p: "216" if p.centroid.x > np.interp(p.centroid.y, [c[1] for c in list(strait.coords)[::-1]], [c[0] for c in list(strait.coords)[::-1]]) else "212"
    halves = collections.defaultdict(list)
    for p in q._polys(A["Istanbul"]):
        for x in q._polys(split(p, strait)): halves[side(x)].append(x)
    G3 = {c: join(halves[c]) if n == "Istanbul" else A[n] for c, n in tab}; name = dict(tab); name["212"], name["216"] = "Istanbul, European side", "Istanbul, Asian side"
    G2 = {t: join([g for c, g in G3.items() if c[:2] == t]) for t in sorted({c[:2] for c in G3})}; big = lambda cs: sorted(cs, key=lambda c: -town(dict(tab)[c])[2])
    AREA = {"212": "21", "216": "21", **{c: {"28": "21", "26": "22", "25": "23", "27": "24", "37": "31", "38": "38", "33": "32", "35": "34", "42": "41", "47": "43", "45": "44", "46": "44"}.get(c[:2], c[:2]) for c in G3 if c[:2] != "21"}, "380": "31"}  # parts of the quiz
    three = []
    for c, n in tab:
        m = [["Main city", AKA[n]]] if n in AKA else []; x = item(c, name[c], AREA[c], G3[c], AKA.get(n, n), more=m); del x["a"]; three.append(x)
    asia = (29.03, 40.99); next(x for x in three if x["key"] == "216")["city"] = ("Kadıköy", *asia)
    two = []
    for t, g in G2.items(): cs = big([c for c in G3 if c[:2] == t]); ns = list(dict.fromkeys(dict(tab)[c] for c in cs)); x = item(t, ", ".join(ns[:3]), t[0], g, AKA.get(ns[0], ns[0]), more=[["Codes", ", ".join(sorted(cs))]]); del x["a"]; two.append(x)
    L = {"1": {z: join([g for c, g in G3.items() if c[0] == z]) for z in FIRST}, "2": two, "3": three}; REST = {k: " ".join(c[len(k):] for c in G3 if c.startswith(k)) for k in [*FIRST, *G2]}
elif WHO == "thailand":
    norm = lambda s: re.sub(r"[^a-z]", "", s.lower().replace(" province", "").replace("phra nakhon si ", "")).replace("lamphu", "lamphu").replace("buri", "buri")
    A = {norm(n): g for n, g in load("ADM1", "9%").items()}; tab = [c.split(" ", 1) for c in TH.replace("\n", "|").split("|")]; used = []; two = []
    for c, ns in tab:
        ns = ns.split(", "); used += [norm(n) for n in ns]; g = join([A[norm(n)] for n in ns]); two.append(item(c, ", ".join(ns[:3]), c[0] if c != "2" else "3", g, ns[0], more=[["Province" if len(ns) == 1 else "Provinces", ", ".join(ns)]] if len(ns) > 3 else []))
    assert sorted(used) == sorted(A), set(used) ^ set(A); G2 = {x["key"]: x["geom"] for x in two}
    L = {"1": {z: join([g for c, g in G2.items() if c[0] == z]) for z in FIRST}, "2": two}; REST = {z: " ".join(c[1:] for c in G2 if c[0] == z) for z in FIRST}
elif WHO == "france":
    A = load("ADM2", "3%"); tab = dict(l.split(" ", 1) for l in FR.split("\n")); assert sorted(n for v in tab.values() for n in v.split(", ")) == sorted(A), {n for v in tab.values() for n in v.split(", ")} ^ set(A)
    L = {"1": {z: join([A[n] for n in v.split(", ")]) for z, v in tab.items()}}
else:
    land = unary_union(list(load("ADM0", "12%").values())); land = q.MultiPolygon([p for p in q._polys(land) if p.area > 14 / P.s ** 2 and not (CC == "DE" and p.centroid.x < 8 and p.centroid.y > 54)]); pts = []; full = collections.defaultdict(collections.Counter)
    for l in open(f"{PLACES}/{CC}.tsv", encoding="utf-8"):
        m = re.search(r'\t"([^"]*)"\t"Point\(([-\d.]+) ([-\d.]+)', l)
        for c in re.split(r"[,;/]", m[1]) if m else []:
            c = re.sub(r"^\s*(\+|00)(49|39)", "0" if CC == "DE" else "", c); c = re.sub(r"\D", "", c)
            if c[:1] != "0" or len(c) < 2 or len(c) > 6: continue
            c = c[1:]; k = c[0] if CC == "IT" and c[0] in "26" else c[:2]
            if len(k) == 1 and k not in "26" or k[0] not in FIRST: continue
            pts.append((k, float(m[2]), float(m[3]))); full[k][c] += 1
    few = {k for k, n in collections.Counter(k for k, _, _ in pts).items() if n < 15}; pts = [p for p in pts if p[0] not in few]; print("left out:", sorted(few))
    fixed = {}
    if CC == "DE":  # Berlin, Frankfurt and Offenbach have hardly any places with the code of the city: their borders from the map of the districts, which has the same projection
        I = json.loads(re.search(r"\{.*\}", open(os.path.join(LEARN, "data", "germany-districts.js"), encoding="utf-8").read(), re.S)[0])["layers"]; I = {k: v for l in I.values() for k, v in l["items"].items()}
        def back(d): return unary_union([make_valid(q.Polygon([lonlat(*map(float, c.split(","))) for c in r.strip("Z").split("L")])) for r in d.split("M")[1:]])
        def lonlat(x, y): return 5.86 + x / P.s, math.degrees(2 * math.atan(math.exp(math.radians(top - y / P.s))) - math.pi / 2)
        top = math.degrees(math.log(math.tan(math.pi / 4 + math.radians(55.06) / 2))); fixed = {"30": back(I["D11000"]["d"]), "69": unary_union([back(I["D06412"]["d"]), back(I["D06413"]["d"])])}
    G2, right = zones(pts, land, step=2.5 if CC == "DE" else 2.8, near=9, crumb=.1, smooth=1.7, cell=2, fixed=fixed); print(len(pts), "places, right code: %.2f to %.2f" % (min(right.values()), max(right.values())), {k: round(float(v), 2) for k, v in right.items() if v < .85})
    REG = {} if CC == "DE" else {IT_REGIONS.get(n, n): g for n, g in load("ADM2").items()}; two = []
    for k in sorted(G2):
        g = G2[k]; pre = shapely.prepare(g); here = sorted([t for t in inside if shapely.contains_xy(g, t[1], t[2]) and (not t[5] or any(c.startswith(k) for c in t[5]))], key=lambda t: -t[3]); ns = [t[0] for t in here[:3]]; assert ns, k
        if k == "30": ns = ns[:1]; here = here[:1]
        if CC == "DE": n = collections.Counter(DE_STATES[t[4]] for t in here); rs = [r for r, v in n.most_common() if v > .12 * len(here)]
        else: s = {r: x.intersection(g).area / g.area for r, x in REG.items()}; rs = [r for r, v in sorted(s.items(), key=lambda x: -x[1]) if v > .1]
        two.append(dict(key=k, a="0" + k, n=", ".join(ns), g={"IT2": "3", "IT6": "7"}.get(CC + k, k[0]), geom=g, city=(ns[0], here[0][1], here[0][2]), more=[[("State" if CC == "DE" else "Region") + "s" * (len(rs) > 1), ", ".join(rs)]])); print(two[-1]["a"], two[-1]["n"], "|", ", ".join(rs), "| parts", len(q._polys(g)))
        REST[k] = " ".join(dict.fromkeys(c[len(k):] or "-" for c, _ in full[k].most_common(12)))
    L = {"1": {z: join([g for k, g in G2.items() if k[0] == z]) for z in FIRST}, "2": two}
    for z in FIRST: REST[z] = " ".join(dict.fromkeys((k[1:] + (r if r != "-" else "")) or "-" for k in G2 if k[0] == z for r in REST[k].split()[:4]))

one = []
for z, s in FIRST.items():
    n, ts = (x.strip() for x in s.split("|")); ts = ts.split(", ")
    for t in ts:
        if L["1"][z].distance(Point(town(t)[:2])) > .03: print("WRONG AREA", z, t)
    x = item(z, n, z, L["1"][z], ts[0], more=[["Also", ", ".join(ts[1:])]] if ts[1:] else []);
    if WHO == "turkey": del x["a"]
    one.append(x)
L["1"] = one; land = unary_union([x["geom"] for x in one])
x0, y0, x1, y1 = land.bounds; h = max(4, (y1 - y0) * .5); w = max(6, (P(0, y0)[1] - P(0, y1)[1]) / P.s * 1.1); view = box(x0 - w, y0 - h, x1 + w, y1 + h)
near = [(f["properties"]["ADM0_A3"], make_valid(q.shape(f["geometry"])).intersection(view)) for f in q.rd(NE)["features"]]; own = [g for a, g in near if a == A3]; near = unary_union([g for a, g in near if a != A3])
back = unary_union([near, *[g.intersection(near.buffer(.12)) for g in own]]).simplify(.4 / P.s); back = q.MultiPolygon([p for p in q._polys(back.buffer(0)) if p.area > 20 / P.s ** 2])  # closes the gap between the two sources
big = {}
for x in [x for v in L.values() for x in v]:
    for n in [x["city"][0], *[t for t in x["n"].split(", ") if t in T]]:
        if n not in big and n in T: big[n] = town(n)
big = sorted(big.items(), key=lambda c: -c[1][2])
D = q.write(WHO + "-phone", LEARN, P, L, base=dict(land=back, names=NAMES, cities=[(n, lo, la, max(1, w / 1000)) for n, (lo, la, w) in big]), minarea=1, thumb="1")
if REST: D["codes"] = REST; q.write_js(os.path.join(LEARN, "data", WHO + "-phone.js"), "window.LEARN_DATA", D)  # real endings for the questions
print(WHO, {k: len(v) for k, v in L.items()}, D["fit"], len(big), "towns", os.path.getsize(os.path.join(LEARN, "data", WHO + "-phone.js")) // 1000, "KB")
