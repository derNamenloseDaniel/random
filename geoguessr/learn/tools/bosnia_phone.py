"""Data and index of "Phone codes of Bosnia and Herzegovina" (bosnia-phone).

    MAPSHAPER=.../mapshaper python -X utf8 bosnia_phone.py SRC WORK GEONAMES LEARN

SRC: adm1.geojson and ne_10m_admin_0_countries.geojson from Natural Earth (public domain). WORK: an empty folder. GEONAMES: cities500.txt (CC BY 4.0). Then state_roads.py and mentions.py.
Codes: which municipality has which code stands in Wikipedia (en) "Telephone numbers in Bosnia and Herzegovina" and (sr) "Списак позивних бројева у Босни и Херцеговини", and the same 21 codes in the list of libphonenumber (Google), compared on January 1, 2027.
The two lists differ only for Petrovac (Drinić), a village with 300 people: 051 in one, 050 in the other. It is left out.
Shapes: in the Federation a code is a whole canton. In Republika Srpska every place has the code of the nearest seat of a municipality (SEAT).
Keys are the digits after the 0."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from shapely import make_valid
from shapely.geometry import box
from shapely.ops import unary_union

KEY = "bosnia-phone"; P = q.Proj(15.7, 45.3, 155)
#        canton in Natural Earth, part of the page, biggest town, lon, lat
C = {"30": ("Central Bosnia", "1", "Travnik", 17.67, 44.23), "31": ("Posavina", "1", "Orašje", 18.69, 45.03), "32": ("Zenica-Doboj", "1", "Zenica", 17.9, 44.2), "33": ("Sarajevo", "1", "Sarajevo", 18.41, 43.86), "34": ("West Bosnia", "2", "Livno", 17.01, 43.83), "35": ("Tuzla", "1", "Tuzla", 18.67, 44.54),
     "36": ("Herzegovina-Neretva", "2", "Mostar", 17.81, 43.34), "37": ("Una-Sana", "2", "Bihać", 15.87, 44.82), "38": ("Bosnian Podrinje", "1", "Goražde", 18.98, 43.67), "39": ("West Herzegovina", "2", "Široki Brijeg", 17.59, 43.38), "49": ("Brčko Distrikt", "1", "Brčko", 18.81, 44.87),
     "50": ("", "3", "Mrkonjić Grad", 17.08, 44.42), "51": ("", "3", "Banja Luka", 17.19, 44.78), "52": ("", "3", "Prijedor", 16.71, 44.98), "53": ("", "3", "Doboj", 18.09, 44.73), "54": ("", "3", "Šamac", 18.47, 45.06), "55": ("", "4", "Bijeljina", 19.21, 44.76), "56": ("", "4", "Zvornik", 19.1, 44.39),
     "57": ("", "4", "Pale", 18.57, 43.82), "58": ("", "4", "Foča", 18.78, 43.51), "59": ("", "4", "Trebinje", 18.34, 42.71)}
SEAT = {"50": "Mrkonjić Grad|Šipovo|Gornji Ribnik", "51": "Banja Luka|Čelinac|Gradiška|Kneževo|Kotor Varoš|Laktaši|Prnjavor|Srbac|Piskavica|Krupa na Vrbasu", "52": "Kostajnica|Kozarska Dubica|Novi Grad|Prijedor|Oštra Luka|Omarska|Lamovita|Knežica|Marićka", "53": "Derventa|Doboj|Modriča|Petrovo|Stanari|Teslić|Brod", "54": "Šamac|Pelagićevo|Donji Žabar|Obudovac",
        "55": "Bijeljina|Lopare|Ugljevik|Janja|Priboj|Balatun|Suho Polje", "56": "Bratunac|Milići|Osmaci|Srebrenica|Šekovići|Vlasenica|Zvornik|Petkovci", "57": "Han Pijesak|Kalinovik|Pale|Sokolac|Trnovo|Lukavica", "58": "Čajniče|Foča|Rogatica|Rudo|Višegrad|Kopači", "59": "Berkovići|Bileća|Gacko|Ljubinje|Nevesinje|Trebinje"}
AT = {"Modriča": (18.3, 44.96), "Oštra Luka": (16.66, 44.86), "Lukavica": (18.38, 43.83)}  # not in the list, or a second place has the name
CITIES = [("Sarajevo", 18.41, 43.86, 275), ("Banja Luka", 17.19, 44.78, 138), ("Tuzla", 18.67, 44.54, 80), ("Zenica", 17.9, 44.2, 71), ("Mostar", 17.81, 43.34, 60), ("Bihać", 15.87, 44.82, 40), ("Bijeljina", 19.21, 44.76, 42), ("Brčko", 18.81, 44.87, 39), ("Prijedor", 16.71, 44.98, 28), ("Trebinje", 18.34, 42.71, 25), ("Doboj", 18.09, 44.73, 25),
          ("Travnik", 17.67, 44.23, 15), ("Livno", 17.01, 43.83, 9), ("Foča", 18.78, 43.51, 12), ("Zvornik", 19.1, 44.39, 12)]


def check():
    L = q.phone_codes("387"); assert {k if k != "4" else "49" for k in L} == set(C), set(L) ^ set(C)
    for k, n in (("33", "Sarajevo Canton"), ("36", "Herzegovina-Neretva Canton"), ("51", "Banja Luka"), ("57", "East Sarajevo"), ("59", "Trebinje"), ("38", "Bosnian-Podrinje Canton Goražde")): assert L[k] == n, (k, L[k])


if __name__ == "__main__":
    SRC, WORK, GN, LEARN = sys.argv[1:5]; check(); T = {}
    for f in (l.split("\t") for l in open(GN, encoding="utf-8")):
        if f[8] == "BA": T.setdefault(f[1], (float(f[5]), float(f[4])))
    T |= AT; A = {f["properties"]["name"]: (f["properties"]["region"], make_valid(q.shape(f["geometry"]))) for f in q.rd(f"{SRC}/adm1.geojson")["features"] if f["properties"]["adm0_a3"] == "BIH"}
    by = {k: [A.pop(v[0])[1]] for k, v in C.items() if v[0]}; A.pop("Posavina", 0); print("Republika Srpska:", list(A)); rs = unary_union([g.buffer(.0008) for _, g in A.values()]).buffer(-.0008)
    by |= {k: [g] for k, g in q.nearest([(k, *T[n]) for k, s in SEAT.items() for n in s.split("|")], rs).items()}
    G = {k: q.MultiPolygon([p for p in q._polys(g) if p.area > .004]) for k, g in q.join(by, WORK, "35%").items()}; assert set(G) == set(C)
    view = box(11, 39, 24, 49); nb = [make_valid(q.shape(f["geometry"])).intersection(view) for f in q.rd(f"{SRC}/ne_10m_admin_0_countries.geojson")["features"] if f["properties"]["ADM0_A3"] in ("HUN", "ROU", "KOS", "HRV", "SRB", "MNE", "ALB", "SVN", "AUT", "ITA", "MKD")]
    code = [dict(key=k, n=v[2], a="0" + k, g=v[1], geom=G[k], city=v[2:]) for k, v in C.items()]
    D = q.write(KEY, LEARN, P, {"1": code}, base=dict(land=unary_union(nb).simplify(.005), names=[("Croatia", 16.3, 45.45), ("Croatia", 16.35, 43.75), ("Serbia", 19.75, 44.5), ("Montenegro", 19.15, 42.85)], cities=CITIES), minarea=.5)
    print(D["fit"], {k: (len(G[k].geoms), v["b"]) for k, v in D["layers"]["1"]["items"].items()}, os.path.getsize(f"{LEARN}/data/{KEY}.js") // 1000, "KB")
