"""Where is it? Every place a text on the pages with quiz.js names, so that pointing at the name shows it on the map: learn/places/<key>.js
  node mention_texts.js > texts.json
  python mentions.py texts.json <work dir> <learn dir> [report] [keys of pages]
work dir: geo_dl/ne_10m_lakes.geojson, geo_dl/rivers.geojson, geo_dl/ne_10m_admin_0_countries.geojson, ne_dl/ne_10m_geography_{marine_polys,regions_polys}.geojson, ne_dl/ne_10m_parks_and_protected_lands_area.geojson,
          ne_dl/ne_10m_rivers_{north_america,europe}.geojson, poles/src/adm1.geojson (all Natural Earth 1:10m, public domain), dl_zaf/adm1.geojson (provinces of South Africa, geoBoundaries, CC BY 3.0 IGO), gn_dl/c500/cities500.txt and the places, gates and passes of ZA.zip and US.zip as gn_dl/za/ZA_small.txt, gn_dl/us/US_small.txt (GeoNames, CC BY 4.0)
Run it again after a text has changed. It stops with a list if a name is neither found nor in SKIP.

window.LEARN_PLACES = {id: of the texts, no: [phrases that are no place], all: {name: place}, at: {"layer/item": {name: place}, "layer/": ..}}   at: where the name means something else there; "layer/item/row" for a row of the table
place: [x, y] a town, [x, y, r] a landscape around that point, "layer/item layer/item" areas or roads of the page, {d, x, y} an outline with the middle for its name, {l, x, y} a line"""
import sys, os, re, json, math, collections, unicodedata
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from maplib import merc
from shapely import make_valid, STRtree
from shapely.geometry import shape, Point, LineString, MultiLineString, Polygon, box
from shapely.ops import unary_union, linemerge
sys.stdout.reconfigure(encoding="utf-8")
TEXTS, W, OUT = sys.argv[1:4]; REPORT = "report" in sys.argv; ONLY = [a for a in sys.argv[4:] if a != "report"]; T = json.load(open(TEXTS, encoding="utf-8"))
rd = lambda f: json.load(open(os.path.join(W, f), encoding="utf-8"))["features"]
fold = lambda s: unicodedata.normalize("NFKD", s.replace("Đ", "D").replace("đ", "d").replace("ß", "ss").replace("’", "'")).encode("ascii", "ignore").decode().lower().strip()

US, CA, MX, BR, ZA, VN = (-125, 49.5, 14), (-141, 68.9, 10), (-117.2, 32.8, 26), (-74.1, 5.4, 20), (16.4, -22.0, 48), (102.1, 23.5, 46)
PAGES = {  # projection, countries for the towns, page with the outlines of the states
    "world": ((-168.6, 83.7, 2600 / 360), "", None),
    "world-lines": ((-168.6, 83.7, 2600 / 360), "", None), "world-writing": ((-168.6, 83.7, 2600 / 360), "", None), "world-plates": ((-168.6, 83.7, 2600 / 360), "", None), "world-bollards": ((-168.6, 83.7, 2600 / 360), "", None), "world-chevrons": ((-168.6, 83.7, 2600 / 360), "", None), "world-poles": ((-168.6, 83.7, 2600 / 360), "", None), "world-pairs": ((-168.6, 83.7, 2600 / 360), "", None), "world-codes": ((-168.6, 83.7, 2600 / 360), "", None),
    "switzerland-cantons": ((5.95, 47.81, 172), "CH", None), "germany-districts": ((5.86, 55.06, 62), "DE", "germany-states"), "germany-states": ((5.86, 55.06, 62), "DE", None), "austria-states": ((9.52, 49.03, 100), "AT", None),
    "canada-signs": (CA, "CA", "canada-provinces"), "canada-provinces": (CA, "CA", None), "usa-signs": ((-124.8, 49.5, 15), "US", None), "usa-states": ((-124.8, 49.5, 15), "US", None), "usa-highways": (US, "US", "usa-states"), "usa-phone": ((-124.8, 49.5, 15), "US", "usa-states"), "usa-plates": ((-124.8, 49.5, 15), "US", None),
    "south-africa-highways": (ZA, "ZA LS SZ BW NA MZ ZW", None), "south-africa-phone": (ZA, "ZA", None), "norway-highways": ((4.0, 71.4, 46), "NO SE FI RU", None), "russia-phone": ((18.8, 78.2, 11.6), "RU", None), "turkey-phone": ((25.5, 42.3, 42), "TR", None), "thailand-phone": ((97.2, 20.6, 50), "TH", None), "germany-phone": ((5.86, 55.06, 62), "DE", None), "france-phone": ((-5.3, 51.2, 52), "FR", None), "france-departments": ((-5.3, 51.2, 52), "FR", None), "italy-phone": ((6.5, 47.2, 50), "IT", None), "ireland-roads": ((-10.7, 55.45, 100), "IE", None), "new-zealand-roads": ((166.2, -34.2, 50), "NZ", None), "iceland-roads": ((-24.6, 66.6, 60), "IS", None), "britain-roads": ((-8.8, 60.95, 40), "GB", None), "poland-roads": ((14.0, 54.95, 75), "PL", None), "finland-roads": ((19.0, 70.15, 32), "FI", None), "sweden-phone": ((10.8, 69.1, 30), "SE", None), "netherlands-roads": ((3.2, 53.65, 128), "NL", None), "belgium-roads": ((2.4, 51.6, 150), "BE", None), "thailand-roads": ((97.2, 20.6, 50), "TH", None), "spain-provinces": ((-9.4, 43.9, 60), "ES PT FR", None), "spain-roads": ((-9.4, 43.9, 60), "ES PT FR", "spain-provinces"), "peru-provinces": ((-81.4, 0.1, 50), "PE EC CO BR BO CL", None), "japan-prefectures": ((122.6, 45.8, 42), "JP", None), "japan-phone": ((122.6, 45.8, 42), "JP", "japan-prefectures"), "brazil-phone": (BR, "BR", "brazil-states"), "brazil-states": (BR, "BR", None), "mexico-phone": (MX, "MX", "mexico-states"), "mexico-states": (MX, "MX", None), "spain-phone": ((-9.4, 43.9, 60), "ES", None),
    "vietnam-phone-old": (VN, "VN", "vietnam-provinces"), "vietnam-provinces": (VN, "VN", None), "india-languages": ((68, 37.2, 24), "IN", "IN"), "india-poles": ((68, 37.2, 24), "IN", "IN"), "indonesia-poles": ((95, 6, 24), "ID", None), "indonesia-provinces": ((95, 6.1, 40), "ID", None), "indonesia-kabupaten": ((95, 6.1, 40), "ID", "indonesia-provinces"), "indonesia-clues": ((95, 6.1, 40), "ID", None), "india-clues": ((68, 37.2, 24), "IN", "IN"), "australia-clues": ((112.8, -9.8, 20), "AU", None), "malaysia-roads": ((99.6, 7.45, 80), "MY", None), "taiwan-poles": ((119.2, 25.5, 165), "TW", None), "romania-phone": ((20.1, 48.4, 88), "RO", None), "bulgaria-roads": ((22.3, 44.3, 105), "BG", None), "hungary-roads": ((16.0, 48.65, 98), "HU", None), "serbia-phone": ((18.7, 46.3, 108), "RS", None), "slovenia-phone": ((13.35, 46.9, 200), "SI", None), "estonia-roads": ((21.7, 59.75, 150), "EE", None), "bosnia-phone": ((15.7, 45.3, 155), "BA", None), "montenegro-phone": ((18.4, 43.6, 250), "ME", None), "macedonia-phone": ((20.4, 42.4, 220), "MK", None), "lithuania-phone": ((20.9, 56.5, 130), "LT", None), "latvia-roads": ((20.9, 58.15, 115), "LV", None), "cambodia-roads": ((102.1, 14.95, 125), "KH", None), "srilanka-phone": ((79.4, 9.95, 190), "LK", None), "bangladesh-phone": ((88.0, 26.65, 130), "BD", None), "nepal-phone": ((79.9, 30.6, 130), "NP", None), "bhutan-phone": ((88.6, 28.45, 300), "BT", None), "laos-phone": ((99.9, 22.65, 82), "LA", None), "chile-roads": ((-73.75, -31.95, 59), "CL", None), "south-korea-phone": ((125.0, 38.75, 95), "KR", None), "philippines-provinces": ((116.7, 21.2, 60), "PH", None), "japan-poles": ((128.4, 45.7, 42), "JP", "JP")}

# ---------------------------------------------------------------- sources
def names(f, *keys): # name -> geometry, all parts together
    o = collections.defaultdict(list)
    for x in rd(f):
        if not x["geometry"]: continue
        for k in keys:
            n = x["properties"].get(k)
            if n: o[fold(str(n))].append(shape(x["geometry"])); break
    return o
MAR, REG, LAKE, PARK, COUNTRY = names("ne_dl/ne_10m_geography_marine_polys.geojson", "name"), names("ne_dl/ne_10m_geography_regions_polys.geojson", "NAME"), names("geo_dl/ne_10m_lakes.geojson", "name"), names("ne_dl/ne_10m_parks_and_protected_lands_area.geojson", "name"), names("geo_dl/ne_10m_admin_0_countries.geojson", "NAME", "name", "ADMIN")
RIV = names("geo_dl/rivers.geojson", "name"); RIVB = [names("ne_dl/ne_10m_rivers_north_america.geojson", "name"), names("ne_dl/ne_10m_rivers_europe.geojson", "name")]
ADM = {f["properties"]["iso_3166_2"]: (f["properties"]["name"], shape(f["geometry"]).buffer(0)) for f in rd("poles/src/adm1.geojson")}; ZAF = {f["properties"]["shapeName"]: shape(f["geometry"]).buffer(0) for f in rd("dl_zaf/adm1.geojson")}
CC = set(" ".join(p[1] for p in PAGES.values()).split()); GN = collections.defaultdict(lambda: collections.defaultdict(list))
for l in open(os.path.join(W, "gn_dl/c500/cities500.txt"), encoding="utf-8"):
    f = l.rstrip("\n").split("\t")
    if f[8] not in CC or f[7] in ("PPLH", "PPLQ", "PPLW"): continue
    r = (f[1], float(f[5]), float(f[4]), int(f[14] or 0), f[10], f[7] == "PPLX"); have = set()
    for i, n in enumerate([f[1], f[2], *f[3].split(",")]):
        k = fold(n)
        if k and k not in have: have.add(k); GN[f[8]][k].append((*r, i > 1))

SMALL = {} # every place and gate of a country, only for names the list above does not have
def small(c):
    if c not in SMALL:
        SMALL[c] = o = collections.defaultdict(list); fn = os.path.join(W, {"ZA": "gn_dl/za/ZA_small.txt", "US": "gn_dl/us/US_small.txt", "NO": "gn_dl/no/NO_small.txt", "ES": "gn_dl/es/ES_small.txt", "PE": "gn_dl/pe/PE_small.txt"}.get(c, "-"))
        for l in open(fn, encoding="utf-8") if os.path.exists(fn) else []:
            f = l.rstrip("\n").split("\t")
            for i, n in enumerate(dict.fromkeys(fold(x) for x in [f[1], f[2], *f[3].split(",")])):
                if n: o[n].append((f[1], float(f[5]), float(f[4]), int(f[14] or 0), f[10], f[7] == "PPLX" or f[6] != "P", i > 1))
    return SMALL[c]

