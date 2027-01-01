"""Data and index of "Learnable Phone Codes Sweden" (sweden-phone): the zones of the first digit.

    MAPSHAPER=.../mapshaper python -X utf8 sweden_phone.py SRC LEARN

SRC: adm1.geojson, ne_10m_lakes.geojson and ne_10m_admin_0_countries.geojson from Natural Earth (public domain). Then natural_earth_towns.py, state_roads.py and mentions.py.
Codes: Wikipedia (sv) "Lista över svenska riktnummer", all of them compared with the list of libphonenumber (Google: resources/geocoding/sv/46.txt): the same codes and towns.
The areas of the codes are not the counties, and there is no free file with them. So every place has the digit of the nearest town that gives a code its name (TOWNS, with the towns that came to 08 in the 1990s).
Checked against the map https://commons.wikimedia.org/wiki/File:SWE_Areacodes.svg: the same eight zones, in the same places."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from digit_zones import zones
from shapely import make_valid
from shapely.geometry import box
from shapely.ops import unary_union

KEY = "sweden-phone"; P = q.Proj(10.8, 69.1, 30)
#        name, biggest city
ZONE = {"1": ("The east, around Stockholm", ("Uppsala", 17.64, 59.86)), "2": ("Dalarna, Västerås and Gävle", ("Västerås", 16.55, 59.61)), "3": ("The west coast and Jönköping", ("Göteborg", 11.97, 57.71)), "4": ("The south and Gotland", ("Malmö", 13.0, 55.6)),
        "5": ("Around Lake Vänern", ("Karlstad", 13.5, 59.38)), "6": ("Sundsvall and Östersund", ("Sundsvall", 17.31, 62.39)), "8": ("Stockholm", ("Stockholm", 18.07, 59.33)), "9": ("The far north", ("Umeå", 20.26, 63.83))}
# code, its towns with lon and lat
TOWNS = """
    11 Norrköping 16.18 58.59; 120 Åtvidaberg 16.00 58.20; 121 Söderköping 16.32 58.48; 122 Finspång 15.77 58.71; 123 Valdemarsvik 16.60 58.20; 125 Vikbolandet 16.65 58.50; 13 Linköping 15.62 58.41;
    140 Tranås 14.98 58.04; 141 Motala 15.04 58.54; 142 Boxholm 15.05 58.20, Mjölby 15.12 58.33, Skänninge 15.09 58.39; 143 Vadstena 14.89 58.45; 144 Ödeshög 14.65 58.23; 150 Katrineholm 16.21 59.00;
    151 Vingåker 15.87 59.04; 152 Strängnäs 17.03 59.38; 155 Nyköping 17.01 58.75, Oxelösund 17.10 58.67; 156 Trosa 17.55 58.90, Vagnhärad 17.49 58.95; 157 Flen 16.59 59.06, Malmköping 16.73 59.13;
    158 Gnesta 17.31 59.05; 159 Mariefred 17.22 59.26; 16 Eskilstuna 16.51 59.37, Torshälla 16.47 59.42; 171 Enköping 17.08 59.64; 173 Öregrund 18.43 60.33, Östhammar 18.37 60.26; 174 Alunda 18.08 60.07;
    175 Hallstavik 18.60 60.05, Rimbo 18.37 59.75; 176 Norrtälje 18.70 59.76; 18 Uppsala 17.64 59.86; 19 Kumla 15.14 59.13, Örebro 15.21 59.27; 21 Västerås 16.55 59.62;
    220 Hallstahammar 16.23 59.61, Surahammar 16.22 59.71; 221 Köping 15.99 59.51; 222 Skinnskatteberg 15.69 59.83; 223 Fagersta 15.79 60.00, Norberg 15.92 60.06; 224 Heby 16.86 59.94, Sala 16.61 59.92;
    225 Hedemora 15.99 60.28, Säter 15.75 60.35; 226 Avesta 16.16 60.14, Krylbo 16.22 60.13; 227 Kungsör 16.10 59.42; 23 Falun 15.63 60.60; 240 Ludvika 15.19 60.15, Smedjebacken 15.41 60.14;
    241 Floda 14.79 60.51, Gagnef 15.08 60.60; 243 Borlänge 15.44 60.49; 246 Enviken 15.78 60.80, Svärdsjö 15.90 60.74; 247 Insjön 15.08 60.68, Leksand 15.00 60.73; 248 Rättvik 15.12 60.89;
    250 Mora 14.54 61.01, Orsa 14.62 61.12; 251 Älvdalen 14.04 61.23; 253 Idre 12.71 61.86, Särna 13.14 61.69; 258 Furudal 15.14 61.17; 26 Gävle 17.14 60.67, Sandviken 16.77 60.62; 270 Söderhamn 17.06 61.30;
    271 Alfta 16.07 61.35, Edsbyn 15.82 61.38; 278 Bollnäs 16.39 61.35; 280 Malung 13.71 60.68; 281 Vansbro 14.22 60.51; 290 Hofors 16.29 60.55, Storvik 16.53 60.58;
    291 Hedesunda 17.00 60.40, Österfärnebo 16.80 60.30; 292 Tärnsjö 16.93 60.15, Östervåla 17.18 60.18; 293 Söderfors 17.23 60.38, Tierp 17.52 60.34; 294 Karlholmsbruk 17.63 60.52, Skärplinge 17.77 60.47;
    295 Örbyhus 17.70 60.22; 297 Ockelbo 16.72 60.89; 300 Kungsbacka 12.08 57.49; 301 Hindås 12.45 57.70; 302 Lerum 12.27 57.77; 303 Kungälv 11.98 57.87; 304 Henån 11.68 58.24; 31 Göteborg 11.97 57.71;
    320 Kinna 12.70 57.51; 321 Ulricehamn 13.41 57.79; 322 Alingsås 12.53 57.93, Vårgårda 12.81 58.04; 325 Svenljunga 13.11 57.50, Tranemo 13.35 57.48; 33 Borås 12.94 57.72; 340 Varberg 12.25 57.11;
    345 Hyltebruk 13.24 57.00, Torup 13.08 56.96; 346 Falkenberg 12.49 56.91; 35 Halmstad 12.86 56.67; 36 Huskvarna 14.30 57.79, Jönköping 14.16 57.78; 370 Värnamo 14.04 57.19;
    371 Anderstorp 13.63 57.28, Gislaved 13.54 57.30; 372 Ljungby 13.94 56.83; 380 Nässjö 14.70 57.65; 381 Eksjö 14.97 57.67; 382 Sävsjö 14.66 57.40; 383 Vetlanda 15.08 57.43; 390 Gränna 14.47 58.02;
    392 Mullsjö 13.88 57.92; 393 Vaggeryd 14.15 57.50; 40 Malmö 13.00 55.61; 410 Trelleborg 13.16 55.38; 411 Ystad 13.82 55.43; 413 Eslöv 13.30 55.84, Höör 13.54 55.93; 414 Simrishamn 14.35 55.56;
    415 Hörby 13.66 55.85; 416 Sjöbo 13.71 55.63; 417 Tomelilla 13.96 55.54; 418 Landskrona 12.83 55.87, Svalöv 13.11 55.91; 42 Helsingborg 12.69 56.05, Höganäs 12.56 56.20; 430 Laholm 13.04 56.51;
    431 Båstad 12.85 56.43, Ängelholm 12.86 56.24; 433 Markaryd 13.60 56.46, Strömsnäsbruk 13.72 56.55; 435 Klippan 13.13 56.14, Perstorp 13.39 56.14; 44 Kristianstad 14.15 56.03; 451 Hässleholm 13.77 56.16;
    454 Karlshamn 14.86 56.17, Olofström 14.53 56.28; 455 Karlskrona 15.59 56.16; 456 Bromölla 14.47 56.08, Sölvesborg 14.57 56.05; 457 Ronneby 15.28 56.21; 459 Ryd 14.68 56.47; 46 Lund 13.19 55.71;
    470 Växjö 14.81 56.88; 471 Emmaboda 15.54 56.63; 472 Alvesta 14.56 56.90, Rydaholm 14.31 56.98; 474 Lenhovda 15.28 57.00, Åseda 15.34 57.17; 476 Älmhult 14.14 56.55; 477 Tingsryd 14.98 56.52;
    478 Lessebo 15.27 56.75; 479 Osby 13.99 56.38; 480 Kalmar 16.36 56.66; 481 Nybro 15.91 56.74; 485 Borgholm 16.66 56.88, Mörbylånga 16.38 56.52; 486 Torsås 16.00 56.41; 490 Västervik 16.64 57.76;
    491 Högsby 16.03 57.17, Oskarshamn 16.45 57.27; 492 Vimmerby 15.86 57.67; 493 Gamleby 16.41 57.90; 494 Kisa 15.63 57.99; 495 Hultsfred 15.84 57.49, Virserum 15.58 57.32; 496 Mariannelund 15.57 57.62;
    498 Hemse 18.37 57.24, Visby 18.30 57.64; 499 Mönsterås 16.45 57.04; 500 Skövde 13.85 58.39; 501 Mariestad 13.82 58.71; 502 Tidaholm 13.96 58.18; 503 Hjo 14.29 58.30; 504 Tibro 14.16 58.42;
    505 Karlsborg 14.51 58.54; 506 Hova 14.22 58.85, Töreboda 14.13 58.71; 510 Lidköping 13.16 58.51; 511 Götene 13.49 58.53, Skara 13.44 58.39; 512 Nossebro 12.72 58.19, Vara 12.95 58.26;
    513 Herrljunga 13.03 58.08; 514 Grästorp 12.68 58.33; 515 Falköping 13.55 58.17; 520 Trollhättan 12.29 58.28; 521 Vänersborg 12.32 58.38; 522 Uddevalla 11.94 58.35; 523 Lysekil 11.44 58.27;
    524 Munkedal 11.67 58.47; 525 Grebbestad 11.26 58.70; 526 Strömstad 11.17 58.94; 528 Färgelanda 11.99 58.57; 530 Mellerud 12.45 58.70; 531 Bengtsfors 12.23 59.03; 532 Åmål 12.71 59.05; 533 Säffle 12.93 59.13;
    534 Ed 11.93 58.91; 54 Karlstad 13.50 59.38; 550 Kristinehamn 14.11 59.31; 551 Gullspång 14.10 58.99; 552 Deje 13.47 59.60; 553 Molkom 13.72 59.60; 554 Kil 13.31 59.50; 555 Grums 13.11 59.35;
    560 Torsby 13.01 60.13; 563 Hagfors 13.67 60.02, Munkfors 13.54 59.84; 564 Sysslebäck 12.87 60.73; 565 Sunne 13.14 59.84; 570 Arvika 12.59 59.66; 571 Charlottenberg 12.30 59.88, Åmotfors 12.36 59.76;
    573 Årjäng 12.13 59.39; 580 Kopparberg 14.99 59.88; 581 Lindesberg 15.23 59.59; 582 Hallsberg 15.11 59.06; 583 Askersund 14.90 58.88; 584 Laxå 14.62 58.99; 585 Fjugesta 14.87 59.17, Svartå 14.53 59.13;
    586 Degerfors 14.43 59.24, Karlskoga 14.52 59.33; 587 Nora 15.04 59.52; 589 Arboga 15.84 59.39; 590 Filipstad 14.17 59.71; 591 Grythyttan 14.54 59.71, Hällefors 14.52 59.78;
    60 Sundsvall 17.31 62.39, Timrå 17.33 62.49; 611 Härnösand 17.94 62.63; 612 Kramfors 17.78 62.93; 613 Ullånger 18.17 63.00; 620 Sollefteå 17.27 63.17; 621 Junsele 16.88 63.70; 622 Näsåker 16.90 63.44;
    623 Ramsele 16.48 63.54; 624 Backe 16.40 63.82; 63 Östersund 14.64 63.18; 640 Krokom 14.45 63.33; 642 Lit 14.85 63.32; 643 Hallen 14.07 63.19; 644 Hammerdal 15.37 63.58; 645 Föllinge 14.62 63.67;
    647 Järpen 13.47 63.35, Åre 13.08 63.40; 650 Hudiksvall 17.11 61.73; 651 Ljusdal 16.09 61.83; 652 Bergsjö 17.06 61.98; 653 Delsbo 16.56 61.80; 657 Los 15.17 61.73; 660 Örnsköldsvik 18.71 63.29;
    661 Bredbyn 18.11 63.45; 662 Björna 18.60 63.55; 663 Husum 19.17 63.33; 670 Strömsund 15.56 63.85; 671 Hoting 16.21 64.11; 672 Gäddede 14.14 64.50; 680 Sveg 14.37 62.03; 682 Rätan 14.54 62.48;
    684 Funäsdalen 12.54 62.55, Hede 13.51 62.41; 687 Svenstavik 14.44 62.77; 690 Ånge 15.66 62.52; 691 Torpshammar 16.33 62.48; 692 Liden 16.80 62.70; 693 Bräcke 15.42 62.75, Gällö 15.23 62.91;
    695 Stugun 15.60 63.17; 696 Hammarstrand 16.35 63.11;
    8 Bro 17.63 59.52, Ekerö 17.81 59.29, Gustavsberg 18.39 59.33, Haninge 18.14 59.17, Hölö 17.53 59.02, Jakobsberg 17.84 59.42, Järna 17.57 59.09, Märsta 17.86 59.62, Nynäshamn 17.95 58.90, Sigtuna 17.72 59.62, Stockholm 18.07 59.33, Södertälje 17.62 59.20, Tumba 17.83 59.20, Täby 18.07 59.44, Vallentuna 18.08 59.53, Vaxholm 18.35 59.40, Åkersberga 18.30 59.48;
    90 Umeå 20.26 63.83; 910 Skellefteå 20.95 64.75; 911 Piteå 21.48 65.32; 912 Byske 21.21 64.95; 913 Lövånger 21.30 64.37; 914 Burträsk 20.65 64.52; 915 Bastuträsk 20.03 64.79; 916 Jörn 20.04 65.06;
    918 Norsjö 19.48 64.91; 920 Luleå 22.16 65.58; 921 Boden 21.69 65.83; 922 Haparanda 24.14 65.83; 923 Kalix 23.16 65.85; 924 Råneå 22.29 65.86; 925 Lakaträsk 21.12 66.28; 926 Överkalix 22.84 66.33;
    927 Övertorneå 23.65 66.39; 928 Harads 20.97 66.08; 929 Älvsbyn 21.00 65.68; 930 Nordmaling 19.50 63.57; 932 Bjurholm 19.21 63.93; 933 Vindeln 19.72 64.20; 934 Robertsfors 20.85 64.19; 935 Vännäs 19.76 63.91;
    940 Vilhelmina 16.66 64.62; 941 Åsele 17.35 64.16; 942 Dorotea 16.41 64.26; 943 Fredrika 18.40 64.08; 950 Lycksele 18.67 64.59; 951 Storuman 17.12 65.10; 952 Sorsele 17.54 65.53; 953 Malå 18.74 65.19;
    954 Tärnaby 15.26 65.71; 960 Arvidsjaur 19.17 65.59; 961 Arjeplog 17.89 66.05; 970 Gällivare 20.65 67.13; 971 Jokkmokk 19.82 66.61; 973 Porjus 19.82 66.96; 975 Hakkas 21.56 66.91; 976 Vuollerim 20.62 66.43;
    977 Korpilombolo 23.05 66.85; 978 Pajala 23.37 67.21; 980 Kiruna 20.23 67.86; 981 Vittangi 21.64 67.68;
