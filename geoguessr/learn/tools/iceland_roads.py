"""First digit of the road numbers of Iceland: data of learnable-road-numbers-iceland.html (iceland-roads)

    MAPSHAPER=.../mapshaper python -X utf8 iceland_roads.py NE WORK LEARN

NE: ne_10m_roads, ne_10m_admin_0_countries, ne_10m_populated_places .geojson (Natural Earth 1:10m, public domain). WORK gets roads.json and towns.txt for state_roads.py:
    python state_roads.py NE WORK/towns.txt LEARN iceland-roads WORK/roads.json

Checked in December 2026:
  the areas          https://en.wikipedia.org/wiki/Roads_in_Iceland (borders: the river Þjórsá between 2 and 3, the middle of Tröllaskagi between 7 and 8) and https://is.wikipedia.org/wiki/Vegnúmer (since 1972, clockwise from the south to the east)
  the course         start and end from the list on the first page, which follows the Road Administration; the line from Natural Earth (road_routes.py), looked at one by one. The ring comes to 1356 km, in reality about 1320.
Newer than that list: 61 reaches Hólmavík over a pass that Natural Earth does not have, so its line starts at Hólmavík. 42 ends at the newer 427. 1 goes along the eastern fjords, 96 is gone.
WITHOUT: numbers of the south without a line, Natural Earth has only one road there beside the ring. Left out: 744 (new number), 48, 56, 58, 34, 83 and the short ones.
The areas are no official borders: digit_zones.py gives every place the digit that most roads around it have. HELP: places with the ring road only, by the roads that branch off there."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q, shapely
from digit_zones import zones
from road_routes import Net
from shapely import make_valid
from shapely.ops import split, unary_union

# junctions, read off the net
T = {"Selfoss": (-21.01, 63.955), "Thjorsa W": (-20.68, 63.961), "Sandlaekur": (-20.416, 64.051), "Fludir": (-20.326, 64.133), "Kjoastadir": (-20.242, 64.321), "Sultartangi": (-19.57, 64.165), "Gaulverjabaer": (-20.92, 63.819),
     "Stokkseyri": (-21.046, 63.837), "Ondverdarnes": (-20.95, 64.02), "Svinavatn": (-20.716, 64.11), "Spoastadir": (-20.566, 64.154), "Laugarvatn N": (-20.536, 64.254), "Geysir": (-20.29, 64.311), "Gullfoss": (-20.122, 64.324),
     "Mosfellsbaer": (-21.694, 64.185), "Uxahryggir S": (-21.094, 64.28), "Thingvellir": (-21.046, 64.244), "Thingvallavatn": (-21.046, 64.2), "Laugarvatn": (-20.752, 64.205), "Hveragerdi": (-21.208, 64.007),
     "Slettahraun": (-21.37, 63.888), "Threngsli": (-21.424, 64.043), "Reykjavik": (-21.79, 64.128), "Hafnarfjordur": (-21.946, 64.061), "Njardvik": (-22.57, 64.012), "Grindavik N": (-22.432, 63.958),
     "Grindavik": (-22.438, 63.845), "Krysuvik": (-22.066, 63.865), "Hvalfjordur": (-21.844, 64.27), "Hvalfjordur E": (-21.388, 64.38), "Hagamelur": (-21.838, 64.406), "Borgarnes": (-21.892, 64.532),
     "Hvanneyri": (-21.724, 64.553), "Reykholt": (-21.394, 64.674), "Haugar": (-21.664, 64.689), "Akranes": (-22.03, 64.313), "Uxahryggir": (-20.986, 64.47), "Husafell": (-20.878, 64.7), "Geitland": (-20.728, 64.682),
     "Myrar": (-22.0, 64.599), "Heydalur": (-22.312, 64.844), "Budir": (-23.44, 64.846), "Hellissandur": (-23.914, 64.906), "Olafsvik": (-23.71, 64.9), "Arnarstapi": (-23.65, 64.769), "Grundarfjordur": (-23.272, 64.931),
     "Stykkisholmur S": (-22.768, 65.016), "Heydalur N": (-22.222, 65.014), "Budardalur S": (-21.706, 65.05), "Budardalur": (-21.766, 65.114), "Laxardalur": (-21.718, 65.145), "Hrutafjordur W": (-21.202, 65.266),
     "Hrutafjordur": (-21.094, 65.091), "Dalir S": (-21.472, 64.808), "Klofningur E": (-21.76, 65.225), "Klofningur": (-22.492, 65.202), "Saurbaer": (-21.874, 65.379), "Bjarkalundur": (-22.126, 65.593),
     "Kollafjordur": (-22.48, 65.531), "Flokalundur": (-23.176, 65.575), "Dynjandisheidi": (-23.254, 65.647), "Thingeyri": (-23.47, 65.853), "Dyrafjordur": (-23.446, 65.9), "Isafjordur": (-23.128, 66.077),
     "Djup E": (-22.63, 65.827), "Djup": (-22.24, 65.802), "Holmavik": (-21.688, 65.712), "Kleifaheidi": (-23.752, 65.526), "Latrabjarg": (-24.43, 65.521), "Bildudalur": (-23.62, 65.683), "Talknafjordur": (-23.86, 65.57),
     "Selardalur": (-23.998, 65.773), "Unadsdalur": (-22.606, 66.116), "Djup N": (-22.342, 65.884), "Bassastadir": (-21.64, 65.763), "Drangsnes": (-21.454, 65.686), "Bjarnarfjordur": (-21.538, 65.776),
     "Nordurfjordur": (-21.538, 66.059), "Holmavik W": (-21.79, 65.763), "Hvammstangi S": (-20.878, 65.341), "Hvammstangi": (-20.944, 65.4), "Vatnsnes": (-20.692, 65.655), "Vesturhop": (-20.74, 65.346),
     "Blonduos": (-20.242, 65.658), "Skagastrond": (-20.296, 65.835), "Skagi": (-20.2, 66.09), "Thverarfjall E": (-19.882, 65.827), "Saudarkrokur": (-19.642, 65.742), "Hofsos": (-19.432, 65.902), "Ketilas": (-19.054, 66.041),
     "Siglufjordur": (-18.946, 66.082), "Saudarkrokur E": (-19.342, 65.735), "Varmahlid S": (-19.468, 65.56), "Skagafjordur": (-18.928, 65.258), "Moldhaugar": (-18.244, 65.768), "Dalvik": (-18.538, 65.964),
     "Olafsfjordur": (-18.64, 66.077), "Svarfadardalur": (-18.85, 65.856), "Dalvik S": (-18.568, 65.959), "Akureyri": (-18.094, 65.624), "Eyjafjordur": (-18.28, 65.276), "Ljosavatn": (-17.62, 65.696),
     "Laxamyri": (-17.374, 65.959), "Husavik": (-17.32, 66.052), "Dettifoss N": (-16.642, 66.059), "Asbyrgi": (-16.438, 66.057), "Kopasker S": (-16.45, 66.118), "Thistilfjordur": (-15.814, 66.234), "Kopasker": (-16.42, 66.317),
     "Raufarhofn": (-15.964, 66.445), "Thorshofn": (-15.268, 66.188), "Vopnafjordur": (-14.896, 65.714), "Modrudalur N": (-15.508, 65.457), "Reykjahlid": (-16.906, 65.645), "Dettifoss S": (-16.606, 65.658),
     "Grimsstadir": (-16.168, 65.627), "Egilsstadir": (-14.386, 65.269), "Reydarfjordur": (-14.296, 65.034), "Neskaupstadur": (-13.672, 65.142), "Seydisfjordur": (-13.996, 65.266), "Eidar": (-14.278, 65.57),
     "Borgarfjordur": (-13.87, 65.485), "Fellabaer": (-14.434, 65.284), "Lagarfljot S": (-14.944, 65.027), "Skriddalur": (-14.5, 65.173), "Hellisheidi": (-14.428, 65.712), "Jokulsarhlid": (-14.638, 65.433),
     "Modrudalur W": (-15.922, 65.439), "Modrudalur": (-15.478, 65.292), "Medalland W": (-18.4, 63.675), "Medalland": (-18.232, 63.548), "Kirkjubaejarklaustur": (-18.04, 63.785), "Faskrudsfjordur": (-14.008, 64.926),
     "Breiddalsvik": (-14.116, 64.805), "Djupivogur": (-14.362, 64.682), "Hofn": (-15.07, 64.3), "Skaftafell": (-16.978, 64.009), "Vik": (-19.012, 63.417), "Hella": (-20.404, 63.832), "Svartardalur": (-19.834, 65.542),
     "Oxnadalur": (-18.94, 65.426), "Skjoldolfsstadir": (-15.358, 65.3), "Olafsvik S": (-23.596, 64.893), "Tunnel N": (-21.88, 64.308)}
# towns and sights, Wikipedia
C = {"Landmannalaugar": (-19.06, 63.99), "Laki": (-18.24, 64.07), "Hrauneyjar": (-19.26, 64.2), "Veiðivötn": (-18.8, 64.12), "Staður": (-21.08, 65.14), "Reykir": (-20.98, 65.26),
     "Akranes": (-22.0947, 64.3158), "Arnarstapi": (-23.624, 64.769), "Blönduós": (-20.3, 65.6667), "Bolungarvík": (-23.2508, 66.1575), "Borgarnes": (-21.9167, 64.5333), "Borðeyri": (-21.1, 65.2),
     "Búðardalur": (-21.7667, 65.1167), "Drangsnes": (-21.45, 65.6833), "Eyrarbakki": (-21.15, 63.8667), "Flateyri": (-23.5167, 66.05), "Flúðir": (-20.333, 64.133), "Garður": (-22.6333, 64.0667), "Geysir": (-20.2995, 64.3137),
     "Grindavík": (-22.4361, 63.8433), "Grundarfjörður": (-23.2667, 64.9333), "Gullfoss": (-20.1211, 64.3261), "Hafnarfjörður": (-21.97, 64.02), "Hafnir": (-22.6833, 63.9333), "Hella": (-20.4, 63.8333),
     "Hellissandur": (-23.9, 64.9167), "Hvammstangi": (-20.95, 65.4), "Hveragerði": (-21.2065, 63.9992), "Hvolsvöllur": (-20.2333, 63.75), "Hólmavík": (-21.6833, 65.7167), "Húsafell": (-20.8727, 64.6973),
     "Keflavík": (-22.5667, 64.0167), "Kirkjubæjarklaustur": (-18.0667, 63.7833), "Laugarvatn": (-20.7111, 64.2111), "Mosfellsbær": (-21.72, 64.17), "Patreksfjörður": (-23.9847, 65.5953), "Reykholt": (-21.3, 64.6667),
     "Reykhólar": (-22.2, 65.45), "Reykjavík": (-21.9425, 64.1458), "Sandgerði": (-22.7042, 64.0531), "Sauðárkrókur": (-19.6394, 65.7461), "Selfoss": (-21, 63.9333), "Skagaströnd": (-20.3167, 65.8333),
     "Stokkseyri": (-21.0505, 63.8355), "Stykkishólmur": (-22.725, 65.075), "Suðureyri": (-23.5333, 66.1167), "Tálknafjörður": (-23.8244, 65.6268), "Vestmannaeyjar": (-20.2833, 63.4167), "Vogar": (-22.3667, 63.9667),
     "Vík": (-19.0097, 63.4194), "Ísafjörður": (-23.1267, 66.0758), "Ólafsvík": (-23.7108, 64.8942), "Þingeyri": (-23.5, 65.8794), "Þingvellir": (-21.0373, 64.2538), "Þorlákshöfn": (-21.3667, 63.85), "Akureyri": (-18.1, 65.6833),
     "Bakkafjörður": (-14.8, 66.0333), "Breiðdalsvík": (-14, 64.8), "Dalvík": (-18.5333, 65.9667), "Dettifoss": (-16.3845, 65.8147), "Djúpivogur": (-14.2833, 64.65), "Egilsstaðir": (-14.3833, 65.2833),
     "Eskifjörður": (-14.0154, 65.0715), "Fáskrúðsfjörður": (-14.0104, 64.9294), "Hofsós": (-19.4333, 65.9), "Hvanneyri": (-21.762, 64.562), "Húsavík": (-17.3167, 66.05), "Kópasker": (-16.45, 66.3),
     "Kópavogur": (-21.9094, 64.1108), "Látrabjarg": (-24.5, 65.5), "Neskaupstaður": (-13.7, 65.15), "Raufarhöfn": (-15.95, 66.4542), "Reykjahlíð": (-16.9086, 65.6436), "Reyðarfjörður": (-14.2167, 65.0333),
     "Seyðisfjörður": (-14.0089, 65.2631), "Siglufjörður": (-18.9089, 66.1519), "Skaftafell": (-16.972, 64.016), "Skógar": (-19.5069, 63.5247), "Stöðvarfjörður": (-13.8743, 64.8333), "Varmahlíð": (-19.4449, 65.5525),
     "Vopnafjörður": (-14.8333, 65.75), "Ásbyrgi": (-16.5033, 66.0144), "Ólafsfjörður": (-18.65, 66.0667), "Borgarfjörður": (-13.7814, 65.5425), "Grenivík": (-18.1989, 65.9489), "Höfn": (-15.2, 64.25)}
# number | course
R = """1|Reykjavik, Mosfellsbaer, Hvalfjordur, Hagamelur, Borgarnes, Haugar, Dalir S, Hrutafjordur, Hvammstangi S, Blonduos, Svartardalur, Varmahlid S, Oxnadalur, Moldhaugar, Akureyri, Ljosavatn, Reykjahlid, Grimsstadir, Modrudalur W, Modrudalur N, Skjoldolfsstadir, Jokulsarhlid, Egilsstadir, Reydarfjordur, Faskrudsfjordur, Breiddalsvik, Djupivogur, Hofn, Skaftafell, Kirkjubaejarklaustur, Vik, Hella, Thjorsa W, Selfoss, Hveragerdi, Threngsli, Reykjavik
204|Medalland W, Medalland, Kirkjubaejarklaustur
30|Thjorsa W, Sandlaekur, Fludir, Kjoastadir
31|Sandlaekur, Spoastadir
32|Sandlaekur, Sultartangi
33|Selfoss, Gaulverjabaer, Stokkseyri
35|Ondverdarnes, Svinavatn, Spoastadir, Laugarvatn N, Geysir, Gullfoss
36|Mosfellsbaer, Uxahryggir S, Thingvellir, Thingvallavatn, Ondverdarnes
37|Svinavatn, Laugarvatn, Laugarvatn N
365|Laugarvatn, Thingvallavatn
38|Hveragerdi, Slettahraun
39|Threngsli, Slettahraun
41|Reykjavik, Hafnarfjordur, Grindavik N, Njardvik
42|Hafnarfjordur, Krysuvik
427|Grindavik, Krysuvik, Slettahraun
43|Grindavik N, Grindavik
47|Hvalfjordur, Hvalfjordur E, Hagamelur
50|Borgarnes, Hvanneyri, Reykholt, Haugar
51|Tunnel N, Akranes, Hagamelur
52|Hvanneyri, Uxahryggir, Uxahryggir S
518|Reykholt, Husafell
550|Uxahryggir, Geitland, Husafell
54|Borgarnes, Myrar, Heydalur, Budir, Olafsvik S, Grundarfjordur, Stykkisholmur S, Heydalur N, Budardalur S
55|Heydalur, Heydalur N
574|Budir, Arnarstapi, Hellissandur, Olafsvik
59|Laxardalur, Hrutafjordur W
590|Klofningur E, Klofningur, Saurbaer
60|Dalir S, Budardalur S, Budardalur, Saurbaer, Bjarkalundur, Kollafjordur, Flokalundur, Dynjandisheidi, Thingeyri, Dyrafjordur, Isafjordur
61|Holmavik, Holmavik W, Djup, Djup E, Isafjordur
68|Hrutafjordur, Hrutafjordur W, Holmavik
62|Flokalundur, Kleifaheidi
612|Kleifaheidi, Latrabjarg
63|Dynjandisheidi, Bildudalur, Talknafjordur, Kleifaheidi
619|Bildudalur, Selardalur
635|Djup, Djup N, Unadsdalur
643|Bassastadir, Bjarnarfjordur, Nordurfjordur
645|Bassastadir, Drangsnes, Bjarnarfjordur
711|Hvammstangi S, Hvammstangi, Vatnsnes, Vesturhop
74|Blonduos, Skagastrond
745|Skagastrond, Skagi, Thverarfjall E
75|Varmahlid S, Saudarkrokur, Saudarkrokur E
76|Saudarkrokur E, Hofsos, Ketilas, Siglufjordur
752|Varmahlid S, Skagafjordur
82|Moldhaugar, Dalvik, Olafsfjordur, Ketilas
805|Dalvik S, Svarfadardalur
821|Akureyri, Eyjafjordur
85|Ljosavatn, Laxamyri, Husavik, Dettifoss N, Asbyrgi, Kopasker S, Thistilfjordur, Thorshofn, Vopnafjordur, Modrudalur N
87|Reykjahlid, Laxamyri
862|Dettifoss S, Dettifoss N
864|Grimsstadir, Asbyrgi
870|Kopasker S, Kopasker, Raufarhofn
92|Egilsstadir, Reydarfjordur, Neskaupstadur
93|Egilsstadir, Seydisfjordur
94|Egilsstadir, Eidar, Borgarfjordur
931|Fellabaer, Lagarfljot S, Skriddalur
917|Vopnafjordur, Hellisheidi, Jokulsarhlid
901|Modrudalur W, Modrudalur, Skjoldolfsstadir"""
WITHOUT = {"2": "25 26 208 261"}; NOVOTE = {"60": 5}  # the first 5 places of road 60 are still in the area of 5
ITEMS = {"2": "The south, east of the Þjórsá | Vík, Hella, Kirkjubæjarklaustur", "3": "Selfoss, Þingvellir, Gullfoss | Selfoss, Hveragerði, Flúðir", "4": "Reykjavík and Reykjanes | Reykjavík, Keflavík, Grindavík",
         "5": "The west, with Snæfellsnes | Borgarnes, Stykkishólmur, Búðardalur", "6": "The Westfjords | Ísafjörður, Hólmavík, Patreksfjörður", "7": "From Hvammstangi to Siglufjörður | Sauðárkrókur, Blönduós, Siglufjörður",
         "8": "Akureyri and the northeast | Akureyri, Húsavík, Raufarhöfn", "9": "The east, down to Höfn | Egilsstaðir, Höfn, Seyðisfjörður"}
HELP = {"2": ["Vík", "Hella", "Hvolsvöllur", "Skógar", "Kirkjubæjarklaustur", "Vestmannaeyjar", "Landmannalaugar", "Laki", "Hrauneyjar", "Veiðivötn"], "3": ["Selfoss", "Eyrarbakki", "Þorlákshöfn"], "4": ["Keflavík", "Reykjavík", "Mosfellsbær", "Hafnir"], "5": ["Borgarnes", "Stykkishólmur", "Búðardalur"], "6": ["Borðeyri"],
        "7": ["Hvammstangi", "Blönduós", "Siglufjörður", "Varmahlíð", "Staður", "Reykir"], "8": ["Akureyri", "Ólafsfjörður", "Grenivík", "Reykjahlíð"], "9": ["Höfn", "Djúpivogur", "Breiðdalsvík", "Fáskrúðsfjörður", "Stöðvarfjörður", "Skaftafell", "Vopnafjörður"]}
MORE = ["Hella", "Vík", "Kirkjubæjarklaustur", "Hvolsvöllur", "Flúðir", "Hveragerði", "Þorlákshöfn", "Grindavík", "Stykkishólmur", "Ólafsvík", "Búðardalur", "Patreksfjörður", "Þingeyri", "Hólmavík", "Hvammstangi", "Blönduós", "Skagaströnd", "Hofsós", "Siglufjörður", "Dalvík", "Ólafsfjörður", "Kópasker", "Raufarhöfn", "Bakkafjörður",
        "Vopnafjörður", "Seyðisfjörður", "Neskaupstaður", "Djúpivogur", "Breiðdalsvík", "Borgarfjörður", "Reykjahlíð", "Húsafell", "Skaftafell", "Akranes", "Borgarnes", "Selfoss", "Sauðárkrókur", "Húsavík", "Egilsstaðir", "Höfn", "Ísafjörður", "Akureyri", "Keflavík", "Vestmannaeyjar", "Reyðarfjörður"]
VIEW = (-25, 63, -13, 67)  # gaps of the net, closed: bridges, the pass to Ólafsvík, a few junctions
EXTRA = [[(-18.56511, 65.96047), (-18.52038, 65.96045)], [(-20.55963, 64.14978), (-20.58552, 64.13645)], [(-15.31378, 65.30126), (-15.32267, 65.29917)], [(-16.62361, 66.02411), (-16.55592, 66.02798)], [(-21.73228, 65.74395), (-21.73243, 65.7425)], [(-19.87046, 65.5319), (-19.94943, 65.55703)], [(-23.55291, 64.853), (-23.59336, 64.89306)], [(-21.83341, 64.40528), (-21.7874, 64.39595)], [(-21.72282, 64.55389), (-21.80756, 64.53034)], [(-21.70131, 65.04727), (-21.73411, 65.06609)], [(-21.20444, 64.00441), (-21.15967, 63.98588)], [(-20.53054, 64.25323), (-20.6156, 64.23126)], [(-20.43378, 64.04933), (-20.39231, 64.04933)], [(-20.24371, 64.31889), (-20.18958, 64.3203)], [(-19.50247, 65.5871), (-19.4692, 65.55994)], [(-16.60467, 65.65631), (-16.6716, 65.64597)], [(-15.92127, 65.43626), (-15.95197, 65.44563)]]
# the border between 2 and 3, from the coast to the source (ne_10m_rivers_lake_centerlines)
THJORSA = [(-20.686, 63.863), (-20.628, 63.929), (-20.545, 63.951), (-20.476, 63.999), (-20.429, 64.011), (-20.347, 64.018), (-20.3, 63.998), (-20.117, 64.051), (-19.961, 64.08), (-19.892, 64.08), (-19.826, 64.061), (-19.775, 64.068), (-19.705, 64.125), (-19.551, 64.186), (-19.514, 64.211), (-19.361, 64.255), (-19.252, 64.344), (-19.154, 64.367), (-19.053, 64.422), (-18.911, 64.473), (-18.888, 64.486), (-18.861, 64.518), (-18.77, 64.551), (-18.713, 64.558), (-18.683, 64.585), (-18.433, 64.695), (-18.372, 64.767), (-18.237, 64.818), (-18.223, 64.832), (-18.21, 64.896), (-18.173, 64.914)]
KEY = "iceland-roads"; P = q.Proj(-24.6, 66.6, 60)


def run(NE, WORK, LEARN):
    N = Net(f"{NE}/ne_10m_roads.geojson", VIEW, join=1.5, extra=EXTRA); ways = {}; pts = []; el = []
    for l in R.split("\n"):
        n, t = l.split("|"); t = t.split(", "); g, d, off = N.way([T[x] for x in t]); print(f"{n} {d:.0f} km", end="; ")
        el.append(dict(type="way", id=len(el) + 1, tags=dict(ref=n, highway="trunk"), geometry=[dict(lon=x, lat=y) for x, y in g.coords]))
        if n == "1": continue
        ways[n] = g; v = N.way([T[x] for x in t[NOVOTE[n]:]])[0] if n in NOVOTE else g; pts += [(n[0], p.x, p.y) for p in (v.interpolate(i * .05) for i in range(int(v.length / .05) + 1))]
    for d, v in HELP.items(): pts += [(d, C[x][0] + a, C[x][1] + b) for x in v for a in (-.1, 0, .1) for b in (-.05, 0, .05)]
    for l in N.lines: el.append(dict(type="way", id=len(el) + 1, tags=dict(ref="", highway="trunk"), geometry=[dict(lon=x, lat=y) for x, y in l]))
    json.dump(dict(elements=el), open(f"{WORK}/roads.json", "w"))
    isl = next(make_valid(q.shape(f["geometry"])) for f in q.rd(f"{NE}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] == "ISL")
    land = isl.simplify(.3 / P.s).buffer(0); land = q.MultiPolygon([p for p in q._polys(land) if p.area > 1.2 / P.s ** 2]); Z, right = zones(pts, land, step=5, smooth=1.5)
    both = unary_union([Z["2"], Z["3"]]); cut = shapely.LineString([(-20.95, 63.7), *THJORSA, (-18.1, 65.1)]); parts = list(split(both, cut).geoms); west = shapely.LineString([(-26, 63.7), (-20.95, 63.7), *THJORSA, (-18.1, 65.1), (-26, 65.1)]); west = shapely.Polygon(west); Z["3"] = unary_union([g for g in parts if west.contains(g.representative_point())]); Z["2"] = unary_union([g for g in parts if not west.contains(g.representative_point())])
    print("\nright digit:", {d: round(float(v), 2) for d, v in right.items()})
    import natural_earth_towns as net; rows = net.rows(f"{NE}/ne_10m_populated_places.geojson", ["IS"], {}, {x: C[x] for x in MORE}); open(f"{WORK}/towns.txt", "w", encoding="utf-8").write("".join(rows)); A = {r.split("\t")[1]: (float(r.split("\t")[5]), float(r.split("\t")[4]), int(r.split("\t")[14])) for r in rows}; print(len(A), "towns")
    items = []
    for d, s in ITEMS.items():
        n, t = (x.strip() for x in s.split("|")); t = t.split(", ")
        for x in t:
            if shapely.distance(Z[d], shapely.Point(A[x][:2])) > .05: print("WRONG AREA", d, x, [k for k, g in Z.items() if g.distance(shapely.Point(A[x][:2])) < .05])
        items.append(dict(key=d, n=n, g=d, geom=Z[d], city=(t[0], *A[t[0]][:2]), more=[["Also", ", ".join(t[1:])]]))
    big = sorted({(x, *A[x]) for s in ITEMS.values() for x in s.split("|")[1].strip().split(", ")}, key=lambda c: -c[3])
    D = q.write(KEY, LEARN, P, {"1": items}, base=dict(cities=[(n, x, y, max(1, w / 1000)) for n, x, y, w in big]), minarea=.5)
    D["roads"] = {d: " ".join([*(r for r in ways if r[0] == d), *WITHOUT.get(d, "").split()]) for d in ITEMS}; D["ways"] = {r: q.line_path(q.project(g, P).simplify(.35)) for r, g in ways.items()}
    q.write_js(os.path.join(LEARN, "data", KEY + ".js"), "window.LEARN_DATA", D); print(D["roads"], D["fit"])


if __name__ == "__main__": run(*sys.argv[1:4])
