"""Data and index of "Learnable Postal Codes Kenya" (kenya-postal): the areas of the first digit and of the first three digits.

    python -X utf8 kenya_postal.py SRC LEARN TOWNS

SRC: ne_10m_admin_0_countries.geojson and ne_10m_lakes.geojson from Natural Earth (public domain); KE.json, the 571 post offices of GeoNames (CC BY 4.0) from https://github.com/dr5hn/countries-states-cities-database (contributions/postcodes);
counties.json, a GeoJSON of the 47 counties with "name", from the package kenya-regions (MIT, borders of OCHA). TOWNS: the file to write for state_roads.py, like cities500.txt of GeoNames. Then state_roads.py and places_hand.py.
Compared with two other lists (jmsperu/kenya-refdata and princelySid/kuccps_placement_api on GitHub): of 523 codes that are in all three, 521 have the same name.
The areas of the codes are not official, and there is no free file with them. So every place has the digits of the nearest post office in its county (area()). On signs: "P.O. Box 231 - 40200, Kisii"."""
import collections, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q, shapely
from natural_earth_towns import map_towns, towns_of
from shapely import make_valid
from shapely.geometry import MultiPoint, Point, box
from shapely.ops import polygonize, unary_union

KEY = "kenya-postal"; P = q.Proj(33.7, 5.6, 78)
ZONE = {"0": ("Nairobi and around", ("Nairobi", 36.82, -1.29)), "1": ("South and west of Mount Kenya", ("Nyeri", 36.95, -0.42)), "2": ("Nakuru, Kericho, Narok and Maralal", ("Nakuru", 36.07, -0.29)), "3": ("Eldoret and the northwest", ("Eldoret", 35.27, 0.52)),
        "4": ("Around Lake Victoria, with Kisumu", ("Kisumu", 34.76, -0.1)), "5": ("The west, with Kakamega", ("Kakamega", 34.75, 0.28)), "6": ("East of Mount Kenya and up to Ethiopia", ("Meru", 37.65, 0.05)), "7": ("The northeast, with Garissa", ("Garissa", 39.65, -0.45)),
        "8": ("The coast, with Mombasa", ("Mombasa", 39.66, -4.05)), "9": ("Southeast of Nairobi, with Machakos", ("Machakos", 37.26, -1.52))}
# first three digits: name, lon, lat of its main office (code + 00), others
AREA = {"00": ("Nairobi", 36.82, -1.29, "Kiambu, Limuru, Ngong"), "010": ("Thika", 37.07, -1.03, "Gatundu, Kandara"), "011": ("Kajiado", 36.78, -1.85, "Isinya"),
        "101": ("Nyeri", 36.95, -.42, "Karatina, Othaya"), "102": ("Murang’a", 37.15, -.72, "Sagana, Maragua"), "103": ("Kerugoya", 37.28, -.5, "Wanguru, Kutus"), "104": ("Nanyuki", 37.07, .01, "Timau"),
        "201": ("Nakuru", 36.07, -.29, "Naivasha, Gilgil, Molo"), "202": ("Kericho", 35.28, -.37, "Litein, Londiani"), "203": ("Nyahururu", 36.36, .04, "Ol Kalou, Rumuruti"), "204": ("Bomet", 35.34, -.78, "Sotik"), "205": ("Narok", 35.87, -1.08, "Ololulunga"), "206": ("Maralal", 36.7, 1.1, "Baragoi, Wamba"),
        "301": ("Eldoret", 35.27, .52, "Burnt Forest, Turbo"), "302": ("Kitale", 35.01, 1.02, "Kiminini, Moi’s Bridge"), "303": ("Kapsabet", 35.1, .2, "Nandi Hills"), "304": ("Kabarnet", 35.74, .49, "Marigat"), "305": ("Lodwar", 35.6, 3.12, "Kakuma, Lokichoggio"), "306": ("Kapenguria", 35.11, 1.24, "Ortum"), "307": ("Iten", 35.51, .67, "Tambach"),
        "401": ("Kisumu", 34.76, -.1, "Ahero, Maseno"), "402": ("Kisii", 34.77, -.68, "Oyugis, Keroka"), "403": ("Homa Bay", 34.46, -.53, "Mbita, Kendu Bay"), "404": ("Migori", 34.47, -1.06, "Rongo, Isibania"), "405": ("Nyamira", 34.94, -.56, "Nyansiongo"), "406": ("Siaya", 34.29, .06, "Bondo, Yala"), "407": ("Kilgoris", 34.88, -1.01, "Lolgorian"),
        "501": ("Kakamega", 34.75, .28, "Mumias, Butere"), "502": ("Bungoma", 34.56, .56, "Webuye, Kimilili"), "503": ("Maragoli", 34.73, .11, "Vihiga, Luanda"), "504": ("Busia", 34.11, .46, "Nambale, Port Victoria"),
        "601": ("Embu", 37.46, -.54, "Runyenjes, Siakago"), "602": ("Meru", 37.65, .05, "Nkubu"), "603": ("Isiolo", 37.58, .35, "Garba Tulla, Merti"), "604": ("Chuka", 37.65, -.33, "Chogoria"), "605": ("Marsabit", 37.99, 2.33, "Laisamis, Loiyangalani"), "606": ("Maua", 37.94, .23, "Laare"), "607": ("Moyale", 39.06, 3.53, ""),
        "701": ("Garissa", 39.65, -.45, "Hola, Dadaab"), "702": ("Wajir", 40.06, 1.75, "Habaswein"), "703": ("Mandera", 41.86, 3.94, "Elwak, Rhamu"),
        "801": ("Mombasa", 39.66, -4.05, "Kilifi, Mtwapa"), "802": ("Malindi", 40.12, -3.22, "Watamu, Garsen"), "803": ("Voi", 38.57, -3.4, "Taveta, Wundanyi"), "804": ("Ukunda", 39.56, -4.29, "Kwale, Lunga Lunga"), "805": ("Lamu", 40.9, -2.27, "Mpeketoni"),
        "901": ("Machakos", 37.26, -1.52, "Kangundo, Kibwezi, Emali"), "902": ("Kitui", 38.01, -1.37, "Mutomo"), "903": ("Makueni", 37.62, -1.8, "Wote"), "904": ("Mwingi", 38.06, -.93, "Kyuso")}
