"""E roads of Ecuador: data of learnable-road-numbers-ecuador.html (ecuador-roads): the ten main roads and the first digit of the side roads

    python -X utf8 ecuador_roads.py SRC LEARN       needs shapely

SRC: adm1.geojson, ne_10m_admin_0_countries.geojson and ne_10m_roads.geojson from Natural Earth (public domain)
The rule and the towns on each road: "Carreteras de Ecuador" in the Spanish and "Highways in Ecuador" in the English Wikipedia (January 1, 2027): main roads from north to south are odd and count from west to east, from west to east they are even and count from north to south.
The side roads (vías colectoras) start with the digit of the main road at their southern side: no source says so, bands() shows that it holds for 29 of 30: only E489 to the coast at Posorja is on the other side of E40.
The courses: towns from https://www.wikidata.org (CC0), in between the net of Natural Earth, where it has the road, else straight from town to town. So they are not exact, above all along the coast."""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from road_routes import Net, km
from shapely import make_valid
from shapely.geometry import LineString, MultiLineString, Polygon, box
from shapely.ops import polygonize, unary_union

KEY = "ecuador-roads"; P = q.Proj(-81.2, 1.6, 130)
AT = {k: tuple(map(float, v.split(","))) for k, v in (x.split("|") for x in """Mataje|-78.71,1.36;San Lorenzo|-78.84,1.28;Borbón|-78.99,1.09;Esmeraldas|-79.65,0.96;Atacames|-79.85,0.87;Tonchigüe|-79.95,0.83;Chamanga|-79.96,0.27;Cojimíes|-80.03,0.37;Pedernales|-80.05,0.07;Jama|-80.26,-0.2;Canoa|-80.45,-0.46;San Vicente|-80.41,-0.59;Bahía de Caráquez|-80.42,-0.61;Charapotó|-80.49,-0.83;Crucita|-80.54,-0.87;Jaramijó|-80.64,-0.95;Manta|-80.72,-0.95;El Aromo|-80.83,-1.07;Puerto Cayo|-80.74,-1.35;Puerto López|-80.81,-1.56;Olón|-80.76,-1.8;Montañita|-80.75,-1.83;Valdivia|-80.72,-1.94;Santa Elena|-80.86,-2.23;Salinas|-80.97,-2.21
Quinindé|-79.47,0.33;La Concordia|-79.4,0.01;La Independencia|-79.41,0.06;Santo Domingo|-79.17,-0.25;Alóag|-78.59,-0.47;Sangolquí|-78.45,-0.33;Pifo|-78.34,-0.23;Papallacta|-78.13,-0.37;Baeza|-77.89,-0.46;Cotundo|-77.8,-0.84;Loreto|-77.31,-0.69;Coca|-76.98,-0.46
San Miguel de los Bancos|-78.9,0.02;Buena Fe|-79.49,-0.89;Quevedo|-79.45,-1.03;Ventanas|-79.47,-1.45;Babahoyo|-79.52,-1.82;Jujan|-79.55,-1.9;Milagro|-79.59,-2.13;Naranjal|-79.62,-2.67;Machala|-79.96,-3.26;Santa Rosa|-79.96,-3.45;Arenillas|-80.06,-3.55;Alamor|-80.02,-4.02;Zapotillo|-80.24,-4.38
Montecristi|-80.67,-1.05;Portoviejo|-80.45,-1.05;Pichincha|-79.82,-1.05;El Empalme|-79.64,-1.04;La Maná|-79.23,-0.94;Pujilí|-78.69,-0.95;Latacunga|-78.62,-0.93;Ambato|-78.63,-1.24;Pelileo|-78.54,-1.33;Baños|-78.42,-1.4;Puyo|-78.0,-1.49
Rumichaca|-77.66,0.82;Tulcán|-77.72,0.81;San Gabriel|-77.83,0.59;Ibarra|-78.13,0.36;Otavalo|-78.27,0.23;Cayambe|-78.16,0.04;Quito|-78.51,-0.22;Tabacundo|-78.22,0.05;Guayllabamba|-78.34,-0.06;Machachi|-78.57,-0.51;Riobamba|-78.65,-1.67;Cajabamba|-78.77,-1.7;Guamote|-78.71,-1.93;Alausí|-78.85,-2.2;Chunchi|-78.92,-2.29;Cañar|-78.94,-2.56;Azogues|-78.83,-2.73;Cuenca|-79.0,-2.9;Cumbe|-79.01,-3.09;Oña|-79.15,-3.47;Saraguro|-79.24,-3.62;Loja|-79.2,-3.99;Catamayo|-79.35,-3.98;Macará|-79.95,-4.38
Progreso|-80.36,-2.41;Guayaquil|-79.89,-2.19;Durán|-79.83,-2.17;El Triunfo|-79.4,-2.33;La Troncal|-79.34,-2.43;Zhud|-79.0,-2.46;Biblián|-78.89,-2.71;Paute|-78.76,-2.78;Méndez|-78.32,-2.72;Santiago|-78.01,-3.05;Puerto Morona|-77.72,-2.93
General Farfán|-76.88,0.25;Nueva Loja|-76.89,0.08;Lumbaquí|-77.33,0.05;El Chaco|-77.81,-0.34;Archidona|-77.81,-0.91;Tena|-77.82,-0.99;Macas|-78.12,-2.3;Sucúa|-78.17,-2.46;Limón|-78.43,-2.97;Gualaquiza|-78.58,-3.4;Yantzaza|-78.76,-3.83;Zamora|-78.96,-4.07;Joya de los Sachas|-76.85,-0.3;Huaquillas|-80.23,-3.48;Balsas|-79.83,-3.76
Lita|-78.45,0.87;Salinas de Ibarra|-78.13,0.49;Julio Andrade|-77.72,0.66;La Bonita|-77.54,0.47;Tarapoa|-76.34,-0.12;Puerto El Carmen|-75.86,0.12;Maldonado|-78.11,0.91;Tufiño|-77.86,0.8
Calacalí|-78.51,0.0;Nanegalito|-78.68,0.06;Pedro Vicente Maldonado|-79.05,0.09;Puerto Quito|-79.25,0.13;El Carmen|-79.46,-0.27;Flavio Alfaro|-79.91,-0.4;Chone|-80.1,-0.69;Tosagua|-80.23,-0.79;Rocafuerte|-80.45,-0.92;Calceta|-80.17,-0.84;Junín|-80.21,-0.93;San Antonio|-80.17,-0.7;Santa Ana|-80.37,-1.21;Poza Honda|-80.2,-1.12;Jipijapa|-80.58,-1.35;Pedro Carbo|-80.23,-1.82;Nobol|-80.01,-1.92;Daule|-79.98,-1.87;Palestina|-79.98,-1.63;Balzar|-79.9,-1.36;San Juan|-79.56,-1.62;Salitre|-79.82,-1.83;Samborondón|-79.73,-1.96;Yaguachi|-79.69,-2.12;Naranjito|-79.47,-2.17;Bucay|-79.14,-2.2;Pallatanga|-78.97,-2.0;Playas|-80.39,-2.63;Posorja|-80.25,-2.7;Penipe|-78.53,-1.57;Guaranda|-79.0,-1.61;Echeandía|-79.28,-1.43;Huigra|-78.98,-2.29;Cebadas|-78.64,-1.91
Puerto Inca|-79.54,-2.53;Molleturo|-79.4,-2.77;Pasaje|-79.8,-3.33;Santa Isabel|-79.32,-3.27;Girón|-79.15,-3.16;Celica|-79.95,-4.1;El Empalme de Celica|-79.83,-4.15;Gonzanamá|-79.44,-4.23;Cariamanga|-79.56,-4.32;Sozoranga|-79.79,-4.33;Vilcabamba|-79.22,-4.26;Palanda|-79.13,-4.65;Zumba|-79.13,-4.86;La Balsa|-79.13,-4.98""".replace("\n", ";").split(";"))}
# number | group | towns in order, the ones that are asked for with a *
MAIN = """E10|e|San Lorenzo, Lita*, Salinas de Ibarra, San Gabriel*, Julio Andrade, La Bonita, Lumbaquí, Nueva Loja*, Tarapoa, Puerto El Carmen
E15|o|Mataje, San Lorenzo, Borbón, Esmeraldas*, Atacames, Tonchigüe, Chamanga, Pedernales*, Jama, Canoa, San Vicente, Bahía de Caráquez*, Charapotó, Crucita, Jaramijó, Manta*, El Aromo, Puerto Cayo, Puerto López, Olón, Montañita*, Valdivia, Santa Elena, Salinas
E20|e|Esmeraldas, Quinindé, La Concordia, Santo Domingo*, Alóag, Sangolquí*, Pifo, Papallacta, Baeza*, Cotundo, Loreto, Coca
E25|o|San Miguel de los Bancos, Santo Domingo*, Buena Fe, Quevedo*, Ventanas, Babahoyo*, Jujan, Milagro*, Naranjal, Machala*, Santa Rosa, Arenillas, Alamor, Zapotillo
E30|e|Manta, Montecristi, Portoviejo*, Pichincha, El Empalme, Quevedo*, La Maná, Pujilí, Latacunga*, Ambato*, Pelileo, Baños*, Puyo
E35|o|Rumichaca, Tulcán, San Gabriel, Ibarra*, Otavalo, Cayambe, Pifo, Sangolquí, Machachi, Latacunga, Ambato*, Riobamba*, Guamote, Alausí, Chunchi, Cañar, Azogues, Cuenca*, Cumbe, Oña, Saraguro, Loja*, Catamayo, Macará
E40|e|Salinas, Santa Elena, Progreso, Guayaquil*, Durán, El Triunfo, La Troncal*, Zhud, Cañar, Azogues*, Paute, Méndez*, Santiago, Puerto Morona
E45|o|General Farfán, Nueva Loja*, Lumbaquí, El Chaco, Baeza, Archidona, Tena*, Puyo*, Macas*, Sucúa, Méndez, Limón, Gualaquiza, Yantzaza, Zamora
E45A|o|Nueva Loja, Joya de los Sachas*, Coca
E50|e|Huaquillas, Arenillas, Balsas*, Catamayo, Loja*, Zamora"""
SIDE = """182|Maldonado, Tufiño, Tulcán
28|Quito, Calacalí, Nanegalito, San Miguel de los Bancos, Pedro Vicente Maldonado, Puerto Quito, La Independencia
28B|Quito, Guayllabamba, Tabacundo, Cayambe
38|Santo Domingo, El Carmen, Flavio Alfaro, Chone, Tosagua, Rocafuerte
382|El Carmen, Pedernales
383|Bahía de Caráquez, Tosagua, San Antonio
383A|San Vicente, San Antonio
384|Chone, Calceta, Junín, Portoviejo
46|Guamote, Cebadas, Macas
462|Portoviejo, Santa Ana, Poza Honda
47|El Triunfo, Huigra, Alausí
48|Guayaquil, Nobol, Daule, Palestina, Balzar, El Empalme
482|Montecristi, Jipijapa, Pedro Carbo, Nobol
483|Jipijapa, Puerto Cayo
484|Palestina, San Juan
485|Daule, Salitre, Babahoyo
486|Salitre, Samborondón, Guayaquil
487|El Triunfo, Bucay, Pallatanga, Cajabamba
488|Milagro, Naranjito, Bucay
489|Progreso, Playas, Posorja
490|Riobamba, Penipe, Baños
491|Babahoyo, Guaranda, Ambato
492|Guaranda, Riobamba
494|Ventanas, Echeandía, Guaranda
58|Puerto Inca, La Troncal
582|Puerto Inca, Molleturo, Cuenca
59|Machala, Pasaje, Santa Isabel, Girón, Cumbe
68|Alamor, Celica, El Empalme de Celica
69|Catamayo, Gonzanamá, Cariamanga, Sozoranga, Macará
682|Loja, Vilcabamba, Palanda, Zumba, La Balsa"""
# digit: name, biggest town inside
BAND = {"1": ("North of E10", "Tulcán"), "2": ("Between E10 and E20", "Quito"), "3": ("Between E20 and E30", "Chone"), "4": ("Between E30 and E40", "Guaranda"), "5": ("Between E40 and E50", "Cuenca"), "6": ("South of E50", "Vilcabamba")}
CITIES = [("Quito", -78.51, -0.22, 1763), ("Guayaquil", -79.89, -2.19, 2650), ("Cuenca", -79.0, -2.9, 362), ("Santo Domingo", -79.17, -0.25, 335), ("Machala", -79.96, -3.26, 307), ("Manta", -80.72, -0.95, 259), ("Portoviejo", -80.45, -1.05, 244), ("Loja", -79.2, -3.99, 203), ("Ambato", -78.63, -1.24, 177), ("Quevedo", -79.45, -1.03, 178), ("Riobamba", -78.65, -1.67, 177),
          ("Ibarra", -78.13, 0.36, 158), ("Esmeraldas", -79.65, 0.96, 155), ("Babahoyo", -79.52, -1.82, 98), ("Latacunga", -78.62, -0.93, 77), ("Nueva Loja", -76.89, 0.08, 56), ("Tulcán", -77.72, 0.81, 57), ("Coca", -76.98, -0.46, 51), ("Salinas", -80.97, -2.21, 35), ("Puyo", -78.0, -1.49, 33), ("Tena", -77.82, -0.99, 30), ("Macas", -78.12, -2.3, 22), ("Zamora", -78.96, -4.07, 18)]


