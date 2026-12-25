"""Regions of the Philippines: philippines-provinces (18 regions, 82 provinces and Metro Manila, islands and small island groups).

    MAPSHAPER=.../mapshaper python -I philippines_regions.py SOURCES WORK LEARN

SOURCES:
  sADM2.geojson, sADM3.geojson   provinces and municipalities, geoBoundaries / NAMRIA, PSA, OCHA (CC BY 3.0 IGO), state of 2020, links in https://www.geoboundaries.org/api/current/gbOpen/PHL/ADM2/ (ADM3)
                                 simplified first, the originals have 500 MB: mapshaper ADM2.geojson snap -simplify interval=250 keep-shapes -o sADM2.geojson
  PH.txt                         GeoNames (CC BY 4.0), https://download.geonames.org/export/dump/PH.zip
  countries.geojson              Natural Earth 1:10m "Admin 0 - countries" (public domain), the neighbors
Changed since 2020: Maguindanao is two provinces (RA 11550, 2022, put together from its municipalities), Negros Island Region (RA 12000, 2024), Sulu belongs to Region IX (EO 91, 2025).
Phone codes: https://en.wikipedia.org/wiki/Telephone_numbers_in_the_Philippines"""
import json, os, re, sys, unicodedata
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.stdout.reconfigure(encoding="utf-8")
import quizlib as q
from shapely.geometry import Point, box
SRC, WORK, LEARN = (os.path.abspath(p).replace("\\", "/") for p in sys.argv[1:4]); os.makedirs(WORK, exist_ok=True)
P = q.Proj(116.7, 21.2, 60); fold = lambda s: unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower(); slug = lambda s: re.sub("[^a-z]", "", fold(s))

# key: name, number or short form on signs, island group
REG = {
    "R1": ("Ilocos Region", "I", "luzon"), "CAR": ("Cordillera", "CAR", "luzon"), "R2": ("Cagayan Valley", "II", "luzon"), "R3": ("Central Luzon", "III", "luzon"),
    "NCR": ("Metro Manila", "NCR", "luzon"), "R4A": ("CALABARZON", "IV-A", "luzon"), "R4B": ("MIMAROPA", "IV-B", "luzon"), "R5": ("Bicol", "V", "luzon"),
    "R6": ("Western Visayas", "VI", "visayas"), "NIR": ("Negros Island Region", "NIR", "visayas"), "R7": ("Central Visayas", "VII", "visayas"), "R8": ("Eastern Visayas", "VIII", "visayas"),
    "R9": ("Zamboanga Peninsula", "IX", "mindanao"), "R10": ("Northern Mindanao", "X", "mindanao"), "R11": ("Davao Region", "XI", "mindanao"), "R12": ("SOCCSKSARGEN", "XII", "mindanao"),
    "R13": ("Caraga", "XIII", "mindanao"), "BARMM": ("Bangsamoro", "BARMM", "mindanao")}
