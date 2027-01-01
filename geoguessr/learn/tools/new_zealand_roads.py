"""Tens of the state highways of New Zealand: data of learnable-road-numbers-new-zealand.html (new-zealand-roads)

    MAPSHAPER=.../mapshaper python -X utf8 new_zealand_roads.py NE WORK LEARN

NE: ne_10m_roads, ne_10m_admin_0_countries, ne_10m_populated_places .geojson (Natural Earth 1:10m, public domain). WORK gets roads.json and towns.txt for state_roads.py and mentions.py:
    python state_roads.py NE WORK/towns.txt LEARN new-zealand-roads WORK/roads.json

Every fact has two sources, checked in December 2026:
  the blocks of ten  NZ Transport Agency, https://www.nzta.govt.nz/partners/data-and-tools/research-and-data/state-highway-frequently-asked-questions and https://en.wikipedia.org/wiki/List_of_New_Zealand_state_highways
  the course         start, towns and length from that list, the line from Natural Earth (road_routes.py). Both agree: the lines are 2 to 20 % shorter than the roads, most in the mountains
Left out, because Natural Earth has a gap there and the line would be wrong: 32, 47. Too short to see: 15, 18, 21, 22, 24, 28, 34, 37, 44, 48, 62, 71, 76, 78, 84, 86.
The areas are no official borders: digit_zones.py gives every place the tens that most highways around it have. HELP: places with one-digit highways only, by the region NZTA names for the block."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q, shapely
from digit_zones import zones
from road_routes import Net
from shapely import make_valid
from shapely.ops import unary_union

T = {"Culverden": (172.85, -42.78), "Sounds W": (173.95, -41.05), "Sounds E": (174.3, -41.1), "National Park": (175.397, -39.174), "Tauranga": (176.167, -37.683), "Tokoroa": (175.867, -38.217), "Waitakaruru W": (175.32, -37.293), "Waitakaruru": (175.4, -37.237), "Tauriko": (176.113, -37.732), "Mangere": (174.8, -36.954), "Mokihinui": (171.945, -41.555), "Westport S": (171.63, -41.79), "Awanui": (173.256, -35.048),
     "Pakaraka": (173.956, -35.358), "Kaeo": (173.78, -35.1), "Mangonui": (173.53, -34.99), "Kawakawa": (174.069, -35.38), "Paihia": (174.091, -35.282), "Puketona": (173.96, -35.3), "Ohaeawai": (173.882, -35.351),
     "Omapere": (173.389, -35.533), "Dargaville": (173.883, -35.933), "Brynderwyn": (174.43, -36.097), "Whangarei": (174.324, -35.725), "Auckland": (174.765, -36.849), "Helensville": (174.449, -36.68), "Wellsford": (174.523, -36.296),
     "Massey": (174.61, -36.83), "Manukau": (174.88, -36.99), "Waterview": (174.7, -36.88), "Hamilton": (175.283, -37.783), "Raglan": (174.883, -37.8), "Mangatarata": (175.38, -37.28), "Thames": (175.541, -37.138),
     "Coromandel": (175.502, -36.755), "Whitianga": (175.7, -36.833), "Whangamata": (175.867, -37.2), "Waihi": (175.833, -37.383), "Kopu": (175.57, -37.184), "Paeroa": (175.667, -37.375), "Te Aroha": (175.717, -37.533),
     "Matamata": (175.767, -37.817), "Tirau": (175.75, -37.983), "Piarere": (175.66, -37.93), "Te Kuiti": (175.167, -38.333), "Whakamaru": (175.8, -38.43), "Atiamuri": (176.028, -38.394), "Rotorua": (176.251, -38.138),
     "Whakatane": (176.98, -37.96), "Otorohanga": (175.2, -38.183), "Kawhia": (174.82, -38.066), "Kuratau": (175.7, -38.89), "Paengaroa": (176.411, -37.822), "Te Ngae": (176.33, -38.1), "Opotiki": (177.287, -38.004),
     "Te Araroa": (178.36, -37.63), "Gisborne": (178.018, -38.663), "Waiotapu": (176.37, -38.33), "Murupara": (176.7, -38.467), "Wairoa": (177.418, -39.035), "Pirongia": (175.2, -37.99), "Ngongotaha": (176.21, -38.08),
     "Manunui": (175.32, -38.89), "Turangi": (175.808, -38.989), "Stratford": (174.283, -39.333), "Whangamomona": (174.736, -39.145), "Taumarunui": (175.262, -38.883), "New Plymouth": (174.074, -39.058), "Opunake": (173.85, -39.45),
     "Hawera": (174.278, -39.593), "Rangipo": (175.81, -39.1), "Papakai": (175.6, -39.08), "Tohunga": (175.33, -39.4), "Ohakune": (175.399, -39.419), "Waiouru": (175.667, -39.483), "Napier": (176.918, -39.49),
     "Fernhill": (176.76, -39.59), "Tikokino": (176.45, -39.817), "Takapau": (176.33, -40.02), "Hastings": (176.844, -39.642), "Clive": (176.92, -39.58), "Featherston": (175.317, -41.117), "Martinborough": (175.459, -41.219),
     "Palmerston North": (175.612, -40.355), "Feilding": (175.567, -40.217), "Vinegar Hill": (175.64, -39.94), "Makerua": (175.46, -40.5), "Levin": (175.287, -40.622), "Shannon": (175.411, -40.547), "Ashhurst": (175.75, -40.3),
     "Haywards": (174.98, -41.15), "Paremata": (174.867, -41.107), "Mackays": (174.95, -40.97), "Linden": (174.83, -41.15), "Richmond": (173.183, -41.333), "Motueka": (173.015, -41.123), "Takaka": (172.807, -40.854),
     "Collingwood": (172.683, -40.677), "Renwick": (173.83, -41.509), "Saint Arnaud": (172.845, -41.803), "Kawatiri": (172.62, -41.69), "Springs Junction": (172.182, -42.335), "Murchison": (172.24, -41.8), "Westport": (171.602, -41.758),
     "Granity": (171.854, -41.63), "Inangahua": (171.952, -41.858), "Reefton": (171.863, -42.115), "Christchurch": (172.636, -43.531), "Darfield": (172.117, -43.483), "Springfield": (171.93, -43.34), "Arthur's Pass": (171.566, -42.945),
     "Kumara": (171.13, -42.58), "Belfast": (172.64, -43.45), "Lyttelton": (172.72, -43.6), "Akaroa": (172.967, -43.804), "Ashburton": (171.746, -43.906), "Methven": (171.65, -43.633), "Rangitata": (171.38, -44.07),
     "Geraldine": (171.243, -44.09), "Fairlie": (170.829, -44.098), "Pukaki": (170.13, -44.19), "Mount Cook": (170.096, -43.733), "Hook": (171.15, -44.68), "Waimate": (171.047, -44.734), "Kurow": (170.467, -44.733),
     "Pukeuri": (171.026, -45.034), "Omarama": (169.967, -44.483), "Palmerston": (170.715, -45.484), "Ranfurly": (170.1, -45.133), "Alexandra": (169.38, -45.249), "Mosgiel": (170.349, -45.89), "Middlemarch": (170.117, -45.517),
     "Kyeburn": (170.257, -45.147), "Dunedin": (170.504, -45.874), "Port Chalmers": (170.619, -45.818), "Raes Junction": (169.467, -45.783), "Tapanui": (169.267, -45.95), "McNab": (168.98, -46.09), "Clinton": (169.375, -46.203),
     "Mataura": (168.867, -46.183), "Gore": (168.946, -46.099), "Lumsden": (168.45, -45.733), "Mossburn": (168.25, -45.667), "Te Anau": (167.717, -45.417), "Milford Sound": (167.92, -44.67), "Manapouri": (167.612, -45.567),
     "Winton": (168.324, -46.143), "Ohai": (167.956, -45.933), "Five Rivers": (168.49, -45.608), "Lorneville": (168.35, -46.35), "Dacre": (168.6, -46.33), "Riverton": (168.02, -46.35), "Tuatapere": (167.683, -46.133),
     "Clifden": (167.717, -46.033), "Cape Reinga": (172.68, -34.421), "Kaitaia": (173.263, -35.112), "Taupo": (176.069, -38.688), "Bulls": (175.385, -40.175), "Wellington": (174.777, -41.289), "Pokeno": (175.02, -37.245),
     "Woodville": (175.867, -40.338), "Masterton": (175.65, -40.97), "Whanganui": (175.052, -39.932), "Bay View": (176.87, -39.42), "Picton": (174.006, -41.293), "Blenheim": (173.96, -41.514), "Kaikoura": (173.68, -42.4),
     "Timaru": (171.251, -44.393), "Oamaru": (170.971, -45.098), "Invercargill": (168.347, -46.413), "Bluff": (168.33, -46.6), "Nelson": (173.284, -41.271), "Greymouth": (171.208, -42.45), "Hokitika": (170.968, -42.716),
     "Fox Glacier": (170.02, -43.46), "Haast": (169.04, -43.88), "Wanaka": (169.15, -44.7), "Cromwell": (169.2, -45.04), "Queenstown": (168.75, -45.02), "Waipara": (172.76, -43.06), "Twizel": (170.1, -44.25),
     "Milton": (169.96, -46.12)}
# number | km in the list | course
R = """1N|1074|Cape Reinga, Kaitaia, Pakaraka, Whangarei, Brynderwyn, Wellsford, Auckland, Hamilton, Tirau, Tokoroa, Taupo, Turangi, Waiouru, Bulls, Levin, Wellington
1S|932|Picton, Blenheim, Kaikoura, Christchurch, Ashburton, Timaru, Oamaru, Dunedin, Milton, Gore, Invercargill, Bluff
2|968|Pokeno, Paeroa, Waihi, Tauranga, Opotiki, Gisborne, Wairoa, Napier, Hastings, Woodville, Masterton, Haywards, Wellington
3|489.1|Hamilton, Te Kuiti, New Plymouth, Hawera, Whanganui, Palmerston North, Woodville
4|236.5|Te Kuiti, Taumarunui, National Park, Whanganui
5|247.4|Tirau, Rotorua, Taupo, Bay View
6|1162.2|Blenheim, Nelson, Murchison, Westport S, Greymouth, Hokitika, Haast, Wanaka, Cromwell, Queenstown, Lumsden, Winton, Invercargill
7|272.4|Waipara, Culverden, Springs Junction, Reefton, Greymouth
8|456.7|Timaru, Fairlie, Pukaki, Omarama, Cromwell, Alexandra, Raes Junction, Milton
10|103.8|Pakaraka, Kaeo, Mangonui, Awanui
11|34|Kawakawa, Paihia, Puketona
12|217.8|Ohaeawai, Omapere, Dargaville, Brynderwyn
14|54.6|Whangarei, Dargaville
16|107.5|Auckland, Massey, Helensville, Wellsford
20|23.8|Manukau, Mangere, Waterview
23|42.7|Hamilton, Raglan
25|231|Waitakaruru W, Waitakaruru, Thames, Coromandel, Whitianga, Whangamata, Waihi
26|96.2|Hamilton, Te Aroha, Paeroa, Kopu
27|92.4|Mangatarata, Matamata, Tirau
29|53.7|Piarere, Tauriko
30|219|Te Kuiti, Whakamaru, Atiamuri, Rotorua, Whakatane
31|56.4|Otorohanga, Kawhia
33|35.6|Paengaroa, Te Ngae
35|334|Opotiki, Te Araroa, Gisborne
36|48|Tauriko, Ngongotaha
38|190.9|Waiotapu, Murupara, Wairoa
39|65.3|Hamilton, Pirongia, Otorohanga
41|58.6|Manunui, Kuratau, Turangi
43|148.7|Stratford, Whangamomona, Taumarunui
45|104.6|New Plymouth, Opunake, Hawera
46|19.1|Rangipo, Papakai
49|36.2|Tohunga, Ohakune, Waiouru
50|91.5|Napier, Fernhill, Tikokino, Takapau
51|21.4|Napier, Clive, Hastings
53|17.8|Featherston, Martinborough
54|56.5|Palmerston North, Feilding, Vinegar Hill
56|22.9|Makerua, Palmerston North
57|63.5|Levin, Shannon, Ashhurst
58|15.3|Haywards, Paremata
59|26.2|Mackays, Linden
60|116.5|Richmond, Motueka, Takaka, Collingwood
63|117.3|Renwick, Saint Arnaud, Kawatiri
65|71.4|Springs Junction, Murchison
67|52.3|Westport S, Westport, Granity, Mokihinui
69|33.3|Inangahua, Reefton
73|224|Christchurch, Darfield, Springfield, Arthur's Pass, Kumara
74|28.8|Belfast, Lyttelton
75|77.3|Christchurch, Akaroa
77|93.9|Ashburton, Methven, Darfield
79|61.1|Rangitata, Geraldine, Fairlie
80|54.6|Pukaki, Mount Cook
82|71.1|Hook, Waimate, Kurow
83|109.5|Pukeuri, Kurow, Omarama
85|164.3|Palmerston, Ranfurly, Alexandra
87|114.2|Mosgiel, Middlemarch, Kyeburn
88|12.7|Dunedin, Port Chalmers
90|59.3|Raes Junction, Tapanui, McNab
93|43.2|Clinton, Mataura
94|254.4|Gore, Lumsden, Mossburn, Te Anau, Milford Sound
95|20.5|Te Anau, Manapouri
96|89.8|Mataura, Winton, Ohai
97|20.6|Five Rivers, Mossburn
98|21.6|Lorneville, Dacre
99|92.5|Lorneville, Riverton, Tuatapere, Clifden"""
ITEMS = {"1": "Northland and Auckland | Auckland, Whangārei, Dargaville", "2": "Waikato, Coromandel, Tauranga | Hamilton, Tauranga, Thames", "3": "From Rotorua to the East Cape | Rotorua, Whakatāne, Gisborne", "4": "Taranaki and the volcanoes | New Plymouth, Taumarunui, Ohakune",
         "5": "From Napier to Wellington | Wellington, Palmerston North, Napier", "6": "Nelson, Blenheim, Westport | Nelson, Blenheim, Westport", "7": "Canterbury, to the West Coast | Christchurch, Ashburton, Hokitika", "8": "Otago | Dunedin, Queenstown, Alexandra", "9": "Southland | Invercargill, Gore, Te Anau"}
HELP = {"5": ["Masterton", "Woodville"], "4": ["Whanganui"], "6": ["Blenheim", "Nelson", "Sounds W", "Sounds E"], "7": ["Kaikoura", "Hokitika", "Fox Glacier", "Haast", "Waipara", "Timaru"], "8": ["Wanaka", "Queenstown", "Cromwell", "Oamaru", "Milton"], "9": ["Invercargill", "Bluff"]}
NAMES = {"Whangarei": "Whangārei", "Whakatane": "Whakatāne", "Taupo": "Taupō", "Wanaka": "Wānaka", "Hawera": "Hāwera", "Kaikoura": "Kaikōura", "Turangi": "Tūrangi", "Opotiki": "Ōpōtiki"}  # as on the signs
MORE = ["Ohakune", "Te Anau", "Milford Sound", "Akaroa", "Westport", "Raglan", "Collingwood", "Murchison", "Haast", "Twizel", "Opotiki", "Waiouru", "Dargaville", "Thames", "Alexandra", "Ranfurly", "Springs Junction", "Arthur's Pass", "Mount Cook", "Taumarunui"]  # small places that help to find a road, not all of them are in Natural Earth
VIEW = (166, -48, 179.5, -34); EXTRA = [[(174.7264, -36.9066), (174.70, -36.88)], [(172.7539, -43.07834), (172.75913, -43.06332)]]  # the tunnel of SH 20 is newer than the map, SH 7 ends just before SH 1
KEY = "new-zealand-roads"; P = q.Proj(166.2, -34.2, 50)


def run(NE, WORK, LEARN):
    N = Net(f"{NE}/ne_10m_roads.geojson", VIEW, extra=EXTRA); ways = {}; pts = []; el = []
    for l in R.split("\n"):
        n, k, t = l.split("|"); g, d, off = N.way([T[x] for x in t.split(", ")]); print(f"{n:>3} list {k:>6} km, line {d:4.0f} km, {d / float(k):.2f}", end="; "); ref = n[0] if n[0] == "1" and n[-1] in "NS" else n
        el.append(dict(type="way", id=len(el) + 1, tags=dict(ref=ref, highway="trunk"), geometry=[dict(lon=x, lat=y) for x, y in g.coords]))
        if len(ref) == 2: ways[ref] = g; pts += [(ref[0], p.x, p.y) for p in (g.interpolate(i * .03) for i in range(int(g.length / .03) + 1))]
    for d, v in HELP.items(): pts += [(d, T[x][0] + a, T[x][1] + b) for x in v for a in (-.06, 0, .06) for b in (-.05, 0, .05)]
    for l in N.lines: el.append(dict(type="way", id=len(el) + 1, tags=dict(ref="", highway="trunk"), geometry=[dict(lon=x, lat=y) for x, y in l]))
    json.dump(dict(elements=el), open(f"{WORK}/roads.json", "w"))
    nz = next(make_valid(q.shape(f["geometry"])) for f in q.rd(f"{NE}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] == "NZL").intersection(shapely.box(*VIEW))
    land = nz.simplify(.3 / P.s).buffer(0); land = q.MultiPolygon([p for p in q._polys(land) if p.area > 14 / P.s ** 2]); Z, right = zones(pts, land, step=5, smooth=1.5); print("\nright digit:", {d: round(float(v), 2) for d, v in right.items()})
    import natural_earth_towns as net; rows = net.rows(f"{NE}/ne_10m_populated_places.geojson", ["NZ"], NAMES, {x: T[x] for x in MORE}); open(f"{WORK}/towns.txt", "w", encoding="utf-8").write("".join(rows)); C = {r.split("\t")[1]: (float(r.split("\t")[5]), float(r.split("\t")[4]), int(r.split("\t")[14])) for r in rows}
    items = []
    for d, s in ITEMS.items():
        n, t = (x.strip() for x in s.split("|")); t = t.split(", ")
        for x in t:
            if shapely.distance(Z[d], shapely.Point(C[x][:2])) > .05: print("WRONG AREA", d, x, [k for k, g in Z.items() if g.distance(shapely.Point(C[x][:2])) < .05])
        items.append(dict(key=d, n=n, g=d, geom=Z[d], city=(t[0], *C[t[0]][:2]), more=[["Also", ", ".join(t[1:])]]))
    big = sorted({(x, *C[x]) for s in ITEMS.values() for x in s.split("|")[1].strip().split(", ")}, key=lambda c: -c[3])
    D = q.write(KEY, LEARN, P, {"1": items}, base=dict(cities=[(n, x, y, max(1, w / 1000)) for n, x, y, w in big]), minarea=1)
    D["roads"] = {d: " ".join(r for r in ways if r[0] == d and r != "20") for d in ITEMS}; D["ways"] = {r: q.line_path(q.project(g, P).simplify(.35)) for r, g in ways.items()}
    q.write_js(os.path.join(LEARN, "data", KEY + ".js"), "window.LEARN_DATA", D); print(D["roads"], D["fit"])


if __name__ == "__main__": run(*sys.argv[1:4])
