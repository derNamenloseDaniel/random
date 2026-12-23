"""Learnable States Mexico + Learnable Phone Codes Mexico: writes learn/data and learn/index of mexico-states and mexico-phone.

    MAPSHAPER=... python mexico_regions.py <download folder> <work folder>        needs shapely, mapshaper and pdftotext (poppler)

Download folder:
  mun_01.json ... mun_32.json   municipal borders, INEGI Marco Geoestadistico: https://gaia.inegi.org.mx/wscatgeo/v2/geo/mgem/01 ... /32
  iter.zip                      places with population and position, INEGI census 2020:
                                https://www.inegi.org.mx/contenidos/programas/ccpv/2020/datosabiertos/iter/iter_00_cpv2020_csv.zip
  pnn_2020.csv                  Plan Nacional de Numeracion of the regulator IFT, 20 Nov 2020: area code (NIR) of 7,400 places. Newer editions
                                (https://sns.ift.org.mx/sns-frontend/planes-numeracion/descarga-publica.xhtml) only name the zone, no places. Copy of the old file:
                                https://raw.githubusercontent.com/josepato/pnn_nacional/HEAD/pnn_Publico_20_11_2020.csv
  annex.html                    official list of the 8 zones by municipality, Diario Oficial 11 May 2018, Annex 1: https://dof.gob.mx/nota_detalle_popup.php?codigo=5522390
  telmex.pdf                    area codes of 18,000 places, for the municipalities missing above and as a check: https://downloads.telmex.com/pdf/cvesLADANacional.pdf
  ne_10m_admin_0_countries.geojson   neighbour countries, Natural Earth: https://github.com/nvkelso/natural-earth-vector/tree/master/geojson

First digit of a municipality = the official zone. First two digits = the code of most of its people (places in the numbering plan, weighted by population),
else the most frequent one in the Telmex list, else the one of the neighbour with the longest common border. Small islands of a code are given to the surrounding one."""
import collections as C, csv, html, io, json, os, re, subprocess, sys, unicodedata, zipfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from shapely.geometry import box, shape
from shapely.ops import unary_union
from shapely.strtree import STRtree

DL, WORK = sys.argv[1:3]; LEARN = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."); dl = lambda f: os.path.join(DL, f)
P = q.Proj(-117.2, 32.8, 26); UNIT = 26 ** 2  # map units per degree, square units per square degree (roughly)