# ---------------------------------------------------------------- names that need a hand. value: a function of the page, or False = not a place
class Page: pass
reg = lambda *n: lambda p: p.area([g for x in n for g in REG[fold(x)]])
mar = lambda *n: lambda p: p.area([g for x in n for g in MAR[fold(x)]])
MED = ("Mediterranean Sea", "Balearic Sea", "Alboran Sea", "Golfe du Lion", "Ligurian Sea", "Tyrrhenian Sea", "Ionian Sea", "Adriatic Sea"); ATL = ("North Atlantic Ocean", "Bay of Biscay", "English Channel", "Gulf of Maine", "Bay of Fundy", "Massachusetts Bay", "Long Island Sound", "Delaware Bay", "Chesapeake Bay", "Albemarle Sound", "Pamlico Sound", "Sargasso Sea")
PAC = ("North Pacific Ocean", "San Francisco Bay", "Monterey Bay", "Salish Sea", "Golfo de Tehuantepec", "Sea of Okhotsk", "Bering Sea", "Sea of Japan", "Shelikhova Gulf", "Uda Bay", "Tatar Strait", "Gulf of Sakhalin", "Kronotskiy Gulf", "Karaginskiy Gulf", "Gulf of Kamchatka", "Gulf of Anadyr'"); MEX = ("Gulf of Mexico", "Bahía de Campeche", "Lake Pontchartrain")
coast = lambda *n: lambda p: p.shore([g for x in n for g in MAR[fold(x)]])  # "along the Mediterranean coast": the line where the land of this map meets the sea. The sea itself is mar(...)
lake = lambda *n: lambda p: p.area([g for x in n for g in LAKE[fold(x)]])
park = lambda *n: lambda p: p.area([g for x in n for g in PARK[fold(x)]])
land = lambda *n: lambda p: p.area([g for x in n for g in COUNTRY[fold(x)]])
adm = lambda *k: lambda p: p.area([ADM[x][1] for x in k])
def riv(*n): return lambda p: p.line([g for x in n for s in (RIV, *RIVB) for g in s.get(fold(x), [])])
spot = lambda lon, lat, km=0: lambda p: p.spot(lon, lat, km)
item = lambda s: lambda p: s
sib = lambda *n: lambda p: p.states(n)
town = lambda n: lambda p: p.town(n, None)[0]

NA = {"Rockies": reg("ROCKY MOUNTAINS"), "Rocky Mountains": reg("ROCKY MOUNTAINS"), "Appalachians": reg("APPALACHIAN MTS."), "Great Plains": reg("GREAT PLAINS"), "Plains": reg("GREAT PLAINS"), "Cascades": reg("CASCADE RANGE"), "Black Hills": reg("Black Hills"),
      "Gulf": mar("Gulf of Mexico"), "Gulf of Mexico": mar("Gulf of Mexico"), "Gulf coast": coast(*MEX), "Pacific": mar("North Pacific Ocean"), "Pacific coast": coast(*PAC), "Atlantic": mar("North Atlantic Ocean"), "Caribbean": mar("Caribbean Sea"),
      "Lake Superior": lake("Lake Superior"), "Lake Michigan": lake("Lake Michigan"), "Lake Huron": lake("Lake Huron"), "Lake Winnipeg": lake("Lake Winnipeg"), "Hudson Bay": mar("Hudson Bay"), "Lake Pontchartrain": mar("Lake Pontchartrain"),
      "Rio Grande Valley": spot(-98.0, 26.2, 60), "Connecticut River": riv("Connecticut"), "Hudson": riv("Hudson"), "Delmarva Peninsula": spot(-75.6, 38.5, 100), "Bighorn Mountains": spot(-107.2, 44.4, 75), "Cape Cod": spot(-70.2, 41.8, 35), "Outer Banks": spot(-75.6, 35.4, 60),
      "Yellowstone": park("Yellowstone"), "Grand Teton": park("Grand Teton"), "Glacier National Park": park("Glacier"), "Everglades": park("Everglades"), "Mississippi Delta": spot(-90.7, 33.6, 90), "Olympic Peninsula": spot(-123.7, 47.8, 65),
      "New England": sib("Maine", "New Hampshire", "Vermont", "Massachusetts", "Rhode Island", "Connecticut"), "Canada": land("Canada"), "Alaska": land("United States of America") }  # Alaska: only for a map of Canada, a page with the state itself needs its own entry
MISS = riv("Mississippi")
def like(key, n): # the same place as on another page, moved to the projection of this one. Works without the downloads
    def f(p):
        v = js(f"places/{key}.js")["all"][n]; (a, b, s), (c, d, t) = PAGES[key][0], PAGES[p.key][0]; k = t / s; dx, dy = (a - c) * t, (merc(d) - merc(b)) * t; xy = lambda x, y: (num(x * k + dx), num(y * k + dy))
        if isinstance(v, list): return [*xy(*v[:2]), *(num(r * k) for r in v[2:])]
        o = {r: re.sub(r"(-?[\d.]+),(-?[\d.]+)", lambda m: "%s,%s" % xy(float(m[1]), float(m[2])), v[r]) for r in ("d", "l") if r in v}; o["x"], o["y"] = xy(v["x"], v["y"]); return o
    return f
