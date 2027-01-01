"""Data and index of "Learnable Phone Codes Greece" (greece-phone): the zones of the first two digits.

    MAPSHAPER=.../mapshaper python -X utf8 greece_phone.py SRC LEARN TOWNS

SRC: ne_10m_admin_1_states_provinces.geojson and ne_10m_admin_0_countries.geojson from Natural Earth (public domain). TOWNS: the file to write for state_roads.py, like cities500.txt of GeoNames. Then state_roads.py and places_hand.py.
Codes: Wikipedia (en) "Telephone numbers in Greece", compared with the list of libphonenumber (Google: resources/geocoding/en/30.txt): 240 of 243 codes are in both, with the same towns. 2428, 2646 and 2654 are only in
Wikipedia. 2293, 2428 and 2654 are not on the map.
The areas of the codes are not official regions, and there is no free file with them. So every place has the digit of the nearest town that gives a code its name (TOWNS, GeoNames, CC BY 4.0), and an island has one digit."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from digit_zones import zones
from natural_earth_towns import map_towns, towns_of
from shapely import make_valid
from shapely.geometry import Point, box
from shapely.ops import unary_union

KEY = "greece-phone"; P = q.Proj(19.3, 41.8, 72)
#        name, biggest city
ZONE = {"1": ("Athens and Piraeus", ("Athens", 23.73, 37.98)), "2": ("Central Greece and the Aegean Islands", ("Rhodes", 28.22, 36.44)), "3": ("Thessaloniki and central Macedonia", ("Thessaloniki", 22.94, 40.64)),
        "4": ("Thessaly and western Macedonia", ("Larissa", 22.42, 39.64)), "5": ("The northeast, with Kavala", ("Kavala", 24.41, 40.94)), "6": ("The west, with Corfu and Patras", ("Patras", 21.74, 38.25)),
        "7": ("The Peloponnese", ("Kalamata", 22.11, 37.04)), "8": ("Crete", ("Heraklion", 25.14, 35.34))}
# code without the first 2, its towns with lon and lat
TOWNS = """
    1 Athens 23.73 37.98, Piraeus 23.65 37.94, Salamina 23.49 37.96, Elefsina 23.54 38.04, Acharnes 23.73 38.08, Kifisia 23.81 38.07, Glyfada 23.76 37.87, Koropi 23.87 37.90;
    221 Chalkida 23.60 38.46; 222 Kymi 24.10 38.63, Skyros 24.56 38.91; 223 Aliveri 24.03 38.42; 224 Karystos 24.42 38.01; 226 Aidipsos 23.05 38.88; 227 Mantoudi 23.48 38.80;
    228 Psachna 23.64 38.58; 229 Eretria 23.80 38.40; 231 Lamia 22.43 38.90; 232 Domokos 22.30 39.13; 233 Atalanti 23.00 38.65; 234 Amfikleia 22.59 38.64; 235 Kamena Vourla 22.79 38.78;
    236 Spercheiada 22.13 38.91; 237 Karpenisi 21.80 38.91; 238 Stylida 22.62 38.92; 241 Rhodes 28.22 36.44; 242 Kos 27.29 36.89; 243 Kalymnos 26.98 36.95, Astypalaia 26.35 36.55;
    244 Archangelos 28.11 36.21; 245 Karpathos 27.21 35.51; 246 Symi 27.84 36.62; 247 Leros 26.85 37.15, Patmos 26.55 37.31; 251 Mytilene 26.56 39.11; 252 Agiasos 26.37 39.08;
    253 Kalloni 26.21 39.23; 254 Myrina 25.06 39.88; 261 Livadeia 22.88 38.44; 262 Thiva 23.32 38.33; 263 Vilia 23.34 38.17; 264 Thisvi 22.97 38.26; 265 Amfissa 22.38 38.53;
    266 Lidoriki 22.20 38.52; 267 Arachova 22.58 38.48; 268 Aliartos 23.10 38.37; 271 Chios 26.14 38.37; 272 Kardamyla 26.09 38.54; 273 Samos 26.98 37.75; 274 Volissos 25.93 38.48;
    275 Agios Kirykos 26.29 37.61; 281 Ermoupoli 24.94 37.44; 282 Andros 24.94 37.84; 283 Tinos 25.16 37.54; 284 Paros 25.15 37.08; 285 Amorgos 25.90 36.83, Naxos 25.38 37.10;
    286 Folegandros 24.92 36.63, Santorini 25.43 36.42; 287 Kimolos 24.58 36.79, Milos 24.43 36.74; 288 Kea 24.35 37.63; 289 Mykonos 25.33 37.45; 291 Saronida 23.91 37.75; 292 Lavrio 24.06 37.71;
    294 Rafina 24.01 38.02; 295 Afidnes 23.84 38.20; 296 Megara 23.34 37.99; 297 Aegina 23.43 37.75; 298 Poros 23.45 37.50, Troizina 23.36 37.50, Hydra 23.47 37.35, Spetses 23.15 37.26;
    299 Kalyvia Thorikou 23.93 37.84; 31 Thessaloniki 22.93 40.64; 321 Serres 23.55 41.08; 322 Nigrita 23.50 40.91; 323 Sidirokastro 23.39 41.23; 324 Nea Zichni 23.83 41.03;
    325 Irakleia 23.28 41.18; 327 Rodopoli 23.00 41.27; 331 Veroia 22.20 40.52; 332 Naousa 22.07 40.63; 333 Alexandreia 22.44 40.63; 341 Kilkis 22.87 40.99; 343 Polykastro 22.57 40.99;
    351 Katerini 22.51 40.27; 352 Litochoro 22.50 40.10; 353 Aiginio 22.54 40.50; 371 Polygyros 23.44 40.38; 372 Arnaia 23.60 40.49; 373 Nea Moudhania 23.28 40.24; 374 Kassandreia 23.41 40.05;
    375 Nikiti 23.67 40.22; 376 Stratonion 23.82 40.51; 377 Ierissos 23.88 40.40, Karyes 24.24 40.26; 381 Edessa 22.05 40.80; 382 Giannitsa 22.41 40.79; 384 Aridaia 22.06 40.97;
    385 Florina 21.41 40.78; 386 Amyntaio 21.68 40.69; 391 Chalkidona 22.60 40.73; 392 Peraia 22.93 40.50; 393 Lagkadikia 23.25 40.64; 394 Lagkadas 23.07 40.75; 395 Sochos 23.36 40.82;
    396 Vasilika 23.14 40.48; 397 Asprovalta 23.71 40.73; 399 Nea Kallikrateia 23.06 40.31; 41 Larisa 22.42 39.63; 421 Volos 22.95 39.37; 422 Almyros 22.76 39.18; 423 Kala Nera 23.12 39.31;
    424 Skopelos 23.73 39.12, Alonnisos 23.87 39.15; 425 Velestino 22.75 39.38; 426 Zagora 23.10 39.45; 427 Skiathos 23.49 39.16; 431 Trikala 21.77 39.55; 432 Kalambaka 21.63 39.71;
    433 Farkadona 22.07 39.60; 434 Pyli 21.62 39.46; 441 Karditsa 21.92 39.36; 443 Sofades 22.10 39.33; 444 Palamas 22.08 39.47; 445 Mouzaki 21.66 39.43; 461 Kozani 21.79 40.30;
    462 Grevena 21.43 40.08; 463 Ptolemaida 21.68 40.51; 464 Servia 21.99 40.18; 465 Siatista 21.54 40.26; 467 Kastoria 21.26 40.52; 468 Neapoli 21.39 40.32; 491 Farsala 22.38 39.29;
    492 Tyrnavos 22.29 39.74; 493 Elassona 22.19 39.89; 494 Agia 22.76 39.72; 495 Makrychori 22.48 39.80; 51 Kavala 24.41 40.94; 521 Drama 24.15 41.15; 522 Prosotsani 23.97 41.18;
    523 Kato Nevrokopi 23.87 41.35; 524 Paranesti 24.50 41.27; 531 Komotini 25.41 41.12; 532 Sapes 25.69 41.03; 533 Xylagani 25.42 40.97; 534 Iasmos 25.19 41.13; 535 Nea Kallisti 25.27 41.07;
    541 Xanthi 24.89 41.13; 542 Stavroupoli 24.70 41.20; 544 Echinos 24.97 41.28; 551 Alexandroupoli 25.88 40.85, Samothraki 25.53 40.47; 552 Orestiada 26.53 41.50; 553 Didymoteicho 26.49 41.35;
    554 Soufli 26.30 41.19; 555 Feres 26.17 40.89; 556 Kyprinos 26.23 41.58; 591 Chrysoupolis 24.69 40.99; 592 Eleftheroupolis 24.25 40.91; 593 Thasos 24.71 40.78; 594 Nea Peramos 24.30 40.84;
    61 Patra 21.74 38.25; 621 Pyrgos 21.44 37.68; 622 Amaliada 21.35 37.80; 623 Lechaina 21.27 37.93; 624 Olympia 21.63 37.64; 625 Krestena 21.62 37.59; 626 Andritsaina 21.91 37.48;
    631 Mesolongi 21.43 38.37; 632 Aitoliko 21.35 38.44; 634 Nafpaktos 21.83 38.39; 635 Mataranga 21.47 38.52; 641 Agrinio 21.41 38.62; 642 Amfilochia 21.17 38.86; 643 Vonitsa 20.89 38.92;
    644 Thermo 21.67 38.57; 645 Lefkada 20.70 38.83; 646 Astakos 21.08 38.54; 647 Fyteies 21.18 38.70; 651 Ioannina 20.85 39.66; 653 Asprangeloi 20.73 39.82; 655 Konitsa 20.76 40.05;
    656 Metsovo 21.18 39.77; 657 Delvinaki 20.46 39.93; 658 Zitsa 20.65 39.75; 659 Kalentzi 20.98 39.57; 661 Corfu 19.92 39.62; 662 Lefkimmi 20.07 39.42; 663 Kassiopi 19.92 39.79;
    664 Filiates 20.31 39.60; 665 Igoumenitsa 20.27 39.50; 666 Paramythia 20.51 39.47; 671 Argostolion 20.49 38.18; 674 Sami 20.65 38.25, Ithaca 20.72 38.37; 681 Arta 20.99 39.16;
    682 Preveza 20.75 38.96; 683 Filippiada 20.88 39.20; 684 Kanalaki 20.60 39.23; 685 Vourgareli 21.19 39.37; 691 Aigio 22.08 38.25; 692 Kalavryta 22.11 38.03; 693 Kato Achaia 21.55 38.15;
    694 Chalandritsa 21.78 38.11; 695 Zakynthos 20.90 37.78; 696 Akrata 22.32 38.15; 71 Tripoli 22.38 37.51; 721 Kalamata 22.11 37.04; 722 Messini 22.00 37.05; 723 Pylos 21.70 36.91;
    724 Meligalas 21.97 37.22; 725 Koroni 21.96 36.80; 731 Sparta 22.43 37.07; 732 Molaoi 22.85 36.81; 733 Gytheio 22.56 36.76; 734 Neapoli Voion 23.06 36.51; 735 Skala 22.67 36.85;
    736 Kythira 22.99 36.15; 741 Corinth 22.93 37.94; 742 Kiato 22.75 38.01; 743 Xylokastro 22.63 38.08; 744 Loutraki 22.98 37.98; 746 Nemea 22.66 37.82; 747 Stymfalia 22.47 37.87;
    751 Argos 22.73 37.63; 752 Nafplio 22.81 37.57; 753 Lygourio 23.04 37.61; 754 Kranidi 23.16 37.38, Ermioni 23.25 37.38, Porto Cheli 23.15 37.32, Didyma 23.17 37.46; 755 Astros 22.72 37.40; 757 Leonidio 22.86 37.17; 761 Kyparissia 21.67 37.25;
    763 Gargalianoi 21.64 37.07; 765 Kopanaki 21.82 37.29; 791 Megalopoli 22.14 37.40; 792 Kastri 22.56 37.40; 795 Vytina 22.18 37.67; 796 Levidi 22.30 37.68; 797 Tropaia 21.96 37.73;
    81 Heraklion 25.14 35.34; 821 Chania 24.03 35.51; 822 Kissamos 23.65 35.49; 823 Kantanos 23.74 35.33; 824 Kolympari 23.78 35.54; 825 Vamos 24.20 35.41; 831 Rethymno 24.48 35.37;
    832 Spili 24.53 35.22; 833 Amari 24.65 35.22; 834 Perama 24.70 35.37; 841 Agios Nikolaos 25.72 35.19; 842 Ierapetra 25.74 35.01; 843 Sitia 26.10 35.21; 844 Tzermiado 25.49 35.20;
    891 Arkalochori 25.27 35.15; 892 Moires 24.87 35.05; 893 Pyrgos 25.16 35.01; 894 Agia Varvara 25.00 35.13; 895 Ano Viannos 25.41 35.05; 897 Chersonisos 25.38 35.31;
