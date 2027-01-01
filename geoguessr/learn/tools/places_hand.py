"""The places that the texts of a small page name, by hand: learn/places/<key>.js, the same file that mentions.py writes, without its big sources. Run it again after a text has changed.
  python places_hand.py <learn dir> <key>
P: name: (longitude, latitude) a town, (longitude, latitude, km) a landscape around that point, a list of points a river, "layer/item" an area of the page. It prints words with a capital letter that are not in the list: a place among them belongs there."""
import sys, os, re, json, math, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from portugal_phone import put  # where the Azores and Madeira are drawn
OUT, KEY = sys.argv[1:3]; HERE = os.path.dirname(os.path.abspath(__file__))
P = {"czechia-phone": (q.Proj(11.9, 51.2, 90), {
    "Prague": (14.43, 50.08), "Brno": (16.61, 49.2), "Plzeň": (13.38, 49.74), "Ostrava": (18.29, 49.83), "Karlovy Vary": (12.87, 50.23), "České Budějovice": (14.47, 48.97), "Ústí nad Labem": (14.03, 50.66), "Pardubice": (15.77, 50.04), "Jihlava": (15.59, 49.4), "Zlín": (17.67, 49.23),
    "South Moravia": "2/51", "Moravia-Silesia": "2/59", "Germany": (12.25, 50.85, 40), "Poland": (17.3, 50.75, 50), "Slovakia": (18.35, 48.75, 40)}),
  "slovakia-phone": (q.Proj(16.6, 49.75, 110), {
    "Bratislava": (17.11, 48.145), "Košice": (21.26, 48.72), "Prešov": (21.24, 49.0), "Žilina": (18.74, 49.22), "Nitra": (18.085, 48.31), "Banská Bystrica": (19.145, 48.735), "Trnava": (17.585, 48.375), "Trenčín": (18.04, 48.89), "Poprad": (20.3, 49.055), "Zvolen": (19.135, 48.575), "Martin": (18.92, 49.065), "Topoľčany": (18.175, 48.56), "Liptovský Mikuláš": (19.61, 49.08),
    "Senec": (17.4, 48.22), "Galanta": (17.73, 48.19), "Piešťany": (17.83, 48.585), "Komárno": (18.13, 47.765), "Štúrovo": (18.72, 47.8), "Zlaté Moravce": (18.395, 48.38), "Čadca": (18.79, 49.44), "Ružomberok": (19.31, 49.08), "Žiar nad Hronom": (18.855, 48.59), "Brezno": (19.64, 48.805), "Sabinov": (21.1, 49.1),
    "Danube": [(17.05, 48.15), (17.25, 48.01), (17.5, 47.87), (17.8, 47.75), (18.13, 47.75), (18.5, 47.755), (18.72, 47.8), (18.83, 47.82)], "Váh": [(18.74, 49.22), (18.45, 49.12), (18.16, 48.98), (18.04, 48.89), (17.83, 48.6), (17.8, 48.4), (17.87, 48.15), (18.02, 47.9), (18.13, 47.76)],
    "High Tatras": (20.15, 49.17, 18), "Tatras": (20.0, 49.17, 30), "Czechia": (17.2, 49.35, 40), "Poland": (20.3, 49.68, 50), "Ukraine": (22.65, 48.75, 25), "Hungary": (19.8, 47.9, 50), "Austria": (16.72, 48.3, 15)}),
  "new-zealand-roads": (q.Proj(166.2, -34.2, 50), {
    "Northland": (173.8, -35.4, 90), "Auckland": (174.76, -36.85), "Waikato": (175.3, -37.8, 55), "Coromandel": (175.6, -36.95, 45), "Tauranga": (176.17, -37.69), "Rotorua": (176.25, -38.14), "East Cape": (178.55, -37.69, 15), "Taranaki": (174.2, -39.3, 50),
    "Napier": (176.91, -39.49), "Wellington": (174.78, -41.29), "Nelson": (173.28, -41.27), "Blenheim": (173.96, -41.51), "Westport": (171.6, -41.75), "Canterbury": (171.6, -43.6, 110), "West Coast": (170.8, -42.9, 110), "Otago": "1/8", "Southland": "1/9",
    "Hamilton": (175.28, -37.79), "Mount Cook": (170.14, -43.6), "Oamaru": (170.97, -45.1), "Whangārei": (174.32, -35.73), "Dargaville": (173.88, -35.94), "Thames": (175.54, -37.14), "Whakatāne": (176.99, -37.95), "Gisborne": (178.02, -38.66),
    "Taumarunui": (175.26, -38.88), "Ohakune": (175.4, -39.42), "Palmerston North": (175.61, -40.36), "Ashburton": (171.75, -43.9), "Hokitika": (170.97, -42.72), "Queenstown": (168.66, -45.03), "Alexandra": (169.38, -45.25), "Gore": (168.94, -46.1), "Te Anau": (167.72, -45.41),
    "Christchurch": (172.64, -43.53), "Dunedin": (170.5, -45.87), "Milford Sound": (167.93, -44.67), "North Island": (175.6, -38.5, 330), "South Island": (170.6, -43.9, 400), "Springs Junction": (172.18, -42.33)}),
  "iceland-roads": (q.Proj(-24.6, 66.6, 60), {
    "Þjórsá": [(-20.686, 63.863), (-20.628, 63.929), (-20.545, 63.951), (-20.476, 63.999), (-20.429, 64.011), (-20.347, 64.018), (-20.3, 63.998), (-20.117, 64.051), (-19.961, 64.08), (-19.892, 64.08), (-19.826, 64.061), (-19.775, 64.068), (-19.705, 64.125), (-19.551, 64.186), (-19.514, 64.211), (-19.361, 64.255), (-19.252, 64.344), (-19.154, 64.367), (-19.053, 64.422), (-18.911, 64.473), (-18.888, 64.486), (-18.861, 64.518), (-18.77, 64.551), (-18.713, 64.558), (-18.683, 64.585), (-18.433, 64.695), (-18.372, 64.767), (-18.237, 64.818), (-18.223, 64.832), (-18.21, 64.896), (-18.173, 64.914)], "Selfoss": (-21.0, 63.933), "Þingvellir": (-21.04, 64.254), "Gullfoss": (-20.12, 64.326), "Reykjavík": (-21.94, 64.146), "Reykjanes": (-22.35, 63.93, 22), "Snæfellsnes": (-23.4, 64.85, 32), "Westfjords": "1/6",
    "Hvammstangi": (-20.95, 65.4), "Siglufjörður": (-18.91, 66.15), "Akureyri": (-18.1, 65.683), "Höfn": (-15.2, 64.25), "Hella": (-20.4, 63.833), "Kirkjubæjarklaustur": (-18.07, 63.783), "Hveragerði": (-21.21, 64.0), "Flúðir": (-20.33, 64.133), "Keflavík": (-22.57, 64.017), "Grindavík": (-22.44, 63.843),
    "Borgarnes": (-21.92, 64.533), "Stykkishólmur": (-22.73, 65.075), "Búðardalur": (-21.77, 65.117), "Hólmavík": (-21.68, 65.717), "Patreksfjörður": (-23.98, 65.595), "Blönduós": (-20.3, 65.667), "Húsavík": (-17.32, 66.05), "Raufarhöfn": (-15.95, 66.454), "Seyðisfjörður": (-14.01, 65.263), "Dalvík": (-18.53, 65.967)}),
  "greece-phone": (q.Proj(19.3, 41.8, 72), {
    "Athens": (23.73, 37.98), "Piraeus": (23.65, 37.94), "Thessaloniki": (22.94, 40.64), "Patras": (21.74, 38.25), "Larissa": (22.42, 39.64), "Heraklion": (25.14, 35.34), "Volos": (22.95, 39.37), "Ioannina": (20.85, 39.66), "Kavala": (24.41, 40.94), "Corfu": (19.85, 39.6, 22), "Rhodes": (27.98, 36.2, 36),
    "Lamia": (22.43, 38.9), "Chalkida": (23.6, 38.46), "Lesbos": (26.3, 39.2, 32), "Florina": (21.41, 40.78), "Serres": (23.55, 41.08), "Katerini": (22.51, 40.27), "Kozani": (21.79, 40.3), "Skiathos": (23.46, 39.17, 8), "Skopelos": (23.69, 39.13, 11), "Xanthi": (24.89, 41.13), "Alexandroupoli": (25.88, 40.85), "Thasos": (24.7, 40.69, 15),
    "Pyrgos": (21.44, 37.68), "Corinth": (22.93, 37.94), "Tripoli": (22.38, 37.51), "Kalamata": (22.11, 37.04), "Chania": (24.03, 35.51), "Rethymno": (24.48, 35.37), "Santorini": (25.43, 36.4, 10), "Peloponnese": (22.3, 37.5, 95), "Crete": "2/28", "Thessaly": (22.2, 39.5, 55), "Aegean Sea": (25.2, 38.3, 130)}),
  "croatia-phone": (q.Proj(13.3, 46.65, 92), {
    "Zagreb": (15.98, 45.81), "Dalmatia": "1/2", "Slavonia": "1/3", "Istria": "2/52", "Lika": "2/53", "Rijeka": (14.44, 45.33), "Split": (16.44, 43.51), "Osijek": (18.69, 45.55), "Zadar": (15.23, 44.12), "Dubrovnik": (18.11, 42.64), "Šibenik": (15.89, 43.73), "Knin": (16.2, 44.04),
    "Vukovar": (19.0, 45.35), "Vinkovci": (18.8, 45.29), "Virovitica": (17.39, 45.83), "Požega": (17.69, 45.34), "Slavonski Brod": (18.02, 45.16), "Čakovec": (16.43, 46.38), "Varaždin": (16.34, 46.3), "Bjelovar": (16.85, 45.9), "Sisak": (16.38, 45.47), "Karlovac": (15.55, 45.49),
    "Koprivnica": (16.83, 46.16), "Krapina": (15.87, 46.16), "Korčula": (16.95, 42.95, 18), "Mljet": (17.55, 42.75, 15), "Brač": (16.65, 43.32, 17), "Hvar": (16.75, 43.16, 20), "Krk": (14.6, 45.07, 15), "Cres": (14.4, 44.9, 22), "Rab": (14.76, 44.77, 9), "Plitvice": (15.61, 44.87)}),
  "denmark-roads": (q.Proj(8.0, 57.8, 80), {
    "Zealand": (11.9, 55.55, 55), "Funen": (10.35, 55.3, 35), "Jutland": (9.3, 56.2, 130), "Lolland": (11.4, 54.77, 22), "Falster": (11.95, 54.82, 15), "Møn": (12.33, 54.97, 13), "Langeland": (10.8, 54.93, 20),
    "Copenhagen": (12.57, 55.68), "Odense": (10.39, 55.4), "Herning": (8.98, 56.14), "Aarhus": (10.21, 56.16), "Skagen": (10.58, 57.72)}),
  "portugal-phone": (q.Proj(-9.55, 42.2, 100), {
    "Lisbon": (-9.15, 38.73), "Porto": (-8.61, 41.15), "Braga": (-8.42, 41.55), "Coimbra": (-8.42, 40.21), "Leiria": (-8.81, 39.74), "Évora": (-7.9, 38.57), "Viana do Castelo": (-8.83, 41.69), "Vila Real": (-7.74, 41.3), "Bragança": (-6.76, 41.81), "Guarda": (-7.27, 40.54), "Castelo Branco": (-7.49, 39.82),
    "Aveiro": (-8.65, 40.65), "Viseu": (-7.91, 40.66), "Santarém": (-8.69, 39.23), "Portalegre": (-7.43, 39.29), "Torres Vedras": (-9.26, 39.09), "Setúbal": (-8.89, 38.52), "Beja": (-7.86, 38.01), "Faro": (-7.93, 37.02), "Algarve": (-8.2, 37.18, 60),
    "Tagus": [(-7.53, 39.66), (-7.69, 39.65), (-7.84, 39.54), (-8.0, 39.49), (-8.2, 39.46), (-8.38, 39.47), (-8.47, 39.38), (-8.68, 39.21), (-8.82, 39.05), (-8.96, 38.95), (-9.05, 38.8), (-9.13, 38.7), (-9.28, 38.67)],
    "Ponta Delgada": put(-25.67, 37.74), "Madeira": (*put(-16.97, 32.75), 42), "Azores": (*put(-28.0, 38.55), 75)})}
