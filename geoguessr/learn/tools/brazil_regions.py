"""Brazil: states (brazil-states) and phone area codes, DDD (brazil-phone).

    python brazil_regions.py <workdir> <learn dir>          MAPSHAPER env = mapshaper binary, needs shapely

Reads from workdir (download them there first, under these names):
  pgcn.zip        Anatel, Plano Geral de Codigos Nacionais: municipality -> code (public domain)
                  https://www.anatel.gov.br/dadosabertos/paineis_de_dados/areastarifarias/pgcn.zip
  mun.geojson     IBGE, municipal boundaries, API de malhas (free use, name the source)
                  https://servicodados.ibge.gov.br/api/v3/malhas/paises/BR?formato=application/vnd.geo+json&qualidade=intermediaria&intrarregiao=municipio
  pop.json        IBGE, census 2022, people per municipality (free use, name the source)
                  https://apisidra.ibge.gov.br/values/t/4709/n6/all/v/93/p/2022
  seats.csv       coordinates of the municipal seats (MIT)
                  https://raw.githubusercontent.com/kelvins/municipios-brasileiros/main/csv/municipios.csv
  ne.geojson      Natural Earth 1:50m countries, for the neighbours (public domain)
                  https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson
"""
import sys, os, io, csv, json, zipfile, subprocess, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from shapely.geometry import box
from shapely.ops import unary_union
sys.stdout.reconfigure(encoding="utf-8")
W, OUT = sys.argv[1:3]
at = lambda n: os.path.join(W, n).replace("\\", "/")

# name, capital, IBGE number of the capital, region
UF = {
 "AC": ("Acre", "Rio Branco", "1200401", "n"), "AP": ("Amapá", "Macapá", "1600303", "n"), "AM": ("Amazonas", "Manaus", "1302603", "n"), "PA": ("Pará", "Belém", "1501402", "n"),
 "RO": ("Rondônia", "Porto Velho", "1100205", "n"), "RR": ("Roraima", "Boa Vista", "1400100", "n"), "TO": ("Tocantins", "Palmas", "1721000", "n"),
 "AL": ("Alagoas", "Maceió", "2704302", "ne"), "BA": ("Bahia", "Salvador", "2927408", "ne"), "CE": ("Ceará", "Fortaleza", "2304400", "ne"), "MA": ("Maranhão", "São Luís", "2111300", "ne"),
 "PB": ("Paraíba", "João Pessoa", "2507507", "ne"), "PE": ("Pernambuco", "Recife", "2611606", "ne"), "PI": ("Piauí", "Teresina", "2211001", "ne"), "RN": ("Rio Grande do Norte", "Natal", "2408102", "ne"), "SE": ("Sergipe", "Aracaju", "2800308", "ne"),
 "DF": ("Distrito Federal", "Brasília", "5300108", "co"), "GO": ("Goiás", "Goiânia", "5208707", "co"), "MT": ("Mato Grosso", "Cuiabá", "5103403", "co"), "MS": ("Mato Grosso do Sul", "Campo Grande", "5002704", "co"),
 "ES": ("Espírito Santo", "Vitória", "3205309", "se"), "MG": ("Minas Gerais", "Belo Horizonte", "3106200", "se"), "RJ": ("Rio de Janeiro", "Rio de Janeiro", "3304557", "se"), "SP": ("São Paulo", "São Paulo", "3550308", "se"),
 "PR": ("Paraná", "Curitiba", "4106902", "s"), "RS": ("Rio Grande do Sul", "Porto Alegre", "4314902", "s"), "SC": ("Santa Catarina", "Florianópolis", "4205407", "s"),
}
assert len(UF) == 27
ZONE = {"1": "SP", "2": "RJ ES", "3": "MG", "4": "PR SC", "5": "RS", "6": "DF GO TO MT MS AC RO", "7": "BA SE", "8": "PE AL PB RN CE PI", "9": "PA AM RR AP MA"}  # checked below
FAR = {"2605459"}  # Fernando de Noronha, 350 km out at sea