# state: abbreviation, English name, region, capital, municipality of the capital, postal codes (first two digits)
S = {s.split("|")[0]: s.split("|")[1:] for s in """01|AGS|Aguascalientes|cn|Aguascalientes|01001|20
02|BC|Baja California|nw|Mexicali|02002|21-22
03|BCS|Baja California Sur|nw|La Paz|03003|23
04|CAMP|Campeche|e|Campeche|04002|24
05|COAH|Coahuila|ne|Saltillo|05030|25-27
06|COL|Colima|w|Colima|06002|28
07|CHIS|Chiapas|s|Tuxtla Gutiérrez|07101|29-30
08|CHIH|Chihuahua|nw|Chihuahua|08019|31-33
09|CDMX|Mexico City|c|Mexico City|09015|01-16
10|DGO|Durango|nw|Durango|10005|34-35
11|GTO|Guanajuato|cn|Guanajuato|11015|36-38
12|GRO|Guerrero|s|Chilpancingo|12029|39-41
13|HGO|Hidalgo|c|Pachuca|13048|42-43
14|JAL|Jalisco|w|Guadalajara|14039|44-49
15|MEX|State of Mexico|c|Toluca|15106|50-57
16|MICH|Michoacán|w|Morelia|16053|58-61
17|MOR|Morelos|c|Cuernavaca|17007|62
18|NAY|Nayarit|w|Tepic|18017|63
19|NL|Nuevo León|ne|Monterrey|19039|64-67
20|OAX|Oaxaca|s|Oaxaca|20067|68-71
21|PUE|Puebla|c|Puebla|21114|72-75
22|QRO|Querétaro|cn|Querétaro|22014|76
23|QROO|Quintana Roo|e|Chetumal|23004|77
24|SLP|San Luis Potosí|cn|San Luis Potosí|24028|78-79
25|SIN|Sinaloa|nw|Culiacán|25006|80-82
26|SON|Sonora|nw|Hermosillo|26030|83-85
27|TAB|Tabasco|e|Villahermosa|27004|86
28|TAMPS|Tamaulipas|ne|Ciudad Victoria|28041|87-89
29|TLAX|Tlaxcala|c|Tlaxcala|29033|90
30|VER|Veracruz|e|Xalapa|30087|91-96
31|YUC|Yucatán|e|Mérida|31050|97
32|ZAC|Zacatecas|cn|Zacatecas|32056|98-99""".split("\n")}
# phone areas: largest cities, the first one is marked on the map (municipality)
CITY = {l.split("|")[0]: l.split("|")[1:] for l in """2|Puebla, Veracruz|21114
3|Guadalajara, Puerto Vallarta, Tepic|14039
4|León, San Luis Potosí, Querétaro|11020
5|Mexico City|09015
6|Tijuana, Ciudad Juárez, Hermosillo|02004
7|Acapulco, Toluca, Pachuca|12001
8|Monterrey, Reynosa, Torreón|19039
9|Mérida, Cancún, Tuxtla Gutiérrez|31050
22|Puebla, Veracruz, Xalapa|21114
23|Tehuacán, Martínez de la Torre|21156
24|Tlaxcala, Atlixco|29033
27|Córdoba, Orizaba|30044
28|Tuxtepec, Perote|20184
29|San Andrés Tuxtla, Alvarado|30141
31|Tepic, Colima, Manzanillo|18017
32|Puerto Vallarta, Ixtlán del Río|14067
33|Guadalajara|14039
34|Ciudad Guzmán, Arandas|14023
35|Zamora, La Piedad, Sahuayo|16108
37|Tepatitlán, Ameca|14093
38|Tala, Jocotepec|14083
39|Ocotlán, San Juan de los Lagos|14063
41|San Miguel de Allende, Dolores Hidalgo|11003
42|San Juan del Río, Nueva Italia|22016
43|Pátzcuaro, Zacapu|16066
44|Aguascalientes, San Luis Potosí, Querétaro|01001
45|Uruapan, Apatzingán|16102
46|Irapuato, Celaya, Salamanca|11017
47|León, Lagos de Moreno, Guanajuato|11020
48|Ciudad Valles, Matehuala|24013
49|Zacatecas, Fresnillo|32056
55|Mexico City|09015
58|Villa del Carbón|15112
59|Texcoco, Zumpango|15099
61|Chihuahua, Durango, La Paz|08019
62|Cuauhtémoc, Guaymas, Cabo San Lucas|08017
63|Nogales, Delicias|26043
64|Ensenada, Ciudad Obregón|02001
65|Ciudad Juárez, San Luis Río Colorado|08037
66|Tijuana, Hermosillo, Culiacán|02004
67|Guamúchil, Santiago Papasquiaro|25015
68|Mexicali, Guasave|02002
69|Escuinapa, El Fuerte|25009
71|Zitácuaro, Atlacomulco|16112
72|Toluca|15106
73|Cuautla, Iguala|17006
74|Acapulco, Chilpancingo|12001
75|Lázaro Cárdenas, Zihuatanejo|16052
76|Taxco, Xicotepec|12055
77|Cuernavaca, Pachuca, Tulancingo|17007
78|Poza Rica, Tuxpan|30131
79|Zacatlán, Ciudad Sahagún|21208
81|Monterrey|19039
82|Cadereyta, Linares|19009
83|Ciudad Victoria, Tampico|28041
84|Saltillo, Parras|05030
86|Matamoros, Nuevo Laredo, Monclova|28022
87|Torreón, Piedras Negras, Ciudad Acuña|05035
89|Reynosa, Río Bravo|28032
91|Palenque, Ocosingo|07065
92|Coatzacoalcos, Minatitlán|30039
93|Ciudad del Carmen, Cárdenas|04003
95|Oaxaca, Huajuapan|20067
96|Tuxtla Gutiérrez, Tapachula|07101
97|Juchitán, Salina Cruz|20043
98|Playa del Carmen, Campeche, Chetumal|23008
99|Mérida, Cancún, Villahermosa|31050""".split("\n")}
# cities on the map: name = municipality, the seat gives position and population
BIG = """Mexico City=09015 Guadalajara=14039 Monterrey=19039 Puebla=21114 Toluca=15106 Tijuana=02004 León=11020 Ciudad Juárez=08037 Torreón=05035 Querétaro=22014
San Luis Potosí=24028 Mérida=31050 Mexicali=02002 Aguascalientes=01001 Cuernavaca=17007 Saltillo=05030 Chihuahua=08019 Tampico=28038 Acapulco=12001 Veracruz=30193
Villahermosa=27004 Reynosa=28032 Cancún=23005 Tuxtla Gutiérrez=07101 Hermosillo=26030 Culiacán=25006 Morelia=16053 Xalapa=30087 Oaxaca=20067 Durango=10005 Mazatlán=25012
Pachuca=13048 Matamoros=28022 Nuevo Laredo=28027 Tepic=18017 La Paz=03003 Campeche=04002 Chetumal=23004 Zacatecas=32056 Colima=06002 Ciudad Victoria=28041 Chilpancingo=12029
Tlaxcala=29033 Ensenada=02001 Coatzacoalcos=30039 Poza Rica=30131 Tapachula=07089 Puerto Vallarta=14067 Irapuato=11017 Celaya=11007 Los Mochis=25001 Ciudad Obregón=26018
Nogales=26043 Monclova=05018 Piedras Negras=05025 Ciudad Valles=24013 Juchitán=20043 Tehuacán=21156 Córdoba=30044 Uruapan=16102 Lázaro Cárdenas=16052 Tuxtepec=20184
Zamora=16108 Cuautla=17006 Iguala=12035 Ciudad del Carmen=04003 Guaymas=26029 Delicias=08021 Matehuala=24020 Fresnillo=32010 San Cristóbal=07078 Playa del Carmen=23008"""
CITIES = {m[1].strip(): m[2] for m in re.finditer(r"([^=\d]+)=(\d{5})", BIG)}