# post offices that GeoNames has at a wrong place, or does not have: code lon lat
FIX = """
    00207 36.79 -2.55; 00209 37.51 -2.93; 00205 36.29 -1.90; 00202 36.81 -1.30; 00200 36.82 -1.29; 00208 36.65 -1.36; 00216 36.78 -1.06; 00240 0 0; 00241 36.96 -1.48; 01000 37.07 -1.03; 01020 37.12 -.94; 01030 36.91 -1.01; 01031 0 0; 01033 0 0; 01003 36.85 -.9; 01102 36.85 -1.68; 01018 0 0; 01002 0 0; 01027 37.25 -1.13;
    10401 37.17 .40; 10406 37.24 .09; 20107 35.94 -.33; 20157 35.96 -.17; 20501 35.24 -1.59; 20601 36.79 1.78; 30504 35.75 4.27; 30503 34.35 4.20; 30700 35.51 .67; 30704 35.52 .60; 30706 35.53 .88; 30707 35.64 1.18; 30705 35.56 .97; 30701 35.47 .42; 30712 35.63 1.05;
    40210 0 0; 40307 34.45 -.75; 40313 0 0; 40323 34.14 -.60; 40326 34.51 -.63; 40701 34.81 -1.22; 40703 35.05 -1.15; 50305 34.85 .13; 50241 34.93 .61; 30114 0 0; 60200 37.65 .05; 60202 37.67 -.06; 60204 37.79 -.10; 60206 37.66 -.10; 60207 37.56 .11; 60203 37.24 .09; 60600 37.94 .23; 60601 37.95 .33; 60602 37.82 .16; 60607 37.82 .13; 60604 37.80 .22; 60606 38.0 .36;
    70102 39.18 .74; 70104 39.95 -1.10; 70105 40.13 -1.67; 70202 39.75 2.10; 70203 40.05 .9; 70301 40.93 2.80; 70302 41.22 3.94; 70303 40.23 3.41; 70304 41.19 3.15; 60701 39.10 3.20; 60501 36.71 2.74; 60503 37.07 3.31; 60504 38.5 3.3;
    80114 39.55 -4.0; 80120 39.28 -3.79; 90209 0 0; 90200 38.01 -1.37; 90201 38.21 -1.85; 90205 37.95 -1.18; 90400 38.06 -.93; 90401 38.15 -.55; 90402 37.93 -1.08; 90403 38.08 -.71; 90407 38.32 -.80; 90408 38.35 -1.02; 90409 38.25 -.40;
    90115 37.35 -1.30; 90131 37.33 -1.27; 90102 37.45 -1.36; 90103 37.58 -1.41; 90121 37.47 -2.08; 90132 37.38 -2.03; 90138 37.83 -2.28; 90137 37.97 -2.41; 90128 38.17 -2.69; 90130 37.35 -1.78; 90120 0 0; 90133 37.47 -1.60; 90135 0 0; 90139 0 0; 90143 0 0; 90145 0 0; 90147 0 0; 90124 37.33 -1.75; 90141 37.58 -1.12; 90100 37.26 -1.52"""
