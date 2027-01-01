"""Data and index of "Learnable Phone Codes Croatia" (croatia-phone): five zones of the first digit, then the 20 area codes, which follow the counties.

    MAPSHAPER=.../mapshaper python -X utf8 croatia_phone.py SRC CITIES LEARN TOWNS

SRC: ne_10m_admin_0_countries.geojson from Natural Earth (public domain). CITIES: places of Croatia, lines like cities500.txt of GeoNames (CC BY 4.0). TOWNS: the file to write for state_roads.py. Then state_roads.py and places_hand.py.
Codes: Wikipedia "Telephone numbers in Croatia", compared with the list of libphonenumber (Google: resources/geocoding/en/385.txt): the same 20 codes in both.
The counties of Natural Earth are wrong in places: Knin, Plitvice, Pag and Našice lie in the county next to theirs. So every point has the county of the nearest of 1215 places (GeoNames has the county of each). SEED: places by hand where there are only few."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from digit_zones import zones
from natural_earth_towns import map_towns, towns_of
from shapely import make_valid
from shapely.geometry import box
from shapely.ops import unary_union

KEY = "croatia-phone"; P = q.Proj(13.3, 46.65, 92)
#      county in GeoNames, name, biggest city
C = {"1": ("20 21", "Zagreb, city and county", ("Zagreb", 15.98, 45.81)), "20": ("03", "Dubrovnik-Neretva", ("Dubrovnik", 18.11, 42.64)), "21": ("15", "Split-Dalmatia", ("Split", 16.44, 43.51)), "22": ("13", "Šibenik-Knin", ("Šibenik", 15.89, 43.73)), "23": ("19", "Zadar", ("Zadar", 15.23, 44.12)),
     "31": ("10", "Osijek-Baranja", ("Osijek", 18.69, 45.55)), "32": ("18", "Vukovar-Srijem", ("Vinkovci", 18.80, 45.29)), "33": ("17", "Virovitica-Podravina", ("Virovitica", 17.39, 45.83)), "34": ("11", "Požega-Slavonia", ("Požega", 17.69, 45.34)), "35": ("02", "Brod-Posavina", ("Slavonski Brod", 18.02, 45.16)),
     "40": ("09", "Međimurje", ("Čakovec", 16.43, 46.38)), "42": ("16", "Varaždin", ("Varaždin", 16.34, 46.30)), "43": ("01", "Bjelovar-Bilogora", ("Bjelovar", 16.85, 45.90)), "44": ("14", "Sisak-Moslavina", ("Sisak", 16.38, 45.47)), "47": ("05", "Karlovac", ("Karlovac", 15.55, 45.49)), "48": ("06", "Koprivnica-Križevci", ("Koprivnica", 16.83, 46.16)), "49": ("07", "Krapina-Zagorje", ("Krapina", 15.87, 46.16)),
     "51": ("12", "Primorje-Gorski Kotar", ("Rijeka", 14.44, 45.33)), "52": ("04", "Istria", ("Pula", 13.85, 44.87)), "53": ("08", "Lika-Senj", ("Gospić", 15.37, 44.55))}
ZONE = {"1": ("Zagreb", "1"), "2": ("Dalmatia", "21"), "3": ("Slavonia", "31"), "4": ("Around Zagreb", "47"), "5": ("Rijeka, Istria and Lika", "51")}
SEED = "53 15.21 44.44, 53 15.66 44.36, 53 15.60 44.43, 53 15.28 44.47, 53 16.0 44.5, 53 15.98 44.62, 53 15.8 44.75, 53 14.97 44.85, 53 15.55 44.62, 23 16.13 44.37, 23 16.05 44.43, 23 15.36 44.32, 23 15.55 44.28, 23 15.85 44.3, 23 15.95 44.24, 22 15.33 43.80, 23 14.83 44.15, 23 14.63 44.33, 23 14.76 44.26, 51 14.25 44.64, 51 14.95 45.25, 47 15.15 45.15, 53 15.2 45.0, 53 14.9 44.72, 53 14.89 44.78, 53 14.92 44.66, 51 14.36 45.12, 51 14.34 45.05, 53 14.73 44.68, 53 14.76 44.65, 22 15.25 43.87, 23 15.13 44.5"
CITIES = [("Zagreb", 15.98, 45.81, 664), ("Split", 16.44, 43.51, 150), ("Rijeka", 14.44, 45.33, 108), ("Osijek", 18.69, 45.55, 76), ("Zadar", 15.23, 44.12, 67), ("Pula", 13.85, 44.87, 52), ("Slavonski Brod", 18.02, 45.16, 45), ("Karlovac", 15.55, 45.49, 42), ("Varaždin", 16.34, 46.30, 36), ("Šibenik", 15.89, 43.73, 31), ("Sisak", 16.38, 45.47, 28), ("Dubrovnik", 18.11, 42.64, 27)]
# the towns of the road map: name, lon, lat, thousand people (GeoNames)
MAP_TOWNS = """
    Zagreb 15.98 45.81 664; Split 16.44 43.51 150; Rijeka 14.44 45.33 108; Osijek 18.69 45.55 76; Zadar 15.23 44.12 67; Pula 13.85 44.87 52; Slavonski Brod 18.02 45.16 45; Karlovac 15.55 45.49 42; Varaždin 16.34 46.30 36;
    Šibenik 15.89 43.73 31; Velika Gorica 16.08 45.71 30; Vinkovci 18.80 45.29 28; Sisak 16.38 45.47 28; Dubrovnik 18.11 42.64 27; Bjelovar 16.85 45.90 24; Koprivnica 16.83 46.16 22; Vukovar 19.00 45.35 22; Samobor 15.72 45.80 17;
    Đakovo 18.41 45.31 17; Požega 17.69 45.34 17; Čakovec 16.43 46.38 15; Metković 17.65 43.05 14; Virovitica 17.39 45.83 13; Makarska 17.02 43.30 13; Kutina 16.78 45.48 12; Rovinj 13.63 45.08 12; Sinj 16.64 43.70 11; Križevci 16.54 46.02 11;
    Trogir 16.25 43.51 10; Nova Gradiška 17.38 45.26 10; Županja 18.70 45.08 9; Poreč 13.60 45.23 9; Slatina 17.70 45.70 9; Knin 16.20 44.04 8; Daruvar 17.23 45.59 7; Ogulin 15.23 45.27 7; Našice 18.09 45.49 7; Umag 13.52 45.43 7;
    Gospić 15.37 44.55 6; Beli Manastir 18.60 45.77 6; Crikvenica 14.69 45.18 6; Novska 16.98 45.34 6; Đurđevac 17.07 46.04 6; Biograd na Moru 15.45 43.94 6; Mali Lošinj 14.47 44.53 6; Ploče 17.43 43.06 5; Krapina 15.87 46.16 4; Senj 14.91 44.99 4;
    Imotski 17.22 43.45 4; Pazin 13.94 45.24 4; Krk 14.58 45.03 4; Otočac 15.24 44.87 4; Delnice 14.80 45.40 4; Ilok 19.38 45.22 4; Hvar 16.44 43.17 4; Supetar 16.55 43.38 3; Korčula 17.14 42.96 3; Vis 16.18 43.06 2; Pag 15.06 44.45 2; Cres 14.41 44.96 2; Rab 14.76 44.76 1; Korenica 15.71 44.74 2