"""
CITIES = [("Athens", 23.73, 37.98, 664), ("Thessaloniki", 22.94, 40.64, 318), ("Patras", 21.74, 38.25, 168), ("Heraklion", 25.14, 35.34, 144), ("Larissa", 22.42, 39.64, 147), ("Volos", 22.95, 39.37, 86), ("Ioannina", 20.85, 39.66, 66), ("Kavala", 24.41, 40.94, 54), ("Rhodes", 28.22, 36.44, 50), ("Corfu", 19.92, 39.62, 40)]


def areas(points, land, **more):
    """the biggest piece of land by zones(), an island as a whole by its nearest town"""
    own, *isles = sorted(q._polys(land), key=lambda p: -p.area); Z, hit = zones([p for p in points if own.buffer(.02).contains(Point(p[1:]))], own, **more); add = {}
    for g in isles: add.setdefault(min(points, key=lambda p: g.distance(Point(p[1:])))[0], []).append(g)
    return {d: unary_union([Z.get(d, q.MultiPolygon()), *add.get(d, [])]) for d in sorted({*Z, *add})}, hit

# the towns of the road map: name, lon, lat, thousand people (GeoNames)
MAP_TOWNS = """
    Athens 23.73 37.98 664; Piraeus 23.65 37.94 164; Thessaloniki 22.93 40.64 318; Patras 21.74 38.25 168; Larissa 22.42 39.63 147; Heraklion 25.14 35.33 137; Volos 22.95 39.37 86;
    Ioannina 20.85 39.66 66; Trikala 21.77 39.55 62; Chalkida 23.60 38.46 59; Serres 23.55 41.08 58; Rhodes 28.22 36.44 56; Kalamata 22.11 37.04 54; Kavala 24.41 40.94 54; Chania 24.03 35.51 54;
    Katerini 22.51 40.27 53; Alexandroupoli 25.88 40.85 53; Lamia 22.43 38.90 52; Xanthi 24.89 41.13 48; Agrinio 21.41 38.62 47; Komotini 25.41 41.12 46; Drama 24.15 41.15 45;
    Veria 22.20 40.52 44; Corfu 19.92 39.62 40; Kozani 21.79 40.30 36; Karditsa 21.92 39.36 33; Rethymno 24.48 35.37 32; Thiva 23.32 38.33 32; Corinth 22.95 37.94 30; Tripoli 22.38 37.51 27;
    Mytilene 26.56 39.11 28; Chios 26.14 38.37 24; Kilkis 22.87 40.99 23; Pyrgos 21.44 37.68 22; Argos 22.73 37.63 22; Arta 20.99 39.16 22; Livadeia 22.88 38.44 21; Kos 27.29 36.89 19;
    Edessa 22.05 40.80 19; Florina 21.41 40.78 18; Preveza 20.75 38.96 17; Sparta 22.43 37.07 16; Orestiada 26.53 41.50 16; Nafplio 22.81 37.57 15; Kastoria 21.26 40.52 13;
    Nafpaktos 21.83 38.39 13; Grevena 21.43 40.08 11; Polygyros 23.44 40.38 10; Igoumenitsa 20.27 39.50 9; Argostoli 20.49 38.18 10; Zakynthos 20.90 37.78 12; Lefkada 20.70 38.83 9;
    Agios Nikolaos 25.72 35.19 11; Ierapetra 25.74 35.01 12; Sitia 26.10 35.21 9; Mykonos 25.33 37.45 11; Karpenisi 21.80 38.91 7; Amfissa 22.38 38.53 7; Megara 23.34 37.99 23;
    Kalymnos 26.98 36.95 12; Karystos 24.42 38.01 5; Kyparissia 21.67 37.25 5; Metsovo 21.18 39.77 3; Leonidio 22.86 37.17 3; Konitsa 20.76 40.05 3; Skiathos 23.49 39.16 5; Naxos 25.38 37.10 7;
    Santorini 25.43 36.42 15; Samos 26.97 37.75 9; Kythira 22.99 36.15 1; Monemvasia 23.05 36.69 1; Thasos 24.71 40.78 3; Myrina 25.06 39.88 6; Karpathos 27.21 35.51 3; Ermoupoli 24.94 37.44 11