ID_WORDS = {w: False for w in "Utara Selatan Barat Timur Tengah Tenggara Kota Kabupaten Kab Kec Kecamatan Kelurahan Desa Indonesian Half Point So Southeast".split()}
HAND = {
    "switzerland-cantons": {"Basels": item("canton/BS canton/BL"), "Appenzells": item("canton/AI canton/AR"), "Rhine": riv("Rhein", "Rhine"), "Lake Lucerne": lake("Vierwaldstättersee") if LAKE.get(fold("Vierwaldstättersee")) else spot(8.45, 46.99, 14), "Lake Zug": spot(8.49, 47.13, 6), "Lake Constance": lake("Bodensee"), "Biel/Bienne": town("Biel")},
    "germany-districts": {"Lake Constance": lake("Bodensee"), "North Sea": mar("North Sea"), "Netherlands": land("Netherlands"), "Luxembourg": land("Luxembourg"), "Austria": land("Austria"), "Czechia": land("Czechia"), "Black Forest": spot(8.2, 48.2, 60), "Sauerland": spot(8.15, 51.25, 38), "Lower Rhine": spot(6.45, 51.6, 32), "Ruhr": spot(7.2, 51.5, 32),
        "Oberpfalz": spot(12.1, 49.35, 48), "Saterland": spot(7.72, 53.08, 9), "Harz": reg("Harz"), "Neustadt": spot(8.21, 47.91), "Stadt Titisee-Neustadt": spot(8.21, 47.91), "Lkr. Breisgau-Hochschwarzwald": item("district/D08315"), "Hamburg": sib("Hamburg"), "Bremen": sib("Bremen"),
        "French": False, "Danish": False},
    "canada-signs": {**NA, "Northwest Territories": item("sign/NT"), "B.C.": item("sign/BC"), "Trans-Canada": False, "Atlantic provinces": item("sign/NB sign/NS sign/PE sign/NL"), "Nunavut": sib("Nunavut")},
    "canada-provinces": {**NA, "Alaska": spot(-142.5, 65), "Labrador": reg("LABRADOR")},
    "usa-signs": {"George Washington": False, "Old Man of the Mountain": False, "North Star": False, "Big Dipper": False, "R.I": item("sign/RI"), "R.I.": item("sign/RI"), "Keystone State": item("sign/PA"), "Beehive State": item("sign/UT")},
    "usa-states": {**NA, "Alaska": item("state/AK"), "Mississippi": item("state/MS"), "New York City": town("New York City")},
    "usa-highways": {**NA, "Washington": spot(-77.02, 38.9), "New York": spot(-73.95, 40.72), "West Coast": coast(*PAC), "East Coast": coast(*ATL), "the South": False, "Santa Fe Trail": False, "Lincoln Highway": item("us/30"), "Cove Fort, UT": spot(-112.58, 38.6), "Highgate, VT": spot(-73.09, 45.0), "Yellowstone, WY": park("Yellowstone"), "White Mountains": spot(-71.4, 44.2, 45), "Wellesley Island, NY": spot(-76.02, 44.32), "Sault Ste. Marie, MI": spot(-84.35, 46.5), "Coeur d'Alene, ID": spot(-116.78, 47.68), "Fond du Lac, WI": spot(-88.45, 43.77), "Yellowstone": park("Yellowstone"), "Kansas City": spot(-94.58, 39.1)},
    "usa-plates": {**{w: False for w in "White Black Blue Green Red Yellow Gold Purple Turquoise Orange Light Dark Pale Gray Cream Strong Rays Plates Plate Front Back Old New Old Bars Colors Pictures Only Look Start Then Both Tap Still Before Many Not None Since Until From Nearly Round Small Thin Jagged Head Abraham Lincoln January February March April May June July August September October November December Atlantic Another Issued Replaces Everywhere Photos DodgeCaravan17 Jaycarlcooper".split()}, "BY-SA": False, "Street View": False, "Liberty Bell": False, "Abraham Lincoln": False, "State Capitol": False, "Mount Rushmore": item("plate/SD"), "Mount Rainier": item("plate/WA")},
    "usa-phone": {**{w: False for w in "Call Big Finish Start States Only Panhandle Number Codes Find Count Tiny Highlight Name So Ignore Here Behind Southwest If".split()}, **{n: like("usa-highways", o) for n, o in {"Cascades": "Cascades", "Canada": "Canada", "Lake Michigan": "Lake Michigan", "Lake Huron": "Lake Huron", "Outer Banks": "Outer Banks", "Cape Cod": "Cape Cod", "Pacific": "Pacific coast", "Mississippi River": "the Mississippi", "New England": "New England"}.items()},
        "Alaska": item("all/907"), "Hawaii": item("all/808"), "Mexico": spot(-105, 31.2), "Washington DC": spot(-77.02, 38.9), "New York City": spot(-73.95, 40.72), "Upper Peninsula": item("all/906"), "Long Island": item("all/516 all/631"), "Florida Keys": spot(-81.1, 24.8, 70), "Cape Canaveral": spot(-80.6, 28.45), "Chesapeake Bay": spot(-76.25, 38.1, 75), "Tampa Bay": spot(-82.55, 27.75, 22), "Golden Gate": spot(-122.478, 37.819),
        "Silicon Valley": spot(-122.0, 37.35, 20), "Monterey Bay": spot(-121.95, 36.8, 22), "San Fernando Valley": spot(-118.45, 34.22, 14), "San Gabriel Valley": spot(-118.0, 34.09, 16), "Orange County": item("all/714 all/949"), "Hudson Valley": item("all/845"), "Lake Erie": spot(-81.2, 42.2, 110), "Lake Ontario": spot(-77.8, 43.65, 105), "Manhattan": item("all/212"), "Brooklyn": spot(-73.95, 40.65), "Queens": spot(-73.8, 40.72), "The Bronx": spot(-73.87, 40.85)},
    "norway-highways": {"Norway": False, "Tjeldsund": spot(16.57, 68.6), "Ifjord": spot(27.12, 70.46), "Mjøsbrua": spot(10.68, 60.93), "Fodnes": spot(7.38, 61.15), "Tyin": spot(8.2, 61.22), "Krutvatn": spot(14.47, 65.69), "Gäddede": spot(14.09, 64.51), "Graddis": spot(15.75, 66.76), "Gievdneguoika": spot(23.55, 69.2), "Bjørnfjell": spot(18.1, 68.44), "Umbukta": spot(14.58, 66.15), "Storlien": spot(12.12, 63.31), "Nordkapp": spot(25.78, 71.17),
        "Lofoten": spot(13.9, 68.15, 60), "Vesterålen": spot(15.3, 68.8, 45), "Senja": spot(17.3, 69.3, 30), "Hardangervidda": spot(7.5, 60.1, 45), "Hardanger": spot(6.5, 60.3, 40), "Setesdal": spot(7.6, 59.1, 45), "Numedal": spot(9.1, 60.1, 45), "Gudbrandsdalen": spot(9.9, 61.6, 55), "Rondane": spot(9.8, 61.9, 25), "Valdresflye": spot(8.8, 61.4, 15), "Sognefjellet": spot(7.95, 61.56, 15), "Trollstigen": spot(7.67, 62.46), "Atlantic Road": item("m/64"), "North Cape": spot(25.78, 71.17), "Varanger": spot(29.7, 70.3, 55), "Finnmark": spot(24.8, 69.8, 150), "Oslofjord": spot(10.6, 59.4, 35), "Telemark": spot(8.6, 59.4, 60), "Vestfold": spot(10.2, 59.25, 30), "Trøndelag": spot(11.0, 64.0, 110), "Nordland": spot(14.5, 67.0, 150),
        "Sweden": land("Sweden"), "Finland": land("Finland"), "Russia": land("Russia"), "Russian border": spot(30.2, 69.66)},
    "south-africa-highways": {"Nxuba": spot(25.619, -32.164), "Karoo": reg("Great Karroo", "Northern Karroo"), "Garden Route": spot(22.9, -33.98, 75), "Kruger Park": spot(31.5, -23.9, 95), "Little Karoo": spot(21.6, -33.6, 70), "Punda Maria Gate": spot(31.01, -22.74), "Pafuri Gate": spot(31.04, -22.4), "Orpen Gate": spot(31.39, -24.48), "Paul Kruger Gate": spot(31.49, -24.98), "Numbi Gate": spot(31.2, -25.16), "Kosi Bay": spot(32.83, -26.9), "Maseru Bridge": spot(27.46, -29.3), "Kenton-on-Sea": spot(26.67, -33.68),
        "Mata Mata": spot(20.0, -25.77), "Lambert's Bay": spot(18.31, -32.09), "Skilpadshek": spot(25.71, -25.28), "Gouritsmond": spot(21.88, -34.34), "Prince Alfred Pass": spot(23.16, -33.78), "McCarthy's Rest": spot(22.62, -26.2), "Chuenespoort": spot(29.47, -24.25), "Komani": spot(26.87, -31.9), "Nakop": spot(20.0, -28.09), "Crocodile Bridge": spot(31.89, -25.36), "Goudini": spot(19.31, -33.65), "Zululand": spot(31.6, -28.2, 70), "Kalahari": reg("KALAHARI DESERT"), "Indian Ocean": mar("Indian Ocean", "INDIAN OCEAN"), "West Coast": spot(18.1, -32.6, 80), "Cape provinces": sib("Western Cape", "Eastern Cape", "Northern Cape"),
        "Namibia": land("Namibia"), "Botswana": land("Botswana"), "Mozambique": land("Mozambique"), "Lesotho": land("Lesotho"), "Eswatini": land("eSwatini"), "Zimbabwe": land("Zimbabwe")},
    "india-languages": {"Barak Valley": item("bn/bk") , "Bengal": sib("West Bengal", "Tripura"), "Goa": sib("Goa"), "Bangladesh": land("Bangladesh"), "Assamese": False, "India": False, "Tibetan": False, "Veng": False},
    "india-poles": {"Arunachal": sib("Arunachal Pradesh")},
    "brazil-phone": {"Juazeiro do Norte": town("Juazeiro do Norte"), "Brazil": False},
    "mexico-phone": {**NA, "Los Cabos": spot(-109.8, 23.0, 25), "Baja California peninsula": reg("BAJA CALIFORNIA"), "Yucatán peninsula": reg("PEN. DE YUCATÁN"), "Isthmus of Tehuantepec": spot(-94.9, 16.9, 75), "US": spot(-105, 32.4), "Mexico": False, "Mexico City": spot(-99.13, 19.43)},
    "mexico-states": {**NA, "Baja Californias": item("state/BC state/BCS"), "Texas": spot(-99.3, 30.2), "Guatemala": land("Guatemala"), "US": spot(-105, 32.4), "Boojum": False, "Mexico": False, "MEXICO": False},
    "vietnam-phone-old": {"China": land("China"), "Laos": land("Laos"), "Hạ Long Bay": spot(107.15, 20.8, 28), "Mekong Delta": reg("Mekong Delta"), "Saigon": spot(106.69, 10.78), "Hanoi": spot(105.85, 21.03), "Ho Chi Minh City": spot(106.69, 10.78)},
    "vietnam-provinces": {"China": land("China"), "Laos": land("Laos"), "Cambodia": land("Cambodia"), "Vietnam": False},
    "indonesia-poles": {"Java": reg("JAVA"), "Sumatra": reg("SUMATRA"), "Kalimantan": adm("ID-KI", "ID-KB", "ID-KT", "ID-KS"), "Sulawesi": reg("SULAWESI"), "Papua": adm("ID-PA", "ID-PB"), "Maluku islands": adm("ID-MA", "ID-MU"), "North and West Sumatra": adm("ID-SU", "ID-SB"), "Sampit": spot(112.95, -2.53)},
    "indonesia-provinces": {**ID_WORDS, "Jabar": item("province/JB"), "Kalteng": item("province/KT"), "Sulsel": item("province/SN"), "Lake Toba": lake("Danau Toba") if LAKE.get(fold("Danau Toba")) else spot(98.85, 2.6, 38), "Malaysia": land("Malaysia"), "Singapore": spot(103.82, 1.35), "Borneo": reg("BORNEO"), "Mentawai": spot(99.2, -2.1, 95), "Nusantara": spot(116.7, -0.97), "Tidore": spot(127.4, 0.68), "Street View": False, "Indonesia": False},
    "indonesia-kabupaten": {**ID_WORDS, "Toraja": item("kabupaten/tanatoraja kabupaten/torajautara"), "Mentawai": item("kabupaten/kepulauanmentawai"), "Muaradua": spot(104.07, -4.53), "Java": reg("JAVA"), "Lake Toba": lake("Danau Toba") if LAKE.get(fold("Danau Toba")) else spot(98.85, 2.6, 38), "Bromo": spot(112.95, -7.94), "Semeru": spot(112.92, -8.11), "Brantas": spot(112.0, -7.75, 45), "Street View": False, "Indonesia": False},
    "philippines-provinces": {**{w: False for w in "Norte Sur Occidental Oriental Cell Landline Named Spanish Phone Philippines Signs So Ca Ba La Que Mi Ma Ro Pa Sar Gen Santos Eleven Point".split()}, "Street View": False, "Malaysia": land("Malaysia"), "Visayas": item("region/R6 region/NIR region/R7 region/R8"), "Compostela Valley": item("province/COM"), "Maguindanao": item("province/MGN province/MGS"), "Agusan": item("province/AGN province/AGS"), "Surigao": item("province/SUN province/SUR"), "Davao": item("province/COM province/DAV province/DAS province/DVO province/DAO"),
        "Taal Lake": spot(121.0, 14.0, 9), "Laguna de Bay": spot(121.25, 14.38, 17), "Lake Lanao": spot(124.27, 7.88, 10), "Manila Bay": spot(120.77, 14.52, 20), "Mayon": spot(123.685, 13.257), "Boracay": spot(121.925, 11.97), "Trece Martires": spot(120.867, 14.281)},
    "japan-poles": {"Japan": False, "NTT": False, "Kanto": adm("JP-08", "JP-09", "JP-10", "JP-11", "JP-12", "JP-13", "JP-14"), "Amami": reg("Amami"), "Fuji river": spot(138.5, 35.3, 18), "Kyushu": reg("KYUSHU", "KYÜSHÜ")},
}
_JP = {**{w: False for w in "Japan Mountain Hill Luck Shrine River Island Large Cities Signs Click Korea Ministry National Land Numerical Kanji".split()}, "Sea of Japan": mar("Sea of Japan") if MAR.get(fold("Sea of Japan")) else spot(135.5, 38.5, 180),
    "Pacific": spot(143.5, 36.0, 150), "Inland Sea": spot(133.6, 34.2, 60), "Mount Fuji": spot(138.73, 35.36), "Mount Aso": spot(131.1, 32.88), "Lake Biwa": spot(136.1, 35.25, 28), "Hokuriku": spot(136.7, 36.7, 80), "Noto": spot(137.0, 37.3, 35), "Noto peninsula": spot(137.0, 37.3, 35),
    "Sado": spot(138.4, 38.05, 30), "Oki Islands": spot(133.2, 36.2, 25), "Tokara Islands": spot(129.7, 29.6, 60), "Miyakojima": spot(125.3, 24.8), "Ishigaki": spot(124.2, 24.4), "Higashi-Hiroshima": spot(132.74, 34.43), "Hitachiota": spot(140.53, 36.54), "Sotogahama": spot(140.64, 41.04), "Rankoshi": spot(140.53, 42.81), "Nikko": spot(139.6, 36.75), "Ise": spot(136.71, 34.49)}
HAND["japan-phone"] = {**_JP, "Yoshino": spot(135.86, 34.4), "Tohoku": adm("JP-02", "JP-03", "JP-04", "JP-05", "JP-06", "JP-07"), "Chugoku": adm("JP-31", "JP-32", "JP-33", "JP-34", "JP-35"), "Shikoku": adm("JP-36", "JP-37", "JP-38", "JP-39"), "Kyushu": adm("JP-40", "JP-41", "JP-42", "JP-43", "JP-44", "JP-45", "JP-46")}
HAND["japan-prefectures"] = {**_JP, "Kyushu": item("region/kyushu")}
HAND["world"] = {**{w: False for w in "Europe America Seat By Built Coat Arc Name Last Click Write Spread Tiny Twelve Monaco's Once".split()}, "United Nations": False,
    "Caribbean": mar("Caribbean Sea"), "Pacific": mar("South Pacific Ocean", "North Pacific Ocean"), "Indian Ocean": mar("INDIAN OCEAN"), "Caspian Sea": mar("Caspian Sea") if MAR.get(fold("Caspian Sea")) else lake("Caspian Sea"), "Andes": reg("ANDES"), "Alps": reg("ALPS"), "Borneo": reg("BORNEO"), "Congo basin": reg("CONGO BASIN"),
    "Vatican": item("country/VA"), "Holland": item("country/NL"), "Burma": item("country/MM"), "Scandinavia": item("country/DK country/NO country/SE"), "Baltic states": item("country/EE country/LV country/LT"), "British Isles": item("country/GB country/IE"), "Benelux": item("country/BE country/NL country/LU"), "Central America": item("country/GT country/BZ country/HN country/SV country/NI country/CR country/PA"),
    "French Guiana": spot(-53.1, 4.0, 160), "the Cape": spot(18.45, -34.2), "East Jerusalem": spot(35.24, 31.79), "Jerusalem": spot(35.22, 31.78),
    **{n: spot(x, y) for n, x, y in [("Casablanca", -7.6, 33.6), ("Lagos", 3.4, 6.45), ("Douala", 9.7, 4.05), ("Malabo", 8.78, 3.75), ("Dar es Salaam", 39.28, -6.8), ("Istanbul", 28.97, 41.01), ("Tel Aviv", 34.78, 32.08), ("Almaty", 76.9, 43.24), ("Karachi", 67.0, 24.86), ("Delhi", 77.21, 28.65),
        ("Shanghai", 121.47, 31.23), ("Yangon", 96.16, 16.8), ("Nusantara", 116.7, -0.97), ("Toronto", -79.38, 43.65), ("Montreal", -73.57, 45.5), ("Belize City", -88.19, 17.5), ("Guayaquil", -79.9, -2.19), ("Rio", -43.2, -22.9), ("São Paulo", -46.63, -23.55), ("Sydney", 151.2, -33.87), ("Melbourne", 144.96, -37.81), ("Auckland", 174.76, -36.85)]}}
