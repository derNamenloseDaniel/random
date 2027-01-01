"""Data and index of "Learnable Phone Codes Ghana" (ghana-phone) and "Learnable States Nigeria" (nigeria-states).

    python -X utf8 west_africa.py SRC LEARN ghana|nigeria TOWNS

SRC: ne_10m_admin_0_countries.geojson and ne_10m_admin_1_states_provinces.geojson from Natural Earth (public domain), NGA_ADM1.geojson from geoBoundaries (gbOpen, CC BY 4.0, Natural Earth has Abuja on the edge of its own state).
Natural Earth still has the ten regions that Ghana had until 2019: phone codes and the letters of addresses were made for these.
TOWNS: the file to write for state_roads.py, like cities500.txt of GeoNames. Then state_roads.py and places_hand.py.
Ghana: the phone codes are the same in Wikipedia ("Telephone numbers in Ghana") and in libphonenumber of Google (resources/geocoding/en/233.txt). The letters of the ten regions are the same in Wikipedia ("Postal codes in Ghana")
and in the package ghana-regions-districts-cities-gps (MIT). The package also has six new letters for the regions made in 2019 (H, M, O, S, T, Y), Wikipedia does not: so they are not in the quiz."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q, shapely
from natural_earth_towns import map_towns, towns_of
from shapely import make_valid
from shapely.geometry import box
from shapely.ops import unary_union

# name in Natural Earth: last digit of the code, letter of addresses, name on the page, main town
GH = {"Greater Accra": ("0", "G", "Greater Accra", ("Accra", -.2, 5.56), "Tema, Madina, Ada"), "Western": ("1", "W", "Western", ("Takoradi", -1.76, 4.9), "Tarkwa, Axim, Elubo"), "Ashanti": ("2", "A", "Ashanti", ("Kumasi", -1.62, 6.69), "Obuasi, Mampong, Konongo"),
      "Central": ("3", "C", "Central", ("Cape Coast", -1.25, 5.11), "Winneba, Swedru"), "Eastern": ("4", "E", "Eastern", ("Koforidua", -.26, 6.09), "Nkawkaw, Nsawam, Suhum"), "Brong Ahafo": ("5", "B", "Brong Ahafo", ("Sunyani", -2.33, 7.34), "Techiman, Berekum, Wenchi"),
      "Volta": ("6", "V", "Volta", ("Ho", .47, 6.6), "Hohoe, Aflao, Keta"), "Northern": ("7", "N", "Northern", ("Tamale", -.84, 9.4), "Yendi, Salaga, Damongo"), "Upper East": ("8", "U", "Upper East", ("Bolgatanga", -.85, 10.79), "Navrongo, Bawku"), "Upper West": ("9", "X", "Upper West", ("Wa", -2.5, 10.06), "Lawra, Tumu")}
GH_TOWNS = """
    Accra -0.20 5.56 2500; Kumasi -1.62 6.69 2000; Tamale -0.84 9.40 560; Takoradi -1.76 4.90 400; Tema -0.01 5.67 180; Cape Coast -1.25 5.11 190; Obuasi -1.67 6.20 175; Koforidua -0.26 6.09 130; Sunyani -2.33 7.34 135; Techiman -1.94 7.58 105; Ho 0.47 6.60 100; Wa -2.50 10.06 100; Bolgatanga -0.85 10.79 90;
    Winneba -0.62 5.35 60; Nkawkaw -0.77 6.55 60; Swedru -0.70 5.53 70; Hohoe 0.47 7.15 60; Yendi -0.01 9.44 60; Berekum -2.58 7.45 65; Dormaa Ahenkro -2.88 7.28 40; Tarkwa -1.98 5.30 45; Bawku -0.24 11.06 60; Navrongo -1.09 10.89 30; Kintampo -1.73 8.06 45; Wenchi -2.10 7.74 40; Konongo -1.22 6.62 40; Mampong -1.40 7.06 42;
    Nsawam -0.35 5.81 50; Suhum -0.45 6.04 45; Oda -0.98 5.93 60; Dunkwa -1.78 5.97 30; Axim -2.24 4.87 27; Elubo -2.77 5.28 15; Aflao 1.19 6.12 60; Keta 0.99 5.92 23; Ada 0.63 5.78 15; Kpandu 0.30 7.00 28; Nkwanta 0.52 8.26 17; Kete Krachi -0.05 7.80 15; Salaga -0.52 8.55 25; Damongo -1.82 9.08 20; Bole -2.48 9.03 8; Lawra -2.90 10.64 7; Tumu -1.98 10.88 9;
    Walewale -0.80 10.35 15; Gambaga -0.44 10.53 8; Buipe -1.47 8.79 10; Yeji -0.66 8.22 20; Atebubu -0.99 7.75 25; Ejura -1.36 7.39 30; Bekwai -1.58 6.45 12; Goaso -2.52 6.80 20; Bibiani -2.32 6.46 30; Sefwi Wiawso -2.49 6.21 11; Enchi -2.82 5.82 10; Mpraeso -0.73 6.58 12; Donkorkrom -0.10 6.88 8; Akosombo 0.05 6.30 15; Paga -1.11 10.99 8