PROJ, NAMES = P[KEY]; T = json.loads(subprocess.run(["node", os.path.join(HERE, "mention_texts.js")], capture_output=True, text=True, encoding="utf-8").stdout); text = " \n ".join(x[3] for x in T[KEY]).replace("\1", "")
def at(v):
    if isinstance(v, list): l = [PROJ(*p) for p in v]; return {"l": "M" + "L".join(f"{x:g},{y:g}" for x, y in l), "x": l[len(l) // 2][0], "y": l[len(l) // 2][1]}
    return v if isinstance(v, str) else [*PROJ(*v[:2])] + [round(km * PROJ.s / 111.32 / math.cos(math.radians(v[1])), 1) for km in v[2:]]
used = {n: at(v) for n, v in sorted(NAMES.items()) if re.search(rf"(?<!\w){re.escape(n)}(?!\w)", text)}; rest = text
for n in sorted(NAMES, key=len, reverse=True): rest = rest.replace(n, "")
print(len(used), "places, not used:", sorted(set(NAMES) - set(used)), "other words:", sorted(set(re.findall(r"[A-ZĀÁÍÓÚÞÆÖ]\w+", rest))))
q.write_js(os.path.join(OUT, "places", KEY + ".js"), "window.LEARN_PLACES", {"id": T["#"][KEY], "all": used, "at": {}, "no": []})