fold = lambda s: re.sub(r"[^A-Z0-9]+", " ", "".join(c for c in unicodedata.normalize("NFD", s.upper()) if not unicodedata.combining(c))).strip()
two = lambda n: "55" if n == "56" else n[:2]


def municipalities():
    """id -> (name, population, shape), small simplification first so that everything after it is quick"""
    F = []
    for s in S:
        for f in q.rd(dl(f"mun_{s}.json"))["features"]:
            p = f["properties"]; f["geometry"].pop("crs", None); F.append(dict(type="Feature", properties=dict(id=p["cvegeo"], n=p["nomgeo"], pop=int(p.get("pob_total") or 0)), geometry=f["geometry"]))
    raw = os.path.join(WORK, "mun_raw.geojson"); json.dump(dict(type="FeatureCollection", features=F), open(raw, "w", encoding="utf-8"))
    G = q.simplify(raw, "interval=250", WORK, name="mun.geojson")["features"]; assert len(G) == len(F)
    return {f["properties"]["id"]: (f["properties"]["n"], f["properties"]["pop"], shape(f["geometry"]).buffer(0)) for f in G}


def zones(M):
    t = html.unescape(re.sub(r"<[^>]+>", " ", re.sub(r"(?i)</tr>", " |EOR| ", open(dl("annex.html"), "rb").read().decode("utf-8", "replace")))); t = re.sub(r"\s+", " ", t); i = t.index("DEFINICI"); t = t[i:t.index("ANEXO DOS", i)]
    p = re.split(r"ZONA (\d) \(ZONA", t); Z = {}
    for z, b in zip(p[1::2], p[2::2]):
        for r in b.split("|EOR|"):
            m = re.match(r"\s*(\d{5}) ", r)
            if m: assert Z.get(m[1], z) == z, m[1]; Z[m[1]] = z
    for z, ss in {"3": "06 18", "4": "01 22", "5": "09", "6": "02 03 08 25 26", "7": "12 17", "9": "04 07 23 27 31"}.items():  # whole states, as the text says
        for m in M:
            if m[:2] in ss.split(): assert m not in Z, m; Z[m] = z
    Z["24059"] = "4"  # Villa de Pozos, split off San Luis Potosi in 2024
    assert not set(M) - set(Z), "no zone: " + str(set(M) - set(Z)); return Z


