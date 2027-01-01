"""Data and index of "Phone codes of North Macedonia" (macedonia-phone).

    MAPSHAPER=.../mapshaper python -X utf8 macedonia_phone.py SRC WORK LEARN

SRC: adm1.geojson and ne_10m_admin_0_countries.geojson from Natural Earth (public domain). WORK: an empty folder. Then state_roads.py and mentions.py.
Codes: Wikipedia (en) "Telephone numbers in North Macedonia", (mk) "Повикувачки броеви во Македонија" and (sr) "Списак позивних бројева у Северној Македонији": the same twelve codes with the same municipalities, and the same codes in libphonenumber (Google), compared on January 1, 2027.
Shapes: whole municipalities, MUN has the names as Natural Earth writes them. Keys are the digits after the 0."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from shapely import make_valid
from shapely.geometry import box
from shapely.ops import unary_union

KEY = "macedonia-phone"; P = q.Proj(20.4, 42.4, 220)
MUN = {"2": "Aerodrom|Aračinovo|Butel|Centar|Gazi Baba|Gjorče Petrov|Ilinden|Karpoš|Kisela Voda|Saraj|Skopje|Sopište|Studeničani|Zelenikovo|Čair|Čučer Sandevo|Šuto Orizari", "31": "Kratovo|Kriva Palanka|Kumanovo|Lipkovo|Rankovce|Staro Nagoričane", "32": "Karbinci|Konče|Lozovo|Probištip|Radoviš|Sveti Nikole|Štip",
       "33": "Berovo|Delčevo|Kočani|Makedonska Kamenica|Pehčevo|Vinica|Zrnovci|Češinovo-Obleševo", "34": "Bogdanci|Bosilovo|Dojran|Gevgelija|Novo Selo|Strumitsa|Valandovo|Vasilevo", "42": "Gostivar|Mavrovo and Rostusa|Vrapcište", "43": "Demir Kapija|Gradsko|Kavadartsi|Negotino|Rosoman|Veles|Čaška",
       "44": "Bogovinje|Brvenica|Jegunovce|Tearce|Tetovo|Želino", "45": "Brod|Drugovo|Kičevo|Oslomej|Plasnica|Vraneštica|Zajas", "46": "Centar župa|Debar|Debarca|Ohrid|Struga|Vevčani", "47": "Bitola|Demir Hisar|Mogila|Novaci|Resen", "48": "Dolneni|Krivogaštani|Kruševo|Prilep"}
#        part of the page, main town, lon, lat, people in thousands
C = {"2": ("1", "Skopje", 21.43, 42.0, 422), "31": ("1", "Kumanovo", 21.71, 42.13, 75), "32": ("1", "Štip", 22.2, 41.74, 43), "33": ("1", "Kočani", 22.41, 41.92, 24), "34": ("1", "Strumica", 22.64, 41.44, 33), "42": ("2", "Gostivar", 20.91, 41.8, 33), "43": ("3", "Veles", 21.78, 41.72, 40), "44": ("2", "Tetovo", 20.97, 42.01, 63), "45": ("2", "Kičevo", 20.96, 41.51, 24),
     "46": ("2", "Ohrid", 20.8, 41.12, 39), "47": ("3", "Bitola", 21.33, 41.03, 69), "48": ("3", "Prilep", 21.56, 41.35, 63)}


def check():
    L = q.phone_codes("389"); assert {k[:1] if k[0] == "2" else k[:2] for k in L} == set(C)
    for k, n in (("2", "Skopje"), ("31", "Kumanovo/Kriva Palanka/Kratovo"), ("42", "Gostivar"), ("43", "Veles/Kavadarci/Negotino"), ("44", "Tetovo"), ("45", "Kicevo/Makedonski Brod"), ("46", "Ohrid/Struga/Debar"), ("472", "Bitola/Demir Hisar/Resen"), ("484", "Prilep/Krusevo")): assert L[k] == n, (k, L[k])


if __name__ == "__main__":
    SRC, WORK, LEARN = sys.argv[1:4]; check(); M = {f["properties"]["name"]: make_valid(q.shape(f["geometry"])) for f in q.rd(f"{SRC}/adm1.geojson")["features"] if f["properties"]["adm0_a3"] == "MKD"}
    by = {k: [M.pop(n) for n in v.split("|")] for k, v in MUN.items()}; assert not M, list(M); G = {k: q.MultiPolygon([p for p in q._polys(g) if p.area > .003]) for k, g in q.join(by, WORK, "45%").items()}
    view = box(17, 38, 26, 45); nb = [make_valid(q.shape(f["geometry"])).intersection(view) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] in ("BGR", "SRB", "KOS", "ALB", "GRC", "MNE", "ITA", "ROU")]
    code = [dict(key=k, n=v[1], a="0" + k, g=v[0], geom=G[k], city=v[1:4]) for k, v in C.items()]
    D = q.write(KEY, LEARN, P, {"1": code}, base=dict(land=unary_union(nb).simplify(.004), names=[("Kosovo", 20.85, 42.3), ("Serbia", 22.0, 42.5), ("Bulgaria", 23.15, 42.05), ("Greece", 22.0, 40.95), ("Albania", 20.25, 41.4)], cities=[v[1:] for v in C.values()]), minarea=.5)
    print(D["fit"], {k: (len(G[k].geoms), v["b"]) for k, v in D["layers"]["1"]["items"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
