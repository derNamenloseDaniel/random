"""Data for "Learnable Provinces Spain" (spain-provinces) and "Learnable Road Letters Spain" (spain-roads).

    MAPSHAPER=.../mapshaper python -X utf8 spain.py SOURCES GEONAMES LEARN

SOURCES (es_dl):
  geo/ADM2.geojson       provinces, geoBoundaries ESP ADM2 (Instituto Nacional de Estadística)
  geo/r_*.json           Overpass API: ways with highway=motorway|trunk and a ref in Spain, "out tags geom" (OpenStreetMap, ODbL)
  raw/<province>.json    Overpass API: every road with a ref, per province, as [{c: center, t: {highway, ref}}]
  roads.json             our own list of all road letters: prefix, provinces, digits, color, checked with the raw files
GEONAMES: cities500.txt (CC BY 4.0), for the capitals
The signs are drawn by quiz.js (field "sign": color and number). The numbers are real roads, the longest ones of each kind."""
import collections, glob, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from shapely import STRtree
from shapely.geometry import LineString, MultiLineString, Point, Polygon
from spain_rule import Rule, circle, way

SRC, GN, LEARN = (os.path.abspath(p).replace("\\", "/") for p in sys.argv[1:4])
P = q.Proj(-9.4, 43.9, 60)
def inset(lon, lat, s, x, y): a, b = P(lon, lat); return (s, x - a * s, y - b * s)
CAN = inset(-18.2, 29.45, .92, 556, 508)  # the Canaries are drawn south of the Balearic Islands

REGION = {  # key: name, English name, group on the map of the regions
    "GA": ("Galicia", None, "north"), "AS": ("Asturias", None, "north"), "CB": ("Cantabria", None, "north"), "PV": ("País Vasco", "Basque Country", "north"), "NC": ("Navarra", "Navarre", "north"), "RI": ("La Rioja", None, "north"),
    "AR": ("Aragón", "Aragon", "east"), "CT": ("Catalunya", "Catalonia", "east"), "VC": ("Comunitat Valenciana", "Valencian Community", "east"), "MC": ("Región de Murcia", "Murcia", "east"),
    "CL": ("Castilla y León", "Castile and León", "middle"), "MD": ("Madrid", None, "middle"), "CM": ("Castilla-La Mancha", None, "middle"), "EX": ("Extremadura", None, "middle"),
    "AN": ("Andalucía", "Andalusia", "south"), "IB": ("Illes Balears", "Balearic Islands", "isles"), "CN": ("Canarias", "Canary Islands", "isles")}
PROV = {  # key: name, name in the borders, region, capital, other name
    "C": ("A Coruña", "Coruna", "GA", "A Coruña", "La Coruña"), "LU": ("Lugo", "Lugo", "GA", "Lugo", None), "OR": ("Ourense", "Ourense", "GA", "Ourense", "Orense"), "PO": ("Pontevedra", "Pontevedra", "GA", "Pontevedra", None),
    "O": ("Asturias", "Asturias", "AS", "Oviedo", None), "S": ("Cantabria", "Cantabria", "CB", "Santander", None), "BI": ("Bizkaia", "Bizkaia", "PV", "Bilbao", "Vizcaya"), "SS": ("Gipuzkoa", "Gipuzkoa", "PV", "San Sebastián", "Guipúzcoa"),
    "VI": ("Araba/Álava", "Alava", "PV", "Vitoria-Gasteiz", None), "NA": ("Navarra", "Navarra", "NC", "Pamplona", "Nafarroa"), "LO": ("La Rioja", "Rioja, La", "RI", "Logroño", None),
    "HU": ("Huesca", "Huesca", "AR", "Huesca", None), "Z": ("Zaragoza", "Zaragoza", "AR", "Zaragoza", "Saragossa"), "TE": ("Teruel", "Teruel", "AR", "Teruel", None),
    "L": ("Lleida", "Lleida", "CT", "Lleida", "Lérida"), "GI": ("Girona", "Girona", "CT", "Girona", "Gerona"), "B": ("Barcelona", "Barcelona", "CT", "Barcelona", None), "T": ("Tarragona", "Tarragona", "CT", "Tarragona", None),
    "CS": ("Castellón", "Castellon", "VC", "Castelló de la Plana", "Castelló"), "V": ("Valencia", "Valencia", "VC", "Valencia", "València"), "A": ("Alicante", "Alicante", "VC", "Alicante", "Alacant"), "MU": ("Murcia", "Murcia", "MC", "Murcia", None),
    "LE": ("León", "Leon", "CL", "León", None), "P": ("Palencia", "Palencia", "CL", "Palencia", None), "BU": ("Burgos", "Burgos", "CL", "Burgos", None), "SO": ("Soria", "Soria", "CL", "Soria", None), "ZA": ("Zamora", "Zamora", "CL", "Zamora", None),
    "VA": ("Valladolid", "Valladolid", "CL", "Valladolid", None), "SG": ("Segovia", "Segovia", "CL", "Segovia", None), "AV": ("Ávila", "Avila", "CL", "Ávila", None), "SA": ("Salamanca", "Salamanca", "CL", "Salamanca", None),
    "M": ("Madrid", "Madrid", "MD", "Madrid", None), "GU": ("Guadalajara", "Guadalajara", "CM", "Guadalajara", None), "CU": ("Cuenca", "Cuenca", "CM", "Cuenca", None), "TO": ("Toledo", "Toledo", "CM", "Toledo", None),
    "CR": ("Ciudad Real", "Ciudad Real", "CM", "Ciudad Real", None), "AB": ("Albacete", "Albacete", "CM", "Albacete", None), "CC": ("Cáceres", "Caceres", "EX", "Cáceres", None), "BA": ("Badajoz", "Badajoz", "EX", "Badajoz", None),
    "H": ("Huelva", "Huelva", "AN", "Huelva", None), "SE": ("Sevilla", "Sevilla", "AN", "Sevilla", "Seville"), "CO": ("Córdoba", "Cordoba", "AN", "Córdoba", None), "J": ("Jaén", "Jaen", "AN", "Jaén", None), "CA": ("Cádiz", "Cadiz", "AN", "Cádiz", None),
    "MA": ("Málaga", "Malaga", "AN", "Málaga", None), "GR": ("Granada", "Granada", "AN", "Granada", None), "AL": ("Almería", "Almeria", "AN", "Almería", None),
    "PM": ("Illes Balears", "Balears, Illes", "IB", "Palma", "Balearic Islands"), "GC": ("Las Palmas", "Palmas, Las", "CN", "Las Palmas de Gran Canaria", None), "TF": ("Santa Cruz de Tenerife", "Santa Cruz de Tenerife", "CN", "Santa Cruz de Tenerife", None)}
