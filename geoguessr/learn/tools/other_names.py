"""Other names of a place that count as right when the name is written (quiz and lesson), and are found in the search:
English names, short forms, the name in the other language of the region. Run it after the script that writes the data file.
python3 other_names.py            writes them into learn/data/*.js"""
import json, re, pathlib

NAMES = {
 "germany-states": {"state": {"Bayern": "Bavaria", "Niedersachsen": "Lower Saxony", "Nordrhein-Westfalen": "North Rhine-Westphalia, NRW", "Rheinland-Pfalz": "Rhineland-Palatinate", "Hessen": "Hesse", "Sachsen": "Saxony", "Sachsen-Anhalt": "Saxony-Anhalt", "Thüringen": "Thuringia", "Mecklenburg-Vorpommern": "Mecklenburg-Western Pomerania"}},
 "switzerland-cantons": {"canton": {"Luzern": "Lucerne", "Fribourg": "Freiburg", "Solothurn": "Soleure", "Basel-Stadt": "Basel, Basel City", "Basel-Landschaft": "Baselland, Basel-Land", "Graubünden": "Grisons", "Ticino": "Tessin", "Vaud": "Waadt", "Valais": "Wallis", "Neuchâtel": "Neuenburg", "Genève": "Geneva, Genf"}},
 "spain-provinces": {
  "region": {"País Vasco": "Basque Country, Euskadi", "Navarra": "Navarre", "Catalunya": "Catalonia, Cataluña", "Comunitat Valenciana": "Valencia, Comunidad Valenciana, Valencian Community", "Región de Murcia": "Murcia", "Castilla y León": "Castile and León", "Castilla-La Mancha": "Castile-La Mancha", "Andalucía": "Andalusia", "Illes Balears": "Islas Baleares, Baleares, Balearic Islands", "Canarias": "Canary Islands, Islas Canarias"},
  "province": {"A Coruña": "La Coruña, Coruña", "Ourense": "Orense", "Bizkaia": "Vizcaya, Biscay", "Gipuzkoa": "Guipúzcoa", "Araba/Álava": "Álava, Araba", "Navarra": "Navarre", "Lleida": "Lérida", "Girona": "Gerona", "Alicante": "Alacant", "Sevilla": "Seville", "Illes Balears": "Islas Baleares, Baleares, Balearic Islands", "Santa Cruz de Tenerife": "Santa Cruz, Tenerife"}},
 "mexico-states": {"state": {"Mexico City": "Ciudad de México, CDMX", "State of Mexico": "Estado de México, Edomex, México"}},
 "brazil-states": {"state": {"Distrito Federal": "Federal District, Brasília"}},
 "indonesia-provinces": {
  "province": {"Sumatera Utara": "North Sumatra", "Sumatera Barat": "West Sumatra", "Sumatera Selatan": "South Sumatra", "Kepulauan Riau": "Riau Islands", "Kepulauan Bangka Belitung": "Bangka Belitung, Bangka Belitung Islands", "Jakarta": "DKI Jakarta", "Jawa Barat": "West Java", "Jawa Tengah": "Central Java", "Jawa Timur": "East Java", "Yogyakarta": "DI Yogyakarta, Jogja", "Nusa Tenggara Barat": "West Nusa Tenggara", "Nusa Tenggara Timur": "East Nusa Tenggara", "Kalimantan Barat": "West Kalimantan", "Kalimantan Tengah": "Central Kalimantan", "Kalimantan Selatan": "South Kalimantan", "Kalimantan Timur": "East Kalimantan", "Kalimantan Utara": "North Kalimantan", "Sulawesi Utara": "North Sulawesi", "Sulawesi Tengah": "Central Sulawesi", "Sulawesi Barat": "West Sulawesi", "Sulawesi Selatan": "South Sulawesi", "Sulawesi Tenggara": "Southeast Sulawesi", "Maluku Utara": "North Maluku", "Papua Barat": "West Papua", "Papua Barat Daya": "Southwest Papua", "Papua Tengah": "Central Papua", "Papua Pegunungan": "Highland Papua", "Papua Selatan": "South Papua"},
  "island": {"Sumatra": "Sumatera", "Java": "Jawa", "Kalimantan": "Borneo", "Papua": "New Guinea"}},
 "philippines-provinces": {
  "region": {"Ilocos Region": "Ilocos", "Cordillera": "Cordillera Administrative Region", "Metro Manila": "National Capital Region, NCR, Manila", "Bicol": "Bicol Region", "Negros Island Region": "Negros, Negros Island", "Zamboanga Peninsula": "Zamboanga", "Davao Region": "Davao", "Bangsamoro": "BARMM"},
  "province": {"Metro Manila": "Manila", "Cotabato": "North Cotabato", "Dinagat Islands": "Dinagat"},
  "island": {"Babuyan Islands": "Babuyan", "Polillo Islands": "Polillo", "Lubang Islands": "Lubang", "Calamian Islands": "Calamian, Calamianes", "Cuyo Islands": "Cuyo", "Camotes Islands": "Camotes"}},
 "france-departments": {"region": {"Normandie": "Normandy", "Bretagne": "Brittany", "Corse": "Corsica", "Centre-Val de Loire": "Centre", "Provence-Alpes-Côte d'Azur": "PACA", "Bourgogne-Franche-Comté": "Burgundy-Franche-Comté"}},
 "vietnam-provinces": {
  "province": {"Hồ Chí Minh City": "Hồ Chí Minh, Sài Gòn, HCMC", "Huế": "Thừa Thiên Huế"},
  "old": {"Hồ Chí Minh City": "Hồ Chí Minh, Sài Gòn, HCMC", "Thừa Thiên Huế": "Huế", "Bà Rịa – Vũng Tàu": "Vũng Tàu"}},
}

DATA = pathlib.Path(__file__).resolve().parents[1] / "data"
for name, layers in NAMES.items():
    f = DATA / f"{name}.js"; s = f.read_text(encoding="utf-8"); at = s.index("{"); d, end = json.JSONDecoder().raw_decode(s[at:])
    assert s[at:at + end] == json.dumps(d, ensure_ascii=False, separators=(",", ":")), f"{name}: written in another way"
    for layer, names in layers.items():
        items = d["layers"][layer]["items"]; own = {i["n"]: i for i in items.values()}
        for n, other in names.items(): own[n]["alt"] = other.split(", ")
    f.write_text(s[:at] + json.dumps(d, ensure_ascii=False, separators=(",", ":")) + s[at + end:], encoding="utf-8", newline="\n"); print(name, sum(map(len, layers.values())))