"""

if __name__ == "__main__":
    SRC, LEARN, TXT = sys.argv[1:4]; map_towns(TXT, "GR", [(n, x, y, w) for n, x, y, w in towns_of(MAP_TOWNS)]); T = [(c.split()[0], *t.rsplit(" ", 2)) for c in TOWNS.replace("\n", " ").split(";") if c.strip() for t in [x.strip() for x in c.strip().split(" ", 1)[1].split(",")]]
    codes = {}; [codes.setdefault(k[0], {}).setdefault(k) for k, *_ in T]
    land = unary_union([make_valid(q.shape(f["geometry"])).buffer(.001) for f in q.rd(f"{SRC}/ne_10m_admin_1_states_provinces.geojson")["features"] if f["properties"]["adm0_a3"] == "GRC"])
    land = q.MultiPolygon([p for p in q._polys(land.simplify(.008).buffer(0)) if p.area > .0018])
    Z, hit = areas([(k[0], float(x), float(y)) for k, _, x, y in T], land, step=4, near=2, smooth=2, crumb=.02); print({d: round(float(h), 2) for d, h in hit.items()})
    zone = [dict(key="2" + z, n=n, a="2" + z, g="2" + z, geom=Z[z], city=city) for z, (n, city) in ZONE.items()]
    view = box(5, 28, 45, 50); nb = unary_union([make_valid(q.shape(f["geometry"])).intersection(view) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] not in ("GRC",)]).simplify(.015)
    D = q.write(KEY, LEARN, P, {"2": zone}, base=dict(land=nb, names=[("Albania", 20.1, 41.0), ("North Macedonia", 21.6, 41.5), ("Bulgaria", 24.6, 42.1), ("Turkey", 28.7, 38.9), ("Italy", 16.8, 40.2)], cities=CITIES), minarea=.5)
    D["layers"]["2"]["items"]["21"]["l"] = [[308, 346.5, 9]]  # beside the dot of Athens, not on it
    D["codes"] = {"2" + z: " ".join("2" + k for k in c) for z, c in sorted(codes.items())}; q.write_js(f"{LEARN}/data/{KEY}.js", "window.LEARN_DATA", D)  # all real codes, for the questions
    print(D["fit"], {k: v["b"] for k, v in D["layers"]["2"]["items"].items()}, {z: len(c) for z, c in codes.items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