PHONE = dict(C="981", LU="982", OR="988", PO="986", O="985, 984", S="942", BI="94", SS="943", VI="945", NA="948", LO="941", HU="974", Z="976", TE="978", L="973", GI="972", B="93", T="977", CS="964", V="96", A="965, 966", MU="968", LE="987", P="979", BU="947", SO="975", ZA="980", VA="983", SG="921", AV="920", SA="923",
             M="91", GU="949", CU="969", TO="925", CR="926", AB="967", CC="927", BA="924", H="959", SE="954, 955", CO="957", J="953", CA="956", MA="952, 951", GR="958", AL="950", PM="971", GC="928", TF="922")  # en.wikipedia.org/wiki/Telephone_numbers_in_Spain
PG = dict(GA="north", AS="north", CB="north", PV="north", NC="north", RI="north", AR="aragon", CT="cat", VC="east", MC="east", CL="cyl", MD="middle", CM="middle", EX="middle", AN="south", IB="isles", CN="isles")  # groups of the provinces
ISLE = {"MLL": ("Mallorca", 3.0, 39.6, "bal"), "MEN": ("Menorca", 4.1, 39.97, "bal"), "IBI": ("Ibiza", 1.4, 38.98, "bal"), "FOR": ("Formentera", 1.45, 38.7, "bal"),
        "TEN": ("Tenerife", -16.6, 28.3, "can"), "GCA": ("Gran Canaria", -15.6, 27.95, "can"), "LAN": ("Lanzarote", -13.65, 29.02, "can"), "FUE": ("Fuerteventura", -14.0, 28.4, "can"), "LPA": ("La Palma", -17.85, 28.68, "can"), "GOM": ("La Gomera", -17.23, 28.12, "can"), "HIE": ("El Hierro", -18.0, 27.74, "can")}

# ---------------------------------------------------------------- shapes
W = os.path.join(SRC, "work"); os.makedirs(W, exist_ok=True)
F = {f["properties"]["shapeName"]: q.shape(f["geometry"]).buffer(0) for f in q.simplify(SRC + "/geo/ADM2.geojson", "22%", W)["features"]}
SH = {k: F[v[1]] for k, v in PROV.items()}; REG = {r: q.unary_union([SH[k] for k, v in PROV.items() if v[2] == r]).buffer(1e-6) for r in REGION}
def isle(k):
    n, lon, lat, _ = ISLE[k]; ps = [p for s in ("PM", "GC", "TF") for p in q._polys(SH[s])]; return min(ps, key=lambda p: p.distance(Point(lon, lat)) - (1 if p.contains(Point(lon, lat)) else 0))