CITIES = [("Nairobi", 36.82, -1.29, 4397), ("Mombasa", 39.66, -4.05, 1208), ("Nakuru", 36.07, -.29, 570), ("Eldoret", 35.27, .52, 476), ("Kisumu", 34.76, -.1, 398), ("Thika", 37.07, -1.03, 251), ("Garissa", 39.65, -.45, 163), ("Kitale", 35.01, 1.02, 162), ("Malindi", 40.12, -3.22, 120), ("Mandera", 41.86, 3.94, 114),
          ("Kakamega", 34.75, .28, 107), ("Wajir", 40.06, 1.75, 90), ("Lodwar", 35.6, 3.12, 82), ("Meru", 37.65, .05, 80), ("Nyeri", 36.95, -.42, 80)]
# the towns of the road map: name, lon, lat, thousand people (census of 2019, rounded)
MAP_TOWNS = """
    Nairobi 36.82 -1.29 4397; Mombasa 39.66 -4.05 1208; Nakuru 36.07 -0.29 570; Eldoret 35.27 0.52 476; Kisumu 34.76 -0.10 398; Thika 37.07 -1.03 251; Naivasha 36.43 -0.72 198; Garissa 39.65 -0.45 163; Kitale 35.01 1.02 162; Malindi 40.12 -3.22 120; Mandera 41.86 3.94 114; Kisii 34.77 -0.68 112;
    Kakamega 34.75 0.28 107; Wajir 40.06 1.75 90; Lodwar 35.60 3.12 82; Meru 37.65 0.05 80; Nyeri 36.95 -0.42 80; Isiolo 37.58 0.35 78; Ukunda 39.56 -4.29 77; Kilifi 39.85 -3.63 74; Nanyuki 37.07 0.01 72; Busia 34.11 0.46 71; Migori 34.47 -1.06 71; Bungoma 34.56 0.56 68; Narok 35.87 -1.08 65; Embu 37.46 -0.54 64;
    Machakos 37.26 -1.52 63; Kericho 35.28 -0.37 54; Voi 38.57 -3.40 53; Nyahururu 36.36 0.04 51; Kapsabet 35.10 0.20 42; Homa Bay 34.46 -0.53 44; Webuye 34.77 0.61 42; Iten 35.51 0.67 42; Moyale 39.06 3.53 36; Siaya 34.29 0.06 34; Marsabit 37.99 2.33 32; Maralal 36.70 1.10 31; Kitui 38.01 -1.37 29;
    Lamu 40.90 -2.27 25; Kabarnet 35.74 0.49 24; Kajiado 36.78 -1.85 24; Taveta 37.68 -3.40 22; Hola 40.03 -1.50 20; Kapenguria 35.11 1.24 20; Mwingi 38.06 -0.93 18; Chuka 37.65 -0.33 17; Maua 37.94 0.23 17; Kakuma 34.86 3.71 60; Lokichoggio 34.35 4.20 17; Baragoi 36.79 1.78 10; Loiyangalani 36.71 2.74 5;
    Garsen 40.11 -2.27 10; Mtito Andei 38.17 -2.69 8; Kibwezi 37.97 -2.41 9; Emali 37.47 -2.08 8; Namanga 36.79 -2.55 15; Loitokitok 37.51 -2.93 11; Lolgorian 34.81 -1.22 5; Habaswein 39.49 1.02 10; Elwak 40.93 2.80 24; Laisamis 37.81 1.59 5; Garba Tulla 38.12 0.53 10; Rumuruti 36.54 0.27 10; Dadaab 40.31 0.05 20;
    Kwale 39.45 -4.17 10; Lunga Lunga 39.12 -4.55 7; Bomet 35.34 -0.78 10; Mariakani 39.47 -3.86 20; Marigat 35.99 0.47 7; North Horr 37.07 3.31 5; Rhamu 41.22 3.94 20; Magadi 36.29 -1.90 1
"""


