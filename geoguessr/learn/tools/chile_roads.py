"""Letters of the regional roads of Chile: data, index and drawings of learnable-road-letters-chile.html (chile-roads)
  MAPSHAPER=.../mapshaper python -X utf8 chile_roads.py <folder with ne_10m_admin_0_countries.geojson> <prov.json> <empty work folder> <learn dir>       needs shapely, fonttools, brotli
Shapes: provinces of the Biblioteca del Congreso Nacional de Chile (mapas vectoriales), simplified, from data/provincias-*.json of the npm package react-chile-map (MIT); prov.json = these files joined with mapshaper (-merge-layers, format=geojson).
Neighbors: Natural Earth 1:10m, public domain. Letters on the signs: Nunito (learn/fonts, OFL). After it: state_roads.py for the road map.

Chile is 39 degrees long and at most 4 wide: it is drawn in three pieces side by side, from north to south. The middle one (E to T) is the largest, it has most letters.
Every fact has two sources, checked on January 1, 2027:
  letters  https://es.wikipedia.org/wiki/Rutas_regionales_de_Chile and the table of Decreto MOP 556 of 1969, https://www.bcn.cl/leychile/navegar?idNorma=1023938 (read as search excerpts: A to U). V, W, X, Y: real roads, see below
  even, odd  the same two
  numbers  A, B, D, E, F, G, N, R, S, T, U: https://es.wikipedia.org/wiki/Categoría:Rutas_regionales_de_Chile. C 601, Y 85: photos on Wikimedia Commons. X: https://es.wikipedia.org/wiki/Carretera_Austral
           H, I, J, K, L, M, P, Q, V, W: documents of the ministry (planeamiento.mop.gob.cl), ruta0.com, search excerpts. O 852: https://es.wikipedia.org/wiki/Coronel_(Chile)
  sign     photo of B-245 on Wikimedia Commons, drawing of A-27 there
Left out: IPA on Easter Island. The number of the region above the letter is not drawn: it would answer the question."""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from australia_clues import Letters, p
from shapely import make_valid
from shapely.geometry import box
from shapely.ops import linemerge, transform, unary_union

KEY = "chile-roads"; H = 640; P = q.Proj(-73.75, -31.95, 59)  # the middle piece
def piece(lon, lat, s, x):  # a piece with its top left corner at lon, lat, drawn s times as big, x to the right
    a, b = P(lon, lat); return s, x - a * s, 0 - b * s
NORTH, SOUTH = piece(-71.75, -17.45, .655, -232), piece(-76.1, -40.1, .455, 300)
PLACE = {**dict.fromkeys("ABCD", NORTH), **dict.fromkeys("UVWXY", SOUTH)}
VIEW = {NORTH: box(-72.2, -32.32, -66.4, -17.2), None: box(-74.6, -40.72, -69.2, -31.9), SOUTH: box(-76.6, -56.1, -65.9, -40.05)}  # what is shown of the neighbors
def back(at, put):  # a place in a moved piece, as if it was there in lon/lat: for what quizlib projects itself
    un = lambda x, y: (P.lon0 + x / P.s, math.degrees(2 * math.atan(math.exp(math.radians(P.y0 - y / P.s))) - math.pi / 2)); mv = lambda x, y: un(P(x, y)[0] * put[0] + put[1], P(x, y)[1] * put[0] + put[2])
    return transform(lambda x, y, z=None: tuple(zip(*(mv(a, b) for a, b in zip(x, y)))) if hasattr(x, "__iter__") else mv(x, y), at) if hasattr(at, "geom_type") else mv(*at)