def course(G, towns):
    """from town to town: along the net if the town is at a road of it and the way is no big detour, else straight"""
    o = [AT[towns[0]]]; free = []
    for a, b in zip(towns, towns[1:]):
        A, B = AT[a], AT[b]; d = km(A, B)
        try: line, k, off = G.way([A, B]); good = off < 5 and k < 1.75 * d + 6
        except Exception: good = False
        if good: o += list(line.coords)
        else: free.append(f"{a}–{b} {d:.0f}"); o += [A]
        o += [B] if not good else []
    return [p for i, p in enumerate(o) if not i or p != o[i - 1]], free


def bands(land, way):
    """the land cut by the five roads from west to east. A road that ends inside the country goes on straight to the border"""
    ends = {"E10": ((-79.3, 1.33), (-75.1, .3)), "E20": ((-79.75, 1.3), (-75.1, -.6)), "E30": ((-81.2, -.9), (-75.1, -2.2)), "E40": ((-81.4, -2.15), (-76.9, -3.3)), "E50": ((-80.6, -3.3), (-78.0, -4.2))}
    cut = {k: LineString([a, *way[k], b]) for k, (a, b) in ends.items()}; north = [make_valid(Polygon([(-82, 3), (-82, c[0][1]), *c, (-74, c[-1][1]), (-74, 3)])) for c in (list(l.coords) for l in cut.values())]
    Z = {k: [] for k in BAND}
    for p in polygonize(unary_union([land.boundary, *cut.values()])):
        r = p.representative_point()
        if land.buffer(.001).contains(r): Z[str(1 + sum(not n.contains(r) for n in north))].append(p)  # how many of the five roads are north of it
    return {k: unary_union([p.buffer(.0005) for p in v]).buffer(-.0005) for k, v in Z.items()}


