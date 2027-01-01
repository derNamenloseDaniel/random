"""Data and index of "Learnable Phone Codes Portugal" (portugal-phone): the zones of the first two digits.

    MAPSHAPER=.../mapshaper python -X utf8 portugal_phone.py SRC LEARN TOWNS

SRC: ne_10m_admin_1_states_provinces.geojson and ne_10m_admin_0_countries.geojson from Natural Earth (public domain). TOWNS: the file to write for state_roads.py, like cities500.txt of GeoNames. Then state_roads.py and places_hand.py.
Codes: Wikipedia (en) "Telephone numbers in Portugal" and (pt) "Números de telefone em Portugal", compared with the list of libphonenumber (Google: resources/geocoding/en/351.txt): the same 51 codes and towns in all three.
The areas of the codes are not the districts, and there is no free file with them. So every place has the digit of the nearest town that gives a code its name (TOWNS, GeoNames, CC BY 4.0).
The Azores and Madeira are far out in the Atlantic: put() draws them smaller and next to the mainland. Everything about them has to go through it."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from digit_zones import zones
from natural_earth_towns import map_towns, towns_of
from shapely import make_valid
from shapely.geometry import box
from shapely.ops import transform, unary_union

KEY = "portugal-phone"; P = q.Proj(-9.55, 42.2, 100)
#               scale, where the northwest corner comes to on the map, that corner
AZO, MAD = (.44, (-330, 170), (-31.35, 39.8)), (1.1, (-215, 410), (-17.35, 33.2))


def put(lon, lat):
    """lon and lat where a place of the islands is drawn, others stay"""
    if lon > -12: return lon, lat
    k, (x, y), c = AZO if lon < -20 else MAD; a, b = P(*c); u, v = P(lon, lat); u, v = x + (u - a) * k, y + (v - b) * k
    return P.lon0 + u / P.s, math.degrees(2 * math.atan(math.exp(math.radians(P.y0 - v / P.s))) - math.pi / 2)


#        name, biggest city
ZONE = {"1": ("Lisbon", ("Lisbon", -9.15, 38.73)), "2": ("Porto", ("Porto", -8.61, 41.15)), "3": ("The center, with Coimbra", ("Coimbra", -8.42, 40.21)), "4": ("Leiria and the Tagus valley", ("Leiria", -8.81, 39.74)),
        "5": ("The north, with Braga", ("Braga", -8.42, 41.55)), "6": ("Around Lisbon and Évora", ("Setúbal", -8.89, 38.52)), "7": ("Along the Spanish border", ("Guarda", -7.27, 40.54)), "8": ("The south, with the Algarve", ("Faro", -7.93, 37.02)),
        "9": ("Madeira and the Azores", ("Funchal", *put(-16.93, 32.67)))}
# code without the first 2, its towns with lon and lat
TOWNS = """
    1 Lisbon -9.15 38.73, Cascais -9.42 38.70, Sintra -9.38 38.80, Loures -9.17 38.83, Almada -9.16 38.68, Seixal -9.10 38.64, Barreiro -9.07 38.66;
    2 Porto -8.61 41.15, Matosinhos -8.69 41.19, Maia -8.62 41.23, Valongo -8.50 41.19, Gondomar -8.53 41.14, Vila Nova de Gaia -8.61 41.13, Espinho -8.64 41.01;
    31 Mealhada -8.45 40.38; 32 Viseu -7.91 40.66; 33 Figueira da Foz -8.86 40.15; 34 Aveiro -8.65 40.65; 35 Arganil -8.05 40.22; 36 Pombal -8.63 39.92; 38 Seia -7.71 40.42; 39 Coimbra -8.42 40.21;
    41 Abrantes -8.20 39.47; 42 Ponte de Sor -8.01 39.25; 43 Santarém -8.69 39.23; 44 Leiria -8.81 39.74; 45 Portalegre -7.43 39.29; 49 Torres Novas -8.54 39.48;
    51 Valença -8.65 42.03; 52 Vila Nova de Famalicão -8.52 41.41; 53 Braga -8.42 41.55; 54 Peso da Régua -7.79 41.16; 55 Penafiel -8.28 41.21; 56 São João da Madeira -8.49 40.90; 58 Viana do Castelo -8.83 41.69;
    59 Vila Real -7.74 41.30; 61 Torres Vedras -9.26 39.09; 62 Caldas da Rainha -9.14 39.40; 63 Vila Franca de Xira -8.99 38.96; 65 Setúbal -8.89 38.52; 66 Évora -7.90 38.57; 68 Estremoz -7.59 38.84;
    69 Santiago do Cacém -8.69 38.02; 71 Guarda -7.27 40.54; 72 Castelo Branco -7.49 39.82; 73 Bragança -6.76 41.81; 74 Proença-a-Nova -7.92 39.75; 75 Covilhã -7.51 40.28; 76 Chaves -7.47 41.74;
    77 Idanha-a-Nova -7.24 39.92; 78 Mirandela -7.19 41.49; 79 Torre de Moncorvo -7.05 41.17; 81 Tavira -7.65 37.13; 82 Portimão -8.54 37.14; 83 Odemira -8.64 37.60; 84 Beja -7.86 38.01; 85 Moura -7.45 38.14;
    86 Castro Verde -8.09 37.70; 89 Faro -7.93 37.02;
    91 Funchal -16.93 32.67; 92 Horta -28.63 38.54; 95 Angra do Heroísmo -27.22 38.65; 96 Ponta Delgada -25.67 37.74;