HAND["world-lines"] = {**{w: False for w in "Everywhere Here Special Look Compare Street View Dashes Solid White Yellow Both Common Painted Color Longer Smaller Small Much Very Three Between Not One Mostly They Nothing Found Shorter Clearly".split()}, "Street View": False,
    "Europe": False, "Africa": False, "South America": False, "Americas": False, "North America": False, "Central America": False, "Middle East": False, "Asia": False, "Southeast Asia": False, "East Asia": False, "South Korea": item("mid/KR"), "Emirates": item("mid/AE"), "Gulf": False}
HAND["world-writing"] = {**{w: False for w in "Welsh Irish Spanish Portuguese French Dutch German Russian Catalan Basque Turkish Cyrillic English Tamil Greek Hebrew Arabic Georgian Czech Slovak Swedish Hangs Curves Wedges Lines Joined Square Round Count Rarely Behind Streets Small Same One Other No None Often Like If Tiny Thai Circles Simple Δ Λ Fewer Nordic Vietnamese Commas İ Otherwise Nowhere Str Sk Cd Odos Starts Jl Jln Đ Mw Scripts Do Longer".split()}, "Street View": False, "Europe": False, "Middle East": False, "Central Asia": False, "Central Europe": False, "Western Europe": False, "Southeastern Europe": False, "Eastern Europe": False, "Northern Europe": False, "Southeast Asia": False, "East Asia": False, "South Asia": False, "Asia": False, "Latin America": False,
    "Korea": item("script/KR"), "Czechia": item("script/CZ"), "Baltic states": item("script/EE script/LV script/LT"), "Wales": spot(-3.8, 52.3, 95), "Riga": spot(24.1, 56.95), "Kigali": spot(30.06, -1.95), "Faroe Islands": item("script/FO"), "São Tomé": item("script/ST")}
HAND["world-plates"] = {**{w: False for w in "Yellow Orange Green Turquoise Red Blue Black White Reddish Pale Long Short Small Two Three Strip Strips Bar Dark None No Cyrillic Lao Arabic Greek Portuguese Spanish Devanagari Dzongkha Count Both Shape Vans New Normal Cars Motorcycles Rarely Canals Fields Arab Nobody Together Near".split()}, "Street View": False, "Europe": False, "Asia": False, "South Asia": False, "Latin America": False, "America": False,
    "Alps": spot(9.5, 46.6, 260), "Andes": spot(-70, -20, 900), "New Jersey": spot(-74.5, 40.1, 120)}
HAND["world-poles"] = {**{w: False for w in "Yellow Black Pink Red White Dark Blue Metal Wood Wooden Concrete Round Square Flat Tall Thin Thick Large Small Tiny Short Long Narrow Wide Straight Slanted Plain Raw Crooked Single One Two Three Holes Hole Hooks Hook Arms Ladder Ladders Lattice Trident Triangle Top Band Bands Stripes Steps Shallow Color Colors Count Which Look Look Some Others Most Often Sometimes Only Never Not Also Like Called Alone On In If At Do Does How Seen Every Everything Easy Medium Hard Leave Then The They There This Pole Poles Stobie Slanted Insulators Paint Photos A An And".split()}, "Street View": False, "EU": False, "Europe": False, "Asia": False, "Latin America": False, "America": False, "Africa": False,
    "Sarawak": spot(113.5, 2.6, 200), "South Australia": spot(135.5, -30.5, 200), "California": spot(-119.5, 37, 200)}
HAND["world-bollards"] = {**{w: False for w in "White Red Yellow Orange Black Round Flat Slanted Short Thin Thick Small Square Tall Two Three One Dark Gray Bollard Bollards Bollards' Concrete Stone Light Reflector Board Nordic Cars Look Towns Only Otherwise Very Many Often Others Some Near On No None Also Like Almost Large Count Straight Seen Color Made Reflectors Spanish Easy Medium Hard Shape Is Where Leave Then The".split()}, "Street View": False, "Europe": False, "Southern Europe": False, "South America": False, "Asia": False, "Africa": False, "America": False, "southern Africa": False,
    "Baltic states": item("easy/EE easy/LV easy/LT"), "Baltic": item("easy/EE easy/LV easy/LT"), "Scandinavia": item("easy/DK easy/NO easy/SE"), "Scandinavian": item("easy/DK easy/NO easy/SE"), "Borneo": spot(114, 0.5, 260), "Alberta": spot(-114.5, 54.5, 200), "Faroe Islands": item("easy/FO")}
HAND["world-codes"] = {**{w: False for w in "Often Also Next Nearly Deutschland España Confoederatio Helvetica Hrvatska Eesti Ísland Zuid-Afrika Dutch Khmer Republika Srbija Makedonija Used Companies Trust Several Start Read Each Both Tiny Southeastern Endings Look-alikes Vans".split()}, **{w: False for w in ("Europe", "Asia", "Africa", "North America", "South America", "Latin America", "Oceania", "East Asia", "Southeast Asia", "Middle East", "Pacific")}, "Alps": reg("ALPS"), "Baltic states": item("end/EE end/LV end/LT"), "Scandinavia": item("end/DK end/NO end/SE"), "Yugoslavia": False, "Czechoslovakia": False, "Vatican": item("end/VA"), "Great Britain": item("end/GB"), "Iberian Peninsula": item("end/ES end/PT"), "Los Angeles": spot(-118.24, 34.05), "Catalunya": spot(1.6, 41.8, 90)}
HAND["world-chevrons"] = {**{w: False for w in "White Red Yellow Orange Black Blue Arrow Arrows Square Tall Long One Two Three Board Boards Border Tip Gap Color Colors Curve Curves Sign Signs Speed Old New Often Only Most Mostly Nearly Every Sharp Look Three Four At Do In On From The Next Up More Easy Pairs All Start Then Around Same Hardly Several Other Others Nordic Valais Never".split()}, "Street View": False, "Europe": False, "Asia": False, "Africa": False, "Oceania": False, "South America": False, "North America": False, "Americas": False, "Southeast Asia": False, "southern Africa": False, "Southern Africa": False, "Edge": False,
    "Baltic states": item("all/EE all/LV all/LT"), "Balkans": spot(20.5, 43, 330), "Alps": spot(9.5, 46.6, 260), "Valais": spot(7.6, 46.2, 45), "Québec": spot(-72, 50, 500), "Bosnia": item("all/BA"), "Emirates": item("all/AE")}
_RN = {w: False for w in "Look Start Then Clockwise Counterclockwise Left Between Also Numbers Only Around About Newer Motorways Roads Road The This East From In One Two Thai Ireland Poland Finland Thailand UK Midlands R N M A B".split()}
for _k in ("ireland", "britain", "poland", "finland", "thailand", "new-zealand", "iceland"): HAND[_k + "-roads"] = dict(_RN)
HAND["ireland-roads"].update({"Clare": spot(-8.98, 52.85, 40)}); HAND["finland-roads"].update({"Lapland": item("1/9"), "Arctic": False}); HAND["thailand-roads"].update({"Cambodia": land("Cambodia")})
HAND["britain-roads"].update({"Wales": spot(-3.8, 52.3, 95), "England": spot(-1.5, 52.6, 190), "Scotland": item("1/7 1/8 1/9"), "Pennines": spot(-2.1, 54.2, 60), "Northern Ireland": spot(-6.7, 54.62, 60)})
_PH = {w: False for w in "One After Every Only Everywhere The This Area Numbers New Since Mobile Landline Signs Down Top South Complete Everything Two Four Where Around Also On Up You Tel Turkey Thailand Germany France Italy German Italian Code Codes Close Europe Asia Most".split()}
for _k in ("turkey", "thailand", "germany", "france", "italy"): HAND[_k + "-phone"] = dict(_PH)
HAND["turkey-phone"].update({"Black Sea": mar("Black Sea"), "Sea of Marmara": mar("Sea of Marmara"), "Aegean": mar("Aegean Sea"), "Cappadocia": spot(34.8, 38.65, 60), "Thrace": spot(27.3, 41.3, 60)})
HAND["thailand-phone"].update({"Malaysia": land("Malaysia")})
HAND["germany-phone"].update({"Rhine": riv("Rhein"), "Ruhr": spot(7.2, 51.48, 40), "Alps": reg("ALPS"), "Bavaria": spot(11.5, 49.0, 130), "Schleswig-Holstein": spot(9.8, 54.2, 85), "Saarland": spot(6.95, 49.4, 32)})
HAND["france-phone"].update({"Corsica": spot(9.1, 42.15, 60), "Alps": reg("ALPS"), "Mediterranean": mar(*MED), "Mediterranean coast": coast(*MED), "Atlantic": mar("North Atlantic Ocean"), "Atlantic coast": coast(*ATL), "Brittany": spot(-2.9, 48.2, 90), "Normandy": spot(0.1, 49.0, 95), "Loire": riv("Loire")})
HAND["france-departments"] = {**_PH, **{w: False for w in "Martinique Réunion Northeast Southeast Yellow Each Corsican Some Fields Flat Tiny Old High Long Large Small Hardly Without Seen Welcome Look Next Start Choose Come Click Postal Street\\ View Catalan All D".replace("\\ ", "~").split()}, "Corsica": item("region/cor"), "Alps": reg("ALPS"), "High Alps": reg("ALPS"), "Pyrenees": reg("PYRENEES"), "Mediterranean": mar(*MED), "Channel": mar("English Channel"), "Atlantic": mar("North Atlantic Ocean"),
    "Loire": riv("Loire"), "Loire and Haute-Loire": item("department/42 department/43"), "Rhône": riv("Rhône"), "Rhine": riv("Rhein"), "Champagne": spot(4.2, 48.95, 60), "Alsace": item("department/67 department/68"), "Provence": spot(5.8, 43.8, 80), "England": spot(0.9, 51.1, 45), "Omaha Beach": spot(-0.87, 49.37), "Mont-Saint-Michel": spot(-1.511, 48.636), "La Défense": spot(2.238, 48.892), "Stade de France": spot(2.360, 48.924),
    "Mont Blanc": spot(6.865, 45.833), "Lake Geneva": spot(6.5, 46.45, 25), "Geneva": spot(6.143, 46.204), "Andorra": land("Andorra"), "Spain": land("Spain"), "Italy": land("Italy"), "Belgium": land("Belgium"), "Germany": land("Germany"), "Luxembourg": land("Luxembourg"), "Swiss": land("Switzerland"), "Belgian": land("Belgium")}