def places():
    """place code -> (population, lon, lat)"""
    z = zipfile.ZipFile(dl("iter.zip")); n = [n for n in z.namelist() if "conjunto_de_datos_iter" in n and n.endswith(".csv")][0]; L = {}
    deg = lambda s: (lambda a: int(a[0]) + int(a[1]) / 60 + float(a[2]) / 3600)(re.findall(r"[\d.]+", s))
    for r in csv.DictReader(io.TextIOWrapper(z.open(n), "utf-8-sig", errors="replace")):
        if r["MUN"] != "000" and r["LOC"] not in ("0000", "9998", "9999"): L[r["ENTIDAD"] + r["MUN"] + r["LOC"]] = (int(r["POBTOT"]), -deg(r["LONGITUD"]), deg(r["LATITUD"]))
    return L


def telmex(M):
    subprocess.run(["pdftotext", "-enc", "UTF-8", "-raw", dl("telmex.pdf"), os.path.join(WORK, "telmex.txt")], check=True); T = C.defaultdict(C.Counter); by = C.defaultdict(list)
    for m in M:
        s = {"09": "DISTRITO FEDERAL", "15": "MEXICO"}.get(m[:2]) or fold(S[m[:2]][1]); n = fold(M[m][0]); by[s].append((n, m)); a = re.match(r"(EL|LA|LOS|LAS) (.*)", n)
        if a: by[s].append((a[2] + " " + a[1], m))
    for v in by.values(): v.sort(key=lambda x: -len(x[0]))
    for l in open(os.path.join(WORK, "telmex.txt"), encoding="utf-8"):
        r = re.match(r"(.*) (\d{2,3})$", l.strip())
        if not r: continue
        x = fold(r[1]); s = max((s for s in by if x.startswith(s + " ")), key=len, default=None); m = s and next((m for n, m in by[s] if x[len(s) + 1:].startswith(n + " ")), None)
        if m: T[m][r[2]] += 1
    return T