TOWN = {}
for l in open(GN, encoding="utf-8"):
    f = l.split("\t")
    if f[8] == "ES":
        for n in (f[1], *f[3].split(",")):
            if int(f[14] or 0) > TOWN.get(n, (0, 0, -1))[2]: TOWN[n] = (float(f[5]), float(f[4]), int(f[14] or 0))
PUT = {k: CAN for k in ("CN", "GC", "TF", *[i for i, v in ISLE.items() if v[3] == "can"])}
capital = lambda n: (n, *TOWN[n][:2])
CAPS = dict(GA="Santiago de Compostela", AS="Oviedo", CB="Santander", PV="Vitoria-Gasteiz", NC="Pamplona", RI="Logroño", AR="Zaragoza", CT="Barcelona", VC="Valencia", MC="Murcia", CL="Valladolid", MD="Madrid", CM="Toledo", EX="Mérida", AN="Sevilla", IB="Palma", CN="Las Palmas de Gran Canaria")
def region(skip=False): return [dict(key=k, n=n, g=g, geom=REG[k], **(dict(skip=1) if skip else dict(city=capital(CAPS[k]), more=en and [["English", en]]))) for k, (n, en, g) in REGION.items()]
def province(skip=False): return [dict(key=k, n=n, g=PG[r], geom=SH[k], p=REGION[r][0], **(dict(skip=1) if skip else dict(city=capital(c), more=[["Region", REGION[r][0]]] + ([["Other name", o]] if o else []) + [["Phone code", PHONE[k]]]))) for k, (n, _, r, c, o) in PROV.items()]
def isles(): return [dict(key=k, n=v[0], g=v[3], geom=isle(k), skip=1) for k, v in ISLE.items()]
q.write("spain-provinces", LEARN, P, {"region": region(), "province": province()}, place=PUT)

# ---------------------------------------------------------------- signs
ROADS = json.load(open(SRC + "/roads.json", encoding="utf-8")); REC = {p["id"]: p for p in ROADS["prefixes"]}; URL = {s["id"]: s["url"] for s in ROADS["sources"]}
RAW = {}
for f in glob.glob(SRC + "/raw/*.json"):
    c = RAW[os.path.basename(f)[:-5]] = collections.defaultdict(collections.Counter)
    for w in json.load(open(f, encoding="utf-8")):
        for r in re.split(r"[;,/]\s*", w["t"].get("ref", "")): c[r.strip()][w["t"].get("highway", "").replace("_link", "")] += 1
FILE = {"OR": "OU"}  # name of the raw file


def signs(kind, rid, most, only=None):
    """the longest real roads of a kind. kind = a color, "level" (by the class of the road) or "blue" (motorways blue, other roads red)"""
    r = REC[rid]; n = collections.defaultdict(collections.Counter); rx = re.compile(re.escape(r["prefix"]) + "-?" + "(?:" + (r.get("number_regex") or r"\d+") + ")")
    for w in r["where"]:
        for k, c in RAW.get(FILE.get(w[3:], w[3:]), {}).items():
            if rx.fullmatch(k) and k[-1].isdigit() and (not only or re.fullmatch(only, k)): n[k].update(c)
    out = []
    for k, c in sorted(n.items(), key=lambda x: (-sum(x[1].values()), x[0])):
        h = c.most_common(1)[0][0]; col = {"level": {"motorway": "b", "trunk": "o", "primary": "o", "secondary": "g"}.get(h, "y"), "blue": "b" if c["motorway"] >= .3 * sum(c.values()) or h == "trunk" and rid != "C-mot" else "r"}.get(kind, kind); out.append([col, k])
    if kind == "level":  # some of every color
        by = collections.defaultdict(list); [by[c].append([c, k]) for c, k in out]; out = [s for i in range(most) for c in by for s in by[c][i:i + 1]]
    if not out: print("NO ROAD", rid, rx.pattern); out = [[kind if len(kind) == 1 else "y", r["example"]]]
    return out[:most]


def clue(key, n, g, on, sg, hint, but=None, like=False, src=None, also=None, most=6, only=None):
    """only: the clue is found in a part of the area only, said behind its name. sg = [(color, id of roads.json, pattern?), ...]: the kinds take turns, so that the first signs show all of them"""
    L = [signs(s[0], s[1], most, *s[2:]) for s in sg] if sg[0][1] in REC else [[s] for s in sg]; s = [x for i in range(most) for v in L for x in v[i:i + 1]][:max(most, len(L))]
    return dict(key=key, n=n, g=g, on=on, sign=s, hint=hint, but=but, like=like and 1, src=src, also=also, only=only)


