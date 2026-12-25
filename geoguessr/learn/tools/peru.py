"""Data for "Learnable Provinces Peru" (peru-provinces): 24 departments and Callao, 196 provinces.

    MAPSHAPER=.../mapshaper python -X utf8 peru.py SOURCES LEARN

SOURCES (pe_dl):
  geo/ADM2.geojson      provinces, geoBoundaries PER ADM2 (Instituto Geográfico Nacional and OCHA, 2020, CC BY 3.0 IGO). The departments are put together from them.
  prov.json             {ubigeo: [name, capital]} from https://en.wikipedia.org/wiki/Provinces_of_Peru (without the lost Tarapacá, "1868"), names checked with https://es.wikipedia.org/wiki/Anexo:Provincias_del_Perú
  PE.txt                GeoNames (CC BY 4.0), https://download.geonames.org/export/dump/PE.zip
  countries.geojson     Natural Earth 1:10m "Admin 0 - countries" (public domain), the neighbors
Phone codes: https://en.wikipedia.org/wiki/Telephone_numbers_in_Peru. Letters of the roads: https://wiki.openstreetmap.org/wiki/ES:Perú/Rutas_de_carretera, the numbers 100 to 499 belong to the departments (Ministerio de Transportes)."""
import json, os, re, sys, unicodedata
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.stdout.reconfigure(encoding="utf-8")
import quizlib as q
from shapely.geometry import Point, box
SRC, LEARN = (os.path.abspath(p).replace("\\", "/") for p in sys.argv[1:3])
P = q.Proj(-81.4, 0.1, 50); fold = lambda s: re.sub("[^a-z]", "", unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower())

DEP = {  # number: letters on road signs, name, phone code, part of the country, capital
    "01": ("AM", "Amazonas", "41", "north", "Chachapoyas"), "02": ("AN", "Áncash", "43", "coast", "Huaraz"), "03": ("AP", "Apurímac", "83", "south", "Abancay"), "04": ("AR", "Arequipa", "54", "south", "Arequipa"), "05": ("AY", "Ayacucho", "66", "middle", "Ayacucho"),
    "06": ("CA", "Cajamarca", "76", "north", "Cajamarca"), "07": ("CL", "Callao", "1", "coast", "Callao"), "08": ("CU", "Cusco", "84", "south", "Cusco"), "09": ("HV", "Huancavelica", "67", "middle", "Huancavelica"), "10": ("HU", "Huánuco", "62", "middle", "Huánuco"),
    "11": ("IC", "Ica", "56", "coast", "Ica"), "12": ("JU", "Junín", "64", "middle", "Huancayo"), "13": ("LI", "La Libertad", "44", "ncoast", "Trujillo"), "14": ("LA", "Lambayeque", "74", "ncoast", "Chiclayo"), "15": ("LM", "Lima", "1", "coast", "Lima"),
    "16": ("LO", "Loreto", "65", "jungle", "Iquitos"), "17": ("MD", "Madre de Dios", "82", "jungle", "Puerto Maldonado"), "18": ("MO", "Moquegua", "53", "south", "Moquegua"), "19": ("PA", "Pasco", "63", "middle", "Cerro de Pasco"), "20": ("PI", "Piura", "73", "ncoast", "Piura"),
    "21": ("PU", "Puno", "51", "south", "Puno"), "22": ("SM", "San Martín", "42", "north", "Moyobamba"), "23": ("TA", "Tacna", "52", "south", "Tacna"), "24": ("TU", "Tumbes", "72", "ncoast", "Tumbes"), "25": ("UC", "Ucayali", "61", "jungle", "Pucallpa")}