rows = [r for r in csv.DictReader(io.StringIO(zipfile.ZipFile(at("pgcn.zip")).read("pgcn/Codigos_Nacionais.csv").decode("utf-8-sig")), delimiter=";") if r["VIGENTE"] == "Sim"]
M = {r["CO_MUNICIPIO"]: (r["NO_MUNICIPIO"].strip(), r["SG_UF"], r["CN"]) for r in rows}
POP = {r["D1C"]: int(r["V"]) for r in q.rd(at("pop.json"))[1:] if r["V"].isdigit()}
SEAT = {r["codigo_ibge"]: (float(r["longitude"]), float(r["latitude"])) for r in csv.DictReader(open(at("seats.csv"), encoding="utf-8-sig"))}
codes = collections.defaultdict(list)
for m, (n, u, c) in M.items(): codes[c].append(m)
assert len(codes) == 67 and len(M) >= 5570
big = {c: sorted(ms, key=lambda m: -POP.get(m, 0)) for c, ms in codes.items()}

# 1. municipalities -> pieces of one code in one state
feats = []
for f in q.rd(at("mun.geojson"))["features"]:
    m = f["properties"]["codarea"]
    if m in FAR: continue
    n, u, c = M[m]; g = f["geometry"]
    if g["type"] == "MultiPolygon": g["coordinates"] = [p for p in g["coordinates"] if max(x for x, y in p[0]) < -34]  # Trindade, Martim Vaz
    feats.append(dict(type="Feature", properties=dict(p=c + u, c=c, z=c[0], u=u), geometry=g))
print(len(feats), "municipalities,", len({f["properties"]["p"] for f in feats}), "pieces")
json.dump(dict(type="FeatureCollection", features=feats), open(at("in.geojson"), "w"))


# 2. one simplification for all layers, so that the borders are the same everywhere
def ms(*a): subprocess.run([os.environ.get("MAPSHAPER") or "mapshaper", *a], check=True, shell=os.name == "nt")
o = ["format=geojson", "precision=0.0001"]
ms(at("in.geojson"), "-snap", "interval=0.0005", "-clean", "-dissolve", "p", "copy-fields=c,z,u", "-filter-islands", "min-area=30km2", "-simplify", "weighted", "interval=1500", "keep-shapes", "-clean", "-rename-layers", "pieces", "-o", at("pieces.json"), *o,
   "-dissolve", "c", "+", "name=c", "-o", at("c.json"), *o, "target=c", "-target", "pieces", "-dissolve", "z", "+", "name=z", "-o", at("z.json"), *o, "target=z",
   "-target", "pieces", "-dissolve", "u", "+", "name=u", "-o", at("u.json"), *o, "target=u", "-target", "u", "-innerlines", "-o", at("lines.json"), *o)
read = lambda n, k: {f["properties"][k]: q.shape(f["geometry"]) for f in q.rd(at(n))["features"]}
C, Z, U = read("c.json", "c"), read("z.json", "z"), read("u.json", "u")
assert len(C) == 67 and len(Z) == 9 and len(U) == 27, (len(C), len(Z), len(U))
fc = q.rd(at("lines.json")); lines = unary_union([q.shape(g) for g in (fc.get("geometries") or [f["geometry"] for f in fc["features"]])])
raw = sum(len(q._polys(q.shape(f["geometry"]))) for f in feats); print("rings of land in the source:", raw, "| parts per layer after the filter:", {n: sum(len(q._polys(g)) for g in L.values()) for n, L in (("codes", C), ("states", U))})
KM2 = 111.32 ** 2
for c, g in C.items():  # inland pieces cut off from their code: tell, keep only if a player could see them
    ps = sorted(q._polys(g), key=lambda p: -p.area)
    for p in ps[1:]:
        print("  second part of", c, "at %.2f, %.2f" % (p.centroid.x, p.centroid.y), round(p.area * KM2), "km2, touches", [k for k, h in C.items() if k != c and h.distance(p) < 1e-6])

# 3. checks and the background
for z, us in ZONE.items(): assert {M[m][1] for c in codes if c[0] == z for m in codes[c]} == set(us.split()), z  # the first digit never cuts through a state
brazil = unary_union(list(U.values())); near = []; frame = box(-82, -40, -30, 12)
for f in q.rd(at("ne.geojson"))["features"]:
    a = f["properties"]["ADM0_A3"]
    if a == "BRA": own = q.shape(f["geometry"]).buffer(0)
    g = q.shape(f["geometry"]).buffer(0).intersection(frame)
    if a != "BRA" and not g.is_empty: near.append(g)