"""
CITIES = [("Stockholm", 18.07, 59.33, 1515), ("Göteborg", 11.97, 57.71, 580), ("Malmö", 13.0, 55.6, 302), ("Uppsala", 17.64, 59.86, 150), ("Örebro", 15.21, 59.27, 107), ("Umeå", 20.26, 63.83, 83), ("Sundsvall", 17.31, 62.39, 50), ("Östersund", 14.64, 63.18, 46), ("Kiruna", 20.23, 67.86, 18)]

if __name__ == "__main__":
    SRC, LEARN = sys.argv[1:3]; T = [(c.split()[0], *t.rsplit(" ", 2)) for c in TOWNS.replace("\n", " ").split(";") if c.strip() for t in [x.strip() for x in c.strip().split(" ", 1)[1].split(",")]]
    codes = {}; [codes.setdefault(k[0], dict()).setdefault(k) for k, *_ in T]; codes["8"] = {"8": None}
    lakes = unary_union([make_valid(q.shape(f["geometry"])) for f in q.rd(f"{SRC}/ne_10m_lakes.geojson")["features"] if f["properties"]["name"] in ("Vänern", "Vättern")]); assert not lakes.is_empty
    land = unary_union([make_valid(q.shape(f["geometry"])).buffer(.001) for f in q.rd(f"{SRC}/adm1.geojson")["features"] if f["properties"]["adm0_a3"] == "SWE"])
    land = q.MultiPolygon([p for p in q._polys(land.simplify(.012).buffer(0)) if p.area > .004]).difference(lakes.simplify(.01))
    Z, _ = zones([(k[0], float(x), float(y)) for k, _, x, y in T], land, step=4, near=2, smooth=2, crumb=.02)
    zone = [dict(key=z, n=n, a="0" + z, g=z, geom=Z[z], city=city) for z, (n, city) in ZONE.items()]
    view = box(-8, 48, 45, 75); nb = unary_union([make_valid(q.shape(f["geometry"])).intersection(view) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] not in ("SWE",)]).simplify(.02)
    D = q.write(KEY, LEARN, P, {"1": zone}, base=dict(land=nb, names=[("Norway", 9.6, 61.3), ("Finland", 26.0, 63.2), ("Denmark", 9.3, 56.2), ("Estonia", 25.6, 58.9), ("Poland", 18.2, 54.1)], cities=CITIES), minarea=1)
    D["codes"] = {z: " ".join(c) for z, c in sorted(codes.items())}; q.write_js(f"{LEARN}/data/{KEY}.js", "window.LEARN_DATA", D)  # all real codes, for the questions
    print(D["fit"], {k: v["b"] for k, v in D["layers"]["1"]["items"].items()}, {k: v["l"] for k, v in D["layers"]["1"]["items"].items()}, {z: len(c) for z, c in codes.items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
