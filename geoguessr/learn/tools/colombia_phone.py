"""Landline zones of Colombia: data of learnable-phone-codes-colombia.html (colombia-phone)

    python -X utf8 colombia_phone.py SRC LEARN       needs shapely 2.1

SRC: adm1.geojson and ne_10m_admin_0_countries.geojson from Natural Earth (public domain)
The zones: circular 127 of 2020 of the regulator CRC (https://normograma.mintic.gov.co/mintic/docs/pdf/circular_crc_0127_2020.pdf), "Telephone numbers in Colombia" in the English Wikipedia, the same towns as in the list of libphonenumber (Google: resources/geocoding/en/57.txt). Every department is in one zone.
Checked with the 37 landline numbers of Colombian places in Wikidata (P1329): 36 are in the zone of their digit, the other one is a company with its office in Bogotá. The same for all area codes (P473)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
import shapely
from shapely import make_valid
from shapely.geometry import Point, box
from shapely.ops import unary_union

KEY = "colombia-phone"; P = q.Proj(-79.2, 12.6, 50)
#       name | biggest city | departments as in Natural Earth
ZONE = """1|Bogotá and around it|Bogotá,-74.08,4.65|Bogota,Cundinamarca
2|The southwest|Cali,-76.53,3.43|Valle del Cauca,Cauca,Nariño
4|The northwest|Medellín,-75.57,6.25|Antioquia,Chocó,Córdoba
5|The Caribbean coast|Barranquilla,-74.8,10.97|Atlántico,Bolívar,Cesar,La Guajira,Magdalena,Sucre
6|The coffee region|Pereira,-75.7,4.81|Caldas,Risaralda,Quindío
7|The northeast|Bucaramanga,-73.12,7.12|Santander,Norte de Santander,Arauca
8|The east and the south|Ibagué,-75.23,4.44|Boyacá,Tolima,Huila,Meta,Caquetá,Casanare,Vichada,Guainía,Vaupés,Guaviare,Amazonas,Putumayo"""
CITIES = [("Bogotá", -74.08, 4.65, 7900), ("Medellín", -75.57, 6.25, 2530), ("Cali", -76.53, 3.43, 2230), ("Barranquilla", -74.8, 10.97, 1270), ("Cartagena", -75.5, 10.4, 1030), ("Cúcuta", -72.5, 7.89, 780), ("Bucaramanga", -73.12, 7.12, 580), ("Ibagué", -75.23, 4.44, 530), ("Villavicencio", -73.63, 4.14, 530), ("Santa Marta", -74.2, 11.24, 500), ("Valledupar", -73.25, 10.46, 490), ("Montería", -75.88, 8.75, 490), ("Pereira", -75.7, 4.81, 470), ("Manizales", -75.52, 5.07, 430), ("Pasto", -77.28, 1.21, 390), ("Neiva", -75.28, 2.94, 360), ("Armenia", -75.68, 4.53, 300), ("Popayán", -76.61, 2.44, 320), ("Sincelejo", -75.4, 9.3, 280), ("Tunja", -73.36, 5.53, 180), ("Riohacha", -72.91, 11.54, 190), ("Quibdó", -76.66, 5.69, 130), ("Yopal", -72.4, 5.34, 170), ("Arauca", -70.76, 7.08, 96), ("Florencia", -75.61, 1.61, 170), ("Leticia", -69.94, -4.2, 49)]

if __name__ == "__main__":
    SRC, LEARN = sys.argv[1:3]; A = {}
    for f in q.rd(f"{SRC}/adm1.geojson")["features"]:
        p = f["properties"]
        if p["adm0_a3"] == "COL": A[p["name"] or "?"] = make_valid(q.shape(f["geometry"]))
    Z = {}; city = {}; name = {}
    for l in ZONE.split("\n"):
        k, n, c, d = l.split("|"); Z[k] = unary_union([A.pop(x).buffer(.001) for x in d.split(",")]).buffer(-.001); c = c.split(","); city[k] = (c[0], float(c[1]), float(c[2])); name[k] = n
    print("not used:", {k: (round(v.area, 4), v.representative_point().wkt) for k, v in A.items()})
    Z = dict(zip(Z, shapely.coverage_simplify(shapely.set_precision(list(Z.values()), .0001), .02))); Z = {k: q.MultiPolygon([p for p in q._polys(g) if p.area > .004]) for k, g in Z.items()}; own = unary_union(list(Z.values()))
    print({c[0]: [k for k in Z if Z[k].buffer(.03).contains(Point(c[1:3]))] for c in CITIES})
    view = box(-90, -14, -58, 20); nb = [make_valid(q.shape(f["geometry"])).intersection(view) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] != "COL"]
    D = q.write(KEY, LEARN, P, {"1": [dict(key=k, n=name[k], g=k, geom=Z[k], city=city[k]) for k in Z]}, base=dict(land=unary_union([g for g in nb if not g.is_empty]).difference(own.buffer(.015)).simplify(.01), names=[("Venezuela", -69.5, 8.6), ("Brazil", -68.3, -1.6), ("Peru", -73.6, -3.2), ("Ecuador", -78.2, -.6), ("Panama", -78.3, 8.6), ("Caribbean Sea", -76.9, 11.4), ("Pacific Ocean", -78.6, 4.8)], cities=CITIES), minarea=1)
    print(D["fit"], {k: v["l"] for k, v in D["layers"]["1"]["items"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