HAND["italy-phone"].update({"Sardinia": item("2/70 2/78 2/79"), "Sicily": item("2/90 2/91 2/92 2/93 2/94 2/95"), "Calabria": item("2/96 2/98"), "Tuscany": spot(11.1, 43.45, 85), "Emilia-Romagna": spot(11.0, 44.6, 90), "Adriatic": mar("Adriatic Sea"), "Adriatic coast": coast("Adriatic Sea")})
HAND["germany-phone"].update({"Saxony": spot(13.3, 51.05, 75), "Saxony-Anhalt": spot(11.75, 52.0, 75), "Thuringia": spot(11.0, 50.9, 65), "Hesse": spot(9.0, 50.6, 75), "North Rhine-Westphalia": spot(7.5, 51.45, 100), "Rhineland-Palatinate": spot(7.4, 49.9, 75), "Baden-Württemberg": spot(9.1, 48.55, 95), "Mecklenburg-Western Pomerania": spot(12.6, 53.8, 95), "Lower Saxony": spot(9.3, 52.8, 115), "Brandenburg": spot(13.4, 52.4, 100)})
HAND["italy-phone"].update({"Lombardy": spot(9.75, 45.55, 80), "Piedmont": spot(7.9, 45.0, 85), "Veneto": spot(11.9, 45.5, 70), "Lazio": spot(12.7, 41.95, 75), "Friuli Venezia Giulia": spot(13.05, 46.1, 45), "Apulia": spot(16.6, 41.0, 100), "Campania": spot(14.9, 40.85, 65), "Liguria": spot(8.6, 44.3, 70), "Marche": spot(13.1, 43.35, 55), "Umbria": spot(12.5, 42.95, 45), "Abruzzo": spot(13.85, 42.2, 50), "Aosta Valley": spot(7.4, 45.73, 35), "Trentino-South Tyrol": spot(11.35, 46.4, 60), "Basilicata": spot(16.05, 40.5, 50), "Molise": spot(14.6, 41.68, 32)})
HAND["thailand-phone"].update({"Prachinburi": item("2/37")}); HAND["turkey-phone"].update({"European": False, "Asian": False})
HAND["russia-phone"] = {"Urals": reg("URAL MOUNTAINS"), "The Urals": reg("URAL MOUNTAINS"), "Siberia": reg("SIBERIA"), "Western Siberia": item("2/38"), "Middle Siberia": item("2/39"), "Caucasus": reg("CAUCASUS MTS."), "Far East": item("2/41 2/42"), "Volga": riv("Volga"), "Volga bend": spot(49.5, 53.6, 90), "Lake Baikal": lake("Lake Baikal"), "Pacific": mar("North Pacific Ocean"), "Pacific coast": coast(*PAC),
    "Caspian Sea": mar("Caspian Sea"), "Arctic": mar("Arctic Ocean"), "Arctic Ocean": mar("Arctic Ocean"), "Mongolia": land("Mongolia"), "Ukraine": land("Ukraine"), "China": land("China"), "Buryatia": item("3/301"), "Tuva": item("3/394"), "Kamchatka": item("3/415"), "Yakutia": item("3/411"), "Sakhalin": item("3/424"), "Chukotka": item("3/427"), "Amur": item("3/416"), "Nenets": spot(53.0, 67.6, 230),
    "Mordovia": item("3/834"), "Tatarstan": item("3/843 3/855"), "Vologda Oblast": item("3/817 3/820"), "Samara Oblast": item("3/846 3/848"), "Komi": item("3/821"), "Rostov": spot(39.71, 47.24), "Russia": False, "Region": False, "Regions": False, "Oblast": False, "Krai": False, "Suburbs": False, "Inside": False, "Sakha": False}
def russia(): # the names of the regions lead to their codes, the Russian spelling stands for the town above it
    t = open(os.path.join(OUT, "data", "russia-phone.js"), encoding="utf-8").read(); h = collections.defaultdict(list)
    for k, v in json.JSONDecoder().raw_decode(t, t.index("{"))[0]["layers"]["3"]["items"].items():
        for a, b in v["more"]:
            if a.startswith("Region"): [h[n].append("3/" + k) for n in b.split(", ")]
            elif a == "On signs": h[b] = False
    return {n: v and item(" ".join(v)) for n, v in h.items()}
HAND["russia-phone"] = {**russia(), **HAND["russia-phone"]}
_ES = {**{w: False for w in "Spain Point Before European Orange Green Blue Yellow Landline Phone Castillas Provincial Deputación Estrada Diputación Autovía Roman LU-P SO-P HU-V CL-601 AS-228 TE-V-1001 SE-30 GI-627 GI-631 GI-636 GI-638 CG-1.5 RM-F21 CA-223 Ma Me EI So Here Famous Hardly Northeast Street\ View Catalan".replace("\\ ", "~").split()},
    "Pyrenees": reg("PYRENEES"), "Mediterranean": mar(*MED), "Mediterranean coast": coast(*MED), "Atlantic": mar("North Atlantic Ocean"), "Portugal": land("Portugal"), "France": land("France"), "Ebro": riv("Ebro"), "Guadalquivir": riv("Guadalquivir"), "Sierra Nevada": spot(-3.2, 37.07, 40), "Costa Brava": spot(3.1, 41.85, 35), "La Mancha": spot(-3.0, 39.2, 75), "Gibraltar": spot(-5.35, 36.14),
    "Santiago": spot(-8.54, 42.88), "Álava": item("province/VI"), "Balears": item("province/PM"), "Castillas": item("region/CL region/CM")}
def _isle(k): return lambda p: p.outline(poly(js("data/spain-roads.js")["layers"]["i"]["items"][k]["d"]))
HAND["spain-provinces"] = {**_ES, **{n: _isle(k) for n, k in {"Mallorca": "MLL", "Menorca": "MEN", "Ibiza": "IBI", "Formentera": "FOR", "Gran Canaria": "GCA", "Fuerteventura": "FUE", "Lanzarote": "LAN", "Tenerife": "TEN", "La Palma": "LPA", "La Gomera": "GOM", "El Hierro": "HIE"}.items()}, "Vizcaya": item("province/BI"), "Guipúzcoa": item("province/SS"), "Canarias": item("region/CN"), "Seven": False, "Don Quijote": False, "Africa": False}
_CO = lambda *k: item(" ".join("code/" + x for x in k))
def malaysia(at):
    from malaysia_roads import back
    return back(at)  # Borneo is drawn smaller and next to the mainland
HAND["south-korea-phone"] = {**{w: False for w in "Only Seven Big Codes Numbers Korean Back East West North South Small One From Inland Mobile".split()}, "Gwacheon": spot(126.99, 37.43), "Gwangmyeong": spot(126.86, 37.48), "Sejong": item("2/44"), "Gangwon": item("2/33")}
HAND["sweden-phone"] = {**{w: False for w in "Easy Big Smaller Lake Codes One Inland From Mobile".split()}, "Dalarna": spot(14.6, 60.95, 120), "Vänern": spot(13.3, 58.95, 75), "Lake Vänern": spot(13.3, 58.95, 75), "Gotland": spot(18.5, 57.45, 70), "Norway": land("Norway")}
HAND["netherlands-roads"] = {**{w: False for w in "West South East North Four From Up These Wide Blocks Dutch".split()}, "Germany": land("Germany"), "Zuid-Holland": item("province/431"), "Noord-Holland": item("province/501"), "Noord-Brabant": item("province/601"), "Fryslân": item("province/901")}
HAND["belgium-roads"] = {**{w: False for w in "Dutch French Signs Flemish Walloon".split()}, **{w: item("1/2") for w in ("Brabant", "Flemish Brabant", "Walloon Brabant")}, "Anvers": item("1/1"), "Limbourg": item("1/7"), "Flandre-Occidentale": item("1/3"), "Flandre-Orientale": item("1/4"), "Netherlands": land("Netherlands"), "Germany": land("Germany")}
HAND["malaysia-roads"] = {**{w: False for w in "Small Half Letters Easy Three Left Two Between Only No Lists The Nearly".split()}, "Melaka": item("state/M"), "Pulau Pinang": item("state/P"), "Borneo": lambda p: p.spot(*malaysia((114.5, 1.5)), 230), "Sabah": lambda p: p.spot(*malaysia((117.0, 5.4)), 65), "Kuala Lumpur": spot(101.69, 3.14), "Thailand": land("Thailand"), "Singapore": land("Singapore")}
def chile(*at, km=0):
    from chile_roads import where
    return lambda p: p.spot(*where(*at), km)