"""
# state: group, capital, biggest city where it is another one
NG = {"Lagos": ("sw", ("Ikeja", 3.34, 6.6), "Lagos"), "Ogun": ("sw", ("Abeokuta", 3.35, 7.15), 0), "Oyo": ("sw", ("Ibadan", 3.9, 7.39), 0), "Osun": ("sw", ("Osogbo", 4.56, 7.77), 0), "Ondo": ("sw", ("Akure", 5.19, 7.25), 0), "Ekiti": ("sw", ("Ado Ekiti", 5.22, 7.62), 0),
      "Edo": ("ss", ("Benin City", 5.62, 6.34), 0), "Delta": ("ss", ("Asaba", 6.73, 6.2), "Warri"), "Bayelsa": ("ss", ("Yenagoa", 6.27, 4.93), 0), "Rivers": ("ss", ("Port Harcourt", 7.01, 4.79), 0), "Akwa Ibom": ("ss", ("Uyo", 7.93, 5.04), 0), "Cross River": ("ss", ("Calabar", 8.33, 4.96), 0),
      "Enugu": ("se", ("Enugu", 7.5, 6.45), 0), "Anambra": ("se", ("Awka", 7.07, 6.21), "Onitsha"), "Imo": ("se", ("Owerri", 7.03, 5.48), 0), "Abia": ("se", ("Umuahia", 7.49, 5.53), "Aba"), "Ebonyi": ("se", ("Abakaliki", 8.11, 6.32), 0),
      "Kwara": ("nc", ("Ilorin", 4.55, 8.5), 0), "Niger": ("nc", ("Minna", 6.55, 9.61), 0), "Federal Capital Territory": ("nc", ("Abuja", 7.49, 9.06), 0), "Kogi": ("nc", ("Lokoja", 6.74, 7.8), 0), "Nasarawa": ("nc", ("Lafia", 8.52, 8.49), 0), "Benue": ("nc", ("Makurdi", 8.53, 7.73), 0), "Plateau": ("nc", ("Jos", 8.89, 9.92), 0),
      "Sokoto": ("nw", ("Sokoto", 5.24, 13.06), 0), "Kebbi": ("nw", ("Birnin Kebbi", 4.2, 12.45), 0), "Zamfara": ("nw", ("Gusau", 6.66, 12.17), 0), "Katsina": ("nw", ("Katsina", 7.6, 12.99), 0), "Kano": ("nw", ("Kano", 8.52, 12.0), 0), "Jigawa": ("nw", ("Dutse", 9.34, 11.76), 0), "Kaduna": ("nw", ("Kaduna", 7.44, 10.52), 0),
      "Bauchi": ("ne", ("Bauchi", 9.84, 10.31), 0), "Gombe": ("ne", ("Gombe", 11.17, 10.29), 0), "Yobe": ("ne", ("Damaturu", 11.96, 11.75), "Potiskum"), "Borno": ("ne", ("Maiduguri", 13.16, 11.85), 0), "Adamawa": ("ne", ("Yola", 12.48, 9.2), 0), "Taraba": ("ne", ("Jalingo", 11.36, 8.89), 0)}
# only colors that two of these name: The Guardian Nigeria ("The Many Coat of Colours Of The Nigerian Local Taxis"), Pulse ("cab colours in different cities"), news about the order of a state (The Tide for Rivers, naijauto for Oyo, EDSTMA for Edo, the rule of May 2025 for Kwara)
# two sources each, or photos of two people (Ogun)
TAXI = {"Lagos": "yellow, two black stripes", "Enugu": "yellow, two black stripes", "Federal Capital Territory": "green, white stripes", "Rivers": "blue and white", "Oyo": "brown, yellow roof", "Ogun": "green, yellow stripes", "Kwara": "yellow and green", "Edo": "yellow and red", "Ondo": "light blue and yellow"}
NG_TOWNS = """
    Lagos 3.39 6.45 15000; Kano 8.52 12.00 4300; Ibadan 3.90 7.39 3800; Abuja 7.49 9.06 3600; Port Harcourt 7.01 4.79 3300; Benin City 5.62 6.34 1800; Onitsha 6.79 6.15 1500; Kaduna 7.44 10.52 1150; Aba 7.37 5.11 1100; Ilorin 4.55 8.50 1000; Jos 8.89 9.92 950; Warri 5.75 5.52 900; Enugu 7.50 6.45 850; Maiduguri 13.16 11.85 800;
    Zaria 7.70 11.08 770; Osogbo 4.56 7.77 740; Akure 5.19 7.25 720; Sokoto 5.24 13.06 680; Uyo 7.93 5.04 1200; Abeokuta 3.35 7.15 600; Bauchi 9.84 10.31 600; Calabar 8.33 4.96 600; Ado Ekiti 5.22 7.62 500; Katsina 7.60 12.99 500; Ogbomosho 4.25 8.13 500; Gombe 11.17 10.29 500; Minna 6.55 9.61 450; Yola 12.48 9.20 400; Makurdi 8.53 7.73 400; Owerri 7.03 5.48 900;
    Gusau 6.66 12.17 350; Ikeja 3.34 6.60 320; Umuahia 7.49 5.53 300; Awka 7.07 6.21 300; Abakaliki 8.11 6.32 300; Birnin Kebbi 4.20 12.45 300; Lafia 8.52 8.49 330; Yenagoa 6.27 4.93 350; Asaba 6.73 6.20 250; Lokoja 6.74 7.80 250; Damaturu 11.96 11.75 200; Jalingo 11.36 8.89 200; Dutse 9.34 11.76 180; Potiskum 11.08 11.71 230; Ife 4.56 7.48 380; Ijebu Ode 3.92 6.82 230;
    Oyo 3.93 7.85 430; Ondo 4.84 7.10 350; Sapele 5.68 5.89 240; Nsukka 7.39 6.86 300; Okene 6.24 7.55 480; Bida 6.01 9.08 270; Funtua 7.32 11.52 250; Mubi 13.27 10.27 230; Gboko 9.00 7.33 400; Otukpo 8.13 7.19 130; Ikom 8.71 5.96 60; Ogoja 8.80 6.66 60; Saki 3.39 8.67 220; Kontagora 5.47 10.40 110; Suleja 7.18 9.18 260; Hadejia 10.04 12.45 110; Nguru 10.45 12.88 110;
    Biu 12.19 10.61 120; Wukari 9.78 7.87 110; Bonny 7.17 4.45 30; Kafanchan 8.30 9.58 90; New Bussa 4.52 9.88 30; Badagry 2.88 6.42 30; Lekki 3.47 6.44 400; Auchi 6.26 7.07 60; Numan 12.03 9.47 80; Bama 13.69 11.52 100; Gashua 11.05 12.87 125; Malumfashi 7.62 11.78 100; Yelwa 4.75 10.83 50; Kabba 6.07 7.83 60; Keffi 7.87 8.85 90