if __name__ == "__main__":
    SRC, LEARN = sys.argv[1:3]; G = Net(f"{SRC}/ne_10m_roads.geojson", (-81.5, -5.2, -75, 2)); way = {}; via = {}; rows = []
    for l in MAIN.split("\n"):
        k, g, t = l.split("|"); t = t.split(", "); c = [x.rstrip("*") for x in t]; way[k], free = course(G, c); via[k] = [x[:-1] for x in t if x[-1] == "*"]; rows.append((k, g, c)); print(k, round(sum(km(a, b) for a, b in zip(way[k], way[k][1:]))), "km, straight:", free)
    side = {}
    for l in SIDE.split("\n"): k, t = l.split("|"); side[k], free = course(G, t.split(", ")); print(k, round(sum(km(a, b) for a, b in zip(side[k], side[k][1:]))), "km, straight:", free)
    land = unary_union([make_valid(q.shape(f["geometry"])).buffer(.001) for f in q.rd(f"{SRC}/adm1.geojson")["features"] if f["properties"]["adm0_a3"] == "ECU"]).buffer(-.001); land = q.MultiPolygon([p for p in q._polys(land) if p.centroid.x > -82 and p.area > .0008]); Z = bands(land, way)
    out = []  # shown, but not asked
    for k, l in side.items():
        r = LineString(l); own = r.intersection(Z[k[0]].buffer(.03)).length / r.length; print(k, f"{own:.0%} in its band"); out += [k] * (own < .8)
    roads = [dict(key=k, n=f"E{k[1:]}", a=k, g=g, geom=LineString(way[k]).simplify(.002), from_=c[0], to=c[-1]) for k, g, c in rows]
    zone = [dict(key=k, n=n, g=k, geom=Z[k].simplify(.004), city=(t, *AT[t])) for k, (n, t) in BAND.items()]
    view = box(-86, -9, -70, 6); nb = [make_valid(q.shape(f["geometry"])).intersection(view) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] in ("COL", "PER", "BRA")]
    f = land.bounds; fit = [*P(f[0], f[3]), *P(f[2], f[1])]
    D = q.write(KEY, LEARN, P, {"m": roads, "s": zone}, base=dict(land=unary_union([*nb, land]).simplify(.004), names=[("Colombia", -76.6, .75), ("Peru", -77.2, -4.2), ("Pacific Ocean", -80.95, .5)], cities=CITIES), fit=fit, minarea=1, thumb="s")
    edge = unary_union(nb).buffer(.02).intersection(land.boundary); D["base"]["lines"] = q.line_path(q.project(edge, P).simplify(.4))
    D["ways"] = {k: q.line_path(q.project(MultiLineString([l]), P).simplify(.35)) for k, l in side.items()}; D["roads"] = {b: " ".join(k for k in side if k[0] == b and k not in out and k.isdigit()) for b in BAND}
    have = {c[0] for c in CITIES}
    for k, v in via.items():
        D["layers"]["m"]["items"][k]["via"] = v
        for t in v:
            if t not in have: have.add(t); D["base"]["cities"].append([t, *(round(float(a), 1) for a in P(*AT[t])), 20])
    q.write_js(f"{LEARN}/data/{KEY}.js", "window.LEARN_DATA", D); print(D["fit"], {k: v["l"] for k, v in D["layers"]["s"]["items"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