HAND["hungary-roads"] = {**{w: False for w in "Main Road Roads Hungary They Every Motorways So The Danube From North South West East Then Checked Towns Borders Wikipedia Hungarian English GeoNames All".split()}, "Lake Balaton": spot(17.75, 46.85, 40)}
HAND["bulgaria-roads"] = {**{w: False for w in "So Road Roads Bulgaria Even Odd South North West East From About The Geo Guide All Across Along Between Areas Wikipedia Google Danube High Highest Main First Borders".split()}, "Balkan Mountains": spot(25.0, 42.75, 110), "Serbia": land("Serbia"), "Greece": land("Greece"), "Turkey": land("Turkey"), "Black Sea": spot(28.3, 42.9, 60)}
HAND["serbia-phone"] = {**{w: False for w in "Close Three Far From Two Around North Everything South East West Between Next Most Codes Where Borders English Serbian Google Kosovo Then All Danube The Across On Here Ready Second Southwest Ask Mountains Tel".split()}, "Romania": land("Romania"), "Hungary": land("Hungary"), "Bulgaria": land("Bulgaria"), "Bosnia and Herzegovina": land("Bosnia and Herzegovina"), "Montenegro": land("Montenegro"), "Sava": False}
HAND["slovenia-phone"] = {**{w: False for w in "An With From Look There Areas Which Borders English German Italian Serbian Google Between Along East Alps All The Ready".split()}, "Italy": land("Italy"), "Austria": land("Austria"), "Hungary": land("Hungary"), "Croatia": land("Croatia"), "Bled": spot(14.11, 46.37)}
HAND["estonia-roads"] = {**{w: False for w in "Each In Every Three Roads Two Only Around Between From West South North Then Low Higher No Highest Borders The Estonian English So Wikidata All Middle East".split()}, "Russia": land("Russia"), "Latvia": land("Latvia"), "Lake Peipus": spot(27.45, 58.72, 50), "Saaremaa": item("75"), "Hiiumaa": item("80"), "Otepää": spot(26.5, 58.06), "Värska": spot(27.64, 57.96)}
HAND["bosnia-phone"] = {**{w: False for w in "Close Three Far From Two Around North Everything South East West Between Next Most Codes Where Borders English Serbian Google Then All The Across On Here Ready Second Southwest Ask Tel Northwest Northeast Southeast Official Every Along Small In At First Top Federation Middle Down Long Short Big Old Low Highest Only Sea Mountains Skip No So And But Wikidata LRT Main".split()}, "Republika Srpska": item("1/50 1/51 1/52 1/53 1/54 1/55 1/56 1/57 1/58 1/59"), "Federation": item("1/30 1/31 1/32 1/33 1/34 1/35 1/36 1/37 1/38 1/39"), "Jajce": spot(17.27, 44.34), "Croatia": land("Croatia"), "Serbia": land("Serbia"), "Montenegro": land("Montenegro")}
HAND["montenegro-phone"] = {**{w: False for w in "Close Three Far From Two Around North Everything South East West Between Next Most Codes Where Borders English Serbian Google Then All The Across On Here Ready Second Southwest Ask Tel Northwest Northeast Southeast Official Every Along Small In At First Top Federation Middle Down Long Short Big Old Low Highest Only Sea Mountains Skip No So And But Wikidata LRT Main".split()}, "Albania": land("Albania"), "Croatia": land("Croatia"), "Serbia": land("Serbia"), "Kosovo": land("Kosovo")}
HAND["macedonia-phone"] = {**{w: False for w in "Close Three Far From Two Around North Everything South East West Between Next Most Codes Where Borders English Serbian Google Then All The Across On Here Ready Second Southwest Ask Tel Northwest Northeast Southeast Official Every Along Small In At First Top Federation Middle Down Long Short Big Old Low Highest Only Sea Mountains Skip No So And But Wikidata LRT Main".split()}, "Albania": land("Albania"), "Serbia": land("Serbia"), "Kosovo": land("Kosovo"), "Greece": land("Greece"), "Bulgaria": land("Bulgaria"), "Macedonian": False}
HAND["lithuania-phone"] = {**{w: False for w in "Close Three Far From Two Around North Everything South East West Between Next Most Codes Where Borders English Serbian Google Then All The Across On Here Ready Second Southwest Ask Tel Northwest Northeast Southeast Official Every Along Small In At First Top Federation Middle Down Long Short Big Old Low Highest Only Sea Mountains Skip No So And But Wikidata LRT Main".split()}, "Belarus": land("Belarus"), "Latvia": land("Latvia"), "Russia": land("Russia"), "Curonian Spit": spot(21.07, 55.45, 30)}
HAND["latvia-roads"] = {**{w: False for w in "Close Three Far From Two Around North Everything South East West Between Next Most Codes Where Borders English Serbian Google Then All The Across On Here Ready Second Southwest Ask Tel Northwest Northeast Southeast Official Every Along Small In At First Top Federation Middle Down Long Short Big Old Low Highest Only Sea Mountains Skip No So And But Wikidata LRT Main".split()}, "Estonia": land("Estonia"), "Russia": land("Russia"), "Lithuania": land("Lithuania"), "Belarus": land("Belarus"), "Daugava": riv("Daugava"), "Salacgrīva": spot(24.35, 57.75), "Limbaži": spot(24.71, 57.51), "Krāslava": spot(27.17, 55.9), "Latvian": False}
HAND["romania-phone"] = {**{w: False for w in "Inside Only From Slatina Northeast Southeast Southwest Northwest West Sea Everything Along Down Around Codes Borders Hungarian Most Landline Google Far Next South North Then Ask Small Telefon Tel Danube Olt Romanian".split()}, **{n: land(n) for n in ("Hungary", "Serbia", "Ukraine", "Moldova", "Bulgaria")}, "Slatina": item("2/49"), "Neamț": item("2/33"), "Mureș": item("2/65"), "Ilfov": item("2/1"), "Black Sea": False, "Transylvania": item("2/54 2/58 2/63 2/64 2/65 2/66 2/67 2/68 2/69")}
HAND["cambodia-roads"] = {**{w: False for w in "Close Three Far From Two Around North Everything South East West Between Next Most Codes Where Borders English Serbian Google Then All The Across On Here Ready Second Southwest Ask Tel Northwest Northeast Southeast Official Every Along Small In At First Top Federation Middle Down Long Short Big Old Low Highest Only Sea Mountains Skip No So And But Wikidata LRT Main Bank Both Checked China Daily Development Khmer Road Roads Transport Code".split()}, "Bassac": False, "Preah Vihear": spot(104.98, 13.81, 30), "Skuon": spot(105.07, 12.06, 30), "Snuol": spot(106.43, 12.07, 30), "Vietnam": land("Vietnam"), "Laos": land("Laos"), "Thailand": land("Thailand")}
HAND["laos-phone"] = {**{w: False for w in "Close Three Far From Two Around North Everything South East West Between Next Most Codes Where Borders English Serbian Google Then All The Across On Here Ready Second Southwest Ask Tel Northwest Northeast Southeast Official Every Along Small In At First Top Federation Middle Down Long Short Big Old Low Highest Only Sea Mountains Skip No So And But Wikidata LRT Main Until Street View Compared Behind Places Code Mekong".split()}, "Golden Triangle": spot(100.1, 20.35, 40), "Xam Neua": spot(104.05, 20.42, 30), "Cambodia": land("Cambodia"), "China": land("China"), "Myanmar": land("Myanmar"), "Thailand": land("Thailand"), "Vietnam": land("Vietnam")}
HAND["srilanka-phone"] = {**{w: False for w in "Close Three Far From Two Around North Everything South East West Between Next Most Codes Where Borders English Serbian Google Then All The Across On Here Ready Second Southwest Ask Tel Northwest Northeast Southeast Official Every Along Small In At First Top Federation Middle Down Long Short Big Old Low Highest Only Sea Mountains Skip No So And But Wikidata LRT Main District Districts Seven Nobody Street View Code Codes Places Compared Down Inland Tea Two On Lagoons".split()}, "India": land("India"), "Mullaitivu": spot(80.81, 9.27), "Avissawella": spot(80.21, 6.95), "Nawalapitiya": spot(80.53, 7.05), "Bandarawela": spot(80.99, 6.83), "Hambantota": spot(81.12, 6.12)}
HAND["bangladesh-phone"] = {**{w: False for w in "Close Three Far From Two Around North Everything South East West Between Next Most Codes Where Borders English Serbian Google Then All The Across On Here Ready Second Southwest Ask Tel Northwest Northeast Southeast Official Every Along Small In At First Top Federation Middle Down Long Short Big Old Low Highest Only Sea Mountains Skip No So And But Wikidata LRT Main Only Since Code Codes Bengali Division Divisions Places Street View New Many Phone Standard Business Land West Most Bay Bengal".split()}, "India": land("India"), "Myanmar": land("Myanmar"), "Cumilla": spot(91.19, 23.46), "Jashore": spot(89.21, 23.17), "Noakhali": spot(91.1, 22.82)}
HAND["nepal-phone"] = {**{w: False for w in "Close Three Far From Two Around North Everything South East West Between Next Most Codes Where Borders English Serbian Google Then All The Across On Here Ready Second Southwest Ask Tel Northwest Northeast Southeast Official Every Along Small In At First Top Federation Middle Down Long Short Big Old Low Highest Only Sea Mountains Skip No So And But Wikidata LRT Main Only Ten Many Nepali Checked Code Codes Top Places Street View Southeast High Northwest Capital".split()}, "India": land("India"), "China": land("China"), "Lumbini": spot(83.28, 27.48)}
HAND["bhutan-phone"] = {**{w: False for w in "Close Three Far From Two Around North Everything South East West Between Next Most Codes Where Borders English Serbian Google Then All The Across On Here Ready Second Southwest Ask Tel Northwest Northeast Southeast Official Every Along Small In At First Top Federation Middle Down Long Short Big Old Low Highest Only Sea Mountains Skip No So And But Wikidata LRT Main Only Eight Four Nobody Two Three Codes Code Places Street View District Valley Main".split()}, "India": land("India"), "China": land("China"), "Gelephu": spot(90.49, 26.87), "Wangdue": spot(89.9, 27.49), "Haa": spot(89.28, 27.39)}
HAND["taiwan-poles"] = {**{w: False for w in "Two Nearly Then There Flat Each East West Coast Learn Blocks Kinmen Matsu Pole Only The Read".split()}, "China": land("China"), "Penghu": spot(119.58, 23.6, 45), "Kenting": spot(120.8, 21.95), "Alishan": spot(120.8, 23.51), "Taroko": spot(121.5, 24.17, 25), "Orchid Island": item("letter/W"), **{n: spot(x, y) for n, x, y in (("Xinfeng", 120.983, 24.899), ("Gongliao", 121.909, 25.022), ("Su'ao", 121.845, 24.595), ("Kouhu", 120.18, 23.583), ("Huwei", 120.431, 23.708), ("Fenglin", 121.452, 23.745), ("Guangfu", 121.423, 23.669), ("Yuli", 121.312, 23.334), ("Chenggong", 121.373, 23.1), ("Jibei", 119.61, 23.735))}}
HAND["chile-roads"] = {**{w: False for w in "Small Letters Two Even Odd Dry Green Three Four Easy Ask Vineyards The Real Ruta".split()}, **{n: chile(x, y) for n, x, y in [("San Fernando", -70.99, -34.58), ("Arica", -70.31, -18.48), ("Iquique", -70.14, -20.22), ("Calama", -68.93, -22.46), ("San Pedro de Atacama", -68.2, -22.91), ("Copiapó", -70.33, -27.37), ("La Serena", -71.25, -29.9), ("Ovalle", -71.2, -30.6), ("Puerto Montt", -72.94, -41.47), ("Coyhaique", -72.07, -45.57), ("Punta Arenas", -70.92, -53.16), ("Santiago", -70.66, -33.45), ("Valparaíso", -71.62, -33.04)]},
    "Atacama Desert": item("letter/B letter/C"), "Peru": chile(-70.6, -17.9), "Andes": False, "Tierra del Fuego": chile(-69.3, -53.9, km=130), "Chiloé": chile(-73.9, -42.6, km=80), "Patagonia": item("letter/X letter/Y"), "Carretera Austral": item("letter/X"), "Easter Island": False}
HAND["australia-clues"] = {w: False for w in "Slim Bright Motorways Elsewhere Bar Cars Blue Four Yellow Shields".split()}
HAND["spain-phone"] = {**HAND["spain-provinces"], **{v["n"]: _CO(k) for k, v in json.JSONDecoder().raw_decode(open(os.path.join(OUT, "data/spain-phone.js"), encoding="utf-8").read().split("LEARN_DATA = ", 1)[1])[0]["layers"]["code"]["items"].items()}, "Balears": _CO("971"), "Canarias": _CO("922", "928"), "Catalunya": _CO("93", "972", "973", "977"), "Aragón": _CO("974", "976", "978"), "Galicia": _CO("981", "982", "986", "988"), "Extremadura": _CO("924", "927"), "Andalucía": item("zone/95"), "País Vasco": _CO("943", "944", "945"), "Castilla y León": _CO("920", "921", "923", "947", "975", "979", "980", "983", "987"), "Castilla-La Mancha": _CO("925", "926", "949", "967", "969"), "Comunitat Valenciana": _CO("963", "964", "965"), "Región de Murcia": _CO("968"),
    **{n: spot(x, y) for n, x, y in [("Bilbao", -2.935, 43.263), ("Santander", -3.81, 43.462), ("Oviedo", -5.845, 43.361), ("Gijón", -5.663, 43.535), ("Vigo", -8.721, 42.24), ("Palma", 2.65, 39.57)]}, "Vizcaya": False, "Guipúzcoa": False, "Álava": False, "Castillas": False, "Begin": False}