# region: {province: (capital, area code)}
PROV = {
    "R1": {"Ilocos Norte": ("Laoag", 77), "Ilocos Sur": ("Vigan", 77), "La Union": ("San Fernando", 72), "Pangasinan": ("Lingayen", 75)},
    "CAR": {"Abra": ("Bangued", 74), "Apayao": ("Kabugao", 74), "Benguet": ("La Trinidad", 74), "Ifugao": ("Lagawe", 74), "Kalinga": ("Tabuk", 74), "Mountain Province": ("Bontoc", 74)},
    "R2": {"Batanes": ("Basco", 78), "Cagayan": ("Tuguegarao", 78), "Isabela": ("Ilagan", 78), "Nueva Vizcaya": ("Bayombong", 78), "Quirino": ("Cabarroguis", 78)},
    "R3": {"Aurora": ("Baler", 42), "Bataan": ("Balanga", 47), "Bulacan": ("Malolos", 44), "Nueva Ecija": ("Palayan", 44), "Pampanga": ("San Fernando", 45), "Tarlac": ("Tarlac City", 45), "Zambales": ("Iba", 47)},
    "NCR": {"Metro Manila": ("Manila", 2)},
    "R4A": {"Batangas": ("Batangas City", 43), "Cavite": ("Imus", 46), "Laguna": ("Santa Cruz", 49), "Quezon": ("Lucena", 42), "Rizal": ("Antipolo", 2)},
    "R4B": {"Marinduque": ("Boac", 42), "Occidental Mindoro": ("Mamburao", 43), "Oriental Mindoro": ("Calapan", 43), "Palawan": ("Puerto Princesa", 48), "Romblon": ("Romblon", 42)},
    "R5": {"Albay": ("Legazpi", 52), "Camarines Norte": ("Daet", 54), "Camarines Sur": ("Pili", 54), "Catanduanes": ("Virac", 52), "Masbate": ("Masbate City", 56), "Sorsogon": ("Sorsogon City", 56)},
    "R6": {"Aklan": ("Kalibo", 36), "Antique": ("San Jose", 36), "Capiz": ("Roxas City", 36), "Guimaras": ("Jordan", 33), "Iloilo": ("Iloilo City", 33)},
    "NIR": {"Negros Occidental": ("Bacolod", 34), "Negros Oriental": ("Dumaguete", 35), "Siquijor": ("Siquijor", 35)},
    "R7": {"Bohol": ("Tagbilaran", 38), "Cebu": ("Cebu City", 32)},
    "R8": {"Biliran": ("Naval", 53), "Eastern Samar": ("Borongan", 55), "Leyte": ("Tacloban", 53), "Northern Samar": ("Catarman", 55), "Samar": ("Catbalogan", 55), "Southern Leyte": ("Maasin", 53)},
    "R9": {"Sulu": ("Jolo", 68), "Zamboanga del Norte": ("Dipolog", 65), "Zamboanga del Sur": ("Pagadian", 62), "Zamboanga Sibugay": ("Ipil", 62)},
    "R10": {"Bukidnon": ("Malaybalay", 88), "Camiguin": ("Mambajao", 88), "Lanao del Norte": ("Tubod", 63), "Misamis Occidental": ("Oroquieta", 88), "Misamis Oriental": ("Cagayan de Oro", 88)},
    "R11": {"Davao de Oro": ("Nabunturan", 84), "Davao del Norte": ("Tagum", 84), "Davao del Sur": ("Digos", 82), "Davao Occidental": ("Malita", 82), "Davao Oriental": ("Mati", 87)},
    "R12": {"Cotabato": ("Kidapawan", 64), "Sarangani": ("Alabel", 83), "South Cotabato": ("Koronadal", 83), "Sultan Kudarat": ("Isulan", 64)},
    "R13": {"Agusan del Norte": ("Cabadbaran", 85), "Agusan del Sur": ("Prosperidad", 85), "Dinagat Islands": ("San Jose", 86), "Surigao del Norte": ("Surigao City", 86), "Surigao del Sur": ("Tandag", 86)},
    "BARMM": {"Basilan": ("Lamitan", 62), "Lanao del Sur": ("Marawi", 63), "Maguindanao del Norte": ("Datu Odin Sinsuat", 64), "Maguindanao del Sur": ("Buluan", 64), "Tawi-Tawi": ("Bongao", 68)}}