def wiki(i, t): return [t, URL[i]]
S_ = dict(GA=wiki("w_gal", "Wikipedia: roads of Galicia"), AS=wiki("w_ast", "Wikipedia: roads of Asturias"), CB=wiki("w_cant", "Wikipedia: roads of Cantabria"), NC=wiki("w_nav", "Wikipedia: roads of Navarra"), RI=wiki("w_rio", "Wikipedia: roads of La Rioja"), AR=wiki("w_ara", "Wikipedia: roads of Aragón"),
          CT=wiki("w_cat", "Wikipedia: roads of Catalunya"), VC=wiki("w_val", "Wikipedia: roads of Valencia"), MC=wiki("w_mur", "Wikipedia: roads of Murcia"), CL=wiki("w_cyl", "Wikipedia: roads of Castilla y León"), MD=wiki("w_mad", "Wikipedia: roads of Madrid"), CM=wiki("w_clm", "Wikipedia: roads of Castilla-La Mancha"),
          EX=wiki("w_ext", "Wikipedia: roads of Extremadura"), AN=wiki("w_and", "Wikipedia: roads of Andalucía"), PV=wiki("osm_wiki", "OpenStreetMap: road levels of Spain"), IB=wiki("osm_wiki", "OpenStreetMap: road levels of Spain"), CN=wiki("osm_can", "OpenStreetMap: roads of the Canaries"), city=wiki("rd1231", "Official rule for city roads (BOE)"))
OSM = ["OpenStreetMap", "https://www.openstreetmap.org/copyright"]
PLAN = ["Wikipedia: national roads of Spain", "https://en.wikipedia.org/wiki/List_of_national_roads_in_Spain"]

# ---- 1 national: the provinces a road runs through, by length
NAT = [("radial", k, h) for k, h in (("A-1", "Madrid → Burgos → Vitoria-Gasteiz"), ("A-2", "Madrid → Zaragoza → Barcelona"), ("A-3", "Madrid → Valencia"), ("A-4", "Madrid → Córdoba → Sevilla → Cádiz"), ("A-5", "Madrid → Mérida → Badajoz"), ("A-6", "Madrid → Lugo → A Coruña"))] + \
      [("coast", k, h) for k, h in (("A-7", "Along the Mediterranean coast."), ("AP-7", "Along the Mediterranean coast, former toll road."), ("A-8", "Along the north coast."), ("AP-9", "Galicia from north to south: Ferrol → Santiago → Vigo"))]
# the rule behind all other roads: the first digit of N with three digits and of A and AP with two. 1 = between the A-1 and the A-2, clockwise, ... 6 = between the A-6 and the A-1
DIGIT = [(1, "the A-1 and the A-2"), (2, "the A-2 and the A-3"), (3, "the A-3 and the A-4"), (4, "the A-4 and the A-5"), (5, "the A-5 and the A-6"), (6, "the A-6 and the A-1")]
keys = list(SH); tree = STRtree([SH[k] for k in keys]); KM = collections.defaultdict(collections.Counter); seen = set(); want = {k for _, k, _ in NAT}
for f in glob.glob(SRC + "/geo/r_*.json"):
    for e in json.load(open(f, encoding="utf-8"))["elements"]:
        rs = {r.strip() for r in re.split(r"[;,/]", e["tags"].get("ref", ""))} & want
        if not rs or e["id"] in seen or len(e.get("geometry", [])) < 2 or e["tags"].get("highway", "").endswith("_link"): continue
        seen.add(e["id"]); l = LineString([(c["lon"], c["lat"]) for c in e["geometry"]])
        for i in tree.query(l):
            d = l.intersection(SH[keys[i]]).length * 95 / (2 if e["tags"].get("oneway") == "yes" else 1)
            for r in rs: KM[r][keys[i]] += d
for r in want:  # N roads are often smaller roads by now: count their pieces, a piece is about 600 m
    if r[0] == "N":
        for p in keys: KM[r][p] = max(KM[r][p], sum(RAW.get(FILE.get(p, p), {}).get(r, {}).values()) * .35, 5 * any(re.fullmatch(r + "[a-zA-Z]", x) for x in RAW.get(FILE.get(p, p), {})))  # N-340a: an old piece, no mistake
nat = []
for g, k, h in NAT:
    on = [p for p, d in KM[k].most_common() if d >= 10]; also = [p for p, d in KM[k].most_common() if 1 <= d < 10]; print(k, on, "also", also); assert on, k
    nat.append(clue(k.replace("-", ""), k, g, on, [["r" if k[0] == "N" else "b", k]], h, src=OSM, also=also))

RULE = Rule(SRC); RULE.report(); KEY = {v: k for k, v in FILE.items()}
for c in nat:
    if c["g"] == "radial": c["way"] = way(RULE.W[c["n"]])
