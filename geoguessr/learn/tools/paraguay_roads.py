"""National roads of Paraguay: data of learnable-road-numbers-paraguay.html (paraguay-roads)

    python -X utf8 paraguay_roads.py SRC LEARN       needs shapely

SRC: adm1.geojson, ne_10m_admin_0_countries.geojson and ne_10m_roads.geojson from Natural Earth (public domain)
Start, end and length of all 22 roads: "Red vial de Paraguay" in the Spanish Wikipedia, the list of the ministry (MOPC) of July 2019. The towns on them with their km: "Route 1 (Paraguay)" to "Route 22 (Paraguay)" in the English Wikipedia (January 1, 2027).
The courses: towns from https://www.wikidata.org (CC0), in between the net of Natural Earth, where it has the road, else straight from town to town. So they are not exact. The length is printed beside the one in the list.
Not asked: PY12, PY14, PY16, PY20 and PY21, long parts of them are dirt roads or not built yet."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from road_routes import Net, km
from shapely import make_valid
from shapely.geometry import LineString, box
from shapely.ops import unary_union

KEY = "paraguay-roads"; P = q.Proj(-62.7, -19.2, 65)
AT = {k: tuple(map(float, v.split(","))) for k, v in (x.split("|") for x in """Asunción|-57.63,-25.29;San Lorenzo|-57.51,-25.34;Itá|-57.36,-25.5;Paraguarí|-57.15,-25.62;Carapeguá|-57.24,-25.77;Quiindy|-57.24,-25.97;Caapucú|-57.18,-26.24;Villa Florida|-57.13,-26.4;San Juan Bautista|-57.15,-26.66;San Ignacio|-57.03,-26.89;Santa Rosa|-56.85,-26.87;San Patricio|-56.83,-26.98;General Delgado|-56.53,-27.09;Coronel Bogado|-56.25,-27.16;Carmen del Paraná|-56.15,-27.22;Encarnación|-55.87,-27.33
Ypacaraí|-57.28,-25.4;Caacupé|-57.14,-25.39;Eusebio Ayala|-56.96,-25.38;Itacurubí de la Cordillera|-56.85,-25.45;San José de los Arroyos|-56.73,-25.53;Coronel Oviedo|-56.44,-25.45;Caaguazú|-56.02,-25.46;Juan Manuel Frutos|-55.83,-25.38;José Domingo Ocampos|-55.44,-25.4;Juan León Mallorquín|-55.26,-25.41;Yguazú|-55.0,-25.46;Minga Guazú|-54.79,-25.49;Ciudad del Este|-54.62,-25.51
Mariano Roque Alonso|-57.53,-25.21;Limpio|-57.49,-25.17;Emboscada|-57.35,-25.13;Arroyos y Esteros|-57.1,-25.06;San Estanislao|-56.44,-24.66;Yasy Cañy|-55.88,-24.52;Curuguaty|-55.69,-24.47;Katueté|-54.76,-24.25;La Paloma|-54.6,-24.13;Salto del Guairá|-54.31,-24.06
Pilar|-58.3,-26.86;Paso de Patria|-58.58,-27.23
Pedro Juan Caballero|-55.73,-22.55;Yby Yaú|-56.54,-22.95;Horqueta|-57.05,-23.34;Concepción|-57.43,-23.4;Pozo Colorado|-58.79,-23.49
Trinidad|-55.7,-27.13;Hohenau|-55.65,-27.08;Bella Vista|-55.58,-27.05;Capitán Meza|-55.5,-26.9;María Auxiliadora|-55.26,-26.53;Santa Rita|-55.09,-25.79;Naranjal|-55.19,-25.97;Mayor Otaño|-54.7,-26.44;Hernandarias|-54.64,-25.4;Pindoty Porá|-55.04,-23.98
San Pedro del Paraná|-56.2,-26.83;Yuty|-56.25,-26.61;Caazapá|-56.37,-26.19;Villarrica|-56.44,-25.75;Guayaibí|-56.41,-24.53;Santa Rosa del Aguaray|-56.49,-23.85;Bella Vista Norte|-56.52,-22.13
Puerto Falcón|-57.72,-25.26;Villa Hayes|-57.52,-25.09;Loma Plata|-59.84,-22.38;Filadelfia|-60.03,-22.34;Mariscal Estigarribia|-60.61,-22.03;Fortín Sargento Rodríguez|-62.27,-21.06
San Juan Nepomuceno|-55.94,-26.11;Paso Yobái|-55.99,-25.71;Capitán Bado|-55.53,-23.27;Nueva Germania|-56.7,-23.91;San Pedro de Ycuamandiyú|-57.08,-24.09;Antequera|-57.2,-24.08
Vaquería|-55.83,-25.02;Villa Ygatimí|-55.5,-24.08;Ypejhú|-55.46,-23.91
Carmelo Peralta|-57.91,-21.67;Pozo Hondo|-62.5,-22.35
Borja|-56.5,-25.95;Nueva Italia|-57.48,-25.62;Villeta|-57.57,-25.51;Alberdi|-58.14,-26.19
Villa del Rosario|-57.15,-24.44;Loreto|-57.33,-23.27;Vallemí|-57.94,-22.16""".replace("\n", ";").split(";"))}
# number | group | km in the list | towns in order, the ones that are asked for with a *
ROAD = """PY01|a|382|Asunción, San Lorenzo, Itá, Paraguarí*, Carapeguá, Quiindy, Caapucú, Villa Florida, San Juan Bautista*, San Ignacio*, Santa Rosa, San Patricio, General Delgado, Coronel Bogado*, Carmen del Paraná, Encarnación
PY02|a|343|Asunción, San Lorenzo, Ypacaraí, Caacupé*, Eusebio Ayala, Itacurubí de la Cordillera, San José de los Arroyos, Coronel Oviedo*, Caaguazú*, Juan Manuel Frutos, José Domingo Ocampos, Juan León Mallorquín, Yguazú, Minga Guazú, Ciudad del Este
PY03|a|413|Asunción, Mariano Roque Alonso, Limpio, Emboscada*, Arroyos y Esteros*, San Estanislao*, Yasy Cañy, Curuguaty*, Katueté*, La Paloma, Salto del Guairá
PY04|s|193|San Ignacio, Pilar*, Paso de Patria
PY05|n|577|Pozo Colorado, Concepción*, Horqueta*, Yby Yaú*, Pedro Juan Caballero
PY06|s|248|Encarnación, Trinidad, Hohenau*, Bella Vista, María Auxiliadora*, Naranjal, Santa Rita*, Minga Guazú
PY07|s|417|Capitán Meza, Mayor Otaño*, Ciudad del Este*, Hernandarias*, Katueté, Pindoty Porá
PY08|m|588|Coronel Bogado, San Pedro del Paraná, Yuty, Caazapá*, Villarrica*, Coronel Oviedo*, San Estanislao*, Santa Rosa del Aguaray*, Yby Yaú*, Bella Vista Norte
PY09|a|780|Puerto Falcón, Villa Hayes*, Pozo Colorado*, Filadelfia*, Mariscal Estigarribia*, Fortín Sargento Rodríguez
PY10|m|242|Naranjal, Paso Yobái*, Villarrica*, Paraguarí
PY11|n|227|Antequera, San Pedro de Ycuamandiyú*, Nueva Germania, Santa Rosa del Aguaray*, Capitán Bado
PY13|m|246|Paso Yobái, Caaguazú*, Vaquería, Curuguaty*, Villa Ygatimí, Ypejhú
PY15|n|531|Carmelo Peralta, Loma Plata*, Mariscal Estigarribia*, Pozo Hondo
PY17|n|380|Salto del Guairá, Pindoty Porá, Ypejhú, Capitán Bado*, Pedro Juan Caballero
PY18|m|358|Mayor Otaño, San Juan Nepomuceno*, Borja, Carapeguá*, Nueva Italia, Villeta
PY19|s|202|Villeta, Alberdi*, Pilar
PY22|n|424|San Estanislao, Villa del Rosario, San Pedro de Ycuamandiyú*, Concepción*, Loreto, Vallemí"""

CITIES = [("Asunción", -57.63, -25.29, 2200), ("Ciudad del Este", -54.62, -25.51, 300), ("Encarnación", -55.87, -27.33, 130), ("Pedro Juan Caballero", -55.73, -22.55, 120), ("Coronel Oviedo", -56.44, -25.45, 117), ("Caaguazú", -56.02, -25.46, 120), ("Concepción", -57.43, -23.4, 80), ("Villarrica", -56.44, -25.75, 60), ("San Estanislao", -56.44, -24.66, 53), ("Salto del Guairá", -54.31, -24.06, 40), ("Pilar", -58.3, -26.86, 32), ("San Juan Bautista", -57.15, -26.66, 19), ("Filadelfia", -60.03, -22.34, 20), ("Pozo Colorado", -58.79, -23.49, 5), ("Mariscal Estigarribia", -60.61, -22.03, 10)]


def course(G, towns):
    """from town to town: along the net if the town is at a road of it and the way is no big detour, else straight"""
    o = [AT[towns[0]]]; free = []
    for a, b in zip(towns, towns[1:]):
        d = km(AT[a], AT[b])
        try: line, k, off = G.way([AT[a], AT[b]]); good = off < 5 and k < 1.5 * d + 6
        except Exception: good = False  # no way there, or both at the same point of the net
        if good: o += list(line.coords)
        else: free.append(f"{a}–{b} {d:.0f}"); o += [AT[a], AT[b]]
    return [p for i, p in enumerate(o) if not i or p != o[i - 1]], free


if __name__ == "__main__":
    SRC, LEARN = sys.argv[1:3]; G = Net(f"{SRC}/ne_10m_roads.geojson", (-63, -28, -54, -19)); way = {}; via = {}; rows = []
    for l in ROAD.split("\n"):
        k, g, n, t = l.split("|"); t = t.split(", "); c = [x.rstrip("*") for x in t]; way[k], free = course(G, c); via[k] = [x[:-1] for x in t if x[-1] == "*"]; rows.append((k, g, c)); print(k, round(sum(km(a, b) for a, b in zip(way[k], way[k][1:]))), "km, in the list", n, "straight:", free)
    land = unary_union([make_valid(q.shape(f["geometry"])).buffer(.001) for f in q.rd(f"{SRC}/adm1.geojson")["features"] if f["properties"]["adm0_a3"] == "PRY"]).buffer(-.001)
    roads = [dict(key=k, n=k, a=k, g=g, geom=LineString(way[k]).simplify(.004), from_=c[0], to=c[-1]) for k, g, c in rows]
    view = box(-85, -40, -40, -5); nb = [make_valid(q.shape(f["geometry"])).intersection(view) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] in ("BOL", "ARG", "BRA", "CHL", "URY", "PER")]
    f = land.bounds; fit = [*P(f[0], f[3]), *P(f[2], f[1])]
    D = q.write(KEY, LEARN, P, {"1": roads}, base=dict(land=unary_union([*nb, land]).simplify(.008), names=[("Bolivia", -61.6, -19.7), ("Brazil", -55.4, -21.5), ("Argentina", -60.3, -24.9)], cities=CITIES), fit=fit, minarea=1)
    edge = unary_union(nb).buffer(.02).intersection(land.boundary); D["base"]["lines"] = q.line_path(q.project(edge, P).simplify(.4)); have = {c[0] for c in CITIES}
    for k, v in via.items():
        D["layers"]["1"]["items"][k]["via"] = v
        for t in v:
            if t not in have: have.add(t); D["base"]["cities"].append([t, *(round(float(a), 1) for a in P(*AT[t])), 4])
    q.write_js(f"{LEARN}/data/{KEY}.js", "window.LEARN_DATA", D); print(D["fit"], os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