KEYS = dict(zip("Ilocos Norte|Ilocos Sur|La Union|Pangasinan|Abra|Apayao|Benguet|Ifugao|Kalinga|Mountain Province|Batanes|Cagayan|Isabela|Nueva Vizcaya|Quirino|Aurora|Bataan|Bulacan|Nueva Ecija|Pampanga|Tarlac|Zambales|Metro Manila|Batangas|Cavite|Laguna|Quezon|Rizal|Marinduque|Occidental Mindoro|Oriental Mindoro|Palawan|Romblon|Albay|Camarines Norte|Camarines Sur|Catanduanes|Masbate|Sorsogon|Aklan|Antique|Capiz|Guimaras|Iloilo|Negros Occidental|Negros Oriental|Siquijor|Bohol|Cebu|Biliran|Eastern Samar|Leyte|Northern Samar|Samar|Southern Leyte|Sulu|Zamboanga del Norte|Zamboanga del Sur|Zamboanga Sibugay|Bukidnon|Camiguin|Lanao del Norte|Misamis Occidental|Misamis Oriental|Davao de Oro|Davao del Norte|Davao del Sur|Davao Occidental|Davao Oriental|Cotabato|Sarangani|South Cotabato|Sultan Kudarat|Agusan del Norte|Agusan del Sur|Dinagat Islands|Surigao del Norte|Surigao del Sur|Basilan|Lanao del Sur|Maguindanao del Norte|Maguindanao del Sur|Tawi-Tawi".split("|"),
    "ILN ILS LUN PAN ABR APA BEN IFU KAL MOU BTN CAG ISA NUV QUI AUR BAN BUL NUE PAM TAR ZMB MNL BTG CAV LAG QUE RIZ MAD MDC MDR PLW ROM ALB CAN CAS CAT MAS SOR AKL ANT CAP GUI ILI NEC NER SIG BOH CEB BIL EAS LEY NSA WSA SLE SLU ZAN ZAS ZSI BUK CAM LAN MSC MSR COM DAV DAS DVO DAO NCO SAR SCO SUK AGN AGS DIN SUN SUR BAS LAS MGN MGS TAW".split()))  # ISO 3166-2:PH
NORTE = {"Barira", "Buldon", "Datu Blah T. Sinsuat", "Datu Odin Sinsuat", "Kabuntalan", "Matanog", "Northern Kabuntalan", "Parang", "Upi", "Sultan Kudarat", "Sultan Mastura", "Talitay"}
MORE = {"Davao de Oro": ["Until 2019", "Compostela Valley"], "Samar": ["Also called", "Western Samar"], "Cotabato": ["Also called", "North Cotabato"], "Maguindanao del Norte": ["Until 2022", "Maguindanao"], "Maguindanao del Sur": ["Until 2022", "Maguindanao"], "Cavite": ["Offices", "Trece Martires"]}
AT = {"San Jose/Antique": (121.94, 10.745), "Roxas City": (122.751, 11.585), "Datu Odin Sinsuat": (124.21, 7.17), "Legazpi": (123.734, 13.139), "Tagum": (125.808, 7.448)}  # not in GeoNames under this name