for d, h in DIGIT:  # a sign of its own, no real one: N-550 is not in all the provinces of N-5xx
    C = collections.Counter(p for p in keys for r, c in RAW.get(FILE.get(p, p), {}).items() if re.fullmatch(rf"AP?-{d}\d|N-{d}\d\d", r) and sum(c.values()) >= 5); on = [p for p, x in C.most_common() if x >= 3]; also = [p for p, x in C.items() if x == 2]
    nat.append(clue(f"D{d}", f"N-{d}xx, A-{d}x", "digit", on, [["r", f"N-{d}xx"], ["b", f"A-{d}x"]], f"Between {h}, clockwise.", src=PLAN, also=also)); print(d, on, "also", also)
main = [k for k in keys if k not in ("PM", "GC", "TF")]; disc = lambda k: Polygon(circle(k * 100).coords)
for b in range(7):  # the second digit: rings of 100 km. A province counts for the rings with a large part of it
    ring = disc(b + 1).difference(disc(b)) if b else disc(1); part = {k: SH[k].intersection(ring).area / SH[k].area for k in main}
    on = sorted((k for k, x in part.items() if x >= .4), key=lambda k: -part[k]); also = [k for k, x in part.items() if .02 < x < .4]; print("ring", b, on, "also", also)
    if on and b < 6: nat.append(clue(f"K{b}", f"N-x{b}x", "ring", on, [["r", f"N-x{b}x"]], f"Starts {b * 100} to {b * 100 + 100} km from Madrid." if b else "Starts less than 100 km from Madrid.", src=PLAN, also=also))
for d, rs in RULE.roads(most=3, also=("N-550", "N-401", "N-211")).items():
    for r in sorted(rs):
        C = collections.Counter(KEY.get(p, p) for p, _, _ in RULE.W[r]); n = sum(C.values()); on = [p for p, x in C.most_common() if x >= max(6, .03 * n)]; also = [p for p in keys if p not in on and (C[p] or any(re.fullmatch(r + "[a-zA-Z]", x) for x in RAW.get(FILE.get(p, p), {})))]  # N-340a: an old piece, no mistake
        b, c = int(r[3]), int(r[4]); x = RULE.across(r)
        side = "" if (x < .5) != (c % 2 == 1) else  f" {c}, odd: toward Madrid." if c % 2 else f" {c}, even: across."
        nat.append(clue(r.replace("-", ""), r, "road", on, [["r", r]], f"N-{d}: between {dict(DIGIT)[d]}. {b}: starts at {f'{b * 100} to {b * 100 + 100}' if b else '0 to 100'} km.{side}", src=PLAN, also=also)); nat[-1]["way"] = way(RULE.W[r]); print(r, on, "also", also, nat[-1]["hint"])