def where(lon, lat): put = NORTH if lat > -32.1 else SOUTH if lat < -40.35 else None; return back((lon, lat), put) if put else (lon, lat)
#     name, group, provinces, town, numbers of real roads, name on maps
L_ = {"A": ("Tarapacá and Arica", "north", "151 152 011 014", ("Iquique", -70.14, -20.22), "27 31 35 40"), "B": ("Antofagasta", "north", "021 022 023", ("Antofagasta", -70.4, -23.65), "55 245"), "C": ("Atacama", "north", "031 032 033", ("Copiapó", -70.33, -27.37), "601"), "D": ("Coquimbo", "north", "041 042 043", ("La Serena", -71.25, -29.9), "35 205 305 401"),
      "E": ("Aconcagua", "center", "053 054 057", ("San Felipe", -70.72, -32.75), "89"), "F": ("Valparaíso", "center", "051 055 058", ("Valparaíso", -71.62, -33.04), "20 90 94 724"), "G": ("Metropolitan Region", "center", "056 131 132 133 134 135 136", ("Santiago", -70.66, -33.45), "16 25 60 73"), "H": ("Cachapoal", "center", "061", ("Rancagua", -70.74, -34.17), "76"), "I": ("Colchagua", "center", "062 063", ("San Fernando", -70.99, -34.58), "50"),
      "J": ("Curicó", "maule", "073", ("Curicó", -71.24, -34.98), "60"), "K": ("Talca", "maule", "071", ("Talca", -71.66, -35.43), "60 25"), "L": ("Linares", "maule", "074", ("Linares", -71.6, -35.85), "30"), "M": ("Cauquenes", "maule", "072", ("Cauquenes", -72.32, -35.97), "50"), "N": ("Ñuble", "maule", "161 162 163", ("Chillán", -72.1, -36.61), "31 45 299 319"),
      "O": ("Concepción", "biobio", "081", ("Concepción", -73.05, -36.82), "852"), "P": ("Arauco", "biobio", "082", ("Lebu", -73.65, -37.61), "40"), "Q": ("Biobío", "biobio", "083", ("Los Ángeles", -72.35, -37.47), "45"), "R": ("Malleco", "biobio", "092", ("Angol", -72.71, -37.8), "76"), "S": ("Cautín", "biobio", "091", ("Temuco", -72.6, -38.74), "10 16 20 40"),
      "T": ("Los Ríos", "biobio", "141 142", ("Valdivia", -73.24, -39.82), "70 75 933 941"), "U": ("Osorno", "south", "103", ("Osorno", -73.13, -40.57), "40"), "V": ("Llanquihue", "south", "101", ("Puerto Montt", -72.94, -41.47), "505 65"), "W": ("Chiloé and Palena", "south", "102 104", ("Castro", -73.77, -42.48), "175"), "X": ("Aysén", "south", "111 112 113 114", ("Coyhaique", -72.07, -45.57), "65 83 84"), "Y": ("Magallanes", "south", "121 122 123 124", ("Punta Arenas", -70.92, -53.16), "85")}


def sign(L, t):
    out = "M22,2C38,8 60,8 75,2 90,8 112,8 128,2L146,26C138,42 140,58 145,74 150,100 138,118 108,124 92,127 82,130 75,136 68,130 58,127 42,124 12,118 0,100 5,74 10,58 12,42 4,26Z"
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 138" width="150" height="138">{p(out, "#00694b")}{p(out, "none", " stroke=\"#fff\" stroke-width=\"3.4\" transform=\"translate(5.2 4.8) scale(.93)\"")}<path d="M14,46H136" stroke="#fff" stroke-width="3.4"/>{L.text("RUTA", 75, 29, 22, "#fff", 90)}{L.text(t, 75, 82, 47, "#fff", 112)}</svg>\n'