# islands: name, group, points on it or a frame around all its islands, only these provinces (where a strait is narrower than the borders are exact)
ISLE = {
    "luzon": ("Luzon", "big", (121, 15.5)), "mindanao": ("Mindanao", "big", (125, 7.7)), "samar": ("Samar", "big", (125.2, 11.9), "Samar|Northern Samar|Eastern Samar"), "negros": ("Negros", "big", (123, 10)), "palawan": ("Palawan", "big", (118.7, 9.9)), "panay": ("Panay", "big", (122.5, 11.2)),
    "mindoro": ("Mindoro", "big", (121.1, 12.9)), "leyte": ("Leyte", "big", (124.8, 10.8), "Leyte|Southern Leyte"), "cebu": ("Cebu", "big", (123.8, 10.4)), "bohol": ("Bohol", "big", (124.2, 9.85)), "masbate": ("Masbate", "big", (123.6, 12.2)),
    "batanes": ("Batanes", "north", (121.5, 20.2, 122.2, 21.3)), "babuyan": ("Babuyan Islands", "north", (121.1, 18.72, 122.1, 19.75)), "polillo": ("Polillo Islands", "north", (121.75, 14.55, 122.5, 15.2)), "catanduanes": ("Catanduanes", "north", (124.25, 13.8)), "marinduque": ("Marinduque", "north", (121.97, 13.4)),
    "burias": ("Burias", "north", (123.14, 12.93)), "ticao": ("Ticao", "north", (123.7, 12.53)), "lubang": ("Lubang Islands", "north", (119.8, 13.6, 120.5, 13.95)), "tablas": ("Tablas", "north", (122.03, 12.4)), "romblon": ("Romblon", "north", (122.28, 12.55)), "sibuyan": ("Sibuyan", "north", (122.58, 12.4)),
    "calamian": ("Calamian Islands", "north", (119.7, 11.6, 120.5, 12.45)), "cuyo": ("Cuyo Islands", "north", (120.65, 10.6, 121.35, 11.5)), "balabac": ("Balabac", "north", (117.03, 7.96)),
    "guimaras": ("Guimaras", "middle", (122.61, 10.58)), "bantayan": ("Bantayan", "middle", (123.73, 11.22)), "camotes": ("Camotes Islands", "middle", (124.2, 10.55, 124.62, 10.8)), "biliran": ("Biliran", "middle", (124.48, 11.58), "Biliran"), "siquijor": ("Siquijor", "middle", (123.58, 9.2)),
    "camiguin": ("Camiguin", "south", (124.72, 9.17)), "dinagat": ("Dinagat", "south", (125.6, 10.15)), "siargao": ("Siargao", "south", (126.07, 9.85)), "samal": ("Samal", "south", (125.74, 7.05)), "basilan": ("Basilan", "south", (122.03, 6.57)), "jolo": ("Jolo", "south", (121.1, 5.97)), "tawitawi": ("Tawi-Tawi", "south", (119.97, 5.2))}

# ---- provinces: put together what changed, then simplify all of them in one go so that they still fit
raw = {f["properties"]["shapeName"]: q.shape(f["geometry"]).buffer(0) for f in q.rd(f"{SRC}/sADM2.geojson")["features"]}
old = raw.pop("Maguindanao"); north = q.unary_union([q.shape(f["geometry"]).buffer(.0005) for f in q.rd(f"{SRC}/sADM3.geojson")["features"] if f["properties"]["shapeName"] in NORTE and q.shape(f["geometry"]).buffer(0).representative_point().within(old)])
part = lambda g: q.MultiPolygon([p for p in (g.geoms if hasattr(g, "geoms") else [g]) if p.geom_type == "Polygon" and p.area > 2e-5])
raw["Maguindanao del Norte"] = q.unary_union([part(old.intersection(north)), raw.pop("Cotabato City").buffer(.0003)]); raw["Maguindanao del Sur"] = part(old.difference(north)); raw["Davao de Oro"] = raw.pop("Compostela Valley"); raw["Basilan"] = q.unary_union([raw["Basilan"], raw.pop("City of Isabela").buffer(.0003)])
raw["Metro Manila"] = q.unary_union([raw.pop(k).buffer(.0003) for k in list(raw) if k.startswith("NCR")]); names = {n: r for r, v in PROV.items() for n in v}; assert set(raw) == set(names) == set(KEYS), set(raw) ^ set(names); assert len(set(KEYS.values())) == 83
json.dump({"type": "FeatureCollection", "features": [{"type": "Feature", "properties": {"n": n}, "geometry": q.mapping(g)} for n, g in raw.items()]}, open(f"{WORK}/ph_all.json", "w"))
G = {f["properties"]["n"]: q.shape(f["geometry"]).buffer(0) for f in q.simplify(f"{WORK}/ph_all.json", os.environ.get("KEEP", "17%"), WORK, name="ph_simple.json")["features"]}
big = lambda g, least=.0004: q.MultiPolygon([p for p in (g.geoms if hasattr(g, "geoms") else [g]) if p.area > least or p.area > .1 * g.area])
G["Batanes"] = raw["Batanes"].buffer(.004).simplify(.003)  # tiny: kept as they are

