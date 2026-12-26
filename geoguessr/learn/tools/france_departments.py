"""Data for "Learnable Departments France" (france-departments): 13 regions, 96 departments by name and by number.

    MAPSHAPER=.../mapshaper python -X utf8 france_departments.py ADM2 POSTAL GEONAMES NE LEARN

ADM2      departments, geoBoundaries FRA ADM2 (IGN Admin Express 2022, Licence Ouverte / Open Licence 2.0), https://www.geoboundaries.org. The regions are put together from them.
POSTAL    official list of postal codes, La Poste (Licence Ouverte / Open Licence 2.0), https://www.data.gouv.fr/datasets/base-officielle-des-codes-postaux
GEONAMES  cities500.txt (CC BY 4.0), https://download.geonames.org/export/dump/cities500.zip
NE        ne_10m_admin_0_countries.geojson, Natural Earth 1:10m (public domain), the neighbors
Numbers, capitals and regions: https://en.wikipedia.org/wiki/Departments_of_France. The numbers are checked against the postal codes (they carry the INSEE number of the municipality) and against GeoNames.
Corsica: 2A and 2B on plates and maps, postal codes begin with 200 or 201 (south) and 202 or 206 (north). Their keys are 201 and 202, so the quiz can ask with real postal codes.
Layer "number" has the same shapes as "department": the page copies them (see the script there) to save space.
Then: state_roads.py france-departments, borders.py france-departments, mentions.py, parts.js, city_facts.py, translate.js."""
import collections, csv, json, os, re, sys, tempfile, unicodedata
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.stdout.reconfigure(encoding="utf-8")
import quizlib as q
from shapely import make_valid
from shapely.geometry import Point, box
from shapely.ops import unary_union
ADM2, POSTAL, GN, NE, LEARN = (os.path.abspath(p).replace("\\", "/") for p in sys.argv[1:6]); P = q.Proj(-5.3, 51.2, 52)  # as in france-phone, so both maps share the file with the facts of the towns