def codes(M, Z, L, T):
    V = C.defaultdict(C.Counter); A = {}; src = {}; N = C.defaultdict(C.Counter); third = C.defaultdict(C.Counter); out = C.Counter()
    for r in list(csv.reader(open(dl("pnn_2020.csv"), encoding="utf-8")))[1:]: N[r[0]][r[7]] += int(r[11]); third[r[7][:2]][r[7][2:]] += int(r[11])
    for k, c in N.items():
        for n, v in c.items():
            if n[0] == Z.get(k[:5]): V[k[:5]][two(n)] += max(1, L.get(k, (1,))[0]) * v / sum(c.values())
            else: out[k[:5]] += 1
    for m in M:
        if V[m]: A[m] = V[m].most_common(1)[0][0]; src[m] = "plan"
        else:
            c = C.Counter({n: v for n, v in T[m].items() if n[0] == Z[m]})
            if c: A[m] = two(c.most_common(1)[0][0]); src[m] = "Telmex"
    A["24059"] = "44"; src["24059"] = "parent"
    print("codes:", C.Counter(src.values()), "| several codes with other first two digits:", sum(len(v) > 1 for v in V.values()), "| municipalities with places of another zone:", len(out))
    both = [m for m in M if src.get(m) == "plan" and T[m]]; bad = [m for m in both if A[m] not in {two(n) for n in T[m]}]; print("check with Telmex:", len(both), "municipalities,", len(bad), "differ", bad)
    ks = list(M); g = {k: M[k][2] for k in ks}; tr = STRtree([g[k] for k in ks]); NB = {}
    for k in ks:
        b = g[k].buffer(.002); d = {ks[j]: b.intersection(g[ks[j]]).area / .002 for j in tr.query(b) if ks[j] != k}; NB[k] = {a: v for a, v in d.items() if v > .002}
    while len(A) < len(M):
        new = {}
        for m in ks:
            if m in A: continue
            c = C.Counter()
            for b, v in NB[m].items():
                if b in A and Z[b] == Z[m]: c[A[b]] += v
            if c: new[m] = c.most_common(1)[0][0]
        assert new; A.update(new)

    def parts(f):  # connected pieces of the same code
        seen = set(); R = []
        for k in ks:
            if k in seen: continue
            st = [k]; seen.add(k); c = []
            while st:
                a = st.pop(); c.append(a)
                for b in NB[a]:
                    if b not in seen and f(b) == f(a): seen.add(b); st.append(b)
            R.append(c)
        return R
    log = []
    for f in (lambda m: A[m][0], lambda m: A[m]):
        while True:
            by = C.defaultdict(list)
            for c in parts(f): by[f(c[0])].append((sum(g[m].area for m in c) * UNIT, sum(M[m][1] for m in c), c))
            small = sorted((x for l in by.values() for x in l if x[0] < max(y[0] for y in l) and (x[0] < 65 and x[1] < 42000 or x[0] < 6)), key=lambda x: x[0]); done = False
            for ar, pop, c in small:
                w = C.Counter()
                for m in c:
                    for b, v in NB[m].items():
                        if b not in c: w[A[b]] += v * (1 if f(b)[0] == f(m)[0] else .5)
                if not w: continue
                to = w.most_common(1)[0][0]; log.append(f"{A[c[0]]}>{to} {M[max(c, key=lambda m: M[m][1])][0]} ({len(c)}, {round(ar)} units, {pop // 1000}k)")
                for m in c: A[m] = to
                done = True; break
            if not done: break
    print("small islands merged:", len(log), log)
    return A, third