# ---- 2 regions
reg = [
    clue("rGA", "AG", "north", ["GA"], [("b", "AG"), ("g", "CG")], "Autovía de Galicia. A number with a point, like CG-1.5, is Galicia as well.", src=S_["GA"]),
    clue("rAS", "AS", "north", ["AS"], [("o", "AS-1"), ("g", "AS-2"), ("y", "AS-3")], "Asturias.", src=S_["AS"]),
    clue("rCB", "CA, 3 digits", "north", ["CB"], [("o", "CA-1"), ("g", "CA-2"), ("y", "CA-3")], "Cantabria. Always three digits.", "CA with four digits is Cádiz in the far south. A few roads there have three digits too, such as CA-223.", src=S_["CB"]),
    clue("rPV", "BI", "north", ["PV"], [("o", "BI-1"), ("g", "BI-pv2"), ("y", "BI-pv3")], "Only the province of Bizkaia around Bilbao, not all of País Vasco.", src=S_["PV"], only="only Bizkaia"),
    clue("rNC", "NA", "north", ["NC"], [("o", "NA-1"), ("y", "NA-4")], "Navarra. Three digits orange, four digits yellow.", src=S_["NC"]),
    clue("rRI", "LR", "north", ["RI"], [("o", "LR-1"), ("g", "LR-2"), ("y", "LR-3")], "La Rioja.", src=S_["RI"]),
    clue("rCL", "CL", "middle", ["CL"], [("o", "CL")], "Castilla y León. Always orange.", src=S_["CL"], most=8),
    clue("rMD", "M", "middle", ["MD"], [("level", "M-reg")], "Madrid. The M stands alone.", src=S_["MD"]),
    clue("rCM", "CM", "middle", ["CM"], [("o", "CM-1"), ("g", "CM-2"), ("y", "CM-3")], "Castilla-La Mancha.", src=S_["CM"]),
    clue("rEX", "EX", "middle", ["EX"], [("o", "EX-1"), ("g", "EX-2"), ("y", "EX-3")], "Extremadura.", src=S_["EX"]),
    clue("rAR", "A-1xx orange, A-1xxx green", "a", ["AR"], [("o", "A-ara1"), ("g", "A-ara2")], "Aragón. The number starts with 1 or 2.", "A few orange roads such as A-124 and A-132 are in Álava, in País Vasco.", src=S_["AR"]),
    clue("rAN", "A-3xx, A-4xx green", "a", ["AN"], [("g", "A-and2")], "Andalucía. Three digits on green.", src=S_["AN"], most=8),
    clue("rAN2", "A-92 orange", "a", ["AN"], [["o", "A-92"], ["o", "A-316"], ["o", "A-318"], ["o", "A-381"]], "Andalucía. Only four roads there are orange: A-92, A-316, A-318 and A-381.", src=S_["AN"]),
    clue("rCT", "C", "east", ["CT"], [("blue", "C-mot"), ("g", "C-loc")], "Catalunya. Two digits: 1 runs north, 2 runs west to east, 3 follows the coast.", "Very old plates with C and three digits are still found in other parts of the country.", src=S_["CT"], most=8),
    clue("rVC", "CV", "east", ["VC"], [("o", "CV-1"), ("y", "CV-Castellón"), ("y", "CV-Valencia"), ("y", "CV-Alicante")], "Comunitat Valenciana.", "In Aragón and Castilla y León, CV can be an old plate of a small local road.", src=S_["VC"]),
    clue("rMC", "RM", "east", ["MC"], [("level", "RM-reg"), ("y", "RM-B"), ("y", "RM-F")], "Región de Murcia. With another letter, like RM-F21, it is a small local road.", src=S_["MC"]),
]
# ---- 3 islands
isl = [
    clue("iMa", "Ma", "bal", ["MLL"], [("o", "Ma"), ("y", "Ma-loc")], "Mallorca. The a is small.", "MA with a large A is Málaga.", True, S_["IB"]),
    clue("iMe", "Me", "bal", ["MEN"], [("w", "Me")], "Menorca.", src=S_["IB"]), clue("iEI", "EI", "bal", ["IBI"], [("w", "EI")], "Eivissa, the Catalan name of Ibiza.", src=S_["IB"]),
    clue("iPM", "PM", "bal", ["FOR"], [("w", "PM")], "Palma de Mallorca, the old code of all these islands. Only Formentera still has it.", src=wiki("noudiari", "Noudiari")),
    clue("iTF", "TF", "can", ["TEN"], [("o", "TF-1")], "Tenerife.", src=S_["CN"]), clue("iGC", "GC", "can", ["GCA"], [("r", "GC-1"), ("g", "GC-2"), ("y", "GC-3")], "Gran Canaria.", src=S_["CN"]),
    clue("iLZ", "LZ", "can", ["LAN"], [("r", "LZ-1"), ("g", "LZ-2"), ("y", "LZ-3")], "Lanzarote.", src=S_["CN"]), clue("iFV", "FV", "can", ["FUE"], [("r", "FV-1"), ("g", "FV-2"), ("y", "FV-3")], "Fuerteventura.", src=S_["CN"]),
    clue("iLP", "LP", "can", ["LPA"], [("o", "LP-1"), ("g", "LP-2")], "La Palma.", "LP with four digits is Lleida in Catalunya.", True, S_["CN"]), clue("iGM", "GM", "can", ["GOM"], [("o", "GM-1")], "La Gomera.", src=S_["CN"]), clue("iHI", "HI", "can", ["HIE"], [("o", "HI-1"), ("g", "HI-2")], "El Hierro.", src=S_["CN"]),
]
# ---- 4 provinces
def pr(k, n, g, on, sg, hint, r, but=None, like=True, most=6): return clue("p" + k, n, g, [on], sg, hint, but, like, S_[r], most=most)
pro = [
    pr("AC", "AC", "gal", "C", [("level", "AC-reg")], "A Coruña.", "GA"), pr("LU", "LU", "gal", "LU", [("level", "LU-reg"), ("b", "LU-P")], "Lugo. LU-P is a small road of the province.", "GA"),
    pr("OU", "OU", "gal", "OR", [("level", "OU-reg"), ("t", "OU-prov")], "Ourense. Four digits are red on white.", "GA"), pr("PO", "PO", "gal", "PO", [("level", "PO-reg")], "Pontevedra.", "GA"),
    pr("DP", "DP", "gal", "C", [("y", "DP")], "Deputación Provincial. That could be anywhere, but only A Coruña uses it.", "GA"), pr("EP", "EP", "gal", "PO", [("o", "EP")], "Estrada Provincial. Only Pontevedra uses it.", "GA"),
    pr("BI", "BI", "bas", "BI", [("o", "BI-1"), ("g", "BI-pv2"), ("y", "BI-pv3")], "Bizkaia.", "PV"), pr("GP", "GI, 4 digits", "bas", "SS", [("g", "GI-pv2"), ("y", "GI-pv3")], "Gipuzkoa. 2xxx is green, 3xxx is yellow.", "PV", "GI with three digits is mostly Girona in Catalunya. Only the orange GI-627, GI-631, GI-636 and GI-638 are in Gipuzkoa."),
    pr("VI", "A-6xx orange, A-2xxx green", "bas", "VI", [("o", "A-vi1", "A-6.."), ("g", "A-pv2")], "Araba/Álava.", "PV", "A-2xxx on yellow is Cádiz or Aragón."),
    pr("B", "B, BP, BV", "cat", "B", [("y", "B-prov"), ("y", "BP-prov"), ("y", "BV-prov")], "Barcelona. The second letter, P or V, only means a smaller road.", "CT"), pr("GI", "GI, GIP, GIV", "cat", "GI", [("y", "GI-prov"), ("y", "GIP-prov"), ("y", "GIV-prov")], "Girona. GI has three digits here.", "CT", "GI with four digits is Gipuzkoa in País Vasco."),
    pr("L", "L, LP, LV", "cat", "L", [("y", "L-prov"), ("y", "LP-prov"), ("y", "LV-prov")], "Lleida.", "CT", "LP with one to three digits is the island of La Palma."), pr("T", "T, TP, TV", "cat", "T", [("y", "T-prov"), ("y", "TP-prov"), ("y", "TV-prov")], "Tarragona.", "CT"),
    pr("HU", "HU, 3 digits, or HU-V", "ara", "HU", [("y", "HU"), ("y", "HU-V")], "Huesca.", "AR", "HU with four digits is Huelva in the far southwest."), pr("TE", "TE, TE-V", "ara", "TE", [("y", "TE"), ("y", "TE-V")], "Teruel.", "AR"),
    pr("Z", "Z, ZP", "ara", "Z", [("y", "Z"), ("y", "ZP")], "Zaragoza. The signs with ZP have been put up since 2024.", "AR", "Before that, the small roads had CV."),
    *[pr(k, k, "cyl", k, [("g", k + "-reg"), *x], h, "CL", b) for k, h, x, b in (("LE", "León. Four digits are violet.", [("v", "LE-prov")], None), ("P", "Palencia. A single letter.", [], None), ("BU", "Burgos. The yellow ones have a V or P behind the line.", [("y", "BU-V-prov")], None), ("SO", "Soria. SO-P is purple.", [("v", "SO-P-prov")], None),
        ("ZA", "Zamora.", [("v", "ZA-P-prov")], None), ("VA", "Valladolid.", [], None), ("SG", "Segovia. The yellow ones have a V or P behind the line.", [("y", "SG-V-prov")], None), ("AV", "Ávila.", [], None), ("SA", "Salamanca.", [], None))],
    pr("PP", "PP", "cyl", "P", [("y", "PP-prov")], "Palencia Provincial.", "CL"), pr("VP", "VP", "cyl", "VA", [("d", "VP-prov")], "Valladolid Provincial, on dark blue.", "CL"), pr("DSA", "DSA", "cyl", "SA", [("y", "DSA-prov")], "Diputación de Salamanca.", "CL"),
    pr("GU", "GU", "clm", "GU", [("y", "GU-prov")], "Guadalajara.", "CM"), pr("CU", "CU-V", "clm", "CU", [("y", "CU-V-prov")], "Cuenca.", "CM"), pr("TO", "TO", "clm", "TO", [("y", "TO-prov")], "Toledo.", "CM"), pr("CR", "CR", "clm", "CR", [("y", "CR-prov")], "Ciudad Real.", "CM"), pr("AB", "AB", "clm", "AB", [("y", "AB-prov")], "Albacete.", "CM"),
    pr("CC", "CC", "clm", "CC", [("y", "CC-prov")], "Cáceres.", "EX"), pr("BA", "BA", "clm", "BA", [("y", "BA-prov")], "Badajoz.", "EX"),
    pr("AL", "AL", "and", "AL", [("y", "AL-prov")], "Almería.", "AN"), pr("CA", "CA, 4 digits", "and", "CA", [("y", "CA-prov")], "Cádiz.", "AN", "CA with three digits is Cantabria in the north."), pr("CO", "CO", "and", "CO", [("y", "CO-prov")], "Córdoba.", "AN"), pr("GR", "GR", "and", "GR", [("y", "GR-prov")], "Granada.", "AN"),
    pr("H", "HU, 4 digits", "and", "H", [("y", "HU-prov")], "Huelva.", "AN", "HU with three digits, or HU-V, is Huesca in the Pyrenees."), pr("JA", "JA", "and", "J", [("y", "JA-prov")], "Jaén.", "AN"), pr("MA", "MA", "and", "MA", [("y", "MA-prov")], "Málaga.", "AN", "Ma with a small a is the island of Mallorca."), pr("SE", "SE", "and", "SE", [("y", "SE-prov")], "Sevilla.", "AN"),
    *[pr(f"A{i}", f"A-{i}xxx", "dig", k, [("y", f"A-and-{i}")], f"{PROV[k][0]}. The digits 1 to 8 follow the alphabet.", "AN", b) for i, k, b in ((1, "AL", "In Aragón, A-1xxx is green."), (2, "CA", "In Aragón, A-2xxx is yellow too. In Álava it is green."), (3, "CO", "Álava has A-3xxx too."), (4, "GR", "Álava has A-4xxx too, on gray."), (5, "H", None), (6, "J", None), (7, "MA", None), (8, "SE", None))],
    pr("V1", "CV-1xx, CV-2xx", "val", "CS", [("y", "CV-Castellón")], "Castellón. The digits grow from north to south.", "VC"), pr("V3", "CV-3xx to CV-6xx", "val", "V", [("y", "CV-Valencia")], "Valencia. The digits grow from north to south.", "VC", most=8), pr("V7", "CV-7xx to CV-9xx", "val", "A", [("y", "CV-Alicante")], "Alicante. The digits grow from north to south.", "VC"),
]
# ---- 5 cities
CITY = dict(AC="A Coruña", FE="Ferrol", SC="Santiago de Compostela", LU="Lugo", OU="Ourense", PO="Pontevedra", VG="Vigo", AI="Avilés", GJ="Gijón", O="Oviedo", S="Santander", BI="Bilbao", GI="San Sebastián", PA="Pamplona", LO="Logroño",
            AV="Ávila", BU="Burgos", LE="León", P="Palencia", SA="Salamanca", SG="Segovia", SO="Soria", VA="Valladolid", ZA="Zamora", M="Madrid", TO="Toledo", AB="Albacete", PT="Puertollano", BA="Badajoz",
            B="Barcelona", T="Tarragona", LL="Lleida", Z="Zaragoza", CS="Castelló de la Plana", V="Valencia", EL="Elche", MU="Murcia", CT="Cartagena", AL="Almería", CA="Cádiz", CO="Córdoba", GR="Granada", H="Huelva", J="Jaén", MA="Málaga", SE="Sevilla")
