"""Data and index of "Learnable Phone Codes Spain" (spain-phone).

    python -X utf8 spain_phone.py LEARN          after spain.py

The shapes, capitals and the inset of the Canaries come from data/spain-provinces.js, so the page also uses the road map geo/spain-provinces.js and the facts in cities/provinces-spain.js.
CODES = every code of a province, the first one is its key. Three sources, all the same: Wikipedia "Telephone numbers in Spain", the list of libphonenumber (Google: resources/geocoding/en/34.txt) and the phone codes in spain.py.
The second code of every province starts with 8 and keeps the other two digits: numbering guide of the ministry (Guía de Numeración, avance.digital.gob.es). EIGHT = those that Wikipedia lists for landlines; only these are asked for."""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as q
from shapely.geometry import Polygon
from shapely.ops import unary_union
LEARN = sys.argv[1]; sys.stdout.reconfigure(encoding="utf-8")
CODES = dict(M="91", B="93", V="963 960 961 962", BI="944 946", A="965 966", SE="954 955", MA="952 951", O="985 984",
             AV="920", SG="921", TF="922", SA="923", BA="924", TO="925", CR="926", CC="927", GC="928", LO="941", S="942", SS="943", VI="945", BU="947", NA="948", GU="949", AL="950", J="953", CA="956", CO="957", GR="958", H="959",
             CS="964", AB="967", MU="968", CU="969", PM="971", GI="972", L="973", HU="974", SO="975", Z="976", T="977", TE="978", P="979", ZA="980", C="981", LU="982", VA="983", PO="986", LE="987", OR="988")
SIGN = {"V": "960–963"}  # how it is written on the map, without it all codes
EIGHT = set("822 824 828 843 848 850 856 858 868 871 872 873 876 877 881 882 886".split())
ZONE = {"91": "Madrid", "92": "West of Madrid, Extremadura, Canarias", "93": "Barcelona", "94": "The north around Bilbao, and Guadalajara", "95": "Andalucía", "96": "Valencia, Murcia, Albacete, Cuenca", "97": "Aragón, the rest of Catalunya, Balears", "98": "The northwest"}
BIG = {"91": "Madrid", "92": "Las Palmas de Gran Canaria", "93": "Barcelona", "94": "Bilbao", "95": "Sevilla", "96": "Valencia", "97": "Zaragoza", "98": "A Coruña"}


def read(p): t = open(p, encoding="utf-8").read(); return json.JSONDecoder().raw_decode(t, t.index("{", t.index(" = ")))[0]
def poly(d): return unary_union([Polygon([tuple(map(float, c.split(","))) for c in r.rstrip("Z").split("L")]).buffer(0) for r in d.split("M")[1:] if r.count("L") > 1])


D = read(f"{LEARN}/data/spain-provinces.js"); P = D["layers"]["province"]["items"]; assert set(CODES) == set(P)
flat = [c for v in CODES.values() for c in v.split()]; assert len(set(flat)) == len(flat)
for k, v in P.items(): old = dict(v["more"])["Phone code"].split(", "); assert set(old) <= {c[:len(o)] for c in CODES[k].split() for o in old} and all(any(c.startswith(o) for o in old) for c in CODES[k].split()), (k, old)
three, shapes = {}, {}
for p, cs in sorted(CODES.items(), key=lambda x: min(x[1].split())):
    v, l = P[p], cs.split(); z = l[0][:2]; shapes.setdefault(z, []).append(poly(v["d"]))
    m = [["Region", v["p"]]] if v["p"] != v["n"] else []
    m += [["Also", ", ".join("8" + c[1:] for c in l if "8" + c[1:] in EIGHT)]] if any("8" + c[1:] in EIGHT for c in l) else []
    three[l[0]] = dict(n=v["n"], a=SIGN.get(p) or "/".join(sorted(l)), g=z, c=v["c"], d=v["d"], l=v["l"], b=v["b"], city=v["city"], more=m)
CAP = {v["city"][0]: v["city"] for v in P.values()}; two = {}
for z, n in ZONE.items():
    g = unary_union([s.buffer(.35, join_style=2) for s in shapes[z]]).buffer(-.35, join_style=2); inside = [v["n"] for v in three.values() if v["g"] == z]  # closes the hairlines between the provinces
    more_l = [three["979"]["l"][0]] if z == "97" else []  # Palencia lies alone, so it gets its own number
    two[z] = dict(n=n, a=z, g=z, c=0, d=q.area_path(g, .3), l=q._labels(g) + more_l, b=[round(v, 1) for v in g.bounds], city=CAP[BIG[z]], more=[["Provinces", ", ".join(inside)]] if len(inside) > 1 else [])
out = {"fit": D["fit"], "layers": {"zone": {"items": two}, "code": {"items": three}}, "codes": {CODES[k].split()[0]: CODES[k] + "".join(" 8" + c[1:] for c in CODES[k].split() if "8" + c[1:] in EIGHT) for k in CODES}}
q.write_js(f"{LEARN}/data/spain-phone.js", "window.LEARN_DATA", out)
f = D["fit"]; s = 100 / max(f[2] - f[0], f[3] - f[1])
thumb = {z: q.area_path(q.affine_transform(poly(v["d"]), [s, 0, 0, s, -f[0] * s, -f[1] * s]).simplify(.35), .25) for z, v in two.items()}
q.write_js(f"{LEARN}/index/spain-phone.js", '(window.LEARN_INDEX ||= {})["spain-phone"]', dict(w=round((f[2] - f[0]) * s, 1), h=round((f[3] - f[1]) * s, 1), thumb=thumb, items={"zone": [[k, v["n"], v["a"], v["g"]] for k, v in two.items()], "code": [[k, v["n"], v["a"], v["g"]] for k, v in three.items()]}))
print({z: [v["n"] for v in three.values() if v["g"] == z] for z in ZONE}, os.path.getsize(f"{LEARN}/data/spain-phone.js") // 1000, "KB")