def main():
    os.makedirs(WORK, exist_ok=True); M = municipalities(); Z = zones(M); L = places(); A, third = codes(M, Z, L, telmex(M))
    print("TH =", json.dumps({int(k): "".join(d for d, _ in v.most_common()) for k, v in sorted(third.items()) if k not in ("55", "56", "33", "81")}, separators=(",", ":")))
    # one simplification for all layers: phone area + state
    F = [dict(type="Feature", properties=dict(k=A[m] + m[:2]), geometry=q.mapping(M[m][2])) for m in M]; src = os.path.join(WORK, "parts.geojson"); json.dump(dict(type="FeatureCollection", features=F), open(src, "w"))
    keep = lambda p: p.centroid.x > -117.9 and not (p.centroid.y > 22 and -90.2 < p.centroid.x < -89) and not (p.centroid.y < 20 and p.centroid.x < -108) and p.area * UNIT > .5  # without Guadalupe, the Revillagigedo islands, the Alacranes reef and specks
    X = {}
    for f in q.simplify(src, "interval=1300", WORK, "k", name="parts_s.geojson")["features"]:
        ps = [p for p in q._polys(shape(f["geometry"]).buffer(0)) if keep(p)]; assert ps, f["properties"]; X[f["properties"]["k"]] = unary_union(ps)
    raw = lambda sel: unary_union([v for k, v in X.items() if sel(k)])

    def merged(sel):  # closes hairline gaps, drops tiny holes
        g = raw(sel).buffer(.0005, join_style=2).buffer(-.0005, join_style=2)
        return q.MultiPolygon([q.Polygon(p.exterior, [r for r in p.interiors if q.Polygon(r).area * UNIT > 1]) for p in q._polys(g) if p.area * UNIT > .5])
    seat = lambda m: L[m + "0001"]
    st = {s: raw(lambda k: k[2:] == s) for s in S}; land = unary_union(list(st.values()))
    ls = [l for a in S for b in S if a < b and st[a].distance(st[b]) < .001 for l in q._lines(st[a].boundary.intersection(st[b].boundary))]; lines = q.linemerge(q.MultiLineString(ls))
    near = unary_union([shape(f["geometry"]).buffer(0).intersection(box(-142, -8, -52, 52)) for f in q.rd(dl("ne_10m_admin_0_countries.geojson"))["features"] if f["properties"]["ADM0_A3"] in ("USA", "CAN", "GTM", "BLZ", "HND", "SLV", "NIC", "CRI", "PAN", "COL", "VEN", "CUB", "JAM", "HTI", "DOM", "BHS", "PRI", "TTO", "GUY", "SUR", "ECU", "PER", "BRA")]).simplify(.05).difference(land.buffer(.02))
    towns = [(n, *seat(m)[1:], (sum(M[x][1] for x in M if x[:2] == "09") if m == "09015" else seat(m)[0]) / 1000) for n, m in CITIES.items()]
    names = [("United States", -103.6, 32.6), ("Guatemala", -90.4, 15.6), ("Belize", -88.65, 17.2)]; fit = q.project(land, P).bounds
    items = [dict(key=v[0], n=v[1], a=v[0], g=v[2], geom=merged(lambda k: k[2:] == s), city=(v[3], *seat(v[4])[1:]), more=[["Postal codes", v[5].replace("-", " to ")]]) for s, v in S.items()]
    q.write("mexico-states", LEARN, P, {"state": items}, base=dict(land=near, names=names, cities=towns), fit=fit)

    pop = C.Counter(); area = C.Counter(); sp = C.Counter()
    for m in M:
        sp[m[:2]] += M[m][1]
        for k in (A[m][0], A[m]): pop[k, m[:2]] += M[m][1]; area[k, m[:2]] += M[m][2].area

    def more(k):
        t = sum(v for (a, s), v in pop.items() if a == k); ta = sum(v for (a, s), v in area.items() if a == k); ss = sorted((s for s in S if (k, s) in pop), key=lambda s: -pop[k, s])
        if len(k) == 1:
            full = [S[s][1] for s in ss if pop[k, s] > .9 * sp[s]]; part = [S[s][1] for s in ss if .15 * sp[s] < pop[k, s] <= .9 * sp[s]]
            return [["State" if len(full) == 1 else "States", ", ".join(full)]] * bool(full) + [["Parts of", ", ".join(part)]] * bool(part)
        big = [S[s][1] for s in ss if pop[k, s] > .12 * t or area[k, s] > .25 * ta]; return [["State" if len(big) == 1 else "States", ", ".join(big)]]

    def item(k):
        n, m = CITY[k]; assert A[m].startswith(k), (k, m, A[m])
        return dict(key=k, n=n, g=k[0], geom=merged(lambda x: x.startswith(k)), city=(n.split(",")[0], *seat(m)[1:]), more=more(k) + ([["Also", "56, the newer code for the same area"]] if k == "55" else []))
    two_ = sorted(set(A.values())); assert set(two_) | set("23456789") == set(CITY), set(two_) ^ set(CITY)
    D = q.write("mexico-phone", LEARN, P, {"1": [item(k) for k in "23456789"], "2": [item(k) for k in two_]}, base=dict(land=near, lines=lines, names=names, cities=towns, states=[(i["n"], i["a"], i["geom"]) for i in items]), fit=fit)
    json.dump(A, open(os.path.join(WORK, "codes.json"), "w"))
    for l in ("1", "2"):
        for k, v in D["layers"][l]["items"].items(): print(k, v["n"], "|", v["more"], "| pieces", v["d"].count("M"))


main()