def area(offices, counties, land):
    """every place has the digits of the nearest office of its county. Returns {digits: geometry}, borders are the same on both sides"""
    own = collections.defaultdict(list); parts = []; strip = land.difference(unary_union(list(counties.values())).buffer(.001)); more = collections.defaultdict(list)
    for p in q._polys(strip): # a strip along the border that no county has goes to the nearest county, piece by piece
        x0, y0, x1, y1 = p.bounds
        for i in range(int((x1 - x0) * 4) + 1):
            for j in range(int((y1 - y0) * 4) + 1):
                for c in q._polys(p.intersection(box(x0 + i / 4, y0 + j / 4, x0 + i / 4 + .25, y0 + j / 4 + .25))): more[min(counties, key=lambda k: counties[k].distance(c.centroid))].append(c.buffer(.003))
    counties = {c: unary_union([g, *more[c]]) for c, g in counties.items()}
    for d, x, y in offices: own[min(counties, key=lambda c: counties[c].distance(Point(x, y)))].append((d, x, y))
    for c, g in counties.items():
        pts = {(x, y): d for d, x, y in own[c]}
        if len(set(pts.values())) < 2: parts.append((next(iter(pts.values())), g)); continue
        for cell in shapely.voronoi_polygons(MultiPoint(list(pts)), extend_to=g).geoms: parts.append((pts[next(p for p in pts if cell.covers(Point(p)))], cell.intersection(g)))
    Z = {d: unary_union([g for k, g in parts if k == d]) for d in {k for k, _ in parts}}
    faces = [f for f in polygonize(unary_union([shapely.set_precision(g, .0005).boundary for g in [*Z.values(), land]])) if land.contains(f.representative_point())]; has = collections.defaultdict(list)
    for f in faces: p = f.representative_point(); has[min(Z, key=lambda d: Z[d].distance(p))].append(f)
    for _ in range(3): # a crumb belongs to what is around it
        for d in list(has):
            whole = unary_union(has[d]); ps = sorted(q._polys(whole), key=lambda p: -p.area)
            for p in ps[1:]:
                if p.area > .12 * ps[0].area or p.area > .1 or p.boundary.intersection(land.boundary).length > .6 * p.length: continue
                touch = lambda k: unary_union(has[k]).boundary.intersection(p.boundary).length; near = max((k for k in has if k != d), key=touch)
                if not touch(near): continue
                mine = [f for f in has[d] if p.contains(f.representative_point())]; has[near] += mine; has[d] = [f for f in has[d] if f not in mine]
    ks = sorted(has); out = shapely.coverage_simplify([unary_union(has[k]) for k in ks], .022, simplify_boundary=True); return {k: make_valid(g) for k, g in zip(ks, out)}


if __name__ == "__main__":
    SRC, LEARN, TXT = sys.argv[1:4]; map_towns(TXT, "KE", towns_of(MAP_TOWNS)); three = lambda c: "00" if c[:2] == "00" else c[:3]
    office = {r["code"]: (float(r["longitude"]), float(r["latitude"])) for r in q.rd(f"{SRC}/KE.json")}
    for t in FIX.split(";"): c, x, y = t.split(); office[c] = (float(x), float(y))
    office = {c: p for c, p in office.items() if p != (0, 0)}; assert {three(c) for c in office} == set(AREA), {three(c) for c in office} ^ set(AREA)
    C = {f["properties"]["name"]: make_valid(q.shape(f["geometry"])) for f in q.rd(f"{SRC}/counties.json")["features"]}; W = q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"]
    land = unary_union([make_valid(q.shape(f["geometry"])) for f in W if f["properties"]["ADM0_A3"] == "KEN"]); land = q.MultiPolygon([p for p in q._polys(land) if p.area > .004])
    lakes = unary_union([make_valid(q.shape(f["geometry"])) for f in q.rd(f"{SRC}/ne_10m_lakes.geojson")["features"] if f["geometry"] and f["properties"]["name"] in ("Lake Victoria", "Lake Turkana")]).simplify(.01); land = q.MultiPolygon([p for p in q._polys(land.difference(lakes)) if p.area > .002])
    Z = area([(three(c), *p) for c, p in office.items()], C, land); one = {d: unary_union([g for k, g in Z.items() if k[0] == d]).buffer(1e-6) for d in ZONE}
    first = [dict(key=d, a=d, n=n, g=d, geom=one[d], city=c) for d, (n, c) in ZONE.items()]
    code = [dict(key=k, a=k, n=AREA[k][0], g=k[0], geom=Z[k], city=AREA[k][:3], more=[["Also", AREA[k][3]]] if AREA[k][3] else None) for k in sorted(AREA, key=lambda k: (k + "0")[:3])]
    for i in code: i.pop("more") if not i["more"] else None
    view = box(24, -13, 52, 14); nb = unary_union([make_valid(q.shape(f["geometry"])).intersection(view) for f in W if f["properties"]["ADM0_A3"] != "KEN"]).difference(lakes).simplify(.03)
    D = q.write(KEY, LEARN, P, {"1": first, "3": code}, base=dict(land=nb, names=[("Uganda", 33.4, 1.6), ("Tanzania", 35.6, -3.4), ("Ethiopia", 38.5, 5.0), ("Somalia", 42.4, 1.2), ("South Sudan", 33.3, 5.0)], cities=CITIES), minarea=.5)
    real = collections.defaultdict(list)
    for c in sorted(r["code"] for r in q.rd(f"{SRC}/KE.json")): real[three(c)].append(c)
    for k in AREA: main = k + "00" if len(k) == 3 else "00100"; real[k] = sorted({main, *real[k]})
    D["codes"] = {k: " ".join(v) for k, v in real.items()}; q.write_js(f"{LEARN}/data/{KEY}.js", "window.LEARN_DATA", D)  # all real codes, for the questions
    print(D["fit"], len(Z), sorted((round(g.area * 78 * 78), k) for k, g in Z.items())[:12], os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