# ---- capitals and big cities
rows = [(f[1], float(f[5]), float(f[4]), f[7], int(f[14] or 0)) for f in (l.rstrip("\n").split("\t") for l in open(f"{SRC}/PH.txt", encoding="utf-8")) if f[6] == "P"]
plain = lambda s: re.sub("city$|^cityof", "", slug(s))
def town(n, g=None, prov=""):
    p = AT.get(f"{n}/{prov}") or AT.get(n)
    if p: return (n, *p)
    c = [r for r in rows if plain(r[0]) == plain(n) and (g is None or g.buffer(.02).contains(Point(r[1], r[2])))]; assert c, (n, prov); b = max(c, key=lambda r: (r[3][:3] == "PPL" and r[3] != "PPL", r[4])); return (n, b[1], b[2])
pro = []
for r, v in PROV.items():
    for n, (cap, tel) in v.items():
        pro.append(dict(key=KEYS[n], n=n, g=r if r != "NCR" else "R4A", geom=big(G[n]), city=town(cap, raw[n], n) if cap else None, more=[*([MORE[n]] if n in MORE else []), ["Phone code", f"0{tel}"]]))
U = {r: q.unary_union([G[n].buffer(.0008) for n in v]).buffer(-.0008) for r, v in PROV.items()}
reg = [dict(key=k, n=n, a=a, g=g, geom=big(U[k], .001).simplify(.003)) for k, (n, a, g) in REG.items()]
isl = []
for k, (n, g, at, *only) in ISLE.items():
    all_ = q.unary_union([raw[x].buffer(.0006) for x in (only[0].split("|") if only else raw)]).geoms
    if len(at) == 4: geom = q.unary_union([p for p in all_ if box(*at).contains(p.representative_point()) and p.area < .15])
    else: geom = max((p for p in all_ if p.distance(Point(at)) < .06), key=lambda p: p.area)
    isl.append(dict(key=k, n=n, g=g, geom=q._polys(geom.buffer(-.0006)) and q.MultiPolygon(q._polys(geom.buffer(-.0006))).simplify(.012 if geom.area > .3 else .004))); print(n, round(geom.area * 12100), "km2", end="; ")
print()
view = box(112, 1, 132, 24); near = q.unary_union([q.shape(f["geometry"]).buffer(0).intersection(view) for f in q.rd(f"{SRC}/countries.geojson")["features"] if f["properties"]["ADM0_A3"] != "PHL"]).simplify(.02).buffer(0).difference(q.unary_union(list(G.values())).buffer(.01))
CITY = "Manila|Davao City|Cebu City|Zamboanga|Cagayan de Oro|General Santos|Baguio|Iloilo City|Bacolod|Tacloban|Legazpi|Naga|Puerto Princesa|Laoag|Tuguegarao|Dagupan|Angeles City|Butuan|Cotabato City|Dumaguete|Batangas City|Lucena|Cabanatuan|Olongapo|Iligan|Ormoc|Calbayog|Roxas City|Vigan|Tagum|Surigao City|Tagbilaran|Pagadian|Dipolog"
cities = []
for n in CITY.split("|"): t = town(n); cities.append((*t, max([r[4] for r in rows if plain(r[0]) == plain(n)] + [200000 if n in AT else 0]) / 1000))
D = q.write("philippines-provinces", LEARN, P, {"region": reg, "province": pro, "island": isl}, base=dict(land=near, names=[("Malaysia", 117.2, 5.6), ("Taiwan", 120.9, 23.2)], cities=cities))
print(D["fit"], {k: len(v["items"]) for k, v in D["layers"].items()}, os.path.getsize(f"{LEARN}/data/philippines-provinces.js") // 1024, "KB")
print("smallest", sorted((min(v["b"][2] - v["b"][0], v["b"][3] - v["b"][1]), v["n"]) for l in D["layers"].values() for v in l["items"].values())[:8]); print(cities[:6])
