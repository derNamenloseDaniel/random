"""Data and index of "Phone codes of Slovenia" (slovenia-phone).

    MAPSHAPER=.../mapshaper python -X utf8 slovenia_phone.py SRC WORK LEARN

SRC: adm1.geojson and ne_10m_admin_0_countries.geojson from Natural Earth (public domain). WORK: an empty folder. Then state_roads.py and mentions.py.
Codes: Wikipedia (en) "Telephone numbers in Slovenia", the same six with the same towns in the list of libphonenumber (Google), compared on January 1, 2027.
Which municipality has which code: no list says it as a whole. The codes follow the first digit of the postal code, 5 and 6 are 05, 8 is 07, 9 is 02, and 14xx is 03. This was compared with every code that the pages of the
municipalities in the Italian, German and Serbian Wikipedia name: 169 municipalities, 156 fit, 13 are slips of the Italian pages (ten of them around Trebnje with 01, where the offices have 07 numbers, see culture.si).
MUN has the names as Natural Earth writes them (borders from before 2006, the newer municipalities were cut out of these)."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from shapely import make_valid
from shapely.geometry import box
from shapely.ops import unary_union

KEY = "slovenia-phone"; P = q.Proj(13.35, 46.9, 200)
#       name, biggest city
ZONE = {"1": ("Ljubljana and the south", ("Ljubljana", 14.51, 46.05)), "2": ("The northeast, with Maribor", ("Maribor", 15.65, 46.56)), "3": ("Around Celje", ("Celje", 15.26, 46.24)), "4": ("The northwest, with Kranj", ("Kranj", 14.36, 46.24)), "5": ("The west and the coast", ("Koper", 13.73, 45.55)), "7": ("The southeast, with Novo mesto", ("Novo mesto", 15.17, 45.8))}
MUN = {
    "1": "Bloke|Borovnica|Brezovica|Cerknica|Dobrepolje|Dobrova-Polhov Gradec|Dol pri Ljubljani|Domžale|Grosuplje|Horjul|Ig|Ivancna Gorica|Kamnik|Kocevje|Komenda|Kostel|Litija|Ljubljana|Logatec|Loška dolina|Loški Potok|Lukovica|Medvode|Mengeš|Moravce|Ribnica|Sodražica|Trzin|Velike Lašče|Vodice|Vrhnika|Škofljica|Šmartno in Litiji",
    "2": "Apace|Beltinci|Benedikt|Cankova|Cerkvenjak|Destrnik|Dobrovnik|Dornava|Dravograd|Duplek|Gorišnica|Gornja Radgona|Gornji Petrovci|Grad|Hajdina|Hoce-Slivnica|Hodoš|Juršinci|Kidricevo|Kobilje|Križevci|Kungota|Kuzma|Lenart|Lendava|Ljutomer|Lovrenc na Pohorju|Majšperk|Maribor|Markovci|Mežica|Miklavž na Dravskem polju|Mislinja|Moravske Toplice|Murska Sobota|Muta|Odranci|Oplotnica|Ormož|Pesnica|Podlehnik|Podvelka|Prevalje|Ptuj|Puconci|Race-Fram|Radenci|Radlje ob Dravi|Ravne na Koroškem|Razkrižje|Ribnica na Pohorju|Rogašovci|Ruše|Selnica ob Dravi|Slovenj Gradec|Slovenska Bistrica|Starše|Sveta Ana|Sveti Andraž v Slovenskih Goricah|Sveti Jurij|Trnovska vas|Turnišče|Velika Polana|Veržej|Videm|Vuzenica|Zavrc|Črenšovci|Črna na Koroškem|Šalovci|Šentilj|Žetale",
    "3": "Bistrica ob Sotli|Braslovce|Celje|Dobje|Dobrna|Gornji Grad|Hrastnik|Kozje|Laško|Ljubno|Luce|Mozirje|Nazarje|Podcetrtek|Polzela|Prebold|Radece|Rogatec|Rogaška Slatina|Slovenske Konjice|Solcava|Tabor|Trbovlje|Velenje|Vitanje|Vojnik|Vransko|Zasavska|Zrece|Šentjur pri Celju|Šmarje pri Jelšah|Šmartno ob Paki|Šoštanj|Štore|Žalec",
    "4": "Bled|Bohinj|Cerklje na Gorenjskem|Gorenja vas-Poljane|Jesenice|Jezersko|Kranj|Kranjska Gora|Naklo|Preddvor|Radovljica|Tržič|Šenčur|Škofja Loka|Železniki|Žiri|Žirovnica",
    "5": "Ajdovščina|Bovec|Brda|Cerkno|Divaca|Hrpelje-Kozina|Idrija|Ilirska Bistrica|Izola|Kanal|Kobarid|Komen|Koper|Miren-Kostanjevica|Nova Goriška|Piran|Pivka|Postojna|Sežana|Tolmin|Vipava|Šempeter-Vrtojba",
    "7": "Brežice|Crnomelj|Dolenjske Toplice|Krsko|Krško|Metlika|Mirna Pec|Novo Mesto|Semic|Sevnica|Trebnje|Šentjernej|Škocjan|Žužemberk",
}


def check():
    """the codes of libphonenumber (pip install phonenumbers)"""
    import importlib, pkgutil, phonenumbers.geodata as g
    L = {}
    for m in pkgutil.iter_modules(g.__path__):
        if m.name.startswith("data"): L |= {k[3:]: v["en"] for k, v in importlib.import_module("phonenumbers.geodata." + m.name).data.items() if k.startswith("386")}
    assert {k[0] for k in L} == set(ZONE)
    for k, n in (("1", "Ljubljana"), ("2", "Maribor/Ravne na Koroškem/Murska Sobota"), ("3", "Celje/Trbovlje"), ("4", "Kranj"), ("5", "Gorica/Koper/Postojna"), ("7", "Novo Mesto/Krško")): assert {v for c, v in L.items() if c[0] == k} == {n}, k


if __name__ == "__main__":
    SRC, WORK, LEARN = sys.argv[1:4]; check(); of = {n: z for z, s in MUN.items() for n in s.split("|")}; by = {}
    for f in q.rd(f"{SRC}/adm1.geojson")["features"]:
        if f["properties"]["adm0_a3"] == "SVN": by.setdefault(of.pop(f["properties"]["name"]), []).append(make_valid(q.shape(f["geometry"])))
    assert not of, of
    json.dump({"type": "FeatureCollection", "features": [{"type": "Feature", "properties": {"id": k}, "geometry": q.mapping(unary_union([g.buffer(.0008) for g in v]).buffer(-.0008))} for k, v in by.items()]}, open(f"{WORK}/si.json", "w")); gj = q.simplify(f"{WORK}/si.json", "35%", WORK, "id"); G = {f["properties"]["id"]: make_valid(q.shape(f["geometry"])) for f in gj["features"]}; assert set(G) == set(ZONE)
    G = {k: q.MultiPolygon([p for p in q._polys(g) if p.area > .003]) for k, g in G.items()}; print({k: len(g.geoms) for k, g in G.items()})
    view = box(10, 43, 20, 49.5); nb = [make_valid(q.shape(f["geometry"])).intersection(view) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] in ("ITA", "AUT", "HUN", "HRV", "BIH", "SRB", "DEU", "SVK", "CZE", "CHE", "SMR")]
    zone = [dict(key=k, n=n, a="0" + k, g=k, geom=G[k], city=c) for k, (n, c) in ZONE.items()]
    D = q.write(KEY, LEARN, P, {"1": zone}, base=dict(land=unary_union(nb).simplify(.004), names=[("Italy", 13.3, 46.05), ("Austria", 14.6, 46.68), ("Hungary", 16.75, 46.75), ("Croatia", 15.2, 45.3), ("Croatia", 16.3, 46.2)],
        cities=[("Ljubljana", 14.51, 46.05, 284), ("Maribor", 15.65, 46.56, 96), ("Celje", 15.26, 46.24, 38), ("Kranj", 14.36, 46.24, 37), ("Koper", 13.73, 45.55, 25), ("Velenje", 15.11, 46.36, 25), ("Novo mesto", 15.17, 45.8, 23), ("Nova Gorica", 13.64, 45.96, 13), ("Kočevje", 14.86, 45.64, 8), ("Murska Sobota", 16.17, 46.66, 11), ("Jesenice", 14.07, 46.43, 13), ("Postojna", 14.21, 45.78, 9), ("Krško", 15.49, 45.96, 7), ("Trbovlje", 15.05, 46.15, 14)]), minarea=.5)
    print(D["fit"], os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