HAND["spain-roads"] = {**_ES, "Álava": item("p/VI"), "Balears": item("p/PM"), "Castillas": item("r/CL r/CM"), "Canarias": item("r/CN"), "Canaries": item("r/CN"), "Balearic Islands": item("r/IB"), "Canary Islands": item("r/CN"), "Eivissa": item("i/IBI"), "Palma de Mallorca": spot(2.65, 39.57), "Africa": False}
HAND["peru-provinces"] = {**{w: False for w in "Peru Municipalidad Provincial Distrital Landline Central Few Tiny Regional Dry Small Long Narrow Cloud Green High Provinces PE Four Five Together".split()}, "Andes": reg("ANDES"), "Lake Titicaca": wat("Lago Titicaca") if "wat" in globals() else spot(-69.4, -15.8, 60), "Ecuador": land("Ecuador"), "Colombia": land("Colombia"), "Brazil": land("Brazil"), "Bolivia": land("Bolivia"), "Chile": land("Chile"),
    "Machu Picchu": spot(-72.545, -13.163), "Huascarán": spot(-77.604, -9.122), "Misti": spot(-71.409, -16.294), "South America": False}
HAND["south-africa-phone"] = {**HAND["south-africa-highways"], "Vaal": riv("Vaal"), "Drakensberg": reg("DRAKENSBERG"), "Wild Coast": spot(29.3, -31.8, 75), "Namaqualand": spot(17.9, -29.8, 95), "Goldfields": spot(26.8, -28.0, 35), "Kruger park": spot(31.5, -23.9, 95), "Africa": False, "Sutherland": spot(20.66, -32.39), "Nxuba": spot(25.62, -32.17), "Robert Sobukwe": spot(24.54, -32.25)}
MISSISSIPPI = ("follows the Mississippi", "along the mississippi", "mouth of the mississippi")

# the 3-digit maps find towns, provinces, rivers and roads themselves (refs.js). Only landscapes and neighbors come from here
MORE = {"argentina-phone": ((-74.0, -21.4, 20), {"Andes": reg("ANDES"), "Chile": land("Chile"), "Bolivia": land("Bolivia"), "Paraguay": land("Paraguay")}),
        "vietnam-phone": ((101.9, 23.6, 42), {"Mekong Delta": reg("Mekong Delta"), "Red River Delta": spot(106.25, 20.6, 60), "Central Highlands": reg("Central Highlands"), "China": land("China"), "Chinese": land("China"), "Laos": land("Laos"), "Cambodia": land("Cambodia"), "Cambodian": land("Cambodia")})}

# words at the start of a sentence, languages and so on, which are also the name of some town
SKIP = set(fold(w) for w in """A Across Adapt All Along Almost Also Always And Angular Any Arabic Around As Ask Assamese At Beside Below Bengali Between Bands Bird Black Blocks Blue Boot Both Bottom Brown Bulb Center Center Central Choose Climbs Close Coast Color Compare Complete Concrete Connects Count Counter Croatian Croatians Danish Dark Diagonal Diamond Distances Down Doubled
Each East Eastern Egg Eight English Else Even Every Exactly Far Few Find First Five Flat Follow For Four French Frisian From Garden German Germans Goes Google Maps Green Has Head High Hindi Holes Houses Hungarian In Inland Into Island Islands Italian Its Join Know Konkani Large Later Latin Learn Leads Left Letters Light Line Lines Links Little Long Look Low Lower Main Many Marathi Metal Middle Mesh Mid Mixed Most Mostly Freeways Mountains Narrow National Next Nine No None North Northern Northwest Northwest Nothing Now Number Numbers Odd Of Often Oil Old Older On One Only Open Or Orange Other Out Over Page Pale Parts Part Photo Pieces Pink Plain Play Poles Postal Postal code Postal codes Punjabi Purple Quiz Rare Reaches Red Real Right River Rivers Road Roads Romansh Round Runs Saguaro Same Scattered Second See Set Seven Shaped Short Side Signs Six Skip Slanted Slovene Small Some Something Sometimes Sorbian South Southern Split Spot Spots Square Start State States Steep Still Stop Straight Streets Striped Sugar Switch Take Tall Tamil Taxis Telugu Ten That The Their Then There These They Thick Thin This Three Through Tibetan To Top Trident Two Two-digit Triangle Under Until Up Urdu Use Very Very round View Villages Walls Wavy Way West Western What When Where White Wide With Wraps Written Yellow You Your Zone Zones Bollards Boojum Interstate Interstates Tomorrow Come Landkreis Kreis Stadtteil Gemeinde Stadt DDD N R M E W ROUTE FARM RANCH LA NB BR SP CAMPINAS Skip Any Out Pan Wide Seen Straight July Sul Norte Sources Katakana Kanji Oval Several Text Written Orientation Know Since Goes Mitten Follows Keystone Beehive Loneliest Everything Too Up Climb Even Only Tip Nearly Odds Dry Pan Shield Shields Counter-clockwise Plates It Looks Without Cs More Crosses Shorter Just Not Directly Chinese Street An Today Capital Kept Unchanged Phone Upside-down Trees Shapes Pole Is Mexican Splits Canadian Short""".split())

# ---------------------------------------------------------------- pages
def js(p): t = open(os.path.join(OUT, p), encoding="utf-8").read(); return json.JSONDecoder().raw_decode(t, t.index("{"))[0]
def poly(d): return unary_union([Polygon([tuple(map(float, c.split(","))) for c in r.rstrip("Z").split("L")]).buffer(0) for r in d.split("M")[1:] if r.count("L") > 1])
def line(d): return MultiLineString([[tuple(map(float, c.split(","))) for c in r.rstrip("Z").split("L")] for r in d.split("M")[1:] if "L" in r])
num = lambda v: int(round(v, 1)) if round(v, 1) == int(round(v, 1)) else round(v, 1)

def setup(key):
    p = Page(); (lon0, lat0, s), cc, back = PAGES[key] if key in PAGES else (MORE[key][0], "", None); p.key, p.cc, P = key, cc.split(), q.Proj(lon0, lat0, s); D = p.D = js(f"data/{key}.js"); p.s = s; F = D["fit"]; w, h = F[2] - F[0], F[3] - F[1]; m = .3 * max(w, h)
    p.view = box(F[0] - m * .5, F[1] - m * .5, F[2] + m * .5, F[3] + m * .5); p.fit = F; inset = {}
    if key in ("usa-states", "usa-signs", "usa-phone", "usa-plates"): from north_america_states import US_PLACE as inset
    if key.startswith("spain"): _x, _y = P(-18.2, 29.45); inset = {"53": (.92, 556 - _x * .92, 508 - _y * .92)}  # the Canaries, as in spain.py
    p.xy = lambda lo, la: ((lo - lon0) * s, (merc(lat0) - merc(la)) * s)
    def flat(g):
        g = q.project(g if g.is_valid else make_valid(g), P); return g if g.is_valid else make_valid(g)
    def area(gs):
        assert gs, key; g = unary_union([flat(x) for x in gs]).intersection(p.view); a = g.area; assert a > 0, (key, "outside the map")
        g = unary_union([x for x in (g.geoms if hasattr(g, "geoms") else [g]) if x.geom_type.endswith("Polygon") and x.area > max(.4, a * .004)]).simplify(max(w, h) / 1100); return outline(g)
    def outline(g):
        big = max(g.geoms, key=lambda x: x.area) if hasattr(g, "geoms") else g; vis = big.intersection(box(*F)); vis = max(vis.geoms, key=lambda x: x.area) if hasattr(vis, "geoms") and vis.geoms else vis; c = (vis if vis.area > 5 else big).representative_point()
        d = "".join("M" + "L".join(f"{num(x)},{num(y)}" for x, y in r.coords[:-1]) + "Z" for x in (g.geoms if hasattr(g, "geoms") else [g]) for r in [x.exterior]); return {"d": d, "x": num(c.x), "y": num(c.y)}
    def lines(gs):
        assert gs, key; g = unary_union([flat(x) for x in gs]).intersection(p.view); g = linemerge(g) if g.geom_type == "MultiLineString" else g; g = g.simplify(max(w, h) / 1100); ls = [l for l in (g.geoms if hasattr(g, "geoms") else [g]) if l.length > 2]; b = max(ls, key=lambda l: l.length); c = b.interpolate(.5, True)
        return {"l": "".join("M" + "L".join(f"{num(x)},{num(y)}" for x, y in l.coords) for l in ls), "x": num(c.x), "y": num(c.y)}
    def spot(lon, lat, km):
        x, y = p.xy(lon, lat); return [num(x), num(y)] + ([num(km / 111 / math.cos(math.radians(lat)) * s)] if km else [])
    def shore(seas):  # the edge of the largest piece of land, where the sea is right beside it
        ds = max(([poly(v["d"]) for v in L["items"].values() if v.get("d")] for L in D["layers"].values()), key=len)
        g = unary_union([x.buffer(.7) for x in ds]).buffer(-.7) if ds else unary_union([flat(x) for x in COUNTRY[fold({"US": "United States of America"}[p.cc[0]])]]).intersection(p.view)
        g = max(g.geoms, key=lambda x: x.area) if hasattr(g, "geoms") else g; e = LineString(g.exterior.coords).intersection(unary_union([flat(x) for x in seas]).buffer(max(w, h) / 200)); e = linemerge(e) if e.geom_type == "MultiLineString" else e
        e = [l.simplify(max(w, h) / 1100) for l in (e.geoms if hasattr(e, "geoms") else [e]) if l.length > max(w, h) / 60]; assert e, (key, "no coast"); c = max(e, key=lambda l: l.length).interpolate(.5, True)
        return {"l": "".join("M" + "L".join(f"{num(x)},{num(y)}" for x, y in l.coords) for l in e), "x": num(c.x), "y": num(c.y)}
    p.area, p.line, p.spot, p.outline, p.shore = area, lines, spot, outline, shore
    # areas of the page, by name
    p.items = {}; p.geo = {}
    for l, L in D.get("layers", {}).items():
        for k, v in L["items"].items():
            p.geo[f"{l}/{k}"] = v.get("d") or v.get("line")
            if v.get("d") and "," not in v["n"] and " to " not in v["n"] and not re.search("phone", key): p.items.setdefault(l, {}).setdefault(re.sub(r" \(.*\)", "", v["n"]), []).append(f"{l}/{k}")
    # the states around it: from the page with the same country, or from the source
    p.around = {}
    if back in ("IN", "JP"): p.around = {n: (lambda g=g: area([g])) for k, (n, g) in ADM.items() if k[:2] == back}; p.around.update({unicodedata.normalize("NFKD", n).encode("ascii", "ignore").decode(): f for n, f in list(p.around.items())})
    elif key.startswith("south-africa"): p.around = {n.replace("KwaZulu Natal", "KwaZulu-Natal").replace("Nothern", "Northern"): (lambda g=g: area([g])) for n, g in ZAF.items()}
    elif back:
        B = js(f"data/{back}.js"); (blon, blat, bs), *_ = PAGES[back]; f = s / bs; dx, dy = (blon - lon0) * s, (merc(lat0) - merc(blat)) * s
        def move(d): return re.sub(r"(-?[\d.]+),(-?[\d.]+)", lambda m: f"{float(m[1]) * f + dx},{float(m[2]) * f + dy}", d)
        for L in B["layers"].values():
            for k, v in L["items"].items():
                if not v.get("d") or back == "usa-states" and k in ("AK", "HI"): continue
                p.around.setdefault(v["n"], lambda v=v: outline(poly(move(v["d"])).simplify(max(w, h) / 1100)))
    memo = {}
    def states(ns):
        ns = tuple(ns)
        if ns not in memo:
            if len(ns) == 1: memo[ns] = p.around[ns[0]]() if ns[0] in p.around else next(v[ns[0]][0] for v in p.items.values() if ns[0] in v)
            elif all(n in p.around for n in ns): memo[ns] = outline(unary_union([poly(p.around[n]()["d"]).buffer(.6) for n in ns]).buffer(-.5).simplify(max(w, h) / 1100))
            else: memo[ns] = " ".join(next(v[n][0] for v in p.items.values() if n in v) for n in ns)
        return memo[ns]
    p.states = states
    # towns that are drawn on the map already: the same point
    known = collections.defaultdict(list)
    for L in D.get("layers", {}).values():
        for v in L["items"].values():
            if v.get("city"): known[fold(v["city"][0])].append(v["city"][1:3])
    for c in D.get("base", {}).get("cities", []): known[fold(c[0])].append(c[1:3])
    gp = os.path.join(OUT, "geo", key + ".js")
    if os.path.exists(gp):
        t = open(gp, encoding="utf-8").read()
        for m_ in re.finditer(r'\["([^"]+)",(-?[\d.]+),(-?[\d.]+),[\d.]+(?:,[\d.]+)?\]', t): known[fold(m_[1])].append((float(m_[2]), float(m_[3])))
    shapes = {}
    def near(ctx):
        if ctx not in shapes: d = p.geo.get(ctx); shapes[ctx] = None if not d else line(d) if not d.rstrip().endswith("Z") else poly(d)
        return shapes[ctx]
    def town(name, ctx): # [the best place, other candidates]
        n, st = (name[:-4], name[-2:]) if re.search(r", [A-Z]{2}$", name) else (name, None); o = []; n = re.sub(r"\bSt\. ", "Saint ", re.sub(r"\bSte\. ", "Sainte ", n))
        for c in p.cc:
            for real, lon, lat, pop, a1, part, alt in GN[c].get(fold(n), []) + (small(c).get(fold(n), []) if ctx or st else []):
                if st and a1 != st: continue
                x, y = p.xy(lon, lat)
                if a1 in inset and c in ("US", "ES"): k, dx, dy = inset[a1]; lo = lon - 360 if lon > 0 and c == "US" else lon; x, y = p.xy(lo, lat); x, y = x * k + dx, y * k + dy
                if not (F[0] - 9 < x < F[2] + 9 and F[1] - 9 < y < F[3] + 9): continue
                g = near(ctx) if ctx else None; d = g.distance(Point(x, y)) / s if g is not None and not g.is_empty else 0 # degrees
                o.append((round(math.log10(pop + 30) - (1.5 if part else 0) - (.8 if alt else 0) - min(d, 12) * (3 if ctx and "d" else 0), 2), x, y, real, a1, round(d, 2), pop))
        if not o: return None, []
        o.sort(reverse=True); _, x, y, *_ = o[0]
        for a, b in known.get(fold(n), []):
            if math.hypot(a - x, b - y) < s * .35: x, y = a, b; break
        return [num(x), num(y)], o
    p.town, p.near = town, near; return p