near = unary_union(near)
land = unary_union([near, own.intersection(near.buffer(.3)), brazil.intersection(near.buffer(.3))]).simplify(.03)  # closes the gap between the two sources
land = q.MultiPolygon([p for p in q._polys(land) if p.area > .02])
names = [("Argentina", -62.5, -31), ("Uruguay", -56, -32.8), ("Paraguay", -59.3, -22.6), ("Bolivia", -64.5, -17), ("Peru", -72.5, -11.6), ("Colombia", -72.3, 2.6), ("Venezuela", -65.6, 6.3), ("Guyana", -58.9, 5.6), ("Suriname", -56.2, 3.6), ("French Guiana", -53.7, 4.9)]
main = {v[2] for v in UF.values()} | {b[0] for b in big.values()} | {b[1] for b in big.values() if POP[b[1]] > 250000} | {m for m, p in POP.items() if p > 450000}
CAP = {v[2] for v in UF.values()}; cities = []; taken = []
for m in sorted(main, key=lambda m: (m not in CAP, -POP[m])):  # no suburbs on top of a bigger city
    x, y = SEAT[m]
    if m in CAP or all(abs(x - a) + abs(y - b) > .75 for a, b in taken): taken.append((x, y)); cities.append((M[m][0], x, y, POP[m] / 1000))
print(len(cities), "cities in the background")
base = dict(land=land, names=names, cities=cities)
seat = lambda m, n=None: (n or M[m][0], *SEAT[m])
P = q.Proj(-74.1, 5.4, 20)

# 4. states
q.write("brazil-states", OUT, P, {"state": [dict(key=u, n=n, a=u, g=r, geom=U[u], city=seat(m, cap)) for u, (n, cap, m, r) in UF.items()]}, base=base)

# 5. codes
MAIN = {"11": ["São Paulo"], "13": ["Santos"], "71": ["Salvador"], "21": ["Rio de Janeiro"], "61": ["Brasília"], "92": ["Manaus"], "95": ["Boa Vista"], "96": ["Macapá"], "85": ["Fortaleza"],  # one name says it all
        "12": ["São José dos Campos", "Taubaté"], "16": ["Ribeirão Preto", "Franca"], "22": ["Campos dos Goytacazes", "Cabo Frio"], "24": ["Petrópolis", "Volta Redonda"], "27": ["Vitória", "Linhares"], "31": ["Belo Horizonte", "Ipatinga"],
        "41": ["Curitiba", "Paranaguá"], "48": ["Florianópolis", "Criciúma"], "51": ["Porto Alegre"], "62": ["Goiânia", "Anápolis"], "65": ["Cuiabá", "Cáceres"], "79": ["Aracaju"], "81": ["Recife", "Caruaru"], "84": ["Natal", "Mossoró"], "91": ["Belém"], "98": ["São Luís"], "99": ["Imperatriz", "Caxias"]}
two = []
for c in sorted(codes):
    b = big[c]; byname = {M[m][0]: m for m in reversed(b)}
    n = MAIN.get(c) or [M[b[0]][0]] + ([M[b[1]][0]] if POP[b[1]] > .4 * POP[b[0]] else [])
    assert all(x in byname for x in n), c
    st = collections.Counter(M[m][1] for m in b); st = [u for u, k in st.most_common() if k > 1 or u == "DF"]; st.sort(key=lambda u: u != "DF")
    two.append(dict(key=c, n=", ".join(n), g=c[0], geom=C[c], city=seat(byname[n[0]]), more=[["State" if len(st) == 1 else "States", ", ".join(UF[u][0] for u in st)]]))
    print(c, two[-1]["n"], "|", two[-1]["more"][0][1])
one = []
for z in "123456789":
    m = max((m for c in codes if c[0] == z for m in codes[c]), key=lambda m: POP.get(m, 0))
    one.append(dict(key=z, n=", ".join(UF[u][0] for u in ZONE[z].split()), g=z, geom=Z[z], city=seat(m)))
q.write("brazil-phone", OUT, P, {"1": one, "2": two}, base=dict(base, lines=lines, states=[(n, u, U[u]) for u, (n, *_) in UF.items()]), thumb="1")
