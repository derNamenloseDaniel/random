"""Data and index of "Learnable Phone Codes Czechia" (czechia-phone): the first digit and the first two digits of a phone number.

    MAPSHAPER=.../mapshaper python -X utf8 czechia_phone.py SRC WORK LEARN

SRC: adm1.geojson and ne_10m_admin_0_countries.geojson from Natural Earth (public domain). WORK: an empty folder. Then state_roads.py, borders.py and places_hand.py.
Codes: Wikipedia "Telephone numbers in the Czech Republic", the same as in the list of libphonenumber (Google: resources/geocoding/en/420.txt). They follow the 14 regions.
Checked with 965 real numbers in Wikidata (P1329 with a place, CC0): 943 are in the region that the code says, most of the others belong to an office in another town. START: the first three digits found there.
The codes until September 22, 2002: both the English and the Czech Wikipedia ("Telefonní předvolba")."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from shapely import make_valid
from shapely.geometry import box
from shapely.ops import unary_union

KEY = "czechia-phone"; P = q.Proj(11.9, 51.2, 90)
#       name in Natural Earth, name here, main city, all codes, the code until 2002
C = {"2": ("Prague", "Prague", ("Prague", 14.43, 50.08), "2", "02"), "31": ("Středočeský", "Central Bohemia", ("Kladno", 14.1, 50.14), "31 32", None), "35": ("Karlovarský", "Karlovy Vary", ("Karlovy Vary", 12.87, 50.23), "35", "017"),
     "37": ("Plzeňský", "Plzeň", ("Plzeň", 13.38, 49.74), "37", "019"), "38": ("Jihočeský", "South Bohemia", ("České Budějovice", 14.47, 48.97), "38 39", "038"), "47": ("Ústecký", "Ústí nad Labem", ("Ústí nad Labem", 14.03, 50.66), "41 47", "047"),
     "46": ("Pardubický", "Pardubice", ("Pardubice", 15.77, 50.04), "46", "040"), "48": ("Liberecký", "Liberec", ("Liberec", 15.06, 50.77), "48", "048"), "49": ("Královéhradecký", "Hradec Králové", ("Hradec Králové", 15.83, 50.21), "49", "049"),
     "51": ("Jihomoravský", "South Moravia", ("Brno", 16.61, 49.2), "51 53 54", "05"), "59": ("Moravskoslezský", "Moravia-Silesia", ("Ostrava", 18.29, 49.83), "55 59", "069"), "56": ("Vysočina", "Vysočina", ("Jihlava", 15.59, 49.4), "56", "066"),
     "57": ("Zlínský", "Zlín", ("Zlín", 17.67, 49.23), "57", "067"), "58": ("Olomoucký", "Olomouc", ("Olomouc", 17.25, 49.59), "58", "068")}
ZONE = {"2": ("Prague", "2"), "3": ("The west and the south", "37"), "4": ("The north", "48"), "5": ("The east", "51")}  # name, the region with the biggest city
START = {"2": "220 221 222 224 225 226 227 233 234 235 241 242 245 255 257 266 267 271 272 296", "31": "311 312 313 314 315 317 318 321 323 325 326 327", "35": "352 353 354 355", "37": "371 373 374 376 377 378 379", "38": "380 381 382 383 384 385 386 387 388",
         "47": "411 412 413 415 416 417 474 475 476 477", "46": "460 461 465 466 468 469", "48": "481 482 483 484 485 487 488", "49": "491 493 494 495 499", "51": "511 513 514 515 516 517 518 519 530 532 533 538 539 541 542 543 544 545 546 547 549",
         "59": "553 554 556 558 595 596 597", "56": "560 561 562 564 565 566 567 568 569", "57": "570 571 572 573 577", "58": "581 582 583 584 585 587 588"}
CITIES = [("Prague", 14.43, 50.08, 1357), ("Brno", 16.61, 49.2, 400), ("Ostrava", 18.29, 49.83, 285), ("Plzeň", 13.38, 49.74, 181), ("Liberec", 15.06, 50.77, 107), ("Olomouc", 17.25, 49.59, 102), ("České Budějovice", 14.47, 48.97, 97), ("Hradec Králové", 15.83, 50.21, 93), ("Karlovy Vary", 12.87, 50.23, 49), ("Jihlava", 15.59, 49.4, 53), ("Zlín", 17.67, 49.23, 74)]

if __name__ == "__main__":
    SRC, WORK, LEARN = sys.argv[1:4]; id_ = {v[0]: k for k, v in C.items()}
    fs = [f for f in q.rd(f"{SRC}/adm1.geojson")["features"] if f["properties"]["adm0_a3"] == "CZE"]
    for f in fs: f["properties"] = {"id": id_[f["properties"]["name"]]}
    json.dump({"type": "FeatureCollection", "features": fs}, open(f"{WORK}/cz.json", "w")); gj = q.simplify(f"{WORK}/cz.json", "45%", WORK, "id"); G = {f["properties"]["id"]: make_valid(q.shape(f["geometry"])) for f in gj["features"]}; assert set(G) == set(C), list(G)
    view = box(4, 44, 27, 56); nb = [make_valid(q.shape(f["geometry"])).intersection(view) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] != "CZE"]
    more = lambda k: ([["Codes", ", ".join(C[k][3].split())]] if " " in C[k][3] else []) + ([["Until 2002", C[k][4]]] if C[k][4] else [])
    # three codes are too long for the map on a phone: 51–54, the 52 does not exist
    code = [dict(key=k, n=n, a="51–54" if k == "51" else c.replace(" ", "/"), g=k[0], geom=G[k], city=city, more=more(k) or None) for k, (_, n, city, c, _o) in C.items()]
    zone = [dict(key=z, n=n, a=z, g=z, geom=unary_union([G[k].buffer(.002) for k in C if k[0] == z]).buffer(-.002), city=C[big][2]) for z, (n, big) in ZONE.items()]
    D = q.write(KEY, LEARN, P, {"1": zone, "2": code}, base=dict(land=unary_union([g for g in nb if not g.is_empty]).simplify(.008), names=[("Germany", 12.25, 50.85), ("Poland", 17.3, 50.75), ("Austria", 15.3, 48.5), ("Slovakia", 18.35, 48.75)], cities=CITIES), minarea=1)
    D["codes"] = {k: v[3] for k, v in C.items()}; D["start"] = START; q.write_js(f"{LEARN}/data/{KEY}.js", "window.LEARN_DATA", D)  # the codes of an area, and how real numbers begin, for the questions
    print(D["fit"], {k: v["l"] for k, v in D["layers"]["2"]["items"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