"""
CITIES = [("Lisbon", -9.15, 38.73, 518), ("Porto", -8.61, 41.15, 253), ("Braga", -8.42, 41.55, 193), ("Coimbra", -8.42, 40.21, 141), ("Leiria", -8.81, 39.74, 129), ("Setúbal", -8.89, 38.52, 118), ("Funchal", -16.93, 32.67, 106), ("Viseu", -7.91, 40.66, 104), ("Faro", -7.93, 37.02, 70), ("Évora", -7.90, 38.57, 54), ("Ponta Delgada", -25.67, 37.74, 20)]
# the towns of the road map: name, lon, lat, thousand people (GeoNames)
MAP_TOWNS = """
    Lisbon -9.15 38.73 518; Porto -8.61 41.15 253; Braga -8.42 41.55 193; Coimbra -8.42 40.21 141; Leiria -8.81 39.74 129; Setúbal -8.89 38.52 118; Funchal -16.93 32.67 106;
    Viseu -7.91 40.66 104; Aveiro -8.65 40.65 81; Faro -7.93 37.02 70; Évora -7.90 38.57 54; Figueira da Foz -8.86 40.15 47; Guarda -7.27 40.54 40; Guimarães -8.30 41.44 41;
    Portimão -8.54 37.14 38; Viana do Castelo -8.83 41.69 36; Bragança -6.76 41.81 35; Beja -7.86 38.01 35; Castelo Branco -7.49 39.82 33; Lagos -8.67 37.10 33; Santarém -8.69 39.23 29;
    Caldas da Rainha -9.14 39.40 27; Torres Vedras -9.26 39.09 24; Portalegre -7.43 39.29 22; Tomar -8.41 39.60 19; Ponta Delgada -25.67 37.74 20; Covilhã -7.51 40.28 18; Chaves -7.47 41.74 18;
    Pombal -8.63 39.92 17; Vila Real -7.74 41.30 17; Tavira -7.65 37.13 15; Abrantes -8.20 39.47 14; Sines -8.87 37.96 13; Mirandela -7.19 41.49 13; Angra do Heroísmo -27.22 38.65 12;
    Horta -28.63 38.54 7; Elvas -7.16 38.88 10; Estremoz -7.59 38.84 9; Lamego -7.81 41.10 11; Peniche -9.38 39.36 16; Alcácer do Sal -8.51 38.37 9; Odemira -8.64 37.60 6; Moura -7.45 38.14 9;
    Castro Verde -8.09 37.70 5; Seia -7.71 40.42 7; Arganil -8.05 40.22 12; Ponte de Sor -8.01 39.25 11; Santiago do Cacém -8.69 38.02 8; Sagres -8.94 37.01 2; Serpa -7.60 37.95 7;
    Mértola -7.66 37.64 7; Miranda do Douro -6.27 41.50 7; Torre de Moncorvo -7.05 41.17 9; Vila Real de Santo António -7.42 37.20 12; Idanha-a-Nova -7.24 39.92 2; Sesimbra -9.10 38.44 41;
    Ericeira -9.42 38.96 8; Póvoa de Varzim -8.76 41.38 29; Proença-a-Nova -7.92 39.75 5; São João da Madeira -8.49 40.90 22; Valença -8.65 42.03 3
"""

if __name__ == "__main__":
    SRC, LEARN, TXT = sys.argv[1:4]; map_towns(TXT, "PT", [(n, *put(x, y), w) for n, x, y, w in towns_of(MAP_TOWNS)]); T = [(c.split()[0], *t.rsplit(" ", 2)) for c in TOWNS.replace("\n", " ").split(";") if c.strip() for t in [x.strip() for x in c.strip().split(" ", 1)[1].split(",")]]
    codes = {}; [codes.setdefault(k[0], {}).setdefault(k) for k, *_ in T]
    land = unary_union([make_valid(q.shape(f["geometry"])).buffer(.001) for f in q.rd(f"{SRC}/ne_10m_admin_1_states_provinces.geojson")["features"] if f["properties"]["adm0_a3"] == "PRT"])
    main, sea = land.intersection(box(-12, 36, -5, 43)), land.intersection(box(-35, 30, -12, 42)); main = max(q._polys(main.simplify(.008).buffer(0)), key=lambda p: p.area)
    Z, hit = zones([(k[0], float(x), float(y)) for k, _, x, y in T if k[0] != "9"], main, step=4, near=2, smooth=2, crumb=.02); print({d: round(float(h), 2) for d, h in hit.items()})
    Z["9"] = transform(lambda x, y: put(x, y), q.MultiPolygon([p for p in q._polys(sea.simplify(.004).buffer(0)) if p.area > .0012]))
    zone = [dict(key="2" + z, n=n, a="2" + z, g="2" + z, geom=Z[z], city=city) for z, (n, city) in ZONE.items()]
    view = box(-12, 28, 12, 50); nb = unary_union([make_valid(q.shape(f["geometry"])).intersection(view) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] not in ("PRT",)]).simplify(.015)
    D = q.write(KEY, LEARN, P, {"2": zone}, base=dict(land=nb, names=[("Spain", -5.2, 39.9), ("Azores", *put(-28.3, 40.35)), ("Madeira", *put(-16.95, 33.5))], cities=[(n, *put(x, y), w) for n, x, y, w in CITIES]), minarea=.5)
    D["codes"] = {"2" + z: " ".join("2" + k for k in c) for z, c in sorted(codes.items())}; q.write_js(f"{LEARN}/data/{KEY}.js", "window.LEARN_DATA", D)  # all real codes, for the questions
    print(D["fit"], {k: v["b"] for k, v in D["layers"]["2"]["items"].items()}, {z: len(c) for z, c in codes.items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