# ---------------------------------------------------------------- texts
WORD = re.compile(r"[^\W_][^\s,;:()\x01“”\"?!–→]*(?: – [^\W\d_][^\s,;:()\x01.]*)?")
def phrases(t): # words with their place, broken where a sentence or a part of it ends
    run = []; out = []
    for m in WORD.finditer(t):
        w = m[0]; gap = t[run[-1][1]:m.start()] if run else ""
        if run and gap != " ": out.append(run); run = []
        full = re.fullmatch(r"(St|Ste|Ft|Mt|Sto|Sta|B\.C|R\.I)\.", w); e = m.end() if full else m.start() + len(w.rstrip(".'’"))
        run.append((m.start(), e))
        if w.endswith(".") and not full: out.append(run); run = []
    if run: out.append(run)
    return out

if __name__ == "__main__":
    bad = 0
    for key in ONLY or MORE:
        if key in MORE:
            p = setup(key); O = {}
            for n, f in MORE[key][1].items():
                v = f(p)
                if isinstance(v, list): v = p.outline(Point(v[:2]).buffer(v[2]))
                O[n] = {**v, "n": n.replace("Chinese", "China").replace("Cambodian", "Cambodia")}
            q.write_js(os.path.join(OUT, "places", key + ".js"), "window.LEARN_PLACES", {"all": O}); print(f"## {key}: {len(O)} landscapes and neighbors")
    for key in [k for k in ("world-cities",) if not ONLY or k in ONLY]: q.write_js(os.path.join(OUT, "places", key + ".js"), "window.LEARN_PLACES", {"id": T["#"][key], "all": {}, "at": {}})  # one page for many countries: its texts are the same for all of them, no place to point at
    for key in [k for k in ONLY or PAGES if k in PAGES]:
        p = setup(key); hand = HAND.get(key, {}); got = collections.defaultdict(collections.Counter); at = {}; left = collections.Counter(); log = {}; broken = {}
        aliases = {} # "English: Tyrol" is another name of the area itself
        for l, k, r, t in T[key]:
            if r in ("English", "French", "German", "Also") and "highways" not in key and "phone" not in key:
                for n in re.split(r", ", t): aliases[n] = f"{l}/{k}"
        def resolve(n, l, k, r, first):
            try: return onmap(find(n, l, k, r))
            except (AssertionError, KeyError, ValueError, StopIteration) as e: broken[n] = repr(e)[:80]; return False
        def onmap(v): # what lies outside the part of the world that the map shows is no place here
            if isinstance(v, str): assert all(x in p.geo for x in v.split(" ")), v
            if isinstance(v, dict): c = [tuple(map(float, m)) for m in re.findall(r"(-?[\d.]+),(-?[\d.]+)", v.get("d") or v["l"])]
            elif isinstance(v, list): c = [v[:2]]
            else: return v
            F = p.fit; w, h = (F[2] - F[0]) * .05, (F[3] - F[1]) * .05
            return v if max(x for x, y in c) > F[0] - w and min(x for x, y in c) < F[2] + w and max(y for x, y in c) > F[1] - h and min(y for x, y in c) < F[3] + h else False
        def find(n, l, k, r):
            ctx = f"{l}/{k}" if k else ""; low = n.lower()
            if key == "usa-highways" and n in ("Washington", "New York") and k: # the city, or the state if the road is far from the city
                v = hand[n](p); return v if p.near(ctx).distance(Point(v)) < p.s else p.states([n])
            same = [x for x, L in p.D["layers"].items() if r == "Name" and L["items"].get(k, {}).get("n") == n]
            if same: return f"{same[0]}/{k}" # the area itself, not a river of the same name
            if n in hand: h = hand[n]; return False if h is False else h(p)
            if re.fullmatch(r"[A-Z]{2,3}", n): return next((f"{x}/{i}" for x, L in p.D["layers"].items() for i, v in L["items"].items() if v.get("a") == n and v.get("d")), False)
            ws = n.split(" "); small = "de do da du del la las los el das dos of the and to river coast peninsula islands provinces border".split()
            if not all(w[0].isupper() or w[0].isdigit() or w in small or w == "–" or "'" in w for w in ws) or ws[-1] in ("the", "and", "of", "to", "de", "do") or ws[0] == "The" and n != "The Oaks": return None
            if r == "Also" and n in p.around: return p.states([n])
            if r == "Also" and fold(n) in SKIP: return False
            if r in ("From", "To", "Via") or r == "Also" and "highways" in key: # a road goes from town to town
                v, o = p.town(n, ctx); return v if v or n not in p.around else p.states([n])
            if n in aliases and r: return aliases[n]
            order = ["old", "province"] if key == "vietnam-provinces" and (r == "Merged from" or not r and l == "old") else [l] + [x for x in p.items if x != l]
            for x in order:
                if n in p.items.get(x, {}): return " ".join(p.items[x][n]) if len(p.items[x][n]) < 3 else p.items[x][n][0]
            if n in p.around: return p.states([n])
            if fold(n) in SKIP: return False
            v, o = p.town(n, ctx); return v
        for l, k, r, t in T[key]:
            if r == "Official capital": continue # quiz.js shows the city itself
            ctx = f"{l}/{k}" + (f"/{r}" if r else "") if k else f"{l}/"
            for run in phrases(t):
                i = 0
                while i < len(run):
                    a = run[i][0]
                    if not t[a].isupper(): i += 1; continue
                    for j in range(min(len(run), i + 6), i, -1):
                        n = t[a:run[j - 1][1]]; v = None
                        if j == len(run) and re.match(r", [A-Z]{2}\b", t[run[j - 1][1]:]) and "usa" in key: n += t[run[j - 1][1]:][:4]
                        if key == "usa-highways" and n == "Mississippi" and re.search(r"(follows|[Aa]long|then) the $", t[:a]): v = MISS(p); n = "the Mississippi"
                        elif key in ("usa-states",) and n == "Mississippi" and "mouth" in t: v = MISS(p); n = "the Mississippi"
                        else: v = resolve(n, l, k, r, i == 0)
                        if v is False: break
                        if v: break
                    else:
                        w = t[a:run[i][1]]
                        if fold(w) not in SKIP and not re.fullmatch(r"[A-Z]{1,3}|[A-Z]?-?\d.*|I-\d+|US", w): left[w] += 1; log.setdefault(w, t[:90].replace("\x01", "|"))
                        i += 1; continue
                    if v: got[n][json.dumps(v, ensure_ascii=False)] += 1; at.setdefault((n, json.dumps(v, ensure_ascii=False)), []).append(ctx)
                    i = j
        O = {"id": T["#"][key], "all": {}, "at": {}, "no": [n for n, v in hand.items() if v is False and " " in n]}
        if REPORT and "highways" in key: # towns far from the road that is said to pass them
            for (n, v), cs in at.items():
                v = json.loads(v)
                if isinstance(v, list):
                    for c in set(cs):
                        g = p.near("/".join(c.split("/")[:2]))
                        if g is not None: d = g.distance(Point(v[:2])) / p.s; d > .22 and print("   far", c, n, round(d, 2))
        for n, c in sorted(got.items()):
            best = c.most_common(1)[0][0]; O["all"][n] = json.loads(best)
            for v in c:
                if v != best:
                    for x in set(at[n, v]): O["at"].setdefault(x, {})[n] = json.loads(v)
        os.makedirs(os.path.join(OUT, "places"), exist_ok=True); q.write_js(os.path.join(OUT, "places", key + ".js"), "window.LEARN_PLACES", O); size = os.path.getsize(os.path.join(OUT, "places", key + ".js")) // 1024
        print(f"## {key}: {len(O['all'])} names, {len(O['at'])} exceptions, {size} KB" + (f", NOT FOUND {len(left)}" if left else "")); bad += len(left)
        for w, n in left.most_common(): print("   ?", w, n, "|", log[w])
        for n, e in broken.items(): bad += 1; print("   !", n, e)
        if REPORT: print("   towns:", ", ".join(n for n, v in O["all"].items() if isinstance(v, list) and len(v) == 2)[:6000]); print("   areas:", ", ".join(n for n, v in O["all"].items() if not (isinstance(v, list) and len(v) == 2))[:3000])
    sys.exit(1 if bad else 0)