"""
SRC, LEARN, WHAT, TXT = sys.argv[1:5]; CC, A3 = {"ghana": ("GH", "GHA"), "nigeria": ("NG", "NGA")}[WHAT]; KEY = {"ghana": "ghana-phone", "nigeria": "nigeria-states"}[WHAT]
P = {"ghana": q.Proj(-3.3, 11.3, 110), "nigeria": q.Proj(2.6, 14.0, 62)}[WHAT]; TOWNS = towns_of({"ghana": GH_TOWNS, "nigeria": NG_TOWNS}[WHAT]); map_towns(TXT, CC, TOWNS)
W = q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"]; F = [f for f in q.rd(f"{SRC}/ne_10m_admin_1_states_provinces.geojson")["features"] if f["properties"]["adm0_a3"] == A3] if WHAT == "ghana" else q.rd(f"{SRC}/NGA_ADM1.geojson")["features"]
names = [f["properties"].get("name") or f["properties"]["shapeName"].replace("Abuja F", "F") for f in F]; G = dict(zip(names, (make_valid(g) for g in shapely.coverage_simplify([make_valid(q.shape(f["geometry"])) for f in F], {"ghana": .008, "nigeria": .016}[WHAT])))); view = {"ghana": box(-12, -3, 10, 20), "nigeria": box(-8, -4, 26, 23)}[WHAT]
base = dict(land=unary_union([make_valid(q.shape(f["geometry"])).intersection(view) for f in W if f["properties"]["ADM0_A3"] != A3 or WHAT == "nigeria"]).simplify(.03), cities=[t[:4] for t in sorted(TOWNS, key=lambda t: -t[3])[:15]])
base["names"] = {"ghana": [("Ivory Coast", -3.6, 7.6), ("Burkina Faso", -1.5, 11.5), ("Togo", .95, 8.6)], "nigeria": [("Benin", 2.35, 9.6), ("Niger", 7.9, 14.2), ("Cameroon", 11.9, 6.1), ("Chad", 15.2, 12.3)]}[WHAT]
if WHAT == "ghana":
    assert set(names) == set(GH), names; T = lambda k: [["Also", GH[k][4]]]
    code = [dict(key="3" + v[0], n=v[2], a="03" + v[0], g=v[0], geom=G[k], city=v[3], more=T(k)) for k, v in sorted(GH.items(), key=lambda x: x[1][0])]; letter = [dict(key=v[1], a=v[1], n=v[2], g=v[0], geom=G[k], city=v[3], more=T(k)) for k, v in sorted(GH.items(), key=lambda x: x[1][1])]
    D = q.write(KEY, LEARN, P, {"1": code, "letter": letter}, base=base)
else:
    assert set(names) == set(NG), set(names) ^ set(NG); K = {n: f["properties"]["shapeISO"][3:] for n, f in zip(names, F)}; assert len(set(K.values())) == 37
    D = q.write(KEY, LEARN, P, {"state": [dict(key=K[k], n=k, g=v[0], geom=G[k], city=v[1], more=[*([["Biggest city", v[2]]] if v[2] else []), *([["Taxis", TAXI[k]]] if k in TAXI else [])] or None) for k, v in sorted(NG.items(), key=lambda x: K[x[0]])]}, base=base)
    I = D["layers"]["state"]["items"]  # the capitals: a second layer, the page gives them the outlines of the states
    I["FC"] |= dict(n="FCT", alt=["Federal Capital Territory", "Abuja", "FCT Abuja"])  # boards write "FCT, Abuja"
    D["layers"]["capital"] = dict(items={k: dict(n=v["city"][0], g=v["g"], city=v["city"], of=v["n"]) | (dict(skip=1) if k == "FC" else {}) for k, v in I.items()}); q.write_js(f"{LEARN}/data/{KEY}.js", "window.LEARN_DATA", D)
    X = f"{LEARN}/index/{KEY}.js"; t = open(X, encoding="utf-8").read(); import json; i = t.index("{", t.index("] =") if "] =" in t else t.index("]=")); x = json.JSONDecoder().raw_decode(t, i)[0]
    x["items"]["capital"] = [[k, v["city"][0], k, v["g"]] for k, v in I.items() if k != "FC"]; q.write_js(X, f'(window.LEARN_INDEX ||= {{}})["{KEY}"]', x)
print(KEY, D["fit"], os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