"""

if __name__ == "__main__":
    SRC, TXT0, LEARN, TXT = sys.argv[1:5]; map_towns(TXT, "HR", towns_of(MAP_TOWNS)); code = {a: k for k, v in C.items() for a in v[0].split()}
    pts = [(code[r[10]], float(r[5]), float(r[4])) for r in (l.rstrip("\n").split("\t") for l in open(TXT0, encoding="utf-8")) if r[8] == "HR"] + [(k, float(x), float(y)) for k, x, y in (s.split() for s in SEED.split(", "))]
    F = q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"]; land = make_valid(q.shape(next(f for f in F if f["properties"]["ADM0_A3"] == "HRV")["geometry"]))
    land = q.MultiPolygon([p for p in q._polys(land.simplify(.005).buffer(0)) if p.area > .0008])
    G, hit = zones(pts, land, step=2, near=3, smooth=1.5, crumb=.02, cell=1); assert set(G) == set(C), set(C) - set(G); print({k: round(float(h), 2) for k, h in hit.items()})
    items = [dict(key=k, n=n, a="0" + k, g=k[0], geom=G[k], city=city) for k, (_, n, city) in C.items()]
    zone = [dict(key=z, n=n, a="0" + z, g=z, geom=unary_union([G[k].buffer(.002) for k in C if k[0] == z]).buffer(-.002), city=C[m][2], more=[["Codes", ", ".join("0" + k for k in C if k[0] == z)]] if z != "1" else None) for z, (n, m) in ZONE.items()]
    view = box(8, 39, 24, 50); nb = unary_union([make_valid(q.shape(f["geometry"])).intersection(view) for f in F if f["properties"]["ADM0_A3"] != "HRV"]).simplify(.01)
    D = q.write(KEY, LEARN, P, {"1": zone, "2": items}, base=dict(land=nb, names=[("Slovenia", 14.9, 46.0), ("Hungary", 17.8, 46.35), ("Bosnia and Herzegovina", 17.6, 44.3), ("Serbia", 19.75, 45.3), ("Italy", 13.0, 46.1)], cities=CITIES), minarea=.5)
    I = D["layers"]; at = lambda x, y, r: [round(v, 1) for v in P(x, y)] + [r]  # 01 stands under Zagreb, so that both fit. 020 is at Dubrovnik and not on an island: the way up the coast starts there
    for l in "12": I[l]["items"]["1"]["l"] = [at(16.03, 45.62, 14)]
    I["2"]["items"]["20"]["l"] = [at(17.98, 42.74, 5)]; I["2"]["items"]["43"]["l"] = [at(17.04, 45.72, 18)]; q.write_js(f"{LEARN}/data/{KEY}.js", "window.LEARN_DATA", D)
    print(D["fit"], {k: (v["b"], v["l"]) for k, v in D["layers"]["2"]["items"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