NAME = {"Nazca": "Nasca", "Daniel Alcídes Carrión": "Daniel Alcides Carrión", "Datem del Marañón": "Datem del Marañón"}  # the spelling of the province itself
OTHER = {"Nasca": "Nazca", "Cusco": "Cuzco"}
AT = {"Huanca Sancos": (-74.3167, -13.7667)}  # not in GeoNames, https://en.wikipedia.org/wiki/Huanca_Sancos
SEAT = {"Huanca Sancos": "-", "Huanca Sancos": "Sancos", "Santa Cruz de Succhubamba": "Santa Cruz De Succhabamba", "Esperanza": "Puerto Esperanza", "San Miguel de Pallaques": "San Miguel"}  # name in GeoNames

W = os.path.join(SRC, "work"); os.makedirs(W, exist_ok=True); good = lambda s: s.encode("cp1252", "replace").decode("utf-8", "replace") if "Ã" in s else s
G = {fold(good(f["properties"]["shapeName"])): q.shape(f["geometry"]).buffer(0) for f in q.simplify(SRC + "/geo/ADM2.geojson", "interval=1200", W)["features"]}
PV = {u: (NAME.get(n, n), c) for u, (n, c) in json.load(open(SRC + "/prov.json", encoding="utf-8")).items() if u != "1868"}; assert len(PV) == 196 == len(G), (len(PV), len(G))
rows = []
for l in open(SRC + "/PE.txt", encoding="utf-8"):
    f = l.rstrip("\n").split("\t")
    if f[6] == "P": rows.append((f[1], float(f[5]), float(f[4]), f[7], int(f[14] or 0), {fold(x) for x in (f[1], f[2], *f[3].split(","))}))
def town(n, g):
    n = n.split("{")[0]; m = SEAT.get(n, n)
    c = [r for r in rows if fold(m) in r[5] and g.buffer(.03).contains(Point(r[1], r[2]))]
    if n in AT: assert g.contains(Point(AT[n])), n; return (n, *AT[n])
    if not c: print("   no town:", n); return None
    b = max(c, key=lambda r: (r[3] in ("PPLC", "PPLA", "PPLA2"), r[4], r[3][:4] == "PPLA", fold(r[0]) == fold(n))); return ({"Santa Cruz de Succhubamba": "Santa Cruz de Succhabamba", "Nazca": "Nasca"}.get(n, n), b[1], b[2])
pro = [dict(key=fold(n), n=n, g=DEP[u[:2]][0], geom=G[fold(n)], city=town(c, G[fold(n)]), more=[["Department", DEP[u[:2]][1]]] + ([["Other name", OTHER[n]]] if n in OTHER else []) + [["Phone code", "0" + DEP[u[:2]][2]]]) for u, (n, c) in PV.items()]
# on a small map these have no room for the name, inside or beside: they show their letters
U = {d: q.unary_union([G[fold(n)].buffer(.0006) for u, (n, _) in PV.items() if u[:2] == d]).buffer(-.0006) for d in DEP}
dep = [dict(key=a, n=n, a=a if a in ("CA", "AM", "AP", "AY", "HV") else None, g=g, geom=U[d], city=town(c, U[d]), more=([["Other name", OTHER[n]]] if n in OTHER else []) + [["Phone code", "0" + t]] + ([["On road signs", a]] if a != "CL" else [])) for d, (a, n, t, g, c) in DEP.items()]
view = box(-90, -26, -60, 8); near = q.unary_union([q.shape(f["geometry"]).buffer(0).intersection(view) for f in q.rd(f"{SRC}/countries.geojson")["features"] if f["properties"]["ADM0_A3"] != "PER"]).simplify(.02).buffer(0).difference(q.unary_union(list(U.values())).buffer(.01))
D = q.write("peru-provinces", LEARN, P, {"department": dep, "province": pro}, base=dict(land=near, names=[("Ecuador", -78.9, -1.6), ("Colombia", -72.6, -.6), ("Brazil", -69.9, -7.6), ("Bolivia", -68.2, -14.2), ("Chile", -69.6, -18.9)]))
print("fit", D["fit"], {k: len(v["items"]) for k, v in D["layers"].items()}, os.path.getsize(f"{LEARN}/data/peru-provinces.js") // 1024, "KB, without a capital:", [p["n"] for p in pro if not p["city"]])