# region: name, capital, first two digits of the phone numbers | number name: capital
R = """hdf Hauts-de-France, Lille, 03 | 02 Aisne: Laon | 59 Nord: Lille | 60 Oise: Beauvais | 62 Pas-de-Calais: Arras | 80 Somme: Amiens
nor Normandie, Rouen, 02 | 14 Calvados: Caen | 27 Eure: Évreux | 50 Manche: Saint-Lô | 61 Orne: Alençon | 76 Seine-Maritime: Rouen
idf Île-de-France, Paris, 01 | 75 Paris: Paris | 77 Seine-et-Marne: Melun | 78 Yvelines: Versailles | 91 Essonne: Évry | 92 Hauts-de-Seine: Nanterre | 93 Seine-Saint-Denis: Bobigny | 94 Val-de-Marne: Créteil | 95 Val-d'Oise: Cergy
ges Grand Est, Strasbourg, 03 | 08 Ardennes: Charleville-Mézières | 10 Aube: Troyes | 51 Marne: Châlons-en-Champagne | 52 Haute-Marne: Chaumont | 54 Meurthe-et-Moselle: Nancy | 55 Meuse: Bar-le-Duc | 57 Moselle: Metz | 67 Bas-Rhin: Strasbourg | 68 Haut-Rhin: Colmar | 88 Vosges: Épinal
bre Bretagne, Rennes, 02 | 22 Côtes-d'Armor: Saint-Brieuc | 29 Finistère: Quimper | 35 Ille-et-Vilaine: Rennes | 56 Morbihan: Vannes
pdl Pays de la Loire, Nantes, 02 | 44 Loire-Atlantique: Nantes | 49 Maine-et-Loire: Angers | 53 Mayenne: Laval | 72 Sarthe: Le Mans | 85 Vendée: La Roche-sur-Yon
cvl Centre-Val de Loire, Orléans, 02 | 18 Cher: Bourges | 28 Eure-et-Loir: Chartres | 36 Indre: Châteauroux | 37 Indre-et-Loire: Tours | 41 Loir-et-Cher: Blois | 45 Loiret: Orléans
bfc Bourgogne-Franche-Comté, Dijon, 03 | 21 Côte-d'Or: Dijon | 25 Doubs: Besançon | 39 Jura: Lons-le-Saunier | 58 Nièvre: Nevers | 70 Haute-Saône: Vesoul | 71 Saône-et-Loire: Mâcon | 89 Yonne: Auxerre | 90 Territoire de Belfort: Belfort
naq Nouvelle-Aquitaine, Bordeaux, 05 | 16 Charente: Angoulême | 17 Charente-Maritime: La Rochelle | 19 Corrèze: Tulle | 23 Creuse: Guéret | 24 Dordogne: Périgueux | 33 Gironde: Bordeaux | 40 Landes: Mont-de-Marsan | 47 Lot-et-Garonne: Agen | 64 Pyrénées-Atlantiques: Pau | 79 Deux-Sèvres: Niort | 86 Vienne: Poitiers | 87 Haute-Vienne: Limoges
ara Auvergne-Rhône-Alpes, Lyon, 04 | 01 Ain: Bourg-en-Bresse | 03 Allier: Moulins | 07 Ardèche: Privas | 15 Cantal: Aurillac | 26 Drôme: Valence | 38 Isère: Grenoble | 42 Loire: Saint-Étienne | 43 Haute-Loire: Le Puy-en-Velay | 63 Puy-de-Dôme: Clermont-Ferrand | 69 Rhône: Lyon | 73 Savoie: Chambéry | 74 Haute-Savoie: Annecy
occ Occitanie, Toulouse, 05 | 09 Ariège: Foix | 11 Aude: Carcassonne | 12 Aveyron: Rodez | 30 Gard: Nîmes | 31 Haute-Garonne: Toulouse | 32 Gers: Auch | 34 Hérault: Montpellier | 46 Lot: Cahors | 48 Lozère: Mende | 65 Hautes-Pyrénées: Tarbes | 66 Pyrénées-Orientales: Perpignan | 81 Tarn: Albi | 82 Tarn-et-Garonne: Montauban
pac Provence-Alpes-Côte d'Azur, Marseille, 04 | 04 Alpes-de-Haute-Provence: Digne-les-Bains | 05 Hautes-Alpes: Gap | 06 Alpes-Maritimes: Nice | 13 Bouches-du-Rhône: Marseille | 83 Var: Toulon | 84 Vaucluse: Avignon
cor Corse, Ajaccio, 04 | 2A Corse-du-Sud: Ajaccio | 2B Haute-Corse: Bastia"""
PHONE4 = {"11", "30", "34", "48", "66"}  # these have 04, the rest of Occitanie has 05 (as in phone_codes.py)
fold = lambda s: re.sub("[^a-z]", "", unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()); KEY = {"2A": "201", "2B": "202"}
REG, DEP = {}, {}
for l in R.split("\n"):
    head, *ds = l.split(" | "); r, rest = head.split(" ", 1); n, cap, tel = rest.split(", "); REG[r] = (n, cap)
    for d in ds: no, x = d.split(" ", 1); dn, c = x.split(": "); DEP[no] = (dn, r, c, "04" if no in PHONE4 else tel)
assert len(REG) == 13 and len(DEP) == 96

# ---- shapes
with tempfile.TemporaryDirectory() as t:
    G0 = {fold(f["properties"]["shapeName"]): make_valid(q.shape(f["geometry"])) for f in q.simplify(ADM2, "interval=1100", t)["features"]}
assert len(G0) == 96 and {fold(v[0]) for v in DEP.values()} == set(G0), {fold(v[0]) for v in DEP.values()} ^ set(G0)
G = {no: G0[fold(v[0])] for no, v in DEP.items()}; join = lambda gs: unary_union([g.buffer(4e-4, join_style=2) for g in gs]).buffer(-4e-4, join_style=2); U = {r: join([G[no] for no, v in DEP.items() if v[1] == r]) for r in REG}

# ---- towns: the capital, and the largest one if that is another. GeoNames knows the number of the department, too
T = collections.defaultdict(list)
for l in open(GN, encoding="utf-8"):
    f = l.rstrip("\n").split("\t")
    if f[8] == "FR" and f[6] == "P" and f[7] not in ("PPLX", "PPLH", "PPLQ", "PPLW") and f[11]: T[f[11]].append((f[1], float(f[5]), float(f[4]), int(f[14] or 0), {fold(x) for x in (f[1], f[2], *f[3].split(","))}))
NEW = {"Marne La Vallée", "Cergy-Pontoise", "Saint-Quentin-en-Yvelines", "Sophia Antipolis"}  # new towns made of several municipalities
def town(no, n): c = [t for t in T[no] if fold(n) in t[4]]; assert c, (no, n); b = max(c, key=lambda t: t[3]); assert G[no].buffer(.03).contains(Point(b[1], b[2])), (no, n); return n, b[1], b[2], b[3]
def largest(no): return max((t for t in T[no] if t[0] not in NEW), key=lambda t: t[3])