CG = dict(GA="nw", AS="nw", CB="nw", PV="nw", NC="nw", RI="nw", CL="mid", MD="mid", CM="mid", EX="mid", CT="med", AR="med", VC="med", MC="med", AN="sud"); cit = []
for k, n in CITY.items():
    r = REC[k + "-urban"]; w = r["where"][0][3:]; assert w in PROV, w; same = PROV[w][3] == n
    cit.append(clue("c" + k, k, CG[PROV[w][2]], [w], [("blue", k + "-urban")], f"{n}." if same else f"{n}, in the province of {PROV[w][0]}.", src=S_["city"], most=5))
print(len(nat), len(reg), len(isl), len(pro), len(cit), "signs"); 
for v in (reg, isl, pro, cit): print({c["n"]: " ".join(s[0] + ":" + s[1] for s in c["sign"]) for c in v})
for c in nat + reg + isl + pro + cit:  # a hint that only repeats the name of the area says nothing new
    if any(c.get("hint", "").rstrip(".") == x["n"] for x in region(True) + province(True) + isles()): c.pop("hint")
bx = [q.project(isle(k), P, PUT.get(k)).bounds for k in ISLE]
q.write("spain-roads", LEARN, P, {"n": province(True) + nat, "r": region(True) + reg, "p": province(True) + pro, "c": province(True) + cit, "i": isles() + isl}, place=PUT, thumb="r", rings={"n": MultiLineString([circle(k * 100) for k in range(1, 7)])},
        fits={"i": [min(b[0] for b in bx), min(b[1] for b in bx), max(b[2] for b in bx), max(b[3] for b in bx)]})
f = f"{LEARN}/data/spain-roads.js"; t = open(f, encoding="utf-8").read(); i = t.index("{"); D = json.loads(t[i:].rstrip().rstrip(";"))
for l in "nc":  # the same provinces three times: the page copies them from "p"
    for k in SH: del D["layers"][l]["items"][k]
q.write_js(f, "window.LEARN_DATA", D)