if __name__ == "__main__":
    SRC, PROV, WORK, LEARN = sys.argv[1:5]; img = f"{LEARN}/img/{KEY}"; os.makedirs(img, exist_ok=True); L = Letters(LEARN); id_ = {c: k for k, v in L_.items() for c in v[2].split()}
    fs = q.rd(PROV)["features"]; assert {f["properties"]["code"] for f in fs} == {*id_, "052"}
    for f in fs: f["geometry"] = q.mapping(unary_union([g for g in q._polys(make_valid(q.shape(f["geometry"]))) if g.bounds[0] > -76.5])) if f["properties"]["code"] != "052" else None; f["properties"] = {"id": id_.get(f["properties"]["code"], "x")}
    json.dump({"type": "FeatureCollection", "features": [f for f in fs if f["geometry"]]}, open(f"{WORK}/cl.json", "w")); gj = q.simplify(f"{WORK}/cl.json", "26%", WORK, "id"); G = {f["properties"]["id"]: make_valid(q.shape(f["geometry"])) for f in gj["features"]}; assert set(G) == set(L_), list(G)
    own = unary_union(list(G.values())).buffer(.02); nb = []
    C = {f["properties"]["ADM0_A3"]: make_valid(q.shape(f["geometry"])) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] in ("ARG", "BOL", "PER")}
    for put, b in VIEW.items(): g = unary_union([c.intersection(b) for c in C.values()]).simplify(.01); nb.append(back(g, put) if put else g)
    share = lambda a, b: linemerge(q.MultiLineString([l for l in q._lines(C[a].boundary.intersection(C[b].buffer(.01)).intersection(VIEW[NORTH]).simplify(.02))]))
    items = []
    for k, (n, g, codes, city, nums) in L_.items():
        pics = []
        for i in nums.split(): pics.append(f"img/{KEY}/{k}{i}.svg"); open(f"{LEARN}/{pics[-1]}", "w", encoding="utf-8", newline="\n").write(sign(L, f"{k}-{i}"))
        items.append(dict(key=k, n=n, a=k, g=g, geom=G[k], city=city, img=pics[0], pics=pics[1:]))
    D = q.write(KEY, LEARN, P, {"letter": items}, place=PLACE, fit=[-240, -4, 566, 650],
                base=dict(land=unary_union(nb), names=[("Peru", *back((-70.6, -17.45), NORTH)), ("Bolivia", *back((-67.6, -19.9), NORTH)), ("Argentina", *back((-67.4, -26.6), NORTH)), ("Argentina", -69.72, -35.6), ("Argentina", *back((-69.2, -46.2), SOUTH))],
                          cities=[(n, *where(x, y), w) for n, x, y, w in [("Santiago", -70.66, -33.45, 6000), ("Antofagasta", -70.4, -23.65, 401), ("Valparaíso", -71.62, -33.04, 900), ("Puerto Montt", -72.94, -41.47, 245), ("Arica", -70.31, -18.48, 241), ("Temuco", -72.6, -38.74, 300), ("Concepción", -73.05, -36.82, 950), ("Rancagua", -70.74, -34.17, 212), ("Iquique", -70.14, -20.22, 260), ("Talca", -71.66, -35.43, 197), ("Calama", -68.93, -22.46, 166), ("La Serena", -71.25, -29.9, 400), ("Chillán", -72.1, -36.61, 150), ("Osorno", -73.13, -40.57, 135), ("Valdivia", -73.24, -39.82, 133), ("Copiapó", -70.33, -27.37, 129), ("Los Ángeles", -72.35, -37.47, 125), ("Punta Arenas", -70.92, -53.16, 220), ("Curicó", -71.24, -34.98, 102), ("Coyhaique", -72.07, -45.57, 50), ("Castro", -73.77, -42.48, 30), ("Puerto Natales", -72.5, -51.73, 20)]]), minarea=.5)
    D["layers"]["letter"]["items"]["G"]["l"] = [[*P(-71.3, -33.72), 16]]  # not where the name of Santiago stands
    D["base"]["borders"] = "".join(q.line_path(q.project(back(l, NORTH), P)) for l in (share("PER", "BOL"), share("BOL", "ARG"))); q.write_js(f"{LEARN}/data/{KEY}.js", "window.LEARN_DATA", D)
    print(D["fit"], {k: v["b"] for k, v in D["layers"]["letter"]["items"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