# ---- real endings of postal codes for the questions, and a check of the numbers
E = collections.defaultdict(collections.Counter); odd = []
for l in csv.reader(open(POSTAL, encoding="latin-1", newline=""), delimiter=";"):
    if len(l) < 4 or not re.fullmatch(r"\d[\dAB]\d{3}", l[0]) or l[0][:2] in ("97", "98"): continue
    no, cp = l[0][:2], l[2].zfill(5)
    if {"2A": ("200", "201"), "2B": ("202", "206")}.get(no, (no,)).__contains__(cp[:3] if no[0] == "2" and no[1] in "AB" else cp[:2]): E[no][cp] += 1
    else: odd.append((no, l[1], cp))
assert set(E) == set(DEP); print(len(odd), "municipalities with the postal code of a neighbor:", odd[:6])
def endings(no): # up to eight, spread over the department
    k = KEY.get(no, no); c = sorted(x[len(k):] for x in E[no] if x.startswith(k)); return " ".join(c[i * len(c) // 8] for i in range(8)) if len(c) > 8 else " ".join(c)

# ---- write
dep, num = [], []
for no, (n, r, c, tel) in DEP.items():
    k = KEY.get(no, no); cap = town(no, c); big = largest(no); rows = [["Number", no]] + ([["Largest city", big[0]]] if big[3] > cap[3] * 1.05 and fold(big[0]) != fold(c) else []) + [["Region", REG[r][0]], ["Phone numbers", tel]]
    if no in KEY: rows.insert(1, ["Postal codes", "200, 201" if no == "2A" else "202, 206"])
    print(no, n, c, cap[3], "|", big[0], big[3], "" if len(rows) < 4 else "*"); dep.append(dict(key=k, n=n, a=no, g=r, geom=G[no], city=cap[:3], more=rows))
region = [dict(key=r, n=n, g=r, geom=U[r], city=town(next(no for no, v in DEP.items() if v[1] == r and any(fold(c) in t[4] for t in T[no])), c)[:3], more=[["Numbers", " ".join(no for no, v in DEP.items() if v[1] == r)]]) for r, (n, c) in REG.items()]
land = unary_union(list(G.values())); x0, y0, x1, y1 = land.bounds; h = (y1 - y0) * .5; w = (y1 - y0) * 1.6; view = box(x0 - w, y0 - h, x1 + w, y1 + h)
near = [(f["properties"]["ADM0_A3"], make_valid(q.shape(f["geometry"])).intersection(view)) for f in q.rd(NE)["features"]]; own = [g for a, g in near if a == "FRA"]; near = unary_union([g for a, g in near if a != "FRA"])
back = unary_union([near, *[g.intersection(near.buffer(.12)) for g in own]]).simplify(.4 / P.s); back = q.MultiPolygon([p for p in q._polys(back.buffer(0)) if p.area > 20 / P.s ** 2])  # closes the gap between the two sources
D = q.write("france-departments", LEARN, P, {"region": region, "department": dep, "number": dep}, base=dict(land=back, names=[("United Kingdom", -1.6, 51.7), ("Belgium", 4.6, 50.6), ("Germany", 8.6, 49.8), ("Switzerland", 8.0, 46.8), ("Italy", 8.4, 44.9), ("Spain", -1.6, 42.0)]), minarea=1, thumb="region")
for v in D["layers"]["region"]["items"].values(): v["c"] = 1  # every region has its own color
for no in DEP: D["layers"]["department"]["items"][KEY.get(no, no)]["alt"] = [n for t in sorted(T[no], key=lambda t: -t[3]) if t[3] >= 4000 and t[0] != DEP[no][2] for n in {"Dunkirk": ["Dunkerque", "Dunkirk"]}.get(t[0], [t[0]])]  # the search finds the department of a town
D["layers"]["number"]["items"] = {}; D["codes"] = {KEY.get(no, no): endings(no) for no in DEP}; q.write_js(f"{LEARN}/data/france-departments.js", "window.LEARN_DATA", D)

# ---- facts for the lesson: next number and next door
nos = list(DEP); touch = lambda a, b: G[a].buffer(.01).intersection(G[b].buffer(.01)).area > .001; print("next number, next door:", [(a, b) for a, b in zip(sorted(nos), sorted(nos)[1:]) if touch(a, b)])
print("fit", D["fit"], {k: len(v["items"]) for k, v in D["layers"].items()}, os.path.getsize(f"{LEARN}/data/france-departments.js") // 1024, "KB"); json.dump({no: list(G[no].bounds) for no in nos}, sys.stderr) if "bounds" in sys.argv else None
